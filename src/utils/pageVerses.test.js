import { describe, it, expect } from 'vitest';
import { versesOnPage, verseOrder, versesBetween } from './pageVerses';
import { addRead, normalizeRead, dayKey } from './versesRead';

describe('pageVerses', () => {
  it('الصفحة 1 هي الفاتحة كاملة، والصفحة 2 تبدأ بأوّل البقرة', () => {
    expect(versesOnPage(1).map((v) => `${v.s}:${v.a}`)).toEqual(['1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7']);
    expect(versesOnPage(2)[0]).toMatchObject({ s: 2, a: 1, i: 7 });
  });
  it('الصفحات متتابعة بلا فجوة ولا تكرار، وآخرها الناس', () => {
    let next = 0;
    for (let p = 1; p <= 604; p += 1) {
      const vs = versesOnPage(p);
      expect(vs.length).toBeGreaterThan(0);
      expect(vs[0].i).toBe(next);
      next = vs[vs.length - 1].i + 1;
    }
    expect(next).toBe(6236);
    expect(versesOnPage(605)).toEqual([]);
  });
  it('العدّ شامل للطرفين ولا يقلّ عن صفر', () => {
    expect(versesBetween(verseOrder(2, 6), verseOrder(2, 16))).toBe(11);
    expect(versesBetween(verseOrder(1, 7), verseOrder(2, 1))).toBe(2);
    expect(versesBetween(10, 5)).toBe(0);
  });
});

describe('versesRead', () => {
  it('يجمع على اليوم نفسه ويرفض التالف', () => {
    const d = dayKey(new Date(2026, 11, 6));
    expect(d).toBe('2026-12-06');
    expect(addRead(addRead({}, d, 5), d, 7)).toEqual({ [d]: 12 });
    expect(addRead({}, d, 0)).toEqual({});
    expect(normalizeRead({ [d]: 3, bad: 2, '2026-12-07': -1 })).toEqual({ [d]: 3 });
  });
});

describe('readStats', () => {
  it('يحسب اليوم والأسبوع والشهر والمجموع والأيام المتتالية', async () => {
    const { readStats } = await import('./versesRead');
    const s = readStats({ '2026-12-06': 10, '2026-12-05': 4, '2026-12-04': 6, '2026-12-01': 3, '2026-11-20': 50 }, '2026-12-06');
    expect(s).toMatchObject({ today: 10, week: 23, month: 23, total: 73, streak: 3, best: { day: '2026-11-20', n: 50 } });
    expect(s.last7.map((d) => d.n)).toEqual([0, 3, 0, 0, 6, 4, 10]);
    expect(s.history[0]).toEqual({ day: '2026-12-06', n: 10 });
    expect(readStats({ '2026-12-05': 2 }, '2026-12-06').streak).toBe(1);
    expect(readStats({}, '2026-12-06')).toMatchObject({ total: 0, streak: 0, best: null });
  });
});

describe('removeDays / readShareText', () => {
  it('يحذف الأيام المختارة وحدها ويكتب الملخّص', async () => {
    const { removeDays, readShareText } = await import('./versesRead');
    expect(removeDays({ '2026-12-06': 3, '2026-12-05': 4 }, ['2026-12-05'])).toEqual({ '2026-12-06': 3 });
    expect(removeDays({ '2026-12-06': 3 }, [])).toEqual({ '2026-12-06': 3 });
    const text = readShareText({ today: 23, week: 82, month: 82, total: 97, streak: 3 });
    expect(text).toContain('قرأتُ اليوم 23 آية');
    expect(text).toContain('🔥 3');
    expect(readShareText({ today: 1, week: 1, month: 1, total: 1, streak: 1 })).not.toContain('🔥');
  });
});
