import { type Rational, ONE, ZERO, isZero, rat, ratAdd, ratDiv, ratEq, ratMul } from '../rational.ts'

// Exakter Wert eines Terms mit Logarithmen (M13 Schritt 5c-3a): Bruch aus zwei Polynomen in „Atomen“. Ein Atom ist der
// natürliche Logarithmus einer Primzahl („p2“) oder eines Buchstaben („Lx“); ln e = 1. Ein Logarithmus zu einer Basis b ist
// ln u / ln b, Produkte und Brüche von Logarithmen (falsche Antworten wie (ln x)³ oder ln x / ln y) sind Produkte und Brüche
// der Polynome. Zwei Werte sind gleich, wenn die Polynome über Kreuz gleich sind: Das ist sicher (gleiche Polynome, gleicher
// Wert). Umgekehrt sind die Logarithmen der Primzahlen über den Brüchen linear unabhängig (eindeutige Zerlegung) und die
// Buchstaben frei; die Tests rechnen zusätzlich mit Zahlen nach.

// Monom: Atome sortiert und mit „*“ verbunden, „“ ist die Zahl 1
export type Poly = ReadonlyMap<string, Rational>

const mulKey = (a: string, b: string): string => (a === '' ? b : b === '' ? a : [...a.split('*'), ...b.split('*')].sort().join('*'))

export function padd(a: Poly, b: Poly): Poly {
  const m = new Map(a)
  for (const [k, v] of b) {
    const s = ratAdd(m.get(k) ?? ZERO, v)
    if (isZero(s)) m.delete(k)
    else m.set(k, s)
  }
  return m
}

export const pscale = (a: Poly, c: Rational): Poly => (isZero(c) ? new Map() : new Map([...a].map(([k, v]) => [k, ratMul(v, c)])))

export function pmul(a: Poly, b: Poly): Poly {
  let m: Poly = new Map()
  for (const [k1, v1] of a) for (const [k2, v2] of b) m = padd(m, new Map([[mulKey(k1, k2), ratMul(v1, v2)]]))
  return m
}

export const pconst = (c: Rational): Poly => (isZero(c) ? new Map() : new Map([['', c]]))
export const patom = (atom: string): Poly => new Map([[atom, ONE]])

const pequal = (a: Poly, b: Poly): boolean =>
  a.size === b.size &&
  [...a].every(([k, v]) => {
    const w = b.get(k)
    return w !== undefined && ratEq(v, w)
  })

// --- Werte ---

export type LVal = { readonly num: Poly; readonly den: Poly }

export const lval = (num: Poly, den: Poly = pconst(ONE)): LVal => ({ num, den })
export const lvRat = (c: Rational): LVal => lval(pconst(c))

export function lvAdd(a: LVal, b: LVal): LVal {
  // gleicher Nenner (meist ln der Basis): nur die Zähler addieren, damit die Polynome klein bleiben
  if (pequal(a.den, b.den)) return lval(padd(a.num, b.num), a.den)
  return lval(padd(pmul(a.num, b.den), pmul(b.num, a.den)), pmul(a.den, b.den))
}

export const lvScale = (a: LVal, c: Rational): LVal => lval(pscale(a.num, c), a.den)
export const lvMul = (a: LVal, b: LVal): LVal => lval(pmul(a.num, b.num), pmul(a.den, b.den))

export function lvDiv(a: LVal, b: LVal): LVal | null {
  if (b.num.size === 0) return null
  return lval(pmul(a.num, b.den), pmul(a.den, b.num))
}

export function lvPow(a: LVal, n: number): LVal {
  let r = lvRat(ONE)
  for (let i = 0; i < n; i++) r = lvMul(r, a)
  return r
}

export const lvEquals = (a: LVal, b: LVal): boolean => pequal(pmul(a.num, b.den), pmul(b.num, a.den))

// Ist der Wert eine Zahl (ohne Logarithmen)? Dann diese Zahl
export function lvRational(a: LVal): Rational | null {
  if (a.num.size === 0) return ZERO
  const [k, v] = [...a.den][0]
  const c = ratDiv(a.num.get(k) ?? ZERO, v)
  if (isZero(c)) return null
  if (!pequal(a.num, pscale(a.den, c))) return null
  // Zähler und Nenner dürfen nur Zahlen sein: c · Nenner = Zähler heißt Wert c
  return c
}

// --- Zahlen ---

// Primzahlen mit Hochzahl einer ganzen Zahl > 0 (kleine Zahlen, Probedivision)
export function primeFactors(n: bigint): Map<bigint, bigint> {
  const m = new Map<bigint, bigint>()
  let rest = n < 0n ? -n : n
  for (let p = 2n; p * p <= rest; p++) {
    while (rest % p === 0n) {
      m.set(p, (m.get(p) ?? 0n) + 1n)
      rest /= p
    }
  }
  if (rest > 1n) m.set(rest, (m.get(rest) ?? 0n) + 1n)
  return m
}

// ln einer positiven Bruchzahl als Summe der ln ihrer Primzahlen
export function lnRational(r: Rational): Poly {
  if (r.n <= 0n) throw new Error('Logarithmus nur von positiven Zahlen')
  let p: Poly = new Map()
  for (const [q, e] of primeFactors(r.n)) p = padd(p, pscale(patom(`p${q}`), rat(e)))
  for (const [q, e] of primeFactors(r.d)) p = padd(p, pscale(patom(`p${q}`), rat(-e)))
  return p
}

export const letterAtom = (name: string): string => `L${name}`
