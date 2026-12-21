import { SPLASH_NAME, SPLASH_TAG } from './splashContent';
import { artSvg, fiveGlobeSvg, centreFive } from './splashArt';
import { splashThemeById, SPLASH_RECITATION } from '../constants/splashThemes';
import { readSplashPrefs, tellNativeSplashColor, SPLASH_REPLAY_EVENT, splashBackRef } from '../utils/splashPrefs';
import '../styles/fonts.css';
import '../styles/tokens.css';   // الشاشة الأولى تُرسم قبل App
import '../components/VerseGlobe/VerseGlobe.css';
import './splashScreen.css';

// شاشة البداية بلا React: تُرسم وتبدأ تلاوتها قبل أن يُحمَّل التطبيق الثقيل (boot.js).
// أندرويد يغطّي الصفحة بلونها (NativeSplash) حتى تُرسم، فتبدأ الحركة من اللون نفسه.
// التلاوة (الحصري، الإسراء 106) تُبقيها حتى تنتهي؛ ⏭ أو زرّ الرجوع يتخطّاها ويعود إلى ما تحتها.

const SHOW_MS = 3200;   // بلا تلاوة: الأيقونة، ثم الاسم والشعار والخطّ والخمسة
const FADE_MS = 350;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const native = (fn, ...args) => {
  try { return window.AndroidApp?.[fn]?.(...args); } catch { return undefined; }
};

let current = null;   // { leave } للعرض الظاهر

export function showSplash() {
  current?.leave(true);
  const prefs = readSplashPrefs();
  const theme = splashThemeById(prefs.theme);
  tellNativeSplashColor(theme.id);

  // التلاوة أوّلاً، قبل بناء الصورة
  // أندرويد: ما دامت ظاهرة فالرجوع لها (splashBack) وأزرار الصوت للصوت
  native('setSplashPlaying', true);
  let audio = null;
  if (prefs.recite && !reducedMotion() && native('isRingerSilent') !== true) {
    audio = new Audio(SPLASH_RECITATION);
  }
  const playing = audio ? audio.play().then(() => true, () => false) : Promise.resolve(false);

  const root = document.createElement('div');
  root.className = 'splash-intro';
  root.dir = 'rtl';
  root.style.background = theme.base;
  root.innerHTML = `
    <div class="splash-intro__sky" style="background:${theme.sky}" aria-hidden="true"></div>
    <button type="button" class="splash-intro__skip" aria-label="تخطَّ">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M5 5l9 7-9 7z" fill="currentColor" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>
    </button>
    <div class="splash-intro__art" aria-hidden="true">${artSvg(theme)}</div>
    <div class="splash-intro__below" aria-hidden="true">
      <h1 class="splash-intro__name">${SPLASH_NAME}</h1>
      <p class="splash-intro__tag">${SPLASH_TAG}</p>
      <div class="splash-intro__bar"><span style="background:linear-gradient(90deg, ${theme.lines.join(', ')})"></span></div>
      <div class="splash-intro__five">${fiveGlobeSvg()}</div>
    </div>`;
  document.body.appendChild(root);
  centreFive(root);
  document.fonts?.ready?.then(() => centreFive(root));

  let timer;
  let gone = false;
  const leave = (instant) => {
    if (gone) return;
    gone = true;
    clearTimeout(timer);
    if (audio) { audio.pause(); audio.removeEventListener('ended', onEnd); }
    native('setSplashPlaying', false);
    if (splashBackRef.current === onBack) splashBackRef.current = null;
    if (current?.leave === leave) current = null;
    if (instant === true) { root.remove(); return; }
    root.classList.add('splash-intro--leaving');
    setTimeout(() => root.remove(), FADE_MS);
  };
  const onEnd = () => leave();
  const onBack = () => leave();

  root.querySelector('.splash-intro__skip').addEventListener('click', onBack);
  splashBackRef.current = onBack;
  current = { leave };

  playing.then((ok) => {
    if (gone) return;
    if (ok) audio.addEventListener('ended', onEnd);
    else {
      // بلا صوت (مطفأة، صامت، أو المتصفّح منعها): شاشة عاديّة بمدّتها
      timer = setTimeout(onEnd, reducedMotion() ? 300 : SHOW_MS);
    }
  });
}

// «شاهدها الآن» واختيار لون في «شاشة البداية»
window.addEventListener(SPLASH_REPLAY_EVENT, showSplash);
// زرّ الرجوع في أندرويد أثناء العرض (MainActivity يرسله ولو لم يُحمَّل التطبيق بعد)
window.addEventListener('splashBack', () => splashBackRef.current?.());
