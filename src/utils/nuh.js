import { addDays } from './hifzSchedule';
import { currentNight } from './nightPrayer';

// «ورد سورة نوح» (المالك، 2026-12-29): يُقرأ كلّ ليلة حتى تكتمل 365 قراءة، وليلة فاتت لا تُنقص العدد.
// { nights: { 'YYYY-MM-DD': 1 } } بمفتاح ليلة «قيام الليل» (صباحها). منطق صرف.
export const NUH_KEY = 'quran-fives-nuh-v1';
export const NUH_SURAH = 71;
export const NUH_GOAL = 365;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeNuh(raw) {
  const nights = {};
  for (const [night, read] of Object.entries(raw?.nights || {})) if (DAY.test(night) && read) nights[night] = 1;
  return { nights };
}

/** يعلّم الليلة مقروءة، أو يرفع العلامة */
export function toggleNight(store, night) {
  const nights = { ...store.nights };
  if (nights[night]) delete nights[night];
  else nights[night] = 1;
  return { nights };
}

/** { count, left, done, endsOn } — endsOn آخر ليلة إن لم تفُت ليلة */
export function nuhProgress(store, night) {
  const count = Math.min(NUH_GOAL, Object.keys(store.nights).length);
  const left = NUH_GOAL - count;
  return { count, left, done: left === 0, endsOn: left ? addDays(night, store.nights[night] ? left : left - 1) : null };
}

/** آخر أسبوعين: 'read' | 'missed' | 'open' (الليلة) | 'before' (قبل أوّل قراءة) */
export function lastNights(store, night, days = 14) {
  const first = Object.keys(store.nights).sort()[0] || night;
  return Array.from({ length: days }, (_, k) => {
    const n = addDays(night, k - days + 1);
    const state = store.nights[n] ? 'read' : n === night ? 'open' : n < first ? 'before' : 'missed';
    return { night: n, state };
  });
}

// ─── التذكير ───
// تفضيل مزامَن: التذكير، والاحتياطيّ الذي يرنّ إن لم تُقرأ
export const NUH_TIMES_KEY = 'quran-fives-nuh-times-v1';
export const NUH_TIMES = { reminder: '20:30', backup: '22:00' };
export const NUH_CHANNELS = {
  reminder: { id: 'nuh-reminder', name: 'تذكير سورة نوح' },
  backup: { id: 'nuh-backup', name: 'منبّه سورة نوح', alarm: true },
};
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const BASE_ID = 9200;     // 9200–9259
const DAYS_AHEAD = 30;    // يُجدّد عند كل فتح

export const normalizeTimes = (raw) => Object.fromEntries(
  Object.entries(NUH_TIMES).map(([k, v]) => [k, TIME.test(raw?.[k]) ? raw[k] : v]),
);

/** تنبيهات الثلاثين يوماً القادمة، بلا الليالي المقروءة؛ [] بعد الاكتمال */
export function nuhAlerts(store, times, now = new Date()) {
  if (nuhProgress(store, currentNight(now)).done) return [];
  const list = [];
  for (let d = 0; d < DAYS_AHEAD; d++) {
    ['reminder', 'backup'].forEach((kind, k) => {
      const [h, m] = times[kind].split(':').map(Number);
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m);
      if (at <= now || store.nights[currentNight(at)]) return;
      list.push({
        id: BASE_ID + d * 2 + k,
        at: at.getTime(),
        channel: NUH_CHANNELS[kind].id,
        title: 'سورة نوح',
        text: kind === 'backup' ? 'لم تُعلَّم قراءة الليلة' : 'حان وِرد الليلة',
        exact: kind === 'backup',
        insistent: kind === 'backup',
        open: 'nuh',
      });
    });
  }
  return list;
}
