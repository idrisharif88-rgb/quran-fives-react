import { describe, expect, it } from 'vitest';
import { placesByDay, verseName } from './readPlaces';
import { addRange, hideDays, markCleared, readSince } from './readRanges';
import { verseOrder } from './pageVerses';
import { dayParts, daysOf } from './missedVerses';

const at = (d, h) => new Date(2026, 11, d, h).getTime();
const o = verseOrder;

describe('placesByDay', () => {
  it('joins sessions that continue each other and keeps separate places apart', () => {
    let s = addRange({}, o(2, 142), o(2, 200), at(29, 8), 'a');
    s = addRange(s, o(18, 1), o(18, 110), at(29, 12), 'b');
    s = addRange(s, o(2, 201), o(2, 252), at(29, 20), 'c');
    s = addRange(s, o(2, 1), o(2, 141), at(28, 9), 'd');
    const days = placesByDay(s);
    expect(days['2026-12-29'].map((p) => [verseName(p.f), verseName(p.t), p.n])).toEqual([['البقرة 142', 'البقرة 252', 111], ['الكهف 1', 'الكهف 110', 110]]);
    expect(days['2026-12-28']).toHaveLength(1);
  });

  it('counts a verse read twice twice, like the day total', () => {
    const s = addRange(addRange({}, 10, 19, at(29, 8), 'a'), 15, 24, at(29, 9), 'b');
    expect(placesByDay(s)['2026-12-29']).toEqual([{ f: 10, t: 24, n: 20 }]);
  });

  it('puts missed verses on the days they were read', () => {
    const pages = { 3: at(28, 9) };
    const now = new Date(2026, 11, 29, 10);
    const parts = dayParts(o(2, 6), o(2, 20), pages, 0, now);
    expect(parts).toEqual([['2026-12-28', o(2, 6), o(2, 16)], ['2026-12-29', o(2, 17), o(2, 20)]]);
    expect(daysOf(o(2, 6), o(2, 20), pages, 0, now)).toEqual({ '2026-12-28': 11, '2026-12-29': 4 });
    const days = placesByDay(addRange({}, o(2, 6), o(2, 20), now.getTime(), 'm', parts));
    expect(Object.keys(days).sort()).toEqual(['2026-12-28', '2026-12-29']);
  });

  it('clearing the khatma progress keeps the log; a deleted day stays deleted', () => {
    const s = addRange({}, 10, 19, at(29, 8), 'a');
    expect(readSince(markCleared(s)).size).toBe(0);
    expect(placesByDay(markCleared(s))['2026-12-29']).toHaveLength(1);
    const after = addRange(hideDays(s, ['2026-12-29']), 30, 31, at(29, 9), 'b');
    expect(placesByDay(after)['2026-12-29']).toEqual([{ f: 30, t: 31, n: 2 }]);
  });
});
