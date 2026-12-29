// «اسحب للتنقّل»: تظهر حتى أوّل سحب على هذا الجهاز (إعداد جهاز، لا يُزامَن)
const KEY = 'quran-fives-library-swipe-hint-v1';
export const swipeHintSeen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };
export const markSwipeHint = () => { try { localStorage.setItem(KEY, '1'); } catch { /* التخزين غير متاح */ } };
