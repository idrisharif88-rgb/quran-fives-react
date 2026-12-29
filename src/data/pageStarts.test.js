import { describe, expect, it } from 'vitest';
import { PAGE_STARTS } from './pageStarts';

describe('PAGE_STARTS', () => {
  it('holds one verse per page: a short first verse never carries the second (owner, 2026-12-29)', () => {
    expect(PAGE_STARTS).toHaveLength(604);
    expect(PAGE_STARTS.filter((p) => /[﴿﴾]/.test(p.t)).map((p) => p.page)).toEqual([]);
  });
});
