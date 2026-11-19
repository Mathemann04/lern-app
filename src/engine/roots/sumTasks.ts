import type { Rng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import type { RootSolution } from './solve.ts'
import { solveSum } from './sumSolve.ts'
import { type SExpr, type SF, type STerm, negate, sgroup, sletter, sroot, srootOf, sterm, sumLatex } from './sumTerm.ts'

// Baukasten für Summen mit Wurzeln (M13 Schritt 5c-2b-2), neue Familien der Stufen 3 bis 5. Jede Familie setzt ihre Aufgaben aus
// Teilen zusammen (Anzahl der Summanden, Zahlen davor, Wurzelexponent, Buchstaben, Art der Klammer, Zusatzsummand), damit sich die
// Aufgaben nicht nur in den Zahlen unterscheiden.
// gleichartig: teilweise ziehen, dann zusammenfassen (√12 + √27 = 5√3), ab Stufe 4 mit Buchstaben und dritten Wurzeln
// binomisch: binomische Formeln und jeder mit jedem, ab Stufe 4 mit Buchstaben, in Stufe 5 mit Zusatzsummand
// gegenstueck: Nenner rational mit dem Gegenstück (dritte binomische Formel), ab Stufe 4 mit Buchstaben und Summe im Zähler
// ausklammern: Summe unter der Wurzel erst zusammenfassen oder ausklammern (Stufe 4 und 5)

export type SumFamily = 'gleichartig' | 'binomisch' | 'gegenstueck' | 'ausklammern'
export const SUM_FAMILIES: readonly SumFamily[] = ['gleichartig', 'binomisch', 'gegenstueck', 'ausklammern']

const LETTERS = ['a', 'b', 'c', 'x', 'y', 'z', 'p', 'q', 'r', 's', 'u', 'v', 'w', 't']
const twoLetters = (rng: Rng) => rng.shuffle(LETTERS).slice(0, 2).sort()

const SQUAREFREE = [2, 3, 5, 6, 7, 10, 11]
const CUBEFREE = [2, 3, 4, 5, 6]

const signed = (t: STerm, minus: boolean): STerm => (minus ? negate(t) : t)
const rootTerm = (c: number, p: number, k = 2, letters: ReadonlyArray<readonly [string, number]> = [], outside: readonly SF[] = []): STerm => sterm(c, [...outside, srootOf(k, p, letters)])
const numTerm = (c: number) => sterm(c)
const letterRoot = (c: number, l: string, n = 1): STerm => sterm(c, [srootOf(2, n, [[l, 1]])])

// --- gleichartig: teilweise ziehen und zusammenfassen ---

function gleichartig(rng: Rng, level: Level): SExpr {
  const k = level === 3 ? 2 : rng.chance(level === 4 ? 0.3 : 0.35) ? 3 : 2
  const letter = level >= 4 && rng.chance(k === 2 ? 0.55 : 0.3) ? rng.pick(LETTERS) : null
  const pool = k === 2 ? SQUAREFREE.slice(0, 6) : CUBEFREE
  const [base, other] = rng.shuffle(pool)
  const count = level === 3 ? rng.pick([2, 3, 3]) : level === 4 ? rng.pick([2, 3, 3]) : rng.pick([3, 3, 4])
  const secondAt = rng.chance(level === 3 ? 0.25 : level === 4 ? 0.3 : 0.45) ? rng.int(1, count - 1) : -1
  const pulls = k === 2 ? [1, 2, 2, 3, 3, 4, 5] : [1, 2, 2, 3]
  const terms: STerm[] = []
  for (let i = 0; i < count; i++) {
    const r = i === secondAt ? other : base
    const s = rng.pick(pulls)
    const c = rng.chance(0.4) ? rng.int(2, 4) : 1
    const outside: SF[] = []
    const inner: Array<[string, number]> = []
    if (letter) {
      // Buchstabe unter der Wurzel mit Hochzahl 1 oder k + 1 (a, a³ bzw. a, a⁴), manchmal einer davor
      const e = rng.chance(0.45) ? k + 1 : 1
      inner.push([letter, e])
      if (e === 1 && rng.chance(0.3)) outside.push(sletter(letter))
    }
    const term = signed(rootTerm(c, s ** k * r, k, inner, outside), i > 0 && rng.chance(0.4))
    // jeder Radikand nur einmal (sonst wäre schon vor dem Ziehen etwas zusammenzufassen)
    if (terms.some((x) => sumLatex(x.facs.filter((f) => f.kind === 'root').map((f) => sterm(1, [f]))) === sumLatex(term.facs.filter((f) => f.kind === 'root').map((f) => sterm(1, [f]))))) continue
    terms.push(term)
  }
  return { num: terms, den: null }
}

// --- binomisch: binomische Formeln, jeder mit jedem ---

type Piece = () => STerm

function numberRoot(rng: Rng, avoid: number[], coefChance: number): STerm {
  const p = rng.pick(SQUAREFREE.filter((x) => !avoid.includes(x)))
  avoid.push(p)
  return rootTerm(rng.chance(coefChance) ? rng.int(2, 3) : 1, p)
}

// Zusatzsummand, der nach dem Ziehen zum gemischten Glied passt: ± c√(s² · r)
function extraLike(rng: Rng, r: number, minus: boolean): STerm {
  const s = rng.pick([1, 2, 2, 3])
  return signed(rootTerm(rng.chance(0.3) ? 2 : 1, s * s * r), minus)
}

function binomisch(rng: Rng, level: Level): SExpr {
  const kinds = level === 3 ? (['quadrat', 'quadrat', 'dritte', 'distrib', 'produkt'] as const) : level === 4 ? (['quadrat', 'dritte', 'distrib', 'produkt', 'buchstaben', 'buchstaben'] as const) : (['extra', 'zweiquadrate', 'produkt', 'buchstaben', 'dritte'] as const)
  const kind = rng.pick(kinds)
  const avoid: number[] = []
  const coefChance = level === 3 ? 0.3 : 0.4
  const rootOrNumber: Piece = () => (rng.chance(0.4) ? numTerm(rng.int(1, 5)) : numberRoot(rng, avoid, coefChance))
  const order = (u: STerm, v: STerm) => (rng.chance(0.3) ? [v, u] : [u, v])
  switch (kind) {
    case 'quadrat': {
      const [u, v] = order(numberRoot(rng, avoid, coefChance), rootOrNumber())
      return { num: [sterm(1, [sgroup([u, signed(v, rng.chance(0.5))], 2)])], den: null }
    }
    case 'dritte': {
      const u = numberRoot(rng, avoid, coefChance)
      const v = rootOrNumber()
      const [a, b] = order(u, v)
      const plus = [a, b]
      const minus = [a, negate(b)]
      const product = sterm(1, rng.chance(0.5) ? [sgroup(plus), sgroup(minus)] : [sgroup(minus), sgroup(plus)])
      // Zusatzsummand, damit danach noch etwas zusammenzufassen ist
      const extra = rng.chance(0.5) ? signed(rootTerm(1, rng.pick([8, 12, 18, 20, 27, 50])), rng.chance(0.4)) : signed(numTerm(rng.int(1, 6)), rng.chance(0.5))
      return { num: rng.chance(0.5) ? [product, extra] : [extra, product], den: null }
    }
    case 'distrib': {
      const p = rng.pick([2, 3, 5, 6])
      const o = rootTerm(rng.chance(coefChance) ? 2 : 1, p)
      const count = rng.chance(0.75) ? 2 : 3
      const inside: STerm[] = []
      const used: number[] = []
      for (let i = 0; i < count; i++) {
        const q = rng.pick([2, 3, 5, 6, 8, 10, 12, 15, 18].filter((x) => !used.includes(x)))
        used.push(q)
        inside.push(signed(rng.chance(0.2) ? numTerm(rng.int(1, 4)) : rootTerm(rng.chance(0.25) ? 2 : 1, q), i > 0 && rng.chance(0.45)))
      }
      return { num: [{ ...o, facs: [...o.facs, sgroup(inside)] }], den: null }
    }
    case 'produkt': {
      // gleiche Wurzel in beiden Klammern, damit sich danach etwas zusammenfassen lässt
      const p = rng.pick(SQUAREFREE)
      const first = [numTerm(rng.int(1, 5)), rootTerm(rng.chance(0.3) ? 2 : 1, p)]
      const second = [numTerm(rng.int(1, 5)), rootTerm(rng.chance(0.3) ? 2 : 1, p)]
      const g1 = rng.chance(0.3) ? [first[1], signed(first[0], rng.chance(0.5))] : [first[0], signed(first[1], rng.chance(0.4))]
      const g2 = rng.chance(0.3) ? [second[1], signed(second[0], rng.chance(0.5))] : [second[0], signed(second[1], rng.chance(0.6))]
      return { num: [sterm(1, [sgroup(g1), sgroup(g2)])], den: null }
    }
    case 'buchstaben': {
      const [a, b] = twoLetters(rng)
      const u = letterRoot(rng.chance(0.3) ? 2 : 1, a)
      const v = rng.chance(0.65) ? letterRoot(1, b) : numTerm(rng.int(1, 4))
      const which = rng.pick(['quadrat', 'quadrat', 'dritte'] as const)
      if (which === 'quadrat') {
        const sq = sterm(1, [sgroup([u, signed(v, rng.chance(0.5))], 2)])
        if (level >= 5 || rng.chance(0.4)) {
          // gemischtes Glied wieder abziehen oder dazuzählen: a + b bzw. a + 2√(ab) + b ± …
          const mixed = sterm(rng.pick([1, 2, 4]), v.facs.length > 0 ? [srootOf(2, 1, [[a, 1], [b, 1]])] : [srootOf(2, 1, [[a, 1]])])
          return { num: [sq, signed(mixed, rng.chance(0.6))], den: null }
        }
        return { num: [sq], den: null }
      }
      const extra = v.facs.length > 0 ? sterm(rng.int(1, 3), [sletter(b)]) : numTerm(rng.int(1, 9))
      return { num: [sterm(1, [sgroup([u, v]), sgroup([u, negate(v)])]), signed(extra, rng.chance(0.4))], den: null }
    }
    case 'extra': {
      const u = numberRoot(rng, avoid, 0.3)
      const v = rng.chance(0.7) ? numberRoot(rng, avoid, 0.3) : numTerm(rng.int(1, 4))
      const minus = rng.chance(0.5)
      const sq = sterm(1, [sgroup([u, signed(v, minus)], 2)])
      // die Wurzel des gemischten Glieds: Produkt der beiden Radikanden
      const radOf = (t: STerm) => {
        const f = t.facs[0]
        return f && f.kind === 'root' ? f.rad[0].coef : 1n
      }
      const r = Number(radOf(u) * radOf(v))
      const extra = extraLike(rng, r, !minus && rng.chance(0.7))
      return { num: rng.chance(0.75) ? [sq, extra] : [extra, sq], den: null }
    }
    case 'zweiquadrate': {
      const letters = rng.chance(0.5) ? twoLetters(rng) : null
      const u = letters ? letterRoot(1, letters[0]) : numberRoot(rng, avoid, 0.3)
      const v = letters ? letterRoot(1, letters[1]) : numberRoot(rng, avoid, 0.2)
      const first = sterm(1, [sgroup([u, v], 2)])
      const second = sterm(1, [sgroup([u, negate(v)], 2)])
      return { num: [first, signed(second, rng.chance(0.6))], den: null }
    }
  }
}

// --- gegenstueck: Nenner rational machen mit dem Gegenstück ---

function gegenstueck(rng: Rng, level: Level): SExpr {
  const avoid: number[] = []
  const kinds = level === 3 ? (['zahl', 'zahl', 'wurzel', 'quadrat'] as const) : level === 4 ? (['zahl', 'wurzel', 'quadrat', 'buchstaben', 'buchstaben'] as const) : (['quadrat', 'wurzel', 'buchstaben', 'buchstabenquadrat', 'zahl'] as const)
  const kind = rng.pick(kinds)
  const minus = rng.chance(0.5)
  if (kind === 'buchstaben' || kind === 'buchstabenquadrat') {
    const [a, b] = twoLetters(rng)
    const u = letterRoot(1, a)
    const v = rng.chance(0.6) ? letterRoot(1, b) : numTerm(rng.int(1, 3))
    const den = [u, signed(v, minus)]
    if (kind === 'buchstabenquadrat') {
      // Zähler: das Gegenstück (nie der Nenner selbst, das wäre 1)
      return { num: [u, signed(v, !minus)], den }
    }
    const top = rng.pick([() => [numTerm(rng.int(1, 6))], () => [u], () => [sterm(rng.int(2, 3), [sletter(a)])], () => [sterm(1, [sletter(b)])]])()
    return { num: v.facs.length === 0 && top[0].facs.some((f) => f.kind === 'letter' && f.name === b) ? [numTerm(rng.int(2, 6))] : top, den }
  }
  // Nenner aus Zahlen: √p ± √q, c√p ± √q, a ± √p oder √p ± a
  let u: STerm
  let v: STerm
  if (rng.chance(0.45)) {
    const p = rng.pick([2, 3, 5, 6, 7, 10, 11, 13])
    const root = rootTerm(rng.chance(level === 3 ? 0.2 : 0.3) ? 2 : 1, p)
    const a = rng.pick([1, 2, 2, 3, 3, 4, 5].filter((x) => x * x !== Number(root.coef * root.coef) * p))
    ;[u, v] = rng.chance(0.5) ? [numTerm(a), root] : [root, numTerm(a)]
  } else {
    const first = numberRoot(rng, avoid, 0.35)
    const second = numberRoot(rng, avoid, 0.15)
    ;[u, v] = rng.chance(0.5) ? [first, second] : [second, first]
  }
  const square = (t: STerm) => {
    const f = t.facs[0]
    return Number(t.coef * t.coef) * (f && f.kind === 'root' ? Number(f.rad[0].coef) : 1)
  }
  // in Stufe 3 meist so, dass der Nenner nach dem Erweitern positiv ist
  if (level === 3 && square(u) < square(v) && rng.chance(0.85)) [u, v] = [v, u]
  const den = [u, signed(v, minus)]
  const d = Math.abs(square(u) - square(v))
  if (kind === 'quadrat') {
    // Zähler: das Gegenstück (dann steht oben ein Quadrat) oder eine andere Summe mit derselben Wurzel (dann jeder mit jedem);
    // nie der Nenner selbst, das wäre 1
    if (rng.chance(0.65)) return { num: [u, signed(v, !minus)], den }
    const root = u.facs.length > 0 ? u : v
    const other = numTerm(rng.pick([1, 2, 3, 4, 5].filter((x) => ![u, v].some((t) => t.facs.length === 0 && t.coef === BigInt(x)))))
    return { num: rng.chance(0.5) ? [root, signed(other, rng.chance(0.5))] : [other, signed(root, rng.chance(0.5))], den }
  }
  if (kind === 'wurzel') {
    // Wurzel im Zähler, oft dieselbe wie im Nenner: \frac{\sqrt{3}}{\sqrt{3} - 1}
    const inDen = [u, v].map((t) => t.facs[0]).filter((f): f is Extract<SF, { kind: 'root' }> => f !== undefined && f.kind === 'root')
    const q = inDen.length > 0 && rng.chance(0.7) ? Number(rng.pick(inDen).rad[0].coef) : rng.pick([2, 3, 5])
    return { num: [rootTerm(rng.chance(0.3) ? rng.int(2, 3) : 1, q)], den }
  }
  // Zähler eine Zahl: oft ein Vielfaches des Nenners nach dem Erweitern, dann wird gekürzt
  const c = rng.chance(0.55) ? d * rng.pick([1, 1, 2, 3]) : rng.int(1, 6)
  return { num: [numTerm(Math.max(1, c))], den }
}

// --- ausklammern: Summe unter der Wurzel ---

function ausklammern(rng: Rng, level: Level): SExpr {
  const [a, b] = twoLetters(rng)
  const like = rng.chance(level === 4 ? 0.45 : 0.3)
  const outside = rng.chance(0.25) ? rng.int(2, 3) : 1
  if (like) {
    // gleichartige Summanden unter der Wurzel: zusammenfassen, dann ziehen
    const total = rng.pick([8, 12, 18, 20, 25, 27, 32, 45, 50, 72])
    const c1 = rng.int(1, total - 1)
    const e = rng.pick([1, 2, 2, 3])
    const letters = rng.chance(0.3) ? [sletter(a, e), sletter(b)] : [sletter(a, e)]
    return { num: [sterm(outside, [sroot(2, [sterm(c1, letters), sterm(total - c1, letters)])])], den: null }
  }
  // gemeinsamer Faktor: Quadratzahl und Quadrat eines Buchstaben, Rest ohne gemeinsamen Faktor
  const s = rng.pick([1, 2, 2, 3, 4, 5])
  const withLetter = s === 1 || rng.chance(0.65)
  const contentLetters: Array<[string, number]> = withLetter ? [[a, 2]] : []
  const restKind = rng.pick(['eins', 'eins', 'buchstabe', 'zwei'] as const)
  const rest: Array<{ c: number; letters: Array<[string, number]> }> =
    restKind === 'eins'
      ? [{ c: 1, letters: [] }, { c: rng.pick([1, 2, 3]), letters: [[rng.chance(0.5) ? a : b, 1]] }]
      : restKind === 'buchstabe'
        ? [{ c: 1, letters: [[a, 1]] }, { c: 1, letters: [[b, 1]] }]
        : [{ c: rng.pick([2, 3, 5]), letters: [[b, 1]] }, { c: rng.pick([1, 7]), letters: [] }]
  if (rng.chance(0.4)) rest.reverse()
  const termOf = (c: number, lists: ReadonlyArray<ReadonlyArray<readonly [string, number]>>) => {
    const exps = new Map<string, number>()
    for (const list of lists) for (const [l, e] of list) exps.set(l, (exps.get(l) ?? 0) + e)
    return sterm(c, [...exps.keys()].sort().map((l) => sletter(l, exps.get(l)!)))
  }
  const rad = rest.map((r) => termOf(s * s * r.c, [contentLetters, r.letters]))
  const main = sterm(outside, [sroot(2, rad)])
  if (level >= 5 && rng.chance(0.6)) {
    // gleichartiger Zusatzsummand: dieselbe Summe ohne gemeinsamen Faktor unter der Wurzel, derselbe Buchstabe davor
    const restSum = rest.map((r) => termOf(r.c, [r.letters]))
    const c = rng.pick([1, 2, 3, 4].filter((x) => x !== s * outside))
    const extra = sterm(c, [...(withLetter ? [sletter(a)] : []), sroot(2, [sterm(1, [sgroup(restSum)])])])
    const minus = rng.chance(0.5)
    return { num: rng.chance(0.7) ? [main, signed(extra, minus)] : [extra, signed(main, minus)], den: null }
  }
  return { num: [main], den: null }
}

// --- Aufgabe bauen ---

export function sumRootFor(rng: Rng, family: SumFamily, level: Level): SExpr {
  switch (family) {
    case 'gleichartig':
      return gleichartig(rng, level)
    case 'binomisch':
      return binomisch(rng, level)
    case 'gegenstueck':
      return gegenstueck(rng, level)
    case 'ausklammern':
      return ausklammern(rng, level)
  }
}

export const solveSumTask = (root: SExpr): RootSolution<SExpr> => solveSum(root)
