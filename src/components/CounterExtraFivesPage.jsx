import { SURAH_METADATA } from '../data/quranConstants';
import VerseGlobe from './VerseGlobe/VerseGlobe';
import './CounterExtraFivesPage.css';

const BACK = <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>;

// صفحة «بقية الخماسيات» من أيقونة «+N» على دائرة العدّاد: الخماسيات الزائدة وحدها، أرضاً تدور
// وتحتها اسم السورة. الضغط يفتح الخماسية، و← أو رجوع الهاتف (backRef في CounterFivesMarks) يعيد إلى العدّاد.
export default function CounterExtraFivesPage({ page, marks, instant = false, onOpen, onBack }) {
  return (
    <div className={`extra-fives-page${instant ? ' is-instant' : ''}`} role="dialog" aria-modal="true" aria-label="بقية الخماسيات" dir="rtl">
      <header className="extra-fives-bar">
        <button type="button" className="extra-fives-back" onClick={onBack} aria-label="رجوع إلى العدّاد">{BACK}</button>
        <div>
          <h2 className="extra-fives-title">بقية الخماسيات</h2>
          <span className="extra-fives-sub">صفحة {page} · {marks.length}</span>
        </div>
      </header>
      <div className="extra-fives-grid">
        {marks.map((m) => {
          const name = SURAH_METADATA[m.surah - 1].name;
          return (
            <button key={`${m.surah}:${m.ayah}`} type="button" className="extra-fives-item" onClick={() => onOpen(m)} aria-label={`${name} ${m.ayah}`}>
              <VerseGlobe number={m.ayah} lines={false} className="extra-fives-globe" />
              <span className="extra-fives-name">{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
