import { describe, expect, it } from 'vitest';
import { moreMenuOptions, KEEPS_KEYBOARD } from './moreMenuOptions';
import { MORE_MENU_ICON_FOR } from '../../constants/moreMenuItems';
import { MORE_MENU_ICONS } from './moreMenuIcons';

const all = { canPrayer: true, canNightPrayer: true, canNuh: true, canFiqh: true, canNotebook: true, canDocs: true, isOwner: true, canLibrary: true, canMalazim: true, canAgent: true, canVirtues: true, hasAccount: true };

describe('moreMenuOptions', () => {
  it('a plain account on the phone sees the base rows in order', () => {
    expect(moreMenuOptions({ isNative: true })).toEqual([
      'المصحف', 'العداد', 'ختماتي', 'الآيات المقروءة', 'المحفوظات', 'إجازاتي', 'فأل القرآن', 'البحث في القرآن', 'الوضع الليلي',
      'لون التطبيق', 'الخط', 'حجم العرض', 'شاشة البداية', 'إعدادات الصوت', 'خماسيات - سور', 'اختبار سور', 'عجائب قرآنية',
      'شرح البرنامج', 'تواصل معنا', 'مزامنة QR', 'المزامنة السحابية', 'السور المتشابهة في العدد', 'إعادة تعيين التطبيق',
    ]);
  });

  it('permissions add their rows in place; the website adds «تحديث الموقع»', () => {
    const list = moreMenuOptions({ ...all, isNative: false });
    expect(list.slice(6, 20)).toEqual(['مواقيت الصلاة', 'قيام الليل', 'ورد سورة نوح', 'فقهيات', 'دفتر التحديثات', 'وثائقي', 'سجل الأخطاء', 'سجل الأمان', 'المكتبة', 'ملازم السيد حسين', 'المساعد', 'خواص السور', 'الأحراز والتعاويذ', 'فأل القرآن']);
    expect(list.at(-2)).toBe('تحديث الموقع');
  });

  it('every row has an icon and keyboard rows exist', () => {
    const list = moreMenuOptions({ ...all, isNative: false });
    const missing = list.filter((o) => !MORE_MENU_ICONS[MORE_MENU_ICON_FOR[o]]);
    expect(missing).toEqual([]);
    for (const o of KEEPS_KEYBOARD) expect(list).toContain(o);
  });
});
