import { loadStoredState } from './persistence';
import { NUH_KEY, NUH_TIMES_KEY, normalizeNuh, normalizeTimes, nuhAlerts } from './nuh';
import { setAlerts } from './phoneAlerts';

/**
 * يجدول تنبيهات سورة نوح حين يتغيّر ما تُبنى عليه وحده: السجلّ، أو الوقتان، أو اليوم.
 * إشارة الحفظ تأتي مع كل نقرة في العدّاد، وإعادة ستّين منبّهاً توقف الشاشة لحظة (المالك، 2026-12-29).
 */
export function createNuhScheduler() {
  let last = null;
  return (now = new Date()) => {
    const store = normalizeNuh(loadStoredState(NUH_KEY));
    const times = normalizeTimes(loadStoredState(NUH_TIMES_KEY));
    const key = JSON.stringify([store, times, now.toDateString()]);
    if (key === last) return;
    last = key;
    setAlerts('nuh', nuhAlerts(store, times, now));
  };
}
