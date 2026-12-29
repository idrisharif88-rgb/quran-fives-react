import { useEffect, useState } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { askExactAlarm, canAlert, canExactAlarm } from '../../utils/phoneAlerts';

// التذكير (إشعار)، والاحتياطيّ (منبّه يرنّ إن لم تُعلَّم القراءة). على الهاتف وحده
export default function NuhTimes({ times, read, onTime }) {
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
  if (!canAlert()) return null;

  const allow = async () => {
    const { display } = await LocalNotifications.requestPermissions().catch(() => ({ display: 'denied' }));
    if (!canExactAlarm()) askExactAlarm();
    else setAllowed(display === 'granted');
  };
  const row = (kind, label, hint) => (
    <label className="nuh-time">
      <span><strong>{label}</strong><small>{hint}</small></span>
      <input type="time" value={times[kind]} onChange={(e) => onTime(kind, e.target.value)} />
    </label>
  );
  return (
    <section className="nuh-card" aria-label="التذكير">
      {row('reminder', 'التذكير', 'إشعار كلّ ليلة')}
      {row('backup', 'الاحتياطيّ', read ? 'أُلغي، فقد قرأت' : 'يرنّ إن لم تقرأ')}
      {!allowed && <button type="button" className="nuh-allow" onClick={allow}>اسمح بالتنبيهات كي تصلك في وقتها</button>}
    </section>
  );
}
