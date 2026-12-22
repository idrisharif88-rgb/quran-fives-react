import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SNAPSHOT_FIELDS, buildAppSnapshot } from './appSnapshot';
import { initialAppState } from './initialAppState';

const OUTSIDE = { verseNotes: {}, hifz: null, hifzContacts: {}, ijazat: [], isNightMode: false, accentTheme: 'green' };   // تتحقّق منها خطّافاتها

describe('initialAppState', () => {
  it('an empty phone starts with the defaults', () => {
    const s = initialAppState({});
    expect(s).toMatchObject({
      currentIndex: 0, viewMode: 'khmasiyat', stepSize: 5, fontSize: 38, fontWeight: 'bold', fontColor: 'darkgreen', mushafPage: 1,
      stopwatchTargetSeconds: 60, stopwatchTargetInput: '60', stopwatchBestAvgMs: null, activeAyahTest: null, sessions: [],
      nightCounters: [{ id: 'counter-1', name: 'العداد', value: 0, limit: null }], activeNightCounterId: 'counter-1',
    });
    expect(s.starredByStep).toEqual({ 5: new Set() });
  });

  it('damaged values fall back instead of crashing', () => {
    const s = initialAppState({
      activeReciter: 'gone', currentIndex: '3', sharedGroupIndex: 9999, stepSize: 4, starredPages: 'x', nightCounters: [], mushafPage: 0,
      stopwatchTargetSeconds: 0, sessions: null,
    });
    expect(s).toMatchObject({ currentIndex: 0, sharedGroupIndex: 0, stepSize: 5, mushafPage: 1, stopwatchTargetSeconds: 0, stopwatchTargetInput: '60', sessions: [] });
    expect(s.activeReciter).toBe(initialAppState({}).activeReciter);
    expect(s.starredPages).toEqual(new Set());
    expect(s.nightCounters).toHaveLength(1);
  });

  it('old formats are carried over', () => {
    const s = initialAppState({ starredIndices: [1, 2], starredByStep: { 5: [2, 3], 7: [9] }, nightCounterValue: 12 });
    expect(s.starredByStep).toEqual({ 5: new Set([1, 2, 3]), 7: new Set([9]) });
    expect(s.nightCounters[0].value).toBe(12);
    expect(initialAppState({ nightCounters: [{ id: 'c9' }] }).activeNightCounterId).toBe('c9');
  });
});

describe('buildAppSnapshot', () => {
  it('saving then loading gives the same state', () => {
    const state = {
      ...initialAppState({ starredByStep: { 5: [4], 7: [1] }, starredPages: [3], currentIndex: 8, sessions: [{ id: 1 }], stopwatchBestAvgMs: 5 }),
      ...OUTSIDE,
    };
    const saved = JSON.parse(JSON.stringify(buildAppSnapshot(state, { k: 1 })));
    expect(saved.starredIndices).toEqual([4]);
    expect(saved.localStores).toEqual({ k: 1 });
    expect({ ...initialAppState(saved), ...OUTSIDE }).toEqual(state);
  });

  it('App passes every saved field', () => {
    const app = readFileSync(new URL('../App.jsx', import.meta.url), 'utf8');
    const passed = app.slice(app.indexOf('useAppSnapshot({'), app.indexOf('}, { localSyncTick'));
    for (const field of SNAPSHOT_FIELDS) expect(passed, field).toMatch(new RegExp(`\\b${field}\\b`));
  });
});
