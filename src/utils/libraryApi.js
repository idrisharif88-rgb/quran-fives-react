import { SYNC_URL, SYNC_ENABLED } from './syncConfig';
import { readAccount, authHeaders } from './syncAccount';
import { createReadAhead } from './readAhead';

// المكتبة على السيرفر (server/libraryRoutes.js)، و«ملازم السيد حسين» بالمسارات نفسها (libraryShelf.js). الطلبات بحساب المستخدم كالمزامنة.
// الخطأ يحمل kind ليعرض الشاشة المناسبة: offline | signin | pending | locked | busy | unavailable | error
export const LIBRARY_ENABLED = SYNC_ENABLED;

const KIND_BY_STATUS = { 401: 'signin', 403: 'pending', 429: 'busy', 503: 'unavailable' };

const MAX_CACHED = 150;

// كلمة البحث والكتب المختارة وطريقة البحث → معاملات الطلب
const queryOf = (q, { bookIds = [], exact = false, order = 'rank', loose = false } = {}, extra = {}) => {
  const params = new URLSearchParams({ q, ...extra });
  if (bookIds.length) params.set('books', bookIds.join(','));
  if (exact) params.set('exact', '1');
  if (order === 'book') params.set('order', 'book');
  if (loose) params.set('loose', '1');   // الصفحات التي فيها أكثر الكلمات
  return params;
};

// الإلغاء يخصّ من طلب: الطلب المشترك يكمل ويُحفظ لغيره
const abortable = (promise, signal) => (!signal ? promise : new Promise((resolve, reject) => {
  const stop = () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }));
  if (signal.aborted) return stop();
  signal.addEventListener('abort', stop, { once: true });
  promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', stop));
}));

/** طلبات قسم واحد وذاكرته: base = 'library' أو 'malazim' */
export function createLibraryApi(base) {
  async function get(path, signal) {
    let res;
    try {
      res = await fetch(`${SYNC_URL}/api/${base}/${path}`, { headers: authHeaders(readAccount()), signal });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw Object.assign(new Error('library offline'), { kind: 'offline' });
    }
    if (!res.ok) {
      // 403 برمز library-off أو malazim-off: الحساب موافَق عليه لكن القسم لم يُفتح له
      const body = res.status === 403 ? await res.json().catch(() => ({})) : {};
      const kind = body.code === `${base}-off` ? 'locked' : KIND_BY_STATUS[res.status] || 'error';
      throw Object.assign(new Error('library http ' + res.status), { kind });
    }
    return res.json();
  }

  // { books: [{ id, name, by, section, vols, passages }], sections: [{ id, name }] }
  const fetchLibraryBooks = (signal) => get('books', signal);

  // after: رقم آخر مقطع معروض — الصفحة التالية بموضعها في ترتيب الكتاب (السيرفر يتجاهل offset معه)
  const searchLibrary = (q, opts = {}, signal) => {
    const { offset = 0, limit = 20, after = 0 } = opts;
    const extra = { offset: String(offset), limit: String(limit) };
    if (after) extra.after = String(after);
    return get(`search?${queryOf(q, opts, extra)}`, signal).then((r) => r.results);
  };

  // { groups: [{ bookId, book, count, hits }], counts: { [bookId]: n }, hint?: { suggest } | { nearest } }
  const fetchLibraryGrouped = (q, opts = {}, signal) => get(`grouped?${queryOf(q, opts)}`, signal);

  // المقاطع في ذاكرة الجلسة: الرجوع إلى مقطع مقروء فوريّ، والتالي يُجلب قبل أن يُطلب.
  // ذاكرة لا تخزين: إعادة بناء المكتبة تغيّر أرقام المقاطع، فلا تُحفظ بعد إغلاق التطبيق.
  const cache = new Map();      // id → المقطع (الأقدم أولاً)
  const inflight = new Map();   // id → وعد جارٍ، يشترك فيه الطلب والجلب المسبق

  const remember = (p) => {
    cache.delete(p.id);
    cache.set(p.id, p);
    if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
    return p;
  };

  const load = (id) => {
    if (!inflight.has(id)) {
      inflight.set(id, get(`passage/${id}`).then(remember).finally(() => inflight.delete(id)));
    }
    return inflight.get(id);
  };

  /** المقطع إن كان في الذاكرة، بلا طلب */
  const peekPassage = (id) => cache.get(id) ?? null;

  function fetchLibraryPassage(id, signal) {
    const hit = cache.get(id);
    if (hit) return Promise.resolve(remember(hit));
    return abortable(load(id), signal);
  }

  /** يجلب مقطعاً في الخلفية؛ الخطأ يُتجاهل (يُعاد حين يُطلب فعلاً) */
  function prefetchPassage(id) {
    if (!id || cache.has(id)) return Promise.resolve(cache.get(id) ?? null);
    return load(id).catch(() => null);
  }

  /** الصفحات التالية قبل الوصول إليها، عشراً في طلب */
  const readAhead = createReadAhead({
    cached: peekPassage,
    fetchNext: (id, count) => get(`passage/${id}/next?count=${count}`).then((r) => r.passages),
    remember,
    fallback: prefetchPassage,
  });

  // «اقرأ من البداية»: { first: رقم أوّل مقطع، chapters: [{ title, passageId, vol, page }] }
  const fetchBookContents = (bookId, signal) => get(`book/${bookId}/contents`, signal);

  // «اذهب إلى صفحة»: { vols: [{ vol, from, to }] } ثم { passageId, vol, page, exact }
  const fetchBookPages = (bookId, signal) => get(`book/${bookId}/pages`, signal);
  const fetchPassageAtPage = (bookId, vol, page, signal) => get(`book/${bookId}/at?vol=${vol}&page=${page}`, signal);

  return { fetchLibraryBooks, searchLibrary, fetchLibraryGrouped, peekPassage, fetchLibraryPassage, prefetchPassage, readAhead, fetchBookContents, fetchBookPages, fetchPassageAtPage };
}

export const libraryApi = createLibraryApi('library');
