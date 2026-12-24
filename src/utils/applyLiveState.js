import { initialAppState } from './initialAppState';
import { LOCAL_SYNC_EVENT } from './persistence';

const setterOf = (field) => `set${field[0].toUpperCase()}${field.slice(1)}`;

/**
 * يضع ما وصل من جهاز آخر في الشاشة المفتوحة (liveSync.js): حقول المحتوى المتغيّرة وحدها، بالتنقية
 * نفسها التي عند الفتح. ما له خطّاف خاصّ (الحفظ، الملاحظات…) ينقّي حالته بنفسه.
 */
export function applyLiveState({ state, changed }, setters) {
  const clean = initialAppState(state);
  for (const field of changed) {
    setters[setterOf(field)]?.(field in clean ? clean[field] : state[field]);
    if (field === 'stopwatchTargetSeconds') setters.setStopwatchTargetInput?.(clean.stopwatchTargetInput);
  }
  window.dispatchEvent(new Event(LOCAL_SYNC_EVENT));   // ما يُحفظ خارج حالة التطبيق يعيد القراءة
}
