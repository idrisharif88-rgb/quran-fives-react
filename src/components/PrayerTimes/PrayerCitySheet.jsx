import { useState } from 'react';
import { CITY_GROUPS } from '../../constants/prayerCities';
import PrayerSheet, { PrayerOption } from './PrayerSheet';

const plain = (s) => s.replace(/[\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

export default function PrayerCitySheet({ city, onPick, onClose }) {
  const [text, setText] = useState('');
  const query = plain(text);
  const groups = CITY_GROUPS
    .map((g) => ({ ...g, cities: g.cities.filter((c) => plain(`${c.name} ${g.title}`).includes(query)) }))
    .filter((g) => g.cities.length);
  return (
    <PrayerSheet title="اختر مدينتك" onClose={onClose}>
      <input className="pt-search" value={text} onChange={(e) => setText(e.target.value)} placeholder="ابحث عن مدينة" aria-label="ابحث عن مدينة" />
      {groups.map((g) => (
        <section key={g.title}>
          <h4>{g.title}</h4>
          {g.cities.map((c) => <PrayerOption key={c.name} on={c.name === city} label={c.name} onClick={() => onPick(c.name)} />)}
        </section>
      ))}
      {!groups.length && <p className="pt-empty">لا مدينة بهذا الاسم</p>}
    </PrayerSheet>
  );
}
