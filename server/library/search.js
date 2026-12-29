import { toFtsQuery, phraseQueries } from './normalize.js';
import { looseQuery } from './rescue.js';
import { snippetAround } from './snippet.js';
import { sourceOf, bookInfo, SECTIONS } from './sources.js';

// البحث على مرحلتين: (1) ترتيب على المعرّفات والدرجات وحدها داخل فهرس FTS5، (2) جلب النص
// للفائزين فقط. الترتيب كما هو تماماً، لكن «قال» (86 ألف مطابقة) لا يُحمَّل نصها كله.
// التعادل يُكسر برقم المقطع فتثبت النتائج بين طلب وآخر.

// عبارات SQL المحضّرة تُحفظ لكل قاعدة: التحضير أغلى من التنفيذ في الطلبات القصيرة
const stmts = new WeakMap();
function stmt(db, sql) {
  let cache = stmts.get(db);
  if (!cache) stmts.set(db, (cache = new Map()));
  let s = cache.get(sql);
  if (!s) cache.set(sql, (s = db.prepare(sql)));
  return s;
}

const inBooks = (ids) => (ids?.length ? `AND p.book_id IN (${ids.map(() => '?').join(',')})` : '');
// bm25 لا ينظر إلى تجاور الكلمات: صفحة تكرّر «الله» كانت تسبق صفحة فيها «معرفة الله»
const TIER = `CASE WHEN passage_fts.rowid IN (SELECT rowid FROM passage_fts WHERE passage_fts MATCH ?) THEN 0
  WHEN passage_fts.rowid IN (SELECT rowid FROM passage_fts WHERE passage_fts MATCH ?) THEN 1 ELSE 2 END`;
// loose: الصفحات التي فيها أكثر الكلمات، حين لا تجمعها صفحة (rescue.js)
const matchOf = (db, q, { exact, loose, bookIds }) => (loose && !exact ? looseQuery(db, q, bookIds) : toFtsQuery(q, { exact }));
const tierOf = (q, { exact, order, loose }) => {
  const p = exact || loose || order === 'book' ? null : phraseQueries(q);
  return p ? { sql: TIER, args: [p.phrase, p.near] } : { sql: 'NULL', args: [] };
};

// المرحلة الثانية: نص المقاطع المختارة بترتيبها
function hydrate(db, ids, q) {
  if (!ids.length) return [];
  const rows = stmt(db, `
    SELECT p.id, p.text, b.id AS book_id, b.uri, b.title AS book_title, c.title AS chapter, pg.vol, pg.page
    FROM passage p JOIN book b ON b.id = p.book_id
    LEFT JOIN chapter c ON c.id = p.chapter_id LEFT JOIN page pg ON pg.id = p.page_id
    WHERE p.id IN (${ids.map(() => '?').join(',')})`).all(...ids);
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter(Boolean).map((r) => ({
    id: r.id, bookId: r.book_id, book: bookInfo(r.uri, r.book_title).name,
    chapter: r.chapter, vol: r.vol, page: r.page,
    snippet: snippetAround(r.text, q),
  }));
}

// قائمة واحدة. bookIds فارغة = كل الكتب. order: rank (الأقرب) | book (ترتيب الكتاب)
// after (رقم آخر مقطع معروض) مع order=book: الصفحة التالية بموضعها (keyset) لا بـ OFFSET،
// فالصفحة العاشرة لا تقرأ التسع قبلها وتتخطّاها. rank يبقى بـ OFFSET: درجات bm25 تُحسب
// لكل المطابقات في كل صفحة على أيّ حال، فلا يوفّر الموضع شيئاً هناك.
export function searchLibrary(db, q, { bookIds = [], limit = 20, offset = 0, exact = false, order = 'rank', after = 0, loose = false } = {}) {
  const fts = matchOf(db, q, { exact, loose, bookIds });
  if (!fts) return [];
  const byBook = order === 'book';
  const tier = tierOf(q, { exact, order, loose });
  const from = byBook && after ? stmt(db, 'SELECT book_id, seq FROM passage WHERE id = ?').get(after) : null;
  const ids = stmt(db, `SELECT passage_fts.rowid AS id FROM passage_fts
    ${bookIds.length || byBook ? 'JOIN passage p ON p.id = passage_fts.rowid' : ''}
    WHERE passage_fts MATCH ? ${inBooks(bookIds)} ${from ? 'AND (p.book_id, p.seq) > (?, ?)' : ''}
    ORDER BY ${byBook ? 'p.book_id, p.seq' : `${tier.sql}, bm25(passage_fts), passage_fts.rowid`} LIMIT ? OFFSET ?`)
    .all(fts, ...bookIds, ...(from ? [from.book_id, from.seq] : []), ...tier.args, limit, from ? 0 : offset).map((r) => r.id);
  return hydrate(db, ids, q);
}

// عدد النتائج في كل كتاب — مرة واحدة لكل بحث
export function countByBook(db, q, { exact = false } = {}) {
  return countMatches(db, toFtsQuery(q, { exact }));
}
function countMatches(db, fts) {
  if (!fts) return {};
  const rows = stmt(db, `SELECT p.book_id AS id, count(*) AS n FROM passage_fts
    JOIN passage p ON p.id = passage_fts.rowid WHERE passage_fts MATCH ? GROUP BY p.book_id`).all(fts);
  return Object.fromEntries(rows.map((r) => [r.id, r.n]));
}

// مجمّعة: أقرب perBook من كل كتاب، والكتب بحسب عدد نتائجها. يعيد { groups, counts }.
// بلا تصفية بالكتب يأتي العدد من المرور نفسه (count OVER)، فيُقرأ الفهرس مرة واحدة؛
// ومع التصفية يُحسب العدد لكل الكتب على حدة، لأن لوحة الكتب تعرض أرقامها كلها.
export function groupedResults(db, q, { bookIds = [], exact = false, perBook = 2, order = 'rank', loose = false } = {}) {
  const fts = matchOf(db, q, { exact, loose, bookIds });
  if (!fts) return { groups: [], counts: {} };
  const tier = tierOf(q, { exact, order, loose });
  // الدرجة تُحسب في الطبقة الداخلية: SQLite لا يقبل bm25 داخل دالتي نافذة
  const top = stmt(db, `SELECT id, book_id, n FROM (
      SELECT id, book_id,
             row_number() OVER (PARTITION BY book_id ORDER BY ${order === 'book' ? 'seq' : 'tier, score, id'}) AS rn,
             count(*) OVER (PARTITION BY book_id) AS n
      FROM (SELECT passage_fts.rowid AS id, p.book_id, p.seq, bm25(passage_fts) AS score, ${tier.sql} AS tier
            FROM passage_fts JOIN passage p ON p.id = passage_fts.rowid
            WHERE passage_fts MATCH ? ${inBooks(bookIds)})
    ) WHERE rn <= ?`).all(...tier.args, fts, ...bookIds, perBook);
  const counts = bookIds.length ? countMatches(db, fts) : Object.fromEntries(top.map((r) => [r.book_id, r.n]));
  const groups = new Map();
  for (const h of hydrate(db, top.map((r) => r.id), q)) {
    if (!groups.has(h.bookId)) groups.set(h.bookId, { bookId: h.bookId, book: h.book, count: counts[h.bookId] || 0, hits: [] });
    groups.get(h.bookId).hits.push(h);
  }
  return { groups: [...groups.values()].sort((a, b) => b.count - a.count || a.bookId - b.bookId), counts };
}

// الكتب مع قسمها واسمها المختصر وعدد مجلداتها، بترتيب الأقسام ثم الترتيب داخل القسم
/** كتاب رُفع من الهاتف: معرّفه Local.U… (libraryImport) */
export const isUploadedUri = (uri) => /^Local\.U[0-9a-z]+$/.test(String(uri || ''));

export function listBooks(db) {
  const order = Object.fromEntries(SECTIONS.map((s, i) => [s.id, i]));
  const cols = new Set(db.prepare('PRAGMA table_info(book)').all().map((c) => c.name));
  const extra = `${cols.has('section') ? 'b.section' : 'NULL'} AS dbSection, ${cols.has('private') ? 'b.private' : '0'} AS priv`;
  // مرور واحد لكل جدول لا مرور لكل كتاب: page بلا فهرس على book_id، فكان أول فتح بعد إعادة التشغيل يأخذ ثواني كثيرة
  const perBook = (sql) => new Map(db.prepare(sql).all().map((r) => [r.book_id, r.n]));
  const vols = perBook('SELECT book_id, COUNT(*) AS n FROM (SELECT DISTINCT book_id, vol FROM page) GROUP BY book_id');
  const passages = perBook('SELECT book_id, COUNT(*) AS n FROM passage GROUP BY book_id');
  return db.prepare(`SELECT b.id, b.uri, b.title, b.author, ${extra} FROM book b`).all()
    .map((b) => ({ ...b, vols: vols.get(b.id) ?? 0, passages: passages.get(b.id) ?? 0 }))
    // كتاب أُضيف من الهاتف (Local.U…): قسمه واسمه ومؤلّفه من القاعدة، ويُعدَّل ويُحذف من التطبيق
    .map(({ uri, title, author, dbSection, priv, ...b }) => {
      const info = bookInfo(uri, title);
      const uploaded = isUploadedUri(uri);
      return {
        ...b,
        uri,   // ثابت عبر إعادة البناء، بخلاف id — «تابع القراءة» يجد به الكتاب
        ...info,
        ...(dbSection ? { section: dbSection } : {}),
        ...(uploaded ? { name: title, by: author || null, uploaded: true } : {}),
        ...(priv ? { private: true } : {}),
      };
    })
    .sort((a, b) => (order[a.section] ?? 9) - (order[b.section] ?? 9) || a.order - b.order);
}

// نص مقطع كامل مع مساره (باب ← أب) والمقطعين المجاورين.
// المسار باستعلام واحد (WITH RECURSIVE) لا استعلام لكل مستوى، والعبارات محضّرة مرة واحدة.
export function getPassage(db, id) {
  const p = stmt(db, `
    SELECT p.id, p.seq, p.text, p.chapter_id, p.book_id, b.uri, b.title AS book, b.author, b.source, b.source_url AS sourceUrl,
           pg.vol, pg.page
    FROM passage p JOIN book b ON b.id = p.book_id LEFT JOIN page pg ON pg.id = p.page_id
    WHERE p.id = ?`).get(id);
  if (!p) return null;
  const path = p.chapter_id ? stmt(db, `
    WITH RECURSIVE up(id, parent_id, title, depth) AS (
      SELECT id, parent_id, title, 0 FROM chapter WHERE id = ?
      UNION ALL
      SELECT c.id, c.parent_id, c.title, up.depth + 1 FROM chapter c JOIN up ON c.id = up.parent_id WHERE up.depth < 7
    ) SELECT title FROM up ORDER BY depth DESC`).all(p.chapter_id).map((r) => r.title) : [];
  const prevId = stmt(db, 'SELECT id FROM passage WHERE book_id = ? AND seq < ? ORDER BY seq DESC LIMIT 1').get(p.book_id, p.seq)?.id ?? null;
  const nextId = stmt(db, 'SELECT id FROM passage WHERE book_id = ? AND seq > ? ORDER BY seq ASC LIMIT 1').get(p.book_id, p.seq)?.id ?? null;
  // موضع المقطع في كتابه («تابع القراءة» يرسم به شريط التقدّم)
  const pos = stmt(db, 'SELECT COUNT(*) AS n FROM passage WHERE book_id = ? AND seq <= ?').get(p.book_id, p.seq).n;
  const total = stmt(db, 'SELECT COUNT(*) AS n FROM passage WHERE book_id = ?').get(p.book_id).n;
  const { chapter_id, book_id, seq, uri, source, sourceUrl, ...rest } = p; // eslint-disable-line no-unused-vars
  // bookUri: اسم الكتاب الثابت — أرقام الكتب والمقاطع تتغيّر بإعادة البناء، فموضع القراءة يُحفظ به
  return { ...rest, book: bookInfo(uri, rest.book).name, ...sourceOf(uri, p.vol, p.page, source), bookId: book_id, bookUri: uri, pos, total, chapterPath: path, prevId, nextId };
}

/** المقاطع التالية لمقطع في كتابه، كاملة كما في getPassage: صفحات القراءة المتّصلة في طلب واحد */
export function nextPassages(db, id, count) {
  const from = stmt(db, 'SELECT book_id, seq FROM passage WHERE id = ?').get(id);
  if (!from) return null;
  return stmt(db, 'SELECT id FROM passage WHERE book_id = ? AND seq > ? ORDER BY seq ASC LIMIT ?')
    .all(from.book_id, from.seq, count).map((r) => getPassage(db, r.id));
}
