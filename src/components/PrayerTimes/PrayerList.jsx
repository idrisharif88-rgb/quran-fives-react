import { ALERT_TYPES, PRAYER_GROUPS } from '../../constants/prayerSlots';
import { typeOf } from '../../utils/prayerAlerts';
import { clockText } from '../../utils/sayeghTimes';
import { PRAYER_ICONS } from './prayerIcons';

/** أوقات اليوم في مجموعاتها. onAlert(وقت) من جرسه؛ بلا onAlert (الموقع) لا أجراس */
export default function PrayerList({ times, tz, nextId, settings, onAlert }) {
  return PRAYER_GROUPS.map((group) => (
    <section key={group.title} className="pt-card" aria-label={group.title}>
      {group.slots.map((slot) => {
        const type = typeOf(settings, slot.id);
        return (
          <div key={slot.id} className={`pt-row ${slot.main ? 'is-main' : ''} ${slot.id === nextId ? 'is-next' : ''}`}>
            <span>{slot.name}</span>
            <time>{clockText(times[slot.id], tz)}</time>
            {onAlert && (
              <button type="button" className={type === 'off' ? 'is-off' : ''} onClick={() => onAlert(slot)} aria-label={`${slot.name}: ${ALERT_TYPES[type].name}`}>
                {PRAYER_ICONS[type]}
              </button>
            )}
          </div>
        );
      })}
    </section>
  ));
}
