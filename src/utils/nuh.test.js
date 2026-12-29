import { describe, expect, it } from 'vitest';
import { NUH_TIMES, lastNights, normalizeNuh, normalizeTimes, nuhAlerts, nuhProgress, toggleNight } from './nuh';
import { addDays } from './hifzSchedule';

const T = '2026-12-30';
const many = (n) => ({ nights: Object.fromEntries(Array.from({ length: n }, (_, k) => [addDays(T, -k), 1])) });

describe('nuh', () => {
  it('counts readings to 365; a missed night only moves the end', () => {
    expect(nuhProgress({ nights: {} }, T)).toEqual({ count: 0, left: 365, done: false, endsOn: addDays(T, 364) });
    expect(nuhProgress(many(1), T).endsOn).toBe(addDays(T, 364));
    expect(nuhProgress(many(365), T)).toEqual({ count: 365, left: 0, done: true, endsOn: null });
  });

  it('marks and unmarks a night, and drops broken entries', () => {
    const on = toggleNight({ nights: {} }, T);
    expect(on.nights[T]).toBe(1);
    expect(toggleNight(on, T).nights).toEqual({});
    expect(normalizeNuh({ nights: { x: 1, [T]: 1, '2026-12-01': 0 } }).nights).toEqual({ [T]: 1 });
  });

  it('shows read, missed, tonight, and the nights before starting', () => {
    const s = { nights: { [addDays(T, -3)]: 1, [addDays(T, -1)]: 1 } };
    expect(lastNights(s, T, 5).map((n) => n.state)).toEqual(['before', 'read', 'missed', 'read', 'open']);
  });

  it('reminds at 20:30 and rings at 22:00 only while tonight is unread', () => {
    const now = new Date(2026, 11, 29, 19, 0);
    const list = nuhAlerts({ nights: {} }, NUH_TIMES, now);
    expect(list).toHaveLength(60);
    expect(new Set(list.map((a) => a.id)).size).toBe(60);
    expect(list.slice(0, 2).map((a) => [new Date(a.at).getHours(), a.exact])).toEqual([[20, false], [22, true]]);
    expect(new Date(nuhAlerts({ nights: { [T]: 1 } }, NUH_TIMES, now)[0].at).getDate()).toBe(30);
    expect(nuhAlerts({ nights: {} }, NUH_TIMES, new Date(2026, 11, 29, 21, 0))[0].exact).toBe(true);
    expect(nuhAlerts(many(365), NUH_TIMES, now)).toEqual([]);
  });

  it('a backup after midnight still belongs to the same night', () => {
    const now = new Date(2026, 11, 29, 19, 0);
    const list = nuhAlerts({ nights: { [T]: 1 } }, { reminder: '20:30', backup: '00:30' }, now);
    expect(list.some((a) => a.at < new Date(2026, 11, 30, 18).getTime())).toBe(false);
  });

  it('keeps valid times only', () => {
    expect(normalizeTimes({ reminder: '21:15', backup: '99:00' })).toEqual({ reminder: '21:15', backup: '22:00' });
  });
});
