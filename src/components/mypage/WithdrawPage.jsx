import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authFetch, clearAuth } from '../../utils/auth.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import logo from '../../assets/classway-logo.svg';

function WithdrawPage() {
    const navigate = useNavigate();
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const [eligibility, setEligibility] = useState(null);
    const [agreed, setAgreed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [eligibilityError, setEligibilityError] = useState('');
    const [withdrawError, setWithdrawError] = useState('');
    const [completed, setCompleted] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;
        let ignore = false;
        authFetch('/user/withdraw').then(async (response) => {
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success || typeof result.data?.canWithdraw !== 'boolean') throw new Error(result.message || '탈퇴 가능 여부를 확인하지 못했습니다.');
            return result.data;
        }).then((value) => { if (!ignore) { setEligibility(value); setEligibilityError(''); } })
            .catch((err) => { if (!ignore) { setEligibility(null); setEligibilityError(err.message); } });
        return () => { ignore = true; };
    }, [isAuthLoading, isAuthenticated, reloadKey]);

    async function withdraw() {
        if (!agreed || !eligibility?.canWithdraw || busy) return;
        setBusy(true); setWithdrawError('');
        try {
            const response = await authFetch('/user/withdraw', { method: 'DELETE' });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '탈퇴하지 못했습니다.');
            clearAuth(); setCompleted(true);
        } catch (err) {
            setWithdrawError(err.message);
            setEligibility(null);
            setReloadKey((key) => key + 1);
        } finally { setBusy(false); }
    }

    if (!isAuthLoading && !isAuthenticated && !completed) return <main className="mx-auto max-w-3xl px-6 py-20 text-center">
        <p>로그인 후 이용 가능한 서비스입니다.</p><Link to="/login" className="mt-4 inline-block text-brand underline">로그인</Link>
    </main>;
    return <div className="min-h-screen bg-white">
        <header className="border-b border-[#ddd] px-6 py-4"><Link to="/"><img src={logo} alt="ClassWay 홈으로" className="h-7 w-auto" /></Link></header>
        <main className="mx-auto max-w-[1040px] px-6 py-12">
            {completed ? <div className="mx-auto w-full max-w-[430px] rounded-[14px] bg-[#f4f4f4] p-8">
                <div role="status" className="rounded-xl border border-[#cfcfcf] bg-white px-8 py-12 text-center">
                    <p className="text-lg font-semibold leading-7 text-[#1a1a1a]">탈퇴가 완료되었습니다.<br />이용해 주셔서 감사합니다.</p>
                    <button type="button" onClick={() => window.location.assign('/')} className="mt-8 h-12 w-full rounded-lg bg-brand text-sm text-white">메인으로</button>
                </div>
            </div> : <div className="w-full max-w-[520px]">
                <h1 className="text-[28px] font-bold text-[#1a1a1a]">회원 탈퇴</h1>
                <div className="mt-6 rounded-xl bg-[#f4f4f4] px-7 py-8 text-sm text-[#1a1a1a]">
                    <h2 className="font-semibold">탈퇴 전에 꼭 확인해 주세요</h2>
                    <ul className="mt-4 list-disc space-y-3 pl-5 leading-6 text-[#5c5c5c]">
                        <li>탈퇴하면 보유한 쿠폰과 포인트가 모두 사라지고 복구할 수 없습니다.</li>
                        <li>수강 중인 온라인 클래스는 더 이상 볼 수 없습니다.</li>
                        <li>예약된 오프라인 클래스가 있으면 먼저 취소해야 탈퇴할 수 있습니다.</li>
                        <li>작성한 후기와 문의는 삭제되지 않고 남습니다.</li>
                    </ul>
                    {eligibility === null && !eligibilityError ? <p className="mt-5 animate-pulse text-[#5c5c5c]">탈퇴 가능 여부를 확인하는 중입니다...</p>
                        : eligibility && !eligibility.canWithdraw ? <p className="mt-5 font-medium text-red-700" role="alert">{eligibility.reason}</p>
                            : null}
                    {eligibility?.hasUpcomingOfflineReservations === false && <p className="mt-5 text-[#5c5c5c]">결제하신 모든 온라인 강의들은 환불이 불가능 합니다.</p>}
                </div>
                {eligibilityError && <p role="alert" className="mt-4 text-sm text-red-600">{eligibilityError}
                    <button type="button" onClick={() => { setEligibilityError(''); setEligibility(null); setReloadKey((key) => key + 1); }} className="ml-3 underline">다시 시도</button>
                </p>}
                {withdrawError && <p role="alert" className="mt-4 text-sm text-red-600">{withdrawError}</p>}
                <label className="mt-6 flex items-center gap-3 text-sm text-[#1a1a1a]">
                    <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="h-4 w-4 accent-brand" />
                    안내 사항을 모두 확인했으며 탈퇴에 동의합니다.
                </label>
                <div className="mt-6 grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => navigate('/auth/account')} className="h-14 rounded-lg border border-[#cfcfcf] text-sm">취소</button>
                    <button type="button" onClick={withdraw} disabled={!agreed || !eligibility?.canWithdraw || busy}
                        className="h-14 rounded-lg bg-brand text-sm text-white disabled:cursor-not-allowed disabled:bg-[#e2e2e2] disabled:text-[#999]">{busy ? '처리 중...' : '탈퇴'}</button>
                </div>
                {!agreed && <p className="mt-5 text-xs text-[#5c5c5c]">동의에 체크해야 탈퇴 버튼이 활성화됩니다.</p>}
            </div>}
        </main>
    </div>;
}

export default WithdrawPage;
