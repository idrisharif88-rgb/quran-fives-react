import { useCallback, useState } from 'react';
import { loadStoredState } from '../utils/persistence';
import { normalizePrayer, PRAYER_KEY } from '../utils/prayerAlerts';

export const PRAYER_EVENT = 'quran-fives-prayer-times';

/** إعدادات «مواقيت الصلاة» على هذا الجهاز: { settings, update(تغيير) } */
export default function usePrayerSettings() {
  const [settings, setSettings] = useState(() => normalizePrayer(loadStoredState(PRAYER_KEY)));
  const update = useCallback((patch) => {
    const next = normalizePrayer({ ...settings, ...patch });
    try { localStorage.setItem(PRAYER_KEY, JSON.stringify(next)); } catch { /* التخزين ممتلئ: يبقى التغيير لهذه الجلسة */ }
    setSettings(next);
    window.dispatchEvent(new Event(PRAYER_EVENT));
  }, [settings]);
  return { settings, update };
}
