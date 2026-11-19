import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, rat } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { MAX_ROOT_INDEX, type RootRoute, type RootSolution, type RootTarget, anyRoot, maxRootIndex, solveRoot } from './solve.ts'
import { type SumFamily, SUM_FAMILIES, solveSumTask, sumRootFor } from './sumTasks.ts'
import { type SExpr, polyEq, sexprLatex, sexprLetters, sumValue } from './sumTerm.ts'
import { type Fac, type Flat, extractInt, flatLatex, fnum, fparen, fpow, froot, gcdOf, lettersOf, rootForm, valueOf } from './term.ts'

// Baukasten der Wurzelgesetze (M13 Schritt 5c-2b): Familien je Stufe, jede setzt ihre Aufgaben aus Teilen zusammen (Anzahl und
// Art der Faktoren, oben oder unten, Wurzelexponenten, Zahlen vor der Wurzel, Buchstaben), damit sich die Aufgaben einer Stufe
// nicht nur in den Zahlen unterscheiden.
// Stufe 1 Zahlen: Wurzeln malnehmen und teilen, Nenner rational machen, Potenzen mit Bruch-Hochzahl ausrechnen
// Stufe 2 Produkte: ein Buchstabe als Potenz schreiben, Wurzeln mit Buchstaben malnehmen, Nenner rational
// Stufe 3 Summen der Hochzahlen: zwei Buchstaben, Klammern mit Hochzahl, Brüche unter der Wurzel
// Stufe 4 Zerlegen: verschiedene Wurzelexponenten zu einer Wurzel, dritte und vierte Wurzel im Nenner, teilweise Wurzel ziehen
// Stufe 5 Profi: Wurzeln in Wurzeln, Klammern um Brüche aus Wurzeln, alles zusammen
// Seit 5c-2b-2 in Stufe 3 bis 5 auch Summen mit Wurzeln (sumTasks.ts): gleichartige Wurzeln, binomische Formeln, Gegenstück,
// Summe unter der Wurzel.

type ProductFamily = 'zahlwurzeln' | 'rational' | 'bruchhoch' | 'zahlpotenz' | 'alspotenz' | 'buchstabenwurzeln' | 'klammer' | 'wurzelform' | 'verschachtelt' | 'profi'
export type RootFamily = ProductFamily | SumFamily

export const isSumFamily = (f: RootFamily): f is SumFamily => (SUM_FAMILIES as readonly string[]).includes(f)

// Aufgabe mit Produkten und Brüchen (5c-2b-1)
export type RootTask = {
  readonly kind: 'produkt'
  readonly level: Level
  readonly family: RootFamily
  readonly root: Flat
  readonly latex: string
  readonly route: RootRoute
  readonly target: RootTarget
  readonly solution: RootSolution
  readonly letters: readonly string[]
}

// Aufgabe mit Summen (5c-2b-2); conditions: Bedingungen für das Erweitern mit dem Gegenstück wie „a \ne b“ (LaTeX)
export type RootSumTask = {
  readonly kind: 'summe'
  readonly level: Level
  readonly family: SumFamily
  readonly root: SExpr
  readonly latex: string
  readonly target: 'wurzel'
  readonly solution: RootSolution<SExpr>
  readonly letters: readonly string[]
  readonly conditions: readonly string[]
}

export type AnyRootTask = RootTask | RootSumTask

type Built = { readonly root: Flat; readonly route: RootRoute; readonly target: RootTarget }

const LETTERS = ['a', 'b', 'c', 'x', 'y', 'z', 'p', 'q', 'r', 's', 'u', 'v', 'w', 't']
// alphabetisch, damit unter einer Wurzel die Buchstaben in der üblichen Reihenfolge stehen
const distinctLetters = (rng: Rng, count: number) => rng.shuffle(LETTERS).slice(0, count).sort()

const SQUARE_RADICANDS = [2, 3, 5, 6, 7, 8, 10, 12, 14, 15, 18, 20, 21, 24, 27, 28, 32, 45, 48, 50, 54, 63, 72, 75, 98]
const CUBE_RADICANDS = [2, 3, 4, 6, 9, 12, 16, 18, 24, 32, 36, 48, 54, 72, 81]
const radicandsFor = (k: number) => (k === 2 ? SQUARE_RADICANDS : k === 3 ? CUBE_RADICANDS : [2, 3, 4, 8, 9, 27, 32, 48, 162])

// Faktoren oben und unten in zufälliger Reihenfolge, mindestens einer oben (sonst eine Zahl)
function arrange(rng: Rng, items: readonly { fac: Fac; top: boolean }[], numerator?: Fac): Flat {
  const top = items.filter((i) => i.top).map((i) => i.fac)
  const bot = items.filter((i) => !i.top).map((i) => i.fac)
  if (top.length === 0) top.push(numerator ?? fnum(rng.pick([1, 2, 3, 4, 6, 10, 12])))
  return { sign: 1, top, bot }
}

// --- Stufe 1: Zahlen ---

// Wurzeln mit gleichem Wurzelexponenten malnehmen und teilen (Wurzelweg)
function zahlwurzeln(rng: Rng): Built {
  const k = rng.chance(0.72) ? 2 : 3
  const count = rng.pick([2, 3, 3, 4])
  const pool = radicandsFor(k).filter((v) => v <= (count >= 3 ? 24 : 98))
  const items: { fac: Fac; top: boolean }[] = []
  for (let i = 0; i < count; i++) items.push({ fac: froot(k, [fnum(rng.pick(pool))]), top: i === 0 || rng.chance(0.55) })
  const root = arrange(rng, items)
  // Zahl vor einer der Wurzeln oben bzw. unten (2\sqrt{3}), an zufälliger Stelle
  const withCoefAt = (list: readonly Fac[], chance: number): Fac[] => {
    if (list.length === 0 || !rng.chance(chance) || list[0].kind !== 'root') return [...list]
    const at = rng.int(0, list.length - 1)
    return list.flatMap((f, i) => (i === at ? [fnum(rng.int(2, 6)), f] : [f]))
  }
  return { root: { sign: 1, top: withCoefAt(root.top, 0.6), bot: withCoefAt(root.bot, 0.3) }, route: 'wurzel', target: 'wurzel' }
}

// Nenner rational machen (Wurzelweg); mit Buchstaben ab Stufe 2, dritte und vierte Wurzel ab Stufe 4. Zähler und Nenner werden
// unabhängig voneinander zusammengesetzt (Zahl, Buchstabe, Wurzel; eine oder zwei Wurzeln unten, Zahl davor)
function rational(rng: Rng, level: Level): Built {
  const k = level >= 4 ? rng.pick([2, 3, 3, 4]) : level === 1 ? rng.pick([2, 3]) : rng.pick([2, 2, 3])
  const letters = level >= 2 ? distinctLetters(rng, level >= 3 && rng.chance(0.5) ? 2 : 1) : []
  const radicand = (withPower: boolean): Fac[] => {
    const base = rng.pick(k === 2 ? [2, 3, 5, 6, 7, 10] : [2, 3, 4, 6, 9])
    const power = withPower ? rng.pick(k === 2 ? [4, 9] : [8]) : 1
    const out: Fac[] = []
    if (letters.length === 0 || rng.chance(0.7)) out.push(fnum(base * power))
    for (const l of letters) if (rng.chance(0.8) || out.length === 0) out.push(fpow(l, rng.int(1, level >= 4 ? k + 2 : Math.max(1, k))))
    return out
  }
  const twoRoots = rng.chance(0.2)
  const bot: Fac[] = []
  if (rng.chance(twoRoots ? 0.5 : 0.35)) bot.push(fnum(rng.int(2, 5)))
  bot.push(froot(k, radicand(rng.chance(level >= 4 ? 0.55 : 0.35))))
  if (twoRoots) bot.push(froot(k, radicand(false)))
  const top: Fac[] = []
  if (rng.chance(0.8)) top.push(fnum(rng.pick(level === 1 ? [2, 3, 4, 6, 8, 9, 10, 12, 15, 18] : [2, 3, 4, 6, 8, 9, 12])))
  if (letters.length > 0 && rng.chance(0.7)) top.push(fpow(rng.pick(letters), rng.int(1, 3)))
  if (rng.chance(0.3)) top.push(froot(k, [fnum(rng.pick(k === 2 ? [2, 3, 5, 6] : [2, 3, 4]))]))
  if (top.length === 0) top.push(fnum(1))
  return { root: { sign: 1, top, bot }, route: 'wurzel', target: 'wurzel' }
}

// Potenzen mit Bruch-Hochzahl ausrechnen (Potenzweg, Ergebnis eine Zahl)
const PRIME_POWERS: Readonly<Record<number, readonly number[]>> = { 2: [2, 4, 8, 16, 32, 64], 3: [3, 9, 27, 81], 5: [5, 25, 125] }

function bruchhoch(rng: Rng): Built {
  const primes = rng.chance(0.55) ? [rng.pick([2, 2, 3])] : rng.shuffle([2, 3, 5]).slice(0, 2)
  const count = rng.pick([2, 3, 3])
  const items: { fac: Fac; top: boolean }[] = []
  for (let i = 0; i < count; i++) {
    const p = primes[i % primes.length]
    const c = rng.pick(PRIME_POWERS[p].filter((v) => v > p || rng.chance(0.3)))
    const j = Math.round(Math.log(c) / Math.log(p))
    // Hochzahl als Bruch t/j, so dass p^(j · t/j) = p^t ganz ist
    const t = rng.pick([-3, -2, -1, 1, 1, 2, 2, 3, 4, 5])
    const e = rat(t, j)
    let fac: Fac
    const kind = i > 0 && rng.chance(0.15) ? 'zahl' : e.d > 1n && e.n > 0n ? rng.pick(['potenz', 'potenz', 'wurzel', 'klammer'] as const) : 'potenz'
    if (kind === 'zahl') fac = fnum(c)
    else if (kind === 'wurzel') fac = froot(Number(e.d), [fpow(c, rat(e.n))])
    else if (kind === 'klammer') fac = fparen([froot(Number(e.d), [fnum(c)])], [], rat(e.n))
    else fac = fpow(c, e)
    items.push({ fac, top: i === 0 || rng.chance(0.6) })
  }
  return { root: arrange(rng, items, fnum(rng.pick([1, 2, 3]))), route: 'potenz', target: 'zahl' }
}

// Wurzeln und Potenzen derselben Primzahl zusammenfassen (Potenzweg, Ergebnis mit höchstens einer Wurzel)
function zahlpotenz(rng: Rng): Built {
  const p = rng.pick([2, 2, 3, 3, 5, 7])
  const second = rng.chance(0.25) ? rng.pick([2, 3, 5].filter((x) => x !== p)) : null
  const count = rng.chance(0.5) ? 2 : 3
  const items: { fac: Fac; top: boolean }[] = []
  for (let i = 0; i < count; i++) {
    const base = second && i === count - 1 ? second : p
    const k = rng.pick([2, 2, 3, 3, 4])
    const m = rng.pick([1, 2, 3, 4, 5, 7].filter((x) => x % k !== 0))
    const kind = rng.pick(['wurzel', 'wurzel', 'klammer', 'bruch'] as const)
    let fac: Fac
    if (kind === 'wurzel') fac = froot(k, [fpow(base, m)])
    else if (kind === 'klammer') fac = fparen([froot(k, [fnum(base)])], [], m)
    else fac = fpow(base, rat(rng.chance(0.3) ? -m : m, k))
    items.push({ fac, top: i === 0 || rng.chance(0.6) })
  }
  return { root: arrange(rng, items), route: 'potenz', target: 'wurzel' }
}

// --- Stufe 2 und 3: Buchstaben ---

// Wurzel eines Buchstaben (oder mehrerer) mit Hochzahl
function letterRoot(rng: Rng, names: readonly string[], k: number, maxExp: number): Fac {
  const inner: Fac[] = names.map((l) => fpow(l, rng.int(1, maxExp)))
  return froot(k, inner)
}

// Als Potenz schreiben (Potenzweg): Wurzeln mit verschiedenen Wurzelexponenten, Potenzen mit Bruch-Hochzahl
function alspotenz(rng: Rng, level: Level): Built {
  const names = distinctLetters(rng, level >= 3 ? 2 : 1)
  const count = rng.chance(0.45) ? 2 : 3
  const items: { fac: Fac; top: boolean }[] = []
  for (let i = 0; i < count; i++) {
    const kind = rng.pick(['wurzel', 'wurzel', 'potenz', 'bruch'] as const)
    const use = level >= 3 ? (rng.chance(0.5) ? names : [rng.pick(names)]) : names
    let fac: Fac
    if (kind === 'wurzel') fac = letterRoot(rng, use, rng.pick([2, 2, 3, 3, 4, 5, 6]), 5)
    else if (kind === 'potenz') fac = fpow(rng.pick(use), rng.pick([1, 2, 3, -1, -2]))
    else {
      const d = rng.pick([2, 3, 4, 5, 6])
      fac = fpow(rng.pick(use), rat(rng.pick([1, 2, 3, 5, -1, -2].filter((n) => gcdOf(BigInt(n), BigInt(d)) === 1n)), d))
    }
    items.push({ fac, top: i === 0 || rng.chance(0.55) })
  }
  if (!items.some((i) => i.fac.kind === 'root')) items[0] = { fac: letterRoot(rng, names, rng.pick([2, 3, 4]), 4), top: items[0].top }
  return { root: arrange(rng, items), route: 'potenz', target: level >= 4 && rng.chance(0.5) ? 'wurzel' : 'potenz' }
}

// Wurzeln mit gleichem Wurzelexponenten und Buchstaben malnehmen und teilen (Wurzelweg)
function buchstabenwurzeln(rng: Rng, level: Level): Built {
  const k = level >= 4 ? rng.pick([2, 3, 3]) : level >= 3 ? rng.pick([2, 2, 3]) : rng.pick([2, 2, 2, 3])
  const names = distinctLetters(rng, level >= 3 ? 2 : 1)
  const count = rng.chance(0.55) ? 2 : 3
  const items: { fac: Fac; top: boolean }[] = []
  for (let i = 0; i < count; i++) {
    const inner: Fac[] = []
    if (rng.chance(0.75)) inner.push(fnum(rng.pick(radicandsFor(k).filter((v) => v <= 32))))
    for (const l of names) if (rng.chance(0.75) || inner.length === 0) inner.push(fpow(l, rng.int(1, level >= 4 ? 7 : 5)))
    items.push({ fac: froot(k, inner), top: i === 0 || rng.chance(level >= 3 ? 0.55 : 0.7) })
  }
  const root = arrange(rng, items)
  const coef: Fac[] = []
  if (rng.chance(0.45)) coef.push(fnum(rng.int(2, 5)))
  if (rng.chance(0.3)) coef.push(fpow(rng.pick(names), rng.int(1, 2)))
  return { root: { sign: 1, top: [...coef, ...root.top], bot: root.bot }, route: 'wurzel', target: 'wurzel' }
}

// Klammer mit Hochzahl um Wurzeln oder Potenzen mit Bruch-Hochzahl (Potenzweg)
function klammer(rng: Rng, level: Level): Built {
  const names = distinctLetters(rng, 2)
  const k = rng.pick([2, 3, 4, 6])
  const inside: Fac[] =
    rng.chance(0.5)
      ? [froot(k, names.map((l) => fpow(l, rng.int(1, 4))))]
      : names.map((l) => fpow(l, rat(rng.pick([1, 2, 3, -1]), rng.pick([2, 3, 4]))))
  const coef = rng.chance(0.35) ? [fnum(rng.pick([4, 8, 9, 16, 27]))] : []
  const t = rng.pick([2, 3, 4, 6, 12, rat(3, 2), rat(2, 3)] as const)
  const exp: Rational = typeof t === 'number' ? rat(t) : t
  const paren = rng.chance(0.25) && inside.length === 2 ? fparen([inside[0]], [inside[1]], exp) : fparen([...coef, ...inside], [], exp)
  const items: { fac: Fac; top: boolean }[] = [{ fac: paren, top: true }]
  if (rng.chance(0.7)) {
    const other = rng.chance(0.5) ? letterRoot(rng, [rng.pick(names)], rng.pick([2, 3]), 4) : fpow(rng.pick(names), rng.pick([1, 2, 3]))
    items.push({ fac: other, top: rng.chance(0.4) })
  }
  return { root: arrange(rng, rng.shuffle(items)), route: 'potenz', target: level >= 5 && rng.chance(0.4) ? 'wurzel' : 'potenz' }
}

// --- Stufe 4 und 5 ---

// Verschiedene Wurzelexponenten zu einer Wurzel (Potenzweg, Ergebnis als Wurzel)
function wurzelform(rng: Rng): Built {
  const names = distinctLetters(rng, rng.chance(0.6) ? 1 : 2)
  const count = rng.chance(0.5) ? 2 : 3
  const items: { fac: Fac; top: boolean }[] = []
  const indices = rng.shuffle(rng.chance(0.2) ? [2, 3, 5] : [2, 3, 4, 6]).slice(0, count)
  for (let i = 0; i < count; i++) {
    const use = names.length === 1 ? names : rng.chance(0.5) ? names : [rng.pick(names)]
    items.push({ fac: letterRoot(rng, use, indices[i], 4), top: i === 0 || rng.chance(0.6) })
  }
  if (rng.chance(0.3)) items.push({ fac: fpow(names[0], rng.int(1, 2)), top: rng.chance(0.5) })
  return { root: arrange(rng, items), route: 'potenz', target: 'wurzel' }
}

// Wurzeln in Wurzeln (Potenzweg, von innen nach außen)
function verschachtelt(rng: Rng): Built {
  const names = distinctLetters(rng, rng.chance(0.65) ? 1 : 2)
  const a = names[0]
  const innerK = rng.pick([2, 2, 3, 4])
  const outerK = rng.pick([2, 2, 3])
  const inner = froot(innerK, [fpow(rng.pick(names), rng.pick([1, 2, 3, 5].filter((m) => m % innerK !== 0)))])
  const outsideOfInner: Fac[] = [fpow(a, rng.int(1, 3))]
  if (names.length === 2 && rng.chance(0.5)) outsideOfInner.push(fpow(names[1], rng.int(1, 2)))
  if (rng.chance(0.25)) outsideOfInner.unshift(fnum(rng.pick([2, 4, 8])))
  const nested = rng.chance(0.25) ? froot(outerK, outsideOfInner, [inner]) : froot(outerK, [...outsideOfInner, inner])
  const items: { fac: Fac; top: boolean }[] = [{ fac: nested, top: true }]
  if (rng.chance(0.65)) items.push({ fac: rng.chance(0.6) ? letterRoot(rng, [rng.pick(names)], rng.pick([2, 3, 4, 6]), 3) : fpow(rng.pick(names), rng.pick([1, 2, rat(1, 2)])), top: rng.chance(0.35) })
  return { root: arrange(rng, rng.shuffle(items)), route: 'potenz', target: rng.chance(0.5) ? 'potenz' : 'wurzel' }
}

// Alles zusammen im Wurzelweg: Brüche unter der Wurzel, zwei Buchstaben, Zahlen davor, teilweise ziehen und rational machen
function profi(rng: Rng): Built {
  const k = rng.pick([2, 2, 3])
  const names = distinctLetters(rng, 2)
  const items: { fac: Fac; top: boolean }[] = []
  const count = rng.chance(0.5) ? 2 : 3
  for (let i = 0; i < count; i++) {
    const top: Fac[] = []
    const bot: Fac[] = []
    const n = rng.chance(0.7) ? rng.pick(radicandsFor(k).filter((v) => v <= 50)) : 1
    if (n > 1) top.push(fnum(n))
    // Zahl im Nenner vorn und teilerfremd zur Zahl oben (sonst stünde ein kürzbarer Bruch unter der Wurzel)
    const d = rng.chance(0.25) ? rng.pick([2, 3, 5].filter((x) => n % x !== 0)) : undefined
    if (d) bot.push(fnum(d))
    for (const l of names) if (rng.chance(0.6)) (rng.chance(0.75) ? top : bot).push(fpow(l, rng.int(1, 5)))
    if (top.length === 0) top.push(fpow(names[0], rng.int(1, 4)))
    items.push({ fac: froot(k, top, bot), top: i === 0 || rng.chance(0.55) })
  }
  const root = arrange(rng, items)
  const coef: Fac[] = rng.chance(0.4) ? [fnum(rng.int(2, 6))] : []
  const letterCoef: Fac[] = rng.chance(0.35) ? [fpow(rng.pick(names), rng.int(1, 2))] : []
  return { root: { sign: 1, top: [...coef, ...letterCoef, ...root.top], bot: root.bot }, route: 'wurzel', target: 'wurzel' }
}

// --- Stufen ---

const LEVEL_FAMILIES: Record<Level, readonly RootFamily[]> = {
  1: ['zahlwurzeln', 'zahlwurzeln', 'zahlwurzeln', 'rational', 'bruchhoch', 'bruchhoch', 'zahlpotenz', 'zahlpotenz'],
  2: ['alspotenz', 'alspotenz', 'buchstabenwurzeln', 'rational'],
  3: ['alspotenz', 'klammer', 'buchstabenwurzeln', 'rational', 'gleichartig', 'binomisch', 'gegenstueck'],
  4: ['wurzelform', 'rational', 'buchstabenwurzeln', 'alspotenz', 'gleichartig', 'binomisch', 'gegenstueck', 'ausklammern'],
  5: ['verschachtelt', 'verschachtelt', 'profi', 'klammer', 'gleichartig', 'binomisch', 'gegenstueck', 'ausklammern'],
}

export function rootFor(rng: Rng, family: ProductFamily, level: Level): Built {
  switch (family) {
    case 'zahlwurzeln':
      return zahlwurzeln(rng)
    case 'rational':
      return rational(rng, level)
    case 'bruchhoch':
      return bruchhoch(rng)
    case 'zahlpotenz':
      return zahlpotenz(rng)
    case 'alspotenz':
      return alspotenz(rng, level)
    case 'buchstabenwurzeln':
      return buchstabenwurzeln(rng, level)
    case 'klammer':
      return klammer(rng, level)
    case 'wurzelform':
      return wurzelform(rng)
    case 'verschachtelt':
      return verschachtelt(rng)
    case 'profi':
      return profi(rng)
  }
}

// --- Filter ---

const MAX_LATEX = 120
const MAX_CHOICE = 110

// größte Zahl in einem LaTeX-Text (ohne Wurzelexponenten)
const biggestNumber = (latex: string) => Math.max(0, ...(latex.replace(/\\sqrt\[\d+\]/g, '\\sqrt').match(/\d+/g) ?? []).map(Number))

function acceptable(level: Level, built: Built, solution: RootSolution): boolean {
  const steps = solution.steps
  if (steps.length < 2 || steps.some((s) => s.wrongs.length < 2)) return false
  const latex = flatLatex(built.root)
  if (latex.length > MAX_LATEX) return false
  if (steps.some((s) => s.correct.length > MAX_CHOICE || s.wrongs.some((w) => w.latex.length > MAX_CHOICE))) return false
  // Zahlen in Antworten überschaubar, im Ergebnis klein
  if (steps.some((s) => biggestNumber(s.correct) > 5000 || s.wrongs.some((w) => biggestNumber(w.latex) > 50_000))) return false
  const result = flatLatex(solution.result)
  if (biggestNumber(result) > (level === 1 ? 200 : 120)) return false
  if (steps.some((s) => maxRootIndex(s.correct) > MAX_ROOT_INDEX)) return false
  if (result === latex) return false
  // Ergebnis in der verlangten Form (Wurzelweg: so, wie die Engine sie schreibt)
  if (built.route === 'wurzel' && result !== flatLatex(rootForm(valueOf(built.root)))) return false
  // „Schreibe als Potenz“ heißt: keine Wurzel im Ergebnis; Zahlen im Ergebnis nur ganz
  if (built.target === 'potenz' && (anyRoot(solution.result) || /\d+\^\{\\frac/.test(result))) return false
  // „Berechne“ mit Bruch-Hochzahlen: Ergebnis ohne Wurzel
  if (built.target === 'zahl' && anyRoot(solution.result)) return false
  // Stufe 1 nur Zahlen, ab Stufe 2 Buchstaben
  const letters = lettersOf(built.root)
  if (level === 1 && letters.size > 0) return false
  if (level >= 2 && letters.size === 0) return false
  // Ergebnis 1 nur selten sinnvoll: nicht als ganze Aufgabe
  if (result === '1') return false
  // keine Wurzel aus einer k-ten Potenz eines Buchstaben allein (\sqrt{t^{2}}), im Wurzelweg auch keiner Zahl allein (\sqrt{4}):
  // das wäre nur Rechnen; im Potenzweg darf (\sqrt[3]{8})^{2} stehen
  if (hasPlainPerfectRoot(built.root, built.route === 'wurzel')) return false
  return true
}

function hasPlainPerfectRoot(t: Flat, numbers: boolean): boolean {
  return [...t.top, ...t.bot].some((f) => {
    if (f.kind === 'root') {
      const inner = [...f.inner.top, ...f.inner.bot]
      const only = numbers && f.inner.top.length === 1 && f.inner.bot.length === 0 && f.inner.top[0].kind === 'num' ? f.inner.top[0].value : null
      if (only !== null && extractInt(only, f.index).rest === 1n) return true
      const k = BigInt(f.index)
      if (inner.length > 0 && inner.every((g) => g.kind === 'pow' && typeof g.base === 'string' && g.exp.d === 1n && g.exp.n % k === 0n)) return true
      return hasPlainPerfectRoot(f.inner, numbers)
    }
    return f.kind === 'paren' && hasPlainPerfectRoot(f.inner, numbers)
  })
}

export const ROOT_BLOCK_NAME = 'wurzelgesetze'

export function buildRootTaskFrom(level: Level, s: number, family?: RootFamily): AnyRootTask {
  const rng = createRng(`${ROOT_BLOCK_NAME}:${level}:${s}`)
  // die Familie wird immer gezogen, damit eine Nummer mit und ohne Angabe der Familie dieselbe Aufgabe baut, wenn sie passt
  const picked = rng.pick(LEVEL_FAMILIES[level])
  const chosen = family ?? picked
  if (isSumFamily(chosen)) return buildSumTask(rng, level, s, chosen)
  for (let attempt = 0; attempt < 400; attempt++) {
    const built = rootFor(rng, chosen, level)
    let solution: RootSolution
    try {
      solution = solveRoot(built.root, built.route, built.target)
      if (!acceptable(level, built, solution)) continue
    } catch {
      continue
    }
    return {
      kind: 'produkt',
      level,
      family: chosen,
      root: built.root,
      latex: flatLatex(built.root),
      route: built.route,
      target: built.target,
      solution,
      letters: [...lettersOf(built.root)].sort(),
    }
  }
  throw new Error(`Keine Aufgabe zu den Wurzelgesetzen gefunden (Stufe ${level}, ${s}, ${chosen})`)
}

export const rootTaskFamilies = (level: Level): readonly RootFamily[] => [...new Set(LEVEL_FAMILIES[level])]

// --- Summen mit Wurzeln ---

// Bedingungen aus dem Nenner nach dem Erweitern mit dem Gegenstück: a - b → a \ne b, x - 4 → x \ne 4
function conditionsOf(solution: RootSolution<SExpr>): string[] {
  const out: string[] = []
  for (const step of solution.steps) {
    const den = step.whole.den
    if (step.kind !== 'gegenstueck' || !den || den.length !== 2 || sexprLetters({ num: den, den: null }).size === 0) continue
    const plus = den.filter((t) => t.sign > 0)
    const minus = den.filter((t) => t.sign < 0)
    if (plus.length !== 1 || minus.length !== 1) continue
    const condition = `${sexprLatex({ num: plus, den: null })} \\ne ${sexprLatex({ num: [{ ...minus[0], sign: 1 }], den: null })}`
    if (!out.includes(condition)) out.push(condition)
  }
  return out
}

function acceptableSum(level: Level, family: SumFamily, root: SExpr, solution: RootSolution<SExpr>): boolean {
  const steps = solution.steps
  if (steps.length === 0 || steps.some((st) => st.wrongs.length < 2)) return false
  // ein einziger Schritt nur mit mindestens drei falschen Antworten (z. B. Nenner mit dem Gegenstück erweitern)
  if (steps.length === 1 && steps[0].wrongs.length < 3) return false
  const latex = sexprLatex(root)
  if (latex.length > MAX_LATEX) return false
  if (steps.some((st) => st.correct.length > MAX_CHOICE || st.wrongs.some((w) => w.latex.length > MAX_CHOICE))) return false
  if (steps.some((st) => biggestNumber(st.correct) > 2000 || st.wrongs.some((w) => biggestNumber(w.latex) > 20_000))) return false
  const result = sexprLatex(solution.result)
  if (result === latex || result === '0' || result === '1' || biggestNumber(result) > 150) return false
  // kein Ergebnis, dessen Zähler gleich dem Nenner ist (\frac{p - x}{p - x}), und kein ungekürzter Bruch mit Buchstaben im Nenner
  if (solution.result.den && polyEq(sumValue(solution.result.num), sumValue(solution.result.den))) return false
  const letters = sexprLetters(root)
  if (level === 3 && letters.size > 0) return false
  // jede Familie zeigt ihren eigenen Schritt
  if (!steps.some((st) => st.kind === FAMILY_STEP[family])) return false
  return true
}

const FAMILY_STEP: Readonly<Record<SumFamily, RootSolution<SExpr>['steps'][number]['kind']>> = {
  gleichartig: 'gleichartig',
  binomisch: 'ausmultiplizieren',
  gegenstueck: 'gegenstueck',
  ausklammern: 'ausklammern',
}

function buildSumTask(rng: Rng, level: Level, s: number, family: SumFamily): RootSumTask {
  for (let attempt = 0; attempt < 400; attempt++) {
    const root = sumRootFor(rng, family, level)
    let solution: RootSolution<SExpr>
    try {
      solution = solveSumTask(root)
      if (!acceptableSum(level, family, root, solution)) continue
    } catch {
      continue
    }
    return { kind: 'summe', level, family, root, latex: sexprLatex(root), target: 'wurzel', solution, letters: [...sexprLetters(root)].sort(), conditions: conditionsOf(solution) }
  }
  throw new Error(`Keine Aufgabe zu den Wurzelgesetzen gefunden (Stufe ${level}, ${s}, ${family})`)
}

export const isSumTask = (t: AnyRootTask): t is RootSumTask => t.kind === 'summe'
export const isProductTask = (t: AnyRootTask): t is RootTask => t.kind === 'produkt'
