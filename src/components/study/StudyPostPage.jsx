import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, Download, FileText } from 'lucide-react';
import DOMPurify from 'dompurify';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { authFetch } from '../../utils/auth.js';
import { formatDate } from '../../utils/format.js';
import { CONTENT_HTML_CLASS, openContentLinkInNewTab } from '../../utils/contentHtml.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import AlertModal from '../common/AlertModal.jsx';

function StudyPostSkeleton() {
    return (
        <main role="status" aria-label="게시물 불러오는 중" className="mx-auto max-w-4xl animate-pulse px-4 py-10">
            <div className="h-4 w-64 rounded bg-gray-200" />
            <div className="mt-6 h-4 w-10 rounded bg-gray-200" />
            <div className="mt-3 h-7 w-1/2 rounded bg-gray-200" />
            <div className="mt-3 h-4 w-48 rounded bg-gray-200" />
            <div className="mt-10 h-40 rounded-xl bg-gray-200" />
        </main>
    );
}

// 공지 / 학습 자료 상세: 구매한 회원, 클래스 강사, 관리자만 서버가 보여 줌
function StudyPostPage() {
    const { classId, postId } = useParams();
    const navigate = useNavigate();
    const { user, isLoading: isAuthLoading } = useAuth();

    // 다른 게시물로 가거나 로그인한 사람이 바뀌면 이름표가 바뀌어서 다시 불러옴
    const requestKey = `${classId}:${postId}:${user?.userId ?? 'guest'}`;
    const [loaded, setLoaded] = useState({ key: null, state: 'loading', post: null });
    const loadState = loaded.key === requestKey ? loaded.state : 'loading';
    const post = loaded.post;
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    // 삭제, 다운로드 결과 안내창 (isDone이면 닫을 때 강의실로 이동)
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        if (isAuthLoading) return;

        if (!user) {
            navigate(`/login?returnUrl=${encodeURIComponent(`/study/${classId}/notice/${postId}`)}`, { replace: true });
            return;
        }

        let ignore = false;

        async function fetchPost() {
            try {
                const response = await authFetch(
                    `/study/${encodeURIComponent(classId)}/posts/${encodeURIComponent(postId)}`,
                );
                const result = await response.json().catch(() => ({}));
                if (ignore) return;

                if (response.status === 403) {
                    navigate(`/classes/${encodeURIComponent(classId)}`, { replace: true });
                    return;
                }
                if (response.status === 404) {
                    setLoaded({ key: requestKey, state: 'notFound', post: null });
                    return;
                }
                if (!response.ok || !result.success) {
                    setLoaded({ key: requestKey, state: 'error', post: null });
                    return;
                }

                setLoaded({ key: requestKey, state: 'done', post: result.data });
            } catch {
                if (!ignore) setLoaded({ key: requestKey, state: 'error', post: null });
            }
        }

        fetchPost();

        return () => {
            ignore = true;
        };
    }, [classId, postId, user, isAuthLoading, requestKey, navigate]);

    async function handleDownload(file) {
        try {
            const response = await authFetch(
                `/study/${encodeURIComponent(classId)}/posts/${encodeURIComponent(postId)}/files/${encodeURIComponent(file.fileId)}`,
            );
            if (!response.ok) {
                setNotice({
                    title: '파일을 내려받지 못했습니다.',
                    message: response.status === 404 ? '파일을 찾을 수 없습니다.' : '잠시 후 다시 시도해 주세요.',
                    isDone: false,
                });
                return;
            }

            // 로그인 토큰을 보내야 해서 a 링크 대신, 받은 파일에 임시 주소를 붙여 내려받게 함
            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = file.fileName;
            link.click();
            // 바로 지우면 일부 브라우저에서 내려받기가 시작되기 전에 주소가 사라져서 잠깐 기다림
            setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
        } catch {
            setNotice({ title: '파일을 내려받지 못했습니다.', message: '잠시 후 다시 시도해 주세요.', isDone: false });
        }
    }

    async function handleDelete() {
        setIsConfirmOpen(false);
        try {
            const response = await authFetch(
                `/study/${encodeURIComponent(classId)}/posts?postIds=${encodeURIComponent(postId)}`,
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
        // 지운 게시물 화면에 남아 있으면 안 되므로 강의실로 보냄 (뒤로 가기로 돌아오지 않게 replace)
        if (notice.isDone) {
            navigate(`/study/${encodeURIComponent(classId)}`, { replace: true });
            return;
        }
        setNotice(null);
    }

    if (loadState === 'loading') {
        return <StudyPostSkeleton />;
    }

    if (loadState === 'notFound' || loadState === 'error') {
        return (
            <main className="mx-auto max-w-4xl px-4 py-32 text-center">
                <p className="text-lg font-semibold text-gray-900">
                    {loadState === 'notFound'
                        ? '존재하지 않는 게시물입니다.'
                        : '게시물을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'}
                </p>
                <Link
                    to={`/study/${encodeURIComponent(classId)}`}
                    className="mt-5 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand/90"
                >
                    강의실로
                </Link>
            </main>
        );
    }

    const isNotice = post.type === 'NOTICE';
    const safeHtml = DOMPurify.sanitize(post.content ?? '');

    return (
        <main className="mx-auto max-w-4xl px-4 py-10">
            <nav aria-label="경로" className="flex items-center gap-1 text-sm text-gray-500">
                <Link to={`/study/${post.classId}`} className="hover:text-gray-800">
                    {post.classTitle}
                </Link>
                <ChevronRight size={14} />
                <span className="text-gray-900">공지 / 학습 자료</span>
            </nav>

            <div className="mt-6 flex items-start justify-between gap-4 border-b border-gray-900 pb-6">
                <div className="min-w-0">
                    <p className={isNotice ? 'text-sm font-medium text-point' : 'text-sm text-gray-500'}>
                        {isNotice ? '공지' : '자료'}
                    </p>
                    <h1 className="mt-1 break-words text-2xl font-semibold text-gray-900">{post.title}</h1>
                    <p className="mt-2 text-sm text-gray-500">
                        {post.tutorNickname} 강사 | {formatDate(post.createdAt)} | 조회 {post.viewCount}
                    </p>
                </div>

                {post.isTutor && (
                    <div className="flex shrink-0 gap-2">
                        <Link
                            to={`/study/${post.classId}/notice/${post.postId}/edit`}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-800 hover:bg-gray-50"
                        >
                            수정
                        </Link>
                        <button
                            type="button"
                            onClick={() => setIsConfirmOpen(true)}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-red-500 hover:bg-gray-50"
                        >
                            삭제
                        </button>
                    </div>
                )}
            </div>

            <div
                className={`mt-8 ${CONTENT_HTML_CLASS}`}
                // 원본 content를 그대로 넣으면 XSS 위험이 있어서 정화한 HTML만 넣음
                dangerouslySetInnerHTML={{ __html: safeHtml }}
                onClick={openContentLinkInNewTab}
            />

            {post.files.length > 0 && (
                <section className="mt-10">
                    <h2 className="text-sm font-semibold text-gray-900">첨부 파일 {post.files.length}</h2>
                    <ul className="mt-3 space-y-2">
                        {post.files.map((file) => (
                            <li key={file.fileId}>
                                <button
                                    type="button"
                                    onClick={() => handleDownload(file)}
                                    aria-label={`${file.fileName} 내려받기`}
                                    className="flex w-full items-center gap-3 rounded-lg border border-gray-200 px-4 py-3 text-left text-sm text-gray-800 hover:bg-gray-50"
                                >
                                    <FileText size={16} className="shrink-0 text-gray-500" />
                                    <span className="min-w-0 flex-1 truncate">{file.fileName}</span>
                                    <Download size={16} className="shrink-0 text-gray-500" />
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <div className="mt-10 border-t border-gray-200 pt-8 text-center">
                <Link
                    to={`/study/${post.classId}`}
                    className="inline-block rounded-lg border border-gray-300 px-6 py-2.5 text-sm text-gray-800 hover:bg-gray-50"
                >
                    목록으로
                </Link>
            </div>

            {isConfirmOpen && (
                <ConfirmModal
                    title="해당 게시물을 삭제하시겠습니까?"
                    message="삭제한 게시물은 되돌릴 수 없습니다."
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

export default StudyPostPage;