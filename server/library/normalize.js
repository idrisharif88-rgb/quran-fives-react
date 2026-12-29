import { mainWords, variantsOf } from './searchForms.js';

// توحيد النص العربي للبحث — يُستعمل عند البناء وعند الاستعلام فيتطابقان دائماً.
// يحذف التشكيل والتطويل، ويوحّد الألف (أإآٱ→ا) والياء (ى→ي) والتاء المربوطة (ة→ه).
const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

export function normalizeArabic(s) {
  return String(s ?? '')
    .replace(MARKS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

// نص الفهرسة: بعد التوحيد يُحذف رقم الحاشية «(6)» ومعلم الصفحة «ms0001»
export function indexText(s) {
  return normalizeArabic(s)
    .replace(/\bms\d+\b/g, ' ')
    .replace(/\(\d+\)/g, ' ');
}

// كلمة البحث → استعلام FTS5 آمن: كل كلمة وصيغها بين علامتي تنصيص يجمعها OR، و AND بين الكلمات،
// وآخر كلمة بحرف البادئة (*) ليعمل البحث أثناء الكتابة.
export const queryWords = (q) => indexText(q).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
export const MIN_LETTERS = 2;

// exact: العبارة كما هي — الكلمات متتالية بلا سوابق ولا بادئة
export function toFtsQuery(q, { exact = false } = {}) {
  const words = queryWords(q);
  // حرف واحد يطابق عشرات آلاف المقاطع ولا يفيد: البحث يبدأ من حرفين
  if (words.join('').length < MIN_LETTERS) return '';
  if (exact) return `"${words.join(' ')}"`;
  const last = words.at(-1);
  return mainWords(words).map((w) => {
    const star = w === last ? '*' : '';
    const forms = variantsOf(w).map((v) => `"${v}"${star}`);
    return forms.length > 1 ? `(${forms.join(' OR ')})` : forms[0];
  }).join(' AND ');
}

// الأقرب أوّلاً: ما فيه العبارة نفسها («معرفة الله»)، ثم ما تقاربت كلماته، ثم الباقي بدرجته (search.js).
// كلمة واحدة لا عبارة لها: null
export function phraseQueries(q) {
  const words = queryWords(q);
  if (words.length < 2 || words.length > 12) return null;
  const main = mainWords(words);
  // «ما هي معرفة الله»: السؤال كما كُتب، أو «معرفة الله» وحدها
  const phrases = main.length > 1 && main.length < words.length ? [words, main] : [words];
  return {
    phrase: phrases.flatMap(([first, ...rest]) => variantsOf(first).map((v) => `"${v} ${rest.join(' ')}"*`)).join(' OR '),
    near: main.length > 1 ? `NEAR(${main.map((w) => `"${w}"`).join(' ')}, 10)` : `"${main[0]}"`,
  };
}
