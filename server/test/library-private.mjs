import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { openLibrary, addBook } from '../library/build.js';
import { runTool } from '../agent/tools.js';

// كتاب خاصّ (#META# 900.Private :: yes): المالك يراه، وأيّ حساب آخر لا يجده في أي مسار.
const book = (uri, title, text, extra = '') => `#META# 000.BookURI :: #${uri}
#META# 020.BookTITLE :: ${title}
${extra}#META#Header#End#

### | باب
PageV01P001
# ${text}
`;

let dataDir, srv, base, libFile, privateId;
const owner = { Authorization: 'Basic ' + Buffer.from('owner:12345').toString('base64') };
const reader = { Authorization: 'Basic ' + Buffer.from('reader:123456').toString('base64') };
const get = async (route, headers) => {
  const r = await fetch(base + route, { headers });
  return { status: r.status, json: await r.json() };
};
const q = (w) => encodeURIComponent(w);

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-libpriv-'));
  libFile = path.join(dataDir, 'lib.db');
  const db = openLibrary(libFile);
  addBook(db, book('0001.Public.Book', 'كتاب عام', 'تاريخ المدينة القديمة'));
  privateId = addBook(db, book('0002.Family.History', 'تأريخ الأسرة', 'تاريخ الأسرة في رداع', '#META# 900.Private :: yes\n')).bookId;
  db.close();
  const { app, store, accounts } = createApp({ dataDir, adminUser: 'Owner', libraryFile: libFile });
  srv = await new Promise((resolve) => { const x = app.listen(0, () => resolve(x)); });
  base = `http://127.0.0.1:${srv.address().port}`;
  await migrateLegacyOwner({ store, accounts, dataDir, user: 'Owner', code: '12345' });
  await accounts.create('reader', '123456', 'قارئ', true);
  await accounts.setPermission('reader', 'library', true);
});

after(async () => {
  srv.close();
  await fs.rm(dataDir, { recursive: true, force: true });
});

test('قائمة الكتب: المالك يرى الخاصّ، والقارئ لا', async () => {
  assert.equal((await get('/api/library/books', owner)).json.books.length, 2);
  const theirs = (await get('/api/library/books', reader)).json.books;
  assert.deepEqual(theirs.map((b) => b.name), ['كتاب عام']);
});

test('البحث والتجميع: لا نتيجة ولا عدد من الكتاب الخاصّ لغير المالك', async () => {
  assert.equal((await get(`/api/library/search?q=${q('تاريخ')}`, owner)).json.results.length, 2);
  const r = (await get(`/api/library/search?q=${q('تاريخ')}`, reader)).json.results;
  assert.equal(r.length, 1);
  assert.equal(r[0].bookId === privateId, false);
  // طلب الكتاب الخاصّ وحده بالاسم
  assert.equal((await get(`/api/library/search?q=${q('تاريخ')}&books=${privateId}`, reader)).json.results.length, 0);
  const g = (await get(`/api/library/grouped?q=${q('تاريخ')}&books=1,${privateId}`, reader)).json;
  assert.equal(String(privateId) in g.counts, false);
  assert.equal(g.groups.some((x) => x.bookId === privateId), false);
  assert.equal(Object.keys((await get(`/api/library/grouped?q=${q('تاريخ')}`, owner)).json.counts).length, 2);
});

test('نصّ المقطع الخاصّ: 404 لغير المالك', async () => {
  const hit = (await get(`/api/library/search?q=${q('رداع')}`, owner)).json.results[0];
  assert.equal((await get(`/api/library/passage/${hit.id}`, owner)).status, 200);
  assert.equal((await get(`/api/library/passage/${hit.id}`, reader)).status, 404);
  assert.equal((await get(`/api/library/passage/${hit.id}/next`, owner)).status, 200);
  assert.equal((await get(`/api/library/passage/${hit.id}/next`, reader)).status, 404);
});

test('المساعد: الكتاب الخاصّ للمالك وحده', async () => {
  const { openLibrary: open } = await import('../library/build.js');
  const db = open(libFile);
  const ctx = (mine) => ({ library: true, mine, openLibrary: async () => db, seen: { verses: new Map(), passages: new Map() } });
  const forReader = await runTool('search_library', { query: 'رداع' }, ctx(false));
  assert.equal(forReader.results.length, 0);
  const forOwner = await runTool('search_library', { query: 'رداع' }, ctx(true));
  assert.equal(forOwner.results.length, 1);
  assert.equal((await runTool('get_passage', { id: forOwner.results[0].id }, ctx(false))).error, 'لا مقطع بهذا الرقم');
  db.close();
});

test('a local book whose URI is exactly its sources key gets its section', async () => {
  const { bookInfo } = await import('../library/sources.js');
  assert.equal(bookInfo('Local.TarikhBaytSharifSalih', 'x').section, 'mine');
  assert.equal(bookInfo('Local.MasharicMawt.Word', 'x').section, 'mine');
  assert.equal(bookInfo('Local.Unknown', 'x').section, 'other');
});

test('«هل تقصد؟» لا يكشف كلمة في الكتاب الخاصّ لغير المالك', async () => {
  const hint = async (w, who) => (await get(`/api/library/grouped?q=${q(w)}`, who)).json.hint;
  assert.deepEqual(await hint('رداغ', owner), { suggest: 'رداع' });
  assert.deepEqual(await hint('رداغ', reader), {});
  assert.deepEqual(await hint('المدبنة', reader), { suggest: 'المدينة' });
});
