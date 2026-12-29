import { type Rational, rat, ratAdd, ratMul, ratSub, ratToNumber } from '../rational.ts'

// Gewindegrundloch (M15 Schritt 3b, Vorlesung FGK-V 203–206). Kernloch: Nenndurchmesser minus Steigung (Regelgewinde, auf übliche Bohrer
// gerundet). Auslauf unter dem Gewinde: Größenordnung von DIN 76, auf ganze Millimeter gerundet; die Zahl steht in jeder Aufgabe.
// Bohrkegel: Spitzenwinkel 118°, Höhe = (d/2) / tan 59° = 0,3004 · d.

export type Metric = { readonly m: number; readonly core: Rational; readonly runout: number }
export const METRICS: readonly Metric[] = [
  { m: 6, core: rat(5), runout: 5 },
  { m: 8, core: rat(68, 10), runout: 6 },
  { m: 10, core: rat(85, 10), runout: 7 },
  { m: 12, core: rat(102, 10), runout: 8 },
  { m: 16, core: rat(14), runout: 9 },
]
export const metricOf = (m: number) => METRICS.find((x) => x.m === m)

export const CONE = rat(3, 10)
export const coreDepth = (thread: Rational, runout: number): Rational => ratAdd(thread, rat(runout))
export const coneHeight = (core: Rational): Rational => ratMul(CONE, core)
export const fullDepth = (thread: Rational, x: Metric): Rational => ratAdd(coreDepth(thread, x.runout), coneHeight(x.core))
// größte Gewindelänge, wenn unter der Bohrspitze noch rest mm Wand bleiben sollen
export const maxThread = (wall: number, rest: number, x: Metric): Rational => ratSub(ratSub(rat(wall - rest), coneHeight(x.core)), rat(x.runout))

// Zeichnungen eines Gewindegrundlochs: eine richtige und vier mit einem Fehler
export type HoleVariant = 'gut' | 'voll' | 'flach' | 'tiefer' | 'kegel'
export const HOLE_VARIANTS: readonly HoleVariant[] = ['gut', 'voll', 'flach', 'tiefer', 'kegel']

// Gewindebohrer (Spiel): vorn ein Anschnitt, erst darüber voll ausgebildetes Gewinde. Der Anschnitt ist hier so lang wie der Auslauf
export type TapResult = { readonly stop: boolean; readonly full: number; readonly missing: number; readonly breaks: boolean; readonly end: number }
// Wie weit reicht das volle Gewinde bei dieser Kernlochtiefe? Ist das Loch zu flach, setzt der Gewindebohrer unten auf
export function tapResult(core: number, thread: number, x: Metric, wall: number): TapResult {
  const end = Math.min(thread + x.runout, core)
  const full = end - x.runout
  return { stop: core < thread + x.runout, full, missing: thread - full, breaks: core + ratToNumber(coneHeight(x.core)) > wall, end }
}
