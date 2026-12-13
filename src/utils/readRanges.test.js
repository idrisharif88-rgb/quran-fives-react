import { describe, it, expect } from 'vitest';
import { addRange, normalizeRanges, readSince } from './readRanges';

describe('readRanges', () => {
  it('adds a range and reads verses after a time', () => {
    let s = addRange({}, 10, 12, 1000, 'a');
    s = addRange(s, 20, 20, 3000, 'b');
    expect([...readSince(s, 0)].sort((x, y) => x - y)).toEqual([10, 11, 12, 20]);
    expect([...readSince(s, 2000)]).toEqual([20]);
  });
  it('refuses a stop before the start', () => {
    expect(addRange({}, 5, 4, 1, 'x')).toEqual({});
  });
  it('drops bad entries', () => {
    expect(normalizeRanges({ a: { f: 1, t: 2, at: 1 }, b: { f: 3, t: 1, at: 1 }, c: null })).toEqual({ a: { f: 1, t: 2, at: 1 } });
    expect(normalizeRanges([1])).toEqual({});
  });
  it('keeps the newest when over the cap', () => {
    let s = Object.fromEntries(Array.from({ length: 3000 }, (_, i) => [`k${i}`, { f: i, t: i, at: i + 1 }]));
    for (let i = 3000; i < 3005; i++) s = addRange(s, i, i, i + 1, `k${i}`);
    expect(Object.keys(s)).toHaveLength(3000);
    expect(s.k0).toBeUndefined();
    expect(s.k3004).toBeDefined();
  });
});
