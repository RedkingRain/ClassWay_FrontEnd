import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ExternalLink } from 'lucide-react';
import { authFetch } from '../../utils/auth.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { formatDate, formatTime } from '../../utils/format.js';
import AlertModal from '../common/AlertModal.jsx';
import {
    OrderDetailSkeleton,
    OrderItemsListSkeleton,
    PaymentInfoSkeleton,
    RefundHistoryListSkeleton,
} from './OrderSkeletons.jsx';
import defaultBanner from '../../assets/classway-default-banner.webp';

const ORDER_STATUS_META = {
    PAID: { label: '결제완료', className: 'text-point' },
    PARTIAL_REFUNDED: { label: '부분취소', className: 'text-amber-600' },
    REFUNDED: { label: '결제취소', className: 'text-gray-400' },
    CANCELED: { label: '결제취소', className: 'text-gray-400' },
};

// 오프라인/온라인 강의 옵션 문자열 조합
function formatClassOption(item) {
    const detail = item.classDetail || {};
    if (item.classType === 'OFFLINE') {
        const schedule = detail.scheduleStartAt
            ? `${formatDate(detail.scheduleStartAt)} ${formatTime(detail.scheduleStartAt)}`
            : '';
        const parts = [schedule, detail.region, detail.quantity ? `인원 ${detail.quantity}명` : '']
            .filter(Boolean);
        return parts.join(' · ') || '일정 정보 없음';
    }
    return detail.lectureCount ? `VOD ${detail.lectureCount}강` : '온라인 클래스';
}

function OrderDetailPage() {
    const { orderNo } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

    // 1) 주문 항목 (4건 페이징)
    const [itemPage, setItemPage] = useState(0);
    const [itemsData, setItemsData] = useState(null);
    const [itemsLoading, setItemsLoading] = useState(true);

    // 2) 상세 결제 정보 (토스 단건 조회 - 별도 로딩/에러 fallback)
    const [paymentInfo, setPaymentInfo] = useState(null);
    const [paymentLoading, setPaymentLoading] = useState(true);
    const [paymentError, setPaymentError] = useState('');

    // 3) 취소·환불 내역 (3건 페이징)
    const [refundPage, setRefundPage] = useState(0);
    const [refundsData, setRefundsData] = useState({ content: [], totalPages: 0, totalElements: 0 });
    const [refundsLoading, setRefundsLoading] = useState(false);

    // 영수증 / 공통 에러 안내 모달
    const [alertMessage, setAlertMessage] = useState('');
    const [isReceiptLoading, setIsReceiptLoading] = useState(false);

    // 인라인 주문 문의 폼 상태 (8-A: 제목 입력칸 없이 내용만 입력)
    const [isInquiryOpen, setIsInquiryOpen] = useState(false);
    const [inquiryContent, setInquiryContent] = useState('');
    const [isInquirySubmitting, setIsInquirySubmitting] = useState(false);
    const [inquiryDone, setInquiryDone] = useState(false);

    // 주문 항목 조회 (GET /payment/orders/{order_no}/items)
    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;

        let ignore = false;
        async function loadOrderItems() {
            setItemsLoading(true);
            try {
                const res = await authFetch(
                    `/payment/orders/${encodeURIComponent(orderNo)}/items?page=${itemPage}&size=4`
                );
                const body = await res.json().catch(() => ({}));
                if (ignore) return;
                if (!res.ok || !body.success) {
                    throw new Error(body.message || '주문 정보를 불러오지 못했습니다.');
                }
                setItemsData(body.data);
            } catch (err) {
                if (!ignore) setAlertMessage(err.message || '주문 정보를 불러오지 못했습니다.');
            } finally {
                if (!ignore) setItemsLoading(false);
            }
        }
        loadOrderItems();
        return () => {
            ignore = true;
        };
    }, [isAuthLoading, isAuthenticated, orderNo, itemPage]);

    // 상세 결제 내역 조회 (GET /payment/orders/{order_no}/payment)
    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;

        let ignore = false;
        async function loadPaymentDetail() {
            setPaymentLoading(true);
            setPaymentError('');
            try {
                const res = await authFetch(`/payment/orders/${encodeURIComponent(orderNo)}/payment`);
                const body = await res.json().catch(() => ({}));
                if (ignore) return;
                if (!res.ok || !body.success || !body.data) {
                    setPaymentError(body.message || '결제 상세 정보를 조회하지 못했습니다.');
                    return;
                }
                setPaymentInfo(body.data);
            } catch {
                if (!ignore) setPaymentError('결제 상세 정보를 조회하지 못했습니다.');
            } finally {
                if (!ignore) setPaymentLoading(false);
            }
        }
        loadPaymentDetail();
        return () => {
            ignore = true;
        };
    }, [isAuthLoading, isAuthenticated, orderNo]);

    // 취소·환불 내역 조회 (GET /payment/orders/{order_no}/refunds)
    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;

        let ignore = false;
        async function loadRefunds() {
            setRefundsLoading(true);
            try {
                const res = await authFetch(
                    `/payment/orders/${encodeURIComponent(orderNo)}/refunds?page=${refundPage}&size=3`
                );
                const body = await res.json().catch(() => ({}));
                if (!ignore && res.ok && body.success && body.data) {
                    setRefundsData(body.data);
                }
            } catch {
                // 환불 내역 조회 실패 시 빈 목록 유지
            } finally {
                if (!ignore) setRefundsLoading(false);
            }
        }
        loadRefunds();
        return () => {
            ignore = true;
        };
    }, [isAuthLoading, isAuthenticated, orderNo, refundPage]);

    // 영수증 새 창 열기 (GET /payment/orders/{order_no}/receipt)
    async function handleOpenReceipt() {
        setIsReceiptLoading(true);
        try {
            const response = await authFetch(
                `/payment/orders/${encodeURIComponent(orderNo)}/receipt`
            );
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success || !result.data?.receiptUrl) {
                throw new Error(result.message || '영수증을 불러오지 못했습니다.');
            }
            window.open(result.data.receiptUrl, '_blank', 'noopener,noreferrer');
        } catch (err) {
            setAlertMessage(err.message || '영수증을 불러오지 못했습니다.');
        } finally {
            setIsReceiptLoading(false);
        }
    }

    // 인라인 주문 문의 등록 (POST /inquiries, multipart/form-data)
    async function handleInquirySubmit(event) {
        event.preventDefault();
        if (!inquiryContent.trim()) return;

        const formData = new FormData();
        formData.append('category', 'PAYMENT');
        // 8-A: 시안에 제목 입력칸이 없으므로 주문번호 기반으로 자동 생성
        formData.append('title', `주문 문의 (${orderNo})`.slice(0, 100));
        formData.append('content', inquiryContent.trim());
        formData.append('orderNo', orderNo);

        setIsInquirySubmitting(true);
        try {
            const response = await authFetch('/inquiries', { method: 'POST', body: formData });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                throw new Error(result.message || '문의를 등록하지 못했습니다.');
            }
            setInquiryContent('');
            setIsInquiryOpen(false);
            setInquiryDone(true);
        } catch (err) {
            setAlertMessage(err.message || '문의를 등록하지 못했습니다.');
        } finally {
            setIsInquirySubmitting(false);
        }
    }

    if (itemsLoading && !itemsData) {
        return (
            <section>
                <OrderDetailSkeleton />
            </section>
        );
    }

    const orderStatus = itemsData?.orderStatus;
    const statusMeta = ORDER_STATUS_META[orderStatus] ?? {
        label: orderStatus || '',
        className: 'text-gray-500',
    };
    const isAllRefunded = orderStatus === 'REFUNDED' || orderStatus === 'CANCELED';
    const orderItems = itemsData?.items?.content ?? [];
    const itemTotalPages = itemsData?.items?.totalPages ?? 0;
    const refundItems = refundsData?.content ?? [];

    return (
        <section>
            <Link
                to="/my/orders"
                className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800"
            >
                <ChevronLeft size={14} />
                목록으로 돌아가기
            </Link>

            <h1 className="mt-3 text-2xl font-semibold text-gray-900">주문 상세</h1>
            {itemsData && (
                <p className="mt-1.5 text-xs text-gray-500">
                    {formatDate(itemsData.orderedAt)} {formatTime(itemsData.orderedAt)} 주문
                    <span className="mx-2">|</span>
                    주문번호 {itemsData.orderNo}
                    <span className={`ml-2 font-semibold ${statusMeta.className}`}>
                        {statusMeta.label}
                    </span>
                </p>
            )}

            {/* 7번 확정: 전부 환불된 상태라면 주문 항목 미표시 (취소·환불 정보만 표시) */}
            {!isAllRefunded && orderItems.length > 0 && (
                <div className="mt-8">
                    <div className="flex items-center justify-between border-b border-gray-900 pb-2.5">
                        <h2 className="text-base font-semibold text-gray-900">주문 항목</h2>
                        <span className="text-xs text-gray-500">
                            {itemsData?.items?.totalElements ?? orderItems.length}건
                        </span>
                    </div>

                    {itemsLoading ? (
                        <OrderItemsListSkeleton count={4} />
                    ) : (
                        <ul className="divide-y divide-gray-200">
                            {orderItems.map((item) => (
                                <li key={item.orderItemId} className="flex items-center justify-between gap-4 py-5">
                                    <div className="flex min-w-0 items-center gap-4">
                                        <img
                                            src={item.thumbnailUrl || defaultBanner}
                                            alt={item.classTitle}
                                            className="h-20 w-28 shrink-0 rounded-lg bg-gray-100 object-cover"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-xs text-gray-500">
                                                {item.classType === 'OFFLINE' ? '오프라인' : '온라인'}
                                            </p>
                                            {item.classId ? (
                                                <Link
                                                    to={`/study/${item.classId}`}
                                                    className="mt-0.5 block truncate text-sm font-semibold text-gray-900 hover:text-brand hover:underline"
                                                >
                                                    {item.classTitle}
                                                </Link>
                                            ) : (
                                                <p className="mt-0.5 truncate text-sm font-semibold text-gray-900">
                                                    {item.classTitle}
                                                </p>
                                            )}
                                            <p className="mt-1 text-xs text-gray-500">
                                                {formatClassOption(item)}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="shrink-0 text-sm font-bold text-gray-900">
                                        {Number(item.finalItemPrice).toLocaleString()}원
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}

                    {/* 주문 항목 페이징 (4건) */}
                    {itemTotalPages > 1 && (
                        <div className="mt-4 flex justify-center gap-1.5">
                            {Array.from({ length: itemTotalPages }, (_, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    disabled={itemsLoading}
                                    onClick={() => setItemPage(idx)}
                                    className={`h-7 w-7 rounded text-xs disabled:opacity-50 ${
                                        itemPage === idx
                                            ? 'bg-brand text-white'
                                            : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                                >
                                    {idx + 1}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* 취소·환불 정보 (부분 취소 또는 전체 취소 시 표시, 3건 페이징) */}
            {refundItems.length > 0 && (
                <div className="mt-8">
                    <h2 className="border-b border-gray-900 pb-2.5 text-base font-semibold text-gray-900">
                        취소 · 환불 정보
                    </h2>
                    {refundsLoading ? (
                        <RefundHistoryListSkeleton count={3} />
                    ) : (
                        <ul className="divide-y divide-gray-200">
                            {refundItems.map((refund, idx) => (
                                <li key={`${refund.classTitle}-${idx}`} className="space-y-2 py-5 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">취소 클래스</span>
                                        <span className="font-medium text-gray-900">{refund.classTitle}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">취소 신청일</span>
                                        <span className="text-gray-700">
                                            {formatDate(refund.requestedAt)} {formatTime(refund.requestedAt)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">취소 사유</span>
                                        <span className="text-gray-700">{refund.reason}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">취소 금액</span>
                                        <span className="text-gray-700">
                                            {Number(refund.cancelAmount).toLocaleString()}원
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">환불 금액</span>
                                        <span className="font-semibold text-gray-900">
                                            {Number(refund.refundAmount).toLocaleString()}원 ({refund.refundRate}%)
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">환불 처리 상태</span>
                                        <span className="font-semibold text-gray-900">
                                            {refund.refundStatus}{' '}
                                            {refund.processedAt && (
                                                <span className="font-normal text-gray-400">
                                                    {formatDate(refund.processedAt)}
                                                </span>
                                            )}
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}

                    {refundsData.totalPages > 1 && (
                        <div className="mt-4 flex justify-center gap-1.5">
                            {Array.from({ length: refundsData.totalPages }, (_, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    disabled={refundsLoading}
                                    onClick={() => setRefundPage(idx)}
                                    className={`h-7 w-7 rounded text-xs disabled:opacity-50 ${
                                        refundPage === idx
                                            ? 'bg-brand text-white'
                                            : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                                >
                                    {idx + 1}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* 상세 결제 정보 */}
            <div className="mt-8">
                <h2 className="border-b border-gray-900 pb-2.5 text-base font-semibold text-gray-900">
                    결제 정보
                </h2>
                <div className="grid gap-8 py-5 text-sm md:grid-cols-2">
                    {/* 좌측: 토스 단건 조회 (로딩 중 스켈레톤 → 에러 시 안내 → 정상 시 데이터) */}
                    <div className="space-y-2.5">
                        {paymentLoading ? (
                            <PaymentInfoSkeleton />
                        ) : paymentError ? (
                            <p className="text-xs text-gray-500">{paymentError}</p>
                        ) : (
                            <>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">결제 수단</span>
                                    <span className="text-gray-900">{paymentInfo?.paymentMethod || '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">할부</span>
                                    <span className="text-gray-900">{paymentInfo?.installment || '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">승인 일시</span>
                                    <span className="text-gray-900">
                                        {paymentInfo?.approvedAt
                                            ? `${formatDate(paymentInfo.approvedAt)} ${formatTime(paymentInfo.approvedAt)}`
                                            : '-'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">결제 결과</span>
                                    <span className="text-gray-900">{paymentInfo?.paymentResult || '-'}</span>
                                </div>
                            </>
                        )}
                    </div>

                    {/* 우측: 주문 금액 내역 */}
                    {itemsData && (
                        <div className="space-y-2.5">
                            <div className="flex justify-between">
                                <span className="text-gray-500">상품 금액</span>
                                <span className="text-gray-900">
                                    {Number(itemsData.totalAmount).toLocaleString()}원
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">쿠폰 할인</span>
                                <span className="text-point">
                                    -{Number(itemsData.couponDiscount || 0).toLocaleString()}원
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">포인트 사용</span>
                                <span className="text-point">
                                    -{Number(itemsData.pointUsed || 0).toLocaleString()}P
                                </span>
                            </div>
                            <div className="flex justify-between border-t border-gray-200 pt-2.5 font-bold">
                                <span className="text-gray-900">최종 결제 금액</span>
                                <span className="text-lg text-gray-900">
                                    {Number(itemsData.finalAmount).toLocaleString()}원
                                </span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* 증빙 · 문의 영역 (거래명세서 버튼 미개발, 9-A: 영수증은 전체 취소 시에도 노출) */}
            <div className="mt-8">
                <h2 className="border-b border-gray-900 pb-2.5 text-base font-semibold text-gray-900">
                    증빙 · 문의
                </h2>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={isReceiptLoading}
                            onClick={handleOpenReceipt}
                            className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            영수증 보기
                            <ExternalLink size={13} aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsInquiryOpen((prev) => !prev)}
                            className="rounded-lg border border-brand px-4 py-2 text-xs font-medium text-brand hover:bg-brand-soft"
                        >
                            주문 문의
                        </button>
                    </div>

                    {!isAllRefunded && (
                        <button
                            type="button"
                            onClick={() => navigate(`/my/orders/${encodeURIComponent(orderNo)}/refund`)}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                            취소 · 환불 신청
                        </button>
                    )}
                </div>

                {inquiryDone && (
                    <p className="mt-3 text-xs font-medium text-point">
                        주문 문의가 정상적으로 등록되었습니다.
                    </p>
                )}

                {/* 인라인 주문 문의 폼 */}
                {isInquiryOpen && (
                    <form onSubmit={handleInquirySubmit} className="mt-5 rounded-xl border border-gray-200 p-5">
                        <p className="text-xs font-medium text-gray-700">
                            주문 문의 · <span className="text-gray-400">주문번호 {orderNo}</span>
                        </p>
                        <textarea
                            rows={4}
                            maxLength={5000}
                            value={inquiryContent}
                            onChange={(e) => setInquiryContent(e.target.value)}
                            placeholder="주문·결제와 관련해 궁금한 점을 적어 주세요."
                            className="mt-3 w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-brand"
                        />
                        {!inquiryContent.trim() && (
                            <p className="mt-1.5 flex items-center gap-1 text-xs text-red-500">
                                <AlertCircle size={13} />
                                입력된 내용이 없습니다.
                            </p>
                        )}
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsInquiryOpen(false);
                                    setInquiryContent('');
                                }}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                                취소
                            </button>
                            <button
                                type="submit"
                                disabled={!inquiryContent.trim() || isInquirySubmitting}
                                className="rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white hover:bg-brand/90 disabled:cursor-not-allowed disabled:bg-gray-300"
                            >
                                {isInquirySubmitting ? '등록 중...' : '등록'}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <AlertModal
                isOpen={Boolean(alertMessage)}
                title="안내"
                message={alertMessage}
                onClose={() => setAlertMessage('')}
            />
        </section>
    );
}

export default OrderDetailPage;
