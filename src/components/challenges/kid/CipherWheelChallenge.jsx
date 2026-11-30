import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { InstructionCard, HintBox, DoneCard, vibrate } from './KidKit'

// Secret code wheel (Caesar cipher). The message is shown encrypted; the child turns the
// inner wheel and the decoded text updates live until it makes sense.
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const STEP = 360 / 26

function normalizeWord(s) {
  return s.toUpperCase()
    .replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'SS')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
}
function rot(text, k) {
  return [...text].map(ch => {
    const i = A.indexOf(ch)
    return i < 0 ? ch : A[(i + k + 26 * 10) % 26]
  }).join('')
}

export default function CipherWheelChallenge({ challenge, isCompleted, accentColor, onComplete }) {
  const { t } = useTranslation()
  const plain = useMemo(() => normalizeWord((challenge.answer || '').split('|')[0].trim()), [challenge.answer])
  const shift = ((challenge.shift % 26) + 26) % 26 || 3
  const secret = useMemo(() => rot(plain, shift), [plain, shift])
  const [k, setK] = useState(0) // how far the wheel is turned
  const [cracked, setCracked] = useState(false)
  const drag = useRef(null)
  const wheelRef = useRef(null)

  const decoded = rot(secret, -k)

  const setTurn = (next) => {
    if (cracked || isCompleted) return
    const v = ((next % 26) + 26) % 26
    if (v !== k) vibrate(8)
    setK(v)
    if (v === shift) {
      setCracked(true)
      vibrate([100, 60, 200])
      setTimeout(() => onComplete(0), 1400)
    }
  }

  // Drag around the centre to turn the wheel.
  const angleAt = (e) => {
    const r = wheelRef.current.getBoundingClientRect()
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI
  }
  const onDown = (e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { a: angleAt(e), k } }
  const onMove = (e) => {
    if (!drag.current) return
    let d = angleAt(e) - drag.current.a
    if (d > 180) d -= 360
    if (d < -180) d += 360
    setTurn(drag.current.k - Math.round(d / STEP))
  }
  const onUp = () => { drag.current = null }

  if (isCompleted) return <DoneCard text={t('kid_cipher_done')} sub={plain} />

  // Outer ring = secret letters (fixed). Inner ring = real letters, turned by k.
  const ring = (radius, letters, offsetSteps, color, size) => letters.split('').map((ch, i) => {
    const ang = (i + offsetSteps) * STEP - 90
    const x = 100 + radius * Math.cos(ang * Math.PI / 180)
    const y = 100 + radius * Math.sin(ang * Math.PI / 180)
    return (
      <text key={ch} x={x} y={y} fill={color} fontSize={size} fontWeight="800" textAnchor="middle" dominantBaseline="central"
        transform={`rotate(${ang + 90} ${x} ${y})`} fontFamily="Inter, system-ui, sans-serif">{ch}</text>
    )
  })

  return (
    <div className="space-y-3">
      <InstructionCard emoji="🔐" label={t('kid_label_cipher')} text={challenge.instruction || t('kid_cipher_help')} accentColor={accentColor} />

      <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="text-center mb-1 text-white/40 text-[11px] font-bold tracking-widest uppercase">{t('kid_cipher_message')}</div>
        <div className="text-center font-mono font-black text-2xl tracking-[0.25em] text-white/60 break-all">{secret}</div>
        <div className="text-center mt-3 mb-1 text-white/40 text-[11px] font-bold tracking-widest uppercase">{t('kid_cipher_decoded')}</div>
        <div className="text-center font-mono font-black text-3xl tracking-[0.25em] break-all transition-colors"
          style={{ color: cracked ? '#4ade80' : accentColor }}>{decoded}</div>
      </div>

      <div className="flex items-center justify-center gap-2">
        <button type="button" onClick={() => setTurn(k + 1)} disabled={cracked}
          className="w-12 h-12 rounded-full flex items-center justify-center active:scale-90 transition-transform"
          style={{ background: 'rgba(255,255,255,0.1)' }} aria-label="turn left">
          <ChevronLeft className="w-7 h-7 text-white" />
        </button>
        <svg ref={wheelRef} viewBox="0 0 200 200" className="w-60 h-60 select-none" style={{ touchAction: 'none' }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <circle cx="100" cy="100" r="97" fill="#14284a" stroke={cracked ? '#22c55e' : accentColor} strokeWidth="3" />
          {ring(84, A, 0, '#ffffff', 12)}
          <circle cx="100" cy="100" r="71" fill="#e2703f" />
          <g style={{ transition: 'transform 0.15s' }}>{ring(60, A, k, '#14284a', 11)}</g>
          <circle cx="100" cy="100" r="46" fill="#fff8ef" />
          <text x="100" y="94" textAnchor="middle" fontSize="22" fontWeight="900" fill="#14284a">{k}</text>
          <text x="100" y="114" textAnchor="middle" fontSize="9" fontWeight="700" fill="#14284a" opacity="0.6">{t('kid_cipher_turns')}</text>
          {/* pointer at the top */}
          <path d="M100 2 L94 12 L106 12 Z" fill={cracked ? '#22c55e' : '#fff'} />
        </svg>
        <button type="button" onClick={() => setTurn(k - 1)} disabled={cracked}
          className="w-12 h-12 rounded-full flex items-center justify-center active:scale-90 transition-transform"
          style={{ background: 'rgba(255,255,255,0.1)' }} aria-label="turn right">
          <ChevronRight className="w-7 h-7 text-white" />
        </button>
      </div>
      {cracked && <p className="text-center text-green-400 text-xl font-black animate-scale-in">{t('kid_cipher_done')}</p>}
      <HintBox hint={challenge.hint} />
    </div>
  )
}
