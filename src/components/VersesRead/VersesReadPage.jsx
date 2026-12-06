import { useEffect, useState } from 'react';
import useVersesReadStats from '../../hooks/useVersesReadStats';
import './VersesReadPage.css';

const BACK = <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>;
const CHEVRON = <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;

const asDate = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d); };
const weekday = (day) => asDate(day).toLocaleDateString('ar', { weekday: 'short' });
const fullDay = (day) => asDate(day).toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long' });

// «الآيات المقروءة» (المالك، 2026-12-06): بطاقة مطويّة (اليوم والمجموع) تنفتح على التفاصيل:
// أرقام الأسبوع والشهر والأيام المتتالية وأفضل يوم، وأعمدة آخر 7 أيام، وسجلّ الأيام.
export default function VersesReadPage({ onClose, backRef }) {
  const s = useVersesReadStats();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = onClose;
    return () => { if (backRef.current === onClose) backRef.current = null; };
  }, [backRef, onClose]);

  const max = Math.max(1, ...s.last7.map((d) => d.n));
  return (
    <div className="vr-page" role="dialog" aria-modal="true" aria-label="الآيات المقروءة" dir="rtl">
      <header className="vr-bar">
        <button type="button" className="vr-back" onClick={onClose} aria-label="رجوع">{BACK}</button>
        <h2 className="vr-title">الآيات المقروءة</h2>
      </header>
      <div className="vr-scroll">
        <button type="button" className={`vr-card ${open ? 'is-open' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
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
            {s.history.length > 0 ? (
              <ul className="vr-history">
                {s.history.map((d) => (
                  <li key={d.day}><span>{fullDay(d.day)}</span><strong>{d.n} آية</strong></li>
                ))}
              </ul>
            ) : (
              <p className="vr-empty">لا قراءة مسجّلة بعد — اختر آية البدء والتوقّف في العدّاد.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
