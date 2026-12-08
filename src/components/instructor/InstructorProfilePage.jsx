import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authFetch } from '../../utils/auth.js';
import ProfileImageEditor from '../mypage/ProfileImageEditor.jsx';
import { formatPhoneNumber } from '../../utils/format.js';

function ProfileRow({ label, children }) {
    return <div className="grid gap-3 border-b border-[#eee] py-6 text-sm md:grid-cols-[140px_minmax(0,1fr)] md:gap-5">
        <div className="pt-3 font-medium text-[#1a1a1a]">{label}</div>
        <div className="min-w-0 max-w-[500px]">{children}</div>
    </div>;
}

function InstructorProfilePage() {
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({ nickname: '', phone: '', intro: '', career: '' });
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [saveMessage, setSaveMessage] = useState('');
    const [checkedNickname, setCheckedNickname] = useState(null);
    const [preview, setPreview] = useState(true);
    const [previewImageUrl, setPreviewImageUrl] = useState('');
    const [saving, setSaving] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let ignore = false;
        authFetch('/tutor/profile').then(async (response) => {
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success || !result.data) throw new Error(result.message || '강사 프로필을 불러오지 못했습니다.');
            return result.data;
        }).then((data) => { if (!ignore) { setProfile(data); setForm({ nickname: data.nickname || '', phone: formatPhoneNumber(data.phone), intro: data.intro || '', career: data.career || '' }); setCheckedNickname(data.nickname); setError(''); } })
            .catch((err) => { if (!ignore) setError(err.message); });
        return () => { ignore = true; };
    }, [reloadKey]);

    function change(key, value) { setForm((current) => ({ ...current, [key]: value })); if (key === 'nickname') setCheckedNickname(null); setMessage(''); setSaveMessage(''); }

    async function checkNickname() {
        if (form.nickname.trim() === profile?.nickname) { setCheckedNickname(profile.nickname); setMessage('현재 사용 중인 닉네임입니다.'); return; }
        try {
            const response = await authFetch('/auth/nickname_duplicate_check', { method: 'POST', body: JSON.stringify({ nickname: form.nickname.trim() }) });
            const result = await response.json().catch(() => ({}));
            if (response.ok && result.success) setCheckedNickname(form.nickname.trim());
            else setCheckedNickname(null);
            setMessage(response.ok && result.success ? '사용할 수 있는 닉네임입니다.' : result.message || '닉네임을 확인하지 못했습니다.');
        } catch { setCheckedNickname(null); setMessage('닉네임을 확인하지 못했습니다.'); }
    }

    async function save(event) {
        event.preventDefault(); if (saving) return;
        if (checkedNickname !== form.nickname.trim()) { setError('닉네임 중복 확인을 해 주세요.'); return; }
        setSaving(true); setError('');
        try {
            const response = await authFetch('/tutor/profile', { method: 'PATCH', body: JSON.stringify({
                nickname: form.nickname.trim(), phone: form.phone.trim(), intro: form.intro.trim(), career: form.career.trim(),
            }) });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '강사 프로필을 저장하지 못했습니다.');
            setSaveMessage('저장되었습니다.');
            setReloadKey((key) => key + 1);
        } catch (err) { setError(err.message); } finally { setSaving(false); }
    }

    return <section className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold text-[#1a1a1a]">프로필 · 문의 관리</h1>
        <nav className="mt-8 grid max-w-[640px] grid-cols-2 border-b border-[#ddd] text-center text-sm" aria-label="프로필·문의 종류">
            <span className="border-b-[3px] border-brand py-4 font-medium text-brand">프로필 관리</span>
            <span className="py-4 text-[#5c5c5c]" aria-disabled="true">문의 관리</span>
        </nav>
        {!profile && !error ? <div className="mt-8 animate-pulse space-y-4" aria-label="강사 프로필 불러오는 중">
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-14 rounded-lg bg-gray-100" />)}
        </div> : !profile ? <p className="mt-8 text-sm text-red-600" role="alert">{error}
            <button type="button" onClick={() => { setError(''); setReloadKey((key) => key + 1); }} className="ml-3 underline">다시 시도</button>
        </p> : <form onSubmit={save} className="mt-10">
            <ProfileRow label="프로필 이미지"><ProfileImageEditor hasImage={Boolean(profile.profileImage)} uploadPath="/tutor/profile/image" maxMb={2} placeholderIcon={false}
                changeLabel="이미지 변경" deleteLabel="삭제" onImageUrlChange={setPreviewImageUrl} /></ProfileRow>
            <ProfileRow label={<label htmlFor="tutor-nickname">닉네임 (강사 활동명)</label>}>
                <div className="flex gap-2"><input id="tutor-nickname" value={form.nickname} onChange={(event) => change('nickname', event.target.value)} required minLength={2} maxLength={10}
                    className="h-11 min-w-0 flex-1 rounded-lg border border-[#cfcfcf] px-4" />
                    <button type="button" onClick={checkNickname} className="shrink-0 rounded-lg border border-[#cfcfcf] px-4 text-sm">중복 확인</button></div>
                <p className="mt-2 text-xs text-[#5c5c5c]">{message || '수강생에게 보이는 이름 · 다른 회원과 중복 불가'}</p>
            </ProfileRow>
            <ProfileRow label={<label htmlFor="tutor-intro">한 줄 소개</label>}>
                <input id="tutor-intro" value={form.intro} onChange={(event) => change('intro', event.target.value)} maxLength={40}
                    className="h-11 w-full rounded-lg border border-[#cfcfcf] px-4" />
                <p className="mt-2 text-xs text-[#5c5c5c]">클래스 상세의 강사 소개 영역에 표시됩니다 · 최대 40자</p>
            </ProfileRow>
            <ProfileRow label={<label htmlFor="tutor-career">경력 소개</label>}>
                <textarea id="tutor-career" value={form.career} onChange={(event) => change('career', event.target.value)} rows={5}
                    className="w-full rounded-lg border border-[#cfcfcf] px-4 py-3" />
            </ProfileRow>
            <h2 className="border-b border-[#eee] py-7 text-sm font-semibold text-[#1a1a1a]">계정 정보</h2>
            <ProfileRow label="이메일 (아이디)"><input value={profile.email} readOnly className="h-11 w-full rounded-lg border border-[#ddd] bg-[#f4f4f4] px-4 text-[#5c5c5c]" />
                <p className="mt-2 text-xs text-[#5c5c5c]">이메일은 변경할 수 없습니다.</p></ProfileRow>
            <ProfileRow label="이름"><input value={profile.name} readOnly className="h-11 w-full rounded-lg border border-[#ddd] bg-[#f4f4f4] px-4 text-[#5c5c5c]" /></ProfileRow>
            <ProfileRow label={<label htmlFor="tutor-phone">연락처</label>}><input id="tutor-phone" value={form.phone} onChange={(event) => change('phone', event.target.value)} required pattern="01[0-9]-?[0-9]{3,4}-?[0-9]{4}"
                className="h-11 w-full rounded-lg border border-[#cfcfcf] px-4" /></ProfileRow>
            {profile.provider === 'LOCAL' ? <Link to="/login/find_account?tab=pass" className="mt-6 flex max-w-[640px] items-center justify-between rounded-xl border border-[#ddd] px-5 py-5 text-sm text-[#1a1a1a]">비밀번호 변경 <span aria-hidden="true">›</span></Link>
                : <div className="mt-6 max-w-[640px] rounded-xl border border-[#ddd] px-5 py-5 text-sm text-[#5c5c5c]">비밀번호 변경<span className="mt-1 block text-xs">소셜 로그인 계정은 사용할 수 없습니다</span></div>}
            {saveMessage && <p className="mt-5 text-sm text-brand" role="status">{saveMessage}</p>}
            {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
            <div className="mt-7 flex justify-end gap-3"><button type="button" onClick={() => setPreview((open) => !open)} className="rounded-lg border border-brand px-6 py-3 text-sm text-brand">
                {preview ? '미리보기 닫기' : '미리보기'}</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-brand px-8 py-3 text-sm text-white disabled:opacity-60">{saving ? '저장 중...' : '저장'}</button></div>
            {preview && <div className="mt-8 rounded-xl bg-[#f4f4f4] p-6">
                <p className="text-xs text-[#5c5c5c]">미리보기 · 클래스 상세 강사 소개 영역</p>
                <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#ddd] bg-white p-5">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[#e6e6e6]">
                        {previewImageUrl && <img src={previewImageUrl} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div><h2 className="text-sm font-semibold">{form.nickname} 강사</h2><p className="mt-1 text-xs text-[#5c5c5c]">{form.intro}</p></div>
                    <span className="ml-auto text-xs text-[#5c5c5c]">강사 소개</span>
                </div>
                <div className="mt-3 rounded-xl bg-white p-5"><h3 className="text-sm font-semibold">강사 소개 펼침</h3>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#5c5c5c]">{form.career}</p></div>
            </div>}
        </form>}
    </section>;
}

export default InstructorProfilePage;
