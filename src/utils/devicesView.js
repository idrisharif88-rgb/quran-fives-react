import { uaDevice } from './securityLogView';

// عرض «أجهزتي»: اسم الجهاز من User-Agent. أجهزة ما قبل هذه الميزة بلا نوع حتى تُستعمل ثانيةً.
export const deviceLabel = (d) => uaDevice(d.ua) || 'جهاز غير معروف النوع';

const day = (ts) => new Date(ts).toLocaleDateString('ar', { day: 'numeric', month: 'long', year: 'numeric' });

/** «اليوم»، «أمس»، أو التاريخ. الخادم يكتب آخر استعمال مرّة في اليوم، فلا معنى للساعة */
export function lastUsed(d, now = Date.now()) {
  if (d.current) return 'يُستعمل الآن';
  if (!d.usedAt) return 'آخر استعمال غير معروف';
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  if (d.usedAt >= midnight) return 'استُعمل اليوم';
  if (d.usedAt >= new Date(midnight).setDate(new Date(midnight).getDate() - 1)) return 'استُعمل أمس';
  return `آخر استعمال: ${day(d.usedAt)}`;
}

export const addedOn = (d) => `أُضيف: ${day(d.createdAt)}`;
