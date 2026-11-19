import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ONE, isInteger, rat, ratMul, ratPow } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { type LogRoute, type LogSolution, solveLog } from './solve.ts'
import {
  type A,
  type LTerm,
  type LogBase,
  type T,
  AE,
  LONE,
  abpow,
  afrac,
  anum,
  apow,
  aprod,
  aroot,
  avar,
  fromTerms,
  isL,
  lettersOf,
  llog,
  lsum,
  pmOf,
  powerFactor,
  tLatex,
  term,

} from './term.ts'

// Aufgaben zu den Logarithmengesetzen (M13 Schritt 5c-3a), je Stufe ein Baukasten (Abwechslung wie in docs/PLAN-M2b.md):
// 1 Zahlen: Logarithmen ohne Taschenrechner einzeln ausrechnen (Brüche, Kommazahlen, Wurzeln, Basis als Potenz), Logarithmen
//   von Zahlen zu einem zusammenfassen, Potenzen wie 10^{2 - 2 lg 5}
// 2 Produkte: als Summe von Logarithmen schreiben (Produkte, Brüche, Potenzen, Wurzeln, Zahlen, e)
// 3 Summen: zu einem Logarithmus zusammenfassen (mit Zahl), e hoch eine Summe von Logarithmen
// 4 Zerlegen: Wurzel um den ganzen Bruch, Brüche als Faktoren, Klammern, e hoch mit Brüchen
// 5 Profi: vereinfachen (zerlegen und zusammenfassen), alles ineinander
// Jede Aufgabe wird geprüft (mindestens zwei Schritte, je Schritt mindestens zwei falsche Antworten, Längen, Zahlen); sonst baut
// der Zufall eine neue.

export type LogFamily =
  | 'werte'
  | 'zahlsumme'
  | 'umkehrzahl'
  | 'zerlegen'
  | 'zusammen'
  | 'umkehr'
  | 'zerlegentief'
  | 'zusammentief'
  | 'umkehrtief'
  | 'vereinfachen'
  | 'profizerlegen'
  | 'profizusammen'

// Was am Ende dasteht: eine Zahl, eine Summe einfacher Logarithmen, ein Logarithmus, ein Term ohne Logarithmus
export type LogTarget = 'zahl' | 'summe' | 'einlog' | 'potenz'

export type LogTask = {
  readonly level: Level
  readonly family: LogFamily
  readonly root: T
  readonly latex: string
  readonly solution: LogSolution
  readonly letters: readonly string[]
  readonly target: LogTarget
  // Basis der Logarithmen (bei Stufe 1 „einzeln ausrechnen“ verschiedene)
  readonly base: LogBase | null
}

const ROUTE: Readonly<Record<LogFamily, LogRoute>> = {
  werte: 'werte',
  zahlsumme: 'zusammen',
  umkehrzahl: 'umkehr',
  zerlegen: 'zerlegen',
  zusammen: 'zusammen',
  umkehr: 'umkehr',
  zerlegentief: 'zerlegen',
  zusammentief: 'zusammen',
  umkehrtief: 'umkehr',
  vereinfachen: 'zerlegen',
  profizerlegen: 'zerlegen',
  profizusammen: 'zusammen',
}

export const TARGET: Readonly<Record<LogFamily, LogTarget>> = {
  werte: 'zahl',
  zahlsumme: 'zahl',
  umkehrzahl: 'zahl',
  zerlegen: 'summe',
  zusammen: 'einlog',
  umkehr: 'potenz',
  zerlegentief: 'summe',
  zusammentief: 'einlog',
  umkehrtief: 'potenz',
  vereinfachen: 'summe',
  profizerlegen: 'summe',
  profizusammen: 'einlog',
}

const LETTERS = ['x', 'y', 'z', 'a', 'b', 'u', 'v', 'w', 'r', 's', 't', 'p', 'q']
// ln am häufigsten (Vorlesung), dann lg, dann andere Basen
const BASES: readonly LogBase[] = ['e', 'e', 'e', 10, 10, 2, 2, 3, 5]

const distinctLetters = (rng: Rng, count: number) => rng.shuffle(LETTERS).slice(0, count)
const sign = (rng: Rng, minus: number): 1 | -1 => (rng.chance(minus) ? -1 : 1)

// Zahl als Potenz der Basis mit Hochzahl k > 0: 8, 100, e², √e
function numberAtom(b: LogBase, k: Rational): A {
  if (b === 'e') return powerFactor(AE, k)
  if (isInteger(k)) return anum(ratPow(rat(b), k)!)
  return powerFactor(anum(b), k)
}

// Zahl für Produkte und Brüche mit Buchstaben: höchstens 1000, bei e auch √e
function letterTaskNumber(rng: Rng, b: LogBase): A {
  if (b === 'e') return numberAtom('e', rng.pick([rat(2), rat(3), rat(2), rat(1, 2), rat(4)]))
  const max = b === 10 ? 3 : b === 2 ? 5 : b === 3 ? 4 : 3
  // ab b²: log_b b hat keine typischen falschen Werte
  return numberAtom(b, rat(rng.int(2, max)))
}

// Buchstabe mit Hochzahl: x, x³, √x, ∛(x²) …
const LETTER_EXPS: readonly Rational[] = [ONE, ONE, rat(2), rat(3), rat(4), rat(5), rat(1, 2), rat(1, 2), rat(1, 3), rat(2, 3), rat(3, 2), rat(3, 4)]
const INT_EXPS: readonly Rational[] = [ONE, ONE, rat(2), rat(3), rat(4)]

const factor = (name: string, r: Rational): A => powerFactor(avar(name), r)

function arrange(top: A[], bottom: A[]): A {
  const t = top.length === 0 ? anum(1) : aprod(top)
  return bottom.length === 0 ? t : afrac(t, aprod(bottom))
}

// --- Stufe 1: Zahlen ---

type NumberLog = { readonly base: LogBase; readonly arg: A }

// Logarithmus einer Zahl, der sich ohne Taschenrechner ausrechnen lässt; jede Art hat mindestens zwei typische Fehler
function numberLog(rng: Rng): NumberLog {
  const kind = rng.pick(['ganz', 'ganz', 'bruch', 'komma', 'wurzel', 'wurzel', 'ewurzel', 'epotenz', 'kehr'] as const)
  switch (kind) {
    case 'ganz': {
      const b = rng.pick([2, 2, 3, 3, 5, 10, 10, 4] as const)
      const max = b === 2 ? 7 : b === 3 ? 5 : b === 10 ? 4 : 3
      return { base: b, arg: anum(ratPow(rat(b), rat(rng.int(2, max)))!) }
    }
    case 'bruch': {
      const b = rng.pick([2, 3, 5] as const)
      const k = rng.int(3, b === 2 ? 6 : b === 3 ? 4 : 3)
      return { base: b, arg: anum(rat(1, Number(ratPow(rat(b), rat(k))!.n))) }
    }
    case 'komma':
      return { base: 10, arg: anum(rat(1, 10 ** rng.int(2, 4)), true) }
    case 'wurzel': {
      const b = rng.pick([2, 2, 3, 5, 10] as const)
      const n = rng.pick([2, 2, 3, 4])
      const choices = [1, 2, 3, 5].filter((m) => m !== n && gcd(m, n) === 1 && m >= 2 && b ** m <= 1000)
      const m = rng.pick(choices.length > 0 ? choices : [3])
      return { base: b, arg: aroot(n, anum(b ** m)) }
    }
    case 'ewurzel': {
      const n = rng.pick([2, 3, 4])
      const m = rng.pick([2, 3, 5].filter((v) => v !== n && gcd(v, n) === 1))
      return { base: 'e', arg: aroot(n, apow(AE, m)) }
    }
    case 'epotenz': {
      const k = rng.int(2, 5)
      return { base: 'e', arg: rng.chance(0.4) ? afrac(anum(1), apow(AE, k)) : apow(AE, k) }
    }
    case 'kehr': {
      const [b, x] = rng.pick([
        [4, 8],
        [4, 32],
        [9, 27],
        [8, 16],
        [8, 32],
        [16, 32],
        [16, 64],
        [25, 125],
      ] as const)
      return { base: b, arg: rng.chance(0.3) ? anum(rat(1, x)) : anum(x) }
    }
  }
}

// Zahl, die keine Potenz der Basis ist
const otherNumber = (rng: Rng, b: LogBase): number => rng.pick([2, 3, 4, 5, 6, 7].filter((v) => b === 'e' || !isPowerOf(v, b)))

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

function valuesTask(rng: Rng): T {
  const count = rng.pick([2, 3, 3])
  const terms: LTerm[] = []
  const seen = new Set<string>()
  while (terms.length < count) {
    const { base, arg } = numberLog(rng)
    const l = llog(base, arg)
    const key = tLatex(l)
    if (seen.has(key)) continue
    seen.add(key)
    const c = rng.chance(0.2) ? rng.pick([rat(2), rat(3), rat(1, 2)]) : ONE
    terms.push(term(terms.length === 0 ? c : ratMul(c, rat(sign(rng, 0.45))), l))
  }
  return lsum(terms)
}

// Logarithmen von Zahlen, die zusammen eine Potenz der Basis ergeben: log₆ 4 + log₆ 9, 2 log₃ 6 − log₃ 4, lg 8 + lg 5 − lg 4,
// lg 50 + lg 2 − 1. Erst die Form (Faktoren, „k“ = Zahl dazu), dann die Zahlen, damit jede Form gleich oft kommt.
// „s“ = Plus oder Minus (mindestens ein Logarithmus wird abgezogen)
const SUM_SHAPES: readonly (readonly (number | 'k' | 's')[])[] = [
  [2, -1],
  [1, -2],
  [1, 's', 'k'],
  [1, 's', 's'],
  [2, -1, 's'],
  [1, 's', 's', 'k'],
  [1, 2, -1],
  [1, -1, 2],
]

function numberSumTask(rng: Rng): T | null {
  const signed = rng.pick(SUM_SHAPES).map((c) => (c === 's' ? rng.pick([1, -1]) : c))
  if (!signed.some((c) => typeof c === 'number' && c < 0)) signed[signed.lastIndexOf(1)] = -1
  const shape = signed
  const coefs = shape.filter((c): c is number => c !== 'k')
  for (let attempt = 0; attempt < 80; attempt++) {
    const b = rng.pick([2, 3, 6, 10, 10, 10, 5, 12] as const)
    const k = rng.pick([1, 2, 2, 3, -1])
    // ∏ u^c = b^k, die letzte Zahl ausgerechnet
    let rest: Rational = ratPow(rat(b), rat(k))!
    const us: number[] = []
    for (const c of coefs.slice(0, -1)) {
      const u = rng.int(2, 30)
      us.push(u)
      rest = ratMul(rest, ratPow(rat(u), rat(-c))!)
    }
    const last = coefs[coefs.length - 1]
    const w = ratPow(rest, rat(1, last))
    if (!w || !isInteger(w) || w.n < 2n || w.n > 500n) continue
    us.push(Number(w.n))
    // keine Zahl, die selbst eine Potenz der Basis ist (sonst ließe sie sich einzeln ausrechnen), keine doppelt
    if (us.some((u) => isPowerOf(u, b)) || new Set(us).size < us.length) continue
    let i = 0
    return lsum(shape.map((c) => (c === 'k' ? term(rng.pick([1, -1, 2]), LONE) : term(c, llog(b, anum(us[i++]))))))
  }
  return null
}

function isPowerOf(u: number, b: number): boolean {
  let x = u
  while (x > 1 && x % b === 0) x /= b
  return x === 1
}

// Potenz mit Logarithmen von Zahlen in der Hochzahl: 10^{2 - 2 lg 5}, 2^{3 + 2 log₂ 3 - log₂ 6}, e^{2 ln 3 - ln 6}
function numberPowerTask(rng: Rng): T | null {
  const b = rng.pick(['e', 10, 10, 2, 2, 3] as const)
  const terms: LTerm[] = []
  const count = rng.pick([1, 2, 2])
  const used = new Set<number>()
  for (let i = 0; i < count; i++) {
    const u = rng.pick([2, 3, 4, 5, 6, 7].filter((v) => (b === 'e' || !isPowerOf(v, b)) && !used.has(v)))
    used.add(u)
    terms.push(term(rng.pick([1, 2, 2, 3, -1, -2]), llog(b, anum(u))))
  }
  // bei e keine Zahl in der Hochzahl: e² bliebe stehen
  if (b !== 'e') terms.splice(rng.int(0, terms.length), 0, term(rng.pick([1, 2, 2, 3, -1, -2]), LONE))
  if (terms.length < 2 || !terms.some((t) => t.c.n < 0n) || !terms.some((t) => t.c.n > 0n)) return null
  // vorn steht ein Glied mit Plus
  while (terms[0].c.n < 0n) terms.push(terms.shift()!)
  return abpow(b, fromTerms(terms))
}

// --- Stufe 2: als Summe schreiben ---

function productTask(rng: Rng): T {
  const b = rng.pick(BASES)
  const count = rng.pick([1, 2, 2, 3, 3, 3])
  const names = distinctLetters(rng, count)
  const top: A[] = []
  const bottom: A[] = []
  const withNumber = count <= 2 ? rng.chance(0.85) : rng.chance(0.5)
  if (withNumber) (rng.chance(0.7) ? top : bottom).push(letterTaskNumber(rng, b))
  names.forEach((x, i) => {
    const f = factor(x, rng.pick(LETTER_EXPS))
    ;(i === 0 || rng.chance(0.6) ? top : bottom).push(f)
  })
  if (top.length === 0) top.push(bottom.pop()!)
  return llog(b, arrange(top, bottom))
}

// --- Stufe 3: zu einem Logarithmus, e hoch eine Summe ---

function combineTask(rng: Rng, fractions = false): T {
  const b = rng.pick(BASES)
  const names = distinctLetters(rng, rng.pick([2, 3, 3]))
  const coefs = fractions ? [rat(1, 2), rat(1, 3), rat(2, 3), rat(3, 2), rat(2), rat(3), ONE, ONE] : [ONE, ONE, ONE, rat(2), rat(3), rat(4), rat(5)]
  const terms: LTerm[] = names.map((x, i) => term(ratMul(rng.pick(coefs), rat(i === 0 ? 1 : sign(rng, 0.5))), llog(b, avar(x))))
  // manchmal der Logarithmus einer Zahl, die keine Potenz der Basis ist: lg 4 + 2 lg x − lg y = lg(4x² / y)
  if (rng.chance(0.3)) terms.splice(rng.int(0, terms.length), 0, term(rng.pick([1, 1, 2, -1]), llog(b, anum(otherNumber(rng, b)))))
  // Stufe 4: mindestens ein Bruch als Faktor
  // (nur bei Buchstaben: ⅔ ln 3 ergäbe eine Wurzel aus einer Zahl)
  if (fractions && terms.every((t) => isInteger(t.c))) {
    const i = rng.pick(terms.map((t, j) => (t.l.k === 'log' && t.l.arg.k === 'var' ? j : -1)).filter((j) => j >= 0))
    terms[i] = term(ratMul(rng.pick([rat(1, 2), rat(1, 3), rat(2, 3)]), rat(terms[i].c.n < 0n ? -1 : 1)), terms[i].l)
  }
  if (terms[0].c.n < 0n) terms.reverse()
  if (rng.chance(names.length === 2 ? 0.7 : 0.5)) {
    const k = rat(rng.pick(b === 'e' ? [1, 2, -1, -2] : [1, 2, 3, -1, -2]))
    if (rng.chance(0.7)) terms.push(term(k, LONE))
    else if (k.n > 0n) terms.unshift(term(k, LONE))
  }
  return lsum(terms)
}

// Klammer mit Faktor: ½(ln x − 3 ln y) + 2 ln z, 2(lg x − lg y) − lg z
function bracketTask(rng: Rng, withConstant: boolean): T {
  const b = rng.pick(BASES)
  const names = distinctLetters(rng, 3)
  const outer = rng.pick([rat(1, 2), rat(1, 3), rat(2), rat(3), rat(1, 2)])
  const inner = lsum([term(rng.pick([1, 1, 2]), llog(b, avar(names[0]))), term(rng.pick([-1, -2, -3, 1, 2]), llog(b, avar(names[1])))])
  const rest = term(rng.pick([1, 2, -1, -2, 3]), llog(b, avar(names[2])))
  const terms: LTerm[] = rng.chance(0.5) ? [term(outer, inner), rest] : [rest, term(outer, inner)]
  if (terms[0].c.n < 0n) terms.reverse()
  if (withConstant) terms.push(term(rng.pick(b === 'e' ? [1, 2, -1] : [1, 2, 3, -1, -2]), LONE))
  return lsum(terms)
}

function powerTask(rng: Rng, fractions: boolean): T {
  const b = rng.pick(['e', 'e', 'e', 10, 2] as const)
  const names = distinctLetters(rng, rng.pick(fractions ? [1, 2, 2] : [2, 2, 3]))
  const coefs = fractions ? [rat(1, 2), rat(1, 3), rat(2, 3), rat(3, 2), rat(2), rat(3), ONE] : [ONE, ONE, rat(2), rat(3)]
  const terms: LTerm[] = names.map((x, i) => term(ratMul(rng.pick(coefs), rat(i === 0 ? 1 : sign(rng, 0.6))), llog(b, avar(x))))
  if (names.length === 1 || rng.chance(0.5)) terms.splice(rng.int(0, terms.length), 0, term(rng.pick([1, 2, 3, -1, -2]), LONE))
  // manchmal der Logarithmus einer Zahl: e^{\ln 3 + 2 \ln x} = 3x²
  if (rng.chance(0.3)) terms.splice(rng.int(0, terms.length), 0, term(rng.pick([1, 1, 2, -1]), llog(b, anum(otherNumber(rng, b)))))
  if (terms[0].c.n < 0n && terms[0].l.k !== 'rat') terms.reverse()
  return abpow(b, lsum(terms))
}

// --- Stufe 4 und 5: zerlegen mit Wurzel außen ---

function rootTask(rng: Rng, profi: boolean): T {
  const b = rng.pick(BASES)
  const n = rng.pick([2, 2, 3, 3, 4])
  const names = distinctLetters(rng, rng.pick(profi ? [1, 2, 2] : [2, 2, 3]))
  const top: A[] = []
  const bottom: A[] = []
  ;(profi || rng.chance(0.7) ? top : bottom).push(letterTaskNumber(rng, b))
  names.forEach((x, i) => {
    const f = factor(x, rng.pick(INT_EXPS))
    ;(i === 0 || rng.chance(0.5) ? top : bottom).push(f)
  })
  // Profi: derselbe Buchstabe noch einmal mit Wurzel im Nenner (\frac{x^{3}}{\sqrt{x}}): am Ende gleiche Logarithmen mit
  // verschiedenen Vorzeichen zusammenfassen. Die Wurzel steht vorn im Nenner, sonst hätte „Minus nur beim ersten Faktor im Nenner“
  // oft denselben Wert wie „Minus übersehen“ beim Zusammenfassen, und eine der beiden falschen Antworten fiele weg
  if (profi) bottom.unshift(factor(names[0], rng.pick([rat(1, 2), rat(1, 3), rat(2, 3)])))
  if (top.length === 0) top.push(bottom.pop()!)
  return llog(b, aroot(n, arrange(top, bottom)))
}

// --- Stufe 5: vereinfachen ---

// c₁ log(M₁) + c₂ log(M₂) mit gemeinsamen Buchstaben, z. B. ln(x³y) − 2 ln(x√y), lg(100x²/y) − 2 lg(x/√y); mindestens ein Bruch
function simplifyTask(rng: Rng): T | null {
  const b = rng.pick(BASES)
  const names = distinctLetters(rng, rng.pick([2, 2, 3]))
  const c1 = rng.pick([1, 1, 2, 3])
  const c2 = rng.pick([-1, -2, -2, -3, 2])
  const exps1 = names.map(() => rng.pick([ONE, ONE, rat(2), rat(3), rat(4), rat(1, 2), rat(-1), rat(-2)]))
  const exps2 = names.map(() => rng.pick([ONE, ONE, rat(2), rat(1, 2), rat(1, 3), rat(-1), rat(-1, 2)]))
  if (![...exps1, ...exps2].some((e) => e.n < 0n)) return null
  // mindestens ein Buchstabe hebt sich weg, aber nicht alle
  const total = names.map((_, i) => c1 * Number(exps1[i].n) * Number(exps2[i].d) + c2 * Number(exps2[i].n) * Number(exps1[i].d))
  if (!total.some((v) => v === 0) || total.every((v) => v === 0)) return null
  const arg = (exps: readonly Rational[], withNumber: boolean) => {
    const top: A[] = withNumber ? [letterTaskNumber(rng, b)] : []
    const bottom: A[] = []
    names.forEach((x, i) => (exps[i].n > 0n ? top : bottom).push(factor(x, exps[i].n > 0n ? exps[i] : ratMul(exps[i], rat(-1)))))
    return top.length === 0 ? null : arrange(top, bottom)
  }
  const a1 = arg(exps1, rng.chance(0.3))
  const a2 = arg(exps2, false)
  if (!a1 || !a2) return null
  return lsum([term(c1, llog(b, a1)), term(c2, llog(b, a2))])
}

// --- Auswahl ---

const LEVEL_FAMILIES: Readonly<Record<Level, readonly LogFamily[]>> = {
  1: ['werte', 'werte', 'werte', 'werte', 'zahlsumme', 'umkehrzahl'],
  2: ['zerlegen'],
  3: ['zusammen', 'zusammen', 'umkehr'],
  4: ['zerlegentief', 'zusammentief', 'zusammentief', 'umkehrtief'],
  5: ['vereinfachen', 'profizerlegen', 'profizusammen', 'umkehrtief'],
}

export function rootFor(rng: Rng, family: LogFamily): T | null {
  switch (family) {
    case 'werte':
      return valuesTask(rng)
    case 'zahlsumme':
      return numberSumTask(rng)
    case 'umkehrzahl':
      return numberPowerTask(rng)
    case 'zerlegen':
      return productTask(rng)
    case 'zusammen':
      return combineTask(rng)
    case 'umkehr':
      return powerTask(rng, false)
    case 'zerlegentief':
      return rootTask(rng, false)
    case 'zusammentief':
      return rng.chance(0.5) ? combineTask(rng, true) : bracketTask(rng, false)
    case 'umkehrtief':
      return powerTask(rng, true)
    case 'vereinfachen':
      return simplifyTask(rng)
    case 'profizerlegen':
      return rootTask(rng, true)
    case 'profizusammen':
      return bracketTask(rng, true)
  }
}

const MAX_LATEX = 110
const MAX_CHOICE = 100

function acceptable(level: Level, family: LogFamily, root: T, solution: LogSolution): boolean {
  const steps = solution.steps
  if (steps.length < 2 || steps.some((s) => s.wrongs.length < 2)) return false
  const latex = tLatex(root)
  if (latex.length > MAX_LATEX) return false
  if (steps.some((s) => s.correct.length > MAX_CHOICE || s.wrongs.some((w) => w.latex.length > MAX_CHOICE))) return false
  const result = tLatex(solution.result)
  if (result === latex || result.length > MAX_CHOICE) return false
  // Ergebnis in der verlangten Form
  const target = TARGET[family]
  const r = solution.result
  if (target === 'zahl') {
    let v: Rational
    if (isL(r)) {
      if (r.k !== 'rat') return false
      v = r.v
    } else {
      const pm = pmOf(r)
      if (!pm || pm.e.n !== 0n || pm.letters.size > 0) return false
      v = pm.coef
    }
    if (v.n > 10_000n || v.n < -10_000n || v.d > 1000n) return false
    // Potenzen ohne Taschenrechner: handliche Ergebnisse
    if (family === 'umkehrzahl' && (v.n > 300n || v.d > 100n)) return false
  }
  if (target === 'einlog' && !(isL(r) && r.k === 'log')) return false
  if (target === 'potenz' && isL(r)) return false
  if (target === 'summe' && (!isL(r) || !/\\l/.test(result))) return false
  // keine riesigen Zahlen in Antworten
  if (steps.some((s) => [s.correct, ...s.wrongs.map((w) => w.latex)].some((x) => /\d{6,}/.test(x)))) return false
  const letters = lettersOf(root).size
  if (level === 1 && letters > 0) return false
  if (level >= 2 && letters === 0) return false
  return true
}

export function buildLogTaskFrom(level: Level, s: number, family?: LogFamily): LogTask {
  const rng = createRng(`logarithmengesetze:${level}:${s}`)
  // die Familie wird immer gezogen, damit eine Nummer mit und ohne Angabe der Familie dieselbe Aufgabe baut, wenn sie passt
  const picked = rng.pick(LEVEL_FAMILIES[level])
  const chosen = family ?? picked
  for (let attempt = 0; attempt < 600; attempt++) {
    const root = rootFor(rng, chosen)
    if (!root) continue
    let solution: LogSolution
    try {
      solution = solveLog(root, ROUTE[chosen])
    } catch {
      continue
    }
    if (!acceptable(level, chosen, root, solution)) continue
    return { level, family: chosen, root, latex: tLatex(root), solution, letters: [...lettersOf(root)].sort(), target: TARGET[chosen], base: baseOfTask(root) }
  }
  throw new Error(`Keine Aufgabe zu den Logarithmengesetzen gefunden (Stufe ${level}, ${s})`)
}

function baseOfTask(t: T): LogBase | null {
  const bases = new Set<LogBase>()
  const walk = (x: T) => {
    if (isL(x)) {
      if (x.k === 'log') bases.add(x.base)
      if (x.k === 'sum') x.terms.forEach((y) => walk(y.l))
    } else if (x.k === 'bpow') {
      bases.add(x.base)
      walk(x.exp)
    }
  }
  walk(t)
  return bases.size === 1 ? [...bases][0] : null
}

export const logTaskFamilies = (level: Level): readonly LogFamily[] => [...new Set(LEVEL_FAMILIES[level])]

