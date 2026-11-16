import { clearlyDifferent } from '../check/numeric.ts'
import { contains, key } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import { samplePoints } from '../expr/sample.ts'
import { type Expr, add, asRational, div, ln, mul, mulDot, num, pow, scale, variable } from '../expr/types.ts'
import { createRng } from '../random/rng.ts'
import { type Rational, ONE, isInteger, isOne, isZero, rat, ratAdd, ratMul, ratNeg, ratSign } from '../rational.ts'

// Vorher umformen wie in der Klausur (M13 Schritt 4a-3, docs/PLAN-M13.md): Bevor abgeleitet wird, zerlegt man den
// Logarithmus mit den Logarithmengesetzen (Produkt, Bruch, Potenz, Wurzel, ln(e^u) = u) bzw. schreibt Wurzeln und Brüche als
// Potenzen von x (auch einen Bruch mit nur einem Glied im Nenner aufteilen, eine Zahl über einer Klammerpotenz mit negativem
// Exponenten). Umgeformt werden die Summanden der Aufgabe; was dabei herauskommt, leitet die Engine wie jede Aufgabe ab.
// Typische Fehler beim Umformen (Vorsilbe „umf-“) entstehen, indem genau ein Gesetz an genau einer Stelle falsch angewendet
// wird; daraus kommen die falschen Antworten im Schritt „Umformen“ und die Rückmeldung im freien Modus.

export type PrepareKind = 'ln' | 'potenz'

export type PrepareLaw =
  | 'ln-produkt'
  | 'ln-quotient'
  | 'ln-potenz'
  | 'ln-wurzel'
  | 'ln-e'
  | 'potenz-nenner'
  | 'potenz-wurzel'
  | 'potenz-produkt'
  | 'bruch-teilen'
  | 'potenz-klammer'

export type PrepareMistake = {
  readonly id: string
  readonly kind: PrepareKind
  // kurze Bezeichnung (Text mit $…$)
  readonly name: string
  // der Fehler als Formel (LaTeX)
  readonly wrongFormula: string
}

// Katalog mit Beispielen: docs/PLAN-M1.md, „Katalog der Fehlerregeln“ (Umformen)
export const PREPARE_MISTAKES: readonly PrepareMistake[] = [
  { id: 'umf-ln-produkt-mal', kind: 'ln', name: 'Logarithmus eines Produkts als Produkt der Logarithmen', wrongFormula: '\\ln(a \\cdot b) = \\ln a \\cdot \\ln b' },
  { id: 'umf-ln-quotient-geteilt', kind: 'ln', name: 'Logarithmus eines Bruchs als Bruch der Logarithmen', wrongFormula: '\\ln\\left(\\frac{a}{b}\\right) = \\frac{\\ln a}{\\ln b}' },
  { id: 'umf-ln-quotient-plus', kind: 'ln', name: 'Beim Bruch die Logarithmen addiert statt abgezogen', wrongFormula: '\\ln\\left(\\frac{a}{b}\\right) = \\ln a + \\ln b' },
  { id: 'umf-ln-potenz-hoch', kind: 'ln', name: 'Exponent nicht als Faktor vor den Logarithmus geholt', wrongFormula: '\\ln(a^{k}) = (\\ln a)^{k}' },
  { id: 'umf-ln-wurzel-faktor', kind: 'ln', name: 'Bei der Wurzel $n$ statt $\\frac{1}{n}$ vor den Logarithmus geschrieben', wrongFormula: '\\ln\\sqrt[n]{a} = n \\cdot \\ln a' },
  { id: 'umf-ln-summe-zerlegt', kind: 'ln', name: 'Logarithmus einer Summe zerlegt', wrongFormula: '\\ln(a + b) = \\ln a + \\ln b' },
  { id: 'umf-potenz-vorzeichen', kind: 'potenz', name: 'Beim Hochholen aus dem Nenner das Minus im Exponenten vergessen', wrongFormula: '\\frac{1}{x^{n}} = x^{n}' },
  { id: 'umf-potenz-wurzel-kehrwert', kind: 'potenz', name: 'Bei der Wurzel den Bruch im Exponenten umgedreht', wrongFormula: '\\sqrt[n]{x^{m}} = x^{\\frac{n}{m}}' },
  { id: 'umf-potenz-produkt-mal', kind: 'potenz', name: 'Bei gleicher Basis die Exponenten malgenommen statt addiert', wrongFormula: 'x^{a} \\cdot x^{b} = x^{a \\cdot b}' },
  { id: 'umf-potenz-zahl-nenner', kind: 'potenz', name: 'Die Zahl aus dem Nenner mit nach oben geholt', wrongFormula: '\\frac{1}{3x^{2}} = 3x^{-2}' },
  { id: 'umf-bruch-nur-erster', kind: 'potenz', name: 'Beim Aufteilen des Bruchs nur den ersten Summanden geteilt', wrongFormula: '\\frac{a + b}{x} = \\frac{a}{x} + b' },
]

export const prepareMistake = (id: string): PrepareMistake | undefined => PREPARE_MISTAKES.find((m) => m.id === id)

// Ein umgeformter Summand der Aufgabe und was aus ihm wird (eine Summe, mit Vorzeichen)
export type PreparePart = { readonly from: Expr; readonly to: Expr }

export type Prepared = {
  // die umgeformte Funktion
  readonly result: Expr
  // die umgeformten Summanden
  readonly parts: readonly PreparePart[]
  // angewendete Gesetze in der Reihenfolge ihres ersten Auftretens
  readonly laws: readonly PrepareLaw[]
}

// Beim Umformen: angewendete Gesetze, wie oft ein Fehler passieren könnte, und der Fehler, der absichtlich eingebaut wird
type Ctx = {
  readonly v: string
  readonly laws: PrepareLaw[]
  readonly seen: Map<string, number>
  readonly fault?: { readonly id: string; readonly at: number }
}

// Ist hier der eingebaute Fehler dran? Zählt jede Stelle, an der der Fehler passieren könnte
function faulty(ctx: Ctx, id: string): boolean {
  const n = ctx.seen.get(id) ?? 0
  ctx.seen.set(id, n + 1)
  return ctx.fault?.id === id && ctx.fault.at === n
}

const law = (ctx: Ctx, l: PrepareLaw) => {
  if (!ctx.laws.includes(l)) ctx.laws.push(l)
}

// ------------------------------------------------------------------ Logarithmengesetze

// c · t; Summe der Terme ergibt den zerlegten Logarithmus
type Term = { readonly c: Rational; readonly t: Expr }

// c · s mit zusammengefassten Zahlen: 3 · (2x) → 6x, −1 · (−x) → x
function scaled(c: Rational, s: Expr): Expr {
  if (s.kind === 'num') return num(ratMul(c, s.value))
  if (s.kind === 'neg') return scaled(ratNeg(c), s.arg)
  if (s.kind === 'mul' && s.factors[0].kind === 'num' && !s.explicit) {
    const rest = s.factors.slice(1)
    return scaled(ratMul(c, s.factors[0].value), rest.length === 1 ? rest[0] : mul(...rest))
  }
  return scale(c, s)
}

// Summe der Terme; eine Summe in t wird ausmultipliziert (3(2x + 1) → 6x + 3)
function combine(terms: readonly Term[]): Expr {
  const parts: Expr[] = []
  for (const { c, t } of terms) {
    if (isZero(c)) continue
    if (t.kind === 'add') parts.push(...t.terms.map((s) => scaled(c, s)))
    else parts.push(scaled(c, t))
  }
  return parts.length === 0 ? num(0) : add(...parts)
}

const times = (k: Rational, terms: readonly Term[]): Term[] => terms.map(({ c, t }) => ({ c: ratMul(k, c), t }))
const isE = (e: Expr) => e.kind === 'const' && e.name === 'e'
const constantExponent = (e: Expr, v: string): Rational | null => (contains(e, v) ? null : asRational(e))

// Lässt sich ln(a) mit einem Gesetz zerlegen?
export function lnDecomposable(a: Expr, v = 'x'): boolean {
  if (!contains(a, v)) return false
  switch (a.kind) {
    case 'mul':
    case 'div':
    case 'root':
      return true
    case 'pow':
      return isE(a.base) || (constantExponent(a.exp, v) !== null && contains(a.base, v))
    default:
      return false
  }
}

// ln(a) als Summe einfacher Terme
function lnTerms(a: Expr, ctx: Ctx): Term[] {
  const { v } = ctx
  if (!contains(a, v)) return [{ c: ONE, t: ln(a) }]
  switch (a.kind) {
    case 'mul': {
      if (faulty(ctx, 'umf-ln-produkt-mal')) return [{ c: ONE, t: mulDot(...a.factors.map((f) => combine(lnTerms(f, ctx)))) }]
      law(ctx, 'ln-produkt')
      return a.factors.flatMap((f) => lnTerms(f, ctx))
    }
    case 'div': {
      const [top, bottom] = [() => lnTerms(a.num, ctx), () => lnTerms(a.den, ctx)]
      if (faulty(ctx, 'umf-ln-quotient-geteilt')) return [{ c: ONE, t: div(combine(top()), combine(bottom())) }]
      if (faulty(ctx, 'umf-ln-quotient-plus')) return [...top(), ...bottom()]
      law(ctx, 'ln-quotient')
      return [...top(), ...times(rat(-1), bottom())]
    }
    case 'pow': {
      if (isE(a.base)) {
        law(ctx, 'ln-e')
        return [{ c: ONE, t: a.exp }]
      }
      const k = constantExponent(a.exp, v)
      if (k === null || !contains(a.base, v)) break
      if (faulty(ctx, 'umf-ln-potenz-hoch')) return [{ c: ONE, t: pow(combine(lnTerms(a.base, ctx)), a.exp) }]
      law(ctx, 'ln-potenz')
      return times(k, lnTerms(a.base, ctx))
    }
    case 'root': {
      if (faulty(ctx, 'umf-ln-wurzel-faktor')) return times(rat(a.index), lnTerms(a.arg, ctx))
      law(ctx, 'ln-wurzel')
      return times(rat(1, a.index), lnTerms(a.arg, ctx))
    }
    case 'add': {
      // ln(x² + 4) bleibt; der Fehler zerlegt ihn trotzdem (nur bei zwei Summanden ohne Minus, sonst stünde ln einer
      // negativen Zahl da)
      if (a.terms.length === 2 && a.terms.every((t) => t.kind !== 'neg' && !(t.kind === 'num' && ratSign(t.value) <= 0)) && faulty(ctx, 'umf-ln-summe-zerlegt')) {
        return a.terms.map((t) => ({ c: ONE, t: ln(t) }))
      }
      break
    }
  }
  return [{ c: ONE, t: ln(a) }]
}

// Ein Summand der Aufgabe mit ln: ln(a), c · ln(a), −ln(a); null, wenn er sich nicht zerlegen lässt
function lnSummand(t: Expr, ctx: Ctx): Expr[] | null {
  if (t.kind === 'neg') return lnSummand(t.arg, ctx)?.map((s) => scaled(rat(-1), s)) ?? null
  if (t.kind === 'mul' && t.factors.length === 2 && t.factors[0].kind === 'num' && t.factors[1].kind === 'fn' && t.factors[1].name === 'ln') {
    const c = t.factors[0].value
    return lnSummand(t.factors[1], ctx)?.map((s) => scaled(c, s)) ?? null
  }
  if (t.kind !== 'fn' || t.name !== 'ln' || !lnDecomposable(t.arg, ctx.v)) return null
  const terms = lnTerms(t.arg, ctx)
  const sum = combine(terms)
  return sum.kind === 'add' ? [...sum.terms] : [sum]
}

// ------------------------------------------------------------------ Wurzeln und Brüche als Potenzen

// Potenz von x (bzw. einer Klammer) mit Bruch als Exponent; gerade Wurzeln nur, denn ∛x = x^{1/3} gilt in der App (wie im
// Skript) nur für x ≥ 0 und würde den Definitionsbereich verkleinern
type XPower = { readonly base: Expr; readonly r: Rational; readonly root?: { readonly n: number; readonly m: Rational } }

const isVar = (e: Expr, v: string) => e.kind === 'var' && e.name === v

function xPower(e: Expr, v: string, allowBracket = false): XPower | null {
  const baseOk = (b: Expr) => isVar(b, v) || (allowBracket && b.kind === 'add' && contains(b, v))
  if (isVar(e, v)) return { base: e, r: ONE }
  if (e.kind === 'pow' && baseOk(e.base)) {
    const r = constantExponent(e.exp, v)
    return r ? { base: e.base, r } : null
  }
  if (e.kind === 'root' && e.index % 2 === 0) {
    if (baseOk(e.arg)) return { base: e.arg, r: rat(1, e.index), root: { n: e.index, m: ONE } }
    if (e.arg.kind === 'pow' && baseOk(e.arg.base)) {
      const m = constantExponent(e.arg.exp, v)
      if (m && isInteger(m) && ratSign(m) > 0) return { base: e.arg.base, r: rat(m.n, BigInt(e.index)), root: { n: e.index, m } }
    }
  }
  return null
}

// Exponent einer Wurzel, wie er mit umgedrehtem Bruch herauskäme (√x → x², √(x³) → x^{2/3}); null, wenn er gleich bliebe
const flipped = (p: XPower): Rational | null => (p.root && !isOne(p.root.m) ? rat(BigInt(p.root.n) * p.root.m.d, p.root.m.n) : p.root ? rat(p.root.n) : null)

// c · base^r, ohne Exponent 1 und mit einer Zahl allein bei r = 0
function powerTerm(c: Rational, base: Expr, r: Rational): Expr {
  if (isZero(r)) return num(c)
  return scaled(c, isOne(r) ? base : pow(base, num(r)))
}

// Ein Glied des Zählers als c · x^a (Zahl: a = 0)
function monomial(e: Expr, v: string): { c: Rational; a: Rational } | null {
  if (e.kind === 'num') return { c: e.value, a: rat(0) }
  if (e.kind === 'neg') {
    const inner = monomial(e.arg, v)
    return inner && { c: ratNeg(inner.c), a: inner.a }
  }
  if (e.kind === 'mul' && e.factors.length === 2 && e.factors[0].kind === 'num') {
    const p = xPower(e.factors[1], v)
    return p && isVar(p.base, v) && !p.root ? { c: e.factors[0].value, a: p.r } : null
  }
  const p = xPower(e, v)
  return p && isVar(p.base, v) && !p.root ? { c: ONE, a: p.r } : null
}

// Ein Summand der Aufgabe als Potenzen; null, wenn es nichts umzuformen gibt
function powerSummand(t: Expr, ctx: Ctx): Expr[] | null {
  const { v } = ctx
  if (t.kind === 'neg') return powerSummand(t.arg, ctx)?.map((s) => scaled(rat(-1), s)) ?? null
  if (t.kind === 'div') return fractionSummand(t.num, t.den, ctx)
  // Produkt aus Zahl, x-Potenzen und Wurzeln mit mindestens einer Wurzel: 3x\sqrt{x} → 3x^{3/2}
  const factors = t.kind === 'mul' && !t.explicit ? t.factors : [t]
  let c = ONE
  const powers: XPower[] = []
  for (const f of factors) {
    if (f.kind === 'num' && powers.length === 0) {
      c = ratMul(c, f.value)
      continue
    }
    const p = xPower(f, v)
    if (!p || !isVar(p.base, v)) return null
    powers.push(p)
  }
  if (!powers.some((p) => p.root)) return null
  law(ctx, 'potenz-wurzel')
  const exponents = powers.map((p) => {
    const turned = flipped(p)
    return turned && faulty(ctx, 'umf-potenz-wurzel-kehrwert') ? turned : p.r
  })
  if (powers.length >= 2) {
    if (faulty(ctx, 'umf-potenz-produkt-mal')) return [powerTerm(c, variable(v), exponents.reduce((a, b) => ratMul(a, b)))]
    law(ctx, 'potenz-produkt')
  }
  return [powerTerm(c, variable(v), exponents.reduce((a, b) => ratAdd(a, b)))]
}

// Bruch c / (k · x^r) bzw. (Summe) / x^r bzw. c / (2x + 1)^n
function fractionSummand(top: Expr, bottom: Expr, ctx: Ctx): Expr[] | null {
  const { v } = ctx
  let k = ONE
  let den = bottom
  if (bottom.kind === 'mul' && bottom.factors.length === 2 && bottom.factors[0].kind === 'num') {
    k = bottom.factors[0].value
    den = bottom.factors[1]
  }
  const p = xPower(den, v, true)
  if (!p) return null
  const bracket = !isVar(p.base, v)
  const c = asRational(top)
  // Exponent im Zähler: −r, mit den Fehlern „Minus vergessen“ und „Wurzel umgedreht“
  const exponent = (): Rational => {
    const turned = flipped(p)
    const r = turned && faulty(ctx, 'umf-potenz-wurzel-kehrwert') ? turned : p.r
    return faulty(ctx, 'umf-potenz-vorzeichen') ? r : ratNeg(r)
  }
  if (c) {
    law(ctx, bracket ? 'potenz-klammer' : 'potenz-nenner')
    if (p.root) law(ctx, 'potenz-wurzel')
    const r = exponent()
    const factor = !isOne(k) && faulty(ctx, 'umf-potenz-zahl-nenner') ? ratMul(c, k) : ratMul(c, rat(k.d, k.n))
    return [powerTerm(factor, p.base, r)]
  }
  // Bruch mit nur einem Glied im Nenner aufteilen: (x² − 3x + 2)/√x
  if (bracket || !isOne(k)) return null
  const terms = top.kind === 'add' ? top.terms : [top]
  const monomials = terms.map((t) => monomial(t, v))
  if (monomials.some((m) => m === null) || terms.length < 2) return null
  law(ctx, 'bruch-teilen')
  law(ctx, p.root ? 'potenz-wurzel' : 'potenz-nenner')
  const r = exponent()
  const onlyFirst = faulty(ctx, 'umf-bruch-nur-erster')
  return monomials.map((m, i) => (onlyFirst && i > 0 ? powerTerm(m!.c, variable(v), m!.a) : powerTerm(m!.c, variable(v), ratAdd(m!.a, r))))
}

// ------------------------------------------------------------------ Umformen

function rewrite(f: Expr, kind: PrepareKind, ctx: Ctx): { result: Expr; parts: PreparePart[] } | null {
  const summands = f.kind === 'add' ? f.terms : [f]
  const parts: PreparePart[] = []
  const out: Expr[] = []
  for (const s of summands) {
    const terms = kind === 'ln' ? lnSummand(s, ctx) : powerSummand(s, ctx)
    if (terms) {
      parts.push({ from: s, to: add(...terms) })
      out.push(...terms)
    } else out.push(s)
  }
  return parts.length > 0 ? { result: add(...out), parts } : null
}

// Die Aufgabe umgeformt; null, wenn es nichts umzuformen gibt
export function prepare(f: Expr, kind: PrepareKind, v = 'x'): Prepared | null {
  const ctx: Ctx = { v, laws: [], seen: new Map() }
  const done = rewrite(f, kind, ctx)
  return done ? { ...done, laws: ctx.laws } : null
}

export type PrepareWrong = { readonly mistake: PrepareMistake; readonly result: Expr; readonly parts: readonly PreparePart[] }

// Summe der umgeformten Summanden (so stehen sie als Antwort im Schritt „Umformen“)
export const partsSum = (parts: readonly PreparePart[]): Expr => add(...parts.map((p) => p.to))

// Alle typischen Fehler beim Umformen dieser Aufgabe: je Fehler und Stelle die falsch umgeformte Funktion. Behalten werden
// nur Ergebnisse, die sich deutlich von der richtigen Umformung und voneinander unterscheiden. Verglichen werden nur die
// umgeformten Summanden (ein großer anderer Summand verdeckte sonst den Unterschied; Befund der unabhängigen Prüfung)
export function prepareMistakes(f: Expr, kind: PrepareKind, v = 'x'): PrepareWrong[] {
  const counting: Ctx = { v, laws: [], seen: new Map() }
  const done = rewrite(f, kind, counting)
  if (!done) return []
  const correct = partsSum(done.parts)
  const points = samplePoints([f, done.result], createRng(`umformen:${key(f)}`), 40, v)
  const kept: Array<PrepareWrong & { shown: Expr }> = []
  for (const mistake of PREPARE_MISTAKES) {
    if (mistake.kind !== kind) continue
    for (let at = 0; at < (counting.seen.get(mistake.id) ?? 0); at++) {
      const wrong = rewrite(f, kind, { v, laws: [], seen: new Map(), fault: { id: mistake.id, at } })
      if (!wrong) continue
      const { result, parts } = wrong
      const shown = partsSum(parts)
      const defined = points.filter((p) => Number.isFinite(evaluate(result, p))).length
      if (defined < 3 || !clearlyDifferent(correct, shown, points)) continue
      if (kept.some((k) => !clearlyDifferent(k.shown, shown, points))) continue
      kept.push({ mistake, result, parts, shown })
    }
  }
  return kept.map(({ shown: _shown, ...w }) => w)
}
