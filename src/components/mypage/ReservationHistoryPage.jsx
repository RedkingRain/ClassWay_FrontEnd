import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { authFetch } from '../../utils/auth.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { formatDateWithDay, formatTime, toDateKey } from '../../utils/format.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import { ReservationHistorySkeleton } from './OrderSkeletons.jsx';
import defaultBanner from '../../assets/classway-default-banner.webp';

const STATUS_FILTERS = [
    { value: 'ALL', label: '전체' },
    { value: 'UPCOMING', label: '예정·수강 가능' },
    { value: 'RUNNING', label: '진행 중' },
    { value: 'COMPLETED', label: '완료' },
];

const CLASS_TYPE_LABEL = {
    ONLINE: '온라인',
    OFFLINE: '오프라인',
};

const STUDY_STATUS_META = {
    READY: { label: '예정', className: 'text-amber-600' },
    POSSIBLE: { label: '수강 가능', className: 'text-point' },
    RUNNING: { label: '진행 중', className: 'text-point' },
    COMPLETED: { label: '완료', className: 'text-gray-500' },
};

function getStudyStatusMeta(item) {
    if (item.classType === 'ONLINE' && (item.studyStatus === 'COMPLETED' || item.isExpired)) {
        return { label: '수강 만료', className: 'text-gray-500' };
    }
    return STUDY_STATUS_META[item.studyStatus] ?? {
        label: item.studyStatus,
        className: 'text-gray-500',
    };
}

const PAGE_SIZE = 4;

// "2026-11-08T14:00:00" -> "2026.11.08 (일) 14:00"
function formatOfflineSchedule(startAt) {
    if (!startAt) return null;
    const dateKey = toDateKey(startAt);
    return `${formatDateWithDay(dateKey)} ${formatTime(startAt)}`;
}

// "2026-11-07" -> "11.07" (UTC 타임존 밀림 방지를 위해 문자열 직접 파싱)
function formatMonthDay(dateText) {
    if (!dateText || typeof dateText !== 'string') return '';
    const parts = dateText.split('-');
    if (parts.length !== 3) return '';
    return `${parts[1]}.${parts[2]}`;
}

function buildClassInfoText(item) {
    if (item.classType === 'OFFLINE') {
        const parts = [
            formatOfflineSchedule(item.startAt),
            item.region,
            item.quantity != null ? `${item.quantity}명` : null,
        ].filter(Boolean);
        return parts.join(' | ');
    }
    return `VOD ${item.lectureCount ?? 0}강`;
}

function ReservationHistoryPage() {
    const navigate = useNavigate();
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

    const [status, setStatus] = useState('ALL');
    const [page, setPage] = useState(0);
    const [reloadKey, setReloadKey] = useState(0);
    const [cancelTarget, setCancelTarget] = useState(null);

    const requestQuery = new URLSearchParams({
        status,
        page: String(page),
        size: String(PAGE_SIZE),
    }).toString();
    const requestKey = `${requestQuery}&_r=${reloadKey}`;

    const [loaded, setLoaded] = useState({
        key: null,
        reservationsPage: { content: [], number: 0, totalPages: 0, totalElements: 0, empty: true },
        errorMessage: '',
    });

    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;

        let ignore = false;

        authFetch(`/user/reservations?${requestQuery}`)
            .then((response) =>
                response.json().catch(() => ({})).then((result) => ({ ok: response.ok, result }))
            )
            .then(({ ok, result }) => {
                if (ignore) return;
                if (!ok || !result.success || !result.data) {
                    throw new Error(result.message || '예약 및 수강 내역을 불러오지 못했습니다.');
                }
                setLoaded({ key: requestKey, reservationsPage: result.data, errorMessage: '' });
            })
            .catch((error) => {
                if (ignore) return;
                setLoaded((prev) => ({
                    key: requestKey,
                    reservationsPage: prev.reservationsPage,
                    errorMessage: error.message || '예약 및 수강 내역을 불러오지 못했습니다.',
                }));
            });

        return () => {
            ignore = true;
        };
    }, [isAuthLoading, isAuthenticated, requestKey, requestQuery]);

    const isLoading = isAuthLoading || (isAuthenticated && loaded.key !== requestKey);
    const reservationsPage = loaded.reservationsPage;
    const errorMessage = isLoading ? '' : loaded.errorMessage;
    const reservations = reservationsPage.content ?? [];
    const totalPages = reservationsPage.totalPages ?? 0;

    // MyPageLayout 없이 단독 렌더링되더라도 비로그인 상태에서 스켈레톤이 유지되지 않도록 방어
    if (!isAuthLoading && !isAuthenticated) {
        return (
            <section className="py-20 text-center">
                <p className="text-sm text-gray-700">로그인 후 이용 가능한 서비스입니다.</p>
                <Link
                    to="/login"
                    className="mt-4 inline-block rounded-lg bg-brand px-6 py-2.5 text-sm font-medium text-white hover:bg-brand/90"
                >
                    로그인
                </Link>
            </section>
        );
    }

    function handleStatusChange(nextStatus) {
        setStatus(nextStatus);
        setPage(0);
    }

    function handleConfirmCancel() {
        if (!cancelTarget) return;
        const { orderNo, orderItemId } = cancelTarget;
        setCancelTarget(null);
        navigate(`/my/orders/${encodeURIComponent(orderNo)}/refund`, {
            state: { orderItemId },
        });
    }

    return (
        <section>
            <h1 className="text-2xl font-semibold text-gray-900">예약 · 수강 내역</h1>

            {/* 상단 상태 필터 탭 */}
            <div className="mt-6 flex flex-wrap items-center gap-2">
                {STATUS_FILTERS.map((filter) => {
                    const isActive = status === filter.value;
                    return (
                        <button
                            key={filter.value}
                            type="button"
                            onClick={() => handleStatusChange(filter.value)}
                            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                                isActive
                                    ? 'bg-brand text-white'
                                    : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                            {filter.label}
                        </button>
                    );
                })}
            </div>

            {/* 목록 본문 */}
            <div className="mt-6 border-t border-gray-200">
                {isLoading && <ReservationHistorySkeleton count={PAGE_SIZE} />}

                {!isLoading && errorMessage && (
                    <div className="py-16 text-center">
                        <p className="text-sm text-red-600">{errorMessage}</p>
                        <button
                            type="button"
                            onClick={() => setReloadKey((prev) => prev + 1)}
                            className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                            다시 시도
                        </button>
                    </div>
                )}

                {!isLoading && !errorMessage && reservations.length === 0 && (
                    <div className="py-20 text-center">
                        <p className="text-sm text-gray-500">
                            아직 예약하거나 수강 중인 클래스가 없습니다
                        </p>
                        <Link
                            to="/classes"
                            className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand/90"
                        >
                            클래스 둘러보기
                        </Link>
                    </div>
                )}

                {!isLoading && !errorMessage && reservations.length > 0 && (
                    <ul className="divide-y divide-gray-200">
                        {reservations.map((item) => {
                            const classTypeLabel = CLASS_TYPE_LABEL[item.classType] ?? item.classType;
                            const statusMeta = getStudyStatusMeta(item);
                            const classInfoText = buildClassInfoText(item);
                            const reviewAvailableDateText = formatMonthDay(item.reviewAvailableDate);
                            const showReviewDateNotice =
                                !item.hasReview && !item.reviewAvailable && Boolean(reviewAvailableDateText);
                            const canWriteReview = !item.hasReview && Boolean(item.reviewAvailable);
                            const studyPath = `/study/${encodeURIComponent(item.classId)}`;

                            return (
                                <li
                                    key={item.reservationId}
                                    className="flex flex-col justify-between gap-4 py-6 sm:flex-row sm:items-center"
                                >
                                    <div className="flex min-w-0 items-center gap-4">
                                        <img
                                            src={item.thumbnailUrl || defaultBanner}
                                            alt={item.title}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = defaultBanner;
                                            }}
                                            className="h-24 w-36 shrink-0 rounded-lg bg-gray-100 object-cover"
                                        />

                                        <div className="min-w-0">
                                            <p className="text-xs text-gray-500">
                                                {classTypeLabel}
                                                <span className="mx-1 text-gray-300">·</span>
                                                <span className={`font-semibold ${statusMeta.className}`}>
                                                    {statusMeta.label}
                                                </span>
                                            </p>

                                            {item.isExpired ? (
                                                <p className="mt-1 truncate text-base font-semibold text-gray-900">
                                                    {item.title}
                                                </p>
                                            ) : (
                                                <Link
                                                    to={studyPath}
                                                    className="mt-1 block truncate text-base font-semibold text-gray-900 hover:underline"
                                                >
                                                    {item.title}
                                                </Link>
                                            )}

                                            <p className="mt-1 truncate text-xs text-gray-500">
                                                {classInfoText}
                                                {showReviewDateNotice &&
                                                    ` | 후기 ${reviewAvailableDateText}부터 작성 가능`}
                                            </p>

                                            {item.newNoticeCount > 0 && (
                                                <p className="mt-1.5 text-xs font-medium text-point">
                                                    강의실 새 공지 {item.newNoticeCount}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 flex-row items-center justify-end gap-2 sm:flex-col sm:items-end">
                                        <button
                                            type="button"
                                            disabled={Boolean(item.isExpired)}
                                            onClick={() => navigate(studyPath)}
                                            className="h-9 min-w-[96px] rounded-lg bg-brand px-4 text-xs font-medium text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
                                        >
                                            강의실
                                        </button>

                                        <div className="flex items-center gap-2">
                                            {item.refundable === true && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setCancelTarget({
                                                            orderNo: item.orderNo,
                                                            orderItemId: item.orderItemId,
                                                        })
                                                    }
                                                    className="h-9 min-w-[96px] rounded-lg border border-gray-300 bg-white px-4 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                                                >
                                                    수강 취소
                                                </button>
                                            )}

                                            {item.hasReview ? (
                                                <span className="flex h-9 min-w-[96px] items-center justify-center text-xs text-gray-500">작성 완료</span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={!canWriteReview}
                                                    onClick={() => navigate(`/my/classes/${encodeURIComponent(item.reservationId)}/review`)}
                                                    className="h-9 min-w-[96px] rounded-lg border border-gray-300 bg-white px-4 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400"
                                                >
                                                    후기 작성
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            {/* 페이징 (4건 기준) */}
            {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                        type="button"
                        disabled={isLoading || page === 0}
                        onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                        aria-label="이전 페이지"
                        className="rounded-lg border border-gray-200 p-2 text-gray-600 disabled:opacity-40"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => (
                        <button
                            key={idx}
                            type="button"
                            disabled={isLoading}
                            onClick={() => setPage(idx)}
                            className={`h-8 w-8 rounded-lg text-xs font-medium disabled:opacity-50 ${
                                page === idx
                                    ? 'bg-brand text-white'
                                    : 'text-gray-600 hover:bg-gray-100'
                            }`}
                        >
                            {idx + 1}
                        </button>
                    ))}
                    <button
                        type="button"
                        disabled={isLoading || page >= totalPages - 1}
                        onClick={() => setPage((prev) => Math.min(totalPages - 1, prev + 1))}
                        aria-label="다음 페이지"
                        className="rounded-lg border border-gray-200 p-2 text-gray-600 disabled:opacity-40"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            )}

            {cancelTarget && (
                <ConfirmModal
                    message="수강을 취소하시겠습니까?"
                    cancelLabel="아니요"
                    confirmLabel="예"
                    onCancel={() => setCancelTarget(null)}
                    onConfirm={handleConfirmCancel}
                />
            )}
        </section>
    );
}

export default ReservationHistoryPage;
