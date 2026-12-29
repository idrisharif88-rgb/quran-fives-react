import { useCallback } from 'react';
import { loadStoredState, saveStoredState } from '../utils/persistence';
import { normalizePrayer, PRAYER_KEY } from '../utils/prayerAlerts';
import usePreference from './usePreference';

const load = () => normalizePrayer(loadStoredState(PRAYER_KEY));

/** إعدادات «مواقيت الصلاة» (مزامَنة): { settings, update(تغيير) } */
export default function usePrayerSettings() {
  const settings = usePreference(PRAYER_KEY, load);
  const update = useCallback((patch) => saveStoredState(PRAYER_KEY, normalizePrayer({ ...load(), ...patch })), []);
  return { settings, update };
}
