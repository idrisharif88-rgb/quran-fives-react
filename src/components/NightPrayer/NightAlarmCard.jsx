import useNightAlarm from '../../hooks/useNightAlarm';
import { openPhoneAlarms, sameAlarm } from '../../utils/nightAlarm';
import { SHORT_DAYS } from './answers';

const MESSAGES = {
  ok: 'ضُبط المنبّه في ساعة الهاتف',
  replaced: 'ضُبط المنبّه الجديد. احذف القديم من ساعة الهاتف',
  failed: 'تعذّر فتح ساعة الهاتف',
};

/** «منبّه القيام»: يظهر في تطبيق أندرويد وحده (canSetAlarm) */
export default function NightAlarmCard({ onMessage }) {
  const { alarm, setTime, toggleNight, apply } = useNightAlarm();
  const isSet = sameAlarm(alarm, alarm.last);
  return (
    <section className="np-card" aria-labelledby="np-alarm-title">
      <h3 id="np-alarm-title">منبّه القيام</h3>
      <p className="np-hint">{alarm.last ? `آخر ما ضُبط: ${alarm.last.time}` : 'يُضبط في ساعة الهاتف'}</p>
      <input type="time" className="np-time" value={alarm.time} onChange={(e) => setTime(e.target.value)} aria-label="وقت المنبّه" />
      <div className="np-days" role="group" aria-label="ليالي المنبّه">
        {SHORT_DAYS.map((d, i) => (
          <button key={d} type="button" aria-pressed={alarm.nights.includes(i)} onClick={() => toggleNight(i)}>{d}</button>
        ))}
      </div>
      <button type="button" className="np-primary" disabled={!alarm.nights.length} onClick={() => onMessage(MESSAGES[apply()])}>
        {isSet ? 'اضبطه مرّة أخرى' : 'اضبط المنبّه'}
      </button>
      <button type="button" className="np-link" onClick={() => { if (!openPhoneAlarms()) onMessage(MESSAGES.failed); }}>افتح منبّهات الهاتف</button>
    </section>
  );
}
