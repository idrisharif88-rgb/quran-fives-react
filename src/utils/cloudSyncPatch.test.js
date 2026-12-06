import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('./syncConfig', () => ({ SYNC_URL: 'https://sync.test', SYNC_ENABLED: true }));
vi.mock('./syncAccount', () => ({ readAccount: () => ({ user: 'u', code: 'c' }), authHeaders: () => ({}) }));
vi.mock('./syncMeta', () => ({ getSyncMeta: () => ({ updatedAt: 0 }), setSyncMeta: vi.fn(), setSyncBase: vi.fn(), getSyncBase: () => null }));

const { putState } = await import('./cloudSync');

const big = { notes: Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`n${i}`, 'نصّ طويل '.repeat(5)])), index: 1 };
let calls;
const reply = (status, body = { ok: true, updatedAt: 99 }) => ({ ok: status < 400, status, json: async () => body });

beforeEach(() => { calls = []; });
const fetchWith = (...statuses) => {
  globalThis.fetch = vi.fn(async (url, opts) => {
    calls.push(opts.method);
    return reply(statuses[calls.length - 1] ?? 200);
  });
};

describe('putState: التغييرات وحدها ثم الكاملة', () => {
  it('فرق صغير على أساس معروف: PATCH وحده', async () => {
    fetchWith(200);
    expect(await putState({ ...big, index: 2 }, 50, big)).toBe(99);
    expect(calls).toEqual(['PATCH']);
    const sent = JSON.parse(globalThis.fetch.mock.calls[0][1].body);
    expect(sent.ops).toEqual([{ p: ['index'], v: 2 }]);
    expect(sent.baseHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('412 (أساس لا يطابق) أو 404 (خادم قديم): يعيد الرفع كاملاً بالمعرّف نفسه', async () => {
    for (const status of [412, 404]) {
      calls = [];
      fetchWith(status, 200);
      await putState({ ...big, index: 3 }, 50, big);
      expect(calls).toEqual(['PATCH', 'PUT']);
      const [patch, put] = globalThis.fetch.mock.calls.map((c) => JSON.parse(c[1].body));
      expect(put.writeId).toBe(patch.writeId);
      expect(put.state.index).toBe(3);
    }
  });

  it('409 تعارض: لا رفع كامل فوق الأحدث', async () => {
    fetchWith(409);
    await expect(putState({ ...big, index: 4 }, 50, big)).rejects.toMatchObject({ status: 409 });
    expect(calls).toEqual(['PATCH']);
  });

  it('بلا أساس، أو فرق كبير: PUT مباشرة', async () => {
    fetchWith(200);
    await putState(big, 0, null);
    fetchWith(200);
    await putState({ other: big.notes }, 50, big);
    expect(calls).toEqual(['PUT', 'PUT']);
  });
});
