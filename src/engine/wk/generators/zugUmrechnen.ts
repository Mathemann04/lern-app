import { tolerantWrongs } from '../../chem/generators/shared.ts'
import { stepShowsError } from '../../guided/match.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex, readNumber, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, rat, ratCmp, ratDiv, ratMul } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { forceFigureId } from '../figures.ts'
import { GAUGE_KINDS, GAUGE_PLURAL, type MarkKind, type Probe, ROUND_FACTOR, markPointOf, roundProbe } from '../specimen.ts'
import { TENSILE_CLASSES, TENSILE_CLASS_NAMES, type TensileClass, type TensileSpec, randomSpec, tensileSpecId } from '../tensile.ts'
import { type WkCalc, type WkGenerator, wkChoices } from './shared.ts'
import { roundGaugeStep } from './zugProben.ts'

// Rechnung „Kraft und Verlängerung umrechnen“ im Thema „Zugversuch“ (M5 Schritt 4b-1, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1,
// Rechenschema 12): Zwei Proben aus demselben Werkstoff haben dieselbe σ-ε-Kurve. Bis zur Höchstkraft gilt darum: k-facher
// Querschnitt, k-fache Kraft; k-fache Messlänge, k-fache Verlängerung (Falle: vertauscht). Probe A erreicht eine Stelle der Kurve
// (Höchstkraft oder Beginn des Fließens) bei F_A und ΔL_A; gefragt ist, wo Probe B dieselbe Stelle erreicht.
// - Grundlagen: B unterscheidet sich in einem Maß (Querschnitt oder Messlänge, Faktor 2, 3, 4 oder ½); gefragt ist Kraft oder
//   Verlängerung, auch die, die gleich bleibt.
// - Vertiefung: B unterscheidet sich in beiden Maßen, als Querschnitt in mm² oder als Durchmesser (Fläche mit dem Quadrat).
// - Klausurniveau: zwei Rundproben als Proportionalstäbe; erst die Messlänge von B, dann Kraft und Verlängerung.
// Werte von A aus der Kurve erfundener, typischer Kennwerte (tensile.ts) auf drei Ziffern; gerechnet wird mit den gezeigten.

const T = String.raw
const UMRECHNEN = ['wk-zv-umrechnen']

const num = (r: Rational) => formatLatex(r)
const u = (unit: string) => T`\,\mathrm{${unit}}`
const shown = (r: Rational) => roundSignificant(r).value
const eq = (r: Rational) => (ratCmp(shown(r), r) === 0 ? '=' : T`\approx`)
const fromNumber = (x: number) => readNumber(x.toPrecision(12))!
const kn = (r: Rational) => `${num(r)}${u('kN')}`
const mm = (r: Rational) => `${num(r)}${u('mm')}`
const isOne = (r: Rational) => ratCmp(r, rat(1)) === 0

// Faktor in Worten für Texte und Erklärungen
function factorWords(k: Rational): string {
  const x = Number(k.n) / Number(k.d)
  if (x === 2) return 'doppelt so'
  if (x === 3) return 'dreimal so'
  if (x === 4) return 'viermal so'
  if (x === 0.5) return 'halb so'
  if (x === 0.25) return 'ein Viertel so'
  return `${num(k)}-mal so`
}

type Pair = { readonly a: Probe; readonly b: Probe; readonly kS: Rational; readonly kL: Rational; readonly round: boolean }

const POINT_SYMBOL = (spec: TensileSpec, mark: MarkKind) => (mark === 'max' ? 'F_m' : spec.yield.kind === 'ausgepraegt' ? 'F_{eH}' : 'F_{p0{,}2}')
function pointText(spec: TensileSpec, mark: MarkKind, f: Rational, dl: Rational): string {
  const F = POINT_SYMBOL(spec, mark)
  if (mark === 'max') return T`Probe A erreicht ihre Höchstkraft $${F} = ${kn(f)}$, wenn sich ihre Messlänge um $\Delta L = ${mm(dl)}$ verlängert hat.`
  if (spec.yield.kind === 'ausgepraegt') return T`Probe A beginnt bei $${F} = ${kn(f)}$ zu fließen; ihre Messlänge ist dann um $\Delta L = ${mm(dl)}$ länger.`
  return T`Probe A erreicht ihre Dehngrenze bei $${F} = ${kn(f)}$ und $\Delta L = ${mm(dl)}$.`
}
const forceQuestion = (spec: TensileSpec, mark: MarkKind) =>
  mark === 'max'
    ? T`Wie groß ist die Höchstkraft $F_m$ von Probe B?`
    : spec.yield.kind === 'ausgepraegt'
      ? T`Bei welcher Kraft beginnt Probe B zu fließen?`
      : T`Bei welcher Kraft erreicht Probe B ihre Dehngrenze?`
const PLACE: Readonly<Record<MarkKind, string>> = { max: 'bei ihrer Höchstkraft', streck: 'an dieser Stelle' }

type Wrong = { readonly rule: string; readonly value: Rational }

function valueStep(rng: Rng, spec: { id: string; title: string; question: string; value: Rational; unit: 'kN' | 'mm'; wrong: readonly Wrong[]; hint: string; detailed: string; short: string; established: string; figure: string }, focus?: string): GuidedStep {
  const latex = (r: Rational) => `${num(r)}${u(spec.unit)}`
  const wrong = tolerantWrongs(spec.value, spec.wrong, latex)
  return {
    id: spec.id,
    title: spec.title,
    question: spec.question,
    choices: wkChoices(rng, { key: latex(spec.value), content: `$${latex(spec.value)}$` }, wrong, focus),
    hint: spec.hint,
    explanation: { detailed: spec.detailed, short: spec.short },
    established: spec.established,
    cards: UMRECHNEN,
    figure: spec.figure,
  }
}

// Kraft von Probe B: Faktor des Querschnitts kS (bei Rundproben das Quadrat des Faktors der Durchmesser)
function forceStep(rng: Rng, spec: TensileSpec, mark: MarkKind, pair: Pair, fA: Rational, figure: string, focus?: string): { step: GuidedStep; value: Rational } {
  const { kS, kL } = pair
  const value = ratMul(kS, fA)
  const dRatio = pair.round ? ratDiv(rat(pair.b.d0!), rat(pair.a.d0!)) : null
  const wrong: Wrong[] = isOne(kS)
    ? [
        { rule: 'wk-zv-kv-vertauscht', value: ratMul(kL, fA) },
        { rule: 'wk-zv-kv-vertauscht', value: ratDiv(fA, kL) },
        // vierte Antwort, damit die richtige nicht immer in der Mitte liegt
        { rule: 'wk-zv-kv-quadrat', value: ratMul(ratMul(kL, kL), fA) },
      ]
    : [
        ...(dRatio ? [{ rule: 'wk-zv-kv-durchmesser', value: ratMul(dRatio, fA) }] : []),
        ...(isOne(kL) ? [] : [{ rule: 'wk-zv-kv-vertauscht', value: ratMul(kL, fA) }]),
        { rule: 'wk-zv-kv-gleich', value: fA },
        ...(dRatio ? [] : [{ rule: 'wk-zv-kv-quadrat', value: ratMul(ratMul(kS, kS), fA) }]),
        ...(isOne(kL) ? [] : [{ rule: 'wk-zv-kv-beide', value: ratMul(ratMul(kS, kL), fA) }]),
        { rule: 'wk-zv-kv-umgekehrt', value: ratDiv(fA, kS) },
      ]
  const why = isOne(kS)
    ? T`Beide Proben haben denselben Querschnitt. Gleicher Werkstoff heißt gleiche Spannung an derselben Stelle der Kurve, also mit $F = \sigma \cdot S_0$ auch dieselbe Kraft: $${kn(value)}$. Die andere Messlänge ändert nur die Verlängerung.`
    : T`Gleicher Werkstoff, also an derselben Stelle der Kurve dieselbe Spannung. Mit $F = \sigma \cdot S_0$ wächst die Kraft mit dem Querschnitt: ${dRatio ? T`Der Durchmesser ist ${factorWords(dRatio)} groß, die Fläche also $\left(${num(dRatio)}\right)^2 = ${num(kS)}$-mal so groß. ` : ''}$F_B = ${num(kS)} \cdot ${kn(fA)} ${eq(value)} ${kn(shown(value))}$.`
  const step = valueStep(
    rng,
    {
      id: 'kraft',
      title: 'Kraft von Probe B',
      question: forceQuestion(spec, mark),
      value,
      unit: 'kN',
      wrong,
      hint: T`Gleicher Werkstoff heißt gleiche Spannung $\sigma = \frac{F}{S_0}$. Welches Maß der Probe steckt in der Kraft?`,
      detailed: why,
      short: T`$F_B = ${num(kS)} \cdot F_A ${eq(value)} ${kn(shown(value))}$`,
      established: T`F_B = ${num(kS)} \cdot F_A ${eq(value)} ${kn(shown(value))}`,
      figure,
    },
    focus,
  )
  return { step, value }
}

// Verlängerung von Probe B: Faktor der Messlänge kL
function elongationStep(rng: Rng, mark: MarkKind, pair: Pair, dlA: Rational, figure: string, focus?: string): { step: GuidedStep; value: Rational } {
  const { kS, kL } = pair
  const value = ratMul(kL, dlA)
  const wrong: Wrong[] = isOne(kL)
    ? [
        { rule: 'wk-zv-kv-vertauscht', value: ratMul(kS, dlA) },
        { rule: 'wk-zv-kv-vertauscht', value: ratDiv(dlA, kS) },
        { rule: 'wk-zv-kv-quadrat', value: ratMul(ratMul(kS, kS), dlA) },
      ]
    : [
        ...(isOne(kS) ? [] : [{ rule: 'wk-zv-kv-vertauscht', value: ratMul(kS, dlA) }]),
        { rule: 'wk-zv-kv-gleich', value: dlA },
        { rule: 'wk-zv-kv-quadrat', value: ratMul(ratMul(kL, kL), dlA) },
        ...(isOne(kS) ? [] : [{ rule: 'wk-zv-kv-beide', value: ratMul(ratMul(kS, kL), dlA) }]),
        { rule: 'wk-zv-kv-umgekehrt', value: ratDiv(dlA, kL) },
      ]
  const why = isOne(kL)
    ? T`Beide Proben haben dieselbe Messlänge. An derselben Stelle der Kurve ist die Dehnung gleich, mit $\Delta L = \varepsilon \cdot L_0$ also auch die Verlängerung: $${mm(value)}$. Der andere Querschnitt ändert nur die Kraft.`
    : T`An derselben Stelle der Kurve ist die Dehnung gleich, und mit $\Delta L = \varepsilon \cdot L_0$ wächst die Verlängerung mit der Messlänge: $\Delta L_B = ${num(kL)} \cdot ${mm(dlA)} ${eq(value)} ${mm(shown(value))}$.${mark === 'max' ? ' Das gilt bis zur Höchstkraft; danach schnürt die Probe nur an einer Stelle ein.' : ''}`
  const step = valueStep(
    rng,
    {
      id: 'verlaengerung',
      title: 'Verlängerung von Probe B',
      question: T`Um wie viel ist die Messlänge von Probe B ${PLACE[mark]} länger?`,
      value,
      unit: 'mm',
      wrong,
      hint: T`Gleicher Werkstoff heißt gleiche Dehnung $\varepsilon = \frac{\Delta L}{L_0}$. Welches Maß der Probe steckt in der Verlängerung?`,
      detailed: why,
      short: T`$\Delta L_B = ${num(kL)} \cdot \Delta L_A ${eq(value)} ${mm(shown(value))}$`,
      established: T`\Delta L_B = ${num(kL)} \cdot \Delta L_A ${eq(value)} ${mm(shown(value))}`,
      figure,
    },
    focus,
  )
  return { step, value }
}

// ---------------------------------------------------------------- Proben

const AREAS = [20, 25, 40, 50, 60, 80, 100]
const LENGTHS = [40, 50, 60, 80, 100]
const FACTORS: readonly Rational[] = [rat(2), rat(3), rat(4), ratDiv(rat(1), rat(2))]
const half = (k: Rational) => ratCmp(k, rat(1)) < 0
const evenOk = (x: number, k: Rational) => !half(k) || x % 2 === 0

function sProbe(s0: number, l0: number): Probe {
  return { s0, l0 }
}

const areaText = (p: Probe) => (p.d0 !== undefined ? T`$d_0 = ${p.d0}${u('mm')}$` : T`$S_0 = ${p.s0}${u('mm^2')}$`)
const probeText = (p: Probe) => T`${areaText(p)}, $L_0 = ${p.l0}${u('mm')}$`

function onePair(rng: Rng): Pair {
  const k = rng.pick(FACTORS)
  const quer = rng.chance(0.5)
  const s0 = rng.pick(AREAS.filter((x) => !quer || evenOk(x, k)))
  const l0 = rng.pick(LENGTHS)
  const a = sProbe(s0, l0)
  const b = quer ? sProbe(Number(ratMul(k, rat(s0)).n) / Number(ratMul(k, rat(s0)).d), l0) : sProbe(s0, Number(ratMul(k, rat(l0)).n) / Number(ratMul(k, rat(l0)).d))
  return { a, b, kS: quer ? k : rat(1), kL: quer ? rat(1) : k, round: false }
}

function twoPair(rng: Rng): Pair {
  const kL = rng.pick(FACTORS)
  const l0 = rng.pick(LENGTHS)
  const lB = Number(ratMul(kL, rat(l0)).n) / Number(ratMul(kL, rat(l0)).d)
  if (rng.chance(0.5)) {
    // Rundproben: Durchmesser doppelt, halb oder anderthalbmal so groß
    const [dA, dB] = rng.pick([
      [5, 10],
      [6, 12],
      [8, 16],
      [10, 20],
      [12, 6],
      [16, 8],
      [4, 6],
      [8, 12],
      [10, 15],
    ] as const)
    const r = ratDiv(rat(dB), rat(dA))
    return { a: roundProbe(dA, l0), b: roundProbe(dB, lB), kS: ratMul(r, r), kL, round: true }
  }
  const kS = rng.pick(FACTORS.filter((k) => ratCmp(k, kL) !== 0))
  const s0 = rng.pick(AREAS.filter((x) => evenOk(x, kS)))
  return { a: sProbe(s0, l0), b: sProbe(Number(ratMul(kS, rat(s0)).n) / Number(ratMul(kS, rat(s0)).d), lB), kS, kL, round: false }
}

const ROUND_DIAMETERS = [6, 8, 10, 12, 14, 16, 20]

// ---------------------------------------------------------------- Aufgabe

type Built = { steps: GuidedStep[]; note: string; form: string; result: string; resultFigure: string }

function material(cls: TensileClass) {
  return cls === 'baustahl' ? 'demselben unlegierten Baustahl' : cls === 'verguetung' ? 'demselben Vergütungsstahl' : `derselben ${TENSILE_CLASS_NAMES[cls].name}`
}

function build(level: Level, rng: Rng, focus?: string): Built | null {
  const cls = rng.pick(TENSILE_CLASSES)
  const spec = randomSpec(rng, cls)
  const mark: MarkKind = rng.pick(['max', 'streck'] as const)
  const point = markPointOf(spec, mark)
  const specId = tensileSpecId(spec)
  if (level === 3) {
    const g = rng.pick(GAUGE_KINDS)
    const dA = rng.pick(ROUND_DIAMETERS)
    const dB = rng.pick(ROUND_DIAMETERS.filter((d) => Math.abs(d / dA - 1) >= 0.12))
    const f = ROUND_FACTOR[g]
    const a = roundProbe(dA, f * dA)
    const b = roundProbe(dB, f * dB)
    const r = ratDiv(rat(dB), rat(dA))
    const pair: Pair = { a, b, kS: ratMul(r, r), kL: r, round: true }
    const fA = shown(fromNumber((point.sigma * a.s0) / 1000))
    const dlA = shown(fromNumber((point.eps / 100) * a.l0))
    const figure = forceFigureId(specId, [a], mark)
    const gauge = roundGaugeStep(rng, dB, g, focus, figure, { question: T`Wie lang ist die Messlänge $L_0$ von Probe B?`, avoid: a.l0 })
    const force = forceStep(rng, spec, mark, pair, fA, figure, focus)
    const longer = elongationStep(rng, mark, pair, dlA, figure, focus)
    return {
      steps: [gauge.step, force.step, longer.step],
      note: T`Zwei Rundproben aus ${material(cls)} sind ${GAUGE_PLURAL[g]}: Probe A mit $d_0 = ${dA}${u('mm')}$, Probe B mit $d_0 = ${dB}${u('mm')}$. ${pointText(spec, mark, fA, dlA)}`,
      form: `proben:${g}:${mark}:${cls}`,
      result: T`$L_{0,B} = ${f * dB}${u('mm')}$, $F_B ${eq(force.value)} ${kn(shown(force.value))}$, $\Delta L_B ${eq(longer.value)} ${mm(shown(longer.value))}$`,
      resultFigure: forceFigureId(specId, [a, b], mark),
    }
  }
  const pair = level === 1 ? onePair(rng) : twoPair(rng)
  const fA = shown(fromNumber((point.sigma * pair.a.s0) / 1000))
  const dlA = shown(fromNumber((point.eps / 100) * pair.a.l0))
  const figure = forceFigureId(specId, [pair.a], mark)
  const intro = T`Zwei Proben aus ${material(cls)}: Probe A mit ${probeText(pair.a)}, Probe B mit ${probeText(pair.b)}. ${pointText(spec, mark, fA, dlA)}`
  const resultFigure = forceFigureId(specId, [pair.a, pair.b], mark)
  if (level === 1) {
    const asksForce = rng.chance(0.5)
    const built = asksForce ? forceStep(rng, spec, mark, pair, fA, figure, focus) : elongationStep(rng, mark, pair, dlA, figure, focus)
    const changed = isOne(pair.kS) ? 'laenge' : 'quer'
    return {
      steps: [built.step],
      note: intro,
      form: `eins:${changed}:${asksForce ? 'kraft' : 'verl'}:${mark}`,
      result: asksForce ? T`$F_B ${eq(built.value)} ${kn(shown(built.value))}$` : T`$\Delta L_B ${eq(built.value)} ${mm(shown(built.value))}$`,
      resultFigure,
    }
  }
  const force = forceStep(rng, spec, mark, pair, fA, figure, focus)
  const longer = elongationStep(rng, mark, pair, dlA, figure, focus)
  return {
    steps: [force.step, longer.step],
    note: intro,
    form: `beide:${pair.round ? 'rund' : 'flaeche'}:${mark}:${cls}`,
    result: T`$F_B ${eq(force.value)} ${kn(shown(force.value))}$, $\Delta L_B ${eq(longer.value)} ${mm(shown(longer.value))}$`,
    resultFigure,
  }
}

const INSTRUCTIONS: Readonly<Partial<Record<Level, string>>> = {
  1: 'Rechne auf die andere Probe um',
  2: 'Rechne Kraft und Verlängerung auf Probe B um',
  3: 'Vergleiche zwei Proportionalstäbe',
}

function convertTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 80 : 20); attempt++) {
    const built = build(level, rng, focus)
    if (!built || built.steps.some((s) => s.choices.length < 3)) continue
    if (focus && !built.steps.some((s) => stepShowsError(s, focus)) && attempt < 79) continue
    return {
      task: {
        ref,
        instruction: INSTRUCTIONS[level] ?? INSTRUCTIONS[1]!,
        note: built.note,
        steps: built.steps,
        cards: UMRECHNEN,
        resultText: built.result,
        resultFigure: built.resultFigure,
      },
      form: `zv-umrechnen:${level}:${built.form}`,
      substance: `umrechnen-${built.form.split(':')[0]}`,
    }
  }
  return null
}

export const ZUG_CONVERT_RULES: readonly string[] = [
  'wk-zv-kv-gleich',
  'wk-zv-kv-umgekehrt',
  'wk-zv-kv-vertauscht',
  'wk-zv-kv-beide',
  'wk-zv-kv-durchmesser',
  'wk-zv-kv-quadrat',
  'wk-zv-pr-lang-kurz',
  'wk-zv-pr-wurzel-d',
  'wk-zv-pr-radius',
  'wk-zv-pr-faktor-rund',
]

export const ZUG_CONVERT_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'zv-umrechnen',
    part: 'proben',
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: ZUG_CONVERT_RULES,
    generate: (level, rng, ref, focus) => convertTask(level, rng, ref, focus),
    example: (level, rng) => convertTask(level, rng, { level, seed: 1 }),
  },
]
