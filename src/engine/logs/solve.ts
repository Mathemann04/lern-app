import { evaluate } from '../expr/evaluate.ts'
import { type Rational, ONE, isInteger, isOne, isZero, rat, ratAbs, ratAdd, ratDiv, ratEq, ratMul, ratNeg, ratPow, ratSign } from '../rational.ts'
import { LOG_ERROR_RULES, type LogStepKind } from './errorRules.ts'
import {
  type A,
  type L,
  type LTerm,
  type LogBase,
  type PM,
  type T,
  AE,
  LONE,
  abpow,
  afrac,
  anum,
  aroot,
  aprod,
  asumOf,
  fromTerms,
  isConst,
  isL,
  lLatex,
  llog,
  logName,
  lrat,
  lsum,
  numberLogValue,
  pmMul,
  pmOf,
  pmPow,
  pmToA,
  powerFactor,
  ratLatex,
  tExpr,
  tLatex,
  term,
  termsOf,
  valueOf,
} from './term.ts'
import { lvEquals } from './value.ts'

// Rechenweg der Logarithmengesetze (M13 Schritt 5c-3a). Jeder Schritt ist eine Umformung des ganzen Terms; sie läuft einmal
// richtig und je typischem Fehler (errorRules.ts) einmal mit diesem Fehler an der ersten passenden Stelle. Jede Antwort ist der
// ganze Term nach dem Schritt (whole), bei „Logarithmen einzeln ausrechnen“ nur der Wert des Logarithmus. Drei Wege:
// zerlegen (Hochzahl außen vorziehen, zerlegen, Hochzahlen vorziehen, Zahlen ausrechnen, Klammer auflösen, zusammenfassen),
// zu einem Logarithmus (Zahl als Logarithmus, Faktoren als Hochzahl, zusammenfassen, Zahl ausrechnen) und e hoch ln (aufteilen,
// e hoch ln auflösen).

export type LWrong = { readonly rule: string; readonly latex: string; readonly whole: T }

export type LStep = {
  readonly kind: LogStepKind
  readonly id: string
  readonly title: string
  readonly question: string
  // was umgeformt wird (LaTeX)
  readonly before: string
  // richtige Antwort (LaTeX)
  readonly correct: string
  // ganzer Term nach dem Schritt
  readonly whole: T
  readonly wrongs: readonly LWrong[]
  // Antwort ist nur der Wert eines Logarithmus (Logarithmen einzeln ausrechnen)
  readonly part?: boolean
}

export type LogSolution = { readonly steps: readonly LStep[]; readonly result: T }

export type LogRoute = 'zerlegen' | 'zusammen' | 'umkehr' | 'werte'

// --- Fehler an einer Stelle ---

type Ctx = { readonly mode: string | null; applied: boolean }

// Fehler hier anwenden? Nur einmal je Antwort, an der ersten Stelle, an der er passt
function err(ctx: Ctx, rule: string, ok: boolean): boolean {
  if (ctx.mode !== rule || ctx.applied || !ok) return false
  ctx.applied = true
  return true
}

type LogNode = Extract<L, { k: 'log' }>

// Glied mit Faktor c durch die Ersetzung rep des Logarithmus: eine Summe mit Faktor 1 geht in der Summe auf, sonst in Klammern
function place(c: Rational, rep: L): LTerm[] {
  if (rep.k === 'rat') return [term(ratMul(c, rep.v), LONE)]
  if (rep.k === 'sum') {
    if (rep.terms.length === 1) return [term(ratMul(c, rep.terms[0].c), rep.terms[0].l)]
    if (isOne(c)) return [...rep.terms]
    return [term(c, rep)]
  }
  return [term(c, rep)]
}

// Jeden Logarithmus ersetzen (auch in Klammern), f gibt null für „bleibt“
function mapLogs(l: L, f: (log: LogNode) => L | null): L {
  const out: LTerm[] = []
  for (const t of termsOf(l)) {
    if (t.l.k === 'log') {
      const r = f(t.l)
      out.push(...(r ? place(t.c, r) : [t]))
    } else if (t.l.k === 'sum') out.push(...place(t.c, mapLogs(t.l, f)))
    else out.push(t)
  }
  return fromTerms(out)
}

const factorsOf = (a: A): A[] => (a.k === 'prod' ? [...a.fs] : a.k === 'num' && isOne(a.v) ? [] : [a])

// --- zerlegen ---

function zerlegen(t: T, ctx: Ctx): T | null {
  if (!isL(t)) return null
  return mapLogs(t, (log) => {
    const arg = log.arg
    if (arg.k !== 'prod' && arg.k !== 'frac') return null
    const top = arg.k === 'frac' ? factorsOf(arg.num) : factorsOf(arg)
    const bottom = arg.k === 'frac' ? factorsOf(arg.den) : []
    const tl = top.map((a) => llog(log.base, a))
    const bl = bottom.map((a) => llog(log.base, a))
    if (err(ctx, 'log-zer-mal', tl.length >= 2)) return fromTerms([term(1, { k: 'lmul', fs: tl }), ...bl.map((x) => term(-1, x))])
    if (err(ctx, 'log-zer-bruch', tl.length >= 1 && bl.length >= 1)) return { k: 'lfrac', num: fromTerms(tl.map((x) => term(1, x))), den: fromTerms(bl.map((x) => term(1, x))) }
    if (err(ctx, 'log-zer-plus', bl.length >= 1)) return fromTerms([...tl, ...bl].map((x) => term(1, x)))
    if (err(ctx, 'log-zer-nenner', bl.length >= 2)) return fromTerms([...tl.map((x) => term(1, x)), ...bl.map((x, i) => term(i === 0 ? -1 : 1, x))])
    return fromTerms([...tl.map((x) => term(1, x)), ...bl.map((x) => term(-1, x))])
  })
}

// --- Hochzahlen vorziehen ---

// Hochzahl r und Basis eines Arguments wie x³, √x, ∛(x²) bzw. außen um ein Produkt oder einen Bruch; dazu m und n der Wurzel
type Lifted = { readonly u: A; readonly r: Rational; readonly root?: { readonly n: number; readonly m: number } }

function liftOf(a: A, outer: boolean): Lifted | null {
  const inner = (u: A) => (outer ? u.k === 'prod' || u.k === 'frac' : u.k === 'var')
  if (a.k === 'pow' && inner(a.base)) return { u: a.base, r: a.exp }
  if (a.k === 'root') {
    if (inner(a.arg)) return { u: a.arg, r: rat(1, a.n), root: { n: a.n, m: 1 } }
    if (!outer && a.arg.k === 'pow' && a.arg.base.k === 'var' && isInteger(a.arg.exp)) {
      const m = Number(a.arg.exp.n)
      return { u: a.arg.base, r: rat(m, a.n), root: { n: a.n, m } }
    }
  }
  return null
}

function vorziehen(outer: boolean) {
  return (t: T, ctx: Ctx): T | null => {
    if (!isL(t)) return null
    return mapLogs(t, (log) => {
      const lift = liftOf(log.arg, outer)
      if (!lift) return null
      const { u, r } = lift
      const k = isInteger(r) ? Number(r.n) : 0
      if (err(ctx, 'log-pot-hoch', (!outer && k >= 2) || (lift.root !== undefined && lift.root.m === 1))) {
        return lift.root ? { k: 'lroot', l: llog(log.base, u), n: lift.root.n } : { k: 'lpow', l: llog(log.base, u), n: k }
      }
      if (err(ctx, 'log-pot-faktor', !outer && k >= 2)) return llog(log.base, aprod([anum(k), u]))
      if (lift.root && err(ctx, 'log-pot-wurzel', lift.root.n !== lift.root.m)) return lsum([term(rat(lift.root.n, lift.root.m), llog(log.base, u))])
      if (lift.root && err(ctx, 'log-pot-hochzahl', lift.root.m >= 2)) return lsum([term(rat(1, lift.root.n), llog(log.base, u))])
      return lsum([term(r, llog(log.base, u))])
    })
  }
}

// --- Logarithmen von Zahlen ausrechnen ---

const PRIME_POWERS: ReadonlyMap<number, readonly [number, number]> = new Map([
  [4, [2, 2]],
  [8, [2, 3]],
  [16, [2, 4]],
  [32, [2, 5]],
  [9, [3, 2]],
  [27, [3, 3]],
  [25, [5, 2]],
])

// typische falsche Werte eines Logarithmus einer Zahl, mit dem Fehler
export function numberMistakes(base: LogBase, arg: A, v: Rational): { readonly rule: string; readonly value: Rational }[] {
  const out: { rule: string; value: Rational }[] = []
  const plain = arg.k === 'num'
  // Logarithmus mit Teilen verwechselt: log₂ 32 = 32 : 2
  if (plain && base !== 'e' && isInteger(arg.v) && !arg.dec && arg.v.n % BigInt(base) === 0n) out.push({ rule: 'log-wert-teilen', value: rat(arg.v.n / BigInt(base)) })
  // einen Faktor zu wenig gezählt
  // (bei Kommazahlen heißt dieser Fehler „nur die Nullen hinter dem Komma gezählt“)
  if (plain && !arg.dec && isInteger(v) && (v.n >= 2n || v.n <= -3n)) out.push({ rule: 'log-wert-verzaehlt', value: rat(v.n > 0n ? v.n - 1n : v.n + 1n) })
  // Minus vergessen (Zahl kleiner als 1)
  if (ratSign(v) < 0) out.push({ rule: 'log-wert-minus', value: ratNeg(v) })
  // nur die Nullen hinter dem Komma gezählt
  if (plain && arg.dec && isInteger(v) && v.n <= -2n) out.push({ rule: 'log-wert-dezimal', value: rat(v.n + 1n) })
  if (arg.k === 'root') {
    const m = numberLogValue(base, arg.arg)
    if (m && !isZero(m)) {
      // Wurzelexponent und Hochzahl vertauscht
      out.push({ rule: 'log-wert-wurzel', value: ratDiv(rat(arg.n), m) })
      // die Hochzahl unter der Wurzel vergessen
      if (isInteger(m) && (m.n >= 2n || m.n <= -2n)) out.push({ rule: 'log-wert-hochzahl', value: rat(m.n > 0n ? 1 : -1, arg.n) })
    }
  }
  // Basis ist selbst eine Potenz (log₄ 8): Kehrwert
  if (typeof base === 'number' && PRIME_POWERS.has(base) && plain && !isInteger(v) && !isZero(v)) out.push({ rule: 'log-wert-kehrwert', value: ratDiv(ONE, v) })
  // Hochzahl vergessen: ln e³ = 1
  if (arg.k === 'pow' && (arg.base.k === 'e' || arg.base.k === 'num') && isInteger(arg.exp) && arg.exp.n >= 2n) out.push({ rule: 'log-wert-hoch1', value: ONE })
  // ln e mit ln 1 verwechselt: dann wäre auch ln eᵏ = k · 0 = 0
  if (base === 'e' && containsE(arg)) out.push({ rule: 'log-wert-e', value: rat(0) })
  return out.filter((m) => !ratEq(m.value, v))
}

const containsE = (a: A): boolean => a.k === 'e' || (a.k === 'pow' && containsE(a.base)) || (a.k === 'root' && containsE(a.arg)) || (a.k === 'frac' && (containsE(a.num) || containsE(a.den)))

export type Evaluated = { readonly log: LogNode; readonly value: Rational; readonly shown: Rational }

// Zahlen ausrechnen; limit: nur so viele Logarithmen (einzeln ausrechnen), evaluated sammelt sie
function zahlen(limit = Infinity, evaluated?: Evaluated[]) {
  return (t: T, ctx: Ctx): T | null => {
    if (!isL(t)) return null
    let count = 0
    const replaced = mapLogs(t, (log) => {
      if (count >= limit) return null
      const v = numberLogValue(log.base, log.arg)
      if (!v) return null
      count++
      let shown = v
      for (const m of numberMistakes(log.base, log.arg, v)) {
        if (err(ctx, m.rule, true)) shown = m.value
      }
      evaluated?.push({ log, value: v, shown })
      return lrat(shown)
    })
    return mergeConstants(replaced)
  }
}

// Zahlen in jeder Summe zu einer zusammenfassen (an der Stelle der ersten)
function mergeConstants(l: L): L {
  if (l.k !== 'sum') return l
  const out: LTerm[] = []
  let constIndex = -1
  for (const t of l.terms) {
    const inner = t.l.k === 'sum' ? term(t.c, mergeConstants(t.l)) : t
    if (isConst(inner)) {
      if (constIndex < 0) {
        constIndex = out.length
        out.push(term(ratMul(inner.c, (inner.l as { v: Rational }).v), LONE))
      } else out[constIndex] = term(ratAdd(out[constIndex].c, ratMul(inner.c, (inner.l as { v: Rational }).v)), LONE)
    } else out.push(...(inner.l.k === 'sum' ? place(inner.c, inner.l) : [inner]))
  }
  return fromTerms(out)
}

// --- Klammer auflösen ---

function ausmultiplizieren(t: T, ctx: Ctx): T | null {
  if (!isL(t)) return null
  const walk = (l: L): L => {
    const out: LTerm[] = []
    for (const x of termsOf(l)) {
      if (x.l.k !== 'sum') {
        out.push(x)
        continue
      }
      const inner = termsOf(walk(x.l))
      const c = x.c
      if (err(ctx, 'log-aus-teil', inner.length >= 2)) out.push(...inner.map((y, i) => (i === 0 ? term(ratMul(c, y.c), y.l) : y)))
      else if (err(ctx, 'log-aus-zahl', inner.some(isConst) && inner.some((y) => !isConst(y)) && !isOne(ratAbs(c)))) out.push(...inner.map((y) => (isConst(y) ? y : term(ratMul(c, y.c), y.l))))
      else if (err(ctx, 'log-aus-minus', ratSign(c) < 0 && inner.length >= 2)) out.push(...inner.map((y, i) => term(ratMul(i === 0 ? c : ratAbs(c), y.c), y.l)))
      else out.push(...inner.map((y) => term(ratMul(c, y.c), y.l)))
    }
    return fromTerms(out)
  }
  return walk(t)
}

// --- gleiche Logarithmen zusammenfassen ---

function sammeln(t: T, ctx: Ctx): T | null {
  if (!isL(t) || t.k !== 'sum') return null
  const groups = new Map<string, number[]>()
  t.terms.forEach((x, i) => {
    const key = isConst(x) ? '#' : lLatex(x.l)
    groups.set(key, [...(groups.get(key) ?? []), i])
  })
  const out: (LTerm | null)[] = [...t.terms]
  for (const [key, idx] of groups) {
    if (idx.length < 2) continue
    const members = idx.map((i) => t.terms[i])
    let c = members.reduce((s, x) => ratAdd(s, x.c), rat(0))
    if (key !== '#') {
      const mixed = members.some((x) => ratSign(x.c) > 0) && members.some((x) => ratSign(x.c) < 0)
      if (err(ctx, 'log-sam-vorzeichen', mixed)) c = members.reduce((s, x) => ratAdd(s, ratAbs(x.c)), rat(0))
      else if (err(ctx, 'log-sam-mal', true)) c = members.reduce((s, x) => ratMul(s, x.c), rat(1))
      // Brüche falsch addiert: Zähler plus Zähler durch Nenner plus Nenner
      else if (err(ctx, 'log-sam-bruch', members.some((x) => !isInteger(x.c)))) c = rat(members.reduce((s, x) => s + x.c.n, 0n), members.reduce((s, x) => s + x.c.d, 0n))
    } else c = members.reduce((s, x) => ratAdd(s, ratMul(x.c, (x.l as { v: Rational }).v)), rat(0))
    idx.forEach((i, j) => (out[i] = j === 0 ? term(c, key === '#' ? LONE : members[0].l) : null))
  }
  return fromTerms(out.filter((x): x is LTerm => x !== null))
}

// --- Zahl als Logarithmus ---

// B^r für r > 0: ganze Hochzahl bei Zahlen ausgerechnet (lg 100), sonst als Potenz oder Wurzel (ln e², ln √e)
export function basePower(b: LogBase, r: Rational): A {
  if (b === 'e') return powerFactor(AE, r)
  if (isInteger(r)) return anum(ratPow(rat(b), r)!)
  return powerFactor(anum(b), r)
}

const baseOfSum = (l: L): LogBase | null => {
  for (const x of termsOf(l)) {
    if (x.l.k === 'log') return x.l.base
    if (x.l.k === 'sum') {
      const b = baseOfSum(x.l)
      if (b !== null) return b
    }
  }
  return null
}

function alslog(t: T, ctx: Ctx): T | null {
  if (!isL(t)) return null
  const walk = (l: L): L => {
    const terms = termsOf(l)
    const base = baseOfSum(l)
    if (base === null || terms.length < 2) return l
    return fromTerms(
      terms.map((x) => {
        if (x.l.k === 'sum') return term(x.c, walk(x.l))
        if (!isConst(x)) return x
        const c = ratMul(x.c, (x.l as { v: Rational }).v)
        const abs = ratAbs(c)
        const s = ratSign(c)
        if (err(ctx, 'log-als-zahl', isInteger(abs))) return term(s, llog(base, anum(abs)))
        if (err(ctx, 'log-als-mal', isInteger(abs) && abs.n >= 2n)) return term(s, llog(base, base === 'e' ? aprod([anum(abs), AE]) : anum(ratMul(abs, rat(base)))))
        return term(s, llog(base, basePower(base, abs)))
      }),
    )
  }
  return walk(t)
}

// --- Faktoren als Hochzahl ---

// u^r für r > 0 (Zahlen ausgerechnet, Produkte und Brüche mit ganzer Hochzahl ausgeteilt, sonst eine Wurzel um alles)
export function powA(u: A, r: Rational): A {
  if (isOne(r)) return u
  if (u.k === 'num') {
    const v = ratPow(u.v, r)
    if (v) return anum(v)
    // Zahl unter der Wurzel ausgerechnet: ∛(3²) = ∛9
    const p = ratPow(u.v, rat(r.n))
    if (p) return aroot(Number(r.d), anum(p))
  }
  // Produkt oder Bruch: ganze Hochzahl auf jeden Faktor, bei einem Bruch die Wurzel um das Ganze (\sqrt[3]{\frac{x}{y^{2}}})
  if (u.k === 'prod' || u.k === 'frac') {
    const pm = pmOf(u)
    const p = pm ? pmPow(pm, rat(r.n)) : null
    if (p) return isInteger(r) ? pmToA(p) : powerFactor(pmToA(p), rat(1, r.d))
  }
  return powerFactor(u, r)
}

// Zahl mal Argument: Zahlen malnehmen, sonst die Zahl vorn dazu
function timesNumber(k: Rational, u: A): A {
  if (u.k === 'num') return anum(ratMul(k, u.v))
  if (u.k === 'frac') return afrac(timesNumber(k, u.num), u.den)
  return aprod([anum(k), ...factorsOf(u)])
}

function hineinziehen(t: T, ctx: Ctx): T | null {
  if (!isL(t)) return null
  // innen zuerst: Steht in der Summe eine Klammer, kommt erst die Klammer dran
  const walk = (l: L): L => {
    const terms = termsOf(l)
    const nested = terms.some((x) => x.l.k === 'sum')
    return fromTerms(
      terms.map((x) => {
        if (x.l.k === 'sum') return term(x.c, walk(x.l))
        if (nested || x.l.k !== 'log' || isOne(ratAbs(x.c))) return x
        const abs = ratAbs(x.c)
        const s = ratSign(x.c)
        const { base, arg } = x.l
        if (err(ctx, 'log-hin-faktor', isInteger(abs))) return term(s, llog(base, timesNumber(abs, arg)))
        if (err(ctx, 'log-hin-hoch', isInteger(abs))) return term(s, { k: 'lpow', l: x.l, n: Number(abs.n) })
        if (err(ctx, 'log-hin-wurzel', !isInteger(abs))) return term(s, llog(base, powA(arg, ratDiv(ONE, abs))))
        if (err(ctx, 'log-hin-hochzahl', !isInteger(abs) && abs.n >= 2n)) return term(s, llog(base, powA(arg, rat(1, abs.d))))
        return term(s, llog(base, powA(arg, abs)))
      }),
    )
  }
  return walk(t)
}

// --- zu einem Logarithmus zusammenfassen ---

// Zähler und Nenner zu einem Argument: als Potenz-Form ausgerechnet (Zahlen malgenommen, gleiche Buchstaben zusammen), sonst als Bruch
export function combineArgs(plus: readonly A[], minus: readonly A[]): A {
  let pm: PM | null = { coef: ONE, e: rat(0), letters: new Map() }
  for (const a of plus) {
    const v = pmOf(a)
    pm = v && pm ? pmMul(pm, v) : null
  }
  for (const a of minus) {
    const v = pmOf(a)
    const inv = v ? pmPow(v, rat(-1)) : null
    pm = inv && pm ? pmMul(pm, inv) : null
  }
  if (pm) return pmToA(pm)
  const top = plus.flatMap(factorsOf)
  const bottom = minus.flatMap(factorsOf)
  const t = top.length === 0 ? anum(1) : aprod(top)
  return bottom.length === 0 ? t : afrac(t, aprod(bottom))
}

// Summe aus Logarithmen derselben Basis mit Faktor ±1 (mindestens zwei, keine Zahl, keine Klammer)?
function combinable(l: L): { base: LogBase; parts: { sign: 1 | -1; arg: A }[] } | null {
  if (l.k !== 'sum' || l.terms.length < 2) return null
  const parts: { sign: 1 | -1; arg: A }[] = []
  let base: LogBase | null = null
  for (const x of l.terms) {
    if (x.l.k !== 'log' || !isOne(ratAbs(x.c))) return null
    if (base !== null && x.l.base !== base) return null
    base = x.l.base
    parts.push({ sign: ratSign(x.c) > 0 ? 1 : -1, arg: x.l.arg })
  }
  return base === null ? null : { base, parts }
}

function zusammenfassen(t: T, ctx: Ctx): T | null {
  if (!isL(t)) return null
  const combine = (l: L): L | null => {
    const c = combinable(l)
    if (!c) return null
    const plus = c.parts.filter((p) => p.sign > 0).map((p) => p.arg)
    const minus = c.parts.filter((p) => p.sign < 0).map((p) => p.arg)
    const firstMinus = c.parts.findIndex((p) => p.sign < 0)
    if (err(ctx, 'log-zus-summe', sumOk(c.parts))) return llog(c.base, asumOf(c.parts.map((p) => ({ sign: p.sign, a: p.arg }))))
    if (err(ctx, 'log-zus-minus', minus.length >= 1)) return llog(c.base, combineArgs([...plus, ...minus], []))
    if (err(ctx, 'log-zus-nenner', firstMinus >= 0 && c.parts.slice(firstMinus).some((p) => p.sign > 0))) {
      return llog(c.base, combineArgs(c.parts.slice(0, firstMinus).map((p) => p.arg), c.parts.slice(firstMinus).map((p) => p.arg)))
    }
    if (err(ctx, 'log-zus-bruch', minus.length >= 1 && plus.length >= 1)) return { k: 'lfrac', num: llog(c.base, combineArgs(plus, [])), den: llog(c.base, combineArgs(minus, [])) }
    return llog(c.base, combineArgs(plus, minus))
  }
  const walk = (l: L): L => {
    const whole = combine(l)
    if (whole) return whole
    if (l.k !== 'sum') return l
    return fromTerms(l.terms.flatMap((x) => (x.l.k === 'sum' ? place(x.c, walk(x.l)) : [x])))
  }
  return walk(t)
}

// Die Summe im Argument muss positiv sein (bei Zahlen), sonst wäre der falsche Logarithmus gar nicht definiert
function sumOk(parts: readonly { sign: 1 | -1; arg: A }[]): boolean {
  if (!parts.every((p) => p.arg.k === 'num')) return true
  return parts.reduce((s, p) => ratAdd(s, ratMul(rat(p.sign), (p.arg as { v: Rational }).v)), rat(0)).n > 0n
}

// --- e hoch … aufteilen ---

function constPower(b: LogBase, k: Rational): A {
  if (isOne(k)) return b === 'e' ? AE : anum(b)
  return abpow(b, lrat(k))
}

function aufteilen(t: T, ctx: Ctx): T | null {
  if (isL(t) || t.k !== 'bpow') return null
  const terms = termsOf(t.exp)
  if (terms.length < 2) return null
  const top: A[] = []
  const bottom: A[] = []
  const signed: { sign: 1 | -1; a: A }[] = []
  for (const x of terms) {
    const value = isConst(x) ? ratMul(x.c, (x.l as { v: Rational }).v) : x.c
    const positive = ratSign(value) > 0
    const a = isConst(x) ? constPower(t.base, ratAbs(value)) : abpow(t.base, fromTerms([term(ratAbs(x.c), x.l)]))
    ;(positive ? top : bottom).push(a)
    signed.push({ sign: positive ? 1 : -1, a })
  }
  if (err(ctx, 'log-auf-summe', true)) return asumOf(signed)
  if (err(ctx, 'log-auf-minus', bottom.length >= 1)) return aprod([...top, ...bottom])
  const tt = top.length === 0 ? anum(1) : aprod(top)
  return bottom.length === 0 ? tt : afrac(tt, aprod(bottom))
}

// --- e hoch ln auflösen ---

// Potenz-Form einer Potenz mit Logarithmus in der Hochzahl: B^k, B^{c log_B u} = u^c
function unfold(a: A, ctx: Ctx): PM | null {
  if (a.k !== 'bpow') return pmOf(a)
  const b = a.base
  if (a.exp.k === 'rat') {
    const k = a.exp.v
    if (err(ctx, 'log-umk-potenz', isInteger(k) && k.n >= 2n)) return b === 'e' ? { coef: k, e: ONE, letters: new Map() } : { coef: ratMul(k, rat(b)), e: rat(0), letters: new Map() }
    return b === 'e' ? { coef: ONE, e: k, letters: new Map() } : isInteger(k) ? { coef: ratPow(rat(b), k)!, e: rat(0), letters: new Map() } : null
  }
  const terms = termsOf(a.exp)
  if (terms.length !== 1 || terms[0].l.k !== 'log' || terms[0].l.base !== b) return null
  const { c } = terms[0]
  const u = pmOf(terms[0].l.arg)
  if (!u) return null
  if (err(ctx, 'log-umk-faktor', isInteger(c) && (c.n >= 2n || c.n <= -2n))) {
    const f = pmMul({ coef: ratAbs(c), e: rat(0), letters: new Map() }, u)
    return ratSign(c) > 0 ? f : pmPow(f, rat(-1))
  }
  if (err(ctx, 'log-umk-wurzel', !isInteger(c))) return pmPow(u, ratDiv(rat(ratSign(c)), ratAbs(c)))
  // die Hochzahl wie eine Summe aufgeteilt: e^{2 ln x} = e² · x
  const power = b === 'e' ? { coef: ONE, e: ratAbs(c), letters: new Map<string, Rational>() } : isInteger(c) ? { coef: ratPow(rat(b), ratAbs(c))!, e: rat(0), letters: new Map<string, Rational>() } : null
  if (power && err(ctx, 'log-umk-produkt', !isOne(ratAbs(c)))) {
    const f = pmMul(power, u)
    return ratSign(c) > 0 ? f : pmPow(f, rat(-1))
  }
  return pmPow(u, c)
}

function umkehr(t: T, ctx: Ctx): T | null {
  if (isL(t)) return null
  if (!containsBpow(t)) return null
  const top = t.k === 'frac' ? factorsOf(t.num) : factorsOf(t)
  const bottom = t.k === 'frac' ? factorsOf(t.den) : []
  let pm: PM | null = { coef: ONE, e: rat(0), letters: new Map() }
  for (const f of top) {
    const v = unfold(f, ctx)
    pm = v && pm ? pmMul(pm, v) : null
  }
  for (const f of bottom) {
    const v = unfold(f, ctx)
    const inv = v ? pmPow(v, rat(-1)) : null
    pm = inv && pm ? pmMul(pm, inv) : null
  }
  return pm ? pmToA(pm) : null
}

function containsBpow(a: A): boolean {
  if (a.k === 'bpow') return true
  if (a.k === 'prod') return a.fs.some(containsBpow)
  if (a.k === 'frac') return containsBpow(a.num) || containsBpow(a.den)
  return false
}

// --- Vergleich ---

const ENVS = [0, 1, 2].map((i) => {
  const env: Record<string, number> = {}
  'abcpqrstuvwxyz'.split('').forEach((l, j) => (env[l] = 0.55 + ((i * 5 + j * 3) % 17) * 0.11))
  return env
})

// Gleicher Wert: exakt, wenn beide Werte bekannt sind, sonst mit Zahlen
export function sameValue(a: T, b: T): boolean {
  const u = valueOf(a)
  const v = valueOf(b)
  if (u && v) return lvEquals(u, v)
  const ea = tExpr(a)
  const eb = tExpr(b)
  return ENVS.every((env) => {
    const x = evaluate(ea, env)
    const y = evaluate(eb, env)
    return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x), Math.abs(y))
  })
}

// --- Schritte ---

type Transform = (t: T, ctx: Ctx) => T | null

const baseLetter = (b: LogBase): string => (b === 'e' ? 'e' : `${b}`)

function baseOf(t: T): LogBase {
  if (!isL(t)) return t.k === 'bpow' ? t.base : 'e'
  return baseOfSum(t) ?? 'e'
}

const TEXTS: Readonly<Record<LogStepKind, { readonly title: string; readonly question: (b: LogBase) => string }>> = {
  zerlegen: { title: 'Zerlegen', question: () => 'Zerlege den Logarithmus von Produkt und Bruch in eine Summe' },
  vorziehen: { title: 'Hochzahl vorziehen', question: () => 'Ziehe Hochzahlen und Wurzeln als Faktor vor den Logarithmus' },
  zahlen: { title: 'Logarithmus einer Zahl', question: () => 'Rechne die Logarithmen der Zahlen aus' },
  ausmultiplizieren: { title: 'Klammer auflösen', question: () => 'Löse die Klammer auf' },
  sammeln: { title: 'Zusammenfassen', question: () => 'Fasse gleiche Logarithmen und die Zahlen zusammen' },
  alslog: { title: 'Zahl als Logarithmus', question: (b) => `Schreibe die Zahl als Logarithmus zur Basis $${baseLetter(b)}$` },
  hineinziehen: { title: 'Faktor als Hochzahl', question: () => 'Schreibe die Faktoren vor den Logarithmen als Hochzahl' },
  zusammenfassen: { title: 'Zu einem Logarithmus', question: () => 'Fasse zu einem Logarithmus zusammen' },
  // Buchstaben m und k in der Regel (a und b kommen in Aufgaben vor); die Aufgabe steht nach dem ersten „: $“ (eigene Zeile)
  aufteilen: { title: 'Potenz aufteilen', question: (b) => `Teile die Potenz auf (mit $${baseLetter(b)}^{m + k} = ${baseLetter(b)}^{m} \\cdot ${baseLetter(b)}^{k}$ und $${baseLetter(b)}^{m - k} = \\frac{${baseLetter(b)}^{m}}{${baseLetter(b)}^{k}}$)` },
  umkehr: { title: 'Potenz und Logarithmus', question: (b) => `Wende $${baseLetter(b)}^{k ${logName(b)} u} = u^{k}$ an` },
}

const RULES_OF = (kind: LogStepKind): readonly string[] => LOG_ERROR_RULES.filter((r) => r.step === kind).map((r) => r.id)

function makeStep(kind: LogStepKind, index: number, before: T, transform: Transform, used: T[]): LStep | null {
  const whole = transform(before, { mode: null, applied: false })
  if (!whole || tLatex(whole) === tLatex(before)) return null
  const correct = tLatex(whole)
  const wrongs: LWrong[] = []
  const latexes = new Set([correct])
  for (const rule of RULES_OF(kind)) {
    const ctx: Ctx = { mode: rule, applied: false }
    const w = transform(before, ctx)
    if (!w || !ctx.applied) continue
    const latex = tLatex(w)
    if (latexes.has(latex) || sameValue(w, whole) || used.some((u) => sameValue(u, w))) continue
    latexes.add(latex)
    wrongs.push({ rule, latex, whole: w })
    used.push(w)
  }
  const b = baseOf(before)
  return { kind, id: `${index + 1}-${kind}`, title: TEXTS[kind].title, question: `${TEXTS[kind].question(b)}: $${tLatex(before)}$`, before: tLatex(before), correct, whole, wrongs }
}

// Logarithmen einzeln ausrechnen: Antwort ist der Wert, falsche Antworten die typischen falschen Werte
function valueStep(index: number, before: T, used: T[]): LStep | null {
  const evaluated: Evaluated[] = []
  const whole = zahlen(1, evaluated)(before, { mode: null, applied: false })
  if (!whole || evaluated.length === 0) return null
  const { log, value } = evaluated[0]
  const wrongs: LWrong[] = []
  for (const m of numberMistakes(log.base, log.arg, value)) {
    const w = zahlen(1)(before, { mode: m.rule, applied: false })
    if (!w || used.some((u) => sameValue(u, w)) || wrongs.some((x) => x.latex === ratLatex(m.value))) continue
    wrongs.push({ rule: m.rule, latex: ratLatex(m.value), whole: w })
    used.push(w)
  }
  const logLatex = lLatex(log)
  return { kind: 'zahlen', id: `${index + 1}-wert`, title: 'Logarithmus einer Zahl', question: `Rechne aus: $${logLatex}$`, before: logLatex, correct: ratLatex(value), whole, wrongs, part: true }
}

const ROUTES: Readonly<Record<Exclude<LogRoute, 'werte'>, readonly (readonly [LogStepKind, Transform])[]>> = {
  zerlegen: [
    ['vorziehen', vorziehen(true)],
    ['zerlegen', zerlegen],
    ['vorziehen', vorziehen(false)],
    ['zahlen', zahlen()],
    ['ausmultiplizieren', ausmultiplizieren],
    ['sammeln', sammeln],
  ],
  zusammen: [
    ['alslog', alslog],
    ['hineinziehen', hineinziehen],
    ['zusammenfassen', zusammenfassen],
    ['zahlen', zahlen()],
  ],
  umkehr: [
    ['aufteilen', aufteilen],
    ['umkehr', umkehr],
  ],
}

export function solveLog(root: T, route: LogRoute): LogSolution {
  const steps: LStep[] = []
  const used: T[] = []
  let current = root
  for (let guard = 0; guard < 12; guard++) {
    let step: LStep | null = null
    if (route === 'werte') step = valueStep(steps.length, current, used)
    else {
      for (const [kind, transform] of ROUTES[route]) {
        step = makeStep(kind, steps.length, current, transform, used)
        if (step) break
      }
    }
    if (!step) break
    steps.push(step)
    current = step.whole
  }
  return { steps, result: current }
}
