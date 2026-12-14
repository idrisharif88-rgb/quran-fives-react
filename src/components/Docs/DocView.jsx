import { useEffect, useRef, useState } from 'react';
import { fetchDocBlob, shareDoc, DOC_ERRORS } from '../../utils/docsApi';
import { kindOf } from '../../hooks/useDocs';
import DocTextPanel from './DocTextPanel';
import DocPdfView from './DocPdfView';
import ImageZoom from './ImageZoom';
import { BackIcon, MoreIcon, ShareIcon, TextIcon, DownloadIcon, StarIcon } from './DocsIcons';

const DATE = new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long', year: 'numeric' });
const TYPE = { pdf: 'PDF', img: 'صورة', word: 'Word', text: 'نصّ' };

/**
 * صفحة الوثيقة: معاينة الصورة، البيانات، الأزرار (شارك، اسأل المساعد، استخرج النصّ، نزّل)، الملاحظة والنصّ.
 * ⋮ يفتح «عدّل / احذف» (onMenu). onAsk يفتح المساعد بسؤال جاهز عن الوثيقة.
 */
export default function DocView({ id, doc, onBack, onMenu, onAsk, canOcr: ocrAllowed = true, zoomBackRef }) {
  const kind = kindOf(doc.mime);
  const [img, setImg] = useState(null);
  const [pdfBlob, setPdfBlob] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [menu, setMenu] = useState(false);
  const [textStatus, setTextStatus] = useState(null);
  const startText = useRef(null);
  const blobRef = useRef(null);

  // الصورة والـ PDF يُعرضان داخل التطبيق (الـ PDF بـ pdf.js)؛ Word والنصّ يُفتحان بـ «شارك»
  useEffect(() => {
    if (kind !== 'img' && kind !== 'pdf') return undefined;
    let href = null;
    let alive = true;
    fetchDocBlob(id).then((b) => {
      if (!alive) return;
      blobRef.current = b;
      if (kind === 'pdf') { setPdfBlob(b); return; }
      href = URL.createObjectURL(b);
      setImg(href);
    }, (e) => setError(e.code));
    return () => { alive = false; if (href) URL.revokeObjectURL(href); };
  }, [id, kind]);

  const share = async () => {
    setBusy(true);
    setError(null);
    try { await shareDoc(doc, id, blobRef.current); } catch (e) { setError(e.code); }
    setBusy(false);
  };
  const ask = () => onAsk?.(`عن وثيقتي «${doc.title}»: `);
  const canExtract = ocrAllowed && ['ocr-ready', 'error', 'confirm'].includes(textStatus);
  const [zoom, setZoom] = useState(false);

  return (
    <div className="docs-screen" dir="rtl">
      <div className="docs-top">
        <button type="button" className="library-icon" onClick={onBack} aria-label="رجوع"><BackIcon /></button>
        <h2>{doc.title}</h2>
        <button type="button" className="library-icon" onClick={() => setMenu(!menu)} aria-label="خيارات"><MoreIcon /></button>
        {menu && (
          <div className="docs-menu" role="menu">
            <button type="button" role="menuitem" onClick={() => { setMenu(false); onMenu('edit'); }}>عدّل</button>
            <button type="button" role="menuitem" className="is-danger" onClick={() => { setMenu(false); onMenu('delete'); }}>احذف</button>
          </div>
        )}
      </div>
      <div className="docs-body">
        {kind === 'pdf' && (pdfBlob ? <DocPdfView blob={pdfBlob} /> : <div className="docs-preview"><span className="addbook-hint">يُحمَّل…</span></div>)}
        {kind === 'img' && (img
          ? (
            <button type="button" className="docs-preview is-zoomable" onClick={() => setZoom(true)} aria-label="كبّر الصورة"
              onTouchStart={(e) => { if (e.touches.length > 1) setZoom(true); }}>
              <img src={img} alt={doc.title} />
              <span className="docs-zoom-badge" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M20 20l-4.8-4.8M10.5 7.5v6M7.5 10.5h6" /></svg>
                كبّر
              </span>
            </button>
          )
          : <div className="docs-preview"><span className="addbook-hint">يُحمَّل…</span></div>)}
        {zoom && img && <ImageZoom src={img} title={doc.title} onClose={() => setZoom(false)} backRef={zoomBackRef} />}
        {kind !== 'img' && kind !== 'pdf' && <button type="button" className={`docs-preview is-file is-${kind}`} onClick={share} disabled={busy}><span>{TYPE[kind]}</span><small>اضغط للفتح</small></button>}
        <p className="docs-meta">{TYPE[kind]}{doc.text?.pages > 1 ? ` · ${doc.text.pages} صفحة` : ''} · أُضيفت {DATE.format(new Date(doc.addedAt))}{doc.folder ? ` · 📁 ${doc.folder}` : ''}</p>
        <div className="docs-actions">
          <button type="button" onClick={share} disabled={busy}><span><ShareIcon /></span>شارك</button>
          {onAsk && <button type="button" onClick={ask}><span><StarIcon /></span>اسأل المساعد</button>}
          <button type="button" onClick={() => startText.current?.()} disabled={!canExtract}><span><TextIcon /></span>استخرج النصّ</button>
          <button type="button" onClick={share} disabled={busy}><span><DownloadIcon /></span>نزّل</button>
        </div>
        {error && <p className="addbook-warn">{DOC_ERRORS[error] || DOC_ERRORS.error}</p>}
        {doc.note && <div className="docs-panel"><h3>ملاحظة</h3><p className="docs-note">{doc.note}</p></div>}
        <DocTextPanel id={id} startRef={startText} onStatus={setTextStatus} canOcr={ocrAllowed && (kind === 'pdf' || kind === 'img')} />
      </div>
    </div>
  );
}
