import { useCallback, useEffect, useState } from 'react';
import { loadStoredState, saveStoredState, LOCAL_SYNC_EVENT } from '../utils/persistence';
import { VERSES_READ_KEY, normalizeRead, readStats, removeDays } from '../utils/versesRead';
import { READ_RANGES_KEY, hideDays, normalizeRanges } from '../utils/readRanges';
import { placesByDay } from '../utils/readPlaces';

const load = () => ({
  counts: normalizeRead(loadStoredState(VERSES_READ_KEY)),
  ranges: normalizeRanges(loadStoredState(READ_RANGES_KEY)),
});

/**
 * الآيات المقروءة: الإحصاء، ومواضع كلّ يوم (من آية إلى آية)، والحذف مع التراجع. يتجدّد عند الحفظ أو المزامنة.
 * الحذف يحفظ في المفتاحين المزامَنين فيصل إلى الأجهزة الأخرى (الدمج مفتاحاً مفتاحاً).
 */
export default function useVersesReadStats() {
  const [store, setStore] = useState(load);
  useEffect(() => {
    const reload = () => setStore(load());
    window.addEventListener(LOCAL_SYNC_EVENT, reload);
    return () => window.removeEventListener(LOCAL_SYNC_EVENT, reload);
  }, []);

  const write = useCallback((next) => {
    saveStoredState(VERSES_READ_KEY, next.counts);
    saveStoredState(READ_RANGES_KEY, next.ranges);
    setStore(next);
  }, []);
  /** يحذف ويعيد النسخة السابقة للتراجع */
  const remove = useCallback((days) => {
    const before = load();
    write({ counts: removeDays(before.counts, days), ranges: hideDays(before.ranges, days) });
    return before;
  }, [write]);
  const removeAll = useCallback(() => remove(Object.keys(load().counts)), [remove]);

  return { stats: readStats(store.counts), places: placesByDay(store.ranges), remove, removeAll, restore: write };
}
