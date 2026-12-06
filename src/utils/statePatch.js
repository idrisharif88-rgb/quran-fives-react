// ─── رفع التغييرات وحدها (PATCH /api/state) ───
// الفرق بين آخر نسخة اتّفق عليها الجهاز والخادم وبين الحالة الآن: عمليات على مسارات الكائنات.
// { p: [مفاتيح], v: قيمة } تضع، و { p: [مفاتيح], d: 1 } تحذف. المصفوفات تُستبدل كاملة إن تغيّرت.
// البصمة (sha256 لنصّ JSON مرتّب المفاتيح) قبل التطبيق وبعده: الخادم يرفض أي اختلاف (412)
// فيرفع الجهاز الحالة كاملة كما كان. هكذا لا يمكن أن تنحرف نسخة الخادم بصمت.
// نسخة الخادم من هذه الدوال في server/statePatch.js — غيّرهما معاً.

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** JSON بمفاتيح مرتّبة: النصّ نفسه للقيمة نفسها مهما اختلف ترتيب الإدخال */
export function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map((v) => (v === undefined ? 'null' : stableStringify(v))).join(',')}]`;
  if (isPlain(value)) {
    const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

const same = (a, b) => stableStringify(a) === stableStringify(b);

/** عمليات تحوّل base إلى next */
export function diffState(base, next, path = [], ops = []) {
  if (!isPlain(base) || !isPlain(next)) {
    if (!same(base, next)) ops.push({ p: path, v: next });
    return ops;
  }
  for (const key of Object.keys(base)) {
    if (next[key] === undefined && base[key] !== undefined) ops.push({ p: [...path, key], d: 1 });
  }
  for (const key of Object.keys(next)) {
    if (next[key] === undefined) continue;
    if (base[key] === undefined) ops.push({ p: [...path, key], v: next[key] });
    else diffState(base[key], next[key], [...path, key], ops);
  }
  return ops;
}

/** يطبّق العمليات على نسخة من state (لا يغيّر الأصل) */
export function applyPatch(state, ops) {
  let root = structuredClone(state);
  for (const op of ops) {
    if (!op.p.length) { root = op.d ? null : structuredClone(op.v); continue; }
    let node = root;
    for (const key of op.p.slice(0, -1)) {
      if (!isPlain(node[key])) node[key] = {};
      node = node[key];
    }
    const last = op.p[op.p.length - 1];
    if (op.d) delete node[last];
    else node[last] = structuredClone(op.v);
  }
  return root;
}

/** بصمة الحالة، أو null حيث لا يتوفّر crypto.subtle (فيُرفع كاملاً) */
export async function hashState(state) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return null;
  const bytes = new TextEncoder().encode(stableStringify(state));
  const digest = await subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
