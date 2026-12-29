import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { openLibrary, addBook } from '../library/build.js';
import { splitChunks, speakable } from '../library/voice.js';

// «استمع»: إذن libraryVoice، القطع تغطّي النصّ، والقطعة تُولَّد مرّة واحدة ثم تُقرأ من المخزن
const book = `#META# 000.BookURI :: #0001.Voice.Book
#META# 020.BookTITLE :: كتاب الصوت
#META#Header#End#

### | باب
PageV01P001
# قال الحكماء العلم خير من المال لأن العلم يحرسك وأنت تحرس المال
`;

let dataDir, srv, base, calls = 0;
const h = (u, p) => ({ Authorization: 'Basic ' + Buffer.from(`${u}:${p}`).toString('base64') });
const owner = h('owner', '12345');
const reader = h('reader', '123456');
const fakeFetch = async (url) => {
  if (String(url).includes('/models?')) return new Response(JSON.stringify({ models: [{ name: 'models/gemini-x-flash-tts' }] }));
  calls++;
  const pcm = Buffer.alloc(4800).toString('base64');
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: pcm } }] } }], usageMetadata: { promptTokenCount: 30, candidatesTokenCount: 250 } }));
};

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-voice-'));
  const libraryFile = path.join(dataDir, 'lib.db');
  const db = openLibrary(libraryFile);
  addBook(db, book);
  db.close();
  const { app, store, accounts } = createApp({ dataDir, adminUser: 'Owner', libraryFile, booksKey: 'k', agentFetch: fakeFetch });
  srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  base = `http://127.0.0.1:${srv.address().port}`;
  await migrateLegacyOwner({ store, accounts, dataDir, user: 'Owner', code: '12345' });
  await accounts.create('reader', '123456', 'قارئ', true);
  await accounts.setPermission('reader', 'library', true);
});
after(async () => { srv.close(); await fs.rm(dataDir, { recursive: true, force: true }); });

test('القطع متّصلة وتغطّي النصّ كلّه', () => {
  const long = ('جملة طويلة في الكتاب، ').repeat(80) + '\n\nفقرة ثانية.\n' + 'سطر.\n'.repeat(5);
  const c = splitChunks(long);
  assert.equal(c.join(''), long);
  assert.ok(c.length > 2);
  assert.ok(c.every((x) => x.length <= 760));
  const verse = 'مقدّمة. ' + '﴿' + 'آية طويلة، '.repeat(90) + '﴾ ' + 'بعدها كلام، '.repeat(70);
  const v = splitChunks(verse);
  assert.equal(v.join(''), verse);
  assert.ok(v.every((x) => x.split('﴿').length === x.split('﴾').length));
  assert.equal(speakable('قال ﴿الحمد لله﴾ [زيادة]'), 'قال الحمد لله زيادة');
});

test('بداية المقطع قصيرة ليبدأ الصوت سريعاً، وبقيّة القطع كما كانت', () => {
  const text = 'قال الحكيم إنّ العلم نور يهتدي به الناس في حياتهم كلّها، '.repeat(40);
  const c = splitChunks(text, { quick: true });
  assert.equal(c.join(''), text);
  assert.ok(c[0].length >= 60 && c[0].length <= 180, `${c[0].length}`);
  assert.ok(c[1].length <= 350);
  const noStops = splitChunks('كلمة '.repeat(120), { quick: true });   // بلا علامات وقف: عند مسافة
  assert.ok(noStops[0].length <= 180 && noStops[0].endsWith(' '));
  const verse = '﴿' + 'آية طويلة، '.repeat(40) + '﴾ ثم كلام بعدها';   // لا تُقطع الآية
  assert.ok(splitChunks(verse, { quick: true })[0].includes('﴾'));
  assert.deepEqual(splitChunks('نصّ قصير.', { quick: true }), ['نصّ قصير.']);
});

test('التطبيق الأقدم يبقى على تقسيمه: صوته محفوظ عنده برقم القطعة', async () => {
  const long = 'قال الحكيم إنّ العلم نور يهتدي به الناس في حياتهم كلّها، '.repeat(8);
  assert.equal(splitChunks(long).length, 1);
  assert.ok(splitChunks(long, { quick: true }).length > 1);
});

test('بلا إذن: 403 voice-off، وبالإذن تعمل', async () => {
  const r = await fetch(`${base}/api/library/voice/1`, { headers: reader });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).code, 'voice-off');
});

test('القطعة تُولَّد مرّة واحدة ثم تُقرأ من المخزن، والاستهلاك يُكتب', async () => {
  const plan = await (await fetch(`${base}/api/library/voice/1`, { headers: owner })).json();
  assert.ok(plan.chunks.length >= 1);
  assert.deepEqual(plan.voices, ['Charon', 'Kore']);
  const a = await fetch(`${base}/api/library/voice/1/0?voice=Kore`, { headers: owner });
  assert.equal(a.status, 200);
  assert.match(a.headers.get('content-type'), /audio/);
  assert.ok((await a.arrayBuffer()).byteLength > 44);
  await fetch(`${base}/api/library/voice/1/0?voice=Kore`, { headers: owner }).then((r) => r.arrayBuffer());
  assert.equal(calls, 1);
  const files = await fs.readdir(path.join(dataDir, 'library'));
  const usage = JSON.parse(await fs.readFile(path.join(dataDir, 'library', files.find((f) => f.startsWith('voice-usage-'))), 'utf8'));
  assert.equal(Object.values(usage)[0].chunks, 1);
  assert.equal((await fetch(`${base}/api/library/voice/1/99`, { headers: owner })).status, 404);
});
