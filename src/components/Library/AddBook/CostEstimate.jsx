// تقدير التكلفة في مربّعات تتّسع للشاشة (معاينة الجولة ب، 2026-12-14) — لـ«وثائقي» و«أضف كتاباً».
// pages نصّ أو رقم، input رموز الإدخال، output [أدنى، أعلى]، cost نصّ التكلفة أو null إن لم يُعرف السعر
const tokens = (n) => Math.round(n).toLocaleString('en-US');

export default function CostEstimate({ pages, input, output, cost }) {
  return (
    <div className="cost-tiles">
      <div className="cost-tile"><small>الصفحات</small><b>{pages}</b></div>
      <div className="cost-tile"><small>رموز الإدخال</small><b>{tokens(input)}</b></div>
      <div className="cost-tile is-wide"><small>رموز الإخراج (تقدير)</small><b><bdi dir="ltr">{tokens(output[0])} – {tokens(output[1])}</bdi></b></div>
      {cost
        ? <div className="cost-tile is-total"><small>التكلفة المتوقّعة</small><b><bdi>{cost}</bdi></b></div>
        : <p className="cost-note">التكلفة الدقيقة تظهر في AI Studio بعد القراءة.</p>}
    </div>
  );
}
