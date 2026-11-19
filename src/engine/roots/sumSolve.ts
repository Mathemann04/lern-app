import { evaluate } from '../expr/evaluate.ts'
import { type Rational, ONE, isInteger, rat, ratAdd, ratMul, ratNeg, ratSign } from '../rational.ts'
import type { RootStepKind } from './errorRules.ts'
import { type RStep, type RWrong, type RootSolution, TEXTS } from './solve.ts'
import {
  type Glied,
  type Poly,
  type SExpr,
  type SF,
  type SSum,
  type STerm,
  type SValue,
  constPoly,
  gliedTerm,
  hasGroup,
  monKey,
  negate,
  polyAdd,
  polyMul,
  polyRoot,
  polyToSum,
  rootsOf,
  sexprExpr,
  sexprLatex,
  sexprValue,
  sgroup,
  sletter,
  sroot,
  sterm,
  sumLatex,
  sumValue,
  svalueEquals,
  termBodyLatex,
  termValue,
} from './sumTerm.ts'
import { extractInt, gcdOf } from './term.ts'

// Rechenweg für Summen mit Wurzeln (M13 Schritt 5c-2b-2), Schritt für Schritt wie im Skript:
// 1. Nenner mit dem Gegenstück erweitern (dritte binomische Formel im Nenner)
// 2. Summe unter der Wurzel zusammenfassen oder ausklammern
// 3. ausmultiplizieren (binomische Formeln, jeder mit jedem)
// 4. in jedem Summanden die Wurzel teilweise ziehen
// 5. gleichartige Wurzeln und Zahlen zusammenfassen
// 6. kürzen (jeden Summanden)
// Jede Antwort ist der ganze Term nach dem Schritt; jede falsche Antwort ist ein typischer Fehler an genau dieser Stelle.

// --- Bausteine ---

const lettersOfTerm = (t: STerm) => t.facs.filter((f): f is Extract<SF, { kind: 'letter' }> => f.kind === 'letter')

// Radikand als ein Summand: Zahl, Buchstaben, höchstens eine Klammer (aus dem Ausklammern)
type RadParts = { readonly n: bigint; readonly letters: ReadonlyMap<string, number>; readonly group: SF | null }

function radParts(rad: SSum): RadParts | null {
  if (rad.length !== 1 || rad[0].sign < 0) return null
  const letters = new Map<string, number>()
  let group: SF | null = null
  for (const f of rad[0].facs) {
    if (f.kind === 'letter') letters.set(f.name, (letters.get(f.name) ?? 0) + f.exp)
    else if (f.kind === 'group' && f.exp === 1 && !group) group = f
    else return null
  }
  return { n: rad[0].coef, letters, group }
}

function partsTerm(n: bigint, letters: ReadonlyMap<string, number>, group: SF | null = null): STerm {
  const names = [...letters.keys()].filter((l) => letters.get(l)! > 0).sort()
  return sterm(n, [...names.map((l) => sletter(l, letters.get(l)!)), ...(group ? [group] : [])])
}

const isOnePart = (p: RadParts) => p.n === 1n && p.letters.size === 0 && !p.group

// Summand aus Zahl, Buchstaben und höchstens einer Wurzel bauen (Buchstaben sortiert)
function build(sign: 1 | -1, coef: bigint, letters: ReadonlyMap<string, number>, root: { index: number; rad: RadParts } | null, extra: readonly SF[] = []): STerm {
  const names = [...letters.keys()].filter((l) => letters.get(l)! !== 0).sort()
  const facs: SF[] = names.map((l) => sletter(l, letters.get(l)!))
  if (root && !isOnePart(root.rad)) facs.push(sroot(root.index, [partsTerm(root.rad.n, root.rad.letters, root.rad.group)]))
  facs.push(...extra)
  return { sign, coef, facs }
}

function mergeLetters(...maps: ReadonlyMap<string, number>[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const m of maps) for (const [l, e] of m) out.set(l, (out.get(l) ?? 0) + e)
  return out
}

const letterMap = (t: STerm) => new Map(lettersOfTerm(t).map((f) => [f.name, f.exp]))

// Produkt zweier Summanden ohne Klammern: Wurzeln mit gleichem Wurzelexponenten unter eine Wurzel, volle Potenzen gleich
// gezogen (√3 · √3 = 3, √2 · √8 = 4). plus: Radikanden addiert statt malgenommen (Fehler, nur bei Zahlen unter der Wurzel)
function termMul(u: STerm, v: STerm, plus = false): STerm {
  if (hasGroup(u) || hasGroup(v)) throw new Error('Klammer beim Malnehmen')
  const sign = (u.sign * v.sign) as 1 | -1
  let coef = u.coef * v.coef
  let letters = mergeLetters(letterMap(u), letterMap(v))
  const roots = [...rootsOf(u), ...rootsOf(v)]
  if (roots.length === 0) return build(sign, coef, letters, null)
  if (roots.length > 2 || roots.some((r) => r.index !== roots[0].index)) throw new Error('Wurzeln mit verschiedenen Exponenten')
  const k = roots[0].index
  const parts = roots.map((r) => radParts(r.rad))
  if (parts.some((p) => !p || p.group)) throw new Error('Radikand ist kein Produkt')
  let rad: RadParts
  if (parts.length === 1) rad = parts[0]!
  else if (plus && sumLatex(roots[0].rad) !== sumLatex(roots[1].rad) && parts.every((p) => p!.letters.size === 0)) rad = { n: parts[0]!.n + parts[1]!.n, letters: new Map(), group: null }
  else rad = { n: parts[0]!.n * parts[1]!.n, letters: mergeLetters(parts[0]!.letters, parts[1]!.letters), group: null }
  // volle Potenz: Wurzel ganz ziehen
  if (parts.length === 2) {
    const { out, rest } = extractInt(rad.n, k)
    if (rest === 1n && [...rad.letters.values()].every((e) => e % k === 0)) {
      coef *= out
      letters = mergeLetters(letters, new Map([...rad.letters].map(([l, e]) => [l, e / k])))
      return build(sign, coef, letters, null)
    }
  }
  return build(sign, coef, letters, { index: k, rad })
}

const absTerm = (t: STerm): STerm => ({ ...t, sign: 1 })
const sameTerm = (a: STerm, b: STerm) => a.sign === b.sign && termBodyLatex(a) === termBodyLatex(b)
const sameSum = (a: SSum, b: SSum) => a.length === b.length && a.every((t, i) => sameTerm(t, b[i]))

// Quadrat eines Summanden (ohne Vorzeichen); zahl: die Zahl davor bzw. die Zahl allein nicht quadriert (Fehler)
function square(t: STerm, zahl = false): STerm {
  const bare = { ...t, sign: 1 as const, coef: 1n }
  const sq = termMul(bare, bare)
  return { ...sq, sign: 1, coef: sq.coef * (zahl ? t.coef : t.coef * t.coef) }
}

// --- Ausmultiplizieren ---

type BinMode = 'ok' | 'gemischt' | 'zwei' | 'formel' | 'zahl' | 'vorzeichen' | 'teil' | 'plus'

const FORMULAS = {
  plus: '(a + b)^{2} = a^{2} + 2ab + b^{2}',
  minus: '(a - b)^{2} = a^{2} - 2ab + b^{2}',
  dritte: '(a + b)(a - b) = a^{2} - b^{2}',
  produkt: '(a + b)(c + d) = ac + ad + bc + bd',
  distrib: 'a(b + c) = ab + ac',
} as const

type Expanded = { readonly terms: readonly STerm[]; readonly applied: boolean; readonly formula: string | null }

const withSign = (t: STerm, sign: 1 | -1): STerm => ({ ...t, sign })
const twice = (t: STerm): STerm => ({ ...t, coef: t.coef * 2n })
const hasRootWithNumber = (t: STerm) => rootsOf(t).some((r) => radParts(r.rad)?.letters.size === 0)
const differentRoots = (u: STerm, v: STerm) => hasRootWithNumber(u) && hasRootWithNumber(v) && sumLatex(rootsOf(u)[0].rad) !== sumLatex(rootsOf(v)[0].rad)

function isConjugate(a: SSum, b: SSum): boolean {
  return a.length === 2 && b.length === 2 && sameTerm(a[0], b[0]) && termBodyLatex(a[1]) === termBodyLatex(b[1]) && a[1].sign !== b[1].sign
}

function expandTerm(t: STerm, mode: BinMode): Expanded {
  const groups = t.facs.filter((f): f is Extract<SF, { kind: 'group' }> => f.kind === 'group')
  if (groups.length === 0) return { terms: [t], applied: false, formula: null }
  if (mode === 'vorzeichen' && t.sign < 0) {
    // Minus vor der Klammer nur beim ersten Summanden berücksichtigt
    const inner = expandTerm({ ...t, sign: 1 }, 'ok')
    return { terms: inner.terms.map((x, i) => (i === 0 ? negate(x) : x)), applied: inner.terms.length >= 2, formula: inner.formula }
  }
  const o: STerm = { sign: t.sign, coef: t.coef, facs: t.facs.filter((f) => f.kind !== 'group') }
  const times = (list: readonly STerm[], plus = false) => list.map((p) => termMul(o, p, plus))
  // Quadrat einer Summe aus zwei Gliedern
  if (groups.length === 1 && groups[0].exp === 2 && groups[0].sum.length === 2) {
    const [u, v] = groups[0].sum
    const mixedSign = (u.sign * v.sign) as 1 | -1
    const formula = mixedSign > 0 ? FORMULAS.plus : FORMULAS.minus
    const zahl = mode === 'zahl'
    const a2 = square(u, zahl)
    const b2 = square(v, zahl)
    const mixed = withSign(twice(termMul(absTerm(u), absTerm(v), mode === 'plus')), mixedSign)
    switch (mode) {
      case 'ok':
        return { terms: times([a2, mixed, b2]), applied: true, formula }
      case 'gemischt':
        return { terms: times([a2, b2]), applied: true, formula }
      case 'zwei':
        return { terms: times([a2, { ...mixed, coef: mixed.coef / 2n }, b2]), applied: true, formula }
      case 'formel':
        return { terms: times([a2, negate(b2)]), applied: true, formula }
      case 'zahl':
        return { terms: times([a2, mixed, b2]), applied: u.coef >= 2n || v.coef >= 2n, formula }
      case 'vorzeichen':
        return { terms: times([a2, withSign(mixed, 1), b2]), applied: mixedSign < 0, formula }
      case 'plus':
        return { terms: times([a2, mixed, b2]), applied: differentRoots(u, v), formula }
      case 'teil':
        return { terms: [t], applied: false, formula }
    }
  }
  if (groups.length === 2 && groups.every((g) => g.exp === 1)) {
    const [g1, g2] = groups.map((g) => g.sum)
    if (isConjugate(g1, g2)) {
      const u = g1[0]
      const w = absTerm(g1[1])
      const formula = FORMULAS.dritte
      const zahl = mode === 'zahl'
      const a2 = withSign(square(u, zahl), 1)
      const b2 = square(w, zahl)
      switch (mode) {
        case 'ok':
          return { terms: times([a2, negate(b2)]), applied: true, formula }
        case 'formel':
          return { terms: times([a2, withSign(twice(termMul(absTerm(u), w)), (-u.sign) as 1 | -1), b2]), applied: true, formula }
        case 'vorzeichen':
          return { terms: times([a2, b2]), applied: true, formula }
        case 'zahl':
          return { terms: times([a2, negate(b2)]), applied: u.coef >= 2n || w.coef >= 2n, formula }
        default:
          return { terms: [t], applied: false, formula }
      }
    }
    const formula = FORMULAS.produkt
    const pairs = g1.flatMap((p) => g2.map((q) => [p, q] as const))
    switch (mode) {
      case 'ok':
        return { terms: times(pairs.map(([p, q]) => termMul(p, q))), applied: true, formula }
      case 'teil':
        return { terms: times([termMul(g1[0], g2[0]), termMul(g1[g1.length - 1], g2[g2.length - 1])]), applied: g1.length >= 2 && g2.length >= 2, formula }
      case 'vorzeichen':
        return { terms: times(pairs.map(([p, q]) => withSign(termMul(p, q), 1))), applied: pairs.some(([p, q]) => p.sign * q.sign < 0), formula }
      case 'plus':
        return { terms: times(pairs.map(([p, q]) => termMul(p, q, true))), applied: pairs.some(([p, q]) => differentRoots(p, q)), formula }
      default:
        return { terms: [t], applied: false, formula }
    }
  }
  if (groups.length === 1 && groups[0].exp === 1) {
    const s = groups[0].sum
    const formula = FORMULAS.distrib
    switch (mode) {
      case 'ok':
        return { terms: times(s), applied: true, formula }
      case 'teil':
        return { terms: [termMul(o, s[0]), ...s.slice(1)], applied: s.length >= 2, formula }
      case 'vorzeichen': {
        const products = times(s)
        return { terms: products.map((p) => withSign(p, 1)), applied: products.some((p) => p.sign < 0), formula }
      }
      case 'plus':
        return { terms: times(s, true), applied: s.some((p) => differentRoots(o, p)), formula }
      default:
        return { terms: [t], applied: false, formula }
    }
  }
  throw new Error('Klammern, die die Engine nicht ausmultipliziert')
}

function expandSum(s: SSum, mode: BinMode): { sum: SSum; applied: boolean; formulas: string[] } {
  const out: STerm[] = []
  let applied = false
  const formulas: string[] = []
  for (const t of s) {
    const e = expandTerm(t, mode)
    out.push(...e.terms)
    applied ||= e.applied
    if (e.formula && !formulas.includes(e.formula)) formulas.push(e.formula)
  }
  return { sum: out, applied, formulas }
}

// --- Teilweise Wurzel ziehen, in jedem Summanden ---

type ZMode = 'ok' | 'quadrat' | 'halbiert' | 'rest' | 'restweg' | 'index'

function extractable(t: STerm): { index: number; parts: RadParts } | null {
  for (const r of rootsOf(t)) {
    const p = radParts(r.rad)
    if (!p) continue
    if (extractInt(p.n, r.index).out > 1n || [...p.letters.values()].some((e) => e >= r.index)) return { index: r.index, parts: p }
  }
  return null
}

function extractTerm(t: STerm, mode: ZMode): { term: STerm; applied: boolean } {
  const x = extractable(t)
  if (!x) return { term: t, applied: false }
  const k = x.index
  const { out, rest } = extractInt(x.parts.n, k)
  const full = out ** BigInt(k)
  const outLetters = new Map<string, number>()
  const restLetters = new Map<string, number>()
  for (const [l, e] of x.parts.letters) {
    if (Math.floor(e / k) > 0) outLetters.set(l, Math.floor(e / k))
    if (e % k > 0) restLetters.set(l, e % k)
  }
  const restParts: RadParts = { n: rest, letters: restLetters, group: x.parts.group }
  const others = t.facs.filter((f) => f.kind !== 'root')
  const own = letterMap({ ...t, facs: others })
  const extraFacs = others.filter((f) => f.kind === 'group')
  const make = (factor: bigint, lettersOut: ReadonlyMap<string, number>, root: { index: number; rad: RadParts } | null, extra: readonly SF[] = []) =>
    build(t.sign, t.coef * factor, mergeLetters(own, lettersOut), root, [...extraFacs, ...extra])
  const restIsOne = isOnePart(restParts)
  switch (mode) {
    case 'ok':
      return { term: make(out, outLetters, { index: k, rad: restParts }), applied: true }
    case 'quadrat':
      return { term: make(full, new Map([...outLetters].map(([l, e]) => [l, e * k])), { index: k, rad: restParts }), applied: true }
    case 'halbiert': {
      const ok = out > 1n && full % BigInt(k) === 0n && full / BigInt(k) !== out
      return { term: ok ? make(full / BigInt(k), outLetters, { index: k, rad: restParts }) : make(out, outLetters, { index: k, rad: restParts }), applied: ok }
    }
    case 'rest':
      return { term: make(out * rest, mergeLetters(outLetters, restLetters), null, x.parts.group ? [x.parts.group] : []), applied: !restIsOne }
    case 'restweg':
      return { term: make(out, outLetters, null), applied: !restIsOne }
    case 'index':
      return { term: make(out, outLetters, { index: 2, rad: restParts }), applied: k >= 3 && !restIsOne }
  }
}

function extractSum(s: SSum, mode: ZMode): { sum: SSum; applied: boolean } {
  let applied = false
  const sum = s.map((t) => {
    const r = extractTerm(t, mode)
    applied ||= r.applied
    return mode === 'ok' || r.applied ? r.term : extractTerm(t, 'ok').term
  })
  return { sum, applied }
}

// Nebenrechnung: \sqrt{12} = \sqrt{4 \cdot 3} = 2\sqrt{3}
function extractDetail(s: SSum): string {
  const parts: string[] = []
  for (const t of s) {
    const x = extractable(t)
    if (!x || x.parts.letters.size > 0 || x.parts.group) continue
    const { out, rest } = extractInt(x.parts.n, x.index)
    if (rest === 1n) continue
    const k = x.index
    const rootOf = (body: string) => (k === 2 ? `\\sqrt{${body}}` : `\\sqrt[${k}]{${body}}`)
    const line = `${rootOf(`${x.parts.n}`)} = ${rootOf(`${out ** BigInt(k)} \\cdot ${rest}`)} = ${out}${rootOf(`${rest}`)}`
    if (!parts.includes(line)) parts.push(line)
  }
  return parts.join(',\\quad ')
}

// --- Gleichartige Wurzeln zusammenfassen ---

type GMode = 'ok' | 'radikand' | 'mal' | 'vorzeichen' | 'eins' | 'ungleich' | 'zahl'

type Like = { readonly m: Glied['m']; readonly members: { readonly c: Rational; readonly bare: boolean }[]; readonly root: boolean }

const hasRootPart = (m: Glied['m']) => [...m].some(([k, e]) => k.startsWith('P:') || k.startsWith('S:') || !isInteger(e))

function likeGroups(s: SSum): Like[] {
  const groups = new Map<string, Like>()
  for (const t of s) {
    const p = termValue(t)
    if (p.size !== 1) throw new Error('Summand ist keine einfache Wurzel')
    const g = [...p.values()][0]
    const key = monKey(g.m)
    const bare = t.coef === 1n && t.facs.every((f) => f.kind === 'root') && t.facs.length > 0
    if (!groups.has(key)) groups.set(key, { m: g.m, members: [], root: hasRootPart(g.m) })
    groups.get(key)!.members.push({ c: g.c, bare })
  }
  return [...groups.values()]
}

const sumOf = (list: readonly Rational[]) => list.reduce((a, b) => ratAdd(a, b), rat(0))

// Summand eines Glieds; radikand: n gleiche Radikanden addiert, der n-fache Radikand bleibt ungezogen unter der Wurzel (19\sqrt{12})
function likeTerm(c: Rational, m: Glied['m'], radicandTimes = 1): STerm[] {
  if (c.n === 0n) return []
  const t = gliedTerm({ c, m })
  if (radicandTimes === 1) return [t]
  return [{ ...t, facs: t.facs.map((f) => (f.kind === 'root' ? sroot(f.index, f.rad.length === 1 ? [{ ...f.rad[0], coef: f.rad[0].coef * BigInt(radicandTimes) }] : [sterm(radicandTimes, [sgroup(f.rad)])]) : f)) }]
}

function combine(s: SSum, mode: GMode): { sum: SSum; applied: boolean } {
  const groups = likeGroups(s)
  let applied = mode === 'ok'
  const out: STerm[] = []
  const coefs = groups.map((g) => {
    const cs = g.members.map((x) => x.c)
    const many = g.members.length >= 2
    // malgenommen statt addiert: bei Wurzeln und bei Zahlen (nicht bei Buchstaben allein)
    if (mode === 'mal' && many && (g.root || g.m.size === 0)) {
      applied = true
      return cs.reduce((a, b) => ratMul(a, b), ONE)
    }
    if (mode === 'vorzeichen' && many && cs.some((c) => ratSign(c) < 0)) {
      applied = true
      return sumOf(cs.map((c) => (ratSign(c) < 0 ? ratNeg(c) : c)))
    }
    if (mode === 'eins' && many && g.root && g.members.some((x) => x.bare)) {
      applied = true
      return sumOf(g.members.filter((x) => !x.bare).map((x) => x.c))
    }
    return sumOf(cs)
  })
  const firstRoot = groups.findIndex((g) => g.root)
  const numberIndex = groups.findIndex((g) => g.m.size === 0)
  // verschiedene Wurzeln mit demselben Teil davor (2\sqrt{3} und 3\sqrt{2}, nicht a\sqrt{a} und \sqrt{a}) zur ersten zusammengefasst
  const merged = firstRoot >= 0 ? groups.map((g, i) => g.root && outsideOf(g.m) === outsideOf(groups[firstRoot].m) && (i === firstRoot || radicalOf(g.m) !== radicalOf(groups[firstRoot].m))) : []
  if (mode === 'ungleich' && merged.filter((x) => x).length >= 2) {
    applied = true
    const total = sumOf(groups.map((_g, i) => (merged[i] ? coefs[i] : rat(0))))
    groups.forEach((g, i) => {
      if (!merged[i]) out.push(...likeTerm(coefs[i], g.m))
      else if (i === firstRoot) out.push(...likeTerm(total, g.m))
    })
    return { sum: out, applied }
  }
  if (mode === 'zahl' && numberIndex >= 0 && firstRoot >= 0) {
    applied = true
    groups.forEach((g, i) => {
      if (i !== numberIndex) out.push(...likeTerm(i === firstRoot ? ratAdd(coefs[i], coefs[numberIndex]) : coefs[i], g.m))
    })
    return { sum: out, applied }
  }
  groups.forEach((g, i) => {
    const raw = mode === 'radikand' && g.root && g.members.length >= 2
    applied ||= raw
    out.push(...likeTerm(coefs[i], g.m, raw ? g.members.length : 1))
  })
  return { sum: out, applied }
}

// Teil vor der Wurzel (Buchstaben) und die Wurzel selbst eines Glieds, als LaTeX
function outsideOf(m: Glied['m']): string {
  return termBodyLatex({ ...gliedTerm({ c: ONE, m }), facs: gliedTerm({ c: ONE, m }).facs.filter((f) => f.kind !== 'root') })
}
function radicalOf(m: Glied['m']): string {
  return gliedTerm({ c: ONE, m })
    .facs.filter((f) => f.kind === 'root')
    .map((f) => termBodyLatex(sterm(1, [f])))
    .join('')
}

const needsCombining = (s: SSum) => likeGroups(s).some((g) => g.members.length >= 2)

// Nebenrechnung: (2 + 3 - 1)\sqrt{3}, 3 + 2 = 5
function combineDetail(s: SSum): string {
  const parts: string[] = []
  for (const g of likeGroups(s)) {
    if (g.members.length < 2) continue
    const list = g.members.map((x, i) => {
      const abs = ratSign(x.c) < 0 ? ratNeg(x.c) : x.c
      return `${i === 0 ? (ratSign(x.c) < 0 ? '-' : '') : ratSign(x.c) < 0 ? ' - ' : ' + '}${abs.n}`
    })
    if (g.m.size === 0) {
      parts.push(`${list.join('')} = ${sumOf(g.members.map((x) => x.c)).n}`)
      continue
    }
    const radical = termBodyLatex(gliedTerm({ c: ONE, m: g.m }))
    parts.push(`\\left(${list.join('')}\\right)${radical}`)
  }
  return parts.join(',\\quad ')
}

// --- Nenner rational machen mit dem Gegenstück ---

type GegMode = 'ok' | 'gleich' | 'plus' | 'nurnenner' | 'zahl'

const denHasRoot = (den: SSum) => den.some((t) => rootsOf(t).length > 0)

// Zähler mal Faktor: eine Zahl (mit Buchstaben) gleich hineinmultipliziert, sonst als Klammer
function numTimes(numerator: SSum, factor: SSum): SSum {
  if (numerator.length === 1 && !hasGroup(numerator[0]) && rootsOf(numerator[0]).length === 0) return factor.map((f) => termMul(numerator[0], f))
  if (numerator.length === 1 && !hasGroup(numerator[0])) return [{ ...numerator[0], facs: [...numerator[0].facs, sgroup(factor)] }]
  if (sameSum(numerator, factor)) return [sterm(1, [sgroup(factor, 2)])]
  return [sterm(1, [sgroup(numerator), sgroup(factor)])]
}

// a² − b² (bzw. mit dem Fehler) als Summe; ein Nenner 1 fällt weg, ein negativer Nenner gibt sein Minus an den Zähler
function conjugateDen(u: STerm, v: STerm, mode: GegMode): Poly {
  const zahl = mode === 'zahl'
  const a2 = termValue(square(u, zahl))
  const b2 = termValue(square(v, zahl))
  return polyAdd(a2, mode === 'plus' ? b2 : polyMul(constPoly(rat(-1)), b2))
}

// positiver Summand nach vorn (21\sqrt{11} - 42 statt -42 + 21\sqrt{11})
export function positiveFirst(s: SSum): SSum {
  const i = s.findIndex((t) => t.sign > 0)
  return i <= 0 ? s : [s[i], ...s.slice(0, i), ...s.slice(i + 1)]
}

function asFraction(numerator: SSum, den: Poly): SExpr {
  if (den.size === 0) throw new Error('Nenner 0')
  const d = polyToSum(den)
  if (d.length === 1 && d[0].facs.length === 0) {
    const flip = d[0].sign < 0
    const n = flip ? positiveFirst(numerator.map(negate)) : numerator
    return d[0].coef === 1n ? { num: n, den: null } : { num: n, den: [{ ...d[0], sign: 1 }] }
  }
  return { num: numerator, den: d }
}

function gegenstueck(e: SExpr, mode: GegMode): SExpr | null {
  const den = e.den!
  if (den.length !== 2) throw new Error('Nenner aus zwei Summanden')
  const [u, v] = den
  const conj = [u, negate(v)]
  switch (mode) {
    case 'ok':
    case 'plus':
      return asFraction(numTimes(e.num, conj), conjugateDen(u, v, mode))
    case 'gleich':
      return asFraction(numTimes(e.num, den), conjugateDen(u, v, 'ok'))
    case 'nurnenner':
      return asFraction(e.num, conjugateDen(u, v, 'ok'))
    case 'zahl':
      return u.coef >= 2n || v.coef >= 2n ? asFraction(numTimes(e.num, conj), conjugateDen(u, v, 'zahl')) : null
  }
}

// --- Kürzen ---

function cancelFactor(e: SExpr): bigint {
  if (!e.den || e.den.length !== 1 || e.den[0].facs.length > 0) return 1n
  let g = e.den[0].coef
  for (const t of e.num) g = gcdOf(g, t.coef)
  return g
}

function cancel(e: SExpr, which: 'alle' | 'erster' | 'letzter'): SExpr {
  const g = cancelFactor(e)
  const d = e.den![0].coef / g
  const n = e.num.map((t, i) => {
    const hit = which === 'alle' || (which === 'erster' && i === 0) || (which === 'letzter' && i === e.num.length - 1)
    return hit ? { ...t, coef: t.coef / g } : t
  })
  return { num: n, den: d === 1n ? null : [sterm(d)] }
}

// --- Summe unter der Wurzel ---

type AusMode = 'ok' | 'gliedweise' | 'hoch' | 'eins' | 'teil'

// Wurzel aus einer Summe, unter der sich etwas zusammenfassen oder ausklammern lässt (sonst bleibt sie, z. B. \sqrt{1 + b})
function sumRootOf(t: STerm): Extract<SF, { kind: 'root' }> | null {
  return (
    rootsOf(t).find((r) => {
      if (r.rad.length < 2) return false
      if (sumValue(r.rad).size === 1) return true
      const c = contentOf(r.rad)
      return c.g !== 1n || c.m.size > 0
    }) ?? null
  )
}

type Content = { readonly g: bigint; readonly m: ReadonlyMap<string, number>; readonly rest: SSum }

function contentOf(rad: SSum): Content {
  let g = 0n
  for (const t of rad) g = gcdOf(g, t.coef)
  const maps = rad.map(letterMap)
  const names = new Set(maps.flatMap((m) => [...m.keys()]))
  const m = new Map<string, number>()
  for (const l of names) {
    const min = Math.min(...maps.map((x) => x.get(l) ?? 0))
    if (min > 0) m.set(l, min)
  }
  const rest = rad.map((t, i) => partsTerm(t.coef / g, new Map([...maps[i]].map(([l, e]) => [l, e - (m.get(l) ?? 0)]))))
  return { g, m, rest }
}

function replaceRoot(t: STerm, root: Extract<SF, { kind: 'root' }>, rad: SSum): STerm {
  return { ...t, facs: t.facs.map((f) => (f === root ? sroot(root.index, rad) : f)) }
}

function ausklammernTerm(t: STerm, mode: AusMode): { terms: STerm[]; applied: boolean; like: boolean; content: string } | null {
  const r = sumRootOf(t)
  if (!r) return null
  if (r.rad.some((x) => x.sign < 0 || x.facs.some((f) => f.kind !== 'letter'))) throw new Error('Radikand mit Wurzeln oder Klammern')
  const value = sumValue(r.rad)
  const like = value.size === 1
  if (mode === 'gliedweise') {
    const o: STerm = { ...t, facs: t.facs.filter((f) => f !== r) }
    const terms = r.rad.flatMap((x) => polyToSum(polyMul(termValue(o), polyRoot(termValue(x), r.index))))
    return { terms, applied: true, like, content: '' }
  }
  if (like) {
    const g = [...value.values()][0]
    const letters = new Map([...g.m].map(([k, e]) => [k.slice(2), Number(e.n)]))
    if (mode === 'hoch') {
      const n = r.rad.length
      const ok = letters.size > 0 && r.rad.every((x) => termBodyLatex({ ...x, coef: 1n }) === termBodyLatex({ ...r.rad[0], coef: 1n }))
      const raised = new Map([...letters].map(([l, e]) => [l, e * n]))
      return { terms: [replaceRoot(t, r, [partsTerm(g.c.n, raised)])], applied: ok, like, content: '' }
    }
    if (mode !== 'ok') return { terms: [t], applied: false, like, content: '' }
    return { terms: [replaceRoot(t, r, [partsTerm(g.c.n, letters)])], applied: true, like, content: '' }
  }
  const c = contentOf(r.rad)
  if (c.g === 1n && c.m.size === 0) throw new Error('nichts auszuklammern')
  const contentLatex = termBodyLatex(partsTerm(c.g, c.m))
  const withRest = (rest: SSum): SSum => {
    if (rest.length === 1) return [partsTerm(c.g * rest[0].coef, mergeLetters(c.m, letterMap(rest[0])))]
    return [partsTerm(c.g, c.m, sgroup(rest))]
  }
  switch (mode) {
    case 'ok':
      return { terms: [replaceRoot(t, r, withRest(c.rest))], applied: true, like, content: contentLatex }
    case 'eins': {
      const rest = c.rest.filter((x) => !(x.coef === 1n && x.facs.length === 0))
      return { terms: [replaceRoot(t, r, withRest(rest))], applied: rest.length < c.rest.length && rest.length > 0, like, content: contentLatex }
    }
    case 'teil':
      return { terms: [replaceRoot(t, r, withRest([c.rest[0], ...r.rad.slice(1)]))], applied: true, like, content: contentLatex }
    default:
      return { terms: [t], applied: false, like, content: contentLatex }
  }
}

function ausklammernSum(s: SSum, mode: AusMode): { sum: SSum; applied: boolean; like: boolean; content: string } {
  const out: STerm[] = []
  let applied = false
  let like = false
  let content = ''
  for (const t of s) {
    const r = ausklammernTerm(t, mode)
    if (!r) {
      out.push(t)
      continue
    }
    out.push(...r.terms)
    applied ||= r.applied
    like ||= r.like
    content ||= r.content
  }
  return { sum: out, applied, like, content }
}

// --- Schritt bauen: falsche Antworten mit anderem Wert, jede Formel nur einmal ---

type Candidate = { readonly rule: string; readonly make: () => SExpr | null }

// Gegenprobe mit Zahlen (zusätzlich zum exakten Vergleich): verschiedene Werte für alle Buchstaben, keiner gleich 1 oder 4
const CHECK_ENVS: readonly Record<string, number>[] = [0, 1].map((i) => Object.fromEntries('abcpqrstuvwxyz'.split('').map((l, j) => [l, 1.37 + ((i * 7 + j * 5) % 23) * 0.173])))

function numericallyEqual(a: SExpr, b: SExpr): boolean {
  return CHECK_ENVS.every((env) => {
    const u = evaluate(sexprExpr(a), env)
    const v = evaluate(sexprExpr(b), env)
    return Number.isFinite(u) && Number.isFinite(v) && Math.abs(u - v) <= 1e-9 * Math.max(1, Math.abs(u), Math.abs(v))
  })
}

function buildSumStep(kind: RootStepKind, index: number, before: SExpr, after: SExpr, candidates: readonly Candidate[], used: SValue[], text?: { title: string; question: string }, detail?: string): RStep<SExpr> {
  const correct = sexprLatex(after)
  const value = sexprValue(after)
  const seen: SValue[] = [value, ...used]
  const latexSeen = new Set([correct, sexprLatex(before)])
  const wrongs: RWrong<SExpr>[] = []
  for (const c of candidates) {
    let whole: SExpr | null
    let v: SValue
    try {
      whole = c.make()
      if (!whole) continue
      v = sexprValue(whole)
    } catch {
      continue
    }
    const latex = sexprLatex(whole)
    if (latexSeen.has(latex) || seen.some((s) => svalueEquals(s, v)) || numericallyEqual(whole, after)) continue
    seen.push(v)
    used.push(v)
    latexSeen.add(latex)
    wrongs.push({ rule: c.rule, latex, whole })
  }
  const { title, question } = text ?? TEXTS[kind]('wurzel')
  return { id: `${kind}-${index + 1}`, kind, title, question: `${question}: $${sexprLatex(before)}$`, before: sexprLatex(before), correct, wrongs, whole: after, detail, target: 'wurzel' }
}

// --- Rechenweg ---

export function solveSum(root: SExpr): RootSolution<SExpr> {
  const steps: RStep<SExpr>[] = []
  const used: SValue[] = []
  let cur = root
  const push = (kind: RootStepKind, after: SExpr, candidates: Candidate[], text?: { title: string; question: string }, detail?: string) => {
    steps.push(buildSumStep(kind, steps.length, cur, after, candidates, used, text, detail))
    cur = after
  }
  for (let guard = 0; guard < 10; guard++) {
    const before = cur
    if (before.den && denHasRoot(before.den)) {
      const [u, v] = before.den
      const conj = sumLatex([u, negate(v)])
      const modes: GegMode[] = ['gleich', 'plus', 'nurnenner', 'zahl']
      push('gegenstueck', gegenstueck(before, 'ok')!, modes.map((m) => ({ rule: `wg-gegen-${m}`, make: () => gegenstueck(before, m) })), undefined, conj)
      continue
    }
    if (before.num.some((t) => sumRootOf(t) !== null)) {
      const ok = ausklammernSum(before.num, 'ok')
      const modes: AusMode[] = ['gliedweise', 'hoch', 'eins', 'teil']
      const text = ok.like ? { title: 'Unter der Wurzel zusammenfassen', question: 'Fasse unter der Wurzel zusammen' } : TEXTS.ausklammern('wurzel')
      push(
        'ausklammern',
        { num: ok.sum, den: before.den },
        modes.map((m) => ({ rule: `wg-aus-${m}`, make: () => {
          const r = ausklammernSum(before.num, m)
          return r.applied ? { num: r.sum, den: before.den } : null
        } })),
        text,
        ok.content || undefined,
      )
      continue
    }
    if (before.num.some(hasGroup)) {
      const ok = expandSum(before.num, 'ok')
      const modes: BinMode[] = ['gemischt', 'zwei', 'formel', 'zahl', 'vorzeichen', 'teil', 'plus']
      push(
        'ausmultiplizieren',
        { num: ok.sum, den: before.den },
        modes.map((m) => ({ rule: `wg-bin-${m}`, make: () => {
          const r = expandSum(before.num, m)
          return r.applied ? { num: r.sum, den: before.den } : null
        } })),
        undefined,
        ok.formulas.join(',\\quad '),
      )
      continue
    }
    if (before.num.some((t) => extractable(t) !== null)) {
      const modes: ZMode[] = ['quadrat', 'halbiert', 'rest', 'restweg', 'index']
      const detail = extractDetail(before.num)
      push(
        'ziehen',
        { num: extractSum(before.num, 'ok').sum, den: before.den },
        modes.map((m) => ({ rule: `wg-teil-${m}`, make: () => {
          const r = extractSum(before.num, m)
          return r.applied ? { num: r.sum, den: before.den } : null
        } })),
        { title: 'Teilweise Wurzel ziehen', question: 'Ziehe in jedem Summanden die Wurzel, so weit es geht' },
        detail || undefined,
      )
      continue
    }
    if (needsCombining(before.num)) {
      const modes: GMode[] = ['radikand', 'mal', 'vorzeichen', 'eins', 'ungleich', 'zahl']
      push(
        'gleichartig',
        { num: combine(before.num, 'ok').sum, den: before.den },
        modes.map((m) => ({ rule: `wg-sum-${m}`, make: () => {
          const r = combine(before.num, m)
          return r.applied ? { num: r.sum, den: before.den } : null
        } })),
        undefined,
        combineDetail(before.num),
      )
      continue
    }
    if (cancelFactor(before) > 1n) {
      const candidates: Candidate[] = before.num.length >= 2 ? [{ rule: 'wg-kuerzen-summand', make: () => cancel(before, 'erster') }, { rule: 'wg-kuerzen-summand', make: () => cancel(before, 'letzter') }] : []
      push('kuerzen', cancel(before, 'alle'), candidates, { title: 'Kürzen', question: 'Kürze jeden Summanden' }, `${cancelFactor(before)}`)
      continue
    }
    break
  }
  return { steps, result: cur }
}

