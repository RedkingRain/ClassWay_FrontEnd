import { useState, useEffect } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext.jsx";
import { API_BASE_URL } from "../../utils/auth.js";
import { isSafeInternalLink } from "../../utils/link.js";
import { getSocialErrorMessage, getSocialReturnUrl, startSocial } from "../../utils/social.js";
import SocialLoginButtons from "../common/SocialLoginButtons.jsx";
import ConfirmModal from "../common/ConfirmModal.jsx";
import PasswordlessLogin from "./PasswordlessLogin.jsx";

function Login() {
    const location = useLocation();
    const [searchParams] = useSearchParams();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    // 소셜 결과 화면이 넘긴 메시지, 또는 소셜 취소, 실패로 돌아온 주소의 안내를 처음 문구로
    const [message, setMessage] = useState(
        () => location.state?.socialMessage || getSocialErrorMessage(searchParams.get("social_error"))
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSocialMoving, setIsSocialMoving] = useState(false);
    const [isNotFoundModalOpen, setIsNotFoundModalOpen] = useState(false);
    const [loginType, setLoginType] = useState("NORMAL");
    const [isPasswordlessOnlyOpen, setIsPasswordlessOnlyOpen] = useState(false);
    const [isPasswordlessLocked, setIsPasswordlessLocked] = useState(false);

    const navigate = useNavigate();
    const { isAuthenticated, loginSuccess } = useAuth();

    // 로그인이 필요한 화면에서 보낸 돌아갈 주소, 남이 만든 링크로 다른 사이트에 가지 않게 우리 사이트 주소만 허용
    const returnUrl = searchParams.get("returnUrl");
    // 소셜 인증에서 돌아오면 주소에 returnUrl이 없어서, 떠나기 전에 저장한 주소를 씀
    const isBackFromSocial = searchParams.has("social_error") || Boolean(location.state?.fromSocial);
    const nextPath = isSafeInternalLink(returnUrl) ? returnUrl : isBackFromSocial ? getSocialReturnUrl() : "/";

    // 팝업이 열려있을 때 ESC 키로 닫기
    useEffect(() => {
        if (!isNotFoundModalOpen) return;

        function handleKeyDown(event) {
            if (event.key === "Escape") {
                setIsNotFoundModalOpen(false);
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isNotFoundModalOpen]);

    // 로그인 성공 및 접속자 회원 정보 조회 성공 시, 돌아갈 주소(없으면 메인)로 이동
    if (isAuthenticated) {
        return <Navigate to={nextPath} replace/>;
    }

    // 1차 입력값 형식 검증
    function validateForm() {
        const trimmedEmail = email.trim();
        if (!trimmedEmail) {
            setMessage("이메일을 입력해 주세요.");
            return false;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedEmail)) {
            setMessage("올바른 이메일 형식을 입력해 주세요.");
            return false;
        }

        if (!password) {
            setMessage("비밀번호를 입력해 주세요.");
            return false;
        }

        return true;
    }

    function changeLoginType(nextType) {
        setLoginType(nextType);
        setPassword("");
        setMessage("");
    }

    // 일반, Passwordless 로그인 성공 응답이 같은 모양이라 같이 씀
    async function finishLogin(loginData) {
        // 토큰 저장 및 /auth/me 사용자 정보 조회
        await loginSuccess(loginData);

        // 뒤로 가기를 눌렀을 때 로그인 화면으로 돌아오지 않게 replace
        navigate(nextPath, { replace: true });
    }

    // 화면이 넘어가기 전에 또 누르면 흐름 쿠키가 새로 만들어져 앞 요청이 실패함
    function handleSocial(provider) {
        setIsSocialMoving(true);
        startSocial(provider, "LOGIN", nextPath);
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setMessage("");

        // 1차 형식 검증
        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);

        try {
            // 로그인 API 호출
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: "POST",
                credentials: "include",         // 서버가 내려주는 리프레시 토큰 쿠키를 브라우저가 저장하려면 필요
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim(), password }),
            });

            // 404 상태: 해당 계정이 존재하지 않는 경우 미가입 안내 팝업 표시
            if (response.status === 404) {
                setIsNotFoundModalOpen(true);
                return;
            }

            // 409 상태: Passwordless 등록 계정, 서버가 비밀번호가 맞을 때만 보내서 등록 여부가 드러나지 않음
            if (response.status === 409) {
                setIsPasswordlessOnlyOpen(true);
                return;
            }

            // API Response Data
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                setMessage(result.message || "이메일 또는 비밀번호가 일치하지 않습니다.");
                return;
            }

            await finishLogin(result.data);

        } catch (error) {
            setMessage(error.message || "로그인 중 오류가 발생했습니다.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="flex min-h-[calc(100vh-200px)] items-center justify-center px-4 py-12">
            <main className="w-full max-w-[400px]">
                {/* 타이틀 */}
                <h1 className="mb-7 text-2xl font-bold tracking-tight text-gray-900">
                    로그인
                </h1>

                {/* 로그인 방식 선택 */}
                <div className="mb-5 flex gap-6" role="radiogroup" aria-label="로그인 방식">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-800">
                        <input
                            type="radio"
                            name="loginType"
                            checked={loginType === "NORMAL"}
                            disabled={isPasswordlessLocked || isSubmitting}
                            onChange={() => changeLoginType("NORMAL")}
                            className="h-4 w-4 accent-brand"
                        />
                        <span className={loginType === "NORMAL" ? "font-semibold" : ""}>일반 로그인</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-800">
                        <input
                            type="radio"
                            name="loginType"
                            checked={loginType === "PASSWORDLESS"}
                            disabled={isPasswordlessLocked || isSubmitting}
                            onChange={() => changeLoginType("PASSWORDLESS")}
                            className="h-4 w-4 accent-brand"
                        />
                        <span className={loginType === "PASSWORDLESS" ? "font-semibold" : ""}>Passwordless</span>
                    </label>
                </div>

                {loginType === "PASSWORDLESS" ? (
                    <PasswordlessLogin
                        email={email}
                        onEmailChange={setEmail}
                        onSuccess={finishLogin}
                        onSwitchToNormal={() => changeLoginType("NORMAL")}
                        onLockChange={setIsPasswordlessLocked}
                    />
                ) : (
                    <form id="login-form" onSubmit={handleSubmit} noValidate className="space-y-3">
                        <div>
                            <input
                                type="email"
                                id="email"
                                name="email"
                                placeholder="이메일"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    if (message) setMessage("");
                                }}
                                className="h-12 w-full rounded-lg border border-gray-300 px-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                            />
                        </div>

                        <div>
                            <input
                                type="password"
                                id="password"
                                name="password"
                                placeholder="비밀번호"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    if (message) setMessage("");
                                }}
                                className="h-12 w-full rounded-lg border border-gray-300 px-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                            />
                        </div>

                        {/* 에러 / 검증 메시지 영역 */}
                        {message && (
                            <div id="login-massage" className="flex items-center gap-1.5 pt-1 text-xs text-red-500">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>{message}</span>
                            </div>
                        )}

                        {/* 로그인 버튼 */}
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="mt-2 flex h-12 w-full items-center justify-center rounded-lg bg-brand text-sm font-semibold text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSubmitting ? "로그인 중..." : "로그인"}
                        </button>
                    </form>
                )}

                {/* 링크 영역 (아이디 찾기 | 비밀번호 찾기 | 회원가입) */}
                <div className="mt-6 flex items-center justify-center gap-4 text-xs text-gray-600">
                    <Link to="/login/find_account?tab=id" className="hover:text-gray-900 hover:underline">
                        아이디 찾기
                    </Link>
                    <span className="text-gray-300">|</span>
                    <Link to="/login/find_account?tab=pass" className="hover:text-gray-900 hover:underline">
                        비밀번호 찾기
                    </Link>
                    <span className="text-gray-300">|</span>
                    <Link to="/signup" className="hover:text-gray-900 hover:underline">
                        회원가입
                    </Link>
                </div>
                <div className="mt-3 text-center text-xs text-gray-600">
                    <Link to="/auth/passwordless/reset" className="hover:text-gray-900 hover:underline">
                        Passwordless 재설정
                    </Link>
                </div>

                {/* 소셜 로그인 구분선 */}

                {/* 소셜 로그인 구분선 */}
                <div className="relative my-7">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-200" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                        <span className="bg-white px-3 text-gray-400">소셜 로그인</span>
                    </div>
                </div>
                {/* 소셜 로그인 버튼 영역 */}
                <SocialLoginButtons onSelect={handleSocial} disabled={isSocialMoving} />
            </main>

            {/* Passwordless 등록 계정 안내 팝업 (409 상태) */}
            {isPasswordlessOnlyOpen && (
                <ConfirmModal
                    title="Passwordless로 로그인해 주세요"
                    message={"이 계정은 Passwordless가 등록되어 있어 \n비밀번호로 로그인할 수 없습니다."}
                    cancelLabel="취소"
                    confirmLabel="Passwordless 로그인"
                    onCancel={() => setIsPasswordlessOnlyOpen(false)}
                    onConfirm={() => {
                        setIsPasswordlessOnlyOpen(false);
                        changeLoginType("PASSWORDLESS");
                    }}
                />
            )}

            {/* 미가입 계정 안내 팝업 (404 상태) */}
            {isNotFoundModalOpen && (
                <div
                    onClick={() => setIsNotFoundModalOpen(false)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="not-found-modal-title"
                        aria-describedby="not-found-modal-desc"
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-sm rounded-2xl bg-white p-7 shadow-xl"
                    >
                        <h2
                            id="not-found-modal-title"
                            className="text-lg font-bold leading-snug text-gray-900"
                        >
                            소셜 계정으로 가입된 정보가 없습니다
                        </h2>
                        <p
                            id="not-found-modal-desc"
                            className="mt-2 text-sm text-gray-500"
                        >
                            무료 가입 후 원활한 서비스 이용 어떠신가요?
                        </p>

                        <div className="mt-6 grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setIsNotFoundModalOpen(false)}
                                className="h-11 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-800 transition hover:bg-gray-50 active:bg-gray-100"
                            >
                                아니요
                            </button>
                            <button
                                type="button"
                                autoFocus
                                onClick={() => {
                                    setIsNotFoundModalOpen(false);
                                    navigate("/signup");
                                }}
                                className="h-11 rounded-lg bg-brand text-sm font-medium text-white transition hover:bg-brand/90 active:bg-brand/95"
                            >
                                가입하기
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Login;
