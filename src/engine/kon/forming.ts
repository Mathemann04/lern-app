import { type Rational, rat, ratToNumber } from '../rational.ts'

// Umformgrad, Volumen, Fließspannung und Umformarbeit (M15 Schritt 8, Vorlesung FV-Um 12–14; Formeln nachgerechnet und am 31.12.2026 geprüft:
// dewiki.de „Umformgrad“ für φ = ln(h₁/h₀), Summe null in drei Richtungen und Addieren über mehrere Stufen).
// Logarithmus und Kreiszahl ergeben krumme Zahlen: Jeder Schritt rechnet deshalb mit dem gerundeten Ergebnis des vorigen weiter, genau so, wie es
// in der Aufgabe steht. Gerundet wird φ auf drei Stellen, das Volumen auf ganze mm³, Durchmesser und Höhe auf 0,1 mm, die Arbeit auf 0,01 kJ.

const to = (x: number, digits: number): Rational => {
  const p = 10 ** digits
  return rat(Math.round(x * p), p)
}
const v = (x: number | Rational) => (typeof x === 'number' ? x : ratToNumber(x))
type Num = number | Rational

// Umformgrad einer Länge, die von before auf after geht: positiv, wenn sie wächst
export const strain = (before: Num, after: Num): Rational => to(Math.log(v(after) / v(before)), 3)
// dasselbe in einem anderen Maß: Dehnung (Änderung durch Anfang)
export const stretch = (before: Num, after: Num): Rational => to((v(after) - v(before)) / v(before), 3)
export const sumStrain = (...list: readonly Num[]): Rational => to(list.reduce<number>((sum, x) => sum + v(x), 0), 3)

// Maß nach der Umformung aus Anfangsmaß und Umformgrad
export const sizeAfter = (before: Num, phi: Num): Rational => to(v(before) * Math.exp(v(phi)), 1)

// Zylinder
export const area = (d: Num): Rational => to((Math.PI / 4) * v(d) ** 2, 1)
export const volume = (d: Num, h: Num): Rational => to((Math.PI / 4) * v(d) ** 2 * v(h), 0)
// Durchmesser eines Zylinders mit diesem Volumen und dieser Höhe, und Höhe zu Volumen und Durchmesser
export const diameterFor = (vol: Num, h: Num): Rational => to(Math.sqrt((4 * v(vol)) / (Math.PI * v(h))), 1)
export const heightFor = (vol: Num, d: Num): Rational => to((4 * v(vol)) / (Math.PI * v(d) ** 2), 1)

// mittlere Fließspannung in N/mm², ideelle Arbeit in kJ (V in mm³: 1 mm³ · N/mm² = 1 Nmm, eine Million Nmm sind 1 kJ), nötige Arbeit
export const meanFlow = (k0: Num, k1: Num): Rational => to((v(k0) + v(k1)) / 2, 1)
export const idealWork = (vol: Num, kfm: Num, phi: Num): Rational => to((v(vol) * v(kfm) * Math.abs(v(phi))) / 1e6, 2)
export const neededWork = (ideal: Num, eta: Num): Rational => to(v(ideal) / v(eta), 2)

// so viele gleich große Stufen braucht ein Umformgrad, wenn je Stufe höchstens max erlaubt ist
export const stagesFor = (phi: Num, max: Num): number => Math.ceil(Math.abs(v(phi)) / v(max) - 1e-9)

// Schlanke Rohlinge knicken beim Stauchen; die Aufgaben bleiben deutlich darunter (Höhe höchstens doppelter Durchmesser). Die Grenze fragt die App
// nicht ab (Regel im Plan).
export const SLENDER = 2

// ---------------------------------------------------------------- Beispielwerkstoffe

// Fließspannung kalt am Anfang (weich geglüht), in N/mm². Gerundete Beispielwerte, in der App so genannt; nur ihre Größenordnung ist echt.
export type FormMetal = { readonly id: string; readonly name: string; readonly k0: number; readonly rise: number }
export const FORM_METALS: readonly FormMetal[] = [
  { id: 'stahl', name: 'weicher Stahl', k0: 280, rise: 390 },
  { id: 'einsatz', name: 'Einsatzstahl', k0: 420, rise: 370 },
  { id: 'edelstahl', name: 'Edelstahl', k0: 340, rise: 820 },
  { id: 'alu', name: 'Aluminium', k0: 90, rise: 80 },
  { id: 'messing', name: 'Messing', k0: 240, rise: 380 },
  { id: 'kupfer', name: 'Kupfer', k0: 100, rise: 230 },
]
export const formMetal = (id: string) => FORM_METALS.find((m) => m.id === id)
// Fließspannung nach dem Umformgrad phi: steigt erst schnell, dann langsamer (nur für glatte Beispielwerte, auf 10 gerundet)
export const flowAfter = (m: FormMetal, phi: Num): number => Math.round((m.k0 + m.rise * Math.sqrt(Math.abs(v(phi)))) / 10) * 10
