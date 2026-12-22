import { dayKey } from './hifzSchedule';

export const isToday = (ms, now = Date.now()) => dayKey(new Date(ms)) >= dayKey(new Date(now));

/** اليوم السابق أو التالي بالوقت نفسه، ولا يتجاوز الآن */
export function shiftDays(ms, days, now = Date.now()) {
  const d = new Date(ms);
  d.setDate(d.getDate() + days);
  return Math.min(d.getTime(), now);
}
