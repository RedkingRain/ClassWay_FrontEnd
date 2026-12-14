import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authFetch } from '../../utils/auth.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import ProfileImageEditor from './ProfileImageEditor.jsx';
import { formatPhoneNumber } from '../../utils/format.js';

function MyAccountPage() {
    const navigate = useNavigate();
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const [profile, setProfile] = useState(null);
    const [nickname, setNickname] = useState('');
    const [phone, setPhone] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;
        let ignore = false;
        authFetch('/user/info').then(async (response) => {
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success || !result.data) throw new Error(result.message || '회원 정보를 불러오지 못했습니다.');
            return result.data;
        }).then((data) => { if (!ignore) { setProfile(data); setNickname(data.nickname || ''); setPhone(formatPhoneNumber(data.phone)); setError(''); } })
            .catch((err) => { if (!ignore) setError(err.message); });
        return () => { ignore = true; };
    }, [isAuthLoading, isAuthenticated, reloadKey]);

    async function checkNickname() {
        if (nickname.trim() === profile?.nickname) { setMessage('현재 사용 중인 닉네임입니다.'); return; }
        try {
            const response = await authFetch('/auth/nickname_duplicate_check', { method: 'POST', body: JSON.stringify({ nickname: nickname.trim() }) });
            const result = await response.json().catch(() => ({}));
            setMessage(response.ok && result.success ? '사용할 수 있는 닉네임입니다.'
                : response.status === 409 ? '이미 사용 중인 닉네임입니다. 다른 닉네임을 입력해 주세요.'
                    : result.message || '닉네임을 확인하지 못했습니다.');
        } catch { setMessage('닉네임을 확인하지 못했습니다.'); }
    }

    async function save(event) {
        event.preventDefault();
        if (isSaving) return;
        setIsSaving(true); setError('');
        try {
            const response = await authFetch('/user/infoedit', { method: 'PATCH', body: JSON.stringify({ nickname: nickname.trim(), phone: phone.trim() }) });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(response.status === 409
                ? '이미 사용 중인 닉네임입니다. 다른 닉네임을 입력해 주세요.'
                : result.message || '회원 정보를 저장하지 못했습니다.');
            window.alert('저장되었습니다.');
            navigate('/my/classes');
        } catch (err) { setError(err.message); } finally { setIsSaving(false); }
    }

    return <section className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold text-[#1a1a1a]">회원정보 관리</h1>
        {!profile && !error ? <div className="mt-8 animate-pulse space-y-5" aria-label="회원 정보 불러오는 중">
            {Array.from({ length: 5 }, (_, i) => <div key={i} className="h-14 max-w-[626px] rounded-lg bg-gray-100" />)}
        </div> : !profile ? <div className="mt-8 text-sm text-red-600" role="alert">{error}
            <button type="button" onClick={() => { setError(''); setReloadKey((key) => key + 1); }} className="ml-3 underline">다시 시도</button>
        </div> : <div className="mt-8 max-w-[626px] space-y-12">
            <form onSubmit={save} className="space-y-7 rounded-[14px] border border-[#ddd] bg-white px-6 py-8 sm:px-8 sm:py-9">
                <div className="border-b border-[#eee] pb-7">
                    <p className="mb-4 text-sm font-medium text-[#1a1a1a]">프로필 사진</p>
                    <ProfileImageEditor hasImage={Boolean(profile.profileImage)} uploadPath="/user/profile-image" maxMb={5}
                        changeLabel="사진 변경" deleteLabel="기본 이미지로" />
                </div>
                <label className="block text-sm font-medium text-[#1a1a1a]">이메일 (아이디)
                    <input value={profile.email} readOnly className="mt-2 h-12 w-full rounded-lg border border-[#ddd] bg-[#f4f4f4] px-4 text-sm font-normal text-[#5c5c5c]" />
                    <span className="mt-2 block text-xs font-normal text-[#5c5c5c]">이메일은 변경할 수 없습니다.</span>
                </label>
                <label className="block text-sm font-medium text-[#1a1a1a]">이름
                    <input value={profile.name} readOnly className="mt-2 h-12 w-full rounded-lg border border-[#ddd] bg-[#f4f4f4] px-4 text-sm font-normal text-[#5c5c5c]" />
                </label>
                <div className="text-sm"><label htmlFor="account-nickname" className="font-medium text-[#1a1a1a]">닉네임</label>
                    <div className="mt-2 flex gap-2"><input id="account-nickname" value={nickname} onChange={(event) => { setNickname(event.target.value); setMessage(''); }}
                        required minLength={2} maxLength={10} className="h-12 min-w-0 flex-1 rounded-lg border border-[#cfcfcf] px-4" />
                        <button type="button" onClick={checkNickname} className="shrink-0 rounded-lg border border-[#cfcfcf] px-4 text-sm">중복 확인</button></div>
                    {message && <p className="mt-2 text-xs text-[#5c5c5c]">{message}</p>}
                </div>
                <label className="block text-sm font-medium text-[#1a1a1a]">연락처
                    <input value={phone} onChange={(event) => setPhone(event.target.value)} required
                        pattern="01[0-9]-?[0-9]{3,4}-?[0-9]{4}" className="mt-2 h-12 w-full rounded-lg border border-[#cfcfcf] px-4 font-normal" />
                </label>
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <button type="submit" disabled={isSaving} className="h-14 w-full rounded-lg bg-brand text-sm font-medium text-white disabled:opacity-60">{isSaving ? '저장 중...' : '저장'}</button>
            </form>
            <div className="overflow-hidden rounded-[14px] border border-[#ddd] text-sm text-[#1a1a1a]">
                {profile.provider === 'LOCAL' ? <Link to="/auth/account/password" className="flex items-center justify-between border-b border-[#eee] px-6 py-5 hover:bg-gray-50">
                    <span>비밀번호 변경</span><span aria-hidden="true">›</span>
                </Link> : <div className="flex items-center justify-between border-b border-[#eee] px-6 py-5 text-[#5c5c5c]">
                    <span>비밀번호 변경<span className="mt-1 block text-xs">소셜 로그인 계정은 사용할 수 없습니다</span></span><span aria-hidden="true">›</span>
                </div>}
                <Link to="/auth/account/passwordless" className="flex items-center justify-between border-b border-[#eee] px-6 py-5 hover:bg-gray-50"><span>Passwordless 로그인</span><span aria-hidden="true">›</span></Link>
                <Link to="/auth/withdraw" className="flex items-center justify-between px-6 py-5 hover:bg-gray-50"><span>회원 탈퇴</span><span aria-hidden="true">›</span></Link>
            </div>
        </div>}
    </section>;
}

export default MyAccountPage;
