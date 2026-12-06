import { useCallback } from 'react';
import { loadStoredState, saveStoredState } from '../utils/persistence';
import { VERSES_READ_KEY, addRead, dayKey, normalizeRead } from '../utils/versesRead';

/** يضيف آيات اليوم ويعيد مجموع اليوم بعد الإضافة (يُرفع مع المزامنة: SYNCED_LOCAL_KEYS) */
export default function useVersesRead() {
  return useCallback((count) => {
    const day = dayKey();
    const next = addRead(normalizeRead(loadStoredState(VERSES_READ_KEY)), day, count);
    saveStoredState(VERSES_READ_KEY, next);
    return next[day] || 0;
  }, []);
}
