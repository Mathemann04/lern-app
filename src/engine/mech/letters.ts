import { type Rational, ONE, ZERO, isInteger, isZero, rat, ratAbs, ratAdd, ratEq, ratMul, ratSign, ratToNumber } from '../rational.ts'

// Rechnen mit Buchstaben (M11 Schritt 1b-2c, Stufe 5 der Lagerkräfte): Lasten sind Vielfache von F (Kraft), G (Gewicht),
// q_0 (Streckenlast, Kraft je Länge) und M_0 (Einzelmoment), Längen Vielfache von a oder Bruchteile von l. Alle Lagerkräfte
// hängen linear von den Lasten ab; ein Ergebnis ist darum eine Summe von Gliedern „Zahl · Buchstabe · Länge hoch k“, z. B.
// F_B = 3/4 F + 1/2 q_0 a − M_0/(4a). Die Zahlen sind genau (rational.ts). Die Hochzahl der Länge sagt die Einheit: In einer
// Kraft steht F ohne Länge, q_0 mit a, M_0 geteilt durch a; in einem Moment alles mit einem a mehr (Einheitenprobe).

export type Letter = 'F' | 'G' | 'q' | 'M'
export const LETTERS: readonly Letter[] = ['F', 'G', 'q', 'M']
export type LenUnit = 'a' | 'l'

// Name des Buchstabens als LaTeX (und als Name der Größe in der Eingabe)
export const LETTER_TEX: Readonly<Record<Letter, string>> = { F: 'F', G: 'G', q: 'q_0', M: 'M_0' }

// Hochzahl der Länge in einer Kraft: F und G ohne, q_0 mal Länge, M_0 durch Länge
export const FORCE_POW: Readonly<Record<Letter, number>> = { F: 0, G: 0, q: 1, M: -1 }

export type Mono = { readonly letter: Letter; readonly coef: Rational; readonly pow: number }
// Summe von Gliedern, sortiert (Buchstabe, dann Hochzahl), gleiche zusammengefasst, keine Null
export type Poly = readonly Mono[]

export type Dim = 'force' | 'moment'

const order = (m: Mono) => LETTERS.indexOf(m.letter) * 10 + (m.pow + 5)

export function poly(monos: readonly Mono[]): Poly {
  const sums = new Map<string, Mono>()
  for (const m of monos) {
    const key = `${m.letter}|${m.pow}`
    const had = sums.get(key)
    sums.set(key, had ? { ...had, coef: ratAdd(had.coef, m.coef) } : m)
  }
  return [...sums.values()].filter((m) => !isZero(m.coef)).sort((a, b) => order(a) - order(b))
}

export const ZERO_POLY: Poly = []
export const pAdd = (...ps: readonly Poly[]): Poly => poly(ps.flat())
export const pScale = (p: Poly, k: Rational): Poly => poly(p.map((m) => ({ ...m, coef: ratMul(m.coef, k) })))
export const pNeg = (p: Poly): Poly => pScale(p, rat(-1))
export const pSub = (a: Poly, b: Poly): Poly => pAdd(a, pNeg(b))
// mal Länge hoch k (k = 1: aus einer Kraft wird ein Moment)
export const pShift = (p: Poly, k: number): Poly => p.map((m) => ({ ...m, pow: m.pow + k }))
export const pIsZero = (p: Poly) => p.length === 0
export const pEq = (a: Poly, b: Poly) => a.length === b.length && a.every((m, i) => m.letter === b[i].letter && m.pow === b[i].pow && ratEq(m.coef, b[i].coef))
export const pLetters = (p: Poly): Letter[] => [...new Set(p.map((m) => m.letter))]
// Faktor eines Buchstabens in einer Kraft bzw. einem Moment (Glied mit der passenden Hochzahl)
export const pCoef = (p: Poly, letter: Letter, dim: Dim = 'force'): Rational => p.find((m) => m.letter === letter && m.pow === FORCE_POW[letter] + (dim === 'moment' ? 1 : 0))?.coef ?? ZERO
// ohne die Glieder eines Buchstabens
export const pWithout = (p: Poly, letter: Letter): Poly => p.filter((m) => m.letter !== letter)

// k-mal ein Buchstabe als Kraft bzw. Moment, z. B. force('F', 2) = 2F, force('q', 3) = 3 q_0 a, moment('M', 1) = M_0
export const force = (letter: Letter, k: Rational | number): Poly => poly([{ letter, coef: typeof k === 'number' ? rat(k) : k, pow: FORCE_POW[letter] }])
export const moment = (letter: Letter, k: Rational | number): Poly => pShift(force(letter, k), 1)

// Einheit eines Terms: Kraft, Moment oder unpassend (null; die Einheitenprobe schlägt an)
export function pDim(p: Poly): Dim | null {
  if (p.length === 0) return 'force'
  const shifts = new Set(p.map((m) => m.pow - FORCE_POW[m.letter]))
  if (shifts.size !== 1) return null
  const s = [...shifts][0]
  return s === 0 ? 'force' : s === 1 ? 'moment' : null
}

// ---------------------------------------------------------------- Werte

export type LetterEnv = { readonly F: number; readonly G: number; readonly q: number; readonly M: number; readonly L: number }

export const pValue = (p: Poly, env: LetterEnv): number => p.reduce((acc, m) => acc + ratToNumber(m.coef) * env[m.letter] * env.L ** m.pow, 0)

// ---------------------------------------------------------------- LaTeX

// Bruch klein (\tfrac) oder groß (\frac)
const fr = (small: boolean) => (small ? '\\tfrac' : '\\frac')

// Faktor vor einem Buchstaben: 1 → '', 2 → '2', 3/4 → \frac{3}{4}
function coefTex(c: Rational, small: boolean): string {
  if (ratEq(c, ONE)) return ''
  if (isInteger(c)) return `${c.n}`
  return `${fr(small)}{${c.n}}{${c.d}}`
}

const lenPow = (unit: LenUnit, k: number) => (k === 1 ? unit : `${unit}^${k}`)

// ein Glied ohne Vorzeichen: 3/4 F, 2 q_0 a, M_0/(4a), q_0 a^2, Fa
function monoTex(m: Mono, unit: LenUnit, small: boolean): string {
  const c = ratAbs(m.coef)
  const sym = LETTER_TEX[m.letter]
  if (m.pow < 0) {
    const top = c.n === 1n ? sym : `${c.n}${sym}`
    const bottom = `${c.d === 1n ? '' : c.d}${lenPow(unit, -m.pow)}`
    return `${fr(small)}{${top}}{${bottom}}`
  }
  // nach q_0 und M_0 ein kleiner Abstand vor der Länge (sonst klebt die 0 an der Länge)
  const len = m.pow === 0 ? '' : m.letter === 'q' || m.letter === 'M' ? `\\,${lenPow(unit, m.pow)}` : lenPow(unit, m.pow)
  return `${coefTex(c, small)}${sym}${len}`
}

// Summe als LaTeX: „\frac{3}{4}F + \frac{1}{2}q_0\,a - \frac{M_0}{4a}“, null als „0“; small: \tfrac (in Gleichungen)
export function pTex(p: Poly, unit: LenUnit, small = false): string {
  if (p.length === 0) return '0'
  return p
    .map((m, i) => {
      const body = monoTex(m, unit, small)
      const neg = ratSign(m.coef) < 0
      return i === 0 ? (neg ? `-${body}` : body) : neg ? ` - ${body}` : ` + ${body}`
    })
    .join('')
}

// als Faktor in einem Produkt oder hinter einem Plus: Summen und Negatives in Klammern
export function pFactorTex(p: Poly, unit: LenUnit, small = true): string {
  const tex = pTex(p, unit, small)
  return p.length > 1 || (p.length === 1 && ratSign(p[0].coef) < 0) ? `\\left(${tex}\\right)` : tex
}

// Länge als Vielfaches von a bzw. Bruchteil von l: a, 2a, \tfrac{3a}{2}, \tfrac{l}{4}
export function lenTex(k: Rational, unit: LenUnit): string {
  const a = ratAbs(k)
  const sign = ratSign(k) < 0 ? '-' : ''
  if (isInteger(a)) return `${sign}${a.n === 1n ? '' : a.n}${unit}`
  return `${sign}\\tfrac{${a.n === 1n ? '' : a.n}${unit}}{${a.d}}`
}

// Bruch als Faktor (Steigungsdreieck): \tfrac{4}{5}
export const fracTex = (k: Rational) => (isInteger(k) ? `${k.n}` : `\\tfrac{${k.n}}{${k.d}}`)

// Länge als Text im Bild (Maßkette): a, 2a, 3a/2, l/4
export function lenText(k: Rational, unit: LenUnit): string {
  const a = ratAbs(k)
  if (isInteger(a)) return `${a.n === 1n ? '' : a.n}${unit}`
  return `${a.n === 1n ? '' : a.n}${unit}/${a.d}`
}

export { ONE, ZERO }
