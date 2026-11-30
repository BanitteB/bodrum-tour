import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { InstructionCard, HintBox, DoneCard, shake, vibrate } from './KidKit'

// "Find it in the picture": tap the right spot on the stop photo.
// challenge.target = { x, y, r } in percent of the image width/height (r = % of width).
export default function TapImageChallenge({ challenge, isCompleted, accentColor, onComplete }) {
  const { t } = useTranslation()
  const imgRef = useRef(null)
  const [misses, setMisses] = useState(0)
  const [miss, setMiss] = useState(null)
  const [found, setFound] = useState(false)
  const { x, y, r } = challenge.target

  const handleTap = (e) => {
    if (found || isCompleted) return
    const rect = imgRef.current.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    const tx = (x / 100) * rect.width
    const ty = (y / 100) * rect.height
    const radius = (r / 100) * rect.width
    if (Math.hypot(px - tx, py - ty) <= radius) {
      setFound(true)
      vibrate(80)
      setTimeout(() => onComplete(Math.min(misses * 5, 20)), 900)
    } else {
      setMisses(m => m + 1)
      setMiss({ x: (px / rect.width) * 100, y: (py / rect.height) * 100, k: Date.now() })
      vibrate([30, 40, 30])
      shake(imgRef.current)
    }
  }

  const marker = (cx, cy, size, color) => ({
    left: `${cx}%`, top: `${cy}%`, width: size, height: size,
    transform: 'translate(-50%, -50%)', border: `4px solid ${color}`,
  })

  return (
    <div className="space-y-3">
      {isCompleted
        ? <DoneCard text={t('kid_tap_found')} />
        : <InstructionCard emoji="👆" label={t('kid_label_tap')} text={challenge.instruction} accentColor={accentColor} />}

      {challenge.image ? (
        <div ref={imgRef} onClick={handleTap}
          className="relative rounded-2xl overflow-hidden select-none cursor-crosshair"
          style={{ border: `2px solid ${found || isCompleted ? '#22c55e' : `${accentColor}55`}`, touchAction: 'manipulation' }}>
          <img src={challenge.image} alt="" draggable={false} className="w-full block pointer-events-none" />
          {miss && !found && (
            <div key={miss.k} className="absolute rounded-full pointer-events-none animate-fade-in flex items-center justify-center text-red-400 font-black text-xl"
              style={{ ...marker(miss.x, miss.y, 40, '#f87171'), background: 'rgba(248,113,113,0.2)' }}>✕</div>
          )}
          {(found || isCompleted) && (
            <div className="absolute rounded-full pointer-events-none animate-scale-in"
              style={{ ...marker(x, y, `${r * 2}%`, '#22c55e'), aspectRatio: '1', height: 'auto', boxShadow: '0 0 0 9999px rgba(0,0,0,0.35)' }} />
          )}
        </div>
      ) : (
        <p className="text-white/40 text-sm">{t('kid_missing_image')}</p>
      )}

      {!isCompleted && misses > 0 && !found && (
        <p className="text-center text-red-300 text-sm font-semibold">{t('kid_tap_miss')}</p>
      )}
      {!isCompleted && <HintBox hint={challenge.hint} forceOpen={misses >= 3} />}
    </div>
  )
}
