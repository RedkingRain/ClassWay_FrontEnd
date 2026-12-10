import { useEffect, useRef, useState } from 'react';
import { Navigation } from 'lucide-react';

// DB에 좌표가 없어서 주소를 좌표로 바꿔 마커를 찍음
export default function ClassLocationMap({ address }) {
    const mapRef = useRef(null);
    // 좌표를 찾아야 길찾기 주소를 만들 수 있어서 상태로 기억
    const [routeUrl, setRouteUrl] = useState('');

    // 주소에 '|' 구분자가 있으면 앞부분(메인 주소)만 추출하여 지도에 표시
    const mainAddress = address ? String(address).split('|')[0].trim() : '';

    // 카카오 지도는 React 태그가 아니라 div 안에 직접 그려 넣는 방식이라 화면이 그려진 뒤 실행
    useEffect(() => {
        const kakao = window.kakao;
        // SDK가 도메인 거절 등으로 덜 불러와지면 maps가 없어서 지도만 건너뜀
        if (!kakao?.maps || !mainAddress) {
            return;
        }

        // 검색 중에 탭을 옮기거나 다른 클래스로 가면 지도 상자가 사라지므로, 늦게 온 응답은 버림
        let ignore = false;

        kakao.maps.load(() => {
            const geocoder = new kakao.maps.services.Geocoder();
            geocoder.addressSearch(mainAddress, (result, status) => {
                if (ignore || status !== kakao.maps.services.Status.OK) {
                    return;
                }
                const lat = result[0].y;
                const lng = result[0].x;
                const position = new kakao.maps.LatLng(lat, lng);
                // 페이지를 휠로 내리다가 지도가 확대되지 않게 휠 확대는 막고 버튼으로만 확대
                const map = new kakao.maps.Map(mapRef.current, { center: position, level: 1, scrollwheel: false });
                new kakao.maps.Marker({ map, position });
                map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.RIGHT);

                setRouteUrl(`https://map.kakao.com/link/to/수업 장소,${lat},${lng}`);
            });
        });
        return () => {
            ignore = true;
        };
    }, [mainAddress]);

    return (
        <div>
            {/* 지도를 못 그리면 회색 상자로 남음 */}
            <div ref={mapRef} className="mt-4 aspect-[16/7] w-full rounded-xl bg-gray-100" />
            {routeUrl && (
                <a
                    href={routeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                    <Navigation size={16} />
                    카카오맵에서 길찾기
                </a>
            )}
        </div>
    );
}