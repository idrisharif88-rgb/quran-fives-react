// كتابات متزامنة للملف نفسه: لا تفشل واحدة، ولا يبقى ملف مؤقت
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../store.js';

test('parallel writes to one file all succeed and leave it whole', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'store-'));
  try {
    const store = createStore(dir);
    await Promise.all(Array.from({ length: 40 }, (_, n) => store.write('k', 'sessions.json', { n })));
    const saved = await store.read('k', 'sessions.json', null);
    assert.equal(typeof saved?.n, 'number');
    const files = await fs.readdir(dir, { recursive: true });
    assert.deepEqual(files.filter((f) => f.endsWith('.tmp')), []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
