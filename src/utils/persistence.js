export const APP_STORAGE_KEY = 'quran-fives-app-state-v1';
export const KHMASIYAT_QUIZ_STORAGE_KEY = 'quran-fives-khmasiyat-quiz-v1';
export const RANDOM_AYAH_QUIZ_STORAGE_KEY = 'quran-fives-random-ayah-quiz-v1';
export const SURAH_COUNT_QUIZ_STORAGE_KEY = 'quran-fives-surah-count-quiz-v1';
export const PAGE_STARTS_QUIZ_STORAGE_KEY = 'quran-fives-page-starts-quiz-v1';
export const SURAH_NAMES_QUIZ_STORAGE_KEY = 'quran_fives_surah_names_quiz_state';
export const PLAYBACK_RATE_STORAGE_KEY = 'quran-fives-playback-rate-v1';
export const VERSE_STYLE_STORAGE_KEY = 'quran-fives-verse-style-v1';

// تفضيلات المستخدم: تُزامَن وتدخل نسخة درايف وتُمحى بالخروج (المالك، 2026-12-29: «كل التفضيلات»).
// تفضيل جديد يُضاف هنا، ويُحفظ بـsaveStoredState، ويُقرأ بـusePreference. لا يدخلها «حجم العرض» (سقفه لكل شاشة)
// ولا منبّه القيام (في ساعة الهاتف نفسه، ولا يستطيع التطبيق ضبطه في هاتف آخر).
export const PREFERENCE_KEYS = [
  'quran-fives-prayer-times-v1',          // «مواقيت الصلاة»: المدينة والمؤذّن والتنبيهات (prayerAlerts.js)
  'quran-fives-nuh-times-v1',             // وقتا تذكير سورة نوح (nuh.js)
  'quran-fives-hifz-reminder-daily-v1',   // تذكير الحفظ اليومي (hifzReminder.js)
  'quran-fives-hifz-voice-v1',            // صوت نافذة الطريقة في الحفظ (useSpeech)
  'quran-fives-library-voice-v1',         // صوت «استمع» في المكتبة والملازم (libraryVoiceApi.js)
  'quran-fives-khatma-card-v1',           // شكل صورة الختمة (KhatmaShareSheet)
  'quran-fives-page-nav-v1',              // تقليب الصفحات بالضغط المطوّل وأزرار الصوت (pageNav.js)
  'quran-fives-page-start-numbers-v1',    // أرقام «بدايات الصفحات» ظاهرة دائماً (usePageStartNumbers)
  'quran-fives-appearance-v1',            // المظهر: تلقائي أو نهاري أو ليلي (appearance.js)
  'quran-fives-splash-v1',                // شاشة البداية (splashPrefs.js)
];

// ما يُحفظ خارج حالة التطبيق ويُزامَن معها (localStores في لقطة المزامنة): تقدّم الاختبارات
// الخمسة وسرعة تشغيل التسجيلات ودفتر التحديثات ورئيسية الحفظ. حفظ أيّ منها يُطلق LOCAL_SYNC_EVENT فيُرفع.
export const SYNCED_LOCAL_KEYS = [
  ...PREFERENCE_KEYS,
  KHMASIYAT_QUIZ_STORAGE_KEY,
  RANDOM_AYAH_QUIZ_STORAGE_KEY,
  SURAH_COUNT_QUIZ_STORAGE_KEY,
  PAGE_STARTS_QUIZ_STORAGE_KEY,
  SURAH_NAMES_QUIZ_STORAGE_KEY,
  PLAYBACK_RATE_STORAGE_KEY,
  VERSE_STYLE_STORAGE_KEY,   // بطاقة الآيات: نصّ أو مصحف مدني (useVerseStyle)
  'quran-fives-updates-notebook-v1',   // دفتر التحديثات للمالك (updatesNotebook.js)
  'quran-fives-hifz-home-v1',          // رئيسية الحفظ: مسبحتي وآية التفسير وكتابه (hifzHome.js)
  'quran-fives-khatma-pages-v1',       // الصفحات المنقورة لتقدّم الختمة (khatmaPages.js)
  'quran-fives-library-recent-v1',     // عمليات البحث السابقة في المكتبة (libraryRecent.js)
  'quran-fives-library-places-v1',     // «تابع القراءة»: آخر موضع في كلّ كتاب (libraryPlaces.js)
  'quran-fives-verses-read-v1',        // الآيات المقروءة كل يوم في العدّاد (versesRead.js)
  'quran-fives-read-ranges-v1',        // الآيات المقروءة بأعيانها منذ الختمة (readRanges.js)
  'quran-fives-night-prayer-v1',       // «قيام الليل»: جواب كلّ ليلة (nightPrayer.js)
  'quran-fives-nuh-v1',  // «ورد سورة نوح»
  'quran-fives-malazim-places-v1',     // «ملازم السيد حسين»: مواضع القراءة
  'quran-fives-malazim-recent-v1',     // «ملازم السيد حسين»: عمليات البحث
  'quran-fives-keep-lap-v1',           // «أبقِ الجولة» في ساعة الحفظ (useStopwatch) — تركب مع الرفعة التالية
];
export const LOCAL_SYNC_EVENT = 'quran-fives-local-sync';

export function loadStoredState(storageKey) {
  if (typeof window === 'undefined') return null;

  try {
    const rawValue = window.localStorage.getItem(storageKey);
    if (!rawValue) return null;
    return JSON.parse(rawValue);
  } catch {
    return null;
  }
}

export function saveStoredState(storageKey, value) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Ignore storage failures so the app keeps working.
  }
  if (SYNCED_LOCAL_KEYS.includes(storageKey)) window.dispatchEvent(new Event(LOCAL_SYNC_EVENT));
}

export function removeStoredState(storageKey) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage failures so the app keeps working.
  }
}

// ما في هذا الجهاز من SYNCED_LOCAL_KEYS ← { key: value } للقطة المزامنة
export function readSyncedLocal() {
  const stores = {};
  SYNCED_LOCAL_KEYS.forEach((key) => {
    const value = loadStoredState(key);
    if (value != null) stores[key] = value;
  });
  return stores;
}

// تنزيل نسخة السحابة: يُعيد ما فيها من SYNCED_LOCAL_KEYS إلى مواضعه (ما لا تحمله يبقى)
export function restoreSyncedLocal(stores) {
  if (!stores || typeof stores !== 'object') return;
  SYNCED_LOCAL_KEYS.forEach((key) => {
    if (stores[key] != null) {
      try { window.localStorage.setItem(key, JSON.stringify(stores[key])); } catch { /* تجاهل */ }
    }
  });
}
