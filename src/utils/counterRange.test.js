import { describe, it, expect } from 'vitest';
import { counterRange } from './counterRange';

describe('counterRange', () => {
  it('juz range', () => {
    expect(counterRange('juz', 5, 7)).toEqual({ start: 82, end: 141, pages: 60, name: 'الأجزاء 5–7' });
    expect(counterRange('juz', 30, 30)).toMatchObject({ start: 582, end: 604, name: 'الجزء 30' });
  });
  it('surah range, reversed input', () => {
    expect(counterRange('surah', 4, 2)).toMatchObject({ start: 2, end: 106, name: 'البقرة – النساء' });
    expect(counterRange('surah', 1, 1)).toMatchObject({ start: 1, end: 1, pages: 1, name: 'سورة الفاتحة' });
  });
});
