import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, ChevronLeft, HelpCircle, XCircle } from "lucide-react";
import { authFetch } from "../../utils/auth.js";
import { useAuth } from "../../contexts/AuthContext.jsx";
import { formatDate, formatTime } from "../../utils/format.js";
import Dropdown from "../common/Dropdown.jsx";
import TermsModal from "../common/TermsModal.jsx";
import { OrderRefundSkeleton } from "./OrderSkeletons.jsx";
import defaultBanner from "../../assets/classway-default-banner.webp";

const CANCEL_REASONS = [
    {
        value: "개인 일정 변경 (업무, 학업 등)",
        label: "개인 일정 변경 (업무, 학업 등)",
    },
    {
        value: "강의 내용 및 커리큘럼 불일치",
        label: "강의 내용 및 커리큘럼 불일치",
    },
    {
        value: "강의 난이도가 맞지 않음 (너무 쉽거나 어려움)",
        label: "강의 난이도가 맞지 않음 (너무 쉽거나 어려움)",
    },
    { value: "건강상 이유 및 개인 사정", label: "건강상 이유 및 개인 사정" },
    {
        value: "단순 변심 (수강 의사 철회)",
        label: "단순 변심 (수강 의사 철회)",
    },
    { value: "기타 (직접 입력)", label: "기타 (직접 입력)" },
];

const ETC_REASON_VALUE = "기타 (직접 입력)";

function OrderRefundPage() {
    const { orderNo } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const preselectedOrderItemId = location.state?.orderItemId ?? null;
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

    // GET /payment/orders/{order_no}/order_detail 응답 ({ orderNo, orderedAt, items })
    const [reloadKey, setReloadKey] = useState(0);
    const requestKey = `${orderNo}::${reloadKey}`;
    const [loaded, setLoaded] = useState({
        key: null,
        orderDetail: null,
        loadError: "",
    });

    // 기본은 아무것도 체크되지 않음
    const [selectedIds, setSelectedIds] = useState([]);
    const [selectedReason, setSelectedReason] = useState(
        CANCEL_REASONS[0].value,
    );
    const [customReason, setCustomReason] = useState("");
    const [agreedTerms, setAgreedTerms] = useState(false);
    const [showRefundTerms, setShowRefundTerms] = useState(false);

    // 환불 요청 및 결과 상태 ('form' | 'success' | 'policy_error' | 'temp_error')
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [viewMode, setViewMode] = useState("form");
    const [resultData, setResultData] = useState(null);
    const [failureMessage, setFailureMessage] = useState("");

    // 취소·환불 가능 대상 목록 조회 (인증 복구 완료 후 실행)
    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;

        let ignore = false;

        authFetch(`/payment/orders/${encodeURIComponent(orderNo)}/order_detail`)
            .then((response) =>
                response
                    .json()
                    .catch(() => ({}))
                    .then((result) => ({ ok: response.ok, result })),
            )
            .then(({ ok, result }) => {
                if (ignore) return;
                if (!ok || !result.success || !result.data) {
                    throw new Error(
                        result.message ||
                            "취소 가능 항목을 불러오지 못했습니다.",
                    );
                }
                const loadedItems = result.data.items ?? [];
                const initialSelectedIds =
                    preselectedOrderItemId != null
                        ? loadedItems
                              .filter(
                                  (item) =>
                                      item.orderItemId ===
                                          preselectedOrderItemId &&
                                      item.refundable,
                              )
                              .map((item) => item.orderItemId)
                        : [];
                setLoaded({
                    key: requestKey,
                    orderDetail: result.data,
                    loadError: "",
                });
                setSelectedIds(initialSelectedIds);
            })
            .catch((err) => {
                if (ignore) return;
                setLoaded({
                    key: requestKey,
                    orderDetail: null,
                    loadError:
                        err.message || "취소 가능 항목을 불러오지 못했습니다.",
                });
            });

        return () => {
            ignore = true;
        };
    }, [isAuthLoading, isAuthenticated, orderNo, requestKey, preselectedOrderItemId]);

    const isLoading = isAuthLoading || loaded.key !== requestKey;
    const orderDetail = isLoading ? null : loaded.orderDetail;
    const loadError = isLoading ? "" : loaded.loadError;

    const items = useMemo(() => orderDetail?.items ?? [], [orderDetail]);
    const refundableItems = useMemo(
        () => items.filter((item) => item.refundable),
        [items],
    );

    // 전체 선택 체크박스 상태
    const isAllSelected =
        refundableItems.length > 0 &&
        refundableItems.every((item) => selectedIds.includes(item.orderItemId));

    function handleToggleAll() {
        if (isAllSelected) {
            setSelectedIds([]);
        } else {
            setSelectedIds(refundableItems.map((item) => item.orderItemId));
        }
    }

    function handleToggleItem(orderItemId) {
        setSelectedIds((prev) =>
            prev.includes(orderItemId)
                ? prev.filter((id) => id !== orderItemId)
                : [...prev, orderItemId],
        );
    }

    // 선택한 항목들의 예상 환불 금액 및 가중 환불 비율(4-A) 계산
    const summary = useMemo(() => {
        const picked = items.filter((item) =>
            selectedIds.includes(item.orderItemId),
        );
        if (picked.length === 0) {
            return {
                totalPrice: 0,
                couponDiscount: 0,
                pointDiscount: 0,
                expectedRefund: 0,
                rateLabel: "0%",
            };
        }

        const totalPrice = picked.reduce(
            (acc, cur) => acc + Number(cur.finalItemPrice || 0),
            0,
        );
        const couponDiscount = picked.reduce(
            (acc, cur) => acc + Number(cur.couponDiscount || 0),
            0,
        );
        const pointDiscount = picked.reduce(
            (acc, cur) => acc + Number(cur.pointDiscount || 0),
            0,
        );
        const grossRefund = picked.reduce(
            (acc, cur) =>
                acc +
                Math.floor(
                    (Number(cur.finalItemPrice || 0) *
                        Number(cur.refundRate || 0)) /
                        100,
                ),
            0,
        );
        const expectedRefund = Math.max(
            0,
            grossRefund - couponDiscount - pointDiscount,
        );

        const distinctRates = [
            ...new Set(picked.map((cur) => Number(cur.refundRate || 0))),
        ];
        let rateLabel = `${distinctRates[0]}%`;
        if (distinctRates.length > 1 && totalPrice > 0) {
            // 4-A: 혼합 환불율 선택 시 가중 비율 표기
            const weightedRate = Math.round((grossRefund / totalPrice) * 100);
            rateLabel = `약 ${weightedRate}% (항목별 ${distinctRates.join("% / ")}%)`;
        }

        return {
            totalPrice,
            couponDiscount,
            pointDiscount,
            expectedRefund,
            rateLabel,
        };
    }, [items, selectedIds]);

    // 5-A: "기타 (직접 입력)" 선택 시 공백 제외 10자 이상 필수
    const isEtcReason = selectedReason === ETC_REASON_VALUE;
    const isCustomReasonInvalid =
        isEtcReason && customReason.trim().length < 10;
    const canSubmit =
        selectedIds.length > 0 &&
        agreedTerms &&
        !isCustomReasonInvalid &&
        !isSubmitting;

    // POST /payment/refund_order 호출
    async function handleSubmitRefund() {
        if (!canSubmit) return;

        setIsSubmitting(true);
        try {
            const payload = {
                order_no: orderNo,
                // 백엔드 권장: 전체/부분 구분 없이 체크된 orderItemId 배열 그대로 전송
                order_item_ids: selectedIds,
                reason: isEtcReason ? customReason.trim() : selectedReason,
            };

            const response = await authFetch("/payment/refund_order", {
                method: "POST",
                body: JSON.stringify(payload),
            });
            const result = await response.json().catch(() => ({}));

            if (response.ok && result.success && result.data) {
                setResultData(result.data);
                setViewMode("success");
                return;
            }

            const msg = result.message || "";
            // 백엔드 실패 처리 기준: 5xx 또는 일시적 오류/타임아웃 문구
            if (
                response.status >= 500 ||
                msg.includes("일시적인 오류") ||
                msg.includes("타임아웃")
            ) {
                setFailureMessage(
                    "환불 처리 중 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
                );
                setViewMode("temp_error");
                return;
            }

            // 400 / 404 등 정책/상태 불가 오류
            setFailureMessage(msg || "취소할 수 없는 주문입니다.");
            setViewMode("policy_error");
        } catch {
            // 네트워크 오류
            setFailureMessage(
                "환불 처리 중 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
            );
            setViewMode("temp_error");
        } finally {
            setIsSubmitting(false);
        }
    }

    // 1) 환불 정상 처리 화면
    if (viewMode === "success" && resultData) {
        return (
            <section className="mx-auto max-w-md py-16 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-point" />
                <h2 className="mt-4 text-xl font-bold text-gray-900">
                    취소 · 환불이 완료되었습니다
                </h2>
                <p className="mt-2 text-xs text-gray-500">
                    환불 금액은 카드사/결제 수단 기준 3~5영업일 내 처리됩니다.
                </p>

                <div className="mt-6 space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm">
                    <div className="flex justify-between">
                        <span className="text-gray-500">환불 금액</span>
                        <span className="font-bold text-gray-900">
                            {Number(resultData.refundAmount).toLocaleString()}원
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-500">환불 수단</span>
                        <span className="text-gray-900">
                            {resultData.refundMethod || "-"}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-500">처리 상태</span>
                        <span className="font-semibold text-point">
                            취소·환불 처리 완료
                        </span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => navigate("/my/orders")}
                    className="mt-6 w-full rounded-lg bg-brand py-3 text-sm font-medium text-white hover:bg-brand/90"
                >
                    결제 내역으로
                </button>
            </section>
        );
    }

    // 2) 정책/상태 불가(400/404) 실패 화면 -> 확인 클릭 시 order_detail 재조회
    if (viewMode === "policy_error") {
        return (
            <section className="mx-auto max-w-md py-16 text-center">
                <XCircle className="mx-auto h-12 w-12 text-red-500" />
                <h2 className="mt-4 text-xl font-bold text-gray-900">
                    취소할 수 없는 주문입니다
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm text-gray-600">
                    {failureMessage}
                </p>
                <button
                    type="button"
                    onClick={() => {
                        setViewMode("form");
                        setReloadKey((prev) => prev + 1);
                    }}
                    className="mt-6 w-full rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                    확인
                </button>
            </section>
        );
    }

    // 3) 5xx / 네트워크 오류 화면 -> 결제 내역 또는 주문 상세로 이동
    if (viewMode === "temp_error") {
        return (
            <section className="mx-auto max-w-md py-16 text-center">
                <XCircle className="mx-auto h-12 w-12 text-amber-500" />
                <h2 className="mt-4 text-xl font-bold text-gray-900">
                    일시적인 오류가 발생했습니다
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm text-gray-600">
                    {failureMessage}
                </p>
                <div className="mt-6 flex gap-2">
                    <button
                        type="button"
                        onClick={() =>
                            navigate(
                                `/my/orders/${encodeURIComponent(orderNo)}`,
                            )
                        }
                        className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        주문 상세로
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate("/my/orders")}
                        className="flex-1 rounded-lg bg-brand py-3 text-sm font-medium text-white hover:bg-brand/90"
                    >
                        결제 내역으로
                    </button>
                </div>
            </section>
        );
    }

    return (
        <section>
            <Link
                to={`/my/orders/${encodeURIComponent(orderNo)}`}
                className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800"
            >
                <ChevronLeft size={14} />
                주문 상세로 돌아가기
            </Link>

            <h1 className="mt-3 text-2xl font-semibold text-gray-900">
                취소 · 환불 신청
            </h1>
            <p className="mt-1.5 text-xs text-gray-500">
                주문번호 {orderDetail?.orderNo || orderNo}
                {orderDetail?.orderedAt &&
                    ` · ${formatDate(orderDetail.orderedAt)} 결제`}
            </p>

            {isLoading && <OrderRefundSkeleton />}

            {!isLoading && loadError && (
                <div className="py-16 text-center text-sm text-red-600">
                    {loadError}
                </div>
            )}

            {!isLoading && !loadError && (
                <>
                    {/* 3-A: 취소·환불 가능한 대상 항목만 표시 */}
                    <div className="mt-8">
                        <h2 className="border-b border-gray-900 pb-2.5 text-base font-semibold text-gray-900">
                            취소할 클래스
                        </h2>

                        <div className="flex items-center justify-between border-b border-gray-200 py-3 text-sm">
                            <label className="flex cursor-pointer items-center gap-2 font-medium text-gray-800">
                                <input
                                    type="checkbox"
                                    checked={isAllSelected}
                                    disabled={refundableItems.length === 0}
                                    onChange={handleToggleAll}
                                    className="h-4 w-4 accent-brand"
                                />
                                전체 선택
                            </label>
                            <span className="text-xs text-amber-600">
                                {items.length}개 중 {selectedIds.length}개 선택
                            </span>
                        </div>

                        <ul className="divide-y divide-gray-200">
                            {items.map((item) => {
                                const isChecked = selectedIds.includes(
                                    item.orderItemId,
                                );
                                const detail = item.classDetail || {};
                                const subInfo =
                                    item.classType === "OFFLINE"
                                        ? `${
                                              detail.scheduleStartAt
                                                  ? `${formatDate(detail.scheduleStartAt)} ${formatTime(detail.scheduleStartAt)}`
                                                  : ""
                                          } · 인원 ${detail.quantity || 1}명`
                                        : `VOD ${detail.lectureCount || 0}강`;

                                return (
                                    <li
                                        key={item.orderItemId}
                                        className={`flex items-center justify-between gap-4 py-5 ${
                                            !item.refundable ? "opacity-50" : ""
                                        }`}
                                    >
                                        <div className="flex min-w-0 items-center gap-4">
                                            <input
                                                type="checkbox"
                                                checked={isChecked}
                                                disabled={!item.refundable}
                                                onChange={() =>
                                                    handleToggleItem(
                                                        item.orderItemId,
                                                    )
                                                }
                                                aria-label={`${item.classTitle} 선택`}
                                                className="h-4 w-4 shrink-0 accent-brand"
                                            />
                                            <img
                                                src={
                                                    item.thumbnailUrl ||
                                                    defaultBanner
                                                }
                                                alt={item.classTitle}
                                                className="h-20 w-28 shrink-0 rounded-lg bg-gray-100 object-cover"
                                            />
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-gray-900">
                                                    {item.classTitle}
                                                </p>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {subInfo}
                                                </p>
                                                <p
                                                    className={`mt-1 text-xs font-medium ${
                                                        !item.refundable
                                                            ? "text-red-600"
                                                            : Number(
                                                                    item.refundRate,
                                                                ) === 100
                                                              ? "text-point"
                                                              : "text-amber-600"
                                                    }`}
                                                >
                                                    {item.refundable
                                                        ? `환불 가능 (${item.refundRate}%)`
                                                        : item.nonRefundableReason ||
                                                          "환불 불가"}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="shrink-0 text-sm font-bold text-gray-900">
                                            {Number(
                                                item.finalItemPrice,
                                            ).toLocaleString()}
                                            원
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    {/* 예상 환불 금액 */}
                    <div className="mt-8">
                        <h2 className="border-b border-gray-900 pb-2.5 text-base font-semibold text-gray-900">
                            예상 환불 금액
                        </h2>
                        <div className="space-y-2.5 py-5 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    취소 클래스 금액
                                </span>
                                <span className="text-gray-900">
                                    {summary.totalPrice.toLocaleString()}원
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    쿠폰 할인 차감
                                </span>
                                <span className="text-gray-900">
                                    -{summary.couponDiscount.toLocaleString()}원
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    사용 포인트 반환/차감
                                </span>
                                <span className="text-point">
                                    -{summary.pointDiscount.toLocaleString()}P
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">환불 비율</span>
                                <span className="font-medium text-point">
                                    {summary.rateLabel}
                                </span>
                            </div>
                            <div className="flex justify-between border-t border-gray-200 pt-3 font-bold">
                                <span className="text-gray-900">
                                    환불 예정 금액
                                </span>
                                <span className="text-lg text-gray-900">
                                    {summary.expectedRefund.toLocaleString()}원
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* 취소 사유 */}
                    <div className="mt-8">
                        <h2 className="border-b border-gray-900 pb-2.5 text-base font-semibold text-gray-900">
                            취소 사유
                        </h2>
                        <div className="mt-4 space-y-3">
                            <Dropdown
                                options={CANCEL_REASONS}
                                value={selectedReason}
                                onChange={setSelectedReason}
                                label="취소 사유"
                            />
                            {/* 5-A: 기타(직접 입력) 선택 시에만 활성화 + 최소 10자 */}
                            <textarea
                                rows={3}
                                disabled={!isEtcReason}
                                value={customReason}
                                onChange={(e) =>
                                    setCustomReason(e.target.value)
                                }
                                placeholder={
                                    isEtcReason
                                        ? "상세 사유를 입력해 주세요. (공백 제외 10자 이상)"
                                        : "기타 (직접 입력) 선택 시 입력 가능합니다."
                                }
                                className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-brand disabled:bg-gray-100 disabled:text-gray-400"
                            />
                            {isCustomReasonInvalid && (
                                <p className="text-xs text-red-500">
                                    상세 사유를 입력 해주세요.
                                </p>
                            )}
                        </div>
                    </div>

                    {/* 약관 동의 및 신청 버튼 */}
                    <div className="mt-6 flex items-center gap-2">
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-700">
                            <input
                                type="checkbox"
                                checked={agreedTerms}
                                onChange={(e) =>
                                    setAgreedTerms(e.target.checked)
                                }
                                className="h-4 w-4 accent-brand"
                            />
                            취소 · 환불 규정과 유의사항을 확인했으며, 취소
                            후에는 되돌릴 수 없음에 동의합니다.
                        </label>
                        <button
                            type="button"
                            onClick={() => setShowRefundTerms(true)}
                            aria-label="취소·환불 약관 보기"
                            className="text-gray-400 hover:text-brand"
                        >
                            <HelpCircle size={16} />
                        </button>
                    </div>

                    <div className="mt-6 flex gap-3">
                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    `/my/orders/${encodeURIComponent(orderNo)}`,
                                )
                            }
                            className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            이전으로
                        </button>
                        <button
                            type="button"
                            disabled={!canSubmit}
                            onClick={handleSubmitRefund}
                            className="flex-1 rounded-lg bg-brand py-3 text-sm font-medium text-white hover:bg-brand/90 disabled:cursor-not-allowed disabled:bg-gray-300"
                        >
                            {isSubmitting ? "처리 중..." : "취소 · 환불 신청"}
                        </button>
                    </div>
                </>
            )}

            {/* 기존 공통 약관 모달 재사용 (GET /terms/REFUND) */}
            <TermsModal
                termsType={showRefundTerms ? "ORDER_PAY" : null}
                onClose={() => setShowRefundTerms(false)}
            />
        </section>
    );
}

export default OrderRefundPage;
