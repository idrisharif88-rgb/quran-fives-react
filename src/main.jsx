// شاشة الخطأ: النصّ يُوضع نصّاً (textContent) لا HTML، فرسالة خطأ تحمل وسوماً لا تُنفَّذ
function showCrash(color, text) {
  const pre = document.createElement('pre');
  pre.style.cssText = `color:${color};padding:20px;font-size:14px;direction:ltr;white-space:pre-wrap`;
  pre.textContent = text;
  document.body.style.background = 'white';
  document.body.replaceChildren(pre);
}

window.onerror = (msg, src, line, col, err) => {
  showCrash('red', `${msg}\n\n${src}\nLine: ${line}\n\n${err?.stack || ''}`);
  return true;
};

window.addEventListener('unhandledrejection', (e) => {
  showCrash('orange', `Unhandled Promise:\n${e.reason?.stack || e.reason}`);
});

// شاشة البداية أوّلاً، في ملفّ صغير: تُرسم وتبدأ تلاوتها قبل أن يُحمَّل التطبيق الثقيل
import './splash/boot'

import('./mountApp.jsx').then(({ mountApp }) => mountApp())
