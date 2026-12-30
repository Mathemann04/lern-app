import { type Rational, rat, ratAdd, ratDiv, ratMul, ratSub, ratToNumber } from '../rational.ts'

// Rechenkern „Blech biegen“ (M15 Schritt 5; Vorlesung FGK 189–219), ohne Oberfläche, damit ihn Aufgaben, Bilder und später der
// Biege-Simulator (K2) nutzen. Alle Längen in mm, Winkel in Grad. Schreibweise wie in der Vorlesung: Index 1 am Werkzeug, Index 2 am
// fertigen Teil, k_R = α₂/α₁ < 1; der Biegewinkel α zählt aus der Ebene heraus (gerades Blech: 0°).

const half = (x: Rational) => ratDiv(x, rat(2))
// Faktoren der Faustregeln (Vorlesung FGK 195, 205, 206, 213)
export const ALONG_EXTRA = rat(1, 2)
export const STEP_FACTOR = rat(6, 5)
export const LEG_FACTOR = rat(4)
export const HOLE_FACTOR = rat(3, 2)

// ---------------------------------------------------------------- Kleinster Biegeradius

// Lage der Biegekante zur Walzrichtung
export type Grain = 'quer' | 'laengs'
// kleinster Innenradius: c · s₀, liegt die Biegekante längs zur Walzrichtung, 0,5 · s₀ mehr
export const minRadius = (c: Rational, s: Rational, grain: Grain) => ratMul(grain === 'laengs' ? ratAdd(c, ALONG_EXTRA) : c, s)
// dickstes Blech, das den Innenradius r noch mitmacht
export const maxThickness = (c: Rational, r: Rational, grain: Grain) => ratDiv(r, grain === 'laengs' ? ratAdd(c, ALONG_EXTRA) : c)

// ---------------------------------------------------------------- Rückfederung

export type SheetMetal = { readonly id: string; readonly name: string; readonly re: number; readonly e: number }
// Näherung für elastisch-plastisches Biegen, geprüft am 30.12.2026: MIT OpenCourseWare 2.008 (Homework 5, Gleichung für R_i/R_f):
// k_R ≈ 1 − 3x + 4x³ mit x = r·R_e/(E·s₀). Sinkt mit Streckgrenze und r/s₀, steigt mit dem E-Modul, wie in FGK 203.
export function springFactor(r: number, s: number, { re, e }: Pick<SheetMetal, 're' | 'e'>): number {
  const x = (r * re) / (e * s)
  return 1 - 3 * x + 4 * x ** 3
}
// k_R auf zwei Stellen, wie er als Tabellenwert in der Aufgabe steht
export const tableFactor = (r: number, s: number, metal: Pick<SheetMetal, 're' | 'e'>) => rat(Math.round(100 * springFactor(r, s, metal)), 100)

export const toolAngle = (k: Rational, partAngle: Rational) => ratDiv(partAngle, k)
export const partAngle = (k: Rational, tool: Rational) => ratMul(tool, k)
// r₁ = k_R · (r₂ + s₀/2) − s₀/2 und umgekehrt
export const toolRadius = (k: Rational, partR: Rational, s: Rational) => ratSub(ratMul(k, ratAdd(partR, half(s))), half(s))
export const partRadius = (k: Rational, toolR: Rational, s: Rational) => ratSub(ratDiv(ratAdd(toolR, half(s)), k), half(s))

// ---------------------------------------------------------------- Zuschnitt

// Lage der neutralen Faser (Anteil von s₀/2 ab der Innenseite) und Ausgleichswert v für 90°, in Anlehnung an DIN 6935, geprüft am 30.12.2026
// an „Blech biegen“ (ww3.cad.de, Foren-Unterlage): k = 0,65 + 0,5 · lg(r/s), höchstens 1; v = 2(r + s) − π/2 · (r + k · s/2), L = a + b − v
export const fibreShift = (r: number, s: number) => Math.min(1, 0.65 + 0.5 * Math.log10(r / s))
export const arcLength = (r: number, s: number) => (Math.PI / 2) * (r + (fibreShift(r, s) * s) / 2)
export const deduction = (r: number, s: number) => 2 * (r + s) - arcLength(r, s)
// v auf eine Stelle, wie er als Tabellenwert in der Aufgabe steht
export const tableDeduction = (r: number, s: number) => rat(Math.round(10 * deduction(r, s)), 10)

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)
export const flatLength = (legs: readonly number[], bends: number, v: Rational) => ratSub(rat(sum(legs)), ratMul(rat(bends), v))

// Profil aus einem Blechstreifen: Schenkel als Außenmaße (mit Blechdicke), dazwischen je eine Biegung um 90°, 1 = nach links, −1 = nach rechts
export type Turn = 1 | -1
export type Profile = { readonly s: number; readonly r: number; readonly legs: readonly number[]; readonly turns: readonly Turn[] }
// Zahl der Biegungen an einem Schenkel
export const bendsAt = (p: Profile, i: number) => (i > 0 ? 1 : 0) + (i < p.legs.length - 1 ? 1 : 0)
// gerade Stücke zwischen den Bögen
export const straights = (p: Profile) => p.legs.map((l, i) => l - bendsAt(p, i) * (p.r + p.s))
// Innenmaße: ohne die Dicke der angrenzenden Schenkel
export const innerLegs = (p: Profile) => p.legs.map((l, i) => l - bendsAt(p, i) * p.s)
export const profileOk = (p: Profile) => p.s > 0 && p.r > 0 && p.legs.length === p.turns.length + 1 && straights(p).every((l) => l > 0)
// Länge der neutralen Faser: gerade Stücke und Bögen, die genaue gestreckte Länge
export const fibreLength = (p: Profile) => sum(straights(p)) + p.turns.length * arcLength(p.r, p.s)
// Biegelinien auf dem flachen Zuschnitt, vom ersten Ende aus gemessen (Mitte jedes Bogens)
export function bendLines(p: Profile): number[] {
  const arc = arcLength(p.r, p.s)
  let at = 0
  return p.turns.map((_, i) => {
    at += straights(p)[i]
    const line = at + arc / 2
    at += arc
    return line
  })
}

// ---------------------------------------------------------------- Mindestmaße am Biegeteil

// kleinste Höhe einer Stufe (Z-Biegung), kleinster Schenkel, kleinster Abstand vom Lochrand zur Innenfläche des anderen Schenkels
export const minStep = (s: Rational) => ratMul(STEP_FACTOR, s)
export const minLeg = (r: Rational) => ratMul(LEG_FACTOR, r)
export const minHole = (r: Rational, s: Rational) => ratAdd(r, ratMul(HOLE_FACTOR, s))
// kleinster Abstand der Lochmitte von der Außenfläche des anderen Schenkels, wie man ihn bemaßt
export const minHoleCentre = (r: Rational, s: Rational, d: Rational) => ratAdd(ratAdd(minHole(r, s), s), half(d))

// Loch zum Anfassen: Wie stark wird ein Loch in der Biegezone oval? 0 = bleibt rund (Regel eingehalten), 1 = Rand liegt auf der Innenfläche.
// Nur eine Richtung für das Bild, keine Vorhersage
export const holeStretch = (x: number, r: number, s: number) => Math.min(1, Math.max(0, 1 - x / ratToNumber(minHole(rat(Math.round(100 * r), 100), rat(Math.round(100 * s), 100)))))
