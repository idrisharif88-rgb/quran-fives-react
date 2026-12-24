import { EVENING_HOUR } from './nightPrayer';

// «منبّه القيام»: يُضبط في تطبيق الساعة على الهاتف (PhoneAlarm.java). أندرويد يسمح بإضافة منبّه
// وفتح القائمة، ولا يسمح بقراءة المنبّهات ولا حذفها. الوقت إعداد لهذا الجهاز لا يُزامَن.
export const NIGHT_ALARM_KEY = 'quran-fives-night-alarm-v1';
export const ALARM_LABEL = 'قيام الليل';
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const ALL = [0, 1, 2, 3, 4, 5, 6];

const cleanNights = (v) => (Array.isArray(v) ? ALL.filter((d) => v.includes(d)) : ALL);
const cleanSetting = (v) => (TIME_RE.test(v?.time) ? { time: v.time, nights: cleanNights(v.nights) } : null);

/** { time, nights: [0 = ليلة الأحد …], last: آخر ما ضُبط في الساعة أو null } */
export function normalizeAlarm(raw) {
  return { ...(cleanSetting(raw) ?? { time: '03:45', nights: ALL }), last: cleanSetting(raw?.last) };
}

/** أيام الرنين بترقيم أندرويد (1 = الأحد). منبّه في المساء يسبق صباح ليلته بيوم */
export function alarmDays({ time, nights }) {
  const shift = Number(time.slice(0, 2)) >= EVENING_HOUR ? 6 : 0;
  return nights.map((d) => ((d + shift) % 7) + 1).sort((a, b) => a - b);
}

export const sameAlarm = (a, b) => Boolean(a && b) && a.time === b.time && a.nights.join() === b.nights.join();

const bridge = () => globalThis.window?.AndroidAlarm;
export const canSetAlarm = () => typeof bridge()?.setAlarm === 'function';

/** true إن قبله تطبيق الساعة */
export function setPhoneAlarm(alarm) {
  const [hour, minute] = alarm.time.split(':').map(Number);
  return bridge()?.setAlarm(hour, minute, alarmDays(alarm).join(','), ALARM_LABEL) === true;
}
export const openPhoneAlarms = () => bridge()?.showAlarms() === true;
