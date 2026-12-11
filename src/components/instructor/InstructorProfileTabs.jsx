import { NavLink } from 'react-router-dom';

const TABS = [
    { label: '프로필 관리', to: '/instructor/profile', end: true },
    { label: '문의 관리', to: '/instructor/profile/inquiries', end: false },
];

function InstructorProfileTabs() {
    return <nav className="mt-8 grid max-w-[640px] grid-cols-2 border-b border-[#ddd] text-center text-sm" aria-label="프로필·문의 종류">
        {TABS.map((tab) => <NavLink key={tab.to} to={tab.to} end={tab.end}
            className={({ isActive }) => isActive
                ? 'border-b-[3px] border-brand py-4 font-medium text-brand'
                : 'py-4 text-[#5c5c5c] hover:text-brand'}>
            {tab.label}
        </NavLink>)}
    </nav>;
}

export default InstructorProfileTabs;
