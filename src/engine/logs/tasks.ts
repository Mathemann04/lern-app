import { evaluate } from '../expr/evaluate.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ONE, isInteger, rat, ratMul, ratPow, ratRoot, ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { type LogOptions, type LogRoute, type LogSolution, type Unit, approxOf, powerOf, solveLog } from './solve.ts'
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
  tExpr,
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
// Seit Schritt 5c-3b in Stufe 3 bis 5 dazu: Basiswechsel zur kleinsten Basis und zu einem Logarithmus zusammenfassen
// (log₄ x + log₂ y), vertauschte Basen (log₂ 9 · log₃ 8 = 6, auch als Bruch und mit drei Faktoren) und Logarithmen aus
// gegebenen Werten abschätzen (lg 12 mit lg 2 ≈ 0,301 und lg 3 ≈ 0,477, zuerst mit Zehnerpotenzen eingrenzen)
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
  // seit 5c-3b
  | 'basiswechsel'
  | 'basiswechseltief'
  | 'basiswechselprofi'
  | 'vertauscht'
  | 'vertauschttief'
  | 'vertauschtprofi'
  | 'abschaetzen'
  | 'abschaetzenprofi'

// Was am Ende dasteht: eine Zahl, eine Summe einfacher Logarithmen, ein Logarithmus, ein Term ohne Logarithmus, ein
// Näherungswert mit drei Stellen nach dem Komma (5c-3b)
export type LogTarget = 'zahl' | 'summe' | 'einlog' | 'potenz' | 'naeherung'

export type LogTask = {
  readonly level: Level
  readonly family: LogFamily
  readonly root: T
  readonly latex: string
  readonly solution: LogSolution
  readonly letters: readonly string[]
  readonly target: LogTarget
  // Basis der Logarithmen (bei Stufe 1 „einzeln ausrechnen“ verschiedene); beim Basiswechsel die Zielbasis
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
  basiswechsel: 'wechsel',
  basiswechseltief: 'wechsel',
  basiswechselprofi: 'wechsel',
  vertauscht: 'vertauscht',
  vertauschttief: 'vertauscht',
  vertauschtprofi: 'vertauscht',
  abschaetzen: 'abschaetzen',
  abschaetzenprofi: 'abschaetzen',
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
  basiswechsel: 'einlog',
  basiswechseltief: 'einlog',
  basiswechselprofi: 'einlog',
  vertauscht: 'zahl',
  vertauschttief: 'zahl',
  vertauschtprofi: 'zahl',
  abschaetzen: 'naeherung',
  abschaetzenprofi: 'naeherung',
}

export const isChangeFamily = (f: LogFamily): boolean => f.startsWith('basiswechsel')
export const isSwapFamily = (f: LogFamily): boolean => f.startsWith('vertauscht')
export const isEstimateFamily = (f: LogFamily): boolean => f.startsWith('abschaetzen')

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

// --- 5c-3b: Basiswechsel zur kleinsten Basis ---

// kleinste Basis und ihre Potenzen: 2 mit 4, 8, 16; 3 mit 9, 27; 5 mit 25; lg mit log_{100}
const CHANGE_BASES: readonly (readonly [number, readonly number[]])[] = [
  [2, [4, 8]],
  [2, [4, 8, 16]],
  [3, [9, 27]],
  [3, [9]],
  [5, [25]],
  [10, [100]],
  [10, [100]],
]

// Argument eines Logarithmus beim Basiswechsel: meist ein Buchstabe, manchmal ein Bruch oder Produkt aus zwei Buchstaben
function changeArg(rng: Rng, x: string, other: string, level: 3 | 4 | 5): A {
  if (!rng.chance(level === 3 ? 0.2 : 0.3) || x === other) return avar(x)
  return rng.chance(0.5) ? afrac(avar(x), avar(other)) : aprod([avar(x), avar(other)])
}

// log₄ x + log₂ y, 2 log₉ a − log₃ b + 1, ½(log₄ x − log₂ y) + log₂ z; mindestens ein Logarithmus zu einer Potenz der Basis
function changeTask(rng: Rng, level: 3 | 4 | 5): T {
  const [b, powers] = rng.pick(CHANGE_BASES)
  const count = rng.pick([2, 3, 3])
  const names = distinctLetters(rng, count)
  // Profi: derselbe Buchstabe zu zwei Basen (log₂ x + log₈ x)
  if (level === 5 && rng.chance(0.5)) names[count - 1] = names[0]
  const coefs: readonly Rational[] = level === 3 ? [ONE, ONE, rat(2), rat(3)] : [ONE, rat(2), rat(3), rat(1, 2), rat(1, 3), rat(2, 3)]
  const bases = names.map((_, i) => (i === 0 || rng.chance(0.45) ? rng.pick(powers) : b))
  // ein Bruch oder Produkt im Logarithmus zur Potenz der Basis (log₄ (x/y)), nur mit einem Buchstaben, der sonst nicht vorkommt
  const spare = distinctLetters(rng, 13).find((y) => !names.includes(y))!
  const terms: LTerm[] = names.map((x, i) => term(ratMul(rng.pick(coefs), rat(i === 0 ? 1 : sign(rng, 0.5))), llog(bases[i], i === 0 ? changeArg(rng, x, spare, level) : avar(x))))
  // Profi: zwei Logarithmen in einer Klammer mit Faktor
  if (level === 5 && rng.chance(0.4) && terms.length >= 2) {
    const outer = rng.pick([rat(1, 2), rat(2), rat(3), rat(1, 3)])
    const inner = lsum([term(1, terms[0].l), term(rng.pick([1, -1, -2]), terms[1].l)])
    terms.splice(0, 2, term(outer, inner))
  }
  if (rng.chance(level === 3 ? 0.35 : 0.5)) {
    const k = rat(rng.pick([1, 2, -1, -2]))
    if (rng.chance(0.6)) terms.push(term(k, LONE))
    else if (k.n > 0n) terms.unshift(term(k, LONE))
  }
  return lsum(terms)
}

// kleinste Basis der Aufgabe (Zielbasis beim Basiswechsel)
function smallestBase(t: T): LogBase {
  const bases: number[] = []
  const walk = (l: T) => {
    if (!isL(l)) return
    if (l.k === 'log' && typeof l.base === 'number') bases.push(l.base)
    if (l.k === 'sum') l.terms.forEach((x) => walk(x.l))
  }
  walk(t)
  return bases.length === 0 ? 'e' : Math.min(...bases)
}

// --- 5c-3b: vertauschte Basen ---

type SwapUnit = 2 | 3 | 5 | 10
// Basis 10 nur als lg
const MAX_BASE: Readonly<Record<SwapUnit, number>> = { 2: 16, 3: 27, 5: 25, 10: 10 }
const MAX_ARG: Readonly<Record<SwapUnit, number>> = { 2: 128, 3: 243, 5: 125, 10: 1000 }

// Potenz u^k mit u^k ≤ max, k ≥ 1
function unitPower(rng: Rng, u: SwapUnit, max: number): number {
  const options: number[] = []
  for (let x = u; x <= max; x *= u) options.push(x)
  return rng.pick(options)
}

// Argument zu u^j, verziert: 1/u^j, √(u^j) mit ungeradem j, ∛(u^j) mit j kein Vielfaches von 3
function swapArg(rng: Rng, u: SwapUnit, decor: 'plain' | 'kehr' | 'wurzel'): A {
  const x = unitPower(rng, u, MAX_ARG[u])
  if (decor === 'kehr') return anum(rat(1, x))
  if (decor === 'wurzel') {
    const j = powerOf(x, u) ?? 1
    if (j % 2 === 1 && x > u) return aroot(2, anum(x))
    if (j % 3 !== 0 && x > u) return aroot(3, anum(x))
    return anum(x)
  }
  return anum(x)
}

const DECOR: Readonly<Record<3 | 4 | 5, readonly ('plain' | 'kehr' | 'wurzel')[]>> = {
  3: ['plain', 'kehr'],
  4: ['kehr', 'wurzel', 'wurzel'],
  5: ['kehr', 'wurzel', 'wurzel'],
}

// log₂ 9 · log₃ 8, lg 27 · log₃ 100, log₄ ⅑ · log₃ √8, log₂ 3 · log₃ 5 · log₅ 16 und als Bruch log₂ 27 / log₂ 9
function swapTask(rng: Rng, level: 3 | 4 | 5): T | null {
  const shape = rng.pick(level === 3 ? (['zwei', 'zwei', 'bruch', 'bruch', 'drei'] as const) : level === 4 ? (['zwei', 'zwei', 'bruch', 'drei'] as const) : (['drei', 'drei', 'zwei', 'bruch'] as const))
  const decorate = (i: number, at: number) => (i === at ? rng.pick(DECOR[level]) : level >= 4 && rng.chance(0.3) ? rng.pick(DECOR[level]) : 'plain')
  if (shape === 'bruch') {
    const q = rng.pick([2, 3, 5, 10] as const)
    const base = rng.pick((['e', 'e', 10, 2, 3, 5, 7] as const).filter((b) => b !== q && !(typeof b === 'number' && powerOf(b, q) !== null) && !(q === 10 && (b === 2 || b === 5))))
    const top = swapArg(rng, q, decorate(0, 0))
    const bottom = anum(unitPower(rng, q, MAX_ARG[q]))
    return { k: 'lfrac', num: llog(base, top), den: llog(base, bottom) }
  }
  if (shape === 'zwei') {
    const [p, q] = rng.pick([
      [2, 3],
      [3, 2],
      [2, 5],
      [5, 2],
      [3, 5],
      [5, 3],
      [10, 2],
      [10, 3],
      [2, 10],
      [3, 10],
    ] as const)
    const at = rng.int(0, 1)
    const fs = [llog(unitPower(rng, p, MAX_BASE[p]), swapArg(rng, q, decorate(0, at))), llog(unitPower(rng, q, MAX_BASE[q]), swapArg(rng, p, decorate(1, at)))]
    return { k: 'lmul', fs }
  }
  // drei Faktoren: log_{p^i} q^j · log_{q^k} r^l · log_{r^m} p^n
  const [p, q, r] = rng.shuffle([2, 3, 5] as const)
  const at = rng.int(0, 2)
  const fs = [
    llog(unitPower(rng, p, MAX_BASE[p]), swapArg(rng, q, decorate(0, at))),
    llog(unitPower(rng, q, MAX_BASE[q]), swapArg(rng, r, decorate(1, at))),
    llog(unitPower(rng, r, MAX_BASE[r]), swapArg(rng, p, decorate(2, at))),
  ]
  return { k: 'lmul', fs }
}

// Bausteine der Zahlen einer Aufgabe mit vertauschten Basen: 9 → 3, 100 → 10, ⅛ → 2
function unitsOf(t: T): Unit[] {
  const units = new Set<Unit>()
  const addNumber = (n: Rational) => {
    for (const u of [2, 3, 5, 10] as const) {
      const v = n.n === 1n ? Number(n.d) : n.d === 1n ? Number(n.n) : 0
      if (v > 1 && powerOf(v, u) !== null) {
        units.add(u)
        return
      }
    }
  }
  const walkA = (a: A) => {
    if (a.k === 'num') addNumber(a.v)
    else if (a.k === 'root') walkA(a.arg)
    else if (a.k === 'frac') {
      walkA(a.num)
      walkA(a.den)
    }
  }
  const walk = (l: T) => {
    if (!isL(l)) return
    if (l.k === 'log') {
      if (typeof l.base === 'number') addNumber(rat(l.base))
      walkA(l.arg)
    } else if (l.k === 'lmul') l.fs.forEach(walk)
    else if (l.k === 'lfrac') {
      walk(l.num)
      walk(l.den)
    }
  }
  walk(t)
  // Basis 10 neben 2 oder 3: 10 bleibt ein Baustein (ln 100 = 2 ln 10)
  return [...units].sort((a, b) => Number(a) - Number(b))
}

// --- 5c-3b: Logarithmen aus gegebenen Werten abschätzen ---

// Zahl 2^a · 3^b · 5^c (bei ln ohne 5) mit e^k, geschrieben als ganze Zahl, Kommazahl, Bruch, Wurzel oder mit e
type EstimateShape = 'ganz' | 'potenz' | 'komma' | 'bruch' | 'wurzel' | 'e' | 'klein' | 'zehner' | 'wurzelbruch' | 'ewurzel' | 'wurzelklein'

const ESTIMATE_SHAPES: Readonly<Record<'10' | 'e', Readonly<Record<'tief' | 'profi', readonly EstimateShape[]>>>> = {
  10: { tief: ['ganz', 'potenz', 'komma', 'bruch', 'wurzel', 'zehner'], profi: ['klein', 'zehner', 'wurzel', 'wurzelbruch', 'wurzelklein'] },
  e: { tief: ['ganz', 'potenz', 'bruch', 'komma', 'e', 'wurzel'], profi: ['e', 'ewurzel', 'wurzelbruch', 'bruch', 'komma', 'wurzel'] },
}

const primePower = (a: number, b: number, c: number): Rational => ratMul(ratMul(ratPow(rat(2), rat(a))!, ratPow(rat(3), rat(b))!), ratPow(rat(5), rat(c))!)

function estimateNumber(rng: Rng, base: LogBase, shape: EstimateShape): A | null {
  const fives = base === 10
  const ex = (lo: number, hi: number) => rng.int(lo, hi)
  switch (shape) {
    case 'ganz': {
      const v = primePower(ex(0, 3), ex(0, 2), fives ? ex(0, 1) : 0)
      return v.d === 1n && v.n >= 4n && v.n <= 200n ? anum(v) : null
    }
    // Potenz einer Zahl: 6³, 1,5²
    case 'potenz': {
      const inner = rng.chance(0.7) ? estimateNumber(rng, base, 'ganz') : estimateNumber(rng, base, 'komma')
      return inner && inner.k === 'num' && ratToNumber(inner.v) <= 20 ? apow(inner, rng.pick([2, 3])) : null
    }
    // mit Zehnerpotenz wie in der Technik: 4,5 · 10³, 6 · 10⁻⁴
    case 'zehner': {
      const m = ratMul(primePower(ex(0, 3), ex(0, 2), ex(0, 1)), rat(1, 10 ** ex(0, 1)))
      const k = rng.pick([-5, -4, -3, -2, 2, 3, 4, 5, 6])
      if (ratToNumber(m) <= 1 || ratToNumber(m) >= 10 || !toDecimalOk(m)) return null
      return aprod([anum(m, m.d !== 1n), apow(anum(10), k)])
    }
    case 'komma':
    case 'klein': {
      const zeros = shape === 'komma' ? ex(1, 2) : ex(3, 5)
      const v = ratMul(primePower(ex(0, 3), ex(0, 2), fives ? ex(0, 1) : 0), rat(1, 10 ** zeros))
      return v.n !== v.d && v.d !== 1n && toDecimalOk(v) ? anum(v, true) : null
    }
    case 'bruch': {
      const v = primePower(ex(-3, 3), ex(-2, 2), fives ? ex(-1, 1) : 0)
      return v.d !== 1n && v.n !== 1n && v.n <= 50n && v.d <= 50n ? anum(v) : null
    }
    case 'wurzel': {
      const inner = rng.chance(0.5) ? estimateNumber(rng, base, 'ganz') : estimateNumber(rng, base, 'komma')
      const n = rng.pick([2, 2, 3])
      // keine Wurzel, die aufgeht (\sqrt{0{,}09} = 0{,}3)
      return inner && inner.k === 'num' && ratRoot(inner.v, n) === null ? aroot(n, inner) : null
    }
    case 'wurzelklein': {
      const inner = estimateNumber(rng, base, 'klein')
      const n = rng.pick([2, 3])
      return inner && inner.k === 'num' && ratRoot(inner.v, n) === null ? aroot(n, inner) : null
    }
    case 'wurzelbruch': {
      const inner = base === 'e' ? estimateNumber(rng, base, 'e') : estimateNumber(rng, base, 'bruch')
      return inner && !(inner.k === 'num' && ratRoot(inner.v, 2) !== null) ? aroot(2, inner) : null
    }
    case 'e': {
      const k = rng.pick([1, 1, 2, 3])
      const v = primePower(ex(0, 2), ex(0, 2), 0)
      if (v.n === 1n) return null
      const ePart = k === 1 ? AE : apow(AE, k)
      return rng.pick([aprod([anum(v), ePart]), afrac(anum(v), ePart), afrac(ePart, anum(v))])
    }
    case 'ewurzel': {
      const inner = estimateNumber(rng, base, 'e')
      return inner ? aroot(rng.pick([2, 3]), inner) : null
    }
  }
}

const toDecimalOk = (v: Rational): boolean => {
  let d = v.d
  while (d % 10n === 0n) d /= 10n
  return d === 1n
}

// Die Art wird einmal gezogen und so lange mit neuen Zahlen versucht, bis die Aufgabe passt: Sonst kämen Arten, die oft nicht
// passen (Wurzeln, bei denen die Werte nicht auf drei Stellen aufgehen), seltener dran
function estimateTask(rng: Rng, profi: boolean): T | null {
  const base: LogBase = rng.chance(0.65) ? 10 : 'e'
  const shape = rng.pick(ESTIMATE_SHAPES[base === 10 ? '10' : 'e'][profi ? 'profi' : 'tief'])
  const family: LogFamily = profi ? 'abschaetzenprofi' : 'abschaetzen'
  for (let attempt = 0; attempt < 80; attempt++) {
    const arg = estimateNumber(rng, base, shape)
    if (!arg) continue
    const root = llog(base, arg)
    if (acceptable(profi ? 5 : 4, family, root, solveLog(root, 'abschaetzen', optionsFor(family, root)))) return root
  }
  return null
}

// --- Auswahl ---

const LEVEL_FAMILIES: Readonly<Record<Level, readonly LogFamily[]>> = {
  1: ['werte', 'werte', 'werte', 'werte', 'zahlsumme', 'umkehrzahl'],
  2: ['zerlegen'],
  // seit 5c-3b mit Basiswechsel und vertauschten Basen
  3: ['zusammen', 'zusammen', 'zusammen', 'umkehr', 'umkehr', 'basiswechsel', 'vertauscht'],
  // seit 5c-3b mit Abschätzen, vertauschten Basen und Basiswechsel
  4: ['zerlegentief', 'zusammentief', 'zusammentief', 'umkehrtief', 'abschaetzen', 'vertauschttief', 'basiswechseltief'],
  5: ['vereinfachen', 'profizerlegen', 'profizusammen', 'umkehrtief', 'abschaetzenprofi', 'vertauschtprofi', 'basiswechselprofi'],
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
    case 'basiswechsel':
      return changeTask(rng, 3)
    case 'basiswechseltief':
      return changeTask(rng, 4)
    case 'basiswechselprofi':
      return changeTask(rng, 5)
    case 'vertauscht':
      return swapTask(rng, 3)
    case 'vertauschttief':
      return swapTask(rng, 4)
    case 'vertauschtprofi':
      return swapTask(rng, 5)
    case 'abschaetzen':
      return estimateTask(rng, false)
    case 'abschaetzenprofi':
      return estimateTask(rng, true)
  }
}

// Zielbasis und Bausteine je Familie (5c-3b)
export function optionsFor(family: LogFamily, root: T): LogOptions {
  if (isChangeFamily(family)) return { target: smallestBase(root) }
  if (isSwapFamily(family)) return { target: isL(root) && root.k === 'lfrac' && root.num.k === 'log' ? root.num.base : 'e', units: unitsOf(root) }
  if (isEstimateFamily(family)) {
    const b = isL(root) && root.k === 'log' ? root.base : 10
    return { target: b, units: b === 10 ? [2, 3, 10] : [2, 3, 'e'] }
  }
  return {}
}

const MAX_LATEX = 110
const MAX_CHOICE = 100
const MAX_SWAP_CHOICE = 150

function acceptable(level: Level, family: LogFamily, root: T, solution: LogSolution): boolean {
  const steps = solution.steps
  if (steps.length < 2 || steps.some((s) => s.wrongs.length < 2)) return false
  const latex = tLatex(root)
  if (latex.length > MAX_LATEX) return false
  // vertauschte Basen: drei Brüche nebeneinander dürfen länger sein (die Antwort setzt sich am Handy kleiner)
  const maxChoice = isSwapFamily(family) ? MAX_SWAP_CHOICE : MAX_CHOICE
  if (steps.some((s) => s.correct.length > maxChoice || s.wrongs.some((w) => w.latex.length > maxChoice))) return false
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
    // vertauschte Basen: handliche Ergebnisse, nicht 1
    if (isSwapFamily(family) && (v.n > 60n || v.n < -60n || v.d > 12n || (v.n === 1n && v.d === 1n))) return false
  }
  if (target === 'naeherung' && !estimateOk(root, solution)) return false
  if (target === 'einlog' && !(isL(r) && r.k === 'log')) return false
  if (target === 'potenz' && isL(r)) return false
  if (target === 'summe' && (!isL(r) || !/\\l/.test(result))) return false
  // keine riesigen Zahlen in Antworten
  if (steps.some((s) => [s.correct, ...s.wrongs.map((w) => w.latex)].some((x) => /\d{6,}/.test(x)))) return false
  const letters = lettersOf(root).size
  if (level === 1 && letters > 0) return false
  // ohne Buchstaben ab Stufe 2 nur vertauschte Basen und Abschätzen
  if (level >= 2 && letters === 0 && !isSwapFamily(family) && !isEstimateFamily(family)) return false
  // Basiswechsel: Die Aufgabe beginnt mit dem Wechsel
  if (isChangeFamily(family) && steps[0].kind !== 'wechsel') return false
  return true
}

// Abschätzen (5c-3b): Ergebnis mit höchstens drei Stellen nach dem Komma höchstens 0,001 neben dem genauen Wert (dann trifft auch der
// gerundete Wert vom Taschenrechner); falsche Werte, genau oder mit den gegebenen Werten gerechnet, weit genug davon und voneinander
// entfernt (gleich oder mindestens 0,005 auseinander), damit der freie Modus sie sicher erkennt
function estimateOk(root: T, solution: LogSolution): boolean {
  const r = solution.result
  if (!isL(r) || r.k !== 'rat' || !r.dec || 1000n % r.v.d !== 0n) return false
  const exact = evaluate(tExpr(root), {})
  const approx = ratToNumber(r.v)
  if (!Number.isFinite(exact) || Math.abs(approx - exact) > 0.001 || Math.abs(approx) > 20) return false
  // das Abschätzen kommt nur bei lg vor und gehört bei lg dazu
  if (isL(root) && root.k === 'log' && root.base === 10 && solution.steps[0].kind !== 'schaetzen') return false
  const base = isL(root) && root.k === 'log' ? root.base : 10
  const wrongs = solution.steps.filter((s) => !s.interval).flatMap((s) => s.wrongs)
  const values = wrongs.flatMap((w, i) => [evaluate(tExpr(w.whole), {}), approxOf(w.whole, base)].filter((v): v is number => v !== null).map((v) => ({ i, v })))
  if (values.some(({ v }) => !Number.isFinite(v) || Math.abs(v - exact) < 0.01 || Math.abs(v - approx) < 0.01 || Math.abs(v) > 1000)) return false
  for (const a of values) {
    for (const b of values) {
      const d = Math.abs(a.v - b.v)
      if (a.i < b.i && d >= 0.002 && d < 0.005) return false
    }
  }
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
    const options = optionsFor(chosen, root)
    try {
      solution = solveLog(root, ROUTE[chosen], options)
    } catch {
      continue
    }
    if (!acceptable(level, chosen, root, solution)) continue
    const base = isChangeFamily(chosen) ? (options.target ?? null) : baseOfTask(root)
    return { level, family: chosen, root, latex: tLatex(root), solution, letters: [...lettersOf(root)].sort(), target: TARGET[chosen], base }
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

