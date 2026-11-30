window.onerror = (msg, src, line, col, err) => {
  document.body.style.background = 'white';
  document.body.innerHTML = `<pre style="color:red;padding:20px;font-size:14px;direction:ltr;white-space:pre-wrap">${msg}\n\n${src}\nLine: ${line}\n\n${err?.stack || ''}</pre>`;
  return true;
};

window.addEventListener('unhandledrejection', (e) => {
  document.body.style.background = 'white';
  document.body.innerHTML = `<pre style="color:orange;padding:20px;font-size:14px;direction:ltr;white-space:pre-wrap">Unhandled Promise:\n${e.reason?.stack || e.reason}</pre>`;
});

// شاشة البداية أوّلاً، في ملفّ صغير: تُرسم وتبدأ تلاوتها قبل أن يُحمَّل التطبيق الثقيل
import './splash/boot'

import('./mountApp.jsx').then(({ mountApp }) => mountApp())
