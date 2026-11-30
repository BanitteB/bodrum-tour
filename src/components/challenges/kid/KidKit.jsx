import { useState } from 'react'
import { CheckCircle2, Lightbulb, ChevronDown, ChevronUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'

// Shared building blocks for the kid-friendly challenge types.

export function InstructionCard({ emoji, label, text, accentColor, children }) {
  return (
    <div className="rounded-2xl p-4"
      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-lg leading-none">{emoji}</span>
        <span className="text-xs font-bold tracking-wider uppercase" style={{ color: accentColor }}>{label}</span>
      </div>
      {text && <p className="text-white/90 text-base leading-relaxed whitespace-pre-line">{text}</p>}
      {children}
    </div>
  )
}

// No point penalty here: for kids a hint should feel like help, not punishment.
export function HintBox({ hint, forceOpen = false }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  if (!hint) return null
  const isOpen = open || forceOpen
  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(251,191,36,0.25)' }}>
      <button type="button" onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 active:opacity-80"
        style={{ background: 'rgba(251,191,36,0.08)' }}>
        <Lightbulb className="w-4 h-4 text-amber-400 flex-shrink-0" />
        <span className="text-amber-300 text-sm font-semibold flex-1 text-left">{t('kid_hint')}</span>
        {isOpen ? <ChevronUp className="w-4 h-4 text-amber-400/60" /> : <ChevronDown className="w-4 h-4 text-amber-400/60" />}
      </button>
      {isOpen && (
        <div className="px-4 pb-3 pt-1 animate-fade-in" style={{ background: 'rgba(251,191,36,0.05)' }}>
          <p className="text-white/75 text-sm leading-relaxed">{hint}</p>
        </div>
      )}
    </div>
  )
}

export function DoneCard({ text, sub }) {
  return (
    <div className="rounded-2xl p-5 flex items-center gap-3 animate-scale-in"
      style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
      <CheckCircle2 className="w-8 h-8 text-green-400 flex-shrink-0" />
      <div>
        <div className="text-green-400 font-semibold">{text}</div>
        {sub && <div className="text-white/60 text-sm mt-0.5">{sub}</div>}
      </div>
    </div>
  )
}

export function BigButton({ children, onClick, disabled, gradient, accentColor, type = 'button' }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className="w-full py-4 rounded-2xl font-extrabold text-white text-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-40"
      style={{ background: `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})`, boxShadow: disabled ? 'none' : `0 4px 18px ${accentColor}44` }}>
      {children}
    </button>
  )
}

// Little left-right wiggle for "wrong" feedback.
export function shake(el) {
  if (!el) return
  el.animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' },
     { transform: 'translateX(-5px)' }, { transform: 'translateX(0)' }],
    { duration: 320 },
  )
}

export function vibrate(pattern) {
  try { navigator.vibrate?.(pattern) } catch { /* not supported */ }
}
