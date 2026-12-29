import { LOCAL_SYNC_EVENT } from './persistence';

const raw = (key) => { try { return window.localStorage.getItem(key); } catch { return null; } };

/**
 * ينادي fn حين يتغيّر هذا التفضيل وحده: حُفظ هنا، أو وصل من جهاز آخر (applyLiveState).
 * إشارة الحفظ تأتي مع كل نقرة في العدّاد، فلا يُعاد معها جدولة تنبيه ولا رسم.
 * @returns دالّة الإيقاف
 */
export function onPreference(key, fn) {
  let last = raw(key);
  const check = () => {
    const now = raw(key);
    if (now === last) return;
    last = now;
    fn();
  };
  window.addEventListener(LOCAL_SYNC_EVENT, check);
  return () => window.removeEventListener(LOCAL_SYNC_EVENT, check);
}
