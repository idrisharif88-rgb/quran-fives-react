import { useState } from 'react';

/**
 * أدوات النصّ المستخرج (ملاحظة التجربة 8، 2026-12-13): عدّل يدوياً، احذف (بتأكيد في مكانه)،
 * أعد الاستخراج (PDF أو صورة: تقدير جديد ثم موافقة، ويمكن اختيار نموذج آخر قبل الموافقة).
 */
export default function DocTextTools({ text, canRedo, onSave, onDelete, onRedo }) {
  const [mode, setMode] = useState(null);   // edit | delete
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  if (mode === 'edit') {
    const save = async () => {
      setBusy(true);
      if (await onSave(draft)) setMode(null);
      setBusy(false);
    };
    return (
      <div className="addbook-step">
        <textarea className="addbook-input docs-text-edit" value={draft} onChange={(e) => setDraft(e.target.value)} dir="auto" aria-label="النصّ" />
        <div className="addbook-actions">
          <button type="button" className="library-apply" onClick={save} disabled={busy}>احفظ النصّ</button>
          <button type="button" className="addbook-text" onClick={() => setMode(null)} disabled={busy}>إلغاء</button>
        </div>
      </div>
    );
  }
  if (mode === 'delete') {
    return (
      <div className="addbook-step">
        <p className="addbook-warn">يُحذف النصّ المستخرج، ويبقى الملف نفسه.{canRedo ? ' تستطيع استخراجه من جديد بعدها.' : ''}</p>
        <div className="addbook-actions">
          <button type="button" className="library-apply is-danger" onClick={async () => { setBusy(true); await onDelete(); setBusy(false); setMode(null); }} disabled={busy}>احذف النصّ</button>
          <button type="button" className="addbook-text" onClick={() => setMode(null)} disabled={busy}>إلغاء</button>
        </div>
      </div>
    );
  }
  return (
    <div className="docs-text-tools">
      <button type="button" className="addbook-secondary" onClick={() => { setDraft(text); setMode('edit'); }}>عدّل النصّ</button>
      {canRedo && <button type="button" className="addbook-secondary" onClick={onRedo}>أعد الاستخراج</button>}
      <button type="button" className="addbook-text" onClick={() => setMode('delete')}>احذف النصّ</button>
    </div>
  );
}
