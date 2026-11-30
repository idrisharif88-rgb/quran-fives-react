import { showSplash } from './splashScreen';

// أوّل ما يعمل في الصفحة (index.html يحمّله قبل main.jsx): شاشة البداية مرّة عند كل فتح.
// إعادة التحميل داخل تطبيق مفتوح (مزامنة، استرجاع) لا تعيدها: علامتها لون الصفحة في sessionStorage.
const reloadInsideApp = () => {
  try { return !!sessionStorage.getItem('quran-fives-page-bg'); } catch { return false; }
};

if (!reloadInsideApp()) showSplash();
document.getElementById('boot-splash')?.remove();
