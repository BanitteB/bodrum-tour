// Brand badge: nautical-stripe compass inside a lettered ring.
// Pure SVG so it stays crisp at any size and works offline.
export default function BrandLogo({ size = 180, className = '' }) {
  const id = 'brand-logo'
  const ringText = '• REVEAL • OTER TRAIL • OUTDOORS • TRAVEL • EXPLORE '
  const stripes = Array.from({ length: 11 }, (_, i) => 47 + i * 10)

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className}
      role="img" aria-label="Oter Trail">
      <defs>
        {/* Starts at the bottom and runs clockwise, so the words read around the ring */}
        <path id={`${id}-ring`} d="M100,181 A81,81 0 1,1 100.01,181" fill="none" />
        <clipPath id={`${id}-inner`}><circle cx="100" cy="100" r="58" /></clipPath>
      </defs>

      <circle cx="100" cy="100" r="96" fill="#14284a" stroke="#fff" strokeWidth="3.5" />

      <text fill="#fff" fontFamily="Inter, system-ui, sans-serif" fontWeight="800"
        fontSize="15" letterSpacing="1.5">
        <textPath href={`#${id}-ring`} startOffset="0" textLength="500" lengthAdjust="spacing">
          {ringText}
        </textPath>
      </text>

      <circle cx="100" cy="100" r="62" fill="#14284a" stroke="#fff" strokeWidth="3.5" />
      <g clipPath={`url(#${id}-inner)`}>
        <rect x="40" y="40" width="120" height="120" fill="#fff" />
        {stripes.map(y => <rect key={y} x="40" y={y} width="120" height="5.5" fill="#3a6fb5" />)}
      </g>

      {/* Needle: light-blue north, navy south, white pivot */}
      <polygon points="100,46 89,100 111,100" fill="#38bdf8" stroke="#14284a" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points="89,100 111,100 100,150" fill="#14284a" />
      <circle cx="100" cy="100" r="4.5" fill="#fff" />
    </svg>
  )
}
