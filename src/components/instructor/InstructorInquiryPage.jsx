import { useEffect, useRef, useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { authFetch } from '../../utils/auth.js';
import { formatDate } from '../../utils/format.js';
import Dropdown from '../common/Dropdown.jsx';
import Pagination from '../common/Pagination.jsx';
import InstructorProfileTabs from './InstructorProfileTabs.jsx';

const PAGE_SIZE = 10;

function InstructorInquiryPage() {
    const { tutorStatus } = useOutletContext();
    const { user } = useAuth();
    const [status, setStatus] = useState('ALL');
    const [type, setType] = useState('ALL');
    const [page, setPage] = useState(1);
    const [loaded, setLoaded] = useState({ data: null, error: '' });
    const [reloadKey, setReloadKey] = useState(0);
    const [editingId, setEditingId] = useState(null);
    const [answer, setAnswer] = useState('');
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');
    const listRef = useRef(null);

    useEffect(() => {
        if (tutorStatus !== 'APPROVED' || !user) return;
        let ignore = false;
        const query = new URLSearchParams({ status, type, page: String(page - 1), size: String(PAGE_SIZE) });
        authFetch(`/tutor/qnas?${query}`).then(async (response) => {
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success || !result.data?.qnas) throw new Error(result.message || '문의 목록을 불러오지 못했습니다.');
            return result.data;
        }).then((data) => {
            if (ignore) return;
            if (page > 1 && page > data.qnas.totalPages) { setPage(Math.max(data.qnas.totalPages, 1)); return; }
            setLoaded({ ownerId: user.userId, data, error: '' });
        }).catch((error) => { if (!ignore) setLoaded({ ownerId: user.userId, data: null, error: error.message }); });
        return () => { ignore = true; };
    }, [tutorStatus, user, status, type, page, reloadKey]);

    function changeFilter(key, value) {
        if (key === 'status') setStatus(value); else setType(value);
        setPage(1); setEditingId(null); setSaveError(''); setLoaded({ data: null, error: '' });
    }

    function changePage(nextPage) {
        setPage(nextPage); setEditingId(null); setSaveError(''); setLoaded({ data: null, error: '' });
        listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function edit(qna) {
        if (editingId === qna.qnaId) { setEditingId(null); setSaveError(''); return; }
        setEditingId(qna.qnaId); setAnswer(qna.answer || ''); setSaveError('');
    }

    async function save(qna) {
        if (saving || !answer.trim()) return;
        setSaving(true); setSaveError('');
        try {
            const response = await authFetch(`/tutor/qnas/${qna.qnaId}/answer`, {
                method: qna.answer === null ? 'POST' : 'PATCH',
                body: JSON.stringify({ answer: answer.trim() }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '답변을 저장하지 못했습니다.');
            setEditingId(null); setLoaded({ data: null, error: '' }); setReloadKey((key) => key + 1);
        } catch (error) { setSaveError(error.message); } finally { setSaving(false); }
    }

    const data = loaded.ownerId === user?.userId ? loaded.data : null;
    const loadError = loaded.ownerId === user?.userId ? loaded.error : '';
    const statusOptions = [
        { value: 'ALL', label: '전체', count: data?.waitingCount },
        { value: 'WAITING', label: '답변 대기', count: data?.waitingCount },
        { value: 'ANSWERED', label: '답변 완료' },
    ];
    const typeOptions = [
        { value: 'ALL', label: '전체' },
        { value: 'CLASS', label: '클래스 Q&A', count: data?.classWaitingCount },
        { value: 'LECTURE', label: '강의 질문', count: data?.lectureWaitingCount },
    ];

    return <section className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold text-[#1a1a1a]">프로필 · 문의 관리</h1>
        <InstructorProfileTabs />
        {tutorStatus !== 'APPROVED' ? <p className="mt-10 text-sm text-[#5c5c5c]">강사 승인 후 이용할 수 있습니다.</p>
            : <div ref={listRef} className="mt-12 scroll-mt-6">
                <div className="mb-7 flex flex-wrap gap-2">
                    <Dropdown options={statusOptions} value={status} onChange={(value) => changeFilter('status', value)}
                        label="답변 상태" prefix="답변 상태" className="w-44" />
                    <Dropdown options={typeOptions} value={type} onChange={(value) => changeFilter('type', value)}
                        label="문의 유형" prefix="문의 유형" className="w-48" />
                </div>
                {!data && !loadError ? <ul role="status" aria-label="문의 목록 불러오는 중" className="animate-pulse divide-y divide-[#eee] border-t border-[#1a1a1a]">
                    {Array.from({ length: 3 }, (_, index) => <li key={index} className="space-y-3 py-7"><div className="h-4 w-3/4 rounded bg-gray-200" /><div className="h-5 w-1/2 rounded bg-gray-100" /></li>)}
                </ul> : loadError ? <p role="alert" className="border-t border-[#1a1a1a] py-7 text-sm text-red-600">{loadError}
                    <button type="button" onClick={() => { setLoaded({ data: null, error: '' }); setReloadKey((key) => key + 1); }} className="ml-3 underline">다시 시도</button>
                </p> : data.qnas.content.length === 0 ? <p className="border-t border-[#1a1a1a] py-12 text-center text-sm text-[#5c5c5c]">문의 내역이 없습니다.</p>
                    : <ul className="border-t border-[#1a1a1a]">
                        {data.qnas.content.map((qna) => <li key={qna.qnaId} className="border-b border-[#eee] py-7">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#8a8a8a]">
                                    <span className={qna.answer === null ? 'font-medium text-point' : ''}>{qna.answer === null ? '답변 대기' : '답변 완료'}</span>
                                    <span className="text-[#cfcfcf]">|</span>
                                    <span className="font-semibold">{qna.lectureId ? '강의 질문' : '클래스 Q&A'}</span>
                                    <span>| {qna.classTitle}{qna.lectureTitle ? ` > ${qna.lectureTitle}` : ''}</span>
                                    <span className="text-[#cfcfcf]">|</span><span>{qna.writerNickname}</span>
                                    <span className="text-[#cfcfcf]">|</span><span>{formatDate(qna.createdAt)}</span>
                                    {qna.secret && <span className="inline-flex items-center gap-1"><LockKeyhole size={12} aria-hidden="true" />비밀글</span>}
                                </div>
                                <button type="button" onClick={() => edit(qna)} disabled={saving}
                                    className="shrink-0 rounded-lg border border-[#cfcfcf] px-4 py-2 text-[13px] text-[#1a1a1a] disabled:opacity-50">
                                    {editingId === qna.qnaId ? '닫기' : qna.answer === null ? '답변하기' : '답변 수정'}
                                </button>
                            </div>
                            <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-6 text-[#1a1a1a]">{qna.question}</p>
                            {editingId === qna.qnaId ? <div className="mt-4">
                                <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} rows={4}
                                    aria-label="답변" placeholder="답변을 입력하세요" className="w-full rounded-lg border border-[#cfcfcf] px-4 py-3 text-sm" />
                                {saveError && <p role="alert" className="mt-2 text-sm text-red-600">{saveError}</p>}
                                <div className="mt-2 flex justify-end gap-2">
                                    <button type="button" onClick={() => edit(qna)} disabled={saving} className="rounded-lg border border-[#cfcfcf] px-4 py-2.5 text-sm">취소</button>
                                    <button type="button" onClick={() => save(qna)} disabled={saving || !answer.trim()}
                                        className="rounded-lg bg-brand px-4 py-2.5 text-sm text-white disabled:opacity-50">{saving ? '저장 중...' : qna.answer === null ? '답변 등록' : '답변 수정'}</button>
                                </div>
                            </div> : qna.answer !== null && <div className="mt-4 flex gap-3 rounded-lg bg-[#f5f5f5] px-[18px] py-4">
                                <span className="font-semibold text-brand">A.</span>
                                <div className="min-w-0"><p className="text-xs text-[#8a8a8a]">내 답변</p><p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#1a1a1a]">{qna.answer}</p></div>
                            </div>}
                        </li>)}
                    </ul>}
                {data && data.qnas.totalPages > 1 && <Pagination page={page} totalPages={data.qnas.totalPages} onChange={changePage} />}
            </div>}
    </section>;
}

export default InstructorInquiryPage;
