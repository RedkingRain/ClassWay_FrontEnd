import { useEffect, useRef, useState } from 'react';
import { authFetch } from '../../utils/auth.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import profilePlaceholder from '../../assets/profile-placeholder.svg';

function ProfileImageEditor({ hasImage, uploadPath, maxMb, changeLabel, deleteLabel, placeholderIcon = true, onImageUrlChange }) {
    const fileInput = useRef(null);
    const [url, setUrl] = useState('');
    const [revision, setRevision] = useState(0);
    const [pendingFile, setPendingFile] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [imagePresent, setImagePresent] = useState(Boolean(hasImage));

    useEffect(() => {
        if (!imagePresent) return;
        let ignore = false;
        let objectUrl = '';
        authFetch('/user/profile-image').then((response) => {
            if (!response.ok) throw new Error('프로필 사진을 불러오지 못했습니다.');
            return response.blob();
        }).then((blob) => {
            if (ignore) return;
            objectUrl = URL.createObjectURL(blob);
            setUrl(objectUrl);
            onImageUrlChange?.(objectUrl);
        }).catch((err) => { if (!ignore) { setError(err.message); onImageUrlChange?.(''); } });
        return () => { ignore = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
    }, [imagePresent, revision, onImageUrlChange]);

    async function upload() {
        if (!pendingFile || busy) return;
        setBusy(true); setError('');
        try {
            const body = new FormData(); body.append('image', pendingFile);
            const response = await authFetch(uploadPath, { method: 'POST', body });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '사진을 변경하지 못했습니다.');
            setImagePresent(true); setUrl(''); onImageUrlChange?.(''); setRevision((value) => value + 1); setPendingFile(null);
        } catch (err) { setError(err.message); } finally { setBusy(false); }
    }

    async function remove() {
        if (busy) return;
        setBusy(true); setError('');
        try {
            const response = await authFetch(uploadPath, { method: 'DELETE' });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '사진을 삭제하지 못했습니다.');
            setImagePresent(false); setUrl(''); onImageUrlChange?.('');
        } catch (err) { setError(err.message); } finally { setBusy(false); }
    }

    return <div>
        <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e6e6e6]">
                {url ? <img src={url} alt="프로필" className="h-full w-full object-cover" /> : placeholderIcon && <img src={profilePlaceholder} alt="" />}
            </div>
            <div>
                <div className="flex items-center gap-3">
            <input ref={fileInput} type="file" accept="image/jpeg,image/png" className="sr-only" onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (file.size > maxMb * 1024 * 1024 || !['image/jpeg', 'image/png'].includes(file.type)) {
                    setError(`JPG · PNG, ${maxMb}MB 이하 파일을 선택해 주세요.`); return;
                }
                setPendingFile(file); event.target.value = '';
            }} />
                    <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className="rounded-lg border border-[#cfcfcf] px-4 py-2 text-sm text-[#1a1a1a]">{changeLabel}</button>
                    <button type="button" disabled={busy || !imagePresent} onClick={remove} className="text-sm text-[#5c5c5c] disabled:opacity-50">{deleteLabel}</button>
                </div>
                <p className="mt-2 text-xs text-[#5c5c5c]">{maxMb === 5 ? 'JPG · PNG, 5MB 이하' : 'JPG · PNG · 2MB 이하 · 정사각형 권장'}</p>
            </div>
        </div>
        {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
        {pendingFile && <ConfirmModal message="프로필 사진을 변경하시겠습니까?" cancelLabel="아니요" confirmLabel={busy ? '변경 중...' : '예'}
            onCancel={() => { if (!busy) setPendingFile(null); }} onConfirm={upload} />}
    </div>;
}

export default ProfileImageEditor;
