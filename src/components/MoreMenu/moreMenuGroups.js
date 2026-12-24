import { ACCENT_THEME_LABEL } from '../../constants/themes';
import { normalizeArabic } from '../../utils/libraryText';

// أقسام صفحة «المزيد» (المالك، 2026-12-24): الأماكن أيقونات في أربعة أقسام، وما يُضبط في «الإعدادات».
// خيار جديد يُضاف هنا وفي moreMenuOptions.js — moreMenuGroups.test.js يفشل إن نُسي.
export const PLACE_GROUPS = [
  { title: 'القراءة', options: ['المصحف', 'العداد', 'ختماتي', 'الآيات المقروءة', 'المحفوظات', 'البحث في القرآن'] },
  { title: 'العبادة', options: ['قيام الليل', 'فأل القرآن', 'خواص السور', 'الأحراز والتعاويذ'] },
  { title: 'الحفظ والاختبار', options: ['خماسيات - سور', 'اختبار سور', 'السور المتشابهة في العدد', 'عجائب قرآنية'] },
  { title: 'المعرفة وملفاتي', options: ['المكتبة', 'المساعد', 'فقهيات', 'وثائقي', 'إجازاتي', 'دفتر التحديثات'] },
];

export const SETTING_GROUPS = [
  { title: 'المظهر والصوت', options: ['الوضع الليلي', ACCENT_THEME_LABEL, 'الخط', 'حجم العرض', 'شاشة البداية', 'إعدادات الصوت'] },
  { title: 'الحساب', options: ['المزامنة السحابية', 'مزامنة QR'] },
  { title: 'المساعدة', options: ['شرح البرنامج', 'تواصل معنا', 'تحديث الموقع'] },
  { title: 'المالك', options: ['سجل الأخطاء', 'سجل الأمان'] },
  { title: 'إعادة التعيين', options: ['إعادة تعيين التطبيق'] },
];

// لا تُغلق الصفحة: أثرها يُرى فيها، أو نافذتها تُفتح فوقها
export const STAYS_OPEN = new Set(['الوضع الليلي', ACCENT_THEME_LABEL, 'تحديث الموقع']);

/** ما يراه هذا الحساب من الأقسام؛ القسم الفارغ لا يظهر */
export function visibleGroups(groups, options) {
  const allowed = new Set(options);
  return groups
    .map((g) => ({ ...g, options: g.options.filter((o) => allowed.has(o)) }))
    .filter((g) => g.options.length);
}

/** البحث بالاسم، بلا فرق بين أ/ا وة/ه ولا تشكيل. نصّ فارغ ← null */
export function searchOptions(options, text) {
  const words = normalizeArabic(text).split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  return options.filter((o) => { const name = normalizeArabic(o); return words.every((w) => name.includes(w)); });
}
