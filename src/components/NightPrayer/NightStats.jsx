export default function NightStats({ stats }) {
  const cells = [[stats.streak, 'أيام متتالية'], [stats.prayed, 'صلّيتُ'], [stats.qada, 'قضاء'], [stats.missed, 'لم أصلِّ']];
  return (
    <dl className="np-card np-stats">
      {cells.map(([n, label]) => <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}
    </dl>
  );
}
