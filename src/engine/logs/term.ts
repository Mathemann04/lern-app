import { type Expr, E, add, dec, div, ln, log, mul, neg, num, pow, root, variable } from '../expr/types.ts'
import { type Rational, ONE, ZERO, isInteger, isOne, isZero, rat, ratAbs, ratAdd, ratEq, ratMul, ratNeg, ratPowInt, ratSign, toDecimalString } from '../rational.ts'
import { type LVal, type Poly, letterAtom, lnRational, lvAdd, lvDiv, lvMul, lvPow, lvRat, lvRational, lvScale, lval, patom, pconst } from './value.ts'

// Terme der Logarithmengesetze (M13 Schritt 5c-3a) in zwei Ebenen: Argumente (Potenzen, Wurzeln, Produkte, Brüche, Zahlen,
// e und Potenzen mit einem Logarithmus in der Hochzahl wie e^{2 ln x}) und Logarithmen (Logarithmus, Zahl, Summe mit Faktoren;
// für falsche Antworten auch Produkt, Potenz und Bruch von Logarithmen). Alle Buchstaben stehen für positive Zahlen.

// Basis eines Logarithmus: e (ln), 10 (lg) oder eine andere ganze Zahl
export type LogBase = number | 'e'

export type A =
  | { readonly k: 'num'; readonly v: Rational; readonly dec?: boolean }
  | { readonly k: 'e' }
  | { readonly k: 'var'; readonly name: string }
  | { readonly k: 'pow'; readonly base: A; readonly exp: Rational }
  | { readonly k: 'root'; readonly n: number; readonly arg: A }
  | { readonly k: 'prod'; readonly fs: readonly A[] }
  | { readonly k: 'frac'; readonly num: A; readonly den: A }
  // Potenz mit einem Logarithmus in der Hochzahl: e^{2 ln x - ln y}, 10^{\lg 3}
  | { readonly k: 'bpow'; readonly base: LogBase; readonly exp: L }
  // nur in falschen Antworten: ln(x² + y)
  | { readonly k: 'asum'; readonly terms: readonly { readonly sign: 1 | -1; readonly a: A }[] }

export type LTerm = { readonly c: Rational; readonly l: L }

export type L =
  | { readonly k: 'log'; readonly base: LogBase; readonly arg: A }
  // dec: als Kommazahl geschrieben (Näherungswert beim Abschätzen, M13 Schritt 5c-3b)
  | { readonly k: 'rat'; readonly v: Rational; readonly dec?: boolean }
  // Summe mit Faktoren; eine Zahl ist ein Glied mit l = 1, eine Summe als Glied steht in Klammern
  | { readonly k: 'sum'; readonly terms: readonly LTerm[] }
  // Produkt (seit 5c-3b auch in Aufgaben: \log_{2} 9 \cdot \log_{3} 8), sonst nur in falschen Antworten
  | { readonly k: 'lmul'; readonly fs: readonly L[] }
  | { readonly k: 'lpow'; readonly l: L; readonly n: number }
  | { readonly k: 'lroot'; readonly l: L; readonly n: number }
  // Bruch (seit 5c-3b nach dem Basiswechsel auch in Rechenwegen: \frac{\ln 9}{\ln 2})
  | { readonly k: 'lfrac'; readonly num: L; readonly den: L }

export type T = A | L

const L_KINDS = new Set(['log', 'rat', 'sum', 'lmul', 'lpow', 'lroot', 'lfrac'])
export const isL = (t: T): t is L => L_KINDS.has(t.k)

// --- Bausteine ---

export const anum = (v: Rational | number, decimal = false): A => ({ k: 'num', v: typeof v === 'number' ? rat(v) : v, ...(decimal ? { dec: true } : {}) })
export const AE: A = { k: 'e' }
export const avar = (name: string): A => ({ k: 'var', name })
export const apow = (base: A, exp: Rational | number): A => ({ k: 'pow', base, exp: typeof exp === 'number' ? rat(exp) : exp })
export const aroot = (n: number, arg: A): A => ({ k: 'root', n, arg })
export const aprod = (fs: readonly A[]): A => (fs.length === 1 ? fs[0] : { k: 'prod', fs })
export const afrac = (top: A, bottom: A): A => ({ k: 'frac', num: top, den: bottom })
export const abpow = (base: LogBase, exp: L): A => ({ k: 'bpow', base, exp })
// Summe (nur falsche Antworten); aus ganzen Zahlen gleich ausgerechnet, wie man es hinschreiben würde: log₆(4 + 9) = log₆ 13
export function asumOf(terms: readonly { readonly sign: 1 | -1; readonly a: A }[]): A {
  if (terms.every((t) => t.a.k === 'num' && isInteger(t.a.v))) {
    const v = terms.reduce((s, t) => ratAdd(s, ratMul(rat(t.sign), (t.a as { v: Rational }).v)), ZERO)
    if (v.n > 0n) return anum(v)
  }
  return { k: 'asum', terms }
}

export const LONE: L = { k: 'rat', v: ONE }
export const llog = (base: LogBase, arg: A): L => ({ k: 'log', base, arg })
export const lrat = (v: Rational | number, decimal = false): L => ({ k: 'rat', v: typeof v === 'number' ? rat(v) : v, ...(decimal ? { dec: true } : {}) })
export const lsum = (terms: readonly LTerm[]): L => ({ k: 'sum', terms })
export const term = (c: Rational | number, l: L): LTerm => ({ c: typeof c === 'number' ? rat(c) : c, l })

// Glieder einer Summe (ein einzelner Logarithmus ist eine Summe mit einem Glied)
export function termsOf(l: L): readonly LTerm[] {
  if (l.k === 'sum') return l.terms
  if (l.k === 'rat') return isZero(l.v) ? [] : [term(l.v, LONE)]
  return [term(ONE, l)]
}

// Summe aus Gliedern, einfach geschrieben: ein Glied mit Faktor 1 ohne Summe, eine Zahl allein als Zahl
export function fromTerms(terms: readonly LTerm[]): L {
  const kept = terms.filter((t) => !isZero(t.c))
  if (kept.length === 0) return lrat(0)
  if (kept.length === 1) {
    const [t] = kept
    if (t.l.k === 'rat') return lrat(ratMul(t.c, t.l.v))
    if (isOne(t.c) && t.l.k !== 'sum') return t.l
  }
  return lsum(kept)
}

export const isConst = (t: LTerm): boolean => t.l.k === 'rat'

// --- LaTeX ---

export function ratLatex(r: Rational): string {
  const sign = r.n < 0n ? '-' : ''
  const n = r.n < 0n ? -r.n : r.n
  return r.d === 1n ? `${sign}${n}` : `${sign}\\frac{${n}}{${r.d}}`
}

function numLatex(a: { readonly v: Rational; readonly dec?: boolean }): string {
  if (a.dec) {
    const text = toDecimalString(a.v)
    if (text) return text.replace(',', '{,}')
  }
  return ratLatex(a.v)
}

// Braucht das Argument einer Potenz Klammern?
const needsParen = (a: A): boolean => a.k === 'prod' || a.k === 'frac' || a.k === 'root' || a.k === 'pow' || a.k === 'asum' || a.k === 'bpow' || (a.k === 'num' && (!isInteger(a.v) || a.v.n < 0n || a.dec === true))

export function aLatex(a: A): string {
  switch (a.k) {
    case 'num':
      return numLatex(a)
    case 'e':
      return 'e'
    case 'var':
      return a.name
    case 'pow': {
      const base = aLatex(a.base)
      return `${needsParen(a.base) ? `\\left(${base}\\right)` : base}^{${ratLatex(a.exp)}}`
    }
    case 'root':
      return a.n === 2 ? `\\sqrt{${aLatex(a.arg)}}` : `\\sqrt[${a.n}]{${aLatex(a.arg)}}`
    case 'prod': {
      let out = ''
      a.fs.forEach((f, i) => {
        const s = f.k === 'asum' ? `\\left(${aLatex(f)}\\right)` : aLatex(f)
        // Malpunkt vor Ziffern, zwischen zwei Brüchen und neben Potenzen mit Logarithmus in der Hochzahl
        const prev = i > 0 ? a.fs[i - 1] : null
        const dot = prev !== null && (/^[0-9]/.test(s) || (f.k === 'frac' && prev.k === 'frac') || f.k === 'bpow' || prev.k === 'bpow')
        out += i === 0 ? s : dot ? ` \\cdot ${s}` : ` ${s}`
      })
      return out
    }
    case 'frac':
      return `\\frac{${aLatex(a.num)}}{${aLatex(a.den)}}`
    case 'bpow':
      return `${a.base === 'e' ? 'e' : a.base}^{${lLatex(a.exp)}}`
    case 'asum':
      return a.terms.map((t, i) => (i === 0 ? (t.sign < 0 ? '-' : '') : t.sign < 0 ? ' - ' : ' + ') + aLatex(t.a)).join('')
  }
}

export const logName = (b: LogBase): string => (b === 'e' ? '\\ln' : b === 10 ? '\\lg' : `\\log_{${b}}`)

function logLatex(l: { readonly base: LogBase; readonly arg: A }): string {
  const name = logName(l.base)
  const arg = aLatex(l.arg)
  if (l.arg.k === 'prod' || l.arg.k === 'asum' || l.arg.k === 'bpow') return `${name}\\left(${arg}\\right)`
  // Potenz einer Klammer: Klammer um das ganze Argument, sonst läse man (ln …)^k
  if (l.arg.k === 'pow' && needsParen(l.arg.base)) return `${name}\\left(${arg}\\right)`
  return l.arg.k === 'frac' || l.arg.k === 'root' ? `${name}${arg}` : `${name} ${arg}`
}

// Faktor vor einem Glied (ohne Vorzeichen)
function termBody(t: LTerm): string {
  const c = ratAbs(t.c)
  if (t.l.k === 'rat') return ratLatex(ratAbs(ratMul(t.c, t.l.v)))
  const coef = isOne(c) ? '' : ratLatex(c)
  if (t.l.k === 'sum') return `${coef}\\left(${lLatex(t.l)}\\right)`
  const body = lLatex(t.l)
  if (!coef) return body
  return t.l.k === 'lfrac' || t.l.k === 'lmul' || t.l.k === 'lroot' ? `${coef} \\cdot ${body}` : `${coef} ${body}`
}

const termSign = (t: LTerm): number => ratSign(t.l.k === 'rat' ? ratMul(t.c, t.l.v) : t.c)

export function lLatex(l: L): string {
  switch (l.k) {
    case 'log':
      return logLatex(l)
    case 'rat':
      return l.dec ? numLatex(l) : ratLatex(l.v)
    case 'sum':
      return l.terms.map((t, i) => (i === 0 ? (termSign(t) < 0 ? '-' : '') : termSign(t) < 0 ? ' - ' : ' + ') + termBody(t)).join('')
    case 'lmul':
      // ein einzelnes Glied mit positivem Faktor ohne Klammer: 2 \lg 2 \cdot \lg 3
      return l.fs.map((f) => (f.k === 'sum' && !(f.terms.length === 1 && termSign(f.terms[0]) > 0) ? `\\left(${lLatex(f)}\\right)` : lLatex(f))).join(' \\cdot ')
    case 'lpow':
      return `\\left(${lLatex(l.l)}\\right)^{${l.n}}`
    case 'lroot':
      return l.n === 2 ? `\\sqrt{${lLatex(l.l)}}` : `\\sqrt[${l.n}]{${lLatex(l.l)}}`
    case 'lfrac':
      return `\\frac{${lLatex(l.num)}}{${lLatex(l.den)}}`
  }
}

export const tLatex = (t: T): string => (isL(t) ? lLatex(t) : aLatex(t))

// --- als Term für die Gegenprobe mit Zahlen (expr/evaluate.ts) ---

const ratExpr = (r: Rational): Expr => num(r)
const baseExpr = (b: LogBase): Expr => (b === 'e' ? E : num(b))

export function aExpr(a: A): Expr {
  switch (a.k) {
    case 'num':
      return a.dec ? dec(a.v) : num(a.v)
    case 'e':
      return E
    case 'var':
      return variable(a.name)
    case 'pow':
      return pow(aExpr(a.base), ratExpr(a.exp))
    case 'root':
      return root(aExpr(a.arg), a.n)
    case 'prod':
      return mul(...a.fs.map(aExpr))
    case 'frac':
      return div(aExpr(a.num), aExpr(a.den))
    case 'bpow':
      return pow(baseExpr(a.base), lExpr(a.exp))
    case 'asum':
      return add(...a.terms.map((t) => (t.sign < 0 ? neg(aExpr(t.a)) : aExpr(t.a))))
  }
}

export function lExpr(l: L): Expr {
  switch (l.k) {
    case 'log':
      return l.base === 'e' ? ln(aExpr(l.arg)) : log(num(l.base), aExpr(l.arg))
    case 'rat':
      return l.dec ? dec(l.v) : ratExpr(l.v)
    case 'sum':
      return add(...l.terms.map((t) => (t.l.k === 'rat' ? ratExpr(ratMul(t.c, t.l.v)) : isOne(t.c) ? lExpr(t.l) : mul(ratExpr(t.c), lExpr(t.l)))))
    case 'lmul':
      return mul(...l.fs.map(lExpr))
    case 'lpow':
      return pow(lExpr(l.l), num(l.n))
    case 'lroot':
      return root(lExpr(l.l), l.n)
    case 'lfrac':
      return div(lExpr(l.num), lExpr(l.den))
  }
}

export const tExpr = (t: T): Expr => (isL(t) ? lExpr(t) : aExpr(t))

// --- exakter Wert ---

export const lnBase = (b: LogBase): Poly => (b === 'e' ? pconst(ONE) : lnRational(rat(b)))

// ln eines Arguments; null bei Summen (nur falsche Antworten)
export function lnA(a: A): LVal | null {
  switch (a.k) {
    case 'num':
      return lval(lnRational(a.v))
    case 'e':
      return lvRat(ONE)
    case 'var':
      return lval(patom(letterAtom(a.name)))
    case 'pow': {
      const b = lnA(a.base)
      return b ? lvScale(b, a.exp) : null
    }
    case 'root': {
      const b = lnA(a.arg)
      return b ? lvScale(b, rat(1, a.n)) : null
    }
    case 'prod': {
      let s: LVal | null = lvRat(ZERO)
      for (const f of a.fs) {
        const v = lnA(f)
        if (!v || !s) return null
        s = lvAdd(s, v)
      }
      return s
    }
    case 'frac': {
      const t = lnA(a.num)
      const b = lnA(a.den)
      return t && b ? lvAdd(t, lvScale(b, rat(-1))) : null
    }
    case 'bpow': {
      const v = valueL(a.exp)
      return v ? lvMul(v, lval(lnBase(a.base))) : null
    }
    case 'asum':
      return null
  }
}

export function valueL(l: L): LVal | null {
  switch (l.k) {
    case 'log': {
      const v = lnA(l.arg)
      return v ? lvDiv(v, lval(lnBase(l.base))) : null
    }
    case 'rat':
      return lvRat(l.v)
    case 'sum': {
      let s: LVal = lvRat(ZERO)
      for (const t of l.terms) {
        const v = valueL(t.l)
        if (!v) return null
        s = lvAdd(s, lvScale(v, t.c))
      }
      return s
    }
    case 'lmul': {
      let s: LVal = lvRat(ONE)
      for (const f of l.fs) {
        const v = valueL(f)
        if (!v) return null
        s = lvMul(s, v)
      }
      return s
    }
    case 'lpow': {
      const v = valueL(l.l)
      return v ? lvPow(v, l.n) : null
    }
    // Wurzel aus einem Logarithmus hat keinen exakten Wert (nur falsche Antworten): Vergleich mit Zahlen
    case 'lroot':
      return null
    case 'lfrac': {
      const t = valueL(l.num)
      const b = valueL(l.den)
      return t && b ? lvDiv(t, b) : null
    }
  }
}

// Wert eines Terms: bei Logarithmen der Wert, bei Argumenten (alle positiv) ihr ln
export const valueOf = (t: T): LVal | null => (isL(t) ? valueL(t) : lnA(t))

// --- Potenzen aus Zahlen, e und Buchstaben (zum Zusammenfassen und für Ergebnisse) ---

// Zahl (positiv), Hochzahl von e und Hochzahlen der Buchstaben (Reihenfolge wie in der Aufgabe)
export type PM = { readonly coef: Rational; readonly e: Rational; readonly letters: ReadonlyMap<string, Rational> }

export const PM_ONE: PM = { coef: ONE, e: ZERO, letters: new Map() }

export function pmMul(a: PM, b: PM): PM {
  const letters = new Map(a.letters)
  for (const [x, r] of b.letters) {
    const s = ratAdd(letters.get(x) ?? ZERO, r)
    letters.set(x, s)
  }
  return { coef: ratMul(a.coef, b.coef), e: ratAdd(a.e, b.e), letters }
}

// Potenz mit einer Bruchzahl als Hochzahl; null, wenn die Zahl dabei keine Bruchzahl bleibt
export function pmPow(a: PM, r: Rational): PM | null {
  let coef: Rational | null = ONE
  if (!isOne(a.coef)) {
    if (!isInteger(r)) return null
    coef = ratPowInt(a.coef, r.n)
  }
  if (!coef) return null
  return { coef, e: ratMul(a.e, r), letters: new Map([...a.letters].map(([x, v]) => [x, ratMul(v, r)])) }
}

// Potenz-Form eines Arguments; null, wenn es keine ist (Summen, Potenzen mit Logarithmus, Wurzeln aus Zahlen)
export function pmOf(a: A): PM | null {
  switch (a.k) {
    case 'num':
      return a.v.n > 0n ? { coef: a.v, e: ZERO, letters: new Map() } : null
    case 'e':
      return { coef: ONE, e: ONE, letters: new Map() }
    case 'var':
      return { coef: ONE, e: ZERO, letters: new Map([[a.name, ONE]]) }
    case 'pow': {
      const b = pmOf(a.base)
      return b ? pmPow(b, a.exp) : null
    }
    case 'root': {
      const b = pmOf(a.arg)
      return b ? pmPow(b, rat(1, a.n)) : null
    }
    case 'prod': {
      let s: PM | null = PM_ONE
      for (const f of a.fs) {
        const v = pmOf(f)
        if (!v || !s) return null
        s = pmMul(s, v)
      }
      return s
    }
    case 'frac': {
      const t = pmOf(a.num)
      const b = pmOf(a.den)
      const inv = b ? pmPow(b, rat(-1)) : null
      return t && inv ? pmMul(t, inv) : null
    }
    default:
      return null
  }
}

// Faktor u^r mit positiver Hochzahl: ganze Hochzahl als Potenz, Bruch als Wurzel (x^{2/3} = ∛(x²))
export function powerFactor(u: A, r: Rational): A {
  if (isOne(r)) return u
  if (isInteger(r)) return apow(u, r)
  const inner = r.n === 1n ? u : apow(u, rat(r.n))
  return aroot(Number(r.d), inner)
}

// Schreibt eine Potenz-Form als Bruch: oben Zahl, e und Buchstaben mit positiver Hochzahl, unten der Rest
export function pmToA(pm: PM): A {
  const top: A[] = []
  const bottom: A[] = []
  if (pm.coef.n !== 1n) top.push(anum(rat(pm.coef.n)))
  if (pm.coef.d !== 1n) bottom.push(anum(rat(pm.coef.d)))
  if (ratSign(pm.e) > 0) top.push(powerFactor(AE, pm.e))
  if (ratSign(pm.e) < 0) bottom.push(powerFactor(AE, ratNeg(pm.e)))
  for (const [x, r] of pm.letters) {
    if (ratSign(r) > 0) top.push(powerFactor(avar(x), r))
    if (ratSign(r) < 0) bottom.push(powerFactor(avar(x), ratNeg(r)))
  }
  const t = top.length === 0 ? anum(1) : aprod(top)
  return bottom.length === 0 ? t : afrac(t, aprod(bottom))
}

export const pmEquals = (a: PM, b: PM): boolean => {
  if (!ratEq(a.coef, b.coef) || !ratEq(a.e, b.e)) return false
  const keys = new Set([...a.letters.keys(), ...b.letters.keys()])
  return [...keys].every((x) => ratEq(a.letters.get(x) ?? ZERO, b.letters.get(x) ?? ZERO))
}

// --- Helfer ---

// Wert eines Logarithmus einer Zahl (oder von e) als Bruchzahl, sonst null
export function numberLogValue(base: LogBase, arg: A): Rational | null {
  if (!isNumberArg(arg)) return null
  const v = valueL(llog(base, arg))
  return v ? lvRational(v) : null
}

// Argument ohne Buchstaben (Zahl, e, Potenz, Wurzel, Produkt davon)
export function isNumberArg(a: A): boolean {
  switch (a.k) {
    case 'num':
    case 'e':
      return true
    case 'pow':
      return isNumberArg(a.base)
    case 'root':
      return isNumberArg(a.arg)
    case 'prod':
      return a.fs.every(isNumberArg)
    case 'frac':
      return isNumberArg(a.num) && isNumberArg(a.den)
    default:
      return false
  }
}

export function lettersOf(t: T, into: Set<string> = new Set()): Set<string> {
  if (isL(t)) {
    if (t.k === 'log') lettersOf(t.arg, into)
    else if (t.k === 'sum') t.terms.forEach((x) => lettersOf(x.l, into))
    else if (t.k === 'lmul') t.fs.forEach((f) => lettersOf(f, into))
    else if (t.k === 'lpow' || t.k === 'lroot') lettersOf(t.l, into)
    else if (t.k === 'lfrac') {
      lettersOf(t.num, into)
      lettersOf(t.den, into)
    }
    return into
  }
  switch (t.k) {
    case 'var':
      into.add(t.name)
      break
    case 'pow':
      lettersOf(t.base, into)
      break
    case 'root':
      lettersOf(t.arg, into)
      break
    case 'prod':
      t.fs.forEach((f) => lettersOf(f, into))
      break
    case 'frac':
      lettersOf(t.num, into)
      lettersOf(t.den, into)
      break
    case 'bpow':
      lettersOf(t.exp, into)
      break
    case 'asum':
      t.terms.forEach((x) => lettersOf(x.a, into))
      break
  }
  return into
}

