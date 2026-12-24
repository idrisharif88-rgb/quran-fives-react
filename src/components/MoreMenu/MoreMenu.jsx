/** زرّ «المزيد» في الأعلى. الصفحة نفسها في MorePage.jsx */
export default function MoreMenu({ open, onOpen }) {
  return (
    <div className="icon-wrapper">
      <button type="button" className="action-icon" title="المزيد" aria-haspopup="dialog" aria-expanded={open} onClick={onOpen}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="2.2" />
          <circle cx="12" cy="12" r="2.2" />
          <circle cx="12" cy="19" r="2.2" />
        </svg>
      </button>
    </div>
  );
}
