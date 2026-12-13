// المساعد: بحث القرآن، فصل سطر المصادر، حلقة الأدوات (بـ fetch وهمي)، وعدّ الاستهلاك
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadQuran, searchQuran, getVerses } from '../agent/quranIndex.js';
import { runAgent, runWithModel, splitSources } from '../agent/agentLoop.js';
import { createAgentStore } from '../agent/agentStore.js';
import { DATA_SECTIONS, defaultSections, sectionValue, listMyData, getMyData } from '../agent/myData.js';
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
  assert.equal((await store.settings()).model, 'auto');
  assert.equal((await store.settings()).thinkingLevel, 'low');
  await store.saveSettings({ dailyLimit: 5 });
  assert.equal((await store.settings()).dailyLimit, 5);
  await Promise.all([store.record('a@x.com', { input: 10, output: 2 }), store.record('a@x.com', { input: 5, output: 1 })]);
  assert.equal(await store.usedToday('a@x.com'), 2);
  const u = await store.usage();
  assert.deepEqual(u.total, { questions: 2, input: 15, output: 3 });
});

test('my data: every synced field has a section, closed sections are never read', () => {
  assert.ok(!toolsFor({ library: true, mine: false }).some((t) => t.name === 'get_my_data'));
  assert.ok(toolsFor({ library: false, mine: true }).some((t) => t.name === 'get_my_data'));
  const data = {
    khitma: { list: [{ id: '2', intention: 'لوالدي', timestamp: Date.parse('2026-11-01') }, { id: '1', intention: '', timestamp: Date.parse('2026-06-01') }] },
    state: { state: { nightCounters: [{ id: 1 }], verseNotes: { 5: 'سرّ' }, brandNew: 1, localStores: { 'quran-fives-verses-read-v1': { '2026-12-09': 20 }, 'quran-fives-new-v1': 2 } } },
    files: { hifz: { a: { name: 'x.webm', size: 9, addedAt: Date.parse('2026-12-01'), meta: { refs: ['1:1'] } } } },
  };
  const allowed = defaultSections();
  assert.deepEqual(sectionValue('khitmas', data).khitmas.map((k) => k.date), ['2026-06-01', '2026-11-01']);
  assert.deepEqual(sectionValue('other', data), { brandNew: 1, 'quran-fives-new-v1': 2 });   // حقل جديد لا يضيع
  assert.equal(sectionValue('hifzRecordings', data).files[0].addedAt, '2026-12-01');
  assert.equal(allowed.verseNotes, false);
  assert.match(getMyData(data, allowed, 'verseNotes').error, /مغلق/);
  assert.match(getMyData(data, allowed, 'other').error, /مغلق/);
  assert.ok(!listMyData(data, allowed).some((s) => s.section === 'verseNotes'));
  assert.equal(getMyData(data, allowed, 'counters').data.nightCounters.length, 1);
  assert.equal(new Set(DATA_SECTIONS.map((s) => s.id)).size, DATA_SECTIONS.length);
});

test('auto: cheap model first, stronger one only when the first fails; thinking level sent', async () => {
  const seen = [];
  const answer = (text) => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { role: 'model', parts: [{ text }] } }], usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1 } }) });
  const ok = async (url, init) => { seen.push([url.match(/models\/([^:]+)/)[1], JSON.parse(init.body).generationConfig]); return answer('جواب'); };
  const r = await runWithModel({ apiKey: 'k', model: 'auto', thinkingLevel: 'low', question: 'س', ctx: { quran }, fetchImpl: ok });
  assert.equal(r.model, 'gemini-3.5-flash-lite');
  assert.deepEqual(seen, [['gemini-3.5-flash-lite', { thinkingConfig: { thinkingLevel: 'low' } }]]);

  seen.length = 0;
  const failFirst = async (url, init) => {
    const model = url.match(/models\/([^:]+)/)[1];
    seen.push(model);
    if (model === 'gemini-3.5-flash-lite') return { ok: false, status: 500, json: async () => ({ error: { message: 'x' } }) };
    return answer('جواب أقوى');
  };
  const r2 = await runWithModel({ apiKey: 'k', model: 'auto', question: 'س', ctx: { quran }, fetchImpl: failFirst });
  assert.equal(r2.model, 'gemini-4-hydrogen');
  assert.equal(r2.answer, 'جواب أقوى');

  // نموذج يرفض مستوى التفكير: يُعاد الطلب بلا مستوى
  let calls = 0;
  const noThinking = async (url, init) => {
    calls += 1;
    return JSON.parse(init.body).generationConfig ? { ok: false, status: 400, json: async () => ({}) } : answer('تم');
  };
  assert.equal((await runAgent({ apiKey: 'k', model: 'm', thinkingLevel: 'high', question: 'س', ctx: { quran }, fetchImpl: noThinking })).answer, 'تم');
  assert.equal(calls, 2);
});

test('stop: an aborted question makes no further Gemini call and keeps what was spent', async () => {
  const stop = new AbortController();
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    stop.abort();   // المستخدم يضغط ⏹️ أثناء الجولة الأولى
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { role: 'model', parts: [{ functionCall: { name: 'search_quran', args: { query: 'صبر' } } }] } }], usageMetadata: { promptTokenCount: 7, candidatesTokenCount: 1 } }) };
  };
  const ctx = { quran };
  await assert.rejects(runWithModel({ apiKey: 'k', model: 'auto', question: 'س', ctx, fetchImpl, signal: stop.signal }), { name: 'AbortError' });
  assert.equal(calls, 1);   // لا جولة ثانية ولا انتقال إلى النموذج الأقوى
  assert.deepEqual(ctx.usage, { input: 7, output: 1, models: { 'gemini-3.5-flash-lite': { input: 7, output: 1 } } });
});
