import { describe, expect, it } from 'vitest';
import { swipeAxis, swipeOffset, swipeResult } from './swipeDecision';

const both = { next: true, prev: true };
describe('swipeDecision', () => {
  it('right is next, left is previous, like the fives card', () => {
    expect(swipeResult(80, both)).toBe('next');
    expect(swipeResult(-80, both)).toBe('prev');
  });
  it('a short pull or a missing page goes back', () => {
    expect(swipeResult(59, both)).toBe(null);
    expect(swipeResult(200, { next: false, prev: true })).toBe(null);
    expect(swipeOffset(100, { next: false, prev: true })).toBe(20);
  });
  it('scrolling is never taken for a swipe', () => {
    expect(swipeAxis(4, 5)).toBe(null);
    expect(swipeAxis(30, 40)).toBe('y');
    expect(swipeAxis(30, 25)).toBe('y');
    expect(swipeAxis(40, 10)).toBe('x');
  });
});
