import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { migrateLegacyOwner } from '../accounts.js';
import { userKey } from '../store.js';

let dataDir, server, base, main;

// device: مفتاح الجهاز الموثوق (التحقّق بخطوتين) — حساب المالك القديم لا يحتاجه
const basic = (user, code, device) => ({
  Authorization: 'Basic ' + Buffer.from(`${user}:${code}`).toString('base64'),
  ...(device ? { 'X-Device': device } : {}),
});
const devices = {}; // مفتاح جهاز كل مستخدم أنشأته الاختبارات

async function call(method, route, { headers = {}, body } = {}, origin = base) {
  const res = await fetch(origin + route, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}

// صندوق صادر وهمي بدل Resend: آخر رمز أُرسل إلى كل بريد
const outbox = new Map();
const notices = new Map();   // رسائل بلا رمز (بريد مسجّل)
const sendMail = async ({ to, subject, text, html }) => {
  if (!/\d{6}/.test(text)) { notices.set(to, subject); return; }
  const otp = text.match(/\d{6}/)[0];
  // الرمز في العنوان (يظهر في الإشعار) وفي نسخة HTML أيضاً
  assert.ok(subject.startsWith(otp), subject);
  assert.ok(html.includes(`>${otp}</div>`));
  outbox.set(to, otp);
};

// تسجيل كامل: طلب ثم تأكيد بالرمز المُرسل
async function signUp(user, code, origin = base) {
  const asked = await call('POST', '/api/auth/register', { body: { name: 'أحمد علي', user, code } }, origin);
  if (asked.status !== 202) return asked;
  const done = await call('POST', '/api/auth/verify', { body: { user, otp: outbox.get(user.trim().toLowerCase()) } }, origin);
  devices[user] = done.json.device;
  if (origin === base) await main.accounts.setApproved(user, true);   // موافقة المشرف
  return done;
}

async function start(options) {
  const { app, store, accounts } = createApp({ sendMail, ...options });
  const srv = await new Promise(resolve => { const s = app.listen(0, () => resolve(s)); });
  return { srv, store, accounts, origin: `http://127.0.0.1:${srv.address().port}` };
}

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-'));
  // حالة الخادم القديم: ملفّان مشتركان يملكهما المالك
  await fs.writeFile(path.join(dataDir, 'state.json'), JSON.stringify({ updatedAt: 111, state: { currentIndex: 7 }, writeId: 'w0' }));
  await fs.writeFile(path.join(dataDir, 'khitma.json'), JSON.stringify({ updatedAt: 222, list: [{ id: '1' }] }));
  // حدّ البريد لكل عنوان أوسع هنا: كل الاختبارات من عنوان واحد (حدود البريد لها اختبارها)
  const s = await start({ dataDir, maxUsers: 3, adminUser: 'Owner', limits: { ipMail: { windowMs: 60 * 60 * 1000, max: 50 }, emailMail: { windowMs: 15 * 60 * 1000, max: 10 } } });
  server = s.srv; base = s.origin; main = s;
  assert.equal(await migrateLegacyOwner({ ...s, dataDir, user: 'Owner', code: '12345' }), true);
  // لا يتكرّر النقل
  assert.equal(await migrateLegacyOwner({ ...s, dataDir, user: 'Owner', code: '12345' }), false);
});

after(async () => {
  server.close();
  await fs.rm(dataDir, { recursive: true, force: true });
});

test('المالك يحتفظ ببياناته وطوابعها بعد النقل، بالترويسات القديمة والجديدة', async () => {
  const legacy = { 'X-Khitma-User': 'Owner', 'X-Khitma-Code': '12345' };
  const auth = await call('POST', '/api/khitma/auth', { headers: legacy });
  assert.equal(auth.status, 200);
  assert.equal(auth.json.name, 'owner');   // حساب قديم بلا اسم: يُرحَّب باسم دخوله
  const state = await call('GET', '/api/state', { headers: basic('owner', '12345') });
  assert.deepEqual(state.json, { updatedAt: 111, state: { currentIndex: 7 }, writeId: 'w0' });
  const khitma = await call('GET', '/api/khitma', { headers: legacy });
  assert.deepEqual(khitma.json, { updatedAt: 222, list: [{ id: '1' }] });
  // ?since= الطابع نفسه: لا جديد بلا الحالة؛ طابع آخر: الحالة كاملة
  const same = await call('GET', '/api/state?since=111', { headers: basic('owner', '12345') });
  assert.deepEqual(same.json, { updatedAt: 111, unchanged: true });
  const older = await call('GET', '/api/state?since=110', { headers: basic('owner', '12345') });
  assert.deepEqual(older.json.state, { currentIndex: 7 });
});

test('طلب بلا حساب مرفوض، والرمز المشترك القديم لا يفتح شيئاً', async () => {
  assert.equal((await call('GET', '/api/state')).status, 401);
  assert.equal((await call('GET', '/api/state', { headers: { 'X-Sync-Code': 'anything' } })).status, 401);
  assert.equal((await call('GET', '/api/state', { headers: basic('owner', 'wrong') })).status, 401);
  assert.equal((await call('GET', '/api/health')).status, 200);
});

test('التسجيل بالبريد: لا حساب قبل تأكيد الرمز', async () => {
  const reg = (user, code) => call('POST', '/api/auth/register', { body: { name: 'أحمد علي', user, code } });
  assert.equal((await reg('ahmad', 'Pass123!')).status, 400);          // ليس بريداً
  assert.equal((await reg('a:b@x.com', 'Pass123!')).status, 400);
  for (const tag of ['<script>@x.com', 'a@x.com"onload', "a'b@x.com"]) assert.equal((await reg(tag, 'Pass123!')).status, 400);
  assert.equal((await reg('ahmad@example.com', '123')).status, 400); // كلمة سر قصيرة

  assert.equal((await reg(' Ahmad@Example.com ', 'Secret1!x')).status, 202);
  const ahmad = basic('ahmad@example.com', 'Secret1!x');
  assert.equal((await call('POST', '/api/auth/login', { headers: ahmad })).status, 401);

  const verify = (otp) => call('POST', '/api/auth/verify', { body: { user: 'ahmad@example.com', otp } });
  const otp = outbox.get('ahmad@example.com');
  assert.equal((await verify(otp === '000000' ? '000001' : '000000')).status, 400);
  const verified = await verify(otp);
  assert.equal(verified.status, 201);
  devices.ahmad = verified.json.device;                              // تأكيد البريد يوثّق الجهاز
  assert.equal(verified.json.name, 'أحمد علي');                       // اسم الترحيب
  // بلا اسم لا تسجيل
  assert.equal((await call('POST', '/api/auth/register', { body: { user: 'noname@example.com', code: 'Pass123!' } })).status, 400);
  assert.equal((await verify(otp)).status, 400);                     // الرمز يُستعمل مرّة
});

test('موافقة المشرف: الحساب الجديد لا يزامن قبلها، والمشرف وحده يوافق', async () => {
  const ahmad = basic('ahmad@example.com', 'Secret1!x', devices.ahmad);
  const owner = basic('owner', '12345');
  // داخلٌ لكن بانتظار الموافقة
  assert.deepEqual((await call('GET', '/api/auth/me', { headers: ahmad })).json, { name: 'أحمد علي', approved: false, admin: false, hifzCustomStart: false, googleBackup: false, hifzExtraPortion: false, sectionSwitch: false, library: false, qummi: false, virtues: false, agent: false, libraryVoice: false, docs: false, docsOcr: false, notebook: false, fiqh: false, nightPrayer: false, nuh: false, malazim: false, prayerTimes: false, privateBooks: false });
  assert.equal((await call('GET', '/api/state', { headers: ahmad })).status, 403);
  assert.equal((await call('PUT', '/api/khitma', { headers: ahmad, body: { list: [], baseUpdatedAt: 0 } })).status, 403);
  // غير المشرف لا يرى اللوحة ولا يوافق على نفسه
  assert.equal((await call('GET', '/api/admin/users', { headers: ahmad })).status, 403);
  const approve = (headers, user, approved) => call('POST', '/api/admin/users/approval', { headers, body: { user, approved } });
  assert.equal((await approve(ahmad, 'ahmad@example.com', true)).status, 403);

  assert.deepEqual((await call('GET', '/api/auth/me', { headers: owner })).json, { name: 'owner', approved: true, admin: true, hifzCustomStart: true, googleBackup: true, hifzExtraPortion: true, sectionSwitch: true, library: true, qummi: true, virtues: true, agent: true, libraryVoice: true, docs: true, docsOcr: true, notebook: true, fiqh: true, nightPrayer: true, nuh: true, malazim: true, prayerTimes: true, privateBooks: true });
  const listed = await call('GET', '/api/admin/users', { headers: owner });
  assert.deepEqual(listed.json.users.map(u => [u.user, u.approved, u.admin]), [['ahmad@example.com', false, false], ['owner', true, true]]);
  assert.equal('hash' in listed.json.users[0], false);

  assert.equal((await approve(owner, 'nobody@example.com', true)).status, 404);
  assert.equal((await approve(owner, 'owner', false)).status, 400);
  assert.equal((await approve(owner, 'ahmad@example.com', true)).status, 200);
  assert.equal((await call('GET', '/api/state', { headers: ahmad })).status, 200);
  // سحب الموافقة يوقف المزامنة ثم تعود
  await approve(owner, 'ahmad@example.com', false);
  assert.equal((await call('GET', '/api/state', { headers: ahmad })).status, 403);
  await approve(owner, 'ahmad@example.com', true);

  // صلاحية بدء الحفظ من آية محدّدة: يمنحها المشرف لحساب بعينه
  const permit = (headers, body) => call('POST', '/api/admin/users/permission', { headers, body });
  const grant = { user: 'ahmad@example.com', permission: 'hifzCustomStart', allowed: true };
  assert.equal((await permit(ahmad, grant)).status, 403);                       // لا يمنح نفسه
  assert.equal((await permit(owner, { ...grant, permission: 'admin' })).status, 400);
  assert.equal((await permit(owner, { ...grant, user: 'nobody@example.com' })).status, 404);
  assert.equal((await permit(owner, grant)).status, 200);
  assert.equal((await call('GET', '/api/auth/me', { headers: ahmad })).json.hifzCustomStart, true);
  const withPermission = (await call('GET', '/api/admin/users', { headers: owner })).json.users.find(u => u.user === 'ahmad@example.com');
  assert.equal(withPermission.hifzCustomStart, true);
  assert.equal(withPermission.approved, true);                                   // الصلاحية لا تمسّ الموافقة
  assert.equal((await permit(owner, { ...grant, allowed: false })).status, 200);
  assert.equal((await call('GET', '/api/auth/me', { headers: ahmad })).json.hifzCustomStart, false);
  // فتح ورد الغد والتنقّل بين القسمين: صلاحيتان مستقلّتان يمنحهما المشرف
  for (const permission of ['hifzExtraPortion', 'sectionSwitch']) {
    assert.equal((await permit(owner, { ...grant, permission })).status, 200);
    const me = (await call('GET', '/api/auth/me', { headers: ahmad })).json;
    assert.equal(me[permission], true);
    assert.equal(me.hifzCustomStart, false);
    assert.equal((await permit(owner, { ...grant, permission, allowed: false })).status, 200);
    assert.equal((await call('GET', '/api/auth/me', { headers: ahmad })).json[permission], false);
  }
  // البريد المسجّل لا يُسجَّل ثانية، والردّ لا يكشف ذلك: 202 كالجديد،
  // ويصل صاحبَ البريد تنبيهٌ بلا رمز، فالتأكيد يفشل
  const again = await call('POST', '/api/auth/register', { body: { name: 'أحمد علي', user: 'AHMAD@example.com', code: 'Another1!' } });
  assert.equal(again.status, 202);
  assert.match(notices.get('ahmad@example.com'), /مسجّل/);
  assert.equal((await call('POST', '/api/auth/verify', { body: { user: 'ahmad@example.com', otp: '000000' } })).status, 400);
  // كلمة سر ضعيفة تُرفض في التسجيل
  for (const weak of ['short1!', 'longpassword!', 'longpassword1']) {
    assert.equal((await call('POST', '/api/auth/register', { body: { name: 'أحمد علي', user: 'weak@example.com', code: weak } })).status, 400);
  }
});

test('كل مستخدم يرى بياناته وحده', async () => {
  const ahmad = basic('ahmad@example.com', 'Secret1!x', devices.ahmad);
  const fresh = await call('GET', '/api/state', { headers: ahmad });
  assert.deepEqual(fresh.json, { updatedAt: 0, state: null });

  const put = await call('PUT', '/api/state', { headers: ahmad, body: { state: { currentIndex: 99 }, baseUpdatedAt: 0, writeId: 'a1' } });
  assert.equal(put.status, 200);
  // إعادة الإرسال نفسها: نجاح مكرّر بالطابع نفسه
  const replay = await call('PUT', '/api/state', { headers: ahmad, body: { state: { currentIndex: 99 }, baseUpdatedAt: 0, writeId: 'a1' } });
  assert.deepEqual(replay.json, put.json);
  // أساس قديم: تعارض
  const stale = await call('PUT', '/api/state', { headers: ahmad, body: { state: {}, baseUpdatedAt: 0, writeId: 'a2' } });
  assert.equal(stale.status, 409);

  const owner = await call('GET', '/api/state', { headers: basic('owner', '12345') });
  assert.equal(owner.json.state.currentIndex, 7);
  assert.equal((await call('GET', '/api/state', { headers: ahmad })).json.state.currentIndex, 99);

  const kh = await call('PUT', '/api/khitma', { headers: ahmad, body: { list: [{ id: 'x' }], baseUpdatedAt: 0, writeId: 'k1' } });
  assert.equal(kh.status, 200);
  assert.equal((await call('GET', '/api/khitma', { headers: basic('owner', '12345') })).json.list[0].id, '1');
  assert.equal((await call('PUT', '/api/khitma', { headers: ahmad, body: { list: 'no', baseUpdatedAt: 0 } })).status, 400);
});

test('الدخول بخطوتين: كلمة السر وحدها لا تفتح البيانات من جهاز جديد', async () => {
  const pass = basic('ahmad@example.com', 'Secret1!x');
  assert.equal((await call('GET', '/api/state', { headers: pass })).status, 401);
  assert.equal((await call('GET', '/api/state', { headers: basic('ahmad@example.com', 'Secret1!x', 'forged') })).status, 401);

  outbox.delete('ahmad@example.com');
  // كلمة سر خاطئة لا تُرسل بريداً
  assert.equal((await call('POST', '/api/auth/login', { headers: basic('ahmad@example.com', 'wrong') })).status, 401);
  assert.equal(outbox.has('ahmad@example.com'), false);

  assert.equal((await call('POST', '/api/auth/login', { headers: pass })).status, 202);
  const otp = outbox.get('ahmad@example.com');
  const confirm = (o) => call('POST', '/api/auth/login/confirm', { headers: pass, body: { otp: o } });
  assert.equal((await confirm(otp === '000000' ? '000001' : '000000')).status, 400);
  const done = await confirm(otp);
  assert.equal(done.status, 200);
  assert.equal(done.json.name, 'أحمد علي');
  assert.equal((await confirm(otp)).status, 400);

  const second = basic('ahmad@example.com', 'Secret1!x', done.json.device);
  assert.equal((await call('GET', '/api/state', { headers: second })).json.state.currentIndex, 99);
  // الجهاز الموثوق يدخل بلا رمز جديد، والجهاز الأوّل ما زال يعمل
  assert.equal((await call('POST', '/api/auth/login', { headers: second })).status, 200);
  assert.equal((await call('GET', '/api/state', { headers: basic('ahmad@example.com', 'Secret1!x', devices.ahmad) })).status, 200);
  // مفتاح جهاز حسابٍ لا يفتح حساباً آخر
  assert.equal((await call('GET', '/api/state', { headers: basic('owner', 'wrong', done.json.device) })).status, 401);
});

test('استرجاع كلمة السر: الرمز يبدّلها ويُخرج الأجهزة السابقة والبيانات تبقى', async () => {
  const ask = (user) => call('POST', '/api/auth/reset/request', { body: { user } });
  // بريد غير مسجّل: الردّ نفسه ولا رسالة
  assert.equal((await ask('nobody@example.com')).status, 200);
  assert.equal(outbox.has('nobody@example.com'), false);

  assert.equal((await ask('ahmad@example.com')).status, 200);
  const otp = outbox.get('ahmad@example.com');
  const confirm = (o, code) => call('POST', '/api/auth/reset/confirm', { body: { user: 'ahmad@example.com', otp: o, code } });
  assert.equal((await confirm(otp, '123')).status, 400);              // كلمة قصيرة لا تُتلف الرمز
  const done = await confirm(otp, 'NewSecret9#');
  assert.equal(done.status, 200);
  assert.equal((await call('POST', '/api/auth/login', { headers: basic('ahmad@example.com', 'Secret1!x') })).status, 401);
  // الجهاز القديم خرج حتى مع الكلمة الجديدة
  assert.equal((await call('GET', '/api/state', { headers: basic('ahmad@example.com', 'NewSecret9#', devices.ahmad) })).status, 401);
  const state = await call('GET', '/api/state', { headers: basic('ahmad@example.com', 'NewSecret9#', done.json.device) });
  assert.equal(state.json.state.currentIndex, 99);
});

test('السقف MAX_USERS يوقف التسجيل دون أن يمسّ الحسابات القائمة', async () => {
  assert.equal((await signUp('third@example.com', 'Pass123!')).status, 201);
  const full = await call('POST', '/api/auth/register', { body: { name: 'أحمد علي', user: 'fourth@example.com', code: 'Pass123!' } });
  assert.equal(full.status, 403);
  assert.equal((await call('POST', '/api/auth/login', { headers: basic('third@example.com', 'Pass123!', devices['third@example.com']) })).status, 200);
});

test('رمز التأكيد: ينتهي بالوقت ويسقط بعد 5 محاولات خاطئة', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-otp-'));
  let clock = 1000;
  const s = await start({ dataDir: dir, otpOptions: { ttlMs: 500, now: () => clock } });
  const reg = (user) => call('POST', '/api/auth/register', { body: { name: 'أحمد علي', user, code: 'Pass123!' } }, s.origin);
  const verify = (user, otp) => call('POST', '/api/auth/verify', { body: { user, otp } }, s.origin);
  try {
    await reg('late@example.com');
    clock += 501;
    assert.equal((await verify('late@example.com', outbox.get('late@example.com'))).status, 400);

    await reg('guess@example.com');
    const otp = outbox.get('guess@example.com');
    const wrong = otp === '111111' ? '222222' : '111111';
    for (let i = 0; i < 5; i++) assert.equal((await verify('guess@example.com', wrong)).status, 400);
    assert.equal((await verify('guess@example.com', otp)).status, 400);
  } finally {
    s.srv.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('تحديد المحاولات: دخول فاشل متكرّر ورسائل بريد متكرّرة', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-rl-'));
  const s = await start({
    dataDir: dir,
    limits: {
      ipMail: { windowMs: 60000, max: 4 },
      emailMail: { windowMs: 60000, max: 2 },
      ipFails: { windowMs: 60000, max: 3 },
      userFails: { windowMs: 60000, max: 50 },
    },
  });
  const reg = (user) => call('POST', '/api/auth/register', { body: { name: 'أحمد علي', user, code: 'Pass123!' } }, s.origin);
  try {
    // البريد الواحد: رسالتان ثم رفض
    assert.equal((await reg('u1@example.com')).status, 202);
    assert.equal((await reg('u1@example.com')).status, 202);
    assert.equal((await reg('u1@example.com')).status, 429);
    // العنوان الواحد: 4 رسائل إجمالاً ثم رفض
    assert.equal((await reg('u2@example.com')).status, 202);
    assert.equal((await reg('u3@example.com')).status, 202);
    assert.equal((await reg('u4@example.com')).status, 429);

    const made = await call('POST', '/api/auth/verify', { body: { user: 'u2@example.com', otp: outbox.get('u2@example.com') } }, s.origin);
    assert.equal(made.status, 201);
    const u2 = (code) => call('POST', '/api/auth/login', { headers: basic('u2@example.com', code, made.json.device) }, s.origin);

    // طلبات بلا بيانات دخول لا تُحتسب محاولات فاشلة
    for (let i = 0; i < 5; i++) await call('GET', '/api/state', {}, s.origin);
    assert.equal((await u2('Pass123!')).status, 200);

    for (let i = 0; i < 3; i++) assert.equal((await u2('bad')).status, 401);
    // بعد بلوغ الحدّ يُرفض حتى الرمز الصحيح
    assert.equal((await u2('Pass123!')).status, 429);
  } finally {
    s.srv.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('نقل المالك إلى بريد: يدخل بكلمة سرّه القديمة ورمز البريد ويجد بياناته', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-owner-'));
  await fs.writeFile(path.join(dir, 'state.json'), JSON.stringify({ updatedAt: 111, state: { currentIndex: 7 } }));
  const s = await start({ dataDir: dir });
  try {
    assert.equal(await migrateLegacyOwner({ ...s, dataDir: dir, user: 'me@example.com', code: '12345', name: 'المالك' }), true);
    const pass = basic('me@example.com', '12345');   // كلمة سر أقصر من شرط التسجيل الجديد تبقى صالحة
    assert.equal((await call('GET', '/api/state', { headers: pass }, s.origin)).status, 401);
    assert.equal((await call('POST', '/api/auth/login', { headers: pass }, s.origin)).status, 202);
    const done = await call('POST', '/api/auth/login/confirm', { headers: pass, body: { otp: outbox.get('me@example.com') } }, s.origin);
    assert.equal(done.json.name, 'المالك');
    const state = await call('GET', '/api/state', { headers: basic('me@example.com', '12345', done.json.device) }, s.origin);
    assert.deepEqual(state.json, { updatedAt: 111, state: { currentIndex: 7 } });
  } finally {
    s.srv.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('فشل خدمة البريد يُعلن 503 ولا يُنشئ حساباً', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-mail-'));
  const s = await start({ dataDir: dir, sendMail: async () => { throw new Error('down'); } });
  try {
    const r = await call('POST', '/api/auth/register', { body: { name: 'أحمد علي', user: 'x@example.com', code: 'Pass123!' } }, s.origin);
    assert.equal(r.status, 503);
    assert.equal(await s.accounts.exists('x@example.com'), false);
  } finally {
    s.srv.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('ملف الإجازة: رفع، قائمة، تنزيل، حدّ الحجم، حذف', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-files-'));
  const s = await start({ dataDir: dir, maxFileBytes: 1024 });
  try {
    await signUp('f@example.com', 'Pass123!', s.origin);
    await s.accounts.setApproved('f@example.com', true);
    const auth = basic('f@example.com', 'Pass123!', devices['f@example.com']);
    const pdf = Buffer.from('%PDF-1.4 test');
    const put = (id, body) => fetch(s.origin + '/api/files/ijaza/' + id, {
      method: 'PUT',
      headers: { ...auth, 'Content-Type': 'application/pdf', 'X-File-Name': encodeURIComponent('إجازة.pdf') },
      body,
    });

    assert.equal((await fetch(s.origin + '/api/files/ijaza/ij-1', { method: 'PUT', body: pdf })).status, 401);
    const up = await put('ij-1', pdf);
    assert.equal(up.status, 200);
    assert.equal((await up.json()).name, 'إجازة.pdf');
    assert.equal((await put('../x', pdf)).status, 404);
    assert.equal((await put('ij-2', Buffer.alloc(2048))).status, 413);

    const list = await call('GET', '/api/files/ijaza', { headers: auth }, s.origin);
    assert.deepEqual(Object.keys(list.json), ['ij-1']);
    const down = await fetch(s.origin + '/api/files/ijaza/ij-1', { headers: auth });
    assert.equal(Buffer.from(await down.arrayBuffer()).toString(), '%PDF-1.4 test');

    assert.equal((await call('DELETE', '/api/files/ijaza/ij-1', { headers: auth }, s.origin)).status, 200);
    assert.equal((await fetch(s.origin + '/api/files/ijaza/ij-1', { headers: auth })).status, 404);
  } finally {
    s.srv.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('تسجيلات الحفظ: رفع مع بيانات، نوع مقبول، مساحة الحساب', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-hifz-'));
  const s = await start({ dataDir: dir, maxFileBytes: 4096, maxUserBytes: 3000 });
  try {
    await signUp('h@example.com', 'Pass123!', s.origin);
    await s.accounts.setApproved('h@example.com', true);
    const auth = basic('h@example.com', 'Pass123!', devices['h@example.com']);
    const put = (id, body, type = 'audio/webm', meta) => fetch(s.origin + '/api/files/hifz/' + id, {
      method: 'PUT',
      headers: { ...auth, 'Content-Type': type, ...(meta ? { 'X-File-Meta': encodeURIComponent(JSON.stringify(meta)) } : {}) },
      body,
    });

    assert.equal((await put('1', Buffer.alloc(1000), 'audio/webm', { s: 2, a: 5, refs: [{ s: 2, a: 5 }] })).status, 200);
    assert.equal((await put('2', Buffer.alloc(10), 'application/pdf')).status, 415);
    assert.equal((await fetch(s.origin + '/api/files/other', { headers: auth })).status, 404);
    assert.equal((await put('3', Buffer.alloc(1500))).status, 200);
    assert.equal((await put('4', Buffer.alloc(1000))).status, 507);   // 1000 + 1500 + 1000 > 3000
    assert.equal((await put('3', Buffer.alloc(1900))).status, 200);   // الاستبدال لا يُحسب مرتين

    const list = await call('GET', '/api/files/hifz', { headers: auth }, s.origin);
    assert.deepEqual(list.json['1'].meta, { s: 2, a: 5, refs: [{ s: 2, a: 5 }] });
    assert.equal(list.json['1'].mime, 'audio/webm');
    const usage = await call('GET', '/api/files-usage', { headers: auth }, s.origin);
    assert.deepEqual(usage.json, { used: 2900, limit: 3000 });
    const down = await fetch(s.origin + '/api/files/hifz/1', { headers: auth });
    assert.equal(down.headers.get('content-type'), 'audio/webm');
    assert.equal((await down.arrayBuffer()).byteLength, 1000);
  } finally {
    s.srv.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('ملف إجازة بالاسم القديم (<id>.pdf) يُقرأ ويُحذف', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-legacy-'));
  const s = await start({ dataDir: dir });
  try {
    await signUp('l@example.com', 'Pass123!', s.origin);
    await s.accounts.setApproved('l@example.com', true);
    const auth = basic('l@example.com', 'Pass123!', devices['l@example.com']);
    const { userKey } = await import('../store.js');
    const folder = path.join(dir, 'users', userKey('l@example.com'), 'files', 'ijaza');
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, 'ij-old.pdf'), '%PDF old');
    await s.store.write(userKey('l@example.com'), 'ijaza-files.json', { 'ij-old': { name: 'a.pdf', size: 8, addedAt: 1 } });

    const down = await fetch(s.origin + '/api/files/ijaza/ij-old', { headers: auth });
    assert.equal(Buffer.from(await down.arrayBuffer()).toString(), '%PDF old');
    assert.equal(down.headers.get('content-type'), 'application/pdf');
    await call('DELETE', '/api/files/ijaza/ij-old', { headers: auth }, s.origin);
    assert.equal((await fetch(s.origin + '/api/files/ijaza/ij-old', { headers: auth })).status, 404);
  } finally {
    s.srv.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('صلاحية نسخ جوجل: يمنحها المشرف لحساب بعينه', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-gb-'));
  const s = await start({ dataDir: dir, adminUser: 'boss@example.com' });
  try {
    await signUp('boss@example.com', 'Pass123!', s.origin);
    await signUp('g@example.com', 'Pass123!', s.origin);
    await s.accounts.setApproved('g@example.com', true);
    const boss = basic('boss@example.com', 'Pass123!', devices['boss@example.com']);
    const g = basic('g@example.com', 'Pass123!', devices['g@example.com']);
    assert.equal((await call('GET', '/api/auth/me', { headers: g }, s.origin)).json.googleBackup, false);
    const grant = { user: 'g@example.com', permission: 'googleBackup', allowed: true };
    assert.equal((await call('POST', '/api/admin/users/permission', { headers: g, body: grant }, s.origin)).status, 403);
    assert.equal((await call('POST', '/api/admin/users/permission', { headers: boss, body: grant }, s.origin)).status, 200);
    assert.equal((await call('GET', '/api/auth/me', { headers: g }, s.origin)).json.googleBackup, true);
    const users = (await call('GET', '/api/admin/users', { headers: boss }, s.origin)).json.users;
    assert.equal(users.find(u => u.user === 'g@example.com').googleBackup, true);
  } finally {
    s.srv.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('حذف الحساب: من التطبيق ومن صفحة الويب، ويمحو البيانات والملفات', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-delete-'));
  const s = await start({ dataDir: dir, adminUser: 'boss@example.com' });
  const userDir = (user) => path.join(dir, 'users', userKey(user));
  try {
    const page = await fetch(s.origin + '/delete-account');
    assert.equal(page.status, 200);
    assert.match(await page.text(), /حذف حساب/);

    // التطبيق: كلمة السر + الجهاز، ولو لم يوافق المشرف بعد
    await signUp('app@example.com', 'Pass123!', s.origin);
    const noDevice = basic('app@example.com', 'Pass123!');
    assert.equal((await call('POST', '/api/account/delete', { headers: noDevice }, s.origin)).status, 401);
    const inApp = await call('POST', '/api/account/delete', { headers: basic('app@example.com', 'Pass123!', devices['app@example.com']) }, s.origin);
    assert.equal(inApp.status, 200);
    assert.equal(await s.accounts.exists('app@example.com'), false);

    // الويب: كلمة السر ← رمز بالبريد ← الحذف. البيانات والملفات تذهب معه.
    await signUp('web@example.com', 'Pass123!', s.origin);
    await s.accounts.setApproved('web@example.com', true);
    const full = basic('web@example.com', 'Pass123!', devices['web@example.com']);
    await call('PUT', '/api/state', { headers: full, body: { state: { a: 1 }, baseUpdatedAt: 0 } }, s.origin);
    await fetch(`${s.origin}/api/files/ijaza/f1`, { method: 'PUT', headers: { ...full, 'Content-Type': 'application/pdf' }, body: Buffer.from('%PDF-1') });
    await fs.access(path.join(userDir('web@example.com'), 'state.json'));
    const web = basic('web@example.com', 'Pass123!');
    assert.equal((await call('POST', '/api/account/delete/request', { headers: basic('web@example.com', 'wrong-pass') }, s.origin)).status, 401);
    assert.equal((await call('POST', '/api/account/delete/request', { headers: web }, s.origin)).status, 202);
    const otp = outbox.get('web@example.com');
    const wrong = String((Number(otp) + 1) % 1e6).padStart(6, '0');
    assert.equal((await call('POST', '/api/account/delete/confirm', { headers: web, body: { otp: wrong } }, s.origin)).status, 400);
    const done = await call('POST', '/api/account/delete/confirm', { headers: web, body: { otp } }, s.origin);
    assert.equal(done.status, 200);
    await assert.rejects(fs.access(userDir('web@example.com')));
    assert.equal((await call('POST', '/api/auth/login', { headers: web }, s.origin)).status, 401);

    // حساب المشرف لا يُحذف
    await signUp('boss@example.com', 'Pass123!', s.origin);
    const boss = basic('boss@example.com', 'Pass123!', devices['boss@example.com']);
    assert.equal((await call('POST', '/api/account/delete', { headers: boss }, s.origin)).status, 400);
    assert.equal((await call('POST', '/api/account/delete/request', { headers: boss }, s.origin)).status, 400);
    assert.equal(await s.accounts.exists('boss@example.com'), true);
  } finally {
    s.srv.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('جلسة الموقع: مفتاح بدل كلمة السر، ولا يصلح لما يتطلّب الكلمة نفسها', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-sync-session-'));
  const s = await start({ dataDir: dir, maxUsers: 5 });
  try {
    const user = 'session@example.com';
    await signUp(user, 'Secret12!', s.origin);
    await s.accounts.setApproved(user, true);
    const device = devices[user];
    const password = basic(user, 'Secret12!', device);

    // إنشاء الجلسة يتطلّب كلمة السر ومفتاح الجهاز معاً
    assert.equal((await call('POST', '/api/auth/session', { headers: basic(user, 'Secret12!') }, s.origin)).status, 401);
    assert.equal((await call('POST', '/api/auth/session', { headers: basic(user, 'wrong-pass', device) }, s.origin)).status, 401);
    const created = await call('POST', '/api/auth/session', { headers: password }, s.origin);
    assert.equal(created.status, 201);
    const { token } = created.json;
    assert.ok(token.startsWith('ses.'));
    const session = basic(user, token, device);

    // يفتح البيانات، ولا يفتحها بلا مفتاح الجهاز، ولا لحساب آخر
    assert.equal((await call('GET', '/api/state', { headers: session }, s.origin)).status, 200);
    assert.equal((await call('GET', '/api/auth/me', { headers: session }, s.origin)).status, 200);
    assert.equal((await call('GET', '/api/state', { headers: basic(user, token) }, s.origin)).status, 401);
    await signUp('other@example.com', 'Secret12!', s.origin);
    assert.equal((await call('GET', '/api/state', { headers: basic('other@example.com', token, devices['other@example.com']) }, s.origin)).status, 401);

    // لا يدخل ولا يولّد جلسة ولا يحذف الحساب؛ وكلمة السر تبقى صالحة
    assert.equal((await call('POST', '/api/auth/login', { headers: session }, s.origin)).status, 401);
    assert.equal((await call('POST', '/api/auth/session', { headers: session }, s.origin)).status, 401);
    assert.equal((await call('POST', '/api/account/delete', { headers: session }, s.origin)).status, 401);
    assert.equal(await s.accounts.exists(user), true);
    assert.equal((await call('GET', '/api/state', { headers: password }, s.origin)).status, 200);

    // بصمته وحدها على الخادم
    const saved = await fs.readFile(path.join(dir, 'users', userKey(user), 'sessions.json'), 'utf8');
    assert.ok(!saved.includes(token.slice(4)));

    // تسجيل الخروج يبطله
    assert.equal((await call('DELETE', '/api/auth/session', { headers: session }, s.origin)).status, 200);
    assert.equal((await call('GET', '/api/state', { headers: session }, s.origin)).status, 401);

    // انتهاء العمر يبطله
    const old = (await call('POST', '/api/auth/session', { headers: password }, s.origin)).json.token;
    const file = path.join(dir, 'users', userKey(user), 'sessions.json');
    const record = JSON.parse(await fs.readFile(file, 'utf8'));
    record.list.forEach((x) => { x.createdAt = Date.now() - 91 * 24 * 60 * 60 * 1000; });
    await fs.writeFile(file, JSON.stringify(record));
    assert.equal((await call('GET', '/api/state', { headers: basic(user, old, device) }, s.origin)).status, 401);

    // تغيير كلمة السر يبطل كل الجلسات
    const beforeReset = (await call('POST', '/api/auth/session', { headers: password }, s.origin)).json.token;
    await call('POST', '/api/auth/reset/request', { body: { user } }, s.origin);
    const reset = await call('POST', '/api/auth/reset/confirm', { body: { user, otp: outbox.get(user), code: 'NewSecret1!' } }, s.origin);
    assert.equal(reset.status, 200);
    assert.equal((await call('GET', '/api/state', { headers: basic(user, beforeReset, reset.json.device) }, s.origin)).status, 401);

    // الحذف بكلمة السر ما زال يعمل
    assert.equal((await call('POST', '/api/account/delete', { headers: basic(user, 'NewSecret1!', reset.json.device) }, s.origin)).status, 200);
  } finally {
    s.srv.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('سجلّ الأخطاء: يُستقبل بلا حساب، يُنظَّف، ويقرؤه المالك وحده', async () => {
  const sent = await call('POST', '/api/errors', { body: {
    installId: 'inst-1', version: '1.39', platform: 'android', model: 'samsung SM-N960F', os: 'Android 10',
    entries: [{ kind: 'sync', message: 'failed for a@b.com with ses.abc123', at: Date.now() }],
  } });
  assert.equal(sent.status, 200);
  assert.equal(sent.json.stored, 1);
  assert.equal((await call('POST', '/api/errors', { body: { entries: [] } })).status, 400);

  // غير المالك لا يقرأ
  const denied = await call('GET', '/api/admin/errors', { headers: basic('third@example.com', 'Pass123!', devices['third@example.com']) });
  assert.equal(denied.status, 403);

  const owner = basic('owner', '12345');
  const read = await call('GET', '/api/admin/errors?days=1', { headers: owner });
  assert.equal(read.status, 200);
  assert.equal(read.json.enabled, true);
  const row = read.json.entries.find((e) => e.installId === 'inst-1');
  assert.equal(row.message, 'failed for <email> with <token>');
  assert.equal(row.version, '1.39');
  assert.equal(row.model, 'samsung SM-N960F');
  assert.equal(row.os, 'Android 10');

  // الإيقاف: يُقبل الطلب ولا يُحفظ شيء
  assert.equal((await call('POST', '/api/admin/errors/config', { headers: owner, body: { enabled: false } })).status, 200);
  const off = await call('POST', '/api/errors', { body: { entries: [{ message: 'x' }] } });
  assert.equal(off.json.stored, 0);
  await call('POST', '/api/admin/errors/config', { headers: owner, body: { enabled: true } });

  const named = await call('POST', '/api/admin/errors/device', { headers: owner, body: { installId: 'inst-1', name: ' هاتفي ' } });
  assert.equal(named.json.names['inst-1'], 'هاتفي');
  assert.equal((await call('GET', '/api/admin/errors', { headers: owner })).json.names['inst-1'], 'هاتفي');
  assert.equal((await call('POST', '/api/admin/errors/device', { headers: basic('third@example.com', 'Pass123!', devices['third@example.com']), body: { installId: 'x', name: 'y' } })).status, 403);

  assert.equal((await call('DELETE', '/api/admin/errors', { headers: owner })).status, 200);
  assert.equal((await call('GET', '/api/admin/errors', { headers: owner })).json.entries.length, 0);
});

test('سجلّ الأمان: يسجّل المرفوض والحسّاس، لا الاستعمال العادي، ولا يقرؤه إلا المالك', async () => {
  const owner = basic('owner', '12345');
  const before = (await call('GET', '/api/admin/security?days=1', { headers: owner })).json.total;
  await call('GET', '/api/state', { headers: basic('third@example.com', 'wrong-pass', devices['third@example.com']) });   // كلمة سر خاطئة
  await call('GET', '/api/admin/users', { headers: basic('third@example.com', 'Pass123!', devices['third@example.com']) });  // ليس المالك
  await fetch(base + '/api/wp-admin');                                                                                   // تجسّس
  await call('GET', '/api/state', { headers: owner });                                                                   // استعمال عادي
  await new Promise((r) => setTimeout(r, 100));
  const res = await call('GET', '/api/admin/security?days=1', { headers: owner });
  assert.equal(res.status, 200);
  const fresh = res.json.entries.slice(0, res.json.total - before);
  const types = fresh.map((e) => e.type).sort();
  assert.deepEqual(types, ['admin_denied', 'auth_failed', 'probe']);
  const failed = fresh.find((e) => e.type === 'auth_failed');
  assert.equal(failed.user, 'third@example.com');
  assert.equal(failed.verified, false);
  assert.ok(!JSON.stringify(fresh).includes('wrong-pass'));
  const denied = fresh.find((e) => e.type === 'admin_denied');
  assert.equal(denied.level, 'alert');
  assert.equal(denied.verified, true);
  assert.equal((await call('GET', '/api/admin/security', { headers: basic('third@example.com', 'Pass123!', devices['third@example.com']) })).status, 403);
});

test('ترويسات الأمان على كل ردّ', async () => {
  const res = await fetch(base + '/api/health');
  assert.match(res.headers.get('strict-transport-security'), /max-age=31536000/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.match(res.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal(res.headers.get('x-powered-by'), null);
});
