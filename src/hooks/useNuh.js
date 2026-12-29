import { useCallback, useEffect, useState } from 'react';
import { loadStoredState, saveStoredState, LOCAL_SYNC_EVENT } from '../utils/persistence';
import { NUH_KEY, NUH_TIMES_KEY, normalizeNuh, normalizeTimes, toggleNight } from '../utils/nuh';
import usePreference from './usePreference';

const load = () => normalizeNuh(loadStoredState(NUH_KEY));
const loadTimes = () => normalizeTimes(loadStoredState(NUH_TIMES_KEY));

/** «ورد سورة نوح»: الليالي المقروءة (مزامَنة) ووقتا التذكير (تفضيل مزامَن) */
export default function useNuh() {
  const [store, setStore] = useState(load);
  const times = usePreference(NUH_TIMES_KEY, loadTimes);

  useEffect(() => {
    const reload = () => setStore(load());
    window.addEventListener(LOCAL_SYNC_EVENT, reload);
    return () => window.removeEventListener(LOCAL_SYNC_EVENT, reload);
  }, []);

  const toggle = useCallback((night) => {
    const next = toggleNight(load(), night);
    saveStoredState(NUH_KEY, next);
    setStore(next);
  }, []);
  const setTime = useCallback((kind, value) => {
    if (!value) return;   // حقل الوقت يُفرغ إن مُسح
    saveStoredState(NUH_TIMES_KEY, { ...loadTimes(), [kind]: value });
  }, []);

  return { store, times, toggle, setTime };
}
