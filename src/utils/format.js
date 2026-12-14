// 여러 화면에서 같이 쓰는 표시용 함수 모음

// 분 → "약 N시간" (1시간 미만은 "N분")
export function formatDuration(minutes) {
    if (minutes < 60) return `${minutes}분`;
    return `약 ${Math.round(minutes / 60)}시간`;
}

// 시간 표시 "2026-10-19T10:21:00" → "2026.10.19"
export function formatDate(dateText) {
    const date = new Date(dateText);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}.${month}.${day}`;
}

export function formatPhoneNumber(value) {
    const digits = String(value ?? '').replace(/\D/g, '');
    if (digits.length === 11) return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
    if (digits.length === 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
    return value ?? '';
}

// Date 또는 날짜 글자 → "2026-11-14" (날짜 비교용 열쇠)
export function toDateKey(value) {
    const date = new Date(value);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

// "2026-11-14" → "2026.11.14 (토)"
export function formatDateWithDay(dateKey) {
    const [year, month, day] = dateKey.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    return `${dateKey.replaceAll('-', '.')} (${dayNames[date.getDay()]})`;
}

// "2026-11-14T11:00:00" → "11:00"
export function formatTime(value) {
    const date = new Date(value);
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

// 알림 시간 → "방금 전" · "N분 전" · "N시간 전" · "어제" · "10.20"
export function formatRelativeTime(value) {
    const date = new Date(value);
    const diffMinutes = Math.floor((Date.now() - date.getTime()) / (60 * 1000));

    if (diffMinutes < 1) return '방금 전';
    if (diffMinutes < 60) return `${diffMinutes}분 전`;
    if (diffMinutes < 60 * 24) return `${Math.floor(diffMinutes / 60)}시간 전`;
    if (diffMinutes < 60 * 48) return '어제';

    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${month}.${day}`;
}

// 할인율이 0이면 할인가가 들어 있어도 할인 표시를 하지 않음 (카드, 상세 예약 상자에서 같이 사용)
export function isDiscounted({ discountRate, salePrice }) {
    return discountRate > 0 && salePrice !== null;
}

// 파일 크기 2048 → "2KB", 1572864 → "1.5MB" (1MB보다 작으면 KB로, 0KB로 보이지 않게 최소 1KB)
export function formatFileSize(bytes) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))}KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

// 강사가 넣은 주소를 그대로 iframe에 넣지 않고, 허용한 사이트의 ID만 꺼내 embed 주소를 새로 만듦
export function toEmbedUrl(videoUrl) {
    if (!videoUrl) return null;

    let url;
    try {
        url = new URL(videoUrl);
    } catch {
        return null;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

    let youtubeId = null;
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname) && url.pathname === '/watch') {
        youtubeId = url.searchParams.get('v');
    } else if (url.hostname === 'youtu.be') {
        youtubeId = url.pathname.slice(1);
    }
    if (youtubeId !== null) {
        return /^[A-Za-z0-9_-]{11}$/.test(youtubeId) ? `https://www.youtube.com/embed/${youtubeId}` : null;
    }

    if (['vimeo.com', 'www.vimeo.com'].includes(url.hostname)) {
        // 일부 공개 영상은 /ID/해시 또는 ?h=해시로 오고, 해시를 빼면 Vimeo가 재생을 막음
        const match = url.pathname.match(/^\/(\d+)(?:\/([A-Za-z0-9]+))?$/);
        if (!match) return null;
        const queryHash = url.searchParams.get('h');
        if (queryHash !== null && !/^[A-Za-z0-9]+$/.test(queryHash)) return null;
        const hash = match[2] ?? queryHash;
        const embed = new URL(`https://player.vimeo.com/video/${match[1]}`);
        if (hash) embed.searchParams.set('h', hash);
        return embed.toString();
    }

    return null;
}

// 남은 초 -> "02:59" (0보다 작으면 00:00)
export function formatCountdown(seconds) {
    const safeSeconds = Math.max(seconds, 0);
    const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, '0');
    const rest = String(safeSeconds % 60).padStart(2, '0');
    return `${minutes}:${rest}`;
}

