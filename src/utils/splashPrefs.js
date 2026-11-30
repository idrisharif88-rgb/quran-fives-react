import { DEFAULT_SPLASH_THEME, splashThemeById } from '../constants/splashThemes';

// إعداد جهاز (لا يُزامَن): لون شاشة البداية وتشغيل التلاوة فيها.
// index.html يقرأ المفتاح نفسه ليرسم أوّل إطار باللون المختار.
export const SPLASH_PREFS_KEY = 'quran-fives-splash-v1';

const DEFAULTS = { theme: DEFAULT_SPLASH_THEME, recite: true };

export function readSplashPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(SPLASH_PREFS_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return { ...DEFAULTS };
    return {
      theme: splashThemeById(raw.theme).id,
      recite: raw.recite !== false,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

// أندرويد يرسم غطاء الافتتاح قبل الصفحة، فيحتاج اللون في إعداداته هو
export function tellNativeSplashColor(themeId) {
  try { window.AndroidApp?.setSplashColor?.(splashThemeById(themeId).base); } catch { /* ليس أندرويد */ }
}

export function writeSplashPrefs(prefs) {
  try { localStorage.setItem(SPLASH_PREFS_KEY, JSON.stringify(prefs)); } catch { /* التخزين غير متاح */ }
  tellNativeSplashColor(prefs.theme);
}

// زرّ «شاهدها الآن» واختيار لون: src/splash/splashScreen.js يستمع ويعيد العرض
export const SPLASH_REPLAY_EVENT = 'quran-fives-splash-replay';
export const replaySplash = () => window.dispatchEvent(new Event(SPLASH_REPLAY_EVENT));

// ما دامت شاشة البداية ظاهرة: إغلاقها لزرّ الرجوع (handleHardwareBack في App يسألها أوّلاً)
export const splashBackRef = { current: null };
