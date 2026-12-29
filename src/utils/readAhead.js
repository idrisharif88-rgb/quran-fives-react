// القراءة المتّصلة في المكتبة والملازم (المالك، 2026-12-29: الصفحة التالية كانت تتأخّر).
// كل طلب رحلتان إلى السيرفر (إذن CORS ثم الصفحة)، فالصفحات التالية تأتي معاً في طلب واحد قبل الوصول إليها.
const BATCH = 10;
const ENOUGH = 5;   // ما دام أمام القارئ هذا العدد جاهزاً فلا طلب

/** cached(id) → المقطع أو null؛ fetchNext(id, count) → [مقاطع بعد id]؛ fallback(id): سيرفر قديم بلا هذا المسار */
export function createReadAhead({ cached, fetchNext, remember, fallback }) {
  let busy = false;
  return async function readAhead(passage) {
    let last = passage;
    let ready = 0;
    while (last.nextId && ready < ENOUGH && cached(last.nextId)) { last = cached(last.nextId); ready += 1; }
    if (busy || ready >= ENOUGH || !last.nextId) return;
    busy = true;
    try {
      (await fetchNext(last.id, BATCH)).forEach(remember);
    } catch {
      await fallback(last.nextId);
    } finally {
      busy = false;
    }
  };
}
