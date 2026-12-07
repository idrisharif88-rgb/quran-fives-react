import { normalizeArabic } from './quranSearch';
import { arabicDigits } from './surahVirtues';

// «الأحراز والتعاويذ» من «خزانة الأسرار» (src/data/amulets.json، يولّدها scripts/build-amulets.py).
// كل سطر { title, use, how, verses: ["36:", "2:255"], c: [تصنيفات], v: المجلد, p: الصفحة }.

export const AMULET_FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'hifz', label: 'حفظ' },
  { id: 'shifa', label: 'شفاء' },
  { id: 'rizq', label: 'رزق' },
  { id: 'love', label: 'محبة' },
  { id: 'jinn', label: 'جن وسحر' },
  { id: 'needs', label: 'حاجات' },
];

/** يصفّي بالتصنيف ثم بالبحث في العنوان والاستعمال والطريقة. */
export function filterAmulets(rows, { filter = 'all', query = '' } = {}) {
  const words = normalizeArabic(query).split(' ').filter(Boolean);
  return rows.filter((row) => {
    if (filter !== 'all' && !row.c?.includes(filter)) return false;
    if (!words.length) return true;
    const text = normalizeArabic(`${row.title} ${row.use} ${row.how}`);
    return words.every((w) => text.includes(w));
  });
}

/** "2:255" → { s: 2, a: 255 }؛ "36:" → { s: 36, a: null } (السورة كاملة). */
export function parseVerseRef(ref) {
  const [s, a] = String(ref).split(':');
  const ayah = parseInt(a, 10);
  return { s: Number(s), a: Number.isFinite(ayah) ? ayah : null };
}

/** وسم الآية: «يس» أو «البقرة ٢٥٥» */
export function verseRefLabel(ref, surahName) {
  const { a } = parseVerseRef(ref);
  return a == null ? surahName : `${surahName} ${arabicDigits(a)}`;
}
