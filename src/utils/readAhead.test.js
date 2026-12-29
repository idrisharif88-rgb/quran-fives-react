import { expect, it, vi } from 'vitest';
import { createReadAhead } from './readAhead';

const LAST = 40;
const page = (id) => ({ id, nextId: id < LAST ? id + 1 : null });
function setup(fetchNext) {
  const cache = new Map();
  const remember = (p) => cache.set(p.id, p);
  const fallback = vi.fn(async (id) => remember(page(id)));
  const next = vi.fn(fetchNext ?? (async (id, n) => Array.from({ length: n }, (_, k) => id + 1 + k).filter((x) => x <= LAST).map(page)));
  return { cache, next, fallback, readAhead: createReadAhead({ cached: (id) => cache.get(id) ?? null, fetchNext: next, remember, fallback }) };
}

it('قراءة أربعين صفحة: كل صفحة جاهزة قبل فتحها، بطلبات قليلة', async () => {
  const t = setup();
  for (let id = 1; id <= LAST; id++) {
    if (id > 1) expect(t.cache.has(id)).toBe(true);
    await t.readAhead(page(id));
  }
  expect(t.next.mock.calls.length).toBeLessThanOrEqual(8);
});

it('لا طلبين معاً، ولا طلب في آخر الكتاب', async () => {
  const t = setup();
  await Promise.all([t.readAhead(page(1)), t.readAhead(page(1))]);
  expect(t.next).toHaveBeenCalledTimes(1);
  await t.readAhead(page(LAST));
  expect(t.next).toHaveBeenCalledTimes(1);
});

it('سيرفر قديم أو انقطاع: تُجلب الصفحة التالية وحدها، ثم يُعاد', async () => {
  const t = setup(async () => { throw new Error('404'); });
  await t.readAhead(page(1));
  expect(t.fallback).toHaveBeenCalledWith(2);
  await t.readAhead(page(2));
  expect(t.next).toHaveBeenCalledTimes(2);
});
