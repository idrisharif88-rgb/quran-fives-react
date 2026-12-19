import { describe, it, expect } from 'vitest';
import { markAyahEnds } from './mushafLayout';

describe('markAyahEnds', () => {
  it('marks only the last word of each verse, across lines', () => {
    const w = (glyph, verse) => ({ glyph, verse });
    const out = markAyahEnds([
      { k: 's', s: 2 },
      { k: 't', words: [w('a', '2:6'), w('b', '2:6')] },
      { k: 't', words: [w('c', '2:6'), w('d', '2:7')] },
    ]);
    expect(out[0]).toEqual({ k: 's', s: 2 });
    expect(out.slice(1).flatMap((l) => l.words).filter((x) => x.ayahEnd).map((x) => x.glyph)).toEqual(['c', 'd']);
  });
});
