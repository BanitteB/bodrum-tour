import { useRef } from 'react'

// Admin settings for the kid-friendly challenge types. Everything lands in tour_stops.challenge_config.

const inputCls = "w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-gray-500"

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-gray-500 text-xs mt-1">{hint}</p>}
    </div>
  )
}

function Note({ children }) {
  return (
    <div className="rounded-xl px-4 py-3 text-sm text-sky-300"
      style={{ background: 'rgba(14,165,233,0.08)', border: '1px solid rgba(14,165,233,0.2)' }}>
      {children}
    </div>
  )
}

// Accepts "37.03, 27.43" or a Google Maps link with @lat,lng or ?q=lat,lng.
function parseCoords(raw) {
  const s = (raw || '').trim()
  const m = s.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || s.match(/[?&]q=(-?\d+\.\d+),\s*(-?\d+\.\d+)/) ||
    s.match(/(-?\d+\.\d+)\s*[,\s]\s*(-?\d+\.\d+)/)
  if (!m) return null
  const lat = parseFloat(m[1]), lng = parseFloat(m[2])
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null
}

function CoordsInput({ cfg, setCfg, label, hint }) {
  const value = cfg.lat && cfg.lng ? `${cfg.lat}, ${cfg.lng}` : ''
  return (
    <Field label={label} hint={hint}>
      <input defaultValue={value} key={value}
        onBlur={e => {
          const c = parseCoords(e.target.value)
          setCfg(c ? { ...cfg, lat: c.lat, lng: c.lng } : { ...cfg, lat: '', lng: '' })
        }}
        className={inputCls} placeholder="37.0329, 27.4306  or a Google Maps link" />
      {cfg.lat && cfg.lng
        ? <p className="text-green-400 text-xs mt-1">✓ {Number(cfg.lat).toFixed(5)}, {Number(cfg.lng).toFixed(5)}</p>
        : <p className="text-amber-400 text-xs mt-1">No target set yet.</p>}
    </Field>
  )
}

export const KID_TYPES = [
  { value: 'tap_image', label: '👆  Tap the picture (find something in the photo)' },
  { value: 'hot_cold', label: '🔥  Hot or cold (GPS search for a secret spot)' },
  { value: 'compass', label: '🧭  Compass (turn the phone towards something)' },
  { value: 'puzzle', label: '🧩  Picture puzzle (swap tiles)' },
  { value: 'cipher_wheel', label: '🔐  Secret code wheel' },
  { value: 'counter', label: '🔢  Count with + / − buttons' },
  { value: 'scramble', label: '🔤  Letter jumble (tap letters in order)' },
  { value: 'action', label: '🤸  Action mission (with optional timer)' },
  { value: 'sequence', label: '🔀  Put pictures in the right order' },
  { value: 'lock', label: '🔒  Combination lock (turn the digit wheels)' },
]
export const KID_TYPE_VALUES = KID_TYPES.map(k => k.value)

export default function KidChallengeSettings({ type, cfg, setCfg, form, set }) {
  const imgRef = useRef(null)
  const num = (k, v) => setCfg({ ...cfg, [k]: v === '' ? '' : Number(v) })

  if (type === 'tap_image') {
    const x = cfg.x ?? 50, y = cfg.y ?? 50, r = cfg.r ?? 12
    const onClick = (e) => {
      const rect = imgRef.current.getBoundingClientRect()
      setCfg({ ...cfg, r, x: Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10, y: Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10 })
    }
    return form.photo_url ? (
      <div className="space-y-3">
        <Note>Click on the photo where the hidden thing is. Players must tap inside the green circle.</Note>
        <div ref={imgRef} onClick={onClick} className="relative rounded-xl overflow-hidden cursor-crosshair select-none">
          <img src={form.photo_url} alt="" className="w-full block pointer-events-none" />
          <div className="absolute rounded-full pointer-events-none"
            style={{ left: `${x}%`, top: `${y}%`, width: `${r * 2}%`, aspectRatio: '1', transform: 'translate(-50%,-50%)', border: '3px solid #22c55e', background: 'rgba(34,197,94,0.2)' }} />
        </div>
        <Field label={`Target size: ${r}%`} hint="Bigger = easier.">
          <input type="range" min="4" max="30" value={r} onChange={e => num('r', e.target.value)} className="w-full" />
        </Field>
      </div>
    ) : <Note>Upload a stop photo first (top of this page), then click on it to mark the target.</Note>
  }

  if (type === 'puzzle') {
    return (
      <div className="space-y-3">
        {!form.photo_url && <Note>Upload a stop photo first: it becomes the puzzle.</Note>}
        <Field label="Puzzle size">
          <select value={cfg.size || 3} onChange={e => num('size', e.target.value)} className={inputCls}>
            <option value={2}>2 × 2 (very easy)</option>
            <option value={3}>3 × 3 (recommended)</option>
            <option value={4}>4 × 4 (hard)</option>
          </select>
        </Field>
      </div>
    )
  }

  if (type === 'hot_cold') {
    return (
      <div className="space-y-3">
        <CoordsInput cfg={cfg} setCfg={setCfg} label="Secret spot" hint="Where players must stand. Tip: right-click the spot in Google Maps and copy the numbers." />
        <Field label="Found within (metres)" hint="Phone GPS is only accurate to about 5–15 m; 10 m works well.">
          <input type="number" min="5" max="50" value={cfg.radius ?? 10} onChange={e => num('radius', e.target.value)} className={inputCls} />
        </Field>
      </div>
    )
  }

  if (type === 'compass') {
    return (
      <div className="space-y-3">
        <Note>Players turn the phone until it points at the target. Set a target place (best) or a fixed direction.</Note>
        <CoordsInput cfg={cfg} setCfg={setCfg} label="Target place (e.g. an island)" hint="The direction is calculated from where the player stands." />
        <Field label="…or fixed direction in degrees (0 = North, 90 = East)" hint="Only used when no target place is set.">
          <input type="number" min="0" max="359" value={cfg.bearing ?? ''} onChange={e => num('bearing', e.target.value)} className={inputCls} placeholder="e.g. 200" />
        </Field>
        <Field label="Allowed deviation (degrees)">
          <input type="number" min="10" max="60" value={cfg.tolerance ?? 25} onChange={e => num('tolerance', e.target.value)} className={inputCls} />
        </Field>
      </div>
    )
  }

  if (type === 'cipher_wheel' || type === 'scramble') {
    const isCipher = type === 'cipher_wheel'
    const word = (form.challenge_answer || '').split('|')[0].toUpperCase()
    return (
      <div className="space-y-3">
        <Field label={isCipher ? 'Secret word or short message' : 'Word to build'}
          hint="Letters A–Z work best. Put a different word per language under Translations → Answer.">
          <input value={form.challenge_answer || ''} onChange={e => set('challenge_answer', e.target.value)} className={inputCls}
            placeholder={isCipher ? 'e.g. SPONGES' : 'e.g. CASTLE'} />
        </Field>
        {isCipher && (
          <Field label="Wheel turns needed (1–25)" hint={word ? `Players will see the scrambled message and turn the wheel ${cfg.shift || 3} steps to read "${word}".` : undefined}>
            <input type="number" min="1" max="25" value={cfg.shift ?? 3} onChange={e => num('shift', e.target.value)} className={inputCls} />
          </Field>
        )}
        {isCipher && (
          <Field label="Difficulty">
            <select value={cfg.mode === 'live' ? 'live' : 'decode'} onChange={e => setCfg({ ...cfg, mode: e.target.value })} className={inputCls}>
              <option value="decode">Puzzle: players need the key, read the letters off the wheel and type the word</option>
              <option value="live">Kids: the real letters appear while turning; they tap "We cracked it!"</option>
            </select>
          </Field>
        )}
      </div>
    )
  }

  if (type === 'lock') {
    return (
      <Field label="Lock combination (digits only)" hint="The lock gets one wheel per digit, e.g. 1232 → 4 wheels.">
        <input inputMode="numeric" value={form.challenge_answer || ''} onChange={e => set('challenge_answer', e.target.value.replace(/[^0-9|]/g, ''))} className={inputCls} placeholder="e.g. 1232" />
      </Field>
    )
  }

  if (type === 'counter') {
    return (
      <Field label="Correct number" hint="Several accepted numbers: separate with |  e.g. 9|10">
        <input value={form.challenge_answer || ''} onChange={e => set('challenge_answer', e.target.value)} className={inputCls} placeholder="e.g. 4" />
      </Field>
    )
  }

  if (type === 'sequence') {
    const lines = (cfg.items || []).map(it => (typeof it === 'string' ? it : it.img)).join('\n')
    const urls = lines.split('\n').map(s => s.trim()).filter(Boolean)
    return (
      <div className="space-y-3">
        <Note>Players see these pictures shuffled and must tap them in the correct order (left to right). 2–5 pictures work best.</Note>
        <Field label="Picture links in the correct order (one per line)" hint="Tip: upload each picture as a stop photo once, copy its link, and paste it here.">
          <textarea rows={4} defaultValue={lines} key={lines}
            onBlur={e => setCfg({ ...cfg, items: e.target.value.split('\n').map(s => s.trim()).filter(Boolean).map(img => ({ img })) })}
            className={`${inputCls} font-mono text-xs`} placeholder={'https://…/picture-1.jpg\nhttps://…/picture-2.jpg\nhttps://…/picture-3.jpg'} />
        </Field>
        {urls.length > 0 && (
          <div className="flex gap-2">
            {urls.map((u, i) => (
              <div key={i} className="text-center">
                <img src={u} alt="" className="w-20 h-20 object-cover rounded-lg border border-gray-700" />
                <div className="text-gray-400 text-xs mt-1">{i + 1}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (type === 'action') {
    return (
      <Field label="Timer in seconds" hint="0 = no timer, just a 'We did it!' button.">
        <input type="number" min="0" max="120" value={cfg.seconds ?? 0} onChange={e => num('seconds', e.target.value)} className={inputCls} />
      </Field>
    )
  }
  return null
}
