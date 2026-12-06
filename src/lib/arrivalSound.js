// Arrival chime (two soft bell-like notes, E5 → A5, ~0.9 s) plus a short
// vibration on devices that support it (Android). Only works while the page
// is open in the foreground.
//
// Why an <audio> element and not just the Web Audio API:
//  - iOS mutes Web Audio while the ring/silent switch is on, but plays media
//    elements. So the chime is rendered once into a WAV and played through a
//    reusable HTMLAudioElement; Web Audio is only a fallback.
//  - Mobile browsers only allow sound after a user gesture. Every tap
//    (not just the first) re-unlocks: the audio element is "primed" with a
//    muted play/pause inside the gesture, and a suspended or iOS "interrupted"
//    AudioContext is resumed. Long walks with the screen off often re-suspend
//    audio, so a single unlock at the start is not enough.

const NOTES = [
  { freq: 659.25, start: 0 },
  { freq: 880.0, start: 0.18 },
]
const DURATION = 0.95 // seconds
const SAMPLE_RATE = 22050

// Short celebratory fanfare for the end of a tour: C5 E5 G5 → long C6.
const FANFARE_NOTES = [
  { freq: 523.25, start: 0 },
  { freq: 659.25, start: 0.14 },
  { freq: 783.99, start: 0.28 },
  { freq: 1046.5, start: 0.46 },
]
const FANFARE_DURATION = 1.4

let audioEl = null
let audioPrimed = false
let fanfareEl = null
let fanfarePrimed = false
let ctx = null

// ── Render the chime into a WAV blob URL (once) ───────────────────────────────
function buildChimeUrl(notes = NOTES, duration = DURATION) {
  const n = Math.floor(SAMPLE_RATE * duration)
  const samples = new Float32Array(n)
  for (const { freq, start } of notes) {
    const s0 = Math.floor(start * SAMPLE_RATE)
    for (let i = s0; i < n; i++) {
      const t = (i - s0) / SAMPLE_RATE
      if (t > 0.75) break
      // fast attack, exponential-ish decay
      const env = t < 0.015 ? t / 0.015 : Math.exp(-(t - 0.015) * 7)
      const v = Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(2 * Math.PI * freq * 2 * t)
      samples[i] += v * env * 0.3
    }
  }
  const buffer = new ArrayBuffer(44 + n * 2)
  const view = new DataView(buffer)
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)) }
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); writeStr(8, 'WAVE')
  writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, SAMPLE_RATE, true); view.setUint32(28, SAMPLE_RATE * 2, true)
  view.setUint16(32, 2, true); view.setUint16(34, 16, true)
  writeStr(36, 'data'); view.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(44 + i * 2, v * 0x7fff, true)
  }
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
}

function getAudioEl() {
  if (audioEl) return audioEl
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null
  try {
    audioEl = new Audio(buildChimeUrl())
    audioEl.preload = 'auto'
    audioEl.setAttribute('playsinline', '')
  } catch { audioEl = null }
  return audioEl
}

function getFanfareEl() {
  if (fanfareEl) return fanfareEl
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null
  try {
    fanfareEl = new Audio(buildChimeUrl(FANFARE_NOTES, FANFARE_DURATION))
    fanfareEl.preload = 'auto'
    fanfareEl.setAttribute('playsinline', '')
  } catch { fanfareEl = null }
  return fanfareEl
}

// Muted play/pause inside a user gesture so the element may play later on iOS.
function prime(el, onOk) {
  try {
    el.muted = true
    const p = el.play()
    const done = () => { try { el.pause(); el.currentTime = 0 } catch { /* ignore */ } el.muted = false }
    if (p && typeof p.then === 'function') {
      p.then(() => { done(); onOk() }).catch(() => { el.muted = false })
    } else { done(); onOk() }
  } catch { el.muted = false }
}

function getCtx() {
  if (ctx) return ctx
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AC) return null
  try { ctx = new AC() } catch { ctx = null }
  return ctx
}

// Call from inside a tap/click handler. Safe to call many times.
export function unlockArrivalSound() {
  // 1) Prime the <audio> elements with a muted play/pause inside the gesture.
  const el = getAudioEl()
  if (el && !audioPrimed) prime(el, () => { audioPrimed = true })
  const fe = getFanfareEl()
  if (fe && !fanfarePrimed) prime(fe, () => { fanfarePrimed = true })
  // 2) Resume the Web Audio fallback (also covers iOS's "interrupted" state).
  const c = getCtx()
  if (c) {
    try {
      if (c.state !== 'running') c.resume()
      const buf = c.createBuffer(1, 1, 22050)
      const src = c.createBufferSource()
      src.buffer = buf
      src.connect(c.destination)
      src.start(0)
    } catch { /* ignore */ }
  }
}

// Re-unlock on every interaction (cheap; keeps audio alive after the screen
// was off or the browser suspended it).
if (typeof window !== 'undefined') {
  const onGesture = () => unlockArrivalSound()
  window.addEventListener('pointerdown', onGesture, true)
  window.addEventListener('touchend', onGesture, true)
  window.addEventListener('click', onGesture, true)
  document.addEventListener('visibilitychange', () => {
    // A hidden page loses its "primed" state on some browsers; prime again on next tap.
    if (document.visibilityState === 'visible') { audioPrimed = false; fanfarePrimed = false }
  })
}

function playWithWebAudio(notes = NOTES) {
  const c = getCtx()
  if (!c) return
  try {
    if (c.state !== 'running') c.resume()
    const now = c.currentTime + 0.02
    const master = c.createGain()
    master.gain.value = 0.35
    master.connect(c.destination)
    for (const { freq, start } of notes) {
      const t0 = now + start
      for (const [mult, level] of [[1, 1], [2, 0.25]]) {
        const osc = c.createOscillator()
        const g = c.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq * mult
        g.gain.setValueAtTime(0.0001, t0)
        g.gain.exponentialRampToValueAtTime(level, t0 + 0.015)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.7)
        osc.connect(g)
        g.connect(master)
        osc.start(t0)
        osc.stop(t0 + 0.75)
      }
    }
  } catch { /* ignore */ }
}

export function playArrivalSound() {
  // Vibrate where supported (Android; iOS Safari has no vibration API).
  try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]) } catch { /* ignore */ }

  const el = getAudioEl()
  if (el) {
    try {
      el.muted = false
      el.currentTime = 0
      const p = el.play()
      if (p && typeof p.catch === 'function') p.catch(() => playWithWebAudio())
      return
    } catch { /* fall through */ }
  }
  playWithWebAudio()
}

// End-of-tour celebration: fanfare + a longer happy vibration.
export function playFanfare() {
  try { if (navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 300]) } catch { /* ignore */ }
  const el = getFanfareEl()
  if (el) {
    try {
      el.muted = false
      el.currentTime = 0
      const p = el.play()
      if (p && typeof p.catch === 'function') p.catch(() => playWithWebAudio(FANFARE_NOTES))
      return
    } catch { /* fall through */ }
  }
  playWithWebAudio(FANFARE_NOTES)
}
