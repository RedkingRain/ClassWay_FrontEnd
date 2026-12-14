import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { authFetch } from '../../utils/auth.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { formatDateWithDay, formatTime, toDateKey } from '../../utils/format.js';
import defaultBanner from '../../assets/classway-default-banner.webp';

function ReviewWriteForm({ reservationId }) {
    const navigate = useNavigate();
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const [context, setContext] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [rating, setRating] = useState(0);
    const [content, setContent] = useState('');
    const [formError, setFormError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;
        let ignore = false;
        authFetch(`/user/reservations/${encodeURIComponent(reservationId)}/review`)
            .then(async (response) => {
                const result = await response.json().catch(() => ({}));
                if (!response.ok || !result.success || !result.data) {
                    throw new Error(result.message || '후기 작성 정보를 불러오지 못했습니다.');
                }
                return result.data;
            })
            .then((data) => { if (!ignore) { setContext(data); setIsLoading(false); } })
            .catch((error) => { if (!ignore) { setLoadError(error.message); setIsLoading(false); } });
        return () => { ignore = true; };
    }, [isAuthLoading, isAuthenticated, reservationId]);

    async function handleSubmit(event) {
        event.preventDefault();
        if (isSubmitting) return;
        if (rating < 1) { setFormError('별점을 선택해 주세요.'); return; }
        const trimmed = content.trim();
        if (trimmed.length < 10 || trimmed.length > 500) {
            setFormError('후기는 10자 이상 500자 이하로 입력해 주세요.');
            return;
        }
        setIsSubmitting(true);
        setFormError('');
        try {
            const response = await authFetch(`/user/reservations/${encodeURIComponent(reservationId)}/review`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rating, content: trimmed }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '후기를 등록하지 못했습니다.');
            navigate('/my/posts/reviews', { replace: true });
        } catch (error) {
            setFormError(error.message || '후기를 등록하지 못했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    }

    const scheduleText = context?.startAt
        ? `${formatDateWithDay(toDateKey(context.startAt))} ${formatTime(context.startAt)}` : null;
    const classInfo = [scheduleText, context?.region, context?.tutorName ? `${context.tutorName} 강사` : null]
        .filter(Boolean).join(' | ');

    return (
        <section>
            <Link to="/my/classes" className="text-sm text-gray-600 hover:text-brand">
                ‹ 예약 · 수강 내역으로 돌아가기
            </Link>
            <h1 className="mt-7 text-2xl font-semibold text-gray-900">후기 작성</h1>

            {isLoading || isAuthLoading ? (
                <div role="status" aria-label="후기 작성 정보 불러오는 중" className="mt-8 animate-pulse space-y-8">
                    <div className="h-32 rounded-xl bg-gray-100" />
                    <div className="h-24 rounded bg-gray-100" />
                    <div className="h-48 rounded bg-gray-100" />
                </div>
            ) : loadError ? (
                <p role="alert" className="mt-8 text-sm text-red-600">{loadError}</p>
            ) : context && (
                <>
                    <div className="mt-8 flex items-center gap-5 rounded-xl border border-gray-200 p-5">
                        <img src={context.thumbnailUrl || defaultBanner} alt=""
                            onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = defaultBanner; }}
                            className="h-24 w-32 shrink-0 rounded-lg object-cover" />
                        <div className="min-w-0">
                            <p className="text-xs text-gray-500">
                                {context.classType === 'ONLINE' ? '온라인'
                                    : context.reviewAvailable || context.hasReview ? '오프라인 · 수강 완료' : '오프라인'}
                            </p>
                            <p className="mt-1 font-semibold text-gray-900">{context.classTitle}</p>
                            {classInfo && <p className="mt-1 text-xs text-gray-500">{classInfo}</p>}
                        </div>
                    </div>

                    {context.hasReview || !context.reviewAvailable ? (
                        <div className="mt-8 rounded-lg bg-gray-50 p-5 text-sm text-gray-700">
                            {context.hasReview ? '이미 후기를 작성한 클래스입니다.'
                                : context.reviewAvailableDate
                                    ? `후기는 ${context.reviewAvailableDate.replaceAll('-', '.')}부터 작성할 수 있습니다.`
                                    : '후기를 작성할 수 없는 예약입니다.'}
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="mt-8">
                            <fieldset>
                                <legend className="text-sm font-semibold text-gray-900">별점 <span className="text-point">*</span></legend>
                                <div className="mt-3 flex items-center gap-1.5">
                                    {Array.from({ length: 5 }, (_, index) => index + 1).map((value) => (
                                        <button key={value} type="button" aria-label={`${value}점`}
                                            aria-pressed={rating === value} onClick={() => { setRating(value); setFormError(''); }}
                                            className={`text-4xl ${value <= rating ? 'text-point' : 'text-[#dadada]'}`}>★</button>
                                    ))}
                                    {rating > 0 && <span className="ml-2 text-sm text-[#1a1a1a]">{rating}점</span>}
                                </div>
                                <p className="mt-2 text-xs text-gray-500">별을 눌러 1~5점을 선택해 주세요</p>
                            </fieldset>
                            <label htmlFor="review-content" className="mt-8 block text-sm font-semibold text-gray-900">
                                후기 내용 <span className="text-point">*</span>
                            </label>
                            <textarea id="review-content" value={content} maxLength={500}
                                onChange={(event) => { setContent(event.target.value); setFormError(''); }}
                                className="mt-3 h-44 w-full resize-y rounded-lg border border-gray-300 p-4 text-sm outline-none focus:border-brand"
                                placeholder="수강 경험을 작성해 주세요." />
                            <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-gray-500">
                                <p>최소 10자 · 최대 500자 · 작성한 후기는 수정할 수 없고 삭제만 가능합니다</p>
                                <span>{content.length} / 500</span>
                            </div>
                            {formError && <p role="alert" className="mt-4 text-sm text-red-600">{formError}</p>}
                            <div className="mt-8 flex justify-end gap-2">
                                <button type="button" onClick={() => navigate('/my/classes')} disabled={isSubmitting}
                                    className="h-12 min-w-32 rounded-lg border border-gray-300 px-5 text-sm text-gray-700 disabled:opacity-50">취소</button>
                                <button type="submit" disabled={isSubmitting}
                                    className="h-12 min-w-32 rounded-lg bg-brand px-5 text-sm text-white disabled:opacity-50">
                                    {isSubmitting ? '등록 중...' : '후기 등록'}
                                </button>
                            </div>
                        </form>
                    )}
                </>
            )}
        </section>
    );
}

function ReviewWritePage() {
    const { reservationId } = useParams();
    return <ReviewWriteForm key={reservationId} reservationId={reservationId} />;
}

export default ReviewWritePage;
