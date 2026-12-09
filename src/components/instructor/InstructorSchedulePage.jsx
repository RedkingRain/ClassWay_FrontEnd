import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { authFetch } from '../../utils/auth.js';
import { formatDateWithDay, formatTime, toDateKey } from '../../utils/format.js';
import DatePicker from '../common/DatePicker.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import InstructorStudentsPanel from './InstructorStudentsPanel.jsx';
import classThumbnailPlaceholder from '../../assets/class-thumbnail-placeholder.svg';

const WEEKDAYS = [
    ['MONDAY', '월'], ['TUESDAY', '화'], ['WEDNESDAY', '수'], ['THURSDAY', '목'],
    ['FRIDAY', '금'], ['SATURDAY', '토'], ['SUNDAY', '일'],
];
const STATUS_LABELS = { OPEN: '모집 중', FULL: '마감', CANCELED: '취소됨', DONE: '종료' };
const CLASS_STATUS_LABELS = {
    DRAFT: '임시 저장', PENDING: '검토 대기', HIDDEN: '비활성',
    PUBLISHED: '오픈', STOPPED: '판매 중지',
};

function formatSelectedDate(dateKey) {
    const [year, month, day] = dateKey.split('-').map(Number);
    return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })
        .format(new Date(year, month - 1, day));
}

function overlaps(first, second) {
    const firstStart = new Date(first.startAt).getTime();
    const secondStart = new Date(second.startAt).getTime();
    return firstStart < secondStart + (second.runningMinutes || 1) * 60000
        && secondStart < firstStart + (first.runningMinutes || 1) * 60000;
}

function endTime(startAt, runningMinutes) {
    if (!runningMinutes) return '-';
    return formatTime(new Date(new Date(startAt).getTime() + runningMinutes * 60000));
}

async function request(url, options) {
    const response = await authFetch(url, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.message || '요청을 처리하지 못했습니다.');
    return result.data;
}

function InstructorSchedulePageContent() {
    const { classId } = useParams();
    const { pathname } = useLocation();
    const tab = pathname.endsWith('/students') ? 'students' : 'schedules';
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState(null);
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [daysOfWeek, setDaysOfWeek] = useState([]);
    const [startTime, setStartTime] = useState('10:00');
    const [durationHours, setDurationHours] = useState(2);
    const [durationMinutes, setDurationMinutes] = useState(40);
    const [capacity, setCapacity] = useState(10);
    const [editingId, setEditingId] = useState(null);
    const [editingCapacity, setEditingCapacity] = useState('');
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedScheduleId, setSelectedScheduleId] = useState(null);
    const [pendingSchedules, setPendingSchedules] = useState([]);
    const [pendingSummary, setPendingSummary] = useState(null);
    const [pendingCapacities, setPendingCapacities] = useState({});
    const [pendingCancelIds, setPendingCancelIds] = useState([]);
    const [pendingDeleteIds, setPendingDeleteIds] = useState([]);

    const reload = useCallback(async () => {
        const response = await request(`/tutor/classes/${classId}/schedules`);
        setData(response);
        return response;
    }, [classId]);

    useEffect(() => {
        let ignore = false;
        request(`/tutor/classes/${classId}/schedules`)
            .then((response) => { if (!ignore) { setData(response); setLoading(false); } })
            .catch((failure) => { if (!ignore) { setData(null); setError(failure.message); setLoading(false); } });
        return () => { ignore = true; };
    }, [classId]);

    const schedules = useMemo(() => [
        ...(data?.schedules ?? [])
            .filter(({ scheduleId }) => !pendingDeleteIds.includes(scheduleId))
            .map((schedule) => {
                const capacity = pendingCapacities[schedule.scheduleId] ?? schedule.capacity;
                const canceled = pendingCancelIds.includes(schedule.scheduleId);
                const status = canceled ? 'CANCELED'
                    : ['OPEN', 'FULL'].includes(schedule.status)
                        ? (capacity === schedule.reservedCount ? 'FULL' : 'OPEN') : schedule.status;
                return { ...schedule, capacity, status, pendingCancel: canceled };
            }),
        ...pendingSchedules,
    ].sort((first, second) => first.startAt.localeCompare(second.startAt)),
    [data, pendingSchedules, pendingCapacities, pendingCancelIds, pendingDeleteIds]);
    const savedSchedules = useMemo(() => data?.schedules ?? [], [data]);
    const dates = useMemo(() => [...new Set(savedSchedules.map(({ startAt }) => startAt.slice(0, 10)))], [savedSchedules]);
    const dateSchedules = savedSchedules.filter(({ startAt }) => startAt.startsWith(selectedDate ?? ''));
    const selectedSchedule = savedSchedules.find(({ scheduleId }) => scheduleId === selectedScheduleId);
    const editingSchedule = schedules.find(({ scheduleId }) => scheduleId === editingId);
    const today = toDateKey(new Date());
    const canManage = data?.classStatus !== 'PENDING' && data?.classStatus !== 'STOPPED';
    const hasChanges = pendingSchedules.length > 0 || Object.keys(pendingCapacities).length > 0
        || pendingCancelIds.length > 0 || pendingDeleteIds.length > 0;
    const duration = Number(durationHours) * 60 + Number(durationMinutes);
    const previewEndTime = duration > 0 && duration < 1440
        ? endTime(`${today}T${startTime}:00`, duration) : '-';

    async function saveChanges() {
        if (!hasChanges || busy) return;
        setBusy(true);
        setError('');
        try {
            await request(`/tutor/classes/${classId}/schedules`, {
                method: 'PUT',
                body: JSON.stringify({
                    create: pendingSchedules.map(({ startAt, runningMinutes, capacity }) => ({ startAt, runningMinutes, capacity })),
                    capacities: Object.entries(pendingCapacities).map(([scheduleId, capacity]) => ({ scheduleId: Number(scheduleId), capacity })),
                    cancelIds: pendingCancelIds,
                    deleteIds: pendingDeleteIds,
                }),
            });
            resetChanges();
            try {
                await reload();
            } catch {
                setError('변경 사항은 저장됐지만 목록을 새로 불러오지 못했습니다. 페이지를 새로고침해 주세요.');
            }
        } catch (failure) {
            setError(failure.message);
        } finally {
            setBusy(false);
        }
    }

    function resetChanges() {
        setPendingSchedules([]);
        setPendingSummary(null);
        setPendingCapacities({});
        setPendingCancelIds([]);
        setPendingDeleteIds([]);
        setConfirm(null);
        setEditingId(null);
    }

    function stageCapacity() {
        const nextCapacity = Number(editingCapacity);
        if (!Number.isInteger(nextCapacity) || nextCapacity < Math.max(1, editingSchedule.reservedCount)) {
            setError('현재 예약 인원보다 정원을 작게 설정할 수 없습니다.');
            return;
        }
        if (editingSchedule.isNew) {
            setPendingSchedules((current) => current.map((item) => item.scheduleId === editingId
                ? { ...item, capacity: nextCapacity } : item));
        } else {
            const original = savedSchedules.find((item) => item.scheduleId === editingId);
            setPendingCapacities((current) => {
                const next = { ...current };
                if (nextCapacity === original.capacity) delete next[editingId];
                else next[editingId] = nextCapacity;
                return next;
            });
        }
        setEditingId(null);
        setError('');
    }

    function stageConfirmedAction() {
        const { type, schedule } = confirm;
        if (type === 'cancel') {
            setPendingCancelIds((current) => [...current, schedule.scheduleId]);
            setPendingCapacities((current) => {
                const next = { ...current };
                delete next[schedule.scheduleId];
                return next;
            });
        } else if (schedule.isNew) {
            setPendingSchedules((current) => current.filter((item) => item.scheduleId !== schedule.scheduleId));
            setPendingSummary(null);
        } else {
            setPendingDeleteIds((current) => [...current, schedule.scheduleId]);
            setPendingCapacities((current) => {
                const next = { ...current };
                delete next[schedule.scheduleId];
                return next;
            });
        }
        setConfirm(null);
        setError('');
    }

    function toggleDay(day) {
        setDaysOfWeek((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day]);
    }

    function createSchedules(event) {
        event.preventDefault();
        if (!canManage || busy) return;
        if (!startDate || !endDate || daysOfWeek.length === 0) {
            setError('기간과 요일을 선택해 주세요.');
            return;
        }
        const runningMinutes = Number(durationHours) * 60 + Number(durationMinutes);
        if (runningMinutes <= 0 || runningMinutes >= 1440) {
            setError('진행 시간은 1분 이상 24시간 미만으로 입력해 주세요.');
            return;
        }
        if (endDate > `${Number(startDate.slice(0, 4)) + 1}${startDate.slice(4)}`) {
            setError('회차 생성 기간은 시작일 이후 최대 1년까지 선택할 수 있습니다.');
            return;
        }
        const created = [];
        const date = new Date(`${startDate}T00:00:00`);
        for (let key = toDateKey(date); key <= endDate; date.setDate(date.getDate() + 1), key = toDateKey(date)) {
            const day = WEEKDAYS[(date.getDay() + 6) % 7][0];
            if (!daysOfWeek.includes(day)) continue;
            const schedule = {
                scheduleId: crypto.randomUUID(), startAt: `${key}T${startTime}:00`, runningMinutes,
                capacity: Number(capacity), reservedCount: 0, status: 'OPEN', isNew: true,
            };
            if (new Date(schedule.startAt).getTime() <= Date.now()) {
                setError('지난 시각에는 회차를 만들 수 없습니다.');
                return;
            }
            const conflict = [...schedules, ...created].filter((item) => item.status !== 'CANCELED')
                .find((item) => overlaps(item, schedule));
            if (conflict) {
                const dateKey = conflict.startAt.slice(0, 10);
                const weekday = formatDateWithDay(dateKey).slice(-2, -1);
                setError(`같은 시간대에 이미 등록된 일정이 있습니다. (${dateKey.slice(5, 7)}/${dateKey.slice(8, 10)} ${weekday} ${formatTime(conflict.startAt)})`);
                return;
            }
            created.push(schedule);
        }
        if (created.length === 0) {
            setError('선택한 기간과 요일에 해당하는 회차가 없습니다.');
            return;
        }
        setPendingSchedules((current) => [...current, ...created]);
        setPendingSummary(pendingSchedules.length === 0
            ? { startDate, endDate, weekdays: WEEKDAYS.filter(([day]) => daysOfWeek.includes(day)).map(([, label]) => label) }
            : null);
        setError('');
    }

    if (loading || (data && data.classId !== Number(classId))) return <div className="space-y-5 py-8" aria-label="회차 목록 불러오는 중">{[1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded-xl bg-gray-100" />)}</div>;
    if (!data) return <p role="alert" className="py-12 text-red-600">{error || '회차 정보를 불러오지 못했습니다.'}</p>;

    return (
        <div className="min-w-0 pb-16">
            <Link to="/instructor/classes" className="text-sm text-gray-500 hover:text-brand">‹ 클래스 관리로 돌아가기</Link>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                    <img src={data.thumbnailUrl || classThumbnailPlaceholder} alt="" className="h-[73px] w-[97px] shrink-0 rounded-lg object-cover" />
                    <div><h1 className="text-xl font-semibold text-gray-900">{data.title}</h1>
                        <p className="mt-2 text-sm text-gray-500">오프라인 · {data.address} · <span className={data.classStatus === 'PUBLISHED' ? 'text-green-700' : 'text-gray-500'}>{CLASS_STATUS_LABELS[data.classStatus] || data.classStatus}</span></p></div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link to={`/instructor/classes/${classId}/edit`} className="flex h-11 items-center rounded-lg border border-[#cfcfcf] px-4 text-sm hover:bg-gray-50">정보 수정</Link>
                    <Link to={`/study/${classId}`} className="flex h-11 items-center rounded-lg border border-[#cfcfcf] px-4 text-sm hover:bg-gray-50">강의실 가기 ›</Link>
                </div>
            </div>
            <div role="tablist" aria-label="클래스 운영" className="mt-8 flex gap-8 border-b border-gray-200">
                {[['schedules', '회차 관리'], ['students', '예약자']].map(([value, label]) => (
                    <Link key={value} to={`/instructor/classes/${classId}/${value}`} role="tab" aria-selected={tab === value}
                        className={`border-b-2 px-1 pb-4 text-sm ${tab === value ? 'border-brand font-semibold text-brand' : 'border-transparent text-gray-500'}`}>{label}</Link>
                ))}
            </div>
            {error && !error.startsWith('같은 시간대에 이미 등록된 일정이 있습니다.') && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
            {tab === 'schedules' ? <>
                {!canManage && <p className="mt-6 rounded-lg bg-gray-50 p-4 text-sm text-gray-600">{data.classStatus === 'PENDING' ? '승인 대기 중인 클래스는 회차를 변경할 수 없습니다.' : '판매 중지된 클래스는 회차를 변경할 수 없습니다.'}</p>}
                <section className="mt-8">
                    <h2 className="border-b border-[#1a1a1a] pb-4 text-lg font-semibold">회차 만들기</h2>
                    <form onSubmit={createSchedules} className={!canManage ? 'opacity-60' : ''}>
                        <fieldset disabled={!canManage || busy}>
                            <div className="grid gap-3 border-b border-[#eee] py-6 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                                <span className="text-sm">기간</span>
                                <div className="flex flex-wrap items-center gap-3"><div className="w-[180px]"><DatePicker value={startDate} onChange={setStartDate} isDateDisabled={(date) => date < today} placeholder="시작일 선택" showWeekday={false} iconPosition="right" /></div><span className="text-gray-500">~</span><div className="w-[180px]"><DatePicker value={endDate} onChange={setEndDate} isDateDisabled={(date) => date < (startDate || today)} placeholder="종료일 선택" showWeekday={false} iconPosition="right" /></div></div>
                            </div>
                            <div className="grid gap-3 border-b border-[#eee] py-6 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center"><span className="text-sm">요일</span><div className="flex flex-wrap gap-2">{WEEKDAYS.map(([value, label]) => (
                                <button key={value} type="button" aria-pressed={daysOfWeek.includes(value)} onClick={() => toggleDay(value)} className={`h-11 w-11 rounded-lg border text-sm ${daysOfWeek.includes(value) ? 'border-brand bg-brand text-white' : 'border-[#cfcfcf] text-gray-700'}`}>{label}</button>
                            ))}</div></div>
                            <div className="grid gap-3 border-b border-[#eee] py-6 sm:grid-cols-[140px_minmax(0,1fr)]"><label htmlFor="schedule-start-time" className="pt-3 text-sm">시작 시간</label><div><div className="flex flex-wrap items-center gap-3"><input id="schedule-start-time" type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} required className="h-11 w-[140px] rounded-lg border border-[#cfcfcf] px-3 text-sm" /><span className="text-sm text-gray-500">진행 시간</span><input type="number" aria-label="진행 시간 시" min="0" max="23" value={durationHours} onChange={(event) => setDurationHours(event.target.value)} required className="h-11 w-[72px] rounded-lg border border-[#cfcfcf] px-3 text-sm" /><span className="text-sm">시간</span><input type="number" aria-label="진행 시간 분" min="0" max="59" value={durationMinutes} onChange={(event) => setDurationMinutes(event.target.value)} required className="h-11 w-[72px] rounded-lg border border-[#cfcfcf] px-3 text-sm" /><span className="text-sm">분</span><span className="text-sm text-gray-600">→ {startTime} ~ {previewEndTime}</span></div>{error.startsWith('같은 시간대에 이미 등록된 일정이 있습니다.') && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}<p className="mt-2 text-xs text-gray-500">종료 시각은 시작 시간 + 진행 시간으로 자동 계산</p></div></div>
                            <div className="grid gap-3 border-b border-[#eee] py-6 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center"><label htmlFor="schedule-capacity" className="text-sm">회차 정원</label><div className="flex flex-wrap items-center gap-2"><input id="schedule-capacity" type="number" min="1" value={capacity} onChange={(event) => setCapacity(event.target.value)} required className="h-11 w-[120px] rounded-lg border border-[#cfcfcf] px-3 text-sm" /><span className="text-sm">명 / 회차</span><span className="text-xs text-gray-500">만드는 회차마다 같은 정원으로 저장 · 회차별 정원은 아래 목록에서 수정</span></div></div>
                            <div className="grid gap-3 py-6 sm:grid-cols-[140px_minmax(0,1fr)]"><span aria-hidden="true" /><div className="flex flex-wrap items-center gap-3"><button type="submit" disabled={busy} className="h-11 rounded-lg bg-brand px-5 text-sm font-medium text-white disabled:opacity-50">회차 만들기</button>{pendingSchedules.length > 0 && <span className="text-sm text-gray-500">{pendingSummary && `${pendingSummary.startDate.slice(5).replace('-', '/')} ~ ${pendingSummary.endDate.slice(5).replace('-', '/')} · ${pendingSummary.weekdays.join(' · ')} → `}새 회차 {pendingSchedules.length}개가 아래 목록에 추가됩니다</span>}</div></div>
                        </fieldset>
                    </form>
                </section>
                <section className="mt-10">
                    <h2 className="border-b border-[#1a1a1a] pb-4 text-lg font-semibold">회차 목록 <span className="text-sm font-normal text-gray-500">{schedules.length}회</span></h2>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[660px] text-left text-sm">
                            <thead><tr className="border-b border-gray-200 text-gray-500"><th className="px-3 py-4 font-normal">날짜</th><th className="px-3 py-4 font-normal">시간</th><th className="px-3 py-4 font-normal">예약 / 정원</th><th className="px-3 py-4 font-normal">상태</th><th className="px-3 py-4 font-normal">관리</th></tr></thead>
                            <tbody>{schedules.map((schedule) => {
                        const isFinished = schedule.startAt.slice(0, 10) < today || ['CANCELED', 'DONE'].includes(schedule.status);
                        const canEdit = canManage && !busy && schedule.startAt.slice(0, 10) > today && !isFinished;
                        return <tr key={schedule.scheduleId} className={`border-b border-gray-100 ${schedule.status === 'CANCELED' ? 'text-gray-400' : ''}`}>
                            <td className="px-3 py-4 font-medium">{formatDateWithDay(schedule.startAt.slice(0, 10))}{schedule.startAt.slice(0, 10) === today && <span className="ml-1">· 오늘</span>}</td>
                            <td className="px-3 py-4">{formatTime(schedule.startAt)} ~ {endTime(schedule.startAt, schedule.runningMinutes)}{schedule.runningMinutes && <span className="text-gray-500"> ({Math.floor(schedule.runningMinutes / 60)}시간 {schedule.runningMinutes % 60}분)</span>}</td>
                            <td className="px-3 py-4">{schedule.reservedCount} / {schedule.capacity}</td>
                            <td className={`px-3 py-4 ${schedule.status === 'OPEN' && schedule.startAt.slice(0, 10) > today ? 'text-green-700' : schedule.status === 'FULL' ? 'text-red-600' : ''}`}>{schedule.startAt.slice(0, 10) === today && ['OPEN', 'FULL'].includes(schedule.status) ? '수업 당일' : STATUS_LABELS[schedule.status] || schedule.status}</td>
                            <td className="px-3 py-4">{schedule.pendingCancel ? <button type="button" disabled={busy} onClick={() => setPendingCancelIds((current) => current.filter((id) => id !== schedule.scheduleId))} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">되돌리기</button> : isFinished ? '-' : <div className="flex flex-wrap gap-2">
                                    <button type="button" disabled={!canEdit} onClick={() => { setEditingId(schedule.scheduleId); setEditingCapacity(String(schedule.capacity)); }} className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:border-[#e5e5e5] disabled:bg-[#f2f2f2] disabled:text-[#aaa]">정원 수정</button>
                                    {schedule.reservedCount > 0 && !schedule.isNew ? <button type="button" disabled={!canEdit} onClick={() => setConfirm({ type: 'cancel', schedule })} className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:border-[#e5e5e5] disabled:bg-[#f2f2f2] disabled:text-[#aaa]">회차 취소</button>
                                        : <button type="button" disabled={!canEdit} onClick={() => setConfirm({ type: 'delete', schedule })} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 disabled:border-[#e5e5e5] disabled:bg-[#f2f2f2] disabled:text-[#aaa]">삭제</button>}
                            </div>}</td>
                        </tr>;
                    })}</tbody>
                        </table>
                    </div>
                    {schedules.length === 0 && <p className="py-12 text-center text-sm text-gray-500">등록된 회차가 없습니다.</p>}
                    {schedules.length > 0 && <p className="mt-4 text-xs leading-relaxed text-gray-500">예약이 있는 회차는 삭제할 수 없고 「회차 취소」만 가능 (예약자 전원 100% 자동 환불 + 알림) · 마감 회차도 정원 늘리기 · 회차 취소 가능 · 정원은 현재 예약 인원보다 작게 줄일 수 없음 · 수업 당일 · 지난 회차는 버튼 비활성 · 예약이 없는 회차만 삭제</p>}
                </section>
                <div className="mt-8 flex justify-end gap-3 border-t border-gray-200 pt-6">
                    <button type="button" disabled={!hasChanges || busy} onClick={resetChanges} className="h-[52px] rounded-lg border border-[#cfcfcf] px-6 text-sm disabled:opacity-40">되돌리기</button>
                    <button type="button" disabled={!canManage || !hasChanges || busy} onClick={saveChanges} className="h-[52px] w-40 rounded-lg bg-brand px-6 text-sm font-medium text-white disabled:opacity-40">{busy ? '저장 중...' : '변경 사항 저장'}</button>
                </div>
            </> : <section className="mt-8">
                <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#1a1a1a] pb-4"><h2 className="text-lg font-semibold">일정 선택</h2>{selectedSchedule && <p className="text-sm text-gray-600">{formatDateWithDay(selectedSchedule.startAt.slice(0, 10)).slice(5)} {formatTime(selectedSchedule.startAt)} · 예약 {selectedSchedule.reservedCount}명 / 정원 {selectedSchedule.capacity}명 · 잔여 {selectedSchedule.capacity - selectedSchedule.reservedCount}명</p>}</div>
                <div className="mt-6 flex flex-wrap items-start gap-8"><div className="w-full max-w-[340px]"><DatePicker inline value={selectedDate} onChange={(date) => { setSelectedDate(date); setSelectedScheduleId(null); }} isDateDisabled={(date) => !dates.includes(date)} markedDates={dates} showScheduleLegend placeholder="수업 날짜 선택" /></div>
                {selectedDate && <div className="flex flex-1 flex-col gap-3"><h3 className="text-base font-semibold">{formatSelectedDate(selectedDate)} 수업 {dateSchedules.length}개</h3><div className="flex flex-wrap gap-2.5">{dateSchedules.map((schedule) => (
                    <button key={schedule.scheduleId} type="button" onClick={() => setSelectedScheduleId(schedule.scheduleId)}
                        className={`flex h-[52px] min-w-[110px] flex-col items-start justify-center rounded-lg border px-[18px] text-left ${selectedScheduleId === schedule.scheduleId ? 'border-brand bg-brand text-white' : 'border-[#cfcfcf] bg-white text-gray-900'}`}>
                        <span className="text-sm font-medium">{formatDateWithDay(schedule.startAt.slice(0, 10)).slice(5)}</span>
                        <span className={`text-xs ${selectedScheduleId === schedule.scheduleId ? 'text-white/80' : 'text-gray-500'}`}>{formatTime(schedule.startAt)} · {schedule.reservedCount} / {schedule.capacity}명</span>
                    </button>
                ))}</div></div>}</div>
                <InstructorStudentsPanel key={`${classId}-${selectedScheduleId ?? 'none'}`} classId={classId} scheduleId={selectedScheduleId} offline />
            </section>}
            {confirm && <ConfirmModal title={confirm.type === 'cancel' ? '이 회차를 취소하시겠습니까?' : '이 회차를 삭제하시겠습니까?'}
                message={`${formatDateWithDay(confirm.schedule.startAt.slice(0, 10))} ${formatTime(confirm.schedule.startAt)} · ${confirm.type === 'cancel' ? '취소한 회차는 되돌릴 수 없습니다.' : '예약이 없는 회차만 삭제할 수 있습니다.'}`}
                cancelLabel="아니요" confirmLabel={confirm.type === 'cancel' ? '회차 취소' : '삭제'} onCancel={() => { if (!busy) setConfirm(null); }}
                onConfirm={() => { if (!busy) stageConfirmedAction(); }} destructive />}
            {editingSchedule && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={() => { if (!busy) setEditingId(null); }}>
                <form role="dialog" aria-modal="true" aria-labelledby="capacity-title" onClick={(event) => event.stopPropagation()}
                    onSubmit={(event) => { event.preventDefault(); if (!busy) stageCapacity(); }}
                    className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
                    <h2 id="capacity-title" className="text-lg font-bold">정원 수정</h2>
                    <p className="mt-3 text-sm text-gray-600">{formatDateWithDay(editingSchedule.startAt.slice(0, 10))} {formatTime(editingSchedule.startAt)} · 현재 예약 {editingSchedule.reservedCount}명</p>
                    <label className="mt-5 flex items-center gap-3 text-sm"><input type="number" min={Math.max(1, editingSchedule.reservedCount)} value={editingCapacity} onChange={(event) => setEditingCapacity(event.target.value)} required autoFocus className="h-11 w-24 rounded-lg border border-gray-300 px-3" />명</label>
                    <p className="mt-3 text-xs text-gray-500">현재 예약 인원보다 작게 줄일 수 없습니다 · 정원을 늘리면 마감이 모집 중으로 바뀝니다</p>
                    {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
                    <div className="mt-6 grid grid-cols-2 gap-2"><button type="button" disabled={busy} onClick={() => setEditingId(null)} className="h-11 rounded-lg border border-gray-300 text-sm">취소</button><button type="submit" disabled={busy} className="h-11 rounded-lg bg-brand text-sm text-white disabled:opacity-50">저장</button></div>
                </form>
            </div>}
        </div>
    );
}

function InstructorSchedulePage() {
    const { classId } = useParams();
    return <InstructorSchedulePageContent key={classId} />;
}

export default InstructorSchedulePage;
