import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { openLibrary, addBook } from '../library/build.js';

// صلاحيات الميزات الخاصّة (2026-12-14): «وثائقي» بإذن docs ومساحة الحساب، Gemini بإذن docsOcr،
// الصورة المصغّرة، الكتب الخاصّة بإذن privateBooks، وأبواب الكتاب لـ«اقرأ من البداية».
let dataDir, srv, base, accounts, privateId, publicId;
const h = (u, p) => ({ Authorization: 'Basic ' + Buffer.from(`${u}:${p}`).toString('base64') });
const owner = h('owner', '12345');
const reader = h('reader', '123456');
const json = async (r) => ({ status: r.status, json: await r.json().catch(() => ({})) });
const get = (route, hh) => fetch(base + route, { headers: hh }).then(json);
const upload = (buf, mime, hh) => fetch(base + '/api/docs', {
  method: 'POST', headers: { ...hh, 'Content-Type': mime, 'X-File-Name': 'f', 'X-File-Meta': encodeURIComponent(JSON.stringify({ title: 'ت' })) }, body: buf,
}).then(json);
const hasFfmpeg = (() => { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } })();

const book = (uri, title, extra = '') => `#META# 000.BookURI :: #${uri}
#META# 020.BookTITLE :: ${title}
${extra}#META#Header#End#

### | الباب الأول
PageV01P001
# نصّ الباب الأول من ${title}

### | الباب الثاني
PageV01P002
# نصّ الباب الثاني من ${title}
`;

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-perm-'));
  const libraryFile = path.join(dataDir, 'lib.db');
  const db = openLibrary(libraryFile);
  publicId = addBook(db, book('0001.Public.Book', 'كتاب عام')).bookId;
  privateId = addBook(db, book('0002.Family.History', 'تأريخ الأسرة', '#META# 900.Private :: yes\n')).bookId;
  db.close();
  const made = createApp({ dataDir, adminUser: 'Owner', libraryFile, maxUserBytes: 1000, booksKey: 'k', agentFetch: async () => ({ ok: true, status: 200, json: async () => ({ totalTokens: 1 }) }) });
  accounts = made.accounts;
  srv = await new Promise((r) => { const x = made.app.listen(0, () => r(x)); });
  base = `http://127.0.0.1:${srv.address().port}`;
  await migrateLegacyOwner({ store: made.store, accounts, dataDir, user: 'Owner', code: '12345' });
  await accounts.create('reader', '123456', 'قارئ', true);
  await accounts.setPermission('reader', 'library', true);
});
after(async () => { srv.close(); await fs.rm(dataDir, { recursive: true, force: true }); });

test('وثائقي: مغلق بلا إذن، ومع الإذن أرشيفه وحده ضمن مساحة الحساب', async () => {
  assert.equal((await get('/api/docs', reader)).json.code, 'docs-off');
  await accounts.setPermission('reader', 'docs', true);
  const mine = await get('/api/docs', reader);
  assert.equal(mine.status, 200);
  assert.equal(mine.json.canOcr, false);
  assert.equal((await upload(Buffer.from('نصّ قصير'), 'text/plain', reader)).status, 201);
  // المالك لا يرى وثيقة القارئ
  assert.equal(Object.keys((await get('/api/docs', owner)).json.docs).length, 0);
  // المساحة 1000 بايت في هذا الاختبار
  assert.equal((await upload(Buffer.alloc(2000, 65), 'text/plain', reader)).status, 507);
  // المالك بلا حدّ
  assert.equal((await upload(Buffer.alloc(2000, 65), 'text/plain', owner)).status, 201);
});

test('القراءة بـ Gemini: بإذن docsOcr وحده', async () => {
  const id = Object.keys((await get('/api/docs', reader)).json.docs)[0];
  const r = await fetch(`${base}/api/docs/${id}/text/estimate`, { method: 'POST', headers: reader }).then(json);
  assert.equal(r.json.code, 'ocr-locked');
  await accounts.setPermission('reader', 'docsOcr', true);
  assert.equal((await get('/api/docs', reader)).json.canOcr, true);
  const again = await fetch(`${base}/api/docs/${id}/text/estimate`, { method: 'POST', headers: reader }).then(json);
  assert.notEqual(again.json.code, 'ocr-locked');
});

test('الصورة المصغّرة لصورة', { skip: !hasFfmpeg && 'ffmpeg غير مثبّت' }, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'png-'));
  const png = path.join(dir, 'a.png');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=green:s=400x300', '-frames:v', '1', png]);
  const up = await upload(await fs.readFile(png), 'image/png', owner);
  const r = await fetch(`${base}/api/docs/${up.json.id}/thumb`, { headers: owner });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'image/jpeg');
  assert.ok((await r.arrayBuffer()).byteLength > 100);
  await fs.rm(dir, { recursive: true, force: true });
});

test('الكتب الخاصّة بإذن privateBooks، وأبواب الكتاب', async () => {
  assert.equal((await get('/api/library/books', reader)).json.books.length, 1);
  assert.equal((await get(`/api/library/book/${privateId}/contents`, reader)).status, 404);
  await accounts.setPermission('reader', 'privateBooks', true);
  assert.equal((await get('/api/library/books', reader)).json.books.length, 2);
  const c = (await get(`/api/library/book/${publicId}/contents`, reader)).json;
  assert.ok(c.first);
  assert.deepEqual(c.chapters.map((x) => x.title), ['الباب الأول', 'الباب الثاني']);
  assert.equal(c.chapters[0].passageId, c.first);
  assert.equal(c.chapters[1].page, 2);
});

test('قيام الليل: مغلق حتى يفتحه المالك من «المستخدمون»، والمالك دائماً', async () => {
  assert.equal((await get('/api/auth/me', owner)).json.nightPrayer, true);
  assert.equal((await get('/api/auth/me', reader)).json.nightPrayer, false);
  await accounts.setPermission('reader', 'nightPrayer', true);
  assert.equal((await get('/api/auth/me', reader)).json.nightPrayer, true);
  assert.equal((await accounts.list()).find((a) => a.user === 'reader').nightPrayer, true);
});
