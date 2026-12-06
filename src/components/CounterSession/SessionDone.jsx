import { SURAH_METADATA } from '../../data/quranConstants';

const ref = (v) => `${SURAH_METADATA[v.s - 1].name} ${v.a}`;

// الختام: حلقة ذهبية تدور حول العدد ثم «قرأتَ اليوم N آية»
export default function SessionDone({ count, today, start, stop, onDone }) {
  return (
    <div className="cs-done" role="dialog" aria-modal="true" aria-label="ختام الجلسة" dir="rtl">
      <div className="cs-ring">
        <svg viewBox="0 0 260 260" aria-hidden="true">
          <circle className="cs-ring-track" cx="130" cy="130" r="118" />
          <circle className="cs-ring-fill" cx="130" cy="130" r="118" />
        </svg>
        <span className="cs-ring-num">{count}</span>
      </div>
      <div className="cs-done-text">
        {count > 0 ? (
          <>
            <span className="cs-done-small">ما شاء الله</span>
            <strong className="cs-done-big">قرأتَ اليوم {today} آية</strong>
            <span className="cs-done-small">هذه الجلسة {count} آية: من {ref(start)} إلى {ref(stop)}</span>
          </>
        ) : (
          <strong className="cs-done-big">لم تُحسب آيات في هذه الجلسة</strong>
        )}
        <button type="button" className="cs-primary" onClick={onDone}>تم</button>
      </div>
    </div>
  );
}
