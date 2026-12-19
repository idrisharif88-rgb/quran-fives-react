import { useState } from 'react';
import { loadStoredState, saveStoredState } from '../utils/persistence';

// «بدايات الصفحات»: أرقام الآيات ظاهرة دائماً (تعلّم) أو مخفية حتى اللمس (اختبار). إعداد جهاز، لا يُزامَن.
const KEY = 'quran-fives-page-start-numbers-v1';

export default function usePageStartNumbers() {
  const [always, setAlways] = useState(() => loadStoredState(KEY) === true);
  const toggle = () => {
    saveStoredState(KEY, !always);
    setAlways(!always);
  };
  return { always, toggle };
}
