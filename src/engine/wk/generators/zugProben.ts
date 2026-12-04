import { tolerantWrongs } from '../../chem/generators/shared.ts'
import { stepShowsError } from '../../guided/match.ts'
import type { Choice, GuidedStep } from '../../guided/types.ts'
import { formatLatex, readNumber, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, rat, ratAdd, ratCmp, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { wkErrorRule } from '../errorRules.ts'
import { specimenFigureId } from '../figures.ts'
import { BOLTS_BY_RE, BOLT_CLASSES, type BoltClass, GAUGE_GENITIVE, GAUGE_INDEX, GAUGE_KINDS, GAUGE_NAMES, type GaugeKind, ROOT_FACTOR, ROUND_FACTOR, boltName, boltRe, boltRm, otherGauge } from '../specimen.ts'
import { TENSILE_CLASS_NAMES, type TensileClass } from '../tensile.ts'
import { type WkCalc, type WkGenerator, wkChoices } from './shared.ts'
import { areaStep } from './zugHooke.ts'

// Rechnungen „Proben und Schraubenklassen“ im Thema „Zugversuch“ (M5 Schritt 4b-1, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1):
// - zv-messlaenge (Rechenschema 8, Proportionalstab): Grundlagen rund (L₀ aus d₀ oder rückwärts d₀ aus L₀, kurz oder lang);
//   Vertiefung flach (S₀ = a₀ · b₀, dann L₀ = 5,65 · √S₀ bzw. 11,3 · √S₀) und rund über √S₀ (dann fast genau 5 · d₀);
//   Klausurniveau bruch (Flachprobe: S₀, L₀, dann A₅ bzw. A₁₀ aus L_u) und breite (rückwärts: wie breit für ein gewünschtes L₀).
// - zv-schraube (Rechenschema 9, Festigkeitsklasse x.y mit R_m = 100 · x, R_e = 10 · x · y): Grundlagen lesen (R_m oder R_e);
//   Vertiefung zurueck (Klasse aus R_m und R_e: erst x, dann y) und verhaeltnis (R_m, Streckgrenzenverhältnis y/10, R_e);
//   Klausurniveau last (größte Kraft ohne bleibende Verformung) und auswahl (welche Klasse trägt die Last?).
// Gerechnet wird mit den gezeigten Werten; jede falsche Antwort trägt ihren typischen Fehler (errorRulesProben.ts und
// errorRulesZug.ts). Kraft und Verlängerung anderer Proben rechnet zugUmrechnen.ts.

const T = String.raw
const PROBEN = ['wk-zv-proben']
const SCHRAUBEN = ['wk-zv-schrauben']
const HUNDRED = rat(100)
const THOUSAND = rat(1000)

const num = (r: Rational) => formatLatex(r)
const u = (unit: string) => T`\,\mathrm{${unit}}`
const shown = (r: Rational) => roundSignificant(r).value
const eq = (r: Rational) => (ratCmp(shown(r), r) === 0 ? '=' : T`\approx`)
const dec = (x: number | string) => readNumber(String(x))!
const fromNumber = (x: number) => readNumber(x.toPrecision(12))!
const sqrt = (r: Rational) => fromNumber(Math.sqrt(ratToNumber(r)))
const mm = (r: Rational) => `${num(r)}${u('mm')}`
// gegebene Länge ungerundet (L_u auf Zehntelmillimeter; mit drei Ziffern stünde 179,8 als 180 da)
const mmExact = (r: Rational) => `${formatLatex(r, { significant: 8 })}${u('mm')}`
const mm2 = (r: Rational) => `${num(r)}${u('mm^2')}`
const nmm = (r: Rational) => `${num(r)}${u('N/mm^2')}`
const kn = (r: Rational) => `${num(r)}${u('kN')}`
const pc = (r: Rational) => `${num(r)}${u('\\%')}`
const rootFactor = (g: GaugeKind) => dec(ROOT_FACTOR[g])
const rootText = (g: GaugeKind) => ROOT_FACTOR[g].replace('.', '{,}')

type NumberSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly value: Rational
  // Einheit in \mathrm (leer: Zahl ohne Einheit)
  readonly unit: string
  readonly wrong: readonly { readonly rule: string; readonly value: Rational }[]
  readonly hint: string
  readonly detailed: string
  readonly short: string
  readonly established: string
  readonly cards: readonly string[]
  readonly figure?: string
}

// Schritt mit einer Zahl als Antwort; falsche Werte nur positiv, mindestens 6 % daneben und 3 % auseinander (tolerantWrongs)
function numberStep(rng: Rng, spec: NumberSpec, focus?: string): GuidedStep {
  const latex = (r: Rational) => (spec.unit ? `${num(r)}${u(spec.unit)}` : num(r))
  const wrong = tolerantWrongs(
    spec.value,
    spec.wrong.filter((w) => ratCmp(w.value, rat(0)) > 0),
    latex,
  )
  return {
    id: spec.id,
    title: spec.title,
    question: spec.question,
    choices: wkChoices(rng, { key: latex(spec.value), content: `$${latex(spec.value)}$` }, wrong, focus),
    hint: spec.hint,
    explanation: { detailed: spec.detailed, short: spec.short },
    established: spec.established,
    cards: spec.cards,
    ...(spec.figure ? { figure: spec.figure } : {}),
  }
}

export type Built = { readonly steps: GuidedStep[]; readonly note: string; readonly form: string; readonly result: string; readonly figure?: string; readonly resultFigure?: string; readonly instruction: string }

// ================================================================ Messlänge des Proportionalstabs

const DIAMETERS = [4, 5, 6, 8, 10, 12, 14, 16, 20]
const THICKNESS = [2, 3, 4, 5, 6, 8, 10]
const WIDTHS = [10, 12, 15, 20, 25, 30, 40]

const gaugeHint = T`Kurzer Proportionalstab: $L_0 = 5\,d_0 = 5{,}65\sqrt{S_0}$, langer: $L_0 = 10\,d_0 = 11{,}3\sqrt{S_0}$.`

// Messlänge einer Rundprobe aus d₀ (auch für zugUmrechnen.ts: dort mit eigener Frage „von Probe B“ und ohne die Messlänge von A
// unter den falschen Antworten, avoid, sonst wäre sie eine vertretbare Antwort)
export function roundGaugeStep(
  rng: Rng,
  d0: number,
  g: GaugeKind,
  focus?: string,
  figure?: string,
  options: { question?: string; avoid?: number } = {},
): { step: GuidedStep; l0: Rational } {
  const f = ROUND_FACTOR[g]
  const l0 = rat(f * d0)
  const avoid = options.avoid
  const step = numberStep(
    rng,
    {
      id: 'messlaenge',
      title: 'Messlänge',
      question: options.question ?? T`Wie lang ist die Messlänge $L_0$ des ${GAUGE_GENITIVE[g]}?`,
      value: l0,
      unit: 'mm',
      wrong: [
        { rule: 'wk-zv-pr-lang-kurz', value: rat(ROUND_FACTOR[otherGauge(g)] * d0) },
        { rule: 'wk-zv-pr-wurzel-d', value: ratMul(rat(f), sqrt(rat(d0))) },
        { rule: 'wk-zv-pr-radius', value: ratDiv(rat(f * d0), rat(2)) },
        { rule: 'wk-zv-pr-faktor-rund', value: ratMul(rootFactor(g), rat(d0)) },
      ].filter((w) => avoid === undefined || Math.abs(ratToNumber(w.value) / avoid - 1) >= 0.03),
      hint: T`Bei einer Rundprobe hängt die Messlänge direkt am Durchmesser. ${gaugeHint}`,
      detailed: T`${g === 'kurz' ? 'Kurzer' : 'Langer'} Proportionalstab, Rundprobe: $L_0 = ${f}\,d_0 = ${f} \cdot ${d0}${u('mm')} = ${mm(l0)}$.`,
      short: T`$L_0 = ${f}\,d_0 = ${mm(l0)}$`,
      established: T`L_0 = ${f}\,d_0 = ${mm(l0)}`,
      cards: PROBEN,
      ...(figure ? { figure } : {}),
    },
    focus,
  )
  return { step, l0 }
}

function roundGauge(rng: Rng, focus?: string): Built {
  const d0 = rng.pick(DIAMETERS)
  const g = rng.pick(GAUGE_KINDS)
  const f = ROUND_FACTOR[g]
  const backwards = rng.chance(0.4)
  if (!backwards) {
    const { step } = roundGaugeStep(rng, d0, g, focus, specimenFigureId('rund', { d0, l0: '?' }))
    return {
      steps: [step],
      instruction: 'Berechne die Messlänge',
      note: T`Eine Rundprobe mit dem Durchmesser $d_0 = ${d0}${u('mm')}$ soll ein ${GAUGE_NAMES[g]} werden.`,
      form: `rund:vor:${g}`,
      result: T`$L_0 = ${f} \cdot ${d0}${u('mm')} = ${f * d0}${u('mm')}$`,
      resultFigure: specimenFigureId('rund', { d0, l0: f * d0 }),
    }
  }
  const l0 = f * d0
  const d = rat(d0)
  const step = numberStep(
    rng,
    {
      id: 'durchmesser',
      title: 'Durchmesser',
      question: T`Welchen Durchmesser $d_0$ hat die Probe?`,
      value: d,
      unit: 'mm',
      wrong: [
        { rule: 'wk-zv-pr-lang-kurz', value: ratDiv(rat(l0), rat(ROUND_FACTOR[otherGauge(g)])) },
        { rule: 'wk-zv-pr-umgestellt', value: rat(l0 * f) },
        { rule: 'wk-zv-pr-wurzel-d', value: ratMul(d, d) },
        { rule: 'wk-zv-pr-radius', value: ratMul(d, rat(2)) },
      ],
      hint: T`Stelle die Formel des Proportionalstabs nach $d_0$ um. ${gaugeHint}`,
      detailed: T`${g === 'kurz' ? 'Kurzer' : 'Langer'} Proportionalstab: $L_0 = ${f}\,d_0$, also $d_0 = \frac{L_0}{${f}} = \frac{${l0}${u('mm')}}{${f}} = ${mm(d)}$.`,
      short: T`$d_0 = \frac{L_0}{${f}} = ${mm(d)}$`,
      established: T`d_0 = \frac{L_0}{${f}} = ${mm(d)}`,
      cards: PROBEN,
      figure: specimenFigureId('rund', { d0: '?', l0 }),
    },
    focus,
  )
  return {
    steps: [step],
    instruction: 'Berechne den Durchmesser',
    note: T`Eine Rundprobe ist ein ${GAUGE_NAMES[g]} mit der Messlänge $L_0 = ${l0}${u('mm')}$.`,
    form: `rund:rueck:${g}`,
    result: T`$d_0 = ${d0}${u('mm')}$`,
    resultFigure: specimenFigureId('rund', { d0, l0 }),
  }
}

// Querschnitt einer Flachprobe
function flatAreaStep(rng: Rng, a0: number, b0: number, focus?: string, figure?: string): { step: GuidedStep; s0: Rational } {
  const s0 = rat(a0 * b0)
  const step = numberStep(
    rng,
    {
      id: 'querschnitt',
      title: 'Querschnitt',
      question: T`Wie groß ist der Querschnitt $S_0$ der Flachprobe in $\mathrm{mm^2}$?`,
      value: s0,
      unit: 'mm^2',
      wrong: [
        { rule: 'wk-zv-pr-umfang', value: rat(2 * (a0 + b0)) },
        { rule: 'wk-zv-pr-kreis', value: ratDiv(ratMul(fromNumber(Math.PI), rat(b0 * b0)), rat(4)) },
        { rule: 'wk-zv-pr-breite-quadrat', value: rat(b0 * b0) },
      ],
      hint: 'Der Querschnitt der Flachprobe ist ein Rechteck aus Dicke und Breite.',
      detailed: T`Rechteck: $S_0 = a_0 \cdot b_0 = ${a0}${u('mm')} \cdot ${b0}${u('mm')} = ${mm2(s0)}$.`,
      short: T`$S_0 = a_0 \cdot b_0 = ${mm2(s0)}$`,
      established: T`S_0 = a_0 \cdot b_0 = ${mm2(s0)}`,
      cards: PROBEN,
      ...(figure ? { figure } : {}),
    },
    focus,
  )
  return { step, s0 }
}

// Messlänge aus dem Querschnitt (Flach- oder Rundprobe); width: Breite der Flachprobe für den typischen Fehler 5 · b₀
function rootGaugeStep(rng: Rng, s0: Rational, g: GaugeKind, width: number | null, d0: number | null, focus?: string): { step: GuidedStep; l0: Rational } {
  const k = rootFactor(g)
  const root = sqrt(s0)
  const l0 = ratMul(k, root)
  const f = ROUND_FACTOR[g]
  const wrong = [
    ...(width !== null ? [{ rule: 'wk-zv-pr-breite', value: rat(f * width) }] : []),
    { rule: 'wk-zv-pr-ohne-wurzel', value: ratMul(k, s0) },
    { rule: 'wk-zv-pr-lang-kurz', value: ratMul(rootFactor(otherGauge(g)), root) },
    { rule: 'wk-zv-pr-faktor-rund', value: ratMul(rat(f), root) },
    ...(d0 !== null ? [{ rule: 'wk-zv-pr-wurzel-d', value: ratMul(k, sqrt(rat(d0))) }] : []),
  ]
  const s0T = width !== null ? `${num(s0)}${u('mm^2')}` : `${num(shown(s0))}${u('mm^2')}`
  const step = numberStep(
    rng,
    {
      id: 'messlaenge',
      title: 'Messlänge',
      question: T`Wie lang ist die Messlänge $L_0$ des ${GAUGE_GENITIVE[g]}?`,
      value: l0,
      unit: 'mm',
      wrong,
      hint: T`${width !== null ? 'Eine Flachprobe hat keinen Durchmesser; nimm die Form mit dem Querschnitt.' : 'Gefragt ist die Form mit dem Querschnitt.'} ${gaugeHint}`,
      detailed: T`$L_0 = ${rootText(g)}\sqrt{S_0} = ${rootText(g)} \cdot \sqrt{${s0T}} ${eq(l0)} ${mm(shown(l0))}$.${d0 !== null ? T` Das ist fast genau $${f}\,d_0 = ${f * d0}${u('mm')}$: Für Rundproben ergeben beide Formen dieselbe Messlänge.` : ''}`,
      short: T`$L_0 = ${rootText(g)}\sqrt{S_0} ${eq(l0)} ${mm(shown(l0))}$`,
      established: T`L_0 = ${rootText(g)}\sqrt{S_0} ${eq(l0)} ${mm(shown(l0))}`,
      cards: PROBEN,
    },
    focus,
  )
  return { step, l0 }
}

// Dicke und Breite einer Flachprobe: Breite mindestens das 2,5-fache der Dicke
function flatSize(rng: Rng): { a0: number; b0: number } {
  const b0 = rng.pick(WIDTHS)
  const a0 = rng.pick(THICKNESS.filter((a) => 2.5 * a <= b0))
  return { a0, b0 }
}

function flatGauge(rng: Rng, focus?: string): Built {
  const g = rng.pick(GAUGE_KINDS)
  if (rng.chance(0.35)) {
    // Rundprobe über den Querschnitt: Kreisfläche, dann 5,65 · √S₀ (fast genau 5 · d₀)
    const d0 = rng.pick(DIAMETERS.filter((d) => d >= 6))
    const area = areaStep(rng, rat(d0), focus)
    const gauge = rootGaugeStep(rng, shown(area.s0), g, null, d0, focus)
    return {
      steps: [{ ...area.step, figure: specimenFigureId('rund', { d0, l0: '?' }) }, gauge.step],
      instruction: 'Berechne die Messlänge über den Querschnitt',
      note: T`Eine Rundprobe mit $d_0 = ${d0}${u('mm')}$ soll ein ${GAUGE_NAMES[g]} werden. Rechne mit $L_0 = ${rootText(g)}\sqrt{S_0}$.`,
      form: `rund-wurzel:${g}`,
      result: T`$L_0 ${eq(gauge.l0)} ${mm(shown(gauge.l0))}$, fast genau $${ROUND_FACTOR[g]}\,d_0$`,
      resultFigure: specimenFigureId('rund', { d0, l0: ratToNumber(shown(gauge.l0)) }),
    }
  }
  const { a0, b0 } = flatSize(rng)
  const area = flatAreaStep(rng, a0, b0, focus, specimenFigureId('flach', { a0, b0, l0: '?' }))
  const gauge = rootGaugeStep(rng, area.s0, g, b0, null, focus)
  return {
    steps: [area.step, gauge.step],
    instruction: 'Berechne die Messlänge der Flachprobe',
    note: T`Eine Flachprobe mit der Dicke $a_0 = ${a0}${u('mm')}$ und der Breite $b_0 = ${b0}${u('mm')}$ soll ein ${GAUGE_NAMES[g]} werden.`,
    form: `flach:${g}`,
    result: T`$S_0 = ${mm2(area.s0)}$, $L_0 ${eq(gauge.l0)} ${mm(shown(gauge.l0))}$`,
    resultFigure: specimenFigureId('flach', { a0, b0, l0: ratToNumber(shown(gauge.l0)) }),
  }
}

// Bruchdehnung in % je Werkstoffgruppe (typisch, erfunden)
const A_RANGE: Readonly<Record<TensileClass, readonly [number, number]>> = { baustahl: [20, 34], verguetung: [10, 18], aluminium: [9, 20], titan: [9, 16] }
const MATERIALS: readonly TensileClass[] = ['baustahl', 'verguetung', 'aluminium', 'titan']
const fromMaterial = (cls: TensileClass) => (cls === 'baustahl' ? 'aus unlegiertem Baustahl' : cls === 'verguetung' ? 'aus einem Vergütungsstahl' : `aus einer ${TENSILE_CLASS_NAMES[cls].name}`)

function flatFracture(rng: Rng, focus?: string): Built {
  const g = rng.pick(GAUGE_KINDS)
  const cls = rng.pick(MATERIALS)
  const { a0, b0 } = flatSize(rng)
  const area = flatAreaStep(rng, a0, b0, focus, specimenFigureId('flach', { a0, b0, l0: '?' }))
  const gauge = rootGaugeStep(rng, area.s0, g, b0, null, focus)
  // gerechnet wird mit der gezeigten Messlänge (drei Ziffern), so wie im Schritt davor
  const l0 = shown(gauge.l0)
  const [lo, hi] = A_RANGE[cls]
  const lu = dec(Math.round(ratToNumber(l0) * (1 + rng.int(lo, hi) / 100) * 10) / 10)
  const dl = ratSub(lu, l0)
  const a = ratMul(ratDiv(dl, l0), HUNDRED)
  const sym = `A_{${GAUGE_INDEX[g]}}`
  const elongation = numberStep(
    rng,
    {
      id: 'bruchdehnung',
      title: 'Bruchdehnung',
      question: T`Wie groß ist die Bruchdehnung $${sym}$ in Prozent?`,
      value: a,
      unit: '\\%',
      wrong: [
        { rule: 'wk-zv-neue-laenge', value: ratMul(ratDiv(lu, l0), HUNDRED) },
        { rule: 'wk-zv-mw-a-lu', value: ratMul(ratDiv(dl, lu), HUNDRED) },
        { rule: 'wk-zv-dehnung-zahl', value: ratDiv(dl, l0) },
        { rule: 'wk-zv-dehnung-kehrwert', value: ratMul(ratDiv(l0, dl), HUNDRED) },
      ],
      hint: T`$L_u - L_0$ ist die bleibende Verlängerung der Messlänge. Worauf bezieht man sie, und wie kommt man auf Prozent?`,
      detailed: T`$${sym} = \frac{L_u - L_0}{L_0} \cdot 100\,\% = \frac{${mmExact(lu)} - ${mm(l0)}}{${mm(l0)}} \cdot 100\,\% ${eq(a)} ${pc(shown(a))}$. Der Index ${GAUGE_INDEX[g]} sagt, dass die Probe ein ${GAUGE_NAMES[g]} war; nur so lässt sich die Bruchdehnung mit anderen Proben vergleichen.`,
      short: T`$${sym} = \frac{L_u - L_0}{L_0} \cdot 100\,\% ${eq(a)} ${pc(shown(a))}$`,
      established: T`${sym} = \frac{L_u - L_0}{L_0} \cdot 100\,\% ${eq(a)} ${pc(shown(a))}`,
      cards: PROBEN,
    },
    focus,
  )
  return {
    steps: [area.step, gauge.step, elongation],
    instruction: 'Messlänge und Bruchdehnung der Flachprobe',
    note: T`Eine Flachprobe ${fromMaterial(cls)} ($a_0 = ${a0}${u('mm')}$, $b_0 = ${b0}${u('mm')}$) ist ein ${GAUGE_NAMES[g]}. Nach dem Bruch liegen die Marken der Messlänge $L_u = ${mmExact(lu)}$ auseinander.`,
    form: `bruch:${g}:${cls}`,
    result: T`$L_0 ${eq(gauge.l0)} ${mm(l0)}$, $${sym} ${eq(a)} ${pc(shown(a))}$`,
    resultFigure: specimenFigureId('flach', { a0, b0, l0: ratToNumber(l0) }),
  }
}

// rückwärts: Wie breit muss eine Flachprobe sein, damit sie bei gegebener Dicke ein Proportionalstab mit L₀ wird?
function flatWidth(rng: Rng, focus?: string): Built {
  const g = rng.pick(GAUGE_KINDS)
  const { a0, b0: target } = flatSize(rng)
  const l0 = Math.round(Number(ROOT_FACTOR[g]) * Math.sqrt(a0 * target))
  const k = rootFactor(g)
  const s0 = ratMul(ratDiv(rat(l0), k), ratDiv(rat(l0), k))
  const s0s = shown(s0)
  const f = ROUND_FACTOR[g]
  const area = numberStep(
    rng,
    {
      id: 'querschnitt',
      title: 'Querschnitt',
      question: T`Welchen Querschnitt $S_0$ braucht die Probe für diese Messlänge?`,
      value: s0,
      unit: 'mm^2',
      wrong: [
        { rule: 'wk-zv-pr-ohne-wurzel', value: ratDiv(rat(l0), k) },
        { rule: 'wk-zv-pr-lang-kurz', value: ratMul(ratDiv(rat(l0), rootFactor(otherGauge(g))), ratDiv(rat(l0), rootFactor(otherGauge(g)))) },
        { rule: 'wk-zv-pr-faktor-rund', value: ratMul(ratDiv(rat(l0), rat(f)), ratDiv(rat(l0), rat(f))) },
      ],
      hint: T`Stelle $L_0 = ${rootText(g)}\sqrt{S_0}$ nach $S_0$ um: erst durch den Faktor teilen, dann quadrieren.`,
      detailed: T`$\sqrt{S_0} = \frac{L_0}{${rootText(g)}}$, also $S_0 = \left(\frac{${l0}${u('mm')}}{${rootText(g)}}\right)^2 ${eq(s0)} ${mm2(s0s)}$.`,
      short: T`$S_0 = \left(\frac{L_0}{${rootText(g)}}\right)^2 ${eq(s0)} ${mm2(s0s)}$`,
      established: T`S_0 = \left(\frac{L_0}{${rootText(g)}}\right)^2 ${eq(s0)} ${mm2(s0s)}`,
      cards: PROBEN,
      figure: specimenFigureId('flach', { a0, l0 }),
    },
    focus,
  )
  // gerechnet mit dem gezeigten Querschnitt
  const b0 = ratDiv(s0s, rat(a0))
  const width = numberStep(
    rng,
    {
      id: 'breite',
      title: 'Breite',
      question: T`Wie breit muss die Probe sein? Gib $b_0$ in mm an.`,
      value: b0,
      unit: 'mm',
      wrong: [
        { rule: 'wk-zv-pr-breite', value: ratDiv(rat(l0), rat(f)) },
        { rule: 'wk-zv-pr-breite-quadrat', value: sqrt(s0s) },
        { rule: 'wk-zv-pr-umgestellt', value: ratMul(s0s, rat(a0)) },
      ],
      hint: T`Der Querschnitt ist $S_0 = a_0 \cdot b_0$; die Dicke ist gegeben.`,
      detailed: T`$b_0 = \frac{S_0}{a_0} = \frac{${mm2(s0s)}}{${a0}${u('mm')}} ${eq(b0)} ${mm(shown(b0))}$.`,
      short: T`$b_0 = \frac{S_0}{a_0} ${eq(b0)} ${mm(shown(b0))}$`,
      established: T`b_0 = \frac{S_0}{a_0} ${eq(b0)} ${mm(shown(b0))}`,
      cards: PROBEN,
    },
    focus,
  )
  return {
    steps: [area, width],
    instruction: 'Lege die Breite der Flachprobe fest',
    note: T`Aus einem Blech der Dicke $a_0 = ${a0}${u('mm')}$ soll eine Flachprobe werden, die ein ${GAUGE_NAMES[g]} mit $L_0 = ${l0}${u('mm')}$ ist.`,
    form: `breite:${g}`,
    result: T`$S_0 ${eq(s0)} ${mm2(s0s)}$, $b_0 ${eq(b0)} ${mm(shown(b0))}$`,
    resultFigure: specimenFigureId('flach', { a0, b0: ratToNumber(shown(b0)), l0 }),
  }
}

// ================================================================ Festigkeitsklassen von Schrauben

const BOLT_CONTEXTS: readonly { readonly id: string; readonly text: string }[] = [
  { id: 'kopf', text: 'Auf dem Kopf einer Schraube steht @K.' },
  { id: 'sechskant', text: 'Eine Sechskantschraube trägt die Festigkeitsklasse @K.' },
  { id: 'verbindung', text: 'Für eine Verbindung sind Schrauben der Festigkeitsklasse @K vorgesehen.' },
  { id: 'katalog', text: 'Im Katalog steht bei einer Zylinderschraube: Festigkeitsklasse @K.' },
  { id: 'flansch', text: 'Ein Flansch wird mit Schrauben der Klasse @K verschraubt.' },
]

const boltHint = T`In der Klasse $x.y$ zählt die erste Zahl die Zugfestigkeit in Hundertern $\mathrm{N/mm^2}$, die zweite das Verhältnis $\frac{R_e}{R_m}$ in Zehnteln.`
// Klasse als Zahl gelesen (x.y mal 100), z. B. 8.8 → 880
const asNumber = (c: BoltClass) => ratAdd(rat(100 * c.x), rat(10 * c.y))

function rmStep(rng: Rng, c: BoltClass, focus?: string): GuidedStep {
  const rm = rat(boltRm(c))
  return numberStep(
    rng,
    {
      id: 'zugfestigkeit',
      title: 'Zugfestigkeit',
      question: T`Welche Zugfestigkeit $R_m$ hat die Schraube?`,
      value: rm,
      unit: 'N/mm^2',
      wrong: [
        { rule: 'wk-zv-sk-zahl', value: asNumber(c) },
        { rule: 'wk-zv-sk-vertauscht', value: rat(boltRe(c)) },
        { rule: 'wk-zv-sk-faktor', value: rat(10 * c.x) },
      ],
      hint: boltHint,
      detailed: T`Die erste Zahl der Klasse ${boltName(c)} ist ${c.x}: $R_m = 100 \cdot ${c.x}${u('N/mm^2')} = ${nmm(rm)}$.`,
      short: T`$R_m = 100 \cdot x = ${nmm(rm)}$`,
      established: T`R_m = 100 \cdot ${c.x}${u('N/mm^2')} = ${nmm(rm)}`,
      cards: SCHRAUBEN,
    },
    focus,
  )
}

function reStep(rng: Rng, c: BoltClass, focus?: string): GuidedStep {
  const re = rat(boltRe(c))
  return numberStep(
    rng,
    {
      id: 'streckgrenze',
      title: 'Streckgrenze',
      question: T`Welche Streckgrenze $R_e$ hat die Schraube?`,
      value: re,
      unit: 'N/mm^2',
      wrong: [
        { rule: 'wk-zv-sk-zahl', value: asNumber(c) },
        { rule: 'wk-zv-sk-vertauscht', value: rat(boltRm(c)) },
        { rule: 'wk-zv-sk-faktor', value: rat(c.x * c.y) },
        { rule: 'wk-zv-sk-kehrwert', value: ratDiv(rat(boltRm(c) * 10), rat(c.y)) },
      ],
      hint: boltHint,
      detailed: T`Klasse ${boltName(c)}: $R_m = 100 \cdot ${c.x}${u('N/mm^2')} = ${boltRm(c)}${u('N/mm^2')}$, und die Streckgrenze ist der Anteil $\frac{${c.y}}{10}$ davon: $R_e = 10 \cdot x \cdot y = 10 \cdot ${c.x} \cdot ${c.y}${u('N/mm^2')} = ${nmm(re)}$.`,
      short: T`$R_e = 10 \cdot x \cdot y = ${nmm(re)}$`,
      established: T`R_e = 10 \cdot ${c.x} \cdot ${c.y}${u('N/mm^2')} = ${nmm(re)}`,
      cards: SCHRAUBEN,
    },
    focus,
  )
}

const boltNote = (rng: Rng, c: BoltClass) => {
  const ctx = rng.pick(BOLT_CONTEXTS)
  return { id: ctx.id, text: ctx.text.replace('@K', boltName(c)) }
}

function boltRead(rng: Rng, focus?: string): Built {
  const c = rng.pick(BOLT_CLASSES)
  const ctx = boltNote(rng, c)
  const asksRe = rng.chance(0.5)
  const step = asksRe ? reStep(rng, c, focus) : rmStep(rng, c, focus)
  return {
    steps: [step],
    instruction: asksRe ? 'Lies die Streckgrenze aus der Klasse' : 'Lies die Zugfestigkeit aus der Klasse',
    note: ctx.text,
    form: `lesen:${asksRe ? 're' : 'rm'}:${ctx.id}`,
    result: T`Klasse ${boltName(c)}: $R_m = ${boltRm(c)}${u('N/mm^2')}$, $R_e = ${boltRe(c)}${u('N/mm^2')}$`,
  }
}

export function boltBackwards(rng: Rng, focus?: string): Built {
  const c = rng.pick(BOLT_CLASSES)
  const [rm, re] = [rat(boltRm(c)), rat(boltRe(c))]
  const first = numberStep(
    rng,
    {
      id: 'erste-zahl',
      title: 'Erste Zahl',
      question: 'Welche erste Zahl $x$ hat die Klasse?',
      value: rat(c.x),
      unit: '',
      wrong: [
        { rule: 'wk-zv-sk-vertauscht', value: ratDiv(re, HUNDRED) },
        { rule: 'wk-zv-sk-faktor', value: ratDiv(rm, rat(10)) },
        { rule: 'wk-zv-sk-faktor', value: ratDiv(rm, rat(1000)) },
      ],
      hint: T`Die erste Zahl hängt nur an einem der beiden Kennwerte: $R_m = 100 \cdot x$.`,
      detailed: T`$x = \frac{R_m}{100} = \frac{${boltRm(c)}}{100} = ${c.x}$.`,
      short: T`$x = \frac{R_m}{100} = ${c.x}$`,
      established: T`x = \frac{R_m}{100} = ${c.x}`,
      cards: SCHRAUBEN,
    },
    focus,
  )
  const second = numberStep(
    rng,
    {
      id: 'zweite-zahl',
      title: 'Zweite Zahl',
      question: 'Welche zweite Zahl $y$ hat die Klasse?',
      value: rat(c.y),
      unit: '',
      wrong: [
        { rule: 'wk-zv-sk-y-streck', value: ratDiv(re, HUNDRED) },
        { rule: 'wk-zv-sk-y-zehntel', value: ratDiv(re, rm) },
        { rule: 'wk-zv-sk-kehrwert', value: ratDiv(ratMul(rm, rat(10)), re) },
        // ganze Zahl wie die richtige (sonst verriete die einzige ganze Zahl die Antwort)
        { rule: 'wk-zv-sk-y-rest', value: ratDiv(ratMul(ratSub(rm, re), rat(10)), rm) },
      ],
      hint: T`Die zweite Zahl ist das Streckgrenzenverhältnis $\frac{R_e}{R_m}$, mal 10 genommen.`,
      detailed: T`$y = 10 \cdot \frac{R_e}{R_m} = 10 \cdot \frac{${boltRe(c)}}{${boltRm(c)}} = ${c.y}$. Die Schraube hat also die Klasse ${boltName(c)}.`,
      short: T`$y = 10 \cdot \frac{R_e}{R_m} = ${c.y}$`,
      established: T`y = 10 \cdot \frac{R_e}{R_m} = ${c.y}`,
      cards: SCHRAUBEN,
    },
    focus,
  )
  const where = rng.pick([
    { id: 'pruefung', text: T`Für eine Schraube aus Stahl gelten $R_m = ${nmm(rm)}$ und $R_e = ${nmm(re)}$.` },
    { id: 'anforderung', text: T`Eine Schraube soll die Zugfestigkeit $R_m = ${nmm(rm)}$ und die Streckgrenze $R_e = ${nmm(re)}$ haben.` },
  ])
  return {
    steps: [first, second],
    instruction: 'Bestimme die Festigkeitsklasse',
    note: `${where.text} Welche Festigkeitsklasse $x.y$ steht auf ihrem Kopf?`,
    form: `zurueck:${where.id}:${c.x >= 8 ? 'hoch' : 'niedrig'}`,
    result: `Klasse ${boltName(c)}`,
  }
}

function boltRatio(rng: Rng, focus?: string): Built {
  const c = rng.pick(BOLT_CLASSES)
  const ctx = boltNote(rng, c)
  const ratio = ratDiv(rat(c.y), rat(10))
  const ratioStep = numberStep(
    rng,
    {
      id: 'verhaeltnis',
      title: 'Streckgrenzenverhältnis',
      question: T`Wie groß ist das Streckgrenzenverhältnis $\frac{R_e}{R_m}$ der Schraube?`,
      value: ratio,
      unit: '',
      wrong: [
        { rule: 'wk-zv-sk-y-zehntel', value: rat(c.y) },
        { rule: 'wk-zv-sk-kehrwert', value: ratDiv(rat(10), rat(c.y)) },
        { rule: 'wk-zv-sk-vertauscht', value: ratDiv(rat(c.x), rat(10)) },
      ],
      hint: 'Die zweite Zahl der Klasse nennt das Verhältnis in Zehnteln.',
      detailed: T`Die zweite Zahl ist ${c.y}: $\frac{R_e}{R_m} = \frac{${c.y}}{10} = ${num(ratio)}$. Die Streckgrenze liegt also bei ${c.y * 10} % der Zugfestigkeit.`,
      short: T`$\frac{R_e}{R_m} = \frac{y}{10} = ${num(ratio)}$`,
      established: T`\frac{R_e}{R_m} = \frac{${c.y}}{10} = ${num(ratio)}`,
      cards: SCHRAUBEN,
    },
    focus,
  )
  const re = rat(boltRe(c))
  const fromRatio = numberStep(
    rng,
    {
      id: 'streckgrenze',
      title: 'Streckgrenze',
      question: T`Welche Streckgrenze $R_e$ folgt daraus?`,
      value: re,
      unit: 'N/mm^2',
      wrong: [
        { rule: 'wk-zv-sk-zahl', value: asNumber(c) },
        { rule: 'wk-zv-sk-kehrwert', value: ratDiv(rat(boltRm(c)), ratio) },
        { rule: 'wk-zv-sk-faktor', value: rat(c.x * c.y) },
      ],
      hint: T`Die Streckgrenze ist der Anteil $\frac{R_e}{R_m}$ von $R_m$.`,
      detailed: T`$R_e = \frac{R_e}{R_m} \cdot R_m = ${num(ratio)} \cdot ${boltRm(c)}${u('N/mm^2')} = ${nmm(re)}$, dasselbe wie $10 \cdot x \cdot y$.`,
      short: T`$R_e = ${num(ratio)} \cdot R_m = ${nmm(re)}$`,
      established: T`R_e = ${num(ratio)} \cdot R_m = ${nmm(re)}`,
      cards: SCHRAUBEN,
    },
    focus,
  )
  return {
    steps: [rmStep(rng, c, focus), ratioStep, fromRatio],
    instruction: 'Werte der Festigkeitsklasse',
    note: ctx.text,
    form: `verhaeltnis:${ctx.id}`,
    result: T`$R_m = ${boltRm(c)}${u('N/mm^2')}$, $\frac{R_e}{R_m} = ${num(ratio)}$, $R_e = ${nmm(re)}$`,
  }
}

// tragende Querschnitte von Schraubenschäften in mm² (glatte, erfundene Werte in typischer Größe)
const BOLT_AREAS = [20, 36, 58, 84, 115, 157, 192, 245, 303]

// Größte Kraft einer Schraube der Klasse c mit dem Querschnitt s0, gerechnet mit der Streckgrenze re (in der Klausuraufgabe 3 auch
// mit einer eigenen, falsch gelesenen Streckgrenze: Folgefehler)
export function boltForceStep(rng: Rng, c: BoltClass, s0: Rational, re: Rational, focus?: string): GuidedStep {
  const f = ratDiv(ratMul(re, s0), THOUSAND)
  return numberStep(
    rng,
    {
      id: 'kraft',
      title: 'Größte Kraft',
      // bei den Klassen ab 8.8 ist R_e die Dehngrenze R_p0,2 (dort bleiben schon 0,2 %): darum „bis zur Streckgrenze“, nicht „ohne jede
      // bleibende Verformung“
      question: T`Welche Zugkraft $F$ darf die Schraube höchstens tragen, damit die Spannung im Schaft ihre Streckgrenze nicht überschreitet? Gib sie in kN an.`,
      value: f,
      unit: 'kN',
      wrong: [
        { rule: 'wk-zv-rm-statt-re', value: ratDiv(ratMul(rat(boltRm(c)), s0), THOUSAND) },
        { rule: 'wk-zv-kn', value: ratMul(re, s0) },
        { rule: 'wk-zv-kehrwert', value: ratDiv(re, s0) },
      ],
      hint: T`Die Spannung darf höchstens die Streckgrenze erreichen. Stelle $\sigma = \frac{F}{S_0}$ nach $F$ um und achte auf kN.`,
      // Produkt genau (ganze Zahl ohne Zehnerpotenz), sonst stünde „=“ vor einem gerundeten Wert
      detailed: T`$F = R_e \cdot S_0 = ${nmm(re)} \cdot ${mm2(s0)} = ${formatLatex(ratMul(re, s0), { significant: 8, scientific: false })}${u('N')} ${eq(f)} ${kn(shown(f))}$.`,
      short: T`$F = R_e \cdot S_0 ${eq(f)} ${kn(shown(f))}$`,
      established: T`F = R_e \cdot S_0 ${eq(f)} ${kn(shown(f))}`,
      cards: SCHRAUBEN,
    },
    focus,
  )
}

// Aufgabe „Wie viel trägt die Schraube?“ mit Klasse und Querschnitt (für die Folgefehler der Klausuraufgabe 3)
export function boltLoadParts(rng: Rng, focus?: string): { built: Built; c: BoltClass; s0: Rational } {
  const c = rng.pick(BOLT_CLASSES)
  const s0 = rat(rng.pick(BOLT_AREAS))
  const re = rat(boltRe(c))
  const f = ratDiv(ratMul(re, s0), THOUSAND)
  const force = boltForceStep(rng, c, s0, re, focus)
  const ctx = boltNote(rng, c)
  return {
    built: {
      steps: [reStep(rng, c, focus), force],
      instruction: 'Wie viel trägt die Schraube?',
      note: T`${ctx.text} Ihr tragender Querschnitt ist $S_0 = ${mm2(s0)}$.`,
      form: `last:${c.x >= 8 ? 'hoch' : 'niedrig'}:${ctx.id}`,
      result: T`$R_e = ${nmm(re)}$, $F ${eq(f)} ${kn(shown(f))}$`,
    },
    c,
    s0,
  }
}

const boltLoad = (rng: Rng, focus?: string): Built => boltLoadParts(rng, focus).built

// Fehler, wenn man Klasse c für ausreichend hält, obwohl R_e < σ (Reihenfolge der Prüfung: erst R_m, dann die Klasse als Zahl)
export function boltMixup(c: BoltClass, sigma: number): string {
  if (boltRm(c) >= sigma) return 'wk-zv-sk-nach-rm'
  if (ratToNumber(asNumber(c)) >= sigma) return 'wk-zv-sk-zahl'
  return 'wk-zv-sk-zu-schwach'
}

const apart = (a: number, b: number) => Math.abs(a / b - 1) >= 0.03

function boltChoice(rng: Rng, focus?: string): Built | null {
  // die Zielklasse braucht schwächere Klassen als falsche Antworten (mindestens zwei)
  const index = rng.int(2, BOLTS_BY_RE.length - 1)
  const target = BOLTS_BY_RE[index]
  const below = BOLTS_BY_RE.filter((c) => boltRe(c) < boltRe(target))
  const top = boltRe(target)
  const floor = Math.max(...below.map(boltRe))
  const s0 = rat(rng.pick(BOLT_AREAS))
  const wish = floor + (top - floor) * (0.3 + 0.55 * rng.next())
  const f = shown(ratDiv(ratMul(fromNumber(wish), s0), THOUSAND))
  const sigma = ratDiv(ratMul(f, THOUSAND), s0)
  const sig = ratToNumber(sigma)
  if (!(sig > floor && sig <= top && apart(sig, floor) && apart(sig, top))) return null
  // falsche Klassen: je Fehler eine, dann die nächstschwächeren
  const weaker = [...below].reverse()
  const picked: BoltClass[] = []
  for (const rule of ['wk-zv-sk-nach-rm', 'wk-zv-sk-zahl', 'wk-zv-sk-zu-schwach']) {
    const c = weaker.find((w) => !picked.includes(w) && boltMixup(w, sig) === rule)
    if (c) picked.push(c)
  }
  for (const w of weaker) if (picked.length < 3 && !picked.includes(w)) picked.push(w)
  const wrongs = picked.slice(0, 3)
  if (wrongs.length < 2) return null
  const choices: Choice[] = rng.shuffle([
    { id: 'richtig', content: `Klasse ${boltName(target)}`, correct: true },
    ...wrongs.map((w, i) => {
      const rule = boltMixup(w, sig)
      return { id: `falsch-${i + 1}`, content: `Klasse ${boltName(w)}`, correct: false, errorRuleId: rule, whyWrong: wkErrorRule(rule).why }
    }),
  ])
  const all = [target, ...wrongs].sort((a, b) => boltRe(a) - boltRe(b))
  const stress = numberStep(
    rng,
    {
      id: 'spannung',
      title: 'Spannung',
      question: T`Welche Spannung $\sigma$ entsteht im Schaft?`,
      value: sigma,
      unit: 'N/mm^2',
      wrong: [
        { rule: 'wk-zv-kn', value: ratDiv(f, s0) },
        { rule: 'wk-zv-kehrwert', value: ratDiv(s0, ratMul(f, THOUSAND)) },
        { rule: 'wk-zv-produkt', value: ratMul(ratMul(f, THOUSAND), s0) },
      ],
      hint: 'Spannung ist Kraft je Fläche. In welcher Einheit muss die Kraft stehen, damit $\\mathrm{N/mm^2}$ herauskommt?',
      detailed: T`$\sigma = \frac{F}{S_0} = \frac{${num(ratMul(f, THOUSAND))}${u('N')}}{${mm2(s0)}} ${eq(sigma)} ${nmm(shown(sigma))}$.`,
      short: T`$\sigma = \frac{F}{S_0} ${eq(sigma)} ${nmm(shown(sigma))}$`,
      established: T`\sigma = \frac{F}{S_0} ${eq(sigma)} ${nmm(shown(sigma))}`,
      cards: SCHRAUBEN,
    },
    focus,
  )
  const choose: GuidedStep = {
    id: 'klasse',
    title: 'Klasse wählen',
    question: 'Bei welcher dieser Klassen bleibt die Spannung unter der Streckgrenze?',
    choices,
    hint: T`Vergleiche die Spannung mit der Streckgrenze jeder Klasse, $R_e = 10 \cdot x \cdot y$.`,
    explanation: {
      detailed: `Damit die Schraube nicht fließt, muss die Streckgrenze mindestens so groß sein wie die Spannung. ${all.map((c) => T`Klasse ${boltName(c)}: $R_e = ${boltRe(c)}${u('N/mm^2')}$`).join(', ')}. Nur Klasse ${boltName(target)} liegt darüber.`,
      short: T`Klasse ${boltName(target)}: $R_e = ${boltRe(target)}${u('N/mm^2')} \ge \sigma$.`,
    },
    established: T`\text{Klasse ${boltName(target)}}`,
    cards: SCHRAUBEN,
  }
  return {
    steps: [stress, choose],
    instruction: 'Wähle die Festigkeitsklasse',
    note: T`Eine Schraube mit dem tragenden Querschnitt $S_0 = ${mm2(s0)}$ soll die Zugkraft $F = ${kn(f)}$ tragen.`,
    form: `auswahl:${boltName(target)}`,
    result: T`$\sigma ${eq(sigma)} ${nmm(shown(sigma))}$: Klasse ${boltName(target)} mit $R_e = ${boltRe(target)}${u('N/mm^2')}$`,
  }
}

// ================================================================ Aufgaben

type Sub = { readonly id: string; readonly build: (rng: Rng, focus?: string) => Built | null; readonly rules: readonly string[] }

const GAUGE_SUBS: Readonly<Record<1 | 2 | 3, readonly Sub[]>> = {
  1: [{ id: 'rund', build: roundGauge, rules: ['wk-zv-pr-lang-kurz', 'wk-zv-pr-wurzel-d', 'wk-zv-pr-radius', 'wk-zv-pr-faktor-rund', 'wk-zv-pr-umgestellt'] }],
  2: [{ id: 'flach', build: flatGauge, rules: ['wk-zv-pr-umfang', 'wk-zv-pr-kreis', 'wk-zv-pr-breite-quadrat', 'wk-zv-pr-breite', 'wk-zv-pr-ohne-wurzel', 'wk-zv-pr-lang-kurz', 'wk-zv-pr-faktor-rund', 'wk-zv-pr-wurzel-d', 'wk-zv-kreis-ohne-4', 'wk-zv-kreis-umfang', 'wk-zv-kreis-radius'] }],
  3: [
    { id: 'bruch', build: flatFracture, rules: ['wk-zv-pr-umfang', 'wk-zv-pr-kreis', 'wk-zv-pr-breite-quadrat', 'wk-zv-pr-breite', 'wk-zv-pr-ohne-wurzel', 'wk-zv-pr-lang-kurz', 'wk-zv-pr-faktor-rund', 'wk-zv-neue-laenge', 'wk-zv-mw-a-lu', 'wk-zv-dehnung-zahl', 'wk-zv-dehnung-kehrwert'] },
    { id: 'breite', build: flatWidth, rules: ['wk-zv-pr-ohne-wurzel', 'wk-zv-pr-lang-kurz', 'wk-zv-pr-faktor-rund', 'wk-zv-pr-breite', 'wk-zv-pr-breite-quadrat', 'wk-zv-pr-umgestellt'] },
  ],
}

const BOLT_SUBS: Readonly<Record<1 | 2 | 3, readonly Sub[]>> = {
  1: [{ id: 'lesen', build: boltRead, rules: ['wk-zv-sk-zahl', 'wk-zv-sk-vertauscht', 'wk-zv-sk-faktor', 'wk-zv-sk-kehrwert'] }],
  2: [
    { id: 'zurueck', build: boltBackwards, rules: ['wk-zv-sk-vertauscht', 'wk-zv-sk-faktor', 'wk-zv-sk-y-streck', 'wk-zv-sk-y-zehntel', 'wk-zv-sk-kehrwert', 'wk-zv-sk-y-rest'] },
    { id: 'verhaeltnis', build: boltRatio, rules: ['wk-zv-sk-zahl', 'wk-zv-sk-vertauscht', 'wk-zv-sk-faktor', 'wk-zv-sk-y-zehntel', 'wk-zv-sk-kehrwert'] },
  ],
  3: [
    { id: 'last', build: boltLoad, rules: ['wk-zv-sk-zahl', 'wk-zv-sk-vertauscht', 'wk-zv-sk-faktor', 'wk-zv-sk-kehrwert', 'wk-zv-rm-statt-re', 'wk-zv-kn', 'wk-zv-kehrwert'] },
    { id: 'auswahl', build: boltChoice, rules: ['wk-zv-sk-nach-rm', 'wk-zv-sk-zahl', 'wk-zv-sk-zu-schwach', 'wk-zv-kn', 'wk-zv-kehrwert', 'wk-zv-produkt'] },
  ],
}

// Aufgabe einer Rechenart: Untertyp nach Zufall (beim gezielten Üben einer, in dem der Fehler vorkommt; sub für Lernkarten)
function buildTask(kind: string, subs: Readonly<Record<1 | 2 | 3, readonly Sub[]>>, cards: readonly string[], level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  const list = subs[level as 1 | 2 | 3] ?? []
  if (list.length === 0) return null
  const fitting = focus ? list.filter((s) => s.rules.includes(focus)) : list
  for (let attempt = 0; attempt < (focus ? 80 : 20); attempt++) {
    const chosen = list.find((s) => s.id === sub) ?? rng.pick(fitting.length > 0 ? fitting : list)
    const built = chosen.build(rng, focus)
    if (!built || built.steps.some((s) => s.choices.length < 3)) continue
    if (focus && !built.steps.some((s) => stepShowsError(s, focus)) && attempt < 79) continue
    return {
      task: {
        ref,
        instruction: built.instruction,
        note: built.note,
        // Schritte ohne eigenes Bild zeigen weiter die Probe des ersten Schritts
        steps: built.steps.map((s) => (s.figure || !built.steps[0].figure ? s : { ...s, figure: built.steps[0].figure })),
        cards,
        resultText: built.result,
        ...(built.resultFigure ? { resultFigure: built.resultFigure } : {}),
      },
      form: `${kind}:${level}:${built.form}`,
      substance: `${kind}-${chosen.id}`,
    }
  }
  return null
}

const rulesOf = (subs: Readonly<Record<1 | 2 | 3, readonly Sub[]>>) => [...new Set(Object.values(subs).flatMap((list) => list.flatMap((s) => s.rules)))]

export const ZUG_GAUGE_RULES = rulesOf(GAUGE_SUBS)
export const ZUG_BOLT_RULES = rulesOf(BOLT_SUBS)

export const ZUG_PROBEN_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'zv-messlaenge',
    part: 'proben',
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: ZUG_GAUGE_RULES,
    generate: (level, rng, ref, focus) => buildTask('zv-messlaenge', GAUGE_SUBS, PROBEN, level, rng, ref, focus),
    example: (level, rng, sub) => buildTask('zv-messlaenge', GAUGE_SUBS, PROBEN, level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'zv-schraube',
    part: 'proben',
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: ZUG_BOLT_RULES,
    generate: (level, rng, ref, focus) => buildTask('zv-schraube', BOLT_SUBS, SCHRAUBEN, level, rng, ref, focus),
    example: (level, rng, sub) => buildTask('zv-schraube', BOLT_SUBS, SCHRAUBEN, level, rng, { level, seed: 1 }, undefined, sub),
  },
]
