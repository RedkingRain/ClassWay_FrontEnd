import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Copy } from 'lucide-react';
import { authFetch } from '../../utils/auth.js';
import { formatCountdown } from '../../utils/format.js';
import { useAuth } from '../../contexts/AuthContext.jsx';

const STEPS = [
    { title: '로그인 확인 완료', description: '지금 로그인한 계정으로 등록합니다. (일반, 소셜 가입자 모두 가능)' },
    { title: 'Passwordless X1280 앱 설치', description: '앱스토어 또는 구글 플레이에서 앱을 설치합니다. 이미 있으면 건너뜁니다.' },
    { title: 'QR 코드 스캔', description: '앱 오른쪽 위 [+]를 누르고 카메라로 QR 코드를 스캔합니다.' },
];

// basePath: 마이페이지와 관리자가 같은 화면을 쓰고 돌아갈 주소만 다름
function PasswordlessRegisterPage({ basePath }) {
    const navigate = useNavigate();
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const [registerInfo, setRegisterInfo] = useState(null);
    const [remainTime, setRemainTime] = useState(0);
    const [loadError, setLoadError] = useState('');
    const [qrKey, setQrKey] = useState(0);
    const [isDone, setIsDone] = useState(false);
    const [copyMessage, setCopyMessage] = useState('');
    const [copiedLabel, setCopiedLabel] = useState('');

    const isExpired = registerInfo !== null && remainTime <= 0;
    const isChecking = registerInfo !== null && !isExpired && !isDone;

    // qrKey가 바뀌면 QR을 새로 발급 ([QR 새로고침])
    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;
        let ignore = false;

        authFetch('/user/passwordless/register', { method: 'POST' }).then(async (response) => {
            const result = await response.json().catch(() => ({}));
            if (ignore) return;
            // 이미 등록된 계정은 등록 여부 화면으로
            if (response.status === 409) {
                navigate(basePath, { replace: true });
                return;
            }
            if (!response.ok || !result.success || !result.data) throw new Error(result.message || 'QR 코드를 불러오지 못했습니다.');
            setRegisterInfo(result.data);
            setRemainTime(result.data.terms);
        }).catch((error) => {
            if (!ignore) setLoadError(error instanceof TypeError ? '서버에 연결할 수 없습니다.' : error.message);
        });

        return () => { ignore = true; };
    }, [isAuthLoading, isAuthenticated, qrKey, basePath, navigate]);

    useEffect(() => {
        if (!isChecking) return;
        const timer = setInterval(() => {
            setRemainTime((prev) => prev - 1);
        }, 1000);
        return () => clearInterval(timer);
    }, [isChecking]);

    // 응답이 온 뒤에 다음 요청을 예약해서 서버가 느려도 요청이 겹치지 않게
    useEffect(() => {
        if (!isChecking) return;
        let isStopped = false;
        let timer;

        async function checkRegister() {
            try {
                const response = await authFetch('/user/passwordless/register/check', { method: 'POST' });
                const result = await response.json().catch(() => ({}));
                if (isStopped) return;
                if (response.ok && result.success && result.data?.enabled) {
                    setIsDone(true);
                    return;
                }
            } catch {
                // 잠깐 끊긴 것일 수 있어서 QR 시간이 끝날 때까지 계속 확인
            }
            if (!isStopped) timer = setTimeout(checkRegister, 2000);
        }

        timer = setTimeout(checkRegister, 2000);
        return () => {
            isStopped = true;
            clearTimeout(timer);
        };
    }, [isChecking]);

    function refreshQr() {
        setRegisterInfo(null);
        setLoadError('');
        setCopyMessage('');
        setQrKey((key) => key + 1);
    }

    async function copyValue(label, value) {
        setCopiedLabel(label);
        try {
            await navigator.clipboard.writeText(value);
            setCopyMessage('복사되었습니다.');
        } catch {
            setCopyMessage('복사하지 못했습니다. 직접 선택해서 복사해 주세요.');
        }
    }

    // 서버가 data: 머리글을 붙여 줄 수도 있어서 둘 다 받음
    const qrSrc = registerInfo?.qr?.startsWith('data:') ? registerInfo.qr : `data:image/png;base64,${registerInfo?.qr}`;

    return (
        <section className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold text-gray-900">Passwordless 등록</h1>
            <p className="mt-6 max-w-[480px] text-sm leading-relaxed text-gray-600">
                휴대폰의 Passwordless X1280 앱으로 아래 QR 코드를 스캔하면 등록됩니다.
            </p>

            <div className="max-w-[480px]">
                <ol className="mt-6 divide-y divide-gray-200 border-y border-gray-200">
                    {STEPS.map((step, index) => (
                        <li key={step.title} className="flex gap-3 py-4">
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${index === 0 ? 'bg-brand text-white' : 'bg-brand-soft text-brand'}`}>
                                {index + 1}
                            </span>
                            <div>
                                <p className="text-sm font-semibold text-gray-900">{step.title}</p>
                                <p className="mt-1 text-xs text-gray-600">{step.description}</p>
                            </div>
                        </li>
                    ))}
                </ol>

                <div className="mt-6 flex flex-col items-center rounded-[14px] bg-gray-100 px-6 py-7">
                    {loadError ? (
                        <p className="text-sm text-red-600" role="alert">{loadError}</p>
                    ) : registerInfo ? (
                        <div className="relative rounded-lg border border-gray-200 bg-white p-3">
                            <img src={qrSrc} alt="Passwordless 등록 QR 코드" className={`h-40 w-40 ${isExpired ? 'opacity-20' : ''}`} />
                            {isExpired && (
                                <p className="absolute inset-0 flex items-center justify-center text-center text-sm font-semibold text-gray-900">
                                    QR이 만료되었습니다
                                </p>
                            )}
                        </div>
                    ) : (
                        <div className="h-[186px] w-[186px] animate-pulse rounded-lg bg-white" aria-label="QR 코드 불러오는 중" />
                    )}

                    {registerInfo && (
                        <p className="mt-3 text-sm text-gray-600" aria-live="polite">
                            QR 유효 시간 <span className="font-semibold text-brand">{formatCountdown(remainTime)}</span>
                        </p>
                    )}
                    <button
                        type="button"
                        onClick={refreshQr}
                        disabled={!registerInfo && !loadError}
                        className="mt-3 h-9 rounded-lg border border-gray-300 bg-white px-6 text-sm text-gray-800 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                        QR 새로고침
                    </button>
                </div>

                {registerInfo && (
                    <div className="mt-6 space-y-4 text-sm">
                        <p className="text-xs text-gray-600">QR 스캔이 안 되면 앱에서 아래 값을 직접 입력합니다.</p>
                        {[
                            { label: '서버 URL', value: registerInfo.serverUrl },
                            { label: '등록 코드', value: registerInfo.registerKey },
                        ].map((item) => (
                            <div key={item.label}>
                                <p className="font-semibold text-gray-900">{item.label}</p>
                                <div className="mt-2 flex gap-2">
                                    <input
                                        value={item.value || ''}
                                        readOnly
                                        aria-label={item.label}
                                        className="h-11 min-w-0 flex-1 rounded-lg bg-gray-200 px-4 text-sm text-gray-800"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => copyValue(item.label, item.value)}
                                        aria-label={`${item.label} 복사`}
                                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-gray-300 bg-white hover:bg-gray-50"
                                    >
                                        <Copy className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </div>
                                {copiedLabel === item.label && copyMessage && (
                                    <p className="mt-1.5 text-xs text-brand" role="status">{copyMessage}</p>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                <button
                    type="button"
                    onClick={() => navigate(basePath)}
                    className="mt-8 h-12 w-full rounded-lg border border-gray-300 bg-white text-sm text-gray-800 transition hover:bg-gray-50"
                >
                    취소하고 돌아가기
                </button>
            </div>

            {isDone && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="passwordless-done-title"
                        className="w-full max-w-sm rounded-2xl bg-white p-7 shadow-xl"
                    >
                        <CheckCircle2 className="h-10 w-10 text-point" aria-hidden="true" />
                        <h2 id="passwordless-done-title" className="mt-4 text-lg font-semibold text-gray-900">
                            Passwordless 등록이 완료되었습니다
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-gray-600">
                            다음 로그인부터 passwordless로만 로그인 하실 수 있습니다. 이메일·비밀번호 로그인은 사용할 수 없습니다.
                        </p>
                        <button
                            type="button"
                            autoFocus
                            onClick={() => navigate(basePath, { replace: true })}
                            className="mt-6 h-12 w-full rounded-lg bg-brand text-sm font-medium text-white transition hover:bg-brand/90"
                        >
                            확인
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}

export default PasswordlessRegisterPage;