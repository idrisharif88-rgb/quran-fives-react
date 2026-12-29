import express from 'express';
import cors from 'cors';
import { createStore, normalizeUser, userKey } from './store.js';
import { createAccounts, validateEmail } from './accounts.js';
import { createLimiter } from './rateLimit.js';
import { clientIp } from './clientIp.js';
import { createDataCrypto } from './dataCrypto.js';
import { applyPatch, hashState, validOps } from './statePatch.js';
import { createOtps } from './otp.js';
import { createDevices } from './devices.js';
import { createSessions } from './sessions.js';
import { securityHeaders } from './securityHeaders.js';
import { registerAuthRoutes } from './authRoutes.js';
import { registerDeviceRoutes } from './deviceRoutes.js';
import { registerAdminRoutes } from './adminRoutes.js';
import { registerFileRoutes } from './fileRoutes.js';
import { registerAccountDeleteRoutes } from './accountDeleteRoutes.js';
import path from 'node:path';
import { registerLibraryRoutes } from './libraryRoutes.js';
import { registerLibraryImportRoutes } from './libraryImportRoutes.js';
import { registerLibraryVoiceRoutes } from './libraryVoiceRoutes.js';
import { MALAZIM_SECTIONS } from './library/build-malazim.js';
import { registerDocsRoutes } from './docsRoutes.js';
import { registerTafsirRoutes } from './tafsirRoutes.js';
import { registerAgentRoutes } from './agentRoutes.js';
import { registerErrorLogRoutes } from './errorLogRoutes.js';
import { createSecurityLog, registerSecurityRoutes } from './securityLog.js';
import { createSecurityAlerts } from './securityAlerts.js';

const DEFAULT_LIMITS = {
  ipMail: { windowMs: 60 * 60 * 1000, max: 10 },     // رسائل تأكيد/استرجاع لكل عنوان
  emailMail: { windowMs: 15 * 60 * 1000, max: 3 },   // رسائل إلى البريد الواحد
  ipFails: { windowMs: 15 * 60 * 1000, max: 20 },    // محاولات دخول فاشلة لكل عنوان
  userFails: { windowMs: 15 * 60 * 1000, max: 30 },  // محاولات فاشلة على الاسم الواحد
  librarySearch: { windowMs: 60 * 1000, max: 30 },  // بحث المكتبة لكل حساب في الدقيقة
};


// بيانات الدخول من الطلب. التطبيق الجديد يرسل Authorization: Basic (يحتمل الأسماء
// العربية)، والإصدارات القديمة ترسل ترويستَي X-Khitma-* — نقبل الاثنتين.
function readCreds(req) {
  const auth = req.get('Authorization') || '';
  if (auth.startsWith('Basic ')) {
    const decoded = Buffer.from(auth.slice(6), 'base64').toString('utf8');
    const sep = decoded.indexOf(':');
    if (sep > 0) return { user: decoded.slice(0, sep), code: decoded.slice(sep + 1) };
  }
  const user = req.get('X-Khitma-User');
  const code = req.get('X-Khitma-Code');
  return user && code ? { user, code } : null;
}

// adminUser: حساب المشرف (المالك) — يوافق على الحسابات الجديدة ولا يحتاج موافقة
export function createApp({ dataDir, maxUsers = 100, limits = {}, sendMail, otpOptions, adminUser = '', maxFileBytes = 50 * 1024 * 1024, maxUserBytes = 200 * 1024 * 1024, libraryFile, malazimFile, dataKey = null, geminiKey = '', booksKey = '', agentFetch, reviewUsers = [] }) {
  const adminName = normalizeUser(adminUser);
  // حساب مراجعة Google Play (REVIEW_EMAILS): يدخل بكلمة السر وحدها، بلا رمز البريد ولا مفتاح جهاز،
  // لأن المراجع لا يقرأ بريدنا. لا يكون المالك أبداً، ولا يغيّر شيئاً غير خطوة الرمز.
  const reviewers = new Set(reviewUsers.map(normalizeUser).filter((u) => u && u !== adminName));
  // dataKey (dataCrypto.js): ملفّات الحسابات والبيانات تُكتب مشفّرة
  const dataCrypto = createDataCrypto(dataKey);
  const store = createStore(dataDir, 'users', dataCrypto);
  const accounts = createAccounts(store, { maxUsers });
  const pending = createStore(dataDir, 'pending', dataCrypto);
  const otps = createOtps(pending, otpOptions);
  const devices = createDevices(store);
  const sessions = createSessions(store);
  const cfg = { ...DEFAULT_LIMITS, ...limits };
  const ipFails = createLimiter(cfg.ipFails);
  const userFails = createLimiter(cfg.userFails);

  const app = express();
  app.set('trust proxy', 'loopback');
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(cors());
  // سجلّ الأمان: يراقب كل طلب ويكتب المرفوض والحسّاس بعد انتهاء الردّ (securityLog.js).
  // قبل قارئ JSON، فتُسجَّل الحمولات التالفة التي يرفضها هو أيضاً.
  // المالك باسم بلا بريد: لا تنبيه (لا عنوان يُرسل إليه).
  const ownerEmail = adminName && validateEmail(adminName) === null ? adminName : '';
  const securityLog = createSecurityLog(dataDir, { onEvent: createSecurityAlerts({ sendMail, to: ownerEmail }) });
  app.use(securityLog.middleware(clientIp));
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  // بيانات الدخول. طلب بلا بيانات يُرفض دون احتسابه محاولة فاشلة: الإصدارات
  // القديمة ترسل /api/state بلا مستخدم، ولا يجوز أن تحظر عنوانها.
  const authenticate = (verify) => async (req, res, next) => {
    const creds = readCreds(req);
    if (!creds) return res.status(401).json({ error: 'يتطلّب تسجيل الدخول' });
    const ip = clientIp(req);
    const key = userKey(creds.user);
    if (ipFails.blocked(ip) || userFails.blocked(key)) {
      return res.status(429).json({ error: 'محاولات كثيرة — حاول لاحقاً' });
    }
    const verified = await verify(creds);
    if (!verified) {
      ipFails.hit(ip);
      userFails.hit(key);
      return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
    }
    req.userKey = verified.key;
    req.email = normalizeUser(creds.user);
    req.isAdmin = Boolean(adminName) && req.email === adminName;
    req.approved = verified.approved || req.isAdmin;
    req.credential = creds.code;
    // التحقّق بخطوتين لكل حساب بريدي. حساب المالك المنقول اسمٌ بلا بريد، فلا رمز
    // يُرسل إليه — يبقى بكلمة السر وحدها.
    req.needsDevice = validateEmail(creds.user) === null && !reviewers.has(req.email);
    next();
  };
  // كلمة السر نفسها: الدخول، إنشاء جلسة، حذف الحساب
  const checkPassword = authenticate(({ user, code }) => accounts.verify(user, code));
  // كلمة السر أو مفتاح جلسة الموقع: كل ما عدا ذلك. كلمة سر تبدأ ببادئة الجلسة تبقى صالحة.
  const checkCredential = authenticate(async ({ user, code }) => (
    await sessions.has(userKey(user), code) ? accounts.lookup(user) : accounts.verify(user, code)
  ));

  // البيانات تتطلّب بيانات الدخول ومفتاح جهاز موثوق معاً
  async function checkDevice(req, res, next) {
    if (req.needsDevice && !await devices.has(req.userKey, req.get('X-Device'), req.get('User-Agent'))) {
      return res.status(401).json({ error: 'جهاز غير موثوق — ادخل من جديد' });
    }
    next();
  }
  const signedIn = [checkCredential, checkDevice];
  const passwordAndDevice = [checkPassword, checkDevice];

  // الموقع يبدّل كلمة السر بمفتاح جلسة بعد الدخول، فلا تبقى الكلمة في المتصفح
  app.post('/api/auth/session', passwordAndDevice, async (req, res) => {
    res.status(201).json({ token: await sessions.issue(req.userKey) });
  });
  app.delete('/api/auth/session', signedIn, async (req, res) => {
    await sessions.revoke(req.userKey, req.credential);
    res.json({ ok: true });
  });

  // البيانات تتطلّب فوق ذلك موافقة المشرف على الحساب
  function checkApproved(req, res, next) {
    if (!req.approved) return res.status(403).json({ error: 'الحساب بانتظار موافقة المشرف' });
    next();
  }
  const requireAccount = [...signedIn, checkApproved];

  // حالة الحساب للتطبيق: هل وُوفق عليه، وهل هو المشرف
  app.get('/api/auth/me', signedIn, async (req, res) => {
    const permissions = await accounts.permissionsOf(req.email);
    res.json({
      name: await accounts.nameOf(req.email),
      approved: req.approved,
      admin: req.isAdmin,
      // المشرف له كل الصلاحيات
      hifzCustomStart: req.isAdmin || permissions.hifzCustomStart,
      googleBackup: req.isAdmin || permissions.googleBackup,
      hifzExtraPortion: req.isAdmin || permissions.hifzExtraPortion,
      sectionSwitch: req.isAdmin || permissions.sectionSwitch,
      library: req.isAdmin || permissions.library,
      qummi: req.isAdmin || permissions.qummi,
      virtues: req.isAdmin || permissions.virtues,
      agent: req.isAdmin || permissions.agent,
      libraryVoice: req.isAdmin || permissions.libraryVoice,
      docs: req.isAdmin || permissions.docs,
      docsOcr: req.isAdmin || permissions.docsOcr,
      notebook: req.isAdmin || permissions.notebook,
      fiqh: req.isAdmin || permissions.fiqh,
      nightPrayer: req.isAdmin || permissions.nightPrayer,
      nuh: req.isAdmin || permissions.nuh,
      malazim: req.isAdmin || permissions.malazim,
      prayerTimes: req.isAdmin || permissions.prayerTimes,
      privateBooks: req.isAdmin || permissions.privateBooks,
    });
  });

  registerDeviceRoutes(app, { devices, signedIn });
  registerAdminRoutes(app, { accounts, signedIn, adminName });
  registerErrorLogRoutes(app, { dataDir, signedIn, clientIp });
  registerSecurityRoutes(app, { log: securityLog, signedIn });

  // ─── التسجيل بالبريد، الدخول بخطوتين، واسترجاع كلمة السر ───
  const { mailOtp, fail } = registerAuthRoutes(app, {
    accounts,
    otps,
    devices,
    sessions,
    sendMail,
    ipMail: createLimiter(cfg.ipMail),
    emailMail: createLimiter(cfg.emailMail),
    clientIp,
    checkPassword,
  });

  // سجلّ بطابع زمني لكل مستخدم: الحالة (state) وسجلّ الختمات (list) بالعقد نفسه
  function versioned(route, file, field, isValid, empty) {
    app.get(route, requireAccount, async (req, res) => {
      const current = await store.read(req.userKey, file, empty);
      // ?since= طابع ما عند الجهاز: لا جديد، فلا تُنزَّل الحالة كلها (المزامنة الحيّة تسأل كل 15 ثانية)
      if (current.updatedAt && req.query.since === String(current.updatedAt)) {
        return res.json({ updatedAt: current.updatedAt, unchanged: true });
      }
      res.json(current);
    });

    app.put(route, requireAccount, async (req, res) => {
      const { baseUpdatedAt, writeId } = req.body || {};
      const value = req.body?.[field];
      if (!isValid(value) || typeof baseUpdatedAt !== 'number') {
        return res.status(400).json({ error: 'حمولة غير صالحة' });
      }
      const current = await store.read(req.userKey, file, empty);
      // إعادة إرسال لكتابة قبِلناها سلفاً (ضاع ردّها على شبكة بطيئة): نجاح مكرّر لا تعارض.
      // بدون هذا، إعادة المحاولة كانت تصطدم بـ409 من كتابتها هي نفسها وتُعطّل المزامنة.
      if (writeId && writeId === current.writeId) {
        return res.json({ ok: true, updatedAt: current.updatedAt });
      }
      // تزامن متفائل: الجهاز يرفع مستنداً إلى النسخة التي رآها آخر مرّة.
      // إن تغيّرت على الخادم منذ ذلك الحين فهذا تعارض حقيقي — نرفض الرفع
      // ونطلب من الجهاز السحب أوّلاً، بدل أن يكتب نسخته القديمة فوق الأحدث.
      if (baseUpdatedAt !== current.updatedAt) {
        return res.status(409).json({ error: 'تعارض: النسخة تغيّرت على الخادم', updatedAt: current.updatedAt });
      }
      // ساعة الخادم وحدها هي المرجع — لا نثق بساعات الأجهزة (اختلافها يكسر «آخر تعديل يفوز»)
      const updatedAt = Date.now();
      await store.write(req.userKey, file, { updatedAt, [field]: value, writeId });
      res.json({ ok: true, updatedAt });
    });
  }

  versioned('/api/state', 'state.json', 'state',
    v => typeof v === 'object' && v !== null, { updatedAt: 0, state: null });
  versioned('/api/khitma', 'khitma.json', 'list',
    v => Array.isArray(v), { updatedAt: 0, list: [] });

  // التغييرات وحدها (statePatch.js): الجهاز يرسل الفرق عن نسخة الخادم التي رآها، مع بصمتها
  // وبصمة الناتج. أي اختلاف يُردّ 412 فيرفع الجهاز الحالة كاملة بـ PUT — لا تنحرف النسخة بصمت.
  // نفس عقد PUT: baseUpdatedAt (409 إن تغيّرت) و writeId (الإعادة المكرّرة نجاح).
  app.patch('/api/state', requireAccount, async (req, res) => {
    const { baseUpdatedAt, writeId, ops, baseHash, resultHash } = req.body || {};
    if (typeof baseUpdatedAt !== 'number' || !validOps(ops) || typeof baseHash !== 'string' || typeof resultHash !== 'string') {
      return res.status(400).json({ error: 'حمولة غير صالحة' });
    }
    const current = await store.read(req.userKey, 'state.json', { updatedAt: 0, state: null });
    if (writeId && writeId === current.writeId) return res.json({ ok: true, updatedAt: current.updatedAt });
    if (baseUpdatedAt !== current.updatedAt) {
      return res.status(409).json({ error: 'تعارض: النسخة تغيّرت على الخادم', updatedAt: current.updatedAt });
    }
    if (!current.state || hashState(current.state) !== baseHash) {
      return res.status(412).json({ error: 'الأساس لا يطابق — ارفع الحالة كاملة', code: 'base-mismatch' });
    }
    const next = applyPatch(current.state, ops);
    if (typeof next !== 'object' || next === null || hashState(next) !== resultHash) {
      return res.status(412).json({ error: 'الناتج لا يطابق — ارفع الحالة كاملة', code: 'result-mismatch' });
    }
    const updatedAt = Date.now();
    await store.write(req.userKey, 'state.json', { updatedAt, state: next, writeId });
    res.json({ ok: true, updatedAt });
  });

  // «وثائقي» يُحسب في مساحة الحساب لغير المالك، وملفات الحساب تحسبه كذلك (docs يُسجَّل بعدها)
  let docs = null;
  const files = registerFileRoutes(app, { store, dataDir, requireAccount, maxFileBytes, maxUserBytes, extraUsed: (key) => docs?.usedBytes(key) ?? 0 });
  // المكتبة مغلقة إلا لمن فتحها له المشرف (والمشرف دائماً). 403 برمز خاص: ليس «بانتظار الموافقة»
  // req.seesPrivate: الكتب الخاصّة للمالك ولمن فتحها له (privateBooks)
  async function checkLibrary(req, res, next) {
    if (req.isAdmin) { req.seesPrivate = true; return next(); }
    const permissions = await accounts.permissionsOf(req.email);
    if (permissions.library) { req.seesPrivate = permissions.privateBooks; return next(); }
    res.status(403).json({ error: 'المكتبة غير مفعّلة لهذا الحساب', code: 'library-off' });
  }
  const library = registerLibraryRoutes(app, { requireAccount: [...requireAccount, checkLibrary], dataDir, libraryFile, searchLimit: cfg.librarySearch });
  // «استمع» في المكتبة: صوت Gemini بمفتاح الكتب (libraryVoiceRoutes.js)
  registerLibraryVoiceRoutes(app, { requireAccount: [...requireAccount, checkLibrary], accounts, dataDir, library, booksKey, fetchImpl: agentFetch });
  // «ملازم السيد حسين»: مسارات المكتبة نفسها بقاعدة وحدها وإذن وحده (malazim) — لا يفتح أحدهما الآخر.
  // المساعد يبحث في قاعدة المكتبة وحدها، فلا يصل إليها.
  async function checkMalazim(req, res, next) {
    if (req.isAdmin || (await accounts.permissionsOf(req.email)).malazim) { req.seesPrivate = true; return next(); }
    res.status(403).json({ error: 'الملازم غير مفعّلة لهذا الحساب', code: 'malazim-off' });
  }
  const malazim = { base: '/api/malazim', requireAccount: [...requireAccount, checkMalazim], dataDir };
  const malazimBooks = registerLibraryRoutes(app, { ...malazim, sections: MALAZIM_SECTIONS, libraryFile: malazimFile || path.join(dataDir, 'library', 'malazim', 'malazim.db'), searchLimit: cfg.librarySearch });
  registerLibraryVoiceRoutes(app, { ...malazim, accounts, library: malazimBooks, booksKey, fetchImpl: agentFetch });
  // «أضف كتاباً» من الهاتف — المالك وحده (libraryImportRoutes.js)
  registerLibraryImportRoutes(app, { requireAccount, dataDir, library, booksKey, maxFileBytes, fetchImpl: agentFetch });
  // «وثائقي» — المالك، ومن فتحه له (docs، والقراءة بـ Gemini docsOcr) (docsRoutes.js)
  docs = registerDocsRoutes(app, { requireAccount, accounts, store, dataDir, crypto: dataCrypto, booksKey, maxFileBytes, maxUserBytes, filesUsed: (key) => files.usedBytes(key), fetchImpl: agentFetch });
  // «المساعد»: لمن فتحه له المشرف، والمكتبة فيه لمن فُتحت له (agentRoutes.js)
  registerAgentRoutes(app, { requireAccount, accounts, store, dataDir, apiKey: geminiKey, openLibrary: library.open, docs, fetchImpl: agentFetch });
  // تفسير القمي لصفحة التفسير: لمن فتحه له المشرف (والمشرف دائماً)
  async function checkQummi(req, res, next) {
    if (req.isAdmin || (await accounts.permissionsOf(req.email)).qummi) return next();
    res.status(403).json({ error: 'تفسير القمي غير مفعّل لهذا الحساب', code: 'qummi-off' });
  }
  registerTafsirRoutes(app, { requireAccount: [...requireAccount, checkQummi] });

  // حذف الحساب: كل ما تحت مجلّد المستخدم (الحساب، الحالة، الختمات، الملفات، الأجهزة) ورموزه المعلّقة
  const deleteAccount = async (key) => {
    await store.removeAll(key);
    await pending.removeAll(key);
  };
  registerAccountDeleteRoutes(app, { accounts, otps, passwordAndDevice, checkPassword, mailOtp, fail, deleteAccount });

  return { app, store, accounts };
}
