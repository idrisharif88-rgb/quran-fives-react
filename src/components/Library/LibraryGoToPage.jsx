import { useEffect, useRef, useState } from 'react';
import LibraryStatus from './LibraryStatus';
import './LibraryGoToPage.css';
import { useShelf } from './libraryShelf';

// «اذهب إلى صفحة» من القارئ: يُفتح بالضغط على شارة الصفحة.
// المجلدات أزرار (تُخفى لكتاب بمجلد واحد)، والصفحة رقم بين أوّل صفحة وآخرها في المجلد.
// onGo({ passageId, vol, page, exact, asked }) — exact=false: الصفحة داخل مقطع يبدأ قبلها
export default function LibraryGoToPage({ bookId, vol: startVol, page: startPage, onGo, onClose }) {
  const { api, words } = useShelf();
  const [vols, setVols] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [vol, setVol] = useState(startVol ?? 0);
  const [page, setPage] = useState(startPage ? String(startPage) : '');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    const ctrl = new AbortController();
    api.fetchBookPages(bookId, ctrl.signal).then((r) => {
      setVols(r.vols);
      if (!r.vols.some((v) => v.vol === startVol)) setVol(r.vols[0].vol);
    }, (e) => { if (e.name !== 'AbortError') setError(e.kind); });
    return () => ctrl.abort();
  }, [bookId, startVol, attempt, api]);

  useEffect(() => { if (vols) inputRef.current?.select(); }, [vols]);

  const range = vols?.find((v) => v.vol === vol);
  const n = Number.parseInt(page, 10);
  const valid = range && Number.isFinite(n) && n >= range.from && n <= range.to;

  const go = async (e) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    try {
      const r = await api.fetchPassageAtPage(bookId, vol, n);
      onGo({ ...r, asked: n });
    } catch (err) {
      setError(err.kind || 'error');
      setBusy(false);
    }
  };

  return (
    <>
      <div className="library-scrim" onClick={onClose} />
      <form className="library-sheet library-goto" role="dialog" aria-modal="true" aria-labelledby="library-goto-title" onSubmit={go}>
        <div className="library-grab" />
        <div className="library-sheet-head"><h2 id="library-goto-title">اذهب إلى صفحة</h2></div>
        <div className="library-sheet-body">
          {error && <LibraryStatus kind={error} onRetry={() => { setError(null); setBusy(false); setAttempt((a) => a + 1); }} />}
          {!error && !vols && <p className="library-hint">جارٍ التحميل…</p>}
          {!error && vols && (
            <>
              {vols.length > 1 && (
                <>
                  <div className="library-goto-label" id="library-goto-vol">{words.volume}</div>
                  <div className="library-goto-vols" role="radiogroup" aria-labelledby="library-goto-vol">
                    {vols.map((v) => (
                      <button key={v.vol} type="button" role="radio" aria-checked={v.vol === vol} className={v.vol === vol ? 'on' : ''} onClick={() => setVol(v.vol)}>{v.vol}</button>
                    ))}
                  </div>
                </>
              )}
              <label className="library-goto-label" htmlFor="library-goto-page">الصفحة</label>
              <div className="library-goto-page">
                <input
                  id="library-goto-page"
                  ref={inputRef}
                  value={page}
                  onChange={(e) => setPage(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                  inputMode="numeric"
                  enterKeyHint="go"
                  dir="ltr"
                  aria-describedby="library-goto-range"
                  aria-invalid={page !== '' && !valid}
                />
                {range && <small id="library-goto-range">من {range.from} إلى {range.to}</small>}
              </div>
            </>
          )}
        </div>
        {!error && vols && (
          <div className="library-sheet-foot">
            <button type="submit" className="library-apply" disabled={!valid || busy}>{busy ? 'جارٍ الفتح…' : 'اذهب'}</button>
          </div>
        )}
      </form>
    </>
  );
}
