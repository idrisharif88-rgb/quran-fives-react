// «اقرأ من البداية» (2026-12-14): أوّل مقطع في الكتاب، وأبوابه بأوّل مقطع في كلّ منها.
// الأبواب من أعلى مستوى فيه أكثر من باب واحد (كتاب كلّه تحت عنوان واحد يُعرض ما تحته).
const MAX_CHAPTERS = 300;

export function bookContents(db, bookId) {
  const first = db.prepare('SELECT id FROM passage WHERE book_id = ? ORDER BY seq LIMIT 1').get(bookId);
  if (!first) return null;
  const chapters = db.prepare('SELECT id, parent_id AS parent, level, title, seq FROM chapter WHERE book_id = ? ORDER BY seq').all(bookId);
  // أوّل مقطع في كلّ باب (SQLite يعيد id صفّ MIN(seq))
  const starts = new Map(db.prepare(`
    SELECT p.chapter_id AS chapter, p.id, MIN(p.seq) AS seq, pg.vol, pg.page
    FROM passage p LEFT JOIN page pg ON pg.id = p.page_id
    WHERE p.book_id = ? AND p.chapter_id IS NOT NULL GROUP BY p.chapter_id`).all(bookId).map((r) => [r.chapter, r]));
  const byId = new Map(chapters.map((c) => [c.id, c]));
  const depth = (c) => { let d = 0; for (let x = c; x?.parent && d < 8; x = byId.get(x.parent)) d++; return d; };
  // المستوى المعروض: أوّل عمق فيه بابان فأكثر
  const counts = {};
  for (const c of chapters) { const d = depth(c); counts[d] = (counts[d] || 0) + 1; }
  const level = Object.keys(counts).map(Number).sort((a, b) => a - b).find((d) => counts[d] > 1) ?? 0;
  // أوّل مقطع لباب = أصغر seq فيه وفي ما تحته
  const best = new Map();
  for (const c of chapters) {
    const s = starts.get(c.id);
    if (!s) continue;
    let top = c;
    while (top && depth(top) > level) top = byId.get(top.parent);
    if (!top || depth(top) !== level) continue;
    const cur = best.get(top.id);
    if (!cur || s.seq < cur.seq) best.set(top.id, s);
  }
  const list = chapters
    .filter((c) => best.has(c.id))
    .map((c) => { const s = best.get(c.id); return { title: c.title, passageId: s.id, vol: s.vol ?? null, page: s.page ?? null }; })
    .slice(0, MAX_CHAPTERS);
  return { first: first.id, chapters: list };
}
