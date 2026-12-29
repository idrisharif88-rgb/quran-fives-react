import useAlertPermission from '../../hooks/useAlertPermission';
import { canAlert } from '../../utils/phoneAlerts';

// التذكير (إشعار)، والاحتياطيّ (منبّه يرنّ إن لم تُعلَّم القراءة). على الهاتف وحده
export default function NuhTimes({ times, read, onTime }) {
  const { allowed, allow } = useAlertPermission();
  if (!canAlert()) return null;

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
