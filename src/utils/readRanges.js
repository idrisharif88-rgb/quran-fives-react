// الآيات المقروءة بأعيانها (المالك، 2026-12-13): كل جلسة عدّاد تحفظ مداها من آية إلى آية،
// فتُعطَّل في سؤالَي البدء والتوقّف الآياتُ المقروءة منذ آخر ختمة. versesRead.js يحفظ العدد وحده.
// { [id]: { f, t, at } }: f و t ترتيبا الآيتين في المصحف (pageVerses.js)، at وقت الحفظ.
// ومعها عند الحاجة: p أجزاؤه بأيامها [[يوم، f، t]] (آيات فاتت وقُرئت في أيام مختلفة)، x صُفّر تقدّم الختمة
// فلا تُعطَّل آياته، h أيام حُذفت من السجلّ. المدى نفسه يبقى: منه «من آية إلى آية» لكلّ يوم (readPlaces.js).
// كائن بمفاتيح لا مصفوفة: يُدمج مفتاحاً مفتاحاً بين الأجهزة (syncMerge.js). يُزامَن ويُنسخ ويُمحى بالخروج.

import { loadStoredState, saveStoredState } from './persistence';

export const READ_RANGES_KEY = 'quran-fives-read-ranges-v1';
const MAX_RANGES = 3000;   // حماية للتخزين: يُبقى الأحدث

const valid = (r) => r && Number.isInteger(r.f) && Number.isInteger(r.t) && r.f >= 0 && r.t >= r.f && Number.isFinite(r.at);

export function normalizeRanges(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([, r]) => valid(r)));
}

/** يضيف مدى (من آية إلى آية، شاملاً) ويعيد المخزن الجديد */
export function addRange(store, f, t, at = Date.now(), id = `${at.toString(36)}-${Math.random().toString(36).slice(2, 7)}`, parts) {
  if (!Number.isInteger(f) || !Number.isInteger(t) || t < f) return store;
  const next = { ...store, [id]: { f, t, at, ...(parts?.length ? { p: parts } : {}) } };
  const ids = Object.keys(next);
  if (ids.length <= MAX_RANGES) return next;
  ids.sort((a, b) => next[a].at - next[b].at);
  for (const old of ids.slice(0, ids.length - MAX_RANGES)) delete next[old];
  return next;
}

/** بلا المدى id («تراجع» عن آيات فاتت) */
export function removeRange(store, id) {
  return Object.fromEntries(Object.entries(store).filter(([key]) => key !== id));
}

/** ترتيب كل آية قُرئت بعد الوقت since (آخر ختمة) */
export function readSince(store, since = 0) {
  const read = new Set();
  for (const r of Object.values(store)) {
    if (r.x || r.at <= since) continue;
    for (let i = r.f; i <= r.t; i++) read.add(i);
  }
  return read;
}

/** كل المدى بعلامة x: «تصفير التقدّم» يعيد تفعيل الآيات ويُبقي سجلّ الأيام */
export const markCleared = (store) => Object.fromEntries(Object.entries(store).map(([id, r]) => [id, { ...r, x: 1 }]));

/** يُخفي أياماً حُذفت من «الآيات المقروءة»، فلا يعود مداها إن قُرئ في اليوم نفسه بعدها */
export function hideDays(store, days) {
  if (!days.length) return store;
  return Object.fromEntries(Object.entries(store).map(([id, r]) => [id, { ...r, h: [...new Set([...(r.h || []), ...days])] }]));
}

/** «تصفير التقدّم» في نافذة الختمة: تبدأ الآيات المقروءة من جديد */
export function clearReadRanges() {
  saveStoredState(READ_RANGES_KEY, markCleared(normalizeRanges(loadStoredState(READ_RANGES_KEY))));
}
