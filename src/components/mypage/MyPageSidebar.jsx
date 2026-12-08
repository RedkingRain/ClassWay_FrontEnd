import { NavLink } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const MY_PAGE_MENUS = [
    { label: '예약 · 수강 내역', to: '/my/classes' },
    { label: '회원정보 관리', to: '/auth/account' },
    { label: '결제 내역', to: '/my/orders' },
    { label: '찜 · 후기 · 문의', to: '/my/posts/likes' },
    { label: '알림 설정', to: '/my/alarm' },
    { label: '쿠폰 · 포인트', to: '/my/coupons' },
];

// 마이페이지 좌측 프로필 및 메뉴 사이드바
function MyPageSidebar({ userName, role, wide = false }) {
    const roleLabel = role === 'TUTOR' ? '강사' : '수강생';

    return (
        <aside className={`${wide ? 'md:w-[220px]' : 'md:w-48'} md:shrink-0`}>
            <div className="flex items-center gap-3 pb-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-200 text-sm font-semibold text-gray-600">
                    {userName?.slice(0, 1) || 'M'}
                </div>
                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">
                        {userName ? `${userName} 님` : '회원 님'}
                    </p>
                    <p className="text-xs text-gray-500">{roleLabel}</p>
                </div>
            </div>

            <nav aria-label="마이페이지 메뉴" className="border-t border-gray-200 pt-4">
                <ul className="space-y-1 text-sm">
                    {MY_PAGE_MENUS.map((menu) => (
                        <li key={menu.to}>
                            <NavLink
                                to={menu.to}
                                className={({ isActive }) =>
                                    `flex items-center justify-between px-3 py-2 ${
                                        isActive
                                            ? 'font-semibold text-gray-900'
                                            : 'text-gray-500 hover:text-brand'
                                    }`
                                }
                            >
                                {({ isActive }) => (
                                    <>
                                        {menu.label}
                                        {isActive && <ChevronRight size={16} aria-hidden="true" />}
                                    </>
                                )}
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </nav>
        </aside>
    );
}

export default MyPageSidebar;
