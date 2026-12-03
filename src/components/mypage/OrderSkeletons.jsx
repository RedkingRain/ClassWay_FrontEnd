// 1) 결제 내역 목록 스켈레톤 (PaymentHistoryPage용)
export function PaymentHistorySkeleton({ count = 4 }) {
    return (
        <ul
            role="status"
            aria-label="결제 내역 불러오는 중"
            className="animate-pulse divide-y divide-gray-200"
        >
            {Array.from({ length: count }).map((_, idx) => (
                <li key={idx} className="py-6">
                    {/* 상단 날짜 · 주문번호 / 상세 주문 보기 */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="h-3.5 w-20 rounded bg-gray-200" />
                            <div className="h-3.5 w-36 rounded bg-gray-100" />
                        </div>
                        <div className="h-3.5 w-20 rounded bg-gray-100" />
                    </div>

                    {/* 본문 썸네일 + 텍스트 + 금액/버튼 */}
                    <div className="mt-3 flex items-center justify-between gap-4">
                        <div className="flex min-w-0 flex-1 items-center gap-4">
                            <div className="h-20 w-28 shrink-0 rounded-lg bg-gray-200" />
                            <div className="min-w-0 flex-1 space-y-2">
                                <div className="h-3.5 w-14 rounded bg-gray-200" />
                                <div className="h-5 w-3/5 rounded bg-gray-200" />
                                <div className="h-3.5 w-2/5 rounded bg-gray-100" />
                            </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-2">
                            <div className="h-5 w-20 rounded bg-gray-200" />
                            <div className="h-7 w-24 rounded-lg bg-gray-100" />
                        </div>
                    </div>
                </li>
            ))}
        </ul>
    );
}

// 2) 주문 상세 스켈레톤 (OrderDetailPage용)
export function OrderDetailSkeleton() {
    return (
        <div role="status" aria-label="주문 상세 정보 불러오는 중" className="animate-pulse">
            {/* 상단 주문번호/일자 */}
            <div className="h-3.5 w-24 rounded bg-gray-100" />
            <div className="mt-3 h-8 w-28 rounded bg-gray-200" />
            <div className="mt-2 h-3.5 w-64 rounded bg-gray-100" />

            {/* 주문 항목 섹션 */}
            <div className="mt-8">
                <div className="flex items-center justify-between border-b border-gray-200 pb-2.5">
                    <div className="h-5 w-20 rounded bg-gray-200" />
                    <div className="h-3.5 w-8 rounded bg-gray-100" />
                </div>
                <ul className="divide-y divide-gray-200">
                    {Array.from({ length: 2 }).map((_, idx) => (
                        <li key={idx} className="flex items-center justify-between gap-4 py-5">
                            <div className="flex flex-1 items-center gap-4">
                                <div className="h-20 w-28 shrink-0 rounded-lg bg-gray-200" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-3 w-14 rounded bg-gray-100" />
                                    <div className="h-4 w-2/5 rounded bg-gray-200" />
                                    <div className="h-3.5 w-1/3 rounded bg-gray-100" />
                                </div>
                            </div>
                            <div className="h-5 w-20 rounded bg-gray-200" />
                        </li>
                    ))}
                </ul>
            </div>

            {/* 결제 정보 섹션 (좌우 2열) */}
            <div className="mt-8">
                <div className="border-b border-gray-200 pb-2.5">
                    <div className="h-5 w-20 rounded bg-gray-200" />
                </div>
                <div className="grid gap-8 py-5 md:grid-cols-2">
                    <div className="space-y-3">
                        {Array.from({ length: 4 }).map((_, idx) => (
                            <div key={idx} className="flex justify-between">
                                <div className="h-4 w-16 rounded bg-gray-100" />
                                <div className="h-4 w-32 rounded bg-gray-200" />
                            </div>
                        ))}
                    </div>
                    <div className="space-y-3">
                        {Array.from({ length: 4 }).map((_, idx) => (
                            <div key={idx} className="flex justify-between">
                                <div className="h-4 w-20 rounded bg-gray-100" />
                                <div className="h-4 w-24 rounded bg-gray-200" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

// 3) 주문 상세 - 주문 항목 페이징 전환용 스켈레톤
export function OrderItemsListSkeleton({ count = 4 }) {
    return (
        <ul
            role="status"
            aria-label="주문 항목 불러오는 중"
            className="animate-pulse divide-y divide-gray-200"
        >
            {Array.from({ length: count }).map((_, idx) => (
                <li key={idx} className="flex items-center justify-between gap-4 py-5">
                    <div className="flex flex-1 items-center gap-4">
                        <div className="h-20 w-28 shrink-0 rounded-lg bg-gray-200" />
                        <div className="flex-1 space-y-2">
                            <div className="h-3 w-14 rounded bg-gray-100" />
                            <div className="h-4 w-2/5 rounded bg-gray-200" />
                            <div className="h-3.5 w-1/3 rounded bg-gray-100" />
                        </div>
                    </div>
                    <div className="h-5 w-20 rounded bg-gray-200" />
                </li>
            ))}
        </ul>
    );
}

// 4) 주문 상세 - 취소·환불 정보 페이징 전환용 스켈레톤
export function RefundHistoryListSkeleton({ count = 3 }) {
    return (
        <ul
            role="status"
            aria-label="취소·환불 정보 불러오는 중"
            className="animate-pulse divide-y divide-gray-200"
        >
            {Array.from({ length: count }).map((_, idx) => (
                <li key={idx} className="space-y-2.5 py-5">
                    {Array.from({ length: 6 }).map((__, rowIdx) => (
                        <div key={rowIdx} className="flex justify-between">
                            <div className="h-4 w-20 rounded bg-gray-100" />
                            <div className="h-4 w-32 rounded bg-gray-200" />
                        </div>
                    ))}
                </li>
            ))}
        </ul>
    );
}

// 5) 결제 정보 좌측(토스 단건 조회) 단독 로딩용 스켈레톤
export function PaymentInfoSkeleton() {
    return (
        <div
            role="status"
            aria-label="결제 상세 정보 불러오는 중"
            className="animate-pulse space-y-2.5"
        >
            {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between">
                    <div className="h-4 w-16 rounded bg-gray-100" />
                    <div className="h-4 w-32 rounded bg-gray-200" />
                </div>
            ))}
        </div>
    );
}

// 4) 취소·환불 신청 스켈레톤 (OrderRefundPage용)
export function OrderRefundSkeleton() {
    return (
        <div role="status" aria-label="취소 가능 항목 불러오는 중" className="mt-8 animate-pulse">
            {/* 취소할 클래스 섹션 */}
            <div className="border-b border-gray-200 pb-2.5">
                <div className="h-5 w-28 rounded bg-gray-200" />
            </div>
            <div className="flex items-center justify-between border-b border-gray-200 py-3">
                <div className="h-4 w-20 rounded bg-gray-200" />
                <div className="h-3.5 w-24 rounded bg-gray-100" />
            </div>
            <ul className="divide-y divide-gray-200">
                {Array.from({ length: 2 }).map((_, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-4 py-5">
                        <div className="flex flex-1 items-center gap-4">
                            <div className="h-4 w-4 shrink-0 rounded bg-gray-200" />
                            <div className="h-20 w-28 shrink-0 rounded-lg bg-gray-200" />
                            <div className="flex-1 space-y-2">
                                <div className="h-4 w-2/5 rounded bg-gray-200" />
                                <div className="h-3.5 w-1/3 rounded bg-gray-100" />
                                <div className="h-3.5 w-24 rounded bg-gray-100" />
                            </div>
                        </div>
                        <div className="h-5 w-20 rounded bg-gray-200" />
                    </li>
                ))}
            </ul>

            {/* 예상 환불 금액 섹션 */}
            <div className="mt-8">
                <div className="border-b border-gray-200 pb-2.5">
                    <div className="h-5 w-28 rounded bg-gray-200" />
                </div>
                <div className="space-y-3 py-5">
                    {Array.from({ length: 4 }).map((_, idx) => (
                        <div key={idx} className="flex justify-between">
                            <div className="h-4 w-24 rounded bg-gray-100" />
                            <div className="h-4 w-20 rounded bg-gray-200" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// 4) 예약·수강 내역 목록 스켈레톤 (ReservationHistoryPage용)
export function ReservationHistorySkeleton({ count = 4 }) {
    return (
        <ul
            role="status"
            aria-label="예약 및 수강 내역 불러오는 중"
            className="animate-pulse divide-y divide-gray-200"
        >
            {Array.from({ length: count }).map((_, idx) => (
                <li key={idx} className="flex items-center justify-between gap-4 py-6">
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                        <div className="h-24 w-36 shrink-0 rounded-lg bg-gray-200" />
                        <div className="min-w-0 flex-1 space-y-2.5">
                            <div className="h-3.5 w-24 rounded bg-gray-200" />
                            <div className="h-5 w-2/5 rounded bg-gray-200" />
                            <div className="h-3.5 w-3/5 rounded bg-gray-100" />
                            <div className="h-3.5 w-28 rounded bg-gray-100" />
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                        <div className="h-9 w-24 rounded-lg bg-gray-200" />
                        <div className="flex gap-2">
                            <div className="h-9 w-24 rounded-lg bg-gray-100" />
                            <div className="h-9 w-24 rounded-lg bg-gray-100" />
                        </div>
                    </div>
                </li>
            ))}
        </ul>
    );
}
