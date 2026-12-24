import { bySurah } from '../../utils/pageVerses';
import LastRecordedRow from './LastRecordedRow';

const BOOK = <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M2 5c3-1 7-1 10 1v14c-3-2-7-2-10-1z" /><path d="M22 5c-3-1-7-1-10 1v14c3-2 7-2 10-1z" /></svg>;

// ورقة سفلية: أرقام آيات الصفحة للاختيار، و«اختر من الصفحة»، و«تخطَّ».
// كل الآيات مقروءة: لا شيء يُختار، فيحلّ محلّه زرّ الصفحة التالية (nextPage، أو null في آخر العدّاد).
// recorded: آخر آية مسجّلة والتي بعدها، فوق الأرقام مع «أكمل من».
// الآية المقروءة (read) باهتة معطَّلة؛ notice سطر «حُفظت N آية» بعد تبديل القسم.
export default function VerseChoiceSheet({ title, page, verses, onPick, onOpenPage, onSkip, skipText, sub = '', notice = '', nextPage = null, onNextPage, recorded = null, onResume }) {
  const groups = bySurah(verses);
  const anyRead = verses.some((v) => v.read);
  const allRead = verses.every((v) => v.read);
  return (
    <div className="cs-layer" role="dialog" aria-modal="true" aria-label={title}>
      <div className="cs-scrim" aria-hidden="true" />
      <div className="cs-sheet" dir="rtl">
        <span className="cs-handle" aria-hidden="true" />
        <h2 className="cs-title">{title}</h2>
        <p className="cs-sub">صفحة {page} · {sub || (allRead ? 'قرأتَ كل آياتها في هذه الختمة' : 'اضغط رقم الآية')}</p>
        {notice && <p className="cs-notice" role="status">✓ {notice}</p>}
        {recorded && <LastRecordedRow last={recorded.last} next={recorded.next} onResume={onResume} />}
        {groups.map((g) => (
          <div key={g.surah} className="cs-group">
            {groups.length > 1 && <span className="cs-group-name">سورة {g.name}</span>}
            <div className="cs-chips">
              {g.verses.map((v) => (
                <button
                  key={v.i}
                  type="button"
                  className={`cs-chip${v.read ? ' is-read' : ''}`}
                  disabled={v.read}
                  onClick={() => onPick(v)}
                  aria-label={`${g.name} ${v.a}${v.read ? ' — مقروءة' : ''}`}
                >{v.a}</button>
              ))}
            </div>
          </div>
        ))}
        {anyRead && !allRead && <p className="cs-legend">الأرقام الباهتة قرأتَها في هذه الختمة</p>}
        {allRead
          ? nextPage && <button type="button" className="cs-primary" onClick={onNextPage}>انتقل إلى الصفحة {nextPage}</button>
          : <button type="button" className="cs-outline" onClick={onOpenPage}>{BOOK} اختر من الصفحة</button>}
        <button type="button" className="cs-text-btn" onClick={onSkip}>{skipText}</button>
      </div>
    </div>
  );
}
