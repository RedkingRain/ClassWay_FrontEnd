import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { authFetch } from '../../utils/auth.js';
import Dropdown from './Dropdown.jsx';

const PERIODS = [
    { value: 'WEEK', label: '최근 7일' },
    { value: 'MONTH', label: '최근 1개월' },
    { value: 'QUARTER', label: '최근 3개월' },
    { value: 'YEAR', label: '최근 1년' },
];

const number = (value) => Number(value || 0).toLocaleString('ko-KR');
const money = (value) => `${number(value)}원`;
const shortDate = (value) => value?.replaceAll('-', '.') ?? '-';
const classDate = (value) => {
    const date = new Date(`${value.slice(0, 10)}T00:00:00`);
    return `${Number(value.slice(5, 7))}.${Number(value.slice(8, 10))} (${['일', '월', '화', '수', '목', '금', '토'][date.getDay()]})`;
};

function groupChart(days, period) {
    if (!days?.length) return [];
    const groupCount = period === 'WEEK' ? days.length : period === 'MONTH' ? 4 : period === 'QUARTER' ? 3 : 12;
    const groups = Array.from({ length: groupCount }, (_, index) => ({
        label: period === 'WEEK' ? `${Number(days[index].date.slice(8))}일`
            : period === 'MONTH' ? `${index + 1}주` : `${index + 1}개월`,
        reservations: 0,
        revenue: 0,
    }));
    for (const [index, day] of days.entries()) {
        const group = groups[Math.min(groupCount - 1, Math.floor(index * groupCount / days.length))];
        group.reservations += day.reservations;
        group.revenue += day.revenue;
    }
    return groups;
}

function TrendChart({ days, period, type }) {
    const groups = useMemo(() => groupChart(days, period), [days, period]);
    const values = groups.map((group) => group[type]);
    const latestDataIndex = values.reduce((latest, value, index) => value !== 0 ? index : latest, -1);
    const max = Math.max(0, ...values);
    const min = Math.min(0, ...values);
    const range = Math.max(1, max - min);
    const width = 800;
    const height = 220;
    const chartTop = 20;
    const chartHeight = 180;
    const y = (value) => max === 0 && min === 0 ? chartTop + chartHeight
        : chartTop + (max - value) / range * chartHeight;
    const zeroY = y(0);
    const step = width / Math.max(groups.length, 1);
    const points = values.map((value, index) => `${Math.round(step * (index + 0.5))},${Math.round(y(value))}`).join(' ');

    return <div className="border-b border-gray-100 pb-6">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={type === 'revenue' ? '기간별 매출 그래프' : '기간별 예약 건수 그래프'}
            className="h-56 w-full overflow-visible">
            {[0, 1, 2, 3].map((line) => <line key={line} x1="0" x2={width} y1={40 + line * 48} y2={40 + line * 48} stroke="#eeeeee" />)}
            {min < 0 && <line x1="0" x2={width} y1={zeroY} y2={zeroY} stroke="#9ca3af" />}
            {values.map((value, index) => {
                const barHeight = Math.abs(y(value) - zeroY);
                const x = step * (index + 0.5) - Math.min(42, step * 0.27);
                return <g key={`${groups[index].label}-${index}`}>
                    <rect x={x} y={Math.min(y(value), zeroY)} width={Math.min(84, step * 0.54)} height={barHeight}
                        fill={index === latestDataIndex ? '#16a34a' : '#cee5d5'} />
                    <title>{`${groups[index].label}: ${type === 'revenue' ? money(groups[index].revenue) : `${number(groups[index].reservations)}건`}`}</title>
                </g>;
            })}
            {points && <polyline points={points} fill="none" stroke="#133621" strokeWidth="2" />}
            {values.map((value, index) => <circle key={index} cx={step * (index + 0.5)} cy={y(value)}
                r="4" fill="white" stroke="#133621" strokeWidth="2" />)}
        </svg>
        <div className="flex justify-around gap-1 text-center text-xs text-gray-500">
            {groups.map((group, index) => <span key={`${group.label}-${index}`} className="min-w-0 flex-1">{group.label}</span>)}
        </div>
        <div className="mt-5 flex items-center gap-4 text-xs text-gray-600"><span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-[#cee5d5]" />{type === 'revenue' ? '매출' : '예약 건수'}</span><span>― 추이</span></div>
    </div>;
}

function MetricCard({ label, metric, amount = false, subtitle }) {
    const delta = (metric?.value ?? 0) - (metric?.previous ?? 0);
    const detailColor = subtitle ? 'text-[#8a8a8a]' : delta < 0 ? 'text-red-600' : delta > 0 ? 'text-green-600' : 'text-gray-500';
    return <div className="min-w-0 flex-1 border-r border-gray-100 px-4 py-5 first:pl-0 last:border-r-0">
        <p className="text-xs text-gray-600">{label}</p>
        <p className="mt-2 text-xl font-bold text-gray-900">{amount ? money(metric?.value) : `${number(metric?.value)}${label === '예약 건수' ? '건' : '명'}`}</p>
        <p className={`mt-1 text-xs ${detailColor}`}>{subtitle || `이전 기간보다 ${delta > 0 ? '+' : ''}${amount ? money(delta) : `${number(delta)}${label === '예약 건수' ? '건' : '명'}`}`}</p>
    </div>;
}

function ActionCard({ label, action, detail }) {
    return <Link to={action?.path ?? '#'} className="min-w-0 flex-1 rounded-lg border border-gray-200 p-5 hover:border-brand">
        <p className="text-sm text-gray-600">{label}</p>
        <p className="mt-2 text-2xl font-bold">{number(action?.count)}<span className="ml-1 text-sm font-medium">건</span></p>
        <p className="mt-1 text-xs text-gray-500">{detail ?? action?.detail}</p>
        <p className="mt-2 text-xs font-semibold text-brand">바로 가기 ›</p>
    </Link>;
}

function OperationsDashboard({ mode }) {
    const admin = mode === 'admin';
    const [period, setPeriod] = useState('MONTH');
    const [classId, setClassId] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [loaded, setLoaded] = useState({ key: '', data: null, error: '' });
    const key = `${period}:${classId}:${reloadKey}`;

    useEffect(() => {
        let ignore = false;
        const params = new URLSearchParams({ period });
        if (classId) params.set('classId', classId);
        const path = `${admin ? '/admin' : '/tutor'}/statistics?${params}`;
        async function load() {
            for (let attempt = 0; attempt < 3; attempt += 1) {
                try {
                    const response = await authFetch(path);
                    const result = await response.json().catch(() => ({}));
                    if (!response.ok || !result.success) {
                        const failure = new Error(result.message || '통계를 불러오지 못했습니다.');
                        failure.status = response.status;
                        throw failure;
                    }
                    if (!ignore) setLoaded({ key, data: result.data, error: '' });
                    return;
                } catch (error) {
                    if (ignore) return;
                    if (attempt === 2 || (error.status && error.status < 500)) {
                        setLoaded((previous) => ({ key, data: previous.data, error: error.message, attempts: attempt + 1 }));
                        return;
                    }
                }
            }
        }
        load();
        return () => { ignore = true; };
    }, [admin, period, classId, reloadKey, key]);

    const loading = loaded.key !== key;
    const data = loading ? null : loaded.data;
    const overview = data ?? loaded.data;
    const actions = Object.fromEntries((overview?.actions ?? []).map((action) => [action.key, action]));
    const metrics = data?.metrics ?? {};
    const empty = data && (metrics.reservations?.value ?? 0) === 0 && (metrics.revenue?.value ?? 0) === 0
        && (!admin || Boolean(classId) || (metrics.newMembers?.value ?? 0) === 0);
    const chartType = admin ? 'revenue' : 'reservations';

    return <section className="min-w-0 flex-1 pb-16">
        <h1 className="text-2xl font-bold">{admin ? '운영 통계' : '운영 현황'}</h1>
        <p className="mt-4 text-sm text-gray-600">{admin ? '서비스 전체의 예약 · 매출 · 회원 현황을 확인합니다.' : '내 클래스의 예약 · 수강 · 매출 흐름을 한눈에 확인합니다.'}</p>
        <div className="mt-8 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">처리할 일</h2>
            <button type="button" onClick={() => setReloadKey((value) => value + 1)} disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-600 hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="처리할 일 새로고침">
                <RefreshCw size={14} aria-hidden="true" className={loading ? 'animate-spin' : ''} />새로고침
            </button>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            {!overview && loading ? <div role="status" aria-label="처리할 일 불러오는 중" className="h-32 w-full animate-pulse rounded-lg bg-gray-100" />
                : !overview ? <p className="text-sm text-gray-500">처리할 일을 불러오지 못했습니다.</p>
                    : admin ? <>
                <ActionCard label="강사 승인 대기" action={actions.TUTOR} />
                <ActionCard label="미답변 고객 문의" action={actions.INQUIRY} />
                <ActionCard label="환불 실패" action={actions.REFUND} />
            </> : <>
                <ActionCard label="답변 대기 문의" action={actions.INQUIRY} detail="클래스 Q&A · 강의 질문" />
                <div className="min-w-0 flex-[2] rounded-lg border border-gray-200 p-5">
                    <div className="flex justify-between gap-2"><h3 className="text-sm font-medium">다가오는 수업</h3><Link to={overview?.upcoming?.length ? `/instructor/classes/${overview.upcoming[0].classId}/schedules` : '/instructor/classes'} className="text-xs text-brand">회차 관리 ›</Link></div>
                    {overview?.upcoming?.length ? overview.upcoming.map((item) => <div key={`${item.classId}-${item.startAt}`} className="mt-3 flex flex-wrap justify-between gap-2 border-b border-gray-100 pb-2 text-xs">
                        <span>{classDate(item.startAt)} {item.startAt.slice(11, 16)}</span>
                        <span className="truncate">{item.title}</span><span className="text-gray-500">예약 {item.reserved} / 정원 {item.capacity}</span>
                    </div>) : <p className="mt-4 text-xs text-gray-500">예정된 수업이 없습니다.</p>}
                </div>
            </>}
        </div>

        <div className="mt-9 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="조회 기간">
                {PERIODS.map((item) => <button key={item.value} type="button" aria-pressed={period === item.value}
                    onClick={() => setPeriod(item.value)} className={`rounded-full border px-4 py-2 text-xs ${period === item.value ? 'border-brand bg-brand text-white' : 'border-gray-300 text-gray-700'}`}>{item.label}</button>)}
            </div>
            <Dropdown label="클래스" searchable className="w-full sm:min-w-[240px] sm:max-w-[520px] sm:flex-1" value={classId} onChange={setClassId}
                options={[{ value: '', label: '전체 클래스' }, ...(data?.classOptions ?? loaded.data?.classOptions ?? []).map((item) => ({ value: String(item.classId), label: item.title }))]} />
        </div>
        {loading ? <div role="status" aria-label="운영 통계 불러오는 중" className="mt-7 animate-pulse space-y-5">
            <div className="h-24 rounded bg-gray-100" /><div className="h-64 rounded bg-gray-100" /><div className="h-32 rounded bg-gray-100" />
        </div> : loaded.error ? <div role="alert" className="mt-10 border-t border-gray-200 py-16 text-center">
            <p className="font-medium">통계를 불러오지 못했습니다</p><p className="mt-2 text-sm text-gray-500">{!admin && loaded.attempts === 3 ? '잠시 후 다시 시도해 주세요. (자동 재시도 3회 실패)' : '잠시 후 다시 시도해 주세요.'}</p>
            <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="mt-5 rounded-lg border border-brand px-4 py-2 text-sm text-brand">다시 시도</button>
        </div> : <>
            <div className="mt-7 flex flex-col border-y border-gray-900 sm:flex-row">
                <MetricCard label="예약 건수" metric={metrics.reservations} />
                {admin ? <><MetricCard label="매출" metric={metrics.revenue} amount /><MetricCard label="신규 회원" metric={metrics.newMembers} />
                    <MetricCard label="전체 회원" metric={metrics.totalMembers} subtitle="탈퇴 · 비활성 제외" /></>
                    : <><MetricCard label="수강 인원" metric={metrics.learners} /><MetricCard label="매출" metric={metrics.revenue} amount /></>}
            </div>
            <div className="mt-10 flex items-center justify-between border-b border-gray-900 pb-4"><h2 className="text-lg font-semibold">기간별 {admin ? '매출' : '예약 건수'}</h2>
                <p className="text-xs text-gray-500">{shortDate(data.from)} ~ {shortDate(data.to)}{admin ? ' · 취소 · 환불 반영' : ''}</p></div>
            {empty ? <div className="py-16 text-center"><p className="font-medium">{admin && classId ? '선택한 클래스의 예약 · 매출 데이터가 없습니다' : admin ? '선택한 기간에 집계된 데이터가 없습니다' : '선택한 기간에 예약 데이터가 없습니다'}</p>
                <p className="mt-2 text-xs text-gray-500">예약 {number(metrics.reservations?.value)}건 · {admin ? `매출 ${money(metrics.revenue?.value)} · 신규 회원 ${number(metrics.newMembers?.value)}명` : `수강 인원 ${number(metrics.learners?.value)}명 · 매출 ${money(metrics.revenue?.value)}`}</p></div>
                : <TrendChart days={data.chart} period={period} type={chartType} />}
            {admin ? <div className="mt-10 grid gap-10 md:grid-cols-2">
                <div><h2 className="border-b border-gray-900 pb-4 text-lg font-semibold">회원 현황</h2>
                    {data.members.map((item) => <div key={item.name} className="flex items-center justify-between border-b border-gray-100 py-4 text-sm"><span>{item.name}</span><strong>{number(item.count)}명</strong></div>)}
                </div><div><h2 className="border-b border-gray-900 pb-4 text-lg font-semibold">카테고리별 예약</h2>
                    {data.categories.length ? data.categories.map((item, index) => <div key={item.name} className="flex justify-between border-b border-gray-100 py-4 text-sm"><span>{index + 1}. {item.name}</span><strong>{number(item.count)}건</strong></div>)
                        : <p className="py-6 text-sm text-gray-500">예약 내역이 없습니다.</p>}</div>
            </div> : <div className="mt-10"><h2 className="border-b border-gray-900 pb-4 text-lg font-semibold">클래스별 현황</h2>
                <div className="grid grid-cols-[minmax(0,1fr)_70px_80px_100px] gap-3 border-b border-gray-200 py-4 text-xs text-gray-500"><span>클래스</span><span>예약</span><span>수강 인원</span><span>매출</span></div>
                {data.classes.length ? data.classes.map((row) => <div key={row.classId} className="grid grid-cols-[minmax(0,1fr)_70px_80px_100px] gap-3 border-b border-gray-100 py-5 text-xs">
                    <div className="min-w-0"><Link to={row.classType === 'OFFLINE' ? `/instructor/classes/${row.classId}/schedules` : `/instructor/classes/${row.classId}/lectures`} className="block truncate font-medium hover:text-brand">{row.title}</Link>
                        <span className="text-gray-500">{row.classType === 'OFFLINE' ? '오프라인' : '온라인'}</span></div>
                    <span>{number(row.reservations)}건</span><span>{number(row.learners)}명</span><span>{money(row.revenue)}</span>
                </div>) : <p className="py-10 text-center text-sm text-gray-500">클래스별 내역이 없습니다.</p>}
            </div>}
        </>}
    </section>;
}

export default OperationsDashboard;
