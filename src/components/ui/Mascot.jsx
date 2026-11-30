// Tour companion: a friendly cartoon harbour cat in a captain's cap (original drawing).
export function MascotFace({ size = 56 }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <circle cx="50" cy="56" r="40" fill="#f3a35b" />
      {/* ears */}
      <path d="M16 40 L22 8 L42 26 Z" fill="#f3a35b" />
      <path d="M84 40 L78 8 L58 26 Z" fill="#f3a35b" />
      <path d="M22 34 L25 16 L36 26 Z" fill="#f8c9a4" />
      <path d="M78 34 L75 16 L64 26 Z" fill="#f8c9a4" />
      {/* captain's cap */}
      <path d="M24 30 Q50 6 76 30 L74 36 Q50 28 26 36 Z" fill="#fff" stroke="#14284a" strokeWidth="2" />
      <rect x="24" y="33" width="52" height="7" rx="3" fill="#14284a" />
      <path d="M30 40 Q50 50 70 40 L68 44 Q50 52 32 44 Z" fill="#14284a" />
      <circle cx="50" cy="23" r="4.5" fill="#e2703f" />
      {/* stripes */}
      <path d="M14 58 h10 M13 64 h10 M86 58 h-10 M87 64 h-10" stroke="#d9823e" strokeWidth="3" strokeLinecap="round" />
      {/* eyes */}
      <ellipse cx="37" cy="56" rx="6" ry="7.5" fill="#14284a" />
      <ellipse cx="63" cy="56" rx="6" ry="7.5" fill="#14284a" />
      <circle cx="39" cy="53" r="2" fill="#fff" />
      <circle cx="65" cy="53" r="2" fill="#fff" />
      {/* nose + mouth */}
      <path d="M46 66 L54 66 L50 71 Z" fill="#e2703f" />
      <path d="M50 71 Q45 78 40 74 M50 71 Q55 78 60 74" stroke="#14284a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      {/* whiskers */}
      <path d="M30 70 L12 68 M30 74 L13 78 M70 70 L88 68 M70 74 L87 78" stroke="#14284a" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

// The tour story told by the mascot in a speech bubble.
export default function MascotBubble({ name, children, accentColor = '#38bdf8' }) {
  return (
    <div className="flex items-end gap-2">
      <div className="flex-shrink-0 flex flex-col items-center">
        <MascotFace size={58} />
        <span className="text-[10px] font-bold mt-0.5" style={{ color: accentColor }}>{name}</span>
      </div>
      <div className="relative flex-1 rounded-2xl rounded-bl-md px-4 py-3.5 text-[15px] leading-relaxed text-slate-800 whitespace-pre-line"
        style={{ background: '#fff8ef', boxShadow: '0 4px 14px rgba(0,0,0,0.25)' }}>
        {children}
      </div>
    </div>
  )
}
