import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createNuhScheduler } from './nuhSchedule';
import { NUH_KEY, NUH_TIMES_KEY } from './nuh';

const data = new Map();
let sent;
beforeEach(() => {
  data.clear();
  sent = [];
  const localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
  vi.stubGlobal('localStorage', localStorage);
  vi.stubGlobal('window', { localStorage, AndroidAlerts: { setAlerts: (group, json) => { sent.push(JSON.parse(json)); return true; } } });
});
afterEach(() => vi.unstubAllGlobals());

const noon = new Date(2026, 11, 29, 12, 0);

it('نقرات العدّاد لا تعيد جدولة المنبّهات', () => {
  const run = createNuhScheduler();
  for (let i = 0; i < 40; i++) run(noon);
  expect(sent).toHaveLength(1);
  expect(sent[0]).toHaveLength(60);
});

it('علامة «قرأت» وتغيير الوقت ويوم جديد تعيدها فوراً', () => {
  const run = createNuhScheduler();
  run(noon);
  data.set(NUH_KEY, JSON.stringify({ nights: { '2026-12-30': 1 } }));
  run(noon);
  expect(sent[1]).toHaveLength(58);   // تذكير الليلة ومنبّهها أُلغيا
  data.set(NUH_TIMES_KEY, JSON.stringify({ reminder: '21:00', backup: '22:00' }));
  run(noon);
  run(new Date(2026, 11, 30, 12, 0));
  expect(sent).toHaveLength(4);
});

it('كل فتح للتطبيق يعيدها مرّة', () => {
  createNuhScheduler()(noon);
  createNuhScheduler()(noon);
  expect(sent).toHaveLength(2);
});
