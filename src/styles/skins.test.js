import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SKINS, getPageBg } from '../constants/themes';

const css = readFileSync('src/styles/skins.css', 'utf8');
const block = (selector) => css.slice(css.indexOf(selector), css.indexOf('}', css.indexOf(selector)));
const token = (text, name) => text.match(new RegExp(`${name}: ([^;]+);`))[1];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (rgb) => rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// the veil over the worst hair behind the text: black by day, near white by night
const veiled = (veil, fur) => { const [r, g, b, a] = veil.match(/[\d.]+/g).map(Number); return [r, g, b].map((v) => v * a + fur * (1 - a)); };

describe('animal skins', () => {
  it.each(SKINS.map((s) => s.id))('%s: text stays readable over the fur, day and night', (id) => {
    const day = block(`.app-container[data-accent="${id}"]:not(.night-mode) {`);
    const night = block(`.app-container[data-accent="${id}"].night-mode {`);
    expect(token(day, '--app-bg')).toBe(getPageBg(false, id));
    const overBlack = veiled(token(day, '--skin-veil'), 15);
    const overWhite = veiled(token(night, '--skin-veil'), 245);
    for (const name of ['--app-text', '--app-muted', '--app-accent-ink']) expect(contrast(hex(token(day, name)), overBlack), name).toBeGreaterThanOrEqual(4.5);
    for (const name of ['--app-muted', '--app-accent-ink']) expect(contrast(hex(token(night, name)), overWhite), name).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex(token(day, '--app-accent')), hex('#ffffff'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex(token(night, '--app-accent')), hex('#0b1117'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex(token(night, '--app-accent-deep')), hex('#151b22'))).toBeGreaterThanOrEqual(3);
    expect(contrast(hex(token(night, '--app-accent-deep')), hex('#ffffff'))).toBeGreaterThanOrEqual(4.5);
  });

  it('every full screen of the app shows the skin', () => {
    const missing = [];
    for (const file of globSync('src/components/**/*.css')) {
      const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const [, selector, body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (!/position: fixed/.test(body) || !/inset: 0/.test(body) || !/background(-color)?: var\(--app-(bg|surface|surface-3)\)/.test(body)) continue;
        const name = selector.trim();
        if (!css.includes(name)) missing.push(`${file}: ${name}`);
      }
    }
    for (const file of globSync('src/**/*.jsx')) {
      if (/inset: 0, background: 'var\(--app-bg\)'/.test(readFileSync(file, 'utf8'))) missing.push(`${file}: use className="app-page"`);
    }
    expect(missing, 'add the screen to the list in src/styles/skins.css').toEqual([]);
  });
});
