import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { authFetch } from '../../utils/auth.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { formatDate, toDateKey } from '../../utils/format.js';
import Dropdown from '../common/Dropdown.jsx';
import AlertModal from '../common/AlertModal.jsx';
import { PaymentHistorySkeleton } from './OrderSkeletons.jsx';
import defaultBanner from '../../assets/classway-default-banner.webp';

// 1-A 결정: 부분취소(PARTIAL_REFUNDED)는 결제완료 탭에 포함
const STATUS_FILTERS = [
    { value: 'ALL', label: '전체' },
    { value: 'PAID', label: '결제완료' },
    { value: 'CANCELED', label: '결제취소' },
];

const RANGE_OPTIONS = [
    { value: '3M', label: '최근 3개월' },
    { value: '6M', label: '최근 6개월' },
    { value: 'CUSTOM', label: '사용자 지정' },
];

// 상태별 배지 텍스트 및 스타일
const ORDER_STATUS_META = {
    PAID: { label: '결제완료', className: 'text-point' },
    PARTIAL_REFUNDED: { label: '부분취소', className: 'text-amber-600' },
    REFUNDED: { label: '결제취소', className: 'text-gray-400' },
    CANCELED: { label: '결제취소', className: 'text-gray-400' },
};

const PAGE_SIZE = 8;

// 기준일(오늘)로부터 N개월 전 날짜키("YYYY-MM-DD") 계산
function getMonthsAgoKey(months) {
    const date = new Date();
    date.setMonth(date.getMonth() - months);
    return toDateKey(date);
}

function PaymentHistoryPage() {
    const navigate = useNavigate();
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const todayKey = toDateKey(new Date());

    // 조회 필터 상태
    const [status, setStatus] = useState('ALL');
    const [rangeType, setRangeType] = useState('3M');
    const [fromDate, setFromDate] = useState(() => getMonthsAgoKey(3));
    const [toDate, setToDate] = useState(todayKey);
    // 실제 API 호출에 반영되는 확정 기간 (사용자 지정은 '조회' 클릭 시에만 갱신)
    const [appliedDates, setAppliedDates] = useState(() => ({
        from: getMonthsAgoKey(3),
        to: todayKey,
    }));
    const [page, setPage] = useState(0);
    const [reloadKey, setReloadKey] = useState(0);

    // 목록 조회 상태 (요청 키와 함께 저장해 effect 내 동기 setState 없이 로딩 상태 파생)
    const requestQuery = new URLSearchParams({
        fromOrderedAt: appliedDates.from,
        toOrderedAt: appliedDates.to,
        status,
        page: String(page),
        size: String(PAGE_SIZE),
    }).toString();
    const requestKey = `${requestQuery}&_r=${reloadKey}`;

    const [loaded, setLoaded] = useState({
        key: null,
        ordersPage: { content: [], number: 0, totalPages: 0, totalElements: 0 },
        errorMessage: '',
    });
    const [alertMessage, setAlertMessage] = useState('');

    // GET /payment/orders 호출 (인증 복구 완료 후 실행)
    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;

        let ignore = false;

        authFetch(`/payment/orders?${requestQuery}`)
            .then((response) =>
                response.json().catch(() => ({})).then((result) => ({ ok: response.ok, result }))
            )
            .then(({ ok, result }) => {
                if (ignore) return;
                if (!ok || !result.success || !result.data) {
                    throw new Error(result.message || '결제 내역을 불러오지 못했습니다.');
                }
                setLoaded({ key: requestKey, ordersPage: result.data, errorMessage: '' });
            })
            .catch((error) => {
                if (ignore) return;
                setLoaded((prev) => ({
                    key: requestKey,
                    ordersPage: prev.ordersPage,
                    errorMessage: error.message || '결제 내역을 불러오지 못했습니다.',
                }));
            });

        return () => {
            ignore = true;
        };
    }, [isAuthLoading, isAuthenticated, requestKey, requestQuery]);

    const isLoading = isAuthLoading || loaded.key !== requestKey;
    const ordersPage = loaded.ordersPage;
    const errorMessage = isLoading ? '' : loaded.errorMessage;

    // 결제 상태 탭 변경 시 첫 페이지부터 즉시 조회
    function handleStatusChange(nextStatus) {
        setStatus(nextStatus);
        setPage(0);
    }

    // 조회 범위 콤보박스 변경
    function handleRangeChange(nextRange) {
        setRangeType(nextRange);
        if (nextRange === '3M' || nextRange === '6M') {
            const months = nextRange === '3M' ? 3 : 6;
            const nextFrom = getMonthsAgoKey(months);
            setFromDate(nextFrom);
            setToDate(todayKey);
            setAppliedDates({ from: nextFrom, to: todayKey });
            setPage(0);
        } else {
            // 사용자 지정 선택 시 기본값: 3개월 전 ~ 오늘 (조회 버튼 누르기 전까지는 API 미호출)
            setFromDate(getMonthsAgoKey(3));
            setToDate(todayKey);
        }
    }

    // 사용자 지정 기간 '조회' 버튼 클릭
    function handleCustomSearch() {
        if (!fromDate || !toDate) {
            setAlertMessage('조회 시작일과 종료일을 모두 선택해 주세요.');
            return;
        }
        if (fromDate > toDate) {
            setAlertMessage('시작일은 종료일보다 이후일 수 없습니다.');
            return;
        }
        setAppliedDates({ from: fromDate, to: toDate });
        setPage(0);
    }

    const orders = ordersPage.content ?? [];
    const totalPages = ordersPage.totalPages ?? 0;

    return (
        <section>
            <h1 className="text-2xl font-semibold text-gray-900">결제 내역</h1>

            {/* 상단 필터 영역: 상태 버튼 + 조회 범위 + 내역 다운로드 */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    {STATUS_FILTERS.map((item) => {
                        const isActive = status === item.value;
                        return (
                            <button
                                key={item.value}
                                type="button"
                                onClick={() => handleStatusChange(item.value)}
                                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                                    isActive
                                        ? 'bg-brand text-white'
                                        : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                                }`}
                            >
                                {item.label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* 사용자 지정 선택 시 콤보박스 좌측에 기간 입력 UI 표시 */}
                    {rangeType === 'CUSTOM' && (
                        <div className="flex items-center gap-1.5">
                            <input
                                type="date"
                                aria-label="조회 시작일"
                                value={fromDate}
                                max={toDate || todayKey}
                                onChange={(e) => setFromDate(e.target.value)}
                                className="h-9 rounded-lg border border-gray-300 px-2.5 text-xs text-gray-700 outline-none focus:border-brand"
                            />
                            <span className="text-xs text-gray-400">~</span>
                            <input
                                type="date"
                                aria-label="조회 종료일"
                                value={toDate}
                                min={fromDate}
                                max={todayKey}
                                onChange={(e) => setToDate(e.target.value)}
                                className="h-9 rounded-lg border border-gray-300 px-2.5 text-xs text-gray-700 outline-none focus:border-brand"
                            />
                            <button
                                type="button"
                                onClick={handleCustomSearch}
                                className="h-9 rounded-lg bg-brand px-3 text-xs font-medium text-white hover:bg-brand/90"
                            >
                                조회
                            </button>
                        </div>
                    )}

                    <Dropdown
                        options={RANGE_OPTIONS}
                        value={rangeType}
                        onChange={handleRangeChange}
                        small
                        label="조회 범위"
                        className="w-32 shrink-0 whitespace-nowrap"
                    />

                    {/* 추후 개발 기능 */}
                    <button
                        type="button"
                        onClick={() => setAlertMessage('개발 되지 않은 기능입니다.')}
                        className="flex h-9 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                        <Download size={14} aria-hidden="true" />
                        내역 다운로드
                    </button>
                </div>
            </div>

            {/* 목록 본문 */}
            <div className="mt-6 border-t border-gray-200">
                {isLoading && <PaymentHistorySkeleton count={4} />}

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

                {!isLoading && !errorMessage && orders.length === 0 && (
                    <div className="py-20 text-center">
                        <p className="text-sm text-gray-500">결제 내역이 없습니다</p>
                        <Link
                            to="/classes"
                            className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand/90"
                        >
                            클래스 둘러보기
                        </Link>
                    </div>
                )}

                {!isLoading && !errorMessage && orders.length > 0 && (
                    <ul className="divide-y divide-gray-200">
                        {orders.map((order) => {
                            const statusMeta = ORDER_STATUS_META[order.status] ?? {
                                label: order.status,
                                className: 'text-gray-500',
                            };
                            const isAllCanceled =
                                order.status === 'REFUNDED' || order.status === 'CANCELED';

                            return (
                                <li key={order.orderNo} className="py-6">
                                    {/* 주문 헤더: 날짜 · 주문번호 / 상세 주문 보기 */}
                                    <div className="flex items-center justify-between text-xs text-gray-500">
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold text-gray-900">
                                                {formatDate(order.orderedAt)}
                                            </span>
                                            <span>주문번호 {order.orderNo}</span>
                                        </div>
                                        <Link
                                            to={`/my/orders/${encodeURIComponent(order.orderNo)}`}
                                            className="flex items-center gap-0.5 text-gray-600 hover:text-brand"
                                        >
                                            상세 주문 보기
                                            <ChevronRight size={14} aria-hidden="true" />
                                        </Link>
                                    </div>

                                    {/* 주문 카드 본문 */}
                                    <div className="mt-3 flex items-center justify-between gap-4">
                                        <div className="flex min-w-0 items-center gap-4">
                                            <img
                                                src={order.thumbnailUrl || defaultBanner}
                                                alt={order.orderName}
                                                className="h-20 w-28 shrink-0 rounded-lg bg-gray-100 object-cover"
                                            />
                                            <div className="min-w-0">
                                                <p className={`text-xs font-semibold ${statusMeta.className}`}>
                                                    {statusMeta.label}
                                                </p>
                                                <Link
                                                    to={`/my/orders/${encodeURIComponent(order.orderNo)}`}
                                                    className="mt-1 block truncate text-base font-semibold text-gray-900 hover:underline"
                                                >
                                                    {order.orderName}
                                                </Link>
                                                {/* 2-A: 결제유형 및 취소일자 표시 */}
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {order.orderType || '-'}
                                                    {order.canceledAt &&
                                                        ` · 환불 완료 (${formatDate(order.canceledAt)})`}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 flex-col items-end gap-2">
                                            <span
                                                className={`text-base font-bold ${
                                                    isAllCanceled
                                                        ? 'text-gray-400 line-through'
                                                        : 'text-gray-900'
                                                }`}
                                            >
                                                {Number(order.finalAmount).toLocaleString()}원
                                            </span>

                                            {/* 2-A: 전체 취소 상태일 때만 취소·환불 신청 버튼 숨김 */}
                                            {!isAllCanceled && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        navigate(
                                                            `/my/orders/${encodeURIComponent(order.orderNo)}/refund`
                                                        )
                                                    }
                                                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                                                >
                                                    취소 · 환불 신청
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

            {/* 페이징 (8건 기준) */}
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

            <AlertModal
                isOpen={Boolean(alertMessage)}
                title="안내"
                message={alertMessage}
                onClose={() => setAlertMessage('')}
            />
        </section>
    );
}

export default PaymentHistoryPage;
