import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, CircleAlert } from 'lucide-react';
import { authFetch } from '../../utils/auth.js';
import CurriculumEditor from '../common/CurriculumEditor.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import AlertModal from '../common/AlertModal.jsx';

// 강의 컨텐츠 (STUDY-001 온라인), 챕터를 접고 펼치고 강의를 누르면 강의 화면으로 이동
// 강사는 커리큘럼 수정 모드와 선택 삭제 모드를 씀 (STUDY-003), 저장, 삭제가 끝나면 onChanged로 대시보드를 다시 불러옴
function StudyLectureList({ classId, chapters, isTutor, onChanged }) {
    const lectureCount = chapters.reduce((sum, chapter) => sum + chapter.lectures.length, 0);

    // 처음에는 첫 챕터만 펼침
    const [openIds, setOpenIds] = useState(chapters.length > 0 ? [chapters[0].chapterId] : []);
    const isAllOpen = openIds.length === chapters.length;

    // view: 보기, delete: 선택 삭제, edit: 커리큘럼 수정
    const [mode, setMode] = useState('view');
    const [selectedIds, setSelectedIds] = useState([]);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    // 삭제 결과 안내창 (isDone이면 닫을 때 다시 불러옴)
    const [notice, setNotice] = useState(null);
    const [editError, setEditError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    // CurriculumEditor는 저장 버튼이 없고 부모가 ref로 saveCurriculum()을 불러야 저장됨
    const curriculumRef = useRef(null);

    function toggleChapter(chapterId) {
        if (openIds.includes(chapterId)) {
            setOpenIds(openIds.filter((id) => id !== chapterId));
        } else {
            setOpenIds([...openIds, chapterId]);
        }
    }

    function toggleAll() {
        setOpenIds(isAllOpen ? [] : chapters.map((chapter) => chapter.chapterId));
    }

    function toggleSelect(lectureId) {
        if (selectedIds.includes(lectureId)) {
            setSelectedIds(selectedIds.filter((id) => id !== lectureId));
        } else {
            setSelectedIds([...selectedIds, lectureId]);
        }
    }

    function changeMode(nextMode) {
        setMode(nextMode);
        setSelectedIds([]);
        setEditError('');
    }

    async function handleSave() {
        const check = curriculumRef.current.validate();
        if (!check.valid) {
            setEditError(check.message);
            return;
        }
        setEditError('');
        setIsSaving(true);
        try {
            await curriculumRef.current.saveCurriculum();
            onChanged();
        } catch (error) {
            // 승인 대기, 판매 중지 등 서버가 막은 이유를 그대로 보여 줌
            setEditError(error.message);
        } finally {
            setIsSaving(false);
        }
    }

    async function handleDelete() {
        setIsConfirmOpen(false);
        try {
            const response = await authFetch(
                `/study/${encodeURIComponent(classId)}/lectures?lectureIds=${selectedIds.join(',')}`,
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
        if (notice.isDone) {
            onChanged();
            return;
        }
        setNotice(null);
    }

    return (
        <section className="rounded-2xl border border-gray-200">
            <div className="flex items-center justify-between border-b border-gray-200 px-7 py-6">
                <h3 className="text-lg font-semibold text-gray-900">
                    강의 컨텐츠
                    <span className="ml-3 text-sm font-normal text-gray-400">
                        {mode === 'edit' ? '수정 중' : `챕터 ${chapters.length}개 | ${lectureCount}강`}
                    </span>
                </h3>

                <div className="flex items-center gap-2">
                    {mode === 'view' && lectureCount > 0 && (
                        <button
                            type="button"
                            onClick={toggleAll}
                            className="px-2 text-sm font-medium text-gray-900 hover:underline"
                        >
                            {isAllOpen ? '전체 챕터 닫기' : '전체 챕터 열기'}
                        </button>
                    )}

                    {isTutor && mode === 'view' && (
                        <>
                            {lectureCount > 0 && (
                                <button
                                    type="button"
                                    onClick={() => changeMode('delete')}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-800 hover:bg-gray-50"
                                >
                                    선택 삭제
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => changeMode('edit')}
                                className="rounded-lg bg-brand px-4 py-2 text-sm text-white hover:opacity-90"
                            >
                                {lectureCount > 0 ? '강의 컨텐츠 수정' : '강의 컨텐츠 등록'}
                            </button>
                        </>
                    )}

                    {mode !== 'view' && (
                        <button
                            type="button"
                            onClick={() => changeMode('view')}
                            disabled={isSaving}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-800 hover:bg-gray-50 disabled:opacity-50"
                        >
                            취소
                        </button>
                    )}
                    {mode === 'delete' && (
                        <button
                            type="button"
                            onClick={() => setIsConfirmOpen(true)}
                            disabled={selectedIds.length === 0}
                            className="rounded-lg bg-brand px-4 py-2 text-sm text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            삭제 {selectedIds.length > 0 && `(${selectedIds.length})`}
                        </button>
                    )}
                    {mode === 'edit' && (
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving}
                            className="rounded-lg bg-brand px-4 py-2 text-sm text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSaving ? '저장 중...' : '저장'}
                        </button>
                    )}
                </div>
            </div>

            {mode === 'edit' ? (
                <div className="p-6">
                    {editError && (
                        <p
                            role="alert"
                            className="mb-4 flex items-center gap-2 whitespace-pre-line rounded-lg border border-red-500 px-4 py-3 text-sm text-red-500"
                        >
                            <CircleAlert size={16} className="shrink-0" />
                            {editError}
                        </p>
                    )}
                    <CurriculumEditor ref={curriculumRef} classId={classId} disabled={isSaving} />
                </div>
            ) : lectureCount === 0 ? (
                <p className="py-14 text-center text-sm text-gray-400">아직 등록된 강의가 없습니다.</p>
            ) : (
                <ul>
                    {chapters.map((chapter, chapterIndex) => {
                        // 선택 삭제 중에는 고를 강의가 다 보이게 모든 챕터를 펼침
                        const isOpen = mode === 'delete' || openIds.includes(chapter.chapterId);
                        return (
                            <li key={chapter.chapterId} className="border-b border-gray-200 last:border-b-0">
                                <div className="p-3">
                                    <button
                                        type="button"
                                        onClick={() => toggleChapter(chapter.chapterId)}
                                        disabled={mode === 'delete'}
                                        aria-expanded={isOpen}
                                        className={`flex w-full items-center justify-between rounded-xl px-5 py-4 text-left transition ${
                                            isOpen ? 'bg-brand-soft' : 'hover:bg-brand-soft'
                                        }`}
                                    >
                                        <span>
                                            <span className="block text-xs tracking-wide text-gray-500">
                                                CHAPTER {chapterIndex + 1}
                                            </span>
                                            <span className="mt-1 block font-semibold text-gray-900">
                                                {chapter.title}
                                            </span>
                                        </span>
                                        <ChevronDown
                                            size={18}
                                            className={`text-gray-600 transition ${isOpen ? 'rotate-180' : ''}`}
                                        />
                                    </button>
                                </div>

                                {isOpen && (
                                    <ol className="px-3 pb-4">
                                        {chapter.lectures.map((lecture, lectureIndex) => {
                                            const row = (
                                                <>
                                                    <span className="w-12 shrink-0 font-semibold text-brand">
                                                        {String(lectureIndex + 1).padStart(2, '0')}
                                                    </span>
                                                    <span className="flex-1 text-gray-800">{lecture.title}</span>
                                                    {isTutor && !lecture.hasContent && (
                                                        <span className="mr-4 shrink-0 text-xs text-orange-500">
                                                            컨텐츠 미등록
                                                        </span>
                                                    )}
                                                    <span className="w-14 shrink-0 text-right text-gray-500">
                                                        {lecture.durationMinutes}분
                                                    </span>
                                                </>
                                            );
                                            return (
                                                <li key={lecture.lectureId}>
                                                    {/* 선택 삭제 중에는 눌러도 강의 화면으로 넘어가지 않게 링크 대신 체크박스 줄로 그림 */}
                                                    {mode === 'delete' ? (
                                                        <label className="flex cursor-pointer items-center rounded-lg px-5 py-3 hover:bg-gray-50">
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedIds.includes(lecture.lectureId)}
                                                                onChange={() => toggleSelect(lecture.lectureId)}
                                                                className="mr-4 h-4 w-4 shrink-0 accent-brand"
                                                            />
                                                            {row}
                                                        </label>
                                                    ) : (
                                                        <Link
                                                            to={`/study/${classId}/${lecture.lectureId}`}
                                                            className="flex items-center rounded-lg px-5 py-3 hover:bg-gray-50"
                                                        >
                                                            {row}
                                                        </Link>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ol>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            {isConfirmOpen && (
                <ConfirmModal
                    title={`선택한 강의 ${selectedIds.length}개를 삭제하시겠습니까?`}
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
        </section>
    );
}

export default StudyLectureList;