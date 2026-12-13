import { useState } from 'react';
import { editBook, deleteBook, IMPORT_ERRORS } from '../../../utils/libraryImportApi';
import BookMetaFields from './BookMetaFields';
import './AddBook.css';

/** ضغطة طويلة على كتاب أُضيف من الهاتف: «عدّل البيانات» أو «احذف الكتاب» (بتأكيد في المكان) */
export default function BookActionsSheet({ book, sections, onClose, onChanged }) {
  const [mode, setMode] = useState('menu');   // menu | edit | delete
  const [meta, setMeta] = useState({ title: book.name, author: book.by || '', section: book.section, isPrivate: Boolean(book.private) });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const run = (fn) => async () => {
    setSaving(true);
    setError(null);
    try { await fn(); onChanged(); } catch (e) { setError(e.code); setSaving(false); }
  };

  return (
    <>
      <div className="library-scrim" onClick={onClose} />
      <div className="library-sheet" role="dialog" aria-modal="true" aria-labelledby="bookact-title">
        <div className="library-grab" />
        <div className="library-sheet-head"><h2 id="bookact-title">{book.name}</h2></div>
        <div className="library-sheet-body">
          {mode === 'menu' && (
            <div className="addbook-menu">
              <button type="button" onClick={() => setMode('edit')}>عدّل البيانات</button>
              <button type="button" className="is-danger" onClick={() => setMode('delete')}>احذف الكتاب</button>
            </div>
          )}
          {mode === 'edit' && <BookMetaFields meta={meta} onChange={setMeta} sections={sections} />}
          {mode === 'delete' && <p className="addbook-warn">يُحذف «{book.name}» من المكتبة ومن البحث. يبقى ملفه على الخادم في مجلّد المحذوفات.</p>}
          {error && <p className="addbook-warn">{IMPORT_ERRORS[error] || IMPORT_ERRORS.error}</p>}
        </div>
        {mode !== 'menu' && (
          <div className="library-sheet-foot addbook-actions">
            {mode === 'edit'
              ? <button type="button" className="library-apply" disabled={saving || !meta.title.trim()} onClick={run(() => editBook(book.id, { ...meta, title: meta.title.trim(), author: meta.author.trim() }))}>احفظ</button>
              : <button type="button" className="library-apply is-danger" disabled={saving} onClick={run(() => deleteBook(book.id))}>احذف نهائياً</button>}
            <button type="button" className="addbook-text" onClick={() => setMode('menu')}>رجوع</button>
          </div>
        )}
      </div>
    </>
  );
}
