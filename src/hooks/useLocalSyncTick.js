import { useEffect, useState } from 'react';
import { LOCAL_SYNC_EVENT } from '../utils/persistence';

/** عدّاد يزيد مع كل حفظٍ لما يُزامَن خارج حالة التطبيق (اختبار، سرعة تشغيل…)، فيعيد اللقطة والرفع. */
export default function useLocalSyncTick() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener(LOCAL_SYNC_EVENT, bump);
    return () => window.removeEventListener(LOCAL_SYNC_EVENT, bump);
  }, []);
  return tick;
}
