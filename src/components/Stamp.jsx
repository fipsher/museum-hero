import { useId } from 'react';

// A rubber-stamp style badge: double ring, museum name around the top,
// booklet number + date in the middle, slightly rough "ink" edges.
export default function Stamp({ museum, date, color, size = 180, className = '' }) {
  const uid = useId().replace(/:/g, '');
  // Short name for the ring: drop the bit after a dash or bracket, then shrink the font to fit the arc.
  const name = museum.name.split(/ [–(]/)[0].trim();
  const fontSize = Math.max(7.5, Math.min(15, (190 / name.length - 1) / 0.74));
  const day = new Date(date).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <svg
      className={`stamp ${className}`}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Stamp: ${museum.name}, ${day}`}
      style={{ color }}
    >
      <defs>
        <filter id={`ink-${uid}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={museum.id} result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5" result="rough" />
          <feComponentTransfer in="noise" result="holes">
            <feFuncA type="discrete" tableValues="1 1 1 1 1 1 0.2 1 1 1" />
          </feComponentTransfer>
          <feComposite in="rough" in2="holes" operator="in" />
        </filter>
        <path id={`top-${uid}`} d="M 30 100 A 70 70 0 0 1 170 100" />
        <path id={`bottom-${uid}`} d="M 34 100 A 66 66 0 0 0 166 100" />
      </defs>
      <g filter={`url(#ink-${uid})`} fill="currentColor" stroke="currentColor">
        <circle cx="100" cy="100" r="94" fill="none" strokeWidth="5" />
        <circle cx="100" cy="100" r="84" fill="none" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="50" fill="none" strokeWidth="1.5" />
        <text fontSize={fontSize} fontWeight="800" letterSpacing="1" stroke="none" textAnchor="middle">
          <textPath href={`#top-${uid}`} startOffset="50%">{name.toUpperCase()}</textPath>
        </text>
        <text fontSize="11" fontWeight="700" letterSpacing="1.5" stroke="none" textAnchor="middle" dominantBaseline="hanging">
          <textPath href={`#bottom-${uid}`} startOffset="50%">★ KRAKÓW · MUSEUM HERO ★</textPath>
        </text>
        <text x="100" y="98" fontSize="38" fontWeight="900" textAnchor="middle" stroke="none">{museum.id}</text>
        <text x="100" y="122" fontSize="11" fontWeight="700" textAnchor="middle" stroke="none" letterSpacing="1">
          {day.toUpperCase()}
        </text>
      </g>
    </svg>
  );
}
