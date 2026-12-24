// ─── عدد الآيات المقروءة كل يوم (العدّاد) ───
// { 'YYYY-MM-DD': عدد } بتاريخ الجهاز؛ تُزامَن مع الحساب (SYNCED_LOCAL_KEYS) وتُمسح عند الخروج.
export const VERSES_READ_KEY = 'quran-fives-verses-read-v1';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function dayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** نسخة سليمة: تُسقط أيّ مدخل تالف */
export function normalizeRead(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [day, n] of Object.entries(raw)) {
    if (DAY.test(day) && Number.isInteger(n) && n > 0) out[day] = n;
  }
  return out;
}

export function addRead(store, day, count) {
  if (!DAY.test(day) || !Number.isInteger(count) || count <= 0) return store;
  return { ...store, [day]: (store[day] || 0) + count };
}

/** يضيف أعداد أيام { يوم: عدد } أو يطرحها (sign = -1)؛ يوم يصير صفراً يُحذف */
export function addDays(store, days, sign = 1) {
  const next = { ...store };
  for (const [day, n] of Object.entries(normalizeRead(days))) {
    next[day] = Math.max(0, (next[day] || 0) + sign * n);
    if (!next[day]) delete next[day];
  }
  return next;
}

const shift = (day, n) => { const [y, m, d] = day.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };

/** إحصاء بسيط: اليوم، آخر 7 أيام، هذا الشهر، المجموع، الأيام المتتالية، أفضل يوم، وأعمدة 7 أيام */
export function readStats(raw, today = dayKey()) {
  const store = normalizeRead(raw);
  const days = Object.keys(store).sort().reverse();
  const last7 = Array.from({ length: 7 }, (_, k) => { const day = shift(today, k - 6); return { day, n: store[day] || 0 }; });
  let streak = 0;
  for (let day = store[today] ? today : shift(today, -1); store[day]; day = shift(day, -1)) streak += 1;
  const best = days.reduce((b, day) => (store[day] > (b?.n || 0) ? { day, n: store[day] } : b), null);
  return {
    today: store[today] || 0,
    week: last7.reduce((s, d) => s + d.n, 0),
    month: days.filter((d) => d.slice(0, 7) === today.slice(0, 7)).reduce((s, d) => s + store[d], 0),
    total: days.reduce((s, d) => s + store[d], 0),
    streak,
    best,
    last7,
    history: days.map((day) => ({ day, n: store[day] })),
  };
}

/** نسخة بلا الأيام المعطاة */
export function removeDays(store, days) {
  const drop = new Set(days);
  return Object.fromEntries(Object.entries(normalizeRead(store)).filter(([day]) => !drop.has(day)));
}

/** نصّ المشاركة: ملخّص قصير يُفهم حيث يُرسل */
export function readShareText(s) {
  const lines = [`📖 قرأتُ اليوم ${s.today} آية`, `هذا الأسبوع ${s.week} · هذا الشهر ${s.month} · المجموع ${s.total}`];
  if (s.streak > 1) lines.push(`🔥 ${s.streak} أيام متتالية`);
  return lines.join('\n');
}
