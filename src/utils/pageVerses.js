import { PAGE_STARTS } from '../data/pageStarts';
import { QURAN_VERSES } from '../data/quranVerses';
import { SURAH_METADATA } from '../data/quranConstants';

// آيات صفحة المصحف وترتيبها في المصحف كلّه — لسؤالَي «من أي آية تبدأ؟» و«أين توقّفت؟» في العدّاد.
// QURAN_VERSES مرتّبة من الفاتحة إلى الناس، فموضع الآية فيها هو ترتيبها (i).

let positions = null;
/** ترتيب الآية في المصحف (0…6235)، أو -1 */
export function verseOrder(surah, ayah) {
  if (!positions) {
    positions = new Map();
    QURAN_VERSES.forEach((v, i) => positions.set(v.s * 1000 + v.a, i));
  }
  return positions.get(surah * 1000 + ayah) ?? -1;
}

/** [{ s, a, t, i }] آيات الصفحة بالترتيب؛ [] لصفحة غير موجودة */
export function versesOnPage(page) {
  const start = PAGE_STARTS[page - 1];
  if (!start || start.page !== page) return [];
  const from = verseOrder(start.s, start.a);
  const next = PAGE_STARTS[page];
  const to = next ? verseOrder(next.s, next.a) : QURAN_VERSES.length;
  if (from < 0 || to < from) return [];
  return QURAN_VERSES.slice(from, to).map((v, k) => ({ ...v, i: from + k }));
}

/** عدد الآيات من آية البدء إلى آية التوقّف، شاملاً الاثنتين؛ 0 إن سبقت آيةُ التوقّف آيةَ البدء */
export const versesBetween = (startOrder, stopOrder) => Math.max(0, stopOrder - startOrder + 1);

/** آيات مجمّعة بالسورة: [{ surah, name, verses }] */
export function bySurah(verses) {
  const groups = [];
  for (const v of verses) {
    const last = groups[groups.length - 1];
    if (last && last.surah === v.s) last.verses.push(v);
    else groups.push({ surah: v.s, name: SURAH_METADATA[v.s - 1].name, verses: [v] });
  }
  return groups;
}

