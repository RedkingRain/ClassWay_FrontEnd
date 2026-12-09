import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import InstructorStudentsPanel from './InstructorStudentsPanel.jsx';
import ReadyNotice from '../common/ReadyNotice.jsx';

function InstructorOnlineClassPage() {
    const { classId } = useParams();
    const [searchParams] = useSearchParams();
    const [tab, setTab] = useState(() => searchParams.get('tab') === 'students' ? 'students' : 'lectures');

    return (
        <div className="min-w-0 pb-16">
            <div role="tablist" aria-label="온라인 클래스 운영" className="flex gap-8 border-b border-gray-200">
                {[['lectures', '강의실 관리'], ['students', '수강생']].map(([value, label]) => (
                    <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)}
                        className={`border-b-2 px-1 pb-4 text-sm ${tab === value ? 'border-brand font-semibold text-brand' : 'border-transparent text-gray-500'}`}>{label}</button>
                ))}
            </div>
            {tab === 'lectures' ? <ReadyNotice title="온라인 강의실 관리" /> : <InstructorStudentsPanel key={classId} classId={classId} />}
        </div>
    );
}

export default InstructorOnlineClassPage;
