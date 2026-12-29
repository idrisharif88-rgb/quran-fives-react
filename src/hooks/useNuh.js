import { useCallback, useEffect, useState } from 'react';
import { loadStoredState, saveStoredState, LOCAL_SYNC_EVENT } from '../utils/persistence';
import { NUH_KEY, NUH_TIMES_KEY, normalizeNuh, normalizeTimes, toggleNight } from '../utils/nuh';

const load = () => normalizeNuh(loadStoredState(NUH_KEY));
export const NUH_TIMES_EVENT = 'quran-fives-nuh-times';

/** «ورد سورة نوح»: الليالي المقروءة (مزامَنة) ووقتا التذكير (إعداد جهاز) */
export default function useNuh() {
  const [store, setStore] = useState(load);
  const [times, setTimes] = useState(() => normalizeTimes(loadStoredState(NUH_TIMES_KEY)));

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
    setTimes((t) => { const next = { ...t, [kind]: value }; saveStoredState(NUH_TIMES_KEY, next); return next; });
    window.dispatchEvent(new Event(NUH_TIMES_EVENT));
  }, []);

  return { store, times, toggle, setTime };
}
