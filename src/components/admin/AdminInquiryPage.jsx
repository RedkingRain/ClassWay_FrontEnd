import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { authFetch } from '../../utils/auth.js';
import { CONTENT_HTML_CLASS, openContentLinkInNewTab } from '../../utils/contentHtml.js';
import AlertModal from '../common/AlertModal.jsx';

// 한 페이지당 조회 건수 / 페이지 번호 그룹 크기 / 답변 최대 글자 수
const PAGE_SIZE = 5;
const PAGE_GROUP = 5;
const ANSWER_MAX_LENGTH = 5000;

// 상태 필터 탭 정의 (countKey: 목록 API 응답의 건수 필드명)
const STATUS_TABS = [
    { status: 'ALL', label: '전체', countKey: 'totalCount' },
    { status: 'WAITING', label: '답변 대기', countKey: 'waitingCount' },
    { status: 'ANSWERED', label: '답변 완료', countKey: 'answeredCount' },
];

// 문의 유형 코드 → 화면 표시 라벨 매핑
const CATEGORY_LABELS = {
    PAYMENT: '결제·환불',
    RESERVATION: '수강·예약',
    ACCOUNT: '계정',
    TUTOR: '강사 신청',
    ETC: '기타',
};

// 새 창에서 바로 미리보기 가능한 MIME 타입 (스크립트 실행 위험이 있는 SVG/HTML 등은 다운로드 처리)
const PREVIEW_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];

// 일시 포맷: "2026-12-03T10:15:30" → "2026.12.03 10:15:30"
function formatDateTime(dateText) {
    if (!dateText) return '-';
    const date = new Date(dateText);
    if (Number.isNaN(date.getTime())) return '-';

    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    const sec = String(date.getSeconds()).padStart(2, '0');
    return `${yyyy}.${mm}.${dd} ${hh}:${min}:${sec}`;
}

// 관리자 API 공통 요청 헬퍼 (실패 시 HTTP status와 서버 message를 포함한 Error throw)
async function requestAdminApi(path, options) {
    const response = await authFetch(path, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) {
        const error = new Error(result.message || '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        error.status = response.status;
        throw error;
    }
    return result.data;
}

// 문의 카드 스켈레톤 UI (페이지 이동/탭 전환 시 기존 카드 대신 표시)
function InquiryListSkeleton({ count = PAGE_SIZE }) {
    return (
        <ul
            role="status"
            aria-label="고객 문의 목록 불러오는 중"
            className="animate-pulse divide-y divide-gray-200 border-t border-gray-900"
        >
            {Array.from({ length: count }).map((_, idx) => (
                <li key={idx} className="py-6">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-14 rounded bg-gray-200" />
                            <div className="h-4 w-16 rounded bg-gray-100" />
                            <div className="h-4 w-20 rounded bg-gray-100" />
                            <div className="h-4 w-32 rounded bg-gray-100" />
                        </div>
                        <div className="h-9 w-20 rounded-lg bg-gray-200" />
                    </div>
                    <div className="mt-3 h-5 w-2/5 rounded bg-gray-200" />
                    <div className="mt-2 h-4 w-4/5 rounded bg-gray-100" />
                </li>
            ))}
        </ul>
    );
}

// 페이지네이션 (화면 기준 1부터 시작, 5개씩 묶어서 표시)
function Pagination({ page, totalPages, onChange }) {
    const start = Math.floor((page - 1) / PAGE_GROUP) * PAGE_GROUP + 1;
    const end = Math.min(start + PAGE_GROUP - 1, totalPages);
    const numbers = Array.from({ length: end - start + 1 }, (_, idx) => start + idx);

    return (
        <nav aria-label="페이지 이동" className="mt-10 flex items-center justify-center gap-1">
            <button
                type="button"
                onClick={() => onChange(page - 1)}
                disabled={page <= 1}
                className="flex h-9 items-center gap-0.5 rounded-lg px-2.5 text-sm text-gray-600 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent"
            >
                <ChevronLeft size={16} aria-hidden="true" />
                이전
            </button>

            {numbers.map((number) => {
                const isCurrent = number === page;
                return (
                    <button
                        key={number}
                        type="button"
                        onClick={() => onChange(number)}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={`h-9 min-w-9 rounded-lg px-2 text-sm transition ${
                            isCurrent
                                ? 'bg-brand font-semibold text-white'
                                : 'text-gray-700 hover:bg-gray-100'
                        }`}
                    >
                        {number}
                    </button>
                );
            })}

            <button
                type="button"
                onClick={() => onChange(page + 1)}
                disabled={page >= totalPages}
                className="flex h-9 items-center gap-0.5 rounded-lg px-2.5 text-sm text-gray-600 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent"
            >
                다음
                <ChevronRight size={16} aria-hidden="true" />
            </button>
        </nav>
    );
}

function AdminInquiryPage() {
    // ── 1. URL 쿼리스트링에서 상태(status) · 페이지(page) 읽기 ─────────
    // 예: /admin/inquiry?status=WAITING&page=2 (1페이지는 page 파라미터 생략)
    const [searchParams, setSearchParams] = useSearchParams();
    const statusParam = searchParams.get('status');
    const status = STATUS_TABS.some((tab) => tab.status === statusParam) ? statusParam : 'ALL';

    const pageParam = Number(searchParams.get('page'));
    const page = Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1; // 화면 표시용 (1-based)
    const apiPage = page - 1; // 백엔드 API 요청용 (0-based)

    // 목록 강제 재조회 트리거
    const [reloadKey, setReloadKey] = useState(0);
    const reload = () => setReloadKey((prev) => prev + 1);

    // ── 3. 고객 문의 목록 조회 (GET /admin/inquiries) ──────────────────
    // 요청 식별 키가 다르면 즉시 스켈레톤 UI를 보여주어 이전 페이지 카드가 남지 않게 함
    const listKey = `${status}:${apiPage}:${reloadKey}`;
    const [loadedList, setLoadedList] = useState({
        key: null,
        state: 'loading',
        counts: null, // { totalCount, waitingCount, answeredCount }
        inquiries: null, // Page 응답 객체
        message: '',
    });

    const listState = loadedList.key === listKey ? loadedList.state : 'loading';
    const items = listState === 'done' ? loadedList.inquiries?.content ?? [] : [];
    const totalPages = loadedList.inquiries?.totalPages ?? 0;

    useEffect(() => {
        let ignore = false; // 빠른 탭/페이지 전환 시 늦게 도착한 이전 응답 무시

        const query = new URLSearchParams({
            status,
            page: String(apiPage),
            size: String(PAGE_SIZE),
        });

        requestAdminApi(`/admin/inquiries?${query.toString()}`)
            .then((data) => {
                if (ignore) return;

                const pageData = data.inquiries;
                // 답변 등록으로 목록 개수가 줄어 현재 페이지가 비게 된 경우, 마지막 유효 페이지로 자동 이동
                if (pageData.content.length === 0 && pageData.totalPages > 0 && apiPage >= pageData.totalPages) {
                    const nextParams = new URLSearchParams();
                    if (status !== 'ALL') nextParams.set('status', status);
                    if (pageData.totalPages > 1) nextParams.set('page', String(pageData.totalPages));
                    setSearchParams(nextParams, { replace: true });
                    return;
                }

                setLoadedList({
                    key: listKey,
                    state: 'done',
                    counts: {
                        totalCount: data.totalCount,
                        waitingCount: data.waitingCount,
                        answeredCount: data.answeredCount,
                    },
                    inquiries: pageData,
                    message: '',
                });
            })
            .catch((error) => {
                if (ignore) return;
                setLoadedList((prev) => ({
                    key: listKey,
                    state: 'error',
                    counts: prev.counts, // 탭 건수는 직전 값 유지
                    inquiries: null,
                    message: error.message,
                }));
            });

        return () => {
            ignore = true;
        };
    }, [status, apiPage, listKey, setSearchParams]);

    // ── 4. 아코디언 · 답변 입력/수정 · 첨부파일 · 에러 팝업 상태 ──────────
    // 한 번에 하나의 카드만 펼쳐짐 (답변 완료 카드 토글용)
    const [expandedId, setExpandedId] = useState(null);
    // 현재 답변 작성/수정 중인 문의 ID 및 입력값
    const [editingId, setEditingId] = useState(null);
    const [answerText, setAnswerText] = useState('');
    const [validationError, setValidationError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // 첨부파일 중복 클릭 방지용 (현재 요청 중인 fileId)
    const [openingFileId, setOpeningFileId] = useState(null);

    // 에러 팝업(AlertModal) 상태 (shouldReload: 404/409 등 상태 불일치 에러 시 닫은 후 목록 재조회)
    const [alertModal, setAlertModal] = useState({
        isOpen: false,
        message: '',
        shouldReload: false,
    });

    // 탭이나 페이지가 바뀌면 열려 있던 답변/입력칸 초기화
    function resetCardUiState() {
        setExpandedId(null);
        setEditingId(null);
        setAnswerText('');
        setValidationError('');
    }

    // URL 파라미터 업데이트 헬퍼
    function updateRouteParams(nextStatus, nextPage, { replace = false } = {}) {
        const nextParams = new URLSearchParams();
        if (nextStatus !== 'ALL') nextParams.set('status', nextStatus);
        if (nextPage > 1) nextParams.set('page', String(nextPage));
        setSearchParams(nextParams, { replace });
    }

    // 상태 필터 탭 클릭 (같은 탭 클릭 시 현재 페이지 재조회)
    function handleTabClick(nextStatus) {
        if (isSubmitting) return;
        resetCardUiState();
        if (nextStatus === status) {
            reload();
        } else {
            updateRouteParams(nextStatus, 1, { replace: true });
        }
    }

    // 페이지 이동
    function handlePageChange(nextPage) {
        if (isSubmitting || nextPage === page || nextPage < 1 || nextPage > totalPages) return;
        resetCardUiState();
        updateRouteParams(status, nextPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // 문의 카드 클릭: 답변 완료 카드만 답변 내용 펼침/닫힘 토글 (단, 현재 수정 중이면 닫히지 않음)
    function handleCardClick(inquiry) {
        if (editingId === inquiry.inquiryId) return;
        if (inquiry.status !== 'ANSWERED' || !inquiry.answer) return;

        setExpandedId((prev) => (prev === inquiry.inquiryId ? null : inquiry.inquiryId));
    }

    // '답변하기' 버튼 클릭: 빈 입력칸 열기
    function handleStartCreate(event, inquiry) {
        event.stopPropagation(); // 카드 클릭 토글 방지
        setEditingId(inquiry.inquiryId);
        setExpandedId(inquiry.inquiryId);
        setAnswerText('');
        setValidationError('');
    }

    // '답변 수정' 버튼 클릭: 기존 답변 내용이 채워진 입력칸 열기
    function handleStartEdit(event, inquiry) {
        event.stopPropagation(); // 카드 클릭 토글 방지
        setEditingId(inquiry.inquiryId);
        setExpandedId(inquiry.inquiryId);
        setAnswerText(inquiry.answer ?? '');
        setValidationError('');
    }

    // '취소' 버튼 클릭: 입력칸 닫기
    function handleCancelEdit(event) {
        event.stopPropagation();
        if (isSubmitting) return;
        setEditingId(null);
        setAnswerText('');
        setValidationError('');
    }

    // '답변 등록' 또는 '답변 수정' 요청
    async function handleSubmitAnswer(event, inquiry) {
        event.stopPropagation();

        // 공백만 입력 시 API 호출 차단
        const trimmed = answerText.trim();
        if (!trimmed) {
            setValidationError('답변 내용을 입력해 주세요.');
            return;
        }

        const isEdit = inquiry.status === 'ANSWERED';
        const method = isEdit ? 'PATCH' : 'POST';

        setIsSubmitting(true);
        setValidationError('');

        try {
            const updated = await requestAdminApi(`/admin/inquiries/${inquiry.inquiryId}/answer`, {
                method,
                body: JSON.stringify({ answer: trimmed }),
            });

            // 입력 모드 종료 및 답변이 바로 보이도록 펼침 유지 후 목록 재조회
            setEditingId(null);
            setAnswerText('');
            setExpandedId(updated.inquiryId);
            reload();
        } catch (error) {
            // 404(삭제된 문의), 409(이미 답변됨/탈퇴 회원)인 경우 팝업 확인 후 목록 최신화
            const shouldReload = error.status === 404 || error.status === 409;
            setAlertModal({
                isOpen: true,
                message: error.message,
                shouldReload,
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    // 첨부파일 열기 (Authorization 헤더가 필요하므로 authFetch로 blob 요청, 주소 노출 방지)
    async function handleOpenFile(event, file) {
        event.stopPropagation(); // 카드 클릭 토글 방지
        if (openingFileId === file.fileId) return;

        // 비동기 요청 후 window.open 시 팝업 차단되는 것을 막기 위해 클릭 순간 빈 창 생성
        const newWindow = window.open('', '_blank');
        setOpeningFileId(file.fileId);

        try {
            const response = await authFetch(file.fileUrl);
            if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(result.message || '첨부파일을 불러오지 못했습니다.');
            }

            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);

            if (PREVIEW_TYPES.includes(blob.type)) {
                if (newWindow) {
                    newWindow.location.href = objectUrl;
                } else {
                    window.open(objectUrl, '_blank');
                }
            } else {
                newWindow?.close();
                const link = document.createElement('a');
                link.href = objectUrl;
                link.download = file.fileName;
                link.click();
            }

            // 새 창이 데이터를 읽을 시간 확보 후 임시 ObjectURL 해제
            setTimeout(() => URL.revokeObjectURL(objectUrl), 60 * 1000);
        } catch (error) {
            newWindow?.close();
            setAlertModal({
                isOpen: true,
                message: error.message,
                shouldReload: false,
            });
        } finally {
            setOpeningFileId(null);
        }
    }

    function handleCloseAlert() {
        const { shouldReload } = alertModal;
        setAlertModal({ isOpen: false, message: '', shouldReload: false });
        if (shouldReload) {
            resetCardUiState();
            reload();
        }
    }

    return (
        <section className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold text-gray-900">고객 문의</h1>
                <p className="mt-3 text-sm text-gray-500">
                    고객이 남긴 서비스 문의를 확인하고 답변합니다.
                </p>

                {/* 상태 필터 탭 */}
                <div role="tablist" aria-label="문의 상태" className="mt-6 flex gap-2">
                    {STATUS_TABS.map((tab) => {
                        const isActive = tab.status === status;
                        const count = loadedList.counts?.[tab.countKey];
                        return (
                            <button
                                key={tab.status}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => handleTabClick(tab.status)}
                                className={`h-10 rounded-full border px-4 text-sm transition ${
                                    isActive
                                        ? 'border-brand bg-brand text-white'
                                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                                }`}
                            >
                                {tab.label}
                                {typeof count === 'number' ? ` ${count}` : ''}
                            </button>
                        );
                    })}
                </div>

                {/* 문의 목록 영역 */}
                <div className="mt-6">
                    {listState === 'loading' && <InquiryListSkeleton />}

                    {listState === 'error' && (
                        <div className="rounded-2xl border border-gray-200 px-8 py-20 text-center">
                            <p className="text-sm text-gray-500">{loadedList.message}</p>
                            <button
                                type="button"
                                onClick={reload}
                                className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                            >
                                다시 시도
                            </button>
                        </div>
                    )}

                    {listState === 'done' && items.length === 0 && (
                        <div className="border-t border-gray-900 py-24 text-center text-sm text-gray-400">
                            등록된 문의가 없습니다.
                        </div>
                    )}

                    {listState === 'done' && items.length > 0 && (
                        <>
                            <ul className="divide-y divide-gray-200 border-t border-gray-900">
                                {items.map((inquiry) => {
                                    const isWaiting = inquiry.status === 'WAITING';
                                    const isAnswered = inquiry.status === 'ANSWERED';
                                    const hasAnswer = Boolean(inquiry.answer);
                                    const isEditing = editingId === inquiry.inquiryId;
                                    const isExpanded = expandedId === inquiry.inquiryId;
                                    const canToggleCard = isAnswered && hasAnswer && !isEditing;

                                    return (
                                        <li
                                            key={inquiry.inquiryId}
                                            onClick={() => handleCardClick(inquiry)}
                                            className={`py-6 ${canToggleCard ? 'cursor-pointer' : ''}`}
                                        >
                                            {/* 상단 메타 정보 + 우측 액션 버튼 */}
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                                    <span
                                                        className={
                                                            isWaiting
                                                                ? 'font-semibold text-point'
                                                                : 'font-medium text-gray-500'
                                                        }
                                                    >
                                                        {isWaiting ? '답변 대기' : '답변 완료'}
                                                    </span>
                                                    <span className="text-gray-300">|</span>
                                                    <span className="text-gray-500">
                                                        {CATEGORY_LABELS[inquiry.category] ?? inquiry.category}
                                                    </span>
                                                    <span className="text-gray-300">|</span>
                                                    <span className="text-gray-500">{inquiry.nickname}</span>
                                                    <span className="text-gray-300">|</span>
                                                    <span className="text-gray-400">
                                                        {formatDateTime(inquiry.createdAt)}
                                                    </span>
                                                </div>

                                                {/* 미답변: 답변하기 / 답변완료: 답변수정 (입력칸이 열려있지 않을 때만 표시) */}
                                                {!isEditing && isWaiting && !hasAnswer && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleStartCreate(e, inquiry)}
                                                        className="shrink-0 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                                                    >
                                                        답변하기
                                                    </button>
                                                )}
                                                {!isEditing && isAnswered && hasAnswer && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleStartEdit(e, inquiry)}
                                                        className="shrink-0 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                                                    >
                                                        답변 수정
                                                    </button>
                                                )}
                                            </div>

                                            {/* 문의 제목 & 본문 (HTML 에디터 작성분과 일반 텍스트 모두 대응) */}
                                            <h2 className="mt-2.5 text-base font-bold text-gray-900">
                                                {inquiry.title}
                                            </h2>
                                            {/<[a-z][\s\S]*>/i.test(inquiry.content ?? '') ? (
                                                <div
                                                    onClick={(e) => {
                                                        if (e.target.closest('a')) {
                                                            e.stopPropagation();
                                                            openContentLinkInNewTab(e);
                                                        }
                                                    }}
                                                    className={`mt-2 break-words text-sm [&_p:last-child]:mb-0 ${CONTENT_HTML_CLASS}`}
                                                    dangerouslySetInnerHTML={{
                                                        __html: DOMPurify.sanitize(inquiry.content ?? ''),
                                                    }}
                                                />
                                            ) : (
                                                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                                                    {inquiry.content}
                                                </p>
                                            )}

                                            {/* 첨부파일 목록 (주소는 노출하지 않고 파일명만 표시) */}
                                            {inquiry.files?.length > 0 && (
                                                <div
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="mt-3 flex flex-wrap gap-2"
                                                >
                                                    {inquiry.files.map((file) => (
                                                        <button
                                                            key={file.fileId}
                                                            type="button"
                                                            disabled={openingFileId === file.fileId}
                                                            onClick={(e) => handleOpenFile(e, file)}
                                                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                                                        >
                                                            <FileText size={14} className="shrink-0 text-gray-400" aria-hidden="true" />
                                                            <span className="max-w-[220px] truncate">{file.fileName}</span>
                                                        </button>
                                                    ))}
                                                </div>
                                            )}

                                            {/* 관리자 답변 내용 (카드 클릭으로 열렸고, 수정 중이 아닐 때 표시) */}
                                            {!isEditing && isExpanded && hasAnswer && (
                                                <div className="mt-4 rounded-xl bg-gray-50 px-5 py-4">
                                                    <div className="flex items-start gap-2.5">
                                                        <span className="text-xs font-bold text-brand">A.</span>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-medium text-gray-500">
                                                                관리자 답변
                                                            </p>
                                                            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800">
                                                                {inquiry.answer}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* 답변 등록 / 수정 입력칸 */}
                                            {isEditing && (
                                                <div
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="mt-4"
                                                >
                                                    <textarea
                                                        value={answerText}
                                                        maxLength={ANSWER_MAX_LENGTH}
                                                        disabled={isSubmitting}
                                                        onChange={(e) => {
                                                            setAnswerText(e.target.value);
                                                            if (validationError) setValidationError('');
                                                        }}
                                                        placeholder="답변을 입력하세요"
                                                        rows={4}
                                                        className="w-full resize-y rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none focus:border-brand disabled:bg-gray-50"
                                                    />
                                                    <div className="mt-1.5 flex items-center justify-between">
                                                        <p className="text-xs text-red-500" role="alert">
                                                            {validationError}
                                                        </p>
                                                        <span className="text-xs text-gray-400">
                                                            {answerText.length} / {ANSWER_MAX_LENGTH}
                                                        </span>
                                                    </div>
                                                    <div className="mt-3 flex justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            disabled={isSubmitting}
                                                            onClick={handleCancelEdit}
                                                            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            취소
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={isSubmitting}
                                                            onClick={(e) => handleSubmitAnswer(e, inquiry)}
                                                            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            {isAnswered ? '답변 수정' : '답변 등록'}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>

                            {totalPages > 1 && (
                                <Pagination
                                    page={page}
                                    totalPages={totalPages}
                                    onChange={handlePageChange}
                                />
                            )}
                        </>
                    )}
                </div>

            {/* 에러 안내 팝업 */}
            <AlertModal
                isOpen={alertModal.isOpen}
                message={alertModal.message}
                onClose={handleCloseAlert}
            />
        </section>
    );
}

export default AdminInquiryPage;
