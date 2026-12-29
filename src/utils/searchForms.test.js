import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { highlightParts } from './libraryText';
import { mainWords, variantsOf } from './searchForms';

const hits = (text, q) => highlightParts(text, q).filter((p) => p.hit).map((p) => p.text);

describe('searchForms', () => {
  it('the app and the server use the very same file', () => {
    const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
    expect(read('./searchForms.js')).toBe(read('../../server/library/searchForms.js'));
  });
  it('question words are dropped only beside others; «علي» is a name and stays', () => {
    expect(mainWords(['ما', 'هي', 'معرفه', 'الله'])).toEqual(['معرفه', 'الله']);
    expect(mainWords(['ما', 'هو'])).toEqual(['ما', 'هو']);
    expect(mainWords(['علي', 'ولي'])).toEqual(['علي', 'ولي']);
  });
  it('joins the forms of one word and never cuts root letters', () => {
    expect(variantsOf('المسلمون')).toContain('والمسلمين');
    expect(variantsOf('مسءوليه')).not.toContain('مسءول');
    expect(variantsOf('مسؤوليه')).toContain('مسئوليه');
    expect(variantsOf('نعمه')).toContain('نعمتهم');
    expect(variantsOf('30')).toContain('٣٠');
    expect(variantsOf('كتاب')).not.toContain('تاب');
    expect(variantsOf('الله').some((v) => v.includes('اللت'))).toBe(false);
  });
  it('colours what the server matched', () => {
    expect(hits('قال المسلمين نعمته في الدار', 'المسلمون نعمة')).toEqual(['المسلمين', 'نعمته']);
    expect(hits('ما هي معرفة الله', 'ما هي معرفة الله')).toEqual(['معرفة', 'الله']);
  });
});
