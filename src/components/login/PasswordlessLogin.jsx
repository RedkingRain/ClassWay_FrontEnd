import { useState, useEffect, useRef } from "react";
import { AlertCircle, Clock } from "lucide-react";
import { API_BASE_URL } from "../../utils/auth.js";
import { formatCountdown } from "../../utils/format.js";
import ConfirmModal from "../common/ConfirmModal.jsx";

const RESULT_TEXT = {
    EXPIRED: { title: "시간 초과", description: "인증 시간이 지났습니다.", color: "text-gray-700" },
    CANCELED: { title: "인증 거부", description: "휴대폰 앱에서 로그인을 거부했습니다.", color: "text-red-600" },
    FAILED: { title: "인증 실패", description: "인증 서버 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.", color: "text-red-600" },
    STOPPED: { title: "인증 중단", description: "인증을 계속할 수 없습니다. 다시 시도해 주세요.", color: "text-red-600" },
};

const CANCEL_FAILED_TEXT = "취소를 확인하지 못했습니다. 휴대폰 앱에 승인 요청이 남아 있으면 거부해 주세요.";

function PasswordlessLogin({ email, onEmailChange, onSuccess, onSwitchToNormal, onLockChange }) {
    // IDLE, WAITING, APPROVED, EXPIRED, CANCELED, FAILED, STOPPED
    const [status, setStatus] = useState("IDLE");
    const [servicePassword, setServicePassword] = useState("");
    const [totalTime, setTotalTime] = useState(0);
    const [endTime, setEndTime] = useState(0);
    const [now, setNow] = useState(0);
    const [message, setMessage] = useState("");
    const [isStarting, setIsStarting] = useState(false);
    const [isChecking, setIsChecking] = useState(false);
    const [isCanceling, setIsCanceling] = useState(false);
    const [isNotRegisteredOpen, setIsNotRegisteredOpen] = useState(false);

    const isWaiting = status === "WAITING";
    const remainTime = Math.max(Math.ceil((endTime - now) / 1000), 0);
    // 보낸 결과 확인, 취소 응답이 늦게 오면 쿠키를 바꿀 수 있어서 끝날 때까지 새 요청을 막음
    const isBusy = isStarting || isChecking || isCanceling;
    const isLocked = isWaiting || isBusy;
    const isOnScreenRef = useRef(true);

    useEffect(() => {
        isOnScreenRef.current = true;
        return () => {
            isOnScreenRef.current = false;
        };
    }, []);

    useEffect(() => {
        onLockChange(isLocked);
    }, [isLocked, onLockChange]);

    useEffect(() => {
        if (!isWaiting) return;

        const timer = setInterval(() => {
            const current = Date.now();
            setNow(current);
            if (current >= endTime) setStatus("EXPIRED");
        }, 1000);
        return () => clearInterval(timer);
    }, [isWaiting, endTime]);

    // 응답이 온 뒤에 다음 요청을 예약해서 서버가 느려도 요청이 겹치지 않게
    useEffect(() => {
        if (!isWaiting) return;

        let isStopped = false;
        let timer;

        async function checkResult() {
            setIsChecking(true);
            try {
                const response = await fetch(`${API_BASE_URL}/auth/passwordless/result`, {
                    method: "POST",
                    credentials: "include", // 결과 확인용 값이 HttpOnly 쿠키에 있음
                });
                const result = await response.json().catch(() => ({}));

                if (response.ok && result.success && result.data?.status === "APPROVED") {
                    if (!isOnScreenRef.current) return;
                    setStatus("APPROVED");
                    onSuccess(result.data.login).catch(() => setStatus("FAILED"));
                    return;
                }
                if (isStopped) return;

                if (response.status === 401) {
                    setStatus(Date.now() >= endTime ? "EXPIRED" : "STOPPED");
                    return;
                }
                if (!response.ok || !result.success) {
                    setStatus("FAILED");
                    return;
                }

                const nextStatus = result.data.status;
                if (nextStatus === "WAITING") {
                    timer = setTimeout(checkResult, 2000);
                    return;
                }
                setStatus(nextStatus);
            } catch {
                if (!isStopped) setStatus("FAILED");
            } finally {
                setIsChecking(false);
            }
        }

        timer = setTimeout(checkResult, 2000);
        return () => {
            isStopped = true;
            clearTimeout(timer);
        };
    }, [isWaiting, endTime, onSuccess]);

    async function startLogin() {
        setMessage("");

        const trimmedEmail = email.trim();
        if (!trimmedEmail) {
            setMessage("이메일을 입력해 주세요.");
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setMessage("올바른 이메일 형식을 입력해 주세요.");
            return;
        }

        setIsStarting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/auth/passwordless/login`, {
                method: "POST",
                credentials: "include", // 서버가 주는 결과 확인용 쿠키를 저장
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: trimmedEmail }),
            });

            // 미가입과 미등록이 같은 404라서 가입 여부는 드러나지 않음
            if (response.status === 404) {
                setIsNotRegisteredOpen(true);
                return;
            }

            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                setMessage(result.message || "Passwordless 로그인을 시작하지 못했습니다.");
                return;
            }

            const startedAt = Date.now();
            setServicePassword(result.data.servicePassword);
            setTotalTime(result.data.term);
            setNow(startedAt);
            setEndTime(startedAt + result.data.term * 1000);
            setStatus("WAITING");
        } catch {
            setMessage("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
        } finally {
            setIsStarting(false);
        }
    }

    function handleSubmit(event) {
        event.preventDefault();
        if (isLocked || status === "APPROVED") return;
        startLogin();
    }

    async function cancelLogin() {
        setStatus("IDLE");
        setIsCanceling(true);
        try {
            const response = await fetch(`${API_BASE_URL}/auth/passwordless/cancel`, {
                method: "POST",
                credentials: "include",
            });
            if (!response.ok) setMessage(CANCEL_FAILED_TEXT);
        } catch {
            setMessage(CANCEL_FAILED_TEXT);
        } finally {
            setIsCanceling(false);
        }
    }

    const resultText = RESULT_TEXT[status];
    const barPercent = totalTime > 0 ? (remainTime / totalTime) * 100 : 0;

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
            <input
                type="email"
                id="passwordless-email"
                name="email"
                placeholder="이메일"
                value={email}
                disabled={isStarting || isWaiting || status === "APPROVED"}
                onChange={(e) => {
                    onEmailChange(e.target.value);
                    if (message) setMessage("");
                }}
                className="h-12 w-full rounded-lg border border-gray-300 px-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand disabled:bg-gray-200 disabled:text-gray-600"
            />

            {isWaiting && (
                <div>
                    <div className="flex h-12 items-center justify-center rounded-lg bg-brand text-2xl font-semibold tracking-[0.2em] text-white">
                        {servicePassword}
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-200">
                        <div
                            className="h-full bg-brand transition-[width] duration-1000 ease-linear"
                            style={{ width: `${barPercent}%` }}
                        />
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-600" aria-live="polite">
                        <Clock className="h-4 w-4" aria-hidden="true" />
                        남은 시간 <span className="font-semibold text-brand">{formatCountdown(remainTime)}</span>
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-gray-600">
                        Passwordless X1280 앱에 표시된 번호가 위 번호와 같은지 확인해주세요.
                    </p>
                    <button
                        type="button"
                        onClick={cancelLogin}
                        className="mt-4 h-12 w-full rounded-lg border border-gray-300 bg-white text-sm text-gray-800 transition hover:bg-gray-50"
                    >
                        취소
                    </button>
                </div>
            )}

            {status === "APPROVED" && (
                <div className="border-y border-gray-200 py-4" role="status">
                    <p className="text-sm font-semibold text-point">인증 완료</p>
                    <p className="mt-1 text-xs text-gray-600">메인 화면으로 이동합니다.</p>
                </div>
            )}

            {resultText && (
                <div className="flex items-center justify-between gap-3 border-y border-gray-200 py-4" role="alert">
                    <div>
                        <p className={`text-sm font-semibold ${resultText.color}`}>{resultText.title}</p>
                        <p className="mt-1 text-xs text-gray-600">{resultText.description}</p>
                    </div>
                    <button
                        type="button"
                        onClick={startLogin}
                        disabled={isBusy}
                        className="h-9 shrink-0 rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-800 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                        다시 요청
                    </button>
                </div>
            )}

            {message && (
                <div className="flex items-center gap-1.5 pt-1 text-xs text-red-500">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{message}</span>
                </div>
            )}

            {status === "IDLE" && (
                <button
                    type="submit"
                    disabled={isBusy}
                    className="mt-2 flex h-12 w-full items-center justify-center rounded-lg bg-brand text-sm font-semibold text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isStarting ? "요청 중..." : isBusy ? "정리 중..." : "Passwordless 로그인"}
                </button>
            )}

            {isNotRegisteredOpen && (
                <ConfirmModal
                    title="Passwordless 등록이 필요합니다"
                    message={"Passwordless는 로그인 후 마이페이지 > 회원정보 관리에서 등록할 수 있습니다.\n일반 로그인으로 전환하시겠습니까?"}
                    cancelLabel="닫기"
                    confirmLabel="일반 로그인"
                    onCancel={() => setIsNotRegisteredOpen(false)}
                    onConfirm={() => {
                        setIsNotRegisteredOpen(false);
                        onSwitchToNormal();
                    }}
                />
            )}
        </form>
    );
}

export default PasswordlessLogin;