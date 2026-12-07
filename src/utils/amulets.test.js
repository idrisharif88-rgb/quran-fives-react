import { describe, expect, it } from 'vitest';
import { filterAmulets, parseVerseRef, verseRefLabel } from './amulets';

const rows = [
  { title: 'رسم يس', use: 'شفاء المريض', how: 'يُكتب ويُشرب', c: ['shifa'] },
  { title: 'حرز الحفظ', use: 'حفظ من العدو', how: 'يُحمل', c: ['hifz'] },
];

describe('amulets', () => {
  it('filters by category and query', () => {
    expect(filterAmulets(rows, { filter: 'hifz' })).toHaveLength(1);
    expect(filterAmulets(rows, { query: 'يشرب' })[0].title).toBe('رسم يس');
    expect(filterAmulets(rows, {})).toHaveLength(2);
  });
  it('parses verse refs', () => {
    expect(parseVerseRef('2:255')).toEqual({ s: 2, a: 255 });
    expect(parseVerseRef('36:')).toEqual({ s: 36, a: null });
    expect(verseRefLabel('2:255', 'البقرة')).toBe('البقرة ٢٥٥');
    expect(verseRefLabel('36:', 'يس')).toBe('يس');
  });
});
