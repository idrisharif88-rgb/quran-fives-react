import { describe, expect, it } from 'vitest';
import { mergeKhitma } from './khitmaSync';

const k = (id, timestamp, intention = '') => ({ id, timestamp, intention });
const A = k('a', 1), B = k('b', 2), C = k('c', 3), D = k('d', 4);

describe('mergeKhitma', () => {
  it('no local change: the server copy wins', () => {
    expect(mergeKhitma([A], [A], [A, B])).toEqual([A, B]);
    expect(mergeKhitma([A], [A], [])).toEqual([]);
  });
  it('a khitma added offline stays, beside one added elsewhere, in date order', () => {
    expect(mergeKhitma([A], [A, C], [A, B, D])).toEqual([A, B, C, D]);
  });
  it('offline edits and deletes reach the result', () => {
    expect(mergeKhitma([A, B], [k('a', 1, 'new'), B], [A, B, C])).toEqual([k('a', 1, 'new'), B, C]);
    expect(mergeKhitma([A, B], [B], [A, B])).toEqual([B]);
  });
  it('deleted elsewhere stays deleted; an edit beats a delete', () => {
    expect(mergeKhitma([A, B], [A, B, C], [B])).toEqual([B, C]);
    expect(mergeKhitma([A], [], [k('a', 1, 'edited')])).toEqual([k('a', 1, 'edited')]);
  });
  it('edited on both sides: this device wins', () => {
    expect(mergeKhitma([A], [k('a', 1, 'here')], [k('a', 1, 'there')])).toEqual([k('a', 1, 'here')]);
  });
});
