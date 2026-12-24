import { HIJRI_MONTH_STARTS, hijriFromTable } from './hijriDate';
import { addDays, daysBetween, dayKey } from './hifzSchedule';
import { weekdayIndex } from './nightPrayer';

// شهر التقويم في «قيام الليل»: هجريّ من جدول الأهلّة المعتمد، وخارج الجدول شهر ميلاديّ (بلا شبكة).
const LAST_MONTH_DAYS = 30;   // آخر شهر في الجدول لا يُعرف ختامه
const toDate = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
const range = (first, length) => Array.from({ length }, (_, i) => ({ key: addDays(first, i), label: i + 1 }));
const build = (title, short, first, length) => ({ title, short, first, last: addDays(first, length - 1), offset: weekdayIndex(first), days: range(first, length) });

/** الشهر الذي فيه هذا اليوم: { title, short, first, last, offset (0 = الأحد), days: [{ key, label }] } */
export function monthOf(day) {
  const date = toDate(day);
  if (hijriFromTable(date)) {
    const i = HIJRI_MONTH_STARTS.filter((m) => m.start <= day).length - 1;
    const month = HIJRI_MONTH_STARTS[i];
    const next = HIJRI_MONTH_STARTS[i + 1];
    return build(`${month.name} ${month.year}`, month.name, month.start, next ? daysBetween(month.start, next.start) : LAST_MONTH_DAYS);
  }
  const y = date.getFullYear();
  const m = date.getMonth();
  const name = date.toLocaleDateString('ar', { month: 'long' });
  return build(`${name} ${y}`, name, dayKey(new Date(y, m, 1)), new Date(y, m + 1, 0).getDate());
}

export const previousMonth = (month) => monthOf(addDays(month.first, -1));
export const nextMonth = (month) => monthOf(addDays(month.last, 1));

/** «16 رجب» */
export function nightDate(night) {
  const month = monthOf(night);
  return `${daysBetween(month.first, night) + 1} ${month.short}`;
}
