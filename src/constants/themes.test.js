import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACCENTS, accentOf, getPageBg, isValidAccentTheme } from './themes';

const css = readFileSync('src/styles/themes.css', 'utf8');
const app = readFileSync('src/styles/appBase.css', 'utf8');
const block = (src, selector) => src.slice(src.indexOf(selector), src.indexOf('}', src.indexOf(selector)));
const token = (text, name) => text.match(new RegExp(`${name}: ([^;]+);`))?.[1].replace('darkgreen', '#006400');
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('app colours', () => {
  it.each(ACCENTS.map((a) => a.id))('%s is readable by day and by night', (id) => {
    const day = id === 'green' ? block(app, '.app-container {') : block(css, `.app-container[data-accent="${id}"]:not(.night-mode) {`);
    const night = id === 'green' ? block(app, '.app-container.night-mode {') : block(css, `.app-container[data-accent="${id}"].night-mode {`);
    const bg = token(day, '--app-bg');
    expect(getPageBg(false, id)).toBe(bg);   // the page behind the app and the phone's bars
    expect(contrast(token(day, '--app-accent'), bg)).toBeGreaterThanOrEqual(3);
    expect(contrast(token(day, '--app-accent-ink'), bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(day, '--app-accent-contrast'), token(day, '--app-accent'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(night, '--app-accent-ink'), '#151b22')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(night, '--app-accent-contrast'), token(night, '--app-accent'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(night, '--app-accent-deep'), '#151b22')).toBeGreaterThanOrEqual(3);   // a filled button is seen on a night card
    expect(contrast(token(night, '--app-accent-deep'), '#ffffff')).toBeGreaterThanOrEqual(4.5);   // and its white text is read
  });

  it('an unknown colour (from a newer version) falls back to green', () => {
    expect(isValidAccentTheme('zebra')).toBe(false);
    expect(accentOf('zebra').id).toBe('green');
  });
});
