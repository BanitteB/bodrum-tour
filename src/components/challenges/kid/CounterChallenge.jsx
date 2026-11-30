import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Minus, Plus } from 'lucide-react'
import { InstructionCard, HintBox, DoneCard, BigButton, shake, vibrate } from './KidKit'

// Count something on site and dial the number in with big + / − buttons (no keyboard).
export default function CounterChallenge({ challenge, isCompleted, accentColor, gradient, onComplete }) {
  const { t } = useTranslation()
  const [n, setN] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [showWrong, setShowWrong] = useState(false)
  const [right, setRight] = useState(false)
  const boxRef = useRef(null)
  const answers = String(challenge.answer).split('|').map(s => parseInt(s, 10)).filter(v => !Number.isNaN(v))

  const change = (d) => { setN(v => Math.max(0, Math.min(challenge.max, v + d))); setShowWrong(false); vibrate(8) }

  const check = () => {
    if (answers.includes(n)) {
      setRight(true)
      vibrate([100, 60, 200])
      setTimeout(() => onComplete(Math.min(wrong * 10, 30)), 900)
    } else {
      setWrong(w => w + 1)
      setShowWrong(true)
      vibrate([30, 40, 30])
      shake(boxRef.current)
    }
  }

  if (isCompleted) return <DoneCard text={t('kid_counter_done')} sub={String(answers[0] ?? '')} />

  const btn = 'w-20 h-20 rounded-full flex items-center justify-center active:scale-90 transition-transform disabled:opacity-30'
  return (
    <div className="space-y-3">
      <InstructionCard emoji="🔢" label={t('kid_label_counter')} text={challenge.instruction} accentColor={accentColor} />

      <div ref={boxRef} className="rounded-2xl py-6 flex items-center justify-center gap-6"
        style={{ background: 'rgba(255,255,255,0.04)', border: `2px solid ${right ? '#22c55e' : showWrong ? 'rgba(239,68,68,0.6)' : 'rgba(255,255,255,0.08)'}` }}>
        <button type="button" onClick={() => change(-1)} disabled={n === 0 || right} className={btn} style={{ background: 'rgba(255,255,255,0.1)' }} aria-label="minus">
          <Minus className="w-9 h-9 text-white" strokeWidth={3} />
        </button>
        <div className="w-24 text-center text-7xl font-black tabular-nums" style={{ color: right ? '#4ade80' : '#fff' }}>{n}</div>
        <button type="button" onClick={() => change(1)} disabled={right} className={btn} style={{ background: accentColor }} aria-label="plus">
          <Plus className="w-9 h-9 text-white" strokeWidth={3} />
        </button>
      </div>
      {showWrong && <p className="text-center text-red-300 text-sm font-semibold animate-fade-in">{t('kid_counter_wrong')}</p>}
      {right && <p className="text-center text-green-400 text-xl font-black animate-scale-in">{t('kid_counter_done')}</p>}

      {!right && <BigButton onClick={check} gradient={gradient} accentColor={accentColor}>✓ {t('kid_counter_check')}</BigButton>}
      <HintBox hint={challenge.hint} forceOpen={wrong >= 2} />
    </div>
  )
}
