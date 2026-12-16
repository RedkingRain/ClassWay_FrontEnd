import { isExternalLink } from './link.js';

// 강사가 쓴 HTML 태그에는 className을 붙일 수 없어서 바깥에서 안쪽 태그 모양을 정함 (클래스 소개, 강의, 게시물 본문 공통)
export const CONTENT_HTML_CLASS = `leading-relaxed text-gray-700
    [&_p]:mb-3
    [&_strong]:font-bold [&_strong]:text-gray-900
    [&_em]:italic
    [&_h2]:mb-2 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-gray-900
    [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:font-semibold [&_h3]:text-gray-900
    [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5
    [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5
    [&_li]:mb-1
    [&_a]:text-brand [&_a]:underline
    [&_blockquote]:border-l-4 [&_blockquote]:border-gray-200 [&_blockquote]:pl-4 [&_blockquote]:text-gray-500
    [&_img]:my-4 [&_img]:w-full [&_img]:rounded-xl`;

// 서버가 저장할 때 target 속성을 지워서, 본문 링크를 누르면 보던 화면을 떠나지 않게 새 탭으로 엶
export function openContentLinkInNewTab(event) {
    const link = event.target.closest('a');
    if (!link) return;
    event.preventDefault();
    if (!isExternalLink(link.href)) return;
    window.open(link.href, '_blank', 'noopener,noreferrer');
}