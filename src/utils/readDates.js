// تواريخ «الآيات المقروءة» ('YYYY-MM-DD' بتاريخ الجهاز) بالعربية
const asDate = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d); };
export const weekday = (day) => asDate(day).toLocaleDateString('ar', { weekday: 'short' });
export const fullDay = (day) => asDate(day).toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long' });

/** «يوم واحد»، «يومان»، «3 أيام»، «11 يوماً» */
export function daysText(n) {
  if (n === 1) return 'يوم واحد';
  if (n === 2) return 'يومان';
  return n >= 3 && n <= 10 ? `${n} أيام` : `${n} يوماً`;
}
