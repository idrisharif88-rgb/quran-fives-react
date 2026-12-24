import { dayKey, addDays, daysBetween } from './hifzSchedule';

// «قيام الليل»: جواب لكلّ ليلة. منطق صرف بلا واجهة ولا تخزين.
// الليلة تُسمّى بصباحها كما في العربية: مساء السبت = «ليلة الأحد»، ومفتاحها تاريخ الأحد.
export const NIGHT_PRAYER_KEY = 'quran-fives-night-prayer-v1';
export const EVENING_HOUR = 18;   // من السادسة مساءً تُفتح ليلة الغد
export const ANSWERS = { PRAYED: 'p', QADA: 'q', MISSED: 'm' };

const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID = new Set(Object.values(ANSWERS));

export const weekdayIndex = (night) => {
  const [y, m, d] = night.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};
export const nightName = (night) => `ليلة ${WEEKDAYS[weekdayIndex(night)]}`;

/** الليلة الجارية: صباح اليوم، ومن المساء صباح الغد */
export function currentNight(now = new Date()) {
  const today = dayKey(now);
  return now.getHours() >= EVENING_HOUR ? addDays(today, 1) : today;
}

/** ما في التخزين ← { start, nights } سليمة؛ ما لا يُفهم يُترك */
export function normalizeNights(raw) {
  const start = DAY_RE.test(raw?.start) ? raw.start : null;
  const nights = {};
  for (const [night, answer] of Object.entries(raw?.nights || {})) {
    if (DAY_RE.test(night) && VALID.has(answer)) nights[night] = answer;
  }
  return { start, nights };
}

/** يكتب جواب ليلة، أو يمسحه إن كان null. أوّل جواب بلا بداية يجعل ليلته هي البداية */
export function setAnswer(store, night, answer) {
  const nights = { ...store.nights };
  if (answer) nights[night] = answer;
  else delete nights[night];
  return { start: store.start ?? (answer ? night : null), nights };
}

export const setStart = (store, start) => ({ ...store, start });

const nightsBetween = (from, to) => Array.from(
  { length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) => addDays(from, i),
);

/** ليالٍ مضت بلا جواب منذ البداية (الجارية ليست منها) */
export function unansweredNights(store, current) {
  if (!store.start) return [];
  return nightsBetween(store.start, addDays(current, -1)).filter((n) => !store.nights[n]);
}

export function fillUnanswered(store, current, answer = ANSWERS.PRAYED) {
  const nights = { ...store.nights };
  for (const n of unansweredNights(store, current)) nights[n] = answer;
  return { ...store, nights };
}

/**
 * الأعداد منذ البداية. القضاء يُبقي التتابع ويُعدّ وحده.
 * الليلة الجارية بلا جواب لا تقطع التتابع؛ ليلة ماضية بلا جواب تقطعه.
 */
export function nightStats(store, current) {
  const out = { streak: 0, prayed: 0, qada: 0, missed: 0 };
  if (!store.start) return out;
  for (const n of nightsBetween(store.start, current)) {
    const a = store.nights[n];
    if (a === ANSWERS.PRAYED) out.prayed += 1;
    else if (a === ANSWERS.QADA) out.qada += 1;
    else if (a === ANSWERS.MISSED) out.missed += 1;
    if (a === ANSWERS.PRAYED || a === ANSWERS.QADA) out.streak += 1;
    else if (a || n !== current) out.streak = 0;
  }
  return out;
}
