import { normalizeArabic } from './quranSearch';

// «خواص السور» من كتاب «خزانة الأسرار في الختوم والأذكار» (src/data/surahVirtues.json).
// كل سطر { s: السورة، a: الآيات ('' = السورة كاملة)، t: النصّ، v: المجلد، p: الصفحة }.
// a نصّ كما كُتب: "255"، "1-4, 255-257"، وقد يذكر سورة أخرى: "112:2, 24:35".

/** يحوّل a إلى مقاطع { s, from, to }؛ رقم بلا «:» من سورة السطر نفسه. */
export function verseRanges(row) {
  if (!row.a) return [];
  return row.a.split(',').map((part) => part.trim()).filter(Boolean).map((part) => {
    const [surah, verses] = part.includes(':') ? part.split(':') : [row.s, part];
    const [from, to = from] = String(verses).split('-').map(Number);
    return { s: Number(surah), from, to };
  });
}

const touches = (row, s, a) => verseRanges(row).some((r) => r.s === s && a >= r.from && a <= r.to);

/**
 * ما يخصّ آيات بطاقة: الخاص بآية منها أوّلاً، ثم ما يخصّ سورها كاملة.
 * @returns {{ verses: object[], whole: object[] }}
 */
export function virtuesForVerses(rows, verses) {
  const surahs = new Set(verses.map((v) => v.s));
  return {
    verses: rows.filter((row) => row.a && verses.some((v) => touches(row, v.s, v.a))),
    whole: rows.filter((row) => !row.a && surahs.has(row.s)),
  };
}

/** عدد الخواص لكل سورة لها خواص، بترتيب المصحف: [{ s, count }]. */
export function surahCounts(rows) {
  const counts = new Map();
  rows.forEach((row) => counts.set(row.s, (counts.get(row.s) || 0) + 1));
  return [...counts].sort((x, y) => x[0] - y[0]).map(([s, count]) => ({ s, count }));
}

export const VIRTUE_FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'whole', label: 'السورة كاملة' },
  { id: 'verses', label: 'آيات محدّدة' },
];

/** يصفّي بالنوع ثم بالبحث (بلا تشكيل، ويوحّد الألفات والتاء المربوطة). */
export function filterVirtues(rows, { filter = 'all', query = '' } = {}) {
  const words = normalizeArabic(query).split(' ').filter(Boolean);
  return rows.filter((row) => {
    if (filter === 'whole' && row.a) return false;
    if (filter === 'verses' && !row.a) return false;
    if (!words.length) return true;
    const text = normalizeArabic(row.t);
    return words.every((w) => text.includes(w));
  });
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arabicDigits = (text) => String(text).replace(/\d/g, (d) => AR_DIGITS[d]);

/** موضع الخاصية في الكتاب «ج١ · ص ٢٠٥»؛ المرجع الكامل مرّة واحدة في آخر الصفحة (VirtuesReference) */
export function sourceLabel(row) {
  return `ج${arabicDigits(row.v)} · ص ${arabicDigits(row.p)}`;
}

/** «السورة كاملة» أو «الآيات ٢٥٥–٢٥٧» */
export function versesLabel(row) {
  if (!row.a) return 'السورة كاملة';
  const one = !/[-,:]/.test(row.a);
  return `${one ? 'الآية' : 'الآيات'} ${arabicDigits(row.a.replace(/-/g, '–').replace(/,\s*/g, '، '))}`;
}
