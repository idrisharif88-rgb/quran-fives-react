import { useRef } from 'react';

const HOLD_MS = 550;
const MOVE_PX = 10;

/**
 * ضغطة طويلة على بطاقة (كتاب أُضيف من الهاتف) تفتح قائمته، واللمسة العادية تبقى كما هي.
 * props(item) يعيد خصائص الزرّ؛ onLong(item) عند الضغط الطويل.
 */
export default function useLongPressCard(onLong) {
  const timer = useRef(null);
  const fired = useRef(false);
  const start = useRef(null);
  const clear = () => { clearTimeout(timer.current); timer.current = null; };

  return (item, onTap) => ({
    onPointerDown: (e) => {
      fired.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      clear();
      timer.current = setTimeout(() => { fired.current = true; onLong(item); }, HOLD_MS);
    },
    onPointerMove: (e) => {
      if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > MOVE_PX) clear();
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onContextMenu: (e) => e.preventDefault(),
    onClick: () => { if (!fired.current) onTap(); },
  });
}
