import { useRef } from 'react';
import useInkCentre from '../../hooks/useInkCentre';
import GlobeStar from './GlobeStar';
import './VerseGlobe.css';

// رقم آية على نجمة ثمانية ساكنة: مطلع الصفحة، وزوايا العدّاد، وركن بطاقة الخماسية.
const FONT_SIZE = { 1: 15, 2: 13, 3: 10.5 };

export default function VerseGlobe({ number, className = '', label }) {
  const text = String(number);
  const fontSize = FONT_SIZE[Math.min(text.length, 3)];
  const textRef = useRef(null);
  const { x, y } = useInkCentre(textRef, text, 21, 21, fontSize);
  return (
    <span className={`verse-globe ${className}`.trim()} aria-label={label}>
      <svg viewBox="0 0 42 42" aria-hidden="true">
        <GlobeStar side={22.7} ring={11.2} />
        <text ref={textRef} className="verse-globe-number" x={x} y={y} direction="ltr" fontSize={fontSize}>{text}</text>
      </svg>
    </span>
  );
}
