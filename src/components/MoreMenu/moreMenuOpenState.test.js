import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { DRAWN_IN_HOME } from './moreMenuOpenState';
import { PLACE_GROUPS, SETTING_GROUPS } from './moreMenuGroups';
import { runMoreMenuOption } from './moreMenuActions';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const options = [...PLACE_GROUPS, ...SETTING_GROUPS].flatMap((g) => g.options);

describe('way back to «المزيد»', () => {
  it('stays open under every screen, except what is drawn in the home page', () => {
    for (const option of options) {
      const a = new Proxy({}, { get: (t, k) => (t[k] ??= vi.fn()) });
      runMoreMenuOption(option, a);
      expect(a.setIsMoreMenuOpen.mock.calls, option).toEqual(option in DRAWN_IN_HOME ? [[false]] : []);
    }
    for (const option of Object.keys(DRAWN_IN_HOME)) expect(options).toContain(option);
  });

  it('an option that changes the view is listed as drawn in the home page', () => {
    for (const option of options) {
      const a = new Proxy({}, { get: (t, k) => (t[k] ??= vi.fn()) });
      runMoreMenuOption(option, a);
      if (a.setViewMode.mock.calls.length) expect(Object.keys(DRAWN_IN_HOME)).toContain(option);
    }
  });

  it('back closes the guide and the font page before the page under them', () => {
    const order = read('../../utils/backLayers.js');
    const at = (name) => order.indexOf(`'${name}'`);
    for (const name of ['font', 'manual', 'contact', 'sync-panel', 'qr-sync', 'audio-settings']) expect(at(name), name).toBeLessThan(at('more-page'));
  });
});
