// «أجهزتي»: العرض بلا أسرار، الإزالة تُخرج الجهاز وحده، ولا يعود جهاز أُزيل
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { createDevices } from '../devices.js';
import { userKey } from '../store.js';

const DAY = 24 * 60 * 60 * 1000;
const UA = 'Mozilla/5.0 (Linux; Android 10; SM-N960F Build/QP1A; wv)';
let dataDir, server, base, store, accounts, devices;

const head = (user, device, code = 'Pass123!') => ({
  'Content-Type': 'application/json', 'User-Agent': UA,
  Authorization: 'Basic ' + Buffer.from(`${user}:${code}`).toString('base64'),
  ...(device ? { 'X-Device': device } : {}),
});
const get = async (route, headers) => { const r = await fetch(base + route, { headers }); return { status: r.status, json: await r.json() }; };
const post = async (route, headers, body) => { const r = await fetch(base + route, { method: 'POST', headers, body: JSON.stringify(body) }); return { status: r.status, json: await r.json() }; };

async function account(user) {
  await accounts.createFromHash(user, { ...await accounts.hashNew('Pass123!'), name: 'تجربة' });
  await accounts.setApproved(user, true);
}

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-dev-'));
  const made = createApp({ dataDir, adminUser: 'owner@x.com', sendMail: async () => {} });
  ({ store, accounts } = made);
  devices = createDevices(store);
  server = await new Promise((r) => { const s = made.app.listen(0, () => r(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  await account('a@x.com');
  await account('b@x.com');
});
after(async () => { server.close(); server.closeAllConnections?.(); await fs.rm(dataDir, { recursive: true, force: true }); });

test('القائمة: الحالي أوّلاً، وبلا بصمة ولا مفتاح', async () => {
  const phone = await devices.issue(userKey('a@x.com'), UA);
  const tablet = await devices.issue(userKey('a@x.com'), 'Tablet');
  const { status, json } = await get('/api/auth/devices', head('a@x.com', phone));
  assert.equal(status, 200);
  assert.deepEqual(json.devices.map((d) => d.current), [true, false]);
  assert.equal(json.devices[1].ua, 'Tablet');
  assert.deepEqual(Object.keys(json.devices[0]).sort(), ['createdAt', 'current', 'id', 'ua', 'usedAt']);
  assert.ok(!JSON.stringify(json).includes(tablet));
});

test('الإزالة تُخرج الجهاز وحده، والحالي لا يُزال من هنا', async () => {
  const key = userKey('a@x.com');
  await devices.clear(key);
  const mine = await devices.issue(key, 'mine');
  const lost = await devices.issue(key, 'lost');
  const list = (await get('/api/auth/devices', head('a@x.com', mine))).json.devices;
  const lostId = list.find((d) => !d.current).id;
  assert.equal((await get('/api/state', head('a@x.com', lost))).status, 200);
  assert.equal((await post('/api/auth/devices/remove', head('a@x.com', mine), { id: list[0].id })).status, 400);
  assert.equal((await post('/api/auth/devices/remove', head('a@x.com', mine), { id: lostId })).status, 200);
  assert.equal((await get('/api/state', head('a@x.com', lost))).status, 401);
  assert.equal((await get('/api/state', head('a@x.com', mine))).status, 200);
  assert.equal((await post('/api/auth/devices/remove', head('a@x.com', mine), { id: lostId })).status, 404);
});

test('لا أحد يرى أجهزة غيره ولا يزيلها، ولا بلا جهاز موثوق', async () => {
  const a = userKey('a@x.com'); const b = userKey('b@x.com');
  const aPhone = await devices.issue(a, 'a'); const bPhone = await devices.issue(b, 'b');
  const aId = (await devices.view(a, aPhone))[0].id;
  assert.equal((await post('/api/auth/devices/remove', head('b@x.com', bPhone), { id: aId })).status, 404);
  assert.equal(await devices.has(a, aPhone), true);
  assert.equal((await get('/api/auth/devices', head('a@x.com'))).status, 401);
  assert.equal((await post('/api/auth/devices/remove', head('b@x.com', bPhone), {})).status, 400);
});

test('جهاز قديم بلا نوع يُعرف عند استعماله، ومرّة في اليوم', async () => {
  let clock = 100 * DAY; let writes = 0;
  const files = new Map();
  const memory = { read: async (k, f, d) => structuredClone(files.get(k) ?? d), write: async (k, f, v) => { writes += 1; files.set(k, structuredClone(v)); } };
  const d = createDevices(memory, { now: () => clock });
  const token = await d.issue('u', '');
  const saved = files.get('u'); delete saved.list[0].ua; delete saved.list[0].usedAt;   // كما كُتبت قبل الميزة
  writes = 0;
  assert.equal(await d.has('u', token, UA), true);
  assert.equal(await d.has('u', token, UA), true);
  assert.equal(writes, 1);
  assert.equal((await d.view('u', token))[0].ua, UA);
  clock += DAY;
  await d.has('u', token, UA);
  assert.equal(writes, 2);
});

test('إزالة مع تحديث آخر استعمال في اللحظة نفسها: الجهاز لا يعود', async () => {
  let clock = 0;
  const files = new Map();
  const wait = () => new Promise((r) => setTimeout(r, 2));
  const slow = { read: async (k, f, d) => { await wait(); return structuredClone(files.get(k) ?? d); }, write: async (k, f, v) => { await wait(); files.set(k, structuredClone(v)); } };
  const d = createDevices(slow, { now: () => clock });
  const token = await d.issue('u', 'x');
  const { id } = (await d.view('u'))[0];
  clock = 2 * DAY;
  await Promise.all([d.has('u', token, 'x'), d.remove('u', id), d.has('u', token, 'x')]);
  assert.equal(await d.has('u', token), false);
});
