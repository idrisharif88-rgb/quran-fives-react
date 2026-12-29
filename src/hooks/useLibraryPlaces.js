import { useCallback, useEffect, useMemo, useState } from 'react';
import { placesList } from '../utils/libraryPlaces';
import { useShelf } from '../components/Library/libraryShelf';

const AHEAD = 3;   // كتب الشريط الأولى تُجلب صفحاتها مع فتح المكتبة، فتُفتح فوراً

// «تابع القراءة»: المواضع المحفوظة لكتب ما زالت في المكتبة ويراها الحساب،
// (وقبل وصول قائمة الكتب تُعرض كلّها، فلا ينتظر الشريط السيرفر)، وفتح الموضع: رقم المقطع إن بقي في الكتاب نفسه، وإلا المجلد والصفحة (بعد إعادة بناء المكتبة)
export default function useLibraryPlaces(books) {
  const { api, places: store } = useShelf();
  const [places, setPlaces] = useState(store.readPlaces);
  const byUri = useMemo(() => new Map(books.filter((b) => b.uri).map((b) => [b.uri, b])), [books]);
  const list = useMemo(() => placesList(places).filter((p) => !byUri.size || byUri.has(p.uri)), [places, byUri]);

  useEffect(() => {
    placesList(store.readPlaces()).slice(0, AHEAD).forEach((p) => api.prefetchPassage(p.passageId));
  }, [api, store]);

  const refresh = useCallback(() => setPlaces(store.readPlaces()), [store]);
  const forget = useCallback((uri) => setPlaces(store.forgetPlace(uri)), [store]);

  /** رقم المقطع الذي يُفتح؛ يرمي بخطأ kind عند انقطاع الاتصال ونحوه */
  const resolve = useCallback(async (place) => {
    try {
      const p = await api.fetchLibraryPassage(place.passageId);
      if (p.bookUri === place.uri) return p.id;
    } catch (e) {
      if (e.kind !== 'error') throw e;   // 404: رقم المقطع لم يعد موجوداً — يُبحث بالصفحة
    }
    const book = byUri.get(place.uri) ?? (await api.fetchLibraryBooks()).books.find((b) => b.uri === place.uri);
    const r = await api.fetchPassageAtPage(book.id, place.vol ?? 0, place.page ?? 1);
    return r.passageId;
  }, [byUri, api]);

  return { list, refresh, forget, resolve };
}
