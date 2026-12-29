import { NUH_GOAL, nuhProgress } from '../../utils/nuh';

const R = 88;
const ROUND = 2 * Math.PI * R;
const dateText = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
};

/** الحلقة: كم قراءة من 365، وكم بقي، ومتى تكتمل */
export default function NuhProgress({ store, night }) {
  const { count, left, done, endsOn } = nuhProgress(store, night);
  return (
    <section className="nuh-card nuh-progress" aria-label={`${count} من ${NUH_GOAL}`}>
      <div className="nuh-ring">
        <svg viewBox="0 0 210 210" aria-hidden="true">
          <g fill="none" strokeWidth="14" transform="rotate(-90 105 105)">
            <circle className="nuh-ring-track" cx="105" cy="105" r={R} />
            {count > 0 && <circle className="nuh-ring-value" cx="105" cy="105" r={R} strokeDasharray={`${(ROUND * count) / NUH_GOAL} ${ROUND}`} />}
          </g>
        </svg>
        <div><b>{count}</b><small>من {NUH_GOAL}</small></div>
      </div>
      <p>{done ? 'اكتملت القراءات، تقبّل الله' : `بقي ${left} · تكتمل ${dateText(endsOn)} إن لم تفُتك ليلة`}</p>
    </section>
  );
}
