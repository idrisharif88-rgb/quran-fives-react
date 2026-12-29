import { LOCAL_SYNC_EVENT } from './persistence';

// «تابع القراءة»: آخر موضع في كلّ كتاب، فتُقرأ كتب كثيرة معاً.
// المفتاح uri الكتاب لا رقمه: إعادة بناء المكتبة تغيّر أرقام الكتب والمقاطع، فالموضع يُحفظ
// بالمجلد والصفحة أيضاً ويُستعاد بهما إن لم يعد رقم المقطع في الكتاب نفسه.
// يُزامَن (SYNCED_LOCAL_KEYS، كائن يُدمج كتاباً كتاباً) ويُمسح عند الخروج (deviceData.js).
export const LIBRARY_PLACES_KEY = 'quran-fives-library-places-v1';
const MAX = 50;
const QUIET = 2500;   // مللي ثانية بلا تقليب قبل إعلان الموضع للمزامنة

/** الأحدث أولاً */
export const placesList = (places) => Object.values(places)
  .filter((p) => p && p.uri && p.passageId)
  .sort((a, b) => b.at - a.at);

/** مواضع قسم واحد في مفتاحه */
export function createPlaces(key) {
  function readPlaces() {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch {
      return {};
    }
  }

  // الموضع يُكتب فوراً، ويُعلَن للمزامنة حين يهدأ التقليب أو يُترك التطبيق: الإعلان يعيد حفظ حالة
  // التطبيق كلّها ورفعها، فكان مع كل صفحة يبطئ التقليب
  let timer = 0;
  function announce() {
    clearTimeout(timer);
    timer = 0;
    window.dispatchEvent(new Event(LOCAL_SYNC_EVENT));
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.hidden && timer) announce(); });
  }

  function save(next, later = false) {
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* التخزين غير متاح */ }
    if (typeof window === 'undefined') return next;
    clearTimeout(timer);
    if (later) timer = setTimeout(announce, QUIET);
    else announce();
    return next;
  }

  /** يحفظ موضع المقطع المفتوح في كتابه. لا يكتب إن لم يتغيّر المقطع */
  function savePlace(passage, now = Date.now()) {
    const uri = passage?.bookUri;
    if (!uri) return readPlaces();
    const places = readPlaces();
    if (places[uri]?.passageId === passage.id) return places;
    const next = {
      ...places,
      [uri]: {
        uri,
        passageId: passage.id,
        book: passage.book,
        vol: passage.vol ?? 0,
        page: passage.page ?? null,
        chapter: passage.chapterPath?.[passage.chapterPath.length - 1] ?? null,
        pos: passage.pos ?? null,
        total: passage.total ?? null,
        at: now,
      },
    };
    const keep = new Set(placesList(next).slice(0, MAX).map((p) => p.uri));
    return save(Object.fromEntries(Object.entries(next).filter(([k]) => keep.has(k))), true);
  }

  function forgetPlace(uri) {
    const { [uri]: _gone, ...rest } = readPlaces();
    return save(rest);
  }

  return { readPlaces, savePlace, forgetPlace };
}

export const libraryPlaces = createPlaces(LIBRARY_PLACES_KEY);

/** «قبل قليل» / «اليوم» / «أمس» / «21/12» */
export function agoText(at, now = Date.now()) {
  if (now - at < 60 * 60 * 1000) return 'قبل قليل';
  const day = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const days = Math.round((day(now) - day(at)) / 86400000);
  if (days <= 0) return 'اليوم';
  if (days === 1) return 'أمس';
  const d = new Date(at);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

/** 0–100 لشريط التقدّم، أو null */
export const progressOf = (p) => (p.pos && p.total ? Math.min(100, Math.max(2, Math.round((p.pos / p.total) * 100))) : null);
