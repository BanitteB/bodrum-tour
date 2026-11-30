import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { InstructionCard, DoneCard, BigButton, vibrate } from './KidKit'

// Movement mission ("hop on one leg for 10 seconds"): optional countdown, then "We did it!".
export default function ActionChallenge({ challenge, isCompleted, accentColor, gradient, onComplete }) {
  const { t } = useTranslation()
  const total = challenge.seconds || 0
  const [left, setLeft] = useState(null) // null = not started
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (left == null || left <= 0) return
    const id = setTimeout(() => {
      setLeft(v => v - 1)
      if (left - 1 === 0) vibrate([200, 80, 200])
    }, 1000)
    return () => clearTimeout(id)
  }, [left])

  const finish = () => { setDone(true); vibrate(80); setTimeout(() => onComplete(0), 700) }

  if (isCompleted) return <DoneCard text={t('kid_action_done')} />

  const ready = total === 0 || left === 0
  const pct = left == null ? 0 : (total - left) / total

  return (
    <div className="space-y-3">
      <InstructionCard emoji="🤸" label={t('kid_label_action')} text={challenge.instruction} accentColor={accentColor} />

      {total > 0 && (
        <div className="rounded-2xl p-6 flex flex-col items-center" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="relative w-40 h-40">
            <svg viewBox="0 0 100 100" className="absolute inset-0">
              <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
              <circle cx="50" cy="50" r="45" fill="none" stroke={left === 0 ? '#22c55e' : accentColor} strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${pct * 283} 283`} transform="rotate(-90 50 50)" style={{ transition: 'stroke-dasharray 1s linear' }} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-6xl font-black"
              style={{ color: left === 0 ? '#4ade80' : '#fff' }}>
              {left == null ? total : left === 0 ? '🎉' : left}
            </div>
          </div>
          {left == null && (
            <div className="w-full mt-5">
              <BigButton onClick={() => { setLeft(total); vibrate(60) }} gradient={gradient} accentColor={accentColor}>▶ {t('kid_action_start')}</BigButton>
            </div>
          )}
          {left > 0 && <div className="mt-4 text-xl font-black" style={{ color: accentColor }}>{t('kid_action_go')}</div>}
        </div>
      )}

      {ready && !done && (
        <BigButton onClick={finish} gradient={gradient} accentColor={accentColor}>💪 {t('kid_action_done_btn')}</BigButton>
      )}
      {done && <p className="text-center text-green-400 text-xl font-black animate-scale-in">{t('kid_action_done')}</p>}
    </div>
  )
}
