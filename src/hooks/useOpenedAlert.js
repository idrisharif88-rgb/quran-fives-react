import { useEffect, useRef } from 'react';
import { takeOpenedAlert } from '../utils/phoneAlerts';

/** الضغط على تنبيه يفتح قسمه. openers: { nuh: () => … }، والقسم بلا إذن لا مفتاح له */
export default function useOpenedAlert(openers) {
  const live = useRef(openers);
  useEffect(() => { live.current = openers; });
  useEffect(() => {
    const check = () => { if (document.visibilityState === 'visible') live.current[takeOpenedAlert()]?.(); };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => { document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check); };
  }, []);
}
