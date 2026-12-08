import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { authFetch, clearAuth } from '../../utils/auth.js';
import { validatePasswordRule } from '../../utils/password.js';

function PasswordChangePage() {
    const { pathname } = useLocation();
    const backPath = pathname.startsWith('/instructor/') ? '/instructor/profile' : '/auth/account';
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    async function submit(event) {
        event.preventDefault();
        if (saving) return;
        if (!validatePasswordRule(newPassword)) {
            setError('비밀번호 규칙을 확인해 주세요.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('새 비밀번호가 일치하지 않습니다.');
            return;
        }
        setSaving(true);
        setError('');
        try {
            const response = await authFetch('/auth/password/change', {
                method: 'PATCH',
                credentials: 'include',
                body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '비밀번호를 변경하지 못했습니다.');
            clearAuth();
            window.alert('비밀번호가 변경되었습니다. 다시 로그인해 주세요.');
            window.location.assign('/login');
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    return <section className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold text-[#1a1a1a]">비밀번호 변경</h1>
        <form onSubmit={submit} className="mt-8 max-w-[626px] space-y-7 rounded-[14px] border border-[#ddd] bg-white px-6 py-8 sm:px-8 sm:py-9">
            <label className="block text-sm font-medium text-[#1a1a1a]">현재 비밀번호
                <input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required autoComplete="current-password"
                    className="mt-2 h-12 w-full rounded-lg border border-[#cfcfcf] px-4 font-normal" />
            </label>
            <label className="block text-sm font-medium text-[#1a1a1a]">새 비밀번호
                <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required maxLength={20} autoComplete="new-password"
                    className="mt-2 h-12 w-full rounded-lg border border-[#cfcfcf] px-4 font-normal" />
                <span className="mt-2 block text-xs font-normal text-[#5c5c5c]">영문 8~12자, 숫자 2~4자, 특수기호 1자 이상 · 공백 없이 12~20자</span>
            </label>
            <label className="block text-sm font-medium text-[#1a1a1a]">새 비밀번호 확인
                <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required maxLength={20} autoComplete="new-password"
                    className="mt-2 h-12 w-full rounded-lg border border-[#cfcfcf] px-4 font-normal" />
            </label>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
                <Link to={backPath} className="flex h-12 items-center justify-center rounded-lg border border-[#cfcfcf] text-sm">취소</Link>
                <button type="submit" disabled={saving} className="h-12 rounded-lg bg-brand text-sm text-white disabled:opacity-60">{saving ? '변경 중...' : '비밀번호 변경'}</button>
            </div>
        </form>
    </section>;
}

export default PasswordChangePage;
