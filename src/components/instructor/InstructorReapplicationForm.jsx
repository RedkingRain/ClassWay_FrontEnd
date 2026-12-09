import { useEffect, useRef, useState } from 'react';
import { FileText, Paperclip, X } from 'lucide-react';
import { authFetch } from '../../utils/auth.js';
import { formatFileSize } from '../../utils/format.js';

const MAX_FILE_COUNT = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const FILE_TYPES = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
};

function InstructorReapplicationForm({ onCancel, onSuccess }) {
    const fileInputRef = useRef(null);
    const [loaded, setLoaded] = useState({ data: null, error: '' });
    const [reloadKey, setReloadKey] = useState(0);
    const [career, setCareer] = useState('');
    const [retainedFiles, setRetainedFiles] = useState([]);
    const [newFiles, setNewFiles] = useState([]);
    const [fileError, setFileError] = useState('');
    const [submitError, setSubmitError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let ignore = false;
        authFetch('/tutor/application/reapply').then(async (response) => {
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success || !result.data) {
                throw new Error(result.message || '재신청 정보를 불러오지 못했습니다.');
            }
            return result.data;
        }).then((data) => {
            if (ignore) return;
            setLoaded({ data, error: '' });
            setCareer(data.career || '');
            setRetainedFiles(Array.isArray(data.files) ? data.files : []);
        }).catch((error) => { if (!ignore) setLoaded({ data: null, error: error.message }); });
        return () => { ignore = true; };
    }, [reloadKey]);

    function addFiles(event) {
        const selected = Array.from(event.target.files || []);
        event.target.value = '';
        if (!selected.length) return;
        setFileError('');
        if (retainedFiles.length + newFiles.length + selected.length > MAX_FILE_COUNT) {
            setFileError(`증빙 자료는 최대 ${MAX_FILE_COUNT}개까지 첨부할 수 있습니다.`);
            return;
        }
        for (const file of selected) {
            const extension = file.name.split('.').pop()?.toLowerCase();
            if (!FILE_TYPES[extension] || FILE_TYPES[extension] !== file.type) {
                setFileError('PDF, JPG, PNG 파일만 첨부 가능합니다.');
                return;
            }
            if (!file.size || file.size > MAX_FILE_SIZE) {
                setFileError('파일당 용량은 최대 10MB까지 첨부 가능합니다.');
                return;
            }
        }
        setNewFiles((current) => [...current, ...selected]);
    }

    async function submit(event) {
        event.preventDefault();
        if (saving) return;
        setSaving(true);
        setSubmitError('');
        try {
            const body = new FormData();
            body.append('career', career.trim());
            retainedFiles.forEach((file) => body.append('retainedFileIds', String(file.fileId)));
            newFiles.forEach((file) => body.append('documentFiles', file));
            const response = await authFetch('/tutor/application/reapply', { method: 'PATCH', body });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.message || '강사 재신청에 실패했습니다.');
            onSuccess();
        } catch (error) {
            setSubmitError(error.message);
        } finally {
            setSaving(false);
        }
    }

    if (!loaded.data && !loaded.error) {
        return <div className="mt-10 animate-pulse space-y-4" aria-label="재신청 정보 불러오는 중">
            <div className="h-20 rounded-lg bg-gray-100" /><div className="h-36 rounded-lg bg-gray-100" />
        </div>;
    }
    if (loaded.error) {
        return <div className="mt-10 text-sm text-red-600" role="alert">{loaded.error}
            <button type="button" onClick={() => { setLoaded({ data: null, error: '' }); setReloadKey((key) => key + 1); }} className="ml-3 underline">다시 시도</button>
            <button type="button" onClick={onCancel} className="ml-3 underline">취소</button>
        </div>;
    }

    return <form onSubmit={submit} className="mt-14 border-t border-[#1a1a1a] pt-8">
        <div className="rounded-lg bg-[#f5f5f5] px-[18px] py-4 text-sm leading-6">
            <span className="text-[#8a8a8a]">지난 반려 사유</span>
            <p className="mt-1 text-[#1a1a1a]">{loaded.data.rejectReason}</p>
        </div>
        <label htmlFor="reapply-career" className="mt-7 block text-sm font-semibold text-[#1a1a1a]">강사 경력</label>
        <textarea id="reapply-career" value={career} onChange={(event) => setCareer(event.target.value)}
            className="mt-2.5 h-[146px] w-full resize-none rounded-lg border border-[#cfcfcf] px-3.5 py-3 text-[15px] leading-6" />
        <p className="mt-7 text-sm font-semibold text-[#1a1a1a]">증빙 자료 첨부</p>
        <ul className="mt-2.5 space-y-2">
            {retainedFiles.map((file) => <li key={file.fileId} className="flex h-11 items-center gap-2 rounded-lg border border-[#ddd] px-3 text-sm text-[#3a3a3a]">
                <FileText size={16} className="shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{file.fileName}</span>
                {file.size != null && <span className="shrink-0 text-xs text-[#8a8a8a]">{formatFileSize(file.size)}</span>}
                <button type="button" disabled={saving} aria-label={`${file.fileName} 삭제`}
                    onClick={() => setRetainedFiles((current) => current.filter((item) => item.fileId !== file.fileId))}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg hover:bg-gray-100 disabled:opacity-50"><X size={14} /></button>
            </li>)}
            {newFiles.map((file, index) => <li key={`${file.name}-${index}`} className="flex h-11 items-center gap-2 rounded-lg border border-[#ddd] px-3 text-sm text-[#3a3a3a]">
                <FileText size={16} className="shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <span className="shrink-0 text-xs text-[#8a8a8a]">{formatFileSize(file.size)}</span>
                <button type="button" disabled={saving} aria-label={`${file.name} 삭제`}
                    onClick={() => setNewFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg hover:bg-gray-100 disabled:opacity-50"><X size={14} /></button>
            </li>)}
        </ul>
        <input ref={fileInputRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={addFiles} className="sr-only" aria-label="증빙 자료 파일 선택" />
        <button type="button" disabled={saving} onClick={() => fileInputRef.current?.click()}
            className="mt-2 flex h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#8a8a8a] bg-[#fafafa] text-sm text-[#3a3a3a] disabled:opacity-50">
            <Paperclip size={16} aria-hidden="true" />파일 첨부
        </button>
        <p className="mt-2 text-[13px] text-[#5c5c5c]">자격증 · 경력증명서 · 포트폴리오 등 · PDF · JPG · PNG · 파일당 10MB, 최대 5개</p>
        {fileError && <p role="alert" className="mt-2 text-sm text-red-600">{fileError}</p>}
        {submitError && <p role="alert" className="mt-5 text-sm text-red-600">{submitError}</p>}
        <div className="mt-7 flex justify-end gap-2 border-t border-[#eee] pt-6">
            <button type="button" onClick={onCancel} disabled={saving} className="h-11 rounded-lg border border-[#cfcfcf] bg-white px-5 text-sm text-[#1a1a1a] disabled:opacity-50">취소</button>
            <button type="submit" disabled={saving} className="h-11 rounded-lg bg-brand px-5 text-sm text-white disabled:opacity-50">{saving ? '재신청 중...' : '재신청하기'}</button>
        </div>
    </form>;
}

export default InstructorReapplicationForm;
