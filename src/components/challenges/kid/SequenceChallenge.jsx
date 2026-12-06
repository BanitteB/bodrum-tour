import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RotateCcw } from 'lucide-react'
import { InstructionCard, HintBox, DoneCard, shake, vibrate } from './KidKit'

// Put pictures in the right order (e.g. three shields as they appear on a wall, left to right).
// challenge.items = [{ img, label? }] in the correct order; players see them shuffled.
export default function SequenceChallenge({ challenge, isCompleted, accentColor, onComplete }) {
  const { t } = useTranslation()
  const items = challenge.items || []
  const shuffled = useMemo(() => {
    const a = items.map((it, i) => ({ ...it, id: i }))
    if (a.length < 2) return a
    do {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]]
      }
    } while (a.every((x, i) => x.id === i))
    return a
  }, [items.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState([]) // ids in the order tapped
  const [wrong, setWrong] = useState(0)
  const [showWrong, setShowWrong] = useState(false)
  const [right, setRight] = useState(false)
  const slotsRef = useRef(null)

  const pick = (id) => {
    if (right || picked.includes(id)) return
    const next = [...picked, id]
    setPicked(next)
    setShowWrong(false)
    vibrate(10)
    if (next.length === items.length) {
      if (next.every((v, i) => v === i)) {
        setRight(true)
        vibrate([100, 60, 200])
        setTimeout(() => onComplete(Math.min(wrong * 10, 30)), 1100)
      } else {
        setWrong(w => w + 1)
        setShowWrong(true)
        vibrate([30, 40, 30])
        shake(slotsRef.current)
        setTimeout(() => setPicked([]), 900)
      }
    }
  }
  const unpick = (pos) => { if (!right) setPicked(p => p.slice(0, pos)) }

  if (isCompleted) {
    return (
      <div className="space-y-3">
        <DoneCard text={t('kid_sequence_done')} />
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
          {items.map((it, i) => <img key={i} src={it.img} alt={it.label || ''} className="w-full aspect-square object-cover rounded-xl" />)}
        </div>
      </div>
    )
  }

  const cols = { gridTemplateColumns: `repeat(${items.length}, 1fr)` }
  return (
    <div className="space-y-3">
      <InstructionCard emoji="🔀" label={t('kid_label_sequence')} text={challenge.instruction || t('kid_sequence_help')} accentColor={accentColor} />

      <div className="rounded-2xl p-3 space-y-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        {/* Target row: left → right */}
        <div>
          <div className="flex justify-between text-[11px] font-bold tracking-widest uppercase text-white/40 mb-1.5 px-1">
            <span>← {t('kid_sequence_left')}</span><span>{t('kid_sequence_right')} →</span>
          </div>
          <div ref={slotsRef} className="grid gap-2" style={cols}>
            {items.map((_, pos) => {
              const id = picked[pos]
              const it = id != null ? items[id] : null
              return (
                <button key={pos} type="button" onClick={() => it && unpick(pos)}
                  className="relative aspect-square rounded-xl overflow-hidden flex items-center justify-center transition-all"
                  style={it
                    ? { border: `3px solid ${right ? '#22c55e' : showWrong ? '#ef4444' : accentColor}` }
                    : { border: '2px dashed rgba(255,255,255,0.25)' }}>
                  {it
                    ? <img src={it.img} alt={it.label || ''} className="w-full h-full object-cover" draggable={false} />
                    : <span className="text-white/30 text-2xl font-black">{pos + 1}</span>}
                </button>
              )
            })}
          </div>
        </div>

        {/* Shuffled pictures to choose from */}
        <div className="grid gap-2" style={cols}>
          {shuffled.map(it => {
            const used = picked.includes(it.id)
            return (
              <button key={it.id} type="button" disabled={used || right} onClick={() => pick(it.id)}
                className="aspect-square rounded-xl overflow-hidden active:scale-95 transition-all"
                style={{ opacity: used ? 0.15 : 1, border: '2px solid rgba(255,255,255,0.15)' }}>
                <img src={it.img} alt={it.label || ''} className="w-full h-full object-cover" draggable={false} />
              </button>
            )
          })}
        </div>

        {picked.length > 0 && !right && (
          <button type="button" onClick={() => setPicked([])} className="mx-auto flex items-center gap-1.5 text-white/50 text-sm">
            <RotateCcw className="w-4 h-4" /> {t('kid_scramble_clear')}
          </button>
        )}
      </div>

      {showWrong && <p className="text-center text-red-300 text-sm font-semibold animate-fade-in">{t('kid_sequence_wrong')}</p>}
      {right && <p className="text-center text-green-400 text-xl font-black animate-scale-in">{t('kid_sequence_done')}</p>}
      <HintBox hint={challenge.hint} forceOpen={wrong >= 2} />
    </div>
  )
}
