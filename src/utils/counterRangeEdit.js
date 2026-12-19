// نطاق العدّاد عند التعديل (المالك، 2026-12-19): المربّعان يفتحان على ما حُفظ (13 و18) لا على 1.
// العدّاد يحمل range: { mode: 'juz' | 'surah', from, to }.
import { SURAH_METADATA } from '../data/quranConstants';
import { counterRange } from './counterRange';
import { counterStart } from './counterStart';

const MAX = { juz: 30, surah: 114 };
const isId = (n, mode) => Number.isInteger(n) && n >= 1 && n <= MAX[mode];
const surahId = (name) => SURAH_METADATA.findIndex((s) => s.name === name) + 1;

// عدّاد أُنشئ قبل حفظ النطاق: يُستعاد من الاسم الذي كتبه «املأ العدد والهدف»
function rangeFromName(name = '') {
  const juz = name.match(/^(?:الجزء|الأجزاء) (\d+)(?:–(\d+))?$/);
  if (juz) return { mode: 'juz', from: Number(juz[1]), to: Number(juz[2] ?? juz[1]) };
  const one = name.startsWith('سورة ') ? surahId(name.slice(5)) : 0;
  if (one) return { mode: 'surah', from: one, to: one };
  const [a, b] = name.split(' – ').map(surahId);
  return a && b ? { mode: 'surah', from: a, to: b } : null;
}

/** نطاق العدّاد المحفوظ (أو المستعاد من اسمه)، أو null. هدف غُيّر باليد يعني أنّ النطاق لم يعد نطاقه */
export function rangeOf(counter) {
  const r = counter?.range ?? rangeFromName(counter?.name);
  if (!r || !MAX[r.mode] || !isId(r.from, r.mode) || !isId(r.to, r.mode)) return null;
  return counterRange(r.mode, r.from, r.to).end === counter.limit ? { mode: r.mode, from: r.from, to: r.to } : null;
}

/** الصفحة التي تُملأ: عدّاد له نطاق يبقى على صفحته ما دامت داخل النطاق الجديد، وإلا فبداية النطاق */
export function filledValue(counter, pages) {
  const value = counter?.value;
  const keeps = rangeOf(counter) && value >= pages.start && value <= pages.end;
  return keeps ? value : pages.start;
}

/**
 * ما يُحفظ مع «حفظ التعديلات»: البداية هي الصفحة المكتوبة، إلا صفحةً لم تتغيّر في عدّاد بنطاق —
 * فبدايته بداية النطاق (وإلا صار «تصفير» يعيد إلى منتصفه).
 * picked: النطاق الذي مُلئ في هذا التعديل، أو null
 */
export function rangeFields(counter, { value, limit, picked }) {
  const range = rangeOf({ ...counter, limit, ...(picked ? { range: picked } : {}) });
  let start = value;
  if (range && value === counter.value) {
    start = picked ? counterRange(range.mode, range.from, range.to).start : counterStart(counter) || value;
  }
  return { start, range };
}
