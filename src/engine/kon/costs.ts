import type { Rng } from '../random/rng.ts'
import { type Rational, rat, ratToNumber } from '../rational.ts'

// Rechenkern „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2; Vorlesung GL 13, 16, 17): zwei oder drei Maschinen für dasselbe Teil.
// Fixkosten in € im Jahr (Abschreibung, kalkulatorischer Zins auf den halben Kaufpreis, sonstige), variable Kosten je Stück in ganzen
// Cent (Lohn, Material, Energie), daraus Kosten im Jahr und je Stück, Grenzstückzahl und Wahl mit Kapazität. Alles exakt: Beträge in
// ganzen Euro bzw. Cent, sonst Brüche. Zahlen frei gewählt, nie die des Skripts.

export type MachineId = 'A' | 'B' | 'C'

// Kostengerade einer Maschine: Fixkosten (€ im Jahr), variable Kosten (Cent je Stück), Kapazität (Stück im Jahr, 0 = keine Angabe)
export type CostLine = { readonly fixed: number; readonly unit: number; readonly capacity: number }

// Maschine mit allen Angaben: Anschaffung (€), Nutzungsdauer (Jahre), sonstige Fixkosten (€ im Jahr), Lohn, Material und Energie (Cent je Stück)
export type Machine = {
  readonly price: number
  readonly years: number
  readonly other: number
  readonly labour: number
  readonly material: number
  readonly energy: number
  readonly capacity: number
}
export type Comparison = { readonly rate: number; readonly a: Machine; readonly b: Machine }

// ---------------------------------------------------------------- Rechnen

// Abschreibung: Kaufpreis gleichmäßig auf die Nutzungsdauer verteilt (€ im Jahr)
export const depreciation = (m: Pick<Machine, 'price' | 'years'>) => m.price / m.years
// kalkulatorischer Zins auf das im Mittel gebundene Geld, den halben Kaufpreis (€ im Jahr); rate in Prozent
export const interest = (m: Pick<Machine, 'price'>, rate: number) => (m.price * rate) / 200
export const fixedCosts = (m: Machine, rate: number) => depreciation(m) + interest(m, rate) + m.other
export const unitCents = (m: Machine) => m.labour + m.material + m.energy
export const lineOf = (m: Machine, rate: number): CostLine => ({ fixed: fixedCosts(m, rate), unit: unitCents(m), capacity: m.capacity })

export const yearlyCents = (l: CostLine, count: number) => 100 * l.fixed + l.unit * count
export const yearly = (l: CostLine, count: number): Rational => rat(yearlyCents(l, count), 100)
// Kosten je Stück in € bei count Stück im Jahr
export const perPiece = (l: CostLine, count: number): Rational => rat(yearlyCents(l, count), 100 * count)

// Grenzstückzahl: Bei dieser Menge kosten beide gleich viel. null, wenn sich die Geraden nicht bei einer Menge über null schneiden
export function crossover(a: CostLine, b: CostLine): Rational | null {
  const [fixed, unit] = [b.fixed - a.fixed, a.unit - b.unit]
  return fixed !== 0 && unit !== 0 && fixed > 0 === unit > 0 ? rat(100 * fixed, unit) : null
}
export const crossoverNumber = (a: CostLine, b: CostLine) => ratToNumber(crossover(a, b)!)

export const canMake = (l: CostLine, count: number) => l.capacity === 0 || count <= l.capacity
// billigste Maschine bei dieser Menge, ohne Blick auf die Kapazität; null bei Gleichstand
export function cheapestAt(lines: readonly CostLine[], count: number): number | null {
  const costs = lines.map((l) => yearlyCents(l, count))
  const best = Math.min(...costs)
  return costs.filter((c) => c === best).length === 1 ? costs.indexOf(best) : null
}

export type Reason = 'kosten' | 'kapazitaet'
// Wahl zwischen zwei Maschinen: Schafft die billigere die Menge nicht, bleibt die andere
export function choose(a: CostLine, b: CostLine, count: number): { readonly pick: 'A' | 'B'; readonly reason: Reason } | null {
  const cheaper = cheapestAt([a, b], count)
  if (cheaper === null) return null
  const [first, second] = cheaper === 0 ? [a, b] : [b, a]
  const id = (l: CostLine) => (l === a ? 'A' : 'B')
  if (canMake(first, count)) return { pick: id(first), reason: 'kosten' }
  return canMake(second, count) ? { pick: id(second), reason: 'kapazitaet' } : null
}

// Beispielpaar für Fragen und Lernkarten (docs/PLAN-M15.md, „Beispielrechnungen“): je 8 Jahre, 8 % Zins, Grenzstückzahl etwa 17 611
export const EXAMPLE: Comparison = {
  rate: 8,
  a: { price: 60_000, years: 8, other: 1000, labour: 160, material: 65, energy: 5, capacity: 30_000 },
  b: { price: 150_000, years: 8, other: 2000, labour: 60, material: 65, energy: 15, capacity: 60_000 },
}
export const EXAMPLE_LINES: { readonly a: CostLine; readonly b: CostLine } = { a: { ...lineOf(EXAMPLE.a, EXAMPLE.rate), capacity: 0 }, b: { ...lineOf(EXAMPLE.b, EXAMPLE.rate), capacity: 0 } }

// ---------------------------------------------------------------- Zufällige Maschinen

// Menge auf zwei gültige Ziffern gerundet, z. B. 17 611 → 18 000
export function roundCount(x: number, digits = 2): number {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(x)) - digits + 1)
  return Math.round(x / step) * step
}

const PRICES = Array.from({ length: 97 }, (_, i) => 20_000 + 5000 * i)
// Kaufpreise, bei denen die Abschreibung ein runder Betrag ist
export const pricesFor = (years: number, from: number, to: number) => PRICES.filter((p) => p >= from && p <= to && p % years === 0 && (p / years) % 50 === 0)

const near = (rng: Rng, from: number, to: number) => from + (to - from) * rng.next()
const snapped = (x: number, step: number) => Math.max(step, Math.round(x / step) * step)

// Eine einzelne Maschine für Abschreibung und Zins
export function randomAsset(rng: Rng): { readonly price: number; readonly years: number; readonly rate: number; readonly other: number } {
  const years = rng.int(5, 12)
  return { price: rng.pick(pricesFor(years, 20_000, 400_000)), years, rate: rng.int(4, 10), other: 100 * rng.int(5, 40) }
}

// Zwei Maschinen: A wird von Hand bedient (billig in der Anschaffung, viel Lohn), B arbeitet weitgehend allein (teuer, wenig Lohn, etwas
// mehr Energie). Material brauchen beide gleich viel. Kapazität und Menge kommen mit scene dazu.
export function randomComparison(rng: Rng, sameYears = true): Comparison | null {
  const rate = rng.int(4, 10)
  const yearsA = rng.int(5, 12)
  const yearsB = sameYears ? yearsA : rng.pick([5, 6, 8, 9, 10, 12].filter((y) => y !== yearsA))
  const priceA = rng.pick(pricesFor(yearsA, 20_000, 150_000))
  const optionsB = pricesFor(yearsB, 1.7 * priceA, Math.min(500_000, 3.4 * priceA))
  if (optionsB.length === 0) return null
  const priceB = rng.pick(optionsB)
  const otherA = 100 * rng.int(5, 20)
  const otherB = otherA + 100 * rng.int(3, 18)
  const more = depreciation({ price: priceB, years: yearsB }) + interest({ price: priceB }, rate) + otherB - (depreciation({ price: priceA, years: yearsA }) + interest({ price: priceA }, rate) + otherA)
  if (more < 3000) return null
  const target = rng.pick([4000, 6000, 8000, 12_000, 16_000, 20_000, 28_000, 36_000]) * near(rng, 0.9, 1.15)
  const raw = (100 * more) / target
  if (raw < 12 || raw > 900) return null
  const step = raw >= 200 ? 10 : raw >= 40 ? 5 : 1
  const saved = snapped(raw, step)
  const extra = snapped(saved * near(rng, 0.04, 0.16), step)
  const labourB = snapped(saved * near(rng, 0.25, 0.8), step)
  const energyA = snapped(saved * near(rng, 0.04, 0.16), step)
  const material = snapped(saved * near(rng, 0.4, 1.8), step)
  return {
    rate,
    a: { price: priceA, years: yearsA, other: otherA, labour: labourB + saved + extra, material, energy: energyA, capacity: 0 },
    b: { price: priceB, years: yearsB, other: otherB, labour: labourB, material, energy: energyA + extra, capacity: 0 },
  }
}

// Glatte Zahlen für die Grundlagen: Fixkosten in Hundertern, Grenzstückzahl eine runde Zahl
export function randomLines(rng: Rng): { readonly a: CostLine; readonly b: CostLine } | null {
  const count = rng.pick([1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 8000, 10_000, 12_000, 15_000, 20_000, 25_000, 30_000])
  const saved = rng.pick([20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600])
  const more = (count * saved) / 100
  if (more < 3000 || more > 60_000 || more % 100 !== 0) return null
  const fixed = 500 * rng.int(6, 40)
  if (fixed < 0.25 * more || fixed > 1.2 * more) return null
  const unit = 10 * rng.int(Math.ceil(saved / 25), Math.ceil(saved / 8))
  if (unit < 20) return null
  return { a: { fixed, unit: unit + saved, capacity: 0 }, b: { fixed: fixed + more, unit, capacity: 0 } }
}

// ---------------------------------------------------------------- Menge und Kapazität

// A, B: die Kosten entscheiden, beide schaffen die Menge; eng: A wäre billiger, schafft die Menge aber nicht; knappA, knappB: die Menge
// liegt höchstens 4 % neben der Grenzstückzahl
export type SceneKind = 'A' | 'B' | 'eng' | 'knappA' | 'knappB'
export type Scene = { readonly count: number; readonly capacityA: number; readonly capacityB: number }

export function randomScene(rng: Rng, kind: SceneKind, a: CostLine, b: CostLine): Scene | null {
  const limit = crossoverNumber(a, b)
  const [from, to] = { A: [0.45, 0.84], B: [1.18, 1.6], eng: [0.62, 0.86], knappA: [0.962, 0.988], knappB: [1.012, 1.038] }[kind]
  const count = roundCount(limit * near(rng, from, to), kind.startsWith('knapp') ? 3 : 2)
  const share = count / limit
  if (share < from - 0.02 || share > to + 0.02 || (kind.startsWith('knapp') && Math.abs(share - 1) < 0.008)) return null
  const capacityA = roundCount(count * (kind === 'eng' ? near(rng, 0.6, 0.86) : near(rng, 1.12, 1.4)))
  const capacityB = roundCount(Math.max(limit * 1.2, count * 1.2, capacityA * 1.25) * near(rng, 1, 1.25))
  if (kind === 'eng' ? capacityA > 0.92 * count : capacityA < 1.04 * count) return null
  // Grenzstückzahl zwischen 10 % und 90 % der größeren Kapazität
  if (capacityB <= capacityA || limit > 0.9 * capacityB || limit < 0.1 * capacityB) return null
  return { count, capacityA, capacityB }
}

// ---------------------------------------------------------------- Verschlüsselt in Ids der Bilder

export const lineCode = (l: CostLine) => `${l.fixed}-${l.unit}-${l.capacity}`
export function decodeLine(code: string): CostLine | null {
  const m = /^(\d{1,7})-(\d{1,5})-(\d{1,7})$/.exec(code)
  return m ? { fixed: Number(m[1]), unit: Number(m[2]), capacity: Number(m[3]) } : null
}
export const machineCode = (m: Machine) => [m.price, m.years, m.other, m.labour, m.material, m.energy, m.capacity].join('-')
export function decodeMachine(code: string): Machine | null {
  if (!/^\d+(-\d+){6}$/.test(code)) return null
  const [price, years, other, labour, material, energy, capacity] = code.split('-').map(Number)
  return years > 0 && price > 0 ? { price, years, other, labour, material, energy, capacity } : null
}
