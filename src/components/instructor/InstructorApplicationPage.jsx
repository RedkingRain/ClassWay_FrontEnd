import { useEffect, useState } from 'react';
import { Link, Navigate, useOutletContext } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { authFetch } from '../../utils/auth.js';
import { formatDate } from '../../utils/format.js';
import InstructorReapplicationForm from './InstructorReapplicationForm.jsx';

function InstructorApplicationPage() {
    const { tutorStatus } = useOutletContext();
    const { refreshUser } = useAuth();
    const [loaded, setLoaded] = useState({ data: null, error: '' });
    const [reloadKey, setReloadKey] = useState(0);
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        let ignore = false;
        authFetch('/tutor/application').then(async (response) => {
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success || !result.data) throw new Error(result.message || '강사 신청 현황을 불러오지 못했습니다.');
            return result.data;
        }).then((data) => {
            if (ignore) return;
            setLoaded({ data, error: '' });
            if (data.status !== tutorStatus) refreshUser().catch(() => {});
        }).catch((error) => { if (!ignore) setLoaded({ data: null, error: error.message }); });
        return () => { ignore = true; };
    }, [reloadKey, refreshUser, tutorStatus]);

    const application = loaded.data;
    const fileNames = Array.isArray(application?.fileNames) ? application.fileNames : [];
    if (tutorStatus === 'APPROVED' || application?.status === 'APPROVED') {
        return <Navigate to="/instructor/dashboard" replace />;
    }
    return <section className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold text-[#1a1a1a]">강사 신청 현황</h1>
        {isEditing ? <InstructorReapplicationForm onCancel={() => setIsEditing(false)}
            onSuccess={() => { setIsEditing(false); setLoaded({ data: null, error: '' }); setReloadKey((key) => key + 1); }} />
            : !application && !loaded.error ? <div className="mt-8 animate-pulse space-y-4" aria-label="강사 신청 현황 불러오는 중">
            <div className="h-24 rounded-lg bg-gray-100" /><div className="h-48 rounded-lg bg-gray-100" />
        </div> : loaded.error ? <div className="mt-8 text-sm text-red-600" role="alert">{loaded.error}
            <button type="button" onClick={() => { setLoaded({ data: null, error: '' }); setReloadKey((key) => key + 1); }} className="ml-3 underline">다시 시도</button>
        </div> : <div className="mt-14">
            <div className="border-t border-[#1a1a1a] pt-8">
                <p className={`text-sm font-medium ${application.status === 'REJECTED' ? 'text-red-600' : 'text-[#9a4a00]'}`}>
                    {application.status === 'REJECTED' ? '반려' : '승인 대기'}
                </p>
                <h2 className="mt-2 text-[22px] font-semibold text-[#1a1a1a]">
                    {application.status === 'REJECTED' ? '강사 신청이 반려되었습니다' : '강사 승인 대기 중입니다'}
                </h2>
                <p className="mt-3 text-sm text-[#5c5c5c]">
                    {application.status === 'REJECTED'
                        ? '반려 사유를 확인하고 내용을 보완해 다시 신청할 수 있습니다.'
                        : '관리자가 신청 내용을 검토하고 있습니다. 결과가 나오면 알림으로 알려 드립니다.'}
                </p>
            </div>
            {application.status === 'REJECTED' && <div className="mt-8 rounded-lg bg-[#f4f4f4] px-5 py-4">
                <p className="text-xs text-[#5c5c5c]">반려 사유{application.processedAt ? ` · ${formatDate(application.processedAt)}` : ''}</p>
                <p className="mt-3 text-sm text-[#1a1a1a]">{application.rejectReason}</p>
            </div>}
            <dl className="mt-8 border-t border-[#ddd] text-sm">
                <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-[#eee] py-5"><dt className="text-[#5c5c5c]">신청일</dt><dd>{application.appliedAt ? formatDate(application.appliedAt) : '-'}</dd></div>
                {application.status === 'REJECTED' && <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-[#eee] py-5"><dt className="text-[#5c5c5c]">반려일</dt><dd>{application.processedAt ? formatDate(application.processedAt) : '-'}</dd></div>}
                {application.status === 'PENDING' && <>
                    <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-[#eee] py-5"><dt className="text-[#5c5c5c]">강사 경력</dt><dd className="whitespace-pre-wrap">{application.career}</dd></div>
                    <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-[#eee] py-5"><dt className="text-[#5c5c5c]">증빙 자료</dt><dd>{fileNames.join(' · ') || '-'}</dd></div>
                </>}
            </dl>
            <div className="mt-6 flex flex-wrap gap-2">
                {application.status === 'REJECTED' && <button type="button" onClick={() => setIsEditing(true)} className="rounded-lg bg-brand px-5 py-3 text-sm text-white">내용 수정 후 재신청</button>}
                <Link to="/classes" className="rounded-lg border border-[#cfcfcf] px-5 py-3 text-sm text-[#1a1a1a]">클래스 둘러보기</Link>
            </div>
        </div>}
    </section>;
}

export default InstructorApplicationPage;
