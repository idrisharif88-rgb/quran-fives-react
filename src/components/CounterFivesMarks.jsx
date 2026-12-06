import { useEffect, useState } from 'react';
import { fivesOnPage } from '../utils/pageFives';
import { SURAH_METADATA } from '../data/quranConstants';
import VerseGlobe from './VerseGlobe/VerseGlobe';
import CounterExtraFivesPage from './CounterExtraFivesPage';
import { saveExtraPage, takeExtraPage } from '../utils/counterReturn';
import './CounterFivesMarks.css';

// أربع زوايا حول الدائرة، بترتيب القراءة: أعلى يمين، أعلى يسار، أسفل يمين، أسفل يسار
const CORNERS = ['top-right', 'top-left', 'bottom-right', 'bottom-left'];

const labelOf = (m) => `${SURAH_METADATA[m.surah - 1].name} ${m.ayah}`;

/**
 * آيات الصفحة الجارية التي رقمها من مضاعفات الخمسة (5، 10، 15…) أيقوناتٍ في زوايا دائرة العدّاد.
 * أكثر من أربع: ثلاث، والرابعة أرضٌ عليها «+N» تفتح صفحة مستقلّة بالبقية وحدها (المالك، 2026-12-06).
 * الضغط على رقم ينتقل إلى خماسيته.
 * @param backRef يضع فيه إغلاق صفحة البقية ما دامت مفتوحة (زرّ الرجوع في الهاتف)
 */
export default function CounterFivesMarks({ page, onOpen, backRef, children }) {
  // رقم الصفحة التي فُتحت لها صفحة البقية؛ تعود مفتوحة بعد خماسية فُتحت منها (counterReturn.js)
  const [restored] = useState(takeExtraPage);   // عائدة من خماسية: تظهر فوراً بلا حركة دخول
  const [moreFor, setMoreFor] = useState(restored);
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
          instant={restored === page}
          onOpen={(m) => { saveExtraPage(page); setMoreFor(null); onOpen(m); }}
          onBack={() => setMoreFor(null)}
        />
      )}
    </div>
  );
}
