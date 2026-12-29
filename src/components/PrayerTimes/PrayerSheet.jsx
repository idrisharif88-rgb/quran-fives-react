/** ورقة من الأسفل: خيارات «مواقيت الصلاة» */
export default function PrayerSheet({ title, onClose, children }) {
  return (
    <div className="pt-scrim" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pt-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <h3>{title}</h3>
        <div className="pt-sheet-body">{children}</div>
        <button type="button" className="pt-done" onClick={onClose}>تمّ</button>
      </div>
    </div>
  );
}

export function PrayerOption({ on, label, hint, icon, onClick }) {
  return (
    <button type="button" className="pt-option" aria-pressed={on} onClick={onClick}>
      {icon}<span>{label}</span>{hint && <small>{hint}</small>}
    </button>
  );
}
