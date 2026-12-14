import { useEffect, useRef, useState } from 'react';
import useDocs from '../../hooks/useDocs';
import { DOC_ERRORS } from '../../utils/docsApi';
import DocRow from './DocRow';
import DocView from './DocView';
import DocsAddSheet from './DocsAddSheet';
import DocEditSheet from './DocEditSheet';
import DocsFoldersSheet from './DocsFoldersSheet';
import { BackIcon, PlusIcon } from './DocsIcons';
import '../Library/Library.css';
import '../Library/LibraryBrowse.css';
import '../Library/AddBook/AddBook.css';
import './Docs.css';

const KINDS = [['all', 'الكل'], ['pdf', 'PDF'], ['img', 'صور'], ['word', 'Word']];

/**
 * «وثائقي» (المالك وحده، المعاينة المعتمدة 2026-12-13): أرشيف خاصّ على الخادم، مشفّر.
 * بحث، مرشّح النوع والمجلد، مجموعات بالشهر، «+» للإضافة. backRef: الأوراق ← الوثيقة ← الإغلاق.
 * onAsk(نصّ): يفتح المساعد بسؤال جاهز.
 */
export default function DocsScreen({ onClose, backRef, onAsk }) {
  const d = useDocs();
  const [openId, setOpenId] = useState(null);
  const [sheet, setSheet] = useState(null);   // add | folders | edit | delete
  const zoomBackRef = useRef(null);   // الصورة المكبّرة تُغلق أوّلاً (ImageZoom)

  useEffect(() => {
    if (!backRef) return undefined;
    const back = () => {
      if (zoomBackRef.current) zoomBackRef.current();
      else if (sheet) setSheet(null);
      else if (openId) setOpenId(null);
      else onClose();
    };
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  }, [backRef, sheet, openId, onClose]);

  const doc = openId ? d.docs[openId] : null;
  const afterChange = () => { setSheet(null); d.reload(); };

  return (
    <div className="library-overlay" dir="rtl">
      {doc ? (
        <DocView id={openId} doc={doc} onBack={() => setOpenId(null)} onMenu={setSheet} onAsk={onAsk} canOcr={d.canOcr} zoomBackRef={zoomBackRef} />
      ) : (
        <div className="docs-screen">
          <div className="docs-top">
            <button type="button" className="library-icon" onClick={onClose} aria-label="رجوع"><BackIcon /></button>
            <h2>وثائقي</h2>
          </div>
          <div className="docs-body">
            <input className="addbook-input docs-search" value={d.query} onChange={(e) => d.setQuery(e.target.value)} placeholder="ابحث في العناوين والملاحظات…" aria-label="بحث" dir="rtl" />
            <div className="docs-chips">
              {KINDS.map(([k, label]) => (
                <button key={k} type="button" className={`docs-chip${d.kind === k ? ' is-on' : ''}`} onClick={() => d.setKind(k)}>{label} {d.counts[k] || 0}</button>
              ))}
            </div>
            <div className="docs-chips">
              {d.folders.map((f) => (
                <button key={f} type="button" className={`docs-chip${d.folder === f ? ' is-on' : ''}`} onClick={() => d.setFolder(d.folder === f ? '' : f)}>📁 {f}</button>
              ))}
              <button type="button" className="docs-chip" onClick={() => setSheet('folders')}>{d.folders.length ? '✎ المجلدات' : '+ مجلد'}</button>
            </div>
            {d.error && <p className="addbook-warn">{DOC_ERRORS[d.error] || DOC_ERRORS.error}</p>}
            {!d.loading && !d.error && !d.groups.length && <p className="addbook-hint docs-empty">{d.counts.all ? 'لا نتائج.' : 'لا وثائق بعد — «+» لإضافة PDF أو صورة أو Word.'}</p>}
            {d.groups.map((g) => (
              <section key={g.label} className="docs-group">
                <h3>{g.label}</h3>
                {g.docs.map((x) => <DocRow key={x.id} doc={x} onOpen={setOpenId} />)}
              </section>
            ))}
          </div>
          <button type="button" className="docs-fab" onClick={() => setSheet('add')} aria-label="أضف وثيقة"><PlusIcon /></button>
        </div>
      )}

      {sheet === 'add' && <DocsAddSheet folders={d.folders} defaultFolder={d.folder} onClose={() => setSheet(null)} onAdded={afterChange} />}
      {sheet === 'folders' && <DocsFoldersSheet folders={d.folders} onSave={d.setFolders} onClose={() => setSheet(null)} />}
      {(sheet === 'edit' || sheet === 'delete') && doc && (
        <DocEditSheet id={openId} doc={doc} folders={d.folders} mode={sheet} onClose={() => setSheet(null)} onChanged={afterChange} onDeleted={() => { setOpenId(null); afterChange(); }} />
      )}
    </div>
  );
}
