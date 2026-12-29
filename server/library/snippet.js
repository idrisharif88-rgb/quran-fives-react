import { normalizeArabic } from './normalize.js';
import { mainWords, variantsOf } from './searchForms.js';

const WINDOW = 40;   // كلمات المقطع المعروض في النتيجة
const BEFORE = 10;
const bare = (w) => normalizeArabic(w).replace(/[^\p{L}\p{N}]/gu, '');

// أفضل موضع في النصّ: العبارة نفسها، وإلا أكثر كلمات البحث اجتماعاً، وإلا أوّل النصّ.
// المطابقة قد تقع في آخر صفحة طويلة، وكلمة «الله» وحدها لا تدلّ على «معرفة الله».
export function snippetAround(text, q) {
  const words = text.split(/\s+/);
  if (words.length <= WINDOW) return text;
  const all = normalizeArabic(q).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const terms = mainWords(all);
  const forms = new Map(terms.map((t) => [t, new Set(variantsOf(t))]));
  const last = all.at(-1);
  const is = (w, t) => Boolean(w) && ((forms.get(t)?.has(w) ?? w === t) || (t === last && [...(forms.get(t) ?? [t])].some((f) => w.startsWith(f))));
  const plain = words.map(bare);

  const phraseAt = (list) => (list.length > 1 ? plain.findIndex((_, i) => list.every((t, k) => is(plain[i + k], t))) : -1);
  let hit = phraseAt(all);
  if (hit < 0) hit = phraseAt(terms);
  if (hit < 0) {
    const found = [];   // [موضع، رقم الكلمة]
    plain.forEach((w, i) => { const t = terms.findIndex((x) => is(w, x)); if (t >= 0) found.push([i, t]); });
    let best = 0;
    for (const [i] of found) {
      const kinds = new Set(found.filter(([j]) => j >= i && j < i + WINDOW - BEFORE).map(([, t]) => t)).size;
      if (kinds > best) { best = kinds; hit = i; }
    }
  }
  const start = Math.max(0, Math.min(Math.max(hit, 0) - BEFORE, words.length - WINDOW));
  const end = start + WINDOW;
  return (start > 0 ? '… ' : '') + words.slice(start, end).join(' ') + (end < words.length ? ' …' : '');
}
