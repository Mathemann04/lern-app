import { formatLatex } from '../quantity/numberDe.ts'
import { type Rational, ONE, rat, ratMul, ratToNumber } from '../rational.ts'
import { type Factor, type Unit, atomOf, factor, factorDiv, factorMul, factorPow, factorValue, normalizeUnit, unitWords } from './units.ts'

// Umrechnungskette (Bild „Einheiten kürzen“, docs/PLAN-M10.md): Startwert mal Faktoren mit dem Wert 1, z. B.
// 72 km/h · (1000 m / 1 km) · (1 h / 3600 s). Jeder Faktor ist eine Gleichheit zweier Größen („1 km = 1000 m“), so
// gedreht, dass sich die alte Einheit wegkürzt; steht sie in der Potenz (cm², min²), steht auch der Faktor in der Potenz.
// Die Engine baut die Kette aus der Aufgabe, das Bild zeichnet ui/phys/UnitChain.tsx.

const T = String.raw

// Eine Seite einer Gleichheit: Zahl (exakt, auch mit π) mit ihrer Schreibweise und ein Baustein mit Hochzahl (1 m³)
export type Side = { readonly value: Factor; readonly tex: string; readonly atom: string; readonly exp: number }

// Gleichheit „a = b“, z. B. 1 km = 1000 m oder 1 m³ = 1000 L
export type Equality = { readonly a: Side; readonly b: Side }

// Zahl einer Seite: ganze Zahlen bis 10 000 und kurze Dezimalzahlen ausgeschrieben, sonst Zehnerpotenz
export function sideTex(r: Rational): string {
  const plain = formatLatex(r, { significant: 10, scientific: false })
  if (r.n > 0n && (r.d === 1n ? r.n <= 10000n : plain.length <= 9)) return plain
  return formatLatex(r, { significant: 10, scientific: true })
}

// Gleichheit „1 a = Zahl b“ aus zwei Bausteinen gleicher Art (1 km = 1000 m, 1 h = 3600 s, 1 mi = 1,609344 km,
// 1 U = 2π rad), wahlweise mit Hochzahlen (1 m³ = 1000 L)
export function equality(a: string, b: string, aExp = 1, bExp = 1): Equality {
  const ratio = factorDiv(factorPow(atomOf(a).factor, aExp), factorPow(atomOf(b).factor, bExp))
  const tex = ratio.pi === 0 ? sideTex(ratio.r) : ratio.pi === 1 && ratio.r.d === 1n ? T`${ratio.r.n === 1n ? '' : String(ratio.r.n)}\pi` : null
  if (tex === null) throw new Error(`Gleichheit ${a} = ${b} lässt sich nicht schreiben`)
  return { a: { value: factor(ONE), tex: '1', atom: a, exp: aExp }, b: { value: ratio, tex, atom: b, exp: bExp } }
}

// Zehnerpotenz als Formel: „10^{-6}“
export const pow10Tex = (k: number) => T`10^{${k}}`

// Gleichheit mit einer Zehnerpotenz: 1 µs = 10⁻⁶ s, 1 GW = 10⁹ W (Vorsätze); a: der Baustein mit Vorsatz, b der ohne.
// exp: andere Hochzahl (typischer Fehler)
export function prefixEquality(a: string, b: string, exp?: number): Equality {
  const k = exp ?? Math.round(Math.log10(ratToNumber(factorDiv(atomOf(a).factor, atomOf(b).factor).r)))
  return { a: { value: factor(ONE), tex: '1', atom: a, exp: 1 }, b: { value: factor(k >= 0 ? rat(10n ** BigInt(k)) : rat(1n, 10n ** BigInt(-k))), tex: pow10Tex(k), atom: b, exp: 1 } }
}

// Ein Faktor der Kette: Zähler und Nenner, Hochzahl der ganzen Klammer
export type ChainFactor = {
  readonly num: Side
  readonly den: Side
  readonly power: number
}

export type ChainLink = ChainFactor & {
  // Faktor als Lücke („?“), bis er gewählt ist
  readonly gap: boolean
}

export type UnitChain = {
  // Startwert und seine Einheit
  readonly value: string
  readonly unit: Unit
  readonly links: readonly ChainLink[]
  // Bausteine, die sich wegkürzen (Ids)
  readonly cancelled: readonly string[]
  // nach dem Kürzen, z. B. „= \frac{72 \cdot 1000\,\mathrm{m}}{3600\,\mathrm{s}} = 20\,\mathrm{m/s}“
  readonly resultTex: string
  // das Ganze in Worten (Vorlesehilfen)
  readonly words: string
  // schon gekürzt (in späteren Schritten derselben Aufgabe)
  readonly done: boolean
}

// Faktor, der den Baustein from aus einer Einheit wegkürzt: Steht from mit Hochzahl e in der Einheit, kommt die
// Gleichheit so gedreht dazu, dass from auf der anderen Seite steht, in der Potenz e geteilt durch die Hochzahl der Seite
export function cancelling(eq: Equality, from: string, unitNow: Unit): ChainFactor {
  const term = unitNow.find((t) => t.atom === from)
  if (!term) throw new Error(`${from} kommt in der Einheit nicht vor`)
  const [fromSide, toSide] = eq.a.atom === from ? [eq.a, eq.b] : [eq.b, eq.a]
  const power = Math.abs(term.exp) / fromSide.exp
  if (!Number.isInteger(power)) throw new Error(`${from} lässt sich nicht ganz wegkürzen`)
  return term.exp > 0 ? { num: toSide, den: fromSide, power } : { num: fromSide, den: toSide, power }
}

// Wert und Einheit eines Faktors (Zähler durch Nenner, in der Potenz)
export const linkFactor = (f: ChainFactor): Factor => factorPow(factorDiv(f.num.value, f.den.value), f.power)
export const linkUnit = (f: ChainFactor): Unit =>
  normalizeUnit([
    { atom: f.num.atom, exp: f.num.exp * f.power },
    { atom: f.den.atom, exp: -f.den.exp * f.power },
  ])

// Faktor gedreht (typischer Fehler)
export const flipped = (f: ChainFactor): ChainFactor => ({ num: f.den, den: f.num, power: f.power })

export type ChainStep = { readonly eq: Equality; readonly from: string }

// Kette aus Startwert, Einheit und Gleichheiten mit dem jeweils wegzukürzenden Baustein; gaps: Nummern der Faktoren,
// die als Lücke beginnen. Liefert die Kette, die Einheit am Ende und den genauen Faktor (Startwert eingerechnet).
export function buildChain(value: Rational, start: Unit, steps: readonly ChainStep[], gaps: readonly number[] = []) {
  let unitNow = start
  let total: Factor = factor(value)
  const links: ChainLink[] = []
  for (const [i, { eq, from }] of steps.entries()) {
    const f = cancelling(eq, from, unitNow)
    links.push({ ...f, gap: gaps.includes(i) })
    unitNow = normalizeUnit([...unitNow, ...linkUnit(f)])
    total = factorMul(total, linkFactor(f))
  }
  const atoms = [...new Set([...start.map((t) => t.atom), ...links.flatMap((l) => [l.num.atom, l.den.atom])])]
  const valueTex = formatLatex(value, { significant: 10, scientific: false })
  const chain: UnitChain = {
    value: valueTex,
    unit: start,
    links,
    cancelled: atoms.filter((a) => !unitNow.some((t) => t.atom === a)),
    resultTex: '',
    words: chainWords(valueTex, start, links),
    done: false,
  }
  return { chain, unit: unitNow, total }
}

// Wert einer Kette ohne Rundung (π genähert)
export const chainValue = (value: Rational, links: readonly ChainFactor[]): Rational =>
  ratMul(value, factorValue(links.reduce<Factor>((f, l) => factorMul(f, linkFactor(l)), factor(ONE))))

function chainWords(value: string, start: Unit, links: readonly ChainLink[]): string {
  const number = (tex: string) =>
    tex
      .replace(/\{,\}/g, ',')
      .replace(/\\cdot 10\^\{(-?\d+)\}/, ' mal 10 hoch $1')
      .replace(/^10\^\{(-?\d+)\}$/, '10 hoch $1')
      .replace(/\\pi/, ' Pi')
  const side = (s: Side) => `${number(s.tex)} ${atomOf(s.atom).name}${s.exp === 2 ? ' zum Quadrat' : s.exp === 3 ? ' hoch drei' : ''}`
  const power = (p: number) => (p === 2 ? ', alles zum Quadrat' : p === 3 ? ', alles hoch drei' : '')
  const parts = links.map((l) => (l.gap ? 'Lücke' : `${side(l.num)} durch ${side(l.den)}${power(l.power)}`))
  return [`${number(value)} ${unitWords(start)}`, ...parts].join(' mal ')
}

// Seite als Formel: „1000\,\mathrm{m}“, „1\,\mathrm{m^3}“
export const sideLatex = (s: Side) => T`${s.tex}\,\mathrm{${atomOf(s.atom).tex.trim()}${s.exp === 1 ? '' : `^${s.exp}`}}`

// Faktor als Bruch, z. B. „\frac{1000\,\mathrm{m}}{1\,\mathrm{km}}“, in der Potenz mit Klammern
export function linkTex(f: ChainFactor): string {
  const frac = T`\frac{${sideLatex(f.num)}}{${sideLatex(f.den)}}`
  return f.power === 1 ? frac : T`\left(${frac}\right)^{${f.power}}`
}

// Gleichheit als Formel: „1\,\mathrm{km} = 1000\,\mathrm{m}“
export const equalityTex = (eq: Equality) => T`${sideLatex(eq.a)} = ${sideLatex(eq.b)}`
