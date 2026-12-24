import { BOOK_PATHS, GEM_PATH } from './splashContent';

// رسوم شاشة البداية نصوصَ SVG (بلا React): تُرسم قبل أن يُحمَّل التطبيق.

// نجمة ثمانية تدور، خمسة مدارات تجري حولها، والمصحف في وسطها بهوامش صغيرة.
// شبكة المصحف 64؛ يُصغَّر ويُوسَّط على مركز النجمة (32, 32). مركز حبره (32, 38.6).
const ORBITS = [
  [-30, 0, '60 240', 1.6],
  [6, 1, '50 250', 2.0],
  [42, 2, '42 258', 2.4],
  [78, 0, '36 264', 2.8],
  [114, 1, '30 270', 3.2],
];

export function artSvg(theme) {
  const orbits = ORBITS.map(([rot, color, dash, seconds]) => `
    <g transform="rotate(${rot} 32 32)"><ellipse class="splash-art__orbit" cx="32" cy="32" rx="46" ry="15"
      stroke="${theme.lines[color]}" stroke-width="1.8" stroke-dasharray="${dash}" style="animation-duration:1s,${seconds}s"/></g>`).join('');
  return `<svg class="splash-art" viewBox="-20 -20 104 104" aria-hidden="true">
    <defs><linearGradient id="splash-star" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${theme.star[0]}"/><stop offset="1" stop-color="${theme.star[1]}"/></linearGradient></defs>
    <g class="splash-art__star" opacity=".55" fill="url(#splash-star)">
      <rect x="6" y="6" width="52" height="52" rx="6"/><rect x="6" y="6" width="52" height="52" rx="6" transform="rotate(45 32 32)"/></g>
    ${orbits}
    <g transform="translate(32 32) scale(.78) translate(-32 -38.6)"><g class="splash-art__book">
      <path d="${BOOK_PATHS[0]}" stroke="${theme.book}" stroke-width="4" stroke-linejoin="round" fill="rgba(255,255,255,.06)"/>
      <path d="${BOOK_PATHS[1]}" stroke="${theme.book}" stroke-width="4" stroke-linecap="round"/></g></g>
    <path class="splash-art__gem" d="${GEM_PATH}" fill="${theme.gem}"/>
  </svg>`;
}

// الخمسة على الأرض: أنماطها في splashGlobe.css، مستقلّة عن أرقام الآيات
export function fiveGlobeSvg() {
  const land = [0, 24].map((o) => `<path d="M${4 + o} 15 q4 -3 8 0 t8 2 M${10 + o} 24 q3 3 7 1 t6 -3" stroke="#bff5d6" stroke-width="1.2" fill="none"/>`).join('');
  return `<span class="splash-globe splash-five-globe"><svg viewBox="0 0 42 42" aria-hidden="true">
    <defs><linearGradient id="splash-gs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5b301"/><stop offset=".5" stop-color="#f0567f"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
    <radialGradient id="splash-ge" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#3ee08a"/><stop offset=".55" stop-color="#0f7a43"/><stop offset="1" stop-color="#033d22"/></radialGradient>
    <clipPath id="splash-gc"><circle cx="21" cy="21" r="13"/></clipPath></defs>
    <g class="splash-globe-star" fill="url(#splash-gs)"><rect x="7" y="7" width="28" height="28" rx="3"/><rect x="7" y="7" width="28" height="28" rx="3" transform="rotate(45 21 21)"/></g>
    <circle cx="21" cy="21" r="13" fill="url(#splash-ge)"/>
    <g clip-path="url(#splash-gc)" opacity=".35"><g class="splash-globe-land">${land}</g></g>
    <g transform="rotate(-25 21 21)"><ellipse class="splash-globe-orbit" cx="21" cy="21" rx="20" ry="6" stroke="#f5b301" stroke-width="1.5" stroke-dasharray="30 90" style="animation-duration:2.4s"/></g>
    <g transform="rotate(35 21 21)"><ellipse class="splash-globe-orbit" cx="21" cy="21" rx="20" ry="6" stroke="#f0567f" stroke-width="1.5" stroke-dasharray="24 96" style="animation-duration:3s"/></g>
    <text class="splash-globe-number" x="21" y="26.3" direction="ltr" font-size="15">5</text>
  </svg></span>`;
}

// يوسّط حبر الرقم على مركز الأرض بالخطّ الفعليّ (كما في useInkCentre)
export function centreFive(root) {
  const t = root.querySelector('.splash-globe-number');
  const ctx = document.createElement('canvas').getContext('2d');
  if (!t || !ctx) return;
  const style = getComputedStyle(t);
  ctx.font = `${style.fontWeight} 100px ${style.fontFamily}`;
  const m = ctx.measureText('5');
  t.setAttribute('x', (21 + ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 200) * 15).toFixed(2));
  t.setAttribute('y', (21 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 200) * 15).toFixed(2));
}
