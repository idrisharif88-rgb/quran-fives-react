import { mainWords, variantsOf } from './searchForms';

// توحيد البحث كما على السيرفر (server/library/normalize.js) — نسخة مطابقة لتلوين الكلمات المطابقة.
const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

export const normalizeArabic = (s) => String(s ?? '')
  .replace(MARKS, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه');

const bare = (w) => normalizeArabic(w).replace(/[^\p{L}\p{N}]/gu, '');

// النص → [{ text, hit }]. تُلوَّن الصيغ التي يبحث بها السيرفر نفسها، وآخر كلمة ببدايتها أيضاً
export function highlightParts(text, query) {
  const words = normalizeArabic(query).split(/[^\p{L}\p{N}]+/u).filter((t) => t.length > 1);
  if (!words.length) return [{ text, hit: false }];
  const last = words.at(-1);
  const main = mainWords(words);
  const forms = new Set(main.flatMap(variantsOf));
  const starts = main.includes(last) ? variantsOf(last) : [];
  return text.split(/(\s+)/).map((w) => {
    const b = bare(w);
    return { text: w, hit: Boolean(b) && (forms.has(b) || starts.some((f) => b.startsWith(f))) };
  });
}

// الأرقام بالإنجليزية في المكتبة كلّها (طلب المالك، 2026-12-21)
export const libNumber = (n) => String(n);

// «ج 2، ص 493» (لا «·»: تشبه الصفر العربي) — كتاب بمجلد واحد (المجلد 0 في OpenITI) يُكتفى بصفحته
export function placeLabel({ vol, page }, long = false, words = LIBRARY_WORDS) {
  if (page == null) return '';
  const p = `${long ? 'الصفحة' : 'ص'} ${libNumber(page)}`;
  return vol ? `${long ? words.volume : words.vol} ${libNumber(vol)}، ${p}` : p;
}

// العدد مع معدوده: 1 «نتيجة واحدة»، 2 «نتيجتان»، 3–10 «5 نتائج»، 11+ «4236 نتيجة»
export const COUNTED = {
  results: ['نتيجة واحدة', 'نتيجتان', 'نتائج', 'نتيجة'],
  books: ['كتاب واحد', 'كتابان', 'كتب', 'كتاباً'],
  volumes: ['مجلد واحد', 'مجلدان', 'مجلدات', 'مجلداً'],
};
export function counted(n, [one, two, few, many]) {
  if (n === 1) return one;
  if (n === 2) return two;
  const tail = n % 100;
  return `${libNumber(n)} ${tail >= 3 && tail <= 10 ? few : many}`;
}

// كلمات كلّ رفّ (components/Library/libraryShelf.js): المجلد في المكتبة، والدرس في الملازم
export const LIBRARY_WORDS = { vol: 'ج', volume: 'الجزء', volumes: COUNTED.volumes, chapters: 'الأبواب', chapterPages: true };
export const LESSON_WORDS = { vol: 'درس', volume: 'الدرس', volumes: ['درس واحد', 'درسان', 'دروس', 'درساً'], chapters: 'الدروس', chapterPages: false };
