import { tolerantWrongs } from '../../chem/generators/shared.ts'
import { stepShowsError } from '../../guided/match.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex, readNumber, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, rat, ratCmp, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { pickZ, trueInNeck } from '../compare.ts'
import { trueFigureId } from '../figures.ts'
import { E_MODULI } from '../materials.ts'
import { TENSILE_CLASSES, TENSILE_CLASS_NAMES, randomSpec } from '../tensile.ts'
import { type WkCalc, type WkGenerator, wkChoices } from './shared.ts'

// Rechnungen „Gleiche Last, anderer Werkstoff“ und „Nenn- und wahre Spannung“ im Thema „Zugversuch“ (M5 Schritt 4b-2, nur
// Klausurniveau; docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1, Schema 14 und „wahre Spannung F/S“):
// - zv-gleiche-last: Ein Stab aus Werkstoff A verlängert sich unter einer Last elastisch um Δl_A. Ein Stab aus B unter derselben
//   Last: gleiche Spannung, Dehnung ∝ 1/E, also Δl_B = Δl_A · E_A/E_B (Untertyp „gleich“; „laenger“: B ist k-mal so lang, dann noch
//   mal k). Danach der Durchmesser von B, mit dem er sich nur um Δl_A verlängert (Querschnitt ∝ E_A/E_B, Durchmesser mit der Wurzel).
//   E-Moduln aus der Kennwerttabelle (materials.ts), jede Aufgabe nennt sie.
// - zv-wahre: Untertyp „einschnuerung“ (Kraft und kleinster Durchmesser während der Einschnürung: Nennspannung F/S₀, wahre Spannung
//   F/S, um wie viel Prozent höher), „bruch“ (Kraft beim Bruch und Brucheinschnürung Z: S_u = S₀ · (1 − Z), wahre Bruchspannung,
//   Prozent). Werte aus der Kurve erfundener Kennwerte und dem Modell der Einschnürung in compare.ts; gerechnet wird mit den gezeigten.

const T = String.raw
const GLEICH = ['wk-zv-gleiche-last']
const WAHRE = ['wk-zv-wahre']
const PI = rat(314159265358979n, 100000000000000n)

const num = (r: Rational) => formatLatex(r)
const u = (unit: string) => T`\,\mathrm{${unit}}`
const shown = (r: Rational) => roundSignificant(r).value
const eq = (r: Rational) => (ratCmp(shown(r), r) === 0 ? '=' : T`\approx`)
const fromNumber = (x: number) => readNumber(x.toPrecision(12))!
const dec = (x: number) => readNumber(String(x))!
const sqrt = (r: Rational) => fromNumber(Math.sqrt(ratToNumber(r)))
const circle = (d: Rational) => ratDiv(ratMul(PI, ratMul(d, d)), rat(4))

type Wrong = { readonly rule: string; readonly value: Rational }

function valueStep(
  rng: Rng,
  spec: { id: string; title: string; question: string; value: Rational; unit: string; wrong: readonly Wrong[]; hint: string; detailed: string; short: string; established: string; cards: readonly string[] },
  focus?: string,
): GuidedStep {
  const latex = (r: Rational) => `${num(shown(r))}${spec.unit ? u(spec.unit) : ''}`
  return {
    id: spec.id,
    title: spec.title,
    question: spec.question,
    choices: wkChoices(rng, { key: latex(spec.value), content: `$${latex(spec.value)}$` }, tolerantWrongs(spec.value, spec.wrong, latex), focus),
    hint: spec.hint,
    explanation: { detailed: spec.detailed, short: spec.short },
    established: spec.established,
    cards: spec.cards,
  }
}

// ---------------------------------------------------------------- Gleiche Last, anderer Werkstoff

type Metal = 'stahl' | 'aluminium' | 'titan'
const METAL_NAMES: Readonly<Record<Metal, { readonly name: string; readonly of: string }>> = {
  stahl: { name: 'Stahl', of: 'aus Stahl' },
  aluminium: { name: 'Aluminiumlegierung', of: 'aus einer Aluminiumlegierung' },
  titan: { name: 'Titanlegierung', of: 'aus einer Titanlegierung' },
}
const METALS: readonly Metal[] = ['stahl', 'aluminium', 'titan']
const DIAMETERS = [10, 12, 16, 20, 24, 30]
const LENGTHS = ['0.8', '1', '1.2', '1.5', '2', '2.5']
const LENGTH_FACTORS = ['0.5', '1.5', '2']
// größte Spannung in einem der Stäbe in N/mm² (elastisch für Stahl, Aluminium- und Titanlegierungen)
export const MAX_STRESS = 150

function buildLoad(rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string } {
  const [ma, mb] = rng.shuffle([...METALS]).slice(0, 2) as Metal[]
  const [ea, eb] = [dec(E_MODULI[ma]), dec(E_MODULI[mb])]
  const d = dec(rng.pick(DIAMETERS))
  const l = dec(Number(rng.pick(LENGTHS)))
  const longer = rng.chance(0.5)
  const k = longer ? dec(Number(rng.pick(LENGTH_FACTORS))) : rat(1)
  // Spannung in A zwischen 30 und 90 N/mm², Kraft auf drei Ziffern. Der Stab aus B mit dem Durchmesser für gleiche Verlängerung hat
  // die Spannung σ_A · E_B/(E_A · k); auch sie bleibt höchstens MAX_STRESS, sicher unter jeder Streckgrenze der drei Gruppen
  const factorB = Math.max(1, E_MODULI[mb] / (E_MODULI[ma] * ratToNumber(k)))
  const sigmas = Array.from({ length: 13 }, (_, i) => 30 + 5 * i).filter((x) => x * factorB <= MAX_STRESS)
  const sigma = rng.pick(sigmas.length > 0 ? sigmas : [Math.floor(MAX_STRESS / factorB)])
  const f = shown(fromNumber((sigma * ratToNumber(circle(d))) / 1000))
  // Δl_A = F · l / (S · E) in mm, gezeigt auf drei Ziffern; gerechnet wird mit dem gezeigten Wert
  const dlA = shown(ratDiv(ratMul(ratMul(f, rat(1000)), ratMul(l, rat(1000))), ratMul(circle(d), ratMul(ea, rat(1000)))))
  const ratio = ratDiv(ea, eb)
  const dlB = ratMul(ratMul(dlA, ratio), k)
  const lB = ratMul(l, k)
  const nameA = METAL_NAMES[ma]
  const nameB = METAL_NAMES[mb]
  const kText = num(k)
  const step1 = valueStep(
    rng,
    {
      id: 'verlaengerung',
      title: `Verlängerung des Stabs ${nameB.of}`,
      question: T`Um wie viel verlängert sich der Stab ${nameB.of} unter derselben Last?`,
      value: dlB,
      unit: 'mm',
      wrong: [
        { rule: 'wk-zv-gl-umgekehrt', value: ratMul(ratMul(dlA, ratDiv(eb, ea)), k) },
        { rule: 'wk-zv-gl-gleich', value: ratMul(dlA, k) },
        ...(longer ? [{ rule: 'wk-zv-gl-laenge', value: ratMul(dlA, ratio) }] : []),
      ],
      hint: T`Gleiche Last und gleicher Querschnitt heißen gleiche Spannung. Wie hängt die Dehnung dann vom E-Modul ab?`,
      detailed: longer
        ? T`Gleiche Kraft auf gleichen Querschnitt: gleiche Spannung. Nach $\varepsilon = \frac{\sigma}{E}$ dehnt sich B um den Faktor $\frac{E_A}{E_B} = \frac{${E_MODULI[ma]}}{${E_MODULI[mb]}}$ anders, und weil der Stab $${kText}$-mal so lang ist, kommt noch dieser Faktor dazu: $\Delta l_B = ${num(dlA)}${u('mm')} \cdot \frac{${E_MODULI[ma]}}{${E_MODULI[mb]}} \cdot ${kText} ${eq(dlB)} ${num(shown(dlB))}${u('mm')}$.`
        : T`Gleiche Kraft auf gleichen Querschnitt: gleiche Spannung. Nach $\varepsilon = \frac{\sigma}{E}$ dehnt sich der Stab mit dem kleineren E-Modul mehr, genau im Verhältnis der E-Moduln: $\Delta l_B = \Delta l_A \cdot \frac{E_A}{E_B} = ${num(dlA)}${u('mm')} \cdot \frac{${E_MODULI[ma]}}{${E_MODULI[mb]}} ${eq(dlB)} ${num(shown(dlB))}${u('mm')}$.`,
      short: T`$\Delta l_B = \Delta l_A \cdot \frac{E_A}{E_B}${longer ? T` \cdot ${kText}` : ''} ${eq(dlB)} ${num(shown(dlB))}${u('mm')}$`,
      established: T`\Delta l_B ${eq(dlB)} ${num(shown(dlB))}${u('mm')}`,
      cards: GLEICH,
    },
    focus,
  )
  // Durchmesser für dieselbe Verlängerung wie A: Querschnitt mal (E_A/E_B · k), Durchmesser mal Wurzel daraus
  const factor = ratMul(ratio, k)
  const dB = ratMul(d, sqrt(factor))
  const step2 = valueStep(
    rng,
    {
      id: 'durchmesser',
      title: `Durchmesser des Stabs ${nameB.of}`,
      question: T`Welchen Durchmesser bräuchte der Stab ${nameB.of}, damit er sich unter derselben Last genauso weit verlängert wie der erste Stab, um $${num(dlA)}${u('mm')}$?`,
      value: dB,
      unit: 'mm',
      wrong: [
        { rule: 'wk-zv-gl-ohne-wurzel', value: ratMul(d, factor) },
        { rule: 'wk-zv-gl-umgekehrt', value: ratMul(d, sqrt(ratMul(ratDiv(eb, ea), k))) },
        { rule: 'wk-zv-gl-gleich', value: ratMul(d, sqrt(k)) },
        ...(longer ? [{ rule: 'wk-zv-gl-laenge', value: ratMul(d, sqrt(ratio)) }] : []),
      ],
      hint: T`Die Verlängerung ist $\Delta l = \frac{F \cdot l}{S \cdot E}$. Um welchen Faktor muss der Querschnitt wachsen, und wie hängt der Durchmesser am Querschnitt?`,
      detailed: T`Aus $\Delta l = \frac{F \cdot l}{S \cdot E}$: Für dieselbe Verlängerung muss $S \cdot E$ ${longer ? T`$${kText}$-mal so groß sein wie bei A (der Stab ist $${kText}$-mal so lang)` : 'gleich bleiben'}, der Querschnitt also um den Faktor $${num(shown(factor))}$ anders. Die Fläche wächst mit dem Quadrat des Durchmessers, darum die Wurzel: $d_B = ${num(d)}${u('mm')} \cdot \sqrt{${num(shown(factor))}} ${eq(dB)} ${num(shown(dB))}${u('mm')}$.`,
      short: T`$d_B = d_A \cdot \sqrt{${num(shown(factor))}} ${eq(dB)} ${num(shown(dB))}${u('mm')}$`,
      established: T`d_B ${eq(dB)} ${num(shown(dB))}${u('mm')}`,
      cards: GLEICH,
    },
    focus,
  )
  const lengthText = longer ? T`Ein zweiter Stab ${nameB.of} hat denselben Durchmesser, ist aber $l_B = ${num(lB)}${u('m')}$ lang.` : T`Ein zweiter Stab ${nameB.of} hat dieselben Maße.`
  return {
    steps: [step1, step2],
    note: T`Ein Zugstab ${nameA.of} ($E_A = ${E_MODULI[ma]}${u('GPa')}$) mit $d = ${num(d)}${u('mm')}$ und $l_A = ${num(l)}${u('m')}$ verlängert sich unter der Last $F = ${num(f)}${u('kN')}$ um $\Delta l_A = ${num(dlA)}${u('mm')}$. ${lengthText} Für die ${nameB.name} gilt $E_B = ${E_MODULI[mb]}${u('GPa')}$. Beide Stäbe bleiben im elastischen Bereich.`,
    form: `${longer ? `laenger-${num(k)}` : 'gleich'}:${ma}-${mb}`,
    result: T`$\Delta l_B ${eq(dlB)} ${num(shown(dlB))}${u('mm')}$, $d_B ${eq(dB)} ${num(shown(dB))}${u('mm')}$`,
  }
}

function loadTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  if (level !== 3) return null
  for (let attempt = 0; attempt < (focus ? 60 : 20); attempt++) {
    const built = buildLoad(rng, focus)
    if (built.steps.some((s) => s.choices.length < 3)) continue
    if (focus && !built.steps.some((s) => stepShowsError(s, focus)) && attempt < 59) continue
    return {
      task: { ref, instruction: 'Gleiche Last, anderer Werkstoff', note: built.note, steps: built.steps, cards: GLEICH, resultText: built.result },
      form: `zv-gleiche-last:${level}:${built.form}`,
      substance: `gleiche-last-${built.form.split(':')[1]}`,
    }
  }
  return null
}

// ---------------------------------------------------------------- Nenn- und wahre Spannung

const ROUND_DIAMETERS = [8, 10, 12, 14, 16, 20]

function nominalStep(rng: Rng, f: Rational, d0: Rational, d: Rational | null, focus?: string): { step: GuidedStep; value: Rational } {
  const s0 = circle(d0)
  const value = ratDiv(ratMul(f, rat(1000)), s0)
  const wrong: Wrong[] = [
    { rule: 'wk-zv-kn', value: ratDiv(f, s0) },
    { rule: 'wk-zv-kreis-ohne-4', value: ratDiv(ratMul(f, rat(1000)), ratMul(PI, ratMul(d0, d0))) },
    ...(d ? [{ rule: 'wk-zv-ws-vertauscht', value: ratDiv(ratMul(f, rat(1000)), circle(d)) }] : []),
  ]
  const step = valueStep(
    rng,
    {
      id: 'nennspannung',
      title: 'Nennspannung',
      question: T`Wie groß ist die Nennspannung $\sigma$ in diesem Augenblick?`,
      value,
      unit: 'N/mm^2',
      wrong,
      hint: 'Die Nennspannung bezieht die Kraft immer auf denselben Querschnitt, den vor dem Versuch.',
      detailed: T`$\sigma = \frac{F}{S_0}$ mit $S_0 = \frac{\pi d_0^2}{4} = \frac{\pi \cdot (${num(d0)}${u('mm')})^2}{4} ${eq(s0)} ${num(shown(s0))}${u('mm^2')}$: $\sigma = \frac{${num(ratMul(f, rat(1000)))}${u('N')}}{${num(shown(s0))}${u('mm^2')}} ${eq(value)} ${num(shown(value))}${u('N/mm^2')}$.`,
      short: T`$\sigma = \frac{F}{S_0} ${eq(value)} ${num(shown(value))}${u('N/mm^2')}$`,
      established: T`\sigma = \frac{F}{S_0} ${eq(value)} ${num(shown(value))}${u('N/mm^2')}`,
      cards: WAHRE,
    },
    focus,
  )
  return { step, value }
}

function buildTrue(rng: Rng, focus?: string): { steps: GuidedStep[]; note: string; form: string; result: string; resultFigure: string } | null {
  const cls = rng.pick(TENSILE_CLASSES)
  const spec = randomSpec(rng, cls)
  const z = pickZ(rng, spec)
  if (z === null) return null
  const d0 = dec(rng.pick(ROUND_DIAMETERS))
  const s0 = circle(d0)
  const name = TENSILE_CLASS_NAMES[cls]
  if (rng.chance(0.5)) {
    // während der Einschnürung: Kraft und kleinster Durchmesser
    const uPercent = 30 + 5 * rng.int(0, 11)
    const n = trueInNeck(spec, z / 100, uPercent / 100)
    const f = shown(fromNumber((n.nominal * ratToNumber(s0)) / 1000))
    const d = dec(Math.round(ratToNumber(d0) * Math.sqrt(n.area) * 10) / 10)
    if (ratCmp(d, ratMul(d0, dec(0.97))) > 0) return null
    const nominal = nominalStep(rng, f, d0, d, focus)
    const s = circle(d)
    const trueValue = ratDiv(ratMul(f, rat(1000)), s)
    const trueStep = valueStep(
      rng,
      {
        id: 'wahre',
        title: 'Wahre Spannung',
        question: T`Wie groß ist die wahre Spannung $\sigma_w$ im kleinsten Querschnitt?`,
        value: trueValue,
        unit: 'N/mm^2',
        wrong: [
          { rule: 'wk-zv-ws-s0', value: nominal.value },
          { rule: 'wk-zv-ws-durchmesser', value: ratMul(nominal.value, ratDiv(d0, d)) },
          { rule: 'wk-zv-kreis-ohne-4', value: ratDiv(ratMul(f, rat(1000)), ratMul(PI, ratMul(d, d))) },
        ],
        hint: 'Die wahre Spannung bezieht die Kraft auf den Querschnitt, den die Probe in diesem Augenblick wirklich hat.',
        detailed: T`$\sigma_w = \frac{F}{S}$ mit dem kleinsten Querschnitt jetzt: $S = \frac{\pi \cdot (${num(d)}${u('mm')})^2}{4} ${eq(s)} ${num(shown(s))}${u('mm^2')}$, also $\sigma_w = \frac{${num(ratMul(f, rat(1000)))}${u('N')}}{${num(shown(s))}${u('mm^2')}} ${eq(trueValue)} ${num(shown(trueValue))}${u('N/mm^2')}$.`,
        short: T`$\sigma_w = \frac{F}{S} ${eq(trueValue)} ${num(shown(trueValue))}${u('N/mm^2')}$`,
        established: T`\sigma_w = \frac{F}{S} ${eq(trueValue)} ${num(shown(trueValue))}${u('N/mm^2')}`,
        cards: WAHRE,
      },
      focus,
    )
    // um wie viel Prozent höher: σ_w/σ − 1 = (d₀/d)² − 1
    const q = ratDiv(ratMul(d0, d0), ratMul(d, d))
    const percent = ratMul(ratSub(q, rat(1)), rat(100))
    const percentStep = valueStep(
      rng,
      {
        id: 'prozent',
        title: 'Unterschied',
        question: T`Um wie viel Prozent liegt die wahre Spannung über der Nennspannung?`,
        value: percent,
        unit: '\\%',
        wrong: [
          { rule: 'wk-zv-ws-prozent-bezug', value: ratMul(ratSub(rat(1), ratDiv(rat(1), q)), rat(100)) },
          { rule: 'wk-zv-ws-faktor', value: ratMul(q, rat(100)) },
          { rule: 'wk-zv-ws-durchmesser', value: ratMul(ratSub(ratDiv(d0, d), rat(1)), rat(100)) },
        ],
        hint: T`Teile die wahre Spannung durch die Nennspannung. Die Kraft kürzt sich heraus, übrig bleiben die Querschnitte.`,
        detailed: T`$\frac{\sigma_w}{\sigma} = \frac{S_0}{S} = \left(\frac{d_0}{d}\right)^2 = \left(\frac{${num(d0)}}{${num(d)}}\right)^2 ${eq(q)} ${num(shown(q))}$: Die wahre Spannung liegt um $${num(shown(percent))}\,\%$ über der Nennspannung. Bezogen wird auf die Nennspannung, von der man ausgeht.`,
        short: T`$\left(\frac{d_0}{d}\right)^2 - 1 ${eq(percent)} ${num(shown(percent))}\,\%$`,
        established: T`\frac{\sigma_w}{\sigma} - 1 ${eq(percent)} ${num(shown(percent))}\,\%`,
        cards: WAHRE,
      },
      focus,
    )
    return {
      steps: [nominal.step, trueStep, percentStep],
      note: T`Zugversuch an einer Rundprobe ${name.genitive} mit $d_0 = ${num(d0)}${u('mm')}$. Die Probe schnürt sich gerade ein: Die Kraft ist auf $F = ${num(f)}${u('kN')}$ gefallen, der kleinste Durchmesser in der Einschnürung misst $d = ${num(d)}${u('mm')}$.`,
      form: `einschnuerung:${cls}:${uPercent < 55 ? 'frueh' : 'spaet'}`,
      result: T`$\sigma ${eq(nominal.value)} ${num(shown(nominal.value))}${u('N/mm^2')}$, $\sigma_w ${eq(trueValue)} ${num(shown(trueValue))}${u('N/mm^2')}$, um $${num(shown(percent))}\,\%$ höher`,
      resultFigure: trueFigureId(spec, z, uPercent),
    }
  }
  // beim Bruch: Kraft beim Bruch und Brucheinschnürung
  const fu = shown(fromNumber((spec.fracture * ratToNumber(s0)) / 1000))
  const zr = ratDiv(rat(z), rat(100))
  // mit dem genauen S₀ gerechnet (gezeigt auf drei Ziffern)
  const su = ratMul(s0, ratSub(rat(1), zr))
  const s0Shown = shown(s0)
  const areaStep = valueStep(
    rng,
    {
      id: 'querschnitt',
      title: 'Querschnitt an der Bruchstelle',
      question: T`Wie groß ist der Querschnitt $S_u$ an der Bruchstelle?`,
      value: su,
      unit: 'mm^2',
      wrong: [
        { rule: 'wk-zv-ws-z-rest', value: ratMul(s0, zr) },
        { rule: 'wk-zv-ws-z-durchmesser', value: circle(ratMul(d0, ratSub(rat(1), zr))) },
        { rule: 'wk-zv-kreis-ohne-4', value: ratMul(ratMul(PI, ratMul(d0, d0)), ratSub(rat(1), zr)) },
      ],
      hint: T`Die Brucheinschnürung $Z$ sagt, um wie viel Prozent der Querschnitt bis zum Bruch abgenommen hat.`,
      detailed: T`$S_0 = \frac{\pi \cdot (${num(d0)}${u('mm')})^2}{4} ${eq(s0)} ${num(s0Shown)}${u('mm^2')}$. Er nimmt um $Z = ${z}\,\%$ ab, übrig bleiben $${100 - z}\,\%$: $S_u = S_0 \cdot (1 - Z) ${eq(su)} ${num(shown(su))}${u('mm^2')}$.`,
      short: T`$S_u = S_0 \cdot (1 - Z) ${eq(su)} ${num(shown(su))}${u('mm^2')}$`,
      established: T`S_u = S_0 \cdot (1 - Z) ${eq(su)} ${num(shown(su))}${u('mm^2')}`,
      cards: WAHRE,
    },
    focus,
  )
  const nominalB = ratDiv(ratMul(fu, rat(1000)), s0)
  const trueB = ratDiv(ratMul(fu, rat(1000)), shown(su))
  const trueStep = valueStep(
    rng,
    {
      id: 'wahre',
      title: 'Wahre Spannung beim Bruch',
      question: T`Wie groß ist die wahre Spannung $\sigma_w$ beim Bruch?`,
      value: trueB,
      unit: 'N/mm^2',
      wrong: [
        { rule: 'wk-zv-ws-s0', value: nominalB },
        { rule: 'wk-zv-ws-mal', value: ratMul(nominalB, ratSub(rat(1), zr)) },
        { rule: 'wk-zv-kn', value: ratDiv(fu, shown(su)) },
      ],
      hint: 'Die wahre Spannung bezieht die Kraft auf den Querschnitt, den die Probe in diesem Augenblick wirklich hat.',
      detailed: T`$\sigma_w = \frac{F_u}{S_u} = \frac{${num(ratMul(fu, rat(1000)))}${u('N')}}{${num(shown(su))}${u('mm^2')}} ${eq(trueB)} ${num(shown(trueB))}${u('N/mm^2')}$. Die Nennspannung beim Bruch wäre nur $\frac{F_u}{S_0} ${eq(nominalB)} ${num(shown(nominalB))}${u('N/mm^2')}$.`,
      short: T`$\sigma_w = \frac{F_u}{S_u} ${eq(trueB)} ${num(shown(trueB))}${u('N/mm^2')}$`,
      established: T`\sigma_w = \frac{F_u}{S_u} ${eq(trueB)} ${num(shown(trueB))}${u('N/mm^2')}`,
      cards: WAHRE,
    },
    focus,
  )
  // um wie viel Prozent über der Nennspannung beim Bruch: 1/(1 − Z) − 1 = Z/(1 − Z)
  const q = ratDiv(rat(1), ratSub(rat(1), zr))
  const percent = ratMul(ratSub(q, rat(1)), rat(100))
  const percentStep = valueStep(
    rng,
    {
      id: 'prozent',
      title: 'Unterschied beim Bruch',
      question: T`Um wie viel Prozent liegt die wahre Spannung beim Bruch über der Nennspannung beim Bruch?`,
      value: percent,
      unit: '\\%',
      wrong: [
        { rule: 'wk-zv-ws-prozent-bezug', value: rat(z) },
        { rule: 'wk-zv-ws-faktor', value: ratMul(q, rat(100)) },
      ],
      hint: T`Die Kraft ist dieselbe; das Verhältnis der Spannungen ist das umgekehrte Verhältnis der Querschnitte.`,
      detailed: T`$\frac{\sigma_w}{\sigma} = \frac{S_0}{S_u} = \frac{1}{1 - Z} = \frac{1}{${num(ratSub(rat(1), zr))}} ${eq(q)} ${num(shown(q))}$: um $${num(shown(percent))}\,\%$ höher. $Z = ${z}\,\%$ ist die Abnahme des Querschnitts, bezogen auf $S_0$; die Zunahme der Spannung bezieht sich auf die Nennspannung und ist größer.`,
      short: T`$\frac{1}{1 - Z} - 1 ${eq(percent)} ${num(shown(percent))}\,\%$`,
      established: T`\frac{\sigma_w}{\sigma} - 1 ${eq(percent)} ${num(shown(percent))}\,\%`,
      cards: WAHRE,
    },
    focus,
  )
  return {
    steps: [areaStep, trueStep, percentStep],
    note: T`Zugversuch an einer Rundprobe ${name.genitive} mit $d_0 = ${num(d0)}${u('mm')}$. Beim Bruch misst die Maschine noch $F_u = ${num(fu)}${u('kN')}$; die Brucheinschnürung beträgt $Z = ${z}\,\%$.`,
    form: `bruch:${cls}:${z < 50 ? 'z-klein' : 'z-gross'}`,
    result: T`$S_u ${eq(su)} ${num(shown(su))}${u('mm^2')}$, $\sigma_w ${eq(trueB)} ${num(shown(trueB))}${u('N/mm^2')}$, um $${num(shown(percent))}\,\%$ höher als $\frac{F_u}{S_0}$`,
    resultFigure: trueFigureId(spec, z),
  }
}

function trueTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  if (level !== 3) return null
  for (let attempt = 0; attempt < (focus ? 80 : 30); attempt++) {
    const built = buildTrue(rng, focus)
    if (!built || built.steps.some((s) => s.choices.length < 3)) continue
    if (focus && !built.steps.some((s) => stepShowsError(s, focus)) && attempt < 79) continue
    return {
      task: { ref, instruction: 'Rechne mit der wahren Spannung', note: built.note, steps: built.steps, cards: WAHRE, resultText: built.result, resultFigure: built.resultFigure },
      form: `zv-wahre:${level}:${built.form}`,
      substance: `wahre-${built.form.split(':')[0]}`,
    }
  }
  return null
}

export const ZUG_LOAD_RULES: readonly string[] = ['wk-zv-gl-umgekehrt', 'wk-zv-gl-gleich', 'wk-zv-gl-ohne-wurzel', 'wk-zv-gl-laenge']
export const ZUG_TRUE_RULES: readonly string[] = [
  'wk-zv-ws-s0',
  'wk-zv-ws-vertauscht',
  'wk-zv-ws-durchmesser',
  'wk-zv-ws-prozent-bezug',
  'wk-zv-ws-faktor',
  'wk-zv-ws-z-rest',
  'wk-zv-ws-z-durchmesser',
  'wk-zv-ws-mal',
  'wk-zv-kn',
  'wk-zv-kreis-ohne-4',
]

export const ZUG_TRUE_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'zv-gleiche-last',
    part: 'vergleich',
    weights: { 3: 0.6 },
    errors: ZUG_LOAD_RULES,
    generate: (level, rng, ref, focus) => loadTask(level, rng, ref, focus),
    example: (level, rng) => loadTask(level, rng, { level, seed: 1 }),
  },
  {
    kind: 'zv-wahre',
    part: 'vergleich',
    weights: { 3: 0.6 },
    errors: ZUG_TRUE_RULES,
    generate: (level, rng, ref, focus) => trueTask(level, rng, ref, focus),
    example: (level, rng) => trueTask(level, rng, { level, seed: 1 }),
  },
]
