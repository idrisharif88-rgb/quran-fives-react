import { useCallback, useEffect, useState } from 'react';
import { loadStoredState, saveStoredState, LOCAL_SYNC_EVENT } from '../utils/persistence';
import { VERSES_READ_KEY, normalizeRead, readStats, removeDays } from '../utils/versesRead';

const load = () => normalizeRead(loadStoredState(VERSES_READ_KEY));

/**
 * الآيات المقروءة: الإحصاء، والحذف مع التراجع. يتجدّد عند الحفظ أو المزامنة.
 * الحذف يحفظ في المفتاح المزامَن فيصل إلى الأجهزة الأخرى (الدمج مفتاحاً مفتاحاً).
 */
export default function useVersesReadStats() {
  const [store, setStore] = useState(load);
  useEffect(() => {
    const reload = () => setStore(load());
    window.addEventListener(LOCAL_SYNC_EVENT, reload);
    return () => window.removeEventListener(LOCAL_SYNC_EVENT, reload);
  }, []);

  const write = useCallback((next) => { saveStoredState(VERSES_READ_KEY, next); setStore(next); }, []);
  /** يحذف ويعيد النسخة السابقة للتراجع */
  const remove = useCallback((days) => { const before = load(); write(removeDays(before, days)); return before; }, [write]);
  const removeAll = useCallback(() => { const before = load(); write({}); return before; }, [write]);

  return { stats: readStats(store), remove, removeAll, restore: write };
}
