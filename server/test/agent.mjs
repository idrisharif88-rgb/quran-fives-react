// المساعد: بحث القرآن، فصل سطر المصادر، حلقة الأدوات (بـ fetch وهمي)، وعدّ الاستهلاك
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadQuran, searchQuran, getVerses } from '../agent/quranIndex.js';
import { runAgent, splitSources } from '../agent/agentLoop.js';
import { createAgentStore } from '../agent/agentStore.js';
import { summarizeRecords } from '../agent/myRecords.js';
import { toolsFor } from '../agent/tools.js';

const quran = loadQuran();

test('search_quran: words without diacritics, surah filter, total', () => {
  const all = searchQuran(quran, 'الصبر', { limit: 3 });
  assert.ok(all.total > 3);
  assert.equal(all.verses.length, 3);
  const baqara = searchQuran(quran, 'الصبر', { surah: 2 });
  assert.ok(baqara.verses.some((v) => v.s === 2 && v.a === 45));
  assert.ok(baqara.verses.every((v) => v.s === 2));
  assert.equal(searchQuran(quran, '   ').total, 0);
  assert.equal(getVerses(quran, 1, 1, 7).length, 7);
  assert.equal(getVerses(quran, 2, 1, 200).length, 30);   // حتى 30 آية
});

test('sources line: kept only when a tool returned them', () => {
  const seen = { verses: new Map([['2:45', { s: 2, a: 45, surah: 'البقرة', text: 'x' }]]), passages: new Map() };
  const r = splitSources('الجواب\n[[SOURCES {"verses":["2:45","9:9"],"passages":[5]}]]', seen);
  assert.equal(r.answer, 'الجواب');
  assert.deepEqual(r.verses.map((v) => `${v.s}:${v.a}`), ['2:45']);
  assert.deepEqual(r.passages, []);
  assert.equal(splitSources('بلا مصادر', seen).verses.length, 0);
  assert.equal(splitSources('## عنوان\nوردت **3 مرات**', seen).answer, 'عنوان\nوردت 3 مرات');
});

test('loop: tool call → result sent back with the model content → answer', async () => {
  const bodies = [];
  const replies = [
    { candidates: [{ content: { role: 'model', parts: [{ functionCall: { name: 'search_quran', args: { query: 'الصبر', surah: 2 } }, thoughtSignature: 'sig' }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 2 } },
    { candidates: [{ content: { role: 'model', parts: [{ text: 'في البقرة آيات.\n[[SOURCES {"verses":["2:45"],"passages":[]}]]' }] } }], usageMetadata: { promptTokenCount: 20, candidatesTokenCount: 5, thoughtsTokenCount: 3 } },
  ];
  const fetchImpl = async (url, init) => {
    bodies.push(JSON.parse(init.body));
    return { ok: true, status: 200, json: async () => replies.shift() };
  };
  const out = await runAgent({ apiKey: 'k', model: 'gemini-test', question: 'آيات الصبر في البقرة', ctx: { quran, library: false }, fetchImpl });
  assert.equal(out.answer, 'في البقرة آيات.');
  assert.deepEqual(out.verses.map((v) => v.a), [45]);
  assert.deepEqual(out.usage, { input: 30, output: 10 });
  const second = bodies[1].contents;
  assert.equal(second.at(-2).parts[0].thoughtSignature, 'sig');   // ردّ النموذج كما هو
  assert.equal(second.at(-1).parts[0].functionResponse.name, 'search_quran');
  assert.ok(second.at(-1).parts[0].functionResponse.response.total > 0);
  // بلا إذن المكتبة لا تُعرض أدواتها
  assert.ok(!bodies[0].tools[0].functionDeclarations.some((t) => t.name === 'search_library'));
});

test('store: settings defaults, daily count, monthly usage', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'agent-'));
  const store = createAgentStore(dir);
  assert.equal((await store.settings()).model, 'gemini-4-hydrogen');
  await store.saveSettings({ dailyLimit: 5 });
  assert.equal((await store.settings()).dailyLimit, 5);
  await Promise.all([store.record('a@x.com', { input: 10, output: 2 }), store.record('a@x.com', { input: 5, output: 1 })]);
  assert.equal(await store.usedToday('a@x.com'), 2);
  const u = await store.usage();
  assert.deepEqual(u.total, { questions: 2, input: 15, output: 3 });
});

test('my records: owner-only tool, khitmas and reading summarized', () => {
  assert.ok(!toolsFor({ library: true, mine: false }).some((t) => t.name === 'get_my_records'));
  assert.ok(toolsFor({ library: false, mine: true }).some((t) => t.name === 'get_my_records'));
  const now = Date.parse('2026-12-10T12:00:00Z');
  const r = summarizeRecords({
    khitma: { list: [{ id: '2', intention: 'لوالدي', timestamp: Date.parse('2026-11-01') }, { id: '1', intention: '', timestamp: Date.parse('2026-06-01') }] },
    state: { state: { localStores: {
      'quran-fives-verses-read-v1': { '2026-12-09': 20, '2026-12-10': 5, '2026-01-01': 7 },
      'quran-fives-khatma-pages-v1': { 1: Date.parse('2026-10-01'), 2: Date.parse('2026-11-05'), 3: Date.parse('2026-12-01') },
    } } },
  }, now);
  assert.equal(r.khitmas.total, 2);
  assert.equal(r.khitmas.first, '2026-06-01');
  assert.equal(r.khitmas.last, '2026-11-01');
  assert.equal(r.versesRead.totalVerses, 32);
  assert.deepEqual(r.versesRead.last14Days, { '2026-12-09': 20, '2026-12-10': 5 });
  assert.equal(r.currentKhatma.pagesReadSinceLastKhitma, 2);
  assert.equal(summarizeRecords({ khitma: null, state: null }, now).khitmas.total, 0);
});
