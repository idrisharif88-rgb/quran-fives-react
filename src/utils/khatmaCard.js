import { formatHijriDay } from './hijriFormat';

// صورة الختمة للمشاركة: 1080×1350 (4:5، المقاس الذي لا تقصّه تطبيقات التواصل).
// ثلاثة أشكال اختارها المالك (2026-12-22). ألوانها ثابتة عمداً: الصورة لا تتبع مظهر التطبيق.
export const CARD_STYLES = [
  { id: 'green', label: 'أخضر' },
  { id: 'white', label: 'أبيض' },
  { id: 'gold', label: 'ذهبي' },
];

const W = 1080;
const H = 1350;
const PAD = 84;
const PALETTE = {
  green: { bg: '#0c4a1e', text: '#ffffff', accent: '#e3bd57' },
  white: { bg: '#ffffff', text: '#0c3b18', accent: '#80600a', frame: '#0c4a1e' },
  gold: { bg: '#0c4a1e', text: '#ffffff', accent: '#e3bd57', band: '#e3bd57', bandText: '#0b3215' },
};
const ORDINALS = ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة'];
const VERSE = '﴿وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ﴾';
const TAJAWAL = 'Tajawal, Arial, sans-serif';

export const khatmaLabel = (number) => `الختمة ${ORDINALS[number] || number}`;

function timeLabel(ms) {
  const d = new Date(ms);
  return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() >= 12 ? 'م' : 'ص'}`;
}

/** يقسم النص إلى أسطر بعرض max، وما زاد على maxLines يُختم بـ«…» بدل أن يُقطع بصمت */
export function wrapLines(measure, text, max, maxLines = Infinity) {
  const lines = [];
  let current = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = current ? `${current} ${word}` : word;
    if (current && measure(next) > max) { lines.push(current); current = word; } else current = next;
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  let last = lines[maxLines - 1];
  while (last.includes(' ') && measure(`${last}…`) > max) last = last.slice(0, last.lastIndexOf(' '));
  return [...lines.slice(0, maxLines - 1), `${last}…`];
}

function drawBook(ctx, y, color) {
  ctx.save();
  ctx.translate(W / 2 - 84, y);
  ctx.scale(7, 7);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.lineJoin = 'round';
  ctx.stroke(new Path2D('M12 6C9 4 5.5 4 2.5 5v14c3-1 6.5-1 9.5 1 3-2 6.5-2 9.5-1V5C18.5 4 15 4 12 6zM12 6v14'));
  ctx.restore();
}

/** @param options { style, number, intention, showTime } — intention فارغة: لا سطر لها */
export async function drawKhatmaCard(canvas, timestamp, { style, number, intention, showTime }) {
  // الخطوط مرفقة بالتطبيق؛ إن تعذّر تحميلها رُسمت الصورة بخط النظام
  await Promise.all([`800 96px ${TAJAWAL}`, `700 60px ${TAJAWAL}`, `500 54px ${TAJAWAL}`, '400 62px Amiri']
    .map((font) => document.fonts.load(font, 'ختمة'))).catch(() => {});
  const p = PALETTE[style] ?? PALETTE.green;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  if (p.frame) {
    ctx.strokeStyle = p.frame;
    ctx.lineWidth = 28;
    ctx.strokeRect(14, 14, W - 28, H - 28);
  }

  const lines = (text, font, lineHeight, color, maxLines) => {
    ctx.font = font;
    const rows = wrapLines((t) => ctx.measureText(t).width, text, W - 2 * PAD, maxLines);
    return {
      height: rows.length * lineHeight,
      draw: (y) => {
        ctx.font = font;
        ctx.fillStyle = color;
        rows.forEach((row, i) => ctx.fillText(row, W / 2, y + (i + 0.5) * lineHeight));
      },
    };
  };

  const title = lines('ختمة القرآن الكريم', `800 104px ${TAJAWAL}`, 124, p.bandText ?? p.text);
  const label = lines(khatmaLabel(number), `700 66px ${TAJAWAL}`, 90, p.bandText ?? p.accent);
  const heading = { height: title.height + label.height, draw: (y) => { title.draw(y); label.draw(y + title.height); } };
  const blocks = [];
  let top = PAD;
  if (p.band) {
    ctx.fillStyle = p.band;
    ctx.fillRect(0, 0, W, heading.height + 150);
    heading.draw(80);
    top = heading.height + 150 + 60;
  } else {
    blocks.push({ height: 154, draw: (y) => drawBook(ctx, y - 14, p.accent) }, heading);
  }
  if (intention) blocks.push(lines(`النية: ${intention}`, `500 58px ${TAJAWAL}`, 82, p.text, 3));
  blocks.push(lines(VERSE, '400 64px Amiri, serif', 112, p.text));
  blocks.push(lines(`${formatHijriDay(timestamp)}${showTime ? ` · ${timeLabel(timestamp)}` : ''}`, `500 52px ${TAJAWAL}`, 70, p.text));
  blocks.push(lines('خماسيات', `700 48px ${TAJAWAL}`, 60, p.accent));

  // المسافات متساوية بين الأجزاء، فتبقى الصورة متوازنة بنيّة أو بدونها
  const free = H - PAD - top - blocks.reduce((sum, b) => sum + b.height, 0);
  const gap = Math.max(0, free / (blocks.length - 1));
  let y = top;
  for (const block of blocks) { block.draw(y); y += block.height + gap; }
  return canvas;
}
