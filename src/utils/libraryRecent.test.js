import { describe, it, expect, beforeEach } from 'vitest';
import { createRecent, libraryRecent, LIBRARY_RECENT_KEY } from './libraryRecent';
import { SESSION_STORAGE_KEYS } from './deviceData';

const { readRecent, rememberSearch, forgetSearches, clearSearches } = libraryRecent;

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
};

describe('libraryRecent', () => {
  beforeEach(() => localStorage.clear());
  it('keeps every search, newest first, without duplicates', () => {
    ['أ', 'ب', 'ج', 'د', 'ه', 'و', 'ز'].forEach(rememberSearch);
    rememberSearch('ه');
    expect(readRecent()).toEqual(['ه', 'ز', 'و', 'د', 'ج', 'ب', 'أ']);
  });
  it('deletes one, several, or all', () => {
    ['أ', 'ب', 'ج', 'د'].forEach(rememberSearch);
    expect(forgetSearches(['ب'])).toEqual(['د', 'ج', 'أ']);
    expect(forgetSearches(['د', 'أ'])).toEqual(['ج']);
    expect(clearSearches()).toEqual([]);
    expect(readRecent()).toEqual([]);
  });
  it('ignores empty text and broken storage', () => {
    localStorage.setItem(LIBRARY_RECENT_KEY, '{oops');
    expect(rememberSearch('  ')).toEqual([]);
  });
  it('two sections never share their searches', () => {
    const other = createRecent('quran-fives-malazim-recent-v1');
    rememberSearch('أ');
    other.rememberSearch('ب');
    expect(readRecent()).toEqual(['أ']);
    expect(other.readRecent()).toEqual(['ب']);
    expect(SESSION_STORAGE_KEYS).toContain('quran-fives-malazim-recent-v1');
    expect(SESSION_STORAGE_KEYS).toContain('quran-fives-malazim-places-v1');
  });
  it('is wiped on sign-out', () => {
    expect(SESSION_STORAGE_KEYS).toContain(LIBRARY_RECENT_KEY);
  });
});
