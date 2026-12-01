import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Paperclip, Pin } from 'lucide-react';
import { formatDate } from '../../utils/format.js';
import { requestStudyDelete } from '../../utils/studyDelete.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import AlertModal from '../common/AlertModal.jsx';

// 공지 / 학습 자료 게시판, 순서는 서버가 고정 공지, 공지, 자료 순서와 최신순으로 정해서 줌
// 강사는 선택 삭제 모드를 씀, 삭제가 끝나면 onChanged로 대시보드를 다시 불러옴
function StudyPostTable({ classId, posts, isTutor, onChanged }) {
    const [isDeleteMode, setIsDeleteMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState([]);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    // 삭제 결과 안내창 (isDone이면 닫을 때 다시 불러옴)
    const [notice, setNotice] = useState(null);

    function toggleSelect(postId) {
        if (selectedIds.includes(postId)) {
            setSelectedIds(selectedIds.filter((id) => id !== postId));
        } else {
            setSelectedIds([...selectedIds, postId]);
        }
    }

    function changeMode(nextIsDeleteMode) {
        setIsDeleteMode(nextIsDeleteMode);
        setSelectedIds([]);
    }

    async function handleDelete() {
        setIsConfirmOpen(false);
        setIsDeleting(true);
        setNotice(await requestStudyDelete(
            `/study/${encodeURIComponent(classId)}/posts?postIds=${selectedIds.join(',')}`,
        ));
        setIsDeleting(false);
    }

    function closeNotice() {
        setNotice(null);
        if (notice.isDone) {
            // 지운 번호가 다음 삭제에 섞이지 않게 선택을 비우고 보기 모드로 돌아감
            changeMode(false);
            onChanged();
        }
    }

    return (
        <section className="rounded-2xl border border-gray-200">
            <div className="flex items-center justify-between px-7 py-6">
                <h3 className="text-lg font-semibold text-gray-900">
                    공지 / 학습 자료 {posts.length}
                </h3>

                {isTutor && !isDeleteMode && (
                    <div className="flex gap-2">
                        {posts.length > 0 && (
                            <button
                                type="button"
                                onClick={() => changeMode(true)}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-800 hover:bg-gray-50"
                            >
                                선택 삭제
                            </button>
                        )}
                        <Link
                            to={`/study/${classId}/notice/new`}
                            className="rounded-lg bg-brand px-4 py-2 text-sm text-white hover:opacity-90"
                        >
                            + 등록
                        </Link>
                    </div>
                )}

                {isDeleteMode && (
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => changeMode(false)}
                            disabled={isDeleting}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-800 hover:bg-gray-50 disabled:opacity-50"
                        >
                            취소
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsConfirmOpen(true)}
                            disabled={selectedIds.length === 0 || isDeleting}
                            className="rounded-lg bg-brand px-4 py-2 text-sm text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            삭제 {selectedIds.length > 0 && `(${selectedIds.length})`}
                        </button>
                    </div>
                )}
            </div>

            {posts.length === 0 ? (
                <p className="border-t border-gray-200 py-14 text-center text-sm text-gray-400">
                    아직 등록된 공지 / 학습 자료가 없습니다.
                </p>
            ) : (
                <table className="w-full text-sm">
                    <thead className="border-y border-gray-200 bg-gray-50 text-left text-gray-500">
                    <tr>
                        {isDeleteMode && <th className="w-12 pl-7 py-3 font-normal"><span className="sr-only">선택</span></th>}
                        <th className="w-24 px-7 py-3 font-normal">구분</th>
                        <th className="px-2 py-3 font-normal">제목</th>
                        <th className="w-40 px-2 py-3 font-normal">작성일</th>
                        <th className="w-24 px-7 py-3 font-normal">조회</th>
                    </tr>
                    </thead>
                    <tbody>
                    {posts.map((post) => (
                        <tr key={post.postId} className="border-b border-gray-200 last:border-b-0">
                            {isDeleteMode && (
                                <td className="pl-7 py-5">
                                    <input
                                        id={`post-select-${post.postId}`}
                                        type="checkbox"
                                        checked={selectedIds.includes(post.postId)}
                                        onChange={() => toggleSelect(post.postId)}
                                        className="h-4 w-4 accent-brand"
                                    />
                                </td>
                            )}
                            <td className="px-7 py-5">
                                {post.type === 'NOTICE' ? (
                                    <span className="font-medium text-point">공지</span>
                                ) : (
                                    <span className="text-gray-500">자료</span>
                                )}
                            </td>
                            <td className="px-2 py-5">
                                {/* 선택 삭제 중에는 상세로 넘어가지 않고, 제목을 눌러도 체크되게 label로 그림 */}
                                {isDeleteMode ? (
                                    <label htmlFor={`post-select-${post.postId}`} className="cursor-pointer text-gray-900">
                                        {post.title}
                                    </label>
                                ) : (
                                    <Link
                                        to={`/study/${classId}/notice/${post.postId}`}
                                        className="text-gray-900 hover:underline"
                                    >
                                        {post.title}
                                    </Link>
                                )}
                                {post.isPinned && (
                                    <Pin size={14} aria-label="상단 고정" className="ml-1.5 inline text-point" />
                                )}
                                {post.hasAttachment && (
                                    <Paperclip
                                        size={14}
                                        aria-label="첨부파일 있음"
                                        className="ml-1.5 inline text-gray-400"
                                    />
                                )}
                            </td>
                            <td className="px-2 py-5 text-gray-600">{formatDate(post.createdAt)}</td>
                            <td className="px-7 py-5 text-gray-600">{post.viewCount}</td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            )}

            {isConfirmOpen && (
                <ConfirmModal
                    title="해당 게시물을 삭제하시겠습니까?"
                    message={`선택한 게시물 ${selectedIds.length}개를 삭제합니다. \n 삭제한 게시물은 되돌릴 수 없습니다.`}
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

export default StudyPostTable;