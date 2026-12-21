// «اذهب إلى صفحة» في القارئ: مدى الصفحات في كلّ مجلد، والمقطع الذي يقع فيه رقم صفحة.
// المقطع يُنسب إلى الصفحة التي يبدأ فيها، وقد يمتدّ على صفحات بعدها بلا مقطع يبدأ فيها؛
// لذا الصفحة المطلوبة = آخر مقطع يبدأ عندها أو قبلها في المجلد نفسه، لا أوّل مقطع بعدها.

const cache = new WeakMap();
const stmt = (db, sql) => {
  let m = cache.get(db);
  if (!m) cache.set(db, (m = new Map()));
  let s = m.get(sql);
  if (!s) m.set(sql, (s = db.prepare(sql)));
  return s;
};

/** [{ vol, from, to }] — المجلدات التي فيها نصّ، بترتيبها. كتاب بمجلد واحد مجلده 0 */
export function pageRanges(db, bookId) {
  return stmt(db, `
    SELECT pg.vol AS vol, MIN(pg.page) AS "from", MAX(pg.page) AS "to"
    FROM passage p JOIN page pg ON pg.id = p.page_id
    WHERE p.book_id = ? GROUP BY pg.vol ORDER BY pg.vol`).all(bookId)
    .map((r) => ({ vol: r.vol, from: r.from, to: r.to }));
}

/** { passageId, vol, page, exact } أو null إن لم يكن في المجلد نصّ */
export function passageAtPage(db, bookId, vol, page) {
  const at = stmt(db, `
    SELECT p.id, pg.vol, pg.page FROM passage p JOIN page pg ON pg.id = p.page_id
    WHERE p.book_id = ? AND pg.vol = ? AND pg.page <= ?
    ORDER BY pg.page DESC, p.seq ASC LIMIT 1`).get(bookId, vol, page)
    // قبل أوّل صفحة فيها نصّ: أوّل مقطع في المجلد
    ?? stmt(db, `
    SELECT p.id, pg.vol, pg.page FROM passage p JOIN page pg ON pg.id = p.page_id
    WHERE p.book_id = ? AND pg.vol = ? ORDER BY pg.page ASC, p.seq ASC LIMIT 1`).get(bookId, vol);
  if (!at) return null;
  return { passageId: at.id, vol: at.vol, page: at.page, exact: at.page === page };
}
