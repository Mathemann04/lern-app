import { type Rational, ONE, parseDecimal, rat, ratDiv, ratMul, ratPowInt } from '../rational.ts'

// Größen und Einheiten der Physik (M10, docs/PLAN-M10.md „Technik“): Eine Einheit ist ein Produkt aus Bausteinen wie
// km, h oder U mit ganzen Hochzahlen (km/h = km¹·h⁻¹). Jeder Baustein kennt seinen Faktor zur SI-Einheit und seine
// Dimension (Hochzahlen der Basisgrößen). Faktoren sind exakt: Bruch mal π hoch k (eine Umdrehung sind 2π rad), damit
// die Engine Umrechnungen ohne Rundung prüft. Erst zum Anzeigen wird π durch einen sehr genauen Bruch ersetzt.

// Länge, Masse, Zeit, Stromstärke, Temperatur, Stoffmenge, Lichtstärke und (als eigene Größe) der Winkel. Im SI ist der
// Winkel keine Basisgröße (rad = 1); er steht hier eigens, damit Umdrehungen, Grad und rad nur untereinander umgerechnet
// werden.
export const DIMENSIONS = ['L', 'M', 'T', 'I', 'Θ', 'N', 'J', 'W'] as const
export type Dim = readonly number[]

// exakter Faktor r · π^pi
export type Factor = { readonly r: Rational; readonly pi: number }

export const factor = (r: Rational, pi = 0): Factor => ({ r, pi })
export const factorMul = (a: Factor, b: Factor): Factor => ({ r: ratMul(a.r, b.r), pi: a.pi + b.pi })
export const factorDiv = (a: Factor, b: Factor): Factor => ({ r: ratDiv(a.r, b.r), pi: a.pi - b.pi })
export function factorPow(a: Factor, k: number): Factor {
  const r = ratPowInt(a.r, BigInt(k))
  if (!r) throw new RangeError('Potenz zu groß')
  return { r, pi: a.pi * k }
}
export const factorEq = (a: Factor, b: Factor) => a.pi === b.pi && a.r.n * b.r.d === b.r.n * a.r.d

// π auf 35 Stellen: genau genug für jede Anzeige mit drei bis sechs gültigen Ziffern
export const PI = rat(314159265358979323846264338327950288n, 10n ** 35n)

// Wert eines Faktors als Bruch (π durch PI ersetzt)
export function factorValue(f: Factor): Rational {
  const p = ratPowInt(PI, BigInt(f.pi))
  if (!p) throw new RangeError('Potenz von π zu groß')
  return ratMul(f.r, p)
}

export type Atom = {
  readonly id: string
  // Zeichen für \mathrm{…}, z. B. „km“, „\mu s“, „U“
  readonly tex: string
  // Name im Satz, z. B. „Kilometer“
  readonly name: string
  // Faktor zur SI-Einheit gleicher Dimension
  readonly factor: Factor
  readonly dim: Dim
}

const dim = (L = 0, M = 0, T = 0, I = 0, Θ = 0, N = 0, J = 0, W = 0): Dim => [L, M, T, I, Θ, N, J, W]
const dec = (text: string): Rational => parseDecimal(text)!
const pow10 = (k: number): Rational => (k >= 0 ? rat(10n ** BigInt(k)) : rat(1n, 10n ** BigInt(-k)))

// Vorsätze (Vorlesung: 10^24 bis 10^-24; in Aufgaben die gebräuchlichen)
export type Prefix = { readonly id: string; readonly tex: string; readonly name: string; readonly exp: number }
export const PREFIXES: readonly Prefix[] = [
  { id: 'T', tex: 'T', name: 'Tera', exp: 12 },
  { id: 'G', tex: 'G', name: 'Giga', exp: 9 },
  { id: 'M', tex: 'M', name: 'Mega', exp: 6 },
  { id: 'k', tex: 'k', name: 'Kilo', exp: 3 },
  { id: 'h', tex: 'h', name: 'Hekto', exp: 2 },
  { id: 'd', tex: 'd', name: 'Dezi', exp: -1 },
  { id: 'c', tex: 'c', name: 'Zenti', exp: -2 },
  { id: 'm', tex: 'm', name: 'Milli', exp: -3 },
  { id: 'µ', tex: String.raw`\mu `, name: 'Mikro', exp: -6 },
  { id: 'n', tex: 'n', name: 'Nano', exp: -9 },
  { id: 'p', tex: 'p', name: 'Piko', exp: -12 },
]
export const prefixById = (id: string) => PREFIXES.find((p) => p.id === id)

// Grundbausteine ohne Vorsatz. Masse: Grundbaustein ist das Gramm (Vorsätze davor), SI-Einheit das Kilogramm.
const BASE_ATOMS: readonly Atom[] = [
  { id: 'm', tex: 'm', name: 'Meter', factor: factor(ONE), dim: dim(1) },
  { id: 'g', tex: 'g', name: 'Gramm', factor: factor(rat(1, 1000)), dim: dim(0, 1) },
  { id: 's', tex: 's', name: 'Sekunde', factor: factor(ONE), dim: dim(0, 0, 1) },
  { id: 'A', tex: 'A', name: 'Ampere', factor: factor(ONE), dim: dim(0, 0, 0, 1) },
  { id: 'K', tex: 'K', name: 'Kelvin', factor: factor(ONE), dim: dim(0, 0, 0, 0, 1) },
  { id: 'mol', tex: 'mol', name: 'Mol', factor: factor(ONE), dim: dim(0, 0, 0, 0, 0, 1) },
  { id: 'cd', tex: 'cd', name: 'Candela', factor: factor(ONE), dim: dim(0, 0, 0, 0, 0, 0, 1) },
  { id: 'rad', tex: 'rad', name: 'Radiant', factor: factor(ONE), dim: dim(0, 0, 0, 0, 0, 0, 0, 1) },
  { id: 'N', tex: 'N', name: 'Newton', factor: factor(ONE), dim: dim(1, 1, -2) },
  { id: 'J', tex: 'J', name: 'Joule', factor: factor(ONE), dim: dim(2, 1, -2) },
  { id: 'W', tex: 'W', name: 'Watt', factor: factor(ONE), dim: dim(2, 1, -3) },
  { id: 'Pa', tex: 'Pa', name: 'Pascal', factor: factor(ONE), dim: dim(-1, 1, -2) },
  { id: 'Hz', tex: 'Hz', name: 'Hertz', factor: factor(ONE), dim: dim(0, 0, -1) },
  { id: 'V', tex: 'V', name: 'Volt', factor: factor(ONE), dim: dim(2, 1, -3, -1) },
  { id: 'L', tex: 'L', name: 'Liter', factor: factor(rat(1, 1000)), dim: dim(3) },
]

// Bausteine ohne Vorsätze: Zeit, alte Einheiten, Masse, Winkel
const OTHER_ATOMS: readonly Atom[] = [
  { id: 'min', tex: 'min', name: 'Minute', factor: factor(rat(60)), dim: dim(0, 0, 1) },
  { id: 'h', tex: 'h', name: 'Stunde', factor: factor(rat(3600)), dim: dim(0, 0, 1) },
  { id: 'd', tex: 'd', name: 'Tag', factor: factor(rat(86400)), dim: dim(0, 0, 1) },
  { id: 't', tex: 't', name: 'Tonne', factor: factor(rat(1000)), dim: dim(0, 1) },
  { id: 'mi', tex: 'mi', name: 'Meile', factor: factor(dec('1609,344')), dim: dim(1) },
  { id: 'in', tex: 'in', name: 'Zoll', factor: factor(dec('0,0254')), dim: dim(1) },
  { id: 'ft', tex: 'ft', name: 'Fuß', factor: factor(dec('0,3048')), dim: dim(1) },
  { id: 'sm', tex: 'sm', name: 'Seemeile', factor: factor(rat(1852)), dim: dim(1) },
  { id: 'U', tex: 'U', name: 'Umdrehung', factor: factor(rat(2), 1), dim: dim(0, 0, 0, 0, 0, 0, 0, 1) },
  { id: 'bar', tex: 'bar', name: 'Bar', factor: factor(rat(100000)), dim: dim(-1, 1, -2) },
]

// Grundbausteine, vor die ein Vorsatz darf
const PREFIXABLE = new Set(['m', 'g', 's', 'A', 'N', 'J', 'W', 'Pa', 'Hz', 'V', 'L'])

const ATOMS = new Map<string, Atom>([...BASE_ATOMS, ...OTHER_ATOMS].map((a) => [a.id, a]))

// Baustein zu einer Id wie „km“, „µs“, „hL“ oder „mi“ (Vorsatz und Grundbaustein werden zerlegt)
export function atomOf(id: string): Atom {
  const known = ATOMS.get(id)
  if (known) return known
  for (const prefix of PREFIXES) {
    if (!id.startsWith(prefix.id)) continue
    const base = ATOMS.get(id.slice(prefix.id.length))
    if (!base || !PREFIXABLE.has(base.id)) continue
    const atom: Atom = {
      id,
      tex: prefix.tex + base.tex,
      name: prefix.name + base.name.toLowerCase(),
      factor: factorMul(factor(pow10(prefix.exp)), base.factor),
      dim: base.dim,
    }
    ATOMS.set(id, atom)
    return atom
  }
  throw new Error(`Unbekannte Einheit ${id}`)
}

// Vorsatz und Grundbaustein einer Id; ohne Vorsatz prefix = null
export function splitPrefix(id: string): { readonly prefix: Prefix | null; readonly base: string } {
  if (ATOMS.has(id) && (BASE_ATOMS.some((a) => a.id === id) || OTHER_ATOMS.some((a) => a.id === id))) return { prefix: null, base: id }
  for (const prefix of PREFIXES) if (id.startsWith(prefix.id) && PREFIXABLE.has(id.slice(prefix.id.length))) return { prefix, base: id.slice(prefix.id.length) }
  return { prefix: null, base: id }
}

// --- Einheiten als Produkte von Bausteinen ---

export type UnitTerm = { readonly atom: string; readonly exp: number }
export type Unit = readonly UnitTerm[]

// Kurzschreibweise zum Bauen: „km/h“, „m/s^2“, „kg*m^2/s^3“, „U/min“, „1/s“; Bausteine mit * verbunden
export function unit(text: string): Unit {
  const [num, den = ''] = text.split('/')
  const terms = (part: string, sign: number): UnitTerm[] =>
    part
      .split('*')
      .filter((t) => t !== '' && t !== '1')
      .map((t) => {
        const [atom, exp = '1'] = t.split('^')
        atomOf(atom)
        return { atom, exp: sign * Number(exp) }
      })
  return [...terms(num, 1), ...terms(den.replace(/^\(|\)$/g, ''), -1)]
}

export const unitMul = (a: Unit, b: Unit): Unit => normalizeUnit([...a, ...b])
export const unitInv = (a: Unit): Unit => a.map((t) => ({ atom: t.atom, exp: -t.exp }))
export const unitPow = (a: Unit, k: number): Unit => normalizeUnit(a.map((t) => ({ atom: t.atom, exp: t.exp * k })))

// gleiche Bausteine zusammenfassen, Hochzahl 0 weglassen; Reihenfolge des ersten Auftretens bleibt
export function normalizeUnit(u: Unit): Unit {
  const order: string[] = []
  const exps = new Map<string, number>()
  for (const t of u) {
    if (!exps.has(t.atom)) order.push(t.atom)
    exps.set(t.atom, (exps.get(t.atom) ?? 0) + t.exp)
  }
  return order.filter((a) => exps.get(a) !== 0).map((atom) => ({ atom, exp: exps.get(atom)! }))
}

export function dimOf(u: Unit): Dim {
  const result = dim()
  return result.map((_, i) => u.reduce((sum, t) => sum + atomOf(t.atom).dim[i] * t.exp, 0))
}

export const sameDim = (a: Unit, b: Unit) => dimOf(a).every((x, i) => x === dimOf(b)[i])

// Faktor zur SI-Einheit
export const siFactor = (u: Unit): Factor => u.reduce((f, t) => factorMul(f, factorPow(atomOf(t.atom).factor, t.exp)), factor(ONE))

// SI-Basiseinheiten (M10 Schritt 1a-2) in der Reihenfolge der Vorlesung: kg·m²/s³, m³/(kg·s²). Index in DIMENSIONS
const BASE_UNITS: readonly (readonly [string, number])[] = [
  ['kg', 1],
  ['m', 0],
  ['s', 2],
  ['A', 3],
  ['K', 4],
  ['mol', 5],
  ['cd', 6],
]

// Einheit aus SI-Basiseinheiten zu einer Dimension; der Winkel fällt weg (im SI ist rad eine Zahl: Bogen durch Radius)
export const baseUnitOfDim = (d: Dim): Unit => BASE_UNITS.filter(([, i]) => d[i] !== 0).map(([atom, i]) => ({ atom, exp: d[i] }))

// Einheit in SI-Basiseinheiten, z. B. J → kg·m²/s² (nur für Einheiten mit Faktor 1 gleich, sonst nur die Dimension)
export const baseUnit = (u: Unit): Unit => baseUnitOfDim(dimOf(u))

// Dimension ohne den Winkel (für Vergleiche in SI-Basiseinheiten: rad/s ist dasselbe wie 1/s)
export const dimWithoutAngle = (d: Dim): Dim => d.map((x, i) => (DIMENSIONS[i] === 'W' ? 0 : x))

// Umrechnungsfaktor: 1 from = convertFactor(from, to) to
export function convertFactor(from: Unit, to: Unit): Factor {
  if (!sameDim(from, to)) throw new Error('Einheiten passen nicht zueinander')
  return factorDiv(siFactor(from), siFactor(to))
}

// Wert in der anderen Einheit (π genähert)
export const convertValue = (value: Rational, from: Unit, to: Unit): Rational => ratMul(value, factorValue(convertFactor(from, to)))

// --- Schreibweise ---

// Einheit für \mathrm{…}: Zähler mit Malpunkt, Nenner nach „/“ (mehrere Bausteine in Klammern), ohne Zähler „1/s“
export function unitTex(u: Unit): string {
  const piece = (t: UnitTerm, exp: number) => `${atomOf(t.atom).tex.trim()}${exp === 1 ? '' : `^${exp < 0 || exp > 9 ? `{${exp}}` : exp}`}`
  const num = u.filter((t) => t.exp > 0).map((t) => piece(t, t.exp))
  const den = u.filter((t) => t.exp < 0).map((t) => piece(t, -t.exp))
  const top = num.length > 0 ? num.join('{\\cdot}') : '1'
  if (den.length === 0) return top
  return `${top}/${den.length > 1 ? `(${den.join('{\\cdot}')})` : den[0]}`
}

// Einheit als LaTeX, z. B. „\mathrm{km/h}“; leer ohne Einheit
export const unitLatex = (u: Unit): string => (u.length === 0 ? '' : String.raw`\mathrm{${unitTex(u)}}`)

// Einheit in Worten für Vorlesehilfen, z. B. „Kilometer pro Stunde“, „Meter pro Sekunde zum Quadrat“
export function unitWords(u: Unit): string {
  const power = (exp: number) => (exp === 2 ? ' zum Quadrat' : exp === 3 ? ' hoch drei' : exp === 1 ? '' : ` hoch ${exp}`)
  const word = (t: UnitTerm, exp: number) => `${atomOf(t.atom).name}${power(exp)}`
  const num = u.filter((t) => t.exp > 0).map((t) => word(t, t.exp))
  const den = u.filter((t) => t.exp < 0).map((t) => word(t, -t.exp))
  const top = num.length > 0 ? num.join(' mal ') : 'eins'
  return den.length === 0 ? top : `${top} pro ${den.join(' mal ')}`
}
