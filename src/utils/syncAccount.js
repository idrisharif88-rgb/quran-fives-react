// حساب المستخدم على هذا الجهاز: بريد + كلمة سر، يفتحان المزامنة وسجلّ الختمات معاً.
// name اسم العرض الذي يُرحَّب به المستخدم (اختياري — الحسابات الأقدم بلا اسم).
// device مفتاح الجهاز الموثوق: يمنحه الخادم بعد تأكيد رمز البريد (التحقّق بخطوتين)
// ويُرسل مع كل طلب. الحسابات الأقدم (اسم بلا بريد) لا مفتاح لها.
// المفتاح يحمل اسم «khitma» القديم عمداً: من كان داخلاً إلى سجلّ الختمات قبل
// التحديث يبقى داخلاً بعده بلا إعادة إدخال.
const ACCOUNT_KEY = 'quran-fives-khitma-creds-v1';

export function readAccount() {
  try {
    const saved = JSON.parse(localStorage.getItem(ACCOUNT_KEY));
    if (!saved?.user || !saved?.code) return null;
    return {
      user: saved.user,
      code: saved.code,
      ...(saved.device ? { device: saved.device } : {}),
      ...(saved.name ? { name: saved.name } : {}),
    };
  } catch {
    return null;
  }
}

export function saveAccount(creds) {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(creds));
  } catch {
    // تجاهل فشل التخزين
  }
}

export function clearAccount() {
  try {
    localStorage.removeItem(ACCOUNT_KEY);
  } catch {
    // تجاهل فشل التخزين
  }
}

// آخر حالة عرفها الخادم لهذا الحساب: { approved, admin, hifzCustomStart, googleBackup, hifzExtraPortion, sectionSwitch, library, qummi, virtues, agent, libraryVoice }. تُحفظ محلياً لأن التطبيق
// يعمل بلا شبكة — المالك يرى ما يخصّه («فقهيات») حتى وهو غير متّصل.
const STATUS_KEY = 'quran-fives-account-status-v1';

export function readAccountStatus() {
  try {
    const saved = JSON.parse(localStorage.getItem(STATUS_KEY));
    if (!saved || saved.user !== readAccount()?.user) return null;
    return { approved: Boolean(saved.approved), admin: Boolean(saved.admin), hifzCustomStart: Boolean(saved.hifzCustomStart), googleBackup: Boolean(saved.googleBackup), hifzExtraPortion: Boolean(saved.hifzExtraPortion), sectionSwitch: Boolean(saved.sectionSwitch), library: Boolean(saved.library), qummi: Boolean(saved.qummi), virtues: Boolean(saved.virtues), agent: Boolean(saved.agent), libraryVoice: Boolean(saved.libraryVoice), docs: Boolean(saved.docs), docsOcr: Boolean(saved.docsOcr), notebook: Boolean(saved.notebook), fiqh: Boolean(saved.fiqh), nightPrayer: Boolean(saved.nightPrayer), nuh: Boolean(saved.nuh), malazim: Boolean(saved.malazim), prayerTimes: Boolean(saved.prayerTimes), privateBooks: Boolean(saved.privateBooks) };
  } catch {
    return null;
  }
}

export function saveAccountStatus(status) {
  try {
    if (!status) localStorage.removeItem(STATUS_KEY);
    else {
      localStorage.setItem(STATUS_KEY, JSON.stringify({
        user: readAccount()?.user,
        approved: status.approved,
        admin: status.admin,
        hifzCustomStart: status.hifzCustomStart,
        googleBackup: status.googleBackup,
        hifzExtraPortion: status.hifzExtraPortion,
        sectionSwitch: status.sectionSwitch,
        library: status.library,
        qummi: status.qummi,
        virtues: status.virtues,
        agent: status.agent,
        libraryVoice: status.libraryVoice,
        docs: status.docs,
        docsOcr: status.docsOcr,
        notebook: status.notebook,
        fiqh: status.fiqh,
        nightPrayer: status.nightPrayer,
        nuh: status.nuh,
        malazim: status.malazim,
        prayerTimes: status.prayerTimes,
        privateBooks: status.privateBooks,
      }));
    }
  } catch {
    // تجاهل فشل التخزين
  }
}

// Authorization: Basic بترميز UTF-8 — ترويسات fetch لا تقبل الحروف العربية خاماً
export function authHeaders(creds) {
  if (!creds) return {};
  const bytes = new TextEncoder().encode(`${creds.user}:${creds.code}`);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return {
    Authorization: 'Basic ' + btoa(binary),
    ...(creds.device ? { 'X-Device': creds.device } : {}),
  };
}

// شروط الحساب الجديد — تطابق ما يفرضه الخادم (server/accounts.js).
// الحساب الجديد بريد إلكتروني؛ الدخول لا يُفحص، فالحسابات الأقدم (اسم لا بريد) تبقى صالحة.
export const MIN_CODE_LENGTH = 8;
export const PASSWORD_RULE = `كلمة السر ${MIN_CODE_LENGTH} أحرف على الأقل، فيها رقم ورمز مثل ! أو @`;
const EMAIL_RE = /^[^\s@:<>"'`]+@[^\s@:<>"'`]+\.[^\s@:<>"'`]+$/;

export function validateEmail(user) {
  return user.length <= 254 && EMAIL_RE.test(user) ? null : 'اكتب بريداً إلكترونياً صحيحاً';
}

export function validateName(name) {
  return name.length >= 2 && name.length <= 40 && !/[<>]/.test(name) ? null : 'اكتب اسمك (حرفان على الأقل)';
}

// كلمة السر الجديدة فقط (تسجيل، استرجاع)؛ الدخول لا يفحصها فتبقى الكلمات القديمة صالحة.
export function validateCode(code) {
  return code.length >= MIN_CODE_LENGTH && /\p{Nd}/u.test(code) && /[^\p{L}\p{N}]/u.test(code)
    ? null : PASSWORD_RULE;
}

// أرقام لوحة المفاتيح العربية (٠-٩) والفارسية (۰-۹) إلى اللاتينية. الخادم يقارن كلمة
// السر حرفاً بحرف، فـ«١٢٣» على جهاز و«123» على آخر كلمتان مختلفتان عنده.
export const latinDigits = (text) => text.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) & 0xf));

// ─── البُرُد التي دُخل بها على هذا الجهاز ───
// تُعرض في نموذج الدخول ليُختار منها بضغطة. تبقى بعد تسجيل الخروج عمداً (بريد فقط،
// بلا كلمة سر)، وللمستخدم أن ينسى أيّاً منها.
const KNOWN_EMAILS_KEY = 'quran-fives-known-emails-v1';
const MAX_KNOWN_EMAILS = 5;

export function readKnownEmails() {
  try {
    const list = JSON.parse(localStorage.getItem(KNOWN_EMAILS_KEY));
    return Array.isArray(list) ? list.filter(e => typeof e === 'string') : [];
  } catch {
    return [];
  }
}

const writeKnownEmails = (list) => {
  try {
    localStorage.setItem(KNOWN_EMAILS_KEY, JSON.stringify(list));
  } catch {
    // تجاهل فشل التخزين
  }
  return list;
};

// الأحدث أوّلاً، بلا تكرار
export const rememberEmail = (email) => writeKnownEmails(
  [email, ...readKnownEmails().filter(e => e !== email)].slice(0, MAX_KNOWN_EMAILS),
);

export const forgetEmail = (email) => writeKnownEmails(readKnownEmails().filter(e => e !== email));

// ─── ترحيب الدخول ───
// يُعرض مرّة واحدة بعد كل دخول، لا عند كل فتح للتطبيق. العلامة في تخزين الجلسة
// لأن الدخول قد يتبعه إعادة تحميل (تنزيل نسخة السحابة) تقطع الترحيب قبل أن يُرى.
const WELCOME_KEY = 'quran-fives-welcome';

export function markWelcome(user) {
  try { sessionStorage.setItem(WELCOME_KEY, user); } catch { /* تجاهل */ }
}

export function welcomePendingFor(user) {
  try { return Boolean(user) && sessionStorage.getItem(WELCOME_KEY) === user; } catch { return false; }
}

export function clearWelcome() {
  try { sessionStorage.removeItem(WELCOME_KEY); } catch { /* تجاهل */ }
}
