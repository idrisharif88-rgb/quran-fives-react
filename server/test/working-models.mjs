import test from 'node:test';
import assert from 'node:assert/strict';
import { workingModels, usableModel } from '../agent/workingModels.js';

const models = ['gemini-2.5-pro', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3-pro-image', 'gemini-3.8-flash-tts']
  .map((id) => ({ name: `models/${id}`, supportedGenerationMethods: ['generateContent'] }));
const fake = async (url) => {
  const json = (status, body) => ({ ok: status === 200, status, json: async () => body, text: async () => JSON.stringify(body) });
  if (url.includes('/models?')) return json(200, { models });
  if (url.includes('gemini-2.5-pro')) return json(404, { error: { message: 'no longer available' } });
  return json(200, { totalTokens: 1 });
};

test('النماذج: يُحذف الموقوف (404) ونماذج الصور والصوت', async () => {
  const list = await workingModels({ apiKey: 'k-test', fetchImpl: fake });
  assert.deepEqual(list.map((m) => m.id), ['gemini-3.5-flash-lite', 'gemini-3.8-flash']);
});

test('النموذج المحفوظ الموقوف يُستبدل بالافتراضي، والقائمة الفارغة لا تغيّر شيئاً', () => {
  const list = [{ id: 'gemini-3.5-flash-lite' }, { id: 'gemini-3.8-flash' }];
  assert.equal(usableModel('gemini-2.5-pro', list, 'gemini-3.5-flash-lite'), 'gemini-3.5-flash-lite');
  assert.equal(usableModel('gemini-3.8-flash', list, 'gemini-3.5-flash-lite'), 'gemini-3.8-flash');
  assert.equal(usableModel('gemini-2.5-pro', [{ id: 'gemini-3.8-flash' }], 'gemini-3.5-flash-lite'), 'gemini-3.8-flash');
  assert.equal(usableModel('gemini-2.5-pro', [], 'gemini-3.5-flash-lite'), 'gemini-2.5-pro');
});
