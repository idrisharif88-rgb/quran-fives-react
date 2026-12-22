import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { calcHijriOffline } from './hijriFormat';

// صورة الختمة للمشاركة: تُرسم على canvas ثم تُشارك (أندرويد) أو تُشارك/تُنزَّل (الموقع).
// نُقلت من App.jsx كما هي (2026-12-22). setIsPreparingShare: ستارة «جارٍ تجهيز صورة الختمة…».
export async function shareKhatmaCard(k, khatmaList, setIsPreparingShare) {
  setIsPreparingShare(true);
  try {
  await document.fonts.ready;
  try {
    await Promise.all([
      document.fonts.load('bold 54px Tajawal'),
      document.fonts.load('28px Amiri'),
    ]);
  } catch { /* continue with system fonts if needed */ }

  const khatmaIndex = khatmaList.findIndex(item => item.id === k.id);
  const num = khatmaIndex >= 0 ? khatmaIndex + 1 : 1;
  const ORDINALS = ['','الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة'];
  const toAr = (n) => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
  const khatmaLabel = num <= 10 ? `الختمة ${ORDINALS[num]}` : `الختمة ${toAr(num)}`;
  const khatmaDate = new Date(k.timestamp);
  const [, hDay, hMonth, hYear] = calcHijriOffline(khatmaDate);
  // التاريخ والوقت على البطاقة بأرقام إنجليزية
  const hijriDate = `${hDay} ${hMonth} ${hYear} هـ`;
  const hour12 = khatmaDate.getHours() % 12 || 12;
  const timeLabel = `${hour12}:${String(khatmaDate.getMinutes()).padStart(2, '0')} ${khatmaDate.getHours() >= 12 ? 'pm' : 'am'}`;

  const rrect = (c, x, y, w, h, r) => {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  };
  const diamond = (c, cx, cy, r) => {
    c.beginPath();
    c.moveTo(cx, cy - r); c.lineTo(cx + r, cy);
    c.lineTo(cx, cy + r); c.lineTo(cx - r, cy);
    c.closePath();
  };
  const drawStar = (c, cx, cy, spikes, ro, ri) => {
    let a = -Math.PI / 2;
    const step = Math.PI / spikes;
    c.beginPath();
    c.moveTo(cx + ro * Math.cos(a), cy + ro * Math.sin(a));
    for (let i = 0; i < spikes; i++) {
      a += step; c.lineTo(cx + ri * Math.cos(a), cy + ri * Math.sin(a));
      a += step; c.lineTo(cx + ro * Math.cos(a), cy + ro * Math.sin(a));
    }
    c.closePath();
  };
  const wrapText = (c, text, maxW) => {
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    for (const word of words) {
      const test = cur ? `${cur} ${word}` : word;
      if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = word; }
      else { cur = test; }
    }
    if (cur) lines.push(cur);
    return lines;
  };

  const W = 600, H = 900;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  // Background
  ctx.fillStyle = '#1c3d0d';
  ctx.fillRect(0, 0, W, H);

  // Gold top bar
  ctx.fillStyle = '#c9a84c';
  ctx.fillRect(0, 0, W, 12);

  // Header bg
  ctx.fillStyle = '#152e09';
  ctx.fillRect(0, 12, W, 155);

  // Header bottom border
  ctx.strokeStyle = 'rgba(201,168,76,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 167); ctx.lineTo(W, 167); ctx.stroke();

  // Geometric ornament row
  ctx.strokeStyle = 'rgba(201,168,76,0.55)';
  ctx.lineWidth = 1;
  [60, 90, 120].forEach(x => { diamond(ctx, x, 42, 10); ctx.stroke(); });
  [480, 510, 540].forEach(x => { diamond(ctx, x, 42, 10); ctx.stroke(); });
  ctx.setLineDash([4, 8]);
  ctx.strokeStyle = 'rgba(201,168,76,0.3)';
  ctx.beginPath(); ctx.moveTo(140, 42); ctx.lineTo(282, 42); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(318, 42); ctx.lineTo(460, 42); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(201,168,76,0.75)';
  ctx.beginPath(); ctx.arc(300, 42, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(201,168,76,0.4)';
  ctx.beginPath(); ctx.arc(280, 42, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(320, 42, 3, 0, Math.PI * 2); ctx.fill();

  // App name
  ctx.fillStyle = '#c9a84c';
  ctx.font = 'bold 54px Tajawal, Arial';
  ctx.fillText('خماسيات', 300, 116);

  // Subtitle
  ctx.fillStyle = 'rgba(201,168,76,0.45)';
  ctx.font = '22px Tajawal, Arial';
  ctx.fillText('تطبيق القرآن الكريم', 300, 150);

  // Quran book icon
  const ic = { x: 272, y: 192, w: 56, h: 62, r: 6 };
  ctx.fillStyle = 'rgba(201,168,76,0.1)';
  rrect(ctx, ic.x, ic.y, ic.w, ic.h, ic.r); ctx.fill();
  ctx.strokeStyle = '#c9a84c'; ctx.lineWidth = 1.5;
  rrect(ctx, ic.x, ic.y, ic.w, ic.h, ic.r); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,168,76,0.3)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(300, ic.y + 4); ctx.lineTo(300, ic.y + ic.h - 4); ctx.stroke();
  ctx.fillStyle = 'rgba(201,168,76,0.5)';
  [0, 8, 16, 24].forEach(o => {
    ctx.fillRect(ic.x + 7, ic.y + 14 + o, 13, 2);
    ctx.fillRect(300 + 7, ic.y + 14 + o, 13, 2);
  });

  // Main title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Tajawal, Arial';
  ctx.fillText('ختمة القرآن الكريم', 300, 312);

  // Khatma badge
  ctx.font = '26px Tajawal, Arial';
  const bw = Math.max(ctx.measureText(khatmaLabel).width + 60, 180);
  const bx = 300 - bw / 2, by = 328, bh = 44;
  ctx.fillStyle = 'rgba(201,168,76,0.08)';
  rrect(ctx, bx, by, bw, bh, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(201,168,76,0.45)'; ctx.lineWidth = 1.5;
  rrect(ctx, bx, by, bw, bh, 22); ctx.stroke();
  ctx.fillStyle = '#d4b060';
  ctx.fillText(khatmaLabel, 300, by + 30);

  // Divider with star
  ctx.strokeStyle = 'rgba(201,168,76,0.2)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(80, 402); ctx.lineTo(270, 402); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(330, 402); ctx.lineTo(520, 402); ctx.stroke();
  ctx.fillStyle = 'rgba(201,168,76,0.55)';
  drawStar(ctx, 300, 402, 5, 9, 4); ctx.fill();

  // Dynamic content
  let curY = 448;

  if (k.intention) {
    ctx.fillStyle = '#d4b060';
    ctx.font = '22px Tajawal, Arial';
    ctx.fillText('النية', 300, curY); curY += 42;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '30px Tajawal, Arial';
    wrapText(ctx, k.intention, 460).slice(0, 2).forEach(line => {
      ctx.fillText(line, 300, curY); curY += 44;
    });
    curY += 10;
  }

  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.font = '24px Tajawal, Arial';
  ctx.fillText(`${hijriDate} — ${timeLabel}`, 300, curY); curY += 55;

  // Verse box
  const verseBoxX = 56, verseBoxW = 488;
  const verse = '﴿وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ﴾';
  ctx.font = '28px Amiri, serif';
  const verseLines = wrapText(ctx, verse, 420);
  const verseBoxH = verseLines.length * 48 + 62;
  const verseBoxY = curY;

  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  rrect(ctx, verseBoxX, verseBoxY, verseBoxW, verseBoxH, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(201,168,76,0.15)'; ctx.lineWidth = 1;
  rrect(ctx, verseBoxX, verseBoxY, verseBoxW, verseBoxH, 12); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,168,76,0.65)'; ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(verseBoxX + verseBoxW - 3, verseBoxY + 18);
  ctx.lineTo(verseBoxX + verseBoxW - 3, verseBoxY + verseBoxH - 18);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '28px Amiri, serif';
  verseLines.forEach((line, i) => { ctx.fillText(line, 300, verseBoxY + 46 + i * 48); });
  ctx.fillStyle = 'rgba(201,168,76,0.4)';
  ctx.font = '20px Tajawal, Arial';
  ctx.fillText('الإسراء: ٨٢', 300, verseBoxY + verseBoxH - 14);

  // Footer ornament
  ctx.strokeStyle = 'rgba(201,168,76,0.3)'; ctx.lineWidth = 0.9;
  [260, 300, 340].forEach(x => { diamond(ctx, x, H - 34, 7); ctx.stroke(); });
  ctx.fillStyle = 'rgba(201,168,76,0.18)';
  ctx.font = '16px Tajawal, Arial';
  ctx.fillText('خماسيات', 300, H - 18);

  // Gold bottom bar
  ctx.fillStyle = '#c9a84c';
  ctx.fillRect(0, H - 12, W, 12);

  // Share / download
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) { alert('تعذّر إنشاء الصورة'); return; }

  // ── Native Android/iOS via Capacitor ──────────────────────────────────
  if (Capacitor.isNativePlatform()) {
    try {
      const base64 = canvas.toDataURL('image/png').split(',')[1];
      const fileName = `khatma_${Date.now()}.png`;
      await Filesystem.writeFile({ path: fileName, data: base64, directory: Directory.Cache });
      const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
      setIsPreparingShare(false);
      await Share.share({ title: 'ختمة القرآن الكريم', files: [uri] });
      await Filesystem.deleteFile({ path: fileName, directory: Directory.Cache });
    } catch (e) {
      if (e?.message !== 'Share canceled') alert('تعذّر المشاركة: ' + (e?.message || ''));
    }
    return;
  }

  // ── Web browser fallback ──────────────────────────────────────────────
  setIsPreparingShare(false);
  const file = new File([blob], 'khatma.png', { type: 'image/png' });
  let shared = false;
  if (navigator.share) {
    try {
      const canShare = !navigator.canShare || navigator.canShare({ files: [file] });
      if (canShare) {
        await navigator.share({ files: [file], title: 'ختمة القرآن الكريم' });
        shared = true;
      }
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  if (!shared) {
    const a = document.createElement('a');
    a.download = 'khatma.png';
    a.href = canvas.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
  } finally {
    setIsPreparingShare(false);
  }
}
