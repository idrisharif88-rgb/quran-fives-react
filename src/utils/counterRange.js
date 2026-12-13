// عدّاد بنطاق جزء أو سورة (المالك، 2026-12-13): يحوّل «من … إلى …» إلى صفحة البدء والنهاية واسم.
import { juzPageRange } from '../data/juzPages';
import { getPageForVerse } from '../data/surahPageCounts';
import { SURAH_METADATA } from '../data/quranConstants';

const surahPages = (id) => {
  const s = SURAH_METADATA[id - 1];
  return { start: getPageForVerse(id, 1), end: getPageForVerse(id, s.verseCount) };
};

/** mode: 'juz' | 'surah'؛ from/to أرقام (يُبدَّلان إن انعكسا). يعيد { start, end, pages, name } */
export function counterRange(mode, from, to) {
  const a = Math.min(from, to);
  const b = Math.max(from, to);
  if (mode === 'surah') {
    const start = surahPages(a).start;
    const end = surahPages(b).end;
    const name = a === b ? `سورة ${SURAH_METADATA[a - 1].name}` : `${SURAH_METADATA[a - 1].name} – ${SURAH_METADATA[b - 1].name}`;
    return { start, end, pages: end - start + 1, name };
  }
  const start = juzPageRange(a).start;
  const end = juzPageRange(b).end;
  return { start, end, pages: end - start + 1, name: a === b ? `الجزء ${a}` : `الأجزاء ${a}–${b}` };
}

export const JUZ_OPTIONS = Array.from({ length: 30 }, (_, i) => ({ value: i + 1, label: `الجزء ${i + 1}` }));
export const SURAH_OPTIONS = SURAH_METADATA.map((s) => ({ value: s.id, label: `${s.id}. ${s.name}` }));
