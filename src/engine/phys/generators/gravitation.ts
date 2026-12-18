import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type ForceFigure, G } from '../forces.ts'
import {
  type Celestial,
  CELESTIALS,
  GAMMA,
  GAMMA_LATEX,
  G_LATEX,
  celestial,
  gTex,
  gravityFigure,
  massLatex,
  massOf,
  numLatex,
  plainLatex,
  ratOf,
  sciLatex,
  sig3,
  surfaceG,
  weightFigure,
} from '../gravity.ts'
import { unitTex } from '../motion.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { type Wrong, cap, retry, textChoices } from './gleichfoermig.ts'
import { type PhysCalc, type PhysGenerator, physChoices } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3a-3), Baustein „Gewicht und Gravitation“ (Id „gravitation“; docs/PHYSIK.md, „Kräfte“: Masse
// und Gewicht, Gewicht auf anderen Himmelskörpern, $g$ aus dem Gravitationsgesetz mit dem Abstand der Mittelpunkte). Zwei
// Rechenarten, beide auch frei:
// - „gewicht“: Grundlagen $F_\mathrm{G} = m\,g$ auf der Erde (Gewicht oder Masse) und Masse und Gewicht auf einem anderen
//   Himmelskörper. Vertiefung: Gewicht von der Erde auf einen anderen Himmelskörper umrechnen, größte Masse beim Heben, $g$ mit
//   Wägestück und Kraftmesser messen (auch Gramm, Tonnen, Kilonewton). Klausurniveau: $g$ aus einem Fallversuch, dann Gewicht
//   oder Masse; Faktorfragen Steighöhe ($\sim \frac{1}{g}$) und Fallzeit ($\sim \frac{1}{\sqrt g}$).
// - „gravitationsgesetz“: Grundlagen $F_\mathrm{G} = G\,\frac{m_1\,m_2}{r^2}$ (Abstand der Mittelpunkte gegeben bzw. aus Radien
//   oder Durchmessern und freiem Abstand). Vertiefung: $g$ eines Himmelskörpers aus Masse und Radius bzw. Durchmesser (auch die
//   Gewichtskraft dort), Kraft bzw. $g$ in der Höhe $h$ mit $r = R + h$. Klausurniveau: Höhe, in der die Gewichtskraft auf einen
//   Bruchteil sinkt; $g$ eines Planeten aus Vielfachen von Masse und Radius der Erde; Masse eines Himmelskörpers aus $g$ und $R$.
// Bilder: „Masse bleibt, Gewicht ändert sich“ und „Abstand der Mittelpunkte“ (phys/gravity.ts) als Freikörperbild.

const T = String.raw
export const GRAVITATION_PART = 'gravitation'
export const GRAVITATION_CARDS = {
  gewicht: 'phys-masse-gewicht',
  orte: 'phys-gewicht-orte',
  gesetz: 'phys-gravitationsgesetz',
  ortsfaktor: 'phys-ortsfaktor',
  faktor: 'phys-gravitation-faktor',
} as const
const C = GRAVITATION_CARDS

// ---------------------------------------------------------------- Zahlen und Antworten

const UNIT_FACTOR: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, t: 1000, g: 0.001, 'm/s^2': 1, km: 1000, m: 1, s: 1, '': 1 }
const OPTIONS: Readonly<Record<string, readonly string[]>> = {
  N: ['N', 'kN', 'kg', 'm/s^2'],
  kN: ['kN', 'N', 'kg'],
  kg: ['kg', 't', 'g', 'N'],
  t: ['t', 'kg', 'N'],
  'm/s^2': ['m/s^2', 'm/s', 'N'],
  km: ['km', 'm', 'm/s'],
  m: ['m', 'km', 'cm', 'm/s'],
  s: ['s', 'min', 'h', 'm'],
}
// Gewichtskräfte ab 10 kN in kN (wie in „Kraft und Beschleunigung“), Gravitationskräfte immer in N
const weightUnit = (si: number) => (si >= 1e4 ? 'kN' : 'N')
const qty = (si: number, unit: string) => (unit === '' ? numLatex(si) : T`${numLatex(si / UNIT_FACTOR[unit])}\,${unitTex(unit)}`)
// gegebene Zahl: mit Zehnerpotenz ab 10^6, sonst wie geschrieben
function givenNum(x: number): string {
  if (x < 1e6) return plainLatex(x)
  const e = Math.floor(Math.log10(x) + 1e-12)
  return sciLatex(Number((x / 10 ** e).toFixed(3)), e)
}
const given = (x: number, unit: string) => T`${givenNum(x)}\,${unitTex(unit)}`
const gGiven = (c: Celestial) => T`${gTex(c)} = ${numLatex(surfaceG(c))}\,\mathrm{m/s^2}`

// Antworten mit Zahlen: falsche mindestens 6 % neben der Lösung und 3 % auseinander (angezeigte Werte, gemessen am größeren); anders als
// gleichfoermig.ts/valueChoices auch für sehr große und sehr kleine Zahlen
function numberChoices(rng: Rng, correct: number, wrongs: readonly Wrong[], show: (x: number) => string, focus: string | undefined) {
  // relativ zum größeren der beiden Werte: falsche Werte liegen oft viele Zehnerpotenzen auseinander
  const far = (a: number, b: number, share: number) => Math.abs(sig3(a) - sig3(b)) >= share * Math.max(Math.abs(a), Math.abs(b))
  const kept: Wrong[] = []
  for (const w of wrongs) {
    if (!Number.isFinite(w.value) || !(w.value > 0)) continue
    if (far(w.value, correct, 0.06) && kept.every((k) => far(w.value, k.value, 0.03))) kept.push(w)
  }
  const values = kept.map((w) => ({ rule: w.rule, key: show(w.value), content: `$${show(w.value)}$`, value: ratOf(w.value) }))
  return { choices: physChoices(rng, { key: show(correct), content: `$${show(correct)}$` }, values, focus), kept }
}

// Zahl für den freien Modus (Werte in der angezeigten Einheit)
function freeNumber(correct: number, kept: readonly Wrong[], unit: string) {
  return physNumeric(
    ratOf(correct),
    kept.map((w) => ({ rule: w.rule, value: ratOf(w.value) })),
    unitTex(unit),
    OPTIONS[unit] ? { units: unitChoices(unit, OPTIONS[unit]) } : {},
  )
}

type NumberSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly sym: string
  // Werte in SI, angezeigt in unit ('' = ohne Einheit)
  readonly si: number
  readonly unit: string
  readonly wrongs: readonly Wrong[]
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly focus: string | undefined
  readonly forces?: ForceFigure
  // gültige Ziffern der Anzeige (sonst drei)
  readonly digits?: number
}

// Schritt mit einer Zahl als Antwort. kept: falsche Werte (in SI), die als Antwort dastehen; nur sie rechnen spätere Schritte weiter
function numberStep(rng: Rng, o: NumberSpec, free: boolean): { step: GuidedStep; kept: Wrong[] } {
  const k = UNIT_FACTOR[o.unit]
  const d = o.digits ?? 3
  const show = (y: number) => (o.unit === '' ? T`${o.sym} = ${numLatex(y, d)}` : T`${o.sym} = ${numLatex(y, d)}\,${unitTex(o.unit)}`)
  const { choices, kept } = numberChoices(rng, o.si / k, o.wrongs.map((w) => ({ ...w, value: w.value / k })), show, o.focus)
  const shown = kept.filter((w) => choices.some((c) => c.errorRuleId === w.rule && c.content === `$${show(w.value)}$`))
  return {
    step: {
      id: o.id,
      title: o.title,
      question: o.question,
      choices,
      hint: o.hint,
      explanation: { detailed: o.detailed, short: `$${show(o.si / k)}$` },
      established: show(o.si / k),
      cards: [...o.cards],
      ...(free ? { numeric: freeNumber(o.si / k, kept, o.unit) } : {}),
      ...(o.forces ? { forces: o.forces } : {}),
    },
    kept: shown.map((w) => ({ ...w, value: w.value * k })),
  }
}

type Q = Readonly<Record<string, number>>
type Fx = { readonly tex: string; readonly f: (q: Q) => number }
type AltFx = Fx & { readonly rule: string }
const alike = (a: number, b: number) => Math.abs(a - b) <= 0.01 * Math.max(Math.abs(a), Math.abs(b), 1e-300)

type FormulaSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly right: Fx
  readonly alts: readonly AltFx[]
  readonly q: Q
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly focus: string | undefined
  readonly forces?: ForceFigure
}

// Formel wählen: falsche Formeln nur, wo sie mit den Werten der Aufgabe etwas anderes ergeben. shown: falsche Formeln, die
// dastehen, mit ihrem Wert (für den nächsten Schritt)
function formulaStep(rng: Rng, o: FormulaSpec): { step: GuidedStep; shown: Wrong[] } {
  const r = o.right.f(o.q)
  const kept = o.alts.filter((a) => Number.isFinite(a.f(o.q)) && a.f(o.q) > 0 && !alike(a.f(o.q), r))
  const choices = textChoices(rng, `$${o.right.tex}$`, kept.map((a) => ({ rule: a.rule, content: `$${a.tex}$` })), o.focus)
  const shown = kept.filter((a) => choices.some((c) => c.content === `$${a.tex}$`)).map((a) => ({ rule: a.rule, value: a.f(o.q) }))
  return {
    step: {
      id: o.id,
      title: o.title,
      question: o.question,
      choices,
      hint: o.hint,
      explanation: { detailed: o.detailed, short: `$${o.right.tex}$` },
      established: o.right.tex,
      cards: [...o.cards],
      ...(o.forces ? { forces: o.forces } : {}),
    },
    shown,
  }
}

// Auswahl aus Texten mit Formeln (Abstand, Zusammenhang): jede falsche steht da
function choiceStep(rng: Rng, o: { id: string; title: string; question: string; right: string; wrong: readonly { rule: string; tex: string }[]; hint: string; detailed: string; cards: readonly string[]; focus: string | undefined; forces?: ForceFigure }): GuidedStep {
  return {
    id: o.id,
    title: o.title,
    question: o.question,
    choices: textChoices(rng, `$${o.right}$`, o.wrong.map((w) => ({ rule: w.rule, content: `$${w.tex}$` })), o.focus),
    hint: o.hint,
    explanation: { detailed: o.detailed, short: `$${o.right}$` },
    established: o.right,
    cards: [...o.cards],
    ...(o.forces ? { forces: o.forces } : {}),
  }
}

const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((c) => c.errorRuleId === rule))
const ok = (steps: readonly GuidedStep[]) => steps.every((st) => st.choices.length >= 3)

// ---------------------------------------------------------------- Dinge mit Masse

type Thing = {
  readonly id: string
  // „ein Geologenhammer“, „der Hammer“, „den Hammer“, „einen Geologenhammer“
  readonly nom: string
  readonly def: string
  readonly acc: string
  readonly indAcc: string
  readonly pron: 'er' | 'sie' | 'es'
  // Massen in kg
  readonly masses: readonly number[]
  // Einheit der Masse in der Vertiefung (Gramm, Tonnen) bzw. kg
  readonly unit: 'kg' | 'g' | 't'
  // kommt auch auf anderen Himmelskörpern vor (Raumfahrt)
  readonly space: boolean
  // wer die Gewichtskraft anzeigt
  readonly meter: string
  // kann man fallen lassen (Fallversuch)
  readonly drop?: true
}

const ACC_PRON = { er: 'ihn', sie: 'sie', es: 'es' } as const

export const THINGS: readonly Thing[] = [
  { id: 'hammer', nom: 'ein Geologenhammer', def: 'der Hammer', acc: 'den Hammer', indAcc: 'einen Geologenhammer', pron: 'er', masses: [0.8, 1, 1.2, 1.5], unit: 'kg', space: true, meter: 'Ein Kraftmesser', drop: true },
  { id: 'probe', nom: 'eine Gesteinsprobe', def: 'die Gesteinsprobe', acc: 'die Gesteinsprobe', indAcc: 'eine Gesteinsprobe', pron: 'sie', masses: [0.25, 0.4, 0.5, 0.75], unit: 'g', space: true, meter: 'Ein Kraftmesser', drop: true },
  { id: 'astronautin', nom: 'eine Astronautin mit Raumanzug', def: 'die Astronautin', acc: 'die Astronautin', indAcc: 'eine Astronautin mit Raumanzug', pron: 'sie', masses: [130, 140, 150, 160], unit: 'kg', space: true, meter: 'Eine Kraftmessplatte' },
  { id: 'rover', nom: 'ein Rover', def: 'der Rover', acc: 'den Rover', indAcc: 'einen Rover', pron: 'er', masses: [180, 210, 900, 1000], unit: 'kg', space: true, meter: 'Eine Kranwaage' },
  { id: 'lander', nom: 'eine Landesonde', def: 'die Landesonde', acc: 'die Landesonde', indAcc: 'eine Landesonde', pron: 'sie', masses: [350, 600, 800, 1200, 1500], unit: 'kg', space: true, meter: 'Eine Kranwaage' },
  { id: 'kanister', nom: 'ein Wasserkanister', def: 'der Kanister', acc: 'den Kanister', indAcc: 'einen Wasserkanister', pron: 'er', masses: [10, 12, 20, 25], unit: 'kg', space: true, meter: 'Ein Kraftmesser', drop: true },
  { id: 'werkzeugkiste', nom: 'eine Werkzeugkiste', def: 'die Werkzeugkiste', acc: 'die Werkzeugkiste', indAcc: 'eine Werkzeugkiste', pron: 'sie', masses: [8, 12, 15, 18], unit: 'kg', space: true, meter: 'Ein Kraftmesser', drop: true },
  { id: 'apfel', nom: 'ein Apfel', def: 'der Apfel', acc: 'den Apfel', indAcc: 'einen Apfel', pron: 'er', masses: [0.1, 0.12, 0.15, 0.18], unit: 'g', space: false, meter: 'Ein Kraftmesser' },
  { id: 'smartphone', nom: 'ein Smartphone', def: 'das Smartphone', acc: 'das Smartphone', indAcc: 'ein Smartphone', pron: 'es', masses: [0.16, 0.18, 0.2, 0.22], unit: 'g', space: false, meter: 'Ein Kraftmesser' },
  { id: 'koffer', nom: 'ein Koffer', def: 'der Koffer', acc: 'den Koffer', indAcc: 'einen Koffer', pron: 'er', masses: [15, 18, 20, 23], unit: 'kg', space: false, meter: 'Eine Kofferwaage' },
  { id: 'paket', nom: 'ein Paket', def: 'das Paket', acc: 'das Paket', indAcc: 'ein Paket', pron: 'es', masses: [2, 2.5, 5, 7.5, 10], unit: 'kg', space: false, meter: 'Ein Kraftmesser' },
  { id: 'zementsack', nom: 'ein Sack Zement', def: 'der Sack', acc: 'den Sack', indAcc: 'einen Sack Zement', pron: 'er', masses: [25, 40], unit: 'kg', space: false, meter: 'Ein Kraftmesser' },
  { id: 'traeger', nom: 'ein Stahlträger', def: 'der Stahlträger', acc: 'den Stahlträger', indAcc: 'einen Stahlträger', pron: 'er', masses: [600, 800, 1200, 1500, 2500], unit: 't', space: false, meter: 'Eine Kranwaage' },
  { id: 'pkw', nom: 'ein Pkw', def: 'der Pkw', acc: 'den Pkw', indAcc: 'einen Pkw', pron: 'er', masses: [1100, 1250, 1400, 1600], unit: 't', space: false, meter: 'Eine Kranwaage' },
  { id: 'container', nom: 'ein beladener Container', def: 'der Container', acc: 'den Container', indAcc: 'einen beladenen Container', pron: 'er', masses: [2200, 3500, 8000, 12000], unit: 't', space: false, meter: 'Eine Kranwaage' },
]

const SPACE_THINGS = THINGS.filter((t) => t.space)
// Himmelskörper mit fester Oberfläche außer der Erde
export const OTHER_SOLID = CELESTIALS.filter((c) => c.solid && c.id !== 'erde')
// … wo Menschen und Rover hinkommen könnten: ohne die Venus (92 bar, 460 °C; dort landeten nur Sonden)
export const VISITABLE = OTHER_SOLID.filter((c) => c.id !== 'venus')
// … wo ein Fallversuch oder Sprung ohne Luftwiderstand und Auftrieb sinnvoll ist: auch ohne Titan (1,5 bar)
export const AIRLESS = VISITABLE.filter((c) => c.id !== 'titan')

// Masse als Angabe in der Einheit der Vertiefung (oder in kg)
const massText = (m: number, unit: 'kg' | 'g' | 't') => given(m / UNIT_FACTOR[unit], unit)
const weightText = (F: number) => given(F / UNIT_FACTOR[weightUnit(F)], weightUnit(F))

// ---------------------------------------------------------------- Rechenart „gewicht“

type GwVariant = 'gewicht' | 'masse' | 'ort' | 'umrechnen' | 'heben' | 'g-messen' | 'fall' | 'sprung' | 'fallzeit'
const GW_VARIANTS: Readonly<Record<1 | 2 | 3, readonly GwVariant[]>> = { 1: ['gewicht', 'masse', 'ort'], 2: ['umrechnen', 'heben', 'g-messen'], 3: ['fall', 'sprung', 'fallzeit'] }

// Fehler je Variante (für gezieltes Üben: nur Varianten, in denen der Fehler vorkommen kann)
const GW_RULES: Readonly<Record<GwVariant, readonly string[]>> = {
  gewicht: ['phys-kb-mal-geteilt', 'phys-kb-kehrwert', 'phys-grav-masse-gewicht'],
  masse: ['phys-kb-mal-geteilt', 'phys-kb-kehrwert', 'phys-grav-masse-gewicht'],
  ort: ['phys-grav-masse-aendert', 'phys-grav-masse-gewicht', 'phys-grav-g-erde', 'phys-kb-mal-geteilt'],
  umrechnen: ['phys-kb-mal-geteilt', 'phys-grav-masse-gewicht', 'phys-vorsatz-nicht-umgerechnet', 'phys-grav-gewicht-eingesetzt', 'phys-grav-gewicht-gleich', 'phys-bew-faktor-kehrwert'],
  heben: ['phys-kb-mal-geteilt', 'phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg', 'phys-grav-g-erde', 'phys-bew-faktor-kehrwert'],
  'g-messen': ['phys-kb-mal-geteilt', 'phys-kb-kehrwert', 'phys-kb-masse-nicht-kg'],
  fall: ['phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen', 'phys-bew-kehrwert', 'phys-grav-g-erde', 'phys-grav-masse-gewicht', 'phys-kb-mal-geteilt'],
  sprung: ['phys-bew-faktor-kehrwert', 'phys-bew-faktor-quadrat', 'phys-grav-g-erde'],
  fallzeit: ['phys-bew-faktor-linear', 'phys-bew-faktor-kehrwert', 'phys-grav-g-erde'],
}

const unique = (lists: readonly (readonly string[])[]) => [...new Set(lists.flat())]
const levelRules = (variants: Readonly<Record<1 | 2 | 3, readonly string[]>>, rules: Readonly<Record<string, readonly string[]>>): Readonly<Record<Level, readonly string[]>> => ({
  1: unique(variants[1].map((v) => rules[v])),
  2: unique(variants[2].map((v) => rules[v])),
  3: unique(variants[3].map((v) => rules[v])),
  4: [],
  5: [],
})
export const GEWICHT_LEVEL_RULES = levelRules(GW_VARIANTS, GW_RULES)

const WEIGHT_CAPTION_ONE = 'Im Bild hängt der Körper an einem Kraftmesser; gezeichnet ist nur die Gewichtskraft.'
const WEIGHT_CAPTION = 'Im Bild hängt derselbe Körper an einem Kraftmesser, links auf der Erde, rechts am anderen Ort: gleiche Masse, verschiedene Gewichtskraft. Die Pfeile stehen im Verhältnis der Beträge.'

const F_G = T`F_\mathrm{G}`
const FORMULA_HINT = T`Die Gewichtskraft ist Masse mal Fallbeschleunigung des Orts. Prüfe die Einheit: $1\,\mathrm{kg} \cdot 1\,\mathrm{m/s^2} = 1\,\mathrm{N}$.`

// Grundlagen auf der Erde: Gewicht aus der Masse oder Masse aus dem Gewicht
function earthTask(rng: Rng, ref: TaskRef, focus: string | undefined, variant: 'gewicht' | 'masse', th: Thing): PhysCalc | null {
  const m = rng.pick(th.masses)
  const steps: GuidedStep[] = []
  const figure = weightFigure([{ title: 'Erde', g: G }], th.def)
  if (variant === 'gewicht') {
    const F = m * G
    const q: Q = { m }
    const fs = formulaStep(rng, {
      id: 'formel',
      title: 'Formel wählen',
      question: 'Gegeben sind $m$ und $g$. Welche Formel liefert die Gewichtskraft?',
      right: { tex: T`${F_G} = m\,g`, f: (x) => x.m * G },
      alts: [
        { rule: 'phys-kb-mal-geteilt', tex: T`${F_G} = \frac{m}{g}`, f: (x) => x.m / G },
        { rule: 'phys-kb-kehrwert', tex: T`${F_G} = \frac{g}{m}`, f: (x) => G / x.m },
        { rule: 'phys-grav-masse-gewicht', tex: T`${F_G} = m`, f: (x) => x.m },
      ],
      q,
      hint: FORMULA_HINT,
      detailed: T`Die Gewichtskraft ist die Kraft, mit der die Erde den Körper anzieht: $${F_G} = m\,g$. Sie wächst mit der Masse und mit der Fallbeschleunigung des Orts.`,
      cards: [C.gewicht],
      focus,
    })
    steps.push(fs.step)
    steps.push(
      numberStep(rng, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: `Setze ein: Wie groß ist die Gewichtskraft auf ${th.acc}?`,
        sym: F_G,
        si: F,
        unit: 'N',
        wrongs: fs.shown,
        hint: T`Setze $m$ in Kilogramm und $g$ in $\mathrm{m/s^2}$ ein; $\mathrm{kg{\cdot}m/s^2} = \mathrm{N}$.`,
        detailed: T`$${F_G} = m\,g = ${given(m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} = ${qty(F, 'N')}$.`,
        cards: [C.gewicht],
        focus,
      }, true).step,
    )
    if (!ok(steps) || (focus && GW_RULES.gewicht.includes(focus) && !has(steps, focus))) return null
    return {
      task: {
        ref,
        instruction: 'Masse und Gewichtskraft',
        note: `${cap(th.nom)} hat die Masse $m = ${given(m, 'kg')}$. Wie groß ist die Gewichtskraft auf ${th.acc} an der Erdoberfläche ($${G_LATEX}$)?`,
        steps,
        cards: [C.gewicht],
        answerLabel: F_G,
        resultLatex: T`${F_G} = ${qty(F, 'N')}`,
        resultForces: figure,
        resultNote: WEIGHT_CAPTION_ONE,
      },
      form: 'gw:1:gewicht',
      substance: th.id,
    }
  }
  const F = sig3(m * G)
  const mass = F / G
  const q: Q = { F }
  const fs = formulaStep(rng, {
    id: 'formel',
    title: 'Formel wählen',
    question: 'Gegeben sind die Gewichtskraft und $g$. Welche Formel liefert die Masse?',
    right: { tex: T`m = \frac{${F_G}}{g}`, f: (x) => x.F / G },
    alts: [
      { rule: 'phys-kb-mal-geteilt', tex: T`m = ${F_G}\,g`, f: (x) => x.F * G },
      { rule: 'phys-kb-kehrwert', tex: T`m = \frac{g}{${F_G}}`, f: (x) => G / x.F },
      { rule: 'phys-grav-masse-gewicht', tex: T`m = ${F_G}`, f: (x) => x.F },
    ],
    q,
    hint: FORMULA_HINT,
    detailed: T`Aus $${F_G} = m\,g$ folgt durch Teilen durch $g$: $m = \frac{${F_G}}{g}$. Die Masse ist in Kilogramm eine kleinere Zahl als die Gewichtskraft in Newton.`,
    cards: [C.gewicht],
    focus,
  })
  steps.push(fs.step)
  steps.push(
    numberStep(rng, {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: `Setze ein: Welche Masse hat ${th.def}?`,
      sym: 'm',
      si: mass,
      unit: 'kg',
      wrongs: fs.shown,
      hint: T`$\frac{\mathrm{N}}{\mathrm{m/s^2}} = \frac{\mathrm{kg{\cdot}m/s^2}}{\mathrm{m/s^2}} = \mathrm{kg}$.`,
      detailed: T`$m = \frac{${F_G}}{g} = \frac{${given(F, 'N')}}{9{,}81\,\mathrm{m/s^2}} = ${qty(mass, 'kg')}$.`,
      cards: [C.gewicht],
      focus,
    }, true).step,
  )
  if (!ok(steps) || (focus && GW_RULES.masse.includes(focus) && !has(steps, focus))) return null
  return {
    task: {
      ref,
      instruction: 'Masse und Gewichtskraft',
      note: `${th.meter} zeigt die Gewichtskraft auf ${th.acc}: $${F_G} = ${given(F, 'N')}$. Welche Masse hat ${th.def} ($${G_LATEX}$)?`,
      steps,
      cards: [C.gewicht],
      answerLabel: 'm',
      resultLatex: T`m = ${qty(mass, 'kg')}`,
      resultForces: figure,
      resultNote: WEIGHT_CAPTION_ONE,
    },
    form: 'gw:1:masse',
    substance: th.id,
  }
}

// Grundlagen: Masse und Gewicht auf einem anderen Himmelskörper
function placeTask(rng: Rng, ref: TaskRef, focus: string | undefined, th: Thing, body: Celestial): PhysCalc | null {
  const m = rng.pick(th.masses)
  const gx = surfaceG(body)
  const F = m * gx
  const unit = weightUnit(F)
  const s1 = numberStep(rng, {
    id: 'masse',
    title: 'Masse dort',
    question: `Welche Masse hat ${th.def} ${body.on}?`,
    sym: 'm',
    si: m,
    unit: 'kg',
    wrongs: [
      { rule: 'phys-grav-masse-aendert', value: (m * gx) / G },
      { rule: 'phys-grav-masse-gewicht', value: m * gx },
    ],
    hint: 'Hängt die Masse eines Körpers davon ab, wo er sich befindet?',
    detailed: T`Die Masse ist überall gleich: $m = ${given(m, 'kg')}$, ${body.on} wie auf der Erde. Mit dem Ort ändert sich nur die Gewichtskraft.`,
    cards: [C.gewicht],
    focus,
  }, false)
  const carried: Wrong[] = s1.kept.map((w) => ({ rule: w.rule, value: w.value * gx }))
  const s2 = numberStep(rng, {
    id: 'gewicht',
    title: 'Gewichtskraft dort',
    question: `Wie groß ist die Gewichtskraft auf ${th.acc} ${body.on}?`,
    sym: F_G,
    si: F,
    unit,
    wrongs: [{ rule: 'phys-grav-g-erde', value: m * G }, { rule: 'phys-kb-mal-geteilt', value: m / gx }, { rule: 'phys-grav-masse-gewicht', value: m }, ...carried],
    hint: T`$${F_G} = m\,g$ mit der Fallbeschleunigung des Orts, an dem der Körper ist.`,
    detailed: T`$${F_G} = m\,${gTex(body)} = ${given(m, 'kg')} \cdot ${numLatex(gx)}\,\mathrm{m/s^2} = ${qty(F, unit)}$. Auf der Erde wären es $${qty(m * G, weightUnit(m * G))}$.`,
    cards: [C.gewicht],
    focus,
  }, true)
  const steps = [s1.step, s2.step]
  if (!ok(steps) || (focus && GW_RULES.ort.includes(focus) && !has(steps, focus))) return null
  return {
    task: {
      ref,
      instruction: 'Masse und Gewichtskraft an einem anderen Ort',
      note: `Auf der Erde hat ${th.nom} die Masse $m = ${given(m, 'kg')}$. Jetzt ist ${th.pron} ${body.on}, wo $${gGiven(body)}$ gilt. Welche Masse hat ${th.pron} dort, und wie groß ist die Gewichtskraft auf ${ACC_PRON[th.pron]}?`,
      steps,
      cards: [C.gewicht],
      answerLabel: F_G,
      resultLatex: T`${F_G} = ${qty(F, unit)}`,
      resultNote: T`Die Masse bleibt $m = ${given(m, 'kg')}$. ${WEIGHT_CAPTION}`,
      resultForces: weightFigure([{ title: 'Erde', g: G }, { title: body.name, g: gx }], th.def),
    },
    form: 'gw:1:ort',
    substance: `${th.id}-${body.id}`,
  }
}

// Vertiefung: Gewicht von der Erde auf einen anderen Himmelskörper umrechnen
function convertTask(rng: Rng, ref: TaskRef, focus: string | undefined, th: Thing, body: Celestial): PhysCalc | null {
  // gezielt „Vorsatz nicht umgerechnet“: eine Last, deren Gewichtskraft in kN dasteht
  const heavy = focus === 'phys-vorsatz-nicht-umgerechnet'
  const masses = heavy ? th.masses.filter((x) => x * G >= 1e4) : th.masses
  if (masses.length === 0) return null
  const FE = sig3(rng.pick(masses) * G)
  const unitE = weightUnit(FE)
  const gx = surfaceG(body)
  const m = FE / G
  const FX = m * gx
  const unitX = weightUnit(FX)
  const wrongMass: Wrong[] = [
    { rule: 'phys-kb-mal-geteilt', value: FE * G },
    { rule: 'phys-grav-masse-gewicht', value: FE },
  ]
  if (unitE === 'kN') wrongMass.push({ rule: 'phys-vorsatz-nicht-umgerechnet', value: FE / 1000 / G })
  const s1 = numberStep(rng, {
    id: 'masse',
    title: 'Masse',
    question: `Welche Masse hat ${th.def}?`,
    sym: 'm',
    si: m,
    unit: 'kg',
    wrongs: wrongMass,
    hint: T`Aus der Gewichtskraft auf der Erde: $m = \frac{${F_G}}{g}$. Rechne Kilonewton vorher in Newton um.`,
    detailed: T`$m = \frac{${F_G}}{g} = \frac{${qty(FE, 'N')}}{9{,}81\,\mathrm{m/s^2}} = ${qty(m, 'kg')}$. Diese Masse hat ${th.def} überall.`,
    cards: [C.orte],
    focus,
  }, false)
  const carried: Wrong[] = s1.kept.map((w) => ({ rule: w.rule, value: w.value * gx }))
  const s2 = numberStep(rng, {
    id: 'gewicht',
    title: 'Gewichtskraft dort',
    question: `Wie groß ist die Gewichtskraft auf ${th.acc} ${body.on}?`,
    sym: F_G,
    si: FX,
    unit: unitX,
    // die Gewichtskraft der Erde einfach übernommen (Nachtrag Gravitation; vorher unter „mit g der Erde gerechnet“)
    wrongs: [{ rule: 'phys-grav-gewicht-eingesetzt', value: FE * gx }, { rule: 'phys-grav-gewicht-gleich', value: FE }, { rule: 'phys-bew-faktor-kehrwert', value: (FE * G) / gx }, ...carried],
    hint: T`Dieselbe Masse, aber mit dem $g$ des anderen Orts: $${F_G} = m\,${gTex(body)}$.`,
    detailed: T`$${F_G} = m\,${gTex(body)} = ${qty(m, 'kg')} \cdot ${numLatex(gx)}\,\mathrm{m/s^2} = ${qty(FX, unitX)}$. Kürzer: Die Gewichtskraft ändert sich im Verhältnis der Fallbeschleunigungen, $${F_G} \cdot \frac{${gTex(body)}}{g}$.`,
    cards: [C.orte],
    focus,
  }, true)
  const steps = [s1.step, s2.step]
  if (!ok(steps) || (focus && GW_RULES.umrechnen.includes(focus) && !has(steps, focus))) return null
  return {
    task: {
      ref,
      instruction: 'Gewichtskraft an einem anderen Ort',
      note: `Auf der Erde wirkt auf ${th.acc} die Gewichtskraft $${F_G} = ${weightText(FE)}$ ($${G_LATEX}$). Wie groß ist die Gewichtskraft auf ${ACC_PRON[th.pron]} ${body.on} ($${gGiven(body)}$)?`,
      steps,
      cards: [C.orte],
      answerLabel: F_G,
      resultLatex: T`${F_G} = ${qty(FX, unitX)}`,
      resultForces: weightFigure([{ title: 'Erde', g: G }, { title: body.name, g: gx }], th.def),
      resultNote: WEIGHT_CAPTION,
    },
    form: `gw:2:umrechnen:${unitE}`,
    substance: `${th.id}-${body.id}`,
  }
}

type Lifter = { readonly id: string; readonly text: string; readonly who: string; readonly what: string; readonly unit: 'kg' | 't'; readonly masses: readonly number[] }
const LIFTERS: readonly Lifter[] = [
  { id: 'astronautin', text: 'Eine Astronautin kann auf der Erde eine Kiste mit höchstens {m} anheben.', who: 'sie', what: 'die Kiste', unit: 'kg', masses: [30, 35, 40, 45, 50] },
  { id: 'roboterarm', text: 'Der Roboterarm einer Raumsonde hebt auf der Erde höchstens eine Last von {m}.', who: 'er', what: 'die Last', unit: 'kg', masses: [8, 10, 12, 15, 20] },
  { id: 'kran', text: 'Ein Montagekran für eine Raumstation hebt auf der Erde Lasten bis {m}.', who: 'er', what: 'die Last', unit: 't', masses: [1500, 2000, 2500, 3000, 4000] },
  { id: 'seilwinde', text: 'Die Seilwinde eines Rovers zieht auf der Erde eine Last von höchstens {m} senkrecht hoch.', who: 'sie', what: 'die Last', unit: 'kg', masses: [100, 120, 150, 200] },
]

// Vertiefung: Mit derselben größten Kraft hebt man dort, wo g kleiner ist, mehr Masse
function liftTask(rng: Rng, ref: TaskRef, focus: string | undefined, lf: Lifter, body: Celestial): PhysCalc | null {
  const mE = rng.pick(lf.masses)
  const gx = surfaceG(body)
  const F = mE * G
  const mX = F / gx
  const wrongForce: Wrong[] = [
    { rule: 'phys-kb-mal-geteilt', value: mE / G },
    { rule: 'phys-grav-masse-gewicht', value: mE },
  ]
  if (lf.unit === 't') wrongForce.push({ rule: 'phys-kb-masse-nicht-kg', value: (mE / 1000) * G })
  const fUnit = weightUnit(F)
  const s1 = numberStep(rng, {
    id: 'kraft',
    title: 'Größte Kraft',
    question: `Wie groß ist die größte Kraft, mit der ${lf.who} heben kann?`,
    sym: T`F_\mathrm{max}`,
    si: F,
    unit: fUnit,
    wrongs: wrongForce,
    hint: T`Beim Anheben muss die Kraft mindestens so groß sein wie die Gewichtskraft der Last auf der Erde. Masse in Kilogramm.`,
    detailed: T`$F_\mathrm{max} = m\,g = ${qty(mE, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} = ${qty(F, fUnit)}$.`,
    cards: [C.orte],
    focus,
  }, false)
  const carried: Wrong[] = s1.kept.map((w) => ({ rule: w.rule, value: w.value / gx }))
  const s2 = numberStep(rng, {
    id: 'masse',
    title: 'Masse dort',
    question: `Welche Masse kann ${lf.who} ${body.on} mit dieser Kraft gerade noch heben?`,
    sym: T`m_\mathrm{max}`,
    si: mX,
    unit: lf.unit,
    wrongs: [{ rule: 'phys-grav-g-erde', value: F / G }, { rule: 'phys-kb-mal-geteilt', value: F * gx }, { rule: 'phys-bew-faktor-kehrwert', value: (mE * gx) / G }, ...carried],
    hint: T`Dieselbe Kraft gleicht ${body.on} eine Gewichtskraft $m\,${gTex(body)}$ aus. Wonach musst du umstellen?`,
    detailed: T`$m_\mathrm{max} = \frac{F_\mathrm{max}}{${gTex(body)}} = \frac{${qty(F, 'N')}}{${numLatex(gx)}\,\mathrm{m/s^2}} = ${qty(mX, lf.unit)}$. Wo $g$ kleiner ist, hebt man mit derselben Kraft mehr Masse.`,
    cards: [C.orte],
    focus,
  }, true)
  const steps = [s1.step, s2.step]
  if (!ok(steps) || (focus && GW_RULES.heben.includes(focus) && !has(steps, focus))) return null
  return {
    task: {
      ref,
      instruction: 'Größte Last an einem anderen Ort',
      note: `${lf.text.replace('{m}', `$m = ${massText(mE, lf.unit)}$`)} Welche Masse kann ${lf.who} mit derselben größten Kraft ${body.on} heben ($${gGiven(body)}$, auf der Erde $${G_LATEX}$)?`,
      steps,
      cards: [C.orte],
      answerLabel: T`m_\mathrm{max}`,
      resultLatex: T`m_\mathrm{max} = ${qty(mX, lf.unit)}`,
      resultForces: weightFigure([{ title: 'Erde', g: G }, { title: body.name, g: gx }], lf.what, T`m`),
      resultNote: 'Gezeichnet ist die Gewichtskraft auf dieselbe Masse. Wo sie kleiner ist, schafft dieselbe Kraft eine größere Masse.',
    },
    form: 'gw:2:heben',
    substance: `${lf.id}-${body.id}`,
  }
}

// Vertiefung: g mit Wägestück und Kraftmesser messen
function measureTask(rng: Rng, ref: TaskRef, focus: string | undefined, body: Celestial, inGram: boolean): PhysCalc | null {
  const m = rng.pick(inGram ? [0.2, 0.25, 0.5] : [0.5, 1, 2, 2.5, 5])
  const gx = surfaceG(body)
  const F = sig3(m * gx)
  const g = F / m
  const fs = formulaStep(rng, {
    id: 'formel',
    title: 'Formel wählen',
    question: 'Gegeben sind die Masse des Wägestücks und die angezeigte Kraft. Welche Formel liefert die Fallbeschleunigung?',
    right: { tex: T`g = \frac{${F_G}}{m}`, f: (x) => x.F / x.m },
    alts: [
      { rule: 'phys-kb-mal-geteilt', tex: T`g = ${F_G}\,m`, f: (x) => x.F * x.m },
      { rule: 'phys-kb-kehrwert', tex: T`g = \frac{m}{${F_G}}`, f: (x) => x.m / x.F },
    ],
    q: { F, m },
    hint: T`Der Kraftmesser zeigt die Gewichtskraft $${F_G} = m\,g$. Stelle nach $g$ um und prüfe die Einheit: $\frac{\mathrm{N}}{\mathrm{kg}} = \mathrm{m/s^2}$.`,
    detailed: T`Aus $${F_G} = m\,g$ folgt $g = \frac{${F_G}}{m}$: Kraft pro Kilogramm, $1\,\frac{\mathrm{N}}{\mathrm{kg}} = 1\,\mathrm{m/s^2}$.`,
    cards: [C.orte],
    focus,
  })
  const wrongs: Wrong[] = [...fs.shown]
  if (inGram) wrongs.push({ rule: 'phys-kb-masse-nicht-kg', value: F / (m * 1000) })
  const s2 = numberStep(rng, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: `Setze ein: Wie groß ist die Fallbeschleunigung ${body.on}?`,
    sym: gTex(body),
    si: g,
    unit: 'm/s^2',
    wrongs,
    hint: 'Masse in Kilogramm, Kraft in Newton.',
    detailed: T`$${gTex(body)} = \frac{${F_G}}{m} = \frac{${given(F, 'N')}}{${qty(m, 'kg')}} = ${qty(g, 'm/s^2')}$.`,
    cards: [C.orte],
    focus,
  }, true)
  const steps = [fs.step, s2.step]
  if (!ok(steps) || (focus && GW_RULES['g-messen'].includes(focus) && !has(steps, focus))) return null
  const share = Math.round((100 * g) / G)
  return {
    task: {
      ref,
      instruction: 'Fallbeschleunigung messen',
      note: `Eine Landesonde setzt ${body.on} auf. Ein Wägestück mit $m = ${massText(m, inGram ? 'g' : 'kg')}$ hängt dort an einem Kraftmesser, der $${F_G} = ${given(F, 'N')}$ anzeigt. Wie groß ist die Fallbeschleunigung ${body.on}?`,
      steps,
      cards: [C.orte],
      answerLabel: gTex(body),
      resultLatex: T`${gTex(body)} = ${qty(g, 'm/s^2')}`,
      resultNote: `Das sind etwa $${share}\\,\\%$ der Fallbeschleunigung auf der Erde. ${WEIGHT_CAPTION}`,
      resultForces: weightFigure([{ title: 'Erde', g: G }, { title: body.name, g }], 'das Wägestück'),
    },
    form: `gw:2:g-messen:${inGram ? 'g' : 'kg'}`,
    substance: body.id,
  }
}

// Klausurniveau: g aus einem Fallversuch, dann Gewicht oder Masse
function fallTask(rng: Rng, ref: TaskRef, focus: string | undefined, th: Thing, body: Celestial, ask: 'gewicht' | 'masse'): PhysCalc | null {
  const h = rng.pick([1, 1.2, 1.5, 1.8, 2])
  const gx = surfaceG(body)
  const t = sig3(Math.sqrt((2 * h) / gx))
  const g = (2 * h) / (t * t)
  const m = rng.pick(th.masses)
  const fs = formulaStep(rng, {
    id: 'formel',
    title: 'Formel für g',
    question: 'Der Körper fällt aus der Ruhe, ohne Luftwiderstand. Welche Formel liefert die Fallbeschleunigung aus $h$ und $t$?',
    right: { tex: T`g = \frac{2\,h}{t^2}`, f: (x) => (2 * x.h) / (x.t * x.t) },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`g = \frac{h}{t^2}`, f: (x) => x.h / (x.t * x.t) },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`g = \frac{2\,h}{t}`, f: (x) => (2 * x.h) / x.t },
      { rule: 'phys-bew-kehrwert', tex: T`g = \frac{t^2}{2\,h}`, f: (x) => (x.t * x.t) / (2 * x.h) },
    ],
    q: { h, t },
    hint: T`Fall aus der Ruhe: $h = \frac{1}{2}\,g\,t^2$. Stelle nach $g$ um.`,
    detailed: T`Aus $h = \frac{1}{2}\,g\,t^2$ folgt $g = \frac{2\,h}{t^2}$.`,
    cards: [C.orte],
    focus,
  })
  const s2 = numberStep(rng, {
    id: 'g',
    title: 'Fallbeschleunigung',
    question: `Wie groß ist die Fallbeschleunigung ${body.on}?`,
    sym: gTex(body),
    si: g,
    unit: 'm/s^2',
    wrongs: fs.shown,
    hint: 'Setze $h$ in Metern und $t$ in Sekunden ein; das Quadrat gilt nur für $t$.',
    detailed: T`$${gTex(body)} = \frac{2\,h}{t^2} = \frac{2 \cdot ${given(h, 'm')}}{(${given(t, 's')})^2} = ${qty(g, 'm/s^2')}$.`,
    cards: [C.orte],
    focus,
  }, false)
  const steps: GuidedStep[] = [fs.step, s2.step]
  let note: string
  let result: { sym: string; si: number; unit: string }
  const start = `${cap(body.on)} lässt eine Astronautin ${th.acc} aus der Höhe $h = ${given(h, 'm')}$ fallen; nach $t = ${given(t, 's')}$ ist ${th.pron} am Boden (ohne Luftwiderstand).`
  if (ask === 'gewicht') {
    const F = m * g
    const unit = weightUnit(F)
    steps.push(
      numberStep(rng, {
        id: 'gewicht',
        title: 'Gewichtskraft',
        question: `Wie groß ist die Gewichtskraft auf ${th.acc} ${body.on}?`,
        sym: F_G,
        si: F,
        unit,
        wrongs: [{ rule: 'phys-grav-g-erde', value: m * G }, { rule: 'phys-grav-masse-gewicht', value: m }, ...s2.kept.map((w) => ({ rule: w.rule, value: m * w.value }))],
        hint: T`$${F_G} = m\,g$ mit dem eben bestimmten $g$.`,
        detailed: T`$${F_G} = m\,${gTex(body)} = ${given(m, 'kg')} \cdot ${qty(g, 'm/s^2')} = ${qty(F, unit)}$.`,
        cards: [C.orte],
        focus,
      }, true).step,
    )
    note = `${start} ${cap(th.def)} hat die Masse $m = ${given(m, 'kg')}$. Wie groß ist die Gewichtskraft auf ${ACC_PRON[th.pron]} ${body.on}?`
    result = { sym: F_G, si: F, unit }
  } else {
    const F = sig3(m * g)
    const mass = F / g
    steps.push(
      numberStep(rng, {
        id: 'masse',
        title: 'Masse',
        question: `Welche Masse hat ${th.def}?`,
        sym: 'm',
        si: mass,
        unit: 'kg',
        wrongs: [{ rule: 'phys-grav-g-erde', value: F / G }, { rule: 'phys-kb-mal-geteilt', value: F * g }, { rule: 'phys-grav-masse-gewicht', value: F }, ...s2.kept.map((w) => ({ rule: w.rule, value: F / w.value }))],
        hint: T`$m = \frac{${F_G}}{g}$ mit dem eben bestimmten $g$.`,
        detailed: T`$m = \frac{${F_G}}{${gTex(body)}} = \frac{${given(F, 'N')}}{${qty(g, 'm/s^2')}} = ${qty(mass, 'kg')}$; diese Masse hätte ${th.def} auch auf der Erde.`,
        cards: [C.orte],
        focus,
      }, true).step,
    )
    note = `${start} Ein Kraftmesser zeigt dort für ${ACC_PRON[th.pron]} die Gewichtskraft $${F_G} = ${given(F, 'N')}$ an. Welche Masse hat ${th.def}?`
    result = { sym: 'm', si: mass, unit: 'kg' }
  }
  if (!ok(steps) || (focus && GW_RULES.fall.includes(focus) && !has(steps, focus))) return null
  return {
    task: {
      ref,
      instruction: 'Fallversuch auf einem anderen Himmelskörper',
      note,
      steps,
      cards: [C.orte],
      answerLabel: result.sym,
      resultLatex: T`${result.sym} = ${qty(result.si, result.unit)}`,
      resultForces: weightFigure([{ title: 'Erde', g: G }, { title: body.name, g }], th.def),
      resultNote: WEIGHT_CAPTION,
    },
    form: `gw:3:fall:${ask}`,
    substance: `${th.id}-${body.id}`,
  }
}

type Riser = { readonly id: string; readonly text: string; readonly ask: string; readonly values: readonly number[]; readonly unit: 'm' | 's' }
const JUMPERS: readonly Riser[] = [
  { id: 'ball', text: 'Auf der Erde steigt ein senkrecht hochgeworfener Ball {x} hoch.', ask: 'Wie hoch steigt er {on}, wenn er genauso schnell hochgeworfen wird', values: [2, 3, 4, 5, 6], unit: 'm' },
  { id: 'astronautin', text: 'Eine Astronautin im Raumanzug springt auf der Erde {x} hoch.', ask: 'Wie hoch kommt sie {on} mit derselben Absprunggeschwindigkeit', values: [0.2, 0.25, 0.3], unit: 'm' },
  { id: 'sportlerin', text: 'Eine Sportlerin springt auf der Erde aus dem Stand {x} hoch (gemessen am Schwerpunkt).', ask: 'Wie hoch käme sie {on} mit derselben Absprunggeschwindigkeit', values: [0.4, 0.45, 0.5, 0.55, 0.6], unit: 'm' },
  { id: 'stein', text: 'Ein Stein, den eine Schleuder senkrecht nach oben schießt, steigt auf der Erde {x} hoch.', ask: 'Wie hoch steigt er {on}, wenn die Schleuder ihn genauso schnell abschießt', values: [8, 10, 12, 15, 20], unit: 'm' },
]
const DROPPERS: readonly Riser[] = [
  { id: 'stein', text: 'Auf der Erde fällt ein Stein aus einer bestimmten Höhe in {x} zu Boden.', ask: 'Wie lange dauert der Fall aus derselben Höhe {on}', values: [0.6, 0.8, 1, 1.2, 1.5], unit: 's' },
  { id: 'hammer', text: 'Ein Hammer braucht auf der Erde vom Tisch bis zum Boden {x}.', ask: 'Wie lange bräuchte er {on} für dieselbe Strecke', values: [0.4, 0.42, 0.45], unit: 's' },
  { id: 'ball', text: 'Ein Ball fällt auf der Erde von einem Balkon in {x} auf den Rasen.', ask: 'Wie lange bräuchte er {on} aus derselben Höhe', values: [1, 1.1, 1.2, 1.4], unit: 's' },
]

// Klausurniveau: Faktorfragen Steighöhe (h ∼ 1/g) und Fallzeit (t ∼ 1/√g)
function riseTask(rng: Rng, ref: TaskRef, focus: string | undefined, kind: 'sprung' | 'fallzeit', rs: Riser, body: Celestial): PhysCalc | null {
  const x = rng.pick(rs.values)
  const gx = surfaceG(body)
  const jump = kind === 'sprung'
  const factor = jump ? G / gx : Math.sqrt(G / gx)
  const result = x * factor
  const sym = jump ? 'h' : 't'
  const right = jump ? T`h \sim \frac{1}{g}` : T`t \sim \frac{1}{\sqrt{g}}`
  const s1 = choiceStep(rng, {
    id: 'zusammenhang',
    title: 'Zusammenhang',
    question: jump
      ? T`Wie hängt die Steighöhe von $g$ ab, wenn die Startgeschwindigkeit gleich bleibt? Denk an $h = \frac{v_0^2}{2\,g}$.`
      : T`Wie hängt die Fallzeit aus derselben Höhe von $g$ ab? Denk an $t = \sqrt{\frac{2\,h}{g}}$.`,
    right,
    wrong: jump
      ? [
          { rule: 'phys-bew-faktor-kehrwert', tex: T`h \sim g` },
          { rule: 'phys-bew-faktor-quadrat', tex: T`h \sim \frac{1}{g^2}` },
        ]
      : [
          { rule: 'phys-bew-faktor-linear', tex: T`t \sim \frac{1}{g}` },
          { rule: 'phys-bew-faktor-kehrwert', tex: T`t \sim \sqrt{g}` },
        ],
    hint: 'Lies in der Formel ab, mit welcher Hochzahl $g$ vorkommt und ob es im Zähler oder im Nenner steht.',
    detailed: jump
      ? T`$g$ steht einfach im Nenner: $${right}$. Ist $g$ kleiner, steigt der Körper mit derselben Startgeschwindigkeit höher.`
      : T`$g$ steht im Nenner unter der Wurzel: $${right}$. Ist $g$ kleiner, dauert der Fall länger, aber nur mit der Wurzel des Faktors.`,
    cards: [C.faktor],
    focus,
  })
  const wrongs: Wrong[] = jump
    ? [
        { rule: 'phys-bew-faktor-kehrwert', value: x * (gx / G) },
        { rule: 'phys-bew-faktor-quadrat', value: x * (G / gx) ** 2 },
        { rule: 'phys-grav-g-erde', value: x },
      ]
    : [
        { rule: 'phys-bew-faktor-linear', value: x * (G / gx) },
        { rule: 'phys-bew-faktor-kehrwert', value: x * Math.sqrt(gx / G) },
        { rule: 'phys-grav-g-erde', value: x },
      ]
  const factorTex = jump ? T`\frac{g}{${gTex(body)}}` : T`\sqrt{\frac{g}{${gTex(body)}}}`
  const factorNum = jump ? T`\frac{9{,}81}{${numLatex(gx)}}` : T`\sqrt{\frac{9{,}81}{${numLatex(gx)}}}`
  const s2 = numberStep(rng, {
    id: 'ergebnis',
    title: 'Ergebnis',
    question: jump ? `Wie groß ist die Steighöhe ${body.on}?` : `Wie lange dauert der Fall ${body.on}?`,
    sym: T`${sym}_\mathrm{${body.name}}`,
    si: result,
    unit: rs.unit,
    wrongs,
    hint: 'Nimm den Wert von der Erde mal den Faktor aus dem Zusammenhang; neu einsetzen ist nicht nötig.',
    detailed: T`$${sym}_\mathrm{${body.name}} = ${sym} \cdot ${factorTex} = ${given(x, rs.unit)} \cdot ${factorNum} = ${qty(result, rs.unit)}$.`,
    cards: [C.faktor],
    focus,
  }, true)
  const steps = [s1, s2.step]
  if (!ok(steps) || (focus && GW_RULES[kind].includes(focus) && !has(steps, focus))) return null
  return {
    task: {
      ref,
      instruction: 'Faktorfrage: ohne neu einzusetzen',
      note: `${rs.text.replace('{x}', `$${sym} = ${given(x, rs.unit)}$`)} ${rs.ask.replace('{on}', body.on)} ($${gGiven(body)}$, $${G_LATEX}$; ohne Luftwiderstand)?`,
      steps,
      cards: [C.faktor],
      answerLabel: T`${sym}_\mathrm{${body.name}}`,
      resultLatex: T`${sym}_\mathrm{${body.name}} = ${qty(result, rs.unit)}`,
      resultForces: weightFigure([{ title: 'Erde', g: G }, { title: body.name, g: gx }], jump ? 'der Körper' : 'der fallende Körper'),
      resultNote: `Gezeichnet ist die Gewichtskraft auf denselben Körper. ${jump ? 'Wo sie kleiner ist, bremst sie ihn auf dem Weg nach oben schwächer ab, und er steigt höher.' : 'Wo sie kleiner ist, beschleunigt sie ihn schwächer, und der Fall dauert länger.'}`,
    },
    form: `gw:3:${kind}`,
    substance: `${rs.id}-${body.id}`,
  }
}

function gewichtTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const lv = (level >= 3 ? 3 : level) as 1 | 2 | 3
  const own = focus !== undefined && GEWICHT_LEVEL_RULES[lv].includes(focus)
  const variants = GW_VARIANTS[lv].filter((v) => !own || GW_RULES[v].includes(focus!))
  const variant = (variants.find((v) => v === sub) ?? rng.pick(variants)) as GwVariant
  return retry(() => {
    switch (variant) {
      case 'gewicht':
      case 'masse':
        return earthTask(rng, ref, focus, variant, rng.pick(THINGS))
      case 'ort':
        return placeTask(rng, ref, focus, rng.pick(SPACE_THINGS), rng.pick(VISITABLE))
      case 'umrechnen':
        return convertTask(rng, ref, focus, rng.pick(focus === 'phys-vorsatz-nicht-umgerechnet' ? SPACE_THINGS.filter((t) => Math.max(...t.masses) * G >= 1e4) : SPACE_THINGS), rng.pick(VISITABLE))
      case 'heben':
        return liftTask(rng, ref, focus, rng.pick(LIFTERS), rng.pick(VISITABLE))
      case 'g-messen':
        return measureTask(rng, ref, focus, rng.pick(OTHER_SOLID), focus === 'phys-kb-masse-nicht-kg' || rng.next() < 0.35)
      case 'fall':
        return fallTask(rng, ref, focus, rng.pick(SPACE_THINGS.filter((t) => t.drop)), rng.pick(AIRLESS), rng.pick(['gewicht', 'masse'] as const))
      case 'sprung':
        return riseTask(rng, ref, focus, 'sprung', rng.pick(JUMPERS), rng.pick(AIRLESS))
      case 'fallzeit':
        return riseTask(rng, ref, focus, 'fallzeit', rng.pick(DROPPERS), rng.pick(AIRLESS))
    }
  })
}

// ---------------------------------------------------------------- Rechenart „gravitationsgesetz“

type GgVariant = 'kraft' | 'oberflaeche' | 'g-planet' | 'hoehe' | 'hoehe-faktor' | 'planet-faktor' | 'masse-planet'
const GG_VARIANTS: Readonly<Record<1 | 2 | 3, readonly GgVariant[]>> = { 1: ['kraft', 'oberflaeche'], 2: ['g-planet', 'hoehe'], 3: ['hoehe-faktor', 'planet-faktor', 'masse-planet'] }
const GG_RULES: Readonly<Record<GgVariant, readonly string[]>> = {
  kraft: ['phys-grav-r-nicht-quadriert', 'phys-grav-summe', 'phys-grav-g-statt-gamma', 'phys-grav-r-im-zaehler'],
  oberflaeche: ['phys-grav-oberflaeche', 'phys-grav-luecke-vergessen', 'phys-grav-r-nicht-quadriert', 'phys-grav-durchmesser'],
  'g-planet': ['phys-grav-r-nicht-quadriert', 'phys-grav-r-im-zaehler', 'phys-grav-falsch-umgestellt', 'phys-vorsatz-nicht-umgerechnet', 'phys-grav-g-erde', 'phys-grav-masse-gewicht', 'phys-grav-durchmesser', 'phys-grav-m-nicht-gekuerzt'],
  hoehe: ['phys-grav-oberflaeche', 'phys-grav-luecke-vergessen', 'phys-grav-r-nicht-quadriert', 'phys-vorsatz-nicht-umgerechnet'],
  'hoehe-faktor': ['phys-grav-oberflaeche', 'phys-grav-r-nicht-quadriert', 'phys-grav-wurzel-vergessen', 'phys-bew-faktor-kehrwert'],
  'planet-faktor': ['phys-grav-r-nicht-quadriert', 'phys-grav-r-im-zaehler', 'phys-bew-faktor-kehrwert', 'phys-grav-g-erde', 'phys-grav-masse-gewicht'],
  'masse-planet': ['phys-grav-r-nicht-quadriert', 'phys-grav-falsch-umgestellt', 'phys-vorsatz-nicht-umgerechnet'],
}
export const GRAVITATIONSGESETZ_LEVEL_RULES = levelRules(GG_VARIANTS, GG_RULES)

const LAW = T`F_\mathrm{G} = G\,\frac{m_1\,m_2}{r^2}`
const LAW_CAPTION = 'Im Bild wirken die Gravitationskräfte längs der Verbindung der Mittelpunkte; beide Körper ziehen gleich stark aneinander (3. Axiom). Nicht maßstäblich.'
const SURFACE_CAPTION = 'Im Bild zeigt die Gewichtskraft zum Mittelpunkt des Himmelskörpers; $R$ ist der Abstand vom Mittelpunkt bis zur Oberfläche. Nicht maßstäblich.'
const LAW_HINT = T`Das Gravitationsgesetz: Die Kraft wächst mit beiden Massen und fällt mit dem Quadrat des Abstands $r$ der Mittelpunkte; $G$ ist die Gravitationskonstante.`
const lawAlts = (m1: string, m2: string, r: string): AltFx[] => [
  { rule: 'phys-grav-r-nicht-quadriert', tex: T`${F_G} = G\,\frac{${m1}\,${m2}}{${r}}`, f: (x) => (GAMMA * x.m1 * x.m2) / x.r },
  { rule: 'phys-grav-summe', tex: T`${F_G} = G\,\frac{${m1} + ${m2}}{${r}^2}`, f: (x) => (GAMMA * (x.m1 + x.m2)) / (x.r * x.r) },
  { rule: 'phys-grav-g-statt-gamma', tex: T`${F_G} = g\,\frac{${m1}\,${m2}}{${r}^2}`, f: (x) => (G * x.m1 * x.m2) / (x.r * x.r) },
  { rule: 'phys-grav-r-im-zaehler', tex: T`${F_G} = G\,${m1}\,${m2}\,${r}^2`, f: (x) => GAMMA * x.m1 * x.m2 * x.r * x.r },
]

type Pair = {
  readonly id: string
  // Satz mit {m1}, {m2}, {r}; endet vor der Frage
  readonly text: string
  readonly between: string
  readonly m1: readonly number[]
  readonly m2: readonly number[]
  readonly r: readonly number[]
  readonly look: readonly [number, number]
  readonly bigTex?: string
  // Zusatz zum Ergebnis
  readonly note?: (F: number, m2: number) => string
}

export const PAIRS: readonly Pair[] = [
  { id: 'blei', text: 'In einer Drehwaage (Versuch von Cavendish) hängt eine kleine Bleikugel mit {m2} neben einer großen mit {m1}; der Abstand ihrer Mittelpunkte beträgt {r}.', between: 'den beiden Kugeln', m1: [100, 120, 150, 158], m2: [0.5, 0.73, 0.75, 1], r: [0.2, 0.23, 0.25], look: [32, 12] },
  { id: 'personen', text: 'Zwei Personen mit {m1} und {m2} stehen so nebeneinander, dass ihre Schwerpunkte {r} voneinander entfernt sind.', between: 'ihnen', m1: [75, 80, 90], m2: [55, 60, 65], r: [0.5, 0.8, 1, 1.5], look: [24, 20] },
  { id: 'schiffe', text: 'Zwei Containerschiffe mit {m1} und {m2} liegen im Hafen; ihre Schwerpunkte sind {r} voneinander entfernt.', between: 'den Schiffen', m1: [1e8, 1.5e8, 2e8], m2: [5e7, 8e7], r: [150, 200, 250, 300], look: [26, 20] },
  { id: 'lkw', text: 'Zwei beladene Lkw mit {m1} und {m2} stehen auf einem Parkplatz; ihre Schwerpunkte sind {r} voneinander entfernt.', between: 'den Lkw', m1: [40000], m2: [18000, 24000, 32000], r: [4, 5, 6, 8], look: [24, 20] },
  { id: 'stahlkugeln', text: 'Zwei Stahlkugeln mit {m1} und {m2} liegen auf einem Tisch; ihre Mittelpunkte sind {r} voneinander entfernt.', between: 'den Kugeln', m1: [8, 10, 16, 20], m2: [2, 4, 5], r: [0.3, 0.4, 0.5], look: [24, 16] },
  { id: 'asteroiden', text: 'Zwei Asteroiden mit {m1} und {m2} fliegen nebeneinander durch das All; ihre Mittelpunkte sind {r} voneinander entfernt.', between: 'den Asteroiden', m1: [2e12, 5e12], m2: [4e11, 8e11], r: [2000, 3000, 5000], look: [28, 16] },
  { id: 'erde-mond', text: 'Die Erde hat die Masse {m1}, der Mond {m2}; der Abstand ihrer Mittelpunkte beträgt {r}.', between: 'Erde und Mond', m1: [5.97e24], m2: [7.35e22], r: [3.63e8, 3.84e8, 4.06e8], look: [44, 14], bigTex: T`\text{Erde}` },
  { id: 'erde-sonne', text: 'Die Sonne hat die Masse {m1}, die Erde {m2}; der Abstand ihrer Mittelpunkte beträgt {r}.', between: 'Sonne und Erde', m1: [1.99e30], m2: [5.97e24], r: [1.47e11, 1.5e11, 1.52e11], look: [46, 12], bigTex: T`\text{Sonne}` },
  { id: 'sonne-mars', text: 'Die Sonne hat die Masse {m1}, der Mars {m2}; der Abstand ihrer Mittelpunkte beträgt {r}.', between: 'Sonne und Mars', m1: [1.99e30], m2: [6.42e23], r: [2.07e11, 2.28e11, 2.49e11], look: [46, 10], bigTex: T`\text{Sonne}` },
  { id: 'jupiter-io', text: 'Der Jupiter hat die Masse {m1}, sein Mond Io {m2}; der Abstand ihrer Mittelpunkte beträgt {r}.', between: 'Jupiter und Io', m1: [1.9e27], m2: [8.93e22], r: [4.22e8], look: [44, 12], bigTex: T`\text{Jupiter}` },
  {
    id: 'erde-mensch',
    text: 'Ein Mensch mit {m2} steht auf der Erde (Masse {m1}); sein Schwerpunkt ist {r} vom Erdmittelpunkt entfernt.',
    between: 'Erde und Mensch',
    m1: [5.97e24],
    m2: [60, 70, 80],
    r: [6.371e6],
    look: [46, 10],
    bigTex: T`\text{Erde}`,
    note: (F, m2) => T`Das ist (fast genau) die Gewichtskraft $m\,g = ${given(m2, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} = ${qty(m2 * G, 'N')}$: Die Gewichtskraft ist die Gravitationskraft der Erde (Unterschied $${numLatex(Math.abs((100 * (F - m2 * G)) / (m2 * G)), 2)}\,\%$).`,
  },
]

// Grundlagen: Kraft aus Massen und Abstand der Mittelpunkte
function lawTask(rng: Rng, ref: TaskRef, focus: string | undefined, pair: Pair): PhysCalc | null {
  const m1 = rng.pick(pair.m1)
  const m2 = rng.pick(pair.m2)
  const r = rng.pick(pair.r)
  const F = (GAMMA * m1 * m2) / (r * r)
  const figure = gravityFigure({ mode: 'mittelpunkte', big: pair.look[0], small: pair.look[1], ...(pair.bigTex ? { bigTex: pair.bigTex } : {}), body: `Gravitation zwischen ${pair.between}` })
  const fs = formulaStep(rng, {
    id: 'formel',
    title: 'Formel wählen',
    question: 'Gegeben sind beide Massen und der Abstand $r$ der Mittelpunkte. Welche Formel liefert die Gravitationskraft?',
    right: { tex: LAW, f: (x) => (GAMMA * x.m1 * x.m2) / (x.r * x.r) },
    alts: lawAlts('m_1', 'm_2', 'r'),
    q: { m1, m2, r },
    hint: LAW_HINT,
    detailed: T`Das Gravitationsgesetz: $${LAW}$ mit der Gravitationskonstante $${GAMMA_LATEX}$ und dem Abstand $r$ der Mittelpunkte.`,
    cards: [C.gesetz],
    focus,
    forces: figure,
  })
  const s2 = numberStep(rng, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: `Setze ein: Wie groß ist die Gravitationskraft zwischen ${pair.between}?`,
    sym: F_G,
    si: F,
    unit: 'N',
    wrongs: fs.shown,
    hint: T`Massen in Kilogramm, Abstand in Metern; erst $r^2$ ausrechnen, dann teilen.`,
    detailed: T`$${F_G} = G\,\frac{m_1\,m_2}{r^2} = 6{,}674 \cdot 10^{-11}\,\mathrm{m^3/(kg{\cdot}s^2)} \cdot \frac{${given(m1, 'kg')} \cdot ${given(m2, 'kg')}}{(${given(r, 'm')})^2} = ${qty(F, 'N')}$.`,
    cards: [C.gesetz],
    focus,
  }, true)
  const steps = [fs.step, s2.step]
  if (!ok(steps) || (focus && GG_RULES.kraft.includes(focus) && !has(steps, focus))) return null
  const text = pair.text.replace('{m1}', `$m_1 = ${given(m1, 'kg')}$`).replace('{m2}', `$m_2 = ${given(m2, 'kg')}$`).replace('{r}', `$r = ${given(r, 'm')}$`)
  return {
    task: {
      ref,
      instruction: 'Gravitationsgesetz',
      note: `${text} Mit $${GAMMA_LATEX}$: Wie groß ist die Gravitationskraft zwischen ${pair.between}?`,
      steps,
      cards: [C.gesetz],
      answerLabel: F_G,
      resultLatex: T`${F_G} = ${qty(F, 'N')}`,
      resultNote: pair.note ? `${pair.note(F, m2)} ${LAW_CAPTION}` : LAW_CAPTION,
      resultForces: figure,
    },
    form: 'gg:1:kraft',
    substance: pair.id,
  }
}

type Spheres = { readonly id: string; readonly name: string; readonly rho?: number; readonly radii: readonly number[]; readonly gaps: readonly number[]; readonly fixedMass?: number }
export const SPHERES: readonly Spheres[] = [
  { id: 'blei', name: 'Bleikugeln', rho: 11340, radii: [0.05, 0.06, 0.08, 0.1, 0.12], gaps: [0.02, 0.04, 0.05, 0.1] },
  { id: 'stahl', name: 'Stahlkugeln', rho: 7850, radii: [0.05, 0.08, 0.1, 0.12], gaps: [0.03, 0.05, 0.1] },
  { id: 'kupfer', name: 'Kupferkugeln', rho: 8960, radii: [0.04, 0.05, 0.06, 0.08], gaps: [0.02, 0.03, 0.05] },
  { id: 'beton', name: 'Betonkugeln (Poller)', rho: 2400, radii: [0.25, 0.3, 0.4], gaps: [0.5, 0.8, 1, 1.5] },
  { id: 'granit', name: 'Granitkugeln eines Brunnens', rho: 2700, radii: [0.3, 0.4, 0.5], gaps: [0.2, 0.4, 0.6] },
  { id: 'bowling', name: 'Bowlingkugeln', radii: [0.109], gaps: [0.02, 0.05, 0.1, 0.2], fixedMass: 7.26 },
]

const sphereMass = (s: Spheres, R: number) => s.fixedMass ?? sig3((4 / 3) * Math.PI * R ** 3 * s.rho!)

// Grundlagen: zwei Kugeln mit freiem Abstand zwischen den Oberflächen; byD: gegeben sind die Durchmesser (Radius = halber Durchmesser)
function surfaceTask(rng: Rng, ref: TaskRef, focus: string | undefined, sp: Spheres, byD: boolean): PhysCalc | null {
  const R1 = rng.pick(sp.radii)
  const R2 = rng.pick(sp.radii)
  const d = rng.pick(sp.gaps)
  const m1 = sphereMass(sp, R1)
  const m2 = sphereMass(sp, R2)
  const r = R1 + d + R2
  const F = (GAMMA * m1 * m2) / (r * r)
  const s1 = choiceStep(rng, {
    id: 'abstand',
    title: 'Abstand der Mittelpunkte',
    question: 'Welcher Abstand gehört ins Gravitationsgesetz?',
    right: byD ? T`r = \frac{D_1}{2} + d + \frac{D_2}{2}` : T`r = R_1 + d + R_2`,
    wrong: byD
      ? [
          { rule: 'phys-grav-durchmesser', tex: T`r = D_1 + d + D_2` },
          { rule: 'phys-grav-oberflaeche', tex: T`r = d` },
          { rule: 'phys-grav-luecke-vergessen', tex: T`r = \frac{D_1}{2} + \frac{D_2}{2}` },
        ]
      : [
          { rule: 'phys-grav-oberflaeche', tex: T`r = d` },
          { rule: 'phys-grav-luecke-vergessen', tex: T`r = R_1 + R_2` },
        ],
    hint: T`$r$ ist der Abstand der Mittelpunkte. Folge der Verbindungslinie von einem Mittelpunkt zum anderen und zähle ihre Stücke.${byD ? ' Wie weit ist es vom Mittelpunkt einer Kugel bis zu ihrer Oberfläche?' : ''}`,
    detailed: byD
      ? T`Von Mittelpunkt zu Mittelpunkt: Radius der ersten Kugel (der halbe Durchmesser), freier Abstand, Radius der zweiten Kugel, $r = \frac{D_1}{2} + d + \frac{D_2}{2} = ${given(R1, 'm')} + ${given(d, 'm')} + ${given(R2, 'm')} = ${qty(r, 'm')}$.`
      : T`Von Mittelpunkt zu Mittelpunkt: Radius der ersten Kugel, freier Abstand, Radius der zweiten Kugel, $r = R_1 + d + R_2 = ${given(R1, 'm')} + ${given(d, 'm')} + ${given(R2, 'm')} = ${qty(r, 'm')}$.`,
    cards: [C.gesetz],
    focus,
  })
  const figure = gravityFigure({ mode: 'oberflaeche', big: R1 >= R2 ? 32 : 22, small: R2 >= R1 ? 32 : 22, body: 'Gravitation zwischen den Kugeln' })
  const wrongs: Wrong[] = [
    { rule: 'phys-grav-oberflaeche', value: (GAMMA * m1 * m2) / (d * d) },
    { rule: 'phys-grav-luecke-vergessen', value: (GAMMA * m1 * m2) / ((R1 + R2) * (R1 + R2)) },
    { rule: 'phys-grav-r-nicht-quadriert', value: (GAMMA * m1 * m2) / r },
    ...(byD ? [{ rule: 'phys-grav-durchmesser', value: (GAMMA * m1 * m2) / (2 * R1 + d + 2 * R2) ** 2 }] : []),
  ]
  const s2 = numberStep(rng, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Gravitationskraft zwischen den Kugeln?',
    sym: F_G,
    si: F,
    unit: 'N',
    wrongs,
    hint: LAW_HINT,
    detailed: T`$r = ${qty(r, 'm')}$, also $${F_G} = G\,\frac{m_1\,m_2}{r^2} = 6{,}674 \cdot 10^{-11}\,\mathrm{m^3/(kg{\cdot}s^2)} \cdot \frac{${given(m1, 'kg')} \cdot ${given(m2, 'kg')}}{(${qty(r, 'm')})^2} = ${qty(F, 'N')}$.`,
    cards: [C.gesetz],
    focus,
    forces: figure,
  }, true)
  const steps = [s1, s2.step]
  if (!ok(steps) || (focus && GG_RULES.oberflaeche.includes(focus) && !has(steps, focus))) return null
  const masses = R1 === R2 ? `beide mit der Masse $m_1 = m_2 = ${given(m1, 'kg')}$` : `mit den Massen $m_1 = ${given(m1, 'kg')}$ und $m_2 = ${given(m2, 'kg')}$`
  const radii = R1 === R2 ? `$R_1 = R_2 = ${given(R1, 'm')}$` : `$R_1 = ${given(R1, 'm')}$ und $R_2 = ${given(R2, 'm')}$`
  const diameters = R1 === R2 ? `$D_1 = D_2 = ${given(2 * R1, 'm')}$` : `$D_1 = ${given(2 * R1, 'm')}$ und $D_2 = ${given(2 * R2, 'm')}$`
  return {
    task: {
      ref,
      instruction: 'Gravitationsgesetz: Abstand der Mittelpunkte',
      note: `Zwei ${sp.name} mit den ${byD ? `Durchmessern ${diameters}` : `Radien ${radii}`}, ${masses}, liegen so, dass zwischen ihren Oberflächen $d = ${given(d, 'm')}$ frei bleiben. Mit $${GAMMA_LATEX}$: Wie groß ist die Gravitationskraft zwischen den Kugeln?`,
      steps,
      cards: [C.gesetz],
      answerLabel: F_G,
      resultLatex: T`${F_G} = ${qty(F, 'N')}`,
      resultForces: figure,
      resultNote: LAW_CAPTION,
    },
    form: `gg:1:oberflaeche:${R1 === R2 ? 'gleich' : 'ungleich'}${byD ? ':durchmesser' : ''}`,
    substance: sp.id,
  }
}

const surfaceWord = (c: Celestial) => (c.id === 'jupiter' || c.id === 'saturn' ? 'Wolkenobergrenze' : c.id === 'sonne' ? 'sichtbaren Oberfläche' : 'Oberfläche')
const bodyData = (c: Celestial) => T`$M = ${massLatex(c)}\,\mathrm{kg}$, $R = ${plainLatex(c.radiusKm)}\,\mathrm{km}$`

// Vertiefung: g eines Himmelskörpers aus Masse und Radius, wahlweise mit Gewichtskraft dort; byD: gegeben ist der Durchmesser
function surfaceGTask(rng: Rng, ref: TaskRef, focus: string | undefined, body: Celestial, th: Thing | null, byD: boolean): PhysCalc | null {
  const M = massOf(body)
  const R = body.radiusKm * 1000
  const g = (GAMMA * M) / (R * R)
  // Masse des Körpers für die Gewichtskraft dort (schon hier: „m nicht gekürzt“ braucht sie für die Formel)
  const m = th ? rng.pick(th.masses) : 0
  const figure = gravityFigure({ mode: 'auf', big: 46, small: 10, bigTex: T`\text{${body.name}}`, body: th ? th.def : 'ein Körper an der Oberfläche', forceTex: [F_G, F_G] })
  const fs = formulaStep(rng, {
    id: 'formel',
    title: 'Formel für g',
    question: T`An der ${surfaceWord(body)} ist die Gewichtskraft eines Körpers die Gravitationskraft: $m\,g = G\,\frac{m\,M}{R^2}$. Welche Formel liefert $g$?`,
    right: { tex: T`g = G\,\frac{M}{R^2}`, f: (x) => (GAMMA * x.M) / (x.R * x.R) },
    alts: [
      { rule: 'phys-grav-r-nicht-quadriert', tex: T`g = G\,\frac{M}{R}`, f: (x) => (GAMMA * x.M) / x.R },
      { rule: 'phys-grav-r-im-zaehler', tex: T`g = G\,M\,R^2`, f: (x) => GAMMA * x.M * x.R * x.R },
      { rule: 'phys-grav-falsch-umgestellt', tex: T`g = \frac{G\,R^2}{M}`, f: (x) => (GAMMA * x.R * x.R) / x.M },
      // nur mit gegebener Masse des Körpers lässt sich der Wert ausrechnen (bei m = 1 kg fällt sie weg: gleicher Wert)
      ...(th ? [{ rule: 'phys-grav-m-nicht-gekuerzt', tex: T`g = G\,\frac{m\,M}{R^2}`, f: (x: Q) => (GAMMA * x.m * x.M) / (x.R * x.R) }] : []),
    ],
    q: { M, R, m },
    hint: 'Die Masse $m$ des Körpers steht auf beiden Seiten. Was bleibt übrig, wenn du durch $m$ teilst?',
    detailed: T`Die Masse $m$ kürzt sich: $g = G\,\frac{M}{R^2}$. Die Fallbeschleunigung hängt nur von Masse und Radius des Himmelskörpers ab, nicht vom fallenden Körper.`,
    cards: [C.ortsfaktor],
    focus,
    forces: figure,
  })
  const s2 = numberStep(rng, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: `Setze ein: Wie groß ist die Fallbeschleunigung an der ${surfaceWord(body)} ${body.gen}?`,
    sym: gTex(body),
    si: g,
    unit: 'm/s^2',
    wrongs: [
      ...fs.shown,
      { rule: 'phys-vorsatz-nicht-umgerechnet', value: (GAMMA * M) / (body.radiusKm * body.radiusKm) },
      ...(byD ? [{ rule: 'phys-grav-durchmesser', value: (GAMMA * M) / (2 * R) ** 2 }] : []),
    ],
    hint: byD
      ? T`Zuerst der Radius aus dem Durchmesser, dann in Metern einsetzen: $1\,\mathrm{km} = 10^3\,\mathrm{m}$, quadriert $10^6$.`
      : T`Den Radius in Metern einsetzen: $1\,\mathrm{km} = 10^3\,\mathrm{m}$, quadriert $10^6$.`,
    detailed: T`${byD ? T`Der Radius ist der halbe Durchmesser, $R = \frac{D}{2} = ${given(R, 'm')}$. ` : ''}$${gTex(body)} = G\,\frac{M}{R^2} = 6{,}674 \cdot 10^{-11}\,\mathrm{m^3/(kg{\cdot}s^2)} \cdot \frac{${massLatex(body)}\,\mathrm{kg}}{(${given(R, 'm')})^2} = ${qty(g, 'm/s^2')}$.`,
    cards: [C.ortsfaktor],
    focus,
  }, th === null)
  const steps: GuidedStep[] = [fs.step, s2.step]
  let result = { sym: gTex(body), si: g, unit: 'm/s^2' }
  const size = byD
    ? T`den Durchmesser $D = ${plainLatex(2 * body.radiusKm)}\,\mathrm{km}$${body.solid ? '' : ` (an der ${surfaceWord(body)} gemessen)`}`
    : T`den Radius $R = ${plainLatex(body.radiusKm)}\,\mathrm{km}$ (bis zur ${surfaceWord(body)})`
  let note = T`${cap(body.nom)} hat die Masse $M = ${massLatex(body)}\,\mathrm{kg}$ und ${size}. Mit $${GAMMA_LATEX}$: Wie groß ist die Fallbeschleunigung an der ${surfaceWord(body)} ${body.gen}?`
  if (th) {
    const F = m * g
    const unit = weightUnit(F)
    steps.push(
      numberStep(rng, {
        id: 'gewicht',
        title: 'Gewichtskraft dort',
        question: `Wie groß ist die Gewichtskraft auf ${th.acc} ${body.on}?`,
        sym: F_G,
        si: F,
        unit,
        wrongs: [{ rule: 'phys-grav-g-erde', value: m * G }, { rule: 'phys-grav-masse-gewicht', value: m }, ...s2.kept.map((w) => ({ rule: w.rule, value: m * w.value }))],
        hint: T`$${F_G} = m\,g$ mit dem eben berechneten $g$.`,
        detailed: T`$${F_G} = m\,${gTex(body)} = ${given(m, 'kg')} \cdot ${qty(g, 'm/s^2')} = ${qty(F, unit)}$.`,
        cards: [C.ortsfaktor],
        focus,
      }, true).step,
    )
    note = T`${cap(body.nom)} hat die Masse $M = ${massLatex(body)}\,\mathrm{kg}$ und ${byD ? T`den Durchmesser $D = ${plainLatex(2 * body.radiusKm)}\,\mathrm{km}$` : T`den Radius $R = ${plainLatex(body.radiusKm)}\,\mathrm{km}$`}; $${GAMMA_LATEX}$. Wie groß ist ${body.on} die Gewichtskraft auf ${th.indAcc} ($m = ${given(m, 'kg')}$)?`
    result = { sym: F_G, si: F, unit }
  }
  if (!ok(steps) || (focus && GG_RULES['g-planet'].includes(focus) && !has(steps, focus))) return null
  return {
    task: {
      ref,
      instruction: 'Fallbeschleunigung aus dem Gravitationsgesetz',
      note,
      steps,
      cards: [C.ortsfaktor],
      answerLabel: result.sym,
      resultLatex: T`${result.sym} = ${qty(result.si, result.unit)}`,
      resultForces: figure,
      resultNote: SURFACE_CAPTION,
    },
    form: `gg:2:g-planet:${th ? 'gewicht' : 'g'}${byD ? ':durchmesser' : ''}`,
    substance: th ? `${body.id}-${th.id}` : body.id,
  }
}

type Orbiter = { readonly id: string; readonly text: string; readonly the: string; readonly who: string; readonly around: string; readonly masses: readonly number[]; readonly heights: readonly number[] }
export const ORBITERS: readonly Orbiter[] = [
  { id: 'iss', text: 'Die Raumstation ISS ({m}) kreist in der Höhe {h} über der Erdoberfläche.', the: 'die ISS', who: 'die ISS', around: 'erde', masses: [4.2e5], heights: [400, 410, 415, 420] },
  { id: 'hubble', text: 'Das Weltraumteleskop Hubble ({m}) umkreist die Erde in der Höhe {h}.', the: 'das Teleskop', who: 'das Teleskop', around: 'erde', masses: [11100], heights: [530, 540, 550] },
  { id: 'gps', text: 'Ein GPS-Satellit ({m}) kreist in der Höhe {h} über der Erdoberfläche.', the: 'den Satelliten', who: 'der Satellit', around: 'erde', masses: [1630, 2030], heights: [20200] },
  { id: 'wetter', text: 'Ein Wettersatellit ({m}) steht auf der geostationären Bahn in der Höhe {h} über dem Äquator.', the: 'den Satelliten', who: 'der Satellit', around: 'erde', masses: [2000, 3200], heights: [35786] },
  { id: 'erdbeobachtung', text: 'Ein Erdbeobachtungssatellit ({m}) umkreist die Erde in der Höhe {h}.', the: 'den Satelliten', who: 'der Satellit', around: 'erde', masses: [1200, 2300], heights: [600, 700, 800] },
  { id: 'flugzeug', text: 'Ein Verkehrsflugzeug ({m}) fliegt in der Höhe {h} über dem Meeresspiegel.', the: 'das Flugzeug', who: 'das Flugzeug', around: 'erde', masses: [65000, 70000, 75000], heights: [10, 11, 12] },
  { id: 'everest', text: 'Eine Bergsteigerin mit Ausrüstung ({m}) steht auf dem Mount Everest, {h} über dem Meeresspiegel.', the: 'die Bergsteigerin', who: 'die Bergsteigerin', around: 'erde', masses: [70, 75, 80], heights: [8.85] },
  { id: 'mondsonde', text: 'Eine Sonde ({m}) umkreist den Mond in der Höhe {h} über seiner Oberfläche.', the: 'die Sonde', who: 'die Sonde', around: 'mond', masses: [1000, 1900], heights: [50, 100] },
  { id: 'marsorbiter', text: 'Ein Marsorbiter ({m}) umkreist den Mars in der Höhe {h} über seiner Oberfläche.', the: 'den Orbiter', who: 'der Orbiter', around: 'mars', masses: [2180], heights: [250, 300, 400] },
]

// Vertiefung: Kraft bzw. g in der Höhe h, Abstand der Mittelpunkte r = R + h
function heightTask(rng: Rng, ref: TaskRef, focus: string | undefined, ob: Orbiter, ask: 'kraft' | 'g'): PhysCalc | null {
  const body = celestial(ob.around)
  const M = massOf(body)
  const R = body.radiusKm * 1000
  const m = rng.pick(ob.masses)
  const hKm = rng.pick(ob.heights)
  const h = hKm * 1000
  const r = R + h
  const kraft = ask === 'kraft'
  const value = (dist: number, power = 2) => (GAMMA * M * (kraft ? m : 1)) / dist ** power
  const result = value(r)
  const s1 = choiceStep(rng, {
    id: 'abstand',
    title: 'Abstand der Mittelpunkte',
    question: 'Welcher Abstand gehört ins Gravitationsgesetz?',
    right: T`r = R + h`,
    wrong: [
      { rule: 'phys-grav-oberflaeche', tex: T`r = h` },
      { rule: 'phys-grav-luecke-vergessen', tex: T`r = R` },
    ],
    hint: T`$r$ ist der Abstand der Mittelpunkte: vom Mittelpunkt ${body.gen} bis zum Körper in der Höhe $h$.`,
    detailed: T`Vom Mittelpunkt ${body.gen} bis zur Oberfläche ist es der Radius $R$, dazu kommt die Höhe: $r = R + h = ${given(body.radiusKm, 'km')} + ${given(hKm, 'km')} = ${given(r / 1000, 'km')}$.`,
    cards: [C.ortsfaktor],
    focus,
  })
  const figure = gravityFigure({ mode: 'hoehe', big: 46, small: 10, bigTex: T`\text{${body.name}}`, body: ob.who })
  const unit = kraft ? 'N' : 'm/s^2'
  const sym = kraft ? F_G : T`g_h`
  const s2 = numberStep(rng, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: kraft ? `Setze ein: Wie groß ist die Gravitationskraft ${body.gen} auf ${ob.the}?` : 'Setze ein: Wie groß ist die Fallbeschleunigung in dieser Höhe?',
    sym,
    si: result,
    unit,
    wrongs: [
      { rule: 'phys-grav-oberflaeche', value: value(h) },
      { rule: 'phys-grav-luecke-vergessen', value: value(R) },
      { rule: 'phys-grav-r-nicht-quadriert', value: value(r, 1) },
      { rule: 'phys-vorsatz-nicht-umgerechnet', value: value(r / 1000) },
    ],
    hint: T`Mit $r = R + h$ in Metern: ${kraft ? T`$${F_G} = G\,\frac{M\,m}{r^2}$` : T`$g_h = G\,\frac{M}{r^2}$`}.`,
    detailed: T`Mit $r = ${given(r, 'm')}$: ${kraft ? T`$${F_G} = G\,\frac{M\,m}{r^2}$` : T`$g_h = G\,\frac{M}{r^2}$`} $= ${qty(result, unit)}$.`,
    cards: [C.ortsfaktor],
    focus,
    forces: figure,
  }, true)
  const steps = [s1, s2.step]
  if (!ok(steps) || (focus && GG_RULES.hoehe.includes(focus) && !has(steps, focus))) return null
  const ground = value(R)
  const share = (100 * R * R) / (r * r)
  const shareTex = numLatex(share, share >= 99.5 ? 4 : 3)
  const text = ob.text.replace('{m}', `$m = ${given(m, 'kg')}$`).replace('{h}', `$h = ${given(hKm, 'km')}$`)
  return {
    task: {
      ref,
      instruction: 'Gravitation in der Höhe',
      note: `${text} Daten ${body.gen}: ${bodyData(body)}; $${GAMMA_LATEX}$. ${kraft ? `Wie groß ist die Gravitationskraft ${body.gen} auf ${ob.the}?` : 'Wie groß ist die Fallbeschleunigung in dieser Höhe?'}`,
      steps,
      cards: [C.ortsfaktor],
      answerLabel: sym,
      resultLatex: T`${sym} = ${qty(result, unit)}`,
      resultNote: kraft ? T`Mit denselben Daten wären es am Boden $${qty(ground, 'N')}$; in dieser Höhe sind es $${shareTex}\,\%$ davon.` : T`Mit denselben Daten ist am Boden $g = ${qty(ground, 'm/s^2')}$; in dieser Höhe sind es $${shareTex}\,\%$ davon. ${LAW_CAPTION}`,
      resultForces: figure,
    },
    form: `gg:2:hoehe:${ask}`,
    substance: ob.id,
  }
}

type Fraction = { readonly id: string; readonly k: number; readonly words: string; readonly kind: 'bruch' | 'prozent' }
const FRACTIONS: readonly Fraction[] = [
  { id: 'halb', k: 2, words: 'halb', kind: 'bruch' },
  { id: 'drittel', k: 3, words: 'ein Drittel', kind: 'bruch' },
  { id: 'viertel', k: 4, words: 'ein Viertel', kind: 'bruch' },
  { id: 'neuntel', k: 9, words: 'ein Neuntel', kind: 'bruch' },
  { id: 'sechzehntel', k: 16, words: 'ein Sechzehntel', kind: 'bruch' },
  { id: 'p75', k: 100 / 75, words: T`$75\,\%$`, kind: 'prozent' },
  { id: 'p81', k: 100 / 81, words: T`$81\,\%$`, kind: 'prozent' },
  { id: 'p64', k: 100 / 64, words: T`$64\,\%$`, kind: 'prozent' },
  { id: 'p36', k: 100 / 36, words: T`$36\,\%$`, kind: 'prozent' },
  { id: 'p20', k: 100 / 20, words: T`$20\,\%$`, kind: 'prozent' },
]
const FACTOR_BODIES = ['erde', 'mond', 'mars'].map(celestial)

// Klausurniveau: In welcher Höhe sinkt die Gewichtskraft auf einen Bruchteil?
function heightFactorTask(rng: Rng, ref: TaskRef, focus: string | undefined, body: Celestial, fr: Fraction): PhysCalc | null {
  const R = body.radiusKm
  const r = R * Math.sqrt(fr.k)
  const h = r - R
  // Abstand und Höhe auf ganze Kilometer (mindestens drei Ziffern), damit $h = r - R$ mit den gezeigten Zahlen aufgeht
  const whole = (x: number) => Math.max(3, Math.floor(Math.log10(x)) + 1)
  const km = (x: number) => T`${numLatex(x, whole(x))}\,\mathrm{km}`
  const figure = gravityFigure({ mode: 'hoehe', big: 46, small: 10, bigTex: T`\text{${body.name}}`, body: 'der Satellit' })
  const s1 = choiceStep(rng, {
    id: 'zusammenhang',
    title: 'Zusammenhang',
    question: 'Masse des Satelliten und des Himmelskörpers bleiben gleich. Wie hängt die Gewichtskraft auf den Satelliten von seiner Lage ab?',
    right: T`F_\mathrm{G} \sim \frac{1}{r^2}`,
    wrong: [
      { rule: 'phys-grav-oberflaeche', tex: T`F_\mathrm{G} \sim \frac{1}{h^2}` },
      { rule: 'phys-grav-r-nicht-quadriert', tex: T`F_\mathrm{G} \sim \frac{1}{r}` },
    ],
    hint: 'Welcher Abstand steht im Gravitationsgesetz, und mit welcher Hochzahl?',
    detailed: T`Nach $${LAW}$ fällt die Kraft mit dem Quadrat des Abstands $r$ der Mittelpunkte: $F_\mathrm{G} \sim \frac{1}{r^2}$. Am Boden ist $r = R$.`,
    cards: [C.faktor],
    focus,
    forces: figure,
  })
  const s2 = numberStep(rng, {
    id: 'abstand',
    title: 'Abstand der Mittelpunkte',
    question: 'Wie groß muss der Abstand der Mittelpunkte dafür sein?',
    sym: 'r',
    si: r * 1000,
    unit: 'km',
    digits: whole(r),
    wrongs: [
      { rule: 'phys-grav-wurzel-vergessen', value: R * fr.k * 1000 },
      { rule: 'phys-bew-faktor-kehrwert', value: (R / Math.sqrt(fr.k)) * 1000 },
    ],
    hint: T`$\frac{F_\mathrm{G}(r)}{F_\mathrm{G}(R)} = \frac{R^2}{r^2}$. Soll die Kraft auf ein $k$-tel sinken, muss $r^2$ das $k$-Fache von $R^2$ werden.`,
    detailed: T`$\frac{r^2}{R^2} = ${numLatex(fr.k, 4)}$, also $r = R \cdot \sqrt{${numLatex(fr.k, 4)}} = ${given(R, 'km')} \cdot ${numLatex(Math.sqrt(fr.k), 4)} = ${km(r)}$.`,
    cards: [C.faktor],
    focus,
  }, false)
  const s3 = numberStep(rng, {
    id: 'hoehe',
    title: 'Höhe',
    question: `In welcher Höhe über der Oberfläche ${body.gen} ist das?`,
    sym: 'h',
    si: h * 1000,
    unit: 'km',
    digits: whole(h),
    wrongs: [{ rule: 'phys-grav-oberflaeche', value: r * 1000 }, ...s2.kept.map((w) => ({ rule: w.rule, value: w.value - R * 1000 }))],
    hint: 'Die Höhe zählt von der Oberfläche, der Abstand der Mittelpunkte vom Mittelpunkt.',
    detailed: T`$h = r - R = ${km(r)} - ${given(R, 'km')} = ${km(h)}$.`,
    cards: [C.faktor],
    focus,
  }, true)
  const steps = [s1, s2.step, s3.step]
  if (!ok(steps) || (focus && GG_RULES['hoehe-faktor'].includes(focus) && !has(steps, focus))) return null
  return {
    task: {
      ref,
      instruction: 'Faktorfrage: Gravitation in der Höhe',
      note: `In welcher Höhe $h$ über der Oberfläche ${body.gen} ($R = ${given(R, 'km')}$) ist die Gewichtskraft auf einen Satelliten nur noch ${fr.words} so groß wie am Boden?`,
      steps,
      cards: [C.faktor],
      answerLabel: 'h',
      resultLatex: T`h = ${km(h)}`,
      resultForces: figure,
      resultNote: LAW_CAPTION,
    },
    form: `gg:3:hoehe-faktor:${fr.kind}`,
    substance: `${body.id}-${fr.id}`,
  }
}

type Planet = { readonly id: string; readonly text: string; readonly gen: string; readonly name: string; readonly k: readonly number[]; readonly j: readonly number[] }
export const PLANETS: readonly Planet[] = [
  { id: 'mars', text: 'Der Mars hat das {k}-Fache der Masse und das {j}-Fache des Radius der Erde.', gen: 'des Mars', name: 'Mars', k: [0.107], j: [0.532] },
  { id: 'merkur', text: 'Der Merkur hat das {k}-Fache der Masse und das {j}-Fache des Radius der Erde.', gen: 'des Merkur', name: 'Merkur', k: [0.0553], j: [0.383] },
  { id: 'venus', text: 'Die Venus hat das {k}-Fache der Masse und das {j}-Fache des Radius der Erde.', gen: 'der Venus', name: 'Venus', k: [0.815], j: [0.949] },
  { id: 'mond', text: 'Der Mond hat das {k}-Fache der Masse und das {j}-Fache des Radius der Erde.', gen: 'des Mondes', name: 'Mond', k: [0.0123], j: [0.273] },
  { id: 'pluto', text: 'Der Zwergplanet Pluto hat das {k}-Fache der Masse und das {j}-Fache des Radius der Erde.', gen: 'von Pluto', name: 'Pluto', k: [0.0022], j: [0.186] },
  { id: 'exoplanet', text: 'Ein Exoplanet hat die {k}-fache Masse und den {j}-fachen Radius der Erde.', gen: 'des Exoplaneten', name: 'P', k: [2, 3, 4, 5, 6, 8], j: [1.2, 1.25, 1.5, 1.6, 2] },
]

// Klausurniveau: g eines Planeten aus Vielfachen von Masse und Radius der Erde, wahlweise mit Gewichtskraft
function planetFactorTask(rng: Rng, ref: TaskRef, focus: string | undefined, pl: Planet, th: Thing | null): PhysCalc | null {
  const k = rng.pick(pl.k)
  const j = rng.pick(pl.j)
  const factor = k / (j * j)
  if (Math.abs(factor - 1) < 0.08) return null
  const g = G * factor
  const gP = T`g_\mathrm{${pl.name}}`
  const s1 = numberStep(rng, {
    id: 'faktor',
    title: 'Faktor',
    question: T`Um welchen Faktor unterscheidet sich die Fallbeschleunigung dort von der auf der Erde? Denk an $g = G\,\frac{M}{R^2}$.`,
    sym: T`\frac{${gP}}{g}`,
    si: factor,
    unit: '',
    wrongs: [
      { rule: 'phys-grav-r-nicht-quadriert', value: k / j },
      { rule: 'phys-grav-r-im-zaehler', value: k * j * j },
      { rule: 'phys-bew-faktor-kehrwert', value: (j * j) / k },
    ],
    hint: 'Die Masse steht im Zähler, der Radius im Quadrat im Nenner; $G$ kürzt sich im Verhältnis.',
    detailed: T`$\frac{${gP}}{g} = \frac{M_\mathrm{${pl.name}}}{M}\cdot\frac{R^2}{R_\mathrm{${pl.name}}^2} = \frac{${plainLatex(k, 4)}}{${plainLatex(j, 3)}^2} = ${numLatex(factor)}$.`,
    cards: [C.faktor],
    focus,
  }, false)
  const s2 = numberStep(rng, {
    id: 'g',
    title: 'Fallbeschleunigung dort',
    question: 'Wie groß ist die Fallbeschleunigung dort?',
    sym: gP,
    si: g,
    unit: 'm/s^2',
    wrongs: s1.kept.map((w) => ({ rule: w.rule, value: G * w.value })),
    hint: 'Nimm $g$ der Erde mal den Faktor.',
    detailed: T`$${gP} = g \cdot ${numLatex(factor)} = 9{,}81\,\mathrm{m/s^2} \cdot ${numLatex(factor)} = ${qty(g, 'm/s^2')}$.`,
    cards: [C.faktor],
    focus,
  }, th === null)
  const steps: GuidedStep[] = [s1.step, s2.step]
  const intro = pl.text.replace('{k}', `$${plainLatex(k, 4)}$`).replace('{j}', `$${plainLatex(j, 3)}$`)
  let note = `${intro} Auf der Erde ist $${G_LATEX}$. Wie groß ist die Fallbeschleunigung an der Oberfläche ${pl.gen}?`
  let result = { sym: gP, si: g, unit: 'm/s^2' }
  if (th) {
    const m = rng.pick(th.masses)
    const F = m * g
    const unit = weightUnit(F)
    steps.push(
      numberStep(rng, {
        id: 'gewicht',
        title: 'Gewichtskraft dort',
        question: `Wie groß ist die Gewichtskraft auf ${th.acc} dort?`,
        sym: F_G,
        si: F,
        unit,
        wrongs: [{ rule: 'phys-grav-g-erde', value: m * G }, { rule: 'phys-grav-masse-gewicht', value: m }, ...s2.kept.map((w) => ({ rule: w.rule, value: m * w.value }))],
        hint: T`$${F_G} = m\,g$ mit dem $g$ dieses Orts.`,
        detailed: T`$${F_G} = m\,${gP} = ${given(m, 'kg')} \cdot ${qty(g, 'm/s^2')} = ${qty(F, unit)}$.`,
        cards: [C.faktor],
        focus,
      }, true).step,
    )
    note = `${intro} Auf der Erde ist $${G_LATEX}$. Wie groß ist an der Oberfläche ${pl.gen} die Gewichtskraft auf ${th.indAcc} ($m = ${given(m, 'kg')}$)?`
    result = { sym: F_G, si: F, unit }
  }
  if (!ok(steps) || (focus && GG_RULES['planet-faktor'].includes(focus) && !has(steps, focus))) return null
  return {
    task: {
      ref,
      instruction: 'Faktorfrage: Fallbeschleunigung eines Planeten',
      note,
      steps,
      cards: [C.faktor],
      answerLabel: result.sym,
      resultLatex: T`${result.sym} = ${qty(result.si, result.unit)}`,
      resultForces: weightFigure([{ title: 'Erde', g: G }, { title: pl.name === 'P' ? 'Exoplanet' : pl.name, g }], th ? th.def : 'derselbe Körper'),
      resultNote: WEIGHT_CAPTION,
    },
    form: `gg:3:planet-faktor:${th ? 'gewicht' : 'g'}`,
    substance: th ? `${pl.id}-${th.id}` : pl.id,
  }
}

// Klausurniveau: Masse eines Himmelskörpers aus g und R („die Erde wiegen“)
function bodyMassTask(rng: Rng, ref: TaskRef, focus: string | undefined, body: Celestial): PhysCalc | null {
  const g = surfaceG(body)
  const R = body.radiusKm * 1000
  const M = (g * R * R) / GAMMA
  const figure = gravityFigure({ mode: 'auf', big: 46, small: 10, bigTex: T`\text{${body.name}}`, body: 'ein Körper an der Oberfläche', forceTex: [F_G, F_G] })
  const fs = formulaStep(rng, {
    id: 'formel',
    title: 'Allgemein lösen',
    question: T`An der Oberfläche gilt $m\,g = G\,\frac{m\,M}{R^2}$. Welche Formel liefert die Masse $M$ ${body.gen}?`,
    right: { tex: T`M = \frac{g\,R^2}{G}`, f: (x) => (x.g * x.R * x.R) / GAMMA },
    alts: [
      { rule: 'phys-grav-r-nicht-quadriert', tex: T`M = \frac{g\,R}{G}`, f: (x) => (x.g * x.R) / GAMMA },
      { rule: 'phys-grav-falsch-umgestellt', tex: T`M = \frac{G\,R^2}{g}`, f: (x) => (GAMMA * x.R * x.R) / x.g },
    ],
    q: { g, R },
    hint: 'Teile zuerst durch $m$, dann bringe $R^2$ und $G$ auf die andere Seite.',
    detailed: T`$m$ kürzt sich: $g = G\,\frac{M}{R^2}$; mal $R^2$, durch $G$: $M = \frac{g\,R^2}{G}$.`,
    cards: [C.ortsfaktor],
    focus,
    forces: figure,
  })
  const s2 = numberStep(rng, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: `Setze ein: Welche Masse hat ${body.nom}?`,
    sym: 'M',
    si: M,
    unit: 'kg',
    wrongs: [...fs.shown, { rule: 'phys-vorsatz-nicht-umgerechnet', value: (g * body.radiusKm * body.radiusKm) / GAMMA }],
    hint: T`Den Radius in Metern einsetzen; $G$ in $\mathrm{m^3/(kg{\cdot}s^2)}$.`,
    detailed: T`$M = \frac{g\,R^2}{G} = \frac{${numLatex(g)}\,\mathrm{m/s^2} \cdot (${given(R, 'm')})^2}{6{,}674 \cdot 10^{-11}\,\mathrm{m^3/(kg{\cdot}s^2)}} = ${qty(M, 'kg')}$.`,
    cards: [C.ortsfaktor],
    focus,
  }, true)
  const steps = [fs.step, s2.step]
  if (!ok(steps) || (focus && GG_RULES['masse-planet'].includes(focus) && !has(steps, focus))) return null
  const note =
    body.id === 'erde'
      ? `An der Erdoberfläche ist $${G_LATEX}$, der Erdradius beträgt $R = ${given(body.radiusKm, 'km')}$; $${GAMMA_LATEX}$. Welche Masse hat die Erde?`
      : `Eine Landesonde misst an der Oberfläche ${body.gen} die Fallbeschleunigung $${gGiven(body)}$; der Radius beträgt $R = ${given(body.radiusKm, 'km')}$, $${GAMMA_LATEX}$. Welche Masse hat ${body.nom}?`
  return {
    task: {
      ref,
      instruction: 'Masse eines Himmelskörpers',
      note,
      steps,
      cards: [C.ortsfaktor],
      answerLabel: 'M',
      resultLatex: T`M = ${qty(M, 'kg')}`,
      resultNote: `${body.id === 'erde' ? 'So bestimmte man die Masse der Erde, sobald $G$ gemessen war: Man „wog“ die Erde mit dem Gravitationsgesetz. ' : ''}${SURFACE_CAPTION}`,
      resultForces: figure,
    },
    form: 'gg:3:masse-planet',
    substance: body.id,
  }
}

const NOT_EARTH = CELESTIALS.filter((c) => c.id !== 'erde')
const SOLID = CELESTIALS.filter((c) => c.solid)

function gesetzTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const lv = (level >= 3 ? 3 : level) as 1 | 2 | 3
  const own = focus !== undefined && GRAVITATIONSGESETZ_LEVEL_RULES[lv].includes(focus)
  const variants = GG_VARIANTS[lv].filter((v) => !own || GG_RULES[v].includes(focus!))
  const variant = (variants.find((v) => v === sub) ?? rng.pick(variants)) as GgVariant
  // Gewichtskraft dort nur, wo der Fehler dazu gehört oder zufällig
  const weightFocus = focus === 'phys-grav-g-erde' || focus === 'phys-grav-masse-gewicht' || focus === 'phys-grav-m-nicht-gekuerzt'
  return retry(() => {
    switch (variant) {
      case 'kraft':
        return lawTask(rng, ref, focus, rng.pick(PAIRS))
      case 'oberflaeche':
        return surfaceTask(rng, ref, focus, rng.pick(SPHERES), focus === 'phys-grav-durchmesser' || rng.next() < 0.35)
      case 'g-planet': {
        const body = weightFocus ? rng.pick(VISITABLE) : rng.pick(NOT_EARTH)
        const withWeight = VISITABLE.includes(body) && (weightFocus || rng.next() < 0.4)
        return surfaceGTask(rng, ref, focus, body, withWeight ? rng.pick(SPACE_THINGS) : null, focus === 'phys-grav-durchmesser' || rng.next() < 0.3)
      }
      case 'hoehe':
        return heightTask(rng, ref, focus, rng.pick(ORBITERS), rng.pick(['kraft', 'g'] as const))
      case 'hoehe-faktor':
        return heightFactorTask(rng, ref, focus, rng.pick(FACTOR_BODIES), rng.pick(FRACTIONS))
      case 'planet-faktor': {
        const pl = rng.pick(PLANETS)
        // auf der Venus nur eine Landesonde
        const visitors = SPACE_THINGS.filter((t) => (pl.id === 'venus' ? t.id === 'lander' : t.id === 'astronautin' || t.id === 'rover' || t.id === 'lander'))
        return planetFactorTask(rng, ref, focus, pl, weightFocus || rng.next() < 0.4 ? rng.pick(visitors) : null)
      }
      case 'masse-planet':
        return bodyMassTask(rng, ref, focus, rng.pick(SOLID))
    }
  })
}

// ---------------------------------------------------------------- Rechenarten

export const GRAVITATION_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'gewicht',
    part: GRAVITATION_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([GEWICHT_LEVEL_RULES[1], GEWICHT_LEVEL_RULES[2], GEWICHT_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => gewichtTask(level, rng, ref, focus),
    example: (level, rng, sub) => gewichtTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'gravitationsgesetz',
    part: GRAVITATION_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([GRAVITATIONSGESETZ_LEVEL_RULES[1], GRAVITATIONSGESETZ_LEVEL_RULES[2], GRAVITATIONSGESETZ_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => gesetzTask(level, rng, ref, focus),
    example: (level, rng, sub) => gesetzTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
