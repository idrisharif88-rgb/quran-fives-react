import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { migrateLegacyOwner, validateEmail } from './accounts.js';
import { createMailer } from './mailer.js';
import { createBackupWatch } from './backup/backupWatch.js';
import { loadDataKey, createDataCrypto, verifyDataKey } from './dataCrypto.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 3001;
// داخل الخادم فقط: الزوار يصلون عبر nginx (HTTPS). على 0.0.0.0 كان المنفذ مفتوحاً للإنترنت بلا تشفير
// ويتخطّى nginx و Cloudflare. HOST=0.0.0.0 لمن يحتاجه عمداً.
const HOST = process.env.HOST || '127.0.0.1';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
// سقف عدد الحسابات — يُرفع بتغيير المتغيّر وإعادة التشغيل، بلا إصدار جديد للتطبيق
const MAX_USERS = Number(process.env.MAX_USERS) || 100;
// أكبر ملف إجازة يُقبل (ميغابايت). nginx يحتاج client_max_body_size أكبر منه.
const MAX_FILE_MB = Number(process.env.MAX_FILE_MB) || 50;
// مساحة كل حساب لملفاته كلها (الإجازات والتسجيلات)، ميغابايت
const MAX_USER_MB = Number(process.env.MAX_USER_MB) || 200;

// رموز التأكيد والاسترجاع تُرسل بالبريد عبر Resend. MAIL_FROM عنوان على نطاق موثّق هناك.
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const MAIL_FROM = process.env.MAIL_FROM || '';
if (!RESEND_API_KEY || !MAIL_FROM) {
  console.warn('تنبيه: RESEND_API_KEY أو MAIL_FROM غير مضبوط — رموز التأكيد تُطبع في السجلّ ولا تُرسل.');
}
// المرسِل: «اسم <بريد@نطاق>» أو بريد مجرّد. بلا القوسين يرفض Resend كل رسالة (422)
// فلا يدخل أحد — نوقف التشغيل برسالة واضحة بدل فشل صامت عند أوّل دخول.
if (MAIL_FROM && !/^([^<>]*<[^<>\s@]+@[^<>\s@]+>|[^<>\s@]+@[^<>\s@]+)$/.test(MAIL_FROM.trim())) {
  console.error(`MAIL_FROM غير صالح: «${MAIL_FROM}» — الصيغة: خماسيات <no-reply@example.com>`);
  process.exit(1);
}
const sendMail = createMailer({ apiKey: MAIL_FROM && RESEND_API_KEY, from: MAIL_FROM });

// مفتاح تشفير ملفّات الحسابات (dataCrypto.js): DATA_KEY أو ملفّ DATA_KEY_FILE خارج مجلّد البيانات.
// احفظه في مكان آمن غير النسخة الاحتياطية: بلا المفتاح لا تُقرأ البيانات أبداً.
let DATA_KEY;
try {
  DATA_KEY = loadDataKey();
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
if (!DATA_KEY) console.warn('تنبيه: لا DATA_KEY ولا DATA_KEY_FILE — ملفّات الحسابات تُكتب بلا تشفير.');
try {
  await verifyDataKey(path.join(DATA_DIR, 'users'), createDataCrypto(DATA_KEY));
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

// بيانات المالك القديمة (KHITMA_USER/KHITMA_CODE) تُستعمل لنقل بياناته إلى حسابه
// مرّة واحدة فقط؛ بعدها لا حاجة إليها. OWNER_EMAIL يجعل حسابه بريدياً كغيره
// (يدخل به وبكلمة سرّه القديمة KHITMA_CODE)، و OWNER_NAME اسم الترحيب.
// والمالك هو المشرف: يوافق على الحسابات الجديدة قبل أن تزامن.
const OWNER_EMAIL = (process.env.OWNER_EMAIL || '').trim();
if (OWNER_EMAIL && validateEmail(OWNER_EMAIL)) {
  console.error('OWNER_EMAIL ليس بريداً صالحاً — صحّحه ثم أعد التشغيل.');
  process.exit(1);
}
const owner = OWNER_EMAIL || process.env.KHITMA_USER || '';
if (!owner) console.warn('تنبيه: لا OWNER_EMAIL ولا KHITMA_USER — لا مشرف يوافق على الحسابات الجديدة.');

// مفتاح Gemini للمساعد (agentRoutes.js): GEMINI_API_KEY أو ملفّ GEMINI_API_KEY_FILE. بدونه المساعد متوقّف وحده.
let GEMINI_KEY = (process.env.GEMINI_API_KEY || '').trim();
if (!GEMINI_KEY && process.env.GEMINI_API_KEY_FILE) {
  try { GEMINI_KEY = fs.readFileSync(process.env.GEMINI_API_KEY_FILE, 'utf8').trim(); } catch (e) { console.error('GEMINI_API_KEY_FILE:', e.message); }
}
if (!GEMINI_KEY) console.warn('تنبيه: لا GEMINI_API_KEY — «المساعد» متوقّف.');

// مفتاح Gemini للكتب المصوّرة (مشروع «Library books» في AI Studio، تكلفته وحدها): GEMINI_BOOKS_KEY_FILE
// أو /etc/quran-sync/gemini-books.key. بدونه يُضاف Word والنصّ وPDF بنصّ، ويُرفض المصوّر.
let BOOKS_KEY = '';
try { BOOKS_KEY = fs.readFileSync(process.env.GEMINI_BOOKS_KEY_FILE || '/etc/quran-sync/gemini-books.key', 'utf8').trim(); } catch { /* لا مفتاح */ }
if (!BOOKS_KEY) console.warn('تنبيه: لا مفتاح Gemini للكتب — PDF المصوّر لا يُحوَّل.');

const { app, store, accounts } = createApp({ dataDir: DATA_DIR, maxUsers: MAX_USERS, sendMail, adminUser: owner, maxFileBytes: MAX_FILE_MB * 1024 * 1024, maxUserBytes: MAX_USER_MB * 1024 * 1024, libraryFile: process.env.LIBRARY_DB || undefined, dataKey: DATA_KEY, geminiKey: GEMINI_KEY, booksKey: BOOKS_KEY, reviewUsers: (process.env.REVIEW_EMAILS || '').split(',').map((s) => s.trim()).filter(Boolean) });

const migrated = await migrateLegacyOwner({
  store,
  accounts,
  dataDir: DATA_DIR,
  user: owner,
  code: process.env.KHITMA_CODE,
  name: process.env.OWNER_NAME || process.env.KHITMA_USER,
});
if (migrated) console.log(`نُقلت بيانات المالك إلى حسابه: ${owner}`);

// يراسل المالك إن فشلت النسخة الاحتياطية أو توقّفت (backup/backupWatch.js)
if (OWNER_EMAIL) createBackupWatch({ dataDir: DATA_DIR, sendMail, to: OWNER_EMAIL }).start();

app.listen(PORT, HOST, () => {
  console.log(`خادم المزامنة يعمل على المنفذ ${PORT} — الحدّ الأقصى ${MAX_USERS} مستخدم`);
});
