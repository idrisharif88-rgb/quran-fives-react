import { useCallback } from 'react';
import { SPLASH_PREFS_KEY, readSplashPrefs, writeSplashPrefs } from '../utils/splashPrefs';
import usePreference from './usePreference';

// إعداد «شاشة البداية»: اللون والتلاوة
export default function useSplashPrefs() {
  const prefs = usePreference(SPLASH_PREFS_KEY, readSplashPrefs);
  const update = useCallback((patch) => writeSplashPrefs({ ...readSplashPrefs(), ...patch }), []);
  const setTheme = useCallback((theme) => update({ theme }), [update]);
  const setRecite = useCallback((recite) => update({ recite }), [update]);

  return { ...prefs, setTheme, setRecite };
}
