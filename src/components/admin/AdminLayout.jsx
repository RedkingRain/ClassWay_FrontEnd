import { useEffect, useRef } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminSidebar from './AdminSidebar.jsx';

// 관리자 페이지 공통 레이아웃 (권한 확인 + 왼쪽 사이드바 + 본문 Outlet)
function AdminLayout() {
    const navigate = useNavigate();
    const { user, isLoading: isAuthLoading } = useAuth();
    const isAdmin = user?.role === 'ADMIN';

    // 새로고침 직후 로그인 복원(isAuthLoading)이 끝난 뒤에 관리자 여부 판단
    // 개발 모드(StrictMode)에서 alert가 두 번 뜨지 않게 한 번만 안내
    const hasWarnedRef = useRef(false);
    useEffect(() => {
        if (isAuthLoading || isAdmin || hasWarnedRef.current) return;
        hasWarnedRef.current = true;
        alert('관리자만 접근할 수 있는 페이지입니다.');
        navigate('/', { replace: true });
    }, [isAuthLoading, isAdmin, navigate]);

    if (isAuthLoading) {
        return (
            <main className="mx-auto max-w-6xl px-4 py-32 text-center text-gray-400">
                불러오는 중...
            </main>
        );
    }

    if (!isAdmin) {
        return null;
    }

    return (
        <main className="mx-auto flex max-w-6xl gap-12 px-4 py-10">
            <AdminSidebar adminName={user.name} />
            <Outlet />
        </main>
    );
}

export default AdminLayout;
