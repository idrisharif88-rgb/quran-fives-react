// توحيد البحث كما على السيرفر (server/library/normalize.js) — نسخة مطابقة لتلوين الكلمات المطابقة.
const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

export const normalizeArabic = (s) => String(s ?? '')
  .replace(MARKS, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه');

const bare = (w) => normalizeArabic(w).replace(/[^\p{L}\p{N}]/gu, '');

// الكلمة تطابق إن ساوت كلمة البحث أو سبقتها سابقة (و، ب، فـ، لـ، ال، وبال…): «بالصلاة» لـ«الصلاة».
// مطابق لتوسعة السيرفر (variantsOf في server/library/normalize.js).
// آخر كلمة تطابق بدايتها أيضاً، كما يبحث السيرفر بالبادئة.
const PREFIX = 4;
const matches = (word, term, isLast) => {
  const stem = term.startsWith('ال') && term.length > 3 ? term.slice(2) : term;
  if (stem !== term && word.endsWith(stem) && word.length - stem.length <= PREFIX && /ل/.test(word.slice(0, -stem.length))) return true;
  const at = word.indexOf(term);
  if (at < 0 || at > PREFIX) return false;
  return at + term.length === word.length || (isLast && at === 0);
};

// النص → [{ text, hit }]
export function highlightParts(text, query) {
  const terms = normalizeArabic(query).split(/[^\p{L}\p{N}]+/u).filter((t) => t.length > 1);
  if (!terms.length) return [{ text, hit: false }];
  const last = terms.length - 1;
  return text.split(/(\s+)/).map((w) => {
    const b = bare(w);
    return { text: w, hit: Boolean(b) && terms.some((t, i) => matches(b, t, i === last)) };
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
