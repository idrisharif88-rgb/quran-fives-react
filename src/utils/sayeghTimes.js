// ليس prayerTimes.js: ذاك تقريب قديم لجلسات العدّاد المحفوظة (sessions.js)، وأرقامه تحدّد جرارها فلا تُغيَّر.
// «مواقيت الصلاة» بقواعد تقويم الصائغ (taqwimalsayegh.com)، محسوبة في الجهاز بلا شبكة.
// القواعد استُخرجت من 60 وقتاً لصنعاء في أربعة تواريخ، وقيست على 36 يوماً من 2026: 94%
// في الدقيقة نفسها والباقي بفارق دقيقة (أقلّ من 10 ثوانٍ). scripts/prayer-check يقارنها كل يوم؛
// والثواني تُسقط ولا تُقرَّب، كالموقع. ما لا يحدث في مكانه (فجر الصيف شمالاً) null.
import { moonTimes } from './moon.js';   // بامتداده: scripts/prayer-check يشغّله في Node بلا Vite

const RAD = Math.PI / 180;
const HOUR = 3600000;

function sun(ms) {
  const n = ms / 86400000 - 10957.5;
  const L = 280.46646 + 0.98564736 * n;
  const g = (357.52911 + 0.98560028 * n) * RAD;
  const lon = (L + 1.9146 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.4393 - 3.56e-7 * n) * RAD;
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon)) / RAD;
  return {
    dec: Math.asin(Math.sin(tilt) * Math.sin(lon)),
    eqt: ((((L - ra + 180) % 360) + 360) % 360 - 180) * 4,   // معادلة الزمن بالدقائق
  };
}

/** فرق توقيت المنطقة بالساعات في لحظة ما (يشمل التوقيت الصيفي) */
export function zoneOffset(tz, ms) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US-u-nu-latn', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(ms).map((p) => [p.type, Number(p.value)]));
  return Math.round((Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - Math.floor(ms / 1000) * 1000) / 60000) / 60;
}

/** 'YYYY-MM-DD' في مدينة، الآن أو بعد أيام */
export function cityDay(city, now = Date.now(), plus = 0) {
  return new Date(now + zoneOffset(city.tz, now) * HOUR + plus * 86400000).toISOString().slice(0, 10);
}

/** { imsak: لحظة بالمللي ثانية أو null، … } ليوم 'YYYY-MM-DD' في city: { lat, lon, tz } */
export function prayerTimes(day, { lat, lon, tz }) {
  const [y, m, d] = day.split('-').map(Number);
  const midnight = Date.UTC(y, m - 1, d);
  const offset = zoneOffset(tz, midnight + 12 * HOUR);
  const at = (h) => sun(midnight + (h - offset) * HOUR);
  const noonOf = (h) => 12 + offset - lon / 15 - at(h).eqt / 60;

  let zawal = 12;
  for (let i = 0; i < 4; i++) zawal = noonOf(zawal);

  // ساعة بلوغ الشمس ارتفاعاً: side -1 صباحاً، 1 مساءً
  const altitude = (deg, side, guess) => {
    let h = guess;
    for (let i = 0; i < 6; i++) {
      const { dec } = at(h);
      const cos = (Math.sin(deg * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec));
      if (Math.abs(cos) > 1) return null;
      h = noonOf(h) + (side * Math.acos(cos)) / RAD / 15;
    }
    return h;
  };
  // ساعة زيادة الظلّ على ظلّ الزوال بقدر k من الشاخص
  const shadow = (k) => {
    let h = 15;
    for (let i = 0; i < 6 && h !== null; i++) {
      h = altitude(Math.atan(1 / (k + Math.tan(Math.abs(lat * RAD - at(h).dec)))) / RAD, 1, h);
    }
    return h;
  };
  const plus = (h, more) => (h === null ? null : h + more);

  const fajr = altitude(-18, -1, 5);
  const sunset = altitude(-0.833, 1, 18);
  const night = fajr === null || sunset === null ? null : fajr + 24 - sunset;
  const hours = {
    imsak: plus(fajr, -5 / 60), fajr, subh: altitude(-15, -1, 5), subhEnd: altitude(-6, -1, 6), sunrise: altitude(-0.833, -1, 6),
    zawal, dhuhr: zawal + 2 / 60, asrFadl: shadow(2 / 7), dhuhrEnd: shadow(4 / 7), asr: shadow(1),
    sunset, maghrib: plus(sunset, 0.25), isha: altitude(-15, 1, 19),
    midnight: night === null ? null : sunset + night / 2, sahar: night === null ? null : sunset + (night * 2) / 3,
  };
  const start = midnight - offset * HOUR;
  const moon = moonTimes(start, start + 24 * HOUR, lat, lon);
  const instant = (h) => (h === null ? null : Math.floor((h * 60) + 1e-6) * 60000 + start);
  return {
    ...Object.fromEntries(Object.entries(hours).map(([k, h]) => [k, instant(h)])),
    moonrise: moon.rise === null ? null : Math.floor(moon.rise / 60000) * 60000,
    moonset: moon.set === null ? null : Math.floor(moon.set / 60000) * 60000,
  };
}

/** «4:47 ص» بتوقيت المدينة، أو «—» */
export function clockText(ms, tz) {
  if (ms === null) return '—';
  const t = new Date(ms + zoneOffset(tz, ms) * HOUR);
  const h = t.getUTCHours();
  return `${h % 12 || 12}:${String(t.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`;
}

/** «بعد 2 س و 14 د» */
export function leftText(ms) {
  const minutes = Math.max(0, Math.ceil(ms / 60000));
  const h = Math.floor(minutes / 60);
  return `بعد ${h ? `${h} س و ` : ''}${minutes % 60} د`;
}
