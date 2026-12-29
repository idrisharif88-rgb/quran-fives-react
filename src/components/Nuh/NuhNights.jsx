import { lastNights } from '../../utils/nuh';
import { nightName } from '../../utils/nightPrayer';

const LABEL = { read: 'مقروءة', missed: 'فاتت', open: 'لم تُقرأ بعد', before: 'لا علامة' };

/** آخر أسبوعين؛ الضغط على ليلة يضع علامتها أو يرفعها (نُسيت علامة) */
export default function NuhNights({ store, night, onToggle }) {
  return (
    <section className="nuh-card" aria-label="آخر أسبوعين">
      <h3>آخر أسبوعين</h3>
      <div className="nuh-nights">
        {lastNights(store, night).map((n) => (
          <button key={n.night} type="button" className={`is-${n.state}`} aria-pressed={n.state === 'read'}
            aria-label={`${nightName(n.night)} ${Number(n.night.slice(8))}، ${LABEL[n.state]}`} onClick={() => onToggle(n.night)}>
            {Number(n.night.slice(8))}<em aria-hidden="true">{n.state === 'read' ? '✓' : n.state === 'missed' ? '–' : ''}</em>
          </button>
        ))}
      </div>
    </section>
  );
}
