import { describe, it, expect } from 'vitest';
import { rangeOf, filledValue, rangeFields } from './counterRangeEdit';
import { counterRange } from './counterRange';

const juz = (from, to) => ({ mode: 'juz', from, to });
const pages = (r) => counterRange(r.mode, r.from, r.to);
const r1318 = juz(13, 18);
const p = pages(r1318);
const saved = { id: 'c', name: 'مراجعتي', value: p.start + 30, start: p.start, limit: p.end, range: r1318 };

describe('rangeOf', () => {
  it('returns the saved range whatever the name', () => expect(rangeOf(saved)).toEqual(r1318));
  it('recovers old counters from their filled name', () => {
    for (const r of [r1318, juz(30, 30), { mode: 'surah', from: 2, to: 4 }, { mode: 'surah', from: 36, to: 36 }]) {
      expect(rangeOf({ name: pages(r).name, limit: pages(r).end })).toEqual(r);
    }
  });
  it('is null for a plain counter, a changed target or a broken range', () => {
    expect(rangeOf({ name: 'العداد', limit: null })).toBeNull();
    expect(rangeOf(undefined)).toBeNull();
    expect(rangeOf({ ...saved, limit: p.end - 1 })).toBeNull();
    expect(rangeOf({ ...saved, range: juz(0, 99) })).toBeNull();
  });
});

describe('filledValue', () => {
  it('keeps the page when only the end changes', () => expect(filledValue(saved, pages(juz(13, 20)))).toBe(saved.value));
  it('goes to the start when the page falls outside', () => expect(filledValue(saved, pages(juz(20, 22)))).toBe(pages(juz(20, 22)).start));
  it('a counter without a range starts at the range start', () => expect(filledValue({ value: 300, limit: null }, p)).toBe(p.start));
});

describe('rangeFields', () => {
  it('keeps the range start when the page is unchanged', () => {
    const next = juz(13, 20);
    expect(rangeFields(saved, { value: saved.value, limit: pages(next).end, picked: next })).toEqual({ start: p.start, range: next });
    expect(rangeFields(saved, { value: saved.value, limit: saved.limit, picked: null })).toEqual({ start: p.start, range: r1318 });
  });
  it('a typed page is the start, as before', () => {
    expect(rangeFields(saved, { value: 250, limit: saved.limit, picked: null })).toEqual({ start: 250, range: r1318 });
    expect(rangeFields({ value: 5, limit: null }, { value: 5, limit: 100, picked: null })).toEqual({ start: 5, range: null });
  });
  it('a target typed by hand drops the range', () => {
    expect(rangeFields(saved, { value: 250, limit: 300, picked: r1318 }).range).toBeNull();
  });
});
