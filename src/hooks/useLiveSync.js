import { useEffect, useRef } from 'react';

const EVERY_MS = 15 * 1000;
const MAX_MS = 2 * 60 * 1000;

/**
 * والتطبيق ظاهر على الشاشة: يسأل كل 15 ثانية هل كتب جهاز آخر شيئاً (check، سؤال صغير لا ينزّل الحالة).
 * في الخلفية يتوقّف، وبعد فشل تتضاعف المهلة حتى دقيقتين.
 */
export default function useLiveSync(active, check, everyMs = EVERY_MS) {
  const cb = useRef(check);
  useEffect(() => { cb.current = check; }, [check]);

  useEffect(() => {
    if (!active) return undefined;
    let stopped = false;
    let timer = null;
    let wait = everyMs;
    const run = async () => {
      if (document.visibilityState === 'visible') {
        const ok = await cb.current();
        wait = ok ? everyMs : Math.min(wait * 2, MAX_MS);
      }
      if (!stopped) timer = setTimeout(run, wait);
    };
    timer = setTimeout(run, wait);
    return () => { stopped = true; clearTimeout(timer); };
  }, [active, everyMs]);
}
