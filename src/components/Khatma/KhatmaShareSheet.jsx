import { useEffect, useState } from 'react';
import ActionSheet from '../SignOut/ActionSheet';
import { CARD_STYLES, drawKhatmaCard } from '../../utils/khatmaCard';
import { shareImageBlob } from '../../utils/shareBlob';
import './KhatmaSheets.css';

const PREFS_KEY = 'quran-fives-khatma-card-v1';   // إعداد جهاز: آخر شكل اختاره
const DEFAULTS = { style: 'green', showIntention: true, showTime: true };

function readPrefs() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREFS_KEY)) }; } catch { return DEFAULTS; }
}

function CheckRow({ label, checked, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="khatma-sheet-row" onClick={() => onChange(!checked)}>
      <span>{label}</span>
      <span className="khatma-sheet-switch" aria-hidden="true"><span /></span>
    </button>
  );
}

// مشاركة ختمة: الصورة نفسها تُعرض قبل إرسالها، مع شكلها وما يظهر فيها.
export default function KhatmaShareSheet({ khatma, number, onClose }) {
  const [prefs, setPrefs] = useState(readPrefs);
  const [image, setImage] = useState(null);   // { blob, url }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { style, showIntention, showTime } = prefs;
  const intention = showIntention ? (khatma.intention || '').trim() : '';

  useEffect(() => {
    let live = true;
    let url = null;
    (async () => {
      const canvas = await drawKhatmaCard(document.createElement('canvas'), khatma.timestamp, { style, number, intention, showTime });
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!live) return;
      if (!blob) { setError('تعذّر إنشاء الصورة'); return; }
      url = URL.createObjectURL(blob);
      setImage({ blob, url });
    })().catch(() => { if (live) setError('تعذّر إنشاء الصورة'); });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [khatma.timestamp, style, number, intention, showTime]);

  const change = (patch) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(next)); } catch { /* تجاهل */ }
  };

  const share = async () => {
    if (!image || busy) return;
    setBusy(true);
    setError('');
    try {
      if (await shareImageBlob(image.blob, { name: 'khatma.png', title: 'ختمة القرآن الكريم' })) onClose();
    } catch {
      setError('تعذّرت المشاركة — حاول مرّة أخرى');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ActionSheet label="مشاركة الختمة" onDismiss={onClose}>
      <div className="khatma-sheet-head">
        <h4>مشاركة الختمة</h4>
        <button type="button" className="khatma-sheet-close" onClick={onClose} aria-label="إغلاق">✕</button>
      </div>
      <div className="khatma-sheet-card">
        {image && <img src={image.url} alt="صورة الختمة كما ستُرسل" />}
      </div>
      <div className="khatma-sheet-styles" role="group" aria-label="شكل الصورة">
        {CARD_STYLES.map((s) => (
          <button key={s.id} type="button" aria-pressed={s.id === style} onClick={() => change({ style: s.id })}>{s.label}</button>
        ))}
      </div>
      {khatma.intention?.trim() && <CheckRow label="أظهر النية" checked={showIntention} onChange={(v) => change({ showIntention: v })} />}
      <CheckRow label="أظهر الوقت" checked={showTime} onChange={(v) => change({ showTime: v })} />
      {error && <div className="khatma-sheet-error" role="alert">{error}</div>}
      <button type="button" className="action-sheet-btn primary khatma-sheet-go" onClick={share} disabled={!image || busy}>شارك الصورة</button>
    </ActionSheet>
  );
}
