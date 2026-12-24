import { describe, expect, it } from 'vitest';
import { currentNight, fillUnanswered, nightName, nightStats, normalizeNights, setAnswer, setStart, unansweredNights } from './nightPrayer';
import { monthOf, nextMonth, nightDate, previousMonth } from './nightCalendar';
import { alarmDays, normalizeAlarm } from './nightAlarm';

const TODAY = '2026-12-24';   // الخميس
const empty = { start: null, nights: {} };

describe('nights', () => {
  it('Saturday evening is ليلة الأحد, and so is Sunday before dawn', () => {
    expect(currentNight(new Date(2026, 11, 12, 17, 59))).toBe('2026-12-12');
    expect(currentNight(new Date(2026, 11, 12, 18, 0))).toBe('2026-12-13');
    expect(currentNight(new Date(2026, 11, 13, 4, 0))).toBe('2026-12-13');
    expect(nightName('2026-12-13')).toBe('ليلة الأحد');
  });

  it("the owner's own twelve nights: 11 prayed, one qada, no break", () => {
    let s = setStart(empty, '2026-12-13');
    s = setAnswer(s, TODAY, 'p');
    expect(unansweredNights(s, TODAY)).toHaveLength(11);
    s = setAnswer(fillUnanswered(s, TODAY), '2026-12-22', 'q');
    expect(nightStats(s, TODAY)).toEqual({ streak: 12, prayed: 11, qada: 1, missed: 0 });
  });

  it('a missed or unanswered past night breaks the run; the current one does not', () => {
    const all = fillUnanswered(setStart(empty, '2026-12-20'), TODAY);
    expect(nightStats(all, TODAY).streak).toBe(4);
    expect(nightStats(setAnswer(all, '2026-12-22', 'm'), TODAY).streak).toBe(1);
    expect(nightStats(setAnswer(all, '2026-12-22', null), TODAY)).toMatchObject({ streak: 1, missed: 0 });
    expect(nightStats(setAnswer(all, TODAY, 'm'), TODAY)).toMatchObject({ streak: 0, missed: 1 });
  });

  it('the first answer sets the start; filling never overwrites an answer', () => {
    expect(setAnswer(empty, TODAY, 'p').start).toBe(TODAY);
    const s = { start: '2026-12-22', nights: { '2026-12-22': 'm' } };
    expect(fillUnanswered(s, TODAY).nights).toEqual({ '2026-12-22': 'm', '2026-12-23': 'p' });
  });

  it('drops what it cannot read', () => {
    expect(normalizeNights(null)).toEqual(empty);
    expect(normalizeNights({ start: 'x', nights: { bad: 'p', '2026-12-13': 'z', '2026-12-14': 'q' } })).toEqual({ start: null, nights: { '2026-12-14': 'q' } });
  });
});

describe('calendar', () => {
  it("follows the owner's moon table", () => {
    const m = monthOf('2026-12-13');
    expect(m).toMatchObject({ title: 'رجب 1448', first: '2026-12-09', offset: 3 });
    expect(m.days).toHaveLength(30);
    expect(nightDate('2026-12-13')).toBe('5 رجب');
  });

  it('pages both ways without a gap, and past the table', () => {
    let m = monthOf('2026-12-13');
    for (let i = 0; i < 14; i += 1) {
      const next = nextMonth(m);
      expect(next.first <= next.last && next.last > m.last).toBe(true);
      expect(next.days.some((d) => d.key > m.last)).toBe(true);
      m = next;
    }
    for (let i = 0; i < 24; i += 1) { const p = previousMonth(m); expect(p.first < m.first).toBe(true); m = p; }
  });
});

describe('alarm', () => {
  it('rings on the morning of its night; an evening time rings the day before', () => {
    expect(alarmDays({ time: '03:45', nights: [0, 4] })).toEqual([1, 5]);
    expect(alarmDays({ time: '23:30', nights: [0, 4] })).toEqual([4, 7]);
  });

  it('falls back to a safe setting', () => {
    expect(normalizeAlarm({ time: '99:00' })).toEqual({ time: '03:45', nights: [0, 1, 2, 3, 4, 5, 6], last: null });
  });
});
