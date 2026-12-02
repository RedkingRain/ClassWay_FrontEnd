export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// 리프레시 토큰은 HttpOnly 쿠키라 JS가 못 읽음 → 새로고침 때 복구할지 알기 위한 표시만 저장 (토큰 아님)
const LOGIN_MARK_KEY = 'classway_logged_in';

// 예전 버전이 localStorage에 남긴 리프레시 토큰 정리
localStorage.removeItem('classway_refresh_token');

// accessToken은 브라우저 스토리지에 저장하지 않고 JS 메모리에만 보관
let accessToken = null;
let refreshPromise = null;
let onAuthExpiredHandler = null;

export function registerAuthExpiredHandler(handler) {
    onAuthExpiredHandler = handler;
}

export function getAccessToken() {
    return accessToken;
}

export function hasLoginMark() {
    return localStorage.getItem(LOGIN_MARK_KEY) === '1';
}

// 로그인 응답({ accessToken }) 저장, 리프레시 토큰은 서버가 쿠키로 넣어 줌
export function saveTokens({ accessToken: newAccessToken }) {
    accessToken = newAccessToken || null;
    localStorage.setItem(LOGIN_MARK_KEY, '1');
}

export function clearAuth() {
    accessToken = null;
    localStorage.removeItem(LOGIN_MARK_KEY);
}

async function requestNewAccessToken() {
    // 쿠키는 credentials: 'include'가 있어야 다른 포트(8080)로 함께 보내짐
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success || !result.data?.accessToken) {
        throw new Error(result.message || '토큰 재발급에 실패했습니다.');
    }

    accessToken = result.data.accessToken;
    return accessToken;
}

// 동시 401 또는 초기 복구 시 /auth/refresh가 1번만 실행되도록 보장
export async function refreshAccessTokenOnce() {
    if (!refreshPromise) {
        refreshPromise = requestNewAccessToken().finally(() => {
            refreshPromise = null;
        });
    }
    return refreshPromise;
}

/**
 * 인증이 필요한 API 요청용 fetch 래퍼 (Response 그대로 반환)
 * @param {string} url
 * @param {RequestInit & { silentAuthError?: boolean, _retry?: boolean }} options
 */
export async function authFetch(url, options = {}) {
    const { silentAuthError = false, _retry = false, headers = {}, ...restOptions } = options;
    const targetUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;

    const requestHeaders = { ...headers };
    // FormData 전송 시 브라우저가 multipart boundary를 자동 설정하도록 Content-Type을 지정하지 않음
    if (!(restOptions.body instanceof FormData) && !requestHeaders['Content-Type']) {
        requestHeaders['Content-Type'] = 'application/json';
    }

    if (accessToken) {
        requestHeaders.Authorization = `Bearer ${accessToken}`;
    }

    const response = await fetch(targetUrl, {
        ...restOptions,
        headers: requestHeaders,
    });

    if (response.status === 401 && !_retry && (accessToken || hasLoginMark())) {
        try {
            await refreshAccessTokenOnce();
            return authFetch(url, { ...options, _retry: true });
        } catch (error) {
            clearAuth();
            if (!silentAuthError && onAuthExpiredHandler) {
                onAuthExpiredHandler();
            }
            throw error;
        }
    }

    return response;
}
