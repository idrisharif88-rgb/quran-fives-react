import { useState } from 'react';
import { editDoc, deleteDoc, DOC_ERRORS } from '../../utils/docsApi';

/** ⋮ في الوثيقة: «عدّل» (العنوان والمجلد والملاحظة) أو «احذف» بتأكيد في المكان */
export default function DocEditSheet({ id, doc, folders, mode: startMode, onClose, onChanged, onDeleted }) {
  const [mode, setMode] = useState(startMode);
  const [meta, setMeta] = useState({ title: doc.title, folder: doc.folder || '', note: doc.note || '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setMeta({ ...meta, [k]: e.target.value });

  const run = (fn, after) => async () => {
    setBusy(true);
    setError(null);
    try { await fn(); after(); } catch (e) { setError(e.code); setBusy(false); }
  };

  return (
    <>
      <div className="library-scrim" onClick={onClose} />
      <div className="library-sheet" role="dialog" aria-modal="true" aria-labelledby="doc-edit-title">
        <div className="library-grab" />
        <div className="library-sheet-head"><h2 id="doc-edit-title">{mode === 'delete' ? 'احذف الوثيقة' : 'عدّل الوثيقة'}</h2></div>
        <div className="library-sheet-body">
          {mode === 'edit' ? (
            <>
              <label className="addbook-label">العنوان<input className="addbook-input" value={meta.title} onChange={set('title')} maxLength={200} dir="rtl" /></label>
              <label className="addbook-label">المجلد
                <select className="addbook-input" value={meta.folder} onChange={set('folder')}>
                  <option value="">بلا مجلد</option>
                  {folders.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </label>
              <label className="addbook-label">ملاحظة<textarea className="addbook-input docs-note-input" value={meta.note} onChange={set('note')} maxLength={2000} dir="rtl" /></label>
            </>
          ) : (
            <p className="addbook-warn">تُحذف «{doc.title}» من الخادم نهائياً، مع نصّها.</p>
          )}
          {error && <p className="addbook-warn">{DOC_ERRORS[error] || DOC_ERRORS.error}</p>}
        </div>
        <div className="library-sheet-foot addbook-actions">
          {mode === 'edit'
            ? <button type="button" className="library-apply" disabled={busy || !meta.title.trim()} onClick={run(() => editDoc(id, { ...meta, title: meta.title.trim() }), onChanged)}>احفظ</button>
            : <button type="button" className="library-apply is-danger" disabled={busy} onClick={run(() => deleteDoc(id), onDeleted)}>احذف نهائياً</button>}
          <button type="button" className="addbook-text" onClick={mode === startMode ? onClose : () => setMode(startMode)}>إلغاء</button>
        </div>
      </div>
    </>
  );
}
