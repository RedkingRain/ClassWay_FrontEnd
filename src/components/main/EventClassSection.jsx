import ClassSlider from './ClassSlider.jsx';
import { useApiData } from '../../utils/api.js';
import ClassGridSkeleton from '../common/ClassGridSkeleton.jsx';

// 와이어프레임 기준으로 이벤트 클래스가 4개보다 적으면 섹션을 숨김
const MIN_EVENT_COUNT = 4;

// 메인 이벤트 중인 클래스 (MAIN-003)
function EventClassSection() {
    const { state, data } = useApiData('/classes/events');
    const classes = data ?? [];

    if (state === 'loading') {
        return (
            <section className="mx-auto max-w-6xl px-4 py-10">
                <h2 className="mb-5 text-2xl font-semibold text-gray-900">이벤트 중인 클래스</h2>
                <ClassGridSkeleton count={4} />
            </section>
        );
    }

    if (state !== 'done' || classes.length < MIN_EVENT_COUNT) {
        return null;
    }

    return (
        <section className="mx-auto max-w-6xl px-4 py-10">
            <ClassSlider
                eyebrow="EVENT"
                title="이벤트 중인 클래스"
                description="지금 할인 중인 클래스를 놓치지 마세요."
                classes={classes}
                showEventLabel
                featured
            />
        </section>
    );
}

export default EventClassSection;
