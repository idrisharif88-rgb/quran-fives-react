import { useCallback, useEffect, useState } from 'react';
import { loadStoredState, saveStoredState, LOCAL_SYNC_EVENT } from '../utils/persistence';
import {
  NIGHT_PRAYER_KEY, currentNight, fillUnanswered, nightStats, normalizeNights, setAnswer, setStart, unansweredNights,
} from '../utils/nightPrayer';

const load = () => normalizeNights(loadStoredState(NIGHT_PRAYER_KEY));

// تتبدّل الليلة والصفحة مفتوحة، أو عند العودة من الخلفية
function useCurrentNight() {
  const [night, setNight] = useState(() => currentNight());
  useEffect(() => {
    const check = () => setNight(currentNight());
    const timer = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, []);
  return night;
}

/** «قيام الليل»: الليالي وأعدادها. المفتاح مزامَن، والدمج ليلةً ليلة */
export default function useNightPrayer() {
  const [store, setStore] = useState(load);
  const current = useCurrentNight();

  useEffect(() => {
    const reload = () => setStore(load());
    window.addEventListener(LOCAL_SYNC_EVENT, reload);
    return () => window.removeEventListener(LOCAL_SYNC_EVENT, reload);
  }, []);

  /** يغيّر المحفوظ ويعيد النسخة السابقة للتراجع */
  const apply = useCallback((change) => {
    const before = load();
    const next = change(before);
    saveStoredState(NIGHT_PRAYER_KEY, next);
    setStore(next);
    return before;
  }, []);

  return {
    store,
    current,
    stats: nightStats(store, current),
    unanswered: unansweredNights(store, current).length,
    answer: useCallback((night, value) => apply((s) => setAnswer(s, night, value)), [apply]),
    startAt: useCallback((night) => apply((s) => setStart(s, night)), [apply]),
    fill: useCallback(() => apply((s) => fillUnanswered(s, currentNight())), [apply]),
    restore: useCallback((before) => apply(() => before), [apply]),
  };
}
