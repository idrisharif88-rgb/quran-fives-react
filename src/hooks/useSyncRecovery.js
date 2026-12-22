import { useEffect, useRef } from 'react';
import { serverReachable } from '../utils/serverReachable';

const FIRST_MS = 3000;
const MAX_MS = 60000;

/**
 * بعد فشل المزامنة: يسأل الخادم بهدوء (بلا مؤشّر على الشاشة) حتى يعود الاتصال، ثم يزامن مرّة.
 * لا نعتمد على حدث online وحده: WebView أندرويد لا يطلقه بلا إذن حالة الشبكة.
 * active: المزامنة متعثّرة وليس المستخدم من أجّلها. المهلة تتضاعف حتى دقيقة، فلا يُستنزف شيء.
 */
export default function useSyncRecovery(active, onReachable) {
  const cb = useRef(onReachable);
  useEffect(() => { cb.current = onReachable; }, [onReachable]);

  useEffect(() => {
    if (!active) return undefined;
    let stopped = false;
    let timer = null;
    let wait = FIRST_MS;
    let checking = false;

    const check = async () => {
      clearTimeout(timer);
      if (stopped || checking) return;
      checking = true;
      try {
        if (document.visibilityState === 'visible' && await serverReachable() && !stopped) await cb.current();
      } finally {
        checking = false;
        if (!stopped) {
          timer = setTimeout(check, wait);
          wait = Math.min(wait * 2, MAX_MS);
        }
      }
    };
    const checkNow = () => { wait = FIRST_MS; check(); };

    timer = setTimeout(check, wait);
    window.addEventListener('online', checkNow);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener('online', checkNow);
    };
  }, [active]);
}
