import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import MyPageSidebar from './MyPageSidebar.jsx';

// 마이페이지 공통 틀 (로그인 가드 + 좌측 사이드바 + 우측 본문 Outlet)
function MyPageLayout({ figmaWidth = false }) {
    const { user, isAuthenticated, isLoading } = useAuth();

    // 인증 확인이 끝난 뒤 비로그인 상태일 때만 로그인 안내 화면 표시
    if (!isLoading && !isAuthenticated) {
        return (
            <div className="mx-auto max-w-6xl px-4 py-20 text-center">
                <p className="text-sm text-gray-700">로그인 후 이용 가능한 서비스입니다.</p>
                <Link
                    to="/login"
                    className="mt-4 inline-block rounded-lg bg-brand px-6 py-2.5 text-sm font-medium text-white hover:bg-brand/90"
                >
                    로그인
                </Link>
            </div>
        );
    }

    // 인증 복구 중(isLoading)에도 좌측 사이드바와 페이지 정적 UI가 즉시 보이도록 렌더링
    return (
        <div className={`mx-auto flex flex-col gap-8 py-10 md:flex-row ${figmaWidth ? 'max-w-[1200px] px-6 md:gap-10' : 'max-w-6xl px-4 md:gap-12'}`}>
            <MyPageSidebar userName={user?.name} role={user?.role} wide={figmaWidth} />
            <main className="min-w-0 flex-1">
                <Outlet />
            </main>
        </div>
    );
}

export default MyPageLayout;
