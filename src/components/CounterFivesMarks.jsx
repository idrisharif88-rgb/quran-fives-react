import { useEffect, useState } from 'react';
import { fivesOnPage } from '../utils/pageFives';
import { SURAH_METADATA } from '../data/quranConstants';
import VerseGlobe from './VerseGlobe/VerseGlobe';
import CounterExtraFivesPage from './CounterExtraFivesPage';
import './CounterFivesMarks.css';

// أربع زوايا حول الدائرة، بترتيب القراءة: أعلى يمين، أعلى يسار، أسفل يمين، أسفل يسار
const CORNERS = ['top-right', 'top-left', 'bottom-right', 'bottom-left'];

// خماسية فُتحت من صفحة البقية: الرجوع إلى العدّاد يعيد فتح الصفحة نفسها (خلال 10 دقائق)
const REOPEN_MS = 10 * 60 * 1000;
let reopenExtra = null;   // { page, at }

const labelOf = (m) => `${SURAH_METADATA[m.surah - 1].name} ${m.ayah}`;

/**
 * آيات الصفحة الجارية التي رقمها من مضاعفات الخمسة (5، 10، 15…) أيقوناتٍ في زوايا دائرة العدّاد.
 * أكثر من أربع: ثلاث، والرابعة أرضٌ عليها «+N» تفتح صفحة مستقلّة بالبقية وحدها (المالك، 2026-12-06).
 * الضغط على رقم ينتقل إلى خماسيته.
 * @param backRef يضع فيه إغلاق صفحة البقية ما دامت مفتوحة (زرّ الرجوع في الهاتف)
 */
export default function CounterFivesMarks({ page, onOpen, backRef, children }) {
  const [moreFor, setMoreFor] = useState(() => {   // رقم الصفحة التي فُتحت لها صفحة البقية
    const r = reopenExtra;
    reopenExtra = null;
    return r && Date.now() - r.at < REOPEN_MS ? r.page : null;
  });
  const marks = fivesOnPage(page);
  const crowded = marks.length > CORNERS.length;
  const shown = crowded ? marks.slice(0, CORNERS.length - 1) : marks;
  const rest = crowded ? marks.slice(CORNERS.length - 1) : [];
  const isMoreOpen = moreFor === page && rest.length > 0;

  useEffect(() => {
    if (!backRef || !isMoreOpen) return undefined;
    const close = () => setMoreFor(null);
    backRef.current = close;
    return () => { if (backRef.current === close) backRef.current = null; };
  }, [backRef, isMoreOpen]);

  const mark = (m, corner) => (
    <button
      key={`${m.surah}:${m.ayah}`}
      type="button"
      className={`counter-five-mark ${corner || ''}`.trim()}
      onClick={() => { setMoreFor(null); onOpen(m); }}
      title={labelOf(m)}
      aria-label={labelOf(m)}
    >
      <VerseGlobe number={m.ayah} lines={false} className="counter-five-globe" />
    </button>
  );

  return (
    <div className="counter-fives-wrap">
      {children}
      {shown.map((m, i) => mark(m, CORNERS[i]))}
      {crowded && (
        <button
          type="button"
          className={`counter-five-mark is-extra ${CORNERS[CORNERS.length - 1]}`}
          onClick={() => setMoreFor(page)}
          aria-expanded={isMoreOpen}
          aria-label={`بقية الخماسيات: ${rest.length}`}
        >
          <VerseGlobe number={`+${rest.length}`} lines={false} className="counter-five-globe" />
        </button>
      )}
      {isMoreOpen && (
        <CounterExtraFivesPage
          page={page}
          marks={rest}
          onOpen={(m) => { reopenExtra = { page, at: Date.now() }; setMoreFor(null); onOpen(m); }}
          onBack={() => setMoreFor(null)}
        />
      )}
    </div>
  );
}
