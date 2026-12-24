import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import baseline from './designTokens.baseline.json';

// Ratchet: hand-typed colours, font sizes, corners and neutral shadows may only go down.
// A new stylesheet starts at zero — use the tokens (src/styles/tokens.css, colour tokens in appBase.css).
// After removing some, refresh the baseline: UPDATE_DESIGN_BASELINE=1 npx vitest run src/styles/designTokens.test.js
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const EXEMPT = new Set(['styles/fonts.css', 'styles/tokens.css', 'styles/themes.css', 'styles/skins.css']);   // generated, or where tokens are defined

const RULES = {
  colour: /#[0-9a-fA-F]{3,8}\b/g,
  fontSize: /font-size:\s*(?:[0-9]|[12][0-9]|3[01])(?:\.[0-9]+)?px/g,   // 32px and up = display numbers, allowed
  radius: /border-radius:[^;]*\d+px/g,
  shadow: /box-shadow:\s*0 -?[0-9.]+px [0-9.]+px(?: [0-9.]+px)? (?:rgba\(0,\s*0,\s*0|var\(--app-shadow\))/g,
};

const cssFiles = (dir) => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? cssFiles(p) : name.endsWith('.css') ? [p] : [];
});

export function countAll() {
  const out = {};
  for (const file of cssFiles(ROOT)) {
    const key = relative(ROOT, file);
    if (EXEMPT.has(key)) continue;
    // comments, and a value given only as a var() fallback (var(--app-x, #fff)), don't count
    const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/var\((--[\w-]+),[^()]*\)/g, 'var($1)');
    const counts = Object.fromEntries(Object.entries(RULES).map(([k, re]) => [k, (css.match(re) || []).length]).filter(([, n]) => n));
    if (Object.keys(counts).length) out[key] = counts;
  }
  return out;
}

describe('design tokens', () => {
  const now = countAll();
  if (globalThis.process?.env.UPDATE_DESIGN_BASELINE) writeFileSync(join(HERE, 'designTokens.baseline.json'), JSON.stringify(now, null, 2) + '\n');

  it('no stylesheet adds hand-typed colours, sizes, corners or shadows', () => {
    const grew = [];
    for (const [file, counts] of Object.entries(now)) {
      for (const [rule, n] of Object.entries(counts)) {
        const allowed = baseline[file]?.[rule] ?? 0;
        if (n > allowed) grew.push(`${file}: ${rule} ${allowed} → ${n}`);
      }
    }
    expect(grew, 'use the tokens in src/styles/tokens.css').toEqual([]);
  });
});
