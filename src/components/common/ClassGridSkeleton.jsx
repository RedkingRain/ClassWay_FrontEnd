// 클래스 카드(ClassCard)와 같은 크기의 회색 상자, 목록을 받는 동안 자리를 미리 잡아 둠
function ClassGridSkeleton({ count }) {
    return (
        <div
            role="status"
            aria-label="클래스 목록 불러오는 중"
            className="grid animate-pulse grid-cols-4 gap-x-4 gap-y-8"
        >
            {Array.from({ length: count }, (_, index) => (
                <div key={index}>
                    <div className="aspect-[4/3] rounded-xl bg-gray-200" />
                    <div className="mt-3 space-y-2">
                        <div className="h-4 w-20 rounded bg-gray-200" />
                        <div className="h-6 w-4/5 rounded bg-gray-200" />
                        <div className="h-4 w-3/5 rounded bg-gray-200" />
                        <div className="h-6 w-1/3 rounded bg-gray-200" />
                        <div className="h-6 w-14 rounded bg-gray-200" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export default ClassGridSkeleton;