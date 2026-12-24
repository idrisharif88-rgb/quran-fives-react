import { beforeEach, describe, expect, it, vi } from 'vitest';

const setStyle = vi.fn(() => Promise.resolve());
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'android' },
  SystemBars: { setStyle }, SystemBarsStyle: { Dark: 'DARK', Light: 'LIGHT' },
}));

describe('system bars', () => {
  const setWindowBackground = vi.fn();
  beforeEach(() => {
    vi.stubGlobal('document', { querySelector: () => ({ content: '' }) });
    vi.stubGlobal('window', { AndroidApp: { setWindowBackground }, sessionStorage: { setItem: vi.fn() } });
  });

  it('changing the app colour never resets the bars (that was the blink)', async () => {
    const { applySystemBars } = await import('./systemBars');
    await applySystemBars('#f4f6f8', false);
    await applySystemBars('#f8f6f0', false);
    await applySystemBars('#f8f6f0', false);
    expect(setStyle).toHaveBeenCalledTimes(1);
    expect(setWindowBackground.mock.calls).toEqual([['#f4f6f8'], ['#f8f6f0']]);
    await applySystemBars('#0c1116', true);
    expect(setStyle).toHaveBeenCalledTimes(2);
  });
});
