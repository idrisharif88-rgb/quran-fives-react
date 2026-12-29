import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { openLibrary, addBook } from '../library/build.js';
import { buildMalazim } from '../library/build-malazim.js';

// «ملازم السيد حسين»: مسارات المكتبة نفسها بقاعدة وإذن وحدهما — لا يفتح أحدهما الآخر.
let dataDir, srv, base, accounts;
const headers = (u, p) => ({ Authorization: 'Basic ' + Buffer.from(`${u}:${p}`).toString('base64') });
const owner = headers('owner', '12345');
const reader = headers('reader', '123456');
const get = async (route, h) => { const r = await fetch(base + route, { headers: h }); return { status: r.status, json: await r.json() }; };
const q = encodeURIComponent;

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-malazim-'));
  const libraryFile = path.join(dataDir, 'lib.db');
  const malazimFile = path.join(dataDir, 'malazim.db');
  const db = openLibrary(libraryFile);
  addBook(db, '#META# 000.BookURI :: #0001.A.B\n#META# 020.BookTITLE :: كتاب المكتبة\n#META#Header#End#\n\n### | باب\nPageV01P001\n# نصّ في المكتبة\n');
  db.close();
  buildMalazim(malazimFile, { author: 'المؤلف', source: 'المصدر', books: [
    { uri: 'Malazim.One', title: 'السلسلة الأولى', lessons: [
      { n: 1, title: 'الدرس الأول', pages: [{ page: 1, text: 'فقرة أولى\nفقرة ثانية' }, { page: 2, text: 'صفحة ثانية عن الصبر' }] },
      { n: 3, title: 'الدرس الثالث', pages: [{ page: 1, text: 'بداية الثالث' }] }] },
    { uri: 'Malazim.Two', title: 'السلسلة الثانية', lessons: [{ n: 1, title: 'درس', pages: [{ page: 1, text: 'كلام عن الصبر' }] }] },
  ] });
  const app = createApp({ dataDir, adminUser: 'Owner', libraryFile, malazimFile });
  accounts = app.accounts;
  srv = await new Promise((resolve) => { const x = app.app.listen(0, () => resolve(x)); });
  base = `http://127.0.0.1:${srv.address().port}`;
  await migrateLegacyOwner({ store: app.store, accounts, dataDir, user: 'Owner', code: '12345' });
  await accounts.create('reader', '123456', 'قارئ', true);
});
after(async () => { srv.close(); await fs.rm(dataDir, { recursive: true, force: true }); });

test('each section opens with its own permission only', async () => {
  assert.equal((await get('/api/malazim/books', reader)).json.code, 'malazim-off');
  await accounts.setPermission('reader', 'library', true);
  await accounts.setPermission('reader', 'privateBooks', true);
  assert.equal((await get('/api/library/books', reader)).status, 200);
  for (const route of ['books', 'passage/1', 'passage/1/next', `search?q=${q('الصبر')}`, `grouped?q=${q('الصبر')}`, 'book/1/contents', 'book/1/pages', 'book/1/at?vol=1&page=1', 'voice/1']) {
    assert.equal((await get('/api/malazim/' + route, reader)).status, 403, route);
  }
  await accounts.setPermission('reader', 'library', false);
  await accounts.setPermission('reader', 'malazim', true);
  assert.equal((await get('/api/malazim/books', reader)).status, 200);
  assert.equal((await get('/api/library/books', reader)).json.code, 'library-off');
  // الاستماع بإذنه هو أيضاً
  assert.equal((await get('/api/malazim/voice/1', reader)).json.code, 'voice-off');
});

test('series are books, lessons are chapters, pages are passages', async () => {
  const { books, sections } = (await get('/api/malazim/books', owner)).json;
  assert.deepEqual(sections, [{ id: 'malazim', name: 'السلاسل' }]);
  assert.deepEqual(books.map((b) => [b.name, b.vols, b.section]), [['السلسلة الأولى', 2, 'malazim'], ['السلسلة الثانية', 1, 'malazim']]);
  const { chapters, first } = (await get(`/api/malazim/book/${books[0].id}/contents`, owner)).json;
  assert.deepEqual(chapters.map((c) => [c.title, c.vol]), [['الدرس الأول', 1], ['الدرس الثالث', 3]]);
  const p = (await get(`/api/malazim/passage/${first}`, owner)).json;
  assert.equal(p.text, 'فقرة أولى\nفقرة ثانية');
  assert.equal(p.digital, 'المصدر');
  assert.equal((await get(`/api/malazim/passage/${p.nextId}`, owner)).json.page, 2);
  assert.equal((await get('/api/malazim/voice/1', owner)).json.chunks.join(''), p.text);
});

test('a lesson is found by its name, on its first page only', async () => {
  const { results } = (await get(`/api/malazim/search?q=${q('السلسلة الأولى الدرس الثالث')}`, owner)).json;
  assert.deepEqual(results.map((r) => r.chapter), ['الدرس الثالث']);
  assert.ok(!results[0].snippet.includes('السلسلة'));   // يُبحث به ولا يُعرض
});

test('searches stay inside their section', async () => {
  const r = (await get(`/api/malazim/grouped?q=${q('الصبر')}`, owner)).json;
  assert.equal(r.groups.length, 2);
  assert.equal((await get(`/api/library/grouped?q=${q('الصبر')}`, owner)).json.groups.length, 0);
});

test('no results: a typo gets a suggestion, scattered words get the nearest pages', async () => {
  const grouped = async (s, more = '') => (await get(`/api/malazim/grouped?q=${q(s)}${more}`, owner)).json;
  assert.deepEqual((await grouped('الصبز')).hint, { suggest: 'الصبر' });
  assert.deepEqual((await grouped('كلام عن الصبز')).hint, { suggest: 'كلام عن الصبر' });
  assert.equal((await grouped('الصبر')).hint, undefined);
  assert.deepEqual((await grouped('قققققق')).hint, {});
  assert.equal((await grouped('الصبز', '&exact=1')).hint, undefined);
  assert.deepEqual((await grouped('ثانية بداية الثالث')).hint, { nearest: true });
  const near = await grouped('ثانية بداية الثالث', '&loose=1');
  assert.deepEqual(near.groups.map((g) => g.hits[0].chapter), ['الدرس الثالث']);   // فيه كلمتان من ثلاث
  const { results } = (await get(`/api/malazim/search?q=${q('ثانية بداية الثالث')}&loose=1&books=${near.groups[0].bookId}`, owner)).json;
  assert.equal(results.length, 1);
});

test('next pages come together, whole, in order, from the same book', async () => {
  const one = async (id) => (await get(`/api/malazim/passage/${id}`, owner)).json;
  const { passages } = (await get('/api/malazim/passage/1/next?count=2', owner)).json;
  const first = await one(1);
  assert.equal(passages[0].id, first.nextId);
  for (const p of passages) { assert.deepEqual(p, await one(p.id)); assert.equal(p.bookId, first.bookId); }
  assert.equal((await get('/api/malazim/passage/99999/next', owner)).status, 404);
});
