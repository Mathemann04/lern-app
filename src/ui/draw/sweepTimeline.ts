// Ablauf von „Berührstelle wandern lassen“ (M13 Schritt 7d): Die Berührstelle läuft gleichmäßig von links nach rechts über alle
// Stellen des Reglers und hält an jeder Lösung kurz an (dort geht die Tangente durch den Punkt). Reine Rechnung (ohne React),
// damit sie sich testen lässt.

// Zeit für alle Stellen ohne die Halte und Dauer eines Halts
export const SWEEP_MOVE_MS = 7000
export const SWEEP_HOLD_MS = 1200

export function sweepDuration(frames: number, hits: readonly number[]): number {
  return frames > 1 ? SWEEP_MOVE_MS + hits.length * SWEEP_HOLD_MS : 0
}

// Stelle des Reglers nach ms Millisekunden; hits = Nummern der Lösungen (Stellen des Reglers)
export function sweepMoment(ms: number, frames: number, hits: readonly number[]): { readonly index: number; readonly holding: boolean; readonly done: boolean } {
  const last = frames - 1
  if (last <= 0) return { index: 0, holding: false, done: true }
  const perFrame = SWEEP_MOVE_MS / last
  let rest = Math.max(0, ms)
  let at = 0
  for (const h of [...hits].sort((a, b) => a - b)) {
    const move = (h - at) * perFrame
    if (rest < move) return { index: at + Math.floor(rest / perFrame), holding: false, done: false }
    rest -= move
    if (rest < SWEEP_HOLD_MS) return { index: h, holding: true, done: false }
    rest -= SWEEP_HOLD_MS
    at = h
  }
  const move = (last - at) * perFrame
  if (rest < move) return { index: at + Math.floor(rest / perFrame), holding: false, done: false }
  return { index: last, holding: false, done: true }
}
