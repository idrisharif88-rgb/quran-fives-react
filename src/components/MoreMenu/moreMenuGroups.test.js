import { describe, expect, it } from 'vitest';
import { PLACE_GROUPS, SETTING_GROUPS, STAYS_OPEN, searchOptions, visibleGroups } from './moreMenuGroups';
import { moreMenuOptions } from './moreMenuOptions';

const every = moreMenuOptions({
  canNightPrayer: true, canFiqh: true, canNotebook: true, canDocs: true, isOwner: true, canLibrary: true, canAgent: true, canVirtues: true, isNative: false,
});
const grouped = [...PLACE_GROUPS, ...SETTING_GROUPS].flatMap((g) => g.options);

describe('«المزيد» groups', () => {
  it('every option sits in exactly one group', () => {
    expect([...grouped].sort()).toEqual([...every].sort());
    for (const o of STAYS_OPEN) expect(grouped).toContain(o);
  });

  it('a plain account sees no private option and no empty group', () => {
    const plain = moreMenuOptions({ isNative: true });
    const groups = [...visibleGroups(PLACE_GROUPS, plain), ...visibleGroups(SETTING_GROUPS, plain)];
    expect(groups.flatMap((g) => g.options).sort()).toEqual([...plain].sort());
    expect(groups.map((g) => g.title)).not.toContain('المالك');
  });

  it('search ignores hamza and taa marbuta, and needs every word', () => {
    expect(searchOptions(every, 'اعدادات')).toEqual(['إعدادات الصوت']);
    expect(searchOptions(every, 'القران بحث')).toEqual(['البحث في القرآن']);
    expect(searchOptions(every, '  ')).toBeNull();
    expect(searchOptions(every, 'xyz')).toEqual([]);
  });
});
