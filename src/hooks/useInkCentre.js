import { useLayoutEffect, useState } from 'react';

// يضع مركز «حبر» النصّ (لا صندوق السطر) على نقطة معيّنة داخل SVG.
// خطوط عربية مثل Tajawal تحمل فراغاً كبيراً فوق الأرقام، فالتوسيط بالسطر يُنزلها أو يرفعها.
// يقيس الرسم الفعلي بالخطّ نفسه (canvas measureText) ويعيد x و y لنقطة البداية.
const cache = new Map();

function measure(text, weight, family) {
  const key = `${weight}|${family}|${text}`;
  if (cache.has(key)) return cache.get(key);
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  ctx.font = `${weight} 100px ${family}`;
  const m = ctx.measureText(text);
  const r = {
    dx: (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 200,
    dy: (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 200,
  };
  cache.set(key, r);
  return r;
}

/** ref: عنصر <text>؛ cx, cy: المركز؛ fontSize: بوحدات SVG. */
export default function useInkCentre(ref, text, cx, cy, fontSize) {
  const [pos, setPos] = useState({ x: cx, y: cy + fontSize * 0.35 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let alive = true;
    const place = () => {
      if (!alive) return;
      const style = getComputedStyle(el);
      const r = measure(String(text), style.fontWeight, style.fontFamily);
      if (r) setPos({ x: cx + r.dx * fontSize, y: cy + r.dy * fontSize });
    };
    place();
    document.fonts?.ready?.then(place);
    return () => { alive = false; };
  }, [ref, text, cx, cy, fontSize]);

  return pos;
}
