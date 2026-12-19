import { useRef, useState } from 'react';
import useInkCentre from '../../hooks/useInkCentre';
import { SURAH_METADATA } from '../../data/quranConstants';
import './PageStartNumber.css';

const FONT_SIZE = { 1: 17, 2: 15, 3: 12 };
const PETALS = Array.from({ length: 12 }, (_, i) => i * 30);

// رقم الآية التي تبدأ بها الصفحة، أعلى البطاقة (المالك، 2026-12-19، الخيار B): فاصلة آية كالمصحف —
// مخفيّ: إطار وفيه «؟»، وباللمس تمتلئ ويظهر الرقم والسورة. يُركَّب بمفتاح الصفحة فيُخفى عند التنقّل.
export default function PageStartNumber({ surah, ayah, always }) {
  const [revealed, setRevealed] = useState(false);
  const shown = always || revealed;
  const text = shown ? String(ayah) : '؟';
  const fontSize = FONT_SIZE[text.length];
  const textRef = useRef(null);
  const { x, y } = useInkCentre(textRef, text, 21, 21, fontSize);
  return (
    <div className={`page-start-number${shown ? '' : ' is-hidden'}`}>
      <button
        type="button"
        className={`page-start-number-btn${shown ? ' is-shown' : ''}`}
        aria-label={shown ? `الآية ${ayah}` : 'أظهر رقم الآية'}
        disabled={always}
        onClick={() => setRevealed((v) => !v)}
      >
        <svg key={text} viewBox="0 0 42 42" aria-hidden="true">
          <g className="page-start-number-ring">
            {PETALS.map((angle) => <circle key={angle} cx="21" cy="5.2" r="3.4" transform={`rotate(${angle} 21 21)`} />)}
            <circle cx="21" cy="21" r="16" />
          </g>
          <circle className="page-start-number-face" cx="21" cy="21" r="13.4" />
          <text ref={textRef} x={x} y={y} direction="ltr" fontSize={fontSize}>{text}</text>
        </svg>
      </button>
      <div className="page-start-number-surah" aria-live="polite">
        {shown ? `سورة ${SURAH_METADATA[surah - 1].name}` : ''}
      </div>
    </div>
  );
}
