import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronUp, ChevronDown } from 'lucide-react'
import { InstructionCard, HintBox, DoneCard, shake, vibrate } from './KidKit'

// Combination padlock: one wheel per digit of the answer. Turn the wheels, then pull the shackle.
function Wheel({ value, onChange, disabled, accentColor }) {
  const start = useRef(null)
  const step = (d) => { if (!disabled) { onChange((value + d + 10) % 10); vibrate(6) } }
  // Swipe up/down on the wheel to turn it.
  const onDown = (e) => { start.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) }
  const onMove = (e) => {
    if (start.current == null) return
    const dy = e.clientY - start.current
    if (Math.abs(dy) > 22) { step(dy < 0 ? 1 : -1); start.current = e.clientY }
  }
  const onUp = () => { start.current = null }
  const digit = (d) => (d + 10) % 10
  return (
    <div className="flex flex-col items-center gap-1">
      <button type="button" onClick={() => step(1)} disabled={disabled} aria-label="up"
        className="w-12 h-8 flex items-center justify-center rounded-lg active:scale-90 transition-transform disabled:opacity-30"
        style={{ background: 'rgba(255,255,255,0.1)' }}>
        <ChevronUp className="w-6 h-6 text-white" />
      </button>
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        className="relative w-12 h-24 rounded-lg overflow-hidden select-none"
        style={{ background: 'linear-gradient(180deg,#1f2937,#4b5563 30%,#e5e7eb 50%,#4b5563 70%,#1f2937)', touchAction: 'none',
          boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.6)' }}>
        <div className="absolute inset-x-0 top-0 h-8 flex items-center justify-center text-lg font-black text-white/30 tabular-nums">{digit(value + 1)}</div>
        <div className="absolute inset-x-0 top-8 h-8 flex items-center justify-center text-3xl font-black text-slate-900 tabular-nums"
          style={{ borderTop: `2px solid ${accentColor}`, borderBottom: `2px solid ${accentColor}` }}>{value}</div>
        <div className="absolute inset-x-0 top-16 h-8 flex items-center justify-center text-lg font-black text-white/30 tabular-nums">{digit(value - 1)}</div>
      </div>
      <button type="button" onClick={() => step(-1)} disabled={disabled} aria-label="down"
        className="w-12 h-8 flex items-center justify-center rounded-lg active:scale-90 transition-transform disabled:opacity-30"
        style={{ background: 'rgba(255,255,255,0.1)' }}>
        <ChevronDown className="w-6 h-6 text-white" />
      </button>
    </div>
  )
}

export default function LockChallenge({ challenge, isCompleted, accentColor, gradient, onComplete }) {
  const { t } = useTranslation()
  const answers = String(challenge.answer || '').split('|').map(s => s.replace(/\D/g, '')).filter(Boolean)
  const len = Math.max(1, Math.min(8, (answers[0] || '000').length))
  const [digits, setDigits] = useState(() => Array(len).fill(0))
  const [wrong, setWrong] = useState(0)
  const [showWrong, setShowWrong] = useState(false)
  const [open, setOpen] = useState(false)
  const lockRef = useRef(null)

  const setDigit = (i, v) => { setDigits(d => d.map((x, k) => (k === i ? v : x))); setShowWrong(false) }

  const pull = () => {
    if (open) return
    const code = digits.join('')
    if (answers.includes(code)) {
      setOpen(true)
      vibrate([60, 40, 200])
      setTimeout(() => onComplete(Math.min(wrong * 10, 30)), 1600)
    } else {
      setWrong(w => w + 1)
      setShowWrong(true)
      vibrate([40, 30, 40])
      shake(lockRef.current)
    }
  }

  if (isCompleted) return <DoneCard text={t('kid_lock_done')} sub={answers[0]} />

  const shackleColor = open ? '#22c55e' : '#cbd5e1'
  return (
    <div className="space-y-3">
      <InstructionCard emoji="🔒" label={t('kid_label_lock')} text={challenge.instruction || t('kid_lock_help')} accentColor={accentColor} />

      <div className="rounded-2xl pt-6 pb-5 flex flex-col items-center" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div ref={lockRef} className="flex flex-col items-center">
          {/* Shackle: tap it to pull the lock open */}
          <button type="button" onClick={pull} aria-label={t('kid_lock_open')}
            className="relative -mb-3 z-0 transition-transform duration-500 ease-out"
            style={{ transform: open ? 'translateY(-26px) rotate(-12deg)' : 'none', transformOrigin: '20% 100%' }}>
            <svg width="150" height="90" viewBox="0 0 150 90">
              <path d="M25 90 V55 a50 50 0 0 1 100 0 V90" fill="none" stroke={shackleColor} strokeWidth="18" strokeLinecap="round" />
              <path d="M25 90 V55 a50 50 0 0 1 100 0 V90" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="4" strokeLinecap="round" transform="translate(-4 0)" />
            </svg>
          </button>
          {/* Body with the digit wheels */}
          <div className="relative z-10 rounded-3xl px-4 pt-4 pb-5 flex flex-col items-center"
            style={{ background: open ? 'linear-gradient(160deg,#16a34a,#065f46)' : `linear-gradient(160deg, ${gradient[0]}, ${gradient[1]})`,
              boxShadow: '0 10px 30px rgba(0,0,0,0.45), inset 0 2px 0 rgba(255,255,255,0.15)', border: '2px solid rgba(255,255,255,0.12)' }}>
            <div className="flex gap-2">
              {digits.map((d, i) => <Wheel key={i} value={d} onChange={v => setDigit(i, v)} disabled={open} accentColor={accentColor} />)}
            </div>
            <div className="mt-3 text-white/70 text-[11px] font-bold tracking-[0.3em] uppercase">{open ? '🔓' : '🔒'}</div>
          </div>
        </div>

        {!open && (
          <button type="button" onClick={pull}
            className="mt-5 px-8 py-3.5 rounded-2xl font-extrabold text-white text-lg active:scale-95 transition-transform"
            style={{ background: `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})`, boxShadow: `0 4px 18px ${accentColor}44` }}>
            {t('kid_lock_open')}
          </button>
        )}
        {showWrong && <p className="mt-3 text-red-300 text-sm font-semibold animate-fade-in">{t('kid_lock_wrong')}</p>}
        {open && <p className="mt-4 text-green-400 text-xl font-black animate-scale-in">{t('kid_lock_done')}</p>}
      </div>
      <HintBox hint={challenge.hint} forceOpen={wrong >= 2} />
    </div>
  )
}
