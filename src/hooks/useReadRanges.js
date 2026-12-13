import { useCallback } from 'react';
import { loadStoredState, saveStoredState } from '../utils/persistence';
import { READ_RANGES_KEY, addRange, normalizeRanges, readSince } from '../utils/readRanges';

const load = () => normalizeRanges(loadStoredState(READ_RANGES_KEY));

/** مدى الآيات المقروءة: add يحفظ مدى الجلسة، readSet يعيد المقروء منذ since، clear عند «تصفير التقدّم» */
export default function useReadRanges() {
  const add = useCallback((f, t) => saveStoredState(READ_RANGES_KEY, addRange(load(), f, t)), []);
  const readSet = useCallback((since) => readSince(load(), since), []);
  const clear = useCallback(() => saveStoredState(READ_RANGES_KEY, {}), []);
  return { add, readSet, clear };
}
