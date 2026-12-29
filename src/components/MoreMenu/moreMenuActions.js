import { ACCENT_THEME_LABEL } from '../../constants/themes';
import { KEEPS_KEYBOARD } from './moreMenuOptions';
import { DRAWN_IN_HOME } from './moreMenuOpenState';

// ما يفعله كلّ صفّ في «المزيد». الصفحة تبقى تحت ما يُفتح (إلا DRAWN_IN_HOME)، وأغلبها يغلق لوحة المفاتيح.
// a: دوالّ App (setters ودوالّ الفتح)؛ نُقلت سلسلة if من App.jsx كما هي (2026-12-21).
export function runMoreMenuOption(option, a) {
  const open = {
    'المصحف': () => a.setIsMushafOpen(true),
    'العداد': () => a.setViewMode('night-counter'),
    'الآيات المقروءة': () => a.setIsVersesReadOpen(true),
    'قيام الليل': () => a.setIsNightPrayerOpen(true),
    'مواقيت الصلاة': () => a.setIsPrayerOpen(true),
    'ورد سورة نوح': () => a.setIsNuhOpen(true),
    'ختماتي': () => a.setIsKhatmaListOpen(true),
    'إجازاتي': () => a.setIsIjazatOpen(true),
    'المحفوظات': () => a.setIsSavedSessionsOpen(true),
    'دفتر التحديثات': () => a.setIsNotebookOpen(true),
    'سجل الأخطاء': () => a.setIsErrorLogOpen(true),
    'سجل الأمان': () => a.setIsSecurityLogOpen(true),
    'خواص السور': () => a.setIsVirtuesOpen(true),
    'الأحراز والتعاويذ': () => a.setIsAmuletsOpen(true),
    'وثائقي': () => a.setIsDocsOpen(true),
    'المكتبة': () => a.setIsLibraryOpen(true),
    'ملازم السيد حسين': () => a.setIsMalazimOpen(true),
    'المساعد': () => a.setIsAgentOpen(true),
    'فقهيات': () => a.setIsFiqhOpen(true),
    'فأل القرآن': () => a.setIsFalOpen(true),
    'البحث في القرآن': () => a.setIsSearchOpen(true),
    'خماسيات - سور': () => { a.setSurahFivesIndex(0); a.setViewMode('surah-fives'); },
    'الوضع الليلي': () => a.toggleNight(),
    [ACCENT_THEME_LABEL]: () => a.setIsColourPageOpen(true),
    'إعدادات الصوت': () => a.setIsAudioSettingsOpen(true),
    'تواصل معنا': () => a.setIsContactOpen(true),
    'شاشة البداية': () => a.setIsSplashSettingsOpen(true),
    'حجم العرض': () => a.setIsScaleOpen(true),
    'الخط': () => a.setIsFontMenuOpen(true),
    'عجائب قرآنية': () => a.setViewMode('quranic-wonders'),
    'اختبار سور': () => a.setActiveSurahNamesQuiz(true),
    'شرح البرنامج': () => a.setIsUserManualOpen(true),
    'مزامنة QR': () => a.setIsQRSyncOpen(true),
    'المزامنة السحابية': () => a.setIsSyncPanelOpen(true),
    'أجهزتي': () => a.setIsDevicesOpen(true),
    'السور المتشابهة في العدد': () => a.setViewMode(prev => prev === 'shared-verses' ? 'khmasiyat' : 'shared-verses'),
    'تحديث الموقع': () => a.openWebUpdateSheet(),
    'إعادة تعيين التطبيق': () => a.setIsResetConfirmOpen(true),
  };
  if (!KEEPS_KEYBOARD.has(option) && open[option]) a.closeKeyboard();
  if (option in DRAWN_IN_HOME) a.setIsMoreMenuOpen(false);
  open[option]?.();
}
