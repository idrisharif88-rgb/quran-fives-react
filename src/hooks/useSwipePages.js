import { useEffect, useRef } from 'react';
import { swipeAxis, swipeOffset, swipeResult } from '../utils/swipeDecision';

const OUT = 130;   // مللي ثانية: خروج الصفحة ثم دخول التالية

/**
 * الصفحة تتبع الإصبع أفقياً ثم تنتقل. يُعلَّق ref على ما يتحرّك (touch-action: pan-y في CSS، فيبقى التمرير للمتصفّح).
 * can: { next, prev } هل من صفحة؛ onGo('next' | 'prev'). لا سحب والنصّ محدّد أو بإصبعين.
 */
export default function useSwipePages({ can, onGo }) {
  const ref = useRef(null);
  const live = useRef({ can, onGo });
  useEffect(() => { live.current = { can, onGo }; });

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let start = null; let axis = null; let dx = 0; let timer = 0;
    const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const place = (x, ms = 0) => {
      el.style.transition = ms && !still() ? `transform ${ms}ms ease-out` : 'none';
      el.style.transform = x ? `translateX(${x}px)` : '';
    };
    const down = (e) => {
      if (timer || e.touches.length !== 1 || !window.getSelection()?.isCollapsed) { start = null; return; }
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY }; axis = null; dx = 0;
    };
    const move = (e) => {
      if (!start) return;
      if (e.touches.length !== 1 || !window.getSelection()?.isCollapsed) { cancel(); return; }
      dx = e.touches[0].clientX - start.x;
      axis ||= swipeAxis(dx, e.touches[0].clientY - start.y);
      if (axis === 'y') start = null;
      else if (axis === 'x') place(swipeOffset(dx, live.current.can));
    };
    const up = () => {
      if (!start || axis !== 'x') { start = null; return; }
      start = null;
      const side = swipeResult(dx, live.current.can);
      if (!side) { place(0, OUT); return; }
      const w = (el.clientWidth || window.innerWidth) * Math.sign(dx);
      place(w, OUT);
      timer = setTimeout(() => {
        live.current.onGo(side);
        place(-w);
        void el.offsetWidth;   // يُثبّت الموضع الجديد قبل أن تنزلق الصفحة داخلة
        place(0, OUT);
        timer = 0;
      }, still() ? 0 : OUT);
    };
    const cancel = () => { if (start) { start = null; place(0, OUT); } };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    el.addEventListener('touchend', up);
    el.addEventListener('touchcancel', cancel);
    return () => {
      clearTimeout(timer);
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', up);
      el.removeEventListener('touchcancel', cancel);
    };
  }, []);

  return ref;
}
