import { PAGE_STARTS } from '../data/pageStarts';
import { QURAN_VERSES } from '../data/quranVerses';

// أوّل كلمات صفحة المصحف — تذكير بمطلعها فوق دائرة العدّاد.
// من QURAN_VERSES (بلا بسملة في أوائل السور، وبرسم إملائي يقرؤه خطّ Tajawal).
// آية المطلع وحدها ولو قصرت: «كهيعص» لا يُضمّ إليها «ذكر رحمت» (المالك، 2026-12-29).
const PAUSE_MARK = /^[ۖ-ۭ]+$/;   // علامات الوقف تُكتب منفصلة («ۛ»، «ۗ»)

const startOfPage = new Map(PAGE_STARTS.map((p) => [p.page, p]));
const indexOfVerse = new Map(QURAN_VERSES.map((v, i) => [`${v.s}:${v.a}`, i]));

export function pageOpening(page, count = 3) {
  const start = startOfPage.get(page);
  if (!start) return '';
  const verse = QURAN_VERSES[indexOfVerse.get(`${start.s}:${start.a}`)];
  const words = verse.t.split(/\s+/).filter((word) => word && !PAUSE_MARK.test(word)).slice(0, count);
  return words.join(' ');
}

/** رقم الآية التي تبدأ بها صفحة المصحف (في سورتها)، أو null خارج المصحف */
export function pageOpeningVerse(page) {
  return startOfPage.get(page)?.a ?? null;
}
