import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { createDataCrypto } from '../dataCrypto.js';
import { toolsFor, runTool } from '../agent/tools.js';
import { contentWith } from '../agent/content.js';

// «وثائقي»: للمالك وحده، الملف مشفّر على القرص، النصّ المجّاني بعد الرفع، والصورة بـ Gemini بعد التقدير والموافقة.
let dataDir, srv, base, calls;
const KEY = 'a'.repeat(64);
const owner = { Authorization: 'Basic ' + Buffer.from('owner:12345').toString('base64') };
const reader = { Authorization: 'Basic ' + Buffer.from('reader:123456').toString('base64') };
const json = async (r) => ({ status: r.status, json: await r.json().catch(() => ({})) });
const get = (route, h = owner) => fetch(base + route, { headers: h }).then(json);
const send = (method, route, body, h = owner) => fetch(base + route, { method, headers: { ...h, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).then(json);
const upload = (buf, mime, meta, h = owner) => fetch(base + '/api/docs', {
  method: 'POST', headers: { ...h, 'Content-Type': mime, 'X-File-Name': encodeURIComponent('f'), 'X-File-Meta': encodeURIComponent(JSON.stringify(meta)) }, body: buf,
}).then(json);
const waitText = async (id, statuses) => {
  for (let i = 0; i < 200; i++) {
    const r = await get(`/api/docs/${id}/text`);
    if (statuses.includes(r.json.status)) return r.json;
    await new Promise((res) => setTimeout(res, 20));
  }
  throw new Error('timeout');
};
const fakeGemini = async (url) => {
  // قائمة النماذج (مجانية، لفحص النموذج المحفوظ) لا تُعدّ قراءةً
  if (String(url).includes('/models?')) return { ok: true, status: 200, json: async () => ({ models: [] }) };
  calls.push(String(url).split(':').pop());
  const body = String(url).includes(':countTokens') ? { totalTokens: 300 }
    : { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'عقد بيع أرض في رداع' }] } }], usageMetadata: { promptTokenCount: 310, candidatesTokenCount: 12 } };
  return { ok: true, status: 200, json: async () => body };
};

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-docs-'));
  calls = [];
  const { app, store, accounts } = createApp({ dataDir, adminUser: 'Owner', dataKey: Buffer.from(KEY, 'hex'), booksKey: 'k', agentFetch: fakeGemini });
  srv = await new Promise((resolve) => { const x = app.listen(0, () => resolve(x)); });
  base = `http://127.0.0.1:${srv.address().port}`;
  await migrateLegacyOwner({ store, accounts, dataDir, user: 'Owner', code: '12345' });
  await accounts.create('reader', '123456', 'قارئ', true);
});

after(async () => {
  srv.close();
  await fs.rm(dataDir, { recursive: true, force: true });
});

test('owner only', async () => {
  assert.equal((await get('/api/docs', reader)).status, 403);
  assert.equal((await upload(Buffer.from('x'), 'text/plain', { title: 'ت' }, reader)).status, 403);
});

test('text file: stored encrypted, text extracted free, folders, edit, delete', async () => {
  await send('PUT', '/api/docs-folders', { folders: ['الأسرة', 'الأسرة', ' أوراق رسمية '] });
  assert.deepEqual((await get('/api/docs')).json.folders, ['الأسرة', 'أوراق رسمية']);
  const up = await upload(Buffer.from('شجرة نسب آل الشريف'), 'text/plain', { title: 'شجرة النسب', folder: 'الأسرة', note: 'من العمّ' });
  assert.equal(up.status, 201);
  const id = up.json.id;
  const t = await waitText(id, ['done']);
  assert.equal(t.text, 'شجرة نسب آل الشريف');
  assert.equal(t.method, 'free');
  // على القرص مشفّر
  let raw = null;
  for (const u of await fs.readdir(path.join(dataDir, 'users'))) {
    raw ??= await fs.readFile(path.join(dataDir, 'users', u, 'files', 'docs', `${id}.bin`)).catch(() => null);
  }
  assert.equal(raw.subarray(0, 6).toString(), 'QFENC1');
  assert.equal(raw.includes(Buffer.from('شجرة')), false);
  assert.equal(createDataCrypto(Buffer.from(KEY, 'hex')).openBuffer(raw).toString(), 'شجرة نسب آل الشريف');
  // التنزيل مفكوك
  const file = await fetch(`${base}/api/docs/${id}/file`, { headers: owner });
  assert.equal(await file.text(), 'شجرة نسب آل الشريف');
  // تعديل، ومجلّد محذوف يُفرغ
  assert.equal((await send('PATCH', `/api/docs/${id}`, { title: 'النسب', folder: 'غير موجود', note: '' })).status, 200);
  assert.equal((await get('/api/docs')).json.docs[id].folder, '');
  await send('PATCH', `/api/docs/${id}`, { title: 'النسب', folder: 'الأسرة' });
  await send('PUT', '/api/docs-folders', { folders: ['أوراق رسمية'] });
  assert.equal((await get('/api/docs')).json.docs[id].folder, '');
  assert.equal((await send('DELETE', `/api/docs/${id}`)).status, 200);
  assert.equal((await get('/api/docs')).json.docs[id], undefined);
});

test('image: no Gemini call before estimate + run; then text', async () => {
  calls = [];
  const up = await upload(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]), 'image/jpeg', { title: 'صورة العقد' });
  const id = up.json.id;
  assert.equal((await waitText(id, ['ocr-ready'])).status, 'ocr-ready');
  assert.deepEqual(calls, []);
  assert.equal((await send('POST', `/api/docs/${id}/text/run`)).status, 409);   // بلا تقدير
  const est = await send('POST', `/api/docs/${id}/text/estimate`);
  assert.equal(est.json.status, 'confirm');
  assert.equal(est.json.estimate.input, 300);
  assert.deepEqual(calls, ['countTokens']);
  await send('POST', `/api/docs/${id}/text/run`);
  const t = await waitText(id, ['done', 'error']);
  assert.equal(t.text, 'عقد بيع أرض في رداع');
  assert.deepEqual(t.usage, { input: 310, output: 12 });
});

test('extracted text: edit by hand, delete back to «استخرج», redo through a new estimate', async () => {
  const up = await upload(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 9, 9]), 'image/jpeg', { title: 'صورة ثانية' });
  const id = up.json.id;
  await waitText(id, ['ocr-ready']);
  await send('POST', `/api/docs/${id}/text/estimate`);
  await send('POST', `/api/docs/${id}/text/run`);
  await waitText(id, ['done']);
  const edited = await send('PUT', `/api/docs/${id}/text`, { text: 'نصّ مصحّح' });
  assert.equal(edited.status, 200);
  assert.equal(edited.json.edited, true);
  assert.equal((await get(`/api/docs/${id}/text`)).json.text, 'نصّ مصحّح');
  assert.equal((await send('PUT', `/api/docs/${id}/text`, { text: 5 })).status, 400);
  // أعد الاستخراج: تقدير جديد مسموح والنصّ موجود
  assert.equal((await send('POST', `/api/docs/${id}/text/estimate`)).json.status, 'confirm');
  const del = await send('DELETE', `/api/docs/${id}/text`);
  assert.equal(del.json.status, 'ocr-ready');
  assert.equal(del.json.text, '');
  assert.equal(del.json.estimate, undefined);
  assert.equal((await get(`/api/docs/${id}/text`)).json.text, '');
  assert.equal((await send('DELETE', `/api/docs/${id}/text`, undefined, reader)).status, 403);
});

test('text file: deleting its text leaves no «استخرج»; it cannot go to Gemini', async () => {
  const up = await upload(Buffer.from('سطر'), 'text/plain', { title: 'نصّ' });
  await waitText(up.json.id, ['done']);
  assert.equal((await send('DELETE', `/api/docs/${up.json.id}/text`)).json.status, 'none');
  assert.equal((await send('POST', `/api/docs/${up.json.id}/text/estimate`)).status, 409);
});

test('rejects unknown types', async () => {
  assert.equal((await upload(Buffer.from('x'), 'application/zip', { title: 'ت' })).status, 415);
  assert.equal((await upload(Buffer.from('x'), 'text/plain', { title: '' })).status, 400);
});

test('agent: a section switched off gives no tool; docs tools read the owner list', async () => {
  const names = (c) => toolsFor(c).map((t) => t.name);
  assert.deepEqual(names({ quran: null, library: false }), []);
  assert.ok(names({ quran: {}, tafsir: true, virtues: true, amulets: true, fiqh: true, docs: {} }).includes('search_docs'));
  assert.equal(names({ quran: {}, virtues: false }).includes('get_surah_virtues'), false);
  const defaults = Object.fromEntries(contentWith({}).map((x) => [x.id, x.on]));
  assert.deepEqual(defaults, { quran: true, library: true, tafsir: true, virtues: false, amulets: false, fiqh: false, docs: false });
  const ctx = {
    seen: { verses: new Map(), passages: new Map() },
    docs: { list: async () => ({ docs: { abc123: { title: 'وثيقة أرض', mime: 'application/pdf', addedAt: 0, text: { status: 'done' } } } }), text: async () => 'بيع أرض في رداع' },
    virtues: true,
  };
  const r = await runTool('search_docs', { query: 'رداع' }, ctx);
  assert.equal(r.total, 1);
  assert.equal((await runTool('get_doc', { id: 'abc123' }, ctx)).text, 'بيع أرض في رداع');
  assert.ok((await runTool('get_surah_virtues', { surah: 1 }, ctx)).total > 0);
  // مطفأ: لا شيء
  assert.equal((await runTool('search_docs', {}, { ...ctx, docs: null })).error, 'أداة غير معروفة');
});
