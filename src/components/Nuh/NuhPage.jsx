import { useEffect, useState } from 'react';
import useCurrentNight from '../../hooks/useCurrentNight';
import useNuh from '../../hooks/useNuh';
import { EVENING_HOUR, nightName } from '../../utils/nightPrayer';
import PageHeader from '../MoreMenu/PageHeader';
import NuhProgress from './NuhProgress';
import NuhTimes from './NuhTimes';
import NuhNights from './NuhNights';
import NuhSurah from './NuhSurah';
import './Nuh.css';

// «ورد سورة نوح» (المالك، 2026-12-29؛ المعاينة معتمدة): خاصّ به ولمن يفتحه له في «المستخدمون».
// الرجوع من نصّ السورة إلى الصفحة، ثم إلى «المزيد».
export default function NuhPage({ onClose, backRef }) {
  const { store, times, toggle, setTime } = useNuh();
  const night = useCurrentNight();
  const [reading, setReading] = useState(false);
  const read = Boolean(store.nights[night]);
  const back = reading ? () => setReading(false) : onClose;

  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  });

  const mark = (
    <button type="button" className={`nuh-mark ${read ? 'is-read' : ''}`} aria-pressed={read} onClick={() => toggle(night)}>
      {read ? '✓ قُرئت الليلة' : '✓ قرأت'}
    </button>
  );

  return (
    <div className="nuh-page" role="dialog" aria-modal="true" aria-label="ورد سورة نوح" dir="rtl">
      <PageHeader title={reading ? 'سورة نوح' : 'ورد سورة نوح'} onBack={back} />
      {reading ? <NuhSurah key="surah">{mark}</NuhSurah> : (
        <div className="nuh-scroll">
          <NuhProgress store={store} night={night} />
          <section className="nuh-card" aria-label="الليلة">
            <h3>{nightName(night)}</h3>
            {mark}
            <button type="button" className="nuh-open" onClick={() => setReading(true)}>افتح السورة</button>
          </section>
          <NuhTimes times={times} read={read && new Date().getHours() >= EVENING_HOUR} onTime={setTime} />
          <NuhNights store={store} night={night} onToggle={toggle} />
        </div>
      )}
    </div>
  );
}
