// Shared GPS gate rules for the hub and the stop screen, so both always agree.
//
// - A stop opens when the player is within GPS_RADIUS metres of it.
// - Once reached, it stays open while the player solves it, even if GPS drifts
//   (phones often jump 5–20 m in narrow streets). It only closes again when the
//   player has clearly walked away (beyond GPS_RADIUS + LEAVE_MARGIN), and never
//   while the stop screen is open.
// - "Reached" is remembered per tab, so going back to the hub and returning
//   doesn't lock the stop again.

export const GPS_RADIUS = 10    // metres
export const LEAVE_MARGIN = 15  // metres of extra slack before "you're here" is dropped
export const POOR_ACCURACY = 20 // metres — above this we tell the player GPS is imprecise

const key = (tourId) => `bodrum-reached-${tourId}`

export function wasReached(tourId, missionId) {
  try { return JSON.parse(sessionStorage.getItem(key(tourId)) || '[]').includes(missionId) } catch { return false }
}

export function markReached(tourId, missionId) {
  try {
    const list = JSON.parse(sessionStorage.getItem(key(tourId)) || '[]')
    if (!list.includes(missionId)) sessionStorage.setItem(key(tourId), JSON.stringify([...list, missionId]))
  } catch { /* storage unavailable: the in-memory state still works */ }
}
