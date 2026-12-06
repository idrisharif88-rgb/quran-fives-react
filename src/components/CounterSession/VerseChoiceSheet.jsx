import { bySurah } from '../../utils/pageVerses';

const BOOK = <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M2 5c3-1 7-1 10 1v14c-3-2-7-2-10-1z" /><path d="M22 5c-3-1-7-1-10 1v14c3-2 7-2 10-1z" /></svg>;

// ورقة سفلية: أرقام آيات الصفحة للاختيار، و«اختر من الصفحة»، و«تخطَّ»
export default function VerseChoiceSheet({ title, page, verses, onPick, onOpenPage, onSkip, skipText }) {
  const groups = bySurah(verses);
  return (
    <div className="cs-layer" role="dialog" aria-modal="true" aria-label={title}>
      <div className="cs-scrim" aria-hidden="true" />
      <div className="cs-sheet" dir="rtl">
        <span className="cs-handle" aria-hidden="true" />
        <h2 className="cs-title">{title}</h2>
        <p className="cs-sub">صفحة {page} · اضغط رقم الآية</p>
        {groups.map((g) => (
          <div key={g.surah} className="cs-group">
            {groups.length > 1 && <span className="cs-group-name">سورة {g.name}</span>}
            <div className="cs-chips">
              {g.verses.map((v) => (
                <button key={v.i} type="button" className="cs-chip" onClick={() => onPick(v)} aria-label={`${g.name} ${v.a}`}>{v.a}</button>
              ))}
            </div>
          </div>
        ))}
        <button type="button" className="cs-outline" onClick={onOpenPage}>{BOOK} اختر من الصفحة</button>
        <button type="button" className="cs-text-btn" onClick={onSkip}>{skipText}</button>
      </div>
    </div>
  );
}
