import { useRef, useState } from 'react';
import { ACCEPT, IMPORT_ERRORS } from '../../../utils/libraryImportApi';
import BookMetaFields from './BookMetaFields';
import ImportProgress from './ImportProgress';
import './AddBook.css';

const FILE_ICON = <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true"><path d="M6 2h9l5 5v15H6z" /><path d="M14 2v6h6" /></svg>;
const sizeText = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} م.ب` : `${Math.max(1, Math.round(b / 1024))} ك.ب`);

/**
 * «أضف كتاباً» (المالك، المعاينة المعتمدة 2026-12-13): ملف Word أو نصّ أو PDF، ثم العنوان والمؤلف والقسم
 * (افتراضياً «مؤلفات») وخاصّ (مفعّل افتراضياً). بعد الرفع تتولّى ImportProgress الخطوات.
 * s: useBookImport من Library — المهمّة تبقى إن أُغلقت الورقة.
 */
export default function AddBookSheet({ s, sections, onClose }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [meta, setMeta] = useState({ title: '', author: '', section: 'mine', isPrivate: true });
  const busy = s.progress !== null || s.job;

  const pick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setFile(f);
    if (!meta.title) setMeta((m) => ({ ...m, title: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() }));
  };
  const submit = () => { if (file && meta.title.trim()) s.start(file, { ...meta, title: meta.title.trim(), author: meta.author.trim() }); };

  return (
    <>
      <div className="library-scrim" onClick={onClose} />
      <div className="library-sheet" role="dialog" aria-modal="true" aria-labelledby="addbook-title">
        <div className="library-grab" />
        <div className="library-sheet-head"><h2 id="addbook-title">أضف كتاباً</h2></div>
        <div className="library-sheet-body">
          {busy ? <ImportProgress s={s} /> : (
            <>
              <input ref={inputRef} type="file" accept={ACCEPT} hidden onChange={pick} />
              <button type="button" className="addbook-file" onClick={() => inputRef.current?.click()}>
                {FILE_ICON}
                {file
                  ? <span><b>{file.name}</b><small>{sizeText(file.size)} · تغيير الملف</small></span>
                  : <span><b>اختر ملفاً</b><small>Word أو نصّ أو PDF</small></span>}
              </button>
              <BookMetaFields meta={meta} onChange={setMeta} sections={sections} />
              <p className="addbook-hint">العناوين في الملف تصير أبواب الكتاب. PDF المصوّر يُقرأ بـ Gemini بعد موافقتك على التكلفة.</p>
            </>
          )}
          {s.error && <p className="addbook-warn">{IMPORT_ERRORS[s.error] || IMPORT_ERRORS.error}</p>}
        </div>
        {!busy && (
          <div className="library-sheet-foot addbook-actions">
            <button type="button" className="library-apply" disabled={!file || !meta.title.trim()} onClick={submit}>ارفع وأضف</button>
            <button type="button" className="addbook-text" onClick={onClose}>إلغاء</button>
          </div>
        )}
      </div>
    </>
  );
}
