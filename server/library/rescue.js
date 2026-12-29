import { normalizeArabic, queryWords, toFtsQuery } from './normalize.js';
import { mainWords } from './searchForms.js';

// بحث بلا نتائج (المالك، 2026-12-29: يُقترح ولا يُستبدل وحده):
//   suggest: كلمة ليست في الكتب ← أقرب كلمة فيها بحرف واحد («رمظان» ← «رمضان»)
//   nearest: كلّ كلمة موجودة ولا صفحة تجمعها ← تُعرض عند الطلب (loose) الصفحات التي فيها أكثرها

const LETTERS = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهويءؤئ'];
const MAX_WORDS = 6;   // أطول الكلمات تكفي لسؤال طويل، وتُبقي عدد التراكيب صغيراً
const bare = (w) => normalizeArabic(w).replace(/[^\p{L}\p{N}]/gu, '');
const inBooks = (ids) => (ids?.length ? `AND p.book_id IN (${ids.map(() => '?').join(',')})` : '');

const found = (db, fts, bookIds, limit = 1) => db.prepare(`SELECT p.id, p.text FROM passage_fts JOIN passage p ON p.id = passage_fts.rowid
  WHERE passage_fts MATCH ? ${inBooks(bookIds)} LIMIT ${limit}`).all(fts, ...(bookIds ?? []));

// كلمات الفهرس وعدد صفحاتها: جدول مؤقّت يقرأ الفهرس نفسه، بلا نسخ ولا كتابة في القاعدة
const ready = new WeakSet();
function vocabulary(db, terms) {
  if (!ready.has(db)) {
    db.exec("CREATE VIRTUAL TABLE IF NOT EXISTS temp.words USING fts5vocab('main', 'passage_fts', 'row')");
    ready.add(db);
  }
  return db.prepare(`SELECT term, doc FROM temp.words WHERE term IN (${terms.map(() => '?').join(',')}) ORDER BY doc DESC, term`).all(...terms);
}

/** كلّ ما يبعد حرفاً واحداً: ناقص، أو زائد، أو مبدَّل، أو متبادل مع جاره */
export function oneLetterAway(word) {
  const out = new Set();
  for (let i = 0; i <= word.length; i++) {
    const [a, b] = [word.slice(0, i), word.slice(i)];
    if (b) out.add(a + b.slice(1));
    if (b.length > 1) out.add(a + b[1] + b[0] + b.slice(2));
    for (const c of LETTERS) {
      out.add(a + c + b);
      if (b) out.add(a + c + b.slice(1));
    }
  }
  out.delete(word);
  return [...out];
}

// الكلمة كما تُكتب في الكتب («إسرائيل» لا «اسرائيل»): أكثر صورها وروداً، بلا تشكيل
function asWritten(rows, term) {
  const seen = new Map();
  for (const { text } of rows) {
    for (const w of text.split(/[^\p{L}\p{M}\p{N}]+/u)) {
      if (bare(w) === term) { const plain = w.replace(/[\p{M}ـ]/gu, ''); seen.set(plain, (seen.get(plain) || 0) + 1); }
    }
  }
  return [...seen].sort((a, b) => b[1] - a[1])[0]?.[0] ?? term;
}

function closest(db, word, bookIds) {
  if (word.length < 3 || /\p{N}/u.test(word)) return null;
  for (const { term } of vocabulary(db, oneLetterAway(word)).slice(0, 5)) {
    const rows = found(db, `"${term}"`, bookIds, 20);   // في كتب يراها السائل: لا يُكشف ما في كتاب خاصّ
    if (rows.length) return asWritten(rows, term);
  }
  return null;
}

/** البحث مصحّحاً، أو null: لا خطأ فيه، أو لا بديل له نتائج */
export function suggestQuery(db, q, bookIds) {
  let changed = false;
  const words = String(q).split(/\s+/).filter(Boolean).slice(0, 12).map((raw) => {
    const w = bare(raw);
    if (!w || found(db, toFtsQuery(w) || '"-"', bookIds).length) return raw;
    const better = closest(db, w, bookIds);
    if (better) changed = true;
    return better ?? raw;
  });
  const fixed = words.join(' ');
  return changed && found(db, toFtsQuery(fixed), bookIds).length ? fixed : null;
}

const choose = (list, k) => (k === 0 ? [[]] : list.flatMap((x, i) => choose(list.slice(i + 1), k - 1).map((rest) => [x, ...rest])));

/** استعلام الصفحات التي تجمع أكبر عدد من كلمات البحث، أو '' */
export function looseQuery(db, q, bookIds) {
  const words = [...new Set(mainWords(queryWords(q)))].sort((a, b) => b.length - a.length).slice(0, MAX_WORDS);
  for (let k = words.length - 1; k >= 1; k--) {
    const fts = choose(words, k).map((c) => `(${c.map((w) => toFtsQuery(w)).filter(Boolean).join(' AND ')})`).filter((x) => x !== '()').join(' OR ');
    if (fts && found(db, fts, bookIds).length) return fts;
  }
  return '';
}

/** ما يُعرض حين لا نتائج: { suggest } أو { nearest: true } أو {} */
export function rescue(db, q, bookIds) {
  const suggest = suggestQuery(db, q, bookIds);
  if (suggest) return { suggest };
  return looseQuery(db, q, bookIds) ? { nearest: true } : {};
}
