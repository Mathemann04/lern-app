import type { Choice, GuidedStep } from '../../guided/types.ts'
import { tolerantWrongs } from '../../quiz/calc.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import {
  type Bearing,
  type ChainSpec,
  type Compass,
  type Diagonal,
  type Heading,
  type Vec,
  COMPASS_ADJ,
  COMPASS_ANGLE,
  COMPASS_NAME,
  OPPOSITE,
  add,
  angleLatex,
  arcDrawing,
  degreeLatex,
  bearingAngle,
  bearingKey,
  bearingOf,
  bearingTex,
  chainDrawing,
  columnLatex,
  componentLatex,
  componentNames,
  givenLatex,
  headingAngle,
  headingText,
  lengthLatex,
  lineDrawing,
  neg,
  norm,
  shownLength,
  sub,
  sum,
  swappedAngle,
  toRat,
  vecOf,
} from '../displacement.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { type PhysCalc, type PhysGenerator, type WrongValue, physChoices } from './shared.ts'

// Baustein „Skalare und Vektoren“ (M10 Schritt 1b-3, docs/PHYSIK.md „Verschiebungen nacheinander (Himmelsrichtungen)“ und
// „Skalar oder Vektor?“), zwei Rechenarten:
// - „verschiebung“: Teilstrecken nach Himmelsrichtungen hintereinander. Grundlagen: zwei oder drei Teilstrecken entlang der
//   Achsen, Komponenten und Betrag. Vertiefung: drei oder vier Teilstrecken mit Richtung, der Rückweg zum Start oder die
//   fehlende Teilstrecke zu einem Ziel. Klausurniveau: dazu schräge Teilstrecken („in Richtung 30° östlich von Norden“),
//   Nebenrichtungen, eine Angabe in Metern, ein Ziel mit Entfernung und Richtung.
// - „weg-verschiebung“: Weg (Skalar, jede Teilstrecke voll) gegen Verschiebung (Vektor vom Start zum Ende). Grundlagen hin
//   und zurück auf einer Linie, Vertiefung dazu Wege um Ecken, Klausurniveau ein Stück einer Kreisbahn (Bogen und Sehne).
// Bild „Pfeilkette“ (displacement.ts) in jedem Schritt; was die Antwort verriete, erscheint erst danach. Typische Fehler aus
// PHYSIK.md: Beträge einfach addiert, Winkel gegen die falsche Achse, Rückweg ohne Minus; dazu Quadrant übersehen, Achsen
// vertauscht, sin und cos vertauscht, Weg und Verschiebung verwechselt.

const T = String.raw
const PART = 'verschiebungen'

export const VERSCHIEBUNGEN_CARDS = {
  vektor: 'phys-skalar-vektor',
  komponenten: 'phys-verschiebungen',
  richtung: 'phys-vektor-richtung',
  weg: 'phys-weg-verschiebung',
} as const

// ---------------------------------------------------------------- Situationen

export type Trip = {
  readonly id: string
  // „Eine Wanderin“ (Satzanfang) und „die Wanderin“ (in Fragen)
  readonly who: string
  readonly the: string
  readonly verb: string
  readonly unit: 'km' | 'm' | 'cm'
  // Länge einer Teilstrecke in Zehnteln der Einheit (von, bis)
  readonly range: readonly [number, number]
  // Bezugspunkt: „vom Hafen“
  readonly from: string
  // nur Himmelsrichtungen (Straßen im Raster, Spielbrett, Kran)
  readonly axisOnly?: true
}

export const TRIPS: readonly Trip[] = [
  { id: 'wanderin', who: 'Eine Wanderin', the: 'die Wanderin', verb: 'geht', unit: 'km', range: [10, 75], from: 'vom Startpunkt' },
  { id: 'segelboot', who: 'Ein Segelboot', the: 'das Segelboot', verb: 'fährt', unit: 'km', range: [15, 90], from: 'vom Hafen' },
  { id: 'drohne', who: 'Eine Paketdrohne', the: 'die Drohne', verb: 'fliegt', unit: 'km', range: [5, 60], from: 'vom Lager' },
  { id: 'kurier', who: 'Ein Fahrradkurier', the: 'der Kurier', verb: 'fährt', unit: 'km', range: [5, 40], from: 'von der Zentrale', axisOnly: true },
  { id: 'schatzsuche', who: 'Ein Kind auf Schatzsuche', the: 'das Kind', verb: 'geht', unit: 'm', range: [15, 120], from: 'vom Startpfahl' },
  { id: 'orientierungslauf', who: 'Ein Läufer beim Orientierungslauf', the: 'der Läufer', verb: 'läuft', unit: 'km', range: [3, 25], from: 'vom Start' },
  { id: 'lagerroboter', who: 'Ein Roboter in einer Lagerhalle', the: 'der Roboter', verb: 'fährt', unit: 'm', range: [20, 120], from: 'von seiner Ladestation', axisOnly: true },
  { id: 'ameise', who: 'Eine Ameise auf einem Tisch', the: 'die Ameise', verb: 'krabbelt', unit: 'cm', range: [20, 120], from: 'von ihrem Startpunkt' },
  { id: 'frachtschiff', who: 'Ein Frachtschiff', the: 'das Schiff', verb: 'fährt', unit: 'km', range: [20, 120], from: 'vom Hafen' },
  { id: 'kajak', who: 'Eine Kajakfahrerin', the: 'die Kajakfahrerin', verb: 'paddelt', unit: 'km', range: [5, 40], from: 'vom Steg' },
  { id: 'hund', who: 'Ein Hund auf einer Wiese', the: 'der Hund', verb: 'läuft', unit: 'm', range: [20, 120], from: 'vom Startpunkt' },
  { id: 'maehroboter', who: 'Ein Mähroboter', the: 'der Mähroboter', verb: 'fährt', unit: 'm', range: [10, 90], from: 'von seiner Station' },
  { id: 'taxi', who: 'Ein Taxi in einer Stadt mit rechtwinkligen Straßen', the: 'das Taxi', verb: 'fährt', unit: 'km', range: [3, 40], from: 'vom Taxistand', axisOnly: true },
  { id: 'eislaeuferin', who: 'Eine Eisläuferin auf einem zugefrorenen See', the: 'die Eisläuferin', verb: 'gleitet', unit: 'm', range: [20, 120], from: 'vom Startpunkt' },
  { id: 'pfadfinder', who: 'Eine Pfadfindergruppe', the: 'die Gruppe', verb: 'wandert', unit: 'km', range: [10, 60], from: 'vom Zeltplatz' },
  { id: 'ballon', who: 'Ein Heißluftballon', the: 'der Ballon', verb: 'treibt', unit: 'km', range: [10, 80], from: 'vom Startplatz' },
  { id: 'lieferwagen', who: 'Ein Lieferwagen', the: 'der Lieferwagen', verb: 'fährt', unit: 'km', range: [10, 90], from: 'vom Depot' },
  { id: 'joggerin', who: 'Eine Joggerin', the: 'die Joggerin', verb: 'läuft', unit: 'km', range: [5, 50], from: 'von ihrer Haustür' },
  { id: 'modellboot', who: 'Ein ferngesteuertes Modellboot', the: 'das Modellboot', verb: 'fährt', unit: 'm', range: [20, 120], from: 'vom Steg' },
  { id: 'spielfigur', who: 'Eine Spielfigur', the: 'die Spielfigur', verb: 'rückt', unit: 'cm', range: [20, 100], from: 'vom Startfeld', axisOnly: true },
  { id: 'laufkatze', who: 'Die Laufkatze eines Hallenkrans', the: 'die Laufkatze', verb: 'fährt', unit: 'm', range: [10, 100], from: 'von ihrer Parkposition', axisOnly: true },
  { id: 'sportflugzeug', who: 'Ein Sportflugzeug', the: 'das Flugzeug', verb: 'fliegt', unit: 'km', range: [50, 250], from: 'vom Flugplatz' },
]

const unitTex = (u: string) => T`\mathrm{${u}}`
const lengthWithUnit = (x: number, u: string) => T`${lengthLatex(x)}\,${unitTex(u)}`

// ---------------------------------------------------------------- Teilstrecken

type Leg = {
  // Länge in der Einheit der Aufgabe
  readonly len: number
  readonly heading: Heading
  // Angabe in Metern bei einer Aufgabe in Kilometern (Klausurniveau)
  readonly meters?: number
}

const legVec = (leg: Leg): Vec => vecOf(leg.len, headingAngle(leg.heading))
const legVecSwapped = (leg: Leg): Vec => vecOf(leg.len, swappedAngle(leg.heading))
// Betrag jeder Komponente (Westen und Süden ohne Minus)
const absVec = (v: Vec): Vec => [Math.abs(v[0]), Math.abs(v[1])]
const perpOf = (c: Compass): readonly Compass[] => (c === 'O' || c === 'W' ? ['N', 'S'] : ['O', 'W'])
const axis = (to: Compass): Heading => ({ kind: 'axis', to })

function legLatex(leg: Leg, trip: Trip): string {
  const value = leg.meters !== undefined ? T`${leg.meters}\,\mathrm{m}` : T`${givenLatex(leg.len)}\,${unitTex(trip.unit)}`
  return `$${value}$ ${headingText(leg.heading)}`
}

// „zuerst A und dann B“, „zuerst A, dann B und zuletzt C“, „zuerst A, dann B, danach C und zuletzt D“
function sequence(parts: readonly string[]): string {
  if (parts.length === 1) return `zuerst ${parts[0]}`
  if (parts.length === 2) return `zuerst ${parts[0]} und dann ${parts[1]}`
  if (parts.length === 3) return `zuerst ${parts[0]}, dann ${parts[1]} und zuletzt ${parts[2]}`
  return `zuerst ${parts[0]}, dann ${parts[1]}, danach ${parts[2]} und zuletzt ${parts[3]}`
}

const tripText = (trip: Trip, legs: readonly Leg[]) => `${trip.who} ${trip.verb} ${sequence(legs.map((l) => legLatex(l, trip)))}.`

const draw = (rng: Rng, trip: Trip) => rng.int(trip.range[0], trip.range[1]) / 10

// Summe aus Komponenten als Rechnung: „3{,}0 - 1{,}0 + 2{,}5“; leer bleibt „0“
function sumLatex(values: readonly number[]): string {
  const terms = values.filter((x) => Math.abs(x) > 1e-9)
  if (terms.length === 0) return '0'
  return terms.map((x, i) => (i === 0 ? componentLatex(x) : x < 0 ? `- ${componentLatex(-x)}` : `+ ${componentLatex(x)}`)).join(' ')
}

// Unterschied zweier Vektoren deutlich genug für die Auswahl (mindestens 6 % des größeren Betrags in einer Komponente)
function apartVec(a: Vec, b: Vec): boolean {
  const scale = Math.max(norm(a), norm(b), 1e-9)
  return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) >= 0.06 * scale
}

// Richtung gut ablesbar: Winkel 8° bis 82° und nicht fast 45° (sonst fiele „falsche Achse“ mit der Lösung zusammen)
function goodBearing(v: Vec): boolean {
  const b = bearingOf(v)
  return !!b && b.alpha >= 8 && b.alpha <= 82 && Math.abs(b.alpha - 45) >= 4
}

// Komponenten beide deutlich von 0 verschieden
const bothComponents = (v: Vec, scale: number) => Math.abs(v[0]) >= 0.12 * scale && Math.abs(v[1]) >= 0.12 * scale

// ---------------------------------------------------------------- Schritte

type VectorWrong = { readonly rule: string; readonly v: Vec }

function vectorChoices(rng: Rng, name: string, correct: Vec, wrong: readonly VectorWrong[], u: string, focus: string | undefined): Choice[] {
  const kept: VectorWrong[] = []
  for (const w of wrong) if (apartVec(w.v, correct) && kept.every((k) => apartVec(w.v, k.v))) kept.push(w)
  const content = (v: Vec) => `$${columnLatex(name, v, unitTex(u))}$`
  const right = content(correct)
  return physChoices(rng, { key: right, content: right }, kept.map((w) => ({ rule: w.rule, key: content(w.v), content: content(w.v) })), focus)
}

type BearingWrong = { readonly rule: string; readonly b: Bearing | null }

function bearingChoices(rng: Rng, correct: Bearing, wrong: readonly BearingWrong[], focus: string | undefined): Choice[] {
  const kept: { rule: string; b: Bearing }[] = []
  const far = (a: Bearing, b: Bearing) => {
    const d = Math.abs(((bearingAngle(a) - bearingAngle(b) + 540) % 360) - 180)
    return d >= 3
  }
  for (const w of wrong) if (w.b && far(w.b, correct) && kept.every((k) => far(w.b!, k.b))) kept.push({ rule: w.rule, b: w.b })
  const choice = (b: Bearing) => ({ key: bearingKey(b), content: bearingTex(b) })
  return physChoices(rng, choice(correct), kept.map((w): WrongValue => ({ rule: w.rule, ...choice(w.b) })), focus)
}

// Richtung mit dem Quadranten übersehen: arctan(s_y / s_x) als Winkel gegen Osten genommen (nur bei s_x < 0 falsch)
export function quadrantSlip(v: Vec): Bearing | null {
  if (v[0] >= 0) return null
  const theta = (Math.atan(v[1] / v[0]) * 180) / Math.PI
  return { alpha: Math.abs(theta), ref: 'O', side: theta > 0 ? 'N' : 'S' }
}
// Winkel gegen die Nord-Süd-Linie als Winkel gegen die Ost-West-Linie genommen
export const axisSlip = (b: Bearing): Bearing => ({ ...b, alpha: 90 - b.alpha })

// Betrag: richtige Länge und falsche Werte (mit Toleranz, docs/CHEMIE.md §7)
function lengthChoices(rng: Rng, correct: number, wrong: readonly { rule: string; value: number }[], u: string, focus: string | undefined): { choices: Choice[]; wrongs: { rule: string; value: ReturnType<typeof toRat> }[] } {
  const latex = (r: ReturnType<typeof toRat>) => lengthWithUnit(Number(r.n) / Number(r.d), u)
  const usable = wrong.filter((w) => w.value > 1e-9 && Number.isFinite(w.value))
  const wrongs = usable.map((w) => ({ rule: w.rule, value: toRat(w.value) }))
  const values: WrongValue[] =
    correct < 1e-9
      ? wrongs.filter((w, i) => wrongs.findIndex((x) => latex(x.value) === latex(w.value)) === i).map((w) => ({ rule: w.rule, key: latex(w.value), content: `$${latex(w.value)}$`, value: w.value }))
      : tolerantWrongs(toRat(correct), wrongs, latex)
  const right = correct < 1e-9 ? T`0\,${unitTex(u)}` : lengthWithUnit(correct, u)
  return { choices: physChoices(rng, { key: right, content: `$${right}$` }, values, focus), wrongs }
}

// Einheiten zum Antippen im freien Modus: die Einheit der Aufgabe, eine weitere Länge und eine Geschwindigkeit
const FREE_UNITS: Readonly<Record<string, readonly string[]>> = { km: ['km', 'm', 'km/h'], m: ['m', 'km', 'm/s'], cm: ['cm', 'm', 'cm/s'] }

// ---------------------------------------------------------------- Rechenart „verschiebung“

type Variant = 'summe' | 'rueckweg' | 'fehlt'

type Plan = {
  readonly trip: Trip
  readonly level: Level
  readonly variant: Variant
  readonly legs: readonly Leg[]
  // fehlt: Ziel vom Start aus, als Komponenten oder mit Entfernung und Richtung
  readonly target?: { readonly v: Vec; readonly polar?: Leg }
}

const NAME_OF = (i: number) => T`\vec s_${i + 1}`

function pickTrip(rng: Rng, level: Level, sub?: string, meters = false): Trip {
  const pool = level === 3 ? TRIPS.filter((t) => !t.axisOnly && (!meters || (t.unit === 'km' && t.range[1] <= 90))) : TRIPS
  return pool.find((t) => t.id === sub) ?? rng.pick(pool)
}

// Teilstrecken entlang der Achsen: count Stück, nie zweimal hintereinander dieselbe Richtung, beide Achsen kommen vor
function axisLegs(rng: Rng, trip: Trip, count: number, needNegative: boolean): Leg[] | null {
  const dirs: Compass[] = []
  for (let i = 0; i < count; i++) {
    const options = (['O', 'N', 'W', 'S'] as const).filter((c) => c !== dirs[i - 1])
    dirs.push(i === 1 ? rng.pick(perpOf(dirs[0])) : rng.pick(options))
  }
  if (!dirs.some((d) => d === 'O' || d === 'W') || !dirs.some((d) => d === 'N' || d === 'S')) return null
  if (needNegative && !dirs.some((d) => d === 'W' || d === 'S')) return null
  // zwei Teilstrecken in genau entgegengesetzter Richtung hintereinander sind ein Hin und Zurück: nicht hier
  if (dirs.some((d, i) => i > 0 && OPPOSITE[d] === dirs[i - 1])) return null
  return dirs.map((d) => ({ len: draw(rng, trip), heading: axis(d) }))
}

// schräge Teilstrecke: Winkel gegen eine Himmelsrichtung, zu einer senkrechten hin gedreht
function angledLeg(rng: Rng, trip: Trip): Leg {
  const from = rng.pick(['O', 'N', 'W', 'S'] as const)
  const toward = rng.pick(perpOf(from))
  const deg = rng.pick([20, 25, 30, 35, 40, 50, 55, 60, 65, 70])
  return { len: draw(rng, trip), heading: { kind: 'angle', deg, from, toward } }
}

const diagonalLeg = (rng: Rng, trip: Trip): Leg => ({ len: draw(rng, trip), heading: { kind: 'diagonal', to: rng.pick(['NO', 'NW', 'SW', 'SO'] as const satisfies readonly Diagonal[]) } })

// Klausurniveau: eine Teilstrecke entlang einer Achse in Metern (nur bei Aufgaben in Kilometern)
function inMeters(rng: Rng, trip: Trip, leg: Leg, always = false): Leg {
  if (trip.unit !== 'km' || trip.range[1] > 90 || leg.heading.kind !== 'axis' || !rng.chance(always ? 1 : 0.45)) return leg
  const meters = rng.int(3, 15) * 100
  return { ...leg, len: meters / 1000, meters }
}

function planLegs(rng: Rng, level: Level, variant: Variant, trip: Trip, meters = false): Plan | null {
  const scale = (trip.range[0] + trip.range[1]) / 20
  if (level === 1) {
    const count = rng.chance(0.6) ? 2 : 3
    let legs = axisLegs(rng, trip, 2, false)
    if (!legs) return null
    if (count === 3) {
      const d = rng.pick(['O', 'N', 'W', 'S'] as const)
      const last = legs[1].heading.kind === 'axis' ? legs[1].heading.to : 'O'
      if (d === last || d === OPPOSITE[last]) return null
      legs = [...legs, { len: draw(rng, trip), heading: axis(d) }]
    }
    const s = sum(legs.map(legVec))
    if (!bothComponents(s, scale)) return null
    return { trip, level, variant: 'summe', legs }
  }
  if (variant === 'fehlt') return planMissing(rng, level, trip, scale)
  let legs: Leg[] | null
  if (level === 2) legs = axisLegs(rng, trip, variant === 'summe' ? rng.pick([3, 4]) : rng.pick([2, 3]), true)
  else {
    const count = variant === 'summe' ? 3 : rng.pick([2, 3])
    const angled = angledLeg(rng, trip)
    const other = (): Leg => (rng.chance(meters ? 0 : 0.35) ? diagonalLeg(rng, trip) : inMeters(rng, trip, { len: draw(rng, trip), heading: axis(rng.pick(['O', 'N', 'W', 'S'] as const)) }, meters))
    const rest = Array.from({ length: count - 1 }, other)
    const at = rng.int(0, count - 1)
    legs = [...rest.slice(0, at), angled, ...rest.slice(at)]
    // gleiche Richtung zweimal hintereinander wäre eine Teilstrecke
    if (legs.some((l, i) => i > 0 && headingAngle(l.heading) === headingAngle(legs![i - 1].heading))) return null
  }
  if (!legs) return null
  const s = sum(legs.map(legVec))
  if (!bothComponents(s, scale) || !goodBearing(s)) return null
  return { trip, level, variant, legs }
}

// fehlende Teilstrecke: Ziel gegeben, eine oder zwei Teilstrecken bekannt
function planMissing(rng: Rng, level: Level, trip: Trip, scale: number): Plan | null {
  const known = level === 2 ? rng.pick([1, 1, 2]) : rng.pick([1, 2])
  const legs: Leg[] = []
  for (let i = 0; i < known; i++) {
    const prev = legs[i - 1]
    const leg = level === 3 && i === 0 && rng.chance(0.5) ? angledLeg(rng, trip) : { len: draw(rng, trip), heading: axis(rng.pick(['O', 'N', 'W', 'S'] as const)) }
    if (prev && Math.abs(((headingAngle(prev.heading) - headingAngle(leg.heading) + 360) % 180)) < 1e-9) return null
    legs.push(leg)
  }
  let target: { v: Vec; polar?: Leg }
  if (level === 3 && !legs.some((l) => l.heading.kind === 'angle')) {
    const polar = angledLeg(rng, trip)
    const far = { ...polar, len: Math.round((polar.len + draw(rng, trip) * 0.6) * 10) / 10 }
    target = { v: legVec(far), polar: far }
  } else {
    const tx = draw(rng, trip) * rng.pick([1, -1])
    const ty = draw(rng, trip) * rng.pick([1, -1])
    target = { v: [tx, ty] }
  }
  const missing = sub(target.v, sum(legs.map(legVec)))
  if (!bothComponents(missing, scale) || !bothComponents(target.v, scale)) return null
  if (level === 3 && !goodBearing(missing)) return null
  return { trip, level, variant: 'fehlt', legs, target }
}

function targetText(plan: Plan): string {
  const { trip, target } = plan
  if (!target) return ''
  if (target.polar) return T`Das Ziel liegt $${givenLatex(target.polar.len)}\,${unitTex(trip.unit)}$ ${trip.from} entfernt, ${headingText(target.polar.heading)}.`
  const [x, y] = target.v
  const ew = T`$${givenLatex(Math.abs(x))}\,${unitTex(trip.unit)}$ ${COMPASS_ADJ[x > 0 ? 'O' : 'W']}`
  const ns = T`$${givenLatex(Math.abs(y))}\,${unitTex(trip.unit)}$ ${COMPASS_ADJ[y > 0 ? 'N' : 'S']}`
  return `Das Ziel liegt ${ew} und ${ns} ${trip.from}.`
}

// Rechnung einer Komponente: je Teilstrecke ihr Anteil
function componentExplain(legs: readonly Leg[], k: 0 | 1, u: string): string {
  const values = legs.map((l) => legVec(l)[k])
  const total = T`${componentLatex(values.reduce((a, b) => a + b, 0))}\,${unitTex(u)}`
  // nur ein Summand: gleich das Ergebnis
  return values.filter((x) => Math.abs(x) > 1e-9).length <= 1 ? total : T`${sumLatex(values)} = ${total}`
}

// a − b mit Klammer nur um negative b: „7{,}6 - (-3{,}8)“, „1{,}5 - 0“
const minusLatex = (a: number, b: number) => T`${componentLatex(a)} - ${b < 0 ? `(${componentLatex(b)})` : componentLatex(b)}`

// Erklärung einer schrägen Teilstrecke: Kosinus an der Bezugsachse, Sinus an der anderen; Vorzeichen aus der Himmelsrichtung
function angledExplain(leg: Leg, name: string, u: string): string {
  if (leg.heading.kind !== 'angle') return ''
  const { deg, from, toward } = leg.heading
  const v = legVec(leg)
  const [cx, cy] = componentNames(name.replace(/^\\vec\s*/, ''))
  const len = T`${givenLatex(leg.len)}\,${unitTex(u)}`
  const alongX = from === 'O' || from === 'W'
  const cosName = alongX ? cx : cy
  const sinName = alongX ? cy : cx
  const cosVal = alongX ? v[0] : v[1]
  const sinVal = alongX ? v[1] : v[0]
  const sign = (x: number) => (x < 0 ? '-' : '')
  return T`Der Winkel liegt an der Richtung nach ${COMPASS_NAME[from]}. Darum gehört der Kosinus zur Komponente entlang dieser Linie: $${cosName} = ${sign(cosVal)}${len} \cdot \cos ${deg}^\circ = ${componentLatex(cosVal)}\,${unitTex(u)}$, der Sinus zur Komponente nach ${COMPASS_NAME[toward]}: $${sinName} = ${sign(sinVal)}${len} \cdot \sin ${deg}^\circ = ${componentLatex(sinVal)}\,${unitTex(u)}$.${cosVal < 0 || sinVal < 0 ? ' Nach Westen und nach Süden zählen die Komponenten negativ.' : ''}`
}

const SCHRAEG_RULES = ['phys-vek-sin-cos', 'phys-vek-vorzeichen', 'phys-vek-gleiche-funktion'] as const

function angledStep(plan: Plan, index: number, rng: Rng, focus: string | undefined, spec: ChainSpec): GuidedStep | null {
  const leg = plan.legs[index]
  const u = plan.trip.unit
  const name = NAME_OF(index)
  const v = legVec(leg)
  const swapped = legVecSwapped(leg)
  // dieselbe Winkelfunktion für beide Komponenten: der Kosinus auch an der anderen Achse (Vorzeichen bleiben)
  const h = leg.heading
  const alongX = h.kind === 'angle' && (h.from === 'O' || h.from === 'W')
  const cosAbs = Math.abs(alongX ? v[0] : v[1])
  const same: Vec = [Math.sign(v[0]) * cosAbs, Math.sign(v[1]) * cosAbs]
  const wrong: VectorWrong[] = [
    { rule: 'phys-vek-sin-cos', v: swapped },
    { rule: 'phys-vek-vorzeichen', v: absVec(v) },
    { rule: 'phys-vek-gleiche-funktion', v: same },
    { rule: 'phys-vek-sin-cos', v: absVec(swapped) },
  ]
  const choices = vectorChoices(rng, name, v, wrong, u, focus)
  if (choices.length < 3) return null
  return {
    id: 'schraeg',
    title: 'Schräge Teilstrecke',
    question: T`Welche Komponenten hat $${name}$ (${legLatex(leg, plan.trip)})?`,
    choices,
    hint: 'Zeichne die Richtung ein, von der aus der Winkel gemessen wird. Die Komponente entlang dieser Richtung ist Länge mal Kosinus, die andere Länge mal Sinus; das Vorzeichen sagt die Himmelsrichtung.',
    explanation: { detailed: angledExplain(leg, name, u), short: `$${columnLatex(name, v, unitTex(u))}$` },
    established: columnLatex(name, v, unitTex(u)),
    cards: [VERSCHIEBUNGEN_CARDS.komponenten],
    drawing: chainDrawing(spec, 'gegeben'),
  }
}

// falsche Gesamtverschiebungen aus typischen Fehlern (für Komponenten und als Folgefehler bei Richtung und Betrag)
function slipsOf(legs: readonly Leg[]): { vorzeichen: Vec; sinCos: Vec | null; meters: Vec | null } {
  const vorzeichen = sum(legs.map((l) => absVec(legVec(l))))
  const sinCos = legs.some((l) => l.heading.kind === 'angle') ? sum(legs.map(legVecSwapped)) : null
  // eine Angabe in Metern mit 1 km = 100 m umgerechnet
  const meters = legs.some((l) => l.meters !== undefined) ? sum(legs.map((l) => (l.meters !== undefined ? vecOf(l.meters / 100, headingAngle(l.heading)) : legVec(l)))) : null
  return { vorzeichen, sinCos, meters }
}

const KOMPONENTEN_RULES = ['phys-vek-vorzeichen', 'phys-vek-achsen-vertauscht', 'phys-vek-gegenrichtung', 'phys-vek-sin-cos', 'phys-vorsatz-falsch'] as const

function componentsStep(plan: Plan, rng: Rng, focus: string | undefined, spec: ChainSpec): GuidedStep | null {
  const { legs, trip } = plan
  const u = trip.unit
  const s = sum(legs.map(legVec))
  const slips = slipsOf(legs)
  const wrong: VectorWrong[] = [
    { rule: 'phys-vek-vorzeichen', v: slips.vorzeichen },
    { rule: 'phys-vek-achsen-vertauscht', v: [s[1], s[0]] },
    ...(slips.sinCos ? [{ rule: 'phys-vek-sin-cos', v: slips.sinCos }] : []),
    ...(slips.meters ? [{ rule: 'phys-vorsatz-falsch', v: slips.meters }] : []),
    { rule: 'phys-vek-gegenrichtung', v: neg(s) },
  ]
  const choices = vectorChoices(rng, T`\vec s`, s, wrong, u, focus)
  if (choices.length < 3) return null
  const meterNote = legs.some((l) => l.meters !== undefined) ? T` Die Angabe in Metern zuerst in Kilometer: $1\,\mathrm{km} = 1000\,\mathrm{m}$.` : ''
  return {
    id: 'komponenten',
    title: 'Komponenten',
    question: T`Welche Komponenten hat die Gesamtverschiebung $\vec s$ (Osten $+x$, Norden $+y$)?`,
    choices,
    hint: 'Schreibe jede Teilstrecke mit ihrem Anteil nach Osten (x) und nach Norden (y); nach Westen und nach Süden zählen sie negativ. Dann addiere je Achse.',
    explanation: {
      detailed: T`Je Achse addieren, Westen und Süden mit Minus:${meterNote} $s_x = ${componentExplain(legs, 0, u)}$ und $s_y = ${componentExplain(legs, 1, u)}$.`,
      short: `$${columnLatex(T`\vec s`, s, unitTex(u))}$`,
    },
    established: columnLatex(T`\vec s`, s, unitTex(u)),
    cards: [VERSCHIEBUNGEN_CARDS.komponenten],
    drawing: chainDrawing(spec, 'gegeben'),
    solvedDrawing: chainDrawing(spec, 'komponenten'),
  }
}

const RUECKWEG_RULES = ['phys-vek-rueckweg-ohne-minus', 'phys-vek-rueckweg-halb', 'phys-vek-vorzeichen', 'phys-vek-achsen-vertauscht', 'phys-vek-sin-cos', 'phys-vorsatz-falsch'] as const

function backStep(plan: Plan, rng: Rng, focus: string | undefined, spec: ChainSpec): GuidedStep | null {
  const { legs, trip } = plan
  const u = trip.unit
  const s = sum(legs.map(legVec))
  const r = neg(s)
  const slips = slipsOf(legs)
  const wrong: VectorWrong[] = [
    { rule: 'phys-vek-rueckweg-ohne-minus', v: s },
    { rule: 'phys-vek-rueckweg-halb', v: [r[0], s[1]] },
    { rule: 'phys-vek-rueckweg-halb', v: [s[0], r[1]] },
    { rule: 'phys-vek-vorzeichen', v: neg(slips.vorzeichen) },
    ...(slips.sinCos ? [{ rule: 'phys-vek-sin-cos', v: neg(slips.sinCos) }] : []),
    ...(slips.meters ? [{ rule: 'phys-vorsatz-falsch', v: neg(slips.meters) }] : []),
    { rule: 'phys-vek-achsen-vertauscht', v: [r[1], r[0]] },
  ]
  const choices = vectorChoices(rng, T`\vec r`, r, wrong, u, focus)
  if (choices.length < 3) return null
  return {
    id: 'rueckweg',
    title: 'Rückweg',
    question: T`Mit welcher Verschiebung $\vec r$ kommt ${plan.trip.the} vom Ende auf direktem Weg zurück zum Start?`,
    choices,
    hint: T`Erst die Gesamtverschiebung $\vec s$ vom Start zum Ende. Der Rückweg zeigt genau entgegengesetzt.`,
    explanation: {
      detailed: T`Gesamtverschiebung je Achse: $s_x = ${componentExplain(legs, 0, u)}$, $s_y = ${componentExplain(legs, 1, u)}$. Der Rückweg führt vom Ende zum Start, genau entgegengesetzt: $\vec r = -\vec s$, beide Komponenten wechseln ihr Vorzeichen.`,
      short: T`$\vec r = -\vec s$`,
    },
    established: columnLatex(T`\vec r`, r, unitTex(u)),
    cards: [VERSCHIEBUNGEN_CARDS.komponenten],
    drawing: chainDrawing(spec, 'gegeben'),
    solvedDrawing: chainDrawing(spec, 'komponenten'),
  }
}

const ANSATZ_RULES = ['phys-vek-differenz-addiert', 'phys-vek-differenz-vertauscht', 'phys-vek-betraege-abgezogen'] as const

function ansatzStep(plan: Plan, rng: Rng, focus: string | undefined, spec: ChainSpec): GuidedStep | null {
  const known = plan.legs.map((_, i) => NAME_OF(i))
  const missing = NAME_OF(plan.legs.length)
  const minus = known.map((k) => `- ${k}`).join(' ')
  const plus = known.map((k) => `+ ${k}`).join(' ')
  const abs = (x: string) => T`|${x}|`
  const right = T`$${missing} = \vec s ${minus}$`
  const wrong: WrongValue[] = [
    { rule: 'phys-vek-differenz-addiert', key: 'plus', content: T`$${missing} = \vec s ${plus}$` },
    { rule: 'phys-vek-differenz-vertauscht', key: 'vertauscht', content: T`$${missing} = ${known.join(' + ')} - \vec s$` },
    { rule: 'phys-vek-betraege-abgezogen', key: 'betraege', content: T`$${abs(missing)} = ${abs(T`\vec s`)} ${known.map((k) => `- ${abs(k)}`).join(' ')}$` },
  ]
  const choices = physChoices(rng, { key: 'richtig', content: right }, wrong, focus)
  const chain = [...known, missing].join(' + ')
  return {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Die Pfeile hintereinander führen vom Start zum Ziel. Wie hängt die fehlende Verschiebung $${missing}$ mit $\vec s$ (Start bis Ziel) zusammen?`,
    choices,
    hint: T`Schreibe die Pfeilkette als Gleichung: $${chain} = \vec s$. Dann stelle nach $${missing}$ um.`,
    explanation: {
      detailed: T`Hintereinander gesetzt führen die Pfeile vom Start zum Ziel: $${chain} = \vec s$. Auf beiden Seiten ${known.length === 1 ? `$${known[0]}$` : 'die bekannten Pfeile'} abziehen ergibt $${missing} = \vec s ${minus}$. Mit den Beträgen allein geht das nicht, weil die Pfeile in verschiedene Richtungen zeigen.`,
      short: right,
    },
    established: right.slice(1, -1),
    cards: [VERSCHIEBUNGEN_CARDS.komponenten],
    drawing: chainDrawing(spec, 'gegeben'),
  }
}

const FEHLT_RULES = ['phys-vek-differenz-addiert', 'phys-vek-differenz-vertauscht', 'phys-vek-achsen-vertauscht', 'phys-vek-sin-cos', 'phys-vek-vorzeichen'] as const

function missingStep(plan: Plan, rng: Rng, focus: string | undefined, spec: ChainSpec): GuidedStep | null {
  const { legs, trip, target } = plan
  const u = trip.unit
  const name = NAME_OF(legs.length)
  const known = sum(legs.map(legVec))
  const m = sub(target!.v, known)
  const slips = slipsOf(legs)
  const targetSwapped = target!.polar ? legVecSwapped(target!.polar) : null
  const wrong: VectorWrong[] = [
    { rule: 'phys-vek-differenz-addiert', v: add(target!.v, known) },
    { rule: 'phys-vek-differenz-vertauscht', v: neg(m) },
    { rule: 'phys-vek-achsen-vertauscht', v: [m[1], m[0]] },
    ...(slips.sinCos ? [{ rule: 'phys-vek-sin-cos', v: sub(target!.v, slips.sinCos) }] : []),
    ...(targetSwapped ? [{ rule: 'phys-vek-sin-cos', v: sub(targetSwapped, known) }] : []),
    { rule: 'phys-vek-vorzeichen', v: sub(target!.v, slips.vorzeichen) },
  ]
  const choices = vectorChoices(rng, name, m, wrong, u, focus)
  if (choices.length < 3) return null
  const [mx, my] = componentNames(name.replace(/^\\vec\s*/, ''))
  const targetLine = target!.polar
    ? `${angledExplain(target!.polar, T`\vec s`, u)} `
    : T`Das Ziel vom Start aus: $s_x = ${componentLatex(target!.v[0])}\,${unitTex(u)}$, $s_y = ${componentLatex(target!.v[1])}\,${unitTex(u)}$. `
  const knownLine = legs.map((l, i) => (l.heading.kind === 'angle' ? angledExplain(l, NAME_OF(i), u) : '')).filter(Boolean).join(' ')
  const sx = componentLatex(known[0])
  const sy = componentLatex(known[1])
  return {
    id: 'komponenten',
    title: 'Komponenten',
    question: T`Welche Komponenten hat die fehlende Verschiebung $${name}$ (Osten $+x$, Norden $+y$)?`,
    choices,
    hint: 'Schreibe das Ziel und die bekannten Teilstrecken in Komponenten. Dann ziehe je Achse ab: Ziel minus das, was schon gefahren ist.',
    explanation: {
      detailed: T`${targetLine}${knownLine ? `${knownLine} ` : ''}Die bekannten Teilstrecken zusammen: $(${sx};\ ${sy})\,${unitTex(u)}$. Je Achse abziehen: $${mx} = ${minusLatex(target!.v[0], known[0])} = ${componentLatex(m[0])}\,${unitTex(u)}$ und $${my} = ${minusLatex(target!.v[1], known[1])} = ${componentLatex(m[1])}\,${unitTex(u)}$.`,
      short: `$${columnLatex(name, m, unitTex(u))}$`,
    },
    established: columnLatex(name, m, unitTex(u)),
    cards: [VERSCHIEBUNGEN_CARDS.komponenten],
    drawing: chainDrawing(spec, 'gegeben'),
    solvedDrawing: chainDrawing(spec, 'komponenten'),
  }
}

const RICHTUNG_RULES = ['phys-vek-quadrant', 'phys-vek-winkel-achse', 'phys-vek-vorzeichen', 'phys-vek-gegenrichtung', 'phys-vek-rueckweg-ohne-minus', 'phys-vek-differenz-vertauscht', 'phys-vek-sin-cos'] as const

function directionStep(plan: Plan, v: Vec, name: string, rng: Rng, focus: string | undefined, spec: ChainSpec, carried: readonly BearingWrong[]): GuidedStep | null {
  const b = bearingOf(v)
  if (!b) return null
  const opposite: Bearing = { alpha: b.alpha, ref: b.ref === 'O' ? 'W' : 'O', side: b.side === 'N' ? 'S' : 'N' }
  const oppositeRule = plan.variant === 'rueckweg' ? 'phys-vek-rueckweg-ohne-minus' : plan.variant === 'fehlt' ? 'phys-vek-differenz-vertauscht' : 'phys-vek-gegenrichtung'
  const wrong: BearingWrong[] = [
    { rule: 'phys-vek-quadrant', b: quadrantSlip(v) },
    { rule: 'phys-vek-winkel-achse', b: axisSlip(b) },
    { rule: oppositeRule, b: opposite },
    ...carried,
  ]
  const choices = bearingChoices(rng, b, wrong, focus)
  if (choices.length < 3) return null
  const [cx, cy] = componentNames(name.replace(/^\\vec\s*/, ''))
  const xs = componentLatex(Math.abs(v[0]))
  const ys = componentLatex(Math.abs(v[1]))
  const phi = Math.round(bearingAngle(b) * 10) / 10
  return {
    id: 'richtung',
    title: 'Richtung',
    question: T`In welche Richtung zeigt $${name}$? Gib den Winkel gegen die Ost-West-Linie an.`,
    choices,
    hint: T`Der Winkel $\alpha$ gegen die Ost-West-Linie kommt aus $\tan\alpha = \frac{|${cy}|}{|${cx}|}$. Die Vorzeichen der Komponenten sagen, ob es nach Osten oder Westen und nach Norden oder Süden geht.`,
    explanation: {
      detailed: T`$\tan\alpha = \frac{|${cy}|}{|${cx}|} = \frac{${ys}}{${xs}}$, also $\alpha = ${angleLatex(b.alpha)}$. Weil $${cx} ${v[0] > 0 ? '> 0' : '< 0'}$ und $${cy} ${v[1] > 0 ? '> 0' : '< 0'}$ ist, zeigt $${name}$ nach ${COMPASS_NAME[b.side]} und nach ${COMPASS_NAME[b.ref]}: ${bearingTex(b)}. Gegen den Uhrzeigersinn von Osten aus gemessen sind das $\varphi = ${angleLatex(phi)}$; der Taschenrechner gibt mit $\arctan$ nur Winkel zwischen $-90^\circ$ und $90^\circ$, den Quadranten musst du selbst ablesen.`,
      short: bearingTex(b),
    },
    established: T`${name}\colon\ ${angleLatex(b.alpha)}\ \text{${COMPASS_ADJ[b.side]} von ${COMPASS_NAME[b.ref]}}`,
    cards: [VERSCHIEBUNGEN_CARDS.richtung],
    drawing: chainDrawing(spec, 'komponenten'),
    solvedDrawing: chainDrawing(spec, 'richtung'),
  }
}

const BETRAG_RULES = ['phys-vek-betraege-addiert', 'phys-vek-komponenten-addiert', 'phys-vek-wurzel-vergessen', 'phys-vek-pythagoras-minus', 'phys-vek-vorzeichen', 'phys-vek-sin-cos', 'phys-vek-betraege-abgezogen', 'phys-vek-differenz-addiert', 'phys-vorsatz-falsch'] as const

function lengthStep(plan: Plan, v: Vec, name: string, question: string, rng: Rng, focus: string | undefined, spec: ChainSpec, carried: readonly { rule: string; value: number }[], hasDirection: boolean): GuidedStep | null {
  const u = plan.trip.unit
  const len = norm(v)
  const [vx, vy] = v
  const total = plan.legs.reduce((a, l) => a + l.len, 0)
  const wrong = [
    ...(plan.variant === 'fehlt' ? [] : [{ rule: 'phys-vek-betraege-addiert', value: total }]),
    { rule: 'phys-vek-komponenten-addiert', value: Math.abs(vx) + Math.abs(vy) },
    { rule: 'phys-vek-wurzel-vergessen', value: vx * vx + vy * vy },
    ...carried,
    { rule: 'phys-vek-pythagoras-minus', value: Math.sqrt(Math.abs(vx * vx - vy * vy)) },
  ]
  const { choices, wrongs } = lengthChoices(rng, len, wrong, u, focus)
  if (choices.length < 3) return null
  const [cx, cy] = componentNames(name.replace(/^\\vec\s*/, ''))
  const right = lengthWithUnit(len, u)
  const walk = plan.variant === 'summe' && total > shownLength(len) + 1e-6 ? T` Das ist weniger als die Summe der Teilstrecken ($${componentLatex(total)}\,${unitTex(u)}$, der Weg): Die Teilstrecken zeigen nicht alle in dieselbe Richtung.` : ''
  return {
    id: 'betrag',
    title: 'Betrag',
    question,
    choices,
    hint: T`Die Komponenten stehen senkrecht aufeinander, darum der Satz des Pythagoras: $|${name}| = \sqrt{${cx}^2 + ${cy}^2}$.`,
    explanation: {
      detailed: T`$|${name}| = \sqrt{(${componentLatex(vx)}\,${unitTex(u)})^2 + (${componentLatex(vy)}\,${unitTex(u)})^2} = ${right}$.${walk}`,
      short: T`$|${name}| = ${right}$`,
    },
    established: T`|${name}| = ${right}`,
    cards: [VERSCHIEBUNGEN_CARDS.komponenten],
    drawing: chainDrawing(spec, hasDirection ? 'richtung' : 'komponenten'),
    numeric: physNumeric(toRat(len), wrongs, unitTex(u), { units: unitChoices(u, FREE_UNITS[u]) }),
  }
}

function verschiebungTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub0?: string): PhysCalc | null {
  const [tripId, variantSub] = (sub0 ?? '').split(':')
  const trip = pickTrip(rng, level, tripId || undefined, focus === 'phys-vorsatz-falsch')
  const forced = focus ? FOCUS_VARIANT[focus] : undefined
  const variant: Variant = level === 1 ? 'summe' : ((['summe', 'rueckweg', 'fehlt'] as const).find((x) => x === variantSub) ?? forced ?? rng.pick(['summe', 'summe', 'rueckweg', 'fehlt'] as const))
  const plan = planLegs(rng, level, variant, trip, focus === 'phys-vorsatz-falsch')
  if (!plan) return null
  const { legs } = plan
  const u = trip.unit
  const chainLegs = legs.map((l, i) => ({ v: legVec(l), name: NAME_OF(i), ...(l.heading.kind === 'angle' ? { angle: { from: l.heading.from, deg: l.heading.deg } } : {}) }))
  const askedName = plan.variant === 'summe' ? T`\vec s` : plan.variant === 'rueckweg' ? T`\vec r` : NAME_OF(legs.length)
  const spec: ChainSpec = {
    legs: chainLegs,
    unitPlain: u,
    kind: plan.variant,
    ...(plan.target ? { target: plan.target.v } : {}),
    asked: askedName,
    components: componentNames(askedName.replace(/^\\vec\s*/, '')),
  }
  const s = sum(legs.map(legVec))
  const asked: Vec = plan.variant === 'summe' ? s : plan.variant === 'rueckweg' ? neg(s) : sub(plan.target!.v, s)
  const slips = slipsOf(legs)
  const steps: (GuidedStep | null)[] = []
  const angledIndex = legs.findIndex((l) => l.heading.kind === 'angle')
  if (plan.variant !== 'fehlt' && level === 3 && angledIndex >= 0) steps.push(angledStep(plan, angledIndex, rng, focus, spec))
  if (plan.variant === 'summe') steps.push(componentsStep(plan, rng, focus, spec))
  if (plan.variant === 'rueckweg') steps.push(backStep(plan, rng, focus, spec))
  if (plan.variant === 'fehlt') steps.push(ansatzStep(plan, rng, focus, spec), missingStep(plan, rng, focus, spec))
  // Folgefehler aus den Komponenten
  const flip = (v: Vec) => (plan.variant === 'rueckweg' ? neg(v) : plan.variant === 'fehlt' ? sub(plan.target!.v, v) : v)
  const carriedBearings: BearingWrong[] = [
    { rule: 'phys-vek-vorzeichen', b: bearingOf(flip(slips.vorzeichen)) },
    ...(slips.sinCos ? [{ rule: 'phys-vek-sin-cos', b: bearingOf(flip(slips.sinCos)) }] : []),
  ]
  const carriedLengths = [
    { rule: 'phys-vek-vorzeichen', value: norm(flip(slips.vorzeichen)) },
    ...(slips.sinCos ? [{ rule: 'phys-vek-sin-cos', value: norm(flip(slips.sinCos)) }] : []),
    ...(slips.meters ? [{ rule: 'phys-vorsatz-falsch', value: norm(flip(slips.meters)) }] : []),
    ...(plan.variant === 'fehlt'
      ? [
          { rule: 'phys-vek-betraege-abgezogen', value: Math.abs(norm(plan.target!.v) - legs.reduce((a, l) => a + l.len, 0)) },
          { rule: 'phys-vek-differenz-addiert', value: norm(add(plan.target!.v, s)) },
        ]
      : []),
  ]
  const withDirection = level === 3 || (level === 2 && plan.variant !== 'fehlt')
  if (withDirection) steps.push(directionStep(plan, asked, askedName, rng, focus, spec, carriedBearings))
  const question =
    plan.variant === 'summe'
      ? `Wie weit ist ${trip.the} am Ende ${trip.from} entfernt?`
      : plan.variant === 'rueckweg'
        ? T`Wie lang ist der direkte Rückweg $\vec r$ zum Start?`
        : T`Wie lang ist die fehlende Verschiebung $${askedName}$?`
  steps.push(lengthStep(plan, asked, askedName, question, rng, focus, spec, carriedLengths, withDirection))
  if (steps.some((x) => x === null)) return null
  const done = steps as GuidedStep[]
  if (focus && VERSCHIEBUNG_LEVEL_RULES[level].includes(focus) && !done.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  const note =
    plan.variant === 'summe'
      ? tripText(trip, legs)
      : plan.variant === 'rueckweg'
        ? `${tripText(trip, legs)} Danach soll ${trip.the} auf direktem Weg zurück zum Start.`
        : `${tripText(trip, legs)} ${targetText(plan)} Eine Teilstrecke fehlt noch bis dorthin.`
  const names = legs.map((_, i) => NAME_OF(i))
  const functionLatex =
    plan.variant === 'summe' ? T`\vec s = ${names.join(' + ')}` : plan.variant === 'rueckweg' ? T`\vec r = -(${names.join(' + ')})` : T`${[...names, askedName].join(' + ')} = \vec s`
  const b = bearingOf(asked)
  const pattern = legs.map((l) => (l.heading.kind === 'axis' ? l.heading.to : l.heading.kind === 'diagonal' ? 'd' : 'a') + (l.meters !== undefined ? 'm' : '')).join('-')
  const quadrant = b ? `${b.side}${b.ref}` : 'achse'
  return {
    task: {
      ref,
      instruction: plan.variant === 'summe' ? 'Addiere die Verschiebungen' : plan.variant === 'rueckweg' ? 'Finde den Rückweg' : 'Finde die fehlende Verschiebung',
      note,
      functionLatex,
      steps: done,
      cards: [VERSCHIEBUNGEN_CARDS.komponenten, ...(withDirection ? [VERSCHIEBUNGEN_CARDS.richtung] : []), VERSCHIEBUNGEN_CARDS.vektor],
      answerLabel: T`|${askedName}|`,
      resultLatex: done.at(-1)!.established as string,
      ...(withDirection && b ? { resultNote: `Richtung: ${bearingTex(b)}.` } : {}),
      resultDrawing: chainDrawing(spec, 'fertig'),
    },
    form: `verschiebung:${level}:${plan.variant}:${pattern}:${quadrant}`,
    substance: trip.id,
  }
}

// ---------------------------------------------------------------- Rechenart „weg-verschiebung“

// Stück einer Kreisbahn (Klausurniveau)
export type ArcSituation = {
  readonly id: string
  readonly the: string
  readonly unit: 'm' | 'cm'
  // Radien zur Auswahl (in der Einheit) und Nachkommastellen der Angabe
  readonly radii: readonly number[]
  readonly decimals: number
  // Satz mit #r für den Radius und #t für das Stück der Runde
  readonly text: string
  // Stücke: Anteil einer Runde und wie die Aufgabe ihn nennt
  readonly turns: readonly { readonly turns: number; readonly text: string }[]
  // Uhrzeiger: Start oben, im Uhrzeigersinn
  readonly clock?: true
}

const QUARTER = { turns: 0.25, text: 'eine Viertelrunde' }
const HALF = { turns: 0.5, text: 'eine halbe Runde' }
const THREE_QUARTERS = { turns: 0.75, text: 'eine Dreiviertelrunde' }
const FULL = { turns: 1, text: 'eine ganze Runde' }
const deg = (d: number) => ({ turns: d / 360, text: T`$${d}^\circ$` })
const minutes = (m: number) => ({ turns: m / 60, text: T`$${m}\,\mathrm{min}$` })
const seconds = (x: number) => ({ turns: x / 60, text: T`$${x}\,\mathrm{s}$` })

export const ARCS: readonly ArcSituation[] = [
  { id: 'karussell', the: 'das Kind', unit: 'm', radii: [2.5, 3, 3.5, 4, 4.5], decimals: 1, text: 'Ein Kind sitzt auf einem Karussell #r von der Drehachse entfernt. Das Karussell dreht sich um #t.', turns: [QUARTER, HALF, THREE_QUARTERS, FULL, deg(120), deg(240)] },
  { id: 'kreisverkehr', the: 'das Auto', unit: 'm', radii: [12, 15, 18, 20, 24], decimals: 0, text: 'Ein Auto fährt in einem Kreisverkehr mit dem Radius #r #t.', turns: [QUARTER, HALF, THREE_QUARTERS] },
  { id: 'minutenzeiger', the: 'die Zeigerspitze', unit: 'm', radii: [0.6, 0.75, 0.85, 1.2], decimals: 2, text: 'Die Spitze des Minutenzeigers einer Bahnhofsuhr ist #r von der Achse entfernt. Betrachtet werden #t.', turns: [minutes(10), minutes(15), minutes(20), minutes(30), minutes(40), minutes(45), minutes(60)], clock: true },
  { id: 'sekundenzeiger', the: 'die Zeigerspitze', unit: 'cm', radii: [1.2, 1.4, 1.6], decimals: 1, text: 'Die Spitze des Sekundenzeigers einer Armbanduhr ist #r von der Achse entfernt. Betrachtet werden #t.', turns: [seconds(10), seconds(15), seconds(20), seconds(30), seconds(45)], clock: true },
  { id: 'riesenrad', the: 'die Gondel', unit: 'm', radii: [20, 25, 30], decimals: 0, text: 'Eine Gondel eines Riesenrads mit dem Radius #r fährt von ganz unten aus #t.', turns: [QUARTER, HALF, THREE_QUARTERS, FULL, deg(60), deg(120)] },
  { id: 'laufbahn', the: 'die Läuferin', unit: 'm', radii: [30, 35, 40], decimals: 0, text: 'Eine Läuferin läuft auf einer kreisförmigen Bahn mit dem Radius #r #t.', turns: [QUARTER, HALF, THREE_QUARTERS, FULL, { turns: 1.5, text: 'anderthalb Runden' }, { turns: 1.25, text: 'eineinviertel Runden' }] },
  { id: 'ventil', the: 'das Ventil', unit: 'm', radii: [0.31, 0.33, 0.35], decimals: 2, text: 'Das Ventil eines Fahrradreifens sitzt #r von der Achse entfernt. Das Rad dreht sich im Montageständer um #t.', turns: [deg(60), deg(90), deg(120), deg(180), deg(270)] },
  { id: 'windrad', the: 'die Blattspitze', unit: 'm', radii: [40, 45, 50], decimals: 0, text: 'Die Spitze eines Rotorblatts einer Windkraftanlage ist #r von der Nabe entfernt. Der Rotor dreht sich um #t.', turns: [deg(60), deg(90), deg(120), deg(180), deg(240), deg(300)] },
  { id: 'drehtuer', the: 'der Punkt', unit: 'm', radii: [1.1, 1.2, 1.4], decimals: 1, text: 'Ein Punkt am Rand einer Drehtür ist #r von der Achse entfernt. Die Tür dreht sich um #t.', turns: [deg(90), deg(120), deg(180), deg(270)] },
  { id: 'schallplatte', the: 'das Staubkorn', unit: 'cm', radii: [10, 12, 14], decimals: 0, text: 'Ein Staubkorn liegt auf einer Schallplatte #r von der Mitte entfernt. Die Platte dreht sich um #t.', turns: [QUARTER, HALF, THREE_QUARTERS, FULL, deg(120)] },
]

export const WEG_RULES = ['phys-weg-als-verschiebung', 'phys-weg-rueckweg-vergessen', 'phys-weg-rueckweg-abgezogen', 'phys-weg-umfang-pi-r', 'phys-weg-ganze-runde', 'phys-weg-grad'] as const
export const WEG_VERSCHIEBUNG_RULES = ['phys-vek-betraege-addiert', 'phys-vek-richtung-letzte', 'phys-vek-nur-letzte', 'phys-vek-komponenten-addiert', 'phys-vek-wurzel-vergessen', 'phys-weg-radius', 'phys-weg-durchmesser'] as const

// Weg: alle Teilstrecken voll; Rückwege sind die gegen eine frühere Teilstrecke
function wayStep(rng: Rng, the: string, total: number, wrong: readonly { rule: string; value: number }[], u: string, focus: string | undefined, explain: string, drawing: GuidedStep['drawing']): GuidedStep | null {
  const { choices } = lengthChoicesExact(rng, total, wrong, u, focus)
  if (choices.length < 3) return null
  // genau mit einer Nachkommastelle wie die Antworten
  const right = T`${componentLatex(total)}\,${unitTex(u)}`
  return {
    id: 'weg',
    title: 'Weg',
    question: `Welchen Weg legt ${the} insgesamt zurück?`,
    choices,
    hint: 'Der Weg ist ein Skalar: Er zählt jedes Stück der Bahn voll, egal in welche Richtung es geht.',
    explanation: { detailed: explain, short: T`$\text{Weg} = ${right}$` },
    established: T`\text{Weg} = ${right}`,
    cards: [VERSCHIEBUNGEN_CARDS.weg],
    ...(drawing ? { drawing } : {}),
  }
}

// Längen, die genau aufgehen (Summen von Angaben in Zehnteln), mit einer Nachkommastelle; falsche Werte mindestens 6 % neben
// der Lösung und 3 % auseinander
function lengthChoicesExact(rng: Rng, correct: number, wrong: readonly { rule: string; value: number }[], u: string, focus: string | undefined) {
  const tex = (x: number) => (Math.abs(x) < 1e-9 ? T`0\,${unitTex(u)}` : T`${componentLatex(x)}\,${unitTex(u)}`)
  const right = tex(correct)
  const near = (a: number, b: number, share: number) => Math.abs(a - b) < share * Math.max(Math.abs(a), Math.abs(b), 1e-9)
  const kept: { rule: string; value: number }[] = []
  for (const w of wrong) {
    if (!(w.value >= 0) || !Number.isFinite(w.value)) continue
    if (near(w.value, correct, 0.06) || kept.some((k) => near(w.value, k.value, 0.03))) continue
    kept.push(w)
  }
  const values: WrongValue[] = kept.map((w) => ({ rule: w.rule, key: tex(w.value), content: `$${tex(w.value)}$`, value: toRat(w.value) }))
  return { choices: physChoices(rng, { key: right, content: `$${right}$` }, values, focus) }
}

type LineLeg = { readonly len: number; readonly to: Compass }

function lineTask(level: Level, rng: Rng, ref: TaskRef, focus: string | undefined, trip: Trip): PhysCalc | null {
  const u = trip.unit
  const main = rng.pick(['O', 'N', 'W', 'S'] as const)
  const count = level === 1 ? rng.pick([2, 2, 3]) : rng.pick([3, 4])
  const legs: LineLeg[] = Array.from({ length: count }, (_, i) => ({ len: draw(rng, trip), to: i % 2 === 0 ? main : OPPOSITE[main] }))
  // hin und zurück gleich weit: wieder am Start (manchmal)
  if (count === 2 && rng.chance(0.2)) legs[1] = { ...legs[1], len: legs[0].len }
  const vs = legs.map((l) => vecOf(l.len, COMPASS_ANGLE[l.to]))
  const total = legs.reduce((a, l) => a + l.len, 0)
  const forward = legs.filter((l) => l.to === main).reduce((a, l) => a + l.len, 0)
  const signed = legs.map((l) => (l.to === main ? l.len : -l.len))
  const net = signed.reduce((a, b) => a + b, 0)
  if (Math.abs(net) > 1e-9 && Math.abs(net) < 0.1 * total) return null
  const names = legs.map((_, i) => NAME_OF(i))
  const explainWay = T`Der Weg zählt jede Teilstrecke voll: $\text{Weg} = ${legs.map((l) => componentLatex(l.len)).join(' + ')} = ${componentLatex(total)}\,${unitTex(u)}$. Die Richtung spielt dabei keine Rolle.`
  const drawing = lineDrawing(vs, names, u, false)
  const way = wayStep(
    rng,
    trip.the,
    total,
    [
      { rule: 'phys-weg-als-verschiebung', value: Math.abs(net) },
      { rule: 'phys-weg-rueckweg-vergessen', value: forward },
    ],
    u,
    focus,
    explainWay,
    drawing,
  )
  if (!way) return null
  // Verschiebung als Betrag und Richtung in Worten
  const dirOf = (x: number): Compass => (x > 0 ? main : OPPOSITE[main])
  const said = (len: number, to: Compass | null) => (len < 1e-9 || !to ? T`$0\,${unitTex(u)}$, das Ende liegt am Start` : T`$${componentLatex(len)}\,${unitTex(u)}$ nach ${COMPASS_NAME[to]}`)
  const closed = Math.abs(net) < 1e-9
  const right = said(Math.abs(net), closed ? null : dirOf(net))
  const last = legs.at(-1)!
  const wrong: WrongValue[] = [
    { rule: 'phys-vek-betraege-addiert', key: said(total, closed ? main : dirOf(net)), content: said(total, closed ? main : dirOf(net)) },
    ...(!closed && last.to !== dirOf(net) ? [{ rule: 'phys-vek-richtung-letzte', key: said(Math.abs(net), last.to), content: said(Math.abs(net), last.to) }] : []),
    // gleich lang wie die Verschiebung und in Richtung der letzten Teilstrecke: derselbe Text, die erste Regel zählt
    { rule: 'phys-vek-nur-letzte', key: said(last.len, last.to), content: said(last.len, last.to) },
  ].filter((w) => w.content !== right)
  const choices = physChoices(rng, { key: right, content: right }, wrong, focus)
  if (choices.length < 3) return null
  const axisName = main === 'O' || main === 'W' ? 'x' : 'y'
  const plus = main === 'O' || main === 'N' ? main : OPPOSITE[main]
  const signedAxis = legs.map((l) => (l.to === plus ? l.len : -l.len))
  const shift: GuidedStep = {
    id: 'verschiebung',
    title: 'Verschiebung',
    question: T`Wie groß ist die Verschiebung $\vec s$ vom Start bis zum Ende, und wohin zeigt sie?`,
    choices,
    hint: 'Die Verschiebung ist ein Vektor vom Start zum Ende: Teilstrecken in die Gegenrichtung zählen negativ.',
    explanation: {
      detailed: T`Mit ${COMPASS_NAME[plus]} als $+${axisName}$: $s_${axisName} = ${sumLatex(signedAxis)} = ${componentLatex(signedAxis.reduce((a, b) => a + b, 0))}\,${unitTex(u)}$. ${closed ? 'Das Ende liegt wieder am Start: Die Verschiebung ist der Nullvektor, obwohl der Weg lang ist.' : `Die Verschiebung ist also ${right}, kürzer als der Weg, weil ein Teil der Strecke zurückführt.`}`,
      short: right,
    },
    established: closed ? T`\vec s = \vec 0` : T`|\vec s| = ${componentLatex(Math.abs(net))}\,${unitTex(u)}`,
    cards: [VERSCHIEBUNGEN_CARDS.weg],
    drawing,
    solvedDrawing: lineDrawing(vs, names, u, true),
  }
  const steps = [way, shift]
  if (focus && WEG_LEVEL_RULES[level].includes(focus) && !steps.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  return {
    task: {
      ref,
      instruction: 'Unterscheide Weg und Verschiebung',
      note: tripText(trip, legs.map((l) => ({ len: l.len, heading: axis(l.to) }))),
      steps,
      cards: [VERSCHIEBUNGEN_CARDS.weg, VERSCHIEBUNGEN_CARDS.vektor],
      resultText: `Weg $${componentLatex(total)}\\,${unitTex(u)}$, Verschiebung ${right}`,
      resultDrawing: lineDrawing(vs, names, u, true),
    },
    form: `weg:${level}:linie:${legs.map((l) => l.to).join('-')}${closed ? ':zurueck' : ''}`,
    substance: trip.id,
  }
}

function cornerTask(level: Level, rng: Rng, ref: TaskRef, focus: string | undefined, trip: Trip): PhysCalc | null {
  const u = trip.unit
  // manchmal einmal um ein Rechteck herum, zurück zum Start
  let shaped: Leg[] | null
  if (rng.chance(0.2)) {
    const d0 = rng.pick(['O', 'N', 'W', 'S'] as const)
    const d1 = rng.pick(perpOf(d0))
    const [a, b] = [draw(rng, trip), draw(rng, trip)]
    shaped = [
      { len: a, heading: axis(d0) },
      { len: b, heading: axis(d1) },
      { len: a, heading: axis(OPPOSITE[d0]) },
      { len: b, heading: axis(OPPOSITE[d1]) },
    ]
  } else shaped = axisLegs(rng, trip, rng.pick([3, 4]), true)
  if (!shaped) return null
  const sdirs = shaped.map((l) => (l.heading.kind === 'axis' ? l.heading.to : 'O'))
  // Rückweg: eine Teilstrecke gegen die erste Teilstrecke auf derselben Achse (wie auf einer Linie)
  const isBack = sdirs.map((d) => sdirs.find((x) => x === d || x === OPPOSITE[d]) === OPPOSITE[d])
  if (!isBack.some(Boolean)) return null
  const vs = shaped.map(legVec)
  const end = sum(vs)
  const total = shaped.reduce((a, l) => a + l.len, 0)
  const scale = (trip.range[0] + trip.range[1]) / 20
  const closed = norm(end) < 1e-9
  if (!closed && norm(end) < 0.15 * scale) return null
  const forward = shaped.filter((_, i) => !isBack[i]).reduce((a, l) => a + l.len, 0)
  const names = shaped.map((_, i) => NAME_OF(i))
  const spec: ChainSpec = { legs: vs.map((v, i) => ({ v, name: names[i] })), unitPlain: u, kind: 'summe', asked: T`\vec s`, components: ['s_x', 's_y'] }
  const way = wayStep(
    rng,
    trip.the,
    total,
    [
      { rule: 'phys-weg-als-verschiebung', value: norm(end) },
      { rule: 'phys-weg-rueckweg-abgezogen', value: Math.abs(end[0]) + Math.abs(end[1]) },
      { rule: 'phys-weg-rueckweg-vergessen', value: forward },
    ],
    u,
    focus,
    T`Der Weg zählt jede Teilstrecke voll: $\text{Weg} = ${shaped.map((l) => componentLatex(l.len)).join(' + ')} = ${componentLatex(total)}\,${unitTex(u)}$. Auch die Strecken zurück zählen dazu.`,
    chainDrawing(spec, 'gegeben'),
  )
  if (!way) return null
  const lastLen = shaped.at(-1)!.len
  const { choices } = closed
    ? lengthChoices(rng, 0, [{ rule: 'phys-vek-betraege-addiert', value: total }, { rule: 'phys-vek-nur-letzte', value: lastLen }], u, focus)
    : lengthChoices(
        rng,
        norm(end),
        [
          { rule: 'phys-vek-betraege-addiert', value: total },
          { rule: 'phys-vek-komponenten-addiert', value: Math.abs(end[0]) + Math.abs(end[1]) },
          { rule: 'phys-vek-wurzel-vergessen', value: end[0] * end[0] + end[1] * end[1] },
        ],
        u,
        focus,
      )
  if (choices.length < 3) return null
  const right = closed ? T`0\,${unitTex(u)}` : lengthWithUnit(norm(end), u)
  const shift: GuidedStep = {
    id: 'verschiebung',
    title: 'Verschiebung',
    question: `Wie weit ist ${trip.the} am Ende ${trip.from} entfernt (Betrag der Verschiebung)?`,
    choices,
    hint: T`Addiere je Achse mit Vorzeichen, dann der Satz des Pythagoras: $|\vec s| = \sqrt{s_x^2 + s_y^2}$.`,
    explanation: {
      detailed: closed
        ? T`Je Achse: $s_x = ${componentExplain(shaped, 0, u)}$, $s_y = ${componentExplain(shaped, 1, u)}$. Das Ende liegt wieder am Start, die Verschiebung ist der Nullvektor, obwohl der Weg $${componentLatex(total)}\,${unitTex(u)}$ lang ist.`
        : T`Je Achse: $s_x = ${componentExplain(shaped, 0, u)}$, $s_y = ${componentExplain(shaped, 1, u)}$. Dann $|\vec s| = \sqrt{(${componentLatex(end[0])}\,${unitTex(u)})^2 + (${componentLatex(end[1])}\,${unitTex(u)})^2} = ${right}$, viel weniger als der Weg.`,
      short: T`$|\vec s| = ${right}$`,
    },
    established: closed ? T`\vec s = \vec 0` : T`|\vec s| = ${right}`,
    cards: [VERSCHIEBUNGEN_CARDS.weg],
    drawing: chainDrawing(spec, 'gegeben'),
    solvedDrawing: chainDrawing(spec, 'komponenten'),
  }
  const steps = [way, shift]
  if (focus && WEG_LEVEL_RULES[level].includes(focus) && !steps.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  return {
    task: {
      ref,
      instruction: 'Unterscheide Weg und Verschiebung',
      note: tripText(trip, shaped),
      steps,
      cards: [VERSCHIEBUNGEN_CARDS.weg, VERSCHIEBUNGEN_CARDS.vektor],
      resultText: T`Weg $${componentLatex(total)}\,${unitTex(u)}$, Verschiebung $${right}$`,
      resultDrawing: chainDrawing(spec, 'fertig'),
    },
    form: `weg:${level}:eck:${sdirs.join('-')}${closed ? ':zurueck' : ''}`,
    substance: trip.id,
  }
}

const radiusLatex = (a: ArcSituation, r: number) => T`${givenLatex(r, a.decimals)}\,${unitTex(a.unit)}`

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
// Anteil einer Runde als Bruch: 270° → \frac{3}{4}, 360° → 1, 540° → \frac{3}{2}
function turnsLatex(degrees: number): string {
  const d = Math.round(degrees)
  const g = gcd(d, 360)
  const [p, q] = [d / g, 360 / g]
  return q === 1 ? String(p) : T`\frac{${p}}{${q}}`
}

function arcTask(level: Level, rng: Rng, ref: TaskRef, focus: string | undefined, sub0?: string): PhysCalc | null {
  const a = ARCS.find((x) => x.id === sub0) ?? rng.pick(ARCS)
  const r = rng.pick(a.radii)
  const piece = rng.pick(a.turns)
  const t = piece.turns
  const u = a.unit
  const phiDeg = 360 * t
  const restDeg = ((phiDeg % 360) + 360) % 360
  const way = 2 * Math.PI * r * t
  const chord = 2 * r * Math.abs(Math.sin((Math.PI * restDeg) / 360))
  const closed = chord < 1e-9
  // Lage vom Start aus (Start unten bzw. bei Uhren oben)
  const dx = r * Math.sin((restDeg * Math.PI) / 180)
  const dy = r * (1 - Math.cos((restDeg * Math.PI) / 180))
  const text = a.text.replace('#r', `$${radiusLatex(a, r)}$`).replace('#t', piece.text)
  const fracTex = turnsLatex(phiDeg)
  const wrongWay = [
    { rule: 'phys-weg-umfang-pi-r', value: Math.PI * r * t },
    ...(t !== 1 ? [{ rule: 'phys-weg-ganze-runde', value: 2 * Math.PI * r }] : []),
    { rule: 'phys-weg-grad', value: phiDeg * r },
    ...(closed ? [] : [{ rule: 'phys-weg-als-verschiebung', value: chord }]),
  ]
  const { choices: wayChoices } = lengthChoices(rng, way, wrongWay, u, focus)
  if (wayChoices.length < 3) return null
  const drawing = arcDrawing(r, t, false, u, a.clock === true)
  const circumference = 2 * Math.PI * r
  const wayStepDone: GuidedStep = {
    id: 'weg',
    title: 'Weg',
    question: `Welchen Weg legt ${a.the} dabei zurück?`,
    choices: wayChoices,
    hint: T`Der Weg ist ein Stück des Umfangs $2\pi r$, so viel davon, wie das Stück der Runde. Mit dem Winkel im Bogenmaß: $\text{Weg} = \varphi \cdot r$.`,
    explanation: {
      detailed: T`Eine ganze Runde ist der Umfang $2\pi r = 2\pi \cdot ${radiusLatex(a, r)} = ${lengthWithUnit(circumference, u)}$. Hier sind es $${degreeLatex(phiDeg)}$, also $${fracTex}$ ${t === 1 ? 'Runde' : 'einer Runde'}: $\text{Weg} = ${fracTex} \cdot ${lengthWithUnit(circumference, u)} = ${lengthWithUnit(way, u)}$. Dasselbe gibt $\varphi \cdot r$ mit dem Winkel im Bogenmaß.`,
      short: T`$\text{Weg} = ${lengthWithUnit(way, u)}$`,
    },
    established: T`\text{Weg} = ${lengthWithUnit(way, u)}`,
    cards: [VERSCHIEBUNGEN_CARDS.weg],
    drawing,
  }
  const wrongShift = closed
    ? [
        { rule: 'phys-vek-betraege-addiert', value: way },
        { rule: 'phys-weg-durchmesser', value: 2 * r },
        { rule: 'phys-weg-radius', value: r },
      ]
    : [
        { rule: 'phys-vek-betraege-addiert', value: way },
        { rule: 'phys-weg-radius', value: r },
        { rule: 'phys-weg-durchmesser', value: 2 * r },
        { rule: 'phys-vek-komponenten-addiert', value: Math.abs(dx) + Math.abs(dy) },
      ]
  const { choices: shiftChoices } = lengthChoices(rng, closed ? 0 : chord, wrongShift, u, focus)
  if (shiftChoices.length < 3) return null
  const restNote = phiDeg >= 360 && !closed ? T`Nach einer ganzen Runde ist ${a.the} wieder am Start; es zählt nur der Rest, $\varphi = ${degreeLatex(restDeg)}$. ` : ''
  const shift: GuidedStep = {
    id: 'verschiebung',
    title: 'Verschiebung',
    question: 'Wie weit liegt das Ende vom Start entfernt (Betrag der Verschiebung)?',
    choices: shiftChoices,
    hint: T`Die Verschiebung ist die gerade Verbindung vom Start zum Ende, eine Sehne des Kreises. Ihre Länge zum Winkel $\varphi$: $2r\sin\frac{\varphi}{2}$.`,
    explanation: {
      detailed: closed
        ? T`Nach ganzen Runden liegt das Ende wieder am Start: Die Verschiebung ist der Nullvektor, obwohl der Weg $${lengthWithUnit(way, u)}$ lang ist.`
        : T`${restNote}Die Sehne zum Winkel $\varphi = ${degreeLatex(restDeg)}$ ist $2r\sin\frac{\varphi}{2} = 2 \cdot ${radiusLatex(a, r)} \cdot \sin ${degreeLatex(restDeg / 2)} = ${lengthWithUnit(chord, u)}$, kürzer als der Bogen.`,
      short: closed ? T`$\vec s = \vec 0$` : T`$|\vec s| = ${lengthWithUnit(chord, u)}$`,
    },
    established: closed ? T`\vec s = \vec 0` : T`|\vec s| = ${lengthWithUnit(chord, u)}`,
    cards: [VERSCHIEBUNGEN_CARDS.weg],
    drawing,
    solvedDrawing: arcDrawing(r, t, true, u, a.clock === true),
  }
  const steps = [wayStepDone, shift]
  if (focus && WEG_LEVEL_RULES[level].includes(focus) && !steps.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  return {
    task: {
      ref,
      instruction: 'Unterscheide Weg und Verschiebung',
      note: text,
      steps,
      cards: [VERSCHIEBUNGEN_CARDS.weg, VERSCHIEBUNGEN_CARDS.vektor],
      resultText: closed ? T`Weg $${lengthWithUnit(way, u)}$, Verschiebung $\vec 0$` : T`Weg $${lengthWithUnit(way, u)}$, Verschiebung $${lengthWithUnit(chord, u)}$`,
      resultDrawing: arcDrawing(r, t, true, u, a.clock === true),
    },
    form: `weg:${level}:bogen:${Math.round(t * 360)}`,
    substance: a.id,
  }
}

const WEG_ALL = [...WEG_RULES, ...WEG_VERSCHIEBUNG_RULES] as const

// Gezielt üben: Welche Fehler kommen in welcher Stufe vor? Nur für sie zieht die Rechenart neu, bis der Fehler dasteht (sonst
// käme in einer Stufe ohne ihn nie eine Aufgabe)
const LINE_RULES = ['phys-weg-als-verschiebung', 'phys-weg-rueckweg-vergessen', 'phys-vek-betraege-addiert', 'phys-vek-richtung-letzte', 'phys-vek-nur-letzte']
const CORNER_RULES = ['phys-weg-als-verschiebung', 'phys-weg-rueckweg-vergessen', 'phys-weg-rueckweg-abgezogen', 'phys-vek-betraege-addiert', 'phys-vek-komponenten-addiert', 'phys-vek-wurzel-vergessen', 'phys-vek-nur-letzte']
const ARC_RULES = ['phys-weg-umfang-pi-r', 'phys-weg-ganze-runde', 'phys-weg-grad', 'phys-weg-als-verschiebung', 'phys-vek-betraege-addiert', 'phys-weg-radius', 'phys-weg-durchmesser', 'phys-vek-komponenten-addiert']
const LINE_ONLY = LINE_RULES.filter((r) => !CORNER_RULES.includes(r))
const CORNER_ONLY = CORNER_RULES.filter((r) => !LINE_RULES.includes(r))
const WEG_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = { 1: LINE_RULES, 2: [...new Set([...LINE_RULES, ...CORNER_RULES])], 3: ARC_RULES, 4: [], 5: [] }

function wegTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub0?: string): PhysCalc | null {
  if (level === 3) return arcTask(level, rng, ref, focus, sub0)
  const [tripId, kind] = (sub0 ?? '').split(':')
  const trip = TRIPS.find((t) => t.id === tripId) ?? rng.pick(TRIPS)
  if (level === 1) return lineTask(level, rng, ref, focus, trip)
  const byFocus = focus && LINE_ONLY.includes(focus) ? 'linie' : focus && CORNER_ONLY.includes(focus) ? 'eck' : undefined
  const shape = kind === 'linie' || kind === 'eck' ? kind : (byFocus ?? rng.pick(['linie', 'eck', 'eck'] as const))
  return shape === 'linie' ? lineTask(level, rng, ref, focus, trip) : cornerTask(level, rng, ref, focus, trip)
}

// ---------------------------------------------------------------- Rechenarten

const VERSCHIEBUNG_RULES = [...new Set([...SCHRAEG_RULES, ...KOMPONENTEN_RULES, ...RUECKWEG_RULES, ...ANSATZ_RULES, ...FEHLT_RULES, ...RICHTUNG_RULES, ...BETRAG_RULES])]

// Gezielt üben: Fehler je Stufe (Grundlagen ohne Richtung, Rückweg und fehlende Teilstrecke; schräge Teilstrecken und Meter
// erst im Klausurniveau) und die Variante, in der ein Fehler sicher vorkommen kann
const L1_RULES = ['phys-vek-vorzeichen', 'phys-vek-achsen-vertauscht', 'phys-vek-gegenrichtung', 'phys-vek-betraege-addiert', 'phys-vek-komponenten-addiert', 'phys-vek-wurzel-vergessen', 'phys-vek-pythagoras-minus']
const L2_RULES = [...L1_RULES, ...RUECKWEG_RULES, ...ANSATZ_RULES, 'phys-vek-quadrant', 'phys-vek-winkel-achse'].filter((r) => r !== 'phys-vek-sin-cos' && r !== 'phys-vorsatz-falsch')
const VERSCHIEBUNG_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = { 1: L1_RULES, 2: L2_RULES, 3: VERSCHIEBUNG_RULES, 4: [], 5: [] }
const FOCUS_VARIANT: Readonly<Record<string, Variant>> = {
  'phys-vek-rueckweg-ohne-minus': 'rueckweg',
  'phys-vek-rueckweg-halb': 'rueckweg',
  'phys-vek-differenz-addiert': 'fehlt',
  'phys-vek-differenz-vertauscht': 'fehlt',
  'phys-vek-betraege-abgezogen': 'fehlt',
  'phys-vek-gegenrichtung': 'summe',
  'phys-vek-gleiche-funktion': 'summe',
}

const ERRORS: Readonly<Record<string, readonly string[]>> = {
  verschiebung: VERSCHIEBUNG_RULES,
  'weg-verschiebung': [...new Set(WEG_ALL)],
}
export const VERSCHIEBUNGEN_RULES = [...new Set(Object.values(ERRORS).flat())]

export const VERSCHIEBUNGEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'verschiebung',
    part: PART,
    weights: { 1: 1.6, 2: 2, 3: 2 },
    errors: ERRORS.verschiebung,
    free: true,
    generate: (level, rng, ref, focus) => verschiebungTask(level, rng, ref, focus),
    example: (level, rng, sub0) => verschiebungTask(level, rng, { level, seed: 1 }, undefined, sub0),
  },
  {
    kind: 'weg-verschiebung',
    part: PART,
    weights: { 1: 1, 2: 1, 3: 1 },
    errors: ERRORS['weg-verschiebung'],
    generate: (level, rng, ref, focus) => wegTask(level, rng, ref, focus),
    example: (level, rng, sub0) => wegTask(level, rng, { level, seed: 1 }, undefined, sub0),
  },
]
