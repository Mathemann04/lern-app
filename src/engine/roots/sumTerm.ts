import { type Expr, add, div, mul, neg, num, pow, variable } from '../expr/types.ts'
import { type Rational, ONE, isInteger, isZero, rat, ratAdd, ratDiv, ratMul, ratNeg, ratSign } from '../rational.ts'
import { type Val, factorize, floorRat, gcdOf, rootForm } from './term.ts'

// Summen mit Wurzeln (M13 Schritt 5c-2b-2): gleichartige Wurzeln, binomische Formeln, Nenner rational mit dem Gegenstück, Summe
// unter der Wurzel. Die Aufgabe so, wie sie dasteht: ein Bruch aus Summen (Nenner wahlweise), jede Summe aus Summanden mit
// Vorzeichen, natürlicher Zahl davor und Faktoren (Buchstaben mit ganzer Hochzahl, Wurzeln aus einer Summe, Klammern, auch im
// Quadrat). Alle Buchstaben stehen für positive Zahlen.
// Exakter Wert: eine Summe von Gliedern, jedes eine rationale Zahl mal Potenzen (Primzahlen mit Hochzahl zwischen 0 und 1,
// Buchstaben, Wurzeln aus Summen als eigene Bausteine „S:…“). So vergleicht die Engine Antworten exakt; die Tests rechnen
// zusätzlich mit Zahlen nach.

export type SF =
  | { readonly kind: 'letter'; readonly name: string; readonly exp: number }
  | { readonly kind: 'root'; readonly index: number; readonly rad: SSum }
  | { readonly kind: 'group'; readonly sum: SSum; readonly exp: 1 | 2 }

export type STerm = { readonly sign: 1 | -1; readonly coef: bigint; readonly facs: readonly SF[] }
export type SSum = readonly STerm[]
export type SExpr = { readonly num: SSum; readonly den: SSum | null }

// --- Bauhelfer ---

export const sterm = (coef: number | bigint, facs: readonly SF[] = [], sign: 1 | -1 = 1): STerm => ({ sign, coef: BigInt(coef), facs })
export const sletter = (name: string, exp = 1): SF => ({ kind: 'letter', name, exp })
export const sroot = (index: number, rad: SSum): SF => ({ kind: 'root', index, rad })
export const sgroup = (sum: SSum, exp: 1 | 2 = 1): SF => ({ kind: 'group', sum, exp })
// Wurzel aus einer Zahl mit Buchstaben als Faktor: \sqrt[k]{n a^2}
export const srootOf = (index: number, n: number | bigint, letters: ReadonlyArray<readonly [string, number]> = []): SF =>
  sroot(index, [sterm(n, letters.map(([l, e]) => sletter(l, e)))])
export const negate = (t: STerm): STerm => ({ ...t, sign: (-t.sign) as 1 | -1 })
export const sexpr = (numerator: SSum, denominator: SSum | null = null): SExpr => ({ num: numerator, den: denominator })

export const hasGroup = (t: STerm) => t.facs.some((f) => f.kind === 'group')
export const rootsOf = (t: STerm) => t.facs.filter((f): f is Extract<SF, { kind: 'root' }> => f.kind === 'root')
export const isNumberTerm = (t: STerm) => t.facs.length === 0

// --- LaTeX ---

function factorLatex(f: SF): string {
  switch (f.kind) {
    case 'letter':
      return f.exp === 1 ? f.name : `${f.name}^{${f.exp}}`
    case 'root':
      return f.index === 2 ? `\\sqrt{${radLatex(f.rad)}}` : `\\sqrt[${f.index}]{${radLatex(f.rad)}}`
    case 'group':
      return `\\left(${sumLatex(f.sum)}\\right)${f.exp === 2 ? '^{2}' : ''}`
  }
}

// Radikand: eine Klammer allein steht ohne Klammer unter der Wurzel (\sqrt{1 + b})
function radLatex(rad: SSum): string {
  if (rad.length === 1 && rad[0].sign > 0 && rad[0].coef === 1n && rad[0].facs.length === 1 && rad[0].facs[0].kind === 'group' && rad[0].facs[0].exp === 1) return sumLatex(rad[0].facs[0].sum)
  return sumLatex(rad)
}

// Summand ohne Vorzeichen: Zahl, Buchstaben, Wurzeln, Klammern; Malpunkt nur zwischen zwei Wurzeln und nach einer Wurzel vor einem
// Buchstaben
export function termBodyLatex(t: STerm): string {
  const parts: string[] = []
  let prev: SF | null = null
  if (t.coef !== 1n || t.facs.length === 0) parts.push(`${t.coef}`)
  for (const f of t.facs) {
    const dot = prev !== null && prev.kind === 'root' && (f.kind === 'root' || f.kind === 'letter')
    parts.push(`${dot ? ' \\cdot ' : ''}${factorLatex(f)}`)
    prev = f
  }
  return parts.join('')
}

export function sumLatex(s: SSum): string {
  if (s.length === 0) return '0'
  return s.map((t, i) => (i === 0 ? (t.sign < 0 ? '-' : '') : t.sign < 0 ? ' - ' : ' + ') + termBodyLatex(t)).join('')
}

export function sexprLatex(e: SExpr): string {
  return e.den ? `\\frac{${sumLatex(e.num)}}{${sumLatex(e.den)}}` : sumLatex(e.num)
}

// --- Term für die Gegenprobe mit Zahlen und den freien Modus ---

function factorExpr(f: SF): Expr {
  switch (f.kind) {
    case 'letter':
      return f.exp === 1 ? variable(f.name) : pow(variable(f.name), num(f.exp))
    case 'root':
      return { kind: 'root', arg: sumExpr(f.rad), index: f.index }
    case 'group':
      return f.exp === 1 ? sumExpr(f.sum) : pow(sumExpr(f.sum), num(2))
  }
}

export function termExpr(t: STerm): Expr {
  const factors = [...(t.coef !== 1n || t.facs.length === 0 ? [num(t.coef)] : []), ...t.facs.map(factorExpr)]
  const body = factors.length === 1 ? factors[0] : mul(...factors)
  return t.sign < 0 ? neg(body) : body
}

export function sumExpr(s: SSum): Expr {
  if (s.length === 0) return num(0)
  return s.length === 1 ? termExpr(s[0]) : add(...s.map(termExpr))
}

export const sexprExpr = (e: SExpr): Expr => (e.den ? div(sumExpr(e.num), sumExpr(e.den)) : sumExpr(e.num))

export function sumLetters(s: SSum, into: Set<string> = new Set()): Set<string> {
  for (const t of s) {
    for (const f of t.facs) {
      if (f.kind === 'letter') into.add(f.name)
      else if (f.kind === 'root') sumLetters(f.rad, into)
      else sumLetters(f.sum, into)
    }
  }
  return into
}

export const sexprLetters = (e: SExpr) => sumLetters(e.den ?? [], sumLetters(e.num))

// --- Exakter Wert ---

export type Mon = ReadonlyMap<string, Rational>
export type Glied = { readonly c: Rational; readonly m: Mon }
// Schlüssel des Glieds (ohne Zahl) → Glied; die Reihenfolge ist die des ersten Auftretens
export type Poly = ReadonlyMap<string, Glied>

// Wurzeln aus Summen: Schlüssel „S:…“ → Radikand ohne gemeinsamen Faktor (für Hochzahlen ≥ 1)
const ATOMS = new Map<string, Poly>()

const ratKey = (r: Rational) => (r.d === 1n ? `${r.n}` : `${r.n}/${r.d}`)
export const monKey = (m: Mon) =>
  [...m]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, e]) => `${k}^${ratKey(e)}`)
    .join('*')
const polyKey = (p: Poly) =>
  [...p]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, g]) => `${ratKey(g.c)}·${k}`)
    .join('+')

export const ZERO_POLY: Poly = new Map()
export const constPoly = (c: Rational): Poly => (isZero(c) ? ZERO_POLY : new Map([['', { c, m: new Map() }]]))
export const ONE_POLY = constPoly(ONE)

function addGlied(map: Map<string, Glied>, g: Glied) {
  const key = monKey(g.m)
  const old = map.get(key)
  const c = old ? ratAdd(old.c, g.c) : g.c
  if (isZero(c)) map.delete(key)
  else map.set(key, { c, m: old ? old.m : g.m })
}

export function polyAdd(...list: Poly[]): Poly {
  const out = new Map<string, Glied>()
  for (const p of list) for (const g of p.values()) addGlied(out, g)
  return out
}

export const polyScale = (p: Poly, r: Rational): Poly => (isZero(r) ? ZERO_POLY : new Map([...p].map(([k, g]) => [k, { c: ratMul(g.c, r), m: g.m }])))
export const polyNeg = (p: Poly) => polyScale(p, rat(-1))

function ratPowInt(r: Rational, k: bigint): Rational {
  let out = ONE
  const base = k < 0n ? ratDiv(ONE, r) : r
  for (let i = 0n; i < (k < 0n ? -k : k); i++) out = ratMul(out, base)
  return out
}

// Glied auf Normalform: ganze Teile der Primzahl-Hochzahlen in die Zahl, Wurzeln aus Summen mit Hochzahl ≥ 1 ausgerechnet
function normalize(c: Rational, exps: ReadonlyMap<string, Rational>): Poly {
  let coef = c
  const out = new Map<string, Rational>()
  let extra: Poly | null = null
  for (const [k, e] of exps) {
    if (isZero(e)) continue
    if (k.startsWith('P:')) {
      const fl = floorRat(e)
      const fr = ratAdd(e, rat(-fl))
      coef = ratMul(coef, ratPowInt(rat(BigInt(k.slice(2))), fl))
      if (!isZero(fr)) out.set(k, fr)
    } else if (k.startsWith('S:')) {
      const fl = floorRat(e)
      const fr = ratAdd(e, rat(-fl))
      if (fl < 0n) throw new Error('Summe im Nenner')
      if (fl > 0n) extra = polyMul(extra ?? ONE_POLY, polyPow(ATOMS.get(k)!, Number(fl)))
      if (!isZero(fr)) out.set(k, fr)
    } else out.set(k, e)
  }
  const sorted = new Map([...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
  const base: Poly = isZero(coef) ? ZERO_POLY : new Map([[monKey(sorted), { c: coef, m: sorted }]])
  return extra ? polyMul(base, extra) : base
}

function gliedMul(a: Glied, b: Glied): Poly {
  const exps = new Map(a.m)
  for (const [k, e] of b.m) exps.set(k, ratAdd(exps.get(k) ?? rat(0), e))
  return normalize(ratMul(a.c, b.c), exps)
}

export function polyMul(a: Poly, b: Poly): Poly {
  const parts: Poly[] = []
  for (const ga of a.values()) for (const gb of b.values()) parts.push(gliedMul(ga, gb))
  return polyAdd(...parts)
}

export function polyPow(p: Poly, k: number): Poly {
  let out = ONE_POLY
  for (let i = 0; i < k; i++) out = polyMul(out, p)
  return out
}

export const polyEq = (a: Poly, b: Poly) => {
  if (a.size !== b.size) return false
  for (const [k, g] of a) {
    const o = b.get(k)
    if (!o || o.c.n !== g.c.n || o.c.d !== g.c.d) return false
  }
  return true
}

// k-te Wurzel aus einem Wert: ein Glied direkt (Zahl > 0), eine Summe über ihren gemeinsamen Faktor und einen eigenen Baustein
export function polyRoot(p: Poly, k: number): Poly {
  if (p.size === 0) return ZERO_POLY
  const inv = rat(1, k)
  if (p.size === 1) {
    const g = [...p.values()][0]
    if (ratSign(g.c) <= 0) throw new Error('Wurzel aus einer negativen Zahl')
    const exps = new Map<string, Rational>()
    const put = (key: string, e: Rational) => exps.set(key, ratAdd(exps.get(key) ?? rat(0), e))
    for (const [q, j] of factorize(g.c.n)) put(`P:${q}`, rat(j, k))
    for (const [q, j] of factorize(g.c.d)) put(`P:${q}`, rat(-j, k))
    for (const [key, e] of g.m) put(key, ratMul(e, inv))
    return normalize(ONE, exps)
  }
  const glieder = [...p.values()]
  if (glieder.some((g) => !isInteger(g.c) || g.c.n <= 0n || [...g.m.keys()].some((key) => !key.startsWith('L:')) || [...g.m.values()].some((e) => !isInteger(e)))) {
    throw new Error('Radikand ist keine Summe aus positiven Gliedern mit Buchstaben')
  }
  let g = 0n
  for (const x of glieder) g = gcdOf(g, x.c.n)
  const letters = new Set(glieder.flatMap((x) => [...x.m.keys()]))
  const minExp = new Map<string, bigint>()
  for (const l of letters) {
    const exps = glieder.map((x) => x.m.get(l)?.n ?? 0n)
    const min = exps.reduce((a, b) => (b < a ? b : a))
    if (min > 0n) minExp.set(l, min)
  }
  const contentMon = normalize(rat(g), new Map([...minExp].map(([l, e]) => [l, rat(e)])))
  const q = polyAdd(...glieder.map((x) => normalize(ratDiv(x.c, rat(g)), new Map([...x.m].map(([l, e]) => [l, ratAdd(e, rat(-(minExp.get(l) ?? 0n)))])))))
  const key = `S:${polyKey(q)}`
  ATOMS.set(key, q)
  return polyMul(polyRoot(contentMon, k), normalize(ONE, new Map([[key, inv]])))
}

function factorValue(f: SF): Poly {
  switch (f.kind) {
    case 'letter':
      return normalize(ONE, new Map([[`L:${f.name}`, rat(f.exp)]]))
    case 'root':
      return polyRoot(sumValue(f.rad), f.index)
    case 'group':
      return polyPow(sumValue(f.sum), f.exp)
  }
}

export function termValue(t: STerm): Poly {
  let p = constPoly(rat(BigInt(t.sign) * t.coef))
  for (const f of t.facs) p = polyMul(p, factorValue(f))
  return p
}

export const sumValue = (s: SSum): Poly => polyAdd(...s.map(termValue))

export type SValue = { readonly num: Poly; readonly den: Poly }

export function sexprValue(e: SExpr): SValue {
  const den = e.den ? sumValue(e.den) : ONE_POLY
  if (den.size === 0) throw new Error('Nenner 0')
  return { num: sumValue(e.num), den }
}

export const svalueEquals = (a: SValue, b: SValue) => polyEq(polyMul(a.num, b.den), polyMul(b.num, a.den))

// --- Anzeige eines Werts: jedes Glied als Summand in der Form der Engine (rootForm), Reihenfolge des ersten Auftretens ---

export function gliedTerm(g: Glied): STerm {
  const sign = ratSign(g.c) < 0 ? -1 : 1
  const abs = sign < 0 ? ratNeg(g.c) : g.c
  if (!isInteger(abs)) throw new Error('Bruch in einem Summanden')
  const exps = new Map<string, Rational>()
  for (const [q, j] of factorize(abs.n)) exps.set(`P:${q}`, rat(j))
  const atoms: Array<[string, Rational]> = []
  for (const [key, e] of g.m) {
    if (key.startsWith('S:')) atoms.push([key, e])
    else exps.set(key, ratAdd(exps.get(key) ?? rat(0), e))
  }
  const v: Val = { sign: 1, exps }
  const flat = rootForm(v)
  if (flat.bot.length > 0) throw new Error('Nenner in einem Summanden')
  let coef = 1n
  const facs: SF[] = []
  for (const f of flat.top) {
    if (f.kind === 'num') coef *= f.value
    else if (f.kind === 'pow' && typeof f.base === 'string' && isInteger(f.exp)) facs.push(sletter(f.base, Number(f.exp.n)))
    else if (f.kind === 'root') {
      let rc = 1n
      const rf: SF[] = []
      for (const h of f.inner.top) {
        if (h.kind === 'num') rc *= h.value
        else if (h.kind === 'pow' && typeof h.base === 'string' && isInteger(h.exp)) rf.push(sletter(h.base, Number(h.exp.n)))
        else throw new Error('unerwarteter Radikand')
      }
      facs.push(sroot(f.index, [sterm(rc, rf)]))
    } else throw new Error('unerwarteter Faktor')
  }
  for (const [key, e] of atoms) {
    if (e.n !== 1n) throw new Error('Wurzel aus einer Summe mit Hochzahl')
    facs.push(sroot(Number(e.d), [sterm(1, [sgroup(polyToSum(ATOMS.get(key)!))])]))
  }
  return { sign, coef, facs }
}

export const polyToSum = (p: Poly): SSum => [...p.values()].map(gliedTerm)

// Wert eines Summanden als ein Glied (Summanden ohne Klammern und ohne Summe unter der Wurzel); null sonst
export function singleGlied(t: STerm): Glied | null {
  const p = termValue(t)
  return p.size === 1 ? [...p.values()][0] : null
}
