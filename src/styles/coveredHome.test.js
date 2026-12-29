import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const screens = (file) => readFileSync(file, 'utf8').match(/:is\(\s*(\.app-page[^)]*)\)/)[1].split(',').map((s) => s.trim());

it('كل شاشة كاملة توقف حركات الرئيسية تحتها', () => {
  expect(screens('src/styles/coveredHome.css')).toEqual(screens('src/styles/skins.css'));
});
