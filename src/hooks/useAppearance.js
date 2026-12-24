import { useCallback, useEffect, useState } from 'react';
import { nightFor, readAppearance, saveAppearance } from '../utils/appearance';

const phoneDark = () => window.matchMedia?.('(prefers-color-scheme: dark)');

/**
 * النهار والليل. «تلقائي» يتبع وضع الهاتف كلّما تغيّر، وزرّ «الوضع الليلي» يقلبه حتى يتغيّر وضع الهاتف.
 * «نهاري» و«ليلي» يثبتان، والزرّ ينقل بينهما.
 */
export default function useAppearance() {
  const [appearance, setMode] = useState(readAppearance);
  const [isNightMode, setIsNightMode] = useState(() => nightFor(readAppearance(), Boolean(phoneDark()?.matches)));

  const setAppearance = useCallback((next) => {
    saveAppearance(next);
    setMode(next);
    setIsNightMode(nightFor(next, Boolean(phoneDark()?.matches)));
  }, []);

  const toggleNight = useCallback(() => {
    if (appearance === 'auto') setIsNightMode((night) => !night);
    else setAppearance(isNightMode ? 'day' : 'night');
  }, [appearance, isNightMode, setAppearance]);

  useEffect(() => {
    const phone = phoneDark();
    if (!phone || appearance !== 'auto') return undefined;
    const follow = (e) => setIsNightMode(e.matches);
    phone.addEventListener('change', follow);
    return () => phone.removeEventListener('change', follow);
  }, [appearance]);

  return { isNightMode, appearance, setAppearance, toggleNight };
}
