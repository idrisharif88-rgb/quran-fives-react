import { LOCAL_SYNC_EVENT } from './persistence';

// عمليات البحث السابقة في المكتبة — كلّها تُحفظ (طلب المالك)، وتُزامَن مع الحساب (SYNCED_LOCAL_KEYS)،
// وتُمسح عند تسجيل الخروج (deviceData.js). سقف كبير يحمي التخزين وحده، لا يُرى في الاستعمال.
export const LIBRARY_RECENT_KEY = 'quran-fives-library-recent-v1';
const MAX = 500;

/** عمليات بحث قسم واحد في مفتاحه */
export function createRecent(key) {
  function readRecent() {
    try {
      const list = JSON.parse(localStorage.getItem(key));
      return Array.isArray(list) ? list.filter((s) => typeof s === 'string') : [];
    } catch {
      return [];
    }
  }

  function save(next) {
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* التخزين غير متاح */ }
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(LOCAL_SYNC_EVENT));   // تُرفع مع المزامنة
    return next;
  }

  // الأحدث أولاً، بلا تكرار
  function rememberSearch(q) {
    const text = q.trim();
    if (!text) return readRecent();
    return save([text, ...readRecent().filter((s) => s !== text)].slice(0, MAX));
  }

  /** يحذف بحثاً واحداً أو عدّة */
  function forgetSearches(items) {
    const drop = new Set(items);
    return save(readRecent().filter((s) => !drop.has(s)));
  }

  const clearSearches = () => save([]);

  return { readRecent, rememberSearch, forgetSearches, clearSearches };
}

export const libraryRecent = createRecent(LIBRARY_RECENT_KEY);
