// الآيات التي قُرئت ولم تُحسب (المالك، 2026-12-23): من بعد آخر آية مسجّلة إلى آية البدء الجديدة.
// كل الدوال صافية؛ التخزين في hooks/useMissedVerses.js. الترتيب (i) هو ترتيب الآية في المصحف (pageVerses.js).
import { versesOnPage } from './pageVerses';
import { pageOfVerse } from './versePage';
import { dayKey } from './versesRead';
import { pagesReadSince } from './khatmaPages';
import { counterStart } from './counterStart';
import { QURAN_VERSES } from '../data/quranVerses';

/**
 * أول آية يُبحث فيها عن آخر توقّف، فلا يُقارن قسم يبدأ من 400 بقسم توقّف عند 63:
 * بداية القسم؛ وقسم بلا بداية محفوظة: أول الصفحات المنقورة المتّصلة بصفحته.
 */
export function sectionFloor(counter, pages, since) {
  const value = counter?.value ?? 0;
  const start = counterStart(counter);
  if (start) return versesOnPage(Math.min(start, value))[0]?.i ?? 0;
  const tapped = pagesReadSince(pages, since);
  let page = value;
  while (page > 1 && tapped.has(page - 1)) page -= 1;
  return versesOnPage(page)[0]?.i ?? 0;
}

/** أقرب آية مقروءة قبل before، لا تنزل تحت floor؛ أو null */
export function lastReadBefore(readSet, before, floor = 0) {
  for (let i = before - 1; i >= floor; i--) if (readSet.has(i)) return i;
  return null;
}

/**
 * ما يعرضه سؤال البدء: { last, next } آخر آية مسجّلة والتي بعدها، أو null (لا شيء مسجّل، أو الصفحة مقروءة كلّها).
 * verses: آيات الصفحة وعليها read.
 */
export function lastRecorded(verses, readSet, floor) {
  const unread = verses.filter((v) => !readSet.has(v.i)).pop();
  const i = unread ? lastReadBefore(readSet, unread.i, floor) : null;
  return i === null ? null : { last: verseAt(i), next: verseAt(i + 1) };
}

/** { from, to, count } بين آخر مقروءة وstart، أو null إن لم يفُت شيء. كلّها غير مقروءة، فلا تُحسب آية مرّتين */
export function missedBefore(readSet, start, floor) {
  const i = lastReadBefore(readSet, start, floor);
  if (i === null || i === start - 1) return null;
  return { last: verseAt(i), from: verseAt(i + 1), to: verseAt(start - 1), count: start - i - 1 };
}

export const verseAt = (i) => ({ ...QURAN_VERSES[i], i });

/** { 'YYYY-MM-DD': عدد }: آيات صفحة نُقرت بعد آخر ختمة ليوم نقرها، وغيرها لليوم */
export function daysOf(from, to, pages, since, now = new Date()) {
  const days = {};
  const today = dayKey(now);
  for (let page = pageOfVerse(QURAN_VERSES[from].s, QURAN_VERSES[from].a); ; page++) {
    const verses = versesOnPage(page);
    if (!verses.length || verses[0].i > to) return days;
    const n = verses.filter((v) => v.i >= from && v.i <= to).length;
    const at = pages?.[page];
    const day = at && at > (since || 0) && at <= now.getTime() ? dayKey(new Date(at)) : today;
    if (n) days[day] = (days[day] || 0) + n;
  }
}

/** «آية واحدة»، «آيتان»، «5 آيات»، «72 آية» */
export function versesText(n) {
  if (n === 1) return 'آية واحدة';
  if (n === 2) return 'آيتان';
  const r = n % 100;
  return `${n} ${r >= 3 && r <= 10 ? 'آيات' : 'آية'}`;
}
