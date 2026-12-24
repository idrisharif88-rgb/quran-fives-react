import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KEPT_FIELDS, LIVE_FIELDS, mergeLive } from './liveSync';

const P = 'quran-fives-khatma-pages-v1';
const state = (over = {}) => ({
  currentIndex: 5, viewMode: 'khmasiyat', isNightMode: false, activeNightCounterId: 'a',
  nightCounters: [{ id: 'a', value: 10 }], fontSize: 38, localStores: { [P]: { 9: 1 } }, ...over,
});

describe('live sync', () => {
  it('takes the pages and counter another device wrote, and has nothing to upload', () => {
    const remote = state({ nightCounters: [{ id: 'a', value: 12 }], localStores: { [P]: { 9: 1, 10: 2 } } });
    const { state: next, changed, push } = mergeLive(state(), state(), remote, 'remote');
    expect(next.localStores[P]).toEqual({ 9: 1, 10: 2 });
    expect(changed).toEqual(['nightCounters']);
    expect(push).toBe(false);
  });

  it("keeps this device's place on screen, and a place alone is never uploaded back", () => {
    const remote = state({ currentIndex: 900, viewMode: 'night-counter', isNightMode: true, activeNightCounterId: 'b' });
    const { state: next, changed, push } = mergeLive(state(), state({ currentIndex: 7 }), remote, 'remote');
    expect(next).toMatchObject({ currentIndex: 7, viewMode: 'khmasiyat', isNightMode: false, activeNightCounterId: 'a' });
    expect(changed).toEqual([]);
    expect(push).toBe(false);
  });

  it('keeps reading done on both devices, and uploads the result', () => {
    const local = state({ localStores: { [P]: { 9: 1, 50: 3 } } });
    const remote = state({ localStores: { [P]: { 9: 1, 10: 2 } } });
    const { state: next, push } = mergeLive(state(), local, remote, 'remote');
    expect(next.localStores[P]).toEqual({ 9: 1, 10: 2, 50: 3 });
    expect(push).toBe(true);
  });

  it('App gives a setter for every live field', () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    const setters = app.slice(app.indexOf('liveSetters: {'), app.indexOf('useAppSnapshot({'));
    for (const f of LIVE_FIELDS) expect(setters).toMatch(new RegExp(`\\bset${f[0].toUpperCase()}${f.slice(1)}\\b`));
    expect(KEPT_FIELDS.every((f) => !LIVE_FIELDS.includes(f))).toBe(true);
  });
});
