import { describe, it, expect } from 'vitest';
import { normalizeArabic, highlightParts, placeLabel, counted, COUNTED } from './libraryText';

describe('libraryText', () => {
  it('normalizes like the server', () => {
    expect(normalizeArabic('الصَّلاةُ إلى')).toBe('الصلاه الي');
  });
  it('highlights words that contain a search term, ignoring tashkeel', () => {
    const hits = highlightParts('فليبدأ بالصلاة على محمد', 'الصَّلاة').filter((p) => p.hit).map((p) => p.text);
    expect(hits).toEqual(['بالصلاة']);
  });
  it('does not light up longer words that only contain the term', () => {
    const hits = highlightParts('عليه السلام على محمد وآله', 'على محمد وآل').filter((p) => p.hit).map((p) => p.text);
    expect(hits).toEqual(['على', 'محمد', 'وآله']);
  });
  it('lights up prefixed forms', () => {
    const hits = highlightParts('للصلاة وبالصلاة صلاة', 'الصلاة').filter((p) => p.hit).map((p) => p.text);
    expect(hits).toEqual(['للصلاة', 'وبالصلاة']);
  });
  it('keeps the text intact', () => {
    const t = 'قال: من كانت له  حاجة';
    expect(highlightParts(t, 'حاجه').map((p) => p.text).join('')).toBe(t);
  });
  it('agrees numbers with their noun', () => {
    expect(counted(1, COUNTED.results)).toBe('نتيجة واحدة');
    expect(counted(2, COUNTED.books)).toBe('كتابان');
    expect(counted(10, COUNTED.results)).toBe('10 نتائج');
    expect(counted(13, COUNTED.books)).toBe('13 كتاباً');
    expect(counted(4236, COUNTED.results)).toBe('4236 نتيجة');
    expect(counted(105, COUNTED.results)).toBe('105 نتائج');
  });
  it('drops volume 0', () => {
    expect(placeLabel({ vol: 2, page: 493 })).toBe('ج 2، ص 493');
    expect(placeLabel({ vol: 0, page: 594 })).toBe('ص 594');
  });
});
