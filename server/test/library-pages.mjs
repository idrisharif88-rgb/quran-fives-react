import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { openLibrary, addBook } from '../library/build.js';

// «تابع القراءة» و«اذهب إلى صفحة»: مجلدان، وصفحة بلا مقطع يبدأ فيها (ص 7 من المجلد 1)
const SAMPLE = `#META# 000.BookURI :: #0002.Pages.Book
#META# 020.BookTITLE :: كتاب الصفحات
#META#Header#End#

### | (الباب الأول)
# المقطع الأول في الصفحة الخامسة
PageV01P005
# المقطع الثاني في الصفحة السادسة طويل يمتد
PageV01P006
PageV01P007
# المقطع الثالث في الثامنة
PageV01P008
# مقطع المجلد الثاني
PageV02P003
`;

let dataDir, srv, base;
const auth = { Authorization: 'Basic ' + Buffer.from('owner:12345').toString('base64') };
const get = async (route) => {
  const r = await fetch(base + route, { headers: auth });
  return { status: r.status, json: await r.json() };
};

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-pages-'));
  const libFile = path.join(dataDir, 'lib.db');
  const db = openLibrary(libFile);
  addBook(db, SAMPLE);
  db.close();
  const { app, store, accounts } = createApp({ dataDir, adminUser: 'Owner', libraryFile: libFile });
  srv = await new Promise((resolve) => { const x = app.listen(0, () => resolve(x)); });
  base = `http://127.0.0.1:${srv.address().port}`;
  await migrateLegacyOwner({ store, accounts, dataDir, user: 'Owner', code: '12345' });
});

after(async () => {
  srv.close();
  await fs.rm(dataDir, { recursive: true, force: true });
});

const bookId = async () => (await get('/api/library/books')).json.books[0].id;

test('قائمة الكتب تحمل uri الثابت', async () => {
  const { json } = await get('/api/library/books');
  assert.equal(json.books[0].uri, '0002.Pages.Book');
});

test('مدى الصفحات لكلّ مجلد', async () => {
  const { status, json } = await get(`/api/library/book/${await bookId()}/pages`);
  assert.equal(status, 200);
  assert.deepEqual(json.vols, [{ vol: 1, from: 5, to: 8 }, { vol: 2, from: 3, to: 3 }]);
});

test('الصفحة المطلوبة: مقطعها، أو المقطع الذي يمتدّ إليها', async () => {
  const id = await bookId();
  const six = (await get(`/api/library/book/${id}/at?vol=1&page=6`)).json;
  assert.equal(six.page, 6);
  assert.equal(six.exact, true);
  const seven = (await get(`/api/library/book/${id}/at?vol=1&page=7`)).json;
  assert.equal(seven.passageId, six.passageId, 'ص 7 داخل مقطع ص 6');
  assert.equal(seven.exact, false);
  const early = (await get(`/api/library/book/${id}/at?vol=1&page=1`)).json;
  assert.equal(early.page, 5, 'قبل أوّل صفحة: أوّل مقطع');
  const v2 = (await get(`/api/library/book/${id}/at?vol=2&page=99`)).json;
  assert.equal(v2.vol, 2);
  assert.equal((await get(`/api/library/book/${id}/at?vol=9&page=1`)).status, 404);
});

test('المقطع يحمل bookUri وموضعه في الكتاب', async () => {
  const id = await bookId();
  const at = (await get(`/api/library/book/${id}/at?vol=1&page=8`)).json;
  const p = (await get(`/api/library/passage/${at.passageId}`)).json;
  assert.equal(p.bookUri, '0002.Pages.Book');
  assert.equal(p.total, 4);
  assert.equal(p.pos, 3);
});
