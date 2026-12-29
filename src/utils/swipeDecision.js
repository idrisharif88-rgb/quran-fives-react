// قرار السحب الأفقي لصفحات القراءة (hooks/useSwipePages.js): كما في بطاقة الخماسيات،
// السحب إلى اليمين = التالي، وإلى اليسار = السابق. دوال صافية.
const LOCK = 10;      // بكسل قبل أن يُعرف أهو سحب أم تمرير
const COMMIT = 60;    // مسافة تكفي للانتقال
const SLOPE = 1.4;    // أفقيّ حقّاً، لا تمرير مائل

/** 'x' سحب، 'y' تمرير، null لم يتبيّن بعد */
export function swipeAxis(dx, dy) {
  if (Math.hypot(dx, dy) <= LOCK) return null;
  return Math.abs(dx) > Math.abs(dy) * SLOPE ? 'x' : 'y';
}

export const swipeSide = (dx) => (dx > 0 ? 'next' : 'prev');

/** كم تتحرّك الصفحة: مع الإصبع، وبمقاومة حيث لا صفحة بعدها */
export const swipeOffset = (dx, can) => (can[swipeSide(dx)] ? dx : dx * 0.2);

/** 'next' أو 'prev' أو null (تعود الصفحة مكانها) */
export function swipeResult(dx, can) {
  if (Math.abs(dx) < COMMIT) return null;
  const side = swipeSide(dx);
  return can[side] ? side : null;
}
