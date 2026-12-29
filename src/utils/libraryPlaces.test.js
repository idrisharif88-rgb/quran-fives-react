import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// بيئة node: تخزين بسيط في الذاكرة
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  clear: () => mem.clear(),
};

import { libraryPlaces, placesList, agoText, progressOf } from './libraryPlaces';

const { readPlaces, savePlace, forgetPlace } = libraryPlaces;

const passage = (id, uri, extra = {}) => ({ id, bookUri: uri, book: 'كتاب', vol: 2, page: 49, chapterPath: ['أ', 'ب'], pos: 10, total: 100, ...extra });

describe('libraryPlaces', () => {
  beforeEach(() => localStorage.clear());

  it('يحفظ موضعاً لكلّ كتاب، الأحدث أولاً', () => {
    savePlace(passage(1, 'A'), 1000);
    savePlace(passage(7, 'B'), 2000);
    savePlace(passage(2, 'A'), 3000);
    const list = placesList(readPlaces());
    expect(list.map((p) => p.uri)).toEqual(['A', 'B']);
    expect(list[0]).toMatchObject({ passageId: 2, vol: 2, page: 49, chapter: 'ب', pos: 10, total: 100 });
  });

  it('لا يكتب إن لم يتغيّر المقطع، ولا يحفظ مقطعاً بلا كتاب', () => {
    savePlace(passage(1, 'A'), 1000);
    savePlace(passage(1, 'A'), 5000);
    expect(readPlaces().A.at).toBe(1000);
    savePlace({ id: 3 });
    expect(Object.keys(readPlaces())).toEqual(['A']);
  });

  it('✕ يحذف كتاباً واحداً', () => {
    savePlace(passage(1, 'A'));
    savePlace(passage(2, 'B'));
    forgetPlace('A');
    expect(Object.keys(readPlaces())).toEqual(['B']);
  });

  it('يتحمّل تخزيناً تالفاً', () => {
    localStorage.setItem('quran-fives-library-places-v1', '[1,2]');
    expect(readPlaces()).toEqual({});
  });

  it('الوقت والتقدّم', () => {
    const now = new Date(2026, 11, 21, 12).getTime();
    expect(agoText(now - 10 * 60000, now)).toBe('قبل قليل');
    expect(agoText(new Date(2026, 11, 21, 8).getTime(), now)).toBe('اليوم');
    expect(agoText(new Date(2026, 11, 20, 23).getTime(), now)).toBe('أمس');
    expect(agoText(new Date(2026, 11, 3).getTime(), now)).toBe('3/12');
    expect(progressOf({ pos: 38, total: 100 })).toBe(38);
    expect(progressOf({ pos: 1, total: 1000 })).toBe(2);
    expect(progressOf({})).toBe(null);
  });
});

describe('إعلان الموضع للمزامنة', () => {
  const events = [];
  beforeEach(() => {
    localStorage.clear();
    events.length = 0;
    vi.useFakeTimers();
    vi.stubGlobal('window', { dispatchEvent: (e) => events.push(e.type) });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('تقليب سريع: يُكتب كل موضع فوراً ويُعلَن مرّة واحدة بعد الهدوء', () => {
    for (let id = 1; id <= 10; id++) { savePlace(passage(id, 'A')); vi.advanceTimersByTime(300); }
    expect(readPlaces().A.passageId).toBe(10);
    expect(events).toHaveLength(0);
    vi.advanceTimersByTime(3000);
    expect(events).toHaveLength(1);
  });

  it('حذف موضع يُعلَن فوراً', () => {
    savePlace(passage(1, 'A'));
    forgetPlace('A');
    expect(events).toHaveLength(1);
    vi.advanceTimersByTime(3000);
    expect(events).toHaveLength(1);
  });
});
