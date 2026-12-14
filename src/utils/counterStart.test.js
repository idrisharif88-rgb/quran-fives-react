import { describe, it, expect } from 'vitest';
import { counterStart, stepDownValue } from './counterStart';

describe('counter start page', () => {
  it('old counters without a start keep 0 as their floor', () => {
    expect(counterStart({ value: 5 })).toBe(0);
    expect(stepDownValue({ value: 1 })).toBe(0);
    expect(stepDownValue({ value: 0 })).toBe(null);
  });
  it('«−» stops at the start page', () => {
    expect(stepDownValue({ value: 402, start: 400 })).toBe(401);
    expect(stepDownValue({ value: 400, start: 400 })).toBe(null);
    expect(stepDownValue({ value: 390, start: 400 })).toBe(null);
  });
  it('reset goes to the start page', () => {
    expect(counterStart({ value: 450, start: 400 })).toBe(400);
  });
});
