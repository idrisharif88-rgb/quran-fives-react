import { useEffect, useState } from 'react';
import LibraryStatus from './LibraryStatus';
import { useShelf } from './libraryShelf';

// كتاب مختار بلا بحث (معاينة الجولة ب، 2026-12-14): «اقرأ من البداية» وأبواب الكتاب، كلّ باب يفتح أوّل مقطع فيه.
// البحث داخل الكتاب يبقى من الشريط أعلاه.
const ReadIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5V19" />
  </svg>
);
const where = (c) => (c.page ? `${c.vol > 1 ? `ج${c.vol} · ` : ''}ص ${c.page}` : '');

export default function LibraryBookStart({ book, onOpen }) {
  const { api, words } = useShelf();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    api.fetchBookContents(book.id, ctrl.signal).then(setData, (e) => { if (e.name !== 'AbortError') setError(e.kind); });
    return () => ctrl.abort();
  }, [book.id, attempt, api]);

  if (error) return <LibraryStatus kind={error} onRetry={() => { setError(null); setAttempt((n) => n + 1); }} />;
  return (
    <div className="library-start">
      <div className="library-start-card">
        <b>{book.name}</b>
        {book.by && <small>{book.by}</small>}
        <button type="button" className="library-start-read" disabled={!data} onClick={() => onOpen(data.first)}>
          <ReadIcon /> اقرأ من البداية
        </button>
      </div>
      {data?.chapters.length > 1 && (
        <div className="library-start-toc">
          <h3>{words.chapters}</h3>
          {data.chapters.map((c) => (
            <button type="button" key={c.passageId} onClick={() => onOpen(c.passageId)}>
              <span>{c.title}</span>{words.chapterPages && <small>{where(c)}</small>}
            </button>
          ))}
        </div>
      )}
      {!data && <p className="library-hint">جارٍ التحميل…</p>}
    </div>
  );
}
