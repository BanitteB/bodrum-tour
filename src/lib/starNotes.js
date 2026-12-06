// Helpers that pull the tour's "secret ★ number" notes out of plain text, so the
// UI can show them big and unmissable instead of buried in a paragraph.

// Paragraphs of a story that start with ⚠️ are important notices (e.g. "collect the ★ numbers").
export function splitStory(story = '') {
  const parts = String(story).split(/\n\s*\n/)
  const notice = parts.filter(p => p.trim().startsWith('⚠️')).map(p => p.trim().replace(/^⚠️\s*/, '').replace(/^(important|wichtig|important|önemli)\s*[:!-]\s*/i, ''))
  const rest = parts.filter(p => !p.trim().startsWith('⚠️')).join('\n\n').trim()
  return { notice: notice.join('\n\n'), rest }
}

// "… ★ This is secret number 1 of 2: write it down now!" → main text + the star sentence.
// Only matches the "this is secret number" sentence, not e.g. "add up your ★ numbers".
const STAR_RE = /★\s*(this is secret number|das ist (die )?geheime zahl|c'est le nombre secret|bu gizli sayı)/i

export function splitStar(instruction = '') {
  const text = String(instruction)
  const m = text.match(STAR_RE)
  if (!m) return { main: text, star: '' }
  return { main: text.slice(0, m.index).trim(), star: text.slice(m.index).replace(/^★\s*/, '').trim() }
}

export function isStarStop(mission) {
  return !!mission?.challenge?.instruction && STAR_RE.test(mission.challenge.instruction)
}
