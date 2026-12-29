import { verseName } from '../../utils/readPlaces';

// مواضع اليوم: «من … إلى …»، سطر لكلّ موضع (المالك، 2026-12-29). places من readPlaces.js
export default function DayPlaces({ places }) {
  if (!places?.length) return <p className="vr-no-places">البداية والنهاية غير محفوظتين لهذا اليوم</p>;
  return places.map((p) => (
    <div className="vr-place" key={p.f}>
      <i aria-hidden="true" />
      <p>من <b>{verseName(p.f)}</b><br />إلى <b>{verseName(p.t)}</b></p>
      {places.length > 1 && <span>{p.n}</span>}
    </div>
  ));
}
