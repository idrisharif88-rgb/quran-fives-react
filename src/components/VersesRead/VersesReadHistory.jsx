import { fullDay } from '../../utils/readDates';
import DayPlaces from './DayPlaces';
import { CHECK } from './icons';

// سجلّ الأيام: العدد، وتحته من أين بدأ وأين توقّف. في وضع التحديد كل صفّ مربّع اختيار (role=checkbox)
export default function VersesReadHistory({ history, places, selecting, selected, onToggle }) {
  if (!history.length) return <p className="vr-empty">لا قراءة مسجّلة بعد — اختر آية البدء والتوقّف في العدّاد.</p>;
  return (
    <ul className={`vr-history ${selecting ? 'is-selecting' : ''}`}>
      {history.map((d) => {
        const on = selected.has(d.day);
        const body = (
          <>
            {selecting && <span className={`vr-check ${on ? 'is-on' : ''}`} aria-hidden="true">{on && CHECK}</span>}
            <span className="vr-day">{fullDay(d.day)}</span>
            <strong>{d.n} آية</strong>
          </>
        );
        return (
          <li key={d.day}>
            {selecting
              ? <button type="button" role="checkbox" aria-checked={on} className={`vr-row ${on ? 'is-on' : ''}`} onClick={() => onToggle(d.day)}>{body}</button>
              : <><div className="vr-row">{body}</div><DayPlaces places={places[d.day]} /></>}
          </li>
        );
      })}
    </ul>
  );
}
