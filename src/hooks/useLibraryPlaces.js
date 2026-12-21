import { useCallback, useMemo, useState } from 'react';
import { readPlaces, placesList, forgetPlace } from '../utils/libraryPlaces';
import { fetchLibraryPassage, fetchPassageAtPage } from '../utils/libraryApi';

// «تابع القراءة»: المواضع المحفوظة لكتب ما زالت في المكتبة ويراها الحساب،
// وفتح الموضع: رقم المقطع إن بقي في الكتاب نفسه، وإلا المجلد والصفحة (بعد إعادة بناء المكتبة)
export default function useLibraryPlaces(books) {
  const [places, setPlaces] = useState(readPlaces);
  const byUri = useMemo(() => new Map(books.filter((b) => b.uri).map((b) => [b.uri, b])), [books]);
  const list = useMemo(() => placesList(places).filter((p) => byUri.has(p.uri)), [places, byUri]);

  const refresh = useCallback(() => setPlaces(readPlaces()), []);
  const forget = useCallback((uri) => setPlaces(forgetPlace(uri)), []);

  /** رقم المقطع الذي يُفتح؛ يرمي بخطأ kind عند انقطاع الاتصال ونحوه */
  const resolve = useCallback(async (place) => {
    try {
      const p = await fetchLibraryPassage(place.passageId);
      if (p.bookUri === place.uri) return p.id;
    } catch (e) {
      if (e.kind !== 'error') throw e;   // 404: رقم المقطع لم يعد موجوداً — يُبحث بالصفحة
    }
    const book = byUri.get(place.uri);
    const r = await fetchPassageAtPage(book.id, place.vol ?? 0, place.page ?? 1);
    return r.passageId;
  }, [byUri]);

  return { list, refresh, forget, resolve };
}
