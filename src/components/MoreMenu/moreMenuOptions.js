import { ACCENT_THEME_LABEL } from '../../constants/themes';

// صفوف «المزيد» بترتيبها، حسب صلاحيات الحساب والمنصّة. نُقلت من App.jsx (2026-12-21).
export function moreMenuOptions({ canPrayer, canNightPrayer, canNuh, canFiqh, canNotebook, canDocs, isOwner, canLibrary, canMalazim, canAgent, canVirtues, hasAccount, isNative }) {
  return [
    'المصحف', 'العداد', 'ختماتي', 'الآيات المقروءة', 'المحفوظات', 'إجازاتي',
    ...(canPrayer ? ['مواقيت الصلاة'] : []),
    ...(canNightPrayer ? ['قيام الليل'] : []),
    ...(canNuh ? ['ورد سورة نوح'] : []),
    ...(canFiqh ? ['فقهيات'] : []),
    ...(canNotebook ? ['دفتر التحديثات'] : []),
    ...(canDocs ? ['وثائقي'] : []),
    ...(isOwner ? ['سجل الأخطاء', 'سجل الأمان'] : []),
    ...(canLibrary ? ['المكتبة'] : []),
    ...(canMalazim ? ['ملازم السيد حسين'] : []),
    ...(canAgent ? ['المساعد'] : []),
    ...(canVirtues ? ['خواص السور', 'الأحراز والتعاويذ'] : []),
    'فأل القرآن', 'البحث في القرآن', 'الوضع الليلي', ACCENT_THEME_LABEL, 'الخط', 'حجم العرض', 'شاشة البداية', 'إعدادات الصوت',
    'خماسيات - سور', 'اختبار سور', 'عجائب قرآنية', 'شرح البرنامج', 'تواصل معنا', 'مزامنة QR', 'المزامنة السحابية',
    ...(hasAccount ? ['أجهزتي'] : []),
    'السور المتشابهة في العدد',
    ...(isNative ? [] : ['تحديث الموقع']),
    'إعادة تعيين التطبيق',
  ];
}

// صفوف لا تغلق لوحة المفاتيح عند اختيارها (كما كانت في App.jsx)
export const KEEPS_KEYBOARD = new Set([
  'العداد', 'المحفوظات', 'سجل الأخطاء', 'سجل الأمان', 'الوضع الليلي', ACCENT_THEME_LABEL, 'السور المتشابهة في العدد',
]);
