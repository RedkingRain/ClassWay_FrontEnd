import { useEffect, useState } from 'react';
import { authFetch } from '../../utils/auth.js';
import { Search } from 'lucide-react';
import Dropdown from '../common/Dropdown.jsx';

const STATUS_OPTIONS = [
    { value: 'ALL', label: '전체 상태' },
    { value: 'RESERVED', label: '예약 완료' },
    { value: 'COMPLETED', label: '수강 완료' },
    { value: 'CANCELED', label: '취소' },
    { value: 'EXPIRED', label: '기간 만료' },
];

const STATUS_LABELS = Object.fromEntries(STATUS_OPTIONS.map(({ value, label }) => [value, label]));

function studentStatus(student) {
    if (student.reservationStatus === 'CANCELED' && student.orderItemStatus === 'REFUNDED') return '예약 취소 · 환불 완료';
    if (student.reservationStatus === 'RESERVED' && student.orderItemStatus === 'PAID') return '결제 완료 · 예약 확정';
    return STATUS_LABELS[student.reservationStatus] || student.reservationStatus;
}

function InstructorStudentsPanel({ classId, scheduleId, offline = false }) {
    const [name, setName] = useState('');
    const [searchName, setSearchName] = useState('');
    const [status, setStatus] = useState('ALL');
    const [reloadKey, setReloadKey] = useState(0);
    const [state, setState] = useState({ loading: true, students: [], error: '' });

    useEffect(() => {
        if (offline && !scheduleId) {
            return;
        }
        let ignore = false;
        const params = new URLSearchParams({ status });
        if (scheduleId) params.set('scheduleId', String(scheduleId));
        if (searchName) params.set('name', searchName);
        authFetch(`/tutor/classes/${classId}/students?${params}`)
            .then(async (response) => {
                const result = await response.json().catch(() => ({}));
                if (!response.ok || !result.success) throw new Error(result.message || '수강생을 불러오지 못했습니다.');
                if (!ignore) setState({ loading: false, students: result.data?.students ?? [], error: '' });
            })
            .catch((error) => {
                if (!ignore) setState({ loading: false, students: [], error: error.message });
            });
        return () => { ignore = true; };
    }, [classId, scheduleId, offline, searchName, status, reloadKey]);

    if (offline && !scheduleId) {
        return <p className="py-12 text-center text-sm text-gray-500">조회할 회차를 선택해 주세요.</p>;
    }

    return (
        <section className={offline ? 'mt-12' : 'mt-8'}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1a1a1a] pb-4">
                <h2 className="text-lg font-semibold">{offline ? '예약자 목록' : '수강생 목록'} <span className="text-sm font-normal text-gray-500">{state.loading ? '' : `${state.students.length}명`}</span></h2>
                <div className="flex flex-wrap items-center gap-2">
                <form onSubmit={(event) => { event.preventDefault(); setState({ loading: true, students: [], error: '' }); setSearchName(name.trim()); setReloadKey((key) => key + 1); }} className="flex h-10 w-[168px] items-center gap-1 rounded-lg border border-[#cfcfcf] px-3">
                    <button type="submit" aria-label="이름 검색" className="shrink-0 text-gray-500 hover:text-brand"><Search size={16} aria-hidden="true" /></button>
                    <input value={name} onChange={(event) => setName(event.target.value)} placeholder="이름 검색" aria-label="이름 검색"
                        className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
                </form>
                <Dropdown options={STATUS_OPTIONS} value={status} onChange={(value) => { setState({ loading: true, students: [], error: '' }); setSearchName(name.trim()); setStatus(value); setReloadKey((key) => key + 1); }} className="w-[130px]" label="예약 상태" />
                </div>
            </div>
            {state.error && <p role="alert" className="mt-4 text-sm text-red-600">{state.error}</p>}
            <div className="overflow-x-auto">
                <table className="w-full min-w-[580px] text-left text-sm">
                    <thead className="border-b border-gray-200 text-gray-500">
                        <tr><th className="px-4 py-4 font-normal">{offline ? '예약자' : '수강생'}</th><th className="px-4 py-4 font-normal">인원</th><th className="px-4 py-4 font-normal">연락처</th><th className="px-4 py-4 font-normal">상태</th></tr>
                    </thead>
                    <tbody>
                        {state.loading ? Array.from({ length: 3 }, (_, index) => (
                            <tr key={index} className="border-b border-gray-100"><td colSpan={4} className="px-4 py-4"><div className="h-5 animate-pulse rounded bg-gray-100" /></td></tr>
                        )) : state.students.map((student) => (
                            <tr key={student.reservationId} className={`border-b border-gray-100 ${student.reservationStatus === 'CANCELED' ? 'text-gray-400' : ''}`}>
                                <td className={`px-4 py-6 font-medium ${student.reservationStatus === 'CANCELED' ? 'text-gray-400' : 'text-gray-900'}`}>{student.name}
                                    {student.reservedAt && <p className={`mt-1 text-xs font-normal ${student.reservationStatus === 'CANCELED' ? 'text-gray-300' : 'text-gray-500'}`}>{student.reservedAt.slice(5, 7)}.{student.reservedAt.slice(8, 10)} 예약</p>}
                                </td>
                                <td className="px-4 py-6">{student.quantity}명</td>
                                <td className="px-4 py-6">{student.phone || '-'}</td>
                                <td className="px-4 py-6">{studentStatus(student)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {!state.loading && !state.error && state.students.length === 0 && <p className="py-12 text-center text-sm text-gray-500">{offline ? '조회된 예약자가 없습니다.' : '조회된 수강생이 없습니다.'}</p>}
            </div>
        </section>
    );
}

export default InstructorStudentsPanel;
