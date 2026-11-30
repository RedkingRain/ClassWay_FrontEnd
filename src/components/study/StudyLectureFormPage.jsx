import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CircleAlert } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { authFetch } from '../../utils/auth.js';
import { toEmbedUrl } from '../../utils/format.js';
import Dropdown from '../common/Dropdown.jsx';
import TiptapEditor from '../common/TiptapEditor.jsx';

const VIDEO_URL_MESSAGE = '올바른 영상 주소가 아닙니다. YouTube, Vimeo 주소만 등록할 수 있습니다.';
const SAVE_FAIL_MESSAGE = '컨텐츠 등록에 실패하였습니다.';

// 강의 컨텐츠 수정 (STUDY-003), 강의 자체는 대시보드 커리큘럼 수정 모드에서 만들고 여기서 영상과 본문을 채움
function StudyLectureFormPage() {
    const { classId, lectureId } = useParams();
    const navigate = useNavigate();
    const { user, isLoading: isAuthLoading } = useAuth();

    const requestKey = `${classId}:${lectureId}:${user?.userId ?? 'guest'}`;
    const [loaded, setLoaded] = useState({ key: null, state: 'loading', dashboard: null });
    const loadState = loaded.key === requestKey ? loaded.state : 'loading';
    const dashboard = loaded.dashboard;

    const [chapterId, setChapterId] = useState('');
    const [title, setTitle] = useState('');
    const [videoUrl, setVideoUrl] = useState('');
    const [minutes, setMinutes] = useState('');
    const [seconds, setSeconds] = useState('');
    const [content, setContent] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isAuthLoading) return;

        if (!user) {
            navigate(`/login?returnUrl=${encodeURIComponent(`/study/${classId}/${lectureId}/edit`)}`, { replace: true });
            return;
        }

        let ignore = false;

        async function fetchForm() {
            try {
                // 챕터 목록은 대시보드 API에 있어서 강의와 같이 부름 (둘을 동시에 보내 기다리는 시간을 줄임)
                const urls = [
                    `/study/${encodeURIComponent(classId)}`,
                    `/study/${encodeURIComponent(classId)}/lectures/${encodeURIComponent(lectureId)}`,
                ];
                const responses = await Promise.all(urls.map((url) => authFetch(url)));
                const results = await Promise.all(responses.map((response) => response.json().catch(() => ({}))));
                if (ignore) return;

                if (responses.some((response) => response.status === 403)) {
                    navigate(`/classes/${encodeURIComponent(classId)}`, { replace: true });
                    return;
                }
                if (responses.some((response) => response.status === 404)) {
                    setLoaded({ key: requestKey, state: 'notFound', dashboard: null });
                    return;
                }
                if (responses.some((response, index) => !response.ok || !results[index].success)) {
                    setLoaded({ key: requestKey, state: 'error', dashboard: null });
                    return;
                }

                const dashboardData = results[0].data;
                // 수강생, 관리자, 오프라인 클래스는 이 화면을 쓸 일이 없어서 강의실로 돌려보냄 (실제 권한 검사는 서버)
                if (!dashboardData.isTutor || dashboardData.classType !== 'ONLINE') {
                    navigate(`/study/${encodeURIComponent(classId)}`, { replace: true });
                    return;
                }

                const lecture = results[1].data;
                setChapterId(String(lecture.chapterId));
                setTitle(lecture.title ?? '');
                setVideoUrl(lecture.videoUrl ?? '');
                setMinutes(lecture.durationSec ? String(Math.floor(lecture.durationSec / 60)) : '');
                setSeconds(lecture.durationSec ? String(lecture.durationSec % 60) : '');
                setContent(lecture.content ?? '');
                setLoaded({ key: requestKey, state: 'done', dashboard: dashboardData });
            } catch {
                if (!ignore) setLoaded({ key: requestKey, state: 'error', dashboard: null });
            }
        }

        fetchForm();

        return () => {
            ignore = true;
        };
    }, [classId, lectureId, user, isAuthLoading, requestKey, navigate]);

    if (loadState === 'loading') {
        return (
            <main role="status" aria-label="불러오는 중" className="mx-auto max-w-5xl animate-pulse px-4 py-10">
                <div className="h-4 w-40 rounded bg-gray-200" />
                <div className="mt-4 h-8 w-56 rounded bg-gray-200" />
                <div className="mt-10 h-96 rounded-2xl bg-gray-200" />
            </main>
        );
    }

    if (loadState === 'notFound' || loadState === 'error') {
        return (
            <main className="mx-auto max-w-5xl px-4 py-32 text-center">
                <p className="text-lg font-semibold text-gray-900">
                    {loadState === 'notFound'
                        ? '존재하지 않는 강의입니다.'
                        : '정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'}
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

    const embedUrl = toEmbedUrl(videoUrl.trim());
    // Dropdown은 value를 === 로 비교해서, 문자열로 들고 있는 chapterId와 맞게 문자열로 바꿈
    const chapterOptions = dashboard.chapters.map((chapter, index) => ({
        value: String(chapter.chapterId),
        label: `CH ${index + 1}. ${chapter.title}`,
    }));

    async function handleSubmit(event) {
        event.preventDefault();

        // 소수를 넣어도 정수 초가 되게 정수로 바꿈
        const mins = parseInt(minutes || '0', 10) || 0;
        const secs = parseInt(seconds || '0', 10) || 0;
        const durationSec = mins * 60 + secs;
        // 서버도 같은 검사를 하지만, 보내기 전에 바로 알려 주려고 먼저 확인함
        if (!title.trim()) return setErrorMessage('제목을 입력해주세요.');
        if (!embedUrl) return setErrorMessage(VIDEO_URL_MESSAGE);
        if (mins < 0 || secs < 0 || secs > 59) return setErrorMessage('분은 0 이상, 초는 0~59 사이로 입력해주세요.');
        if (durationSec < 1) return setErrorMessage('영상 길이를 입력해주세요.');
        if (!content) return setErrorMessage('내용을 입력해주세요.');

        setErrorMessage('');
        setIsSaving(true);
        try {
            const url = `/study/${encodeURIComponent(classId)}/lectures/${encodeURIComponent(lectureId)}`;
            const response = await authFetch(url, {
                method: 'PATCH',
                body: JSON.stringify({
                    chapterId: Number(chapterId),
                    title: title.trim(),
                    videoUrl: videoUrl.trim(),
                    durationSec,
                    content,
                }),
            });
            const result = await response.json().catch(() => ({}));

            if (!response.ok || !result.success) {
                // 승인 대기, 판매 중지처럼 서버가 이유를 보내 주면 그 글을 보여 줌
                setErrorMessage(result.message || SAVE_FAIL_MESSAGE);
                return;
            }
            // 뒤로 가기를 눌렀을 때 작성 화면으로 돌아오지 않게 replace
            navigate(`/study/${encodeURIComponent(classId)}/${encodeURIComponent(lectureId)}`, { replace: true });
        } catch {
            setErrorMessage(SAVE_FAIL_MESSAGE);
        } finally {
            setIsSaving(false);
        }
    }

    const inputClass =
        'w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-brand disabled:bg-gray-50';

    return (
        <main className="mx-auto max-w-5xl px-4 py-10">
            <Link to={`/study/${encodeURIComponent(classId)}`} className="text-sm text-gray-500 hover:text-gray-800">
                {dashboard.title} / 강의실
            </Link>
            <h1 className="mt-3 text-2xl font-semibold text-gray-900">강의 컨텐츠 수정</h1>

            <form onSubmit={handleSubmit} className="mt-8 border-t border-gray-900">
                <div className="flex flex-col gap-3 border-b border-gray-200 py-6 md:flex-row md:items-center">
                    <label htmlFor="lecture-chapter" className="w-32 shrink-0 text-sm font-semibold text-gray-900">
                        챕터 <span className="text-point">*</span>
                    </label>
                    <Dropdown
                        id="lecture-chapter"
                        label="챕터"
                        options={chapterOptions}
                        value={chapterId}
                        onChange={setChapterId}
                        className="w-full md:max-w-sm"
                    />
                </div>

                <div className="flex flex-col gap-3 border-b border-gray-200 py-6 md:flex-row md:items-center">
                    <label htmlFor="lecture-title" className="w-32 shrink-0 text-sm font-semibold text-gray-900">
                        제목 <span className="text-point">*</span>
                    </label>
                    <input
                        id="lecture-title"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        maxLength={100}
                        placeholder="강의 제목을 입력하세요 (예: 레이어 이해하기)"
                        className={inputClass}
                    />
                </div>

                <div className="flex flex-col gap-3 border-b border-gray-200 py-6 md:flex-row">
                    <label htmlFor="lecture-video" className="w-32 shrink-0 pt-2.5 text-sm font-semibold text-gray-900">
                        영상 <span className="text-point">*</span>
                    </label>
                    <div className="flex-1">
                        <input
                            id="lecture-video"
                            value={videoUrl}
                            onChange={(event) => setVideoUrl(event.target.value)}
                            maxLength={255}
                            placeholder="https://www.youtube.com/watch?v=... 또는 https://vimeo.com/..."
                            className={`${inputClass} ${videoUrl.trim() && !embedUrl ? 'border-red-500' : ''}`}
                        />
                        {videoUrl.trim() && !embedUrl ? (
                            <p className="mt-1.5 text-xs text-red-500">{VIDEO_URL_MESSAGE}</p>
                        ) : (
                            <p className="mt-1.5 text-xs text-gray-400">
                                YouTube, Vimeo 주소만 넣을 수 있습니다. 영상 파일 업로드는 지원하지 않습니다.
                            </p>
                        )}

                        {embedUrl && (
                            <div className="mt-3 aspect-video max-w-md overflow-hidden rounded-lg bg-black">
                                <iframe
                                    src={embedUrl}
                                    title="영상 미리보기"
                                    allow="encrypted-media; picture-in-picture; fullscreen"
                                    allowFullScreen
                                    // YouTube는 보낸 사이트 정보가 없으면 재생을 막음
                                    referrerPolicy="strict-origin-when-cross-origin"
                                    className="h-full w-full"
                                />
                            </div>
                        )}

                        <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
                            <span className="mr-2 font-medium text-gray-900">영상 길이</span>
                            <input
                                type="number"
                                min="0"
                                aria-label="분"
                                value={minutes}
                                onChange={(event) => setMinutes(event.target.value)}
                                className="w-20 rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-brand"
                            />
                            분
                            <input
                                type="number"
                                min="0"
                                max="59"
                                aria-label="초"
                                value={seconds}
                                onChange={(event) => setSeconds(event.target.value)}
                                className="w-20 rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-brand"
                            />
                            초
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-3 border-b border-gray-200 py-6 md:flex-row">
                    <span className="w-32 shrink-0 pt-2 text-sm font-semibold text-gray-900">
                        내용 <span className="text-point">*</span>
                    </span>
                    <div className="min-w-0 flex-1">
                        <TiptapEditor
                            value={content}
                            onChange={setContent}
                            placeholder="내용을 입력하세요..."
                            limit={5000}
                            label="강의 내용"
                            rich
                        />
                    </div>
                </div>

                {errorMessage && (
                    <p
                        role="alert"
                        className="mt-6 flex items-center gap-2 whitespace-pre-line rounded-lg border border-red-500 px-4 py-3 text-sm text-red-500"
                    >
                        <CircleAlert size={16} className="shrink-0" />
                        {errorMessage}
                    </p>
                )}

                <div className="mt-6 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm text-gray-800 hover:bg-gray-50"
                    >
                        취소
                    </button>
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="rounded-lg bg-brand px-6 py-2.5 text-sm text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isSaving ? '저장 중...' : '저장'}
                    </button>
                </div>
            </form>
        </main>
    );
}

export default StudyLectureFormPage;