import { loadStoredState, saveStoredState } from '../utils/persistence';
import usePreference from './usePreference';

// «بدايات الصفحات»: أرقام الآيات ظاهرة دائماً (تعلّم) أو مخفية حتى اللمس (اختبار). تفضيل مزامَن.
const KEY = 'quran-fives-page-start-numbers-v1';
const load = () => loadStoredState(KEY) === true;

export default function usePageStartNumbers() {
  const always = usePreference(KEY, load);
  const toggle = () => saveStoredState(KEY, !always);
  return { always, toggle };
}
