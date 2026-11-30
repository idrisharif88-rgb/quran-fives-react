import { useId, useRef } from 'react';
import useInkCentre from '../../hooks/useInkCentre';
import './VerseGlobe.css';
import './KhatmaCountGlobe.css';

// زرّ «ختماتي» أرضٌ (خيار F، 2026-11-30): العدد و«ختماتي» داخلها، والنجمة تدور خلفها،
// والمداران الذهبيّ والورديّ يجريان حولها. الأرض بحجم الدائرة القديمة (2.5سم).
export default function KhatmaCountGlobe({ count }) {
  const id = useId().replace(/:/g, '');
  const text = String(count);
  const fontSize = text.length > 2 ? 10 : 13;
  const textRef = useRef(null);
  const { x, y } = useInkCentre(textRef, text, 21, 18, fontSize);
  return (
    <span className="verse-globe khatma-count-globe" aria-hidden="true">
      <svg viewBox="0 0 42 42">
        <defs>
          <linearGradient id={`kgs${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f5b301" />
            <stop offset=".5" stopColor="#f0567f" />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>
          <radialGradient id={`kge${id}`} cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#3ee08a" />
            <stop offset=".55" stopColor="#0f7a43" />
            <stop offset="1" stopColor="#033d22" />
          </radialGradient>
          <clipPath id={`kgc${id}`}><circle cx="21" cy="21" r="16" /></clipPath>
        </defs>
        <g className="verse-globe-star" fill={`url(#kgs${id})`}>
          <rect x="5" y="5" width="32" height="32" rx="3" />
          <rect x="5" y="5" width="32" height="32" rx="3" transform="rotate(45 21 21)" />
        </g>
        <circle cx="21" cy="21" r="16" fill={`url(#kge${id})`} />
        <g clipPath={`url(#kgc${id})`} opacity=".3">
          <g className="verse-globe-land">
            {[0, 24].map((o) => (
              <path
                key={o}
                d={`M${2 + o} 12 q4 -3 8 0 t8 2 M${8 + o} 30 q3 3 7 1 t6 -3`}
                stroke="#bff5d6" strokeWidth="1.2" fill="none"
              />
            ))}
          </g>
        </g>
        <g transform="rotate(-25 21 21)">
          <ellipse className="verse-globe-orbit" cx="21" cy="21" rx="21" ry="6.5" stroke="#f5b301" strokeWidth="1.3" strokeDasharray="30 100" style={{ animationDuration: '2.4s' }} />
        </g>
        <g transform="rotate(35 21 21)">
          <ellipse className="verse-globe-orbit" cx="21" cy="21" rx="21" ry="6.5" stroke="#f0567f" strokeWidth="1.3" strokeDasharray="24 106" style={{ animationDuration: '3s' }} />
        </g>
        <text ref={textRef} className="verse-globe-number" x={x} y={y} direction="ltr" fontSize={fontSize}>{text}</text>
        <text className="khatma-count-globe-label" x="21" y="30.5" textAnchor="middle" fontSize="5.6">ختماتي</text>
      </svg>
    </span>
  );
}
