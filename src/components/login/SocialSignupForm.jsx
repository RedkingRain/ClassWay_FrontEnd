import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { API_BASE_URL } from '../../utils/auth.js';
import { SOCIAL_EXPIRED_MESSAGE, fetchSocialFlow } from '../../utils/social.js';
import TermsModal from '../common/TermsModal.jsx';

// 백엔드 SocialSignupRequest와 같은 규칙 (하이픈은 있어도 되고 없어도 됨)
const PHONE_REGEX = /^01[016789]-?[0-9]{3,4}-?[0-9]{4}$/;
const EMPTY_STATUS = { type: '', message: '' };

const inputClass =
    'h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand focus:outline-none read-only:bg-gray-50 read-only:text-gray-500';
const subButtonClass =
    'h-11 shrink-0 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50';

function StatusText({ status }) {
    if (!status.message) return null;
    return (
        <p className={`mt-1.5 flex items-center gap-1 text-xs ${status.type === 'success' ? 'text-point' : 'text-red-600'}`}>
            {status.type === 'success' && <Check size={13} />}
            <span>{status.message}</span>
        </p>
    );
}

function SocialSignupForm({ flow }) {
    const navigate = useNavigate();
    const { loginSuccess } = useAuth();

    const [name, setName] = useState(flow.name || '');
    // 소셜 별명은 최대 20자라, 서버 규칙(2~10자)에 맞을 때만 미리 채움
    const socialNickname = (flow.nickname || '').trim();
    const [nickname, setNickname] = useState(
        socialNickname.length >= 2 && socialNickname.length <= 10 ? socialNickname : ''
    );
    const [email, setEmail] = useState(flow.email || '');
    const [phone, setPhone] = useState(flow.phone || '');
    const [code, setCode] = useState('');

    const [isEmailVerified, setIsEmailVerified] = useState(Boolean(flow.emailVerified));
    const [isCodeSent, setIsCodeSent] = useState(false);
    const [emailStatus, setEmailStatus] = useState(EMPTY_STATUS);
    const [nicknameStatus, setNicknameStatus] = useState(EMPTY_STATUS);

    const [agreeTerms, setAgreeTerms] = useState(false);
    const [agreePrivacy, setAgreePrivacy] = useState(false);
    const [marketingAgree, setMarketingAgree] = useState(false);
    const [termsModal, setTermsModal] = useState(null);

    const [submitError, setSubmitError] = useState('');
    // 지금 진행 중인 요청 하나 ('email', 'code', 'nickname', 'submit'), 진행 중에는 모든 버튼을 막음
    const [busy, setBusy] = useState('');

    const isAllAgreed = agreeTerms && agreePrivacy && marketingAgree;

    function goLoginExpired() {
        navigate('/login', { replace: true, state: { socialMessage: SOCIAL_EXPIRED_MESSAGE, fromSocial: true } });
    }

    function handleToggleAll(checked) {
        setAgreeTerms(checked);
        setAgreePrivacy(checked);
        setMarketingAgree(checked);
    }

    async function handleCheckNickname() {
        const trimmed = nickname.trim();
        if (trimmed.length < 2 || trimmed.length > 10) {
            setNicknameStatus({ type: 'error', message: '닉네임은 2~10자로 입력해 주세요.' });
            return;
        }

        setBusy('nickname');
        try {
            const response = await fetch(`${API_BASE_URL}/auth/nickname_duplicate_check`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nickname: trimmed }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                setNicknameStatus({ type: 'error', message: result.message || '닉네임 확인에 실패했습니다.' });
                return;
            }
            setNicknameStatus({ type: 'success', message: '사용 가능한 닉네임입니다.' });
        } catch {
            setNicknameStatus({ type: 'error', message: '닉네임 확인 중 오류가 발생했습니다.' });
        } finally {
            setBusy('');
        }
    }

    async function handleSendCode() {
        const trimmed = email.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            setEmailStatus({ type: 'error', message: '올바른 이메일 형식을 입력해 주세요.' });
            return;
        }

        setBusy('email');
        try {
            const response = await fetch(`${API_BASE_URL}/auth/email_check`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: trimmed }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                setEmailStatus({ type: 'error', message: result.message || '인증번호 발송에 실패했습니다.' });
                return;
            }
            setIsCodeSent(true);
            setCode('');
            setEmailStatus({ type: 'success', message: '인증번호를 보냈습니다. 인증번호는 발송 후 3분간 유효합니다.' });
        } catch {
            setEmailStatus({ type: 'error', message: '인증번호 발송 중 오류가 발생했습니다.' });
        } finally {
            setBusy('');
        }
    }

    async function handleVerifyCode() {
        if (!code.trim()) {
            setEmailStatus({ type: 'error', message: '인증번호를 입력해 주세요.' });
            return;
        }

        setBusy('code');
        try {
            const response = await fetch(`${API_BASE_URL}/auth/social/email_code_check`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim(), code: code.trim() }),
            });
            const result = await response.json().catch(() => ({}));

            if (response.status === 401) {
                // 오입력, 번호 만료, 흐름 쿠키 만료가 모두 401이라 흐름이 살아 있는지 다시 확인
                const { response: flowResponse } = await fetchSocialFlow();
                if (flowResponse.status === 401) {
                    goLoginExpired();
                    return;
                }
            }
            if (!response.ok || !result.success) {
                setEmailStatus({ type: 'error', message: result.message || '인증번호가 일치하지 않습니다.' });
                return;
            }
            setIsEmailVerified(true);
            setEmailStatus({ type: 'success', message: '이메일 인증이 완료되었습니다.' });
        } catch {
            setEmailStatus({ type: 'error', message: '인증번호 확인 중 오류가 발생했습니다.' });
        } finally {
            setBusy('');
        }
    }

    // 화면 검사는 빠른 안내용, 최종 검사는 서버가 다시 함
    function validateForm() {
        const trimmedNickname = nickname.trim();
        if (!name.trim()) return '이름을 입력해 주세요.';
        if (trimmedNickname.length < 2 || trimmedNickname.length > 10) return '닉네임은 2~10자로 입력해 주세요.';
        if (!isEmailVerified) return '이메일 인증을 완료해 주세요.';
        if (!PHONE_REGEX.test(phone.trim())) return '전화번호 형식이 올바르지 않습니다.';
        if (!agreeTerms || !agreePrivacy) return '필수 약관에 모두 동의해 주세요.';
        return '';
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const errorMessage = validateForm();
        setSubmitError(errorMessage);
        if (errorMessage) return;

        setBusy('submit');
        try {
            const response = await fetch(`${API_BASE_URL}/auth/social/signup`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: name.trim(),
                    nickname: nickname.trim(),
                    phone: phone.trim(),
                    terms_agree: agreeTerms,
                    privacy_agree: agreePrivacy,
                    marketing_agree: marketingAgree,
                }),
            });
            const result = await response.json().catch(() => ({}));

            if (response.status === 401) {
                goLoginExpired();
                return;
            }
            if (!response.ok || !result.success) {
                setSubmitError(result.message || '회원가입에 실패했습니다.');
                return;
            }
            // 로그인되면 SocialResultPage의 isAuthenticated 검사가 원래 화면(없으면 메인)으로 보냄
            await loginSuccess(result.data);
        } catch (error) {
            setSubmitError(error.message || '회원가입 중 오류가 발생했습니다.');
        } finally {
            setBusy('');
        }
    }

    return (
        <main className="mx-auto w-full max-w-[460px] px-4 py-12">
            <h1 className="mb-2 text-2xl font-semibold text-gray-900">회원가입</h1>
            <p className="mb-6 text-sm text-gray-500">소셜 계정으로 가입합니다. 필요한 정보를 확인해 주세요.</p>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div>
                    <label htmlFor="social-name" className="mb-1.5 block text-sm font-medium text-gray-800">이름</label>
                    <input
                        id="social-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="이름을 입력하세요"
                        className={inputClass}
                    />
                </div>

                <div>
                    <label htmlFor="social-nickname" className="mb-1.5 block text-sm font-medium text-gray-800">닉네임</label>
                    <div className="flex gap-2">
                        <input
                            id="social-nickname"
                            type="text"
                            value={nickname}
                            readOnly={busy === 'nickname'}
                            onChange={(e) => {
                                setNickname(e.target.value);
                                // 확인 결과는 검사한 그 닉네임에만 해당
                                setNicknameStatus(EMPTY_STATUS);
                            }}
                            placeholder="2~10자"
                            className={inputClass}
                        />
                        <button type="button" onClick={handleCheckNickname} disabled={busy !== ''} className={subButtonClass}>
                            {busy === 'nickname' ? '확인 중...' : '중복 확인'}
                        </button>
                    </div>
                    <StatusText status={nicknameStatus} />
                </div>

                <div>
                    <label htmlFor="social-email" className="mb-1.5 block text-sm font-medium text-gray-800">이메일</label>
                    <div className="flex gap-2">
                        <input
                            id="social-email"
                            type="email"
                            value={email}
                            // 요청 중에 주소를 바꾸면 서버가 인증한 주소와 화면 주소가 달라짐
                            readOnly={isEmailVerified || busy === 'email' || busy === 'code'}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                // 앞 주소로 받은 인증번호를 새 주소에 쓰지 않게 비움
                                setIsCodeSent(false);
                                setCode('');
                                setEmailStatus(EMPTY_STATUS);
                            }}
                            placeholder="classway@example.com"
                            className={inputClass}
                        />
                        {!isEmailVerified && (
                            <button type="button" onClick={handleSendCode} disabled={busy !== ''} className={subButtonClass}>
                                {busy === 'email' ? '발송 중...' : isCodeSent ? '재발송' : '인증번호 발송'}
                            </button>
                        )}
                    </div>

                    {isCodeSent && !isEmailVerified && (
                        <div className="mt-2 flex gap-2">
                            <input
                                type="text"
                                inputMode="numeric"
                                aria-label="인증번호"
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                placeholder="6자리 숫자"
                                className={inputClass}
                            />
                            <button type="button" onClick={handleVerifyCode} disabled={busy !== ''} className={subButtonClass}>
                                {busy === 'code' ? '확인 중...' : '확인'}
                            </button>
                        </div>
                    )}
                    {isEmailVerified && !emailStatus.message ? (
                        <StatusText status={{ type: 'success', message: '소셜 계정에서 인증된 이메일입니다.' }} />
                    ) : (
                        <StatusText status={emailStatus} />
                    )}
                </div>

                <div>
                    <label htmlFor="social-phone" className="mb-1.5 block text-sm font-medium text-gray-800">전화번호</label>
                    <input
                        id="social-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="010-0000-0000"
                        className={inputClass}
                    />
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                    <p className="mb-3 text-sm font-semibold text-gray-900">약관 동의</p>
                    <label className="flex cursor-pointer items-center gap-2.5 border-b border-gray-200 pb-3 text-sm font-semibold text-gray-900">
                        <input
                            type="checkbox"
                            checked={isAllAgreed}
                            onChange={(e) => handleToggleAll(e.target.checked)}
                            className="h-4 w-4 accent-brand"
                        />
                        <span>전체 동의</span>
                    </label>

                    <div className="mt-3 space-y-2.5 text-sm text-gray-700">
                        {[
                            { label: '[필수] 이용약관 동의', checked: agreeTerms, onChange: setAgreeTerms, type: 'SERVICE' },
                            { label: '[필수] 개인정보 수집 · 이용 동의', checked: agreePrivacy, onChange: setAgreePrivacy, type: 'PRIVACY' },
                            { label: '[선택] 마케팅 정보 수신 동의', checked: marketingAgree, onChange: setMarketingAgree, type: 'MARKETING' },
                        ].map((term) => (
                            <div key={term.type} className="flex items-center justify-between">
                                <label className="flex cursor-pointer items-center gap-2.5">
                                    <input
                                        type="checkbox"
                                        checked={term.checked}
                                        onChange={(e) => term.onChange(e.target.checked)}
                                        className="h-4 w-4 accent-brand"
                                    />
                                    <span>{term.label}</span>
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setTermsModal(term.type)}
                                    className="text-xs text-gray-500 hover:text-gray-800"
                                >
                                    보기
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {submitError && <p className="text-sm text-red-600">{submitError}</p>}

                <button
                    type="submit"
                    disabled={busy !== ''}
                    className="h-12 w-full rounded-lg bg-brand text-sm font-semibold text-white hover:bg-brand/90 disabled:opacity-50"
                >
                    {busy === 'submit' ? '가입 처리 중...' : '가입하고 시작하기'}
                </button>
            </form>

            <TermsModal termsType={termsModal} onClose={() => setTermsModal(null)} />
        </main>
    );
}

export default SocialSignupForm;