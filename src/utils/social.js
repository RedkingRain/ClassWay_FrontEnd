import { API_BASE_URL } from './auth.js';
import { isSafeInternalLink } from './link.js';

export const SOCIAL_EXPIRED_MESSAGE = '소셜 인증 시간이 지났습니다. 다시 시도해 주세요.';

const SOCIAL_ERROR_MESSAGES = {
    invalid: '잘못된 소셜 로그인 요청입니다. 다시 시도해 주세요.',
    cancel: '소셜 로그인을 취소했습니다.',
    fail: '소셜 로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.',
};

// 정해 둔 값만 문구로 바꿈, 주소에 넣은 아무 글자나 화면에 나오지 않게
export function getSocialErrorMessage(code) {
    return Object.hasOwn(SOCIAL_ERROR_MESSAGES, code) ? SOCIAL_ERROR_MESSAGES[code] : '';
}

// 다른 사이트를 거쳐 돌아오면 주소의 returnUrl이 사라져서, 이 탭 안에만 잠깐 기억
const RETURN_URL_KEY = 'classway_social_return_url';

// fetch로는 카카오 같은 다른 사이트 화면으로 갈 수 없어서 주소창 자체를 바꿈
export function startSocial(provider, from, returnUrl) {
    // 시작할 때마다 덮어쓰거나 지워서, 앞선 시도의 주소가 남지 않게
    if (isSafeInternalLink(returnUrl)) {
        sessionStorage.setItem(RETURN_URL_KEY, returnUrl);
    } else {
        sessionStorage.removeItem(RETURN_URL_KEY);
    }
    window.location.href = `${API_BASE_URL}/auth/social/${provider}/start?from=${from}`;
}

// 저장된 값도 남이 바꿀 수 있어서 꺼낼 때 다시 검사, 없으면 메인
export function getSocialReturnUrl() {
    const returnUrl = sessionStorage.getItem(RETURN_URL_KEY);
    return isSafeInternalLink(returnUrl) ? returnUrl : '/';
}

// 흐름 쿠키(HttpOnly)는 credentials: 'include'가 있어야 8080으로 같이 감
export async function fetchSocialFlow() {
    const response = await fetch(`${API_BASE_URL}/auth/social/flow`, { credentials: 'include' });
    const result = await response.json().catch(() => ({}));
    return { response, result };
}