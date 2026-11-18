import { toLatex } from '../expr/print.ts'
import { type Expr, add, mul, num, variable } from '../expr/types.ts'
import { type Rational, ZERO, isInteger, isOne, isZero, rat, ratAdd, ratEq, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'

// Hochzahl einer Potenz (M13 Schritt 5c-2a, Potenzgesetze): ein Bruch plus ein Vielfaches des Buchstaben n, also c + k·n,
// z. B. 3, −2, n + 1, 2n − 3. Gerechnet wird exakt; n steht für eine natürliche Zahl, die Basen mit n in der Hochzahl sind
// immer positiv (Buchstaben stehen für positive Zahlen, Zahlen sind positiv), so gelten alle Gesetze für jedes n.

export type Exp = { readonly c: Rational; readonly k: Rational }

export const EXP_LETTER = 'n'

export const ex = (c: number | Rational, k: number | Rational = 0): Exp => ({
  c: typeof c === 'number' ? rat(c) : c,
  k: typeof k === 'number' ? rat(k) : k,
})

export const ONE_EXP = ex(1)
export const ZERO_EXP = ex(0)

export const expAdd = (a: Exp, b: Exp): Exp => ({ c: ratAdd(a.c, b.c), k: ratAdd(a.k, b.k) })
export const expSub = (a: Exp, b: Exp): Exp => ({ c: ratSub(a.c, b.c), k: ratSub(a.k, b.k) })
export const expNeg = (a: Exp): Exp => ({ c: ratNeg(a.c), k: ratNeg(a.k) })
export const expScale = (a: Exp, r: Rational): Exp => ({ c: ratMul(a.c, r), k: ratMul(a.k, r) })
export const expSum = (list: readonly Exp[]): Exp => list.reduce(expAdd, ZERO_EXP)

export const isConstExp = (a: Exp) => isZero(a.k)
export const isZeroExp = (a: Exp) => isZero(a.c) && isZero(a.k)
export const isOneExp = (a: Exp) => isOne(a.c) && isZero(a.k)
export const expEq = (a: Exp, b: Exp) => ratEq(a.c, b.c) && ratEq(a.k, b.k)
export const isIntExp = (a: Exp) => isInteger(a.c) && isInteger(a.k)

// Produkt zweier Hochzahlen; null, wenn beide n enthalten (n² kommt nicht vor)
export function expMul(a: Exp, b: Exp): Exp | null {
  if (isConstExp(a)) return expScale(b, a.c)
  if (isConstExp(b)) return expScale(a, b.c)
  return null
}

// Quotient zweier Hochzahlen (für den typischen Fehler „geteilt statt subtrahiert“); null, wenn es keine Hochzahl dieser Form ist
export function expDiv(a: Exp, b: Exp): Exp | null {
  if (!isConstExp(b) || isZero(b.c)) return null
  const r = rat(b.c.d, b.c.n)
  return expScale(a, r)
}

// Steht die Potenz mit dieser Hochzahl im Ergebnis im Nenner? Ja, wenn die Hochzahl für jede natürliche Zahl n ≥ 1 negativ ist
// (−2, −n, −2n − 1, 3 − 4n): k ≤ 0 und schon für n = 1 negativ. Hochzahlen wie 1 − n oder 2 − n bleiben oben stehen.
export const isNegativeExp = (a: Exp) => ratSign(a.k) <= 0 && ratSign(ratAdd(a.c, a.k)) < 0

// Wert für eine Zahl n
export const expValue = (a: Exp, n: number) => ratToNumber(a.c) + ratToNumber(a.k) * n

const ratLatex = (r: Rational) => toLatex(num(r))

// LaTeX der Hochzahl: n zuerst, „2n - 3“, „-n“, „n + 1“, „-2“
export function expLatex(a: Exp): string {
  if (isZero(a.k)) return ratLatex(a.c)
  const kAbs = ratSign(a.k) < 0 ? ratNeg(a.k) : a.k
  const nPart = `${isOne(kAbs) ? '' : ratLatex(kAbs)}${EXP_LETTER}`
  // 1 − n statt −n + 1
  if (ratSign(a.k) < 0 && ratSign(a.c) > 0) return `${ratLatex(a.c)} - ${nPart}`
  const lead = `${ratSign(a.k) < 0 ? '-' : ''}${nPart}`
  if (isZero(a.c)) return lead
  return `${lead} ${ratSign(a.c) < 0 ? '-' : '+'} ${ratLatex(ratSign(a.c) < 0 ? ratNeg(a.c) : a.c)}`
}

// Hochzahl als Term (für die Gegenprobe mit expr/evaluate.ts)
export function expExpr(a: Exp): Expr {
  if (isZero(a.k)) return num(a.c)
  const nTerm = isOne(a.k) ? variable(EXP_LETTER) : mul(num(a.k), variable(EXP_LETTER))
  return isZero(a.c) ? nTerm : add(nTerm, num(a.c))
}

export const expIsNegConst = (a: Exp) => isConstExp(a) && ratSign(a.c) < 0
export const expAbs = (a: Exp): Exp => (isConstExp(a) && ratSign(a.c) < 0 ? expNeg(a) : a)
export const hasN = (a: Exp) => !isZero(a.k)
export const expConst = (a: Exp): Rational => (isConstExp(a) ? a.c : ZERO)
