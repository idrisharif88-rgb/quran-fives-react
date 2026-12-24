// زرّ «المزيد» في الأعلى، و«الخط» تحته (children). الصفحة نفسها في MorePage.jsx.
// wrapperRef: App يغلق «الخط» عند الضغط خارجه.
export default function MoreMenu({ wrapperRef, open, onOpen, children }) {
  return (
    <div className="icon-wrapper" ref={wrapperRef}>
      <button type="button" className="action-icon" title="المزيد" aria-haspopup="dialog" aria-expanded={open} onClick={onOpen}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="2.2" />
          <circle cx="12" cy="12" r="2.2" />
          <circle cx="12" cy="19" r="2.2" />
        </svg>
      </button>
      {children}
    </div>
  );
}
