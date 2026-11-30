import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye } from 'lucide-react'
import { InstructionCard, HintBox, DoneCard, vibrate } from './KidKit'

// Picture puzzle: the stop photo is cut into tiles; tap two tiles to swap them.
function shuffled(n) {
  const a = Array.from({ length: n * n }, (_, i) => i)
  do {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]]
    }
  } while (a.every((v, i) => v === i))
  return a
}

export default function PuzzleChallenge({ challenge, isCompleted, accentColor, onComplete }) {
  const { t } = useTranslation()
  const n = Math.min(4, Math.max(2, challenge.size || 3))
  const initial = useMemo(() => shuffled(n), [n])
  const [tiles, setTiles] = useState(initial)
  const [sel, setSel] = useState(null)
  const [moves, setMoves] = useState(0)
  const [solved, setSolved] = useState(false)
  const [peek, setPeek] = useState(false)
  const doneRef = useRef(false)

  const tap = (pos) => {
    if (solved || isCompleted) return
    if (sel == null) { setSel(pos); return }
    if (sel === pos) { setSel(null); return }
    const next = [...tiles];
    [next[sel], next[pos]] = [next[pos], next[sel]]
    setTiles(next)
    setSel(null)
    setMoves(m => m + 1)
    vibrate(15)
    if (next.every((v, i) => v === i) && !doneRef.current) {
      doneRef.current = true
      setSolved(true)
      vibrate([100, 60, 200])
      setTimeout(() => onComplete(0), 1200)
    }
  }

  if (!challenge.image) return <p className="text-white/40 text-sm">{t('kid_missing_image')}</p>

  const order = isCompleted ? tiles.map((_, i) => i) : tiles
  const whole = solved || isCompleted

  return (
    <div className="space-y-3">
      {isCompleted
        ? <DoneCard text={t('kid_puzzle_done')} />
        : <InstructionCard emoji="🧩" label={t('kid_label_puzzle')} text={challenge.instruction || t('kid_puzzle_help')} accentColor={accentColor} />}

      <div className="relative rounded-2xl overflow-hidden aspect-square select-none"
        style={{ border: `2px solid ${whole ? '#22c55e' : `${accentColor}55`}` }}>
        <div className="grid w-full h-full" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, gap: whole ? 0 : 3, background: '#020d21' }}>
          {order.map((piece, pos) => {
            const row = Math.floor(piece / n), col = piece % n
            return (
              <button key={pos} type="button" onClick={() => tap(pos)}
                className="relative overflow-hidden transition-transform duration-150"
                style={{ transform: sel === pos ? 'scale(0.9)' : 'none', outline: sel === pos ? `4px solid ${accentColor}` : 'none', outlineOffset: -4, zIndex: sel === pos ? 2 : 1 }}>
                <img src={challenge.image} alt="" draggable={false}
                  className="absolute max-w-none pointer-events-none"
                  style={{ width: `${n * 100}%`, height: `${n * 100}%`, left: `${-col * 100}%`, top: `${-row * 100}%`, objectFit: 'cover' }} />
              </button>
            )
          })}
        </div>
        {peek && !whole && (
          <img src={challenge.image} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none animate-fade-in" />
        )}
      </div>

      {!whole && (
        <div className="flex items-center justify-between">
          <span className="text-white/40 text-sm">{t('kid_puzzle_moves', { count: moves })}</span>
          <button type="button"
            onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-white/80 select-none"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', touchAction: 'none' }}>
            <Eye className="w-4 h-4" /> {t('kid_puzzle_peek')}
          </button>
        </div>
      )}
      {solved && !isCompleted && <p className="text-center text-green-400 text-xl font-black animate-scale-in">{t('kid_puzzle_done')}</p>}
      {!isCompleted && <HintBox hint={challenge.hint} />}
    </div>
  )
}
