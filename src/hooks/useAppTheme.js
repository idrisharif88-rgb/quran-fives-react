import { useLayoutEffect } from 'react';
import { getPageBg, isSkin } from '../constants/themes';
import { applySystemBars } from '../utils/systemBars';

/**
 * اللون والوضع الليلي خارج .app-container: <body> و<html> وأشرطة النظام.
 * قبل الرسم، ومع إيقاف الحركات لحظةَ التبديل: كلّ شيء يتبدّل في إطار واحد بلا وميض،
 * وإلّا تأخّرت العناصر ذات transition عن غيرها وتأخّرت الخلفية إطاراً.
 */
export default function useAppTheme(isNightMode, accentTheme) {
  useLayoutEffect(() => {
    const { documentElement: html, body } = document;
    const pageBg = getPageBg(isNightMode, accentTheme);
    html.classList.add('theme-switching');
    body.classList.toggle('night-mode', isNightMode);
    body.dataset.accent = accentTheme;
    body.toggleAttribute('data-skin', isSkin(accentTheme));
    html.style.backgroundColor = pageBg;   // تتبع اللون أيضاً، وإلّا ظهرت حوافّ باردة حول الذهبي
    void body.offsetHeight;                // تُحسب الألوان الجديدة والحركات موقوفة
    html.classList.remove('theme-switching');
    applySystemBars(pageBg, isNightMode);
  }, [isNightMode, accentTheme]);
}
