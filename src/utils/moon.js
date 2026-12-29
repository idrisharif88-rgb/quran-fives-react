// شروق القمر وغروبه: موضع القمر بحدود Meeus الكبرى (Astronomical Algorithms، الفصل 47) مع اختلاف المنظر.
// طابق موقع تقويم الصائغ لصنعاء في 2026-12-29 (23:14 و10:51).
const RAD = Math.PI / 180;
const turn = (x) => ((x % 360) + 360) % 360;
const { sin, cos } = Math;

function moonAt(ms) {
  const T = (ms / 86400000 + 2440587.5 + 69 / 86400 - 2451545) / 36525;
  const L = turn(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T);
  const D = turn(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * RAD;
  const M = turn(357.5291092 + 35999.0502909 * T) * RAD;
  const m = turn(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * RAD;
  const F = turn(93.272095 + 483202.0175233 * T - 0.0036539 * T * T) * RAD;
  const lon = (L + 6.288774 * sin(m) + 1.274027 * sin(2 * D - m) + 0.658314 * sin(2 * D) + 0.213618 * sin(2 * m)
    - 0.185116 * sin(M) - 0.114332 * sin(2 * F) + 0.058793 * sin(2 * D - 2 * m) + 0.057066 * sin(2 * D - M - m)
    + 0.053322 * sin(2 * D + m) + 0.045758 * sin(2 * D - M) - 0.040923 * sin(M - m) - 0.03472 * sin(D)
    - 0.030383 * sin(M + m) + 0.015327 * sin(2 * D - 2 * F) - 0.012528 * sin(m + 2 * F) + 0.01098 * sin(m - 2 * F)
    + 0.010675 * sin(4 * D - m) + 0.010034 * sin(3 * m) + 0.008548 * sin(4 * D - 2 * m)) * RAD;
  const lat = (5.128122 * sin(F) + 0.280602 * sin(m + F) + 0.277693 * sin(m - F) + 0.173237 * sin(2 * D - F)
    + 0.055413 * sin(2 * D - m + F) + 0.046271 * sin(2 * D - m - F) + 0.032573 * sin(2 * D + F)
    + 0.017198 * sin(2 * m + F) + 0.009266 * sin(2 * D + m - F) + 0.008822 * sin(2 * m - F)) * RAD;
  const km = 385000.56 - 20905.355 * cos(m) - 3699.111 * cos(2 * D - m) - 2955.968 * cos(2 * D) - 569.925 * cos(2 * m)
    + 48.888 * cos(M) + 246.158 * cos(2 * D - 2 * m) - 152.138 * cos(2 * D - M - m) - 170.733 * cos(2 * D + m)
    - 204.586 * cos(2 * D - M) - 129.62 * cos(M - m) + 108.743 * cos(D) + 104.755 * cos(M + m);
  const tilt = (23.439291 - 0.0130042 * T) * RAD;
  return {
    dec: Math.asin(sin(lat) * cos(tilt) + cos(lat) * sin(tilt) * sin(lon)),
    ra: Math.atan2(sin(lon) * cos(tilt) - Math.tan(lat) * sin(tilt), cos(lon)),
    parallax: Math.asin(6378.14 / km),
  };
}

// ارتفاع القمر فوق ارتفاع شروقه (موجب = طالع)
function above(ms, lat, lon) {
  const moon = moonAt(ms);
  const H = turn(280.46061837 + 360.98564736629 * (ms / 86400000 - 10957.5)) * RAD + lon * RAD - moon.ra;
  const alt = Math.asin(sin(lat * RAD) * sin(moon.dec) + cos(lat * RAD) * cos(moon.dec) * cos(H));
  return alt - (0.7275 * moon.parallax - 0.5667 * RAD);
}

/** { rise, set } بين لحظتين؛ null في يوم لا يشرق فيه أو لا يغرب (مرّة في الشهر تقريباً) */
export function moonTimes(from, to, lat, lon) {
  const found = { rise: null, set: null };
  const STEP = 600000;
  let was = above(from, lat, lon);
  for (let t = from + STEP; t <= to; t += STEP) {
    const now = above(t, lat, lon);
    if ((was < 0) !== (now < 0)) {
      let lo = t - STEP;
      let hi = t;
      while (hi - lo > 1000) {
        const mid = (lo + hi) / 2;
        if ((above(mid, lat, lon) < 0) === (was < 0)) lo = mid; else hi = mid;
      }
      found[was < 0 ? 'rise' : 'set'] ??= hi;
    }
    was = now;
  }
  return found;
}
