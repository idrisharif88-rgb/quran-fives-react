import { useCallback } from 'react';
import { loadStoredState, saveStoredState } from '../utils/persistence';
import { VERSES_READ_KEY, addDays, dayKey, normalizeRead } from '../utils/versesRead';
import { READ_RANGES_KEY, addRange, normalizeRanges, removeRange } from '../utils/readRanges';
import { KHATMA_PAGES_KEY, normalizePages } from '../utils/khatmaPages';
import { dayParts, daysOf, sectionFloor } from '../utils/missedVerses';

const pages = () => normalizePages(loadStoredState(KHATMA_PAGES_KEY));
const ranges = () => normalizeRanges(loadStoredState(READ_RANGES_KEY));
const changeDays = (days, sign) => {
  const next = addDays(normalizeRead(loadStoredState(VERSES_READ_KEY)), days, sign);
  saveStoredState(VERSES_READ_KEY, next);
  return next[dayKey()] || 0;
};

/**
 * حساب مدى من الآيات بأيامه (missedVerses.js): count يحفظه ويعيد ما يلزم للتراجع،
 * undo يعيد كل شيء كما كان، floor حدّ البحث عن آخر توقّف في القسم.
 */
export default function useMissedVerses(counter, since) {
  const floor = useCallback(() => sectionFloor(counter, pages(), since), [counter, since]);
  const count = useCallback((from, to) => {
    const days = daysOf(from, to, pages(), since);
    const id = `m${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    saveStoredState(READ_RANGES_KEY, addRange(ranges(), from, to, Date.now(), id, dayParts(from, to, pages(), since)));
    return { id, days, count: to - from + 1, today: changeDays(days, 1) };
  }, [since]);
  const undo = useCallback((saved) => {
    saveStoredState(READ_RANGES_KEY, removeRange(ranges(), saved.id));
    changeDays(saved.days, -1);
  }, []);
  return { floor, count, undo };
}
