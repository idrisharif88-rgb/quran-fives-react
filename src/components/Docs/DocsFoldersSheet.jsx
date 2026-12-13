import { useState } from 'react';

/** المجلدات: إضافة وحذف. وثائق مجلد محذوف تبقى بلا مجلد */
export default function DocsFoldersSheet({ folders, onSave, onClose }) {
  const [list, setList] = useState(folders);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const add = () => { const n = name.trim(); if (n && !list.includes(n)) setList([...list, n]); setName(''); };
  const save = async () => { setBusy(true); try { await onSave(list); onClose(); } catch { setBusy(false); } };

  return (
    <>
      <div className="library-scrim" onClick={onClose} />
      <div className="library-sheet" role="dialog" aria-modal="true" aria-labelledby="docs-folders-title">
        <div className="library-grab" />
        <div className="library-sheet-head"><h2 id="docs-folders-title">المجلدات</h2></div>
        <div className="library-sheet-body">
          {list.map((f) => (
            <div key={f} className="docs-folder-row">
              <span>📁 {f}</span>
              <button type="button" className="addbook-text" onClick={() => setList(list.filter((x) => x !== f))} aria-label={`احذف ${f}`}>✕</button>
            </div>
          ))}
          <div className="docs-folder-add">
            <input className="addbook-input" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="مجلد جديد" maxLength={60} dir="rtl" />
            <button type="button" className="addbook-secondary" onClick={add} disabled={!name.trim()}>أضف</button>
          </div>
          <p className="addbook-hint">حذف مجلد لا يحذف وثائقه: تبقى بلا مجلد.</p>
        </div>
        <div className="library-sheet-foot addbook-actions">
          <button type="button" className="library-apply" disabled={busy} onClick={save}>احفظ</button>
          <button type="button" className="addbook-text" onClick={onClose}>إلغاء</button>
        </div>
      </div>
    </>
  );
}
