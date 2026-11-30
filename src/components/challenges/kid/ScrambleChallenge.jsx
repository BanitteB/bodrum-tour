import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RotateCcw } from 'lucide-react'
import { InstructionCard, HintBox, DoneCard, shake, vibrate } from './KidKit'

// Letter jumble: tap the mixed-up letter tiles in the right order to build the word.
function clean(s) { return s.toUpperCase().replace(/\s+/g, '') }

export default function ScrambleChallenge({ challenge, isCompleted, accentColor, onComplete }) {
  const { t } = useTranslation()
  const accepted = useMemo(() => (challenge.answer || '').split('|').map(s => clean(s.trim())).filter(Boolean), [challenge.answer])
  const word = accepted[0] || ''
  const letters = useMemo(() => {
    const a = [...word].map((ch, i) => ({ ch, id: i }))
    if (a.length < 2) return a
    do {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]]
      }
    } while (a.map(x => x.ch).join('') === word)
    return a
  }, [word])
  const [picked, setPicked] = useState([]) // ids in order
  const [wrong, setWrong] = useState(0)
  const [right, setRight] = useState(false)
  const slotsRef = useRef(null)

  const pick = (id) => {
    if (right || picked.includes(id)) return
    const next = [...picked, id]
    setPicked(next)
    vibrate(8)
    if (next.length === word.length) {
      const built = next.map(i => letters.find(l => l.id === i).ch).join('')
      if (accepted.includes(built)) {
        setRight(true)
        vibrate([100, 60, 200])
        setTimeout(() => onComplete(Math.min(wrong * 5, 20)), 1000)
      } else {
        setWrong(w => w + 1)
        vibrate([30, 40, 30])
        shake(slotsRef.current)
        setTimeout(() => setPicked([]), 650)
      }
    }
  }
  const unpick = (pos) => { if (!right) setPicked(p => p.slice(0, pos)) }

  if (isCompleted) return <DoneCard text={t('kid_scramble_done')} sub={word} />

  const tile = 'w-11 h-12 rounded-xl flex items-center justify-center text-2xl font-black'
  return (
    <div className="space-y-3">
      <InstructionCard emoji="🔤" label={t('kid_label_scramble')} text={challenge.instruction || t('kid_scramble_help')} accentColor={accentColor} />

      <div className="rounded-2xl p-4 space-y-5" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div ref={slotsRef} className="flex flex-wrap justify-center gap-1.5">
          {[...word].map((_, pos) => {
            const id = picked[pos]
            const l = id != null ? letters.find(x => x.id === id) : null
            return (
              <button key={pos} type="button" onClick={() => l && unpick(pos)} className={tile}
                style={l
                  ? { background: right ? '#22c55e' : '#fff8ef', color: '#14284a' }
                  : { border: '2px dashed rgba(255,255,255,0.25)' }}>
                {l?.ch}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {letters.map(l => {
            const used = picked.includes(l.id)
            return (
              <button key={l.id} type="button" disabled={used || right} onClick={() => pick(l.id)}
                className={`${tile} active:scale-90 transition-all`}
                style={{ background: used ? 'rgba(255,255,255,0.04)' : accentColor, color: used ? 'transparent' : '#fff', boxShadow: used ? 'none' : `0 3px 0 ${accentColor}88` }}>
                {l.ch}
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
      {wrong > 0 && !right && picked.length === 0 && <p className="text-center text-red-300 text-sm font-semibold">{t('kid_scramble_wrong')}</p>}
      {right && <p className="text-center text-green-400 text-xl font-black animate-scale-in">{t('kid_scramble_done')}</p>}
      <HintBox hint={challenge.hint} forceOpen={wrong >= 2} />
    </div>
  )
}
