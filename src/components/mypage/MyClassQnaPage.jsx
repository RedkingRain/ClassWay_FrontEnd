import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authFetch } from '../../utils/auth.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import Pagination from '../common/Pagination.jsx';
import { formatDate } from '../../utils/format.js';

const PAGE_SIZE = 10;

function InquiryListSkeleton() {
    return <div className="mt-4 animate-pulse divide-y divide-gray-200" aria-label="문의 목록 불러오는 중">
        {Array.from({ length: 3 }, (_, i) => <div key={i} className="flex gap-5 py-7">
            <div className="h-4 w-4 rounded bg-gray-200" /><div className="flex-1 space-y-3">
                <div className="h-4 w-2/5 rounded bg-gray-200" /><div className="h-4 w-full rounded bg-gray-100" />
            </div>
        </div>)}
    </div>;
}

function MyClassQnaPage() {
    const { user, isAuthenticated, isLoading } = useAuth();
    if (!isAuthenticated) return isLoading ? <InquiryListSkeleton /> : null;
    return <AuthenticatedClassQnaPage key={user.userId} />;
}

function AuthenticatedClassQnaPage() {
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const [page, setPage] = useState(1);
    const [reloadKey, setReloadKey] = useState(0);
    const [loaded, setLoaded] = useState({ key: '', data: null, error: '' });
    const [selectedIds, setSelectedIds] = useState([]);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const requestKey = `${page}:${reloadKey}`;

    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;
        let ignore = false;
        authFetch(`/user/qnas?page=${page - 1}&size=${PAGE_SIZE}`)
            .then(async (response) => {
                const result = await response.json().catch(() => ({}));
                if (!response.ok || !result.success || !result.data) throw new Error(result.message || '문의를 불러오지 못했습니다.');
                return result.data;
            })
            .then((data) => {
                if (ignore) return;
                if (page > Math.max(1, data.totalPages ?? 0)) { setPage(Math.max(1, data.totalPages ?? 0)); return; }
                setLoaded({ key: requestKey, data, error: '' });
            })
            .catch((error) => { if (!ignore) setLoaded({ key: requestKey, data: null, error: error.message }); });
        return () => { ignore = true; };
    }, [isAuthLoading, isAuthenticated, page, reloadKey, requestKey]);

    const isLoading = isAuthLoading || (isAuthenticated && loaded.key !== requestKey);
    const qnas = loaded.data?.content ?? [];
    const totalPages = loaded.data?.totalPages ?? 0;
    const allSelected = qnas.length > 0 && qnas.every((qna) => selectedIds.includes(qna.qnaId));

    async function deleteSelected() {
        if (isDeleting || selectedIds.length === 0) return;
        setIsDeleting(true); setDeleteError('');
        try {
            const response = await authFetch('/user/qnas', { method: 'DELETE', body: JSON.stringify({ qnaIds: selectedIds }) });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '문의를 삭제하지 못했습니다.');
            setConfirmOpen(false); setSelectedIds([]); setReloadKey((key) => key + 1);
        } catch (error) { setConfirmOpen(false); setDeleteError(error.message || '문의를 삭제하지 못했습니다.'); }
        finally { setIsDeleting(false); }
    }

    return <div>
        <div className="mt-5 flex items-center justify-between gap-4 border-b border-gray-200 pb-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={allSelected} disabled={isLoading || qnas.length === 0}
                    onChange={() => setSelectedIds(allSelected ? [] : qnas.map((qna) => qna.qnaId))} className="h-4 w-4 accent-brand" />전체 선택
            </label>
            <button type="button" onClick={() => setConfirmOpen(true)} disabled={selectedIds.length === 0 || isLoading}
                className="rounded-lg border border-brand px-4 py-2.5 text-sm text-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400">문의 삭제</button>
        </div>
        {deleteError && <p role="alert" className="mt-4 text-sm text-red-600">{deleteError}</p>}
        {isLoading ? <InquiryListSkeleton /> : loaded.error ? <div className="py-16 text-center">
            <p role="alert" className="text-sm text-red-600">{loaded.error}</p>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm">다시 시도</button>
        </div> : qnas.length === 0 ? <div className="py-16 text-center text-sm text-gray-500">남긴 문의가 없습니다.</div> :
            <ul className="mt-4 divide-y divide-gray-200">
                {qnas.map((qna) => <li key={qna.qnaId} className="flex gap-5 py-7">
                    <input type="checkbox" aria-label={`${qna.classTitle} 문의 선택`} checked={selectedIds.includes(qna.qnaId)}
                        onChange={() => setSelectedIds((ids) => ids.includes(qna.qnaId) ? ids.filter((id) => id !== qna.qnaId) : [...ids, qna.qnaId])}
                        className="mt-1 h-4 w-4 shrink-0 accent-brand" />
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <Link to={`/classes/${qna.classId}`} className="text-[15px] font-semibold text-gray-900 hover:text-brand">{qna.classTitle}</Link>
                            <span className={`text-[13px] ${qna.answer ? 'text-gray-500' : 'text-green-600'}`}>{qna.answer ? '답변 완료' : '답변 대기'}</span>
                            <time className="text-xs text-gray-500">{formatDate(qna.createdAt)}</time>
                            {qna.isSecret && <span className="text-xs text-gray-600">비밀글</span>}
                        </div>
                        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-gray-900"><span className="mr-3 font-semibold">Q.</span>{qna.question}</p>
                        {qna.answer && <div className="mt-4 rounded-lg bg-gray-50 px-4 py-3">
                            <p className="text-xs text-gray-500">A. <span className="ml-2">강사 답변</span></p>
                            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{qna.answer}</p>
                        </div>}
                    </div>
                </li>)}
            </ul>}
        {!isLoading && !loaded.error && totalPages > 1 && <Pagination page={page} totalPages={totalPages} onChange={(next) => { setSelectedIds([]); setPage(next); }} />}
        {/*TODO :: ConfirmModal 내 Confirm 버튼 빨갛게 (#D14343)*/}
        {confirmOpen && <ConfirmModal title={`선택한 문의 ${selectedIds.length}개를 삭제하시겠습니까?`} message="삭제한 문의는 되돌릴 수 없습니다."
            cancelLabel="취소" confirmLabel={isDeleting ? '삭제 중...' : '삭제'}
            onCancel={() => { if (!isDeleting) setConfirmOpen(false); }} onConfirm={deleteSelected} />}
    </div>;
}

export default MyClassQnaPage;
