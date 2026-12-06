import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RotateCcw, RotateCw } from 'lucide-react'
import { InstructionCard, HintBox, DoneCard, vibrate } from './KidKit'

// Secret code wheel (Caesar cipher). Every letter of the message was moved a few places
// along the alphabet. The child turns the wheel (arrows or finger) and sees each secret
// letter decoded live underneath, until real words appear.
//
// Direction is consistent everywhere: turning clockwise (↻ button, or dragging clockwise)
// increases the turn count, and "shift" is how many clockwise turns crack the code.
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
    return i < 0 ? ch : A[(((i + k) % 26) + 26) % 26]
  }).join('')
}
// 0..25 → -12..13 (how far and which way, the short way round)
const signed = (v) => (v > 13 ? v - 26 : v)

const NAVY = '#14284a'
const BLUE = '#3a6fb5'

export default function CipherWheelChallenge({ challenge, isCompleted, accentColor, onComplete }) {
  const { t } = useTranslation()
  const plain = useMemo(() => normalizeWord((challenge.answer || '').split('|')[0].trim()), [challenge.answer])
  const shift = ((Number(challenge.shift) % 26) + 26) % 26 || 3
  const secret = useMemo(() => rot(plain, shift), [plain, shift])
  const [k, setK] = useState(0) // clockwise turns, 0..25
  const [cracked, setCracked] = useState(false)
  const drag = useRef(null)
  const wheelRef = useRef(null)

  const decoded = rot(secret, -k)

  const setTurn = (next) => {
    if (cracked || isCompleted) return
    const v = ((next % 26) + 26) % 26
    if (v === k) return
    vibrate(8)
    setK(v)
    if (rot(secret, -v) === plain) {
      setCracked(true)
      vibrate([100, 60, 200])
      setTimeout(() => onComplete(0), 1800)
    }
  }

  // Drag around the centre: the wheel follows the finger.
  const angleAt = (e) => {
    const r = wheelRef.current.getBoundingClientRect()
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI
  }
  const onDown = (e) => {
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* ignore */ }
    drag.current = { a: angleAt(e), k }
  }
  const onMove = (e) => {
    if (!drag.current) return
    let d = angleAt(e) - drag.current.a
    if (d > 180) d -= 360
    if (d < -180) d += 360
    setTurn(drag.current.k + Math.round(d / STEP))
  }
  const onUp = () => { drag.current = null }

  if (isCompleted) return <DoneCard text={t('kid_cipher_done')} sub={plain} />

  // Free nudge when clearly going the wrong way (or far past the answer).
  const sk = signed(k)
  const target = signed(shift)
  const wrongWay = !cracked && Math.abs(sk) >= 3 && (Math.sign(sk) !== Math.sign(target) || Math.abs(sk) >= Math.abs(target) + 3)

  // Outer ring = secret letters (fixed). Inner ring = real letters, rotated by k steps.
  const ring = (radius, color, size) => A.split('').map((ch, i) => {
    const ang = i * STEP - 90
    const x = 100 + radius * Math.cos(ang * Math.PI / 180)
    const y = 100 + radius * Math.sin(ang * Math.PI / 180)
    return (
      <text key={ch} x={x} y={y} fill={color} fontSize={size} fontWeight="800" textAnchor="middle" dominantBaseline="central"
        transform={`rotate(${ang + 90} ${x} ${y})`} fontFamily="Inter, system-ui, sans-serif">{ch}</text>
    )
  })

  const words = secret.split(' ')
  let pos = 0

  return (
    <div className="space-y-3">
      <InstructionCard emoji="🔐" label={t('kid_label_cipher')} text={challenge.instruction || t('kid_cipher_help')} accentColor={accentColor} />

      {/* Secret message, each letter with its decoded letter underneath */}
      <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <p className="text-white/60 text-[13px] leading-snug text-center mb-3">{t('kid_cipher_explain')}</p>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-3">
          {words.map((w, wi) => {
            const start = pos
            pos += w.length + 1
            return (
              <div key={wi} className="flex gap-1">
                {[...w].map((ch, i) => {
                  const d = decoded[start + i]
                  return (
                    <div key={i} className="flex flex-col items-center">
                      <div className="w-7 h-7 rounded-md flex items-center justify-center font-mono font-black text-sm text-white/50"
                        style={{ background: 'rgba(255,255,255,0.06)' }}>{ch}</div>
                      <div className="text-white/25 text-[10px] leading-none my-0.5">▼</div>
                      <div className={`w-7 h-9 rounded-md flex items-center justify-center font-mono font-black text-xl transition-colors duration-300 ${cracked ? 'animate-scale-in' : ''}`}
                        style={{
                          background: cracked ? '#16a34a' : 'rgba(255,255,255,0.95)',
                          color: cracked ? '#fff' : NAVY,
                          animationDelay: `${(start + i) * 0.05}s`,
                        }}>{d}</div>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>

      {/* The wheel with big turn buttons */}
      <div className="flex items-center justify-center gap-2">
        <button type="button" onClick={() => setTurn(k - 1)} disabled={cracked}
          className="w-14 h-14 rounded-full flex items-center justify-center active:scale-90 transition-transform"
          style={{ background: 'rgba(255,255,255,0.12)' }} aria-label={t('kid_cipher_turn_left')}>
          <RotateCcw className="w-7 h-7 text-white" />
        </button>
        <svg ref={wheelRef} viewBox="0 0 200 200" className="w-56 h-56 select-none cursor-grab" style={{ touchAction: 'none' }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <circle cx="100" cy="100" r="97" fill={NAVY} stroke={cracked ? '#22c55e' : accentColor} strokeWidth="3" />
          {ring(85, 'rgba(255,255,255,0.75)', 12)}
          <g style={{ transform: `rotate(${k * STEP}deg)`, transformOrigin: '100px 100px', transition: drag.current ? 'none' : 'transform 0.2s ease-out' }}>
            <circle cx="100" cy="100" r="72" fill={BLUE} />
            {ring(61, '#ffffff', 12)}
          </g>
          <circle cx="100" cy="100" r="46" fill="#fff8ef" />
          <text x="100" y="93" textAnchor="middle" fontSize="26" fontWeight="900" fill={cracked ? '#16a34a' : NAVY}>
            {cracked ? '✓' : Math.abs(sk)}
          </text>
          <text x="100" y="116" textAnchor="middle" fontSize="11" fontWeight="700" fill={NAVY} opacity="0.6">
            {cracked ? '' : sk === 0 ? t('kid_cipher_turns') : sk > 0 ? `↻ ${t('kid_cipher_turns')}` : `↺ ${t('kid_cipher_turns')}`}
          </text>
          {/* pointer at the top */}
          <path d="M100 1 L93 13 L107 13 Z" fill={cracked ? '#22c55e' : '#fff'} />
        </svg>
        <button type="button" onClick={() => setTurn(k + 1)} disabled={cracked}
          className="w-14 h-14 rounded-full flex items-center justify-center active:scale-90 transition-transform"
          style={{ background: accentColor }} aria-label={t('kid_cipher_turn_right')}>
          <RotateCw className="w-7 h-7 text-white" />
        </button>
      </div>

      {wrongWay && (
        <p className="text-center text-amber-300 text-sm font-semibold animate-fade-in">💡 {t('kid_cipher_other_way')}</p>
      )}
      {cracked && <p className="text-center text-green-400 text-2xl font-black animate-scale-in">🎉 {t('kid_cipher_done')}</p>}
      <HintBox hint={challenge.hint} />
    </div>
  )
}
