import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { authFetch } from '../../utils/auth.js';
import AdminSidebar from './AdminSidebar.jsx';
import Dropdown from '../common/Dropdown.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import AlertModal from '../common/AlertModal.jsx';
import Pagination from '../common/Pagination.jsx';

const PAGE_SIZE = 10;
const ROLE_OPTIONS = [
    { value: '', label: '전체 권한' },
    { value: 'STUDENT', label: '수강생' },
    { value: 'TUTOR', label: '강사' },
    { value: 'ADMIN', label: '관리자' },
];
const EDIT_ROLE_OPTIONS = ROLE_OPTIONS.slice(1);

const roleLabel = (role) => ROLE_OPTIONS.find((option) => option.value === role)?.label || role;
const statusLabel = (status) => status === 'ACTIVE' ? '정상' : status === 'DISABLED' ? '삭제됨' : '탈퇴함';
const formatDate = (value) => value ? value.slice(0, 10).replaceAll('-', '.') : '-';

async function requestMemberApi(path, options) {
    const response = await authFetch(path, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) {
        const error = new Error(result.message || '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        error.status = response.status;
        throw error;
    }
    return result.data;
}

function MemberStatus({ status }) {
    return <span className={status === 'ACTIVE' ? 'font-medium text-point' : 'text-gray-400'}>{statusLabel(status)}</span>;
}

function revealCardBottom(card) {
    if (card && card.getBoundingClientRect().bottom > window.innerHeight) {
        card.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
}

function MemberListSkeleton() {
    return Array.from({ length: PAGE_SIZE }, (_, index) => (
        <tr key={index} aria-hidden="true" className="h-[71px] animate-pulse border-b border-gray-100">
            <td className="px-3"><div className="h-4 w-20 rounded bg-gray-200" /></td>
            <td className="px-3"><div className="h-4 w-4/5 rounded bg-gray-100" /></td>
            <td className="px-3"><div className="h-4 w-12 rounded bg-gray-200" /></td>
            <td className="px-3"><div className="h-4 w-20 rounded bg-gray-100" /></td>
            <td className="px-3"><div className="h-4 w-10 rounded bg-gray-200" /></td>
            <td className="px-3"><div className="h-9 w-14 rounded-lg bg-gray-100" /></td>
        </tr>
    ));
}

function MemberDetail({ detail, detailRef, currentAdminId, selectedRole, onRoleChange, onAction, isSubmitting, isResettingPassword }) {
    const { member, reservationCount, orderCount } = detail;
    const canEdit = member.status === 'ACTIVE' && member.userId !== currentAdminId;

    return (
        <section ref={detailRef} tabIndex={-1} aria-label={`${member.name} 계정 정보`} className="mt-6 scroll-mt-6 rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-gray-100 pb-6">
                <h2 className="text-lg font-semibold text-gray-900">{member.name} 님 계정 정보</h2>
                <MemberStatus status={member.status} />
            </div>

            <dl className="grid gap-x-8 gap-y-4 py-8 text-sm sm:grid-cols-2">
                <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
                    <dt className="text-gray-500">이메일</dt>
                    <dd className="break-all text-gray-900">{member.email}</dd>
                </div>
                <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
                    <dt className="text-gray-500">연락처</dt>
                    <dd className="text-gray-900">{member.phone || '-'}</dd>
                </div>
                <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
                    <dt className="text-gray-500">가입일</dt>
                    <dd className="text-gray-900">{formatDate(member.createdAt)}</dd>
                </div>
                <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
                    <dt className="text-gray-500">예약 · 주문</dt>
                    <dd className="text-gray-900">예약 {reservationCount}건 · 주문 {orderCount}건</dd>
                </div>
            </dl>

            <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 py-4 text-sm">
                <label htmlFor="member-role" className="w-[110px] font-medium text-gray-900">계정 유형</label>
                <Dropdown
                    id="member-role"
                    label="계정 유형"
                    options={EDIT_ROLE_OPTIONS}
                    value={selectedRole}
                    onChange={onRoleChange}
                    disabled={!canEdit || isSubmitting}
                    className="w-40"
                />
                <button
                    type="button"
                    disabled={!canEdit || isSubmitting || selectedRole === member.role}
                    onClick={() => onAction({ kind: 'role', nextRole: selectedRole })}
                    className="h-11 rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    권한 저장
                </button>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                    type="button"
                    disabled={!canEdit || isSubmitting}
                    aria-busy={isResettingPassword}
                    onClick={() => onAction({ kind: 'password' })}
                    className="h-11 rounded-lg border border-gray-300 px-4 text-sm text-gray-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isResettingPassword ? '초기화 중...' : '비밀번호 초기화'}
                </button>
                <button
                    type="button"
                    disabled={!canEdit || isSubmitting}
                    onClick={() => onAction({ kind: 'delete' })}
                    className="h-11 rounded-lg border border-red-600 px-4 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    계정 삭제
                </button>
            </div>
        </section>
    );
}

// AdminLayout 안에서는 embedded로 본문만 렌더링한다.
function AdminMemberPage({ embedded = false }) {
    const navigate = useNavigate();
    const { user, isLoading: isAuthLoading } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const hasWarnedRef = useRef(false);
    const pageTopRef = useRef(null);
    const detailCardRef = useRef(null);
    const requestedFocusIdRef = useRef(null);
    const [role, setRole] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [keyword, setKeyword] = useState('');
    const [page, setPage] = useState(0);
    const [selectedId, setSelectedId] = useState(null);
    const [selectedRole, setSelectedRole] = useState('STUDENT');
    const [reloadKey, setReloadKey] = useState(0);
    const [loadedList, setLoadedList] = useState({ key: null, state: 'loading', data: null, message: '' });
    const [loadedDetail, setLoadedDetail] = useState({ key: null, state: 'loading', data: null, message: '' });
    const [pendingAction, setPendingAction] = useState(null);
    const [submittingKind, setSubmittingKind] = useState(null);
    const isSubmitting = submittingKind !== null;
    const [alert, setAlert] = useState(null);

    useEffect(() => {
        if (embedded || isAuthLoading || isAdmin || hasWarnedRef.current) return;
        hasWarnedRef.current = true;
        window.alert('관리자만 접근할 수 있는 페이지입니다.');
        navigate('/', { replace: true });
    }, [embedded, isAuthLoading, isAdmin, navigate]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setKeyword(searchInput.trim());
            setPage(0);
            setSelectedId(null);
        }, 300);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const listKey = `${role}:${keyword}:${page}:${reloadKey}`;
    const listState = loadedList.key === listKey ? loadedList.state : 'loading';
    const list = listState === 'done' ? loadedList.data : null;
    const members = list?.members || [];
    const activeId = members.some((member) => member.userId === selectedId)
        ? selectedId : members[0]?.userId ?? null;

    useEffect(() => {
        if (!isAdmin) return;
        let ignore = false;
        const params = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE) });
        if (role) params.set('role', role);
        if (keyword) params.set('keyword', keyword);
        requestMemberApi(`/admin/members?${params}`)
            .then((data) => {
                if (!ignore) setLoadedList({ key: listKey, state: 'done', data, message: '' });
            })
            .catch((error) => {
                if (!ignore) setLoadedList({ key: listKey, state: 'error', data: null, message: error.message });
            });
        return () => { ignore = true; };
    }, [isAdmin, role, keyword, page, reloadKey, listKey]);

    const detailKey = `${activeId}:${reloadKey}`;
    const detailState = loadedDetail.key === detailKey ? loadedDetail.state : 'loading';
    useEffect(() => {
        if (!isAdmin || activeId === null) return;
        let ignore = false;
        requestMemberApi(`/admin/members/${activeId}`)
            .then((data) => {
                if (ignore) return;
                setLoadedDetail({ key: detailKey, state: 'done', data, message: '' });
                setSelectedRole(data.member.role);
            })
            .catch((error) => {
                if (!ignore) setLoadedDetail({ key: detailKey, state: 'error', data: null, message: error.message });
            });
        return () => { ignore = true; };
    }, [isAdmin, activeId, detailKey]);

    useEffect(() => {
        if (detailState !== 'done' || requestedFocusIdRef.current !== activeId) return;
        requestedFocusIdRef.current = null;
        revealCardBottom(detailCardRef.current);
    }, [activeId, detailState]);

    function handleMemberDetailClick(memberId) {
        requestedFocusIdRef.current = memberId;
        setSelectedId(memberId);
        if (memberId === activeId && detailState === 'done') {
            requestedFocusIdRef.current = null;
            revealCardBottom(detailCardRef.current);
        }
    }

    function handleRoleFilter(nextRole) {
        setRole(nextRole);
        setPage(0);
        setSelectedId(null);
    }

    function handlePageChange(nextPage) {
        requestedFocusIdRef.current = null;
        setPage(nextPage);
        setSelectedId(null);
        pageTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
    }

    async function confirmAction() {
        if (!pendingAction || activeId === null) return;
        const { kind, nextRole } = pendingAction;
        setPendingAction(null);
        setSubmittingKind(kind);
        try {
            if (kind === 'role') {
                await requestMemberApi(`/admin/members/${activeId}/role`, {
                    method: 'PATCH', body: JSON.stringify({ role: nextRole }),
                });
                setAlert({ title: '권한 변경 완료', message: '회원의 계정 유형이 변경되었습니다.' });
            } else if (kind === 'password') {
                await requestMemberApi(`/admin/members/${activeId}/password-reset`, { method: 'POST' });
                setAlert({ title: '비밀번호 초기화 완료', message: '새 임시 비밀번호를 회원 이메일로 보냈습니다. 기존 비밀번호는 사용할 수 없습니다.' });
            } else {
                await requestMemberApi(`/admin/members/${activeId}`, { method: 'DELETE' });
                setSelectedId(null);
                setAlert({ title: '계정 삭제 완료', message: '계정을 비활성화했습니다. 회원 정보와 주문·예약 기록은 보존됩니다.' });
            }
            setReloadKey((key) => key + 1);
        } catch (error) {
            setAlert({ title: '처리 실패', message: error.message });
            if (error.status === 404 || error.status === 409) setReloadKey((key) => key + 1);
        } finally {
            setSubmittingKind(null);
        }
    }

    const activeMember = loadedDetail.data?.member;
    const confirmContent = pendingAction?.kind === 'role'
        ? { title: '권한을 변경하시겠습니까?', message: `${activeMember?.name || '회원'} 님의 계정 유형을 ${roleLabel(pendingAction.nextRole)}(으)로 변경합니다.`, label: '권한 변경' }
        : pendingAction?.kind === 'password'
            ? { title: '비밀번호를 초기화하시겠습니까?', message: '기존 비밀번호가 즉시 무효화되고 새 임시 비밀번호가 회원 이메일로 발송됩니다. 비밀번호 찾기는 별도 이메일 인증을 거쳐 진행합니다.', label: '초기화 및 발송' }
            : { title: '계정을 삭제하시겠습니까?', message: '로그인이 차단되며 회원 정보와 주문·예약 기록은 보존됩니다. 진행 중인 예약 또는 결제 대기 주문이 있으면 삭제할 수 없습니다.', label: '계정 삭제' };

    if (!isAdmin) {
        return <main className="mx-auto max-w-6xl px-4 py-32 text-center text-gray-400">{isAuthLoading ? '불러오는 중...' : ''}</main>;
    }

    const content = (
            <section ref={pageTopRef} className="min-w-0 flex-1 scroll-mt-6">
                <h1 className="text-2xl font-bold text-gray-900">회원 관리</h1>
                <p className="mt-4 text-sm text-gray-600">회원 계정을 조회하고 권한 변경, 비밀번호 초기화, 삭제를 처리합니다.</p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Dropdown options={ROLE_OPTIONS} value={role} onChange={handleRoleFilter} label="권한 필터" className="w-[130px]" />
                    <div className="flex h-10 w-[260px] items-center gap-2 rounded-lg border border-gray-300 bg-white px-3">
                        <Search size={16} className="shrink-0 text-gray-500" aria-hidden="true" />
                        <input
                            type="search"
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                            placeholder="이름으로 검색"
                            aria-label="회원 이름으로 검색"
                            className="min-w-0 flex-1 text-sm outline-none placeholder:text-gray-500"
                        />
                    </div>
                </div>
                <p className="mt-6 text-[15px] text-gray-900">회원 {listState === 'loading' ? <span aria-hidden="true" className="inline-block h-4 w-6 animate-pulse rounded bg-gray-200 align-middle" /> : <strong className="font-semibold">{list?.totalCount ?? 0}</strong>}명</p>

                <div className="mt-6 overflow-x-auto border-t border-gray-900">
                    {listState === 'loading' && <p role="status" className="sr-only">회원 목록을 불러오는 중...</p>}
                    <table className="w-full min-w-[760px] table-fixed text-left text-sm">
                        <colgroup><col className="w-[20%]" /><col className="w-[34%]" /><col className="w-[10%]" /><col className="w-[14%]" /><col className="w-[10%]" /><col className="w-[12%]" /></colgroup>
                        <thead className="border-b border-gray-100 text-[13px] text-gray-500">
                            <tr><th className="px-3 py-3 font-normal">이름</th><th className="px-3 py-3 font-normal">이메일</th><th className="px-3 py-3 font-normal">권한</th><th className="px-3 py-3 font-normal">가입일</th><th className="px-3 py-3 font-normal">상태</th><th className="px-3 py-3 font-normal"><span className="sr-only">상세</span></th></tr>
                        </thead>
                        <tbody>
                            {listState === 'loading' && <MemberListSkeleton />}
                            {members.map((member) => {
                                const isDeleted = member.status !== 'ACTIVE';
                                return (
                                    <tr key={member.userId} className={`h-[71px] border-b border-gray-100 ${member.userId === activeId ? 'bg-brand-soft' : ''} ${isDeleted ? 'text-gray-400' : 'text-gray-900'}`}>
                                        <td className="truncate px-3 font-semibold">{member.name}</td>
                                        <td className="truncate px-3">{member.email}</td>
                                        <td className="px-3">{roleLabel(member.role)}</td>
                                        <td className="px-3 text-gray-500">{formatDate(member.createdAt)}</td>
                                        <td className="px-3"><MemberStatus status={member.status} /></td>
                                        <td className="px-3">
                                            <button type="button" disabled={isDeleted} onClick={() => handleMemberDetailClick(member.userId)} className="h-9 rounded-lg border border-gray-300 bg-white px-4 text-[13px] text-gray-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40">상세</button>
                                        </td>
                                    </tr>
                                );
                            })}
                            {listState === 'error' && <tr><td colSpan={6} className="px-3 py-16 text-center text-gray-500">{loadedList.message}</td></tr>}
                            {listState === 'done' && members.length === 0 && <tr><td colSpan={6} className="px-3 py-16 text-center text-gray-500">검색 결과가 없습니다.</td></tr>}
                        </tbody>
                    </table>
                </div>
                {listState === 'error' && <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-3 text-sm text-brand underline">다시 시도</button>}
                {list && list.totalPages > 1 && <Pagination page={page + 1} totalPages={list.totalPages} onChange={(number) => handlePageChange(number - 1)} />}

                {activeId !== null && detailState === 'done' && <MemberDetail detail={loadedDetail.data} detailRef={detailCardRef} currentAdminId={user.userId} selectedRole={selectedRole} onRoleChange={setSelectedRole} onAction={setPendingAction} isSubmitting={isSubmitting} isResettingPassword={submittingKind === 'password'} />}
                {activeId !== null && detailState === 'loading' && <p className="mt-6 rounded-xl border border-gray-200 p-12 text-center text-sm text-gray-500">회원 정보를 불러오는 중...</p>}
                {activeId !== null && detailState === 'error' && <p className="mt-6 rounded-xl border border-gray-200 p-12 text-center text-sm text-red-600">{loadedDetail.message}</p>}

                {pendingAction && <ConfirmModal title={confirmContent.title} message={confirmContent.message} cancelLabel="취소" confirmLabel={confirmContent.label} onCancel={() => setPendingAction(null)} onConfirm={confirmAction} />}
                <AlertModal isOpen={!!alert} title={alert?.title} message={alert?.message} onClose={() => setAlert(null)} />
            </section>
    );

    if (embedded) return content;

    return (
        <main className="mx-auto flex max-w-[1200px] gap-10 px-6 py-10 lg:[&_aside]:w-[220px]">
            <AdminSidebar adminName={user.name} />
            {content}
        </main>
    );
}

export default AdminMemberPage;
