import { NavLink, Outlet } from 'react-router-dom';

const POST_TABS = [
    { label: '찜 목록', path: '/my/posts/likes', enabled: false },
    { label: '후기', path: '/my/posts/reviews', enabled: true },
    { label: '문의', path: '/my/posts/inquiries', enabled: false },
];

function MyPostsLayout() {
    return (
        <section>
            <h1 className="text-2xl font-semibold text-gray-900">찜 · 후기 · 문의</h1>
            <nav aria-label="게시물 종류" className="mt-6 grid grid-cols-3 border-b border-gray-200 text-center text-sm">
                {POST_TABS.map((tab) => tab.enabled ? (
                    <NavLink key={tab.path} to={tab.path}
                        className={({ isActive }) => isActive
                            ? 'border-b-[3px] border-brand py-3 font-semibold text-brand'
                            : 'py-3 text-gray-600 hover:text-brand'}>
                        {tab.label}
                    </NavLink>
                ) : (
                    <span key={tab.path} aria-disabled="true" title="준비 중" className="py-3 text-gray-400">
                        {tab.label}
                    </span>
                ))}
            </nav>
            <Outlet />
        </section>
    );
}

export default MyPostsLayout;
