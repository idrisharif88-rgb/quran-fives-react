import { noticeMail } from './mailTemplates.js';

// ─── تنبيه المالك بالبريد حين تتكرّر المحاولات في سجلّ الأمان (securityLog.js) ───
// السجلّ يحفظ ما جرى، لكن المالك لا يراه إلا إن فتحه. هنا يُعدّ كل نوع في نافذة 15 دقيقة،
// ومن بلغ حدّه أُرسل عنه بريد واحد. العدّ في الذاكرة: خادم واحد، وإعادة التشغيل تصفّره بلا ضرر.

const WINDOW_MS = 15 * 60 * 1000;
const QUIET_MS = 6 * 60 * 60 * 1000;   // بعد تنبيه: لا يُعاد النوع نفسه قبل 6 ساعات
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_PER_DAY = 5;                 // رصيد البريد لرموز المستخدمين أوّلاً
const MAX_KEPT = 500;

export const RULES = {
  // verified: كلمة السر صحيحة وينقص رمز الجهاز، فليس تخميناً
  guessing: { match: (e) => e.type === 'auth_failed' && Boolean(e.user) && !e.verified, max: 15, title: 'محاولات تخمين كلمة السر' },
  blocked: { match: (e) => e.type === 'rate_limited', max: 5, title: 'الخادم يحظر محاولات متكرّرة' },
  admin: { match: (e) => e.type === 'admin_denied', max: 1, title: 'محاولة دخول صفحات المالك' },
  probing: { match: (e) => e.type === 'probe', max: 30, title: 'تجسّس على الخادم' },
};

// أكثر القيم تكراراً: «قيمة (العدد)»
function top(events, field, n = 3) {
  const counts = new Map();
  for (const e of events) if (e[field]) counts.set(e[field], (counts.get(e[field]) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, n).map(([v, c]) => `${v} (${c})`).join('، ');
}

export function alertMail(rule, events) {
  const users = top(events, 'user');
  const ips = top(events, 'ip');
  return noticeMail({
    title: `تنبيه أمان: ${RULES[rule].title}`,
    lines: [
      `العدد: ${events.length} خلال آخر 15 دقيقة.`,
      ...(users ? [`الحساب المكتوب في الطلب: ${users}`] : []),
      ...(ips ? [`العنوان: ${ips}`] : []),
      ...(rule === 'guessing' ? ['قد يكون صاحب الحساب نسي كلمة سرّه، أو جهازاً قديماً يعيد المحاولة.'] : []),
      'التفاصيل في التطبيق: المزيد ← الإعدادات ← سجل الأمان.',
      'لن يصلك تنبيه آخر من هذا النوع قبل 6 ساعات.',
    ],
  });
}

/** to: بريد المالك. فارغ أو اسم بلا بريد ← لا تنبيهات. */
export function createSecurityAlerts({ sendMail, to, now = Date.now, log = console.error }) {
  const recent = Object.fromEntries(Object.keys(RULES).map((r) => [r, []]));
  const quietUntil = {};
  let sent = [];

  /** يُستدعى مع كل حدث يُسجَّل. يعيد اسم القاعدة التي أُرسل عنها بريد، أو null */
  return async function note(event) {
    if (!to || !sendMail) return null;
    const t = now();
    for (const [name, rule] of Object.entries(RULES)) {
      if (!rule.match(event)) continue;
      const events = recent[name].filter((e) => t - e.at < WINDOW_MS).slice(-MAX_KEPT);
      events.push(event);
      recent[name] = events;
      sent = sent.filter((at) => t - at < DAY_MS);
      if (events.length < rule.max || (quietUntil[name] ?? 0) > t || sent.length >= MAX_PER_DAY) return null;
      // قبل الإرسال لا بعده: حدثان متزامنان لا يرسلان بريدين
      quietUntil[name] = t + QUIET_MS;
      sent.push(t);
      try {
        await sendMail({ to, ...alertMail(name, events) });
        return name;
      } catch (e) {
        quietUntil[name] = t + WINDOW_MS;   // تعذّر الإرسال: يُعاد بعد ربع ساعة لا بعد 6 ساعات
        log('تعذّر إرسال تنبيه الأمان:', e.message);
        return null;
      }
    }
    return null;
  };
}
