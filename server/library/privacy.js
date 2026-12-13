// كتب خاصّة بالمالك (المالك، 2026-12-13): «#META# 900.Private :: yes» في ملف الكتاب يجعله مخفيّاً
// عن كل حساب غير المالك — في قائمة الكتب والبحث والنصّ والمساعد. قاعدة قديمة بلا العمود = لا كتب خاصّة.

const cache = new WeakMap();

/** معرّفات الكتب الخاصّة (Set)، تُقرأ مرّة لكل قاعدة: لا تتغيّر إلا بإعادة البناء وإعادة التشغيل */
export function privateBookIds(db) {
  if (!cache.has(db)) {
    let ids;
    try { ids = new Set(db.prepare('SELECT id FROM book WHERE private = 1').all().map((r) => Number(r.id))); } catch { ids = new Set(); }
    const all = db.prepare('SELECT id FROM book ORDER BY id').all().map((r) => Number(r.id));
    cache.set(db, { ids, publicIds: all.filter((id) => !ids.has(id)) });
  }
  return cache.get(db);
}

/**
 * الكتب التي يُبحث فيها لغير المالك: المطلوبة بلا الخاصّة، أو كل العامّة إن لم يُطلب شيء.
 * يعيد null إن لم يبقَ كتاب (طلب كتاباً خاصّاً وحده) — النتيجة فارغة.
 */
export function visibleBookIds(db, requested, isOwner) {
  if (isOwner) return requested;
  const { ids, publicIds } = privateBookIds(db);
  if (!ids.size) return requested;
  if (!requested.length) return publicIds;
  const kept = requested.filter((id) => !ids.has(id));
  return kept.length ? kept : null;
}

/** هل يُخفى هذا المقطع عن غير المالك؟ */
export function isPrivatePassage(db, passageId) {
  const { ids } = privateBookIds(db);
  if (!ids.size) return false;
  const row = db.prepare('SELECT book_id FROM passage WHERE id = ?').get(passageId);
  return Boolean(row && ids.has(Number(row.book_id)));
}
