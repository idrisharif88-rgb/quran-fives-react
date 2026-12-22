import { PAGE_STARTS } from '../data/pageStarts';

/** الصفحة بعد صفحة العدّاد، أو null عند هدفه أو آخر المصحف */
export function nextCounterPage(counter) {
  const next = (counter?.value ?? 0) + 1;
  if (next > PAGE_STARTS.length) return null;
  return Number.isInteger(counter?.limit) && next > counter.limit ? null : next;
}
