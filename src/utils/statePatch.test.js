import { describe, it, expect } from 'vitest';
import { diffState, applyPatch, hashState, stableStringify } from './statePatch';
import * as serverPatch from '../../server/statePatch.js';

const base = {
  currentIndex: 120,
  stepSize: 5,
  starredByStep: { 5: [1, 2, 3] },
  notes: { '2:255': 'آية الكرسي', '1:1': 'البسملة' },
  sessions: [{ id: 'a', pages: 20 }],
  empty: null,
};

describe('diffState / applyPatch', () => {
  it('ينتج الحالة الجديدة بالضبط: تعديل، إضافة، حذف، مصفوفة، null', () => {
    const next = {
      ...base,
      currentIndex: 121,
      starredByStep: { 5: [1, 2, 3, 4], 7: [9] },
      notes: { '2:255': 'آية الكرسي' },
      sessions: [...base.sessions, { id: 'b', pages: 5 }],
      empty: { now: true },
      fresh: null,
    };
    const ops = diffState(base, next);
    expect(applyPatch(base, ops)).toEqual(next);
    expect(ops).toContainEqual({ p: ['notes', '1:1'], d: 1 });
    expect(ops).toContainEqual({ p: ['currentIndex'], v: 121 });
    expect(ops.find((o) => o.p.join() === 'sessions').v).toHaveLength(2); // المصفوفة كاملة
  });

  it('لا فرق = لا عمليات، والأصل لا يتغيّر', () => {
    const copy = structuredClone(base);
    expect(diffState(base, copy)).toEqual([]);
    applyPatch(base, [{ p: ['stepSize'], v: 7 }]);
    expect(base.stepSize).toBe(5);
  });

  it('ترتيب المفاتيح لا يغيّر النصّ ولا البصمة', async () => {
    expect(stableStringify({ b: 1, a: [{ d: 2, c: 3 }] })).toBe(stableStringify({ a: [{ c: 3, d: 2 }], b: 1 }));
    expect(await hashState({ b: 1, a: 2 })).toBe(await hashState({ a: 2, b: 1 }));
  });

  it('بصمة الجهاز تطابق بصمة الخادم حرفاً حرفاً', async () => {
    const samples = [base, { ...base, notes: { 'ع': 'نصّ عربي «مقتبس»\n' } }, { x: [1, null, { y: 'z' }], n: 0.1 }];
    for (const s of samples) {
      expect(await hashState(s)).toBe(serverPatch.hashState(s));
      expect(serverPatch.applyPatch(s, diffState(s, { ...s, extra: 1 }))).toEqual({ ...s, extra: 1 });
    }
  });
});
