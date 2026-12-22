import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { backLayers, goBack } from './backLayers';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const used = [...new Set([...read('./backLayers.js').matchAll(/ctx\.(\w+)/g)].map((m) => m[1]))];

// كل شيء مغلق على الشاشة الرئيسية
function closed(over = {}) {
  const ctx = {};
  for (const name of used) {
    if (name.endsWith('Ref')) ctx[name] = { current: null };
    else if (/^(set|close|cancel|handle|return)/.test(name)) ctx[name] = vi.fn();
    else if (name.endsWith('KhatmaId')) ctx[name] = null;
    else ctx[name] = false;
  }
  return {
    ...ctx, viewMode: 'khmasiyat', setViewMode: vi.fn(), counterConfirm: { type: null },
    mainKeyboard: { showKeyboard: false, closeKeyboard: vi.fn() }, stopwatch: { leaveScreen: vi.fn() }, ...over,
  };
}

describe('back button', () => {
  let ctx;
  beforeEach(() => { ctx = closed(); });

  it('on the home screen asks before leaving', () => {
    expect(goBack(ctx)).toBe(true);
    expect(ctx.setIsExitConfirmOpen).toHaveBeenCalledWith(true);
  });

  it('closes only the top layer', () => {
    const closeUser = vi.fn();
    Object.assign(ctx, { isAdminUsersOpen: true, isSyncPanelOpen: true, adminUsersBackRef: { current: closeUser } });
    goBack(ctx);
    expect(closeUser).toHaveBeenCalledOnce();
    ctx.adminUsersBackRef.current = null;
    goBack(ctx);
    expect(ctx.setIsAdminUsersOpen).toHaveBeenCalledWith(false);
    expect(ctx.closeSyncPanel).not.toHaveBeenCalled();
  });

  it('a pending sync choice swallows the press', () => {
    Object.assign(ctx, { startupSyncChoice: {}, isMoreMenuOpen: true });
    expect(goBack(ctx)).toBe(true);
    expect(ctx.closeMenus).not.toHaveBeenCalled();
  });

  it('page starts go back to their menu', () => {
    ctx.viewMode = 'page-starts';
    goBack(ctx);
    expect(ctx.setViewMode).toHaveBeenCalledWith('khmasiyat');
    expect(ctx.setIsPageStartsMenuOpen).toHaveBeenCalledWith(true);
  });

  it('names are unique, and home is last', () => {
    const names = backLayers(ctx).map(([name]) => name);
    expect(new Set(names).size).toBe(names.length);
    expect(names.at(-1)).toBe('home');
  });

  it('App passes everything the layers use', () => {
    const app = read('../App.jsx');
    const start = app.indexOf('useHardwareBack(backHandlerRef, {');
    const passed = app.slice(start, app.indexOf('\n  });', start));
    for (const name of used) expect(passed, name).toMatch(new RegExp(`\\b${name}\\b`));
  });
});
