import { useMemo, useState } from 'react';
import VerseNotesBack from './VerseNotesBack';
import VerseBackTabs from './Virtues/VerseBackTabs';
import useSurahVirtues from '../hooks/useSurahVirtues';
import { virtuesForVerses } from '../utils/surahVirtues';
import HifzMushafVerses from './hifz/HifzMushafVerses';
import VerseStyleGrip from './VerseStyleGrip';
import AgentCardButton from './AgentCardButton/AgentCardButton';
import VerseGlobe from './VerseGlobe/VerseGlobe';
import { noteKey } from '../utils/verseNotesFile';
import './TextDisplay.css';

function Verse({ verse }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const words = verse.t.split(' ');
  const isLong = words.length > 7;

  const displayedText = isLong && !isExpanded
    ? words.slice(0, 7).join(' ') + ' ...'
    : verse.t;

  return (
    <span className="verse-text">
      {displayedText}
      {isLong && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="expand-btn"
          title={isExpanded ? 'عرض أقل' : 'عرض المزيد'}
        >
          {isExpanded ? '−' : '+'}
        </button>
      )}
    </span>
  );
}

/**
 * Displays one or more Quran verses inside a fixed two-layer card:
 *   verse-card  — outer shell (border, shadow, flex column). Never scrolls.
 *   verse-scroll — inner text area.  Scrolls only when text overflows.
 *
 * @param {object[]} verses        – Array of verse objects { s, a, t }
 * @param {number}  [cornerNumber] – Last verse number of the current khmasiyat
 *                                   (shown as a large number at the bottom-left).
 *                                   Only passed in khmasiyat mode.
 * @param {ReactNode} [cornerAction] – Navigation controls for the corner row. Rendered
 *                                   as a fragment so its children land directly in the
 *                                   row's grid: surah picker centre, step size right.
 * @param {object} [notesFlip]     – Enables the flip button (centre of the corner row,
 *                                   above the surah picker). The back of the card shows
 *                                   the user's note for each verse:
 *                                   { flipped, onFlip, notes, onSave, onImport }.
 * @param {object} [verseStyle]    – Text or Madani mushaf face, switched by the arrow on the
 *                                   card's bottom line: { style: 'text' | 'mushaf', onChange }.
 * @param {Function} [onAsk]       – «المساعد» for permitted accounts: a star under the card's
 *                                   bottom-right corner opens it (AgentCardButton).
 * @param {ReactNode} [head]       – Shown at the top of the card's front, above the verses
 *                                   (the verse number of «بدايات الصفحات»).
 */
export default function TextDisplay({ verses, cornerNumber, cornerAction, cardClassName = '', notesFlip, verseStyle, shine = false, onAsk, head }) {
  // shine (الخماسيات، اختيار المالك 2026-12-06): إطار يتوهّج، رقم الآية على الأرض الدوّارة،
  // وانزلاق ناعم عند التنقّل — من اليسار للتالي ومن اليمين للسابق (قراءة من اليمين).
  const firstId = verses[0] ? verses[0].s * 1000 + verses[0].a : 0;
  const [prevId, setPrevId] = useState(firstId);
  const [slide, setSlide] = useState('');
  if (shine && firstId !== prevId) {
    setPrevId(firstId);
    setSlide(firstId > prevId ? 'slide-next' : 'slide-prev');
  }
  // The turn animation plays only after the user has flipped once, so the
  // card's mount fade-in is not replaced by a flip on first render.
  const [hasFlipped, setHasFlipped] = useState(false);
  const isBack = Boolean(notesFlip?.flipped);
  // The row also hosts the flip button, so it stays on the back with that button alone.
  const hasCornerRow = Boolean(notesFlip) || cornerNumber != null || cornerAction != null;
  const faceClass = hasFlipped ? (isBack ? 'is-back' : 'is-front') : '';
  // علامة التفسير: مصباح على زرّ «i» إن كان لآية من آيات البطاقة تفسير على ظهرها
  const hasNotes = Boolean(notesFlip) && verses.some((verse) => notesFlip.notes?.[noteKey(verse)]?.trim());
  const isMushaf = verseStyle?.style === 'mushaf' && verses.length > 0;
  // «أسرار»: خواص آيات البطاقة — لمن له صلاحية «خواص السور» وحين يوجد شيء يُعرض
  const virtueRows = useSurahVirtues(Boolean(notesFlip?.virtues));
  const virtues = useMemo(() => (virtueRows ? virtuesForVerses(virtueRows, verses) : null), [virtueRows, verses]);
  const hasVirtues = Boolean(virtues && (virtues.verses.length || virtues.whole.length));

  const notesBack = isBack && (
    <VerseNotesBack
      verses={verses}
      notes={notesFlip.notes}
      onSave={notesFlip.onSave}
      onImport={notesFlip.onImport}
      editorBackRef={notesFlip.editorBackRef}
    />
  );

  const card = (
    <div
      key={shine ? firstId : undefined}
      className={`verse-card ${cardClassName} ${faceClass} ${shine ? `is-shine ${slide}` : ''}`.trim()}
    >
      {!isBack && head}
      {isBack ? (
        hasVirtues ? <VerseBackTabs virtues={virtues}>{notesBack}</VerseBackTabs> : notesBack
      ) : (
        <div className={`verse-scroll${isMushaf ? ' is-mushaf' : ''}`}>
          {isMushaf
            ? <HifzMushafVerses refs={verses} />
            : verses.map((verse) => (
              <Verse key={`${verse.s}-${verse.a}`} verse={verse} />
            ))}
        </div>
      )}

      {/* dir=ltr so the grid columns read left→right: number | surah | step */}
      {hasCornerRow && (
        <div className="verse-corner-row" dir="ltr">
          {!isBack && (
            <div className="verse-corner-number" aria-hidden="true">
              {shine && cornerNumber != null
                ? <VerseGlobe number={cornerNumber} lines={false} className="verse-corner-globe" />
                : cornerNumber ?? ''}
            </div>
          )}
          {notesFlip && (
            <button
              type="button"
              className={`verse-flip-btn ${isBack ? 'active' : ''}`.trim()}
              onClick={() => { setHasFlipped(true); notesFlip.onFlip(); }}
              title={isBack ? 'عرض الآيات' : hasNotes ? 'عرض التفسير' : 'عرض الملاحظات'}
              aria-label={isBack ? 'عرض الآيات' : hasNotes ? 'عرض التفسير — لهذه البطاقة تفسير' : 'عرض الملاحظات'}
            >
              {/* الوجه: «i» للمعلومات. الظهر: دائرة خضراء داكنة مصمتة للرجوع إلى الآيات */}
              {isBack
                ? <span className="verse-flip-dot" aria-hidden="true" />
                : <span className="verse-flip-i" aria-hidden="true">i</span>}
              {!isBack && hasNotes && (
                <span className="verse-flip-lamp" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor"><path d="M9 21h6v-1.5H9V21zm3-19a7 7 0 0 0-4 12.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26A7 7 0 0 0 12 2z" /></svg>
                </span>
              )}
            </button>
          )}
          {!isBack && cornerAction}
        </div>
      )}
    </div>
  );
  if (!verseStyle) return card;
  // السهم خارج البطاقة تحت خطّها السفلي: البطاقة تقصّ ما يخرج عنها، فيحملهما غلاف يأخذ مكانها
  return (
    <div className={`verse-card-wrap${!isBack && onAsk ? ' has-ask' : ''}`}>
      {card}
      {!isBack && <VerseStyleGrip style={verseStyle.style} onChange={verseStyle.onChange} />}
      {!isBack && onAsk && <AgentCardButton onClick={onAsk} />}
    </div>
  );
}
