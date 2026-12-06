import { useEffect, useState } from 'react';
import { loadStoredState, LOCAL_SYNC_EVENT } from '../utils/persistence';
import { VERSES_READ_KEY, readStats } from '../utils/versesRead';

/** إحصاء الآيات المقروءة، يتجدّد عند الحفظ أو المزامنة */
export default function useVersesReadStats() {
  const [stats, setStats] = useState(() => readStats(loadStoredState(VERSES_READ_KEY)));
  useEffect(() => {
    const reload = () => setStats(readStats(loadStoredState(VERSES_READ_KEY)));
    window.addEventListener(LOCAL_SYNC_EVENT, reload);
    return () => window.removeEventListener(LOCAL_SYNC_EVENT, reload);
  }, []);
  return stats;
}
