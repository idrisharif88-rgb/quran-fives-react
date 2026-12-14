import { useEffect, useState } from 'react';
import { fetchDocThumb } from '../../utils/docsApi';

const LABEL = { pdf: 'PDF', word: 'DOC', text: 'TXT', img: '' };
const size = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} م.ب` : `${Math.max(1, Math.round(b / 1024))} ك.ب`);
const TYPE = { pdf: 'PDF', img: 'صورة', word: 'Word', text: 'نصّ' };

// سطر وثيقة في القائمة: الصورة المصغّرة (الصورة أو أوّل صفحة PDF؛ اختيار المالك أ، 2026-12-14)
// أو علامة النوع، ثم العنوان، والمجلّد والنوع والحجم
export default function DocRow({ doc, onOpen }) {
  const [thumb, setThumb] = useState(null);
  useEffect(() => {
    if (doc.kind !== 'img' && doc.kind !== 'pdf') return undefined;
    let alive = true;
    fetchDocThumb(doc.id).then((u) => { if (alive) setThumb(u); });
    return () => { alive = false; };
  }, [doc.id, doc.kind]);
  return (
    <button type="button" className="docs-row" onClick={() => onOpen(doc.id)}>
      <span className={`docs-thumb is-${doc.kind}${thumb ? ' has-img' : ''}`}>{thumb ? <img src={thumb} alt="" /> : LABEL[doc.kind]}</span>
      <span className="docs-row-text">
        <b>{doc.title}</b>
        <small>{doc.folder ? `📁 ${doc.folder} · ` : ''}{TYPE[doc.kind]}{doc.text?.pages > 1 ? ` · ${doc.text.pages} صفحة` : ''} · {size(doc.size)}</small>
      </span>
    </button>
  );
}
