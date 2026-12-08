import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSessions } from '../sessions.js';

const DAY = 24 * 60 * 60 * 1000;

function memoryStore() {
  const files = new Map();
  return {
    read: async (key, file, fallback) => structuredClone(files.get(key + file) ?? fallback),
    write: async (key, file, value) => { files.set(key + file, structuredClone(value)); },
  };
}

test('جلسة لم تُستعمل 30 يوماً تنتهي، والمستعملة تبقى حتى 90 يوماً', async () => {
  let clock = 0;
  const sessions = createSessions(memoryStore(), { now: () => clock });
  const idle = await sessions.issue('u');
  const used = await sessions.issue('u');

  for (let day = 1; day <= 29; day++) {
    clock = day * DAY;
    assert.equal(await sessions.has('u', used), true);
  }
  clock = 30 * DAY;
  assert.equal(await sessions.has('u', idle), false);   // لم تُستعمل 30 يوماً
  assert.equal(await sessions.has('u', used), true);

  clock = 60 * DAY;
  assert.equal(await sessions.has('u', used), false);   // آخر استعمال (اليوم 30) قبل 30 يوماً

  const fresh = await sessions.issue('u');
  for (let day = 61; day < 150; day += 20) {
    clock = day * DAY;
    assert.equal(await sessions.has('u', fresh), true);
  }
  clock = 150 * DAY;                                      // 90 يوماً منذ الإنشاء (اليوم 60)
  assert.equal(await sessions.has('u', fresh), false);
});
