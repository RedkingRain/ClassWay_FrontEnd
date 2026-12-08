import { useEffect, useState } from 'react';
import { authFetch } from '../../utils/auth.js';
import { useAuth } from '../../contexts/AuthContext.jsx';

const ALARM_ITEMS = [
    {
        type: 'CLASS_CONTENT',
        key: 'classContentAlarm',
        title: '새 강의 컨텐츠 알림',
        description: '수강 중인 클래스에 새 강의 컨텐츠가 올라오면 알려 드립니다',
    },
    {
        type: 'QNA',
        key: 'qnaAlarm',
        title: '문의 답변 알림',
        description: '남긴 문의에 답변이 등록되면 알려 드립니다',
    },
    {
        type: 'OFFLINE_CLASS',
        key: 'offlineClassAlarm',
        title: '수업 일정 알림',
        description: '예약한 오프라인 클래스 하루 전에 알려 드립니다',
    },
    {
        type: 'MARKETING',
        key: 'marketingAgree',
        title: '이벤트 · 혜택 알림 (마케팅)',
        description: '할인, 쿠폰, 이벤트 소식을 알려 드립니다',
    },
];

function AlarmSettingPage() {
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const [settings, setSettings] = useState(null);
    const [loadError, setLoadError] = useState('');
    const [savingTypes, setSavingTypes] = useState([]);
    const [saveErrors, setSaveErrors] = useState({});
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (isAuthLoading || !isAuthenticated) return;

        let ignore = false;

        authFetch('/user/getAlarmSet')
            .then((response) =>
                response.json().catch(() => ({})).then((result) => ({ ok: response.ok, result }))
            )
            .then(({ ok, result }) => {
                if (ignore) return;
                if (!ok || !result.success || !result.data) {
                    throw new Error(result.message || '알림 설정을 불러오지 못했습니다.');
                }
                setSettings(result.data);
            })
            .catch((error) => {
                if (ignore) return;
                setLoadError(error instanceof TypeError ? '알림 설정을 불러오지 못했습니다.' : error.message);
            });

        return () => {
            ignore = true;
        };
    }, [isAuthLoading, isAuthenticated, reloadKey]);

    function handleRetry() {
        setLoadError('');
        setReloadKey((prev) => prev + 1);
    }

    async function handleToggle(item) {
        if (savingTypes.includes(item.type)) return;
        const enabled = !settings[item.key];
        setSavingTypes((prev) => [...prev, item.type]);
        setSaveErrors((prev) => ({ ...prev, [item.type]: '' }));

        try {
            const response = await authFetch('/user/alarmSet', {
                method: 'PATCH',
                body: JSON.stringify({ type: item.type, enabled }),
            });
            const result = await response.json().catch(() => ({}));
            // 저장 성공 응답에는 data가 없어서 success까지만 확인
            if (!response.ok || !result.success) {
                throw new Error(result.message);
            }
            // 다른 토글 응답이 먼저 반영됐을 수 있어서 최신 값에서 이 칸만 바꿈
            setSettings((prev) => ({ ...prev, [item.key]: enabled }));
        } catch (error) {
            const reason = error instanceof TypeError || !error.message ? '잠시 후 다시 시도해 주세요.' : error.message;
            setSaveErrors((prev) => ({ ...prev, [item.type]: `저장에 실패했습니다. ${reason}` }));
        } finally {
            setSavingTypes((prev) => prev.filter((type) => type !== item.type));
        }
    }

    return (
        <section>
            <h1 className="text-2xl font-semibold text-gray-900">알림 설정</h1>

            {loadError && (
                <div className="mt-4 flex items-center gap-3">
                    <p className="text-sm text-red-600">{loadError}</p>
                    <button
                        type="button"
                        onClick={handleRetry}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                    >
                        다시 시도
                    </button>
                </div>
            )}

            <ul className="mt-6 max-w-2xl divide-y divide-gray-200 rounded-xl border border-gray-200">
                {ALARM_ITEMS.map((item) => {
                    const isOn = settings?.[item.key] === true;
                    const isSaving = savingTypes.includes(item.type);
                    const titleId = `alarm-title-${item.type}`;

                    return (
                        <li key={item.type} className="flex items-center justify-between gap-4 px-7 py-6">
                            <div className="min-w-0">
                                <p id={titleId} className="text-sm font-semibold text-gray-900">
                                    {item.title}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">{item.description}</p>
                                {saveErrors[item.type] && (
                                    <p className="mt-1 text-xs text-red-600">{saveErrors[item.type]}</p>
                                )}
                            </div>
                            {/* 불러오기 전에 꺼진 스위치를 그리면 값이 올 때 켜지는 움직임이 보여서 자리만 표시 */}
                            {settings === null ? (
                                <div
                                    className={`h-7 w-12 shrink-0 rounded-full bg-gray-200 ${loadError ? '' : 'animate-pulse'}`}
                                    aria-hidden="true"
                                />
                            ) : (
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isOn}
                                    aria-labelledby={titleId}
                                    aria-disabled={isSaving}
                                    onClick={() => handleToggle(item)}
                                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${
                                        isOn ? 'bg-point' : 'bg-gray-300'
                                    }`}
                                >
                                    <span
                                        className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${
                                            isOn ? 'translate-x-6' : 'translate-x-1'
                                        }`}
                                    />
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

export default AlarmSettingPage;