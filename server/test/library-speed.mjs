import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { openLibrary, addBook } from '../library/build.js';
import { getPassage, listBooks } from '../library/search.js';
import { registerLibraryRoutes } from '../libraryRoutes.js';
import { registerTafsirRoutes } from '../tafsirRoutes.js';

// كتاب بثلاثة مستويات أبواب، ليُختبر المسار من الباب إلى أعلى
const SAMPLE = `#META# 000.BookURI :: #0001.Test.Book
#META# 020.BookTITLE :: كتاب تجريبي
#META#Header#End#

### | كتاب الطهارة
### || باب الوضوء
### ||| فصل في النية
PageV01P005
# النية في الوضوء واجبة
# الماء الطاهر مطهر
`;

let dir, libFile, base, srv;
const statusOf = (route, headers) => new Promise((resolve, reject) => {
  http.get(base + route, { headers }, (res) => { res.resume(); resolve(res.statusCode); }).on('error', reject);
});
const auth = { Authorization: 'Basic ' + Buffer.from('owner:12345').toString('base64') };

before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-speed-'));
  libFile = path.join(dir, 'lib.db');
  const db = openLibrary(libFile);
  addBook(db, SAMPLE);
  db.close();
  const { app, store, accounts } = createApp({ dataDir: dir, adminUser: 'Owner', libraryFile: libFile });
  await migrateLegacyOwner({ store, accounts, dataDir: dir, user: 'Owner', code: '12345' });
  srv = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${srv.address().port}`;
});
after(async () => {
  srv.close();
  await fs.rm(dir, { recursive: true, force: true });
});

test('مسار الأبواب كاملاً من الأعلى إلى الأدنى، باستعلام واحد', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(libFile, { readOnly: true });
  const first = db.prepare('SELECT id FROM passage ORDER BY seq LIMIT 1').get().id;
  const p = getPassage(db, first);
  assert.deepEqual(p.chapterPath, ['كتاب الطهارة', 'باب الوضوء', 'فصل في النية']);
  assert.equal(p.prevId, null);
  assert.ok(p.nextId);
  assert.equal(getPassage(db, p.nextId).prevId, first);
  assert.equal(getPassage(db, 999999), null);
  db.close();
});

test('المقطع وقائمة الكتب: ETag مع no-cache، والطلب المكرّر يعود 304', async () => {
  for (const route of ['/api/library/books', '/api/library/passage/1']) {
    const r1 = await fetch(base + route, { headers: auth });
    assert.equal(r1.status, 200);
    assert.equal(r1.headers.get('cache-control'), 'private, no-cache');
    const etag = r1.headers.get('etag');
    assert.ok(etag);
    // http لا fetch: fetch يضيف Cache-Control: no-cache لأي طلب فيه If-None-Match فلا يعود 304،
    // أما ذاكرة المتصفح نفسها فتتحقّق بلا هذه الترويسة
    assert.equal(await statusOf(route, { ...auth, 'If-None-Match': etag }), 304);
  }
});

test('البحث البطيء يُكتب في السجلّ، والسريع لا', async () => {
  const lines = [];
  const warn = console.warn;
  console.warn = (msg) => lines.push(String(msg));
  try {
    const app = express();
    const pass = (req, res, next) => { req.userKey = 'k'; next(); };
    registerLibraryRoutes(app, { requireAccount: pass, dataDir: dir, libraryFile: libFile, slowMs: 0 });
    const s = await new Promise((resolve) => { const x = app.listen(0, () => resolve(x)); });
    const url = `http://127.0.0.1:${s.address().port}`;
    await fetch(url + '/api/library/search?q=الوضوء');
    await fetch(url + '/api/library/search?q=الوضوء'); // من الذاكرة: لا يُقاس مرة ثانية
    s.close();
  } finally {
    console.warn = warn;
  }
  assert.equal(lines.length, 1);
  assert.match(lines[0], /بحث بطيء \d+ms search «الوضوء»/);
});

test('تفسير الآية يُحفظ في الجهاز يوماً', async () => {
  const file = path.join(dir, 'qummi.json');
  await fs.writeFile(file, JSON.stringify({ '1:1': 'نص' }));
  const app = express();
  registerTafsirRoutes(app, { requireAccount: (req, res, next) => next(), file });
  const s = await new Promise((resolve) => { const x = app.listen(0, () => resolve(x)); });
  const r = await fetch(`http://127.0.0.1:${s.address().port}/api/tafsir/qummi/1/2`);
  s.close();
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'private, max-age=86400');
});

test('قائمة الكتب: عدد المجلدات والمقاطع لكل كتاب، بلا مرور على الصفحات لكل كتاب', () => {
  const db = openLibrary(':memory:');
  const text = (uri, pages) => `#META# 000.BookURI :: #${uri}\n#META#Header#End#\n${pages.map(([v, p]) => `# نصّ\nPageV0${v}P00${p}\n`).join('')}`;
  addBook(db, text('0001.A.One', [[1, 1], [1, 2], [2, 1]]));
  addBook(db, text('0002.B.Two', [[1, 1]]));
  db.exec("INSERT INTO book (uri, title, source) VALUES ('0003.C.Empty', 'فارغ', 'x')");
  const books = Object.fromEntries(listBooks(db).map((b) => [b.uri, [b.vols, b.passages]]));
  assert.deepEqual(books, { '0001.A.One': [2, 3], '0002.B.Two': [1, 1], '0003.C.Empty': [0, 0] });
  db.close();
});
