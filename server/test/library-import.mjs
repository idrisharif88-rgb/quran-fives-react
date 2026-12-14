import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { openLibrary, addBook } from '../library/build.js';
import { docxParagraphs, toMarkdown, rewriteMeta } from '../library/convert.js';
import { splitPages } from '../library/ocr.js';

// «أضف كتاباً» من الهاتف: Word ونصّ وPDF مصوّر (Gemini مزيّف)، والتعديل والحذف، والمالك وحده.
let dataDir, srv, base, libFile, geminiCalls;
const owner = { Authorization: 'Basic ' + Buffer.from('owner:12345').toString('base64') };
const reader = { Authorization: 'Basic ' + Buffer.from('reader:123456').toString('base64') };
const q = (w) => encodeURIComponent(w);
const json = async (r) => ({ status: r.status, json: await r.json().catch(() => ({})) });
const get = (route, h = owner) => fetch(base + route, { headers: h }).then(json);
const send = (method, route, body, h = owner) => fetch(base + route, { method, headers: { ...h, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).then(json);
const upload = (name, buf, meta, h = owner) => fetch(base + '/api/library/import', {
  method: 'POST',
  headers: { ...h, 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(name), 'X-File-Meta': encodeURIComponent(JSON.stringify(meta)) },
  body: buf,
}).then(json);
async function waitFor(id, steps) {
  for (let i = 0; i < 200; i++) {
    const r = await get(`/api/library/import/${id}`);
    if (steps.includes(r.json.step)) return r.json;
    await new Promise((res) => setTimeout(res, 25));
  }
  throw new Error('timeout');
}

// docx صغير: zip بلا ضغط فيه word/document.xml
function docx(xmlBody) {
  const name = Buffer.from('word/document.xml');
  const data = Buffer.from(`<?xml version="1.0"?><w:document><w:body>${xmlBody}</w:body></w:document>`);
  const crc = zlib.crc32(data);
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(name.length, 28);
  const cdStart = 30 + name.length + data.length;
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(cdStart, 16);
  return Buffer.concat([local, name, data, central, name, end]);
}
const para = (text, style) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r><w:t>${text}</w:t></w:r></w:p>`;

// Gemini مزيّف: عدّ الرموز ونصّ الصفحات
const fakeGemini = async (url) => {
  // قائمة النماذج (مجانية، لفحص النموذج المحفوظ) لا تُعدّ قراءةً
  if (String(url).includes('/models?')) return { ok: true, status: 200, json: async () => ({ models: [] }) };
  geminiCalls.push(String(url).split(':').pop());
  const body = String(url).includes(':countTokens')
    ? { totalTokens: 258 }
    : { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '===PAGE===\n### باب الرسائل\n\nكتب الوالد رسالة من عدن إلى رداع.' }] } }], usageMetadata: { promptTokenCount: 300, candidatesTokenCount: 40, thoughtsTokenCount: 5 } };
  return { ok: true, status: 200, json: async () => body };
};

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-libimport-'));
  libFile = path.join(dataDir, 'library', 'library.db');
  await fs.mkdir(path.dirname(libFile), { recursive: true });
  const db = openLibrary(libFile);
  addBook(db, `#META# 000.BookURI :: #0001.Old.Book\n#META# 020.BookTITLE :: كتاب قديم\n#META#Header#End#\n\n### | باب\n# نص قديم في الفقه\n`);
  db.close();
  geminiCalls = [];
  const { app, store, accounts } = createApp({ dataDir, adminUser: 'Owner', libraryFile: libFile, booksKey: 'k', agentFetch: fakeGemini });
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

test('Word: headings by style become chapters', () => {
  const paras = docxParagraphs(docx(para('المقدمة', 'Heading1') + para('نص المقدمة') + para('فصل في النسب', 'عنوان2') + para('نص &amp; فيه')));
  assert.deepEqual(paras.map((p) => p.heading), [true, false, true, false]);
  assert.equal(paras[3].text, 'نص & فيه');
  const md = toMarkdown(paras, { uri: 'Local.Ux', title: 'ت', author: 'م', section: 'mine', isPrivate: true });
  assert.match(md, /901\.Section\t:: mine/);
  assert.match(md, /900\.Private\t:: yes/);
  assert.match(md, /### \| فصل في النسب/);
  const edited = rewriteMeta(md, { title: 'عنوان جديد', author: '', section: 'hadith', isPrivate: false });
  assert.match(edited, /020\.BookTITLE\t:: عنوان جديد/);
  assert.doesNotMatch(edited, /900\.Private|AuthorNAME|:: mine/);
  assert.match(edited, /### \| فصل في النسب/);
});

test('OCR reply split by page marker; missing pages marked', () => {
  assert.deepEqual(splitPages('===PAGE===\nأ\n===PAGE===\nب', 2), ['أ', 'ب']);
  assert.equal(splitPages('===PAGE===\nأ', 2)[1], '[تعذّرت قراءة هذه الصفحة]');
});

test('only the owner can add a book', async () => {
  assert.equal((await upload('a.txt', Buffer.from('نص'), { title: 'ت' }, reader)).status, 403);
  assert.equal((await upload('a.exe', Buffer.from('x'), { title: 'ت' })).status, 400);
  assert.equal((await upload('a.txt', Buffer.from('نص'), { title: '' })).status, 400);
});

test('text file: review → accept → in the library, private, searchable; edit; delete', async () => {
  const up = await upload('رسائل.txt', Buffer.from('# باب أول\nكتب الجدّ في رداع رسالة طويلة\n'), { title: 'رسائل الجد', author: 'الجد', section: 'mine' });
  assert.equal(up.status, 202);
  const review = await waitFor(up.json.id, ['review', 'error']);
  assert.equal(review.step, 'review');
  assert.match(review.sample, /رداع/);
  assert.equal((await send('POST', `/api/library/import/${up.json.id}/accept`)).status, 200);
  const done = await waitFor(up.json.id, ['done', 'error']);
  assert.equal(done.step, 'done');

  const mine = (await get('/api/library/books')).json.books.find((b) => b.id === done.bookId);
  assert.deepEqual([mine.name, mine.by, mine.section, mine.private, mine.uploaded], ['رسائل الجد', 'الجد', 'mine', true, true]);
  assert.equal((await get('/api/library/books', reader)).json.books.some((b) => b.id === done.bookId), false);
  assert.equal((await get(`/api/library/search?q=${q('رداع')}`)).json.results.length, 1);
  assert.equal((await get(`/api/library/search?q=${q('الفقه')}`)).json.results.length, 1);   // القديم باقٍ
  assert.ok(existsSync(path.join(dataDir, 'library', 'library.prev.db')));
  const localFile = path.join(dataDir, 'library', 'local', `Local.U${up.json.id}.mARkdown`);
  assert.ok(existsSync(localFile));

  assert.equal((await send('PATCH', `/api/library/books/${done.bookId}`, { title: 'رسائل', author: 'الجد', section: 'hadith', isPrivate: false })).status, 200);
  const edited = (await get('/api/library/books', reader)).json.books.find((b) => b.id === done.bookId);
  assert.deepEqual([edited.name, edited.section], ['رسائل', 'hadith']);
  assert.match(await fs.readFile(localFile, 'utf8'), /020\.BookTITLE\t:: رسائل\n/);
  // كتاب ليس من الهاتف لا يُعدَّل
  assert.equal((await send('PATCH', '/api/library/books/1', { title: 'x' })).status, 404);

  assert.equal((await send('DELETE', `/api/library/books/${done.bookId}`)).status, 200);
  assert.equal((await get('/api/library/books')).json.books.some((b) => b.id === done.bookId), false);
  assert.equal((await get(`/api/library/search?q=${q('رداع')}`)).json.results.length, 0);
  assert.equal(existsSync(localFile), false);
});

const hasPoppler = (() => { try { execFileSync('pdfinfo', ['-v'], { stdio: 'ignore' }); return true; } catch { return false; } })();
// PDF بصفحة بيضاء (بلا نصّ = مصوّر)
const blankPdf = () => {
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>'];
  let out = '%PDF-1.4\n';
  const offs = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out);
};

test('scanned PDF: estimate first, nothing generated before confirm, then OCR → review → done', { skip: !hasPoppler && 'poppler-utils missing' }, async () => {
  await send('PUT', '/api/library/import-settings', { priceIn: 0.1, priceOut: 0.4 });
  geminiCalls = [];
  const up = await upload('scan.pdf', blankPdf(), { title: 'رسائل الوالد', section: 'mine' });
  const confirm = await waitFor(up.json.id, ['confirm', 'error']);
  assert.equal(confirm.step, 'confirm');
  assert.equal(confirm.estimate.pages, 1);
  assert.ok(confirm.estimate.input >= 258);
  assert.ok(confirm.estimate.cost[0] > 0 && confirm.estimate.cost[1] > confirm.estimate.cost[0]);
  assert.deepEqual(geminiCalls, ['countTokens']);   // لا قراءة قبل الموافقة
  await send('POST', `/api/library/import/${up.json.id}/confirm`);
  const review = await waitFor(up.json.id, ['review', 'error']);
  assert.equal(review.step, 'review');
  assert.match(review.sample, /عدن/);
  assert.deepEqual(review.usage, { input: 300, output: 45 });
  assert.equal(review.counts.chapters, 1);
  await send('POST', `/api/library/import/${up.json.id}/accept`);
  const done = await waitFor(up.json.id, ['done', 'error']);
  assert.equal(done.step, 'done');
  assert.equal((await get(`/api/library/search?q=${q('عدن')}`)).json.results.length, 1);
});

test('cancel removes the job', async () => {
  const up = await upload('x.txt', Buffer.from('سطر'), { title: 'ت' });
  await waitFor(up.json.id, ['review']);
  assert.equal((await send('DELETE', `/api/library/import/${up.json.id}`)).status, 200);
  assert.equal((await get(`/api/library/import/${up.json.id}`)).status, 404);
});
