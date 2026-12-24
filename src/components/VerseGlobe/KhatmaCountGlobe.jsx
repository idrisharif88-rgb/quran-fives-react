import { useRef } from 'react';
import useInkCentre from '../../hooks/useInkCentre';
import GlobeStar from './GlobeStar';
import './VerseGlobe.css';
import './KhatmaCountGlobe.css';

// زرّ «ختماتي»: العدد والكلمة داخل النجمة الساكنة نفسها (VerseGlobe) بحجم أكبر.
export default function KhatmaCountGlobe({ count }) {
  const text = String(count);
  const fontSize = text.length > 2 ? 10 : 13;
  const textRef = useRef(null);
  const { x, y } = useInkCentre(textRef, text, 21, 18, fontSize);
  return (
    <span className="verse-globe khatma-count-globe" aria-hidden="true">
      <svg viewBox="0 0 42 42">
        <GlobeStar side={25.9} ring={12.8} />
        <text ref={textRef} className="verse-globe-number" x={x} y={y} direction="ltr" fontSize={fontSize}>{text}</text>
        <text className="khatma-count-globe-label" x="21" y="28.5" textAnchor="middle" fontSize="5.6">ختماتي</text>
      </svg>
    </span>
  );
}
