// «من آية إلى آية» لكلّ يوم في «الآيات المقروءة» (المالك، 2026-12-29): سطر لكلّ موضع قُرئ.
import { QURAN_VERSES } from '../data/quranVerses';
import { SURAH_METADATA } from '../data/quranConstants';
import { dayKey } from './versesRead';

const partsOf = (r) => r.p || [[dayKey(new Date(r.at)), r.f, r.t]];

/**
 * { 'YYYY-MM-DD': [{ f, t, n }] } بترتيب القراءة. جلستان متّصلتان أو متداخلتان موضع واحد؛
 * n مجموع آيات جلساته، فيساوي مجموعُ الأسطر عددَ اليوم ولو أُعيدت قراءة آية.
 */
export function placesByDay(ranges) {
  const days = {};
  for (const r of Object.values(ranges).sort((a, b) => a.at - b.at)) {
    for (const [day, f, t] of partsOf(r)) {
      if (r.h?.includes(day)) continue;
      let place = { f, t, n: t - f + 1 };
      const rest = [];
      let at = -1;   // الموضع المدموج يبقى في مكان أوّل جلسة منه
      for (const p of days[day] || []) {
        if (p.f <= place.t + 1 && p.t >= place.f - 1) {
          if (at < 0) at = rest.length;
          place = { f: Math.min(p.f, place.f), t: Math.max(p.t, place.t), n: p.n + place.n };
        } else rest.push(p);
      }
      rest.splice(at < 0 ? rest.length : at, 0, place);
      days[day] = rest;
    }
  }
  return days;
}

/** «البقرة 142» */
export function verseName(i) {
  const v = QURAN_VERSES[i];
  return v ? `${SURAH_METADATA[v.s - 1].name} ${v.a}` : '';
}
