import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';

// حساب مراجعة Google Play (REVIEW_EMAILS): كلمة السر وحدها تكفي، وغيره يبقى برمز البريد ومفتاح الجهاز.
let dataDir, srv, base;
const h = (u, p) => ({ Authorization: 'Basic ' + Buffer.from(`${u}:${p}`).toString('base64') });
const review = h('play.review@example.com', 'Review#2026');
const other = h('someone@example.com', 'Other#2026x');
const owner = h('owner@example.com', 'Owner#2026x');
const post = (route, hh) => fetch(base + route, { method: 'POST', headers: hh }).then((r) => r.status);
const get = (route, hh) => fetch(base + route, { headers: hh }).then((r) => r.status);

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-review-'));
  const made = createApp({ dataDir, adminUser: 'owner@example.com', sendMail: async () => {},
    reviewUsers: ['Play.Review@example.com', 'owner@example.com'] });
  srv = await new Promise((r) => { const x = made.app.listen(0, () => r(x)); });
  base = `http://127.0.0.1:${srv.address().port}`;
  await made.accounts.create('play.review@example.com', 'Review#2026', 'مراجع', true);
  await made.accounts.create('someone@example.com', 'Other#2026x', 'آخر', true);
  await made.accounts.create('owner@example.com', 'Owner#2026x', 'المالك', true);
});
after(async () => { srv.close(); await fs.rm(dataDir, { recursive: true, force: true }); });

test('حساب المراجعة يدخل ويقرأ بياناته بلا رمز ولا مفتاح جهاز', async () => {
  assert.equal(await post('/api/auth/login', review), 200);
  assert.notEqual(await get('/api/state', review), 401);
});

test('غيره يبقى بخطوتين، والمالك لا يُعفى ولو أُدرج', async () => {
  assert.equal(await post('/api/auth/login', other), 202);
  assert.equal(await get('/api/state', other), 401);
  assert.equal(await post('/api/auth/login', owner), 202);
  assert.equal(await get('/api/state', owner), 401);
});

test('كلمة سر خاطئة تُرفض لحساب المراجعة أيضاً', async () => {
  assert.equal(await post('/api/auth/login', h('play.review@example.com', 'wrong#2026')), 401);
});
