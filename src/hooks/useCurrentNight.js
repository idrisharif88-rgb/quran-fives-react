import { useEffect, useState } from 'react';
import { currentNight } from '../utils/nightPrayer';

/** الليلة الجارية؛ تتبدّل والصفحة مفتوحة، أو عند العودة من الخلفية («قيام الليل»، «ورد سورة نوح») */
export default function useCurrentNight() {
  const [night, setNight] = useState(() => currentNight());
  useEffect(() => {
    const check = () => setNight(currentNight());
    const timer = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, []);
  return night;
}
