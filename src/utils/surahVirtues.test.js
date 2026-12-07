import { describe, it, expect } from 'vitest';
import rows from '../data/surahVirtues.json';
import { verseRanges, virtuesForVerses, surahCounts, filterVirtues, sourceLabel, versesLabel } from './surahVirtues';

describe('surahVirtues', () => {
  it('يقرأ المقاطع، ومنها آية من سورة أخرى', () => {
    expect(verseRanges({ s: 2, a: '1-4, 255-257' })).toEqual([{ s: 2, from: 1, to: 4 }, { s: 2, from: 255, to: 257 }]);
    expect(verseRanges({ s: 112, a: '112:2, 24:35' })).toEqual([{ s: 112, from: 2, to: 2 }, { s: 24, from: 35, to: 35 }]);
    expect(verseRanges({ s: 1, a: '' })).toEqual([]);
  });

  it('كل سطر في البيانات صالح: سورة 1–114، مقاطع أرقام، نصّ ≤ 30 كلمة', () => {
    rows.forEach((row) => {
      expect(row.s).toBeGreaterThanOrEqual(1);
      expect(row.s).toBeLessThanOrEqual(114);
      verseRanges(row).forEach((r) => {
        expect(Number.isInteger(r.from) && r.from >= 1 && r.to >= r.from).toBe(true);
      });
      expect(row.t.split(/\s+/).length).toBeLessThanOrEqual(30);
    });
  });

  it('بطاقة فيها آية الكرسي تجد خواصها وخواص البقرة كاملة', () => {
    const { verses, whole } = virtuesForVerses(rows, [{ s: 2, a: 255 }]);
    expect(verses.length).toBeGreaterThan(10);
    expect(whole.every((r) => r.s === 2 && !r.a)).toBe(true);
    expect(virtuesForVerses(rows, [{ s: 24, a: 35 }]).verses.some((r) => r.s === 112)).toBe(true);
  });

  it('العدّ والتصفية والبحث بلا تشكيل', () => {
    expect(surahCounts(rows).reduce((n, c) => n + c.count, 0)).toBe(rows.length);
    expect(filterVirtues(rows, { filter: 'whole' }).every((r) => !r.a)).toBe(true);
    expect(filterVirtues(rows, { query: 'العَيْن' }).length).toBeGreaterThan(0);
  });

  it('النصوص', () => {
    expect(sourceLabel({ v: 1, p: '207–208' })).toBe('ج١ · ص ٢٠٧–٢٠٨');
    expect(versesLabel({ a: '' })).toBe('السورة كاملة');
    expect(versesLabel({ a: '255' })).toBe('الآية ٢٥٥');
    expect(versesLabel({ a: '1-4, 255-257' })).toBe('الآيات ١–٤، ٢٥٥–٢٥٧');
  });
});
