import { authFetch } from './auth.js';

const FAIL_NOTICE = { title: '삭제하지 못했습니다.', message: '잠시 후 다시 시도해 주세요.', isDone: false };

// 강의, 게시물 삭제가 응답 처리와 안내 문구까지 같아서 한 곳에 모음, 결과 안내창(AlertModal)에 넣을 값을 돌려줌
export async function requestStudyDelete(url) {
    try {
        const response = await authFetch(url, { method: 'DELETE' });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
            return { ...FAIL_NOTICE, message: result.message || FAIL_NOTICE.message };
        }
        return { title: '삭제 완료 되었습니다.', message: '', isDone: true };
    } catch {
        return FAIL_NOTICE;
    }
}