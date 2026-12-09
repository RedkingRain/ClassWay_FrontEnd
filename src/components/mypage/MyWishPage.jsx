import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { authFetch } from '../../utils/auth.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import Pagination from '../common/Pagination.jsx';

const PAGE_SIZE = 12;

function WishListSkeleton() {
    return (
        <div className="mt-4 grid animate-pulse grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4" aria-label="찜 목록 불러오는 중">
            {Array.from({ length: 4 }, (_, index) => (
                <div key={index}>
                    <div className="aspect-[4/3] rounded-lg bg-gray-200" />
                    <div className="mt-3 h-3 w-3/4 rounded bg-gray-100" />
                    <div className="mt-2 h-4 w-full rounded bg-gray-200" />
                    <div className="mt-2 h-4 w-1/2 rounded bg-gray-100" />
                </div>
            ))}
        </div>
    );
}

function MyWishPage() {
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
        authFetch(`/user/wishes?page=${page - 1}&size=${PAGE_SIZE}`)
            .then(async (response) => {
                const result = await response.json().catch(() => ({}));
                if (!response.ok || !result.success || !result.data) {
                    throw new Error(result.message || '찜 목록을 불러오지 못했습니다.');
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
    const wishes = loaded.data?.content ?? [];
    const totalPages = loaded.data?.totalPages ?? 0;
    const allSelected = wishes.length > 0 && wishes.every((wish) => selectedIds.includes(wish.classId));

    function toggleOne(classId) {
        setSelectedIds((previous) => previous.includes(classId)
            ? previous.filter((id) => id !== classId) : [...previous, classId]);
    }

    function changePage(nextPage) {
        setSelectedIds([]);
        setDeleteError('');
        setPage(nextPage);
    }

    async function deleteSelected() {
        if (isDeleting || selectedIds.length === 0) return;
        setIsDeleting(true);
        setDeleteError('');
        try {
            const response = await authFetch('/user/wishes', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ classIds: selectedIds }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '찜을 해제하지 못했습니다.');
            setConfirmOpen(false);
            setSelectedIds([]);
            setReloadKey((value) => value + 1);
        } catch (error) {
            setConfirmOpen(false);
            setDeleteError(error.message || '찜을 해제하지 못했습니다.');
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div>
            <div className="mt-5 flex items-center justify-between gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-900">
                    <input type="checkbox" checked={allSelected}
                        onChange={() => setSelectedIds(allSelected ? [] : wishes.map((wish) => wish.classId))}
                        disabled={isLoading || wishes.length === 0} className="h-[18px] w-[18px] accent-brand" />
                    전체 선택
                </label>
                <button type="button" onClick={() => setConfirmOpen(true)} disabled={selectedIds.length === 0 || isLoading}
                    className="rounded-lg border border-brand px-3.5 py-2.5 text-sm text-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400">
                    찜 해제
                </button>
            </div>

            {deleteError && <p role="alert" className="mt-4 text-sm text-red-600">{deleteError}</p>}
            {isLoading ? <WishListSkeleton /> : loaded.error ? (
                <div className="py-16 text-center">
                    <p role="alert" className="text-sm text-red-600">{loaded.error}</p>
                    <button type="button" onClick={() => setReloadKey((value) => value + 1)}
                        className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm">다시 시도</button>
                </div>
            ) : wishes.length === 0 ? (
                <div className="mx-auto mt-5 max-w-sm rounded-xl border border-gray-200 px-6 py-7 text-center">
                    <p className="text-[15px] font-semibold text-gray-900">찜한 클래스가 없습니다</p>
                    <p className="mt-2 text-[13px] text-gray-600">마음에 드는 클래스의 북마크를 눌러 보세요.</p>
                </div>
            ) : (
                <ul className="mt-4 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                    {wishes.map((wish) => {
                        const details = (
                            <>
                                <p className="mt-2 text-xs text-gray-600">
                                    {wish.categoryName} · {wish.classType === 'ONLINE' ? '온라인' : '오프라인'}
                                    {wish.classType === 'OFFLINE' && wish.region ? ` · ${wish.region}` : ''}
                                </p>
                                <p className="mt-2 line-clamp-2 text-[15px] font-medium text-gray-900">{wish.title}</p>
                                <p className="mt-2 text-[15px] font-semibold text-gray-900">
                                    {(wish.salePrice != null && wish.salePrice < wish.price ? wish.salePrice : wish.price).toLocaleString()}원
                                </p>
                            </>
                        );
                        return (
                            <li key={wish.classId} className="min-w-0">
                                <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-gray-100">
                                    <Link to={`/classes/${wish.classId}`} aria-label={`${wish.title} 상세 보기`} className="block h-full w-full">
                                        {wish.thumbnailUrl ? <img src={wish.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                                            : <span className="flex h-full items-center justify-center text-sm text-gray-400">이미지 준비 중</span>}
                                    </Link>
                                    <input type="checkbox" aria-label={`${wish.title} 선택`}
                                        checked={selectedIds.includes(wish.classId)} onChange={() => toggleOne(wish.classId)}
                                        className="absolute left-2.5 top-2.5 h-5 w-5 accent-brand" />
                                </div>
                                <Link to={`/classes/${wish.classId}`} className="block hover:text-brand">{details}</Link>
                            </li>
                        );
                    })}
                </ul>
            )}
            {!isLoading && !loaded.error && totalPages > 1 && (
                <Pagination page={page} totalPages={totalPages} onChange={changePage} />
            )}
            {confirmOpen && (
                <ConfirmModal message="찜 목록에서 해제하시겠습니까?" cancelLabel="취소"
                    confirmLabel={isDeleting ? '처리 중...' : '확인'}
                    onCancel={() => { if (!isDeleting) setConfirmOpen(false); }} onConfirm={deleteSelected} />
            )}
        </div>
    );
}

export default MyWishPage;
