import MoreMenuItemContent from './MoreMenuItemContent';

// زرّ «المزيد» وقائمته، و«الخط» تحته (children). نُقلت من App.jsx (2026-12-21).
// wrapperRef: App يغلق القائمة عند الضغط خارجها. isActive / labelOf: حالة الصفّ ونصّه من App.
export default function MoreMenu({ wrapperRef, open, onToggle, options, isActive, labelOf, onPick, children }) {
  return (
    <div className="icon-wrapper" ref={wrapperRef}>
      <button
        className="action-icon"
        title="المزيد"
        onClick={onToggle}
        style={{ backgroundColor: open ? 'var(--app-warn)' : '' }}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="2.2" />
          <circle cx="12" cy="12" r="2.2" />
          <circle cx="12" cy="19" r="2.2" />
        </svg>
      </button>
      {open && (
        <div className="ayah-menu-popover more-menu-popover more-menu-list" dir="rtl" style={{ minWidth: '180px' }}>
          {options.map(option => (
            <button
              key={`more-${option}`}
              type="button"
              className={`ayah-menu-item more-menu-row ${isActive(option) ? 'active' : ''}`}
              onClick={() => onPick(option)}
            >
              <MoreMenuItemContent option={option} label={labelOf(option)} />
            </button>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
