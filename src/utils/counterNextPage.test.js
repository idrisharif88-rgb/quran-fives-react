import { expect, it } from 'vitest';
import { nextCounterPage } from './counterNextPage';

it('the next page stops at the target and at the end of the mushaf', () => {
  expect(nextCounterPage({ value: 62, limit: null })).toBe(63);
  expect(nextCounterPage({ value: 62, limit: 63 })).toBe(63);
  expect(nextCounterPage({ value: 63, limit: 63 })).toBe(null);
  expect(nextCounterPage({ value: 604, limit: null })).toBe(null);
});
