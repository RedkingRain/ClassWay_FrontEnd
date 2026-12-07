import DOMPurify from 'dompurify';
import { MapPin } from 'lucide-react';
import { formatDuration } from '../../utils/format.js';
import { CONTENT_HTML_CLASS } from '../../utils/contentHtml.js';
import ClassLocationMap from './ClassLocationMap.jsx';

// 강의 소개 탭 (CLASS-001), detail은 상세 API 응답 data
function ClassIntro({ detail }) {
    const { description, classType, address, lectureCount, totalDurationMinutes } = detail;

    const isOnline = classType === 'ONLINE';
    const totalText = formatDuration(totalDurationMinutes).replace('약 ', '');

    // XSS를 막으려고 강사가 쓴 HTML에서 script, onerror 같은 위험한 코드만 지우고 서식은 남김
    const safeHtml = DOMPurify.sanitize(description ?? '');

    // 수강 기기는 온라인 클래스 공통이라 고정 문구
    const onlineInfo = [
        { label: '강의 구성', value: `VOD ${lectureCount}강 · 총 ${totalText}` },
        { label: '수강 기기', value: 'PC · 모바일 · 태블릿' },
    ];

    return (
        <div>
            <h3 className="text-lg font-semibold text-gray-900">이런 걸 배웁니다</h3>
            {safeHtml ? (
                <div
                    className={`mt-3 ${CONTENT_HTML_CLASS}`}
                    // 원본 description을 그대로 넣으면 XSS 위험이 있어서 정화한 HTML만 넣음
                    dangerouslySetInnerHTML={{ __html: safeHtml }}
                />
            ) : (
                <p className="mt-3 text-gray-400">등록된 소개가 없습니다.</p>
            )}

            {isOnline ? (
                <div className="mt-12">
                    <h3 className="text-lg font-semibold text-gray-900">수강 방법</h3>
                    <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {onlineInfo.map((item) => (
                            <div key={item.label} className="rounded-xl border border-gray-200 px-5 py-4">
                                <dt className="text-xs text-gray-500">{item.label}</dt>
                                <dd className="mt-1 font-medium text-gray-900">{item.value}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            ) : (
                <div className="mt-12">
                    <h3 className="text-lg font-semibold text-gray-900">수업 장소</h3>
                    <p className="mt-2 flex items-center gap-1.5 text-gray-700">
                        <MapPin size={16} className="shrink-0 text-gray-500" />
                        {address?.replaceAll('|', ' ')}
                    </p>
                    <ClassLocationMap key={address} address={address} />
                </div>
            )}
        </div>
    );
}

export default ClassIntro;