import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { hashState, validOps } from '../statePatch.js';

let dir, srv, base;
const auth = { Authorization: 'Basic ' + Buffer.from('owner:12345').toString('base64'), 'Content-Type': 'application/json' };
const call = async (method, body) => {
  const r = await fetch(base + '/api/state', { method, headers: auth, body: body && JSON.stringify(body) });
  return { status: r.status, json: await r.json() };
};
const patchBody = (from, to, ops, updatedAt, extra = {}) => ({ ops, baseHash: hashState(from), resultHash: hashState(to), baseUpdatedAt: updatedAt, writeId: String(Math.random()), ...extra });

before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-patch-'));
  const { app, store, accounts } = createApp({ dataDir: dir, adminUser: 'Owner' });
  await migrateLegacyOwner({ store, accounts, dataDir: dir, user: 'Owner', code: '12345' });
  srv = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${srv.address().port}`;
});
after(async () => {
  srv.close();
  await fs.rm(dir, { recursive: true, force: true });
});

test('PATCH يطبّق الفرق ويحفظ الحالة نفسها التي أرادها الجهاز', async () => {
  const s0 = { index: 1, notes: { a: 'x', b: 'y' } };
  const put = await call('PUT', { state: s0, baseUpdatedAt: (await call('GET')).json.updatedAt, writeId: 'w0' });
  assert.equal(put.status, 200);
  const s1 = { index: 2, notes: { a: 'x' } };
  const ops = [{ p: ['index'], v: 2 }, { p: ['notes', 'b'], d: 1 }];
  const r = await call('PATCH', patchBody(s0, s1, ops, put.json.updatedAt));
  assert.equal(r.status, 200);
  assert.deepEqual((await call('GET')).json.state, s1);
});

test('أساس قديم 409، وأساس أو ناتج لا يطابق 412 بلا كتابة', async () => {
  const { updatedAt, state } = (await call('GET')).json;
  assert.equal((await call('PATCH', patchBody(state, state, [], updatedAt - 1))).status, 409);
  const wrongBase = await call('PATCH', patchBody({ other: 1 }, { ...state, index: 9 }, [{ p: ['index'], v: 9 }], updatedAt));
  assert.equal(wrongBase.status, 412);
  assert.equal(wrongBase.json.code, 'base-mismatch');
  const wrongResult = await call('PATCH', patchBody(state, { ...state, index: 8 }, [{ p: ['index'], v: 9 }], updatedAt));
  assert.equal(wrongResult.status, 412);
  assert.equal(wrongResult.json.code, 'result-mismatch');
  assert.deepEqual((await call('GET')).json.state, state);
});

test('إعادة إرسال المعرّف نفسه نجاح لا تعارض', async () => {
  const { updatedAt, state } = (await call('GET')).json;
  const body = patchBody(state, { ...state, index: 5 }, [{ p: ['index'], v: 5 }], updatedAt);
  const first = await call('PATCH', body);
  const again = await call('PATCH', body);
  assert.equal(again.status, 200);
  assert.equal(again.json.updatedAt, first.json.updatedAt);
});

test('مفاتيح تلويث النموذج والحمولة الفاسدة تُرفض 400', async () => {
  assert.equal(validOps([{ p: ['__proto__', 'polluted'], v: 1 }]), false);
  assert.equal(validOps([{ p: ['a', 'constructor'], v: 1 }]), false);
  assert.equal(validOps([{ p: [1], v: 1 }]), false);
  assert.equal(validOps([{ p: ['a'], d: 1, v: 2 }]), false);
  assert.equal(validOps([{ p: ['a'] }]), false);
  const { updatedAt, state } = (await call('GET')).json;
  const r = await call('PATCH', patchBody(state, state, [{ p: ['__proto__', 'x'], v: 1 }], updatedAt));
  assert.equal(r.status, 400);
  assert.equal({}.x, undefined);
});

test('بلا دخول 401', async () => {
  const r = await fetch(base + '/api/state', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(r.status, 401);
});
