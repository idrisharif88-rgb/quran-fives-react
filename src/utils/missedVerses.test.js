import { describe, it, expect } from 'vitest';
import { daysOf, lastRecorded, missedBefore, sectionFloor, versesText } from './missedVerses';
import { verseOrder, versesOnPage } from './pageVerses';
import { addRange, readSince, removeRange } from './readRanges';
import { addDays } from './versesRead';

const at = (s, a) => verseOrder(s, a);
const DAY1 = new Date(2026, 11, 22, 22).getTime();
const NOW = new Date(2026, 11, 23, 10);
const read = (...pairs) => readSince(pairs.reduce((s, [f, t], k) => addRange(s, f, t, 5, `r${k}`), {}), 0);

describe('missedVerses', () => {
  const stopped = read([at(3, 101), at(3, 108)]);

  it('counts exactly the verses between the last stop and the new start', () => {
    const gap = missedBefore(stopped, at(3, 181), 0);
    expect(gap.count).toBe(72);
    expect([gap.last.a, gap.from.a, gap.to.a]).toEqual([108, 109, 180]);
  });
  it('asks nothing when the start follows the last stop, or nothing was recorded', () => {
    expect(missedBefore(stopped, at(3, 109), 0)).toBeNull();
    expect(missedBefore(new Set(), at(3, 181), 0)).toBeNull();
  });
  it('uses the nearest stop, so a verse read already is never in the gap', () => {
    const set = read([at(3, 101), at(3, 108)], [at(3, 150), at(3, 160)]);
    const gap = missedBefore(set, at(3, 181), 0);
    expect(gap.count).toBe(20);
    for (let i = gap.from.i; i <= gap.to.i; i++) expect(set.has(i)).toBe(false);
  });
  it('crosses a surah', () => {
    const gap = missedBefore(stopped, at(4, 1), 0);
    expect(gap.count).toBe(92);
    expect(gap.to).toMatchObject({ s: 3, a: 200 });
  });
  it('does not compare a section with another one', () => {
    const floor = sectionFloor({ value: 405, start: 400 }, {}, null);
    expect(floor).toBe(versesOnPage(400)[0].i);
    expect(missedBefore(stopped, versesOnPage(405)[0].i, floor)).toBeNull();
  });
  it('a section with no saved start looks back only through its tapped pages', () => {
    const tapped = Object.fromEntries([63, 64, 65].map((p) => [p, 10]));
    expect(sectionFloor({ value: 66 }, tapped, null)).toBe(versesOnPage(63)[0].i);
    expect(sectionFloor({ value: 66 }, tapped, 50)).toBe(versesOnPage(66)[0].i);
    expect(sectionFloor({ value: 0 }, {}, null)).toBe(0);
  });
  it('shows the last recorded verse, also inside the same page', () => {
    const page = versesOnPage(64);
    expect(lastRecorded(versesOnPage(74), stopped, 0)).toMatchObject({ last: { a: 108 }, next: { a: 109 } });
    expect(lastRecorded(page, read([page[0].i, page[2].i]), 0).next.i).toBe(page[3].i);
    expect(lastRecorded(page, read([page[0].i, page.at(-1).i]), 0)).toBeNull();
    expect(lastRecorded(page, new Set(), 0)).toBeNull();
  });
  it('gives each page to the day it was tapped, and the total is kept', () => {
    const days = daysOf(at(3, 109), at(3, 180), { 64: DAY1, 65: NOW.getTime() - 1 }, null, NOW);
    expect(days).toEqual({ '2026-12-22': versesOnPage(64).length, '2026-12-23': 72 - versesOnPage(64).length });
    expect(daysOf(at(3, 109), at(3, 180), { 64: DAY1 }, DAY1 + 1, NOW)).toEqual({ '2026-12-23': 72 });
    expect(daysOf(at(114, 1), at(114, 6), {}, null, NOW)).toEqual({ '2026-12-23': 6 });
  });
  it('undo returns both stores to what they were', () => {
    const days = { '2026-12-22': 7, '2026-12-23': 65 };
    const before = { '2026-12-23': 5 };
    expect(addDays(addDays(before, days), days, -1)).toEqual(before);
    expect(removeRange(addRange({}, 1, 2, 3, 'x'), 'x')).toEqual({});
  });
  it('writes the number in Arabic', () => {
    expect([1, 2, 5, 11, 72, 103].map(versesText)).toEqual(['آية واحدة', 'آيتان', '5 آيات', '11 آية', '72 آية', '103 آيات']);
  });
});
