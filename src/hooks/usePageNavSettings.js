import { useCallback } from 'react';
import { PAGE_NAV_KEY, loadPageNav, savePageNav } from '../utils/pageNav';
import usePreference from './usePreference';

/** إعدادا التنقّل (الضغط المطوّل، أزرار الصوت). كل نسخة من الخطّاف تتبع التغيير. */
export default function usePageNavSettings() {
  const settings = usePreference(PAGE_NAV_KEY, loadPageNav);
  const toggle = useCallback((key) => savePageNav({ ...loadPageNav(), [key]: !loadPageNav()[key] }), []);

  return { ...settings, toggle };
}
