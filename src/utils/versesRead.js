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
