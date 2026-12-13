import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ocrPart, PAGE_MARK } from '../library/ocr.js';
import { createImportSettings } from '../library/importSettings.js';

// ملاحظة التجربة 6 (2026-12-13): ردّ فيه صفحتان من خمس لا يُقبل؛ الناقصة تُعاد صفحةً صفحة.
const reply = (text) => ({ ok: true, status: 200, json: async () => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } }) });

test('a reply missing pages is completed page by page', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ocr-'));
  const file = (n) => path.join(dir, `${n}.pdf`);
  for (const n of ['part', 1, 2, 3, 4, 5]) await fs.writeFile(file(n), '%PDF');
  const asked = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    const ask = body.contents[0].parts.at(-1).text;
    asked.push(ask);
    if (/pages 1 to 5/.test(ask)) return reply(`${PAGE_MARK}\nص1\n${PAGE_MARK}\nص2`);
    const n = ask.match(/pages (\d+) to/)[1];
    return reply(`${PAGE_MARK}\nص${n}`);
  };
  const r = await ocrPart({ apiKey: 'k', model: 'm', part: { file: file('part'), from: 1, to: 5 }, splitOne: async (n) => file(n), fetchImpl });
  assert.deepEqual(r.pages, ['ص1', 'ص2', 'ص3', 'ص4', 'ص5']);
  assert.deepEqual(r.failed, []);
  assert.equal(asked.length, 4);   // الجزء مرّة، ثم الصفحات 3 و4 و5
  await fs.rm(dir, { recursive: true, force: true });
});

test('import settings keep a price per model', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'imp-'));
  const s = createImportSettings(dir);
  await s.write({ priceIn: 0.1, priceOut: 0.4 });
  const pro = await s.write({ model: 'gemini-pro-x' });
  assert.equal(pro.priceIn, null);
  await s.write({ priceIn: 2, priceOut: 8 });
  const back = await s.write({ model: (await import('../library/importSettings.js')).DEFAULT_IMPORT.model });
  assert.equal(back.priceIn, 0.1);
  assert.equal((await s.write({ model: 'gemini-pro-x' })).priceOut, 8);
  await fs.rm(dir, { recursive: true, force: true });
});
