import { useEffect, useRef } from 'react';
import { SHARE, SELECT, TRASH } from './icons';

// قائمة ⋮ : شارك، حدّد أياماً للحذف، احذف الكل. تُغلق بالضغط خارجها
export default function VersesReadMenu({ hasData, onShare, onSelect, onDeleteAll, onClose }) {
  const first = useRef(null);
  useEffect(() => { first.current?.focus(); }, []);
  const item = (label, iconEl, onClick, danger = false, ref) => (
    <button type="button" role="menuitem" ref={ref} className={`vr-menu-item ${danger ? 'is-danger' : ''}`} onClick={() => { onClose(); onClick(); }}>
      {iconEl}<span>{label}</span>
    </button>
  );
  return (
    <>
      <div className="vr-menu-scrim" onClick={onClose} aria-hidden="true" />
      <div className="vr-menu" role="menu" aria-label="خيارات">
        {item('شارك', SHARE, onShare, false, first)}
        {hasData && item('حدّد أياماً للحذف', SELECT, onSelect)}
        {hasData && <span className="vr-menu-sep" role="separator" />}
        {hasData && item('احذف الكل', TRASH, onDeleteAll, true)}
      </div>
    </>
  );
}
