import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { OPEN_STATE } from './moreMenuOpenState';
import { PLACE_GROUPS, SETTING_GROUPS, STAYS_OPEN } from './moreMenuGroups';

describe('way back to «المزيد»', () => {
  it('knows when every option that closes the page is open', () => {
    const leaving = [...PLACE_GROUPS, ...SETTING_GROUPS].flatMap((g) => g.options).filter((o) => !STAYS_OPEN.has(o));
    expect(Object.keys(OPEN_STATE).sort()).toEqual(leaving.sort());
  });

  it('App passes every flag it reads', () => {
    const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
    const used = new Set([...read('./moreMenuOpenState.js').matchAll(/\bs\.(\w+)/g)].map((m) => m[1]));
    const app = read('../../App.jsx');
    const start = app.indexOf('const moreOpenState = {');
    const passed = app.slice(start, app.indexOf('};', start));
    for (const name of used) expect(passed, name).toMatch(new RegExp(`\\b${name}\\b`));
  });
});
