import { useEffect, useState } from 'react';
import { formatDate } from '../../utils/format.js';
import { authFetch } from '../../utils/auth.js';

// 서버 기본값과 같음
const PAGE_SIZE = 5;
// 서버 검사와 같은 길이
const MAX_LENGTH = 1000;

// 수강생, 강사, 관리자만 보는 목록이라 토큰을 같이 보내야 해서 authFetch 사용
async function fetchQnaPage(classId, lectureId, page) {
    const query = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE) });
    const response = await authFetch(
        `/study/${encodeURIComponent(classId)}/lectures/${encodeURIComponent(lectureId)}/qnas?${query}`,
    );
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) {
        throw new Error(result.message);
    }
    return result.data;
}

function QnaSkeleton() {
    return (
        <ul role="status" aria-label="질문 불러오는 중" className="animate-pulse">
            {[1, 2].map((n) => (
                <li key={n} className="border-b border-gray-200 py-6">
                    <div className="h-4 w-40 rounded bg-gray-200" />
                    <div className="mt-4 h-5 w-3/4 rounded bg-gray-200" />
                </li>
            ))}
        </ul>
    );
}

// 강의 질문 (STUDY-002), 답변 작성은 TUTOR-004 문의 관리에서 함
function StudyLectureQnaList({ classId, lectureId, canWrite }) {
    // 더보기를 누를 때마다 뒤에 붙음
    const [qnas, setQnas] = useState([]);
    const [page, setPage] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [hasNext, setHasNext] = useState(false);
    // 등록에 성공하면 1 올려서 첫 페이지를 다시 받음
    const [reloadCount, setReloadCount] = useState(0);
    const requestKey = `${lectureId}:${reloadCount}`;
    const [loadedKey, setLoadedKey] = useState(null);
    const [isError, setIsError] = useState(false);
    // 이름표가 다르면 아직 새 첫 페이지를 기다리는 중
    const loadState = loadedKey !== requestKey ? 'loading' : isError ? 'error' : 'done';
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [loadMoreError, setLoadMoreError] = useState('');

    const [question, setQuestion] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');

    useEffect(() => {
        // 늦게 도착한 예전 응답은 무시함
        let ignore = false;

        fetchQnaPage(classId, lectureId, 0)
            .then((data) => {
                if (ignore) return;
                setQnas(data.qnas);
                setTotalCount(data.totalCount);
                setHasNext(data.hasNext);
                setPage(0);
                setIsError(false);
                setLoadedKey(requestKey);
            })
            .catch(() => {
                if (ignore) return;
                setIsError(true);
                setLoadedKey(requestKey);
            });

        return () => {
            ignore = true;
        };
    }, [classId, lectureId, requestKey]);

    async function handleLoadMore() {
        setIsLoadingMore(true);
        setLoadMoreError('');
        try {
            const nextPage = page + 1;
            const data = await fetchQnaPage(classId, lectureId, nextPage);
            // 페이지 사이에 새 질문이 등록되면 한 칸씩 밀려 같은 글이 또 올 수 있어서 이미 있는 글은 뺌
            setQnas((prev) => [
                ...prev,
                ...data.qnas.filter((qna) => !prev.some((p) => p.qnaId === qna.qnaId)),
            ]);
            setTotalCount(data.totalCount);
            setHasNext(data.hasNext);
            setPage(nextPage);
        } catch {
            setLoadMoreError('질문을 더 불러오지 못했습니다. 다시 시도해 주세요.');
        } finally {
            setIsLoadingMore(false);
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (!question.trim()) {
            setSubmitError('질문 내용을 작성해 주세요.');
            return;
        }

        setIsSubmitting(true);
        setSubmitError('');
        try {
            const response = await authFetch(
                `/study/${encodeURIComponent(classId)}/lectures/${encodeURIComponent(lectureId)}/qnas`,
                { method: 'POST', body: JSON.stringify({ question: question.trim() }) },
            );
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                throw new Error(result.message);
            }
            setQuestion('');
            setLoadMoreError('');
            setReloadCount((prev) => prev + 1);
        } catch {
            // 서버 문구는 앞에 칸 이름이 붙어 있어서 화면 문구를 직접 씀, 입력한 글은 남겨 둠
            setSubmitError('질문을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <section className="mt-6 border-t border-gray-200 pt-8">
            <h2 className="text-lg font-semibold text-gray-900">
                강의 질문 {loadState === 'done' && <span className="text-gray-400">{totalCount.toLocaleString()}</span>}
            </h2>

            {canWrite && (
                <form onSubmit={handleSubmit} className="mt-5 border-b border-gray-200 pb-6">
                    <div className="relative">
                        <textarea
                            aria-label="강의 질문"
                            value={question}
                            onChange={(event) => {
                                setQuestion(event.target.value);
                                setSubmitError('');
                            }}
                            maxLength={MAX_LENGTH}
                            disabled={isSubmitting}
                            rows={4}
                            placeholder="강의 내용 중 궁금한 점을 강사님께 남겨 주세요"
                            className="w-full resize-none rounded-lg border border-gray-300 p-4 pb-8 text-sm text-gray-800 focus:border-brand focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                        />
                        <span className="pointer-events-none absolute bottom-3 right-4 text-xs text-gray-400">
                            {question.length}/{MAX_LENGTH}
                        </span>
                    </div>

                    {submitError && <p role="alert" className="mt-2 text-sm text-red-600">{submitError}</p>}

                    <div className="mt-3 flex items-center justify-between gap-4">
                        <div className="text-xs text-gray-600">
                            <p>등록하면 강사님께 알림이 갑니다.</p>
                            <p className="mt-1">같은 강의를 듣는 다른 수강생도 질문을 볼 수 있습니다.</p>
                        </div>
                        <button
                            type="submit"
                            disabled={isSubmitting || isLoadingMore}
                            className="shrink-0 rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSubmitting ? '등록 중...' : '등록'}
                        </button>
                    </div>
                </form>
            )}

            {loadState === 'loading' && <QnaSkeleton />}

            {loadState === 'error' && (
                <div className="py-12 text-center">
                    <p className="text-gray-400">질문을 불러오지 못했습니다.</p>
                    <button
                        type="button"
                        onClick={() => setReloadCount((prev) => prev + 1)}
                        className="mt-3 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                        다시 시도
                    </button>
                </div>
            )}

            {loadState === 'done' && totalCount === 0 && (
                <p className="py-12 text-center text-gray-400">아직 등록된 질문이 없습니다.</p>
            )}

            {loadState === 'done' && totalCount > 0 && (
                <>
                    <ul>
                        {qnas.map((qna) => (
                            <li key={qna.qnaId} className="border-b border-gray-200 py-6">
                                <p className="flex items-center gap-2 text-xs">
                                    <span className={qna.isAnswered ? 'text-gray-500' : 'font-semibold text-point'}>
                                        {qna.isAnswered ? '답변 완료' : '답변 대기'}
                                    </span>
                                    <span className="text-gray-400">
                                        {qna.writerNickname} | {formatDate(qna.createdAt)}
                                    </span>
                                </p>

                                {/* 글자 그대로 넣어서 태그를 써도 실행되지 않음 */}
                                <p className="mt-3 flex gap-3">
                                    <span className="font-semibold text-gray-900">Q.</span>
                                    <span className="min-w-0 whitespace-pre-line break-words text-gray-800">{qna.question}</span>
                                </p>

                                {qna.answer && (
                                    <div className="mt-4 flex gap-3 rounded-lg bg-gray-50 p-4">
                                        <span className="font-semibold text-brand">A.</span>
                                        <div className="min-w-0">
                                            <p className="text-xs text-gray-400">
                                                강사 답변
                                                {qna.answeredAt && ` | ${formatDate(qna.answeredAt)}`}
                                            </p>
                                            <p className="mt-1 whitespace-pre-line break-words text-gray-700">{qna.answer}</p>
                                        </div>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>

                    {loadMoreError && (
                        <p role="alert" className="mt-4 text-center text-sm text-red-600">{loadMoreError}</p>
                    )}

                    {hasNext && (
                        <button
                            type="button"
                            onClick={handleLoadMore}
                            disabled={isLoadingMore || isSubmitting}
                            className="mt-6 w-full rounded-lg border border-gray-300 py-3 text-sm text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isLoadingMore ? '불러오는 중...' : '질문 더보기'}
                        </button>
                    )}
                </>
            )}
        </section>
    );
}

export default StudyLectureQnaList;
