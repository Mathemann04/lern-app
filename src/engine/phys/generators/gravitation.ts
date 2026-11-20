import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type ForceArrow, type ForceFigure, type SceneProp, G as G_EARTH, bodiesOf, placeLabels, viewOf } from '../forces.ts'
import { givenLatex, givenNumber, qtyLatex, valueLatex } from '../motion.ts'
import { FREE_UNITS, type Wrong, cap, numericOf, retry, textChoices, valueChoices } from './gleichfoermig.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3a-3), Baustein „Gewicht und Gravitation“ (Id „gravitation“): Masse und Gewichtskraft,
// $g$ auf anderen Himmelskörpern, Gravitationsgesetz mit dem Abstand der Mittelpunkte (docs/PHYSIK.md, „Kräfte“: Gewicht auf
// anderen Himmelskörpern, $g$ aus dem Gravitationsgesetz). Zwei Rechenarten, beide auch frei:
// - „gewicht“: Grundlagen $F_\mathrm{G} = m\,g$ auf der Erde oder einem anderen Himmelskörper (Gewichtskraft oder Masse).
//   Vertiefung: Gewichtskraft von einem Himmelskörper auf einen anderen umrechnen (über die Masse, die gleich bleibt) und „Wie viel
//   kann man dort mit derselben Kraft heben?“. Klausurniveau: $g = G\,\frac{M}{R^2}$ aus Masse und Radius bzw. Durchmesser des
//   Himmelskörpers, dann die Gewichtskraft.
// - „gravitationsgesetz“: Grundlagen $F = G\,\frac{m_1\,m_2}{r^2}$ mit dem Abstand der Mittelpunkte (Kugeln im Labor,
//   Himmelskörper), auch „Mit welcher Kraft zieht der leichtere den schwereren an?“. Vertiefung: $r$ erst aus der Lage bestimmen
//   (Kugeln mit Abstand der Oberflächen; Satellit in der Höhe $h$). Klausurniveau: Gewichtskraft in der Höhe $h$ über das
//   Verhältnis $\left(\frac{R}{R + h}\right)^2$ und „In welcher Höhe ist das Gewicht nur noch ein k-tel?“.
// Bilder: Gewichtskraft an einem Kraftmesser auf zwei Himmelskörpern nebeneinander (gleiche Masse, verschieden lange Pfeile),
// Himmelskörper mit Körper an der Oberfläche und Radius, zwei Körper mit gleich langen Kräften und den Maßlinien für $r$, $R$, $h$
// und den Abstand der Oberflächen.

const T = String.raw
export const GRAVITATION_PART = 'gravitation'
export const GRAVITATION_CARDS = {
  gewicht: 'phys-masse-gewicht',
  gesetz: 'phys-gravitationsgesetz',
  g: 'phys-fallbeschleunigung',
  abstand: 'phys-abstand-mittelpunkte',
} as const

// Gravitationskonstante, so wie sie in der Aufgabe steht (gerechnet wird mit dem angegebenen Wert)
export const G_CONST = 6.67e-11
const G_GIVEN = T`$G = 6{,}67 \cdot 10^{-11}\,\mathrm{m^3/(kg{\cdot}s^2)}$`

// ---------------------------------------------------------------- Zahlen

// Zahl in wissenschaftlicher Schreibweise: Mantisse und Hochzahl
type Sci = readonly [number, number]
const sciValue = ([m, e]: Sci) => m * 10 ** e
const sciLatex = ([m, e]: Sci) => T`${givenNumber(m, 2)} \cdot 10^{${e}}`

// Zahl mit Tausendergruppen ab 10 000 (384\,400), wie im Druck
export function groupedLatex(x: number, decimals = 2): string {
  const text = givenNumber(x, decimals)
  const [int, frac] = text.split('{,}')
  if (int.length <= 4) return text
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,')
  return frac ? `${grouped}{,}${frac}` : grouped
}
const kmLatex = (x: number) => T`${groupedLatex(x, 0)}\,\mathrm{km}`
// auf drei gültige Ziffern gerundet (eine Anzeige, mit der weitergerechnet wird)
const three = (x: number) => Number(x.toPrecision(3))
const UNIT_FACTOR: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, t: 1000, g: 0.001, 'm/s^2': 1, m: 1, km: 1000 }
// Kraft als Ergebnis: von 10 kN bis 1 MN in kN, sonst in N (ganz große und ganz kleine mit Zehnerpotenz)
const forceUnit = (si: number) => (si >= 1e4 && si < 1e6 ? 'kN' : 'N')
const OPTIONS: Readonly<Record<string, readonly string[]>> = {
  N: ['N', 'kN', 'kg', 'm/s^2'],
  kN: ['kN', 'N', 'kg', 'm/s^2'],
  kg: ['kg', 't', 'g', 'N'],
  t: ['t', 'kg', 'N'],
  g: ['g', 'kg', 'N'],
  'm/s^2': ['m/s^2', 'm/s', 'N'],
  km: FREE_UNITS.km,
}

// ---------------------------------------------------------------- Himmelskörper und Körper

export type Celestial = {
  readonly id: string
  // Name im Index, z. B. g_\mathrm{Mond}
  readonly name: string
  readonly the: string
  readonly on: string
  readonly gen: string
  // Dativ mit Artikel („dem Mond“), für „über dem Mond“
  readonly dat: string
  // Fallbeschleunigung an der Oberfläche (m/s²), Masse (kg), mittlerer Radius (km); Werte nach den frei zugänglichen
  // Tabellen der NASA, gerundet
  readonly g: number
  readonly M: Sci
  readonly R: number
}

export const EARTH: Celestial = { id: 'erde', name: 'Erde', the: 'die Erde', on: 'auf der Erde', gen: 'der Erde', dat: 'der Erde', g: G_EARTH, M: [5.97, 24], R: 6371 }
export const CELESTIALS: readonly Celestial[] = [
  EARTH,
  { id: 'mond', name: 'Mond', the: 'der Mond', on: 'auf dem Mond', gen: 'des Mondes', dat: 'dem Mond', g: 1.62, M: [7.35, 22], R: 1737 },
  { id: 'mars', name: 'Mars', the: 'der Mars', on: 'auf dem Mars', gen: 'des Mars', dat: 'dem Mars', g: 3.71, M: [6.42, 23], R: 3390 },
  { id: 'venus', name: 'Venus', the: 'die Venus', on: 'auf der Venus', gen: 'der Venus', dat: 'der Venus', g: 8.87, M: [4.87, 24], R: 6052 },
  { id: 'merkur', name: 'Merkur', the: 'der Merkur', on: 'auf dem Merkur', gen: 'des Merkurs', dat: 'dem Merkur', g: 3.7, M: [3.3, 23], R: 2440 },
  { id: 'titan', name: 'Titan', the: 'der Saturnmond Titan', on: 'auf dem Saturnmond Titan', gen: 'des Saturnmonds Titan', dat: 'dem Saturnmond Titan', g: 1.35, M: [1.35, 23], R: 2575 },
  { id: 'europa', name: 'Europa', the: 'der Jupitermond Europa', on: 'auf dem Jupitermond Europa', gen: 'des Jupitermonds Europa', dat: 'dem Jupitermond Europa', g: 1.31, M: [4.8, 22], R: 1561 },
  { id: 'ganymed', name: 'Ganymed', the: 'der Jupitermond Ganymed', on: 'auf dem Jupitermond Ganymed', gen: 'des Jupitermonds Ganymed', dat: 'dem Jupitermond Ganymed', g: 1.43, M: [1.48, 23], R: 2634 },
  { id: 'pluto', name: 'Pluto', the: 'der Zwergplanet Pluto', on: 'auf dem Zwergplaneten Pluto', gen: 'des Zwergplaneten Pluto', dat: 'dem Zwergplaneten Pluto', g: 0.62, M: [1.3, 22], R: 1188 },
  { id: 'ceres', name: 'Ceres', the: 'der Zwergplanet Ceres', on: 'auf dem Zwergplaneten Ceres', gen: 'des Zwergplaneten Ceres', dat: 'dem Zwergplaneten Ceres', g: 0.28, M: [9.38, 20], R: 470 },
]
const OTHERS = CELESTIALS.filter((c) => c.id !== 'erde')
const celestial = (id: string) => CELESTIALS.find((c) => c.id === id)!

type MassUnit = 'kg' | 'g' | 't'
type Thing = {
  readonly id: string
  readonly who: string
  readonly the: string
  readonly gen: string
  // unbestimmt im Genitiv („eines Koffers“)
  readonly igen: string
  readonly unit: MassUnit
  readonly masses: readonly number[]
  // auch auf anderen Himmelskörpern (sonst nur auf der Erde)
  readonly space: boolean
}

export const THINGS: readonly Thing[] = [
  { id: 'koffer', who: 'Ein Koffer', the: 'der Koffer', gen: 'des Koffers', igen: 'eines Koffers', unit: 'kg', masses: [12, 18, 20, 23], space: false },
  { id: 'zement', who: 'Ein Sack Zement', the: 'der Sack', gen: 'des Sacks', igen: 'eines Sacks Zement', unit: 'kg', masses: [25, 40], space: false },
  { id: 'getraenke', who: 'Eine Getränkekiste', the: 'die Getränkekiste', gen: 'der Getränkekiste', igen: 'einer Getränkekiste', unit: 'kg', masses: [14, 16, 18], space: false },
  { id: 'paket', who: 'Ein Paket', the: 'das Paket', gen: 'des Pakets', igen: 'eines Pakets', unit: 'kg', masses: [2.5, 4, 6.5, 8], space: false },
  { id: 'schokolade', who: 'Eine Tafel Schokolade', the: 'die Tafel', gen: 'der Tafel', igen: 'einer Tafel Schokolade', unit: 'g', masses: [100, 200, 300], space: false },
  { id: 'smartphone', who: 'Ein Smartphone', the: 'das Smartphone', gen: 'des Smartphones', igen: 'eines Smartphones', unit: 'g', masses: [170, 190, 210, 230], space: false },
  { id: 'melone', who: 'Eine Wassermelone', the: 'die Melone', gen: 'der Melone', igen: 'einer Wassermelone', unit: 'kg', masses: [3, 4.5, 6], space: false },
  { id: 'kugel', who: 'Eine Stoßkugel', the: 'die Kugel', gen: 'der Kugel', igen: 'einer Stoßkugel', unit: 'kg', masses: [4, 5, 6, 7.26], space: false },
  { id: 'astronautin', who: 'Eine Astronautin mit Raumanzug', the: 'die Astronautin', gen: 'der Astronautin', igen: 'einer Astronautin mit Raumanzug', unit: 'kg', masses: [130, 145, 160, 175], space: true },
  { id: 'rover', who: 'Ein Erkundungsfahrzeug', the: 'das Fahrzeug', gen: 'des Fahrzeugs', igen: 'eines Erkundungsfahrzeugs', unit: 'kg', masses: [180, 450, 900, 1025], space: true },
  { id: 'gestein', who: 'Eine Gesteinsprobe', the: 'die Probe', gen: 'der Probe', igen: 'einer Gesteinsprobe', unit: 'g', masses: [250, 400, 650, 850], space: true },
  { id: 'werkzeug', who: 'Ein Werkzeugkasten', the: 'der Werkzeugkasten', gen: 'des Werkzeugkastens', igen: 'eines Werkzeugkastens', unit: 'kg', masses: [8, 12, 15], space: true },
  { id: 'seismometer', who: 'Ein Seismometer', the: 'das Seismometer', gen: 'des Seismometers', igen: 'eines Seismometers', unit: 'kg', masses: [3, 4.5, 6], space: true },
  { id: 'sauerstoff', who: 'Eine Sauerstoffflasche', the: 'die Flasche', gen: 'der Flasche', igen: 'einer Sauerstoffflasche', unit: 'kg', masses: [14, 16, 18], space: true },
  { id: 'bohrer', who: 'Ein Bohrgerät', the: 'das Bohrgerät', gen: 'des Bohrgeräts', igen: 'eines Bohrgeräts', unit: 'kg', masses: [22, 30, 45], space: true },
  { id: 'kamera', who: 'Eine Kamera', the: 'die Kamera', gen: 'der Kamera', igen: 'einer Kamera', unit: 'g', masses: [450, 700, 950, 1200], space: true },
  { id: 'kanister', who: 'Ein Wasserkanister', the: 'der Kanister', gen: 'des Kanisters', igen: 'eines Wasserkanisters', unit: 'kg', masses: [10, 20, 25], space: true },
  { id: 'lander', who: 'Eine Landesonde', the: 'die Sonde', gen: 'der Sonde', igen: 'einer Landesonde', unit: 't', masses: [0.6, 1.2, 1.5, 2.4], space: true },
]
const SPACE_THINGS = THINGS.filter((t) => t.space)
const MASS_FACTOR: Readonly<Record<MassUnit, number>> = { kg: 1, t: 1000, g: 0.001 }

// Zeichen: auf der Erde allein g und F_G, neben einem anderen Himmelskörper mit Namen im Index
const gTex = (b: Celestial, named: boolean) => (named ? T`g_\mathrm{${b.name}}` : 'g')
const fTex = (b: Celestial, named: boolean) => (named ? T`F_\mathrm{G,${b.name}}` : T`F_\mathrm{G}`)
const gGiven = (b: Celestial, named: boolean) => T`$${gTex(b, named)} = ${givenLatex(b.g, 'm/s^2')}$`

// ---------------------------------------------------------------- Antworten

const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((c) => c.errorRuleId === rule))

// Formel als Antwort; value: Wert mit den Zahlen der Aufgabe (für die Zahlen-Schritte danach)
type Formula = { readonly rule?: string; readonly tex: string; readonly value: number }
// Antworten aus Formeln: Jede falsche Formel ist schon nach ihrem Aufbau falsch (Einheit, Hochzahl), auch wenn sie mit den Werten
// der Aufgabe zufällig fast dasselbe ergibt (G (m + M) ≈ G M, wenn m winzig ist; r statt r² bei r = 1 m). Die Zahlen-Schritte
// danach lassen solche Werte weg (valueChoices: mindestens 6 % neben der Lösung).
function formulaChoices(rng: Rng, right: Formula, alts: readonly Formula[], focus: string | undefined): Choice[] {
  return textChoices(rng, `$${right.tex}$`, alts.map((a) => ({ rule: a.rule!, content: `$${a.tex}$` })), focus)
}

type NumberSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly sym: string
  readonly si: number
  // Einheit der Anzeige ('' = ohne Einheit)
  readonly unit: string
  readonly wrongs: readonly Wrong[]
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly focus: string | undefined
  readonly forces?: ForceFigure
  // ohne Einheit: mit so vielen Nachkommastellen statt drei gültigen Ziffern (√2 = 1,414, damit man damit weiterrechnen kann)
  readonly decimals?: number
}

// Schritt mit einer Zahl als Antwort (Werte in SI, angezeigt in unit). kept: falsche Werte (in SI), die als Antwort dastehen;
// nur sie werden in späteren Schritten weitergerechnet. free: letzter Schritt, auch frei
function numberStep(rng: Rng, o: NumberSpec, free: boolean): { step: GuidedStep; kept: Wrong[] } {
  const k = o.unit === '' ? 1 : UNIT_FACTOR[o.unit]
  const show = (y: number) => (o.unit === '' ? T`${o.sym} = ${o.decimals === undefined ? valueLatex(y) : givenNumber(y, o.decimals)}` : T`${o.sym} = ${qtyLatex(y, o.unit)}`)
  const { choices, kept } = valueChoices(
    rng,
    o.si / k,
    o.wrongs.map((w) => ({ ...w, value: w.value / k })),
    show,
    o.focus,
    { positive: true },
  )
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
      ...(o.forces ? { forces: o.forces } : {}),
      ...(free ? { numeric: numericOf(o.si / k, kept, o.unit, OPTIONS[o.unit] ?? null) } : {}),
    },
    kept: shown.map((w) => ({ ...w, value: w.value * k })),
  }
}
const resultStep = (rng: Rng, o: NumberSpec): GuidedStep => numberStep(rng, o, true).step
const valueStep = (rng: Rng, o: NumberSpec) => numberStep(rng, o, false)

// ---------------------------------------------------------------- Bilder

const PANEL = 150
const LONGEST = 72
const SHORTEST = 24

// Gewichtskraft an einem Kraftmesser, je Himmelskörper ein Feld nebeneinander (gleich großer Körper, Pfeil im Verhältnis der
// Kräfte); unter jedem Feld der Name, wahlweise mit der Masse
export function weightFigure(panels: readonly { readonly body: Celestial; readonly force: number; readonly caption: string; readonly tex: string }[], about: string): ForceFigure {
  const biggest = Math.max(...panels.map((p) => p.force))
  const props: SceneProp[] = []
  const arrows: Omit<ForceArrow, 'label'>[] = []
  panels.forEach((p, i) => {
    const x = i * PANEL
    props.push(
      { kind: 'ceiling', y: 122, x0: x - 34, x1: x + 34 },
      { kind: 'rope', points: [{ x, y: 122 }, { x, y: 98 }] },
      { kind: 'box', center: { x, y: 86 }, w: 12, h: 24, angle: 0, main: false },
      { kind: 'rope', points: [{ x, y: 74 }, { x, y: 60 }] },
      { kind: 'box', center: { x, y: 42 }, w: 40, h: 36, angle: 0, main: true },
    )
    arrows.push({ id: `fg-${p.body.id}`, tex: p.tex, from: { x, y: 42 }, angle: 270, length: Math.max(SHORTEST, (p.force / biggest) * LONGEST), tone: i === 0 ? 'a' : 'b' })
  })
  const placed = placeLabels(arrows, bodiesOf(props))
  const lowest = Math.min(...placed.map((a) => Math.min(a.from.y - a.length, a.label.y - 9)))
  panels.forEach((p, i) => props.push({ kind: 'label', at: { x: i * PANEL, y: lowest - 16 }, tex: p.caption }))
  return { props, arrows: placed, view: viewOf(props, placed), body: about }
}

const BIG = 40
const PLANET = 46

// Zwei Körper mit ihren Mittelpunkten auf einer Linie (links der schwerere), Kräfte vom Mittelpunkt zum anderen hin; darunter
// Maßlinien in Zeilen (Strecken als Bruchteile von 0 bis zum Abstand der Mittelpunkte). Nicht maßstäblich, außer scale
export type PairSpec = {
  readonly big: { readonly r: number; readonly tex: string }
  readonly small: { readonly r: number; readonly tex: string }
  readonly distance: number
  // Kräfte: auf beide Körper (gleich lang) oder nur auf den kleinen
  readonly arrows: 'both' | 'small'
  readonly rows: readonly (readonly { readonly from: number; readonly to: number; readonly tex: string }[])[]
}

export function pairFigure(spec: PairSpec, about: string): ForceFigure {
  const D = spec.distance
  const props: SceneProp[] = [
    { kind: 'ball', center: { x: 0, y: 0 }, r: spec.big.r, main: spec.arrows === 'both' },
    { kind: 'ball', center: { x: D, y: 0 }, r: spec.small.r, main: true },
  ]
  const L = 30
  const arrows: ForceArrow[] = [{ id: 'f-klein', tex: T`F_\mathrm{G}`, from: { x: D, y: 0 }, angle: 180, length: L, tone: 'a', label: { x: D - L / 2, y: 15 } }]
  if (spec.arrows === 'both') arrows.push({ id: 'f-gross', tex: T`F_\mathrm{G}`, from: { x: 0, y: 0 }, angle: 0, length: L, tone: 'b', label: { x: L / 2, y: 15 } })
  props.push({ kind: 'label', at: { x: 0, y: -spec.big.r - 13 }, tex: spec.big.tex }, { kind: 'label', at: { x: D, y: -spec.small.r - 13 }, tex: spec.small.tex })
  const lowest = -Math.max(spec.big.r, spec.small.r) - 34
  spec.rows.forEach((row, i) => {
    const y = lowest - i * 34
    for (const s of row) props.push({ kind: 'span', from: { x: s.from * D, y }, to: { x: s.to * D, y }, tex: s.tex, side: -1 })
  })
  return { props, arrows, view: viewOf(props, arrows), body: about }
}

// Himmelskörper mit einem kleinen Körper auf seiner Oberfläche, Gewichtskraft zur Mitte, Radius als Maßlinie
export function planetFigure(body: Celestial, about: string): ForceFigure {
  const props: SceneProp[] = [
    { kind: 'ball', center: { x: 0, y: 0 }, r: PLANET, main: false },
    { kind: 'box', center: { x: 0, y: PLANET + 9 }, w: 22, h: 18, angle: 0, main: true },
    { kind: 'span', from: { x: 0, y: 0 }, to: { x: PLANET, y: 0 }, tex: 'R', side: -1 },
    { kind: 'label', at: { x: 0, y: -PLANET - 14 }, tex: T`\text{${body.name}}` },
  ]
  const arrows: ForceArrow[] = [{ id: 'fg', tex: T`F_\mathrm{G}`, from: { x: 0, y: PLANET + 9 }, angle: 270, length: 36, tone: 'a', label: { x: -20, y: PLANET - 32 } }]
  return { props, arrows, view: viewOf(props, arrows), body: about }
}

// Abstand im Bild: Himmelskörper mit Radius PLANET, der kleine Körper im Abstand r (Bruchteil von R maßstäblich, wenn er
// sichtbar über der Oberfläche liegt; sonst mit Mindestabstand, dann nicht maßstäblich)
function orbitDistance(R: number, r: number): { distance: number; scaled: boolean } {
  const scaled = (r / R) * PLANET
  return scaled - PLANET >= 26 ? { distance: Math.min(scaled, 260), scaled: scaled <= 260 } : { distance: PLANET + 26, scaled: false }
}

const NOT_TO_SCALE = 'Das Bild ist nicht maßstäblich.'

// ---------------------------------------------------------------- Rechenart „gewicht“

type GVariant = 'F' | 'm' | 'K' | 'mK' | 'hin' | 'zurueck' | 'quer' | 'heben' | 'radius' | 'durchmesser'

// Fehler je Stufe (gezielt üben: nur, was in der Stufe wirklich vorkommt; ein Test prüft das)
export const GEWICHT_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-grav-mal-geteilt', 'phys-grav-kehrwert', 'phys-grav-masse-gewicht', 'phys-grav-falsches-g', 'phys-kb-masse-nicht-kg'],
  2: ['phys-grav-mal-geteilt', 'phys-grav-masse-gewicht', 'phys-grav-falsches-g', 'phys-grav-masse-aendert', 'phys-grav-gewicht-gleich', 'phys-grav-verhaeltnis-kehrwert'],
  3: ['phys-grav-nicht-quadriert', 'phys-grav-m-nicht-gekuerzt', 'phys-grav-durchmesser', 'phys-vorsatz-nicht-umgerechnet', 'phys-grav-falsches-g', 'phys-kb-masse-nicht-kg'],
  4: [],
  5: [],
}
const GEWICHT_VARIANTS: Readonly<Record<1 | 2 | 3, readonly GVariant[]>> = { 1: ['F', 'm', 'K', 'mK'], 2: ['hin', 'zurueck', 'quer', 'heben'], 3: ['radius', 'durchmesser'] }
// Fehler, die eine Art kennt (sonst kommt beim gezielten Üben eine Art dran, in der der Fehler nie dasteht)
const GEWICHT_VARIANT_RULES: Readonly<Record<GVariant, readonly string[]>> = {
  F: ['phys-grav-mal-geteilt', 'phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg'],
  m: ['phys-grav-mal-geteilt', 'phys-grav-kehrwert', 'phys-grav-masse-gewicht'],
  K: ['phys-grav-mal-geteilt', 'phys-grav-masse-gewicht', 'phys-grav-falsches-g', 'phys-kb-masse-nicht-kg'],
  mK: ['phys-grav-mal-geteilt', 'phys-grav-kehrwert', 'phys-grav-masse-gewicht', 'phys-grav-falsches-g'],
  hin: ['phys-grav-mal-geteilt', 'phys-grav-masse-gewicht', 'phys-grav-falsches-g', 'phys-grav-masse-aendert', 'phys-grav-gewicht-gleich', 'phys-grav-verhaeltnis-kehrwert'],
  zurueck: ['phys-grav-mal-geteilt', 'phys-grav-masse-gewicht', 'phys-grav-falsches-g', 'phys-grav-masse-aendert', 'phys-grav-gewicht-gleich', 'phys-grav-verhaeltnis-kehrwert'],
  quer: ['phys-grav-mal-geteilt', 'phys-grav-masse-gewicht', 'phys-grav-falsches-g', 'phys-grav-masse-aendert', 'phys-grav-gewicht-gleich', 'phys-grav-verhaeltnis-kehrwert'],
  heben: ['phys-grav-mal-geteilt', 'phys-grav-masse-gewicht', 'phys-grav-falsches-g', 'phys-grav-verhaeltnis-kehrwert'],
  radius: ['phys-grav-nicht-quadriert', 'phys-grav-m-nicht-gekuerzt', 'phys-vorsatz-nicht-umgerechnet', 'phys-grav-falsches-g', 'phys-kb-masse-nicht-kg'],
  durchmesser: ['phys-grav-nicht-quadriert', 'phys-grav-m-nicht-gekuerzt', 'phys-grav-durchmesser', 'phys-vorsatz-nicht-umgerechnet', 'phys-grav-falsches-g', 'phys-kb-masse-nicht-kg'],
}

const HINT_FG = T`Die Gewichtskraft ist Masse mal Fallbeschleunigung des Himmelskörpers: $F_\mathrm{G} = m\,g$. Die Masse gehört in Kilogramm hinein, $1\,\mathrm{N} = 1\,\mathrm{kg{\cdot}m/s^2}$.`

// Grundlagen: F_G = m g auf der Erde (F, m) oder auf einem anderen Himmelskörper (K, mK)
function gewichtBasic(rng: Rng, ref: TaskRef, focus: string | undefined, variant: 'F' | 'm' | 'K' | 'mK'): PhysCalc | null {
  const away = variant === 'K' || variant === 'mK'
  const body = away ? rng.pick(OTHERS) : EARTH
  const thing = rng.pick(away ? SPACE_THINGS : THINGS)
  const raw = rng.pick(thing.masses)
  const m = raw * MASS_FACTOR[thing.unit]
  const fs = fTex(body, away)
  const gs = gTex(body, away)
  const gE = gTex(EARTH, away)
  const gives = away ? `Auf der Erde ist ${gGiven(EARTH, true)}, ${body.on} ${gGiven(body, true)}.` : `Auf der Erde ist ${gGiven(EARTH, false)}.`
  const steps: GuidedStep[] = []
  let note: string
  let result: { sym: string; si: number; unit: string }
  const kg = thing.unit === 'kg'
  if (variant === 'F' || variant === 'K') {
    const F = m * body.g
    note = `${thing.who} hat die Masse $m = ${givenLatex(raw, thing.unit)}$. ${gives} Wie groß ist die Gewichtskraft ${thing.gen}${away ? ` ${body.on}` : ''}?`
    const alts: Formula[] = [
      { rule: 'phys-grav-mal-geteilt', tex: T`${fs} = \frac{m}{${gs}}`, value: m / body.g },
      { rule: 'phys-grav-mal-geteilt', tex: T`${fs} = \frac{${gs}}{m}`, value: body.g / m },
      { rule: 'phys-grav-masse-gewicht', tex: T`${fs} = m`, value: m },
      ...(away ? [{ rule: 'phys-grav-falsches-g', tex: T`${fs} = m\,${gE}`, value: m * G_EARTH }] : []),
    ]
    steps.push({
      id: 'formel',
      title: 'Formel wählen',
      question: `Welche Formel liefert die Gewichtskraft${away ? ` ${body.on}` : ''}?`,
      choices: formulaChoices(rng, { tex: T`${fs} = m\,${gs}`, value: F }, alts, focus),
      hint: HINT_FG,
      explanation: { detailed: T`Die Gewichtskraft ist Masse mal Fallbeschleunigung des Orts, an dem der Körper ist: $${fs} = m\,${gs}$.${away ? ` Die Masse ist überall dieselbe, $g$ hängt vom Himmelskörper ab.` : ''}`, short: T`$${fs} = m\,${gs}$` },
      established: T`${fs} = m\,${gs}`,
      cards: [GRAVITATION_CARDS.gewicht],
    })
    const unit = forceUnit(F)
    steps.push(
      resultStep(rng, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: 'Setze ein: Wie groß ist die Gewichtskraft?',
        sym: fs,
        si: F,
        unit,
        wrongs: [
          { rule: 'phys-grav-mal-geteilt', value: m / body.g },
          ...(kg ? [{ rule: 'phys-grav-masse-gewicht', value: m }] : [{ rule: 'phys-kb-masse-nicht-kg', value: raw * body.g }]),
          ...(away ? [{ rule: 'phys-grav-falsches-g', value: m * G_EARTH }] : []),
          { rule: 'phys-grav-mal-geteilt', value: body.g / m },
        ],
        hint: T`Setze die Masse in Kilogramm in $${fs} = m\,${gs}$ ein; $\mathrm{kg} \cdot \mathrm{m/s^2} = \mathrm{N}$.`,
        detailed: T`$${fs} = ${givenLatex(m, 'kg', 4)} \cdot ${givenLatex(body.g, 'm/s^2')} = ${qtyLatex(F / UNIT_FACTOR[unit], unit)}$.`,
        cards: [GRAVITATION_CARDS.gewicht],
        focus,
      }),
    )
    result = { sym: fs, si: F, unit }
  } else {
    // Gewichtskraft angegeben (drei gültige Ziffern), daraus die Masse
    const F = three(m * body.g)
    const mm = F / body.g
    const fUnit = forceUnit(F)
    note = `Die Gewichtskraft ${thing.igen} beträgt ${body.on} $${fs} = ${qtyLatex(F / UNIT_FACTOR[fUnit], fUnit)}$. ${gives} Welche Masse hat ${thing.the}?`
    const alts: Formula[] = [
      { rule: 'phys-grav-mal-geteilt', tex: T`m = ${fs}\,${gs}`, value: F * body.g },
      { rule: 'phys-grav-kehrwert', tex: T`m = \frac{${gs}}{${fs}}`, value: body.g / F },
      { rule: 'phys-grav-masse-gewicht', tex: T`m = ${fs}`, value: F },
      ...(away ? [{ rule: 'phys-grav-falsches-g', tex: T`m = \frac{${fs}}{${gE}}`, value: F / G_EARTH }] : []),
    ]
    steps.push({
      id: 'formel',
      title: 'Formel wählen',
      question: `Welche Formel liefert die Masse aus der Gewichtskraft${away ? ` ${body.on}` : ''}?`,
      choices: formulaChoices(rng, { tex: T`m = \frac{${fs}}{${gs}}`, value: mm }, alts, focus),
      hint: T`${HINT_FG} Stelle nach $m$ um.`,
      explanation: { detailed: T`Aus $${fs} = m\,${gs}$ folgt durch Teilen durch $${gs}$: $m = \frac{${fs}}{${gs}}$.${away ? ` Es zählt das $g$ des Orts, an dem gemessen wurde.` : ''}`, short: T`$m = \frac{${fs}}{${gs}}$` },
      established: T`m = \frac{${fs}}{${gs}}`,
      cards: [GRAVITATION_CARDS.gewicht],
    })
    steps.push(
      resultStep(rng, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: 'Setze ein: Welche Masse hat der Körper?',
        sym: 'm',
        si: mm,
        unit: thing.unit,
        wrongs: [
          { rule: 'phys-grav-mal-geteilt', value: F * body.g },
          ...(kg ? [{ rule: 'phys-grav-masse-gewicht', value: F }] : []),
          ...(away ? [{ rule: 'phys-grav-falsches-g', value: F / G_EARTH }] : []),
          { rule: 'phys-grav-kehrwert', value: body.g / F },
        ],
        hint: T`$m = \frac{${fs}}{${gs}}$; $\frac{\mathrm{N}}{\mathrm{m/s^2}} = \mathrm{kg}$.`,
        detailed: T`$m = \frac{${qtyLatex(F, 'N')}}{${givenLatex(body.g, 'm/s^2')}} = ${qtyLatex(mm / MASS_FACTOR[thing.unit], thing.unit)}$.`,
        cards: [GRAVITATION_CARDS.gewicht],
        focus,
      }),
    )
    result = { sym: 'm', si: mm, unit: thing.unit }
  }
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && GEWICHT_LEVEL_RULES[1].includes(focus) && !has(steps, focus)) return null
  const mass = result.sym === 'm' ? result.si : m
  const panels = away ? [EARTH, body] : [EARTH]
  return {
    task: {
      ref,
      instruction: 'Masse und Gewichtskraft',
      note,
      steps,
      cards: [GRAVITATION_CARDS.gewicht],
      answerLabel: result.sym,
      resultLatex: T`${result.sym} = ${qtyLatex(result.si / UNIT_FACTOR[result.unit], result.unit)}`,
      resultForces: weightFigure(
        panels.map((b) => ({ body: b, force: mass * b.g, tex: fTex(b, away), caption: T`\text{${b.name}}` })),
        away ? `Gewichtskraft derselben Masse auf der Erde und ${body.on}` : 'Gewichtskraft am Kraftmesser auf der Erde',
      ),
      resultNote: away ? `Gleiche Masse, verschiedene Gewichtskraft: Die Pfeile stehen im Verhältnis der Fallbeschleunigungen.` : 'Die Gewichtskraft zieht den Körper zur Erde; der Kraftmesser zeigt sie an.',
    },
    form: `grav:1:${variant}`,
    substance: `${thing.id}@${body.id}`,
  }
}

// Vertiefung: Gewichtskraft auf einen anderen Himmelskörper umrechnen (über die Masse)
function gewichtTransfer(rng: Rng, ref: TaskRef, focus: string | undefined, variant: 'hin' | 'zurueck' | 'quer'): PhysCalc | null {
  const [a, b] = variant === 'hin' ? [EARTH, rng.pick(OTHERS)] : variant === 'zurueck' ? [rng.pick(OTHERS), EARTH] : rng.shuffle(OTHERS).slice(0, 2)
  if (Math.abs(a.g / b.g - 1) < 0.2) return null
  const thing = rng.pick(SPACE_THINGS)
  const raw = rng.pick(thing.masses)
  const FA = three(raw * MASS_FACTOR[thing.unit] * a.g)
  const m = FA / a.g
  const FB = m * b.g
  const kg = thing.unit === 'kg'
  const uA = forceUnit(FA)
  const fa = fTex(a, true)
  const fb = fTex(b, true)
  const note = `Die Gewichtskraft ${thing.igen} beträgt ${a.on} $${fa} = ${qtyLatex(FA / UNIT_FACTOR[uA], uA)}$. Es ist ${gGiven(a, true)} und ${gGiven(b, true)}. Wie groß ist die Gewichtskraft ${thing.gen} ${b.on}?`
  const steps: GuidedStep[] = []
  const s1 = valueStep(rng, {
    id: 'masse',
    title: 'Masse',
    question: `Welche Masse hat ${thing.the}?`,
    sym: 'm',
    si: m,
    unit: thing.unit,
    wrongs: [
      { rule: 'phys-grav-mal-geteilt', value: FA * a.g },
      { rule: 'phys-grav-falsches-g', value: FA / b.g },
      ...(kg ? [{ rule: 'phys-grav-masse-gewicht', value: FA }] : []),
    ],
    hint: T`Die Gewichtskraft wurde ${a.on} gemessen: $m = \frac{${fa}}{${gTex(a, true)}}$.`,
    detailed: T`$m = \frac{${fa}}{${gTex(a, true)}} = \frac{${qtyLatex(FA, 'N')}}{${givenLatex(a.g, 'm/s^2')}} = ${qtyLatex(m / MASS_FACTOR[thing.unit], thing.unit)}$.`,
    cards: [GRAVITATION_CARDS.gewicht],
    focus,
  })
  steps.push(s1.step)
  const s2 = valueStep(rng, {
    id: 'masse-dort',
    title: `Masse ${b.on}`,
    question: `Welche Masse hat ${thing.the} ${b.on}?`,
    sym: 'm',
    si: m,
    unit: thing.unit,
    wrongs: [
      { rule: 'phys-grav-masse-aendert', value: (m * b.g) / a.g },
      { rule: 'phys-grav-masse-aendert', value: (m * a.g) / b.g },
    ],
    hint: 'Die Masse sagt, wie viel Stoff ein Körper hat und wie träge er ist. Hängt das davon ab, wo er sich befindet?',
    detailed: T`Die Masse ist überall dieselbe: $m = ${qtyLatex(m / MASS_FACTOR[thing.unit], thing.unit)}$. Nur die Gewichtskraft hängt vom Himmelskörper ab.`,
    cards: [GRAVITATION_CARDS.gewicht],
    focus,
  })
  steps.push(s2.step)
  const uB = forceUnit(FB)
  const carried: Wrong[] = [...s1.kept.map((w) => ({ rule: w.rule, value: w.value * b.g })), ...s2.kept.map((w) => ({ rule: w.rule, value: w.value * b.g }))]
  steps.push(
    resultStep(rng, {
      id: 'gewicht',
      title: `Gewichtskraft ${b.on}`,
      question: `Wie groß ist die Gewichtskraft ${thing.gen} ${b.on}?`,
      sym: fb,
      si: FB,
      unit: uB,
      wrongs: [{ rule: 'phys-grav-gewicht-gleich', value: FA }, { rule: 'phys-grav-verhaeltnis-kehrwert', value: (FA * a.g) / b.g }, ...carried],
      hint: T`Mit der Masse und dem $g$ des neuen Orts: $${fb} = m\,${gTex(b, true)}$. Oder kurz: Die Gewichtskraft ändert sich im Verhältnis der Fallbeschleunigungen.`,
      detailed: T`$${fb} = m\,${gTex(b, true)} = ${givenLatex(m, 'kg', 4)} \cdot ${givenLatex(b.g, 'm/s^2')} = ${qtyLatex(FB / UNIT_FACTOR[uB], uB)}$. Kurz: $${fb} = ${fa} \cdot \frac{${gTex(b, true)}}{${gTex(a, true)}}$.`,
      cards: [GRAVITATION_CARDS.gewicht],
      focus,
    }),
  )
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && GEWICHT_LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Gewichtskraft auf einem anderen Himmelskörper',
      note,
      steps,
      cards: [GRAVITATION_CARDS.gewicht],
      answerLabel: fb,
      resultLatex: T`${fb} = ${qtyLatex(FB / UNIT_FACTOR[uB], uB)}`,
      resultForces: weightFigure(
        [a, b].map((x) => ({ body: x, force: m * x.g, tex: fTex(x, true), caption: T`\text{${x.name}}` })),
        `Gewichtskraft ${thing.gen} ${a.on} und ${b.on}`,
      ),
      resultNote: 'Gleiche Masse, verschiedene Gewichtskraft: Die Pfeile stehen im Verhältnis der Fallbeschleunigungen.',
    },
    form: `grav:2:${variant}`,
    substance: `${thing.id}@${a.id}-${b.id}`,
  }
}

type Lifter = { readonly id: string; readonly who: string; readonly pron: 'er' | 'sie'; readonly masses: readonly number[] }
const LIFTERS: readonly Lifter[] = [
  { id: 'astronaut', who: 'Ein Astronaut', pron: 'er', masses: [40, 50, 60] },
  { id: 'astronautin', who: 'Eine Astronautin', pron: 'sie', masses: [35, 45, 55] },
  { id: 'kran', who: 'Ein kleiner Bordkran', pron: 'er', masses: [200, 250, 400, 500] },
  { id: 'roboterarm', who: 'Ein Roboterarm', pron: 'er', masses: [20, 30, 50] },
  { id: 'hebebuehne', who: 'Eine Hebebühne', pron: 'sie', masses: [800, 1000, 1500] },
]
// zum Heben nur Himmelskörper mit fester Oberfläche und g über 1 m/s² (sonst Tonnen mit Muskelkraft)
const LIFT_BODIES = OTHERS.filter((c) => c.g >= 1)

// Vertiefung: Welche Masse kann man dort mit derselben Kraft heben?
function hebenTask(rng: Rng, ref: TaskRef, focus: string | undefined): PhysCalc | null {
  const lifter = rng.pick(LIFTERS)
  const b = rng.pick(LIFT_BODIES)
  const mE = rng.pick(lifter.masses)
  const F = mE * G_EARTH
  const mB = F / b.g
  const uF = forceUnit(F)
  const gE = gTex(EARTH, true)
  const gB = gTex(b, true)
  const note = `${lifter.who} kann auf der Erde ($${gE} = ${givenLatex(G_EARTH, 'm/s^2')}$) eine Last mit höchstens $m_\\mathrm{Erde} = ${givenLatex(mE, 'kg')}$ langsam anheben. Welche Masse kann ${lifter.pron} mit derselben Kraft ${b.on} ($${gB} = ${givenLatex(b.g, 'm/s^2')}$) höchstens anheben?`
  const steps: GuidedStep[] = []
  const s1 = valueStep(rng, {
    id: 'kraft',
    title: 'Größte Kraft',
    question: 'Mit welcher Kraft hält man der Last auf der Erde gerade das Gleichgewicht?',
    sym: T`F_\mathrm{max}`,
    si: F,
    unit: uF,
    wrongs: [
      { rule: 'phys-grav-masse-gewicht', value: mE },
      { rule: 'phys-grav-mal-geteilt', value: mE / G_EARTH },
      { rule: 'phys-grav-falsches-g', value: mE * b.g },
    ],
    hint: T`Beim langsamen Heben ist die Kraft so groß wie die Gewichtskraft der Last auf der Erde: $F_\mathrm{max} = m_\mathrm{Erde}\,${gE}$.`,
    detailed: T`$F_\mathrm{max} = m_\mathrm{Erde}\,${gE} = ${givenLatex(mE, 'kg')} \cdot ${givenLatex(G_EARTH, 'm/s^2')} = ${qtyLatex(F / UNIT_FACTOR[uF], uF)}$.`,
    cards: [GRAVITATION_CARDS.gewicht],
    focus,
  })
  steps.push(s1.step)
  steps.push(
    resultStep(rng, {
      id: 'masse',
      title: `Masse ${b.on}`,
      question: `Welche Masse hat ${b.on} gerade diese Gewichtskraft?`,
      sym: T`m_\mathrm{${b.name}}`,
      si: mB,
      unit: 'kg',
      wrongs: [
        { rule: 'phys-grav-falsches-g', value: F / G_EARTH },
        { rule: 'phys-grav-verhaeltnis-kehrwert', value: (mE * b.g) / G_EARTH },
        { rule: 'phys-grav-mal-geteilt', value: F * b.g },
        ...s1.kept.map((w) => ({ rule: w.rule, value: w.value / b.g })),
      ],
      hint: T`Dieselbe Kraft ist ${b.on} die Gewichtskraft einer größeren Masse: $m_\mathrm{${b.name}} = \frac{F_\mathrm{max}}{${gB}}$.`,
      detailed: T`$m_\mathrm{${b.name}} = \frac{F_\mathrm{max}}{${gB}} = \frac{${qtyLatex(F, 'N')}}{${givenLatex(b.g, 'm/s^2')}} = ${qtyLatex(mB, 'kg')}$, also $\frac{${gE}}{${gB}}$-mal so viel wie auf der Erde.`,
      cards: [GRAVITATION_CARDS.gewicht],
      focus,
    }),
  )
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && GEWICHT_LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Heben auf einem anderen Himmelskörper',
      note,
      steps,
      cards: [GRAVITATION_CARDS.gewicht],
      answerLabel: T`m_\mathrm{${b.name}}`,
      resultLatex: T`m_\mathrm{${b.name}} = ${qtyLatex(mB, 'kg')}`,
      resultForces: weightFigure(
        [
          { body: EARTH, force: F, tex: fTex(EARTH, true), caption: T`\text{Erde: } ${qtyLatex(mE, 'kg')}` },
          { body: b, force: F, tex: fTex(b, true), caption: T`\text{${b.name}: } ${qtyLatex(mB, 'kg')}` },
        ],
        `Gleiche Gewichtskraft auf der Erde und ${b.on}`,
      ),
      resultNote: `Gleich lange Pfeile: Dieselbe Gewichtskraft gehört ${b.on} zu einer größeren Masse.`,
    },
    form: 'grav:2:heben',
    substance: `${lifter.id}@${b.id}`,
  }
}

// Klausurniveau: g aus Masse und Radius (bzw. Durchmesser) des Himmelskörpers, dann die Gewichtskraft
function fallbeschleunigungTask(rng: Rng, ref: TaskRef, focus: string | undefined, variant: 'radius' | 'durchmesser'): PhysCalc | null {
  const body = rng.pick(CELESTIALS)
  const thing = rng.pick(SPACE_THINGS)
  const raw = rng.pick(thing.masses)
  const m = raw * MASS_FACTOR[thing.unit]
  const M = sciValue(body.M)
  const diam = variant === 'durchmesser'
  const D = 2 * body.R
  const R = body.R * 1000
  const g = (G_CONST * M) / (R * R)
  const F = m * g
  const gs = gTex(body, true)
  const fs = fTex(body, true)
  const size = diam ? T`den Durchmesser $D = ${kmLatex(D)}$` : T`den Radius $R = ${kmLatex(body.R)}$`
  const note = `${cap(body.the)} hat die Masse $M = ${sciLatex(body.M)}\\,\\mathrm{kg}$ und ${size}; ${G_GIVEN}. ${thing.who} hat die Masse $m = ${givenLatex(raw, thing.unit)}$. Wie groß ist die Gewichtskraft ${thing.gen} an der Oberfläche ${body.gen}?`
  const steps: GuidedStep[] = []
  steps.push({
    id: 'ansatz',
    title: 'Ansatz',
    question: T`An der Oberfläche ist die Gewichtskraft die Gravitationskraft ${body.gen}: $m\,${gs} = G\,\frac{m\,M}{R^2}$. Welche Formel liefert $${gs}$?`,
    choices: formulaChoices(
      rng,
      { tex: T`${gs} = \frac{G\,M}{R^2}`, value: g },
      [
        { rule: 'phys-grav-nicht-quadriert', tex: T`${gs} = \frac{G\,M}{R}`, value: (G_CONST * M) / R },
        { rule: 'phys-grav-m-nicht-gekuerzt', tex: T`${gs} = \frac{G\,m\,M}{R^2}`, value: g * m },
        { rule: 'phys-grav-m-nicht-gekuerzt', tex: T`${gs} = \frac{G\,(m + M)}{R^2}`, value: (G_CONST * (m + M)) / (R * R) },
      ],
      focus,
    ),
    hint: T`Teile beide Seiten durch $m$: Die Masse des Körpers kürzt sich heraus. $R$ ist der Abstand vom Mittelpunkt ${body.gen} bis zur Oberfläche.`,
    explanation: { detailed: T`Aus $m\,${gs} = G\,\frac{m\,M}{R^2}$ kürzt sich $m$: $${gs} = \frac{G\,M}{R^2}$. Darum fallen auf jedem Himmelskörper alle Körper gleich schnell, und $g$ hängt nur von $M$ und $R$ ab.`, short: T`$${gs} = \frac{G\,M}{R^2}$` },
    established: T`${gs} = \frac{G\,M}{R^2}`,
    cards: [GRAVITATION_CARDS.g],
  })
  let carriedR: Wrong[] = []
  if (diam) {
    const s = valueStep(rng, {
      id: 'radius',
      title: 'Radius in Metern',
      question: 'Welcher Radius gehört in die Formel, in Metern?',
      sym: 'R',
      si: R,
      unit: 'm',
      wrongs: [
        { rule: 'phys-grav-durchmesser', value: D * 1000 },
        { rule: 'phys-vorsatz-nicht-umgerechnet', value: body.R },
      ],
      hint: T`Der Radius ist der halbe Durchmesser, und $1\,\mathrm{km} = 1000\,\mathrm{m}$.`,
      detailed: T`$R = \frac{D}{2} = \frac{${kmLatex(D)}}{2} = ${kmLatex(body.R)} = ${qtyLatex(R, 'm')}$.`,
      cards: [GRAVITATION_CARDS.g],
      focus,
    })
    steps.push(s.step)
    carriedR = s.kept
  }
  const gOf = (r: number) => (G_CONST * M) / (r * r)
  const s3 = valueStep(rng, {
    id: 'g',
    title: 'Fallbeschleunigung',
    question: T`Wie groß ist $${gs}$ an der Oberfläche?`,
    sym: gs,
    si: g,
    unit: 'm/s^2',
    wrongs: [
      ...carriedR.map((w) => ({ rule: w.rule, value: gOf(w.value) })),
      ...(diam ? [{ rule: 'phys-grav-durchmesser', value: gOf(D * 1000) }] : []),
      { rule: 'phys-vorsatz-nicht-umgerechnet', value: gOf(body.R) },
      { rule: 'phys-grav-nicht-quadriert', value: (G_CONST * M) / R },
      { rule: 'phys-grav-m-nicht-gekuerzt', value: g * m },
    ],
    hint: T`Setze $M$ in Kilogramm und $R$ in Metern ein; $\frac{\mathrm{m^3}}{\mathrm{kg{\cdot}s^2}} \cdot \frac{\mathrm{kg}}{\mathrm{m^2}} = \mathrm{m/s^2}$.`,
    detailed: T`$${gs} = \frac{G\,M}{R^2} = \frac{6{,}67 \cdot 10^{-11} \cdot ${sciLatex(body.M)}}{(${valueLatex(R)})^2}\,\mathrm{m/s^2} = ${qtyLatex(g, 'm/s^2')}$.`,
    cards: [GRAVITATION_CARDS.g],
    focus,
  })
  steps.push(s3.step)
  const uF = forceUnit(F)
  steps.push(
    resultStep(rng, {
      id: 'gewicht',
      title: 'Gewichtskraft',
      question: `Wie groß ist die Gewichtskraft ${thing.gen} an der Oberfläche?`,
      sym: fs,
      si: F,
      unit: uF,
      wrongs: [
        ...s3.kept.map((w) => ({ rule: w.rule, value: w.value * m })),
        ...(body.id === 'erde' ? [] : [{ rule: 'phys-grav-falsches-g', value: m * G_EARTH }]),
        ...(thing.unit === 'kg' ? [] : [{ rule: 'phys-kb-masse-nicht-kg', value: raw * g }]),
      ],
      hint: T`$${fs} = m\,${gs}$ mit dem eben berechneten $${gs}$, die Masse in Kilogramm.`,
      detailed: T`$${fs} = m\,${gs} = ${givenLatex(m, 'kg', 4)} \cdot ${qtyLatex(g, 'm/s^2')} = ${qtyLatex(F / UNIT_FACTOR[uF], uF)}$.`,
      cards: [GRAVITATION_CARDS.g, GRAVITATION_CARDS.gewicht],
      focus,
    }),
  )
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && GEWICHT_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Fallbeschleunigung aus dem Gravitationsgesetz',
      note,
      steps,
      cards: [GRAVITATION_CARDS.g],
      answerLabel: fs,
      resultLatex: T`${fs} = ${qtyLatex(F / UNIT_FACTOR[uF], uF)}`,
      resultForces: planetFigure(body, `Gewichtskraft an der Oberfläche ${body.gen}`),
      resultNote: T`Die Gewichtskraft zeigt zum Mittelpunkt ${body.gen}; $R$ reicht vom Mittelpunkt bis zur Oberfläche. ${NOT_TO_SCALE}`,
    },
    form: `grav:3:${variant}`,
    substance: `${thing.id}@${body.id}`,
  }
}

function gewichtTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const lv = (level >= 3 ? 3 : level) as 1 | 2 | 3
  const own = focus !== undefined && GEWICHT_LEVEL_RULES[lv].includes(focus)
  const variants = GEWICHT_VARIANTS[lv].filter((v) => !own || GEWICHT_VARIANT_RULES[v].includes(focus))
  const variant = (variants.find((v) => v === sub) ?? rng.pick(variants)) as GVariant
  return retry(() => {
    if (variant === 'F' || variant === 'm' || variant === 'K' || variant === 'mK') return gewichtBasic(rng, ref, focus, variant)
    if (variant === 'heben') return hebenTask(rng, ref, focus)
    if (variant === 'radius' || variant === 'durchmesser') return fallbeschleunigungTask(rng, ref, focus, variant)
    return gewichtTransfer(rng, ref, focus, variant)
  })
}

// ---------------------------------------------------------------- Rechenart „gravitationsgesetz“

type Named = { readonly nom: string; readonly acc: string; readonly tex: string }
type Given = { readonly si: number; readonly tex: string }
type Pair = {
  readonly id: string
  // Text mit {m1}, {m2}, {r}
  readonly text: string
  readonly small: Named
  readonly big: Named
  readonly m1: readonly Given[]
  readonly m2: readonly Given[]
  readonly r: readonly Given[]
  // Abstand in km bzw. cm angegeben (Fehler: nicht umgerechnet)
  readonly rFactor: number
}

const kg = (x: number): Given => ({ si: x, tex: givenLatex(x, 'kg') })
const kgSci = (s: Sci): Given => ({ si: sciValue(s), tex: T`${sciLatex(s)}\,\mathrm{kg}` })
const cm = (x: number): Given => ({ si: x / 100, tex: givenLatex(x, 'cm') })
const m_ = (x: number): Given => ({ si: x, tex: givenLatex(x, 'm') })
const km = (x: number): Given => ({ si: x * 1000, tex: kmLatex(x) })
const kmSci = (s: Sci): Given => ({ si: sciValue(s) * 1000, tex: T`${sciLatex(s)}\,\mathrm{km}` })

export const PAIRS: readonly Pair[] = [
  {
    id: 'drehwaage',
    text: 'In einer Drehwaage hängt eine kleine Bleikugel ($m_1 = {m1}$) neben einer großen ($m_2 = {m2}$); ihre Mittelpunkte sind $r = {r}$ voneinander entfernt.',
    small: { nom: 'die kleine Kugel', acc: 'die kleine Kugel', tex: T`m_1` },
    big: { nom: 'die große Kugel', acc: 'die große Kugel', tex: T`m_2` },
    m1: [0.5, 0.75, 1, 1.5].map(kg),
    m2: [100, 120, 150, 160].map(kg),
    r: [20, 22, 25, 30].map(cm),
    rFactor: 100,
  },
  {
    id: 'stahlkugeln',
    text: 'Zwei Stahlkugeln liegen auf einem Tisch, eine mit $m_1 = {m1}$, die andere mit $m_2 = {m2}$; ihre Mittelpunkte sind $r = {r}$ voneinander entfernt.',
    small: { nom: 'die leichtere Kugel', acc: 'die leichtere Kugel', tex: T`m_1` },
    big: { nom: 'die schwerere Kugel', acc: 'die schwerere Kugel', tex: T`m_2` },
    m1: [4, 8, 12].map(kg),
    m2: [16, 25, 33].map(kg),
    r: [0.3, 0.4, 0.5, 0.6].map(m_),
    rFactor: 1,
  },
  {
    id: 'bowling',
    text: 'Zwei Bowlingkugeln liegen in der Ablage nebeneinander, eine mit $m_1 = {m1}$, die andere mit $m_2 = {m2}$; ihre Mittelpunkte sind $r = {r}$ voneinander entfernt.',
    small: { nom: 'die leichtere Kugel', acc: 'die leichtere Kugel', tex: T`m_1` },
    big: { nom: 'die schwerere Kugel', acc: 'die schwerere Kugel', tex: T`m_2` },
    m1: [5, 5.5, 6].map(kg),
    m2: [6.5, 7].map(kg),
    r: [22, 25, 30].map(cm),
    rFactor: 100,
  },
  {
    id: 'personen',
    text: 'Zwei Personen sitzen sich an einem Tisch gegenüber, eine mit $m_1 = {m1}$, die andere mit $m_2 = {m2}$. Rechne sie wie zwei Kugeln, deren Mittelpunkte $r = {r}$ voneinander entfernt sind.',
    small: { nom: 'die leichtere Person', acc: 'die leichtere Person', tex: T`m_1` },
    big: { nom: 'die schwerere Person', acc: 'die schwerere Person', tex: T`m_2` },
    m1: [55, 62, 68].map(kg),
    m2: [75, 82, 90].map(kg),
    r: [0.8, 1, 1.2, 1.5].map(m_),
    rFactor: 1,
  },
  {
    id: 'erde-mond',
    text: 'Der Mond ($m_1 = {m1}$) ist gerade $r = {r}$ von der Erde ($m_2 = {m2}$) entfernt, gemessen von Mittelpunkt zu Mittelpunkt.',
    small: { nom: 'der Mond', acc: 'den Mond', tex: T`\text{Mond}` },
    big: { nom: 'die Erde', acc: 'die Erde', tex: T`\text{Erde}` },
    m1: [kgSci([7.35, 22])],
    m2: [kgSci([5.97, 24])],
    r: [363300, 384400, 405500].map(km),
    rFactor: 1000,
  },
  {
    id: 'erde-sonne',
    text: 'Die Erde ($m_1 = {m1}$) ist gerade $r = {r}$ von der Sonne ($m_2 = {m2}$) entfernt, gemessen von Mittelpunkt zu Mittelpunkt.',
    small: { nom: 'die Erde', acc: 'die Erde', tex: T`\text{Erde}` },
    big: { nom: 'die Sonne', acc: 'die Sonne', tex: T`\text{Sonne}` },
    m1: [kgSci([5.97, 24])],
    m2: [kgSci([1.99, 30])],
    r: ([[1.47, 8], [1.5, 8], [1.52, 8]] as const).map(kmSci),
    rFactor: 1000,
  },
  {
    id: 'mars-phobos',
    text: 'Der Marsmond Phobos ($m_1 = {m1}$) kreist im Abstand $r = {r}$ um den Mars ($m_2 = {m2}$), gemessen von Mittelpunkt zu Mittelpunkt.',
    small: { nom: 'Phobos', acc: 'Phobos', tex: T`\text{Phobos}` },
    big: { nom: 'der Mars', acc: 'den Mars', tex: T`\text{Mars}` },
    m1: [kgSci([1.07, 16])],
    m2: [kgSci([6.42, 23])],
    r: [9380].map(km),
    rFactor: 1000,
  },
  {
    id: 'pluto-charon',
    text: 'Der Mond Charon ($m_1 = {m1}$) kreist im Abstand $r = {r}$ um den Zwergplaneten Pluto ($m_2 = {m2}$), gemessen von Mittelpunkt zu Mittelpunkt.',
    small: { nom: 'Charon', acc: 'Charon', tex: T`\text{Charon}` },
    big: { nom: 'Pluto', acc: 'Pluto', tex: T`\text{Pluto}` },
    m1: [kgSci([1.59, 21])],
    m2: [kgSci([1.3, 22])],
    r: [19600].map(km),
    rFactor: 1000,
  },
  {
    id: 'jupiter-io',
    text: 'Der Jupitermond Io ($m_1 = {m1}$) kreist im Abstand $r = {r}$ um den Jupiter ($m_2 = {m2}$), gemessen von Mittelpunkt zu Mittelpunkt.',
    small: { nom: 'Io', acc: 'Io', tex: T`\text{Io}` },
    big: { nom: 'der Jupiter', acc: 'den Jupiter', tex: T`\text{Jupiter}` },
    m1: [kgSci([8.93, 22])],
    m2: [kgSci([1.9, 27])],
    r: [422000].map(km),
    rFactor: 1000,
  },
  {
    id: 'saturn-titan',
    text: 'Der Saturnmond Titan ($m_1 = {m1}$) kreist im Abstand $r = {r}$ um den Saturn ($m_2 = {m2}$), gemessen von Mittelpunkt zu Mittelpunkt.',
    small: { nom: 'Titan', acc: 'Titan', tex: T`\text{Titan}` },
    big: { nom: 'der Saturn', acc: 'den Saturn', tex: T`\text{Saturn}` },
    m1: [kgSci([1.35, 23])],
    m2: [kgSci([5.68, 26])],
    r: [1222000].map(km),
    rFactor: 1000,
  },
  {
    id: 'neptun-triton',
    text: 'Der Neptunmond Triton ($m_1 = {m1}$) kreist im Abstand $r = {r}$ um den Neptun ($m_2 = {m2}$), gemessen von Mittelpunkt zu Mittelpunkt.',
    small: { nom: 'Triton', acc: 'Triton', tex: T`\text{Triton}` },
    big: { nom: 'der Neptun', acc: 'den Neptun', tex: T`\text{Neptun}` },
    m1: [kgSci([2.14, 22])],
    m2: [kgSci([1.02, 26])],
    r: [354800].map(km),
    rFactor: 1000,
  },
  {
    id: 'sonne-merkur',
    text: 'Der Merkur ($m_1 = {m1}$) ist gerade $r = {r}$ von der Sonne ($m_2 = {m2}$) entfernt, gemessen von Mittelpunkt zu Mittelpunkt.',
    small: { nom: 'der Merkur', acc: 'den Merkur', tex: T`\text{Merkur}` },
    big: { nom: 'die Sonne', acc: 'die Sonne', tex: T`\text{Sonne}` },
    m1: [kgSci([3.3, 23])],
    m2: [kgSci([1.99, 30])],
    r: ([[4.6, 7], [5.79, 7], [6.98, 7]] as const).map(kmSci),
    rFactor: 1000,
  },
  {
    id: 'tanker',
    text: 'Zwei beladene Öltanker liegen im Hafen nebeneinander, einer mit $m_1 = {m1}$, der andere mit $m_2 = {m2}$. Rechne sie wie zwei Kugeln, deren Mittelpunkte $r = {r}$ voneinander entfernt sind.',
    small: { nom: 'der leichtere Tanker', acc: 'den leichteren Tanker', tex: T`m_1` },
    big: { nom: 'der schwerere Tanker', acc: 'den schwereren Tanker', tex: T`m_2` },
    m1: ([[1.2, 8], [1.5, 8]] as const).map(kgSci),
    m2: ([[2, 8], [3, 8]] as const).map(kgSci),
    r: [80, 100, 120].map(m_),
    rFactor: 1,
  },
  {
    id: 'kugelhanteln',
    text: 'Zwei Kugelhanteln stehen nebeneinander auf dem Boden, eine mit $m_1 = {m1}$, die andere mit $m_2 = {m2}$; ihre Mittelpunkte sind $r = {r}$ voneinander entfernt.',
    small: { nom: 'die leichtere Hantel', acc: 'die leichtere Hantel', tex: T`m_1` },
    big: { nom: 'die schwerere Hantel', acc: 'die schwerere Hantel', tex: T`m_2` },
    m1: [8, 12].map(kg),
    m2: [16, 20, 24].map(kg),
    r: [30, 35, 40].map(cm),
    rFactor: 100,
  },
  {
    id: 'sonne-jupiter',
    text: 'Der Jupiter ($m_1 = {m1}$) ist gerade $r = {r}$ von der Sonne ($m_2 = {m2}$) entfernt, gemessen von Mittelpunkt zu Mittelpunkt.',
    small: { nom: 'der Jupiter', acc: 'den Jupiter', tex: T`\text{Jupiter}` },
    big: { nom: 'die Sonne', acc: 'die Sonne', tex: T`\text{Sonne}` },
    m1: [kgSci([1.9, 27])],
    m2: [kgSci([1.99, 30])],
    r: ([[7.41, 8], [7.78, 8], [8.17, 8]] as const).map(kmSci),
    rFactor: 1000,
  },
]

export const GESETZ_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-grav-nicht-quadriert', 'phys-grav-summe', 'phys-grav-g-statt-G', 'phys-vorsatz-nicht-umgerechnet', 'phys-grav-schwerer-staerker'],
  2: ['phys-grav-oberflaeche', 'phys-grav-durchmesser', 'phys-vorsatz-nicht-umgerechnet', 'phys-grav-nicht-quadriert', 'phys-grav-hoehe-statt-abstand', 'phys-grav-hoehe-vergessen', 'phys-kb-masse-nicht-kg'],
  3: ['phys-grav-hoehe-statt-abstand', 'phys-grav-nicht-quadriert', 'phys-grav-verhaeltnis-kehrwert', 'phys-grav-gewicht-gleich', 'phys-grav-wurzel-vergessen', 'phys-grav-abstand-statt-hoehe'],
  4: [],
  5: [],
}
type LVariant = 'kraft' | 'beide' | 'oberflaeche' | 'hoehe' | 'hoehe-gewicht' | 'bruchteil'
const GESETZ_VARIANTS: Readonly<Record<1 | 2 | 3, readonly LVariant[]>> = { 1: ['kraft', 'beide'], 2: ['oberflaeche', 'hoehe'], 3: ['hoehe-gewicht', 'bruchteil'] }
const GESETZ_VARIANT_RULES: Readonly<Record<LVariant, readonly string[]>> = {
  kraft: ['phys-grav-nicht-quadriert', 'phys-grav-summe', 'phys-grav-g-statt-G', 'phys-vorsatz-nicht-umgerechnet'],
  beide: ['phys-grav-nicht-quadriert', 'phys-grav-summe', 'phys-grav-g-statt-G', 'phys-vorsatz-nicht-umgerechnet', 'phys-grav-schwerer-staerker'],
  oberflaeche: ['phys-grav-oberflaeche', 'phys-grav-durchmesser', 'phys-vorsatz-nicht-umgerechnet', 'phys-grav-nicht-quadriert'],
  hoehe: ['phys-grav-hoehe-statt-abstand', 'phys-grav-hoehe-vergessen', 'phys-grav-durchmesser', 'phys-vorsatz-nicht-umgerechnet', 'phys-grav-nicht-quadriert', 'phys-kb-masse-nicht-kg'],
  'hoehe-gewicht': ['phys-grav-hoehe-statt-abstand', 'phys-grav-nicht-quadriert', 'phys-grav-verhaeltnis-kehrwert', 'phys-grav-gewicht-gleich'],
  bruchteil: ['phys-grav-wurzel-vergessen', 'phys-grav-verhaeltnis-kehrwert', 'phys-grav-abstand-statt-hoehe'],
}

const HINT_LAW = T`Das Gravitationsgesetz: $F = G\,\frac{m_1\,m_2}{r^2}$ mit dem Abstand $r$ der Mittelpunkte. $G$ ist die Gravitationskonstante, nicht die Fallbeschleunigung $g$.`
const LAW_ALTS = (m1: number, m2: number, r: number): Formula[] => [
  { rule: 'phys-grav-nicht-quadriert', tex: T`F = G\,\frac{m_1\,m_2}{r}`, value: (G_CONST * m1 * m2) / r },
  { rule: 'phys-grav-summe', tex: T`F = G\,\frac{m_1 + m_2}{r^2}`, value: (G_CONST * (m1 + m2)) / (r * r) },
  { rule: 'phys-grav-g-statt-G', tex: T`F = g\,\frac{m_1\,m_2}{r^2}`, value: (G_EARTH * m1 * m2) / (r * r) },
]
const lawOf = (m1: number, m2: number, r: number) => (G_CONST * m1 * m2) / (r * r)

// Grundlagen: Kraft zwischen zwei Körpern (beide: dazu die Kraft auf den schwereren)
function lawBasic(rng: Rng, ref: TaskRef, focus: string | undefined, variant: 'kraft' | 'beide'): PhysCalc | null {
  const pair = rng.pick(variant === 'beide' ? PAIRS.filter((p) => p.m2[0].si / p.m1.at(-1)!.si >= 3) : PAIRS)
  const g1 = rng.pick(pair.m1)
  const g2 = rng.pick(pair.m2)
  const gr = rng.pick(pair.r)
  const [m1, m2, r] = [g1.si, g2.si, gr.si]
  const F = lawOf(m1, m2, r)
  const situation = pair.text.replace('{m1}', g1.tex).replace('{m2}', g2.tex).replace('{r}', gr.tex)
  const both = variant === 'beide'
  const note = both
    ? `${situation} Es ist ${G_GIVEN}. Mit welcher Kraft zieht ${pair.small.nom} ${pair.big.acc} an?`
    : `${situation} Es ist ${G_GIVEN}. Mit welcher Kraft ziehen sie sich gegenseitig an?`
  const steps: GuidedStep[] = []
  steps.push({
    id: 'formel',
    title: 'Formel wählen',
    question: 'Welche Formel beschreibt die Anziehung der beiden Körper?',
    choices: formulaChoices(rng, { tex: T`F = G\,\frac{m_1\,m_2}{r^2}`, value: F }, LAW_ALTS(m1, m2, r), focus),
    hint: HINT_LAW,
    explanation: { detailed: T`Nach dem Gravitationsgesetz ziehen sich zwei Massen mit $F = G\,\frac{m_1\,m_2}{r^2}$ an: Die Kraft wächst mit dem Produkt der Massen und fällt mit dem Quadrat des Abstands der Mittelpunkte.`, short: T`$F = G\,\frac{m_1\,m_2}{r^2}$` },
    established: T`F = G\,\frac{m_1\,m_2}{r^2}`,
    cards: [GRAVITATION_CARDS.gesetz],
  })
  const unitSlip = pair.rFactor === 1 ? [] : [{ rule: 'phys-vorsatz-nicht-umgerechnet', value: lawOf(m1, m2, r / pair.rFactor) }]
  const spec: NumberSpec = {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: both ? `Setze ein: Mit welcher Kraft zieht ${pair.big.nom} ${pair.small.acc} an?` : 'Setze ein: Wie groß ist die Kraft?',
    sym: 'F',
    si: F,
    unit: 'N',
    wrongs: [...LAW_ALTS(m1, m2, r).map((a) => ({ rule: a.rule!, value: a.value })), ...unitSlip],
    hint: T`Alle Werte in SI-Einheiten einsetzen: Massen in Kilogramm, $r$ in Metern${pair.rFactor === 1 ? '' : pair.rFactor === 100 ? T` ($1\,\mathrm{cm} = 0{,}01\,\mathrm{m}$)` : T` ($1\,\mathrm{km} = 1000\,\mathrm{m}$)`}.`,
    detailed: T`$F = G\,\frac{m_1\,m_2}{r^2} = 6{,}67 \cdot 10^{-11} \cdot \frac{${valueLatex(m1)} \cdot ${valueLatex(m2)}}{(${valueLatex(r)})^2}\,\mathrm{N} = ${qtyLatex(F, 'N')}$.`,
    cards: [GRAVITATION_CARDS.gesetz],
    focus,
  }
  if (both) {
    steps.push(valueStep(rng, spec).step)
    steps.push(
      resultStep(rng, {
        id: 'gegenkraft',
        title: 'Gegenkraft',
        question: `Und mit welcher Kraft zieht ${pair.small.nom} ${pair.big.acc} an?`,
        sym: 'F',
        si: F,
        unit: 'N',
        wrongs: [
          { rule: 'phys-grav-schwerer-staerker', value: (F * m1) / m2 },
          { rule: 'phys-grav-schwerer-staerker', value: (F * m2) / m1 },
        ],
        hint: 'Im Gravitationsgesetz stehen beide Massen gleichberechtigt. Und nach dem 3. Axiom sind Kraft und Gegenkraft immer gleich groß.',
        detailed: T`Gleich stark: $F = ${qtyLatex(F, 'N')}$. Das Gesetz enthält beide Massen als Produkt, und Kraft und Gegenkraft sind nach dem 3. Axiom gleich groß. Nur die Wirkung ist verschieden: Der leichtere Körper wird nach $a = \frac{F}{m}$ viel stärker beschleunigt.`,
        cards: [GRAVITATION_CARDS.gesetz],
        focus,
      }),
    )
  } else steps.push(resultStep(rng, spec))
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && GESETZ_LEVEL_RULES[1].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Gravitationsgesetz',
      note,
      steps,
      cards: [GRAVITATION_CARDS.gesetz],
      answerLabel: 'F',
      resultLatex: T`F = ${qtyLatex(F, 'N')}`,
      resultForces: pairFigure({ big: { r: BIG, tex: pair.big.tex }, small: { r: 14, tex: pair.small.tex }, distance: 190, arrows: 'both', rows: [[{ from: 0, to: 1, tex: 'r' }]] }, `${pair.big.nom} und ${pair.small.nom} ziehen sich gleich stark an`),
      resultNote: `Beide Körper ziehen sich gleich stark an, jeder zum Mittelpunkt des anderen; $r$ reicht von Mittelpunkt zu Mittelpunkt. ${NOT_TO_SCALE}`,
    },
    form: `grav:1:${variant}`,
    substance: `${pair.id}`,
  }
}

type Material = { readonly id: string; readonly words: string; readonly rho: number; readonly diameters: readonly number[]; readonly gaps: readonly number[] }
const MATERIALS: readonly Material[] = [
  { id: 'stahl', words: 'Stahlkugeln', rho: 7850, diameters: [8, 10, 12, 16, 20, 24, 30], gaps: [2, 3, 5, 8, 10] },
  { id: 'blei', words: 'Bleikugeln', rho: 11340, diameters: [6, 8, 10, 12, 16, 20], gaps: [1, 2, 4, 5, 6] },
  { id: 'messing', words: 'Messingkugeln', rho: 8500, diameters: [5, 8, 10, 15, 20], gaps: [2, 3, 4, 5] },
  { id: 'granit', words: 'Granitkugeln eines Brunnens', rho: 2700, diameters: [30, 40, 50, 60, 80], gaps: [5, 10, 15, 20] },
  { id: 'beton', words: 'Betonkugeln vor einem Eingang', rho: 2400, diameters: [40, 50, 60, 70], gaps: [20, 30, 50] },
]
// Masse einer Kugel aus Durchmesser (cm) und Dichte, auf zwei gültige Ziffern
const sphereMass = (D: number, rho: number) => Number(((rho * Math.PI * (D / 100) ** 3) / 6).toPrecision(2))

// Vertiefung: zwei Kugeln mit Abstand der Oberflächen
function oberflaecheTask(rng: Rng, ref: TaskRef, focus: string | undefined): PhysCalc | null {
  const mat = rng.pick(MATERIALS)
  const [D1, D2] = rng.shuffle(mat.diameters).slice(0, 2).sort((x, y) => x - y)
  const d = rng.pick(mat.gaps)
  const m1 = sphereMass(D1, mat.rho)
  const m2 = sphereMass(D2, mat.rho)
  const rCm = d + D1 / 2 + D2 / 2
  const r = rCm / 100
  const F = lawOf(m1, m2, r)
  const note = `Zwei ${mat.words} mit den Durchmessern $D_1 = ${givenLatex(D1, 'cm')}$ und $D_2 = ${givenLatex(D2, 'cm')}$ (Massen $m_1 = ${givenLatex(m1, 'kg')}$ und $m_2 = ${givenLatex(m2, 'kg')}$) liegen so, dass die Lücke zwischen ihren Oberflächen $d = ${givenLatex(d, 'cm')}$ beträgt; ${G_GIVEN}. Mit welcher Kraft ziehen sich die Kugeln an?`
  // im Bild: große Kugel mit Radius BIG, kleine im Verhältnis der Durchmesser, Lücke im selben Maßstab (mindestens 28 Bildpunkte
  // für den Namen d)
  const rs = BIG * (D1 / D2)
  const dist = BIG + rs + Math.max(28, (d / D2) * 2 * BIG)
  const rows = [
    [
      { from: 0, to: BIG / dist, tex: T`\frac{D_2}{2}` },
      { from: BIG / dist, to: (dist - rs) / dist, tex: 'd' },
      { from: (dist - rs) / dist, to: 1, tex: T`\frac{D_1}{2}` },
    ],
    [{ from: 0, to: 1, tex: 'r' }],
  ]
  const spec = { big: { r: BIG, tex: T`m_2` }, small: { r: rs, tex: T`m_1` }, distance: dist, rows }
  const question = pairFigure({ ...spec, arrows: 'both' }, `Zwei ${mat.words}: Abstand der Oberflächen und der Mittelpunkte`)
  const steps: GuidedStep[] = []
  const s1 = valueStep(rng, {
    id: 'abstand',
    title: 'Abstand der Mittelpunkte',
    question: 'Welcher Abstand $r$ gehört ins Gravitationsgesetz, in Metern?',
    sym: 'r',
    si: r,
    unit: 'm',
    wrongs: [
      { rule: 'phys-grav-oberflaeche', value: d / 100 },
      { rule: 'phys-grav-durchmesser', value: (d + D1 + D2) / 100 },
      { rule: 'phys-vorsatz-nicht-umgerechnet', value: rCm },
    ],
    hint: T`Im Gravitationsgesetz steht der Abstand der Mittelpunkte: zur Lücke $d$ kommen die beiden Radien dazu, also die halben Durchmesser.`,
    detailed: T`$r = \frac{D_2}{2} + d + \frac{D_1}{2} = ${givenLatex(D2 / 2, 'cm')} + ${givenLatex(d, 'cm')} + ${givenLatex(D1 / 2, 'cm')} = ${givenLatex(rCm, 'cm')} = ${qtyLatex(r, 'm')}$.`,
    cards: [GRAVITATION_CARDS.abstand],
    focus,
    forces: question,
  })
  steps.push(s1.step)
  steps.push(
    resultStep(rng, {
      id: 'kraft',
      title: 'Kraft',
      question: 'Wie groß ist die Anziehungskraft der beiden Kugeln?',
      sym: 'F',
      si: F,
      unit: 'N',
      wrongs: [...s1.kept.map((w) => ({ rule: w.rule, value: lawOf(m1, m2, w.value) })), { rule: 'phys-grav-nicht-quadriert', value: (G_CONST * m1 * m2) / r }],
      hint: HINT_LAW,
      detailed: T`$F = G\,\frac{m_1\,m_2}{r^2} = 6{,}67 \cdot 10^{-11} \cdot \frac{${valueLatex(m1)} \cdot ${valueLatex(m2)}}{(${valueLatex(r)})^2}\,\mathrm{N} = ${qtyLatex(F, 'N')}$.`,
      cards: [GRAVITATION_CARDS.gesetz, GRAVITATION_CARDS.abstand],
      focus,
    }),
  )
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && GESETZ_LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Abstand der Mittelpunkte',
      note,
      steps,
      cards: [GRAVITATION_CARDS.abstand],
      answerLabel: 'F',
      resultLatex: T`F = ${qtyLatex(F, 'N')}`,
      resultForces: question,
      resultNote: `$r$ reicht von Mittelpunkt zu Mittelpunkt: Lücke und beide Radien zusammen. Die Kräfte sind gleich groß. ${NOT_TO_SCALE}`,
    },
    form: 'grav:2:oberflaeche',
    substance: `${mat.id}-${D1}-${D2}`,
  }
}

type Satellite = { readonly id: string; readonly who: string; readonly acc: string; readonly body: string; readonly unit: MassUnit; readonly masses: readonly number[]; readonly heights: readonly number[] }
const SATELLITES: readonly Satellite[] = [
  { id: 'iss', who: 'Die Raumstation ISS', acc: 'die Raumstation', body: 'erde', unit: 't', masses: [420, 450], heights: [400, 410, 420] },
  { id: 'hubble', who: 'Das Weltraumteleskop Hubble', acc: 'das Teleskop', body: 'erde', unit: 't', masses: [11, 11.1], heights: [530, 540] },
  { id: 'gps', who: 'Ein Navigationssatellit', acc: 'den Satelliten', body: 'erde', unit: 'kg', masses: [1630, 2030, 2200], heights: [20200] },
  { id: 'wetter', who: 'Ein Wettersatellit auf der geostationären Bahn', acc: 'den Satelliten', body: 'erde', unit: 'kg', masses: [2000, 3200, 6000], heights: [35800] },
  { id: 'erdbeobachtung', who: 'Ein Erdbeobachtungssatellit', acc: 'den Satelliten', body: 'erde', unit: 'kg', masses: [800, 1100, 1500], heights: [500, 600, 700, 800] },
  { id: 'mondsonde', who: 'Eine Mondsonde', acc: 'die Sonde', body: 'mond', unit: 'kg', masses: [1000, 1900], heights: [50, 100, 200] },
  { id: 'marssonde', who: 'Ein Marssatellit', acc: 'den Satelliten', body: 'mars', unit: 'kg', masses: [1000, 2200], heights: [250, 300, 400] },
  { id: 'venussonde', who: 'Eine Venussonde', acc: 'die Sonde', body: 'venus', unit: 'kg', masses: [1200, 1500], heights: [250, 400] },
  { id: 'tiangong', who: 'Die Raumstation Tiangong', acc: 'die Raumstation', body: 'erde', unit: 't', masses: [100, 110], heights: [380, 390] },
  { id: 'galileo', who: 'Ein Satellit des Navigationssystems Galileo', acc: 'den Satelliten', body: 'erde', unit: 'kg', masses: [700, 730], heights: [23200] },
  { id: 'kleinsatellit', who: 'Ein Kleinsatellit für Internet', acc: 'den Satelliten', body: 'erde', unit: 'kg', masses: [260, 300], heights: [550] },
  { id: 'mondfaehre', who: 'Eine Mondlandefähre kurz vor dem Abstieg', acc: 'die Fähre', body: 'mond', unit: 't', masses: [15], heights: [15, 20] },
  { id: 'merkursonde', who: 'Eine Merkursonde', acc: 'die Sonde', body: 'merkur', unit: 'kg', masses: [500, 1100], heights: [400, 1000] },
  { id: 'titansonde', who: 'Eine Titansonde', acc: 'die Sonde', body: 'titan', unit: 'kg', masses: [2500], heights: [1000, 1500] },
  { id: 'europasonde', who: 'Eine Europasonde', acc: 'die Sonde', body: 'europa', unit: 'kg', masses: [3000], heights: [100, 400] },
]

// Bild: Himmelskörper links, der kleine Körper im Abstand r; Maßlinien R und h, darunter r
function orbitFigure(body: Celestial, small: string, R: number, h: number, arrows: 'both' | 'small', about: string): { figure: ForceFigure; scaled: boolean } {
  const { distance, scaled } = orbitDistance(R, R + h)
  return {
    figure: pairFigure(
      {
        big: { r: PLANET, tex: T`\text{${body.name}}` },
        small: { r: 8, tex: small },
        distance,
        arrows,
        rows: [
          [
            { from: 0, to: PLANET / distance, tex: 'R' },
            { from: PLANET / distance, to: 1, tex: 'h' },
          ],
          [{ from: 0, to: 1, tex: 'r' }],
        ],
      },
      about,
    ),
    scaled,
  }
}

// Vertiefung: Satellit in der Höhe h, r = R + h
function satelliteTask(rng: Rng, ref: TaskRef, focus: string | undefined): PhysCalc | null {
  const sat = rng.pick(SATELLITES)
  const body = celestial(sat.body)
  const raw = rng.pick(sat.masses)
  const m = raw * MASS_FACTOR[sat.unit]
  const h = rng.pick(sat.heights)
  const M = sciValue(body.M)
  const rKm = body.R + h
  const F = lawOf(m, M, rKm * 1000)
  const note = `${sat.who} ($m = ${givenLatex(raw, sat.unit)}$) kreist $h = ${kmLatex(h)}$ über der Oberfläche ${body.gen}. ${cap(body.the)} hat die Masse $M = ${sciLatex(body.M)}\\,\\mathrm{kg}$ und den Radius $R = ${kmLatex(body.R)}$; ${G_GIVEN}. Mit welcher Kraft zieht ${body.the} ${sat.acc} an?`
  const { figure, scaled } = orbitFigure(body, T`m`, body.R, h, 'both', `${sat.who} über ${body.dat}`)
  const steps: GuidedStep[] = []
  const s1 = valueStep(rng, {
    id: 'abstand',
    title: 'Abstand der Mittelpunkte',
    question: T`Welcher Abstand $r$ gehört ins Gravitationsgesetz?`,
    sym: 'r',
    si: rKm * 1000,
    unit: 'km',
    wrongs: [
      { rule: 'phys-grav-hoehe-statt-abstand', value: h * 1000 },
      { rule: 'phys-grav-hoehe-vergessen', value: body.R * 1000 },
      { rule: 'phys-grav-durchmesser', value: (2 * body.R + h) * 1000 },
    ],
    hint: T`$r$ reicht vom Mittelpunkt ${body.gen} bis zum Satelliten: erst der Radius, dann die Höhe darüber.`,
    detailed: T`$r = R + h = ${kmLatex(body.R)} + ${kmLatex(h)} = ${kmLatex(rKm)}$.`,
    cards: [GRAVITATION_CARDS.abstand],
    focus,
    forces: figure,
  })
  steps.push(s1.step)
  const uF = forceUnit(F)
  steps.push(
    resultStep(rng, {
      id: 'kraft',
      title: 'Kraft',
      question: `Wie groß ist die Kraft, mit der ${body.the} ${sat.acc} anzieht?`,
      sym: 'F',
      si: F,
      unit: uF,
      wrongs: [
        ...s1.kept.map((w) => ({ rule: w.rule, value: lawOf(m, M, w.value) })),
        { rule: 'phys-vorsatz-nicht-umgerechnet', value: lawOf(m, M, rKm) },
        { rule: 'phys-grav-nicht-quadriert', value: (G_CONST * m * M) / (rKm * 1000) },
        ...(sat.unit === 't' ? [{ rule: 'phys-kb-masse-nicht-kg', value: lawOf(raw, M, rKm * 1000) }] : []),
      ],
      hint: T`${HINT_LAW} Den Abstand in Metern einsetzen, die Masse in Kilogramm.`,
      detailed: T`$F = G\,\frac{m\,M}{r^2} = 6{,}67 \cdot 10^{-11} \cdot \frac{${valueLatex(m)} \cdot ${sciLatex(body.M)}}{(${valueLatex(rKm * 1000)})^2}\,\mathrm{N} = ${qtyLatex(F / UNIT_FACTOR[uF], uF)}$.`,
      cards: [GRAVITATION_CARDS.gesetz, GRAVITATION_CARDS.abstand],
      focus,
    }),
  )
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && GESETZ_LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Abstand der Mittelpunkte',
      note,
      steps,
      cards: [GRAVITATION_CARDS.abstand],
      answerLabel: 'F',
      resultLatex: T`F = ${qtyLatex(F / UNIT_FACTOR[uF], uF)}`,
      resultForces: figure,
      resultNote: `$r = R + h$ reicht vom Mittelpunkt bis zum Satelliten. ${scaled ? 'Die Abstände im Bild sind maßstäblich.' : NOT_TO_SCALE}`,
    },
    form: 'grav:2:hoehe',
    substance: `${sat.id}`,
  }
}

// Orte über einem Himmelskörper für das Klausurniveau: Höhen (km); h = R gibt genau ein Viertel
const ORBITS: readonly { readonly body: string; readonly heights: readonly number[] }[] = [
  { body: 'erde', heights: [400, 600, 1000, 2000, 6371, 20200] },
  { body: 'mond', heights: [100, 500, 1737] },
  { body: 'mars', heights: [300, 1000, 3390] },
]

// Klausurniveau: Gewichtskraft in der Höhe h über das Verhältnis der Abstände
function hoeheGewichtTask(rng: Rng, ref: TaskRef, focus: string | undefined): PhysCalc | null {
  const orbit = rng.pick(ORBITS)
  const body = celestial(orbit.body)
  const h = rng.pick(orbit.heights)
  const thing = rng.pick(SPACE_THINGS)
  const raw = rng.pick(thing.masses)
  const F0 = three(raw * MASS_FACTOR[thing.unit] * body.g)
  const R = body.R
  const k = (R / (R + h)) ** 2
  const Fh = F0 * k
  const u0 = forceUnit(F0)
  const note = `${thing.who} hat ${body.on} am Boden die Gewichtskraft $F_\\mathrm{G,0} = ${qtyLatex(F0 / UNIT_FACTOR[u0], u0)}$. Wie groß ist die Gewichtskraft ${thing.gen} an Bord eines Raumschiffs, das $h = ${kmLatex(h)}$ über der Oberfläche kreist? Der Radius ${body.gen} ist $R = ${kmLatex(R)}$.`
  // Frage zuletzt: den Satz mit dem Radius vor die Frage stellen
  const ordered = note.replace(/ Wie groß ist (.*?)\? (Der Radius .*)$/, ' $2 Wie groß ist $1?')
  const steps: GuidedStep[] = []
  const alts: Formula[] = [
    { rule: 'phys-grav-hoehe-statt-abstand', tex: T`F_\mathrm{G,h} = F_\mathrm{G,0} \left(\frac{R}{h}\right)^2`, value: (R / h) ** 2 },
    { rule: 'phys-grav-nicht-quadriert', tex: T`F_\mathrm{G,h} = F_\mathrm{G,0}\,\frac{R}{R + h}`, value: R / (R + h) },
    { rule: 'phys-grav-verhaeltnis-kehrwert', tex: T`F_\mathrm{G,h} = F_\mathrm{G,0} \left(\frac{R + h}{R}\right)^2`, value: ((R + h) / R) ** 2 },
  ]
  steps.push({
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Die Gewichtskraft ist die Gravitationskraft ${body.gen}, $F_\mathrm{G} = G\,\frac{m\,M}{r^2}$; nur $r$ ändert sich. Wie hängt $F_\mathrm{G,h}$ in der Höhe mit $F_\mathrm{G,0}$ am Boden zusammen?`,
    choices: formulaChoices(rng, { tex: T`F_\mathrm{G,h} = F_\mathrm{G,0} \left(\frac{R}{R + h}\right)^2`, value: k }, alts, focus),
    hint: T`Am Boden ist $r = R$, in der Höhe $r = R + h$ (Abstand vom Mittelpunkt). Teile die beiden Gravitationskräfte durcheinander: $G$, $m$ und $M$ kürzen sich.`,
    explanation: { detailed: T`$\frac{F_\mathrm{G,h}}{F_\mathrm{G,0}} = \frac{G\,m\,M/(R + h)^2}{G\,m\,M/R^2} = \left(\frac{R}{R + h}\right)^2$: Die Kraft fällt mit dem Quadrat des Abstands vom Mittelpunkt.`, short: T`$F_\mathrm{G,h} = F_\mathrm{G,0} \left(\frac{R}{R + h}\right)^2$` },
    established: T`F_\mathrm{G,h} = F_\mathrm{G,0} \left(\frac{R}{R + h}\right)^2`,
    cards: [GRAVITATION_CARDS.abstand],
  })
  const s2 = valueStep(rng, {
    id: 'faktor',
    title: 'Faktor',
    question: T`Welcher Anteil $k = \frac{F_\mathrm{G,h}}{F_\mathrm{G,0}}$ der Gewichtskraft am Boden bleibt in der Höhe?`,
    sym: 'k',
    si: k,
    unit: '',
    wrongs: alts.map((a) => ({ rule: a.rule!, value: a.value })),
    hint: T`$k = \left(\frac{R}{R + h}\right)^2$ mit $R$ und $h$ in derselben Einheit.`,
    detailed: T`$k = \left(\frac{${kmLatex(R)}}{${kmLatex(R + h)}}\right)^2 = ${valueLatex(k)}$.`,
    cards: [GRAVITATION_CARDS.abstand],
    focus,
  })
  steps.push(s2.step)
  const uh = forceUnit(Fh)
  steps.push(
    resultStep(rng, {
      id: 'gewicht',
      title: 'Gewichtskraft in der Höhe',
      question: `Wie groß ist die Gewichtskraft ${thing.gen} an Bord?`,
      sym: T`F_\mathrm{G,h}`,
      si: Fh,
      unit: uh,
      wrongs: [{ rule: 'phys-grav-gewicht-gleich', value: F0 }, ...s2.kept.map((w) => ({ rule: w.rule, value: F0 * w.value }))],
      hint: T`$F_\mathrm{G,h} = k \cdot F_\mathrm{G,0}$.`,
      detailed: T`$F_\mathrm{G,h} = ${valueLatex(k)} \cdot ${qtyLatex(F0 / UNIT_FACTOR[u0], u0)} = ${qtyLatex(Fh / UNIT_FACTOR[uh], uh)}$. Dass man an Bord schwebt, liegt nicht an fehlender Gewichtskraft: Raumschiff und Insassen fallen gemeinsam um ${body.the === 'die Erde' ? 'die Erde' : body.the.replace(/^der /, 'den ')} herum.`,
      cards: [GRAVITATION_CARDS.abstand],
      focus,
    }),
  )
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && GESETZ_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  const { figure, scaled } = orbitFigure(body, T`m`, R, h, 'small', `Raumschiff in der Höhe h über ${body.dat}`)
  return {
    task: {
      ref,
      instruction: 'Gewichtskraft in der Höhe',
      note: ordered,
      steps,
      cards: [GRAVITATION_CARDS.abstand],
      answerLabel: T`F_\mathrm{G,h}`,
      resultLatex: T`F_\mathrm{G,h} = ${qtyLatex(Fh / UNIT_FACTOR[uh], uh)}`,
      resultForces: figure,
      resultNote: `Die Gewichtskraft zeigt zum Mittelpunkt und fällt mit dem Quadrat des Abstands $r = R + h$ vom Mittelpunkt. ${scaled ? 'Die Abstände im Bild sind maßstäblich.' : NOT_TO_SCALE}`,
    },
    form: 'grav:3:hoehe-gewicht',
    substance: `${thing.id}@${body.id}-${h}`,
  }
}

const FRACTIONS: readonly { readonly k: number; readonly words: string; readonly noun: string }[] = [
  { k: 2, words: 'halb so groß', noun: 'Die Hälfte' },
  { k: 3, words: 'ein Drittel so groß', noun: 'Ein Drittel' },
  { k: 4, words: 'ein Viertel so groß', noun: 'Ein Viertel' },
  { k: 9, words: 'ein Neuntel so groß', noun: 'Ein Neuntel' },
  { k: 16, words: 'ein Sechzehntel so groß', noun: 'Ein Sechzehntel' },
  { k: 25, words: 'ein Fünfundzwanzigstel so groß', noun: 'Ein Fünfundzwanzigstel' },
]
const FRACTION_BODIES = ['erde', 'mond', 'mars', 'venus', 'merkur'].map(celestial)

// Klausurniveau: In welcher Höhe ist die Gewichtskraft nur noch ein k-tel?
function bruchteilTask(rng: Rng, ref: TaskRef, focus: string | undefined): PhysCalc | null {
  const body = rng.pick(FRACTION_BODIES)
  const { k, words, noun } = rng.pick(FRACTIONS)
  const thing = rng.pick(SPACE_THINGS)
  const R = body.R
  const root = Math.sqrt(k)
  const h = R * (root - 1)
  const note = `${thing.who} hat an der Oberfläche ${body.gen} die Gewichtskraft $F_\\mathrm{G,0}$; der Radius ${body.gen} ist $R = ${kmLatex(R)}$. In welcher Höhe $h$ über der Oberfläche ist die Gewichtskraft ${thing.gen} nur noch ${words} wie am Boden?`
  const steps: GuidedStep[] = []
  const s1 = valueStep(rng, {
    id: 'verhaeltnis',
    title: 'Verhältnis der Abstände',
    question: T`Die Gewichtskraft fällt mit $\frac{1}{r^2}$. Um welchen Faktor muss der Abstand $r$ vom Mittelpunkt größer sein als $R$?`,
    sym: T`\frac{r}{R}`,
    si: root,
    unit: '',
    wrongs: [
      { rule: 'phys-grav-wurzel-vergessen', value: k },
      { rule: 'phys-grav-verhaeltnis-kehrwert', value: 1 / root },
    ],
    hint: T`Aus $\frac{F_\mathrm{G,h}}{F_\mathrm{G,0}} = \left(\frac{R}{r}\right)^2 = \frac{1}{${k}}$ folgt $\frac{r}{R}$ als Wurzel.`,
    detailed: T`$\left(\frac{R}{r}\right)^2 = \frac{1}{${k}}$, also $\frac{r}{R} = \sqrt{${k}} = ${givenNumber(root, 3)}$.`,
    decimals: 3,
    cards: [GRAVITATION_CARDS.abstand],
    focus,
  })
  steps.push(s1.step)
  const carried: Wrong[] = s1.kept.map((w) => ({ rule: w.rule, value: R * (w.value - 1) * 1000 }))
  steps.push(
    resultStep(rng, {
      id: 'hoehe',
      title: 'Höhe',
      question: 'Wie hoch über der Oberfläche ist das?',
      sym: 'h',
      si: h * 1000,
      unit: 'km',
      wrongs: [{ rule: 'phys-grav-abstand-statt-hoehe', value: R * root * 1000 }, ...carried],
      hint: T`$r = R + h$ ist der Abstand vom Mittelpunkt. Die Höhe über der Oberfläche ist also $h = r - R$.`,
      detailed: T`$h = r - R = R\,(\sqrt{${k}} - 1) = ${kmLatex(R)} \cdot (${givenNumber(root, 3)} - 1) = ${qtyLatex(h, 'km')}$.`,
      cards: [GRAVITATION_CARDS.abstand],
      focus,
    }),
  )
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && GESETZ_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  const { figure, scaled } = orbitFigure(body, T`m`, R, h, 'small', `Körper in der Höhe h über ${body.dat}`)
  return {
    task: {
      ref,
      instruction: 'Höhe aus dem Verhältnis der Kräfte',
      note,
      steps,
      cards: [GRAVITATION_CARDS.abstand],
      answerLabel: 'h',
      resultLatex: T`h = ${qtyLatex(h, 'km')}`,
      resultForces: figure,
      resultNote: `${noun} der Gewichtskraft heißt: Der Abstand vom Mittelpunkt wächst um den Faktor $\\sqrt{${k}}$, nicht die Höhe um den Faktor ${k}. ${scaled ? 'Die Abstände im Bild sind maßstäblich.' : NOT_TO_SCALE}`,
    },
    form: `grav:3:bruchteil:${k}`,
    substance: `${thing.id}@${body.id}`,
  }
}

function gesetzTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const lv = (level >= 3 ? 3 : level) as 1 | 2 | 3
  const own = focus !== undefined && GESETZ_LEVEL_RULES[lv].includes(focus)
  const variants = GESETZ_VARIANTS[lv].filter((v) => !own || GESETZ_VARIANT_RULES[v].includes(focus))
  const variant = variants.find((v) => v === sub) ?? rng.pick(variants)
  return retry(() => {
    if (variant === 'kraft' || variant === 'beide') return lawBasic(rng, ref, focus, variant)
    if (variant === 'oberflaeche') return oberflaecheTask(rng, ref, focus)
    if (variant === 'hoehe') return satelliteTask(rng, ref, focus)
    if (variant === 'hoehe-gewicht') return hoeheGewichtTask(rng, ref, focus)
    return bruchteilTask(rng, ref, focus)
  })
}

// ---------------------------------------------------------------- Rechenarten

const unique = (lists: readonly (readonly string[])[]) => [...new Set(lists.flat())]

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
    errors: unique([GESETZ_LEVEL_RULES[1], GESETZ_LEVEL_RULES[2], GESETZ_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => gesetzTask(level, rng, ref, focus),
    example: (level, rng, sub) => gesetzTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
