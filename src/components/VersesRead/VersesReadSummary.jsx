import { weekday } from '../../utils/readDates';
import { CHEVRON } from './icons';

// البطاقة المطويّة (اليوم والمجموع) وتفاصيلها: الأرقام الأربعة وأعمدة آخر 7 أيام
export default function VersesReadSummary({ stats: s, open, onToggle }) {
  const max = Math.max(1, ...s.last7.map((d) => d.n));
  return (
    <>
      <button type="button" className={`vr-card ${open ? 'is-open' : ''}`} onClick={onToggle} aria-expanded={open}>
        <span className="vr-cell"><strong>{s.today}</strong><small>اليوم</small></span>
        <span className="vr-cell"><strong>{s.total}</strong><small>المجموع</small></span>
        <span className="vr-chevron">{CHEVRON}</span>
      </button>
      {open && (
        <div className="vr-details">
          <div className="vr-grid">
            <span className="vr-tile"><strong>{s.week}</strong><small>آخر 7 أيام</small></span>
            <span className="vr-tile"><strong>{s.month}</strong><small>هذا الشهر</small></span>
            <span className="vr-tile"><strong>{s.streak}</strong><small>أيام متتالية</small></span>
            <span className="vr-tile"><strong>{s.best ? s.best.n : 0}</strong><small>أفضل يوم</small></span>
          </div>
          <div className="vr-chart" aria-label="آخر 7 أيام">
            {s.last7.map((d) => (
              <span key={d.day} className="vr-col">
                <em>{d.n || ''}</em>
                <i style={{ height: `${(d.n / max) * 100}%` }} />
                <small>{weekday(d.day)}</small>
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
