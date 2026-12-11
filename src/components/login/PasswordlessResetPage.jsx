import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../utils/auth.js';
import { formatCountdown } from '../../utils/format.js';
import ConfirmModal from '../common/ConfirmModal.jsx';

// 서버 인증번호 유효 시간
const CODE_SECONDS = 180;

const STEPS = [
    { title: '이메일 인증', description: '가입한 이메일로 받은 인증번호를 입력합니다.' },
    { title: '기존 등록 해제', description: '이전 휴대폰에 연결된 Passwordless 등록이 해제됩니다.' },
    { title: '로그인 후 다시 등록', description: '일반 또는 소셜 로그인 후 회원정보 관리에서 새 휴대폰을 등록합니다.' },
];

function PasswordlessResetPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [isCodeSent, setIsCodeSent] = useState(false);
    const [remainTime, setRemainTime] = useState(0);
    const [isSending, setIsSending] = useState(false);
    const [isResetting, setIsResetting] = useState(false);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [notice, setNotice] = useState('');
    const [message, setMessage] = useState('');

    const isCounting = isCodeSent && remainTime > 0;

    useEffect(() => {
        if (!isCounting) return;
        const timer = setInterval(() => {
            setRemainTime((prev) => prev - 1);
        }, 1000);
        return () => clearInterval(timer);
    }, [isCounting]);

    async function sendCode() {
        setMessage('');
        setNotice('');

        const trimmedEmail = email.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setMessage('올바른 이메일 형식을 입력해 주세요.');
            return;
        }

        setIsSending(true);
        try {
            const response = await fetch(`${API_BASE_URL}/auth/passwordless/reset/send_code`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: trimmedEmail }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                setMessage(result.message || '인증번호를 보내지 못했습니다. 잠시 후 다시 시도해 주세요.');
                return;
            }
            setIsCodeSent(true);
            setRemainTime(CODE_SECONDS);
            setCode('');
            // 서버가 대상이 아니어도 같은 성공을 보내서 가입, 등록 여부가 드러나지 않음
            setNotice('인증번호를 발송하였습니다. 메일함을 확인해 주세요.');
        } catch {
            setMessage('서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
        } finally {
            setIsSending(false);
        }
    }

    function openConfirm(event) {
        event.preventDefault();
        setMessage('');

        if (!isCodeSent) {
            setMessage('인증번호를 받아 주세요.');
            return;
        }
        if (remainTime <= 0) {
            setNotice('');
            setMessage('인증번호가 만료되었습니다. 재시도 해주세요.');
            return;
        }
        if (!/^\d{6}$/.test(code)) {
            setMessage('인증번호 6자리를 입력해 주세요.');
            return;
        }
        setIsConfirmOpen(true);
    }

    async function reset() {
        if (isResetting) return;
        setIsResetting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/auth/passwordless/reset`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim(), code }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                setMessage(result.message || '재설정하지 못했습니다. 잠시 후 다시 시도해 주세요.');
                setIsConfirmOpen(false);
                return;
            }
            window.alert('Passwordless 등록이 해제되었습니다. \n로그인 후 회원정보 관리에서 새 휴대폰을 등록해 주세요.');
            navigate('/login', { replace: true });
        } catch {
            setMessage('서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
            setIsConfirmOpen(false);
        } finally {
            setIsResetting(false);
        }
    }

    return (
        <div className="flex min-h-[calc(100vh-200px)] justify-center px-4 py-12">
            <main className="w-full max-w-[440px]">
                <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Passwordless 재설정</h1>
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-gray-600">
                    {"휴대폰을 바꾸거나 앱을 삭제해 로그인할 수 없을 때,\n기존 등록을 해제하고 새 휴대폰으로 다시 등록합니다."}
                </p>

                <ol className="mt-6 divide-y divide-gray-200 border-y border-gray-200">
                    {STEPS.map((step, index) => (
                        <li key={step.title} className="flex gap-3 py-4">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                                {index + 1}
                            </span>
                            <div>
                                <p className="text-sm font-semibold text-gray-900">{step.title}</p>
                                <p className="mt-1 text-xs text-gray-600">{step.description}</p>
                            </div>
                        </li>
                    ))}
                </ol>

                <form onSubmit={openConfirm} noValidate className="mt-6 space-y-3">
                    <div className="flex gap-2">
                        <input
                            type="email"
                            name="email"
                            placeholder="이메일"
                            aria-label="이메일"
                            value={email}
                            disabled={isSending}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                // 이메일을 바꾸면 앞에서 받은 인증번호는 다른 이메일 것이라 처음부터
                                setIsCodeSent(false);
                                setNotice('');
                                setMessage('');
                            }}
                            className="h-12 min-w-0 flex-1 rounded-lg border border-gray-300 px-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                        />
                        <button
                            type="button"
                            onClick={sendCode}
                            disabled={isSending}
                            className="h-12 shrink-0 rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-800 transition hover:bg-gray-50 disabled:opacity-50"
                        >
                            {isSending ? '발송 중...' : isCodeSent ? '다시 받기' : '인증번호 받기'}
                        </button>
                    </div>

                    <div className="relative">
                        <input
                            type="text"
                            name="code"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="인증번호 6자리"
                            aria-label="인증번호 6자리"
                            value={code}
                            disabled={!isCodeSent}
                            onChange={(e) => {
                                setCode(e.target.value.replace(/\D/g, ''));
                                if (message) setMessage('');
                            }}
                            className="h-12 w-full rounded-lg border border-gray-300 px-4 pr-16 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand disabled:bg-gray-100"
                        />
                        {isCodeSent && (
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-brand" aria-live="polite">
                                {formatCountdown(remainTime)}
                            </span>
                        )}
                    </div>

                    {notice && <p className="text-xs text-gray-600" role="status">{notice}</p>}
                    {message && <p className="text-xs text-red-500" role="alert">{message}</p>}

                    <button
                        type="submit"
                        disabled={isResetting || isSending}
                        className="mt-2 h-12 w-full rounded-lg bg-brand text-sm font-semibold text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        재설정
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="h-12 w-full rounded-lg border border-gray-300 bg-white text-sm text-gray-800 transition hover:bg-gray-50"
                    >
                        로그인으로 돌아가기
                    </button>
                </form>
            </main>

            {isConfirmOpen && (
                <ConfirmModal
                    title="기존 휴대폰의 등록이 해제됩니다"
                    message="해제 후 로그인하면 회원정보 관리에서 새 휴대폰을 다시 등록할 수 있습니다. 계속하시겠습니까?"
                    cancelLabel="취소"
                    confirmLabel={isResetting ? '재설정 중...' : '재설정'}
                    onCancel={() => { if (!isResetting) setIsConfirmOpen(false); }}
                    onConfirm={reset}
                />
            )}
        </div>
    );
}

export default PasswordlessResetPage;