import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { openLibrary, addBook } from '../library/build.js';
import { generateSpeech, streamSpeech } from '../agent/gemini.js';

// «استمع» أثناء التوليد: الصوت يصل قبل أن يكتمل، ولا يُحفظ إلا كاملاً
const skip = spawnSync('ffmpeg', ['-version']).error ? 'ffmpeg غير مثبّت' : false;
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const SECOND = 48000;   // بايتات ثانية PCM
const audio = (bytes) => ({ content: { parts: [{ inlineData: { mimeType: 'audio/L16;rate=24000', data: Buffer.alloc(bytes, 7).toString('base64') } }] } });
const usageMetadata = { promptTokenCount: 10, candidatesTokenCount: 100 };
const pages = ['الأوّل', 'الثاني', 'الثالث', 'الرابع'].map((n, i) => `PageV01P00${i + 1}\n# نصّ المقطع ${n} من الكتاب\n`).join('');

let dataDir, srv, base, mode = 'ok', calls = [];
const owner = { Authorization: 'Basic ' + Buffer.from('owner:12345').toString('base64') };
const fakeFetch = async (url) => {
  if (String(url).includes('/models?')) return Response.json({ models: [{ name: 'models/gemini-x-flash-tts' }] });
  const stream = String(url).includes(':streamGenerateContent');
  calls.push(stream ? 'stream' : 'whole');
  if (!stream) return Response.json({ candidates: [audio(SECOND)], usageMetadata });
  if (mode === 'refused') return Response.json({ error: { message: 'not supported' } }, { status: 400 });
  return new Response(new ReadableStream({
    async start(c) {
      const send = (o) => c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(o)}\r\n\r\n`));
      for (let i = 0; i < 4; i++) { send({ candidates: [audio(SECOND)] }); await wait(150); }
      send({ candidates: [{ finishReason: mode === 'cut' ? 'OTHER' : 'STOP' }], usageMetadata });
      c.close();
    },
  }));
};
const piece = (id) => fetch(`${base}/api/library/voice/${id}/0?split=2&live=1`, { headers: owner });
const saved = async () => (await fs.readdir(path.join(dataDir, 'library', 'voice')).catch(() => [])).filter((f) => f.endsWith('.mp3')).length;

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-live-'));
  const libraryFile = path.join(dataDir, 'lib.db');
  const db = openLibrary(libraryFile);
  addBook(db, `#META# 000.BookURI :: #0001.Live.Book\n#META#Header#End#\n\n${pages}`);
  db.close();
  const { app, store, accounts } = createApp({ dataDir, adminUser: 'Owner', libraryFile, booksKey: 'k', agentFetch: fakeFetch });
  srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  base = `http://127.0.0.1:${srv.address().port}`;
  await migrateLegacyOwner({ store, accounts, dataDir, user: 'Owner', code: '12345' });
});
after(async () => { srv.close(); await fs.rm(dataDir, { recursive: true, force: true }); });

test('أوّل الصوت يصل قبل اكتماله، ومستمعان يشتركان في توليد واحد، ثم يُقرأ من المخزن', { skip }, async () => {
  const [a, b] = await Promise.all([piece(1), piece(1)]);
  assert.equal(a.headers.get('content-type'), 'audio/mpeg');
  assert.equal(a.headers.get('cache-control'), 'private, no-store');
  const reader = a.body.getReader();
  const first = await reader.read();
  assert.ok(first.value.length > 0);
  assert.equal(await saved(), 0);   // ما زال يُولَّد
  const all = [first.value];
  for (let r = await reader.read(); !r.done; r = await reader.read()) all.push(r.value);
  const whole = Buffer.concat(all);
  assert.deepEqual(Buffer.from(await b.arrayBuffer()), whole);
  assert.deepEqual(calls, ['stream']);
  await wait(50);
  const again = await piece(1);
  assert.match(again.headers.get('cache-control'), /immutable/);
  assert.deepEqual(Buffer.from(await again.arrayBuffer()), whole);
  assert.deepEqual(calls, ['stream']);
});

test('مستمع خرج: التوليد يكتمل ويُحفظ', { skip }, async () => {
  const n = await saved();
  const r = await piece(2);
  await r.body.cancel();
  await wait(900);
  assert.equal(await saved(), n + 1);
});

test('بثّ انقطع في وسطه: الردّ ناقص لا يُحفظ، والطلب التالي يأخذ القطعة كاملة', { skip }, async () => {
  mode = 'cut'; calls = [];
  const n = await saved();
  await assert.rejects((await piece(3)).arrayBuffer());
  assert.equal(await saved(), n);
  assert.ok((await (await piece(3)).arrayBuffer()).byteLength > 1000);
  assert.deepEqual(calls, ['stream', 'whole']);
});

test('نموذج يرفض البثّ: القطعة كاملة في الطلب نفسه', { skip }, async () => {
  mode = 'refused'; calls = [];
  const r = await piece(4);
  assert.equal(r.status, 200);
  assert.ok((await r.arrayBuffer()).byteLength > 1000);
  assert.deepEqual(calls, ['stream', 'whole']);
});

test('نماذج 3.8: الأسلوب في حقله لا في النصّ، وترويسة WAV لا تُسمع', async () => {
  const sent = [];
  const pcm = Buffer.alloc(200, 5);
  const head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(24000, 24); head.write('data', 36);
  const fetchImpl = async (_u, o) => { sent.push(JSON.parse(o.body).contents[0].parts[0]); return Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: Buffer.concat([head, pcm]).toString('base64') } }] } }] }); };
  const ask = { apiKey: 'k', style: 'بهدوء', text: 'نصّ', voice: 'Kore', fetchImpl };
  const r = await generateSpeech({ ...ask, model: 'gemini-3.8-flash-tts' });
  assert.deepEqual(r.pcm, pcm);
  assert.deepEqual(sent[0], { text: 'نصّ', speechMetadata: { style: 'بهدوء' } });
  await generateSpeech({ ...ask, model: 'gemini-3.1-flash-tts-preview' });
  assert.deepEqual(sent[1], { text: 'بهدوء:\nنصّ' });
});

test('SSE مقطوع في وسط السطر يُجمع', async () => {
  const text = `data: ${JSON.stringify({ candidates: [audio(10)] })}\n\ndata: ${JSON.stringify({ candidates: [{ ...audio(6), finishReason: 'STOP' }], usageMetadata })}`;
  const bytes = new TextEncoder().encode(text);
  const body = new ReadableStream({ start(c) { for (let i = 0; i < bytes.length; i += 7) c.enqueue(bytes.slice(i, i + 7)); c.close(); } });
  let usage;
  const got = [];
  for await (const a of streamSpeech({ apiKey: 'k', model: 'm', style: 's', text: 't', voice: 'Kore', fetchImpl: async () => new Response(body), onUsage: (u) => { usage = u; } })) got.push(a.pcm.length);
  assert.deepEqual(got, [10, 6]);
  assert.deepEqual(usage, usageMetadata);
});
