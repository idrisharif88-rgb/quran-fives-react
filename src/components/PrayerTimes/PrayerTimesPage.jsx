import { useEffect, useMemo, useState } from 'react';
import useAlertPermission from '../../hooks/useAlertPermission';
import usePrayerSettings from '../../hooks/usePrayerSettings';
import { cityByName } from '../../constants/prayerCities';
import { nextPrayer } from '../../utils/prayerAlerts';
import { canAlert } from '../../utils/phoneAlerts';
import { cityDay, prayerTimes } from '../../utils/sayeghTimes';
import PageHeader from '../MoreMenu/PageHeader';
import PrayerAlertSheet from './PrayerAlertSheet';
import PrayerCitySheet from './PrayerCitySheet';
import PrayerList from './PrayerList';
import PrayerNext from './PrayerNext';
import { PRAYER_ICONS } from './prayerIcons';
import './PrayerTimes.css';

const DATE = new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });

// «مواقيت الصلاة» (المالك، 2026-12-29؛ المعاينة معتمدة): أوقات تقويم الصائغ كلّها، تُحسب في الجهاز.
// الرجوع من الورقة إلى الصفحة، ثم إلى «المزيد».
export default function PrayerTimesPage({ onClose, backRef }) {
  const { settings, update } = usePrayerSettings();
  const { allowed, allow } = useAlertPermission();
  const [now, setNow] = useState(() => Date.now());
  const [shift, setShift] = useState(0);
  const [sheet, setSheet] = useState(null);   // 'city' أو الوقت الذي يُضبط تنبيهه
  const city = cityByName(settings.city);
  const today = cityDay(city, now);
  const day = cityDay(city, now, shift);
  const times = useMemo(() => prayerTimes(day, city), [day, city]);
  const todayTimes = useMemo(() => prayerTimes(today, city), [today, city]);
  const next = nextPrayer(city, now);
  const closeSheet = () => setSheet(null);
  const back = sheet ? closeSheet : onClose;

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 15000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);
  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  });

  return (
    <div className="pt-page" role="dialog" aria-modal="true" aria-label="مواقيت الصلاة" dir="rtl">
      <PageHeader title="مواقيت الصلاة" onBack={back} />
      <div className="pt-scroll">
        <PrayerNext next={next} today={todayTimes} city={city} now={now} />
        <div className="pt-bar">
          <button type="button" className="pt-city" onClick={() => setSheet('city')}>{PRAYER_ICONS.pin}{city.name}</button>
          <button type="button" onClick={() => setShift((d) => d - 1)} aria-label="اليوم السابق">{PRAYER_ICONS.right}</button>
          <button type="button" className="pt-date" onClick={() => setShift(0)}>{shift === 0 && <b>اليوم</b>}<span>{DATE.format(new Date(day))}</span></button>
          <button type="button" onClick={() => setShift((d) => d + 1)} aria-label="اليوم التالي">{PRAYER_ICONS.left}</button>
        </div>
        {!allowed && <button type="button" className="pt-allow" onClick={allow}>اسمح بالتنبيهات كي تصلك في وقتها</button>}
        <PrayerList times={times} tz={city.tz} nextId={shift === 0 ? next?.slot.id : null} settings={settings} onAlert={canAlert() ? setSheet : null} />
      </div>
      {sheet === 'city' && <PrayerCitySheet city={city.name} onPick={(name) => { update({ city: name }); closeSheet(); }} onClose={closeSheet} />}
      {sheet && sheet !== 'city' && <PrayerAlertSheet slot={sheet} settings={settings} onUpdate={update} onClose={closeSheet} />}
    </div>
  );
}
