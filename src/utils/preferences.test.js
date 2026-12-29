import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCAL_SYNC_EVENT, PREFERENCE_KEYS, SYNCED_LOCAL_KEYS, readSyncedLocal, restoreSyncedLocal, saveStoredState } from './persistence';
import { wipeDeviceData } from './deviceData';
import { BACKUP_KEYS } from './googleBackup';
import { mergeStates } from './syncMerge';
import { onPreference } from './preferences';
import { readVoice } from './libraryVoiceApi';
import { PRAYER_KEY, normalizePrayer } from './prayerAlerts';

vi.mock('./googleDrive', () => ({}));
beforeEach(() => {
  const mem = new Map();
  const localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: (k) => { mem.delete(k); },
  };
  vi.stubGlobal('localStorage', localStorage);
  vi.stubGlobal('window', Object.assign(new EventTarget(), { localStorage }));
});
afterEach(() => vi.unstubAllGlobals());

describe('preferences', () => {
  it('are synced, backed up, and wiped on sign-out; the size of the screen and the Clock alarm are not', () => {
    for (const key of PREFERENCE_KEYS) {
      expect(SYNCED_LOCAL_KEYS).toContain(key);
      expect(BACKUP_KEYS).toContain(key);
      saveStoredState(key, 1);
    }
    wipeDeviceData();
    expect(PREFERENCE_KEYS.filter((k) => localStorage.getItem(k) !== null)).toEqual([]);
    expect(SYNCED_LOCAL_KEYS).not.toContain('quran-fives-app-scale-v1');
    expect(SYNCED_LOCAL_KEYS).not.toContain('quran-fives-night-alarm-v1');
  });

  it('announce themselves only when they change, here or from another device', () => {
    const fn = vi.fn();
    const stop = onPreference(PRAYER_KEY, fn);
    saveStoredState('quran-fives-khatma-pages-v1', { a: 1 });   // نقرة في العدّاد
    expect(fn).toHaveBeenCalledTimes(0);
    saveStoredState(PRAYER_KEY, normalizePrayer({ alerts: { fajr: 'adhan' } }));
    expect(fn).toHaveBeenCalledTimes(1);
    restoreSyncedLocal({ [PRAYER_KEY]: normalizePrayer({ alerts: { fajr: 'off' } }) });
    window.dispatchEvent(new Event(LOCAL_SYNC_EVENT));
    window.dispatchEvent(new Event(LOCAL_SYNC_EVENT));
    expect(fn).toHaveBeenCalledTimes(2);
    stop();
    saveStoredState(PRAYER_KEY, 1);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('two devices change two prayers: both changes stay', () => {
    const state = (alerts) => ({ localStores: { [PRAYER_KEY]: normalizePrayer({ alerts }) } });
    const merged = mergeStates(state({ fajr: 'note', isha: 'note' }), state({ fajr: 'adhan', isha: 'note' }), state({ fajr: 'note', isha: 'off' }));
    expect(merged.localStores[PRAYER_KEY].alerts).toEqual({ fajr: 'adhan', isha: 'off' });
  });

  it('a voice saved the old way (bare text) is kept and becomes synced', () => {
    localStorage.setItem('quran-fives-library-voice-v1', 'Kore');
    expect(readVoice()).toBe('Kore');
    expect(readSyncedLocal()['quran-fives-library-voice-v1']).toBe('Kore');
  });
});
