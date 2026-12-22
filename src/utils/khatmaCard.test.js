import { describe, expect, it } from 'vitest';
import { khatmaLabel, wrapLines } from './khatmaCard';
import { isToday, shiftDays } from './khatmaDate';
import { formatHijriDay } from './hijriFormat';

const width = (t) => t.length;

describe('khatma card text', () => {
  it('names the khatma', () => {
    expect(khatmaLabel(3)).toBe('الختمة الثالثة');
    expect(khatmaLabel(11)).toBe('الختمة 11');
  });
  it('wraps, and marks cut text', () => {
    expect(wrapLines(width, 'aa bb cc', 5)).toEqual(['aa bb', 'cc']);
    expect(wrapLines(width, 'aa bb cc dd ee', 5, 2)).toEqual(['aa bb', 'cc…']);
    expect(wrapLines(width, '', 5)).toEqual([]);
  });
});

describe('khatma date', () => {
  const monday = new Date(2026, 11, 21, 9, 40).getTime();
  it('Monday 13 Rajab steps back to Sunday 12, same time', () => {
    expect(formatHijriDay(monday)).toBe('الاثنين 13 رجب 1448');
    const sunday = shiftDays(monday, -1);
    expect(formatHijriDay(sunday)).toBe('الأحد 12 رجب 1448');
    expect(new Date(sunday).getHours()).toBe(9);
  });
  it('never passes now', () => {
    const now = new Date(2026, 11, 22, 8, 0).getTime();
    expect(shiftDays(monday, 1, now)).toBe(now);
    expect(isToday(now, now)).toBe(true);
    expect(isToday(monday, now)).toBe(false);
  });
});
