import { SURAH_METADATA } from '../../data/quranConstants';
import { pageOfVerse } from '../../utils/versePage';
import { versesText } from '../../utils/missedVerses';
import './MissedVerses.css';

const ref = (v) => `${SURAH_METADATA[v.s - 1].name} ${v.a}`;

function End({ label, verse }) {
  return (
    <div className="mv-end">
      <span>{label}</span>
      <strong>{ref(verse)}</strong>
      <span>صفحة {pageOfVerse(verse.s, verse.a)}</span>
    </div>
  );
}

// بدءٌ بعد آخر آية مسجّلة: كم آية بينهما، وهل تُحسب؟ لا يُضاف شيء بلا «نعم»
export default function MissedVersesSheet({ gap, start, onCount, onSkip, onBack }) {
  const title = 'هل قرأتَ ما بينهما؟';
  const to = gap.count === 1 ? '' : ` إلى ${gap.to.s === gap.from.s ? gap.to.a : ref(gap.to)}`;
  return (
    <div className="cs-layer" role="dialog" aria-modal="true" aria-label={title}>
      <div className="cs-scrim" aria-hidden="true" />
      <div className="cs-sheet" dir="rtl">
        <span className="cs-handle" aria-hidden="true" />
        <h2 className="cs-title">{title}</h2>
        <p className="cs-sub">{versesText(gap.count)} لم تُحسب، من {ref(gap.from)}{to}</p>
        <div className="mv-path">
          <End label="آخر توقّف" verse={gap.last} />
          <div className="mv-gap" aria-hidden="true"><b>{gap.count}</b></div>
          <End label="تبدأ الآن" verse={start} />
        </div>
        <button type="button" className="cs-primary" onClick={onCount}>نعم، احسبها</button>
        <button type="button" className="cs-outline" onClick={onSkip}>لا، ابدأ من {start.a} فقط</button>
        <button type="button" className="cs-text-btn" onClick={onBack}>رجوع</button>
      </div>
    </div>
  );
}
