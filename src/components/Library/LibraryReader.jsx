import { useEffect, useRef, useState } from 'react';
import { useShelf } from './libraryShelf';
import { placeLabel } from '../../utils/libraryText';
import { BackIcon, NextIcon } from './LibraryIcons';
import LibraryText from './LibraryText';
import LibraryStatus from './LibraryStatus';
import LibrarySource from './LibrarySource';
import LibraryVoicePlayer, { PlayIcon } from './LibraryVoicePlayer';
import LibraryGoToPage from './LibraryGoToPage';
import useLibraryVoice from '../../hooks/useLibraryVoice';
import useSwipePages from '../../hooks/useSwipePages';
import { markSwipeHint, swipeHintSeen } from '../../utils/swipeHint';
import './LibraryReader.css';

// قراءة المقطع كاملاً مع مسار الباب والمصدر، والتنقّل إلى السابق والتالي
// canVoice: «استمع» بصوت Gemini (إذن libraryVoice) — ▶ وسط الشريط السفلي، والمشغّل يحلّ محلّه
// كلّ مقطع يُفتح يُحفظ موضعاً لكتابه («تابع القراءة»)، والمجاور يُجلب مسبقاً فيُفتح فوراً.
// السحب إلى اليمين = التالي، وإلى اليسار = السابق (كبطاقة الخماسيات)، والأسهم باقية في الأسفل.
// شارة الصفحة تفتح «اذهب إلى صفحة»؛ backRef: زرّ الرجوع يغلق الورقة أوّلاً
export default function LibraryReader({ id, query, onBack, canVoice = false, backRef }) {
  const { title, api, places, words } = useShelf();
  const [currentId, setCurrentId] = useState(id);
  const [passage, setPassage] = useState(() => api.peekPassage(id));
  const [goto, setGoto] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    api.fetchLibraryPassage(currentId, ctrl.signal).then(setPassage, (e) => { if (e.name !== 'AbortError') setError(e.kind); });
    return () => ctrl.abort();
  }, [currentId, attempt, api]);

  const go = (target) => { if (target) { setPassage(api.peekPassage(target)); setError(null); setCurrentId(target); } };
  const [hint, setHint] = useState(() => !swipeHintSeen());
  const topRef = useRef(null);
  const shownRef = useRef(currentId);
  // مقطع جديد يُقرأ من أوّله، لا من حيث وقف التمرير في الذي قبله
  useEffect(() => {
    if (shownRef.current === currentId) return;
    shownRef.current = currentId;
    topRef.current?.parentElement?.scrollTo(0, 0);
  }, [currentId]);
  const retry = () => { setError(null); setAttempt((n) => n + 1); };
  const ready = passage && passage.id === currentId;

  const pageRef = useSwipePages({
    can: { next: Boolean(ready && passage.nextId), prev: Boolean(ready && passage.prevId) },
    onGo: (side) => { markSwipeHint(); setHint(false); go(side === 'next' ? passage.nextId : passage.prevId); },
  });

  // الموضع، ثم التالي ومن بعده والسابق في الخلفية
  useEffect(() => {
    if (!ready) return;
    places.savePlace(passage);
    api.prefetchPassage(passage.nextId).then((next) => api.prefetchPassage(next?.nextId));
    api.prefetchPassage(passage.prevId);
  }, [ready, passage, api, places]);

  useEffect(() => {
    if (!backRef || !goto) return undefined;
    const close = () => setGoto(false);
    backRef.current = close;
    return () => { if (backRef.current === close) backRef.current = null; };
  }, [backRef, goto]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const jump = (r) => {
    setGoto(false);
    go(r.passageId);
    if (!r.exact) setNotice(`الصفحة ${r.asked} ضمن مقطع يبدأ في الصفحة ${r.page}`);
  };
  // آخر المقطع: يتابع في التالي، أو يتوقّف في آخر الكتاب
  const voice = useLibraryVoice({ passageId: currentId, onFinished: () => { if (!passage?.nextId) return null; go(passage.nextId); return passage.nextId; } });
  const showChunks = voice.open && voice.chunks && ready && voice.chunks.join('') === passage.text;

  return (
    <div className="library-screen library-reader" ref={topRef}>
      <div className="library-top">
        <h2>{passage?.book || title}</h2>
        <button type="button" className="library-icon" onClick={onBack} aria-label="رجوع إلى النتائج"><BackIcon /></button>
      </div>

      <div className="library-page" ref={pageRef}>
      {error && <LibraryStatus kind={error} onRetry={retry} />}
      {!error && !ready && <p className="library-hint">جارٍ التحميل…</p>}

      {!error && ready && (
        <>
          {passage.chapterPath.length > 0 && (
            <div className="library-crumbs">
              {passage.chapterPath.map((t, i) => (
                i === passage.chapterPath.length - 1 ? <b key={i}>{t}</b> : <span key={i}>{t} ›</span>
              ))}
            </div>
          )}
          {passage.page != null && (
            <button type="button" className="library-page-tag" onClick={() => setGoto(true)} aria-label={`${placeLabel(passage, true, words)} — اذهب إلى صفحة`}>
              {placeLabel(passage, true, words)} <span aria-hidden="true">▾</span>
            </button>
          )}
          <p className="library-body">
            {showChunks
              ? voice.chunks.map((c, i) => <span key={i} className={`library-chunk${i === voice.cur ? ' on' : ''}`}><LibraryText text={c} query={query} /></span>)
              : <LibraryText text={passage.text} query={query} />}
          </p>
          <LibrarySource passage={passage} />
        </>
      )}
      </div>
      {hint && ready && (passage.nextId || passage.prevId) && <div className="library-swipe-hint">اسحب للتنقّل</div>}

      {voice.open ? <LibraryVoicePlayer voice={voice} /> : (
      <div className="library-nav">
        <button type="button" className="library-icon" disabled={!ready || !passage.prevId} onClick={() => go(passage.prevId)} aria-label="السابق"><BackIcon /></button>
        {canVoice && ready
          ? <button type="button" className="library-icon library-voice-main" onClick={voice.start} aria-label={`استمع — ${placeLabel(passage, false, words)}`}><PlayIcon /></button>
          : <span>{ready ? placeLabel(passage, false, words) : ''}</span>}
        <button type="button" className="library-icon" disabled={!ready || !passage.nextId} onClick={() => go(passage.nextId)} aria-label="التالي"><NextIcon /></button>
      </div>
      )}
      {goto && ready && (
        <LibraryGoToPage bookId={passage.bookId} vol={passage.vol} page={passage.page} onGo={jump} onClose={() => setGoto(false)} />
      )}
      {notice && <div className="library-notice" role="status">{notice}</div>}
    </div>
  );
}
