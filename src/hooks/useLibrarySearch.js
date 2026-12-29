import { useCallback, useEffect, useRef, useState } from 'react';
import { useShelf } from '../components/Library/libraryShelf';

const DELAY = 400;   // انتظار بعد آخر حرف قبل الطلب
const PAGE = 20;
const SAVE_AFTER = 2000;   // البحث يُحفظ حين تظهر نتائجه ويتوقّف الكتابة ثانيتين (لا الكلمات نصف المكتوبة)
const MIN_LETTERS = 2;   // كالسيرفر: حرف واحد يطابق عشرات الآلاف ولا يفيد
const lettersIn = (q) => q.replace(/[^\p{L}]/gu, '').length;

// المكتبة: الكتب وأقسامها، كلمة البحث، الكتب المختارة، طريقة البحث والترتيب،
// والنتائج مجمّعة حسب الكتاب — أو قائمة بصفحات إن اختير كتاب واحد
export default function useLibrarySearch() {
  const { api, recent: store } = useShelf();
  const [catalog, setCatalog] = useState({ books: [], sections: [] });
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);
  const [exact, setExact] = useState(false);
  const [looseFor, setLooseFor] = useState(null);   // «اعرض الأقرب» لهذا البحث وحده
  const loose = looseFor === query;
  const [order, setOrder] = useState('rank');
  const [grouped, setGrouped] = useState({ groups: [], counts: {} });
  const [list, setList] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [recent, setRecent] = useState(store.readRecent);
  const ctrlRef = useRef(null);
  const single = selected.length === 1;

  useEffect(() => {
    const ctrl = new AbortController();
    api.fetchLibraryBooks(ctrl.signal).then(setCatalog, (e) => { if (e.name !== 'AbortError') setError(e.kind); });
    return () => ctrl.abort();
  }, [attempt, api]);

  // after: آخر مقطع معروض، للصفحة التالية في ترتيب الكتاب (keyset)
  const run = useCallback(async (offset, after = 0) => {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    const opts = { bookIds: selected, exact, order, loose };
    setLoading(true);
    try {
      // الطلبان معاً لا واحداً بعد الآخر: كتاب واحد يحتاج المجمّعة (للأعداد) والقائمة
      const [g, page] = await Promise.all([
        offset === 0 ? api.fetchLibraryGrouped(query, opts, ctrl.signal) : null,
        single ? api.searchLibrary(query, { ...opts, offset, limit: PAGE, after: order === 'book' ? after : 0 }, ctrl.signal) : null,
      ]);
      if (g) setGrouped(g);
      if (page) {
        setList((prev) => (offset ? [...prev, ...page] : page));
        setHasMore(page.length === PAGE);
      }
      setError(null);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.kind);
    } finally {
      if (ctrlRef.current === ctrl) setLoading(false);
    }
  }, [query, selected, exact, order, single, loose, api]);

  useEffect(() => {
    if (lettersIn(query) < MIN_LETTERS) {
      ctrlRef.current?.abort();
      setGrouped({ groups: [], counts: {} });
      setList([]);
      setLoading(false);
      return undefined;
    }
    const t = setTimeout(() => run(0), DELAY);
    return () => clearTimeout(t);
  }, [query, attempt, run]);

  useEffect(() => () => ctrlRef.current?.abort(), []);

  const total = Object.entries(grouped.counts)
    .filter(([id]) => !selected.length || selected.includes(Number(id)))
    .reduce((sum, [, n]) => sum + n, 0);

  // يُحفظ البحث وحده حين تظهر نتائج ويهدأ الكاتب (طلب المالك)، لا عند فتح نتيجة فقط
  useEffect(() => {
    if (loading || error || !total || lettersIn(query) < MIN_LETTERS) return undefined;
    const t = setTimeout(() => setRecent(store.rememberSearch(query)), SAVE_AFTER);
    return () => clearTimeout(t);
  }, [query, total, loading, error, store]);

  return {
    ...catalog, query, setQuery, selected, setSelected, exact, setExact, order, setOrder,
    groups: grouped.groups, counts: grouped.counts, total, list, single, hasMore, loading, error, recent,
    hint: loading || total ? null : grouped.hint, loose, showNearest: () => setLooseFor(query),
    tooShort: lettersIn(query) < MIN_LETTERS,
    loadMore: () => run(list.length, list.at(-1)?.id),
    remember: () => setRecent(store.rememberSearch(query)),
    forget: (items) => setRecent(store.forgetSearches(items)),
    clearRecent: () => setRecent(store.clearSearches()),
    retry: () => { setError(null); setAttempt((n) => n + 1); },
  };
}
