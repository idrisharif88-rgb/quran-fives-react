// تنبيه المالك: متى يُرسل، ومتى يسكت، وأن نصّ الغريب لا يصير HTML
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSecurityAlerts, RULES } from '../securityAlerts.js';
import { createApp } from '../app.js';

const MIN = 60 * 1000;
function setup(sendMail) {
  const mails = [];
  const clock = { t: 1_000_000_000 };
  const note = createSecurityAlerts({ to: 'owner@x.com', now: () => clock.t, log: () => {}, sendMail: sendMail ?? (async (m) => { mails.push(m); }) });
  const send = async (n, e) => { for (let i = 0; i < n; i++) await note({ at: clock.t, ...e }); };
  return { mails, clock, send, note };
}
const wrong = { type: 'auth_failed', user: 'a@b.com', ip: '1.2.3.x', verified: false };

test('بريد واحد عند بلوغ الحدّ، ثم سكوت 6 ساعات', async () => {
  const { mails, clock, send } = setup();
  await send(RULES.guessing.max - 1, wrong);
  assert.equal(mails.length, 0);
  await send(40, wrong);
  assert.equal(mails.length, 1);
  assert.equal(mails[0].to, 'owner@x.com');
  assert.match(mails[0].text, /a@b\.com/);
  clock.t += 6 * 60 * MIN + 1;
  await send(RULES.guessing.max, wrong);
  assert.equal(mails.length, 2);
});

test('محاولات متباعدة لا تُنبّه', async () => {
  const { mails, clock, send } = setup();
  for (let i = 0; i < 50; i++) { await send(1, wrong); clock.t += 2 * MIN; }
  assert.equal(mails.length, 0);
});

test('كلمة سر صحيحة بلا رمز الجهاز، وطلب بلا اسم: ليسا تخميناً', async () => {
  const { mails, send } = setup();
  await send(50, { ...wrong, verified: true });
  await send(50, { ...wrong, user: undefined });
  await send(50, { type: 'login' });
  assert.equal(mails.length, 0);
});

test('خمسة في اليوم على الأكثر', async () => {
  const { mails, clock, send } = setup();
  for (let i = 0; i < 4; i++) {   // أربع جولات في 18 ساعة، في كلٍّ تنبيهان
    await send(1, { type: 'admin_denied', user: 'x' });
    await send(RULES.blocked.max, { type: 'rate_limited' });
    clock.t += 6 * 60 * MIN + 1;
  }
  assert.equal(mails.length, 5);
});

test('تعذّر الإرسال: يُعاد بعد ربع ساعة', async () => {
  let fail = true; let ok = 0;
  const { clock, send } = setup(async () => { if (fail) throw new Error('503'); ok += 1; });
  await send(1, { type: 'admin_denied' });
  fail = false;
  await send(1, { type: 'admin_denied' });
  assert.equal(ok, 0);
  clock.t += 16 * MIN;
  await send(1, { type: 'admin_denied' });
  assert.equal(ok, 1);
});

test('اسم فيه HTML يُهرَّب في الرسالة', async () => {
  const { mails, send } = setup();
  await send(1, { type: 'admin_denied', user: '<img src=x onerror=1>' });
  assert.ok(!mails[0].html.includes('<img'));
});

test('عبر الخادم: كلمات سر خاطئة تُرسل بريداً، ومالك بلا بريد لا يُرسل إليه', async () => {
  for (const [adminUser, expected] of [['owner@x.com', 1], ['Owner', 0]]) {
    const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-alert-'));
    const mails = [];
    const { app } = createApp({ dataDir, adminUser, sendMail: async (m) => { mails.push(m); } });
    const server = app.listen(0);
    const url = `http://127.0.0.1:${server.address().port}/api/state`;
    const Authorization = 'Basic ' + Buffer.from('victim@x.com:guess-123').toString('base64');
    for (let i = 0; i < 16; i++) await fetch(url, { headers: { Authorization } });
    await new Promise((r) => setTimeout(r, 100));
    server.close(); server.closeAllConnections?.();
    assert.equal(mails.length, expected);
    if (expected) assert.ok(!JSON.stringify(mails).includes('guess-123'));
    await fs.rm(dataDir, { recursive: true, force: true });
  }
});
