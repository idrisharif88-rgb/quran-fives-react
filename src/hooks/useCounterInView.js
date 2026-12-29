import { useEffect, useRef } from 'react';

// العدّاد أفقياً صفحة تُمرَّر (shortScreen.css): تُفتح على الدائرة كاملةً، وكذلك عند تدوير الجهاز،
// ليُنقر عليها فوراً. الساعة فوقها والأزرار تحتها.
const SHORT = '(orientation: landscape) and (max-height: 640px)';

export default function useCounterInView() {
  const ref = useRef(null);
  useEffect(() => {
    const short = window.matchMedia?.(SHORT);
    if (!short) return undefined;
    const show = () => { if (short.matches) ref.current?.scrollIntoView({ block: 'center' }); };
    show();
    short.addEventListener('change', show);
    return () => short.removeEventListener('change', show);
  }, []);
  return ref;
}
