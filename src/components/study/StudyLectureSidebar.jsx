import { Link } from 'react-router-dom';

// 강의 컨텐츠 화면 오른쪽 강의 목록 (STUDY-002), 현재 강의를 강조함
function StudyLectureSidebar({ classId, chapters, currentLectureId, isTutor }) {
    const lectures = chapters.flatMap((chapter) => chapter.lectures);

    return (
        <aside className="w-full shrink-0 lg:w-72">
            <div className="flex items-center justify-between border-b-2 border-gray-900 pb-3">
                <h2 className="font-semibold text-gray-900">강의 목록</h2>
                <span className="text-sm text-gray-500">{lectures.length}강</span>
            </div>

            <ul>
                {chapters.map((chapter, chapterIndex) => (
                    <li key={chapter.chapterId}>
                        <p className="border-b border-gray-200 px-3 pb-2 pt-5 text-xs text-gray-500">
                            CH {chapterIndex + 1}
                        </p>
                        <ol className="py-2">
                            {chapter.lectures.map((item) => {
                                const isCurrent = item.lectureId === currentLectureId;
                                // 번호는 챕터를 넘어 이어서 셈 (와이어프레임)
                                const number = lectures.findIndex((one) => one.lectureId === item.lectureId) + 1;
                                return (
                                    <li key={item.lectureId}>
                                        <Link
                                            to={`/study/${classId}/${item.lectureId}`}
                                            aria-current={isCurrent ? 'page' : undefined}
                                            className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
                                                isCurrent ? 'bg-brand-soft font-semibold text-brand' : 'text-gray-800 hover:bg-gray-50'
                                            }`}
                                        >
                                            <span className="font-semibold text-brand">
                                                {String(number).padStart(2, '0')}
                                            </span>
                                            <span className="flex-1">{item.title}</span>
                                            {isTutor && !item.hasContent && (
                                                <span className="shrink-0 text-xs text-orange-500">컨텐츠 미등록</span>
                                            )}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ol>
                    </li>
                ))}
            </ul>

            <Link
                to={`/study/${classId}`}
                className="mt-4 block rounded-lg border border-gray-300 py-3 text-center text-sm text-gray-900 hover:bg-gray-50"
            >
                강의실로 돌아가기
            </Link>
        </aside>
    );
}

export default StudyLectureSidebar;
