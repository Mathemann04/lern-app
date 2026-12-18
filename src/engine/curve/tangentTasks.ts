import type { GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ZERO, isZero, rat, ratAdd, ratMul, ratNeg } from '../rational.ts'
import { type Level, type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { formOfLatex } from '../tasks/variety.ts'
import { CURVE_CARD } from './curveErrorRules.ts'
import {
  type Art,
  type EVal,
  type ShapeId,
  type TFn,
  type TangentFamily,
  TANGENT_FAMILIES,
  TANGENT_SHAPES,
  buildShape,
  evAdd,
  evEq,
  evLatex,
  evNumber,
  evOf,
  evScale,
  evSub,
  lineLatex,
  listText,
  termExact,
  termValue,
} from './tangentFns.ts'
import { type TangentLine, type TangentPoint, tangentGraph } from './tangentGraph.ts'
import { type MoreKind, buildMore, hasMoreKind } from './tangentKinds.ts'
import { type Wrong, choiceStep, derivStep, equationStep, evOk, math, pointLatex, sameSet, sameTerm, vietaWrong, weighted, xsText } from './tangentSteps.ts'

// Frage „Tangenten“ der Tätigkeit „Funktion untersuchen“ (M13 Schritt 7a, docs/PLAN-M13.md „Tangenten: so gebaut“): Tangente an
// einer Stelle (Ableitung, Berührpunkt und Steigung, Gleichung) und waagrechte Tangenten (Ableitung, f'(x) = 0 lösen, Art jeder
// Stelle über den Vorzeichenwechsel von f', Gleichungen y = f(x₀)); in Stufe 5 auch beides in einer Aufgabe. Die Funktionen kommen
// aus tangentFns.ts (Polynome, gebrochen-rational, mit e-Funktion), falsche Antworten aus den typischen Fehlern (curveErrorRules.ts,
// „unt-tan-…“) an genau dieser Stelle. Funktion und Art stehen je Nummer vorab fest (eigener Zufall), damit das Ziehen die
// angekreuzten Funktionen berücksichtigen kann, ohne die Aufgabe zu bauen. Seit 7b ab Stufe 3 weitere Arten: „Liegt ein Punkt auf der
// Tangente?“ (probe, hier) sowie Tangente durch einen Punkt, Parameter und parallele Tangenten (tangentKinds.ts).

export const TANGENT_QUESTION = 'tangenten'
export type TangentKind = 'stelle' | 'waagrecht' | 'beides' | 'probe' | MoreKind

export type TangentTask = GuidedTaskBase & {
  readonly form: string
  readonly functionLatex: string
  readonly fn: TFn
  readonly kind: TangentKind
  readonly x0: number | null
  // seit 7b (für die Tests): zweite Funktion, Punkt P bzw. Q, Parameter, Berührstellen bzw. Stellen gleicher Steigung
  readonly g?: TFn
  readonly point?: { readonly x: number; readonly y: EVal }
  readonly param?: Rational
  readonly touch?: readonly number[]
}

// Funktionen je Stufe (gleich oft); Stufe 1 ohne gebrochen-rationale nur mit „Tangente an einer Stelle“
export const tangentFamiliesAt = (_level: Level): readonly TangentFamily[] => TANGENT_FAMILIES
const KIND_WEIGHTS: Readonly<Record<Level, readonly (readonly [TangentKind, number])[]>> = {
  1: [['stelle', 1], ['waagrecht', 1]],
  2: [['stelle', 1], ['waagrecht', 1]],
  3: [['stelle', 2], ['waagrecht', 3], ['probe', 1], ['durch', 2], ['parameter', 2], ['parallel', 2]],
  4: [['stelle', 1], ['waagrecht', 3], ['probe', 1], ['durch', 2], ['parameter', 2], ['parallel', 2]],
  5: [['stelle', 1], ['waagrecht', 2], ['beides', 2], ['durch', 2], ['parameter', 2], ['parallel', 2]],
}

// Funktion einer Nummer, ohne die Aufgabe zu bauen (für das Ziehen mit den angekreuzten Bausteinen)
export const tangentFamilyOf = (level: Level, s: number): TangentFamily => createRng(`untersuchen-tangente:${level}:${s}`).pick(tangentFamiliesAt(level))
const isMore = (kind: TangentKind): kind is MoreKind => kind === 'durch' || kind === 'parameter' || kind === 'parallel'
// Formen für Tangente an einer Stelle bzw. waagrechte Tangenten (die Punktprobe wie die Stelle)
const shapesFor = (level: Level, family: TangentFamily, kind: TangentKind) => TANGENT_SHAPES[level][family].filter(([shape]) => kind === 'stelle' || kind === 'probe' || shape !== 'q1')
const available = (level: Level, family: TangentFamily, kind: TangentKind) => (isMore(kind) ? hasMoreKind(level, family, kind) : shapesFor(level, family, kind).length > 0)
// Arten, die beim Ziehen mit dieser Funktion in dieser Stufe vorkommen
export const tangentKindsAt = (level: Level, family: TangentFamily): readonly TangentKind[] => KIND_WEIGHTS[level].map(([kind]) => kind).filter((kind) => available(level, family, kind))
// nur Arten, die es mit dieser Funktion in dieser Stufe gibt
export function tangentKindOf(level: Level, s: number, family: TangentFamily): TangentKind {
  return weighted(createRng(`untersuchen-tangente-art:${level}:${s}`), KIND_WEIGHTS[level].filter(([kind]) => available(level, family, kind)))
}

// ---------------------------------------------------------------- Schritte

// Wert mit dem Fehler x^n = n · x (nur Polynome, Stellen außer 0 und 1)
function powerTimes(fn: TFn, x0: number, deriv: boolean): EVal | null {
  if (!fn.polyF || x0 === 0 || x0 === 1) return null
  const p = deriv ? fn.d.parts[0].poly : fn.polyF
  let v: Rational = ZERO
  p.forEach((c, k) => {
    v = ratAdd(v, ratMul(c, k >= 2 ? rat(k * x0) : k === 1 ? rat(x0) : rat(1)))
  })
  return evOf(v)
}

// Antwort „Berührpunkt und Steigung“ (seit 7c auch für die Folgefehler der Klausuraufgabe)
export const pointContent = (x0: number, y: EVal, m: EVal) => math(`${pointLatex('B', x0, y)},\\quad m = ${evLatex(m)}`)
export type PointCandidate = Wrong & { readonly y: EVal; readonly m: EVal }

// falsche Antworten zu Berührpunkt und Steigung mit ihren Werten (Klausuraufgabe: Wert der gewählten Antwort für die Tangente)
export function pointCandidates(fn: TFn, x0: number, y0: EVal, m: EVal): PointCandidate[] {
  const out: PointCandidate[] = []
  const push = (y: EVal, mm: EVal, rule: string) => out.push({ content: pointContent(x0, y, mm), rule, y, m: mm })
  if (!evEq(y0, m)) push(m, y0, 'unt-tan-swap')
  for (const w of fn.dWrongs) {
    const wm = termExact(w.term, x0)
    if (wm && !evEq(wm, m) && !sameTerm(w.term, fn.d)) push(y0, wm, w.rule)
  }
  if (x0 !== 0) {
    const [y, mm] = [termExact(fn.f, -x0), termExact(fn.d, -x0)]
    if (y && mm) push(y, mm, 'unt-tan-y-minus')
  }
  if (x0 === 0 && fn.family === 'efunktion')
    for (const mode of ['zero', 'e'] as const) {
      const [y, mm] = [termExact(fn.f, 0, mode), termExact(fn.d, 0, mode)]
      if (y && mm) push(y, mm, 'unt-tan-e0')
    }
  const [py, pm] = [powerTimes(fn, x0, false), powerTimes(fn, x0, true)]
  if (py && pm) push(py, pm, 'unt-tan-power-times')
  return out
}

function pointStep(rng: Rng, fn: TFn, x0: number, y0: EVal, m: EVal): GuidedStep {
  return choiceStep(rng, {
    id: 'punkt',
    title: 'Berührpunkt und Steigung',
    question: `Berechne den Berührpunkt $B$ und die Steigung $m$ der Tangente an der Stelle $x_0 = ${x0}$.`,
    correct: pointContent(x0, y0, m),
    wrongs: pointCandidates(fn, x0, y0, m),
    hint: 'Die Höhe des Berührpunkts ist $f(x_0)$, die Steigung der Tangente ist $f\'(x_0)$: einmal in $f$, einmal in $f\'$ einsetzen.',
    explanation: {
      detailed: `Höhe: $f(${x0}) = ${evLatex(y0)}$, also $${pointLatex('B', x0, y0)}$. Steigung: $m = f'(${x0}) = ${evLatex(m)}$.`,
      short: 'Höhe aus $f$, Steigung aus $f\'$.',
    },
    established: [`${pointLatex('B', x0, y0)},\\quad m = ${evLatex(m)}`],
    card: CURVE_CARD.tangente,
  })
}

// ---------------------------------------------------------------- waagrechte Tangenten


const PI_BASE = (t: 1 | -1) => (t > 0 ? '\\frac{\\pi}{4}' : '-\\frac{\\pi}{4}')
const PI_NEXT = (t: 1 | -1) => (t > 0 ? '\\frac{5\\pi}{4}' : '\\frac{3\\pi}{4}')

function solveStep(rng: Rng, fn: TFn): GuidedStep {
  const wrongs: Wrong[] = []
  let correct: string
  if (fn.periodic) {
    const { t } = fn.periodic
    const general = (base: string, period: string) => `$x_n = ${base} + ${period}$ mit $n \\in \\mathbb{Z}$`
    correct = general(PI_BASE(t), 'n\\pi')
    wrongs.push({ content: `nur $x = ${PI_BASE(t)}$`, rule: 'unt-tan-period' })
    wrongs.push({ content: general(PI_BASE(t), '2n\\pi'), rule: 'unt-tan-period-2pi' })
    wrongs.push({ content: general(PI_BASE((-t) as 1 | -1), 'n\\pi'), rule: 'unt-tan-tan-sign' })
  } else {
    const xs = fn.crit!.map((c) => rat(c.x))
    correct = xsText(xs)
    const add = (ws: readonly Rational[] | null, rule: string) => {
      if (ws && ws.length > 0 && !sameSet(ws, xs)) wrongs.push({ content: xsText(ws), rule })
    }
    add(xs.map((x) => ratNeg(x)), 'unt-root-sign')
    if (xs.length >= 2 && xs.some((x) => isZero(x))) add(xs.filter((x) => !isZero(x)), 'unt-x-lost')
    // eine Lösung vergessen (bei der pq-Formel nur das Plus): die kleinste Stelle außer 0 fehlt
    const dropped = xs.find((x) => !isZero(x))
    if (xs.length >= 2 && dropped) add(xs.filter((x) => x !== dropped), 'unt-tan-root-missing')
    const simple = fn.crit!.filter((c) => c.order === 1)
    if (fn.crit!.length === 2 && simple.length === 2) add(vietaWrong(rng, fn.crit![0].x, fn.crit![1].x), 'unt-vieta-pair')
    for (const w of fn.solveWrongs) {
      if (w.text) wrongs.push({ content: w.text, rule: w.rule })
      else add(w.xs ?? null, w.rule)
    }
  }
  return choiceStep(rng, {
    id: 'stellen',
    title: 'Stellen mit waagrechter Tangente',
    question: 'An welchen Stellen hat der Graph von $f$ eine waagrechte Tangente?',
    correct,
    wrongs,
    hint: 'Waagrecht heißt Steigung $0$: Löse $f\'(x) = 0$. Ein Produkt ist $0$, wenn ein Faktor $0$ ist; ein Bruch, wenn sein Zähler $0$ ist.',
    explanation: { detailed: fn.solve, short: 'Waagrechte Tangente: $f\'(x) = 0$.' },
    established: [fn.periodic ? `x_n = ${PI_BASE(fn.periodic.t)} + n\\pi,\\ n \\in \\mathbb{Z}` : fn.crit!.map((c) => `x = ${c.x}`).join(',\\quad ')],
    card: CURVE_CARD.waagrecht,
  })
}

const ART_NAME: Readonly<Record<Art, string>> = { hoch: 'Hochpunkt', tief: 'Tiefpunkt', sattel: 'Sattelpunkt (kein Extremum)' }
const ART_LETTER: Readonly<Record<Art, string>> = { hoch: 'H', tief: 'T', sattel: 'S' }
const ART_WORD: Readonly<Record<Art, string>> = { hoch: 'Hochpunkt', tief: 'Tiefpunkt', sattel: 'Sattelpunkt' }
const signWord = (v: number) => (v > 0 ? '$+$' : '$-$')
const ORDER_WORD = ['', 'einfache', 'doppelte', 'dreifache', 'vierfache']

// Hoch- und Tiefpunkte bei e^(±x) mal Winkelfunktion, je eine Zeile
function periodicArtLines(p: NonNullable<TFn['periodic']>): string[] {
  const [hBase, tBase] = p.firstArt === 'hoch' ? [PI_BASE(p.t), PI_NEXT(p.t)] : [PI_NEXT(p.t), PI_BASE(p.t)]
  return [`\\text{Hochpunkte: } x = ${hBase} + 2n\\pi`, `\\text{Tiefpunkte: } x = ${tBase} + 2n\\pi`]
}

function artStep(rng: Rng, fn: TFn): GuidedStep {
  const wrongs: Wrong[] = []
  let correct: string
  let detailed: string
  if (fn.periodic) {
    const { t, firstArt } = fn.periodic
    const [hBase, tBase] = firstArt === 'hoch' ? [PI_BASE(t), PI_NEXT(t)] : [PI_NEXT(t), PI_BASE(t)]
    const text = (h: string, l: string) => `Hochpunkte bei $x = ${h} + 2n\\pi$, Tiefpunkte bei $x = ${l} + 2n\\pi$`
    correct = text(hBase, tBase)
    wrongs.push({ content: text(tBase, hBase), rule: 'unt-tan-art-swapped' })
    wrongs.push({ content: `${firstArt === 'hoch' ? 'Hochpunkte' : 'Tiefpunkte'} bei allen $x_n = ${PI_BASE(t)} + n\\pi$`, rule: 'unt-tan-art-same' })
    wrongs.push({ content: 'keine Extrema, nur Sattelpunkte', rule: 'unt-tan-art-none' })
    detailed = `Der Faktor vor der Klammer in $f'(x)$ behält immer sein Vorzeichen ($e^{kx} > 0$), also wechselt $f'$ das Vorzeichen genau dort, wo die Klammer $${fn.periodic.trigEq}$ es tut. Sie wechselt an jeder Stelle $x_n$ das Vorzeichen. Bei $x_0 = ${PI_BASE(t)}$ wechselt $f'$ von ${firstArt === 'hoch' ? '$+$ nach $-$: Hochpunkt' : '$-$ nach $+$: Tiefpunkt'}. Eine halbe Periode weiter, bei $${PI_NEXT(t)}$, ist es umgekehrt; danach wiederholt sich alles nach $2\\pi$.`
  } else {
    const crit = fn.crit!
    const text = (arts: readonly Art[]) => crit.map((c, i) => `$x = ${c.x}$: ${ART_NAME[arts[i]]}`).join(', ')
    const arts = crit.map((c) => c.art)
    correct = text(arts)
    const swapped = arts.map((a): Art => (a === 'hoch' ? 'tief' : a === 'tief' ? 'hoch' : a))
    if (arts.some((a) => a !== 'sattel')) wrongs.push({ content: text(swapped), rule: 'unt-tan-art-swapped' })
    crit.forEach((c, i) => {
      if (c.art === 'sattel')
        for (const as of ['hoch', 'tief'] as const) wrongs.push({ content: text(arts.map((a, j) => (j === i ? as : a))), rule: 'unt-tan-art-saddle' })
      else if (c.order >= 3) wrongs.push({ content: text(arts.map((a, j) => (j === i ? 'sattel' : a))), rule: 'unt-tan-art-f2' })
      else wrongs.push({ content: text(arts.map((a, j) => (j === i ? 'sattel' : a))), rule: 'unt-tan-art-none' })
    })
    const lines = crit.map((c) => {
      const [l, r] = [Math.sign(termValue(fn.d, c.x - 0.5)), Math.sign(termValue(fn.d, c.x + 0.5))]
      const ord = c.order > 1 ? ` (${ORDER_WORD[c.order] ?? `${c.order}-fache`} Nullstelle von $f'$)` : ''
      const f2 = c.order >= 3 && c.art !== 'sattel' ? ` Hier ist auch $f''(${c.x}) = 0$, der Test mit $f''$ entscheidet also nichts; der Vorzeichenwechsel schon.` : ''
      if (c.art === 'sattel') return `Bei $x = ${c.x}$${ord} hat $f'$ links und rechts dasselbe Vorzeichen ${signWord(l)}: kein Vorzeichenwechsel, also ein Sattelpunkt.`
      return `Bei $x = ${c.x}$${ord} wechselt $f'$ von ${signWord(l)} nach ${signWord(r)}: ${ART_NAME[c.art]}.${f2}`
    })
    detailed = `Setze je eine Zahl links und rechts der Stelle in $f'$ ein (oder lies das Vorzeichen an den Faktoren ab). ${lines.join(' ')}`
  }
  return choiceStep(rng, {
    id: 'art',
    title: 'Extremum oder nicht?',
    question: fn.crit && fn.crit.length === 1 ? `Was liegt bei $x = ${fn.crit[0].x}$ vor?` : 'Welche Art hat jede dieser Stellen?',
    correct,
    wrongs,
    hint: 'Prüfe das Vorzeichen von $f\'$ links und rechts jeder Stelle: von $+$ nach $-$ ist ein Hochpunkt, von $-$ nach $+$ ein Tiefpunkt, ohne Wechsel ein Sattelpunkt.',
    explanation: { detailed, short: 'Vorzeichenwechsel von $f\'$: $+ \\to -$ Hochpunkt, $- \\to +$ Tiefpunkt, keiner: Sattelpunkt.' },
    established: fn.periodic ? periodicArtLines(fn.periodic) : fn.crit!.map((c) => `x = ${c.x}\\colon\\ \\text{${ART_WORD[c.art]}}`),
    card: CURVE_CARD.waagrecht,
  })
}

// Höhen an den Stellen (exakt), null, wenn eine fehlt
function heights(xs: readonly number[], f: (x: number) => EVal | null): EVal[] | null {
  const out: EVal[] = []
  for (const x of xs) {
    const v = f(x)
    if (!v) return null
    out.push(v)
  }
  return out
}

// Antwort „waagrechte Tangenten“ an den Stellen xs mit den Höhen ys (seit 7c auch für die Folgefehler der Klausuraufgabe)
export const horizontalText = (xs: readonly (number | string)[], ys: readonly EVal[]) => listText(xs.map((x, i) => `$y = ${evLatex(ys[i])}$ (bei $x = ${x}$)`))

function horizontalStep(rng: Rng, fn: TFn, ys: readonly EVal[]): GuidedStep {
  const crit = fn.crit!
  const text = (vs: readonly EVal[]) => horizontalText(crit.map((c) => c.x), vs)
  const wrongs: Wrong[] = []
  wrongs.push({ content: listText(crit.map((c) => `$x = ${c.x}$`)), rule: 'unt-tan-h-vertical' })
  if (ys.some((y) => y.length > 0)) wrongs.push({ content: '$y = 0$', rule: 'unt-tan-h-zero' })
  const xs = crit.map((c) => c.x)
  const minus = heights(xs, (x) => termExact(fn.f, -x))
  if (minus && xs.some((x) => x !== 0)) wrongs.push({ content: text(minus), rule: 'unt-tan-y-minus' })
  const times = heights(xs, (x) => powerTimes(fn, x, false) ?? termExact(fn.f, x))
  if (times) wrongs.push({ content: text(times), rule: 'unt-tan-power-times' })
  if (fn.family === 'efunktion' && xs.includes(0)) {
    const zero = heights(xs, (x) => termExact(fn.f, x, x === 0 ? 'zero' : undefined))
    if (zero) wrongs.push({ content: text(zero), rule: 'unt-tan-e0' })
  }
  return choiceStep(rng, {
    id: 'tangenten',
    title: 'Waagrechte Tangenten',
    question: 'Wie lauten die Gleichungen der waagrechten Tangenten?',
    correct: text(ys),
    wrongs,
    hint: 'Eine waagrechte Gerade hat überall dieselbe Höhe: $y = f(x_0)$. Setze jede Stelle in $f$ ein.',
    explanation: {
      detailed: `Die Tangente an der Stelle $x_0$ mit $f'(x_0) = 0$ ist $t(x) = 0 \\cdot (x - x_0) + f(x_0) = f(x_0)$. ${listText(crit.map((c, i) => `$f(${c.x}) = ${evLatex(ys[i])}$`))}.`,
      short: 'Waagrechte Tangente: $y = f(x_0)$.',
    },
    established: crit.map((c, i) => `${pointLatex(ART_LETTER[c.art], c.x, ys[i])}\\colon\\ y = ${evLatex(ys[i])}`),
    card: CURVE_CARD.waagrecht,
  })
}

// ---------------------------------------------------------------- Aufgabe

const INSTRUCTION: Readonly<Record<'stelle' | 'waagrecht' | 'beides', (x0: number | null, periodic: boolean) => string>> = {
  stelle: (x0) => `Bestimme die Gleichung der Tangente an den Graphen von $f$ an der Stelle $x_0 = ${x0}$.`,
  waagrecht: (_x0, periodic) =>
    periodic
      ? 'Bestimme alle Stellen, an denen der Graph von $f$ eine waagrechte Tangente hat. Liegt dort ein Hoch- oder Tiefpunkt?'
      : 'Bestimme alle Stellen, an denen der Graph von $f$ eine waagrechte Tangente hat, und entscheide, ob dort ein Extremum liegt. Gib die waagrechten Tangenten an.',
  beides: (x0, periodic) =>
    `Bestimme alle Stellen mit waagrechter Tangente und ihre Art${periodic ? '' : ' samt den waagrechten Tangenten'}. Bestimme dann die Tangente an der Stelle $x_0 = ${x0}$.`,
}

const sign = (x: number) => (x > 0 ? 'p' : x < 0 ? 'm' : '0')

// „Liegt Q auf der Tangente?“ (M13 Schritt 7b): Q liegt auf der Tangente, auf dem Graphen (aber nicht auf der Tangente) oder
// knapp daneben. Falsche Antworten: in f statt in t eingesetzt, t mit (x + x₀), mit f(x₀) als Achsenabschnitt, vertauscht.
type Probe = { readonly step: GuidedStep; readonly x: number; readonly y: EVal; readonly t: EVal; readonly on: boolean; readonly variant: string }
// Urteil der Punktprobe: Wert v von name (t oder f) an der Stelle x_Q, verglichen mit y_Q (seit 7c auch für die Klausuraufgabe)
export const probeClaim = (name: string, v: EVal, xQ: number, yQ: EVal) =>
  evEq(v, yQ) ? `$${name}(${xQ}) = ${evLatex(v)}$, also liegt $Q$ auf der Tangente.` : `$${name}(${xQ}) = ${evLatex(v)} \\ne ${evLatex(yQ)}$, also liegt $Q$ nicht auf der Tangente.`
function probeStep(rng: Rng, fn: TFn, x0: number, y0: EVal, m: EVal): Probe | null {
  const xQ = rng.pick([-3, -2, -1, 0, 1, 2, 3, 4].filter((v) => v !== x0 && Math.abs(v - x0) <= 3))
  const tAt = (mm: EVal, yy: EVal, d: number) => evAdd(evScale(mm, rat(d)), yy)
  const tQ = tAt(m, y0, xQ - x0)
  const fQ = termExact(fn.f, xQ)
  const variant = rng.pick(['on', 'on', 'graph', 'off'])
  let yQ: EVal
  if (variant === 'on') yQ = tQ
  else if (variant === 'graph') {
    if (!evOk(fQ) || evEq(fQ, tQ)) return null
    yQ = fQ
  } else yQ = evAdd(tQ, evOf(rat(rng.pick([-2, -1, 1, 2]))))
  if (!evOk(yQ) || !evOk(tQ)) return null
  const claim = (name: string, v: EVal) => probeClaim(name, v, xQ, yQ)
  const wrongs: Wrong[] = []
  // „in f eingesetzt“ nur, wenn es zum falschen Urteil führt (sonst wäre die Antwort wahr, nur schlecht begründet)
  if (evOk(fQ) && evEq(fQ, yQ) !== evEq(tQ, yQ)) wrongs.push({ content: claim('f', fQ), rule: 'unt-tan-point-graph' })
  if (x0 !== 0) {
    wrongs.push({ content: claim('t', tAt(m, y0, xQ + x0)), rule: 'unt-tan-eq-sign' })
    wrongs.push({ content: claim('t', tAt(m, y0, xQ)), rule: 'unt-tan-eq-intercept' })
  }
  if (!evEq(y0, m)) wrongs.push({ content: claim('t', tAt(y0, m, xQ - x0)), rule: 'unt-tan-swap' })
  const on = evEq(tQ, yQ)
  // Nachtrag Tangenten: „nur der Berührpunkt liegt auf der Tangente“ (nur falsch, wenn Q auf der Tangente liegt; Q ist nie B)
  if (on) wrongs.push({ content: 'Nein: Auf der Tangente liegt nur der Berührpunkt $B$, und $Q$ ist nicht $B$.', rule: 'unt-tan-q-only-b' })
  const step = choiceStep(rng, {
    id: 'probe',
    title: 'Liegt $Q$ auf der Tangente?',
    question: `Liegt der Punkt $Q\\left(${xQ} \\mid ${evLatex(yQ)}\\right)$ auf der Tangente?`,
    correct: claim('t', tQ),
    wrongs,
    hint: 'Setze $x_Q$ in die Tangentengleichung ein und vergleiche mit $y_Q$. Nicht in $f$: Neben dem Berührpunkt verlässt die Tangente den Graphen.',
    explanation: {
      detailed: `Einsetzen in die Tangente: $t(${xQ}) = ${evLatex(tQ)}$. ${on ? 'Das ist genau $y_Q$, also liegt $Q$ auf der Tangente.' : `Das ist nicht $y_Q = ${evLatex(yQ)}$, also liegt $Q$ nicht auf der Tangente.`}${variant === 'graph' ? ' $Q$ liegt dagegen auf dem Graphen von $f$.' : ''}`,
      short: 'Probe mit der Tangente: $t(x_Q) = y_Q$?',
    },
    established: [`t(${xQ}) = ${evLatex(tQ)}${on ? '' : ` \\ne ${evLatex(yQ)}`}`],
    card: CURVE_CARD.tanDurch,
  })
  return { step, x: xQ, y: yQ, t: tQ, on, variant }
}

function buildTangent(rng: Rng, level: Level, fn: TFn, kind: TangentKind): Omit<TangentTask, 'ref'> | null {
  const withPoint = kind === 'stelle' || kind === 'beides' || kind === 'probe'
  const withHorizontal = kind === 'waagrecht' || kind === 'beides'
  if (withHorizontal && !fn.crit && !fn.periodic) return null
  if (withHorizontal && fn.crit && fn.crit.some((c) => Math.abs(c.x) > 4)) return null
  const steps: GuidedStep[] = [derivStep(rng, fn)]
  const resultLines = [`f'(x) = ${fn.d.latex}`]
  const lines: TangentLine[] = []
  const points: TangentPoint[] = []
  let caption = ''
  let mistake: { line: TangentLine; caption: string } | undefined
  const pattern: string[] = []
  if (withHorizontal) {
    steps.push(solveStep(rng, fn), artStep(rng, fn))
    if (fn.periodic) {
      const { t, firstArt } = fn.periodic
      resultLines.push(`x_n = ${PI_BASE(t)} + n\\pi,\\ n \\in \\mathbb{Z}`)
      resultLines.push(...periodicArtLines(fn.periodic))
      for (const n of [-1, 0, 1]) {
        const x = (t * Math.PI) / 4 + n * Math.PI
        const y = termValue(fn.f, x)
        points.push({ x, y })
        lines.push({ m: 0, b: y, short: x })
      }
      pattern.push(`P${t}${firstArt[0]}`)
      caption = 'An jeder Stelle $x_n$ liegt die Tangente waagrecht; Hoch- und Tiefpunkte wechseln sich ab.'
    } else {
      const crit = fn.crit!
      const ys = heights(crit.map((c) => c.x), (x) => termExact(fn.f, x))
      if (!ys || !ys.every(evOk)) return null
      steps.push(horizontalStep(rng, fn, ys))
      // Legende der Buchstaben, dann je Stelle der Punkt und die waagrechte Tangente (kurz, damit es am Handy passt)
      const arts = (['hoch', 'tief', 'sattel'] as const).filter((art) => crit.some((c) => c.art === art))
      resultLines.push(`\\text{${arts.map((art) => `${ART_LETTER[art]}: ${ART_WORD[art]}`).join(', ')}}`)
      crit.forEach((c, i) => {
        resultLines.push(`${pointLatex(ART_LETTER[c.art], c.x, ys[i])}\\colon\\ y = ${evLatex(ys[i])}`)
        const y = evNumber(ys[i])
        points.push({ x: c.x, y, label: ART_LETTER[c.art] })
        lines.push({ m: 0, b: y, short: c.x })
      })
      pattern.push(crit.map((c) => `${ART_LETTER[c.art]}${c.order}${sign(c.x)}`).join(''))
      caption = crit.some((c) => c.art === 'sattel')
        ? 'An allen Stellen liegt die Tangente waagrecht. Am Sattelpunkt wechselt $f\'$ das Vorzeichen nicht: Der Graph läuft in derselben Richtung weiter.'
        : 'An Hoch- und Tiefpunkten liegt die Tangente waagrecht: Dort wechselt $f\'$ das Vorzeichen.'
    }
  }
  let x0: number | null = null
  let probe: Probe | null = null
  if (withPoint) {
    const options = fn.x0s.filter((v) => !(fn.crit ?? []).some((c) => c.x === v))
    if (options.length === 0) return null
    x0 = rng.pick(options)
    const y0 = termExact(fn.f, x0)
    const m = termExact(fn.d, x0)
    if (!evOk(y0) || !evOk(m) || m.length === 0) return null
    const b = evSub(y0, evScale(m, rat(x0)))
    if (!evOk(b)) return null
    steps.push(pointStep(rng, fn, x0, y0, m), equationStep(rng, x0, y0, m))
    resultLines.push(`${pointLatex('B', x0, y0)},\\ m = ${evLatex(m)}`, `t(x) = ${lineLatex(m, b)}`)
    const [yn, mn, bn] = [evNumber(y0), evNumber(m), evNumber(b)]
    lines.push({ m: mn, b: bn, label: 't' })
    points.push({ x: x0, y: yn, label: 'B' })
    pattern.push(`x${sign(x0)}`)
    caption = `${caption ? `${caption} ` : ''}Die Tangente $t$ berührt den Graphen in $B$ und hat dort dieselbe Steigung $m = f'(${x0})$.`
    mistake =
      x0 !== 0
        ? { line: { m: mn, b: yn + mn * x0 }, caption: `Rot: $t(x) = m\\,(x + ${x0 < 0 ? `(${x0})` : x0}) + f(${x0})$ mit dem falschen Vorzeichen geht nicht durch $B$.` }
        : { line: { m: -1 / mn, b: yn }, caption: 'Rot: die Normale mit der Steigung $-\\frac{1}{m}$. Sie steht senkrecht auf der Tangente, berührt den Graphen also nicht.' }
    if (kind === 'probe') {
      probe = probeStep(rng, fn, x0, y0, m)
      if (!probe) return null
      steps.push(probe.step)
      resultLines.push(`t(${probe.x}) = ${evLatex(probe.t)}${probe.on ? '' : ` \\ne ${evLatex(probe.y)}`}\\colon\\ Q ${probe.on ? '\\in' : '\\notin'} t`)
      points.push({ x: probe.x, y: evNumber(probe.y), label: 'Q', color: 'b' })
      pattern.push(`q${probe.variant}`)
      caption = `${caption} $Q$ liegt ${probe.on ? '' : 'nicht '}auf der Tangente${probe.variant === 'graph' ? ', aber auf dem Graphen' : ''}.`
    }
  }
  if (steps.some((s) => s.choices.length < 3)) return null
  const fLatex = fn.f.latex
  const form = `${level}:tan:${kind}:${fn.family}:${fn.shape}:${pattern.join(',')}:${formOfLatex(fLatex.replace(/-/g, 'M').replace(/\+/g, 'P'))}`
  return {
    instruction: probe
      ? `Bestimme die Tangente an den Graphen von $f$ an der Stelle $x_0 = ${x0}$ und prüfe, ob der Punkt $Q\\left(${probe.x} \\mid ${evLatex(probe.y)}\\right)$ auf ihr liegt.`
      : INSTRUCTION[kind as 'stelle' | 'waagrecht' | 'beides'](x0, fn.periodic !== undefined),
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    functionLatex: `f(x) = ${fLatex}`,
    resultLatex: `\\begin{gathered}${resultLines.join(' \\\\ ')}\\end{gathered}`,
    // bei e^(±x) mal Winkelfunktion nur drei Stellen mit wenig Rand, sonst überwiegt ein Bogen alles
    resultGraph: tangentGraph(fn, lines, points, caption, mistake, fn.periodic ? 0.6 : undefined),
    ruleHint: {
      short: 'Tangente: $t(x) = f\'(x_0)\\,(x - x_0) + f(x_0)$; waagrecht: $f\'(x) = 0$, Art über den Vorzeichenwechsel von $f\'$.',
      detailed: 'Leite $f$ ab. Für die Tangente an der Stelle $x_0$ brauchst du die Höhe $f(x_0)$ und die Steigung $f\'(x_0)$: $t(x) = f\'(x_0)\\,(x - x_0) + f(x_0)$. Waagrechte Tangenten liegen dort, wo $f\'(x) = 0$ ist; ob dort ein Hoch- oder Tiefpunkt liegt, entscheidet der Vorzeichenwechsel von $f\'$.',
    },
    form,
    fn,
    kind,
    x0,
    ...(probe ? { point: { x: probe.x, y: probe.y } } : {}),
  }
}

export function buildTangentTask(ref: TaskRef, family?: TangentFamily, kind?: TangentKind): TangentTask {
  const own = seedBlock(ref.seed)
  const s = own?.s ?? ref.seed
  const fam = family ?? tangentFamilyOf(ref.level, s)
  const wanted = kind ?? tangentKindOf(ref.level, s, fam)
  // ohne passende Form (gebrochen-rational in Stufe 1 nur mit „Tangente an einer Stelle“) die Tangente an einer Stelle
  const k = available(ref.level, fam, wanted) ? wanted : 'stelle'
  const rng = createRng(`untersuchen:tangenten:${fam}:${k}:${ref.level}:${s}`)
  if (isMore(k)) {
    for (let attempt = 0; attempt < 600; attempt++) {
      const t = buildMore(rng, ref.level, fam, k)
      if (!t || t.steps.some((st) => st.choices.length < 3)) continue
      const { pattern, point, ...rest } = t
      return {
        ref,
        ...rest,
        cards: [...new Set(t.steps.flatMap((st) => st.cards))],
        form: `${ref.level}:tan:${k}:${fam}:${t.fn.shape}:${pattern}:${formOfLatex(t.functionLatex.replace(/-/g, 'M').replace(/\+/g, 'P'))}`,
        kind: k,
        ...(point ? { point: { x: point.x, y: evOf(point.y) } } : {}),
      }
    }
    throw new Error(`Keine Aufgabe „Tangenten“ (${k}, Stufe ${ref.level}, ${ref.seed})`)
  }
  const shapes = shapesFor(ref.level, fam, k)
  for (let attempt = 0; attempt < 600; attempt++) {
    const shape: ShapeId = weighted(rng, shapes)
    const fn = buildShape(rng, ref.level, shape)
    if (!fn) continue
    const t = buildTangent(rng, ref.level, fn, k)
    if (t) return { ref, ...t }
  }
  throw new Error(`Keine Aufgabe „Tangenten“ (Stufe ${ref.level}, ${ref.seed})`)
}
