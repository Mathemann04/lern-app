import { type Rational, ONE, isInteger, isOne, isZero, rat, ratAdd, ratDiv, ratMul, ratNeg, ratSign } from '../rational.ts'
import type { RootStepKind } from './errorRules.ts'
import {
  type Fac,
  type Flat,
  type Mono,
  type Val,
  extractInt,
  factorize,
  flatLatex,
  fnum,
  fpow,
  froot,
  gcdOf,
  isPrime,
  monoFacs,
  monoInv,
  monoMul,
  monoOf,
  powerForm,
  productLatex,
  ratLatex,
  rootForm,
  valEquals,
  valueOf,
} from './term.ts'

// Rechenweg der Wurzelgesetze (M13 Schritt 5c-2b). Zwei Wege, je nach Aufgabe:
// Wurzelweg (gleicher Wurzelexponent): 1. unter eine Wurzel schreiben, 2. teilweise Wurzel ziehen, 3. Nenner rational machen
//   (erweitern), 4. kürzen.
// Potenzweg (Wurzeln als Potenzen): Wurzeln von innen nach außen als Potenzen schreiben, Klammern auflösen, Zahlen als Potenzen
//   ihrer Primzahl, je Basis zusammenfassen (Hochzahlen sind Brüche), zum Schluss die verlangte Form (Potenz ohne negative
//   Hochzahl, Zahl oder Wurzel).
// Jede Antwort ist der ganze Term nach dem Schritt; jede falsche Antwort ist ein typischer Fehler an genau dieser Stelle (whole: der
// ganze Term danach, für den Vergleich im freien Modus und die Tests).

export type RootRoute = 'potenz' | 'wurzel'
// Verlangte Endform: Potenz (ohne Wurzeln), Wurzel (Nenner ohne Wurzel), Zahl (ohne Buchstaben, wie Wurzel)
export type RootTarget = 'potenz' | 'wurzel' | 'zahl'

// whole: der ganze Term nach dem Schritt (Flat bei Produkten und Brüchen, SExpr bei Summen mit Wurzeln, sumTerm.ts)
export type RWrong<T = Flat> = { readonly rule: string; readonly latex: string; readonly whole: T }

export type RStep<T = Flat> = {
  readonly id: string
  readonly kind: RootStepKind
  readonly title: string
  readonly question: string
  readonly before: string
  readonly correct: string
  readonly wrongs: readonly RWrong<T>[]
  readonly whole: T
  // Nebenrechnung für die Erklärung (LaTeX), z. B. „\sqrt{72} = \sqrt{36 \cdot 2} = 6\sqrt{2}“ oder die Hochzahlen
  readonly detail?: string
  readonly target: RootTarget
}

export type RootSolution<T = Flat> = { readonly steps: readonly RStep<T>[]; readonly result: T }

// --- Schritt bauen: falsche Antworten mit anderem Wert, jede Formel nur einmal ---

type Candidate = { readonly rule: string; readonly make: () => Flat | null }

// Wurzelexponenten über 12 schreibt niemand: solche falschen Antworten fallen weg
export const MAX_ROOT_INDEX = 12
export const maxRootIndex = (latex: string) => Math.max(2, ...[...latex.matchAll(/\\sqrt\[(\d+)\]/g)].map((m) => Number(m[1])))

// used: Werte der falschen Antworten aus früheren Schritten derselben Aufgabe. Jeder falsche Wert gehört so zu genau einem Fehler,
// und der freie Modus nennt bei einer Eingabe denselben Fehler wie der geführte.
function buildStep(kind: RootStepKind, index: number, before: Flat, after: Flat, candidates: readonly Candidate[], target: RootTarget, used: Val[], detail?: string): RStep {
  const correct = flatLatex(after)
  const value = valueOf(after)
  const seen: Val[] = [value, ...used]
  const latexSeen = new Set([correct, flatLatex(before)])
  const wrongs: RWrong[] = []
  for (const c of candidates) {
    let whole: Flat | null
    try {
      whole = c.make()
    } catch {
      continue
    }
    if (!whole) continue
    let v: Val
    try {
      v = valueOf(whole)
    } catch {
      continue
    }
    const latex = flatLatex(whole)
    if (latexSeen.has(latex) || seen.some((s) => valEquals(s, v)) || maxRootIndex(latex) > MAX_ROOT_INDEX) continue
    seen.push(v)
    used.push(v)
    latexSeen.add(latex)
    wrongs.push({ rule: c.rule, latex, whole })
  }
  const { title, question } = TEXTS[kind](target)
  return { id: `${kind}-${index + 1}`, kind, title, question: `${question}: $${flatLatex(before)}$`, before: flatLatex(before), correct, wrongs, whole: after, detail, target }
}

export const TEXTS: Readonly<Record<RootStepKind, (target: RootTarget) => { title: string; question: string }>> = {
  potenz: () => ({ title: 'Wurzeln als Potenzen', question: 'Schreibe die Wurzeln als Potenzen' }),
  zusammenfassen: () => ({ title: 'Hochzahlen zusammenfassen', question: 'Fasse die Potenzen mit gleicher Basis zusammen' }),
  klammer: () => ({ title: 'Klammer auflösen', question: 'Löse die Klammer mit der Hochzahl auf' }),
  basis: () => ({ title: 'Zahlen als Potenzen', question: 'Schreibe die Zahlen als Potenzen ihrer Primzahl' }),
  ergebnis: (target) =>
    target === 'potenz'
      ? { title: 'Ohne negative Hochzahl', question: 'Schreibe das Ergebnis ohne negative Hochzahlen' }
      : target === 'zahl'
        ? { title: 'Ausrechnen', question: 'Rechne das Ergebnis aus' }
        : { title: 'Als Wurzel schreiben', question: 'Schreibe das Ergebnis mit einer Wurzel, im Nenner ohne Wurzel' },
  eine: () => ({ title: 'Unter eine Wurzel', question: 'Schreibe die Wurzeln als eine Wurzel und rechne unter der Wurzel aus' }),
  ziehen: () => ({ title: 'Teilweise Wurzel ziehen', question: 'Ziehe die Wurzel, so weit es geht' }),
  erweitern: () => ({ title: 'Nenner rational machen', question: 'Erweitere so, dass im Nenner keine Wurzel mehr steht' }),
  kuerzen: () => ({ title: 'Kürzen', question: 'Kürze' }),
  gleichartig: () => ({ title: 'Gleichartige Wurzeln zusammenfassen', question: 'Fasse gleichartige Wurzeln und die Zahlen zusammen' }),
  ausmultiplizieren: () => ({ title: 'Ausmultiplizieren', question: 'Multipliziere die Klammern aus' }),
  gegenstueck: () => ({ title: 'Mit dem Gegenstück erweitern', question: 'Erweitere mit dem Gegenstück des Nenners' }),
  ausklammern: () => ({ title: 'Unter der Wurzel ausklammern', question: 'Klammere unter der Wurzel aus' }),
}

// ====================================================================================================================
// Potenzweg
// ====================================================================================================================

const facs = (t: Flat) => [...t.top, ...t.bot]

export function anyRoot(t: Flat): boolean {
  return facs(t).some((f) => f.kind === 'root' || (f.kind === 'paren' && anyRoot(f.inner)))
}

function anyParen(t: Flat): boolean {
  return facs(t).some((f) => f.kind === 'paren' || (f.kind === 'root' && anyParen(f.inner)))
}

const baseKeyOf = (f: Fac): string | null => (f.kind === 'pow' ? (typeof f.base === 'string' ? `L:${f.base}` : `P:${f.base}`) : null)

function hasDuplicatesHere(t: Flat): boolean {
  const keys = facs(t).map(baseKeyOf).filter((k): k is string => k !== null)
  return new Set(keys).size < keys.length
}

function hasDuplicates(t: Flat): boolean {
  return hasDuplicatesHere(t) || facs(t).some((f) => (f.kind === 'root' || f.kind === 'paren') && hasDuplicates(f.inner))
}

// Gibt es eine innerste Wurzel, unter der dieselbe Basis mehrmals steht (nach dem Umschreiben der inneren Wurzel)?
function innermostWithDuplicates(t: Flat): boolean {
  return facs(t).some((f) => (f.kind === 'root' && !anyRoot(f.inner) && hasDuplicatesHere(f.inner)) || ((f.kind === 'root' || f.kind === 'paren') && innermostWithDuplicates(f.inner)))
}

function hasCompositeBase(t: Flat): boolean {
  return facs(t).some((f) => (f.kind === 'pow' && typeof f.base !== 'string' && !isPrime(f.base)) || ((f.kind === 'root' || f.kind === 'paren') && hasCompositeBase(f.inner)))
}

// --- Wurzeln als Potenzen ---

type PotMode = 'ok' | 'kehrwert' | 'minus' | 'hoch' | 'zahl' | 'teil'

// Faktor unter einer Wurzel mit Index k als Potenz
function rootFactor(g: Fac, k: number, mode: PotMode, first: boolean): Fac {
  const r = rat(1, k)
  if (mode === 'teil' && !first) return g
  if (g.kind === 'num') {
    if (mode === 'zahl') return g
    if (mode === 'kehrwert') return fpow(g.value, rat(k))
    if (mode === 'minus') return fpow(g.value, ratNeg(r))
    return fpow(g.value, r)
  }
  if (g.kind === 'pow') {
    if (mode === 'zahl' && typeof g.base !== 'string') return g
    if (mode === 'kehrwert') return isZero(g.exp) ? g : fpow(g.base, ratDiv(rat(k), g.exp))
    if (mode === 'minus') return fpow(g.base, ratNeg(ratMul(g.exp, r)))
    if (mode === 'hoch') return fpow(g.base, r)
    return fpow(g.base, ratMul(g.exp, r))
  }
  if (g.kind === 'paren') return { kind: 'paren', inner: g.inner, exp: ratMul(g.exp, r) }
  throw new Error('Wurzel in der innersten Wurzel')
}

function convertRoots(t: Flat, mode: PotMode): Flat {
  const top: Fac[] = []
  const bot: Fac[] = []
  const put = (side: 'top' | 'bot', f: Fac) => (side === 'top' ? top : bot).push(f)
  const other = (side: 'top' | 'bot') => (side === 'top' ? 'bot' : 'top')
  for (const side of ['top', 'bot'] as const) {
    for (const f of t[side]) {
      if (f.kind === 'root') {
        if (anyRoot(f.inner)) put(side, { kind: 'root', index: f.index, inner: convertRoots(f.inner, mode) })
        else {
          if (f.inner.sign < 0) throw new Error('Wurzel aus negativer Zahl')
          f.inner.top.forEach((g, i) => put(side, rootFactor(g, f.index, mode, i === 0)))
          f.inner.bot.forEach((g) => put(other(side), rootFactor(g, f.index, mode, false)))
        }
      } else if (f.kind === 'paren' && anyRoot(f.inner)) put(side, { kind: 'paren', inner: convertRoots(f.inner, mode), exp: f.exp })
      else put(side, f)
    }
  }
  return { sign: t.sign, top, bot }
}

// innerste Wurzeln mit dem Fehler; null, wenn der Fehler hier nicht vorkommen kann
function potenzWrong(t: Flat, mode: PotMode): Flat | null {
  const applies = (f: Flat): boolean =>
    facs(f).some((g) => {
      if (g.kind === 'paren') return applies(g.inner)
      if (g.kind !== 'root') return false
      if (anyRoot(g.inner)) return applies(g.inner)
      const inner = facs(g.inner)
      if (mode === 'zahl') return inner.some((h) => h.kind === 'num' || (h.kind === 'pow' && typeof h.base !== 'string'))
      if (mode === 'teil') return inner.length >= 2
      if (mode === 'hoch') return inner.some((h) => h.kind === 'pow' && !isOne(h.exp))
      return true
    })
  return applies(t) ? convertRoots(t, mode) : null
}

// --- Klammern auflösen ---

type ParenMode = 'ok' | 'addiert' | 'teil' | 'zahl'

// Faktor hoch e; Zahlen mit ganzer Hochzahl werden ausgerechnet (negative Hochzahl: auf die andere Seite)
function raiseInto(g: Fac, e: Rational, mode: ParenMode, first: boolean, same: Fac[], opposite: Fac[]) {
  if (mode === 'teil' && !first) {
    same.push(g)
    return
  }
  if (g.kind === 'num') {
    if (mode === 'zahl') same.push(g)
    else if (isInteger(e)) {
      if (e.n >= 0n) same.push(fnum(g.value ** e.n))
      else opposite.push(fnum(g.value ** -e.n))
    } else same.push(fpow(g.value, e))
    return
  }
  if (g.kind === 'pow') {
    if (mode === 'zahl' && typeof g.base !== 'string') {
      same.push(g)
      return
    }
    same.push(fpow(g.base, mode === 'addiert' ? ratAdd(g.exp, e) : ratMul(g.exp, e)))
    return
  }
  if (g.kind === 'paren') {
    same.push({ kind: 'paren', inner: g.inner, exp: ratMul(g.exp, e) })
    return
  }
  throw new Error('Wurzel in einer Klammer beim Auflösen')
}

// löst die innerste Klammer (in Leserichtung) auf; null, wenn es keine gibt
function expandParen(t: Flat, mode: ParenMode): { flat: Flat; done: boolean } {
  const top: Fac[] = []
  const bot: Fac[] = []
  let done = false
  for (const side of ['top', 'bot'] as const) {
    const same = side === 'top' ? top : bot
    const opposite = side === 'top' ? bot : top
    for (const f of t[side]) {
      if (done || f.kind !== 'paren') {
        same.push(f)
        continue
      }
      if (anyParen(f.inner)) {
        const inner = expandParen(f.inner, mode)
        same.push({ kind: 'paren', inner: inner.flat, exp: f.exp })
        done = inner.done
        continue
      }
      if (f.inner.sign < 0) throw new Error('negative Basis in der Klammer')
      f.inner.top.forEach((g, i) => raiseInto(g, f.exp, mode, i === 0, same, opposite))
      f.inner.bot.forEach((g) => raiseInto(g, f.exp, mode, false, opposite, same))
      done = true
    }
  }
  return { flat: { sign: t.sign, top, bot }, done }
}

function parenApplies(t: Flat, mode: ParenMode): boolean {
  for (const f of facs(t)) {
    if (f.kind !== 'paren') continue
    if (anyParen(f.inner)) return parenApplies(f.inner, mode)
    const inner = facs(f.inner)
    if (mode === 'teil') return inner.length >= 2
    if (mode === 'zahl') return inner.some((g) => g.kind === 'num' || (g.kind === 'pow' && typeof g.base !== 'string'))
    return inner.some((g) => g.kind === 'pow')
  }
  return false
}

// --- Zahlen als Potenzen ihrer Primzahl ---

type BasisMode = 'ok' | 'hoch' | 'addiert' | 'mal'

function rewriteBases(t: Flat, mode: BasisMode): { flat: Flat; applied: boolean } {
  let applied = false
  const top: Fac[] = []
  const bot: Fac[] = []
  for (const side of ['top', 'bot'] as const) {
    const same = side === 'top' ? top : bot
    const opposite = side === 'top' ? bot : top
    for (const f of t[side]) {
      if (f.kind === 'root' || f.kind === 'paren') {
        const inner = rewriteBases(f.inner, mode)
        applied ||= inner.applied
        same.push(f.kind === 'root' ? { ...f, inner: inner.flat } : { ...f, inner: inner.flat })
        continue
      }
      if (f.kind !== 'pow' || typeof f.base === 'string' || isPrime(f.base)) {
        same.push(f)
        continue
      }
      const parts = factorize(f.base)
      if (parts.length === 1 && mode !== 'ok') {
        const [p, j] = parts[0]
        if (mode === 'hoch') same.push(fpow(p, f.exp))
        else if (mode === 'addiert') same.push(fpow(p, ratAdd(rat(j), f.exp)))
        else {
          // Basis mal Hochzahl (nur bei positiver Hochzahl)
          if (ratSign(f.exp) < 0) {
            same.push(fpow(p, ratMul(rat(j), f.exp)))
            continue
          }
          const product = ratMul(rat(f.base), f.exp)
          same.push(fnum(product.n))
          if (product.d !== 1n) opposite.push(fnum(product.d))
        }
        applied = true
        continue
      }
      for (const [p, j] of parts) same.push(fpow(p, ratMul(rat(j), f.exp)))
    }
  }
  return { flat: { sign: t.sign, top, bot }, applied }
}

// --- Zusammenfassen je Basis ---

type ZusMode = 'ok' | 'bruch' | 'gleichnamig' | 'mal' | 'nennerplus'

type Term = { readonly sign: 1 | -1; readonly e: Rational }

const sumTerms = (terms: readonly Term[]) => terms.reduce((s, t) => ratAdd(s, t.sign > 0 ? t.e : ratNeg(t.e)), rat(0))

// Hochzahl nach dem Fehler; null, wenn der Fehler bei diesen Hochzahlen nicht vorkommt
function wrongExponent(terms: readonly Term[], mode: ZusMode): Rational | null {
  if (mode === 'ok') return sumTerms(terms)
  if (mode === 'bruch') {
    if (terms.every((t) => isInteger(t.e))) return null
    const numer = terms.reduce((s, t) => s + BigInt(t.sign) * t.e.n, 0n)
    const denom = terms.reduce((s, t) => s + t.e.d, 0n)
    return rat(numer, denom)
  }
  if (mode === 'gleichnamig') {
    const dens = new Set(terms.map((t) => t.e.d))
    if (dens.size < 2) return null
    const l = [...dens].reduce((a, b) => (a / gcdOf(a, b)) * b, 1n)
    return rat(terms.reduce((s, t) => s + BigInt(t.sign) * t.e.n, 0n), l)
  }
  if (mode === 'mal') {
    let r: Rational = ONE
    for (const t of terms) {
      if (t.sign > 0) r = ratMul(r, t.e)
      else {
        if (isZero(t.e)) return null
        r = ratDiv(r, t.e)
      }
    }
    return r
  }
  // nennerplus: Hochzahl aus dem Nenner addiert
  if (terms.every((t) => t.sign > 0)) return null
  return terms.reduce((s, t) => ratAdd(s, t.e), rat(0))
}

const termLatex = (t: Term, first: boolean) => {
  const body = ratSign(t.e) < 0 ? `\\left(${ratLatex(t.e)}\\right)` : ratLatex(t.e)
  if (first) return t.sign < 0 ? `-${body}` : body
  return `${t.sign < 0 ? ' - ' : ' + '}${body}`
}

function combineFlat(t: Flat, mode: ZusMode, calcs: string[]): { flat: Flat; applied: boolean } {
  let applied = false
  // zuerst innen
  const inner = (f: Fac): Fac => {
    if (f.kind !== 'root' && f.kind !== 'paren') return f
    const r = combineFlat(f.inner, mode, calcs)
    applied ||= r.applied
    return { ...f, inner: r.flat }
  }
  const top0 = t.top.map(inner)
  const bot0 = t.bot.map(inner)
  const groups = new Map<string, { top: number[]; bot: number[] }>()
  top0.forEach((f, i) => {
    const key = baseKeyOf(f)
    if (key) groups.set(key, { top: [...(groups.get(key)?.top ?? []), i], bot: groups.get(key)?.bot ?? [] })
  })
  bot0.forEach((f, i) => {
    const key = baseKeyOf(f)
    if (key) groups.set(key, { top: groups.get(key)?.top ?? [], bot: [...(groups.get(key)?.bot ?? []), i] })
  })
  const replaceTop = new Map<number, Fac | null>()
  const replaceBot = new Map<number, Fac | null>()
  for (const g of groups.values()) {
    if (g.top.length + g.bot.length < 2) continue
    const sample = (g.top.length > 0 ? top0[g.top[0]] : bot0[g.bot[0]]) as Extract<Fac, { kind: 'pow' }>
    const inTop = g.top.length > 0
    const expOf = (f: Fac) => (f as Extract<Fac, { kind: 'pow' }>).exp
    // steht etwas oben: oben zusammenfassen (oben addieren, unten abziehen); steht alles unten: dort addieren
    const terms: Term[] = inTop
      ? [...g.top.map((i) => ({ sign: 1 as const, e: expOf(top0[i]) })), ...g.bot.map((i) => ({ sign: -1 as const, e: expOf(bot0[i]) }))]
      : g.bot.map((i) => ({ sign: 1 as const, e: expOf(bot0[i]) }))
    const correct = sumTerms(terms)
    const wrong = mode === 'ok' ? null : wrongExponent(terms, mode)
    if (mode === 'ok') {
      applied = true
      calcs.push(`${terms.map((x, i) => termLatex(x, i === 0)).join('')} = ${ratLatex(correct)}`)
    } else if (wrong) applied = true
    const exp = wrong ?? correct
    const merged: Fac | null = isZero(exp) ? null : fpow(sample.base, exp)
    if (inTop) {
      replaceTop.set(g.top[0], merged)
      g.top.slice(1).forEach((i) => replaceTop.set(i, null))
      g.bot.forEach((i) => replaceBot.set(i, null))
    } else {
      replaceBot.set(g.bot[0], merged)
      g.bot.slice(1).forEach((i) => replaceBot.set(i, null))
    }
  }
  const pick = (list: Fac[], rep: Map<number, Fac | null>) => list.flatMap((f, i) => (rep.has(i) ? (rep.get(i) ? [rep.get(i)!] : []) : [f]))
  return { flat: { sign: t.sign, top: pick(top0, replaceTop), bot: pick(bot0, replaceBot) }, applied }
}

// --- Ergebnis in der verlangten Form ---

const formOf = (target: RootTarget) => (target === 'potenz' ? powerForm : rootForm)

function mapExps(v: Val, f: (key: string, e: Rational) => Rational | null): Val | null {
  let changed = false
  const exps = new Map<string, Rational>()
  for (const [key, e] of v.exps) {
    const r = f(key, e)
    if (r === null) exps.set(key, e)
    else {
      changed = true
      if (!isZero(r)) exps.set(key, r)
    }
  }
  return changed ? { sign: v.sign, exps } : null
}

// Basen, die oben mit negativer Hochzahl dastehen (nur bei ihnen kann man das Minus falsch lesen oder übersehen)
function shownNegative(cur: Flat): Set<string> {
  const keys = new Set<string>()
  for (const f of cur.top) {
    if (f.kind !== 'pow' || ratSign(f.exp) >= 0) continue
    if (typeof f.base === 'string') keys.add(`L:${f.base}`)
    else for (const [p] of factorize(f.base)) keys.add(`P:${p}`)
  }
  return keys
}

function ergebnisCandidates(v: Val, target: RootTarget, cur: Flat): Candidate[] {
  const out: Candidate[] = []
  const form = formOf(target)
  const shown = shownNegative(cur)
  const negatives = [...v.exps].some(([key, e]) => ratSign(e) < 0 && shown.has(key))
  if (negatives) {
    const flipped = () => mapExps(v, (key, e) => (ratSign(e) < 0 && shown.has(key) ? ratNeg(e) : null))
    out.push({
      rule: 'wg-erg-negativ-minus',
      make: () => {
        const w = flipped()
        return w ? form({ ...w, sign: (-w.sign) as 1 | -1 }) : null
      },
    })
    out.push({ rule: 'wg-erg-negativ-weg', make: () => (flipped() ? form(flipped()!) : null) })
  }
  if (target === 'zahl') {
    out.push({
      rule: 'wg-erg-mal-hoch',
      make: () => {
        // p^e als p · e ausgerechnet
        let w: Val = { sign: v.sign, exps: new Map() }
        let changed = false
        for (const [key, e] of v.exps) {
          const abs = ratSign(e) < 0 ? ratNeg(e) : e
          if (key.startsWith('P:') && isInteger(abs) && abs.n >= 2n) {
            changed = true
            w = mulVal(w, monoValue(BigInt(key.slice(2)) * abs.n, ratSign(e) < 0))
          } else w = mulVal(w, { sign: 1, exps: new Map([[key, e]]) })
        }
        return changed ? rootForm(w) : null
      },
    })
  }
  if (target !== 'potenz' && [...v.exps.values()].some((e) => !isInteger(e))) {
    out.push({ rule: 'wg-erg-kehrwert', make: () => mapToForm(v, (_k, e) => (isInteger(e) ? null : ratDiv(ONE, e)), rootForm) })
    out.push({ rule: 'wg-erg-hoch-vergessen', make: () => mapToForm(v, (_k, e) => (isInteger(e) || e.n === 1n || e.n === -1n ? null : rat(ratSign(e), e.d)), rootForm) })
  }
  return out
}

function mapToForm(v: Val, f: (key: string, e: Rational) => Rational | null, form: (v: Val) => Flat): Flat | null {
  const w = mapExps(v, f)
  return w ? form(w) : null
}

function monoValue(n: bigint, inverse: boolean): Val {
  const exps = new Map<string, Rational>()
  for (const [p, k] of factorize(n)) exps.set(`P:${p}`, rat(inverse ? -k : k))
  return { sign: 1, exps }
}

function mulVal(a: Val, b: Val): Val {
  const exps = new Map(a.exps)
  for (const [key, e] of b.exps) {
    const s = ratAdd(exps.get(key) ?? rat(0), e)
    if (isZero(s)) exps.delete(key)
    else exps.set(key, s)
  }
  return { sign: (a.sign * b.sign) as 1 | -1, exps }
}

export function solvePowerRoute(root: Flat, target: RootTarget): RootSolution {
  const steps: RStep[] = []
  const used: Val[] = []
  let cur = root
  for (let guard = 0; guard < 12; guard++) {
    const i = steps.length
    if (innermostWithDuplicates(cur) || (!anyRoot(cur) && !anyParen(cur) && !hasCompositeBase(cur) && hasDuplicates(cur))) {
      const calcs: string[] = []
      const after = combineFlat(cur, 'ok', calcs).flat
      const before = cur
      const modes: ZusMode[] = ['bruch', 'gleichnamig', 'mal', 'nennerplus']
      const candidates = modes.map((m) => ({ rule: `wg-zus-${m}`, make: () => (combineFlat(before, m, []).applied ? combineFlat(before, m, []).flat : null) }))
      steps.push(buildStep('zusammenfassen', i, before, after, candidates, target, used, calcs.join(',\\quad ')))
      cur = after
      continue
    }
    if (anyRoot(cur)) {
      const before = cur
      const after = convertRoots(cur, 'ok')
      const modes: PotMode[] = ['kehrwert', 'minus', 'hoch', 'zahl', 'teil']
      const candidates = modes.map((m) => ({ rule: `wg-pot-${m}`, make: () => potenzWrong(before, m) }))
      steps.push(buildStep('potenz', i, before, after, candidates, target, used))
      cur = after
      continue
    }
    if (anyParen(cur)) {
      const before = cur
      const after = expandParen(cur, 'ok').flat
      const modes: ParenMode[] = ['addiert', 'teil', 'zahl']
      const candidates = modes.map((m) => ({ rule: `wg-klammer-${m}`, make: () => (parenApplies(before, m) ? expandParen(before, m).flat : null) }))
      steps.push(buildStep('klammer', i, before, after, candidates, target, used))
      cur = after
      continue
    }
    if (hasCompositeBase(cur)) {
      const before = cur
      const after = rewriteBases(cur, 'ok').flat
      const modes: BasisMode[] = ['hoch', 'addiert', 'mal']
      const candidates = modes.map((m) => ({ rule: `wg-basis-${m}`, make: () => (rewriteBases(before, m).applied ? rewriteBases(before, m).flat : null) }))
      steps.push(buildStep('basis', i, before, after, candidates, target, used))
      cur = after
      continue
    }
    break
  }
  const value = valueOf(cur)
  const result = formOf(target)(value)
  if (flatLatex(result) !== flatLatex(cur)) {
    steps.push(buildStep('ergebnis', steps.length, cur, result, ergebnisCandidates(value, target, cur), target, used))
  }
  return { steps, result }
}

// ====================================================================================================================
// Wurzelweg (alle Wurzeln mit demselben Wurzelexponenten)
// ====================================================================================================================

// Teil außerhalb der Wurzeln: Zahl und Buchstaben mit positiven Hochzahlen (oben bzw. unten, ungekürzt)
type Part = { readonly n: bigint; readonly letters: ReadonlyMap<string, bigint> }
type RootItem = { readonly index: number; readonly rad: Mono; readonly place: 'top' | 'bot' }
type RState = { readonly sign: 1 | -1; readonly top: Part; readonly bot: Part; readonly roots: readonly RootItem[] }

const ONE_PART: Part = { n: 1n, letters: new Map() }

function partMul(a: Part, n: bigint, letters: ReadonlyMap<string, bigint> = new Map()): Part {
  const m = new Map(a.letters)
  for (const [l, e] of letters) if (e !== 0n) m.set(l, (m.get(l) ?? 0n) + e)
  return { n: a.n * n, letters: m }
}

// Monom auf die beiden Teile verteilen (positive Hochzahlen oben, negative unten)
function withMono(s: RState, m: Mono): RState {
  const up = new Map([...m.letters].filter(([, e]) => e > 0n))
  const down = new Map([...m.letters].filter(([, e]) => e < 0n).map(([l, e]) => [l, -e]))
  return { ...s, top: partMul(s.top, m.num, up), bot: partMul(s.bot, m.den, down) }
}

function toRState(t: Flat): RState {
  let s: RState = { sign: t.sign, top: ONE_PART, bot: ONE_PART, roots: [] }
  const roots: RootItem[] = []
  for (const side of ['top', 'bot'] as const) {
    for (const f of t[side]) {
      if (f.kind === 'root') {
        const rad = monoOf(f.inner)
        if (!rad || f.inner.sign < 0) throw new Error('Radikand ist kein Monom')
        roots.push({ index: f.index, rad, place: side })
        continue
      }
      const m = monoOf({ sign: 1, top: [f], bot: [] })
      if (!m) throw new Error('Faktor außerhalb ist kein Monom')
      s = withMono(s, side === 'top' ? m : monoInv(m))
    }
  }
  return { ...s, roots }
}

function partFacs(p: Part): Fac[] {
  return [...(p.n !== 1n ? [fnum(p.n)] : []), ...[...p.letters.keys()].sort().flatMap((l) => (p.letters.get(l)! > 0n ? [fpow(l, rat(p.letters.get(l)!))] : []))]
}

function radFac(r: RootItem): Fac {
  const { top, bot } = monoFacs(r.rad)
  return froot(r.index, top, bot)
}

function fromRState(s: RState): Flat {
  return {
    sign: s.sign,
    top: [...partFacs(s.top), ...s.roots.filter((r) => r.place === 'top').map(radFac)],
    bot: [...partFacs(s.bot), ...s.roots.filter((r) => r.place === 'bot').map(radFac)],
  }
}

const monoOfParts = (num: bigint, letters: ReadonlyMap<string, bigint>): Mono => ({ num, den: 1n, letters })

// --- Unter eine Wurzel ---

type EineMode = 'ok' | 'plus' | 'ohne' | 'index' | 'koeff' | 'mal'

function eine(s: RState, mode: EineMode): RState | null {
  const k = s.roots[0].index
  const allBot = s.roots.every((r) => r.place === 'bot')
  const allTop = s.roots.every((r) => r.place === 'top')
  let rad: Mono = { num: 1n, den: 1n, letters: new Map() }
  for (const r of s.roots) rad = monoMul(rad, allBot || r.place === 'top' ? r.rad : monoInv(r.rad))
  const place: 'top' | 'bot' = allBot ? 'bot' : 'top'
  let state: RState = s
  if (mode === 'plus') {
    // nur bei Zahlen: Radikanden addiert bzw. abgezogen
    if (s.roots.some((r) => r.rad.den !== 1n || r.rad.letters.size > 0)) return null
    const sum = s.roots.reduce((acc, r) => acc + (allBot || r.place === 'top' ? r.rad.num : -r.rad.num), 0n)
    if (sum <= 0n) return null
    rad = { num: sum, den: 1n, letters: new Map() }
  }
  if (mode === 'ohne') {
    // Wurzel weggelassen: der Radikand steht ohne Wurzel da
    const st = place === 'top' ? withMono({ ...s, roots: [] }, rad) : withMono({ ...s, roots: [] }, monoInv(rad))
    return st
  }
  if (mode === 'index' && !(allTop || allBot)) return null
  if (mode === 'mal') {
    // beim Teilen die Radikanden malgenommen
    if (allTop || allBot) return null
    rad = s.roots.reduce<Mono>((acc, r) => monoMul(acc, r.rad), { num: 1n, den: 1n, letters: new Map() })
  }
  if (mode === 'koeff') {
    if (place !== 'top' || s.top.n === 1n) return null
    rad = monoMul(rad, { num: s.top.n, den: 1n, letters: new Map() })
    state = { ...s, top: { n: 1n, letters: s.top.letters } }
  }
  const index = mode === 'index' ? k * s.roots.length : k
  return { ...state, roots: [{ index, rad, place }] }
}

// --- Teilweise Wurzel ziehen ---

type ZiehMode = 'ok' | 'quadrat' | 'halbiert' | 'rest' | 'restweg' | 'index' | 'bruch'

type Split = { out: bigint; rest: bigint; full: bigint }

function splitNum(n: bigint, k: number): Split {
  const { out, rest } = extractInt(n, k)
  return { out, rest, full: out ** BigInt(k) }
}

function canExtract(r: RootItem): boolean {
  if (splitNum(r.rad.num, r.index).out > 1n || splitNum(r.rad.den, r.index).out > 1n) return true
  return [...r.rad.letters.values()].some((e) => (e < 0n ? -e : e) >= BigInt(r.index))
}

function ziehen(s: RState, mode: ZiehMode): RState | null {
  let state: RState = { ...s, roots: [] }
  const roots: RootItem[] = []
  let applies = mode === 'ok'
  for (const r of s.roots) {
    const k = r.index
    const kk = BigInt(k)
    const sn = splitNum(r.rad.num, k)
    const sd = splitNum(r.rad.den, k)
    const hasFraction = r.rad.den !== 1n || [...r.rad.letters.values()].some((e) => e < 0n)
    // Teil, der herauskommt (oben bzw. unten im Radikanden), und Rest unter der Wurzel
    let outNum = sn.out
    let outDen = sd.out
    const outUp = new Map<string, bigint>()
    const outDown = new Map<string, bigint>()
    const restUp = new Map<string, bigint>()
    const restDown = new Map<string, bigint>()
    for (const [l, e] of r.rad.letters) {
      const abs = e < 0n ? -e : e
      const o = abs / kk
      const rest = abs % kk
      if (o > 0n) (e > 0n ? outUp : outDown).set(l, mode === 'quadrat' ? o * kk : o)
      if (rest > 0n) (e > 0n ? restUp : restDown).set(l, rest)
    }
    if (mode === 'quadrat') {
      outNum = sn.full
      outDen = sd.full
      if (sn.out > 1n || sd.out > 1n || outUp.size > 0 || outDown.size > 0) applies = true
    }
    if (mode === 'halbiert') {
      const half = (x: Split) => (x.out > 1n && x.full % kk === 0n ? x.full / kk : x.out)
      outNum = half(sn)
      outDen = half(sd)
      if (outNum !== sn.out || outDen !== sd.out) applies = true
    }
    const restNum = sn.rest
    let restDen = sd.rest
    if (mode === 'bruch' && hasFraction) {
      // der Nenner bleibt ohne Wurzel: ganz nach unten, nicht gezogen
      outDen = r.rad.den
      restDen = 1n
      for (const [l, e] of [...r.rad.letters].filter(([, x]) => x < 0n)) outDown.set(l, -e)
      restDown.clear()
      applies = true
    }
    // was herauskommt: bei einer Wurzel im Nenner auf die andere Seite
    const up = r.place === 'top'
    state = { ...state, top: partMul(state.top, up ? outNum : outDen, up ? outUp : outDown), bot: partMul(state.bot, up ? outDen : outNum, up ? outDown : outUp) }
    const restIsOne = (n: bigint, m: Map<string, bigint>) => n === 1n && m.size === 0
    if (mode === 'rest' || mode === 'restweg') {
      if (!(restIsOne(restNum, restUp) && restIsOne(restDen, restDown))) applies = true
      if (mode === 'rest') state = { ...state, top: partMul(state.top, up ? restNum : restDen, up ? restUp : restDown), bot: partMul(state.bot, up ? restDen : restNum, up ? restDown : restUp) }
      continue
    }
    const index = mode === 'index' && k >= 3 ? 2 : k
    if (mode === 'index' && k >= 3) applies = true
    // Rest: Zähler-Teil als Wurzel oben, Nenner-Teil als Wurzel unten (bei einer Wurzel im Nenner umgekehrt)
    if (!restIsOne(restNum, restUp)) roots.push({ index, rad: monoOfParts(restNum, restUp), place: r.place })
    if (!restIsOne(restDen, restDown)) roots.push({ index, rad: monoOfParts(restDen, restDown), place: up ? 'bot' : 'top' })
  }
  if (!applies) return null
  return { ...state, roots }
}

// --- Nenner rational machen ---

type ErwMode = 'ok' | 'nurnenner' | 'hoch' | 'quadrat' | 'wieq'

function needsRationalizing(s: RState): boolean {
  return s.roots.some((r) => r.place === 'bot' || r.rad.den !== 1n || [...r.rad.letters.values()].some((e) => e < 0n))
}

// Radikand im Nenner (alles unter der k-ten Wurzel, was unten steht) und Radikand oben
function denominatorParts(s: RState): { k: number; up: Mono; down: Mono } {
  const k = s.roots[0].index
  let up: Mono = { num: 1n, den: 1n, letters: new Map() }
  let down: Mono = { num: 1n, den: 1n, letters: new Map() }
  for (const r of s.roots) {
    const pos = new Map([...r.rad.letters].filter(([, e]) => e > 0n))
    const neg = new Map([...r.rad.letters].filter(([, e]) => e < 0n).map(([l, e]) => [l, -e]))
    const a = monoOfParts(r.rad.num, pos)
    const b = monoOfParts(r.rad.den, neg)
    if (r.place === 'top') {
      up = monoMul(up, a)
      down = monoMul(down, b)
    } else {
      up = monoMul(up, b)
      down = monoMul(down, a)
    }
  }
  return { k, up, down }
}

// Ergänzung zur k-ten Potenz: je Primzahl und Buchstabe die fehlende Hochzahl
function completion(m: Mono, k: number): Mono {
  const kk = BigInt(k)
  let num = 1n
  for (const [p, e] of factorize(m.num)) num *= p ** ((kk - (BigInt(e) % kk)) % kk)
  const letters = new Map<string, bigint>()
  for (const [l, e] of m.letters) {
    const miss = (kk - (e % kk)) % kk
    if (miss > 0n) letters.set(l, miss)
  }
  return { num, den: 1n, letters }
}

function kthRoot(m: Mono, k: number): Mono {
  const kk = BigInt(k)
  const { out, rest } = extractInt(m.num, k)
  if (rest !== 1n) throw new Error('keine k-te Potenz')
  const letters = new Map<string, bigint>()
  for (const [l, e] of m.letters) {
    if (e % kk !== 0n) throw new Error('keine k-te Potenz')
    letters.set(l, e / kk)
  }
  return { num: out, den: 1n, letters }
}

function erweitern(s: RState, mode: ErwMode): RState | null {
  const { k, up, down } = denominatorParts(s)
  const mult = completion(down, k)
  const full = monoMul(down, mult)
  let newUp = monoMul(up, mult)
  let below = kthRoot(full, k)
  if (mode === 'nurnenner') newUp = up
  if (mode === 'hoch') {
    newUp = monoMul(up, down)
    below = { num: 1n, den: 1n, letters: new Map() }
  }
  if (mode === 'quadrat') {
    if (k !== 2) return null
    below = full
  }
  if (mode === 'wieq') {
    if (k < 3) return null
    newUp = monoMul(up, down)
    below = down
  }
  const roots: RootItem[] = newUp.num === 1n && newUp.letters.size === 0 ? [] : [{ index: k, rad: newUp, place: 'top' }]
  return { ...s, bot: partMul(s.bot, below.num, below.letters), roots }
}

// --- Kürzen ---

type KuerzMode = 'ok' | 'radikand' | 'beide' | 'abgezogen'

function commonLetters(a: ReadonlyMap<string, bigint>, b: ReadonlyMap<string, bigint>): Map<string, bigint> {
  const out = new Map<string, bigint>()
  for (const [l, e] of a) {
    const o = b.get(l)
    if (o && o > 0n && e > 0n) out.set(l, e < o ? e : o)
  }
  return out
}

function lettersMinus(a: ReadonlyMap<string, bigint>, b: ReadonlyMap<string, bigint>): Map<string, bigint> {
  const out = new Map<string, bigint>()
  for (const [l, e] of a) {
    const r = e - (b.get(l) ?? 0n)
    if (r > 0n) out.set(l, r)
  }
  return out
}

function canCancel(s: RState): boolean {
  return gcdOf(s.top.n, s.bot.n) > 1n || commonLetters(s.top.letters, s.bot.letters).size > 0
}

function cancelParts(s: RState): RState {
  const g = gcdOf(s.top.n, s.bot.n)
  const common = commonLetters(s.top.letters, s.bot.letters)
  return { ...s, top: { n: s.top.n / g, letters: lettersMinus(s.top.letters, common) }, bot: { n: s.bot.n / g, letters: lettersMinus(s.bot.letters, common) } }
}

function radMinus(rad: Mono, n: bigint, letters: ReadonlyMap<string, bigint>): Mono {
  return { num: rad.num / n, den: rad.den, letters: new Map([...rad.letters].map(([l, e]) => [l, e - (letters.get(l) ?? 0n)] as [string, bigint]).filter(([, e]) => e !== 0n)) }
}

const withRad = (s: RState, root: RootItem, rad: Mono): RState => ({ ...s, roots: rad.num === 1n && rad.den === 1n && rad.letters.size === 0 ? [] : [{ ...root, rad }] })

function kuerzen(s: RState, mode: KuerzMode): RState | null {
  const ok = cancelParts(s)
  if (mode === 'ok') return ok
  if (mode === 'abgezogen') {
    // Zahlen abgezogen statt geteilt
    if (s.bot.n <= 1n || s.top.n <= s.bot.n) return null
    return cancelParts({ ...s, top: { n: s.top.n - s.bot.n, letters: s.top.letters }, bot: { n: 1n, letters: s.bot.letters } })
  }
  const rootUp = s.roots.find((r) => r.place === 'top')
  if (!rootUp) return null
  if (mode === 'radikand') {
    // den Nenner gegen den Radikanden gekürzt
    const gr = gcdOf(s.bot.n, rootUp.rad.num)
    const cr = commonLetters(s.bot.letters, rootUp.rad.letters)
    if (gr === 1n && cr.size === 0) return null
    const next = withRad({ ...s, bot: { n: s.bot.n / gr, letters: lettersMinus(s.bot.letters, cr) } }, rootUp, radMinus(rootUp.rad, gr, cr))
    return cancelParts(next)
  }
  // beide: richtig gekürzt und dasselbe noch einmal unter der Wurzel
  const g = gcdOf(s.top.n, s.bot.n)
  const common = commonLetters(s.top.letters, s.bot.letters)
  const gr = gcdOf(g, rootUp.rad.num)
  const cr = commonLetters(common, rootUp.rad.letters)
  if (gr === 1n && cr.size === 0) return null
  return withRad(ok, rootUp, radMinus(rootUp.rad, gr, cr))
}

// Nebenrechnung beim Ziehen: \sqrt{72} = \sqrt{36 \cdot 2} = 6\sqrt{2}
function ziehenDetail(s: RState): string {
  const parts: string[] = []
  for (const r of s.roots) {
    if (!canExtract(r)) continue
    const k = r.index
    const kk = BigInt(k)
    const sn = splitNum(r.rad.num, k)
    const powerFacs: Fac[] = []
    const restFacs: Fac[] = []
    if (sn.full > 1n) powerFacs.push(fnum(sn.full))
    if (sn.rest > 1n) restFacs.push(fnum(sn.rest))
    for (const l of [...r.rad.letters.keys()].sort()) {
      const e = r.rad.letters.get(l)!
      if (e < 0n) continue
      if (e / kk > 0n) powerFacs.push(fpow(l, rat((e / kk) * kk)))
      if (e % kk > 0n) restFacs.push(fpow(l, rat(e % kk)))
    }
    if (r.rad.den !== 1n || [...r.rad.letters.values()].some((e) => e < 0n)) continue
    if (powerFacs.length === 0 || restFacs.length === 0) continue
    const rootOf = (list: Fac[]) => (k === 2 ? `\\sqrt{${productLatex(list)}}` : `\\sqrt[${k}]{${productLatex(list)}}`)
    const allFacs: Fac[] = [...powerFacs, ...restFacs]
    const before = rootOf(monoFacs(r.rad).top)
    const middle = rootOf(allFacs).replace(productLatex(allFacs), `${productLatex(powerFacs)} \\cdot ${productLatex(restFacs)}`)
    parts.push(`${before} = ${middle}`)
  }
  return parts.join(',\\quad ')
}

export function solveRootRoute(root: Flat): RootSolution {
  const steps: RStep[] = []
  const used: Val[] = []
  let s = toRState(root)
  if (s.roots.length === 0 || s.roots.some((r) => r.index !== s.roots[0].index)) throw new Error('Wurzelweg braucht Wurzeln mit gleichem Index')
  let cur = root
  const push = (kind: RootStepKind, next: RState, candidates: Candidate[], detail?: string) => {
    const after = fromRState(next)
    steps.push(buildStep(kind, steps.length, cur, after, candidates, 'wurzel', used, detail))
    cur = after
    s = next
  }
  if (s.roots.length >= 2) {
    const before = s
    const modes: EineMode[] = ['plus', 'mal', 'ohne', 'index', 'koeff']
    push('eine', eine(before, 'ok')!, modes.map((m) => ({ rule: `wg-eine-${m}`, make: () => mapState(eine(before, m)) })))
  }
  if (s.roots.some(canExtract)) {
    const before = s
    const modes: ZiehMode[] = ['quadrat', 'halbiert', 'rest', 'restweg', 'index', 'bruch']
    push('ziehen', ziehen(before, 'ok')!, modes.map((m) => ({ rule: `wg-teil-${m}`, make: () => mapState(ziehen(before, m)) })), ziehenDetail(before))
  }
  if (needsRationalizing(s)) {
    const before = s
    const { k, down } = denominatorParts(before)
    const mult = completion(down, k)
    const { top: mt } = monoFacs(mult)
    const multiplier = k === 2 ? `\\sqrt{${productLatex(mt)}}` : `\\sqrt[${k}]{${productLatex(mt)}}`
    const modes: ErwMode[] = ['nurnenner', 'hoch', 'quadrat', 'wieq']
    push('erweitern', erweitern(before, 'ok')!, modes.map((m) => ({ rule: `wg-erw-${m}`, make: () => mapState(erweitern(before, m)) })), multiplier)
  }
  if (canCancel(s)) {
    const before = s
    const modes: KuerzMode[] = ['radikand', 'beide', 'abgezogen']
    push('kuerzen', kuerzen(before, 'ok')!, modes.map((m) => ({ rule: `wg-kuerzen-${m}`, make: () => mapState(kuerzen(before, m)) })))
  }
  return { steps, result: cur }
}

const mapState = (s: RState | null): Flat | null => (s ? fromRState(s) : null)

export function solveRoot(root: Flat, route: RootRoute, target: RootTarget): RootSolution {
  return route === 'wurzel' ? solveRootRoute(root) : solvePowerRoute(root, target)
}

// Endform zur Kontrolle (Tests, freier Modus)
export const targetForm = (root: Flat, target: RootTarget): Flat => formOf(target)(valueOf(root))
