import { tolerantWrongs } from '../../chem/generators/shared.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, parseDecimal, rat, ratCmp, ratDiv, ratMul, ratSub } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { densityFigureId } from '../figures.ts'
import { LIGHT_HEAVY_LIMIT, METALS, type Metal, densityOf } from '../materials.ts'
import { type WkCalc, type WkGenerator, type WrongValue, wkChoices } from './shared.ts'

// Rechnungen im Thema „Werkstoffgruppen“ (M5 Schritt 1a, docs/WERKSTOFFKUNDE.md Kapitel 1, „Rechnungen (Ergänzung)“).
// Als Ergänzung erst ab Vertiefung (Regeln §8).
// - dichte: Dichte aus Masse und Volumen, dann Leicht- oder Schwermetall (Grenze 5 g/cm³); Vertiefung in g/cm³, kg/dm³ oder
//   kg/m³ (mit Umrechnen), Klausurniveau mit dem Volumen aus den Maßen in mm (Platte, Würfel, Rundstab). Nur Metalle mit
//   sicheren Tabellenwerten außerhalb von 4 bis 6 g/cm³ (materials.ts, forCalc).
// - bronze: Massen von Kupfer und Zinn aus dem Massenverhältnis; Klausurniveau zusätzlich rückwärts (wie schwer kann ein
//   Stück mit dem vorhandenen Zinn höchstens werden?).

const T = String.raw
const CALC_METALS: readonly Metal[] = METALS.filter((m) => m.forCalc)
const DICHTE_CARDS = ['wk-leicht-schwer']
const BRONZE_CARDS = ['wk-bronze']

// gerundeter Wert, wie er in der Aufgabe steht (drei gültige Ziffern)
const given = (r: Rational) => roundSignificant(r).value
// ganze Zahl mit kleinem Abstand je drei Ziffern (24\,000)
function intLatex(r: Rational): string {
  const digits = (r.n / r.d).toString()
  return digits.length < 5 ? digits : digits.replace(/\B(?=(\d{3})+(?!\d))/g, T`\,`)
}
// Zahl mit drei gültigen Ziffern, große Zahlen ohne Zehnerpotenz
const num = (r: Rational) => (ratCmp(r, rat(10000)) >= 0 && r.d === 1n ? intLatex(r) : formatLatex(r))
const dec = (text: string) => parseDecimal(text)!

// ---------------------------------------------------------------- Dichte: Leicht- oder Schwermetall

type Variant = { readonly id: 'g-cm3' | 'kg-dm3' | 'kg-m3'; readonly mass: string; readonly volume: string; readonly volumes: readonly string[]; readonly toBase: Rational }
// Volumen in der Einheit der Aufgabe; toBase: Faktor zu cm³ (die Masse rechnet die Engine in g)
const VARIANTS: readonly Variant[] = [
  { id: 'g-cm3', mass: 'g', volume: 'cm^3', volumes: ['8', '12', '20', '25', '40', '50', '64', '80', '125'], toBase: rat(1) },
  { id: 'kg-dm3', mass: 'kg', volume: 'dm^3', volumes: ['0,2', '0,25', '0,4', '0,5', '0,8', '1,2', '1,5', '2'], toBase: rat(1000) },
  { id: 'kg-m3', mass: 'kg', volume: 'm^3', volumes: ['0,0005', '0,001', '0,002', '0,004'], toBase: rat(1000000) },
]

// Situationen (eigene, wechselnde Gegenstände); @m und @V stehen für Masse und Volumen
const THINGS: readonly { readonly id: string; readonly text: string }[] = [
  { id: 'barren', text: 'Ein Barren aus einem unbekannten Metall wiegt @m, sein Volumen ist @V.' },
  { id: 'wuerfel', text: 'Ein Metallwürfel hat die Masse @m und das Volumen @V.' },
  { id: 'gussteil', text: 'Ein Gussteil wiegt @m. Untergetaucht verdrängt es @V Wasser.' },
  { id: 'blech', text: 'Ein Stück Blech hat die Masse @m bei einem Volumen von @V.' },
  { id: 'probe', text: 'Eine Probe aus dem Werkstofflabor: Masse @m, Volumen @V.' },
  { id: 'schrott', text: 'Ein Stück Schrott soll sortiert werden. Es wiegt @m und hat das Volumen @V.' },
]

// Platte, Würfel und Rundstab mit Maßen in mm (Klausurniveau), je mit wechselnden Namen
type Shape = 'platte' | 'wuerfel' | 'stab'
const SHAPES: readonly Shape[] = ['platte', 'wuerfel', 'stab']
const SHAPE_NAMES: Readonly<Record<Shape, readonly { readonly id: string; readonly text: string }[]>> = {
  platte: [
    { id: 'platte', text: 'Eine Platte aus Metall' },
    { id: 'leiste', text: 'Eine Leiste aus Metall' },
    { id: 'zuschnitt', text: 'Ein Blechzuschnitt' },
  ],
  wuerfel: [
    { id: 'wuerfel', text: 'Ein Würfel aus Metall' },
    { id: 'gewicht', text: 'Ein würfelförmiges Gewichtsstück' },
  ],
  stab: [
    { id: 'stab', text: 'Ein Rundstab aus Metall' },
    { id: 'bolzen', text: 'Ein Bolzen' },
    { id: 'rund', text: 'Ein Abschnitt von Rundmaterial' },
  ],
}
const PI = rat(314159265358979n, 100000000000000n)

const unitTex = (u: string) => T`\,\mathrm{${u}}`
const densityUnit = (variant: Variant['id'] | 'mm') => (variant === 'kg-dm3' ? 'kg/dm^3' : variant === 'kg-m3' ? 'kg/m^3' : 'g/cm^3')

// Satz zur Einteilung: „Leichtmetall, denn $2{,}7\,\mathrm{g/cm^3} < 5\,\mathrm{g/cm^3}$“
function verdict(value: Rational, limit: Rational, unit: string): string {
  const heavy = ratCmp(value, limit) > 0
  const u = unit === '' ? '' : unitTex(unit)
  return T`${heavy ? 'Schwermetall' : 'Leichtmetall'}, denn $${num(value)}${u} ${heavy ? '>' : '<'} ${num(limit)}${u}$`
}

function classifyStep(rng: Rng, rho: Rational, inverse: Rational, unit: string, rawKgM3: Rational | null, focus?: string): GuidedStep {
  const limit = rat(LIGHT_HEAVY_LIMIT)
  const right = verdict(rho, limit, unit)
  const wrong: WrongValue[] = [
    // wer mit Wasser vergleicht, denkt meist ohne Einheit: „2,7 > 1“
    { rule: 'wk-grenze-wasser', key: verdict(rho, rat(1), ''), content: verdict(rho, rat(1), '') },
    { rule: 'wk-dichte-kehrwert', key: verdict(inverse, limit, unit), content: verdict(inverse, limit, unit) },
    ...(rawKgM3 ? [{ rule: 'wk-dichte-einheit', key: verdict(rawKgM3, limit, ''), content: verdict(rawKgM3, limit, '') }] : []),
  ]
  const heavy = ratCmp(rho, limit) > 0
  return {
    id: 'klasse',
    title: 'Leicht- oder Schwermetall?',
    question: 'Ist das ein Leicht- oder ein Schwermetall?',
    choices: wkChoices(rng, { key: right, content: right }, wrong, focus),
    hint: T`Wo liegt die Grenze zwischen Leicht- und Schwermetallen, und in welcher Einheit gilt sie?`,
    explanation: {
      detailed: T`Die Vorlesung zieht die Grenze bei $5\,\mathrm{g/cm^3} = 5\,\mathrm{kg/dm^3}$. Hier ist $\rho = ${num(rho)}${unitTex(unit)}$, also ${heavy ? 'mehr' : 'weniger'} als die Grenze: ein ${heavy ? 'Schwermetall' : 'Leichtmetall'}.`,
      short: T`$${num(rho)}${unitTex(unit)}$ liegt ${heavy ? 'über' : 'unter'} $5${unitTex(unit)}$.`,
    },
    established: T`\rho = ${num(rho)}${unitTex(unit)} ${heavy ? '>' : '<'} 5${unitTex(unit)}`,
    cards: DICHTE_CARDS,
  }
}

// Schritt „Dichte“: ρ = m/V in der Einheit unit; falsche Werte: Kehrwert und Produkt
function densityStep(rng: Rng, m: Rational, v: Rational, mTex: string, vTex: string, unit: string, focus?: string): GuidedStep {
  const rho = ratDiv(m, v)
  const latex = (r: Rational) => `${num(r)}${unitTex(unit)}`
  const wrong = tolerantWrongs(
    rho,
    [
      { rule: 'wk-dichte-kehrwert', value: ratDiv(v, m) },
      { rule: 'wk-dichte-produkt', value: ratMul(m, v) },
    ],
    latex,
  )
  return {
    id: 'dichte',
    title: 'Dichte',
    question: T`Wie groß ist die Dichte in $\mathrm{${unit}}$?`,
    choices: wkChoices(rng, { key: latex(rho), content: `$${latex(rho)}$` }, wrong, focus),
    hint: T`Die Dichte ist Masse je Volumen. Was steht oben im Bruch?`,
    explanation: {
      detailed: T`$\rho = \frac{m}{V} = \frac{${mTex}}{${vTex}} \approx ${latex(rho)}$.`,
      short: T`$\rho = \frac{m}{V} \approx ${latex(rho)}$`,
    },
    established: T`\rho = \frac{m}{V} = \frac{${mTex}}{${vTex}} \approx ${latex(rho)}`,
    cards: DICHTE_CARDS,
  }
}

// Vertiefung: Masse und Volumen gegeben (g und cm³, kg und dm³ oder kg und m³ mit Umrechnen in g/cm³)
function densityTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  const variant = VARIANTS.find((v) => v.id === sub) ?? rng.pick(VARIANTS)
  const metal = rng.pick(CALC_METALS)
  const thing = rng.pick(THINGS)
  const v = dec(rng.pick(variant.volumes))
  // Masse in der Einheit der Aufgabe: ρ in g/cm³ · V in cm³ ergibt g; bei kg durch 1000
  const massBase = ratMul(densityOf(metal), ratMul(v, variant.toBase))
  const m = given(variant.mass === 'kg' ? ratDiv(massBase, rat(1000)) : massBase)
  const mTex = T`${num(m)}\,\mathrm{${variant.mass}}`
  const vTex = T`${num(v)}\,\mathrm{${variant.volume}}`
  const unit = densityUnit(variant.id)
  const steps: GuidedStep[] = [densityStep(rng, m, v, mTex, vTex, unit, focus)]
  const rho = ratDiv(m, v)
  let rhoClass = rho
  let classUnit = unit
  if (variant.id === 'kg-m3') {
    // Umrechnen: 1 kg/m³ = 0,001 g/cm³
    const inG = ratDiv(rho, rat(1000))
    const latex = (r: Rational) => T`${num(r)}\,\mathrm{g/cm^3}`
    const wrong = tolerantWrongs(
      inG,
      [
        { rule: 'wk-kgm3-richtung', value: ratMul(rho, rat(1000)) },
        { rule: 'wk-masse-nicht-umgerechnet', value: ratDiv(rho, rat(1000000)) },
        { rule: 'wk-volumen-faktor', value: ratMul(rho, rat(10)) },
        { rule: 'wk-volumen-faktor', value: ratDiv(rho, rat(10)) },
      ],
      latex,
    )
    steps.push({
      id: 'umrechnen',
      title: 'Umrechnen',
      question: T`Wie viel ist das in $\mathrm{g/cm^3}$?`,
      choices: wkChoices(rng, { key: latex(inG), content: `$${latex(inG)}$` }, wrong, focus),
      hint: T`Wie viele Gramm sind ein Kilogramm, wie viele Kubikzentimeter ein Kubikmeter?`,
      explanation: {
        detailed: T`$1\,\mathrm{kg} = 1000\,\mathrm{g}$ und $1\,\mathrm{m^3} = (100\,\mathrm{cm})^3 = 10^6\,\mathrm{cm^3}$, also $1\,\mathrm{kg/m^3} = \frac{1000\,\mathrm{g}}{10^6\,\mathrm{cm^3}} = 0{,}001\,\mathrm{g/cm^3}$. Damit ist $\rho \approx ${latex(inG)}$.`,
        short: T`Durch 1000 teilen: $\rho \approx ${latex(inG)}$.`,
      },
      established: T`\rho \approx ${num(rho)}\,\mathrm{kg/m^3} = ${latex(inG)}`,
      cards: DICHTE_CARDS,
    })
    rhoClass = inG
    classUnit = 'g/cm^3'
  }
  const inverse = ratDiv(v, m)
  steps.push(classifyStep(rng, given(rhoClass), given(variant.id === 'kg-m3' ? ratDiv(inverse, rat(1000)) : inverse), classUnit, variant.id === 'kg-m3' ? given(rho) : null, focus))
  if (steps.some((s) => s.choices.length < 3)) return null
  const heavy = ratCmp(rho, ratMul(rat(LIGHT_HEAVY_LIMIT), variant.id === 'kg-m3' ? rat(1000) : rat(1))) > 0
  return {
    task: {
      ref,
      instruction: 'Leicht- oder Schwermetall?',
      note: thing.text.replace('@m', `$${mTex}$`).replace('@V', `$${vTex}$`),
      functionLatex: T`m = ${mTex}, \quad V = ${vTex}`,
      steps,
      cards: DICHTE_CARDS,
      resultText: `${heavy ? 'Ein Schwermetall' : 'Ein Leichtmetall'}`,
      resultQuestion: 'Ist das ein Leicht- oder ein Schwermetall?',
      resultNote: T`Die Dichte passt zu ${metal.name} ($${formatLatex(densityOf(metal))}\,\mathrm{g/cm^3}$ laut Tabelle).`,
      // Dichte-Skala mit der Dichte der Aufgabe in g/cm³ (= kg/dm³), bei kg/m³ mit der zweiten Zahlenreihe
      resultFigure: densityFigureId(given(rhoClass), variant.id === 'kg-m3'),
    },
    form: `dichte:${level}:${variant.id}:${thing.id}`,
    substance: metal.id,
  }
}

// Klausurniveau: Volumen aus den Maßen in mm, dann Dichte und Einteilung
function shapeTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  const shape = SHAPES.find((s) => s === sub) ?? rng.pick(SHAPES)
  const name = rng.pick(SHAPE_NAMES[shape])
  const metal = rng.pick(CALC_METALS)
  const mm = (x: number) => T`${x}\,\mathrm{mm}`
  let vMm3: Rational
  let dims: string
  let volumeTex: string
  const wrongMm3: { rule: string; value: Rational }[] = []
  if (shape === 'platte') {
    const [l, b, d] = [rng.pick([100, 120, 150, 200, 250]), rng.pick([40, 50, 60, 80]), rng.pick([2, 3, 4, 5, 6, 8, 10])]
    vMm3 = rat(l * b * d)
    dims = T`${name.text} ist $${mm(l)}$ lang, $${mm(b)}$ breit und $${mm(d)}$ dick.`
    volumeTex = T`V = ${mm(l)} \cdot ${mm(b)} \cdot ${mm(d)} = ${num(vMm3)}\,\mathrm{mm^3}`
  } else if (shape === 'wuerfel') {
    const a = rng.pick([10, 15, 20, 25, 30, 40, 50])
    vMm3 = rat(a * a * a)
    dims = T`${name.text} hat die Kantenlänge $a = ${mm(a)}$.`
    volumeTex = T`V = a^3 = (${mm(a)})^3 = ${num(vMm3)}\,\mathrm{mm^3}`
  } else {
    const [d, l] = [rng.pick([8, 10, 12, 16, 20, 25, 30]), rng.pick([50, 80, 100, 150, 200, 250, 300])]
    vMm3 = ratMul(ratDiv(PI, rat(4)), rat(d * d * l))
    wrongMm3.push({ rule: 'wk-kreis-durchmesser', value: ratMul(PI, rat(d * d * l)) })
    dims = T`${name.text} hat den Durchmesser $d = ${mm(d)}$ und die Länge $l = ${mm(l)}$.`
    volumeTex = T`V = \frac{\pi}{4}\,d^2\,l = \frac{\pi}{4} \cdot (${mm(d)})^2 \cdot ${mm(l)} \approx ${num(given(vMm3))}\,\mathrm{mm^3}`
  }
  const v = ratDiv(vMm3, rat(1000))
  const m = given(ratMul(densityOf(metal), v))
  if (ratCmp(m, rat(10000)) >= 0) return null
  const mTex = T`${num(m)}\,\mathrm{g}`
  const vLatex = (r: Rational) => T`${num(r)}\,\mathrm{cm^3}`
  const vWrong = tolerantWrongs(
    v,
    [
      { rule: 'wk-volumen-faktor', value: ratDiv(vMm3, rat(10)) },
      { rule: 'wk-volumen-faktor', value: ratDiv(vMm3, rat(100)) },
      { rule: 'wk-volumen-million', value: ratDiv(vMm3, rat(1000000)) },
      ...wrongMm3.map((w) => ({ rule: w.rule, value: ratDiv(w.value, rat(1000)) })),
    ],
    vLatex,
  )
  const vShown = given(v)
  const volumeStep: GuidedStep = {
    id: 'volumen',
    title: 'Volumen',
    question: T`Wie groß ist das Volumen in $\mathrm{cm^3}$?`,
    choices: wkChoices(rng, { key: vLatex(v), content: `$${vLatex(v)}$` }, vWrong, focus),
    hint: shape === 'stab' ? T`Kreisfläche mal Länge. Mit dem Durchmesser gilt $A = \frac{\pi}{4}\,d^2$. Wie viele $\mathrm{mm^3}$ hat ein $\mathrm{cm^3}$?` : T`Erst in $\mathrm{mm^3}$ rechnen. Wie viele $\mathrm{mm^3}$ hat ein Würfel mit $1\,\mathrm{cm}$ Kante?`,
    explanation: {
      detailed: T`$${volumeTex}$. Weil $1\,\mathrm{cm^3} = 10 \cdot 10 \cdot 10\,\mathrm{mm^3} = 1000\,\mathrm{mm^3}$, teilt man durch 1000: $V \approx ${vLatex(v)}$.`,
      short: T`Durch 1000 teilen: $V \approx ${vLatex(v)}$.`,
    },
    established: [volumeTex, T`V \approx ${vLatex(v)}`],
    cards: DICHTE_CARDS,
  }
  const steps = [volumeStep, densityStep(rng, m, vShown, mTex, vLatex(vShown), 'g/cm^3', focus)]
  const rho = given(ratDiv(m, vShown))
  steps.push(classifyStep(rng, rho, given(ratDiv(vShown, m)), 'g/cm^3', null, focus))
  if (steps.some((s) => s.choices.length < 3)) return null
  const heavy = ratCmp(rho, rat(LIGHT_HEAVY_LIMIT)) > 0
  return {
    task: {
      ref,
      instruction: 'Leicht- oder Schwermetall?',
      note: `${dims} Es wiegt $m = ${mTex}$.`,
      steps,
      cards: DICHTE_CARDS,
      resultText: `${heavy ? 'Ein Schwermetall' : 'Ein Leichtmetall'}`,
      resultQuestion: 'Ist das ein Leicht- oder ein Schwermetall?',
      resultNote: T`Die Dichte passt zu ${metal.name} ($${formatLatex(densityOf(metal))}\,\mathrm{g/cm^3}$ laut Tabelle).`,
      resultFigure: densityFigureId(rho),
    },
    form: `dichte:${level}:${shape}:${name.id}`,
    substance: metal.id,
  }
}

// ---------------------------------------------------------------- Bronze: Massen aus dem Verhältnis

type Ratio = readonly [number, number]
type BronzeItem = { readonly id: string; readonly text: string; readonly unit: 'kg' | 'g'; readonly masses: readonly string[]; readonly stock: readonly string[]; readonly ratios: readonly Ratio[] }

// Gegenstände aus Bronze; ratios: mögliche Massenverhältnisse Kupfer : Zinn; stock: vorrätiges Zinn (Klausurniveau)
export const BRONZE_ITEMS: readonly BronzeItem[] = [
  { id: 'glocke', text: 'Eine Glocke aus Glockenbronze', unit: 'kg', masses: ['250', '400', '600', '750', '1200'], stock: ['50', '80', '90', '150'], ratios: [[4, 1], [7, 2]] },
  { id: 'statue', text: 'Eine Statue aus Bronze', unit: 'kg', masses: ['45', '80', '120', '160', '320'], stock: ['6', '9', '12', '15'], ratios: [[9, 1], [7, 1]] },
  { id: 'buchse', text: 'Eine Lagerbuchse aus Bronze', unit: 'g', masses: ['240', '360', '480', '800'], stock: ['30', '45', '60', '75'], ratios: [[9, 1], [7, 1]] },
  { id: 'medaille', text: 'Eine Medaille aus Bronze', unit: 'g', masses: ['30', '40', '60', '80'], stock: ['4', '5', '6', '8'], ratios: [[9, 1], [7, 1]] },
  { id: 'gong', text: 'Ein Gong aus Bronze', unit: 'kg', masses: ['8', '12', '20', '24'], stock: ['1,5', '2', '2,5', '3'], ratios: [[4, 1], [7, 2]] },
  { id: 'beil', text: 'Ein nachgegossenes Beil wie aus der Bronzezeit', unit: 'g', masses: ['600', '800', '900', '1200'], stock: ['70', '90', '120', '150'], ratios: [[9, 1], [7, 1]] },
  { id: 'schneckenrad', text: 'Ein Schneckenrad aus Bronze', unit: 'kg', masses: ['2,4', '3,2', '4,8', '6'], stock: ['0,3', '0,4', '0,5', '0,6'], ratios: [[9, 1], [7, 1]] },
  { id: 'schild', text: 'Ein Türschild aus Bronze', unit: 'g', masses: ['450', '600', '900', '1500'], stock: ['40', '50', '60', '80'], ratios: [[9, 1], [7, 1]] },
]

function bronzeTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  const item = BRONZE_ITEMS.find((it) => it.id === sub) ?? rng.pick(BRONZE_ITEMS)
  const [a, b] = rng.pick(item.ratios)
  const m = dec(rng.pick(item.masses))
  const u = item.unit
  const q = (r: Rational) => T`${num(r)}\,\mathrm{${u}}`
  const share = rat(b, a + b)
  const fracTex = (x: number, y: number) => T`\frac{${x}}{${y}}`
  const shareTex = (x: number, y: number) => {
    const r = ratMul(rat(x, y), rat(100))
    const exact = ratCmp(given(r), r) === 0
    return T`${fracTex(x, y)} ${exact ? '=' : '\\approx'} ${num(r)}\,\%`
  }
  const anteilChoices = wkChoices(
    rng,
    { key: shareTex(b, a + b), content: `$${shareTex(b, a + b)}$` },
    [
      { rule: 'wk-verhaeltnis-als-anteil', key: shareTex(b, a), content: `$${shareTex(b, a)}$` },
      { rule: 'wk-anteile-vertauscht', key: shareTex(a, a + b), content: `$${shareTex(a, a + b)}$` },
    ],
    focus,
  )
  const mSn = ratMul(share, m)
  const mCu = ratSub(m, mSn)
  const snWrong = tolerantWrongs(
    mSn,
    [
      { rule: 'wk-verhaeltnis-als-anteil', value: ratMul(rat(b, a), m) },
      { rule: 'wk-anteile-vertauscht', value: ratMul(rat(a, a + b), m) },
    ],
    q,
  )
  const ratioTex = T`\text{Cu} : \text{Sn} = ${a} : ${b}`
  const steps: GuidedStep[] = [
    {
      id: 'anteil',
      title: 'Anteil des Zinns',
      question: 'Welcher Anteil der Masse ist Zinn?',
      choices: anteilChoices,
      hint: T`Wie viele Teile sind es zusammen, wenn ${a} Teile Kupfer auf ${b} ${b === 1 ? 'Teil' : 'Teile'} Zinn kommen?`,
      explanation: {
        detailed: T`Auf ${a} Teile Kupfer ${b === 1 ? 'kommt 1 Teil' : `kommen ${b} Teile`} Zinn, zusammen sind das ${a + b} Teile. Zinn hat davon ${b}: $w_\text{Sn} = ${shareTex(b, a + b)}$.`,
        short: T`$w_\text{Sn} = \frac{${b}}{${a} + ${b}} = ${shareTex(b, a + b)}$`,
      },
      established: T`w_\text{Sn} = \frac{${b}}{${a} + ${b}} = ${shareTex(b, a + b)}`,
      cards: BRONZE_CARDS,
    },
    {
      id: 'zinn',
      title: 'Masse des Zinns',
      question: 'Wie viel Zinn steckt darin?',
      choices: wkChoices(rng, { key: q(mSn), content: `$${q(mSn)}$` }, snWrong, focus),
      hint: 'Anteil mal ganze Masse.',
      explanation: {
        detailed: T`$m_\text{Sn} = w_\text{Sn} \cdot m = ${fracTex(b, a + b)} \cdot ${q(m)} ${ratCmp(given(mSn), mSn) === 0 ? '=' : '\\approx'} ${q(mSn)}$. Der Rest ist Kupfer: $m_\text{Cu} = m - m_\text{Sn} ${ratCmp(given(mCu), mCu) === 0 ? '=' : '\\approx'} ${q(mCu)}$.`,
        short: T`$m_\text{Sn} = ${fracTex(b, a + b)} \cdot ${q(m)} \approx ${q(mSn)}$`,
      },
      established: [T`m_\text{Sn} = ${fracTex(b, a + b)} \cdot ${q(m)} ${ratCmp(given(mSn), mSn) === 0 ? '=' : '\\approx'} ${q(mSn)}`, T`m_\text{Cu} = m - m_\text{Sn} ${ratCmp(given(mCu), mCu) === 0 ? '=' : '\\approx'} ${q(mCu)}`],
      cards: BRONZE_CARDS,
    },
  ]
  const note = T`${item.text} wiegt $m = ${q(m)}$. Kupfer und Zinn stehen im Massenverhältnis $${ratioTex}$.`
  let resultLatex = T`m_\text{Sn} \approx ${q(mSn)}, \quad m_\text{Cu} \approx ${q(mCu)}`
  if (level === 3) {
    // rückwärts: mit dem vorrätigen Zinn höchstens so schwer
    const stock = dec(rng.pick(item.stock))
    const total = ratDiv(stock, share)
    const totalWrong = tolerantWrongs(
      total,
      [
        { rule: 'wk-anteil-mal-statt-geteilt', value: ratMul(stock, share) },
        { rule: 'wk-nur-kupfer', value: ratMul(stock, rat(a, b)) },
        { rule: 'wk-anteile-vertauscht', value: ratDiv(stock, rat(a, a + b)) },
      ],
      q,
    )
    steps.push({
      id: 'rueckwaerts',
      title: 'Rückwärts',
      question: T`Für ein zweites Stück derselben Bronze sind nur $${q(stock)}$ Zinn vorrätig, Kupfer ist genug da. Wie schwer kann es höchstens werden?`,
      choices: wkChoices(rng, { key: q(total), content: `$${q(total)}$` }, totalWrong, focus),
      hint: T`Es gilt $m_\text{Sn} = w_\text{Sn} \cdot m$. Jetzt ist $m_\text{Sn}$ bekannt und $m$ gesucht.`,
      explanation: {
        detailed: T`Umgestellt: $m = \frac{m_\text{Sn}}{w_\text{Sn}} = ${q(stock)} : ${fracTex(b, a + b)} ${ratCmp(given(total), total) === 0 ? '=' : '\\approx'} ${q(total)}$. Davon sind $${q(ratSub(total, stock))}$ Kupfer und $${q(stock)}$ Zinn.`,
        short: T`$m = \frac{m_\text{Sn}}{w_\text{Sn}} \approx ${q(total)}$`,
      },
      established: T`m = \frac{${q(stock)}}{${fracTex(b, a + b)}} ${ratCmp(given(total), total) === 0 ? '=' : '\\approx'} ${q(total)}`,
      cards: BRONZE_CARDS,
    })
    resultLatex = `${resultLatex}, \\quad m_\\text{max} \\approx ${q(total)}`
  }
  if (steps.some((s) => s.choices.length < 3)) return null
  return {
    task: {
      ref,
      instruction: 'Rechne mit dem Massenverhältnis',
      note,
      functionLatex: T`m = ${q(m)}, \quad ${ratioTex}`,
      steps,
      cards: BRONZE_CARDS,
      resultLatex,
    },
    form: `bronze:${level}:${item.id}:${a}-${b}`,
    substance: item.id,
  }
}

export const GRUPPEN_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'dichte',
    part: 'leicht-schwer',
    weights: { 2: 2 },
    errors: ['wk-dichte-kehrwert', 'wk-dichte-produkt', 'wk-dichte-einheit', 'wk-grenze-wasser', 'wk-kgm3-richtung', 'wk-masse-nicht-umgerechnet', 'wk-volumen-faktor'],
    generate: (level, rng, ref, focus) => densityTask(level, rng, ref, focus),
    example: (level, rng, sub) => densityTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'dichte-mass',
    part: 'leicht-schwer',
    weights: { 3: 2 },
    errors: ['wk-dichte-kehrwert', 'wk-dichte-produkt', 'wk-grenze-wasser', 'wk-volumen-faktor', 'wk-volumen-million', 'wk-kreis-durchmesser'],
    generate: (level, rng, ref, focus) => shapeTask(level, rng, ref, focus),
    example: (level, rng, sub) => shapeTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
  {
    kind: 'bronze',
    part: 'geschichte',
    weights: { 2: 1, 3: 1 },
    errors: ['wk-verhaeltnis-als-anteil', 'wk-anteile-vertauscht', 'wk-anteil-mal-statt-geteilt', 'wk-nur-kupfer'],
    generate: (level, rng, ref, focus) => bronzeTask(level, rng, ref, focus),
    example: (level, rng, sub) => bronzeTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
