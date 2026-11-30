import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigation } from 'lucide-react'
import { useDeviceHeading } from '../../../hooks/useDeviceHeading'
import { useGeolocation } from '../../../hooks/useGeolocation'
import { getBearing, angleDiff } from '../../../lib/geo'
import { InstructionCard, HintBox, DoneCard, BigButton, vibrate, shake } from './KidKit'

// "Compass mission": turn the phone until it points at the target (e.g. an island).
// Phones without a compass get eight direction buttons instead.
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const HOLD_MS = 1500
// The Navigation icon points north-east by default; subtract 45° so 0° means straight up.
const ICON_OFFSET = -45

export default function CompassChallenge({ challenge, isCompleted, accentColor, gradient, onComplete }) {
  const { t } = useTranslation()
  const { heading, requestHeading } = useDeviceHeading()
  const { position } = useGeolocation()
  const [started, setStarted] = useState(false)
  const [noSensor, setNoSensor] = useState(false)
  const [done, setDone] = useState(false)
  const [wrong, setWrong] = useState(0)
  const holdStart = useRef(null)
  const headingRef = useRef(null)
  const [holdPct, setHoldPct] = useState(0)
  const gridRef = useRef(null)

  const from = position || challenge.from
  const bearing = challenge.target && from
    ? getBearing(from.lat, from.lng, challenge.target.lat, challenge.target.lng)
    : challenge.bearing ?? 0

  const start = () => {
    requestHeading()
    setStarted(true)
    setTimeout(() => { if (headingRef.current == null) setNoSensor(true) }, 3000)
  }
  // The sensor may answer after the timeout fired: switch back to the live compass.
  useEffect(() => {
    headingRef.current = heading
    if (heading != null) setNoSensor(false)
  }, [heading])

  const diff = heading == null ? null : angleDiff(bearing, heading)
  const onTarget = diff != null && Math.abs(diff) <= challenge.tolerance

  useEffect(() => {
    if (!started || done || isCompleted) return
    if (!onTarget) { holdStart.current = null; setHoldPct(0); return }
    if (!holdStart.current) holdStart.current = Date.now()
    const iv = setInterval(() => {
      const pct = Math.min(1, (Date.now() - holdStart.current) / HOLD_MS)
      setHoldPct(pct)
      if (pct >= 1) {
        clearInterval(iv)
        setDone(true)
        vibrate([100, 60, 200])
        setTimeout(() => onComplete(0), 900)
      }
    }, 80)
    return () => clearInterval(iv)
  }, [onTarget, started]) // eslint-disable-line react-hooks/exhaustive-deps

  const pickDir = (i) => {
    const want = Math.round(bearing / 45) % 8
    if (i === want) {
      setDone(true)
      vibrate([100, 60, 200])
      setTimeout(() => onComplete(Math.min(wrong * 5, 15)), 800)
    } else {
      setWrong(w => w + 1)
      vibrate([30, 40, 30])
      shake(gridRef.current)
    }
  }

  if (isCompleted) return <DoneCard text={t('kid_compass_found')} />

  const status = done ? t('kid_compass_found')
    : onTarget ? t('kid_compass_hold')
    : diff == null ? t('kid_compass_waiting')
    : diff > 0 ? t('kid_compass_turn_right') : t('kid_compass_turn_left')

  return (
    <div className="space-y-3">
      <InstructionCard emoji="🧭" label={t('kid_label_compass')} text={challenge.instruction} accentColor={accentColor} />

      {!started ? (
        <BigButton onClick={start} gradient={gradient} accentColor={accentColor}>🧭 {t('kid_compass_start')}</BigButton>
      ) : noSensor ? (
        <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <p className="text-white/70 text-sm mb-3 text-center">{t('kid_compass_fallback')}</p>
          <div ref={gridRef} className="grid grid-cols-3 gap-2 max-w-[260px] mx-auto">
            {[7, 0, 1, 6, null, 2, 5, 4, 3].map((i, k) => i == null ? (
              <div key={k} className="flex items-center justify-center text-3xl">🧭</div>
            ) : (
              <button key={k} type="button" disabled={done} onClick={() => pickDir(i)}
                className="aspect-square rounded-xl font-black text-white text-sm active:scale-90 transition-transform flex flex-col items-center justify-center"
                style={{ background: done && i === Math.round(bearing / 45) % 8 ? '#22c55e' : 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}>
                <Navigation className="w-5 h-5 mb-0.5" style={{ transform: `rotate(${i * 45 + ICON_OFFSET}deg)`, color: accentColor }} />
                {t(`kid_dir_${DIRS[i]}`)}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl p-6 flex flex-col items-center"
          style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${onTarget ? '#22c55e' : 'rgba(255,255,255,0.08)'}` }}>
          <div className="relative w-44 h-44 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(255,255,255,0.05)', border: `4px solid ${onTarget || done ? '#22c55e' : `${accentColor}66`}` }}>
            {/* Progress ring while holding still */}
            <svg className="absolute inset-0" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="46" fill="none" stroke="#22c55e" strokeWidth="5" strokeLinecap="round"
                strokeDasharray={`${holdPct * 289} 289`} transform="rotate(-90 50 50)" />
            </svg>
            <div className="transition-transform duration-200" style={{ transform: `rotate(${(diff ?? 0) + ICON_OFFSET}deg)` }}>
              <Navigation className="w-20 h-20" style={{ color: onTarget || done ? '#22c55e' : accentColor, fill: onTarget || done ? '#22c55e' : accentColor }} />
            </div>
          </div>
          <div className="mt-4 text-xl font-black text-center" style={{ color: onTarget || done ? '#4ade80' : '#fff' }}>{status}</div>
        </div>
      )}
      <HintBox hint={challenge.hint} forceOpen={wrong >= 2} />
    </div>
  )
}
