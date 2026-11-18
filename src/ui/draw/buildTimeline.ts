// Ablauf von „Kurve aufbauen“ (M13 Schritt 5b-3, Graph ablesen): erst wächst der Ausschnitt auf die Höhe des Aufbaus, dann
// hält das Bild bei jeder Stufe, dazwischen wandert die Kurve zur nächsten Stufe; zum Schluss geht der Ausschnitt zurück.
// Reine Rechnung (ohne React), damit sie sich testen lässt.

export const BUILD_ZOOM_MS = 500
export const BUILD_HOLD_MS = 1000
export const BUILD_MORPH_MS = 1300

export type BuildMoment = {
  // 0: Ausschnitt des Ergebnisses, 1: Ausschnitt des Aufbaus
  readonly zoom: number
  // Stelle im Aufbau (0 = erste Stufe; 1,5 = halb von der zweiten zur dritten)
  readonly t: number
  // Stufe, die gerade entsteht oder erreicht ist (für die Liste der Stufen)
  readonly stage: number
  // das Bild hält bei dieser Stufe (dann sind ihre Hilfslinien zu sehen)
  readonly holding: boolean
  readonly done: boolean
}

// langsam los, schnell in der Mitte, langsam am Ziel
export const smooth = (p: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, p)))) / 2

export function buildDuration(stages: number): number {
  return 2 * BUILD_ZOOM_MS + BUILD_HOLD_MS + (stages - 1) * (BUILD_MORPH_MS + BUILD_HOLD_MS)
}

export function buildMoment(ms: number, stages: number): BuildMoment {
  const last = stages - 1
  if (ms < BUILD_ZOOM_MS) return { zoom: smooth(ms / BUILD_ZOOM_MS), t: 0, stage: 0, holding: false, done: false }
  let rest = ms - BUILD_ZOOM_MS
  if (rest < BUILD_HOLD_MS) return { zoom: 1, t: 0, stage: 0, holding: true, done: false }
  rest -= BUILD_HOLD_MS
  for (let i = 1; i <= last; i++) {
    if (rest < BUILD_MORPH_MS) return { zoom: 1, t: i - 1 + smooth(rest / BUILD_MORPH_MS), stage: i, holding: false, done: false }
    rest -= BUILD_MORPH_MS
    if (rest < BUILD_HOLD_MS) return { zoom: 1, t: i, stage: i, holding: true, done: false }
    rest -= BUILD_HOLD_MS
  }
  if (rest < BUILD_ZOOM_MS) return { zoom: 1 - smooth(rest / BUILD_ZOOM_MS), t: last, stage: last, holding: false, done: false }
  return { zoom: 0, t: last, stage: last, holding: false, done: true }
}
