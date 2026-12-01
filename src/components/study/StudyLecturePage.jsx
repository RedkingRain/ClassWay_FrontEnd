import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import DOMPurify from 'dompurify';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { authFetch } from '../../utils/auth.js';
import { toEmbedUrl } from '../../utils/format.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import AlertModal from '../common/AlertModal.jsx';
import StudyLectureSidebar from './StudyLectureSidebar.jsx';



// 01, 02처럼 두 자리로 맞춤
function toNumberText(index) {
    return String(index + 1).padStart(2, '0');
}

function StudyLectureSkeleton() {
    return (
        <main role="status" aria-label="강의 불러오는 중" className="mx-auto max-w-6xl animate-pulse px-4 py-10">
            <div className="flex gap-12">
                <div className="flex-1">
                    <div className="h-4 w-64 rounded bg-gray-200" />
                    <div className="mt-6 h-7 w-1/2 rounded bg-gray-200" />
                    <div className="mt-3 h-4 w-32 rounded bg-gray-200" />
                    <div className="mt-8 aspect-video rounded-xl bg-gray-200" />
                </div>
                <div className="hidden h-96 w-72 shrink-0 rounded-xl bg-gray-200 lg:block" />
            </div>
        </main>
    );
}

// 강의 컨텐츠 (STUDY-002), 구매한 회원, 클래스 주인 강사, 관리자만 서버가 보여 줌
function StudyLecturePage() {
    const { classId, lectureId } = useParams();
    const navigate = useNavigate();
    const { user, isLoading: isAuthLoading } = useAuth();

    // 이전/다음으로 강의가 바뀌거나 로그인한 사람이 바뀌면 이름표가 바뀌어서 다시 불러옴
    const requestKey = `${classId}:${lectureId}:${user?.userId ?? 'guest'}`;
    const [loaded, setLoaded] = useState({ key: null, state: 'loading', lecture: null });
    const loadState = loaded.key === requestKey ? loaded.state : 'loading';
    const lecture = loaded.lecture;
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    // 삭제 결과 안내창 (isDone이면 닫을 때 강의실로 이동)
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        if (isAuthLoading) return;

        if (!user) {
            navigate(`/login?returnUrl=${encodeURIComponent(`/study/${classId}/${lectureId}`)}`, { replace: true });
            return;
        }

        // 화면 아래 [다음 강의]를 눌러도 새 강의는 맨 위부터 보이게 함
        window.scrollTo({ top: 0 });

        let ignore = false;

        async function fetchLecture() {
            try {
                const response = await authFetch(
                    `/study/${encodeURIComponent(classId)}/lectures/${encodeURIComponent(lectureId)}`,
                );
                const result = await response.json().catch(() => ({}));
                if (ignore) return;

                if (response.status === 403) {
                    navigate(`/classes/${encodeURIComponent(classId)}`, { replace: true });
                    return;
                }
                if (response.status === 404) {
                    setLoaded({ key: requestKey, state: 'notFound', lecture: null });
                    return;
                }
                if (!response.ok || !result.success) {
                    setLoaded({ key: requestKey, state: 'error', lecture: null });
                    return;
                }

                setLoaded({ key: requestKey, state: 'done', lecture: result.data });
            } catch {
                if (!ignore) setLoaded({ key: requestKey, state: 'error', lecture: null });
            }
        }

        fetchLecture();

        return () => {
            ignore = true;
        };
    }, [classId, lectureId, user, isAuthLoading, requestKey, navigate]);

    async function handleDelete() {
        setIsConfirmOpen(false);
        try {
            const response = await authFetch(
                `/study/${encodeURIComponent(classId)}/lectures?lectureIds=${encodeURIComponent(lectureId)}`,
                { method: 'DELETE' },
            );
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                setNotice({ title: '삭제하지 못했습니다.', message: result.message || '잠시 후 다시 시도해 주세요.', isDone: false });
                return;
            }
            setNotice({ title: '삭제 완료 되었습니다.', message: '', isDone: true });
        } catch {
            setNotice({ title: '삭제하지 못했습니다.', message: '잠시 후 다시 시도해 주세요.', isDone: false });
        }
    }

    function closeNotice() {
        // 지운 강의 화면에 남아 있으면 안 되므로 강의실로 보냄 (뒤로 가기로 돌아오지 않게 replace)
        if (notice.isDone) {
            navigate(`/study/${encodeURIComponent(classId)}`, { replace: true });
            return;
        }
        setNotice(null);
    }

    // 서버가 저장할 때 target 속성을 지워서, 본문 링크를 누르면 강의 화면을 떠나지 않게 새 탭으로 엶
    function handleContentClick(event) {
        const link = event.target.closest('a');
        if (!link) return;
        event.preventDefault();
        window.open(link.href, '_blank', 'noopener,noreferrer');
    }

    if (loadState === 'loading') {
        return <StudyLectureSkeleton />;
    }

    if (loadState === 'notFound' || loadState === 'error') {
        return (
            <main className="mx-auto max-w-6xl px-4 py-32 text-center">
                <p className="text-lg font-semibold text-gray-900">
                    {loadState === 'notFound'
                        ? '존재하지 않는 강의입니다.'
                        : '강의를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'}
                </p>
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="mt-5 rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand/90"
                >
                    이전 페이지로
                </button>
            </main>
        );
    }

    // 강의 번호는 챕터를 넘어 이어서 셈 (와이어프레임)
    const lectures = lecture.chapters.flatMap((chapter) => chapter.lectures);
    const numberOf = (id) => toNumberText(lectures.findIndex((item) => item.lectureId === id));
    const chapterIndex = lecture.chapters.findIndex((chapter) =>
        chapter.lectures.some((item) => item.lectureId === lecture.lectureId),
    );

    const embedUrl = toEmbedUrl(lecture.videoUrl);
    const safeHtml = lecture.content ? DOMPurify.sanitize(lecture.content) : '';
    const isEmpty = !embedUrl && !safeHtml;

    return (
        <main className="mx-auto max-w-6xl px-4 py-10">
            <div className="flex flex-col gap-12 lg:flex-row">
                <article className="min-w-0 flex-1">
                    <nav aria-label="경로" className="flex items-center gap-1 text-sm text-gray-500">
                        <Link to={`/study/${lecture.classId}`} className="hover:text-gray-800">
                            {lecture.classTitle}
                        </Link>
                        {lecture.chapterTitle && (
                            <>
                                <ChevronRight size={14} />
                                <span className="text-gray-900">
                                    CH {chapterIndex + 1}. {lecture.chapterTitle}
                                </span>
                            </>
                        )}
                    </nav>

                    <div className="mt-6 flex items-start justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-semibold text-gray-900">
                                {numberOf(lecture.lectureId)}. {lecture.title}
                            </h1>
                            <p className="mt-2 text-sm text-gray-500">
                                {lecture.tutorNickname} 강사 | {lecture.durationMinutes}분
                            </p>
                        </div>

                        {lecture.isTutor && (
                            <div className="flex shrink-0 gap-2">
                                <Link
                                    to={`/study/${lecture.classId}/${lecture.lectureId}/edit`}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-800 hover:bg-gray-50"
                                >
                                    수정
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setIsConfirmOpen(true)}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-800 hover:bg-gray-50"
                                >
                                    삭제
                                </button>
                            </div>
                        )}
                    </div>

                    {isEmpty ? (
                        <div className="mt-8 flex aspect-video items-center justify-center rounded-xl bg-gray-100 text-gray-500">
                            강의 준비 중
                        </div>
                    ) : (
                        <>
                            {embedUrl ? (
                                <iframe
                                    src={embedUrl}
                                    title={lecture.title}
                                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                                    allowFullScreen
                                    // YouTube는 보낸 사이트 정보가 없으면 재생을 막음
                                    referrerPolicy="strict-origin-when-cross-origin"
                                    className="mt-8 aspect-video w-full rounded-xl bg-gray-900"
                                />
                            ) : (
                                <div className="mt-8 flex aspect-video items-center justify-center rounded-xl bg-gray-900 text-gray-300">
                                    영상 준비 중
                                </div>
                            )}

                            {safeHtml && (
                                <div
                                    // 강사가 쓴 HTML 태그에는 className을 붙일 수 없어서 바깥에서 안쪽 태그 모양을 정함
                                    className="mt-8 leading-relaxed text-gray-700
            [&_p]:mb-3
            [&_strong]:font-bold [&_strong]:text-gray-900
            [&_em]:italic
            [&_h2]:mb-2 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-gray-900
            [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:font-semibold [&_h3]:text-gray-900
            [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5
            [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5
            [&_li]:mb-1
            [&_a]:text-brand [&_a]:underline
            [&_blockquote]:border-l-4 [&_blockquote]:border-gray-200 [&_blockquote]:pl-4 [&_blockquote]:text-gray-500
            [&_img]:my-4 [&_img]:w-full [&_img]:rounded-xl"
                                    // 원본 content를 그대로 넣으면 XSS 위험이 있어서 정화한 HTML만 넣음
                                    dangerouslySetInnerHTML={{ __html: safeHtml }}
                                    onClick={handleContentClick}
                                />
                            )}
                        </>
                    )}

                    <div className="mt-10 flex items-end justify-between gap-4 border-t border-gray-200 pt-6">
                        {/* 없는 쪽은 빈 칸을 두어 반대쪽 버튼이 자기 자리에 남게 함 */}
                        {lecture.prevLecture ? (
                            <Link to={`/study/${lecture.classId}/${lecture.prevLecture.lectureId}`} className="group">
                                <span className="text-xs text-gray-400">이전 강의로 가기</span>
                                <span className="mt-1 flex items-center gap-1 text-gray-500 group-hover:text-gray-900">
                                    <ChevronLeft size={18} />
                                    {numberOf(lecture.prevLecture.lectureId)}. {lecture.prevLecture.title}
                                </span>
                            </Link>
                        ) : (
                            <span />
                        )}
                        {lecture.nextLecture && (
                            <Link
                                to={`/study/${lecture.classId}/${lecture.nextLecture.lectureId}`}
                                className="group text-right"
                            >
                                <span className="text-xs text-gray-400">다음 강의로 가기</span>
                                <span className="mt-1 flex items-center gap-1 font-semibold text-brand group-hover:underline">
                                    {numberOf(lecture.nextLecture.lectureId)}. {lecture.nextLecture.title}
                                    <ChevronRight size={18} />
                                </span>
                            </Link>
                        )}
                    </div>
                </article>

                <StudyLectureSidebar
                    classId={lecture.classId}
                    chapters={lecture.chapters}
                    currentLectureId={lecture.lectureId}
                    isTutor={lecture.isTutor}
                />
            </div>

            {isConfirmOpen && (
                <ConfirmModal
                    title="해당 게시물을 삭제하시겠습니까?"
                    message="삭제한 강의는 되돌릴 수 없습니다."
                    cancelLabel="취소"
                    confirmLabel="삭제"
                    onCancel={() => setIsConfirmOpen(false)}
                    onConfirm={handleDelete}
                />
            )}
            <AlertModal
                isOpen={notice !== null}
                title={notice?.title}
                message={notice?.message}
                onClose={closeNotice}
            />
        </main>
    );
}

export default StudyLecturePage;
