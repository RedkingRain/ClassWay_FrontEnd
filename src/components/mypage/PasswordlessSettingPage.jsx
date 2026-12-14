import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authFetch } from '../../utils/auth.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';

// basePath: 마이페이지와 관리자가 같은 화면을 쓰고 이동할 주소만 다름
function PasswordlessSettingPage({ basePath }) {
    const navigate = useNavigate();
    const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const [enabled, setEnabled] = useState(null);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [isReleaseOpen, setIsReleaseOpen] = useState(false);
    const [isReleasing, setIsReleasing] = useState(false);
    const [message, setMessage] = useState('');

    const isAdmin = user?.role === 'ADMIN';

    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;
        let ignore = false;

        authFetch('/user/passwordless').then(async (response) => {
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success || !result.data) throw new Error(result.message || '등록 여부를 불러오지 못했습니다.');
            if (ignore) return;
            setEnabled(Boolean(result.data.enabled));
            if (result.data.enabled) return;

            // QR을 찍고 등록 화면을 바로 닫으면 서버에 저장되지 않아서, 미등록이면 한 번 더 확인
            const checkResponse = await authFetch('/user/passwordless/register/check', { method: 'POST' }).catch(() => null);
            const checkResult = await checkResponse?.json().catch(() => null);
            if (!ignore && checkResult?.data?.enabled) setEnabled(true);
        }).catch((error) => {
            if (!ignore) setLoadError(error instanceof TypeError ? '서버에 연결할 수 없습니다.' : error.message);
        });

        return () => { ignore = true; };
    }, [isAuthLoading, isAuthenticated, reloadKey]);

    async function release() {
        if (isReleasing) return;
        setIsReleasing(true);
        setMessage('');
        try {
            const response = await authFetch('/user/passwordless', { method: 'DELETE' });
            const result = await response.json().catch(() => ({}));
            // 409는 다른 탭에서 이미 해제한 경우라 결과가 같음
            if (response.ok || response.status === 409) {
                setEnabled(false);
                setIsReleaseOpen(false);
                return;
            }
            setMessage(result.message || '해제하지 못했습니다. 잠시 후 다시 시도해 주세요.');
            setIsReleaseOpen(false);
        } catch {
            setMessage('서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
            setIsReleaseOpen(false);
        } finally {
            setIsReleasing(false);
        }
    }

    return (
        <section className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold text-gray-900">Passwordless 로그인</h1>

            {loadError ? (
                <div className="mt-8 text-sm text-red-600" role="alert">
                    {loadError}
                    <button
                        type="button"
                        onClick={() => { setLoadError(''); setReloadKey((key) => key + 1); }}
                        className="ml-3 underline"
                    >
                        다시 시도
                    </button>
                </div>
            ) : enabled === null ? (
                <div className="mt-8 h-56 max-w-[626px] animate-pulse rounded-[14px] bg-gray-100" aria-label="등록 여부 불러오는 중" />
            ) : (
                <div className="mt-8 max-w-[626px] rounded-[14px] border border-[#ddd] bg-white px-6 py-8 sm:px-8">
                    <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-gray-900">Passwordless 로그인</h2>
                        <span className={`rounded-full px-2.5 py-1 text-xs ${enabled ? 'bg-brand-light text-brand' : 'bg-gray-100 text-gray-500'}`}>
                            {enabled ? '등록됨' : '미등록'}
                        </span>
                    </div>

                    {enabled ? (
                        <p className="mt-4 text-sm leading-relaxed text-gray-600">
                            로그인할 때 이메일을 입력하고 휴대폰 앱에서 승인합니다.<br />
                            해제 후에는 기존 로그인 방식으로 로그인할 수 있습니다.
                        </p>
                    ) : (
                        <div className="mt-4 text-sm leading-relaxed text-gray-600">
                            <p>이메일만 입력하고 휴대폰 앱에서 승인하면 비밀번호 없이 로그인이 가능합니다.</p>
                            <p>등록하면 이메일·비밀번호 로그인은 사용할 수 없습니다.</p>
                            {!isAdmin && <p>카카오, 네이버, 구글 로그인은 그대로 사용할 수 있습니다.</p>}
                            <p>휴대폰을 분실하시거나 교체하신 경우 로그인 화면의 [Passwordless 재설정]을 이용해주세요.</p>
                        </div>
                    )}

                    {message && <p role="alert" className="mt-4 text-sm text-red-600">{message}</p>}

                    {enabled ? (
                        <button
                            type="button"
                            onClick={() => setIsReleaseOpen(true)}
                            className="mt-6 h-12 w-full rounded-lg border border-gray-300 bg-white text-sm text-gray-800 transition hover:bg-gray-50"
                        >
                            해제하기
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => navigate(`${basePath}/register`)}
                            className="mt-6 h-12 w-full rounded-lg bg-brand text-sm font-medium text-white transition hover:bg-brand/90"
                        >
                            등록하기
                        </button>
                    )}
                </div>
            )}

            {isReleaseOpen && (
                <ConfirmModal
                    title="Passwordless 등록을 해제할까요?"
                    message="해제 후에는 기존 로그인 방식으로 로그인할 수 있습니다."
                    cancelLabel="취소"
                    confirmLabel={isReleasing ? '해제 중...' : '해제하기'}
                    onCancel={() => { if (!isReleasing) setIsReleaseOpen(false); }}
                    onConfirm={release}
                />
            )}
        </section>
    );
}

export default PasswordlessSettingPage;