import { type Poly, lead, poly, polyAdd, polyDeg, polyMul, polyScale, polySub, polyValue } from '../analysis/signChart.ts'
import { type Rational, isZero, rat, ratDiv, ratNeg, ratSign, ratToNumber } from '../rational.ts'
import { type Analysis, type RationalFn, analyze, sideDeg, sidePoly } from './rationalFn.ts'

// Asymptoten und Randverhalten gebrochen-rationaler Funktionen (M13 Schritt 6b-1, Frage „Asymptoten und Randverhalten“), wie im
// Skript: Die Polynomdivision der gekürzten Form Z : N ergibt f = h + R/N mit Grad R < Grad N. Der Rest geht für x → ±∞ gegen 0,
// also nähert sich f dem Polynom h: Zählergrad < Nennergrad gibt y = 0, gleich gibt den Quotienten der Leitkoeffizienten, um 1
// größer eine schräge Gerade. Ob f von oben oder von unten kommt, sagt das Vorzeichen des Rests, getrennt für x → +∞ und x → −∞.
// Senkrechte Asymptoten liegen an den Polen (nicht an hebbaren Lücken). Größere Gradunterschiede kommen in der App nicht vor.

// null: Zählergrad kleiner (y = 0), waagrecht: gleich (y = a/b), schraeg: um 1 größer (y = px + s)
export type AsyKind = 'null' | 'waagrecht' | 'schraeg'
export const ASY_KINDS: readonly AsyKind[] = ['null', 'waagrecht', 'schraeg']

export type Asymptote = {
  readonly kind: AsyKind
  // gekürzte Form ausmultipliziert (ganze Zahlen)
  readonly num: Poly
  readonly den: Poly
  // f = h + rest / den; h ist die Asymptote (Brüche möglich), rest hat ganze Zahlen und einen kleineren Grad als den
  readonly h: Poly
  readonly rest: Poly
  // Vorzeichen des Rests für x → +∞ und x → −∞: 1 heißt f liegt über der Asymptote (Annäherung von oben)
  readonly right: 1 | -1
  readonly left: 1 | -1
}

const sign = (r: Rational): 1 | -1 => (ratSign(r) < 0 ? -1 : 1)
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
const monomialPoly = (c: Rational, k: number): Poly => poly(...Array.from({ length: k }, () => 0), c)

// Ein Schritt der Polynomdivision: term = Leitterm des Rests durch Leitterm des Nenners, product = term · Nenner, after = Rest danach
export type DivStep = { readonly before: Poly; readonly term: Poly; readonly product: Poly; readonly after: Poly }
// ok: richtig; sign: beim Abziehen die übrigen Glieder des Produkts addiert (Vorzeichenfehler); lead: nur den Leitterm des Nenners
// zurückmultipliziert
export type DivMode = 'ok' | 'sign' | 'lead'

export function polyDivide(a: Poly, b: Poly, mode: DivMode = 'ok'): { readonly q: Poly; readonly r: Poly; readonly steps: readonly DivStep[] } {
  const db = polyDeg(b)
  const lb = lead(b)
  const top = monomialPoly(lb, db)
  const low = polySub(b, top)
  let r = a
  let q: Poly = poly(0)
  const steps: DivStep[] = []
  while (r.length > 0 && polyDeg(r) >= db && steps.length < 12) {
    const term = monomialPoly(ratDiv(lead(r), lb), polyDeg(r) - db)
    const product = polyMul(term, b)
    const after = mode === 'ok' ? polySub(r, product) : mode === 'sign' ? polyAdd(polySub(r, polyMul(term, top)), polyMul(term, low)) : polySub(r, polyMul(term, top))
    steps.push({ before: r, term, product, after })
    q = polyAdd(q, term)
    r = after
  }
  return { q, r, steps }
}

export const isZeroPoly = (p: Poly): boolean => p.every((c) => isZero(c))

// Asymptote der Funktion (gekürzte Form); null bei einem Gradunterschied über 1 oder ohne Nenner
export function asymptoteOf(f: RationalFn, an: Analysis = analyze(f)): Asymptote | null {
  const red = an.reduced
  const n = sideDeg(red.num)
  const m = sideDeg(red.den)
  if (m === 0 || n > m + 1) return null
  // gemeinsame Zahl gekürzt und der Nenner mit positivem Leitkoeffizienten, wie die gekürzte Form im Schritt „Kürzen“ (sonst stünde der Rest
  // ungekürzt da; Befund der unabhängigen Prüfung)
  const g = gcd(Math.abs(red.num.c), Math.abs(red.den.c)) * Math.sign(red.den.c)
  const num = polyScale(sidePoly(red.num), rat(1, g))
  const den = polyScale(sidePoly(red.den), rat(1, g))
  const { q, r } = n < m ? { q: poly(0), r: num } : polyDivide(num, den)
  // Rest für große |x|: Leitterm des Rests durch Leitterm des Nenners, mal x hoch (Grad R − Grad N) < 0
  const lc = ratDiv(lead(r), lead(den))
  const d = polyDeg(den) - polyDeg(r)
  const right = sign(lc)
  const left = (d % 2 === 0 ? right : -right) as 1 | -1
  return { kind: n < m ? 'null' : n === m ? 'waagrecht' : 'schraeg', num, den, h: q, rest: r, right, left }
}

// ---------------------------------------------------------------- Schreibweise

const coefBody = (a: Rational, k: number): string => {
  const x = k === 0 ? '' : `x${k > 1 ? `^{${k}}` : ''}`
  if (a.d !== 1n) return `\\frac{${a.n}}{${a.d}}${x}`
  if (a.n === 1n && k > 0) return x
  return `${a.n}${x}`
}

// Polynom mit Brüchen als LaTeX, absteigend: „\frac{1}{2}x - \frac{3}{2}“
export function ratPolyLatex(p: Poly): string {
  const ks = p.map((_, k) => k).filter((k) => !isZero(p[k])).reverse()
  if (ks.length === 0) return '0'
  return ks
    .map((k, i) => {
      const c = p[k]
      const neg = ratSign(c) < 0
      const body = coefBody(neg ? ratNeg(c) : c, k)
      return i === 0 ? `${neg ? '-' : ''}${body}` : ` ${neg ? '-' : '+'} ${body}`
    })
    .join('')
}

// Ein Glied als LaTeX: „2x^{3}“, „-\frac{1}{2}x“
export const termLatex = (p: Poly): string => ratPolyLatex(p)
export const leadTermLatex = (p: Poly): string => termLatex(monomialPoly(lead(p), polyDeg(p)))

// h + R/N: „2x - 3 + \frac{3x - 2}{x^{2} - 1}“; ein Minus im Leitglied des Rests kommt vor den Bruch
export function splitLatex(h: Poly, rest: Poly, den: Poly): string {
  const neg = sign(lead(rest)) < 0
  const frac = `\\frac{${ratPolyLatex(neg ? polyScale(rest, rat(-1)) : rest)}}{${ratPolyLatex(den)}}`
  if (isZeroPoly(h)) return `${neg ? '-' : ''}${frac}`
  return `${ratPolyLatex(h)} ${neg ? '-' : '+'} ${frac}`
}

export const asymptoteLatex = (h: Poly): string => `y = ${ratPolyLatex(h)}`

// Für große |x|: „\frac{5}{x}“, „-\frac{1}{2x^{2}}“, „\frac{3}{2x}“ (Leitglied des Rests durch Leitglied des Nenners, gekürzt)
export function restLeadLatex(rest: Poly, den: Poly): { readonly quotient: string; readonly reduced: string } {
  const top = termLatex(monomialPoly(lead(rest), polyDeg(rest)))
  const bottom = termLatex(monomialPoly(lead(den), polyDeg(den)))
  const c = ratDiv(lead(rest), lead(den))
  const d = polyDeg(den) - polyDeg(rest)
  const neg = ratSign(c) < 0
  const a = neg ? ratNeg(c) : c
  const xp = `x${d > 1 ? `^{${d}}` : ''}`
  const reduced = `${neg ? '-' : ''}\\frac{${a.n}}{${a.d === 1n ? '' : a.d}${xp}}`
  return { quotient: `\\frac{${top}}{${bottom}}`, reduced }
}

// Wert des Polynoms h als Kommazahl (Bild)
export const polyNumbers = (p: Poly): number[] => p.map(ratToNumber)
export const hValue = (h: Poly, x: number): number => polyValue(h, x)
