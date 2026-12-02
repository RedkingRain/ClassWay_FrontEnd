import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CircleAlert, FileText, Paperclip, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { authFetch } from '../../utils/auth.js';
import Dropdown from '../common/Dropdown.jsx';
import TiptapEditor from '../common/TiptapEditor.jsx';

const TYPE_OPTIONS = [
    { value: 'NOTICE', label: '공지' },
    { value: 'MATERIAL', label: '자료' },
];
const MAX_FILE_COUNT = 3;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
// 서버 허용 목록과 같게 맞춤 (최종 검사는 서버)
const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.zip,.pptx,.docx,.xlsx,.hwp,.txt';

// 공지 / 학습 자료 등록, 수정 (STUDY-004), 주소에 postId가 있으면 수정
function StudyPostFormPage() {
    const { classId, postId } = useParams();
    const navigate = useNavigate();
    const { user, isLoading: isAuthLoading } = useAuth();
    const isEdit = postId !== undefined;
    const pagePath = isEdit ? `/study/${classId}/notice/${postId}/edit` : `/study/${classId}/notice/new`;

    const requestKey = `${classId}:${postId ?? 'new'}:${user?.userId ?? 'guest'}`;
    const [loaded, setLoaded] = useState({ key: null, state: 'loading', classTitle: '' });
    const loadState = loaded.key === requestKey ? loaded.state : 'loading';

    const [type, setType] = useState('NOTICE');
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [isPinned, setIsPinned] = useState(false);
    // 서버가 [지울 기존 파일 번호]와 [새 파일]을 따로 받아서 나눠 들고 있음
    const [keptFiles, setKeptFiles] = useState([]);
    const [deleteFileIds, setDeleteFileIds] = useState([]);
    const [newFiles, setNewFiles] = useState([]);
    const [errorMessage, setErrorMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isAuthLoading) return;

        if (!user) {
            navigate(`/login?returnUrl=${encodeURIComponent(pagePath)}`, { replace: true });
            return;
        }

        let ignore = false;

        async function fetchForm() {
            try {
                // 등록은 클래스 이름과 강사 여부만 필요해서 대시보드 API, 수정은 최신 내용을 다시 받으려고 상세 API
                const url = isEdit
                    ? `/study/${encodeURIComponent(classId)}/posts/${encodeURIComponent(postId)}`
                    : `/study/${encodeURIComponent(classId)}`;
                const response = await authFetch(url);
                const result = await response.json().catch(() => ({}));
                if (ignore) return;

                if (response.status === 403) {
                    navigate(`/classes/${encodeURIComponent(classId)}`, { replace: true });
                    return;
                }
                if (response.status === 404) {
                    setLoaded({ key: requestKey, state: 'notFound', classTitle: '' });
                    return;
                }
                if (!response.ok || !result.success) {
                    setLoaded({ key: requestKey, state: 'error', classTitle: '' });
                    return;
                }

                const data = result.data;
                // 수강생, 관리자는 이 화면을 쓸 일이 없어서 돌려보냄 (실제 권한 검사는 서버)
                if (!data.isTutor) {
                    navigate(isEdit ? `/study/${classId}/notice/${postId}` : `/study/${classId}`, { replace: true });
                    return;
                }

                // 등록, 수정 주소가 같은 화면을 다시 쓰므로 게시물이 바뀌면 이전 입력과 첨부 선택을 모두 새로 채움
                setType(isEdit ? data.type : 'NOTICE');
                setTitle(isEdit ? data.title ?? '' : '');
                setContent(isEdit ? data.content ?? '' : '');
                setIsPinned(isEdit ? data.isPinned ?? false : false);
                setKeptFiles(isEdit ? data.files ?? [] : []);
                setNewFiles([]);
                setDeleteFileIds([]);
                setErrorMessage('');
                setLoaded({ key: requestKey, state: 'done', classTitle: isEdit ? data.classTitle : data.title });
            } catch {
                if (!ignore) setLoaded({ key: requestKey, state: 'error', classTitle: '' });
            }
        }

        fetchForm();

        return () => {
            ignore = true;
        };
    }, [classId, postId, isEdit, pagePath, user, isAuthLoading, requestKey, navigate]);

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
                        ? '존재하지 않는 게시물입니다.'
                        : '정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'}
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

    function handleFileChange(event) {
        const picked = Array.from(event.target.files);
        // 같은 파일을 지웠다가 다시 골라도 onChange가 일어나게 비움
        event.target.value = '';

        if (keptFiles.length + newFiles.length + picked.length > MAX_FILE_COUNT) {
            setErrorMessage(`파일은 최대 ${MAX_FILE_COUNT}개까지 첨부할 수 있습니다.`);
            return;
        }
        // 너무 큰 파일은 서버 설정에 따라 이유 없는 에러가 날 수 있어서 보내기 전에 막음
        if (picked.some((file) => file.size > MAX_FILE_SIZE)) {
            setErrorMessage('파일은 10MB까지 첨부할 수 있습니다.');
            return;
        }
        setErrorMessage('');
        setNewFiles([...newFiles, ...picked]);
    }

    function removeKeptFile(fileId) {
        setKeptFiles(keptFiles.filter((file) => file.fileId !== fileId));
        setDeleteFileIds([...deleteFileIds, fileId]);
    }

    function removeNewFile(index) {
        setNewFiles(newFiles.filter((_, i) => i !== index));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const failMessage = isEdit ? '게시물 수정에 실패하였습니다.' : '게시물 등록에 실패하였습니다.';

        // 서버도 검사를 하지만, 보내기 전에 바로 알려 주려고 먼저 확인함
        if (!title.trim()) return setErrorMessage('제목을 입력해주세요.');
        if (!content) return setErrorMessage('내용을 입력해주세요.');

        // 파일과 글을 한 번에 보내야 해서 JSON 대신 FormData
        const formData = new FormData();
        formData.append('type', type);
        formData.append('title', title.trim());
        formData.append('content', content);
        // 체크한 뒤 자료로 바꿔도 고정으로 보내지 않음 (서버도 같은 규칙)
        formData.append('isPinned', type === 'NOTICE' && isPinned);
        newFiles.forEach((file) => formData.append('files', file));
        deleteFileIds.forEach((fileId) => formData.append('deleteFileIds', fileId));

        setErrorMessage('');
        setIsSaving(true);
        try {
            const url = isEdit
                ? `/study/${encodeURIComponent(classId)}/posts/${encodeURIComponent(postId)}`
                : `/study/${encodeURIComponent(classId)}/posts`;
            const response = await authFetch(url, { method: isEdit ? 'PATCH' : 'POST', body: formData });
            const result = await response.json().catch(() => ({}));

            if (!response.ok || !result.success) {
                setErrorMessage(result.message || failMessage);
                return;
            }
            const savedPostId = isEdit ? postId : result.data;
            // 뒤로 가기를 눌렀을 때 작성 화면으로 돌아오지 않게 replace
            navigate(`/study/${encodeURIComponent(classId)}/notice/${encodeURIComponent(savedPostId)}`, { replace: true });
        } catch {
            setErrorMessage(failMessage);
        } finally {
            setIsSaving(false);
        }
    }

    const fileCount = keptFiles.length + newFiles.length;
    const fileRowClass = 'flex items-center gap-3 rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-800';

    return (
        <main className="mx-auto max-w-5xl px-4 py-10">
            <Link to={`/study/${encodeURIComponent(classId)}`} className="text-sm text-gray-500 hover:text-gray-800">
                {loaded.classTitle} / 강의실
            </Link>
            <h1 className="mt-3 text-2xl font-semibold text-gray-900">
                공지 / 학습 자료 {isEdit ? '수정' : '등록'}
            </h1>

            <form onSubmit={handleSubmit} className="mt-8 border-t border-gray-900">
                <div className="flex flex-col gap-3 border-b border-gray-200 py-6 md:flex-row md:items-center">
                    <label htmlFor="post-type" className="w-32 shrink-0 text-sm font-semibold text-gray-900">
                        구분 <span className="text-point">*</span>
                    </label>
                    <Dropdown
                        id="post-type"
                        label="구분"
                        options={TYPE_OPTIONS}
                        value={type}
                        onChange={setType}
                        className="w-full md:max-w-48"
                    />
                    {type === 'NOTICE' && (
                        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm text-gray-700 md:ml-4">
                            <input
                                type="checkbox"
                                checked={isPinned}
                                onChange={(event) => setIsPinned(event.target.checked)}
                                className="h-4 w-4 accent-brand"
                            />
                            상단 고정
                        </label>
                    )}
                </div>

                <div className="flex flex-col gap-3 border-b border-gray-200 py-6 md:flex-row md:items-center">
                    <label htmlFor="post-title" className="w-32 shrink-0 text-sm font-semibold text-gray-900">
                        제목 <span className="text-point">*</span>
                    </label>
                    <input
                        id="post-title"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        maxLength={100}
                        placeholder="게시물 제목을 입력하세요"
                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-brand"
                    />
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
                            label="게시물 내용"
                            rich
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-3 border-b border-gray-200 py-6 md:flex-row">
                    <span className="w-32 shrink-0 pt-3 text-sm font-semibold text-gray-900">첨부 파일</span>
                    <div className="min-w-0 flex-1 space-y-2">
                        {keptFiles.map((file) => (
                            <div key={file.fileId} className={fileRowClass}>
                                <FileText size={16} className="shrink-0 text-gray-500" />
                                <span className="min-w-0 flex-1 truncate">{file.fileName}</span>
                                <button
                                    type="button"
                                    onClick={() => removeKeptFile(file.fileId)}
                                    aria-label={`${file.fileName} 삭제`}
                                    className="shrink-0 text-gray-400 hover:text-gray-700"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ))}
                        {newFiles.map((file, index) => (
                            <div key={`${file.name}-${index}`} className={fileRowClass}>
                                <FileText size={16} className="shrink-0 text-gray-500" />
                                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                                <button
                                    type="button"
                                    onClick={() => removeNewFile(index)}
                                    aria-label={`${file.name} 삭제`}
                                    className="shrink-0 text-gray-400 hover:text-gray-700"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ))}

                        {fileCount < MAX_FILE_COUNT && (
                            // label로 감싸면 숨긴 파일 입력 칸을 useRef 없이 열 수 있음
                            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-400 py-3 text-sm text-gray-700 hover:bg-gray-50 focus-within:border-brand">
                                <Paperclip size={15} />
                                파일 첨부
                                <input
                                    type="file"
                                    multiple
                                    accept={FILE_ACCEPT}
                                    onChange={handleFileChange}
                                    className="sr-only"
                                />
                            </label>
                        )}
                        <p className="text-xs text-gray-400">
                            최대 {MAX_FILE_COUNT}개, 파일당 10MB (PDF, JPG, PNG, ZIP, PPTX, DOCX, XLSX, HWP, TXT)
                        </p>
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
                        {isSaving ? '저장 중...' : isEdit ? '저장' : '등록'}
                    </button>
                </div>
            </form>
        </main>
    );
}

export default StudyPostFormPage;