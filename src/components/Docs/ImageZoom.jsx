import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './ImageZoom.css';

// الصورة ملء الشاشة مع التكبير (معاينة الجولة ب، 2026-12-14): قرصة بإصبعين، نقرتان للتكبير والعودة،
// السحب للتنقّل وهي مكبّرة، وأزرار − ⤢ +. ✕ أو زرّ الرجوع (backRef) يغلق.
const MIN = 1;
const MAX = 5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const svg = (d, w = 3) => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

export default function ImageZoom({ src, title, onClose, backRef }) {
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const lastTap = useRef(0);

  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = onClose;
    return () => { if (backRef.current === onClose) backRef.current = null; };
  }, [backRef, onClose]);

  const set = (s, x, y) => {
    const scale = clamp(s, MIN, MAX);
    setView(scale === 1 ? { s: 1, x: 0, y: 0 } : { s: scale, x, y });
  };
  const zoomBy = (f) => set(view.s * f, view.x * f, view.y * f);

  const down = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    if (pts.length === 2) {
      gesture.current = { dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), start: view };
    } else if (pts.length === 1) {
      const now = Date.now();
      if (now - lastTap.current < 300) { set(view.s > 1 ? 1 : 2.5, 0, 0); lastTap.current = 0; gesture.current = null; return; }
      lastTap.current = now;
      gesture.current = { pan: { x: e.clientX, y: e.clientY }, start: view };
    }
  };
  const move = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    const pts = [...pointers.current.values()];
    if (pts.length === 2 && g.dist) {
      const f = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) / g.dist;
      set(g.start.s * f, g.start.x * f, g.start.y * f);
    } else if (pts.length === 1 && g.pan && g.start.s > 1) {
      set(g.start.s, g.start.x + e.clientX - g.pan.x, g.start.y + e.clientY - g.pan.y);
    }
  };
  const up = (e) => {
    pointers.current.delete(e.pointerId);
    gesture.current = pointers.current.size === 1
      ? { pan: [...pointers.current.values()][0], start: view }
      : null;
  };

  return createPortal(
    <div className="image-zoom" role="dialog" aria-label={title} dir="rtl">
      <div className="image-zoom-bar">
        <button type="button" onClick={onClose} aria-label="أغلق">{svg(<path d="M6 6l12 12M18 6L6 18" />)}</button>
        <span>{title}</span>
        <span className="image-zoom-gap" />
      </div>
      <div className="image-zoom-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <img src={src} alt={title} draggable={false} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }} />
      </div>
      <p className="image-zoom-hint">نقرتان للتكبير · قرصة بإصبعين · اسحب للتنقّل</p>
      <div className="image-zoom-tools">
        <button type="button" onClick={() => zoomBy(1 / 1.5)} disabled={view.s <= MIN} aria-label="صغّر">{svg(<path d="M6 12h12" />)}</button>
        <button type="button" onClick={() => set(1, 0, 0)} aria-label="الحجم الأصلي">{svg(<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />)}</button>
        <button type="button" onClick={() => zoomBy(1.5)} disabled={view.s >= MAX} aria-label="كبّر">{svg(<path d="M12 6v12M6 12h12" />)}</button>
      </div>
    </div>,
    document.body,
  );
}
