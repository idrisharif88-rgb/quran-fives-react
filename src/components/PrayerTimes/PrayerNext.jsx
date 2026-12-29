import { clockText, leftText } from '../../utils/sayeghTimes';

/** بطاقة الوقت القادم، وقوس الشمس بين الشروق والغروب (وبالليل هلال) */
export default function PrayerNext({ next, today, city, now }) {
  if (!next) return null;
  const up = today.sunrise !== null && today.sunset !== null && now > today.sunrise && now < today.sunset;
  const x = up ? (now - today.sunrise) / (today.sunset - today.sunrise) : 0;
  return (
    <section className="pt-next" aria-label="الوقت القادم">
      <span>{next.slot.name}</span>
      <b>{clockText(next.at, city.tz)}</b>
      <small>{leftText(next.at - now)}</small>
      <svg viewBox="0 0 340 100" aria-hidden="true">
        <path d="M30 88Q170 -60 310 88" fill="none" stroke="currentColor" strokeOpacity=".4" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" />
        <path d="M8 88H332" stroke="currentColor" strokeOpacity=".55" strokeWidth="2" />
        {up
          ? <circle className="pt-sun" cx={30 + x * 280} cy={88 - 4 * x * (1 - x) * 74} r="11" />
          : <path d="M176 34a18 18 0 1 1-20-22 15 15 0 0 0 20 22z" fill="currentColor" />}
      </svg>
    </section>
  );
}
