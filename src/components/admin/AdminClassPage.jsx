import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { authFetch } from '../../utils/auth.js';
import Dropdown from '../common/Dropdown.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import AlertModal from '../common/AlertModal.jsx';

const PAGE_SIZE = 10;
const STATUS_OPTIONS = [
    { value: '', label: '전체 상태' },
    { value: 'PENDING', label: '승인 대기' },
    { value: 'PUBLISHED', label: '공개' },
    { value: 'HIDDEN', label: '비공개' },
    { value: 'STOPPED', label: '판매 중지' },
];

async function requestAdminClass(path, options) {
    const response = await authFetch(path, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) {
        const error = new Error(result.message || '요청을 처리하지 못했습니다.');
        error.status = response.status;
        throw error;
    }
    return result.data;
}

function ClassListSkeleton() {
    return (
        <div role="status" aria-label="클래스 목록 불러오는 중" className="animate-pulse divide-y divide-gray-100">
            {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="flex items-center gap-4 py-4">
                    <div className="h-14 w-20 shrink-0 rounded bg-gray-200" />
                    <div className="flex-1 space-y-2"><div className="h-4 w-48 rounded bg-gray-200" /><div className="h-3 w-28 rounded bg-gray-100" /></div>
                    <div className="hidden h-4 w-20 rounded bg-gray-100 sm:block" />
                    <div className="hidden h-4 w-20 rounded bg-gray-100 md:block" />
                    <div className="h-8 w-24 rounded bg-gray-100" />
                </div>
            ))}
        </div>
    );
}

function Pagination({ page, totalPages, onChange }) {
    const start = Math.floor(page / 5) * 5;
    const numbers = Array.from({ length: Math.min(5, totalPages - start) }, (_, index) => start + index);
    return (
        <nav aria-label="클래스 목록 페이지" className="mt-7 flex items-center justify-center gap-2 text-sm">
            <button type="button" disabled={page === 0} onClick={() => onChange(page - 1)} className="flex items-center gap-1 px-2 py-2 disabled:text-gray-300"><ChevronLeft size={16} /> 이전</button>
            {numbers.map((number) => (
                <button key={number} type="button" aria-current={number === page ? 'page' : undefined} onClick={() => onChange(number)} className={`h-9 min-w-9 rounded-lg px-2 ${number === page ? 'bg-brand font-semibold text-white' : 'text-gray-700 hover:bg-gray-100'}`}>{number + 1}</button>
            ))}
            <button type="button" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)} className="flex items-center gap-1 px-2 py-2 disabled:text-gray-300">다음 <ChevronRight size={16} /></button>
        </nav>
    );
}

function AdminClassPage() {
    const [category, setCategory] = useState('');
    const [status, setStatus] = useState('');
    const [input, setInput] = useState('');
    const [keyword, setKeyword] = useState('');
    const [page, setPage] = useState(0);
    const [reloadKey, setReloadKey] = useState(0);
    const [list, setList] = useState({ key: null, state: 'loading', data: null, message: '' });
    const [categories, setCategories] = useState([]);
    const [pending, setPending] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [alert, setAlert] = useState(null);

    const queryKey = `${category}:${status}:${keyword}:${page}:${reloadKey}`;
    const viewState = list.key === queryKey ? list.state : 'loading';

    useEffect(() => {
        const timer = setTimeout(() => { setKeyword(input.trim()); setPage(0); }, 300);
        return () => clearTimeout(timer);
    }, [input]);

    useEffect(() => {
        let ignore = false;
        const params = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE) });
        if (category) params.set('categoryId', category);
        if (status) params.set('status', status);
        if (keyword) params.set('keyword', keyword);
        requestAdminClass(`/admin/classes?${params}`)
            .then((data) => {
                if (ignore) return;
                if (data.classes.length === 0 && data.totalPages > 0 && page >= data.totalPages) {
                    setPage(data.totalPages - 1);
                    return;
                }
                setCategories(data.categories);
                setList({ key: queryKey, state: 'done', data, message: '' });
            })
            .catch((error) => { if (!ignore) setList({ key: queryKey, state: 'error', data: null, message: error.message }); });
        return () => { ignore = true; };
    }, [category, status, keyword, page, queryKey]);

    function chooseStatus(clazz, nextStatus) {
        if (!nextStatus || nextStatus === clazz.status) return;
        setPending({ classId: clazz.classId, title: clazz.title, classType: clazz.classType,
            fromStatus: clazz.status, toStatus: nextStatus,
            upcomingReservationCount: clazz.upcomingReservationCount });
    }

    async function confirmStatus() {
        if (!pending || submitting) return;
        setSubmitting(true);
        try {
            await requestAdminClass(`/admin/classes/${pending.classId}/status`, {
                method: 'PATCH', body: JSON.stringify({ fromStatus: pending.fromStatus, toStatus: pending.toStatus }),
            });
            setPending(null);
            setReloadKey((value) => value + 1);
        } catch (error) {
            setPending(null);
            setAlert({ message: error.status === 409 ? '다른 관리자가 이미 상태를 바꿨거나 전환할 수 없는 상태입니다.\n' +
                  '최신 상태를 다시 불러와 주세요.' : error.message });
            setReloadKey((value) => value + 1);
        } finally {
            setSubmitting(false);
        }
    }

    const categoryOptions = [{ value: '', label: '전체 카테고리' }, ...categories.map((item) => ({ value: String(item.categoryId), label: item.name }))];
    const confirmLabel = pending?.toStatus === 'DRAFT'
        ? '반려'
        : pending?.fromStatus === 'PENDING' && pending.toStatus === 'HIDDEN'
            ? '승인'
            : STATUS_OPTIONS.find((option) => option.value === pending?.toStatus)?.label ?? '확인';
    const description = pending?.toStatus === 'STOPPED'
        ? '신규 예약과 결제가 막히고, 강사가 다시 판매할 수 없습니다.\n' +
      (pending.classType === 'OFFLINE'
          ? `예정된 회차의 예약 ${pending.upcomingReservationCount}건은 전액 자동 환불되고 예약자와 강사에게 알림이 발송됩니다.`
          : '이미 결제한 수강생은 계속 수강할 수 있으며 강사에게 알림이 발송됩니다.')
        : pending?.toStatus === 'HIDDEN' && pending.fromStatus === 'PENDING'
            ? '승인 후 비공개 상태로 게시되고 강사에게 결과가 안내됩니다.'
            : pending?.toStatus === 'DRAFT'
                ? '게시 신청을 반려하고 임시저장 상태로 돌립니다. 강사에게 결과가 안내됩니다.'
                : `${pending?.title} 클래스의 게시 상태를 변경하시겠습니까?`;

    return (
        <section className="min-w-0 flex-1 pb-16">
            <h1 className="text-2xl font-bold text-gray-900">클래스 관리</h1>
            <p className="mt-2 text-sm text-gray-500">전체 클래스의 게시 · 판매 상태를 관리합니다.</p>
            <div className="mt-7 flex flex-wrap items-center gap-2">
                <Dropdown label="카테고리" value={category} options={categoryOptions} onChange={(value) => { setCategory(value); setPage(0); }} className="w-44" />
                <Dropdown label="게시 상태" value={status} options={STATUS_OPTIONS} onChange={(value) => { setStatus(value); setPage(0); }} className="w-40" />
                <label className="flex min-w-52 flex-1 items-center gap-2 rounded-lg border border-gray-300 px-3 focus-within:border-brand">
                    <Search size={17} className="text-gray-400" aria-hidden="true" />
                    <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="클래스명 또는 강사명 검색" aria-label="클래스명 또는 강사명 검색" className="w-full py-2.5 text-sm outline-none" />
                </label>
            </div>
            <p className="mt-5 mb-3 text-sm text-gray-700">검색 결과 {viewState === 'done' ? list.data.totalCount : '…'}개</p>
            <div className="overflow-x-auto overflow-y-visible">
                <div className="min-w-[730px] border-t border-gray-900">
                    <div className="grid grid-cols-[minmax(230px,1fr)_90px_90px_90px_150px] gap-3 border-b border-gray-200 px-3 py-3 text-xs text-gray-500">
                        <span>클래스</span><span>강사</span><span>카테고리</span><span>게시 상태</span><span>상태 변경</span>
                    </div>
                    {viewState === 'loading' && <ClassListSkeleton />}
                    {viewState === 'error' && <div className="py-16 text-center text-sm text-gray-600">{list.message}<button type="button" onClick={() => setReloadKey((value) => value + 1)} className="ml-2 font-semibold text-brand">다시 시도</button></div>}
                    {viewState === 'done' && list.data.classes.length === 0 && <p className="py-16 text-center text-sm text-gray-500">검색 결과가 없습니다.</p>}
                    {viewState === 'done' && list.data.classes.map((clazz) => (
                        <div key={clazz.classId} className="grid grid-cols-[minmax(230px,1fr)_90px_90px_90px_150px] items-center gap-3 border-b border-gray-100 px-3 py-3 text-sm">
                            <div className="flex min-w-0 items-center gap-3">
                                {clazz.thumbnailUrl ? <img src={clazz.thumbnailUrl} alt="" className="h-14 w-20 shrink-0 rounded object-cover" /> : <div className="h-14 w-20 shrink-0 rounded bg-gray-100" />}
                                <div className="min-w-0">{clazz.status === 'PUBLISHED' ? (
                                    <Link to={`/classes/${clazz.classId}`} className="block truncate font-medium text-gray-900 hover:text-brand hover:underline" title={`${clazz.title} 상세 보기`}>{clazz.title}</Link>
                                ) : (
                                    <p className="truncate font-medium text-gray-900" title={clazz.title}>{clazz.title}</p>
                                )}<p className="mt-1 text-xs text-gray-500">{clazz.classType === 'OFFLINE' ? '오프라인 · 예약 ' : '온라인 · 수강생 '}{clazz.reservationCount}명</p></div>
                            </div>
                            <span className="truncate text-gray-700" title={clazz.tutorName}>{clazz.tutorName}</span>
                            <span className="truncate text-gray-700" title={clazz.categoryName}>{clazz.categoryName}</span>
                            <span className={clazz.status === 'PUBLISHED' ? 'font-medium text-green-700' : clazz.status === 'STOPPED' ? 'font-medium text-red-600' : 'text-gray-600'}>{STATUS_OPTIONS.find((option) => option.value === clazz.status)?.label}</span>
                            {clazz.status === 'PENDING' ? (
                                <div className="flex justify-center gap-2"><button type="button" onClick={() => chooseStatus(clazz, 'DRAFT')} className="h-9 rounded-lg border border-red-500 bg-white px-3 text-xs font-medium text-red-600 transition hover:bg-red-50">반려</button><button type="button" onClick={() => chooseStatus(clazz, 'HIDDEN')} className="h-9 rounded-lg bg-brand px-3 text-xs font-medium text-white transition hover:bg-brand/90">승인</button></div>
                            ) : (
                                <Dropdown small label={`${clazz.title} 상태 변경`} value={clazz.status} options={[
                                    { value: clazz.status, label: '상태 변경' },
                                    ...(clazz.status === 'STOPPED'
                                        ? [
                                            { value: 'PUBLISHED', label: '공개' },
                                            { value: 'HIDDEN', label: '비공개' },
                                        ]
                                        : [
                                            { value: clazz.status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED', label: clazz.status === 'PUBLISHED' ? '비공개' : '공개' },
                                            { value: 'STOPPED', label: '판매 중지' },
                                        ]),
                                ]} onChange={(value) => chooseStatus(clazz, value)} className="whitespace-nowrap" portalMenu id={`class-status-${clazz.classId}`} />
                            )}
                        </div>
                    ))}
                </div>
            </div>
            {viewState === 'done' && list.data.totalPages > 1 && <Pagination page={page} totalPages={list.data.totalPages} onChange={setPage} />}

            {/* TODO :: ConfirmModal 내 Confirm 버튼 빨갛게 (#DC2626)*/}
            {pending && <ConfirmModal title={`${pending.title} 상태 변경`} message={description} confirmLabel={submitting ? '처리 중...' : confirmLabel} onCancel={() => { if (!submitting) setPending(null); }} onConfirm={confirmStatus} cancelLabel="취소"/>}
            {/* TODO :: AlertModal 내 새로고침 버튼 추가*/}
            <AlertModal isOpen={Boolean(alert)} title="상태 변경 실패" message={alert?.message} onClose={() => setAlert(null)} />
        </section>
    );
}

export default AdminClassPage;
