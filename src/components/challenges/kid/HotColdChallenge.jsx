import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useGeolocation } from '../../../hooks/useGeolocation'
import { getDistanceMeters } from '../../../lib/geo'
import { InstructionCard, HintBox, DoneCard, BigButton, vibrate } from './KidKit'

// "Hot or cold": walk around until the phone says you're standing on the secret spot.
const LEVELS = [
  { max: Infinity, key: 'kid_hc_freezing', emoji: '🥶', color: '#60a5fa' },
  { max: 60, key: 'kid_hc_cold', emoji: '❄️', color: '#38bdf8' },
  { max: 35, key: 'kid_hc_warm', emoji: '🙂', color: '#fbbf24' },
  { max: 20, key: 'kid_hc_hot', emoji: '🔥', color: '#f97316' },
]

export default function HotColdChallenge({ challenge, isCompleted, accentColor, gradient, bypassGps, onComplete }) {
  const { t } = useTranslation()
  const { position } = useGeolocation()
  const [found, setFound] = useState(false)
  const lastLevel = useRef(null)

  const dist = position && challenge.target
    ? getDistanceMeters(position.lat, position.lng, challenge.target.lat, challenge.target.lng)
    : null
  // GPS is never perfect: accept the spot when we're inside the radius, allowing for a bit of inaccuracy.
  const acceptRadius = Math.max(challenge.radius, Math.min(position?.accuracy || 0, 15))
  const level = dist == null ? null : [...LEVELS].reverse().find(l => dist <= l.max) || LEVELS[0]

  useEffect(() => {
    if (isCompleted || found || dist == null) return
    if (dist <= acceptRadius) {
      setFound(true)
      vibrate([100, 60, 100, 60, 200])
      setTimeout(() => onComplete(0), 1100)
      return
    }
    if (level && lastLevel.current && level.key !== lastLevel.current) vibrate(60)
    lastLevel.current = level?.key
  }, [dist]) // eslint-disable-line react-hooks/exhaustive-deps

  const finish = () => { setFound(true); setTimeout(() => onComplete(0), 600) }

  if (isCompleted) return <DoneCard text={t('kid_hc_found')} />

  // Warmth 0..1 for the meter (0 = 80 m+, 1 = on the spot).
  const warmth = dist == null ? 0 : Math.max(0, Math.min(1, 1 - (dist - acceptRadius) / 80))
  const shown = found ? { key: 'kid_hc_found', emoji: '🎉', color: '#22c55e' } : level

  return (
    <div className="space-y-3">
      <InstructionCard emoji="🔥" label={t('kid_label_hotcold')} text={challenge.instruction} accentColor={accentColor} />

      <div className="rounded-2xl p-6 flex flex-col items-center text-center"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        {shown ? (
          <>
            <div className="w-32 h-32 rounded-full flex items-center justify-center text-6xl transition-all duration-500"
              style={{ background: `${shown.color}26`, border: `4px solid ${shown.color}`, boxShadow: `0 0 ${20 + warmth * 40}px ${shown.color}88`,
                animation: found ? undefined : `pulse ${2 - warmth * 1.4}s ease-in-out infinite` }}>
              {shown.emoji}
            </div>
            <div className="mt-4 text-2xl font-black" style={{ color: shown.color }}>{t(shown.key)}</div>
            <div className="w-full h-3 rounded-full mt-4 overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <div className="h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.round(warmth * 100)}%`, background: 'linear-gradient(90deg, #60a5fa, #fbbf24, #f97316, #ef4444)' }} />
            </div>
          </>
        ) : (
          <div className="text-white/50 text-sm py-6">
            {challenge.target ? t('kid_hc_waiting') : t('kid_hc_no_target')}
          </div>
        )}
      </div>

      {(bypassGps || !challenge.target) && !found && (
        <BigButton onClick={finish} gradient={gradient} accentColor={accentColor}>
          {challenge.target ? t('kid_test_found') : t('kid_action_done_btn')}
        </BigButton>
      )}
      <HintBox hint={challenge.hint} />
    </div>
  )
}
