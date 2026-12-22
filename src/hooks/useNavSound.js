import { useEffect, useRef } from 'react';
import { playKhmasiyatNavSound } from '../utils/tapSounds';

/**
 * صوت قصير حين يتغيّر الموضع في وضع مفتوح. أوّل دخول للوضع صامت، والدخول التالي صامت أيضاً
 * ما لم يتغيّر الموضع. كان ثلاث نسخ في App.jsx (2026-12-22).
 */
export default function useNavSound(active, index) {
  const last = useRef(index);
  const skipFirst = useRef(true);

  useEffect(() => {
    if (!active) {
      last.current = index;
      return;
    }
    if (skipFirst.current) {
      skipFirst.current = false;
      last.current = index;
      return;
    }
    if (index === last.current) return;
    playKhmasiyatNavSound();
    last.current = index;
  }, [active, index]);
}
