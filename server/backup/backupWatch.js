import { noticeMail } from '../mailTemplates.js';
import { readStatus } from './backupStatus.js';

// يراقب نتيجة النسخ اليومي من داخل الخادم (له البريد، وcron بلا بريد). يكشف أيضاً ما لا
// يقوله السكربت عن نفسه: أنّه لم يعمل أصلاً.
const HOUR_MS = 60 * 60 * 1000;
const LATE_MS = 36 * HOUR_MS;   // النسخ يومي: 36 ساعة بلا نجاح تعني يوماً فات
const REPEAT_MS = 24 * HOUR_MS;

/** المشكلة بكلمات المالك، أو null */
export function backupProblem(status, now, watchingSince) {
  if (!status?.at) return now - watchingSince >= LATE_MS ? 'لا خبر عن أي نسخة احتياطية: لعلّ المهمّة اليومية لا تعمل.' : null;
  if (status.ok === false) return `${status.error || 'فشلت النسخة الاحتياطية'}.`;
  if (now - status.at >= LATE_MS) return `آخر نسخة ناجحة قبل ${Math.floor((now - status.at) / HOUR_MS)} ساعة: المهمّة اليومية توقّفت.`;
  return null;
}

export function createBackupWatch({ dataDir, sendMail, to, now = Date.now, log = console.error }) {
  const since = now();
  let mailedAt = -Infinity;

  /** يعيد المشكلة إن أُرسل عنها بريد */
  async function check() {
    const problem = backupProblem(await readStatus(dataDir), now(), since);
    if (!problem) { mailedAt = -Infinity; return null; }   // صلحت: عطل جديد يُخبَر به فوراً
    if (!to || now() - mailedAt < REPEAT_MS) return null;
    try {
      await sendMail({ to, ...noticeMail({
        title: 'النسخة الاحتياطية تحتاج انتباهك',
        lines: [problem, 'بيانات المستخدمين على الخادم لم تُمسّ. راجع مهمّة النسخ قريباً.', 'التفاصيل على الخادم: /var/log/quran-sync-backup.log'],
      }) });
      mailedAt = now();
      return problem;
    } catch (e) {
      log('تعذّر إرسال تنبيه النسخ:', e.message);
      return null;
    }
  }

  function start() {
    const timer = setInterval(() => { check().catch((e) => log(e.message)); }, HOUR_MS);
    timer.unref();
    return () => clearInterval(timer);
  }

  return { check, start };
}
