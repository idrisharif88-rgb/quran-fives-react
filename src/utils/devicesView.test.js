import { describe, expect, it } from 'vitest';
import { deviceLabel, lastUsed } from './devicesView';

const now = new Date(2026, 11, 28, 9, 0).getTime();
const HOUR = 60 * 60 * 1000;

describe('devicesView', () => {
  it('names a phone from its user agent, and says so when it cannot', () => {
    expect(deviceLabel({ ua: 'Mozilla/5.0 (Linux; Android 10; SM-N960F Build/QP1A; wv) AppleWebKit/537.36' })).toBe('SM-N960F · Android 10');
    expect(deviceLabel({ ua: '' })).toBe('جهاز غير معروف النوع');
  });

  it('says when a device was last used', () => {
    expect(lastUsed({ current: true, usedAt: 1 }, now)).toBe('يُستعمل الآن');
    expect(lastUsed({ usedAt: null }, now)).toBe('آخر استعمال غير معروف');
    expect(lastUsed({ usedAt: now - 2 * HOUR }, now)).toBe('استُعمل اليوم');
    expect(lastUsed({ usedAt: now - 10 * HOUR }, now)).toBe('استُعمل أمس');
    expect(lastUsed({ usedAt: now - 60 * HOUR }, now)).toMatch(/^آخر استعمال:/);
  });
});
