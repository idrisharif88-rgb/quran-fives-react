import { useState } from 'react';
import { monthOf, nextMonth, nightDate, previousMonth } from '../../utils/nightCalendar';
import { nightName } from '../../utils/nightPrayer';
import { SHORT_DAYS, answerOf } from './answers';
import { LEFT, RIGHT } from './icons';

/**
 * شهر الليالي: لون وعلامة لكلّ جواب، وإطار متقطّع لما لا جواب له.
 * picking: اختيار ليلة البداية — تُفتح كلّ الليالي الماضية.
 */
export default function NightCalendar({ store, current, picking, onPick, onTogglePicking }) {
  const [shown, setShown] = useState(current);   // يوم في الشهر المعروض
  const month = monthOf(shown);
  const canGoBack = picking || (store.start && store.start < month.first);

  return (
    <section className="np-card" aria-label="تقويم الليالي">
      <header className="np-month">
        <button type="button" className="np-icon-btn" aria-label="الشهر السابق" disabled={!canGoBack} onClick={() => setShown(previousMonth(month).first)}>{RIGHT}</button>
        <h3 aria-live="polite">{month.title}</h3>
        <button type="button" className="np-icon-btn" aria-label="الشهر التالي" disabled={current <= month.last} onClick={() => setShown(nextMonth(month).first)}>{LEFT}</button>
      </header>
      <p className="np-hint">{picking ? 'اضغط أوّل ليلة بدأتَ فيها' : 'اضغط أي ليلة لتغييرها'}</p>

      <div className="np-grid">
        {SHORT_DAYS.map((d) => <small key={d} aria-hidden="true">{d}</small>)}
        {month.days.map(({ key, label }, i) => {
          const counted = store.start && key >= store.start && key <= current;
          const answer = counted ? answerOf(store.nights[key]) : undefined;
          const tone = answer?.tone ?? (counted ? 'is-open' : '');
          return (
            <button
              key={key}
              type="button"
              className={`np-day ${tone} ${key === current ? 'is-now' : ''}`}
              style={i === 0 ? { gridColumnStart: month.offset + 1 } : undefined}
              disabled={key > current || (!counted && !picking)}
              aria-label={`${nightName(key)} ${label} ${month.short}${counted ? `، ${answer?.label ?? 'بلا جواب'}` : ''}`}
              onClick={() => onPick(key)}
            >
              {label}
              {answer && <em aria-hidden="true">{answer.mark}</em>}
            </button>
          );
        })}
      </div>

      {store.start && (
        <button type="button" className="np-link" onClick={onTogglePicking}>
          {picking ? 'إلغاء' : `البداية: ${nightName(store.start)} ${nightDate(store.start)} · تغيير`}
        </button>
      )}
    </section>
  );
}
