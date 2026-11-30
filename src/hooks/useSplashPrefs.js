import { useCallback, useState } from 'react';
import { readSplashPrefs, writeSplashPrefs } from '../utils/splashPrefs';

// إعداد «شاشة البداية»: اللون والتلاوة
export default function useSplashPrefs() {
  const [prefs, setPrefs] = useState(readSplashPrefs);

  const update = useCallback((patch) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      writeSplashPrefs(next);
      return next;
    });
  }, []);

  const setTheme = useCallback((theme) => update({ theme }), [update]);
  const setRecite = useCallback((recite) => update({ recite }), [update]);

  return { ...prefs, setTheme, setRecite };
}
