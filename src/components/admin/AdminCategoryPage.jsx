import { useEffect, useState } from 'react';
import { authFetch } from '../../utils/auth.js';
import { invalidateCategories } from '../../utils/api.js';
import ConfirmModal from '../common/ConfirmModal.jsx';
import AlertModal from '../common/AlertModal.jsx';

async function request(path, options) {
    const response = await authFetch(path, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.message || '요청을 처리하지 못했습니다.');
    return result.data;
}

function AdminCategoryPage() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [error, setError] = useState('');
    const [name, setName] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editingName, setEditingName] = useState('');
    const [editingError, setEditingError] = useState('');
    const [busy, setBusy] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [notice, setNotice] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let ignore = false;
        request('/admin/categories').then((data) => {
            if (!ignore) { setCategories(data.categories); setLoadError(''); setLoading(false); }
        }).catch((failure) => {
            if (!ignore) { setLoadError(failure.message); setLoading(false); }
        });
        return () => { ignore = true; };
    }, [reloadKey]);

    async function change(path, options, after, onError) {
        if (busy) return;
        setBusy(true);
        setError('');
        try {
            await request(path, options);
            invalidateCategories();
            after?.();
            setLoading(true);
            setReloadKey((key) => key + 1);
        } catch (failure) {
            if (onError) onError(failure.message);
            else setError(failure.message);
        } finally {
            setBusy(false);
        }
    }

    function create(event) {
        event.preventDefault();
        if (!name.trim()) { setError('카테고리명을 입력해 주세요.'); return; }
        change('/admin/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: name.trim() }) }, () => setName(''));
    }

    function rename(event, categoryId) {
        event.preventDefault();
        if (!editingName.trim()) { setEditingError('카테고리명을 입력해 주세요.'); return; }
        setEditingError('');
        change(`/admin/categories/${categoryId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: editingName.trim() }) }, () => {
            setEditingId(null);
            setEditingError('');
        }, setEditingError);
    }

    function toggle(category) {
        change(`/admin/categories/${category.categoryId}/visibility`, { method: 'PATCH',
            headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !category.active }) });
    }

    function askDelete(category) {
        if (category.classCount > 0) {
            setNotice(`클래스 ${category.classCount}개가 이 카테고리를 사용 중입니다.\n다른 카테고리로 옮긴 뒤 삭제할 수 있습니다.`);
        } else {
            setDeleteTarget(category);
        }
    }

    return <section className="min-w-0 flex-1 pb-16">
        <h1 className="text-2xl font-bold text-gray-900">카테고리 관리</h1>
        <p className="mt-4 text-sm text-gray-600">클래스 카테고리를 등록 · 수정 · 삭제하고, 메뉴 노출 여부를 관리합니다.</p>

        <form onSubmit={create} className="mt-8 max-w-[520px]">
            <label htmlFor="new-category" className="mb-2 block text-sm font-medium">새 카테고리</label>
            <div className="flex gap-2">
                <input id="new-category" value={name} onChange={(event) => setName(event.target.value)} maxLength={50}
                    placeholder="카테고리명을 입력하세요" className="h-11 min-w-0 flex-1 rounded-lg border border-gray-300 px-3 text-sm" />
                <button type="submit" disabled={busy} className="rounded-lg bg-brand px-5 text-sm text-white disabled:opacity-50">등록</button>
            </div>
        </form>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}

        <div className="mt-8 overflow-x-auto border-t border-gray-900">
            <div className="grid min-w-[600px] grid-cols-[40px_minmax(180px,1fr)_80px_70px_130px] gap-3 border-b border-gray-200 py-4 text-xs text-gray-600">
                <span>순서</span><span>카테고리명</span><span>클래스 수</span><span>노출</span><span />
            </div>
            {loading ? <div role="status" aria-label="카테고리 목록 불러오는 중" className="animate-pulse space-y-3 py-4">
                {[1, 2, 3, 4].map((item) => <div key={item} className="h-11 rounded bg-gray-100" />)}
            </div> : loadError ? <div role="alert" className="py-10 text-center text-sm">
                <p>{loadError}</p>
                <button type="button" onClick={() => { setLoading(true); setReloadKey((key) => key + 1); }}
                    className="mt-3 rounded-lg border border-brand px-4 py-2 text-brand">다시 시도</button>
            </div> : categories.length === 0 ? <p className="py-10 text-center text-sm text-gray-500">등록된 카테고리가 없습니다.</p>
                : categories.map((category, index) => <div key={category.categoryId}
                    className="grid min-w-[600px] grid-cols-[40px_minmax(180px,1fr)_80px_70px_130px] items-center gap-3 border-b border-gray-100 py-4 text-sm">
                    <span className="text-gray-500">{index + 1}</span>
                    {editingId === category.categoryId ? <form onSubmit={(event) => rename(event, category.categoryId)} className="min-w-0">
                        <div className="flex min-w-0 gap-2">
                            <input autoFocus value={editingName} disabled={busy}
                                onChange={(event) => { setEditingName(event.target.value); setEditingError(''); }} maxLength={50}
                                aria-label="카테고리명 수정" className="h-9 min-w-0 flex-1 rounded-lg border border-gray-300 px-2" />
                            <button type="submit" disabled={busy}
                                className="h-9 shrink-0 rounded-lg bg-brand px-3 text-xs font-medium text-white disabled:opacity-50">
                                {busy ? '저장 중...' : '저장'}
                            </button>
                            <button type="button" disabled={busy} onClick={() => { setEditingId(null); setEditingError(''); }}
                                className="h-9 shrink-0 rounded-lg border border-gray-300 px-3 text-xs text-gray-700 disabled:opacity-50">취소</button>
                        </div>
                        {editingError && <p role="alert" className="mt-1 text-xs text-red-600">{editingError}</p>}
                    </form> : <span className="truncate font-medium" title={category.name}>{category.name}</span>}
                    <span className="text-gray-500">{category.classCount}개</span>
                    <button type="button" role="switch" aria-checked={category.active} aria-label={`${category.name} 노출`}
                        disabled={busy} onClick={() => toggle(category)}
                        className={`relative h-6 w-11 rounded-full disabled:opacity-50 ${category.active ? 'bg-green-600' : 'bg-gray-300'}`}>
                        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${category.active ? 'left-6' : 'left-1'}`} />
                    </button>
                    <div className="flex justify-end gap-2">
                        <button type="button" disabled={busy} onClick={() => { setEditingId(category.categoryId); setEditingName(category.name); setEditingError(''); }}
                            className="rounded-lg border border-gray-300 px-3 py-2 text-xs disabled:opacity-50">수정</button>
                        <button type="button" disabled={busy} onClick={() => askDelete(category)}
                            className="rounded-lg border border-gray-300 px-3 py-2 text-xs text-red-600 disabled:opacity-50">삭제</button>
                    </div>
                </div>)}
        </div>
        {notice && <AlertModal isOpen title="카테고리를 삭제할 수 없습니다" message={notice} onClose={() => setNotice('')} />}
        {deleteTarget && <ConfirmModal title={`‘${deleteTarget.name}’ 카테고리를 삭제하시겠습니까?`}
            message="삭제한 카테고리는 복구할 수 없습니다." cancelLabel="취소" confirmLabel="삭제" destructive
            onCancel={() => setDeleteTarget(null)} onConfirm={() => change(`/admin/categories/${deleteTarget.categoryId}`,
                { method: 'DELETE' }, () => setDeleteTarget(null))} />}
    </section>;
}

export default AdminCategoryPage;
