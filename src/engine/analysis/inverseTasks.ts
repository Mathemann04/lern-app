import { evaluate } from '../expr/evaluate.ts'
import { toLatex } from '../expr/print.ts'
import { type Expr, E, add, div, exp, ln, mul, neg, num, pow, root, sqrt } from '../expr/types.ts'
import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import type { Explanation } from '../explain/texts.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isOne, isZero, ratAbs, ratDiv, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { type Level, type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { formOfLatex } from '../tasks/variety.ts'
import {
  type Analysis,
  CBRT,
  CUBE,
  EXP,
  type Frac,
  FRAC_Y,
  LN,
  R,
  SQRT,
  type Unit,
  X,
  Y,
  analyze,
  atom,
  chainExpr,
  chainValue,
  fracExpr,
  fracLin,
  fracMob,
  fracRecip,
  fracValue,
  inYasX,
  invertUnit,
  isAtomOnly,
  lin,
  mob,
  monotonyText,
  recip,
  scaled,
  square,
  stepCondition,
  withConst,
} from './chain.ts'
import { functionErrorRule } from './functionErrorRules.ts'
import { type Interval, type IntervalSet, PLUS_INF, MINUS_INF, type Pt, interval, isAll, normalizeSet, ptEq, ptLatex, ptNum, ptRat, ptSc, ptSideLatex, samplesIn, sameSet, setLatex } from './interval.ts'
import { type ParamName, type Sc, ParamError, isPar, isRat, param, paramEnv, scAdd, scDiv, scExpr, scIsMinusOne, scIsOne, scIsUnit, scIsZero, scLead, scMul, scNeg, scSign } from './param.ts'
import { paramConsistent, paramOfUnits } from './paramCheck.ts'
import { edgeSteps } from './edges.ts'
import { type MonotonePiece, chainFeatures } from './mirror.ts'

// Baustein „Umkehrfunktion“ der Tätigkeit „Funktionen“ (M13 Schritt 5a-1, docs/PLAN-M13.md): Familien von Funktionen je
// Stufe, gebaut als Verkettung (chain.ts). Rechenweg wie in der Vorlesung: (Definitionsbereich, Monotonie, Wertemenge,)
// y = f(x) von außen nach innen nach x auflösen, x und y vertauschen, Definitions- und Wertebereich tauschen. Falsche
// Antworten kommen aus den typischen Fehlern (functionErrorRules.ts) an genau dieser Stelle.

export const FKT_CARD = {
  umkehr: 'fkt-umkehr',
  aufloesen: 'fkt-aufloesen',
  expLn: 'fkt-exp-ln',
  wurzel: 'fkt-wurzel',
  monotonie: 'fkt-monotonie',
  definition: 'fkt-definition',
  wertemenge: 'fkt-wertemenge',
  parameter: 'fkt-parameter',
} as const

export type InverseFamily =
  | 'linear'
  | 'linearNested'
  | 'linearFrac'
  | 'root'
  | 'cube'
  | 'cbrt'
  | 'exp'
  | 'ln'
  | 'recip'
  | 'mob'
  | 'logistic'
  | 'recipRoot'
  | 'recipCube'
  | 'logisticGap'
  | 'recipLn'
  | 'negLn'
  | 'expDecay'
  | 'parabola'
  | 'mobExp'
  | 'lnMob'
  | 'expRecip'
  | 'sqrtLn'
  | 'lnExp'
  | 'expSqrt'
  | 'cbrtExp'
  | 'lnSqrt'
  // mit Parameter (M13 Schritt 5a-2b, bisher nur in der Klausuraufgabe „Umkehrfunktion“), wie in älteren Klausuren
  | 'logisticPar'
  | 'gapPar'
  | 'negLnPar'
  | 'recipLnPar'
  | 'expRecipPar'
  | 'expDecayK'
  | 'logisticK'

// Familien je Stufe, eine Familie darf mehrfach stehen (häufiger)
export const INVERSE_FAMILIES: Readonly<Record<Level, readonly InverseFamily[]>> = {
  1: ['linear', 'linearNested', 'linearFrac', 'root', 'root', 'root', 'cube', 'cube', 'cbrt', 'cbrt', 'cube'],
  2: ['exp', 'ln'],
  3: ['recip', 'recip', 'mob', 'mob', 'logistic', 'logistic', 'recipRoot', 'recipCube'],
  4: ['logistic', 'logistic', 'logisticGap', 'recipLn', 'recipLn', 'negLn', 'mob', 'parabola', 'parabola', 'expDecay'],
  5: ['mobExp', 'mobExp', 'lnMob', 'lnMob', 'expRecip', 'sqrtLn', 'lnExp', 'expSqrt', 'cbrtExp', 'lnSqrt'],
}

export type InverseTask = GuidedTaskBase & {
  readonly family: InverseFamily
  readonly form: string
  readonly functionLatex: string
  readonly expr: Expr
  readonly answerLabel: string
  readonly ruleHint: Explanation
  // Umkehrfunktion in x
  readonly result: Expr
  readonly resultLatex: string
  readonly units: readonly Unit[]
  readonly given?: Interval
  readonly analysis: Analysis
  // falsche Umkehrfunktionen (in x) aus den typischen Fehlern, für den freien Modus
  readonly wrongInverses: readonly { readonly expr: Expr; readonly rule: string }[]
  // Parameter der Funktion (a oder k, immer > 0), M13 Schritt 5a-2b
  readonly param?: ParamName
}

// ---------------------------------------------------------------- Familien

type Built = { readonly units: readonly Unit[]; readonly given?: Interval; readonly givenLatex?: string }

const pick = <T>(rng: Rng, xs: readonly T[]): T => xs[rng.int(0, xs.length - 1)]
const gcdNum = (a: number, b: number): number => (b === 0 ? a : gcdNum(b, a % b))
const sign = (rng: Rng, minus = 0.5) => (rng.chance(minus) ? -1 : 1)
const nz = (rng: Rng, lo: number, hi: number) => {
  let v = 0
  while (v === 0) v = rng.int(lo, hi)
  return v
}

// innerer linearer Teil: x (nichts), kx, x + m, kx + m, m − x, m − kx, −x, x/q
type InnerShape = 'x' | 'kx' | 'x+m' | 'kx+m' | 'm-x' | 'm-kx' | '-x' | 'x/q'
function inner(rng: Rng, shapes: readonly InnerShape[]): Unit[] {
  const k = rng.int(2, 5)
  const m = rng.int(1, 6) * sign(rng)
  switch (pick(rng, shapes)) {
    case 'x':
      return []
    case 'kx':
      return [lin(R(k))]
    case 'x+m':
      return [lin(ONE, R(m))]
    case 'kx+m':
      return [lin(R(k), R(m))]
    case 'm-x':
      return [lin(R(-1), R(Math.abs(m)))]
    case 'm-kx':
      return [lin(R(-k), R(Math.abs(m)))]
    case '-x':
      return [lin(R(-1))]
    case 'x/q':
      return [lin(R(1, rng.int(2, 3)), rng.chance(0.5) ? ZERO : R(m))]
  }
}

// äußerer linearer Teil: a·u + b mit a aus as, b auch 0
function outer(rng: Rng, as: readonly number[], bMax = 8, zeroB = 0.25): Unit[] {
  const a = pick(rng, as)
  const b = rng.chance(zeroB) ? 0 : rng.int(1, bMax) * sign(rng)
  if (a === 1 && b === 0) return []
  return [lin(a === 0.5 ? R(1, 2) : R(a), R(b))]
}

const ALL_SHAPES: readonly InnerShape[] = ['x', 'kx', 'x+m', 'kx+m', 'm-x', 'm-kx', '-x', 'x/q']

// Verschiebung danach: + d (auch vorn: „2 + …“)
const shift = (rng: Rng, chance: number, max = 5): Unit[] => {
  if (!rng.chance(chance)) return []
  const d = nz(rng, -max, max)
  return [lin(ONE, R(d), d > 0 && rng.chance(0.4))]
}
// Kehrwert mit Verschiebung c/(…) + d
const recipShift = (rng: Rng, c: number, chance: number): Unit[] => [recip(R(c)), ...(rng.chance(chance) ? [lin(ONE, R(nz(rng, -5, 5)), rng.chance(0.3))] : [lin(ONE)])].filter((u) => !(u.kind === 'lin' && scIsOne(u.a) && scIsZero(u.b)))
// k·x für die e-Funktion: x, −x, 2x, −2x, 3x, x/2
const expArg = (rng: Rng): Unit[] => {
  const k = pick(rng, [1, 1, -1, -1, 2, -2, 3, 0.5])
  return k === 1 ? [] : [lin(k === 0.5 ? R(1, 2) : R(k))]
}

const BUILDERS: Readonly<Record<InverseFamily, (rng: Rng) => Built>> = {
  // a(x + m) + b
  linearNested: (rng) => {
    const a = pick(rng, [1, -1])
    // nie „-x - 3“: mit Minus vor x eine positive Zahl
    const m = a < 0 ? rng.int(1, 6) : rng.int(1, 6) * sign(rng)
    return { units: [lin(R(a), R(m)), lin(R(pick(rng, [2, 3, 4, -2, -3])), R(nz(rng, -9, 9)))] }
  },
  // (ax + b)/d
  linearFrac: (rng) => {
    for (;;) {
      const a = pick(rng, [1, 2, 3, -1, -2, 5, -3, 4])
      // nie beide negativ („-3x - 1“), kein gemeinsamer Teiler mit dem Nenner
      const b = a < 0 ? rng.int(1, 7) : nz(rng, -7, 7)
      const q = pick(rng, [2, 3, 4, 5])
      const g = gcdNum(gcdNum(Math.abs(a), Math.abs(b)), q)
      if (g !== 1 || Math.abs(a) === q) continue
      return { units: [lin(R(a), R(b)), lin(R(1, q), rng.chance(0.5) ? R(nz(rng, -6, 6)) : ZERO, rng.chance(0.3))] }
    }
  },
  linear: (rng) => {
    const a = pick(rng, [2, 3, 4, 5, -2, -3, -4, -5, 0.5, -0.5, 1 / 3, -1 / 3])
    const aR = a === 0.5 ? R(1, 2) : a === -0.5 ? R(-1, 2) : Math.abs(a) < 1 ? R(Math.sign(a), 3) : R(a)
    const b = nz(rng, -9, 9)
    return { units: [lin(aR, R(b), b > 0 && rng.chance(0.3))] }
  },
  root: (rng) => ({ units: [...inner(rng, ['x+m', 'kx+m', 'm-x', 'm-kx', 'kx', 'x', 'x/q']), SQRT, ...outer(rng, [1, 1, 2, 3, -1, -2, 0.5])] }),
  cube: (rng) => ({ units: [...inner(rng, ['x+m', 'x+m', 'kx+m', 'm-x', 'kx', 'x/q']), CUBE, ...outer(rng, [1, 1, 2, -1, -2, 4, 0.5])] }),
  cbrt: (rng) => ({ units: [...inner(rng, ['x+m', 'kx+m', 'm-x', 'm-kx', 'kx', 'x', 'x/q']), CBRT, ...outer(rng, [1, 1, 2, 3, -1, -2])] }),
  exp: (rng) => ({ units: [...inner(rng, ALL_SHAPES), EXP, ...outer(rng, [1, 1, 2, 3, -1, -2, -3, 0.5])] }),
  ln: (rng) => ({ units: [...inner(rng, ['x', 'kx', 'x+m', 'kx+m', 'm-x', 'm-kx', 'x/q']), LN, ...outer(rng, [1, 1, 2, 3, -1, -2, 4, 0.5])] }),
  // c/(L) + b
  recip: (rng) => ({ units: [...inner(rng, ['x+m', 'x+m', 'kx+m', 'm-x', 'm-kx', 'kx', 'kx+m']), ...recipShift(rng, nz(rng, -6, 6), 0.8)] }),
  // (ax + b)/(cx + d)
  mob: (rng) => {
    for (;;) {
      const a = nz(rng, -4, 4)
      const b = rng.int(-6, 6)
      const c = rng.chance(0.4) ? 1 : nz(rng, -3, 3)
      const d = rng.int(-6, 6)
      // Zähler und Nenner nie mit lauter Minus („-2x - 1“)
      if (a * d - b * c !== 0 && !(a === c && b === d) && !(a < 0 && b <= 0) && !(c < 0 && d <= 0)) return { units: [mob(R(a), R(b), R(c), R(d))] }
    }
  },
  // c/(a + b·e^{kx}) (+ d), a, b > 0
  logistic: (rng) => ({ units: [...expArg(rng), EXP, lin(R(rng.int(1, 4)), R(rng.int(1, 5)), rng.chance(0.5)), recip(R(rng.int(1, 9) * (rng.chance(0.2) ? -1 : 1))), ...shift(rng, 0.3)] }),
  // c/√L + b
  recipRoot: (rng) => ({ units: [...inner(rng, ['x+m', 'x', 'kx+m', 'm-x', 'kx']), SQRT, ...recipShift(rng, nz(rng, -6, 6), 0.8)] }),
  // c/(L)³ + b
  recipCube: (rng) => ({ units: [...inner(rng, ['x+m', 'x', 'm-x', 'kx+m']), CUBE, ...recipShift(rng, nz(rng, -6, 6), 0.8)] }),
  // c/(a − b·e^{±x}) bzw. c/(b·e^{±x} − a) (+ d): Lücke bei x = ±ln(a/b)
  logisticGap: (rng) => {
    const k = pick(rng, [1, -1])
    const b = rng.int(1, 3)
    const a = rng.int(1, 4)
    const den = rng.chance(0.5) ? lin(R(-b), R(a)) : lin(R(b), R(-a))
    return { units: [...(k === 1 ? [] : [lin(R(-1))]), EXP, den, recip(R(nz(rng, -8, 8))), ...shift(rng, 0.5)] }
  },
  // c/ln(L) (+ b)
  recipLn: (rng) => ({ units: [...inner(rng, ['x+m', 'x+m', 'x', 'm-x', 'kx+m']), LN, ...recipShift(rng, nz(rng, -6, 6), 0.5)] }),
  // c·ln(a − x) + b
  negLn: (rng) => ({ units: [...inner(rng, ['m-x', 'm-kx', 'm-x']), LN, ...outer(rng, [-1, -1, -2, 2, 1, 3, -3], 6, 0.3)] }),
  // d − c·e^{−kx} (auch c·e^{kx} − d)
  expDecay: (rng) => {
    const k = pick(rng, [1, 2, 3, 0.5])
    const kx = k === 1 ? [lin(R(-1))] : [lin(k === 0.5 ? R(-1, 2) : R(-k))]
    return { units: [...kx, EXP, lin(R(-rng.int(1, 5)), R(nz(rng, -8, 8)))] }
  },
  // a(x − h)² + k für x ≥ h bzw. x ≤ h
  parabola: (rng) => {
    const h = rng.int(-4, 4)
    const branch = rng.chance(0.6) ? 1 : -1
    const units: Unit[] = [...(h === 0 ? [] : [lin(ONE, R(-h))]), square(branch as 1 | -1), ...outer(rng, [1, 1, 2, -1, 3, -2, 0.5], 6, 0.15)]
    const given = branch > 0 ? interval(ptRat(R(h)), true, PLUS_INF, false) : interval(MINUS_INF, false, ptRat(R(h)), true)
    return { units, given, givenLatex: `x ${branch > 0 ? '\\ge' : '\\le'} ${h}` }
  },
  // (a·e^{kx} + b)/(c·e^{kx} + d)
  mobExp: (rng) => {
    for (;;) {
      const a = nz(rng, -3, 3)
      const b = nz(rng, -5, 5)
      const c = pick(rng, [1, 1, 2])
      const d = rng.int(1, 5) * (rng.chance(0.25) ? -1 : 1)
      if (a * d - b * c !== 0 && !(a < 0 && b < 0)) return { units: [...pick(rng, [[], [], [lin(R(-1))], [lin(R(2))]]), EXP, mob(R(a), R(b), R(c), R(d))] }
    }
  },
  // ln((x + a)/(c(x − b))) (mal k)
  lnMob: (rng) => {
    for (;;) {
      const a = rng.int(-4, 4)
      const b = rng.int(-4, 4)
      const c = pick(rng, [1, 1, 2, 3])
      const s1 = pick(rng, [1, 1, -1, 2])
      // (s1·x + a)/(c(x − b)): Zähler nie Vielfaches des Nenners
      if (s1 * -c * b - a * c !== 0 && !(a === 0 && b === 0)) return { units: [mob(R(s1), R(a), R(c), R(-c * b)), LN, ...(rng.chance(0.5) ? [lin(R(pick(rng, [2, -1, 3, -2])), R(rng.chance(0.5) ? 0 : nz(rng, -3, 3)))] : [])] }
    }
  },
  // e^{c/(x − a)} (·k + d)
  expRecip: (rng) => ({ units: [...inner(rng, ['x+m', 'x', 'kx+m', 'm-x']), recip(R(nz(rng, -4, 4))), EXP, ...outer(rng, [1, 1, 2, 3, -1], 4, 0.6)] }),
  // √(a·ln x + b) (·k + d)
  sqrtLn: (rng) => ({ units: [...pick(rng, [[], [], [lin(ONE, R(rng.int(1, 3)))]]), LN, lin(R(pick(rng, [1, 1, 2, 3])), R(rng.int(-3, 3))), SQRT, ...outer(rng, [1, 1, 2, -1], 5, 0.5)] }),
  // ln(a·e^{kx} + b) (·k + d)
  lnExp: (rng) => ({ units: [...pick(rng, [[], [], [lin(R(-1))], [lin(R(2))]]), EXP, lin(R(pick(rng, [1, 1, 2, 3])), R(rng.int(1, 6)), rng.chance(0.4)), LN, ...outer(rng, [1, 1, 2, -1], 5, 0.5)] }),
  // c·e^{√L} + b
  expSqrt: (rng) => ({ units: [...inner(rng, ['x', 'x', 'x+m', 'kx', 'm-x']), SQRT, EXP, ...outer(rng, [1, 2, 3, -1, -2], 6, 0.3)] }),
  // ∛(e^{x} − a) (+ d), a ∈ {1, 8}
  cbrtExp: (rng) => ({ units: [...pick(rng, [[], [lin(R(-1))], [lin(R(2))]]), EXP, lin(ONE, R(-pick(rng, [1, 8]))), CBRT, ...outer(rng, [1, 1, 2, -1], 5, 0.4)] }),
  // ln(√L + a) (+ d)
  lnSqrt: (rng) => ({ units: [...inner(rng, ['x', 'x', 'x+m', 'kx']), SQRT, lin(ONE, R(rng.int(1, 5)), rng.chance(0.3)), LN, ...outer(rng, [1, 1, 2, -1], 5, 0.4)] }),
  // ---- mit Parameter a > 0 bzw. k > 0 (M13 Schritt 5a-2b): wie die Familien darüber, eine Zahl ist der Parameter
  // a/(b + c·e^{±x}) (+ d)
  logisticPar: (rng) => ({ units: [...(rng.chance(0.6) ? [lin(R(-1))] : []), EXP, lin(R(pick(rng, [1, 1, 2, 3])), R(pick(rng, [1, 1, 2, 3])), rng.chance(0.6)), recip(param('a')), ...shift(rng, 0.3, 3)] }),
  // c/(a − b·e^{±x}) bzw. c/(b·e^{±x} − a) (+ d): Lücke bei ±ln(a/b)
  gapPar: (rng) => {
    const b = pick(rng, [1, 1, 2, 3])
    const den = rng.chance(0.5) ? lin(R(-b), param('a')) : lin(R(b), param('a', R(-1)))
    return { units: [...(rng.chance(0.3) ? [lin(R(-1))] : []), EXP, den, recip(R(nz(rng, -6, 6))), ...shift(rng, 0.5, 3)] }
  },
  // c·ln(a − x) + b, auch ln(a − 2x), ln(x + a)
  negLnPar: (rng) => {
    const innerUnit = pick(rng, [lin(R(-1), param('a')), lin(R(-1), param('a')), lin(R(-2), param('a')), lin(ONE, param('a'))])
    return { units: [innerUnit, LN, ...outer(rng, [-1, -1, -2, 2, 1, 3, -3], 6, 0.3)] }
  },
  // c/ln(x + a) bzw. c/ln(a − x) (+ d): Lücke bei 1 − a bzw. a − 1
  recipLnPar: (rng) => ({ units: [rng.chance(0.7) ? lin(ONE, param('a')) : lin(R(-1), param('a')), LN, ...recipShift(rng, nz(rng, -6, 6), 0.5)] }),
  // e^{c/(x − a)} (·k + d): Lücke bei a
  expRecipPar: (rng) => ({ units: [rng.chance(0.7) ? lin(ONE, param('a', R(-1))) : lin(R(-1), param('a')), recip(R(nz(rng, -4, 4))), EXP, ...outer(rng, [1, 1, 2, 3, -1], 4, 0.6)] }),
  // d − c·e^{−kx} (d > 0, wie Sättigung und Abkühlung) bzw. c·e^{kx} + d
  expDecayK: (rng) => {
    const up = rng.chance(0.3)
    const c = rng.int(1, 5)
    const d = up ? nz(rng, -8, 8) : rng.int(1, 8)
    return { units: [lin(param('k', R(up ? 1 : -1))), EXP, lin(R(up ? c : -c), R(d))] }
  },
  // c/(b + m·e^{∓kx}) (+ d)
  logisticK: (rng) => ({ units: [lin(param('k', R(pick(rng, [-1, -1, 1])))), EXP, lin(R(pick(rng, [1, 1, 2, 3])), R(pick(rng, [1, 1, 2, 3])), rng.chance(0.6)), recip(R(rng.int(1, 9))), ...shift(rng, 0.35, 3)] }),
}

// ---------------------------------------------------------------- Rechenweg: Auflösen von außen nach innen

type Wrong = {
  // falsche rechte Seite (zum Weiterrechnen und für den freien Modus); fehlt bei reinen Formeln wie ±√
  readonly f?: Frac
  // Schreibweise, wenn sie anders aussehen soll als fracExpr(f) (z. B. 2(y − 3) statt 2y − 6)
  readonly display?: Expr
  readonly latex?: string
  readonly rule: string
  // Gleichung für D[level] statt für den Teil des Schritts (ln einer Summe springt eine Ebene tiefer)
  readonly level: number
}

const isAffine = (f: Frac) => scIsZero(f.r)
const integerParts = (f: Frac): { P: Sc; Q: Sc; S: Sc } => ({ P: scDiv(f.p, f.s), Q: scDiv(f.q, f.s), S: ONE })
const isRatFrac = (f: Frac) => isRat(f.p) && isRat(f.q) && isRat(f.r) && isRat(f.s)
// Vorzeichen für die Wahl typischer Fehler: 0, wenn es (mit Parameter) vom Wert des Parameters abhängt
const signOf = (x: Sc): number => {
  try {
    return scSign(x)
  } catch (e) {
    if (e instanceof ParamError) return 0
    throw e
  }
}
// Rechnung mit Parameter, die aus der Form von param.ts herausführen kann: dann null (dieser Fehler fällt weg)
function tryPar<T>(f: () => T): T | null {
  try {
    return f()
  } catch (e) {
    if (e instanceof ParamError) return null
    throw e
  }
}

// Falsche rechte Seiten, wenn der Baustein k aus „Baustein(D[k]) = F“ rückgängig gemacht wird
function unitWrongs(units: readonly Unit[], k: number, F: Frac): Wrong[] {
  const u = units[k]
  const out: Wrong[] = []
  const Fe = fracExpr(F)
  switch (u.kind) {
    case 'lin': {
      const { a, b } = u
      const push = (w: () => Wrong) => {
        const built = tryPar(w)
        if (built) out.push(built)
      }
      if (!scIsZero(b)) push(() => ({ f: fracLin(F, a, scNeg(b)), rule: 'fkt-move-sign', level: k }))
      if (!scIsOne(a) && !scIsZero(b) && !scIsMinusOne(a)) push(() => ({ f: fracLin(F, a, scMul(a, b)), display: withConst(scaled(scDiv(ONE, a), Fe), scNeg(b)), rule: 'fkt-divide-part', level: k }))
      if (!scIsUnit(a)) push(() => ({ f: fracLin(F, scDiv(ONE, a), b), display: scaled(a, fracExpr(fracLin(F, ONE, b))), rule: 'fkt-mult-div', level: k }))
      if (signOf(a) < 0) push(() => ({ f: fracLin(F, scNeg(a), b), rule: 'fkt-divide-sign', level: k }))
      // logarithmiert, bevor e^… allein steht: ln y = ln b + Exponent (nur ganz außen, y = e^… + b)
      const below = units[k - 1]
      if (scIsOne(a) && signOf(b) > 0 && isAtomOnly(F) && k === units.length - 1 && below?.kind === 'exp') {
        const d = sub2(ln(Y), ln(scExpr(b)))
        out.push({ f: atom(d), rule: 'fkt-ln-sum', level: k - 1 })
      }
      if (scIsOne(a) && !scIsZero(b) && signOf(b) !== 0 && isAtomOnly(F) && k === units.length - 1 && below?.kind === 'ln') {
        const d = signOf(b) > 0 ? sub2(exp(Y), exp(scExpr(b))) : add(exp(Y), exp(scExpr(scNeg(b))))
        out.push({ f: atom(d), rule: 'fkt-exp-sum', level: k - 1 })
      }
      break
    }
    case 'recip': {
      const { c } = u
      out.push({ f: fracLin(F, c, ZERO), rule: 'fkt-recip-flip', level: k })
      if (!scIsUnit(c)) {
        const w = tryPar(() => ({ f: fracLin(F, scDiv(ONE, c), ZERO), display: scaled(c, Fe), rule: 'fkt-recip-mult', level: k }))
        if (w) out.push(w)
      }
      // c/(P·t + Q) gliedweise: c/(P·t) + c/Q
      if (isAffine(F) && !scIsZero(F.p) && !scIsZero(F.q)) {
        const w = tryPar(() => {
          const { P, Q } = integerParts(F)
          const first = scDiv(c, P)
          const term = scLead(first) < 0 ? neg(div(scExpr(scNeg(first)), F.t)) : div(scExpr(first), F.t)
          return { f: atom(withConst(term, scDiv(c, Q))), rule: 'fkt-recip-terms', level: k }
        })
        if (w) out.push(w)
      }
      break
    }
    case 'exp': {
      out.push({ f: atom(overE(Fe)), rule: 'fkt-divide-by-e', level: k })
      out.push({ f: atom(exp(Fe)), rule: 'fkt-same-op', level: k })
      if (!isAffine(F)) {
        const e = fracExpr(F)
        if (e.kind === 'div') out.push({ f: atom(div(ln(e.num), ln(e.den))), rule: 'fkt-ln-quotient', level: k })
      }
      break
    }
    case 'ln':
      out.push({ f: atom(mul(E, Fe)), display: { kind: 'mul', factors: [E, Fe], explicit: true }, rule: 'fkt-times-e', level: k })
      out.push({ f: atom(ln(Fe)), rule: 'fkt-same-op', level: k })
      out.push({ f: atom(div(num(1), ln(Fe))), rule: 'fkt-recip-inverse', level: k })
      break
    case 'sqrt':
      out.push({ f: atom(sqrt(Fe)), rule: 'fkt-same-op', level: k })
      out.push({ f: fracLin(F, R(1, 2), ZERO), display: scaled(R(2), Fe), rule: 'fkt-power-factor', level: k })
      if (isAffine(F) && !scIsZero(F.p) && !scIsZero(F.q) && isRatFrac(F)) out.push({ f: termwise(F, 2), rule: 'fkt-power-terms', level: k })
      break
    case 'cube':
      out.push({ f: fracLin(F, R(3), ZERO), rule: 'fkt-power-factor', level: k })
      out.push({ f: atom(pow(Fe, num(3))), rule: 'fkt-same-op', level: k })
      if (isAffine(F) && !scIsZero(F.p) && !scIsZero(F.q) && isRatFrac(F)) {
        const tw = termwiseRoot(F)
        if (tw) out.push({ f: atom(tw), rule: 'fkt-power-terms', level: k })
      }
      break
    case 'cbrt':
      out.push({ f: fracLin(F, R(1, 3), ZERO), display: scaled(R(3), Fe), rule: 'fkt-power-factor', level: k })
      out.push({ f: atom(root(Fe, 3)), rule: 'fkt-same-op', level: k })
      if (isAffine(F) && !scIsZero(F.p) && !scIsZero(F.q) && isRatFrac(F)) out.push({ f: termwise(F, 3), rule: 'fkt-power-terms', level: k })
      break
    case 'square': {
      const s = sqrt(Fe)
      out.push({ latex: `\\pm${toLatex(s)}`, rule: 'fkt-both-signs', level: k })
      out.push({ f: atom(u.branch > 0 ? neg(s) : s), rule: 'fkt-wrong-branch', level: k })
      out.push({ f: atom(pow(Fe, num(2))), rule: 'fkt-same-op', level: k })
      break
    }
    case 'mob':
      break
  }
  return out
}
const sub2 = (a: Expr, b: Expr) => add(a, neg(b))
// w/e ohne Bruch im Bruch: \\frac{y - 1}{2e}, \\frac{4 - 2y}{ey}
function overE(w: Expr): Expr {
  if (w.kind === 'neg') return neg(overE(w.arg))
  if (w.kind !== 'div') return div(w, E)
  const den = w.den.kind === 'num' ? mul(w.den, E) : mul(E, w.den)
  return div(w.num, den)
}

// (P·t + Q)^n gliedweise: Vorzeichen bleiben, Beträge hoch n (ohne Parameter)
function termwise(G: Frac, n: 2 | 3): Frac {
  // erst auf Nenner 1 bringen: (P·t + Q)
  const F = { ...G, p: ratDiv(G.p as Rational, G.s as Rational), q: ratDiv(G.q as Rational, G.s as Rational), s: ONE }
  const pw = (v: Rational) => {
    let out = ONE
    for (let i = 0; i < n; i++) out = ratMul(out, v)
    return n === 2 && ratSign(v) < 0 ? ratNeg(out) : out
  }
  return { p: pw(F.p), q: pw(F.q), r: ZERO, s: pw(ratAbs(F.s)), t: pow(F.t, num(n)) }
}
// ∛(t + Q) gliedweise als ∛t + ∛Q, nur wenn Q eine dritte Potenz ist (ohne Parameter)
function termwiseRoot(F: Frac): Expr | null {
  const P = ratDiv(F.p as Rational, F.s as Rational)
  const q = ratDiv(F.q as Rational, F.s as Rational)
  if (!isOne(ratAbs(P))) return null
  for (let c = -6; c <= 6; c++) {
    if (c === 0) continue
    if (q.d === 1n && q.n === BigInt(c * c * c)) return withConst(scaled(P, root(F.t, 3)), R(c))
  }
  return null
}

// ---------------------------------------------------------------- Schritte

type StepParts = { readonly steps: GuidedStep[]; readonly wrongInverses: { expr: Expr; rule: string }[] }

const math = (s: string) => `$${s}$`
const eqLatex = (lhs: Expr, rhs: Expr | string) => `${toLatex(lhs)} = ${typeof rhs === 'string' ? rhs : toLatex(rhs)}`

function choiceStep(rng: Rng, s: { id: string; title: string; question: string; correct: string; wrongs: readonly { content: string; rule: string; why?: Explanation }[]; hint: string; explanation: Explanation; established?: readonly string[]; cards: readonly string[] }): GuidedStep {
  const seen = new Set([s.correct])
  const wrongs: { content: string; rule: string; why?: Explanation }[] = []
  for (const w of s.wrongs) {
    if (seen.has(w.content) || wrongs.length >= 3) continue
    seen.add(w.content)
    wrongs.push(w)
  }
  const choices: Choice[] = [
    { id: 'richtig', content: s.correct, correct: true },
    ...wrongs.map((w, i) => ({ id: `falsch-${i + 1}`, content: w.content, correct: false, errorRuleId: w.rule, whyWrong: w.why ?? functionErrorRule(w.rule).why })),
  ]
  return { id: s.id, title: s.title, question: s.question, choices: rng.shuffle(choices), hint: s.hint, explanation: s.explanation, ...(s.established ? { established: s.established } : {}), cards: s.cards }
}

// numerisch verschieden (an Stellen, an denen beide definiert sind; nirgends vergleichbar zählt als verschieden)
function differs(a: (y: number) => number, b: (y: number) => number, ys: readonly number[]): boolean {
  let compared = 0
  for (const y of ys) {
    const u = a(y)
    const v = b(y)
    if (!Number.isFinite(u) || !Number.isFinite(v)) continue
    compared++
    if (Math.abs(u - v) > 1e-7 * Math.max(1, Math.abs(u), Math.abs(v))) return true
  }
  return compared === 0
}

const cardOfUnit = (u: Unit) => (u.kind === 'exp' || u.kind === 'ln' ? FKT_CARD.expLn : u.kind === 'sqrt' || u.kind === 'cube' || u.kind === 'cbrt' || u.kind === 'square' ? FKT_CARD.wurzel : FKT_CARD.aufloesen)

// Was der Schritt rückgängig macht, in Worten (für Erklärung und Tipp)
function moveText(u: Unit, inner: Expr): string {
  switch (u.kind) {
    case 'lin': {
      const parts: string[] = []
      if (!scIsZero(u.b)) parts.push(scLead(u.b) > 0 ? `ziehe $${toLatex(scExpr(u.b))}$ ab` : `addiere $${toLatex(scExpr(scNeg(u.b)))}$`)
      // Faktor mit Parameter: teilen (M13 Schritt 5a-2b)
      if (isPar(u.a)) {
        parts.push(`teile durch $${toLatex(scExpr(u.a))}$`)
        return parts.join(' und ')
      }
      const inv = ratDiv(ONE, u.a)
      if (isOne(u.a)) {
        // kein Faktor
      } else if (isOne(ratNeg(u.a))) parts.push('nimm mal $-1$ (alle Vorzeichen wechseln)')
      else if (inv.d === 1n) parts.push(`nimm mal $${toLatex(num(inv))}$`)
      else parts.push(`teile durch $${toLatex(num(u.a))}$`)
      return parts.join(' und ')
    }
    case 'recip':
      return `nimm mit dem Nenner mal und teile durch die andere Seite (aus $\\frac{c}{u} = w$ wird $u = \\frac{c}{w}$)`
    case 'exp':
      return `logarithmiere beide Seiten ($\\ln\\left(e^{u}\\right) = u$)`
    case 'ln':
      return `nimm $e$ hoch beide Seiten ($e^{\\ln u} = u$)`
    case 'sqrt':
      return `quadriere beide Seiten (die Seite mit $y$ als Ganzes)`
    case 'cube':
      return `ziehe auf beiden Seiten die dritte Wurzel`
    case 'cbrt':
      return `nimm beide Seiten hoch 3`
    case 'square':
      return `ziehe die Wurzel; wegen $${toLatex(inner)} ${u.branch > 0 ? '\\ge' : '\\le'} 0$ gilt nur ${u.branch > 0 ? 'das Plus' : 'das Minus'}`
    case 'mob':
      return ''
  }
}

// Ein Auflöse-Schritt fasst die Bausteine from (außen) bis to (innen) zusammen
type Segment = { readonly from: number; readonly to: number }

function solveSteps(rng: Rng, units: readonly Unit[], displays: readonly Expr[], checkYs: readonly number[], first: boolean, established0: readonly string[]): StepParts {
  const n = units.length
  // richtige rechte Seiten: Fs[k] ist die rechte Seite der Gleichung D[k] = Fs[k]
  const Fs: Frac[] = new Array(n + 1)
  Fs[n] = FRAC_Y
  for (let k = n - 1; k >= 0; k--) Fs[k] = invertUnit(units[k], Fs[k + 1])
  // Segmente: ein Baustein je Schritt; mob hat drei eigene Schritte. lin(1, b) und Schritte mit weniger als zwei
  // typischen Fehlern gehen im nächsten (inneren) auf, der innerste im vorigen
  const raw: Segment[] = []
  for (let k = n - 1; k >= 0; k--) raw.push({ from: k, to: k })
  const wrongCount = (seg: Segment) => {
    let c = 0
    for (let k = seg.from; k >= seg.to; k--) c += unitWrongs(units, k, Fs[k + 1]).filter((w) => w.level >= seg.to && (w.f || w.level === seg.to)).length
    return c
  }
  const lonely = (seg: Segment) => {
    const u = units[seg.to]
    if (u.kind === 'mob') return false
    return wrongCount(seg) < 2 || (seg.from === seg.to && u.kind === 'lin' && scIsOne(u.a))
  }
  const segs: Segment[] = []
  for (const seg of raw) {
    const last = segs.at(-1)
    if (last && lonely(last) && units[seg.from].kind !== 'mob' && units[last.to].kind !== 'mob') segs[segs.length - 1] = { from: last.from, to: seg.to }
    else segs.push(seg)
  }
  // der innerste allein: in den vorigen
  if (segs.length >= 2 && lonely(segs.at(-1)!) && units[segs.at(-2)!.to].kind !== 'mob' && units[segs.at(-1)!.from].kind !== 'mob') {
    const lastSeg = segs.pop()!
    segs[segs.length - 1] = { from: segs[segs.length - 1].from, to: lastSeg.to }
  }

  const steps: GuidedStep[] = []
  const wrongInverses: { expr: Expr; rule: string }[] = []
  // falsche rechte Seite für D[level] → falsche Umkehrfunktion (weiter nach innen auflösen)
  const finish = (f: Frac, level: number) => inYasX(fracExpr(units.slice(0, level).reduceRight((acc, u) => invertUnit(u, acc), f)))
  const finalValue = (y: number) => fracValue(Fs[0], y)
  let established: string[] = [...established0]
  let firstStep = first
  for (const seg of segs) {
    const u = units[seg.from]
    if (u.kind === 'mob') {
      steps.push(...mobSteps(rng, u, displays[seg.from], Fs[seg.from + 1], Fs[seg.from], firstStep ? established : [], wrongInverses, (f) => finish(f, seg.from)))
      established = []
      firstStep = false
      continue
    }
    const lhs = displays[seg.to]
    const correct = Fs[seg.to]
    const wrongs: { content: string; rule: string }[] = []
    for (let k = seg.from; k >= seg.to; k--) {
      for (const w of unitWrongs(units, k, Fs[k + 1])) {
        if (w.level < seg.to) continue
        if (!w.f) {
          if (w.level === seg.to && w.latex) wrongs.push({ content: math(eqLatex(lhs, w.latex)), rule: w.rule })
          continue
        }
        // weiter auflösen bis D[seg.to]
        const f = units.slice(seg.to, w.level).reduceRight((acc, uu) => invertUnit(uu, acc), w.f)
        const display = w.level === seg.to && k === seg.to && w.display ? w.display : fracExpr(f)
        // nie gleichwertig zur richtigen Seite
        if (!differs((y) => fracValue(f, y), (y) => fracValue(correct, y), checkYs)) continue
        wrongs.push({ content: math(eqLatex(lhs, display)), rule: w.rule })
        const fin = finish(f, seg.to)
        if (differs((y) => valueOf(fin, y), finalValue, checkYs)) wrongInverses.push({ expr: fin, rule: w.rule })
      }
    }
    const ordered = distinctFirst(wrongs.filter((w) => !hasNestedFrac(w.content)))
    const moves = []
    for (let k = seg.from; k >= seg.to; k--) moves.push(moveText(units[k], displays[k]))
    const what = toLatex(lhs)
    const resultLine = eqLatex(lhs, fracExpr(correct))
    const target = seg.to === 0 ? 'Löse nach $x$ auf.' : `Stelle $${what}$ allein.`
    const ys = segs.indexOf(seg)
    steps.push(
      choiceStep(rng, {
        id: `aufloesen-${ys + 1}`,
        title: segs.length > 1 ? `Auflösen (${ys + 1} von ${segs.length})` : 'Auflösen',
        question: `${firstStep ? `Setze $y = f(x)$ und löse nach $x$ auf.${seg.to === 0 ? '' : ` ${target}`}` : target} Was kommt heraus?`,
        correct: math(resultLine),
        wrongs: ordered,
        hint: `Mache die äußerste Rechnung zuerst rückgängig: ${capital(moves.filter(Boolean).join(', dann '))}.`,
        explanation: {
          detailed: `Von außen nach innen: ${capital(moves.filter(Boolean).join(', dann '))}. Es folgt $${resultLine}$.`,
          short: `$${resultLine}$`,
        },
        established: [...established, resultLine],
        cards: [...new Set(Array.from({ length: seg.from - seg.to + 1 }, (_, i) => cardOfUnit(units[seg.from - i])))],
      }),
    )
    established = []
    firstStep = false
  }
  return { steps, wrongInverses }
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
// verschiedene typische Fehler zuerst, dann dieselben an anderer Stelle
function distinctFirst<T extends { readonly rule: string }>(ws: readonly T[]): T[] {
  const firsts = ws.filter((w, i) => ws.findIndex((v) => v.rule === w.rule) === i)
  return [...firsts, ...ws.filter((w) => !firsts.includes(w))]
}
// Bruch direkt in einem Bruch (\\frac{\\frac{y - 1}{2}}{e}): schwer zu lesen, als falsche Antwort weglassen
export const hasNestedFrac = (latex: string): boolean => /\\frac\{-?\\frac|\}\{-?\\frac/.test(latex)
// Wert eines Terms in x
const valueOf = (e: Expr, x: number) => evaluate(e, { x, ...paramEnv() })

// Bruch (a·u + b)/(c·u + d) = F nach u auflösen: mit dem Nenner malnehmen, sortieren und ausklammern, teilen
function mobSteps(rng: Rng, u: Extract<Unit, { kind: 'mob' }>, I: Expr, F: Frac, result: Frac, established0: readonly string[], wrongInverses: { expr: Expr; rule: string }[], finish: (f: Frac) => Expr): GuidedStep[] {
  const { a, b, c, d } = u
  if (!isAtomOnly(F)) throw new Error('Bruch-Baustein nur mit einfacher rechter Seite')
  const t = F.t
  const numE = withConst(scaled(a, I), b)
  const denE = withConst(scaled(c, I), d)
  // 1. mit dem Nenner malnehmen (ein Nenner aus einem Glied ohne Klammer: 2e^{y}x)
  const times = (e: Expr, k: Rational, m: Rational) => (isZero(m) ? scaled(k, mul(t, I)) : mul(t, e))
  const multLine = `${toLatex(times(denE, c, d))} = ${toLatex(numE)}`
  const multWrongs = [
    ...(isZero(d) ? [] : [{ content: math(`${toLatex(withConst(scaled(c, mul(t, I)), d))} = ${toLatex(numE)}`), rule: 'fkt-mult-part' }]),
    { content: math(`${toLatex(times(numE, a, b))} = ${toLatex(denE)}`), rule: 'fkt-recip-flip' },
    { content: math(`${toLatex(div(t, denE))} = ${toLatex(numE)}`), rule: 'fkt-den-divided' },
  ]
  // falsche Ergebnisse dazu (für den freien Modus): nur c·u mit t malgenommen, Zähler und Nenner vertauscht
  if (!isZero(d)) wrongInverses.push({ expr: finish({ p: ZERO, q: ratSub(b, d), r: c, s: ratNeg(a), t }), rule: 'fkt-mult-part' })
  wrongInverses.push({ expr: finish(fracMob(F, c, d, a, b)), rule: 'fkt-recip-flip' })
  // 2. alles mit u nach links, ausklammern: u(c·t − a) = b − d·t
  let left = affineOf(F, c, ratNeg(a))
  let right = affineOf(F, ratNeg(d), b)
  if (minusLead(left) && minusLead(right)) {
    left = negFrac(left)
    right = negFrac(right)
  }
  const factorLine = `${toLatex(mul(I, fracExpr(left)))} = ${toLatex(fracExpr(right))}`
  // typische Fehler: Vorzeichen beim Herüberbringen von a·u bzw. d·t nicht gewechselt, Klammer beim Ausklammern vergessen
  const sortWrongs = [
    { content: math(`${toLatex(mul(I, fracExpr({ ...left, q: scNeg(left.q) })))} = ${toLatex(fracExpr(right))}`), rule: 'fkt-move-sign' },
    { content: math(`${toLatex(mul(I, fracExpr(left)))} = ${toLatex(fracExpr({ ...right, p: scNeg(right.p) }))}`), rule: 'fkt-move-sign' },
    { content: math(`${toLatex(withConst(mul(I, fracExpr({ ...left, q: ZERO })), left.q))} = ${toLatex(fracExpr(right))}`), rule: 'fkt-factor-bracket' },
  ].filter((w) => w.content !== math(factorLine))
  // 3. teilen
  const resLine = eqLatex(I, fracExpr(result))
  const quotient = { p: right.p, q: right.q, r: ZERO, s: ONE, t: F.t }
  const divisor = { p: left.p, q: left.q, r: ZERO, s: ONE, t: F.t }
  const divWrongs = [
    { content: math(eqLatex(I, fracExpr({ p: left.p, q: left.q, r: right.p, s: right.q, t: F.t }))), rule: 'fkt-recip-flip' },
    { content: math(eqLatex(I, mul(fracExpr(quotient), fracExpr(divisor)))), rule: 'fkt-mult-div' },
  ]
  wrongInverses.push({ expr: finish({ p: left.p, q: left.q, r: right.p, s: right.q, t: F.t }), rule: 'fkt-recip-flip' })
  const cond = `${toLatex(fracExpr(divisor))} \\ne 0`
  const card = [FKT_CARD.aufloesen]
  return [
    choiceStep(rng, {
      id: 'bruch-mal',
      title: 'Nenner beseitigen',
      question: `${established0.length > 0 ? 'Setze $y = f(x)$ und löse nach $x$ auf. ' : ''}Nimm beide Seiten mit dem Nenner mal. Was kommt heraus?`,
      correct: math(multLine),
      wrongs: multWrongs,
      hint: 'Setze den Nenner in Klammern und nimm die ganze andere Seite damit mal.',
      explanation: { detailed: `Mit dem ganzen Nenner $${toLatex(denE)}$ malnehmen (in Klammern): $${multLine}$.`, short: `$${multLine}$` },
      established: [...established0, multLine],
      cards: card,
    }),
    choiceStep(rng, {
      id: 'bruch-ausklammern',
      title: 'Sortieren und ausklammern',
      question: `Multipliziere aus, bringe alle Summanden mit $${toLatex(I)}$ auf die linke Seite und klammere $${toLatex(I)}$ aus. Was steht dann da?`,
      correct: math(factorLine),
      wrongs: sortWrongs,
      hint: `Ausmultiplizieren, dann jeden Summanden mit Gegenrechnung herüberbringen und $${toLatex(I)}$ ausklammern.`,
      explanation: { detailed: `Ausmultiplizieren, die Summanden mit $${toLatex(I)}$ nach links, die übrigen nach rechts (Vorzeichen wechseln), dann $${toLatex(I)}$ ausklammern: $${factorLine}$.`, short: `$${factorLine}$` },
      established: [factorLine],
      cards: card,
    }),
    choiceStep(rng, {
      id: 'bruch-teilen',
      title: 'Teilen',
      question: `Teile durch die Klammer. Was ist $${toLatex(I)}$?`,
      correct: math(resLine),
      wrongs: divWrongs,
      hint: `Teile beide Seiten durch die Klammer; das geht nur für $${cond}$.`,
      explanation: { detailed: `Teilen durch die Klammer (dafür muss $${cond}$ sein): $${resLine}$.`, short: `$${resLine}$` },
      established: [resLine],
      cards: card,
    }),
  ]
}
const affineOf = (F: Frac, m: Sc, n: Sc): Frac => ({ p: scMul(m, F.p), q: scAdd(scMul(m, F.q), n), r: ZERO, s: ONE, t: F.t })
const negFrac = (f: Frac): Frac => ({ ...f, p: scNeg(f.p), q: scNeg(f.q) })
const minusLead = (f: Frac) => (scIsZero(f.p) ? scLead(f.q) < 0 : scLead(f.p) < 0 && scLead(f.q) <= 0)

// ---------------------------------------------------------------- Bereiche: falsche Antworten

export type SetWrong = { readonly set: IntervalSet; readonly rule: string }

// auch für die Klausuraufgabe „Umkehrfunktion“ (mathExam/inverseFunction.ts): Werte der Antworten für Folgefehler
export function rangeWrongs(W: IntervalSet, D: IntervalSet): SetWrong[] {
  const out: SetWrong[] = []
  // Grenzwert am Rand als Wert genommen: offene endliche Grenzen (außer Lücken zwischen zwei Teilen) geschlossen
  const hole = (p: Interval['lo']) => W.some((i, k) => k > 0 && ptEq(W[k - 1].hi, p) && ptEq(i.lo, p))
  const closed = W.map((i) => ({ ...i, loIn: i.loIn || (i.lo.kind !== 'inf' && !hole(i.lo)), hiIn: i.hiIn || (i.hi.kind !== 'inf' && !hole(i.hi)) }))
  if (!sameSet(closed, W)) out.push({ set: closed, rule: 'fkt-range-closed' })
  // ausgeschlossenen Wert übersehen: nur einzelne fehlende Stellen (Lücken zwischen zwei Teilen) gefüllt
  const pointHoles = W.some((i, k) => k > 0 && ptEq(W[k - 1].hi, i.lo))
  if (pointHoles) {
    const merged: Interval[] = []
    for (const i of W) {
      const last = merged.at(-1)
      if (last && ptEq(last.hi, i.lo)) merged[merged.length - 1] = { ...last, hi: i.hi, hiIn: i.hiIn }
      else merged.push(i)
    }
    out.push({ set: merged, rule: 'fkt-range-gap' })
  }
  // nur die Werte eines Teils
  if (W.length > 1) out.push({ set: [W.at(-1)!], rule: 'fkt-range-piece' })
  // nur eine Grenze
  if (W.length === 1 && W[0].lo.kind !== 'inf' && W[0].hi.kind !== 'inf') out.push({ set: [interval(W[0].lo, W[0].loIn, PLUS_INF, false)], rule: 'fkt-range-half' })
  // falsche Seite
  if (W.length === 1 && (W[0].lo.kind === 'inf') !== (W[0].hi.kind === 'inf')) {
    const i = W[0]
    out.push({ set: [i.lo.kind === 'inf' ? interval(i.hi, i.hiIn, PLUS_INF, false) : interval(MINUS_INF, false, i.lo, i.loIn)], rule: 'fkt-range-side' })
  }
  if (!sameSet(D, W)) out.push({ set: D, rule: 'fkt-range-domain' })
  return out.filter((w) => !sameSet(w.set, W))
}

// negExp: e^{−x} innen (die Lücke liegt bei −ln c; ohne ln gelöst: −x = c)
export function domainWrongs(a: Analysis, expBeforeRecip = false, negExp = false): SetWrong[] {
  const D = a.domain
  const out: SetWrong[] = []
  const toggle = (cause: 'ln' | 'sqrt', rule: string) => {
    let changed = false
    const set = a.pieces.map((p) => {
      let { x } = p
      if (p.loCause === cause) {
        x = { ...x, loIn: !x.loIn }
        changed = true
      }
      if (p.hiCause === cause) {
        x = { ...x, hiIn: !x.hiIn }
        changed = true
      }
      return x
    })
    if (changed) out.push({ set: normalizeSet(set), rule })
  }
  toggle('ln', 'fkt-dom-ln-closed')
  toggle('sqrt', 'fkt-dom-root-open')
  // Nennerbedingung vergessen: einzelne ausgeschlossene Stellen (zwischen zwei Teilen) gefüllt
  const recipPoints = a.pieces.flatMap((p) => [...(p.loCause === 'recip' ? [p.x.lo] : []), ...(p.hiCause === 'recip' ? [p.x.hi] : [])]).filter((p, i, all) => all.findIndex((q) => ptEq(p, q)) === i)
  if (D.some((i, k) => k > 0 && ptEq(D[k - 1].hi, i.lo))) {
    const merged: Interval[] = []
    for (const i of D) {
      const last = merged.at(-1)
      if (last && ptEq(last.hi, i.lo)) merged[merged.length - 1] = { ...last, hi: i.hi, hiIn: i.hiIn }
      else merged.push(i)
    }
    out.push({ set: merged, rule: 'fkt-dom-gap' })
  }
  // ausgeschlossene Stelle mit falschem Vorzeichen bzw. e^x = c ohne ln gelöst
  const holes = D.flatMap((i, k) => (k > 0 && ptEq(D[k - 1].hi, i.lo) ? [k] : []))
  const withHole = (k: number, p: Pt): Interval[] | null => {
    const v = ptNum(p)
    // neue Stelle muss im selben Stück wie die alte liegen, damit nur die Lücke wandert
    const lo = ptNum(D[k - 1].lo)
    const hi = ptNum(D[k].hi)
    if (!(v > lo && v < hi)) return null
    return [...D.slice(0, k - 1), interval(D[k - 1].lo, D[k - 1].loIn, p, false), interval(p, false, D[k].hi, D[k].hiIn), ...D.slice(k + 1)]
  }
  for (const k of holes) {
    const p = D[k].lo
    if (p.kind === 'rat' && !isZero(p.r)) {
      const w = withHole(k, ptRat(ratNeg(p.r)))
      if (w) out.push({ set: w, rule: 'fkt-dom-zero-sign' })
    }
    // mit Parameter (M13 Schritt 5a-2b): 1 − a statt a − 1, −ln a statt ln a
    if (p.kind === 'par') {
      const w = withHole(k, ptSc(scNeg(p.v)))
      if (w) out.push({ set: w, rule: 'fkt-dom-zero-sign' })
    }
    if (p.kind === 'lnpar') {
      const inv = tryPar(() => scDiv(ONE, p.v))
      const w = inv && isPar(inv) ? withHole(k, { kind: 'lnpar', v: inv }) : null
      if (w) out.push({ set: w, rule: 'fkt-dom-zero-sign' })
    }
    // ln c statt −ln c (bzw. umgekehrt)
    if (p.kind === 'ln') {
      const w = withHole(k, { kind: 'ln', r: ratDiv(ONE, p.r) })
      if (w) out.push({ set: w, rule: 'fkt-dom-zero-sign' })
    }
    // e^{x} = a ohne ln: x = a (bei e^{−x}: x = −a)
    if (p.kind === 'lnpar') {
      const c = negExp ? tryPar(() => scNeg(scDiv(ONE, p.v))) : p.v
      const w = c ? withHole(k, ptSc(c)) : null
      if (w) out.push({ set: w, rule: 'fkt-dom-exp-solve' })
    }
    if (p.kind === 'ln' || (p.kind === 'rat' && isZero(p.r) && expBeforeRecip)) {
      // e^{x} = c ohne ln: x = c; bei e^{−x} = c: x = −c (die Lücke liegt bei ln(1/c))
      const c = p.kind === 'ln' ? (negExp ? ratNeg(ratDiv(ONE, p.r)) : p.r) : negExp ? ratNeg(ONE) : ONE
      const w = withHole(k, ptRat(c))
      if (w) out.push({ set: w, rule: 'fkt-dom-exp-solve' })
    }
  }
  // eine Seite: falsch herum
  if (D.length === 1 && (D[0].lo.kind === 'inf') !== (D[0].hi.kind === 'inf')) {
    const i = D[0]
    out.push({ set: [i.lo.kind === 'inf' ? interval(i.hi, i.hiIn, PLUS_INF, false) : interval(MINUS_INF, false, i.lo, i.loIn)], rule: 'fkt-dom-side' })
  }
  // Bedingung von ln oder Wurzel vergessen: nur die Nennerbedingungen bleiben (ℝ ohne die Polstellen)
  if (a.pieces.some((p) => p.loCause === 'ln' || p.loCause === 'sqrt' || p.hiCause === 'ln' || p.hiCause === 'sqrt')) {
    const holes = [...recipPoints].sort((p, q) => ptNum(p) - ptNum(q))
    const set: Interval[] = []
    let lo = MINUS_INF as Interval['lo']
    for (const h of holes) {
      set.push(interval(lo, false, h, false))
      lo = h
    }
    set.push(interval(lo, false, PLUS_INF, false))
    out.push({ set, rule: 'fkt-dom-forgot' })
  }
  return out.filter((w) => !sameSet(w.set, D))
}

// ---------------------------------------------------------------- Aufgabe bauen

// Antwort „Definitions- und Wertebereich der Umkehrfunktion“ (auch in der Klausuraufgabe mit eigenen Werten, Folgefehler)
export const inverseRangesContent = (dInv: IntervalSet, wInv: IntervalSet, askD = true, askW = true): string =>
  [askD ? math(`D_{f^{-1}} = ${setLatex(dInv)}`) : '', askW ? math(`W_{f^{-1}} = ${setLatex(wInv)}`) : ''].filter(Boolean).join(', ')

function stageInstruction(level: Level, given: boolean): string {
  if (level <= 2) return 'Bestimme die Umkehrfunktion $f^{-1}$.'
  if (level === 3) return 'Bestimme die Wertemenge von $f$ und die Umkehrfunktion $f^{-1}$ mit Definitions- und Wertebereich.'
  if (level === 5) return 'Bestimme den Definitionsbereich, die Umkehrfunktion und über sie die Wertemenge von $f$, dazu Definitions- und Wertebereich von $f^{-1}$.'
  return given ? 'Zeige, dass $f$ umkehrbar ist, und bestimme die Umkehrfunktion mit Definitions- und Wertebereich.' : 'Untersuche $f$ (Definitionsbereich, Monotonie, Wertemenge) und bestimme die Umkehrfunktion mit Definitions- und Wertebereich.'
}

const set = setLatex

// Natürlicher Definitionsbereich der Formel ganz ℝ? Feines Raster, dazu genau an den Grenzen von W_f und dicht daneben: Dort
// fehlt die Formel oft nur an einer Stelle (e^{c/(x − d)} − a bei x = d) oder auf einem kurzen Stück (Befund der unabhängigen
// Prüfung in M13 Schritt 5a-2b; vorher hieß „D = ℝ“ dann fälschlich „aus der Formel bestimmt“)
function formulaEverywhere(e: Expr, W: IntervalSet): boolean {
  for (let k = -1200; k <= 1200; k++) if (!Number.isFinite(valueOf(e, k * 0.0125 + 0.0011))) return false
  for (const i of W) {
    for (const p of [i.lo, i.hi]) {
      if (p.kind === 'inf') continue
      const b = ptNum(p)
      for (const d of [0, 1e-9, -1e-9, 1e-4, -1e-4, 0.01, -0.01]) if (!Number.isFinite(valueOf(e, b + d))) return false
    }
  }
  return true
}

// Gemeinsame Vorbereitung für die Umkehrfunktion und die Wertemenge (M13 Schritt 5a-3): Bausteine, Untersuchung, Formeln,
// Gegenprobe; null, wenn die Funktion nicht passt
type Prepared = {
  readonly units: readonly Unit[]
  readonly given?: Interval
  readonly givenLatex?: string
  readonly a: Analysis
  readonly displays: readonly Expr[]
  readonly fExpr: Expr
  readonly fLatex: string
  readonly inverseY: Frac
  readonly inverseX: Expr
  readonly invLatex: string
  readonly paramName: ParamName | null
}

function prepareChain(rng: Rng, family: InverseFamily): Prepared | null {
  const built = BUILDERS[family](rng)
  // Bausteine ohne Wirkung (mal 1 plus 0) fallen weg
  const units = built.units.filter((u) => !(u.kind === 'lin' && scIsOne(u.a) && scIsZero(u.b)))
  const { given } = built
  const a = analyze(units, given)
  if (!a || !a.injective) return null
  // nur einfache Grenzen
  for (const s of [a.domain, a.range]) for (const i of s) for (const p of [i.lo, i.hi]) if (p.kind === 'exp' && Math.abs(ratToNumber(p.r)) > 4) return null
  for (const s of [a.domain, a.range]) for (const i of s) for (const p of [i.lo, i.hi]) if (p.kind === 'rat' && (Math.abs(ratToNumber(p.r)) > 40 || p.r.d > 12n)) return null
  if (!lowestTerms(units)) return null
  const n = units.length
  const displays = Array.from({ length: n + 1 }, (_, k) => chainExpr(units.slice(0, k)))
  const fExpr = displays[n]
  const fLatex = toLatex(fExpr)
  if (fLatex.length > 70) return null
  const inverseY = units.reduceRight((acc, u) => invertUnit(u, acc), FRAC_Y)
  const inverseX = inYasX(fracExpr(inverseY))
  const invLatex = toLatex(inverseX)
  if (invLatex.length > 80) return null
  // mit Parameter: für viele feste Werte genau dasselbe wie die Rechnung ohne Parameter (M13 Schritt 5a-2b)
  const paramName = paramOfUnits(units)
  if (paramName && !paramConsistent(units, given, a, inverseX)) return null
  // Gegenprobe: f^{-1}(f(x)) = x im Definitionsbereich, f(f^{-1}(y)) = y in der Wertemenge
  const xs = samplesIn(a.domain, 5)
  const ys = samplesIn(a.range, 5)
  for (const x of xs) {
    const y = chainValue(units, x)
    if (!Number.isFinite(y) || Math.abs(y) > 1e5) return null
    const back = valueOf(inverseX, y)
    if (!(Math.abs(back - x) <= 1e-6 * Math.max(1, Math.abs(x)))) return null
  }
  for (const y of ys) {
    const x = valueOf(inverseX, y)
    const fx = chainValue(units, x)
    if (!(Math.abs(fx - y) <= 1e-6 * Math.max(1, Math.abs(y)))) return null
  }
  return { units, ...(given ? { given } : {}), ...(built.givenLatex ? { givenLatex: built.givenLatex } : {}), a, displays, fExpr, fLatex, inverseY, inverseX, invLatex, paramName }
}

// Definitionsbereich einer Verkettung als Frage (Umkehrfunktion Stufe 4 und 5, Wertemenge in jeder Stufe)
function domainStep(rng: Rng, units: readonly Unit[], displays: readonly Expr[], a: Analysis): GuidedStep {
  const D = a.domain
  const wrongs = distinctFirst(domainWrongs(a, expInDenominator(units), negExponent(units)).map((w) => ({ content: math(`D_f = ${set(w.set)}`), rule: w.rule })))
  const conds = domainConditions(units, displays)
  return choiceStep(rng, {
    id: 'definition',
    title: 'Definitionsbereich',
    question: 'Bestimme den Definitionsbereich $D_f$.',
    correct: math(`D_f = ${set(D)}`),
    wrongs,
    hint: 'Schreibe die Bedingungen auf: Argument eines Logarithmus $> 0$, unter einer Wurzel $\\ge 0$, Nenner $\\ne 0$.',
    explanation: { detailed: `Bedingungen: ${conds}. Zusammen: $D_f = ${set(D)}$.`, short: `$D_f = ${set(D)}$` },
    established: [`D_f = ${set(D)}`],
    cards: [FKT_CARD.definition],
  })
}

export function buildInverse(rng: Rng, level: Level, family: InverseFamily): Omit<InverseTask, 'ref'> | null {
  const pre = prepareChain(rng, family)
  if (!pre) return null
  const { units, given, a, displays, fExpr, fLatex, inverseY, inverseX, invLatex, paramName } = pre
  const D = a.domain
  const W = a.range
  const steps: GuidedStep[] = []
  const fLine = pre.givenLatex ? `f(x) = ${fLatex},\\quad ${pre.givenLatex}` : `f(x) = ${fLatex}`
  const withDomain = level >= 4 && !given && !isAll(D)
  const withMono = level === 4
  const rangeFirst = level === 3 || level === 4
  const rangeAfter = level === 5
  let established: string[] = []

  // Definitionsbereich (Stufe 4 und 5)
  if (withDomain) steps.push(domainStep(rng, units, displays, a))
  // Monotonie (Stufe 4)
  if (withMono) steps.push(monotonyStep(rng, units, a))
  // Wertemenge vor dem Auflösen (Stufe 3 und 4)
  if (rangeFirst && !isAll(W)) steps.push(rangeStep(rng, units, a, null))

  // Auflösen
  const checkYs = samplesIn(W, 4)
  const solve = solveSteps(rng, units, displays, checkYs, true, established.length > 0 ? established : [`y = ${fLatex}`])
  steps.push(...solve.steps)
  established = []
  // Wertemenge über die Umkehrfunktion (Stufe 5)
  if (rangeAfter && !isAll(W)) steps.push(rangeStep(rng, units, a, inverseY))

  // x und y vertauschen
  const outerFrac = outerMobius(units, displays)
  const swapWrongs: { content: string; rule: string }[] = []
  const notSwapped = fracExpr(inverseY)
  swapWrongs.push({ content: math(`f^{-1}(x) = ${toLatex(notSwapped)}`), rule: 'fkt-not-swapped' })
  // nur falsche Umkehrfunktionen, die sich wirklich von der richtigen unterscheiden
  const wrongInverses = solve.wrongInverses.filter((w) => differs((x) => valueOf(w.expr, x), (x) => valueOf(inverseX, x), checkYs))
  if (outerFrac) {
    const rec = fracExpr(fracRecip(outerFrac, ONE))
    if (differs((x) => valueOf(rec, x), (x) => valueOf(inverseX, x), checkYs)) {
      swapWrongs.push({ content: math(`f^{-1}(x) = ${toLatex(rec)}`), rule: 'fkt-recip-inverse' })
      wrongInverses.push({ expr: rec, rule: 'fkt-recip-inverse' })
    }
    const mirrored = fracExpr(fracLin(outerFrac, R(-1), ZERO))
    if (differs((x) => valueOf(mirrored, x), (x) => valueOf(inverseX, x), checkYs)) {
      swapWrongs.push({ content: math(`f^{-1}(x) = ${toLatex(mirrored)}`), rule: 'fkt-mirror-x' })
      wrongInverses.push({ expr: mirrored, rule: 'fkt-mirror-x' })
    }
  }
  const resultLatex = `f^{-1}(x) = ${invLatex}`
  steps.push(
    choiceStep(rng, {
      id: 'tauschen',
      title: 'Umkehrfunktion',
      question: 'Vertausche $x$ und $y$. Wie heißt die Umkehrfunktion?',
      correct: math(resultLatex),
      wrongs: swapWrongs,
      hint: 'Nach dem Auflösen steht $x$ als Funktion von $y$ da. Schreibe es mit $x$ als Variable.',
      explanation: {
        detailed: `Aufgelöst steht $x = ${toLatex(notSwapped)}$ da. Für die Umkehrfunktion vertauschst du $x$ und $y$: $${resultLatex}$. Ihr Graph ist der Graph von $f$, gespiegelt an der Winkelhalbierenden $y = x$.`,
        short: `$${resultLatex}$`,
      },
      established: [resultLatex],
      cards: [FKT_CARD.umkehr],
    }),
  )

  // Definitions- und Wertebereich der Umkehrfunktion (wenn nicht beide ℝ); bis Stufe 2 nur der Teil, der nicht ℝ ist
  const withInvRanges = !isAll(W) || !isAll(D)
  if (withInvRanges) {
    const both = level >= 3
    const askD = both || !isAll(W)
    const askW = both || !askD
    const pair = (dInv: IntervalSet, wInv: IntervalSet) => inverseRangesContent(dInv, wInv, askD, askW)
    const wrongs: { content: string; rule: string }[] = []
    if (!sameSet(D, W)) wrongs.push({ content: pair(D, W), rule: 'fkt-swap-domains' })
    if (askD && !isAll(W) && formulaEverywhere(inverseX, W)) wrongs.push({ content: pair([interval(MINUS_INF, false, PLUS_INF, false)], D), rule: 'fkt-domain-formula' })
    if (askD) for (const w of rangeWrongs(W, D)) if (w.rule !== 'fkt-range-domain') wrongs.push({ content: pair(w.set, D), rule: w.rule })
    if (askW && !given) for (const w of domainWrongs(a, expInDenominator(units), negExponent(units))) wrongs.push({ content: pair(W, w.set), rule: w.rule })
    const lineD = `D_{f^{-1}} = W_f = ${set(W)}`
    const lineW = `W_{f^{-1}} = D_f = ${set(D)}`
    const line = [askD ? lineD : '', askW ? lineW : ''].filter(Boolean).join(',\\quad ')
    const rangeShown = steps.some((st) => st.id === 'wertemenge')
    const domainShown = steps.some((st) => st.id === 'definition')
    const whatD = askD && !rangeShown ? `Die Werte von $f$: ${rangeReason(a)} Also ist $W_f = ${set(W)}$. ` : ''
    const whatW = askW && !domainShown ? (given ? `Der Definitionsbereich von $f$ ist vorgegeben: $D_f = ${set(D)}$. ` : `Der Definitionsbereich von $f$: Bedingungen ${domainConditions(units, displays)}, also $D_f = ${set(D)}$. `) : ''
    steps.push(
      choiceStep(rng, {
        id: 'bereiche',
        title: 'Definitions- und Wertebereich',
        question: both ? 'Gib Definitions- und Wertebereich der Umkehrfunktion an.' : askD ? 'Gib den Definitionsbereich der Umkehrfunktion an.' : 'Gib den Wertebereich der Umkehrfunktion an.',
        correct: pair(W, D),
        wrongs: distinctFirst(wrongs),
        hint: 'Die Umkehrfunktion vertauscht die Rollen von $x$ und $y$.',
        explanation: {
          detailed: `${whatD}${whatW}Definitions- und Wertebereich tauschen die Rollen: $${line}$.`,
          short: `$${line}$`,
        },
        established: [line],
        cards: [FKT_CARD.umkehr],
      }),
    )
  }

  // mit Parameter: zu jedem Schritt die Karte „Funktionen mit Parameter“
  if (paramName) for (const [i, st] of steps.entries()) steps[i] = { ...st, cards: [...st.cards, FKT_CARD.parameter] }
  const cards = [...new Set(steps.flatMap((s) => s.cards))]
  const signs = (fLatex.match(/-/g) ?? []).length
  const resultNote = withInvRanges ? `$D_{f^{-1}} = ${set(W)}$${isAll(D) ? '' : `, $W_{f^{-1}} = ${set(D)}$`}` : undefined
  return {
    family,
    instruction: stageInstruction(level, !!given),
    ...(pre.givenLatex ? { note: `Definitionsbereich: $${pre.givenLatex}$.` } : {}),
    steps,
    cards,
    functionLatex: fLine,
    expr: fExpr,
    answerLabel: 'f^{-1}(x)',
    ruleHint: {
      short: 'Setze $y = f(x)$, löse von außen nach innen nach $x$ auf und vertausche dann $x$ und $y$.',
      detailed: 'Setze $y = f(x)$. Mache die Rechnungen von außen nach innen rückgängig (Gegenrechnung: minus statt plus, teilen statt mal, $\\ln$ statt $e^{\\ldots}$, Quadrat statt Wurzel), bis $x$ allein steht. Vertausche dann $x$ und $y$.',
    },
    result: inverseX,
    resultLatex,
    ...(resultNote ? { resultNote } : {}),
    ...(paramName ? {} : { resultMirror: { f: fExpr, inverse: inverseX, domain: D, range: W, pieces: a.pieces, features: chainFeatures(units, D) } }),
    units,
    ...(given ? { given } : {}),
    analysis: a,
    wrongInverses,
    ...(paramName ? { param: paramName } : {}),
    form: `${level}:${family}:${signs}:${formOfLatex(fLatex.replace(/-/g, 'M').replace(/\+/g, 'P'))}`,
  }
}

// Kein Bruch, der sich kürzen lässt: c/(kx + m) mit gemeinsamem Teiler, (ax + b)/(cx + d) mit gemeinsamem Teiler aller Zahlen
function lowestTerms(units: readonly Unit[]): boolean {
  const ints = (rs: readonly Rational[]) => rs.every((v) => v.d === 1n)
  const g = (rs: readonly Rational[]) => rs.reduce((acc, v) => gcdNum(acc, Math.abs(Number(v.n))), 0)
  for (let k = 0; k < units.length; k++) {
    const u = units[k]
    const before = units[k - 1]
    if (u.kind === 'recip' && before?.kind === 'lin') {
      // mit Parameter nur die Zahlen ohne ihn: a/(2 + 4e^{x}) nicht, a/(1 + 2e^{x}) schon
      const rs = [u.c, before.a, before.b].filter(isRat)
      if (rs.length === 3 ? ints(rs) && g(rs) > 1 : rs.length === 2 && ints(rs) && g(rs) > 1) return false
    }
    if (u.kind === 'mob' && ints([u.a, u.b, u.c, u.d]) && g([u.a, u.b, u.c, u.d]) > 1) return false
  }
  return true
}

// e-Funktion innen, Kehrwert außen: Der Nenner wird 0 bei e^{…} = c
// e^{−x} ganz innen
export const negExponent = (units: readonly Unit[]) => {
  const [first, second] = units
  return first?.kind === 'lin' && scIsMinusOne(first.a) && scIsZero(first.b) && second?.kind === 'exp'
}

export const expInDenominator = (units: readonly Unit[]) => {
  const e = units.findIndex((u) => u.kind === 'exp')
  const r = units.findIndex((u) => u.kind === 'recip' || u.kind === 'mob')
  return e !== -1 && r > e
}

// Bedingungen für den Definitionsbereich in Worten
function domainConditions(units: readonly Unit[], displays: readonly Expr[]): string {
  const out: string[] = []
  units.forEach((u, k) => {
    const I = toLatex(displays[k])
    if (u.kind === 'ln') out.push(`$${I} > 0$`)
    if (u.kind === 'sqrt') out.push(`$${I} \\ge 0$`)
    if (u.kind === 'recip') out.push(`$${I} \\ne 0$`)
    if (u.kind === 'mob') out.push(`$${toLatex(withConst(scaled(u.c, displays[k]), u.d))} \\ne 0$`)
  })
  return out.length > 0 ? out.join(', ') : 'keine'
}

// Wertemenge über die Ränder (und Monotonie) in Worten
function rangeReason(a: Analysis): string {
  // Wert bzw. Grenzwert an einem Rand eines Stücks
  const end = (x: Interval['lo'], xIn: boolean, value: Interval['lo'], side: '+' | '-') => {
    if (xIn) return /\\frac/.test(ptLatex(x)) ? `$f\\left(${ptLatex(x)}\\right) = ${ptLatex(value)}$` : `$f(${ptLatex(x)}) = ${ptLatex(value)}$`
    const to = ptSideLatex(x, side === '+' ? 1 : -1)
    return `für $x \\to ${to}$ geht $f(x) \\to ${ptLatex(value)}$`
  }
  const parts = a.pieces.map((p) => [end(p.x.lo, p.x.loIn, p.dir > 0 ? p.y.lo : p.y.hi, '+'), end(p.x.hi, p.x.hiIn, p.dir > 0 ? p.y.hi : p.y.lo, '-')].join(', '))
  return `$f$ ist ${a.pieces.length > 1 ? 'auf jedem Teil ' : ''}streng monoton; ${parts.join('; ')}.`
}

// extra: weitere falsche Wertemengen (Baustein „Definitionsbereich und Wertemenge“: Verschiebung vergessen), vorn
function rangeStep(rng: Rng, units: readonly Unit[], a: Analysis, inverseY: Frac | null, extra: readonly SetWrong[] = []): GuidedStep {
  const W = a.range
  const wrongs = [...extra, ...rangeWrongs(W, a.domain)].filter((w, i, all) => !sameSet(w.set, W) && all.findIndex((v) => sameSet(v.set, w.set)) === i).map((w) => ({ content: math(`W_f = ${set(w.set)}`), rule: w.rule }))
  let detailed: string
  if (inverseY) {
    // Bedingungen beim Auflösen
    const conds: string[] = []
    let F: Frac = FRAC_Y
    for (let k = units.length - 1; k >= 0; k--) {
      const c = stepCondition(units[k], F)
      if (c) conds.push(`$${c}$`)
      F = invertUnit(units[k], F)
    }
    detailed = `Die Gleichung $y = f(x)$ hat genau dann eine Lösung $x$, wenn alle Schritte beim Auflösen gehen: ${conds.length > 0 ? conds.join(', ') : 'immer'}${a.domain.length > 0 ? ', und das $x$ im Definitionsbereich liegt' : ''}. Das gilt genau für $W_f = ${set(W)}$.`
  } else {
    detailed = `${monotonyText(units, a.pieces.length > 1)} ${rangeReason(a)} Also $W_f = ${set(W)}$.`
  }
  return choiceStep(rng, {
    id: 'wertemenge',
    title: 'Wertemenge',
    question: inverseY ? 'Für welche $y$ geht das Auflösen? Bestimme so die Wertemenge $W_f$.' : 'Bestimme die Wertemenge $W_f$.',
    correct: math(`W_f = ${set(W)}`),
    wrongs,
    hint: inverseY ? 'Sammle die Bedingungen beim Auflösen: Argument von $\\ln$ $> 0$, Nenner $\\ne 0$, Wurzel $\\ge 0$.' : 'Wohin geht $f$ an den Rändern des Definitionsbereichs? Mit der Monotonie folgt die Wertemenge.',
    explanation: { detailed, short: `$W_f = ${set(W)}$` },
    established: [`W_f = ${set(W)}`],
    cards: [FKT_CARD.wertemenge],
  })
}

function monotonyStep(rng: Rng, units: readonly Unit[], a: Analysis): GuidedStep {
  const dir = a.pieces[0].dir
  const word = (d: number) => (d > 0 ? 'steigend' : 'fallend')
  const verb = (d: number) => (d > 0 ? 'steigt' : 'fällt')
  const two = a.pieces.length > 1
  const correct = two ? `Ja: $f$ ${verb(dir)} auf jedem Teil von $D_f$ streng monoton, und die Werte der Teile überschneiden sich nicht.` : `Ja: $f$ ist streng monoton ${word(dir)}.`
  const wrongs: { content: string; rule: string }[] = []
  wrongs.push({ content: two ? `Ja: $f$ ${verb(-dir)} auf jedem Teil von $D_f$ streng monoton, und die Werte der Teile überschneiden sich nicht.` : `Ja: $f$ ist streng monoton ${word(-dir)}.`, rule: 'fkt-mono-direction' })
  if (two) {
    wrongs.push({ content: `Ja: $f$ ist auf ganz $D_f$ streng monoton ${word(dir)}.`, rule: 'fkt-mono-pieces' })
    wrongs.push({ content: 'Nein: $f$ hat eine Lücke im Definitionsbereich.', rule: 'fkt-mono-gap' })
  } else {
    const asymptote = a.range.some((i) => (i.lo.kind !== 'inf' && !i.loIn) || (i.hi.kind !== 'inf' && !i.hiIn))
    if (asymptote) wrongs.push({ content: 'Nein: $f$ hat eine waagrechte Asymptote und erreicht sie nie.', rule: 'fkt-mono-asymptote' })
    if (!isAll(a.domain)) wrongs.push({ content: 'Nein: $f$ ist nicht für alle $x$ definiert.', rule: 'fkt-mono-gap' })
  }
  const pieceText = two
    ? ` Die Teile: ${a.pieces.map((p) => `auf $${set([p.x])}$ nimmt $f$ die Werte $${set([p.y])}$ an`).join(', ')}. Diese überschneiden sich nicht.`
    : ''
  return choiceStep(rng, {
    id: 'monotonie',
    title: 'Umkehrbar?',
    question: 'Ist $f$ umkehrbar? Untersuche die Monotonie.',
    correct,
    wrongs,
    hint: 'Gehe von innen nach außen: Welche Bausteine steigen, welche drehen die Richtung um (Minus, Kehrwert)?',
    explanation: {
      detailed: `${monotonyText(units, two)}${pieceText} Also nimmt $f$ jeden Wert höchstens einmal an: $f$ ist umkehrbar.`,
      short: two ? 'Auf jedem Teil streng monoton, Werte getrennt: umkehrbar.' : `Streng monoton ${word(dir)}, also umkehrbar.`,
    },
    established: [two ? `f \\text{ ${verb(dir)} auf jedem Teil streng monoton}` : `f \\text{ streng monoton ${word(dir)}}`],
    cards: [FKT_CARD.monotonie],
  })
}

// Äußerer Bruchteil von f als (p·t + q)/(r·t + s) mit t = innerer Rest (für 1/f und −f in schöner Form); null, wenn
// außen kein linearer oder Bruch-Baustein steht
function outerMobius(units: readonly Unit[], displays: readonly Expr[]): Frac | null {
  let j = units.length
  while (j > 0 && (units[j - 1].kind === 'lin' || units[j - 1].kind === 'recip' || units[j - 1].kind === 'mob')) j--
  let f = atom(displays[j])
  for (let k = j; k < units.length; k++) {
    const u = units[k]
    if (u.kind === 'lin') f = { p: scAdd(scMul(u.a, f.p), scMul(u.b, f.r)), q: scAdd(scMul(u.a, f.q), scMul(u.b, f.s)), r: f.r, s: f.s, t: f.t }
    else if (u.kind === 'recip') f = fracRecip(f, u.c)
    else if (u.kind === 'mob') f = { p: scAdd(scMul(u.a, f.p), scMul(u.b, f.r)), q: scAdd(scMul(u.a, f.q), scMul(u.b, f.s)), r: scAdd(scMul(u.c, f.p), scMul(u.d, f.r)), s: scAdd(scMul(u.c, f.q), scMul(u.d, f.s)), t: f.t }
  }
  return f
}

// ---------------------------------------------------------------- Wertemenge (M13 Schritt 5a-3)

// Aufgaben zur Wertemenge im Baustein „Definitionsbereich und Wertemenge“ (domainTasks.ts): dieselben Familien, aber nur
// Definitionsbereich (wenn nicht ℝ) und Wertemenge; Stufe 4 mit den Grenzwerten an den Rändern (edges.ts), Stufe 5 über die
// Umkehrfunktion (erst auflösen, dann: Für welche y geht das?)
export const RANGE_FAMILIES: Readonly<Record<Level, readonly InverseFamily[]>> = {
  1: ['root', 'root', 'exp'],
  2: ['exp', 'exp', 'recip', 'root', 'recipRoot'],
  3: ['recip', 'mob', 'mob', 'logistic', 'logistic', 'recipRoot', 'recipCube'],
  4: ['logistic', 'logisticGap', 'logisticGap', 'recipLn', 'recipLn', 'negLn', 'expDecay'],
  5: ['mobExp', 'mobExp', 'lnMob', 'expRecip', 'sqrtLn', 'lnExp', 'expSqrt', 'lnSqrt'],
}

export type RangeTask = {
  readonly family: InverseFamily
  readonly steps: readonly GuidedStep[]
  readonly fLatex: string
  readonly expr: Expr
  readonly domain: IntervalSet
  readonly range: IntervalSet
  // monotone Stücke und besondere Punkte für das Bild (mirror.ts)
  readonly pieces: readonly MonotonePiece[]
  readonly features: readonly (readonly [number, number])[]
}

// Wertemenge, wenn die Verschiebung um d am Ende vergessen wird (√(…) + d, e^{…} + d, c/(…) + d)
function shiftForgotten(units: readonly Unit[], given?: Interval): SetWrong[] {
  const last = units.at(-1)
  if (!last || last.kind !== 'lin' || scIsZero(last.b) || units.length < 2) return []
  const rest = scIsOne(last.a) ? units.slice(0, -1) : [...units.slice(0, -1), lin(last.a, ZERO)]
  const b = analyze(rest, given)
  return b ? [{ set: b.range, rule: 'fkt-range-shift' }] : []
}

export function buildRangeTask(rng: Rng, level: Level, family: InverseFamily): RangeTask | null {
  const pre = prepareChain(rng, family)
  if (!pre || pre.given || pre.paramName) return null
  const { units, a, displays, fLatex, inverseY } = pre
  if (isAll(a.range)) return null
  const steps: GuidedStep[] = []
  if (!isAll(a.domain)) steps.push(domainStep(rng, units, displays, a))
  if (level === 4) {
    const edges = edgeSteps(rng, units, a)
    if (!edges) return null
    steps.push(...edges.steps)
  }
  if (level === 5) {
    const solve = solveSteps(rng, units, displays, samplesIn(a.range, 4), true, [`y = ${fLatex}`])
    steps.push(...solve.steps, rangeStep(rng, units, a, inverseY, shiftForgotten(units)))
  } else {
    steps.push(rangeStep(rng, units, a, null, shiftForgotten(units)))
  }
  return { family, steps, fLatex, expr: pre.fExpr, domain: a.domain, range: a.range, pieces: a.pieces, features: chainFeatures(units, a.domain) }
}

// ---------------------------------------------------------------- Einstieg

export function buildInverseTask(ref: TaskRef, family?: InverseFamily): InverseTask {
  // Zufall aus dem Startwert ohne die Nummer des Bausteins: „umkehr.3-4711“ bleibt dieselbe Aufgabe, auch wenn sich die
  // Nummer in BLOCK_CODES je ändern müsste (beim Zusammenführen der Spuren kam sie schon einmal doppelt vor)
  const rng = createRng(`funktionen:umkehr:${ref.level}:${seedBlock(ref.seed)?.s ?? ref.seed}`)
  const fams = INVERSE_FAMILIES[ref.level]
  const chosen = family ?? pick(rng, fams)
  for (let attempt = 0; attempt < 400; attempt++) {
    const t = buildInverse(rng, ref.level, chosen)
    if (t && t.steps.every((s) => s.choices.length >= 3)) return { ref, ...t }
  }
  throw new Error(`Keine Aufgabe für ${chosen} (Stufe ${ref.level}, ${ref.seed})`)
}

export { X, Y, E, ln, exp }
