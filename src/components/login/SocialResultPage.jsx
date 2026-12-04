import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { API_BASE_URL } from '../../utils/auth.js';
import { SOCIAL_EXPIRED_MESSAGE, fetchSocialFlow, getSocialReturnUrl } from '../../utils/social.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import SocialSignupForm from './SocialSignupForm.jsx';

// 401은 흐름 쿠키 만료라 서버 문구 대신 다시 시도 안내
function getFailMessage(response, result) {
    if (response.status === 401) return SOCIAL_EXPIRED_MESSAGE;
    return result.message || '소셜 로그인에 실패했습니다.';
}

function SocialResultPage() {
    const navigate = useNavigate();
    const { isAuthenticated, isLoading, loginSuccess } = useAuth();
    const [flow, setFlow] = useState(null);
    const [showForm, setShowForm] = useState(false);

    useEffect(() => {
        // 새로고침 직후에는 기존 로그인 복구가 끝나야 로그인 여부를 알 수 있음
        if (isLoading || isAuthenticated) return;

        let ignore = false;

        // 서버 메시지는 주소에 싣지 않고 화면 상태로 넘김
        function goLogin(message) {
            navigate('/login', { replace: true, state: { socialMessage: message, fromSocial: true } });
        }

        async function checkFlow() {
            try {
                const { response, result } = await fetchSocialFlow();
                if (ignore) return;

                if (!response.ok || !result.success) {
                    goLogin(getFailMessage(response, result));
                    return;
                }

                if (result.data.status === 'MEMBER') {
                    const loginResponse = await fetch(`${API_BASE_URL}/auth/social/login`, {
                        method: 'POST',
                        credentials: 'include',
                    });
                    const loginResult = await loginResponse.json().catch(() => ({}));
                    if (!loginResponse.ok || !loginResult.success) {
                        // 기다리는 사이 다른 화면으로 갔으면 로그인 화면으로 다시 끌고 오지 않음
                        if (!ignore) goLogin(getFailMessage(loginResponse, loginResult));
                        return;
                    }
                    // 로그인되면 아래 isAuthenticated 검사가 원래 화면(없으면 메인)으로 보냄
                    await loginSuccess(loginResult.data);
                    return;
                }

                setFlow(result.data);
                setShowForm(result.data.from !== 'LOGIN');
            } catch {
                if (!ignore) goLogin('소셜 로그인 중 오류가 발생했습니다.');
            }
        }

        checkFlow();
        return () => {
            ignore = true;
        };
    }, [isLoading, isAuthenticated, navigate, loginSuccess]);

    if (isAuthenticated) {
        return <Navigate to={getSocialReturnUrl()} replace />;
    }

    if (!flow) {
        return <p className="py-32 text-center text-sm text-gray-500">소셜 로그인 확인 중...</p>;
    }

    if (!showForm) {
        return (
            <ConfirmModal
                title="소셜 계정으로 가입된 정보가 없습니다"
                message="이 계정으로 회원가입하시겠습니까?"
                cancelLabel="아니요"
                confirmLabel="가입하기"
                onCancel={() => navigate('/login', { replace: true, state: { fromSocial: true } })}
                onConfirm={() => setShowForm(true)}
            />
        );
    }

    return <SocialSignupForm flow={flow} />;
}

export default SocialResultPage;