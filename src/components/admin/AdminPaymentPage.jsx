import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { authFetch } from '../../utils/auth.js';
import Dropdown from '../common/Dropdown.jsx';
import Pagination from '../common/Pagination.jsx';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
    { value: 'ALL', label: '전체 상태' },
    { value: 'PENDING', label: '결제 대기' },
    { value: 'PAID', label: '결제 완료' },
    { value: 'PARTIAL_REFUNDED', label: '부분취소' },
    { value: 'REFUNDED', label: '환불 완료' },
    { value: 'FAILED', label: '결제 실패' },
    { value: 'CANCELED', label: '결제 취소' },
    { value: 'EXPIRED', label: '주문 만료' },
];

const STATUS_META = {
    PENDING: { label: '결제 대기', className: 'bg-blue-50 text-blue-700' },
    PAID: { label: '결제 완료', className: 'bg-emerald-50 text-point' },
    PARTIAL_REFUNDED: { label: '부분취소', className: 'bg-amber-50 text-amber-700' },
    REFUNDED: { label: '환불 완료', className: 'bg-gray-100 text-gray-700' },
    FAILED: { label: '결제 실패', className: 'bg-red-50 text-red-600' },
    CANCELED: { label: '결제 취소', className: 'bg-gray-100 text-gray-500' },
    EXPIRED: { label: '주문 만료', className: 'bg-gray-100 text-gray-400' },
    CANCEL_REQUESTED: { label: '취소 요청', className: 'bg-amber-50 text-amber-700' },
};

const formatDate = (value) => (value ? value.slice(0, 10).replaceAll('-', '.') : '-');

const formatDateTime = (value) =>
    value ? `${value.slice(0, 10).replaceAll('-', '.')} ${value.slice(11, 16)}` : '-';

const formatAmount = (amount) => `${Number(amount ?? 0).toLocaleString('ko-KR')}원`;

async function requestPaymentApi(path, options) {
    const response = await authFetch(path, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) {
        const error = new Error(result.message || '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        error.status = response.status;
        throw error;
    }
    return result.data;
}

function revealCardBottom(card) {
    if (card && card.getBoundingClientRect().bottom > window.innerHeight) {
        card.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
}

function StatusBadge({ status }) {
    const meta = STATUS_META[status] || { label: status || '-', className: 'bg-gray-100 text-gray-600' };
    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.className}`}>
            {meta.label}
        </span>
    );
}

function PaymentListSkeleton() {
    return Array.from({ length: PAGE_SIZE }, (_, index) => (
        <tr key={index} aria-hidden="true" className="h-[71px] animate-pulse border-b border-gray-100">
            <td className="px-3"><div className="h-4 w-36 rounded bg-gray-200" /></td>
            <td className="px-3"><div className="h-4 w-14 rounded bg-gray-100" /></td>
            <td className="px-3"><div className="h-4 w-4/5 rounded bg-gray-200" /></td>
            <td className="px-3"><div className="h-4 w-20 rounded bg-gray-200" /></td>
            <td className="px-3"><div className="h-4 w-20 rounded bg-gray-100" /></td>
            <td className="px-3"><div className="h-6 w-16 rounded-full bg-gray-100" /></td>
        </tr>
    ));
}

function PaymentDetailSkeleton() {
    return (
        <section
            role="status"
            aria-label="결제 상세 정보를 불러오는 중"
            className="mt-6 animate-pulse rounded-xl border border-gray-200 bg-white p-6 sm:p-8"
        >
            <div className="flex items-center justify-between border-b border-gray-100 pb-6">
                <div className="h-6 w-48 rounded bg-gray-200" />
                <div className="h-6 w-16 rounded-full bg-gray-100" />
            </div>

            <div className="grid gap-6 py-6 sm:grid-cols-3">
                {Array.from({ length: 3 }, (_, idx) => (
                    <div key={idx} className="space-y-2">
                        <div className="h-3.5 w-16 rounded bg-gray-100" />
                        <div className="h-5 w-28 rounded bg-gray-200" />
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-5">
                {Array.from({ length: 5 }, (_, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-2">
                        <div className="h-3.5 w-16 rounded bg-gray-200" />
                        <div className="h-5 w-20 rounded bg-gray-200" />
                    </div>
                ))}
            </div>

            <div className="mt-8">
                <div className="h-5 w-32 rounded bg-gray-200" />
                <div className="mt-4 divide-y divide-gray-100">
                    {Array.from({ length: 3 }, (_, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-4 py-3.5">
                            <div className="h-4 w-2/5 rounded bg-gray-200" />
                            <div className="h-4 w-32 rounded bg-gray-100" />
                            <div className="h-4 w-16 rounded bg-gray-200" />
                            <div className="h-6 w-16 rounded-full bg-gray-100" />
                        </div>
                    ))}
                </div>
            </div>

            <div className="mt-8">
                <div className="h-5 w-28 rounded bg-gray-200" />
                <div className="mt-4 space-y-3 rounded-xl bg-gray-50 p-5">
                    <div className="flex items-center justify-between">
                        <div className="h-4 w-44 rounded bg-gray-200" />
                        <div className="h-4 w-36 rounded bg-gray-100" />
                    </div>
                    <div className="h-3.5 w-60 rounded bg-gray-100" />
                    <div className="h-3.5 w-32 rounded bg-gray-200" />
                    <div className="h-3.5 w-48 rounded bg-gray-100" />
                </div>
            </div>
        </section>
    );
}

function PaymentOrderDetail({ detail, detailRef }) {
    const { orderSummary, orderItems = [], refundHistories = [] } = detail;

    const amountSummaries = [
        { label: '총 주문 금액', value: formatAmount(orderSummary.totalOrderAmount) },
        {
            label: '할인 금액',
            value: orderSummary.discountAmount > 0 ? `-${formatAmount(orderSummary.discountAmount)}` : '0원',
        },
        { label: '실 결제 금액', value: formatAmount(orderSummary.paidAmount) },
        { label: '누적 환불', value: formatAmount(orderSummary.totalRefundedAmount) },
        { label: '잔여 금액', value: formatAmount(orderSummary.remainingAmount) },
    ];

    return (
        <section
            ref={detailRef}
            tabIndex={-1}
            aria-label={`주문 ${orderSummary.orderNo} 상세 정보`}
            className="mt-6 scroll-mt-6 rounded-xl border border-gray-200 bg-white p-6 sm:p-8"
        >
            {/* 1. 주문 헤더 */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-6">
                <h2 className="text-lg font-semibold text-gray-900">주문 {orderSummary.orderNo}</h2>
                <StatusBadge status={orderSummary.status} />
            </div>

            {/* 2. 주문·결제 기본 정보 & 금액 요약 바 */}
            <dl className="grid gap-6 py-6 text-sm sm:grid-cols-3">
                <div>
                    <dt className="text-xs text-gray-500">주문자</dt>
                    <dd className="mt-1 font-semibold text-gray-900">{orderSummary.buyerName}</dd>
                </div>
                <div>
                    <dt className="text-xs text-gray-500">결제 수단</dt>
                    <dd className="mt-1 font-semibold text-gray-900">{orderSummary.paymentMethod || '-'}</dd>
                </div>
                <div>
                    <dt className="text-xs text-gray-500">결제 일시</dt>
                    <dd className="mt-1 font-semibold text-gray-900">{formatDateTime(orderSummary.paidAt)}</dd>
                </div>
            </dl>

            <div className="grid grid-cols-2 gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-5">
                {amountSummaries.map((item) => (
                    <div key={item.label} className="text-center">
                        <p className="text-xs text-gray-500">{item.label}</p>
                        <p className="mt-1 text-sm font-bold text-gray-900">{item.value}</p>
                    </div>
                ))}
            </div>

            {orderSummary.failReason && (
                <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm">
                    <p className="font-semibold text-red-700">결제 실패 사유</p>
                    <p className="mt-1.5 text-[13px] text-gray-800">{orderSummary.failReason}</p>
                </div>
            )}

            {/* 3. 결제 클래스 목록 */}
            <div className="mt-8">
                <h3 className="text-sm font-semibold text-gray-900">결제 클래스 목록 ({orderItems.length}건)</h3>
                <ul className="mt-3 divide-y divide-gray-100 border-t border-gray-100 text-sm">
                    {orderItems.map((item, idx) => (
                        <li
                            key={item.orderItemId ?? idx}
                            className="flex flex-wrap items-center justify-between gap-3 py-3.5 sm:flex-nowrap"
                        >
                            <div className="min-w-0 flex-1">
                                <span className="font-medium text-gray-900">
                                    {idx + 1}) {item.classTitle}
                                </span>
                                {item.classType === 'ONLINE' && (
                                    <span className="ml-2 inline-flex items-center rounded bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">
                                        온라인
                                    </span>
                                )}
                            </div>
                            <span className="w-36 shrink-0 text-gray-500 sm:text-center">
                                {item.classType === 'ONLINE' ? '-' : formatDateTime(item.scheduleAt)}
                            </span>
                            <span className="w-24 shrink-0 text-right font-semibold text-gray-900">
                                {formatAmount(item.paidAmount)}
                            </span>
                            <div className="w-24 shrink-0 text-right">
                                <StatusBadge status={item.itemStatus} />
                            </div>
                        </li>
                    ))}
                </ul>
            </div>

            {/* 4. 환불 처리 내역 */}
            <div className="mt-8">
                <h3 className="text-sm font-semibold text-gray-900">환불 처리 내역</h3>
                {refundHistories.length === 0 ? (
                    <p className="mt-3 rounded-xl bg-gray-50 px-5 py-6 text-center text-sm text-gray-500">
                        환불 처리 내역이 없습니다.
                    </p>
                ) : (
                    <ul className="mt-3 space-y-3">
                        {refundHistories.map((refund) => (
                            <li key={refund.refundId} className="rounded-xl bg-gray-50 p-5 text-sm">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="font-semibold text-gray-900">{refund.targetClassTitle}</p>
                                    <span className="text-xs font-medium text-point">
                                        자동 환불 완료 · {formatDateTime(refund.refundedAt)}
                                    </span>
                                </div>
                                <dl className="mt-3 space-y-1.5 text-[13px] text-gray-600">
                                    <div className="flex flex-wrap gap-2">
                                        <dt className="text-gray-500">적용 정책 :</dt>
                                        <dd>
                                            {refund.appliedPolicyText} (환불 비율 {refund.refundRate}%)
                                        </dd>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <dt className="text-gray-500">환불 금액 :</dt>
                                        <dd className="font-semibold text-gray-900">{formatAmount(refund.refundAmount)}</dd>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <dt className="text-gray-500">취소 사유 :</dt>
                                        <dd>{refund.cancelReason || '-'}</dd>
                                    </div>
                                </dl>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}

function AdminPaymentPage() {
    const pageTopRef = useRef(null);
    const detailCardRef = useRef(null);
    const requestedFocusOrderRef = useRef(null);

    const [status, setStatus] = useState('ALL');
    const [searchInput, setSearchInput] = useState('');
    const [keyword, setKeyword] = useState('');
    const [page, setPage] = useState(0);
    const [selectedOrderNo, setSelectedOrderNo] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [detailReloadKey, setDetailReloadKey] = useState(0);

    const [loadedList, setLoadedList] = useState({ key: null, state: 'loading', data: null, message: '' });
    const [loadedDetail, setLoadedDetail] = useState({ key: null, state: 'loading', data: null, message: '' });

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setKeyword(searchInput.trim());
            setPage(0);
            setSelectedOrderNo(null);
        }, 300);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const listKey = `${status}:${keyword}:${page}:${reloadKey}`;
    const listState = loadedList.key === listKey ? loadedList.state : 'loading';
    const list = listState === 'done' ? loadedList.data : null;
    const orders = list?.items || [];
    const activeOrderNo = orders.some((item) => item.orderNo === selectedOrderNo)
        ? selectedOrderNo
        : orders[0]?.orderNo ?? null;

    useEffect(() => {
        let ignore = false;
        const params = new URLSearchParams({
            status,
            page: String(page),
            size: String(PAGE_SIZE),
        });
        if (keyword) params.set('keyword', keyword);

        requestPaymentApi(`/admin/payments?${params}`)
            .then((data) => {
                if (ignore) return;
                if (page > 0 && data.totalPages > 0 && page >= data.totalPages) {
                    setPage(Math.max(0, data.totalPages - 1));
                    return;
                }
                setLoadedList({ key: listKey, state: 'done', data, message: '' });
            })
            .catch((error) => {
                if (!ignore) setLoadedList({ key: listKey, state: 'error', data: null, message: error.message });
            });
        return () => {
            ignore = true;
        };
    }, [status, keyword, page, reloadKey, listKey]);

    const detailKey = `${activeOrderNo}:${reloadKey}:${detailReloadKey}`;
    const detailState = loadedDetail.key === detailKey ? loadedDetail.state : 'loading';

    useEffect(() => {
        if (activeOrderNo === null) return;
        let ignore = false;
        requestPaymentApi(`/admin/payments/${encodeURIComponent(activeOrderNo)}`)
            .then((data) => {
                if (!ignore) setLoadedDetail({ key: detailKey, state: 'done', data, message: '' });
            })
            .catch((error) => {
                if (!ignore) setLoadedDetail({ key: detailKey, state: 'error', data: null, message: error.message });
            });
        return () => {
            ignore = true;
        };
    }, [activeOrderNo, detailKey]);

    useEffect(() => {
        if (detailState !== 'done' || requestedFocusOrderRef.current !== activeOrderNo) return;
        requestedFocusOrderRef.current = null;
        revealCardBottom(detailCardRef.current);
    }, [activeOrderNo, detailState]);

    function handleOrderSelect(orderNo) {
        requestedFocusOrderRef.current = orderNo;
        setSelectedOrderNo(orderNo);
        if (orderNo === activeOrderNo && detailState === 'done') {
            requestedFocusOrderRef.current = null;
            revealCardBottom(detailCardRef.current);
        }
    }

    function handleStatusFilter(nextStatus) {
        setStatus(nextStatus);
        setPage(0);
        setSelectedOrderNo(null);
    }

    function handlePageChange(nextPage) {
        requestedFocusOrderRef.current = null;
        setPage(nextPage);
        setSelectedOrderNo(null);
        pageTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
    }

    return (
        <section ref={pageTopRef} className="min-w-0 flex-1 scroll-mt-6">
            <h1 className="text-2xl font-bold text-gray-900">결제 · 환불 관리</h1>
            <p className="mt-4 text-sm text-gray-600">
                결제 · 환불 내역을 조회합니다. 환불은 회원이 신청하면 바로 자동 처리되며, 이 화면에서는 승인하지 않습니다.
            </p>

            {/* 필터 및 검색 */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
                <Dropdown
                    options={STATUS_OPTIONS}
                    value={status}
                    onChange={handleStatusFilter}
                    label="결제 상태 필터"
                    className="w-[140px]"
                />
                <div className="flex h-10 w-[260px] items-center gap-2 rounded-lg border border-gray-300 bg-white px-3">
                    <Search size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
                    <input
                        type="search"
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                        placeholder="주문번호로 검색"
                        aria-label="주문번호로 검색"
                        className="min-w-0 flex-1 text-sm outline-none placeholder:text-gray-500"
                    />
                </div>
            </div>

            <p className="mt-6 text-[15px] text-gray-900">
                검색 결과{' '}
                {listState === 'loading' ? (
                    <span aria-hidden="true" className="inline-block h-4 w-6 animate-pulse rounded bg-gray-200 align-middle" />
                ) : (
                    <strong className="font-semibold">{list?.totalCount ?? 0}</strong>
                )}
                건
            </p>

            {/* 목록 테이블 */}
            <div className="mt-4 overflow-x-auto border-t border-gray-900">
                {listState === 'loading' && <p role="status" className="sr-only">결제 · 환불 내역을 불러오는 중...</p>}
                <table className="w-full min-w-[760px] table-fixed text-left text-sm">
                    <colgroup>
                        <col className="w-[22%]" />
                        <col className="w-[12%]" />
                        <col className="w-[30%]" />
                        <col className="w-[13%]" />
                        <col className="w-[12%]" />
                        <col className="w-[11%]" />
                    </colgroup>
                    <thead className="border-b border-gray-100 text-[13px] text-gray-500">
                        <tr>
                            <th className="px-3 py-3 font-normal">주문번호</th>
                            <th className="px-3 py-3 font-normal">주문자</th>
                            <th className="px-3 py-3 font-normal">클래스</th>
                            <th className="px-3 py-3 font-normal">결제 금액</th>
                            <th className="px-3 py-3 font-normal">환불일</th>
                            <th className="px-3 py-3 font-normal">상태</th>
                        </tr>
                    </thead>
                    <tbody>
                        {listState === 'loading' && <PaymentListSkeleton />}
                        {listState === 'done' &&
                            orders.map((order) => {
                                const isSelected = order.orderNo === activeOrderNo;
                                const classLabel =
                                    order.totalClassCount > 1
                                        ? `${order.representativeClassName} 외 ${order.totalClassCount - 1}건`
                                        : order.representativeClassName;
                                return (
                                    <tr
                                        key={order.orderNo}
                                        onClick={() => handleOrderSelect(order.orderNo)}
                                        className={`h-[71px] cursor-pointer border-b border-gray-100 transition ${
                                            isSelected ? 'bg-brand-soft' : 'hover:bg-gray-50'
                                        }`}
                                    >
                                        <td className="truncate px-3 font-medium text-gray-900">{order.orderNo}</td>
                                        <td className="truncate px-3 text-gray-900">{order.buyerName}</td>
                                        <td className="truncate px-3 text-gray-900" title={classLabel}>
                                            {classLabel}
                                        </td>
                                        <td className="px-3 font-semibold text-gray-900">
                                            {formatAmount(order.paidAmount)}
                                        </td>
                                        <td className="px-3 text-gray-500">{formatDate(order.latestRefundedAt)}</td>
                                        <td className="px-3">
                                            <StatusBadge status={order.status} />
                                        </td>
                                    </tr>
                                );
                            })}
                        {listState === 'error' && (
                            <tr>
                                <td colSpan={6} className="px-3 py-16 text-center text-gray-500">
                                    {loadedList.message}
                                </td>
                            </tr>
                        )}
                        {listState === 'done' && orders.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-3 py-16 text-center text-gray-500">
                                    검색 결과가 없습니다.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {listState === 'error' && (
                <div className="mt-4 text-center">
                    <button
                        type="button"
                        onClick={() => setReloadKey((key) => key + 1)}
                        className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        다시 시도
                    </button>
                </div>
            )}

            {list && list.totalPages > 1 && (
                <Pagination
                    page={page + 1}
                    totalPages={list.totalPages}
                    onChange={(number) => handlePageChange(number - 1)}
                />
            )}

            {/* 하단 주문 상세 패널 */}
            {activeOrderNo !== null && detailState === 'loading' && <PaymentDetailSkeleton />}
            {activeOrderNo !== null && detailState === 'done' && (
                <PaymentOrderDetail detail={loadedDetail.data} detailRef={detailCardRef} />
            )}
            {activeOrderNo !== null && detailState === 'error' && (
                <div className="mt-6 rounded-xl border border-gray-200 bg-white p-12 text-center">
                    <p className="text-sm text-red-600">{loadedDetail.message}</p>
                    <button
                        type="button"
                        onClick={() => setDetailReloadKey((key) => key + 1)}
                        className="mt-4 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        다시 시도
                    </button>
                </div>
            )}
        </section>
    );
}

export default AdminPaymentPage;
