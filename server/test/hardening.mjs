import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { createStore, userKey } from '../store.js';
import { createDataCrypto, loadDataKey, verifyDataKey } from '../dataCrypto.js';
import { openLibrary, addBook } from '../library/build.js';

const SAMPLE = `#META# 000.BookURI :: #0001.Test.Book
#META# 020.BookTITLE :: كتاب تجريبي
#META#Header#End#

### | (كتاب الصلاة)
PageV01P005
# الصلاة عمود الدين
`;

let dataDir;
const key = randomBytes(32);
const auth = { Authorization: 'Basic ' + Buffer.from('owner:12345').toString('base64') };

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-hard-'));
});
after(async () => {
  await fs.rm(dataDir, { recursive: true, force: true });
});

test('المفتاح: 64 حرفاً سداسياً، وبلا مفتاح لا تشفير', () => {
  assert.equal(loadDataKey({}), null);
  assert.equal(loadDataKey({ DATA_KEY: key.toString('hex') }).length, 32);
  assert.throws(() => loadDataKey({ DATA_KEY: 'abc' }), { code: 'DATA_KEY' });
});

test('الملفّ يُكتب مشفّراً ويُقرأ كما هو، والقديم النصّي يُقرأ أيضاً', async () => {
  const store = createStore(dataDir, 'users', createDataCrypto(key));
  await store.write('k1', 'state.json', { note: 'سرّ' });
  const raw = await fs.readFile(path.join(dataDir, 'users', 'k1', 'state.json'), 'utf8');
  assert.ok(!raw.includes('سرّ'));
  assert.equal(JSON.parse(raw).enc, 'aes-256-gcm');
  assert.deepEqual(await store.read('k1', 'state.json', null), { note: 'سرّ' });

  await fs.writeFile(path.join(dataDir, 'users', 'k1', 'old.json'), JSON.stringify({ old: true }));
  assert.deepEqual(await store.read('k1', 'old.json', null), { old: true });
});

test('ملفّ مشفّر بلا مفتاح أو بمفتاح خطأ يرمي، ولا يُعامَل كمفقود', async () => {
  const noKey = createStore(dataDir, 'users');
  await assert.rejects(noKey.read('k1', 'state.json', null), { code: 'DATA_KEY' });
  const wrong = createStore(dataDir, 'users', createDataCrypto(randomBytes(32)));
  await assert.rejects(wrong.read('k1', 'state.json', null), { code: 'DATA_KEY' });
  // الملفّ المفقود فعلاً يعيد القيمة الافتراضية كما كان
  assert.equal(await wrong.read('k1', 'missing.json', 'none'), 'none');
});

test('الخادم بمفتاح: الحساب يُحفظ مشفّراً، والتشغيل بمفتاح خطأ يُكتشف', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-hard-app-'));
  const { store, accounts } = createApp({ dataDir: dir, adminUser: 'Owner', dataKey: key });
  await migrateLegacyOwner({ store, accounts, dataDir: dir, user: 'Owner', code: '12345' });
  const raw = await fs.readFile(path.join(dir, 'users', userKey('Owner'), 'account.json'), 'utf8');
  assert.equal(JSON.parse(raw).enc, 'aes-256-gcm');
  const usersDir = path.join(dir, 'users');
  assert.equal(await verifyDataKey(usersDir, createDataCrypto(key)), true);
  await assert.rejects(verifyDataKey(usersDir, createDataCrypto(randomBytes(32))), { code: 'DATA_KEY' });
  await assert.rejects(verifyDataKey(usersDir, createDataCrypto(null)), { code: 'DATA_KEY' });
  await fs.rm(dir, { recursive: true, force: true });
});

test('بحث المكتبة محدود لكل حساب، والنصّ الواحد غير محدود', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-hard-lib-'));
  const libFile = path.join(dir, 'lib.db');
  const db = openLibrary(libFile);
  addBook(db, SAMPLE);
  db.close();
  const { app, store, accounts } = createApp({ dataDir: dir, adminUser: 'Owner', libraryFile: libFile, limits: { librarySearch: { windowMs: 60_000, max: 3 } } });
  await migrateLegacyOwner({ store, accounts, dataDir: dir, user: 'Owner', code: '12345' });
  const srv = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const status = async (route) => (await fetch(base + route, { headers: auth })).status;

  assert.equal(await status('/api/library/search?q=الصلاة'), 200);
  assert.equal(await status('/api/library/grouped?q=الصلاة'), 200);
  assert.equal(await status('/api/library/search?q=الدين'), 200);
  const r = await fetch(base + '/api/library/search?q=عمود', { headers: auth });
  assert.equal(r.status, 429);
  assert.equal((await r.json()).code, 'rate-limited');
  assert.equal(await status('/api/library/books'), 200);

  srv.close();
  await fs.rm(dir, { recursive: true, force: true });
});
