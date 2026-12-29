import { useEffect } from 'react';
import { loadStoredState } from '../utils/persistence';
import { canAlert, createAlertChannel, hasAlertSound, setAlerts } from '../utils/phoneAlerts';
import { normalizePrayer, prayerSchedule, PRAYER_KEY } from '../utils/prayerAlerts';
import { PRAYER_EVENT } from './usePrayerSettings';

/** يجدول تنبيهات أسبوعين على الهاتف: عند الفتح، والعودة إلى التطبيق، وتغيير الإعداد. بلا إذن تُلغى كلّها. */
export default function usePrayerAlerts(enabled) {
  useEffect(() => {
    if (!canAlert()) return undefined;
    if (!enabled) { setAlerts('prayer', []); return undefined; }
    const run = () => {
      const { channels, alerts } = prayerSchedule(normalizePrayer(loadStoredState(PRAYER_KEY)), Date.now(), hasAlertSound);
      channels.forEach(createAlertChannel);
      setAlerts('prayer', alerts);
    };
    let day = new Date().toDateString();
    const back = () => {   // التطبيق قد يبقى مفتوحاً أياماً
      const today = new Date().toDateString();
      if (document.visibilityState === 'visible' && today !== day) { day = today; run(); }
    };
    run();
    window.addEventListener(PRAYER_EVENT, run);
    document.addEventListener('visibilitychange', back);
    return () => { window.removeEventListener(PRAYER_EVENT, run); document.removeEventListener('visibilitychange', back); };
  }, [enabled]);
}
