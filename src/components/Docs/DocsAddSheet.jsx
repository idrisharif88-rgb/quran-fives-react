import { useRef, useState } from 'react';
import { uploadDoc, DOC_ACCEPT, MAX_DOC_BYTES, DOC_ERRORS } from '../../utils/docsApi';
import { FileIcon, PhotoIcon, CameraIcon } from './DocsIcons';
import UploadBar from '../UploadBar/UploadBar';

/**
 * «أضف وثيقة»: ملف (PDF / Word / نصّ)، أو صور من المعرض (عدّة)، أو الكاميرا. العنوان والمجلّد والملاحظة.
 * صور كثيرة تُحفظ كلٌّ وثيقةً بالعنوان نفسه مرقّماً.
 */
export default function DocsAddSheet({ folders, defaultFolder, onClose, onAdded }) {
  const fileRef = useRef(null);
  const photoRef = useRef(null);
  const cameraRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [meta, setMeta] = useState({ title: '', folder: defaultFolder || '', note: '' });
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const pick = (e) => {
    const list = [...(e.target.files || [])];
    e.target.value = '';
    if (!list.length) return;
    if (list.some((f) => f.size > MAX_DOC_BYTES)) { setError('too-big'); return; }
    setError(null);
    setFiles(list);
    if (!meta.title) setMeta((m) => ({ ...m, title: list[0].name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() }));
  };

  // ✕ يوقف الملف الجاري وما بعده؛ ما رُفع قبله من صور كثيرة يبقى
  const save = async () => {
    setError(null);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let saved = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const title = files.length > 1 ? `${meta.title.trim()} (${i + 1})` : meta.title.trim();
        setProgress({ n: i + 1, of: files.length, p: 0 });
        await uploadDoc(files[i], { ...meta, title }, (p) => setProgress({ n: i + 1, of: files.length, p }), ctrl.signal);
        saved++;
      }
      onAdded();
    } catch (e) {
      setProgress(null);
      if (e.code === 'cancelled' && saved) onAdded();
      else setError(e.code);
    } finally {
      abortRef.current = null;
    }
  };

  const set = (k) => (e) => setMeta({ ...meta, [k]: e.target.value });
  return (
    <>
      <div className="library-scrim" onClick={progress ? undefined : onClose} />
      <div className="library-sheet" role="dialog" aria-modal="true" aria-labelledby="docs-add-title">
        <div className="library-grab" />
        <div className="library-sheet-head"><h2 id="docs-add-title">أضف وثيقة</h2></div>
        <div className="library-sheet-body">
          <input ref={fileRef} type="file" accept={DOC_ACCEPT} hidden onChange={pick} />
          <input ref={photoRef} type="file" accept="image/*" multiple hidden onChange={pick} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
          <div className="docs-sources">
            <button type="button" onClick={() => fileRef.current?.click()}><FileIcon />ملف<small>PDF · Word</small></button>
            <button type="button" onClick={() => photoRef.current?.click()}><PhotoIcon />صور<small>من المعرض</small></button>
            <button type="button" onClick={() => cameraRef.current?.click()}><CameraIcon />الكاميرا<small>صوّر ورقة</small></button>
          </div>
          {files.length > 0 && <p className="docs-picked">{files.length === 1 ? files[0].name : `${files.length} صور`}</p>}
          <label className="addbook-label">العنوان<input className="addbook-input" value={meta.title} onChange={set('title')} maxLength={200} dir="rtl" /></label>
          <label className="addbook-label">المجلد
            <select className="addbook-input" value={meta.folder} onChange={set('folder')}>
              <option value="">بلا مجلد</option>
              {folders.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>
          <label className="addbook-label">ملاحظة (اختياري)<textarea className="addbook-input docs-note-input" value={meta.note} onChange={set('note')} maxLength={2000} dir="rtl" /></label>
          {progress && <UploadBar title={`يُرفع ${progress.of > 1 ? `${progress.n} من ${progress.of}` : 'الملف'}…`} value={progress.p} onCancel={() => abortRef.current?.abort()} />}
          {error && <p className="addbook-warn">{DOC_ERRORS[error] || DOC_ERRORS.error}</p>}
        </div>
        <div className="library-sheet-foot addbook-actions">
          <button type="button" className="library-apply" disabled={!files.length || !meta.title.trim() || Boolean(progress)} onClick={save}>احفظ</button>
          {!progress && <button type="button" className="addbook-text" onClick={onClose}>إلغاء</button>}
        </div>
      </div>
    </>
  );
}
