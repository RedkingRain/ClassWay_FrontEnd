import { useEffect, useState } from 'react';
import { authFetch } from '../../utils/auth.js';
import { formatDate } from '../../utils/format.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import Pagination from '../common/Pagination.jsx';

const PAGE_SIZE = 10;

function ReviewListSkeleton() {
    return (
        <ul role="status" aria-label="내 후기 불러오는 중" className="animate-pulse divide-y divide-gray-200">
            {Array.from({ length: 3 }, (_, index) => (
                <li key={index} className="flex gap-5 py-7">
                    <div className="mt-1 h-5 w-5 rounded bg-gray-200" />
                    <div className="flex-1 space-y-3">
                        <div className="h-4 w-2/5 rounded bg-gray-200" />
                        <div className="h-4 w-24 rounded bg-gray-100" />
                        <div className="h-4 w-4/5 rounded bg-gray-100" />
                    </div>
                </li>
            ))}
        </ul>
    );
}

function MyReviewPage() {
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
        authFetch(`/user/reviews?page=${page - 1}&size=${PAGE_SIZE}`)
            .then(async (response) => {
                const result = await response.json().catch(() => ({}));
                if (!response.ok || !result.success || !result.data) {
                    throw new Error(result.message || '후기를 불러오지 못했습니다.');
                }
                return result.data;
            })
            .then((data) => {
                if (ignore) return;
                const lastPage = Math.max(1, data.totalPages ?? 0);
                if (page > lastPage) {
                    setPage(lastPage);
                    return;
                }
                setLoaded({ key: requestKey, data, error: '' });
            })
            .catch((error) => {
                if (!ignore) setLoaded({ key: requestKey, data: null, error: error.message });
            });
        return () => { ignore = true; };
    }, [isAuthLoading, isAuthenticated, page, reloadKey, requestKey]);

    const isLoading = isAuthLoading || (isAuthenticated && loaded.key !== requestKey);
    const reviews = loaded.data?.content ?? [];
    const totalPages = loaded.data?.totalPages ?? 0;
    const allSelected = reviews.length > 0 && reviews.every((review) => selectedIds.includes(review.reviewId));

    function changePage(nextPage) {
        setSelectedIds([]);
        setDeleteError('');
        setPage(nextPage);
    }

    function toggleAll() {
        setSelectedIds(allSelected ? [] : reviews.map((review) => review.reviewId));
    }

    function toggleOne(reviewId) {
        setSelectedIds((previous) => previous.includes(reviewId)
            ? previous.filter((id) => id !== reviewId) : [...previous, reviewId]);
    }

    async function deleteSelected() {
        if (isDeleting || selectedIds.length === 0) return;
        setIsDeleting(true);
        setDeleteError('');
        try {
            const response = await authFetch('/user/reviews', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reviewIds: selectedIds }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '후기를 삭제하지 못했습니다.');
            setConfirmOpen(false);
            setSelectedIds([]);
            setReloadKey((value) => value + 1);
        } catch (error) {
            setConfirmOpen(false);
            setDeleteError(error.message || '후기를 삭제하지 못했습니다.');
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div>
            <div className="mt-5 flex items-center justify-between gap-4 border-b border-gray-200 pb-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={allSelected} onChange={toggleAll}
                        disabled={isLoading || reviews.length === 0} className="h-4 w-4 accent-brand" />
                    전체 선택
                </label>
                <button type="button" onClick={() => setConfirmOpen(true)} disabled={selectedIds.length === 0 || isLoading}
                    className="rounded-lg border border-brand px-4 py-2.5 text-sm text-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400">
                    후기 삭제
                </button>
            </div>

            {deleteError && <p role="alert" className="mt-4 text-sm text-red-600">{deleteError}</p>}
            {isLoading ? <ReviewListSkeleton /> : loaded.error ? (
                <div className="py-16 text-center">
                    <p role="alert" className="text-sm text-red-600">{loaded.error}</p>
                    <button type="button" onClick={() => setReloadKey((value) => value + 1)}
                        className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm">다시 시도</button>
                </div>
            ) : reviews.length === 0 ? (
                <p className="py-16 text-center text-sm text-gray-500">작성한 후기가 없습니다.</p>
            ) : (
                <ul className="divide-y divide-gray-200">
                    {reviews.map((review) => (
                        <li key={review.reviewId} className="flex gap-5 py-7">
                            <input type="checkbox" aria-label={`${review.classTitle} 후기 선택`}
                                checked={selectedIds.includes(review.reviewId)} onChange={() => toggleOne(review.reviewId)}
                                className="mt-1 h-4 w-4 shrink-0 accent-brand" />
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-medium text-gray-900">{review.classTitle}</span>
                                    <span className="text-xs text-gray-500">{formatDate(review.createdAt)}</span>
                                </div>
                                <p aria-label={`${review.rating}점`} className="mt-3 text-[15px] leading-[15px] tracking-[0.95px] text-point">
                                    {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                                </p>
                                <p className="mt-3 whitespace-pre-wrap break-words text-sm text-gray-700">{review.content}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {!isLoading && !loaded.error && totalPages > 1 && (
                <Pagination page={page} totalPages={totalPages} onChange={changePage} />
            )}
            {confirmOpen && (
                // TODO :: ConfirmModal 내 Confirm 버튼 빨갛게 (#DC2626)
                <ConfirmModal title={`선택한 후기 ${selectedIds.length}개를 삭제하시겠습니까?`}
                    message="삭제한 후기는 되돌릴 수 없습니다." cancelLabel="취소"
                    confirmLabel={isDeleting ? '삭제 중...' : '삭제'}
                    onCancel={() => { if (!isDeleting) setConfirmOpen(false); }} onConfirm={deleteSelected} />
            )}
        </div>
    );
}

export default MyReviewPage;
