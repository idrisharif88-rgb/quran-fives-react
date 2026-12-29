import { useEffect, useState } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { askExactAlarm, canAlert, canExactAlarm } from '../utils/phoneAlerts';

/** إذن الإشعارات والمنبّه الدقيق معاً: { allowed, allow }. على الموقع لا تنبيهات، فـ allowed دائماً */
export default function useAlertPermission() {
  const [allowed, setAllowed] = useState(true);
  useEffect(() => {
    if (!canAlert()) return undefined;
    const check = async () => {
      const { display } = await LocalNotifications.checkPermissions().catch(() => ({ display: 'granted' }));
      setAllowed(display === 'granted' && canExactAlarm());
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, []);
  const allow = async () => {
    const { display } = await LocalNotifications.requestPermissions().catch(() => ({ display: 'denied' }));
    if (!canExactAlarm()) askExactAlarm();
    else setAllowed(display === 'granted');
  };
  return { allowed, allow };
}
