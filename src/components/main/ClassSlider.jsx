import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ClassCard from '../common/ClassCard.jsx';

// 목록의 gap-4(16px)와 같아야 카드 1장만큼 정확히 움직임
const CARD_GAP = 16;

// direction은 1이면 오른쪽, -1이면 왼쪽
function slideByCard(box, direction) {
    if (!box || !box.firstElementChild) return;
    const step = box.firstElementChild.offsetWidth + CARD_GAP;
    box.scrollBy({ left: step * direction, behavior: 'smooth' });
}

// 메인 가로 슬라이드 화살표를 누를 때만 움직이고 featured는 이벤트용 큰 카드 3장
function ClassSlider({ title, classes, eyebrow, description, showRank = false, showEventLabel = false, featured = false }) {
    const scrollRef = useRef(null);

    // 카드 사이 간격 gap-4(1rem) 2칸을 빼고 3등분
    const itemWidth = featured ? 'w-[calc((100%-2rem)/3)]' : 'w-[23%]';

    return (
        <div>
            <div className="mb-5 flex items-end justify-between">
                <div>
                    {eyebrow && <p className="mb-1 text-sm font-semibold text-point">{eyebrow}</p>}
                    <h2 className="text-2xl font-semibold text-gray-900">{title}</h2>
                    {description && <p className="mt-1.5 text-gray-500">{description}</p>}
                </div>

                <div className="flex gap-3">
                    <button
                        type="button"
                        aria-label="이전 클래스"
                        onClick={() => slideByCard(scrollRef.current, -1)}
                        className="p-1 text-gray-400 transition hover:text-gray-900"
                    >
                        <ChevronLeft size={24} />
                    </button>
                    <button
                        type="button"
                        aria-label="다음 클래스"
                        onClick={() => slideByCard(scrollRef.current, 1)}
                        className="p-1 text-gray-400 transition hover:text-gray-900"
                    >
                        <ChevronRight size={24} />
                    </button>
                </div>
            </div>

            {/* 다음 카드 일부를 보여줘서 옆에 더 있다는 걸 알려줌 */}
            <ul
                ref={scrollRef}
                className="flex snap-x gap-4 overflow-x-auto pt-1 pb-4 [scrollbar-width:none]"
            >
                {classes.map((card, index) => (
                    <li key={card.classId} className={`${itemWidth} shrink-0 snap-start`}>
                        <ClassCard
                            card={card}
                            rank={showRank ? index + 1 : undefined}
                            showEventLabel={showEventLabel}
                            boxed={featured}
                        />
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default ClassSlider;
