import { createHash } from 'node:crypto';

// تطبيق «التغييرات وحدها» على حالة المستخدم (PATCH /api/state).
// نسخة الجهاز من هذه الدوال في src/utils/statePatch.js — غيّرهما معاً، والبصمة يجب أن تتطابق حرفاً حرفاً.
// العملية: { p: [مفاتيح], v: قيمة } تضع، { p: [مفاتيح], d: 1 } تحذف.

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map((v) => (v === undefined ? 'null' : stableStringify(v))).join(',')}]`;
  if (isPlain(value)) {
    const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export const hashState = (state) => createHash('sha256').update(stableStringify(state)).digest('hex');

// مفاتيح تفتح باب تلويث النموذج (prototype pollution) في كائنات الخادم
const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_OPS = 5000;
const MAX_DEPTH = 32;

/** عمليات سليمة الشكل؟ تُرفض قبل أي تطبيق */
export function validOps(ops) {
  if (!Array.isArray(ops) || ops.length > MAX_OPS) return false;
  return ops.every((op) => isPlain(op)
    && Array.isArray(op.p) && op.p.length <= MAX_DEPTH
    && op.p.every((k) => typeof k === 'string' && !FORBIDDEN.has(k))
    && (op.d === 1 ? !('v' in op) : 'v' in op));
}

export function applyPatch(state, ops) {
  let root = structuredClone(state);
  for (const op of ops) {
    if (!op.p.length) { root = op.d ? null : structuredClone(op.v); continue; }
    let node = root;
    for (const key of op.p.slice(0, -1)) {
      if (!isPlain(node[key]) || !Object.hasOwn(node, key)) node[key] = {};
      node = node[key];
    }
    const last = op.p[op.p.length - 1];
    if (op.d) delete node[last];
    else node[last] = structuredClone(op.v);
  }
  return root;
}
