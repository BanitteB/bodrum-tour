import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RotateCcw, RotateCw } from 'lucide-react'
import { InstructionCard, HintBox, DoneCard, BigButton, vibrate, shake } from './KidKit'

// Secret code wheel (Caesar cipher). Every letter of the message was moved `shift`
// places along the alphabet. The wheel is the decoding tool:
//   outer ring = secret letters (fixed), inner ring = real letters (turns).
// Turning clockwise (↻ button or dragging clockwise) increases the turn count; with
// the wheel turned `shift` times, the inner letter under each secret letter is the real one.
//
// Two modes (challenge.mode):
//   'decode' (default) – a real puzzle: players must find the key (e.g. from an earlier
//                        stop), set the wheel, read off each letter and type the word.
//                        Nothing is revealed or solved automatically.
//   'live'             – kids mode: the decoded letters are shown live under the secret
//                        ones; the kids press "We cracked it!" once real words appear.
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const STEP = 360 / 26

function normalizeWord(s) {
  return String(s).toUpperCase()
    .replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'SS')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
}
function rot(text, k) {
  return [...text].map(ch => {
    const i = A.indexOf(ch)
    return i < 0 ? ch : A[(((i + k) % 26) + 26) % 26]
  }).join('')
}
const compact = (s) => normalizeWord(s).replace(/[^A-Z]/g, '')
const signed = (v) => (v > 13 ? v - 26 : v) // 0..25 → -12..13

const NAVY = '#14284a'
const BLUE = '#3a6fb5'
const GOLD = '#fbbf24'

export default function CipherWheelChallenge({ challenge, isCompleted, accentColor, gradient, onComplete }) {
  const { t } = useTranslation()
  const live = challenge.mode === 'live'
  const answers = useMemo(() => (challenge.answer || '').split('|').map(s => s.trim()).filter(Boolean), [challenge.answer])
  const plain = useMemo(() => normalizeWord(answers[0] || ''), [answers])
  const shift = ((Number(challenge.shift) % 26) + 26) % 26 || 3
  const secret = useMemo(() => rot(plain, shift), [plain, shift])
  const [k, setK] = useState(0) // clockwise turns, 0..25
  const [cracked, setCracked] = useState(false)
  const [picked, setPicked] = useState(null) // index of a tapped secret letter (decode mode)
  const [typed, setTyped] = useState('')
  const [wrong, setWrong] = useState(0)
  const [showWrong, setShowWrong] = useState(false)
  const drag = useRef(null)
  const wheelRef = useRef(null)
  const answerRef = useRef(null)

  const decoded = rot(secret, -k)

  const setTurn = (next) => {
    if (cracked || isCompleted) return
    const v = ((next % 26) + 26) % 26
    if (v === k) return
    vibrate(8)
    setK(v)
    setShowWrong(false)
  }

  const succeed = () => {
    setCracked(true)
    vibrate([100, 60, 200])
    setTimeout(() => onComplete(Math.min(wrong * 10, 30)), 1800)
  }
  const fail = () => {
    setWrong(w => w + 1)
    setShowWrong(true)
    vibrate([30, 40, 30])
    shake(answerRef.current)
  }

  // Kids: they decide when the message reads right.
  const checkLive = () => (decoded === plain ? succeed() : fail())
  // Adults: compare the typed word with the answer (spaces/umlauts ignored).
  const checkTyped = (e) => {
    e?.preventDefault()
    const guess = compact(typed)
    if (!guess) return
    return answers.some(a => compact(a) === guess) ? succeed() : fail()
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

  const sk = signed(k)
  // Highlight on the wheel: the tapped secret letter (outer) and the letter facing it (inner).
  const hiOuter = picked != null ? A.indexOf(secret[picked]) : -1
  const hiInner = hiOuter >= 0 ? (((hiOuter - k) % 26) + 26) % 26 : -1

  const ring = (radius, color, size, highlight) => A.split('').map((ch, i) => {
    const ang = i * STEP - 90
    const x = 100 + radius * Math.cos(ang * Math.PI / 180)
    const y = 100 + radius * Math.sin(ang * Math.PI / 180)
    const hi = i === highlight
    return (
      <g key={ch}>
        {hi && <circle cx={x} cy={y} r="8.5" fill={GOLD} />}
        <text x={x} y={y} fill={hi ? NAVY : color} fontSize={size} fontWeight="800" textAnchor="middle" dominantBaseline="central"
          transform={`rotate(${ang + 90} ${x} ${y})`} fontFamily="Inter, system-ui, sans-serif">{ch}</text>
      </g>
    )
  })

  const words = secret.split(' ')
  let pos = 0

  return (
    <div className="space-y-3">
      <InstructionCard emoji="🔐" label={t('kid_label_cipher')} text={challenge.instruction || t('kid_cipher_help')} accentColor={accentColor} />

      {/* Secret message */}
      <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <p className="text-white/60 text-[13px] leading-snug text-center mb-3">
          {live ? t('kid_cipher_explain') : t('kid_cipher_decode_help')}
        </p>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-3">
          {words.map((w, wi) => {
            const start = pos
            pos += w.length + 1
            return (
              <div key={wi} className="flex gap-1">
                {[...w].map((ch, i) => {
                  const idx = start + i
                  return (
                    <div key={i} className="flex flex-col items-center">
                      <button type="button" disabled={live || cracked} onClick={() => setPicked(p => (p === idx ? null : idx))}
                        className="w-8 h-8 rounded-md flex items-center justify-center font-mono font-black text-base transition-colors"
                        style={picked === idx
                          ? { background: GOLD, color: NAVY }
                          : { background: live ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.14)', color: live ? 'rgba(255,255,255,0.5)' : '#fff' }}>
                        {ch}
                      </button>
                      {live && (
                        <>
                          <div className="text-white/25 text-[10px] leading-none my-0.5">▼</div>
                          <div className="w-8 h-9 rounded-md flex items-center justify-center font-mono font-black text-xl"
                            style={{ background: cracked ? '#16a34a' : 'rgba(255,255,255,0.95)', color: cracked ? '#fff' : NAVY }}>
                            {decoded[idx]}
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
        {!live && !cracked && <p className="text-white/40 text-[11px] text-center mt-3">{t('kid_cipher_tap_letter')}</p>}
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
          {ring(85, 'rgba(255,255,255,0.75)', 12, hiOuter)}
          <g style={{ transform: `rotate(${k * STEP}deg)`, transformOrigin: '100px 100px', transition: drag.current ? 'none' : 'transform 0.2s ease-out' }}>
            <circle cx="100" cy="100" r="72" fill={BLUE} />
            {ring(61, '#ffffff', 12, hiInner)}
          </g>
          <circle cx="100" cy="100" r="46" fill="#fff8ef" />
          <text x="100" y="93" textAnchor="middle" fontSize="26" fontWeight="900" fill={cracked ? '#16a34a' : NAVY}>
            {cracked ? '✓' : Math.abs(sk)}
          </text>
          <text x="100" y="116" textAnchor="middle" fontSize="11" fontWeight="700" fill={NAVY} opacity="0.6">
            {cracked ? '' : sk === 0 ? t('kid_cipher_turns') : sk > 0 ? `↻ ${t('kid_cipher_turns')}` : `↺ ${t('kid_cipher_turns')}`}
          </text>
          <path d="M100 1 L93 13 L107 13 Z" fill={cracked ? '#22c55e' : '#fff'} />
        </svg>
        <button type="button" onClick={() => setTurn(k + 1)} disabled={cracked}
          className="w-14 h-14 rounded-full flex items-center justify-center active:scale-90 transition-transform"
          style={{ background: accentColor }} aria-label={t('kid_cipher_turn_right')}>
          <RotateCw className="w-7 h-7 text-white" />
        </button>
      </div>

      {/* Answer */}
      {!cracked && (live ? (
        <div ref={answerRef}>
          <BigButton onClick={checkLive} gradient={gradient} accentColor={accentColor}>🔓 {t('kid_cipher_live_done_btn')}</BigButton>
        </div>
      ) : (
        <form ref={answerRef} onSubmit={checkTyped} className="space-y-2">
          <input value={typed} onChange={e => { setTyped(e.target.value.toUpperCase()); setShowWrong(false) }}
            placeholder={t('kid_cipher_answer_placeholder')} autoCapitalize="characters" autoComplete="off" spellCheck={false}
            className="w-full px-4 py-3.5 rounded-xl text-center font-mono font-black text-2xl tracking-[0.3em] text-white placeholder:text-white/25 placeholder:tracking-normal placeholder:text-base placeholder:font-semibold focus:outline-none"
            style={{ background: 'rgba(255,255,255,0.06)', border: `2px solid ${showWrong ? 'rgba(239,68,68,0.6)' : `${accentColor}55`}` }} />
          <BigButton type="submit" disabled={!typed.trim()} gradient={gradient} accentColor={accentColor}>🔓 {t('kid_cipher_check')}</BigButton>
        </form>
      ))}

      {showWrong && (
        <p className="text-center text-red-300 text-sm font-semibold animate-fade-in">
          {live ? t('kid_cipher_live_not_yet') : t('kid_cipher_wrong')}
        </p>
      )}
      {cracked && <p className="text-center text-green-400 text-2xl font-black animate-scale-in">🎉 {t('kid_cipher_done')}</p>}
      <HintBox hint={challenge.hint} forceOpen={wrong >= 2} />
    </div>
  )
}
