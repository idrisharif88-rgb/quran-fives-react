import { useId, useRef } from 'react';
import useInkCentre from '../../hooks/useInkCentre';
import './VerseGlobe.css';

// رقم على أرضٍ فوق نجمة ثمانية تدور (خيار B للآية، ثمّ A لأرقام الخمسات وختماتي).
// lines: المداران الذهبيّ والورديّ — لرقم آية المطلع وحده.
function Orbit({ rotate, color, dash, seconds }) {
  return (
    <g transform={`rotate(${rotate} 21 21)`}>
      <ellipse
        cx="21" cy="21" rx="20" ry="6"
        className="verse-globe-orbit"
        stroke={color} strokeWidth="1.5" strokeDasharray={dash}
        style={{ animationDuration: `${seconds}s` }}
      />
    </g>
  );
}

const FONT_SIZE = { 1: 15, 2: 13, 3: 10.5 };

export default function VerseGlobe({ number, lines = true, className = '', label }) {
  const id = useId().replace(/:/g, '');
  const text = String(number);
  const fontSize = FONT_SIZE[Math.min(text.length, 3)];
  const textRef = useRef(null);
  const { x, y } = useInkCentre(textRef, text, 21, 21, fontSize);
  return (
    <span className={`verse-globe ${className}`.trim()} aria-label={label}>
      <svg viewBox="0 0 42 42" aria-hidden="true">
        <defs>
          <linearGradient id={`vgs${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f5b301" />
            <stop offset=".5" stopColor="#f0567f" />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>
          <radialGradient id={`vge${id}`} cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#3ee08a" />
            <stop offset=".55" stopColor="#0f7a43" />
            <stop offset="1" stopColor="#033d22" />
          </radialGradient>
          <clipPath id={`vgc${id}`}><circle cx="21" cy="21" r="13" /></clipPath>
        </defs>
        <g className="verse-globe-star" fill={`url(#vgs${id})`}>
          <rect x="7" y="7" width="28" height="28" rx="3" />
          <rect x="7" y="7" width="28" height="28" rx="3" transform="rotate(45 21 21)" />
        </g>
        <circle cx="21" cy="21" r="13" fill={`url(#vge${id})`} />
        <g clipPath={`url(#vgc${id})`} opacity=".35">
          <g className="verse-globe-land">
            {[0, 24].map((o) => (
              <path
                key={o}
                d={`M${4 + o} 15 q4 -3 8 0 t8 2 M${10 + o} 24 q3 3 7 1 t6 -3`}
                stroke="#bff5d6" strokeWidth="1.2" fill="none"
              />
            ))}
          </g>
        </g>
        {lines && <Orbit rotate={-25} color="#f5b301" dash="30 90" seconds={2.4} />}
        {lines && <Orbit rotate={35} color="#f0567f" dash="24 96" seconds={3} />}
        <text
          ref={textRef}
          className="verse-globe-number"
          x={x} y={y}
          direction="ltr"
          fontSize={fontSize}
        >
          {text}
        </text>
      </svg>
    </span>
  );
}
