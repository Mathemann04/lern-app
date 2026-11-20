import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type ArrowTone, type ForceFigure, type SceneProp, G, bodiesOf, placeLabels, placeMotion, viewOf } from '../forces.ts'
import { type MotionBody, type MotionFigure, chainPieces, givenLatex, givenNumber, qtyLatex, valueLatex } from '../motion.ts'
import { FREE_UNITS, type Wrong, cap, numericOf, retry, textChoices, valueChoices, valueText } from './gleichfoermig.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3a-2), Baustein „Kraft und Beschleunigung“ (Id „grundgesetz“): das 2. Axiom
// $\sum F = m\,a$ längs einer Geraden, mit den Bewegungsgleichungen (docs/PHYSIK.md, „Kräfte“: Kraft, Masse oder
// Beschleunigung; Brems- und Antriebskraft aus Weg oder Zeit; Faktorfragen). Zwei Rechenarten, beide auch frei:
// - „kraft-beschleunigung“: Grundlagen eine Formel in SI ($F = m\,a$ nach F, a oder m; zwei Kräfte längs der Fahrt, gegen- oder
//   gleichgerichtet). Vertiefung: Beschleunigung aus der Bewegung (Weg oder Zeit, km/h, t, g, kN) und daraus die Kraft oder die
//   Masse, oder umgekehrt aus der Kraft Bremsweg, Bremszeit, Anfahrzeit oder Anfahrweg. Klausurniveau: Antriebskraft gegen
//   Fahrwiderstand, nötige Antriebskraft, Ausrollen, Bremsen mit Fahrwiderstand; Ansatz in Fahrtrichtung, erst allgemein lösen,
//   Grenzfall der allgemeinen Lösung prüfen, dann einsetzen.
// - „kraft-faktor“: Faktorfragen ohne neu einzusetzen (Bremsweg wächst mit $v_0^2$ und $m$, fällt mit $F_\mathrm{B}$; Anfahrzeit
//   wächst mit $m$). Vertiefung eine Änderung, Klausurniveau zwei auf einmal mit Schritt „Faktor“.
// Bilder: Kräfte längs der Fahrt als Freikörperbild (Pfeile im Verhältnis der Beträge, Pfeile für v und a daneben) und, wo eine
// Bewegung vorkommt, „Bewegung abspielen“.

const T = String.raw
export const GRUNDGESETZ_PART = 'grundgesetz'
export const GRUNDGESETZ_CARDS = {
  formel: 'phys-grundgesetz',
  bewegung: 'phys-kraft-bewegung',
  widerstand: 'phys-fahrwiderstand',
  faktor: 'phys-kraft-faktor',
} as const

// ---------------------------------------------------------------- Situationen

type Kind = 'kmh' | 'ms'
type MassUnit = 'kg' | 't' | 'g'
type Look = 'vehicle' | 'box' | 'ball'
type DriveKey = 'A' | 'Z' | 'S' | 'K'
type ResistKey = 'fahr' | 'roll' | 'reib' | 'wasser'

const DRIVES: Readonly<Record<DriveKey, { readonly tex: string; readonly nom: string }>> = {
  A: { tex: T`F_\mathrm{A}`, nom: 'die Antriebskraft' },
  Z: { tex: T`F_\mathrm{Z}`, nom: 'die Zugkraft' },
  S: { tex: T`F_\mathrm{S}`, nom: 'die Schubkraft' },
  K: { tex: T`F`, nom: 'die mittlere Kraft' },
}
const RESISTS: Readonly<Record<ResistKey, { readonly tex: string; readonly nom: string; readonly short: string }>> = {
  fahr: { tex: T`F_\mathrm{W}`, nom: 'der Fahrwiderstand (Roll- und Luftwiderstand zusammen)', short: 'der Fahrwiderstand' },
  roll: { tex: T`F_\mathrm{W}`, nom: 'der Rollwiderstand', short: 'der Rollwiderstand' },
  reib: { tex: T`F_\mathrm{R}`, nom: 'die Gleitreibungskraft', short: 'die Gleitreibungskraft' },
  wasser: { tex: T`F_\mathrm{W}`, nom: 'der Wasserwiderstand', short: 'der Wasserwiderstand' },
}
const BRAKE_TEX = T`F_\mathrm{B}`

export type Mover = {
  readonly id: string
  // „Ein Auto“ (Satzanfang), „das Auto“ (im Satz), Fürwort
  readonly who: string
  readonly the: string
  readonly pron: 'er' | 'sie' | 'es'
  readonly verb: string
  readonly where: string
  // Anfahren aus dem Stand als Satzteil nach who; ohne Angabe kein Anfahren
  readonly start?: string
  // Masse in Worten vor dem Zeichen („Masse“, „mit Rad zusammen“)
  readonly massWords?: string
  readonly body: MotionBody
  readonly look: Look
  readonly kind: Kind
  readonly massUnit: MassUnit
  // Massen in massUnit, Geschwindigkeiten in der Einheit der Art, Beschleunigungen und Verzögerungen (Beträge) in m/s²
  readonly masses: readonly number[]
  readonly speeds: readonly number[]
  readonly accels: readonly number[]
  readonly brakes: readonly number[]
  readonly drive: DriveKey
  // Widerstand längs der Fahrt als Anteil der Gewichtskraft
  readonly resist?: { readonly key: ResistKey; readonly shares: readonly number[] }
  // zwei gleichgerichtete Kräfte (Grundlagen): Satz mit {F1} und {F2}
  readonly pair?: string
  // Beschleunigungen beim Anschieben von Hand (sonst die zum Anfahren)
  readonly pushAccels?: readonly number[]
  // rollt nicht sinnvoll aus (Flugzeug: Kilometer weit, länger als jede Bahn)
  readonly noCoast?: true
}

export const MOVERS: readonly Mover[] = [
  { id: 'auto', who: 'Ein Auto', the: 'das Auto', pron: 'es', verb: 'fährt', where: 'auf einer Landstraße', start: 'fährt an einer Ampel aus dem Stand an', body: 'vehicle', look: 'vehicle', kind: 'kmh', massUnit: 'kg', masses: [1100, 1200, 1250, 1400, 1500, 1600, 1800], speeds: [36, 54, 72, 90, 108], accels: [1.5, 2, 2.5, 3], brakes: [4, 5, 6, 7, 8], drive: 'A', resist: { key: 'fahr', shares: [0.02, 0.025, 0.03, 0.04] }, pair: 'Zwei Personen schieben das Auto mit leerer Batterie auf ebener Straße an, eine mit $F_1 = {F1}$, die andere mit $F_2 = {F2}$, beide in Fahrtrichtung.', pushAccels: [0.2, 0.25, 0.3, 0.4] },
  { id: 'lkw', who: 'Ein Lkw', the: 'der Lkw', pron: 'er', verb: 'fährt', where: 'auf der Autobahn', start: 'fährt an einer Baustelle aus dem Stand an', body: 'vehicle', look: 'vehicle', kind: 'kmh', massUnit: 't', masses: [7.5, 12, 18, 24, 40], speeds: [36, 54, 72, 90], accels: [0.5, 0.6, 0.8, 1, 1.2], brakes: [3, 3.5, 4, 4.5, 5], drive: 'A', resist: { key: 'fahr', shares: [0.01, 0.015, 0.02] } },
  { id: 'bus', who: 'Ein Linienbus', the: 'der Bus', pron: 'er', verb: 'fährt', where: 'in der Stadt', start: 'fährt an einer Haltestelle aus dem Stand an', body: 'vehicle', look: 'vehicle', kind: 'kmh', massUnit: 't', masses: [12, 14, 15, 18], speeds: [36, 45, 54], accels: [1, 1.2, 1.5], brakes: [1.5, 2, 2.5, 3], drive: 'A', resist: { key: 'fahr', shares: [0.01, 0.015, 0.02] } },
  { id: 'strassenbahn', who: 'Eine Straßenbahn', the: 'die Straßenbahn', pron: 'sie', verb: 'fährt', where: 'durch die Innenstadt', start: 'fährt an einer Haltestelle aus dem Stand an', body: 'vehicle', look: 'vehicle', kind: 'kmh', massUnit: 't', masses: [30, 35, 40, 45], speeds: [36, 45, 54, 72], accels: [0.8, 1, 1.2], brakes: [1.2, 1.5, 2], drive: 'A', resist: { key: 'fahr', shares: [0.005, 0.008, 0.01] } },
  { id: 'ice', who: 'Ein ICE', the: 'der ICE', pron: 'er', verb: 'fährt', where: 'auf einer Schnellfahrstrecke', start: 'fährt in einem Bahnhof aus dem Stand an', body: 'vehicle', look: 'vehicle', kind: 'kmh', massUnit: 't', masses: [400, 410, 450], speeds: [108, 144, 180, 216, 252], accels: [0.4, 0.5, 0.6], brakes: [0.5, 0.6, 0.8, 1], drive: 'A', resist: { key: 'fahr', shares: [0.003, 0.004, 0.005] } },
  { id: 'gueterzug', who: 'Ein Güterzug', the: 'der Güterzug', pron: 'er', verb: 'fährt', where: 'auf einer Bahnstrecke', start: 'fährt in einem Bahnhof aus dem Stand an', body: 'vehicle', look: 'vehicle', kind: 'kmh', massUnit: 't', masses: [1200, 1500, 1800, 2000], speeds: [36, 54, 72, 90], accels: [0.1, 0.15, 0.2, 0.25], brakes: [0.3, 0.4, 0.5], drive: 'Z', resist: { key: 'fahr', shares: [0.002, 0.003, 0.004] }, pair: 'Eine Lok zieht den Güterzug vorn mit $F_1 = {F1}$, eine zweite schiebt hinten mit $F_2 = {F2}$ nach, beide in Fahrtrichtung.' },
  { id: 'radfahrerin', who: 'Eine Radfahrerin', the: 'die Radfahrerin', pron: 'sie', verb: 'fährt', where: 'auf einem Radweg', start: 'fährt an einer Ampel aus dem Stand los', massWords: 'mit Rad zusammen', body: 'person', look: 'vehicle', kind: 'kmh', massUnit: 'kg', masses: [75, 80, 85, 90], speeds: [18, 27, 36], accels: [0.5, 0.8, 1, 1.2], brakes: [2, 2.5, 3, 3.5], drive: 'A', resist: { key: 'fahr', shares: [0.01, 0.015, 0.02] } },
  { id: 'motorrad', who: 'Ein Motorrad', the: 'das Motorrad', pron: 'es', verb: 'fährt', where: 'auf einer Bundesstraße', start: 'fährt an einer Ampel aus dem Stand an', massWords: 'mit Fahrer zusammen', body: 'vehicle', look: 'vehicle', kind: 'kmh', massUnit: 'kg', masses: [250, 280, 300, 320], speeds: [36, 54, 72, 90, 108], accels: [3, 3.5, 4, 4.5, 5], brakes: [6, 6.5, 7, 7.5, 8], drive: 'A', resist: { key: 'fahr', shares: [0.03, 0.04] } },
  { id: 'flugzeug', who: 'Ein Verkehrsflugzeug', the: 'das Flugzeug', pron: 'es', verb: 'rollt', where: 'auf der Startbahn', start: 'rollt auf der Startbahn aus dem Stand an', body: 'vehicle', look: 'vehicle', kind: 'kmh', massUnit: 't', masses: [60, 65, 70, 75], speeds: [216, 234, 252, 270], accels: [1.8, 2, 2.2, 2.5], brakes: [], drive: 'S', resist: { key: 'fahr', shares: [0.02, 0.03] }, noCoast: true },
  { id: 'landung', who: 'Ein Verkehrsflugzeug', the: 'das Flugzeug', pron: 'es', verb: 'rollt', where: 'nach dem Aufsetzen auf der Landebahn', body: 'vehicle', look: 'vehicle', kind: 'kmh', massUnit: 't', masses: [60, 65, 70, 75], speeds: [216, 234, 252, 270], accels: [], brakes: [2, 2.5, 3], drive: 'S', resist: { key: 'fahr', shares: [0.02, 0.03] }, noCoast: true },
  { id: 'gabelstapler', who: 'Ein Gabelstapler', the: 'der Gabelstapler', pron: 'er', verb: 'fährt', where: 'durch eine Lagerhalle', start: 'fährt aus dem Stand an', body: 'vehicle', look: 'vehicle', kind: 'ms', massUnit: 'kg', masses: [2500, 3000, 3500, 4000], speeds: [2, 2.5, 3, 4], accels: [0.5, 0.8, 1], brakes: [1, 1.5, 2], drive: 'A', resist: { key: 'roll', shares: [0.02, 0.03] } },
  { id: 'lagerroboter', who: 'Ein Lagerroboter', the: 'der Lagerroboter', pron: 'er', verb: 'fährt', where: 'durch ein Hochregallager', start: 'fährt aus dem Stand an', body: 'object', look: 'box', kind: 'ms', massUnit: 'kg', masses: [300, 400, 500, 600], speeds: [1, 1.5, 2, 2.5], accels: [0.5, 0.8, 1, 1.2], brakes: [0.8, 1, 1.5, 2], drive: 'A', resist: { key: 'roll', shares: [0.01, 0.02] } },
  { id: 'einkaufswagen', who: 'Ein Einkaufswagen', the: 'der Einkaufswagen', pron: 'er', verb: 'rollt', where: 'durch einen Supermarkt', start: 'wird aus dem Stand angeschoben', massWords: 'beladen', body: 'object', look: 'box', kind: 'ms', massUnit: 'kg', masses: [15, 20, 25, 30], speeds: [1, 1.2, 1.5, 2], accels: [0.5, 0.8, 1, 1.2], brakes: [1, 1.5, 2], drive: 'S', resist: { key: 'roll', shares: [0.02, 0.03, 0.05] }, pair: 'Ein Kind zieht den Einkaufswagen vorn mit $F_1 = {F1}$, ein Erwachsener schiebt hinten mit $F_2 = {F2}$, beide in dieselbe Richtung.' },
  { id: 'schlitten', who: 'Ein Schlitten mit einem Kind', the: 'der Schlitten', pron: 'er', verb: 'gleitet', where: 'über eine vereiste Fläche', start: 'wird an einem waagrechten Seil aus dem Stand angezogen', massWords: 'mit Kind zusammen', body: 'object', look: 'box', kind: 'ms', massUnit: 'kg', masses: [25, 30, 35, 40], speeds: [1, 1.5, 2, 2.5], accels: [0.3, 0.5, 0.8, 1], brakes: [], drive: 'Z', resist: { key: 'reib', shares: [0.05, 0.08, 0.1] }, pair: 'Zwei Kinder ziehen den Schlitten an zwei waagrechten Seilen in dieselbe Richtung, eines mit $F_1 = {F1}$, das andere mit $F_2 = {F2}$.' },
  { id: 'puck', who: 'Ein Eishockeypuck', the: 'der Puck', pron: 'er', verb: 'gleitet', where: 'über das Eis', start: 'liegt still auf dem Eis und wird von einem Schläger getroffen', body: 'object', look: 'box', kind: 'ms', massUnit: 'g', masses: [160, 165, 170], speeds: [20, 25, 30, 35, 40], accels: [800, 1000, 1250, 1500, 2000], brakes: [], drive: 'K' },
  { id: 'fussball', who: 'Ein Fußball', the: 'der Ball', pron: 'er', verb: 'fliegt', where: 'über das Feld', start: 'liegt beim Elfmeter still und wird geschossen', body: 'ball', look: 'ball', kind: 'ms', massUnit: 'g', masses: [410, 420, 430, 450], speeds: [20, 25, 30], accels: [2000, 2500, 3000], brakes: [], drive: 'K' },
  { id: 'motorboot', who: 'Ein Motorboot', the: 'das Motorboot', pron: 'es', verb: 'fährt', where: 'über einen See', start: 'legt am Steg ab und fährt aus dem Stand an', body: 'vehicle', look: 'box', kind: 'kmh', massUnit: 'kg', masses: [600, 800, 1000, 1200], speeds: [18, 27, 36], accels: [0.8, 1, 1.2, 1.5], brakes: [], drive: 'A', resist: { key: 'wasser', shares: [0.03, 0.05, 0.08] } },
  { id: 'rennwagen', who: 'Ein Rennwagen', the: 'der Rennwagen', pron: 'er', verb: 'fährt', where: 'auf einer Rennstrecke', start: 'startet aus dem Stand', massWords: 'mit Fahrerin zusammen', body: 'vehicle', look: 'vehicle', kind: 'kmh', massUnit: 'kg', masses: [740, 760, 800], speeds: [108, 144, 180, 216], accels: [6, 7, 8, 9, 10], brakes: [10, 12, 14, 15], drive: 'A', resist: { key: 'fahr', shares: [0.05, 0.08] } },
  { id: 'laufkatze', who: 'Die Laufkatze eines Hallenkrans', the: 'die Laufkatze', pron: 'sie', verb: 'fährt', where: 'unter der Hallendecke', start: 'fährt mit ihrer Last aus dem Stand an', massWords: 'mit Last zusammen', body: 'object', look: 'box', kind: 'ms', massUnit: 'kg', masses: [500, 800, 1200, 1500], speeds: [0.5, 0.8, 1, 1.25], accels: [0.2, 0.25, 0.3, 0.4], brakes: [0.2, 0.25, 0.3, 0.4, 0.5], drive: 'A', resist: { key: 'roll', shares: [0.005, 0.01] } },
]

const MASS_FACTOR: Readonly<Record<MassUnit, number>> = { kg: 1, t: 1000, g: 0.001 }
const toSi = (speed: number, kind: Kind) => (kind === 'kmh' ? speed / 3.6 : speed)
const SPEED_UNIT: Readonly<Record<Kind, string>> = { kmh: 'km/h', ms: 'm/s' }
const massKg = (mv: Mover, m: number) => m * MASS_FACTOR[mv.massUnit]
const canStart = (mv: Mover) => mv.start !== undefined && mv.accels.length > 0
const canBrake = (mv: Mover) => mv.brakes.length > 0

// ---------------------------------------------------------------- Zahlen

// gut lesbar: höchstens drei gültige Ziffern und höchstens drei Nachkommastellen
export const readable = (x: number) => x > 0 && Math.abs(Number(x.toPrecision(3)) - x) <= 1e-9 * x && Math.abs(Number(x.toFixed(3)) - x) <= 1e-9 * Math.max(1, x)
// auf zwei gültige Ziffern runden
const two = (x: number) => Number(x.toPrecision(2))
// gefällige Zahlen 1; 1,2; 1,5; 2; 2,5; 3; 4; 5; 6; 8 mal Zehnerpotenzen im Bereich [lo, hi]
function niceIn(lo: number, hi: number): number[] {
  const out: number[] = []
  for (let e = -3; e <= 4; e++) for (const d of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8]) {
    const x = Number((d * 10 ** e).toPrecision(3))
    if (x >= lo && x <= hi) out.push(x)
  }
  return out
}

// Kraft als Angabe oder Ergebnis: ab 10 kN in kN
const forceUnit = (si: number) => (Math.abs(si) >= 1e4 ? 'kN' : 'N')
const UNIT_FACTOR: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, t: 1000, g: 0.001, 'm/s^2': 1, s: 1, m: 1 }
const givenForce = (si: number) => givenLatex(si / UNIT_FACTOR[forceUnit(si)], forceUnit(si), 2)
const givenMass = (mv: Mover, m: number) => givenLatex(m, mv.massUnit, 2)
const givenSpeed = (mv: Mover, v: number) => givenLatex(v, SPEED_UNIT[mv.kind], 2)

const OPTIONS: Readonly<Record<string, readonly string[]>> = {
  N: ['N', 'kN', 'kg', 'm/s^2'],
  kN: ['kN', 'N', 'kg', 'm/s^2'],
  kg: ['kg', 't', 'g', 'N'],
  t: ['t', 'kg', 'N'],
  g: ['g', 'kg', 'N'],
  'm/s^2': ['m/s^2', 'm/s', 'N'],
  s: FREE_UNITS.s,
  m: FREE_UNITS.m,
}

// ---------------------------------------------------------------- Bilder

const LOOKS: Readonly<Record<Look, { readonly parts: readonly SceneProp[]; readonly half: number; readonly cy: number; readonly top: number; readonly lane: number }>> = {
  vehicle: {
    parts: [
      { kind: 'wheel', center: { x: -36, y: 12 }, r: 12 },
      { kind: 'wheel', center: { x: 36, y: 12 }, r: 12 },
      { kind: 'box', center: { x: 0, y: 40 }, w: 120, h: 32, angle: 0, main: true },
    ],
    half: 60,
    cy: 40,
    top: 56,
    lane: 8,
  },
  box: { parts: [{ kind: 'box', center: { x: 0, y: 24 }, w: 76, h: 48, angle: 0, main: true }], half: 38, cy: 24, top: 48, lane: 10 },
  ball: { parts: [{ kind: 'ball', center: { x: 0, y: 18 }, r: 18, main: true }], half: 18, cy: 18, top: 36, lane: 8 },
}

export type Push = { readonly id: string; readonly tex: string; readonly size: number; readonly dir: 1 | -1; readonly tone: ArrowTone }

const LONGEST = 72
const SHORTEST = 24
export const pushLength = (p: Push, pushes: readonly Push[]) => Math.max(SHORTEST, (p.size / Math.max(...pushes.map((x) => x.size))) * LONGEST)

// Kräfte längs der Fahrt am Körper (nach rechts = Fahrtrichtung), dazu die Pfeile für v und a (keine Kräfte). Kräfte in dieselbe
// Richtung stehen übereinander.
export function forceFigure(mv: Mover, pushes: readonly Push[], accel: 1 | -1 | 0): ForceFigure {
  const look = LOOKS[mv.look]
  const props: SceneProp[] = [{ kind: 'floor', y: 0, x0: -look.half - 100, x1: look.half + 100 }, ...look.parts]
  const arrows = ([1, -1] as const).flatMap((d) => {
    const same = pushes.filter((p) => p.dir === d)
    return same.map((p, i) => ({
      id: p.id,
      tex: p.tex,
      from: { x: d * look.half, y: look.cy + (same.length === 1 ? 0 : (i - (same.length - 1) / 2) * 2 * look.lane) },
      angle: d === 1 ? 0 : 180,
      length: pushLength(p, pushes),
      tone: p.tone,
    }))
  })
  // der Boden als Hindernis für die Namen (sonst stünde ein Name unter dem unteren Pfeil auf der Schraffur)
  const floor = { center: { x: 0, y: -8 }, w: 2 * look.half + 400, h: 16, angle: 0 }
  const placed = placeLabels(arrows, [...bodiesOf(props), floor])
  const motion: SceneProp[] = [{ kind: 'motion', from: { x: -17, y: look.top + 20 }, angle: 0, length: 34, tex: 'v', label: { x: 25, y: look.top + 20 } }]
  if (accel !== 0) motion.push({ kind: 'motion', from: { x: 17 * -accel, y: look.top + 44 }, angle: accel === 1 ? 0 : 180, length: 34, tex: 'a', label: { x: 25 * accel, y: look.top + 44 } })
  const all = placeMotion([...props, ...motion], placed)
  return { props: all, arrows: placed, view: viewOf(all, placed), body: mv.the }
}

const ALONG = 'Gezeichnet sind die Kräfte längs der Fahrt; senkrecht dazu heben sich Gewichtskraft und Normalkraft auf.'

// „Bewegung abspielen“: gleichmäßig beschleunigt (a > 0) oder gebremst (a < 0) über duration
export function motionFigure(mv: Mover, v0: number, a: number, duration: number, words: string): MotionFigure {
  const kmh = mv.kind === 'kmh'
  const s = v0 * duration + 0.5 * a * duration * duration
  return {
    body: mv.body,
    name: mv.the,
    pieces: chainPieces({ t: 0, x: 0 }, [{ duration, v: v0, a }]),
    xUnit: 'm',
    tUnit: 's',
    vUnit: kmh ? 'km/h' : 'm/s',
    vFactor: kmh ? 3.6 : 1,
    aUnit: 'm/s^2',
    aFactor: 1,
    marks: [
      { at: 0, label: 'Start' },
      { at: s, label: `${valueText(s)} m` },
    ],
    words: `Bewegung abspielen: ${words}`,
    caption:
      a < 0
        ? T`Die resultierende Kraft zeigt gegen die Fahrt, also auch $a$: Die $v$-$t$-Gerade fällt mit der Steigung $a = \frac{F_\mathrm{res}}{m}$, die Fläche darunter ist der Weg.`
        : T`Die resultierende Kraft zeigt in Fahrtrichtung, also auch $a$: Die $v$-$t$-Gerade steigt mit der Steigung $a = \frac{F_\mathrm{res}}{m}$, die Fläche darunter ist der Weg.`,
  }
}

// ---------------------------------------------------------------- Bausteine der Schritte

// Werte in SI: Masse, Kräfte, Geschwindigkeiten, Zeit, Weg; a ist der Betrag
type Q = { readonly m: number; readonly a: number; readonly F: number; readonly Fw: number; readonly v: number; readonly v0: number; readonly t: number; readonly s: number }
type Fx = { readonly tex: string; readonly f: (q: Q) => number }
type AltFx = Fx & { readonly rule: string }

const alike = (a: number, b: number) => Math.abs(a - b) <= 0.01 * Math.max(Math.abs(a), Math.abs(b), 1e-12)
const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((c) => c.errorRuleId === rule))

// Antworten aus Formeln: falsche nur, wo sie mit den Werten etwas anderes ergeben
function formulaChoices(rng: Rng, right: Fx, alts: readonly AltFx[], q: Q, focus: string | undefined) {
  const r = right.f(q)
  const kept = alts.filter((a) => Number.isFinite(a.f(q)) && a.f(q) > 0 && !alike(a.f(q), r))
  return { choices: textChoices(rng, `$${right.tex}$`, kept.map((a) => ({ rule: a.rule, content: `$${a.tex}$` })), focus), kept }
}

// Einheitenfehler beim Einsetzen: dieselbe richtige Formel mit falsch umgerechneten Angaben
type Slips = { readonly kmh: boolean; readonly mass: MassUnit | null; readonly kN: readonly ('F' | 'Fw')[] }
function slipWrongs(f: (q: Q) => number, q: Q, slips: Slips): Wrong[] {
  const out: Wrong[] = []
  if (slips.kmh) {
    out.push({ rule: 'phys-bew-nicht-umgerechnet', value: f({ ...q, v: q.v * 3.6, v0: q.v0 * 3.6 }) })
    out.push({ rule: 'phys-bew-kmh-mal', value: f({ ...q, v: q.v * 12.96, v0: q.v0 * 12.96 }) })
  }
  if (slips.mass && slips.mass !== 'kg') out.push({ rule: 'phys-kb-masse-nicht-kg', value: f({ ...q, m: q.m / MASS_FACTOR[slips.mass] }) })
  if (slips.kN.length > 0) out.push({ rule: 'phys-vorsatz-nicht-umgerechnet', value: f({ ...q, F: slips.kN.includes('F') ? q.F / 1000 : q.F, Fw: slips.kN.includes('Fw') ? q.Fw / 1000 : q.Fw }) })
  return out
}

type NumberSpec = { id: string; title: string; question: string; sym: string; si: number; unit: string; wrongs: readonly Wrong[]; hint: string; detailed: string; cards: readonly string[]; focus: string | undefined }

// Schritt mit einer Zahl als Antwort: Werte in SI, angezeigt in unit. kept: falsche Werte (in SI), die als Antwort dastehen;
// nur sie werden in späteren Schritten weitergerechnet
function numberStep(rng: Rng, o: NumberSpec, free: boolean): { step: GuidedStep; kept: Wrong[] } {
  const k = UNIT_FACTOR[o.unit]
  const show = (y: number) => T`${o.sym} = ${qtyLatex(y, o.unit)}`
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
      ...(free ? { numeric: numericOf(o.si / k, kept, o.unit, OPTIONS[o.unit] ?? null) } : {}),
    },
    kept: shown.map((w) => ({ ...w, value: w.value * k })),
  }
}

// Ergebnis-Schritt mit Zahl (der letzte, auch frei)
const resultStep = (rng: Rng, o: NumberSpec): GuidedStep => numberStep(rng, o, true).step
// Zwischenergebnis mit Zahl
const valueStep = (rng: Rng, o: NumberSpec) => numberStep(rng, o, false)

const outUnitOf = (sym: 'F' | 'm' | 'a' | 't' | 's', si: number, mv: Mover) => (sym === 'F' ? forceUnit(si) : sym === 'm' ? mv.massUnit : sym === 'a' ? 'm/s^2' : sym)

// ---------------------------------------------------------------- Grundlagen: F = m a in SI

type BasicVariant = 'F' | 'a' | 'm' | 'res-gegen' | 'res-mit'
type Mode = 'an' | 'brems'

const BASIC_FORMULAS: Readonly<Record<'F' | 'a' | 'm', (fs: string, as: string) => { right: Fx; alts: readonly AltFx[] }>> = {
  F: (fs, as) => ({
    right: { tex: T`${fs} = m\,${as}`, f: (q) => q.m * q.a },
    alts: [
      { rule: 'phys-kb-mal-geteilt', tex: T`${fs} = \frac{m}{${as}}`, f: (q) => q.m / q.a },
      { rule: 'phys-kb-kehrwert', tex: T`${fs} = \frac{${as}}{m}`, f: (q) => q.a / q.m },
      { rule: 'phys-kb-g-eingemischt', tex: T`${fs} = m\,g`, f: (q) => q.m * G },
    ],
  }),
  a: (fs, as) => ({
    right: { tex: T`${as} = \frac{${fs}}{m}`, f: (q) => q.F / q.m },
    alts: [
      { rule: 'phys-kb-kehrwert', tex: T`${as} = \frac{m}{${fs}}`, f: (q) => q.m / q.F },
      { rule: 'phys-kb-mal-geteilt', tex: T`${as} = ${fs}\,m`, f: (q) => q.F * q.m },
      { rule: 'phys-kb-g-eingemischt', tex: T`${as} = \frac{${fs}}{m\,g}`, f: (q) => q.F / (q.m * G) },
    ],
  }),
  m: (fs, as) => ({
    right: { tex: T`m = \frac{${fs}}{${as}}`, f: (q) => q.F / q.a },
    alts: [
      { rule: 'phys-kb-kehrwert', tex: T`m = \frac{${as}}{${fs}}`, f: (q) => q.a / q.F },
      { rule: 'phys-kb-mal-geteilt', tex: T`m = ${fs}\,${as}`, f: (q) => q.F * q.a },
      { rule: 'phys-kb-g-eingemischt', tex: T`m = \frac{${fs}}{g}`, f: (q) => q.F / G },
    ],
  }),
}

const NAME_OF = { F: 'die Kraft', a: 'die Beschleunigung', m: 'die Masse' } as const
const NAME_DAT = { F: 'der Kraft', a: 'der Beschleunigung', m: 'der Masse' } as const

export const KB_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-kb-mal-geteilt', 'phys-kb-kehrwert', 'phys-kb-g-eingemischt', 'phys-kb-gegen-addiert', 'phys-kb-mit-abgezogen', 'phys-kb-kraft-vergessen'],
  2: ['phys-kb-mal-geteilt', 'phys-kb-kehrwert', 'phys-kb-g-eingemischt', 'phys-kb-masse-nicht-kg', 'phys-vorsatz-nicht-umgerechnet', 'phys-bew-nicht-umgerechnet', 'phys-bew-kmh-mal', 'phys-bew-kehrwert', 'phys-bew-mal-statt-geteilt', 'phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen', 'phys-bew-ohne-v0', 'phys-bew-differenz-quadrat'],
  3: ['phys-kb-gegen-addiert', 'phys-kb-kraft-vergessen', 'phys-fk-res-null', 'phys-kb-widerstand-falsch', 'phys-kb-masse-vergessen', 'phys-kb-kehrwert', 'phys-kb-grenzfall', 'phys-kb-masse-nicht-kg', 'phys-vorsatz-nicht-umgerechnet', 'phys-bew-nicht-umgerechnet', 'phys-bew-kmh-mal', 'phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen', 'phys-bew-kehrwert'],
  4: [],
  5: [],
}

// in den Grundlagen Massen nur bis 50 t (sonst sehr große Zahlen in kg)
const basicMover = (mv: Mover) => Math.max(...mv.masses) * MASS_FACTOR[mv.massUnit] <= 50000

function basicTask(rng: Rng, ref: TaskRef, focus: string | undefined, mv: Mover, variant: BasicVariant, mode: Mode): PhysCalc | null {
  const m = massKg(mv, rng.pick(mv.masses))
  const brake = mode === 'brems'
  const a = rng.pick(brake ? mv.brakes : variant === 'res-mit' && mv.pushAccels ? mv.pushAccels : mv.accels)
  const mTex = givenLatex(m, 'kg', 3)
  const massPart = `${mv.massWords ?? 'Masse'} $m = ${mTex}$`
  const drive = DRIVES[mv.drive]
  const steps: GuidedStep[] = []
  let note: string
  let figure: ForceFigure
  let result: { sym: string; si: number; unit: string }
  let instruction: string
  if (variant === 'F' || variant === 'a' || variant === 'm') {
    const F = m * a
    if (!readable(F) || F > 1e5) return null
    const fs = brake ? BRAKE_TEX : drive.tex
    const as = brake ? '|a|' : 'a'
    const q: Q = { m, a, F, Fw: 0, v: 0, v0: 0, t: 0, s: 0 }
    const { right, alts } = BASIC_FORMULAS[variant](fs, as)
    const forceName = brake ? 'die Bremskraft' : drive.nom
    const aTex = givenLatex(a, 'm/s^2', 3)
    const FTex = givenLatex(F, 'N', 2)
    const intro = brake ? `${mv.who} (${massPart}) ${mv.verb} ${mv.where} und bremst gleichmäßig` : `${mv.who} (${massPart}) ${mv.start} und beschleunigt gleichmäßig`
    const only = 'Andere Kräfte längs der Bewegung kannst du vernachlässigen.'
    if (variant === 'F') note = brake ? `${intro} mit der Verzögerung $|a| = ${aTex}$. ${only} Wie groß ist die Bremskraft?` : `${intro} mit $a = ${aTex}$. ${only} Wie groß ist ${forceName}?`
    else if (variant === 'a') note = brake ? `${mv.who} (${massPart}) ${mv.verb} ${mv.where} und bremst mit der Bremskraft $${BRAKE_TEX} = ${FTex}$. ${only} Wie groß ist die Verzögerung?` : `${mv.who} (${massPart}) ${mv.start}; ${forceName} beträgt $${drive.tex} = ${FTex}$. ${only} Wie groß ist die Beschleunigung?`
    else note = brake ? `${mv.who} ${mv.verb} ${mv.where} und bremst mit der Bremskraft $${BRAKE_TEX} = ${FTex}$ gleichmäßig, die Verzögerung beträgt $|a| = ${aTex}$. ${only} Welche Masse hat ${mv.the}?` : `${mv.who} ${mv.start} und beschleunigt gleichmäßig mit $a = ${aTex}$; ${forceName} beträgt $${drive.tex} = ${FTex}$. ${only} Welche Masse hat ${mv.the}?`
    const want = variant
    const sym = want === 'F' ? fs : want === 'a' ? as : 'm'
    const unit = want === 'F' ? 'N' : want === 'a' ? 'm/s^2' : 'kg'
    const fc = formulaChoices(rng, right, alts, q, focus)
    const gotten = { F: `$${fs}$`, a: `$${as}$`, m: '$m$' }
    const known = (['F', 'a', 'm'] as const).filter((x) => x !== want).map((x) => gotten[x])
    steps.push({
      id: 'formel',
      title: 'Formel wählen',
      question: `Gegeben sind ${known.join(' und ')}. Welche Formel liefert ${NAME_OF[want]}?`,
      choices: fc.choices,
      hint: T`Das 2. Axiom: Die resultierende Kraft ist Masse mal Beschleunigung, $F = m\,a$. Stelle nach der gesuchten Größe um und prüfe die Einheit: $1\,\mathrm{N} = 1\,\mathrm{kg{\cdot}m/s^2}$.`,
      explanation: {
        detailed: T`Nach dem 2. Axiom gilt ${brake ? T`für die Beträge $${BRAKE_TEX} = m\,|a|$` : T`$${drive.tex} = m\,a$`}, wenn ${forceName} die einzige Kraft längs der Bewegung ist. Nach ${NAME_DAT[want]} umgestellt: $${right.tex}$.`,
        short: `$${right.tex}$`,
      },
      established: right.tex,
      cards: [GRUNDGESETZ_CARDS.formel],
    })
    const value = right.f(q)
    const shown = fc.kept.map((alt) => ({ rule: alt.rule, value: alt.f(q) }))
    const values = known.map((x) => (x === '$m$' ? `$m = ${mTex}$` : x === `$${fs}$` ? `$${fs} = ${FTex}$` : `$${as} = ${aTex}$`)).join(' und ')
    steps.push(
      resultStep(rng, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: `Setze ein: Wie groß ist ${want === 'F' ? forceName : want === 'a' ? (brake ? 'die Verzögerung' : 'die Beschleunigung') : 'die Masse'}?`,
        sym,
        si: value,
        unit,
        wrongs: shown,
        hint: T`Setze die Werte mit Einheiten in $${right.tex}$ ein. $1\,\mathrm{N} = 1\,\mathrm{kg{\cdot}m/s^2}$, also $\frac{\mathrm{N}}{\mathrm{kg}} = \mathrm{m/s^2}$ und $\frac{\mathrm{N}}{\mathrm{m/s^2}} = \mathrm{kg}$.`,
        detailed: T`Mit ${values} in $${right.tex}$: $${sym} = ${qtyLatex(value, unit)}$.`,
        cards: [GRUNDGESETZ_CARDS.formel],
        focus,
      }),
    )
    figure = forceFigure(mv, [{ id: 'f', tex: fs, size: F, dir: brake ? -1 : 1, tone: brake ? 'b' : 'a' }], brake ? -1 : 1)
    result = { sym, si: value, unit }
    instruction = 'Kraft, Masse und Beschleunigung'
  } else {
    if (!mv.resist && variant === 'res-gegen') return null
    const res = mv.resist ? RESISTS[mv.resist.key] : null
    let f1: Push
    let f2: Push
    let netDir: 1 | -1
    let sumRight: number
    const swrongs: Wrong[] = []
    let ansatz: string
    let pairText: string
    if (variant === 'res-gegen') {
      const Fw = two(rng.pick(mv.resist!.shares) * m * G)
      const Fa = Fw + m * a
      if (!readable(Fa) || !readable(Fw) || Fa > 1e5) return null
      f1 = { id: 'fa', tex: drive.tex, size: Fa, dir: 1, tone: 'a' }
      f2 = { id: 'fw', tex: res!.tex, size: Fw, dir: -1, tone: 'b' }
      netDir = 1
      sumRight = Fa - Fw
      swrongs.push({ rule: 'phys-kb-gegen-addiert', value: Fa + Fw }, { rule: 'phys-kb-kraft-vergessen', value: Fa })
      ansatz = T`F_\mathrm{res} = ${drive.tex} - ${res!.tex}`
      pairText = `${mv.who} (${massPart}) ${mv.start}. Dabei wirkt ${drive.nom} $${drive.tex} = ${givenLatex(Fa, 'N', 2)}$ in Fahrtrichtung, dagegen ${res!.nom} $${res!.tex} = ${givenLatex(Fw, 'N', 2)}$. Wie groß ist die Beschleunigung?`
    } else if (mode === 'brems') {
      if (!res) return null
      const Fw = two(rng.pick(mv.resist!.shares) * m * G)
      const Fb = m * a - Fw
      if (!(Fb > Fw) || !readable(Fb) || !readable(Fw) || Fb > 1e5) return null
      f1 = { id: 'fb', tex: BRAKE_TEX, size: Fb, dir: -1, tone: 'b' }
      f2 = { id: 'fw', tex: res.tex, size: Fw, dir: -1, tone: 'c' }
      netDir = -1
      sumRight = Fb + Fw
      swrongs.push({ rule: 'phys-kb-mit-abgezogen', value: Fb - Fw }, { rule: 'phys-kb-kraft-vergessen', value: Fb })
      ansatz = T`F_\mathrm{res} = ${BRAKE_TEX} + ${res.tex}`
      pairText = `${mv.who} (${massPart}) ${mv.verb} ${mv.where} und bremst. Die Bremskraft beträgt $${BRAKE_TEX} = ${givenLatex(Fb, 'N', 2)}$, dazu bremst ${res.nom} mit $${res.tex} = ${givenLatex(Fw, 'N', 2)}$. Wie groß ist die Verzögerung?`
    } else {
      if (!mv.pair) return null
      const total = m * a
      const share = rng.pick([0.3, 0.4, 0.6, 0.7])
      const F1 = two(total * share)
      const F2 = total - F1
      if (!readable(F1) || !readable(F2) || !readable(total) || Math.abs(F1 - F2) < 0.15 * total) return null
      f1 = { id: 'f1', tex: 'F_1', size: F1, dir: 1, tone: 'a' }
      f2 = { id: 'f2', tex: 'F_2', size: F2, dir: 1, tone: 'c' }
      netDir = 1
      sumRight = total
      swrongs.push({ rule: 'phys-kb-mit-abgezogen', value: Math.abs(F1 - F2) }, { rule: 'phys-kb-kraft-vergessen', value: Math.max(F1, F2) })
      ansatz = T`F_\mathrm{res} = F_1 + F_2`
      pairText = `${mv.pair.replace('{F1}', givenLatex(F1, 'N', 2)).replace('{F2}', givenLatex(F2, 'N', 2))} ${cap(mv.the)} hat ${mv.massWords ? `${mv.massWords} ` : ''}die Masse $m = ${mTex}$; die Reibung kannst du vernachlässigen. Wie groß ist die Beschleunigung?`
    }
    note = pairText
    const dirWord = netDir === 1 ? 'in Fahrtrichtung' : 'gegen die Fahrtrichtung'
    const fig = forceFigure(mv, [f1, f2], netDir)
    const res1 = valueStep(rng, {
      id: 'resultierende',
      title: 'Resultierende Kraft',
      question: `Beide Kräfte wirken längs derselben Geraden. Wie groß ist die resultierende Kraft längs der Bewegung?`,
      sym: T`F_\mathrm{res}`,
      si: sumRight,
      unit: 'N',
      wrongs: swrongs,
      hint: 'Kräfte in dieselbe Richtung addieren sich, Kräfte in Gegenrichtung ziehen sich ab. Zeichne beide als Pfeile längs der Fahrt.',
      detailed: T`$${ansatz} = ${qtyLatex(sumRight, 'N')}$, ${dirWord}. ${f1.dir === f2.dir ? 'Beide zeigen in dieselbe Richtung, also addieren sie sich.' : 'Sie zeigen in entgegengesetzte Richtungen, also zieht man ab.'}`,
      cards: [GRUNDGESETZ_CARDS.formel],
      focus,
    })
    steps.push({ ...res1.step, forces: fig })
    const carried: Wrong[] = res1.kept.map((w) => ({ rule: w.rule, value: w.value / m }))
    const as = netDir === -1 ? '|a|' : 'a'
    steps.push(
      resultStep(rng, {
        id: 'einsetzen',
        title: 'Beschleunigung',
        question: `Wie groß ist ${netDir === -1 ? 'die Verzögerung' : 'die Beschleunigung'}?`,
        sym: as,
        si: a,
        unit: 'm/s^2',
        wrongs: [...carried, { rule: 'phys-kb-kehrwert', value: m / sumRight }, { rule: 'phys-kb-g-eingemischt', value: sumRight / (m * G) }],
        hint: T`Das 2. Axiom: $F_\mathrm{res} = m\,a$, also $a = \frac{F_\mathrm{res}}{m}$.`,
        detailed: T`$${as} = \frac{F_\mathrm{res}}{m} = \frac{${qtyLatex(sumRight, 'N')}}{${mTex}} = ${qtyLatex(a, 'm/s^2')}$.`,
        cards: [GRUNDGESETZ_CARDS.formel],
        focus,
      }),
    )
    figure = fig
    result = { sym: as, si: a, unit: 'm/s^2' }
    instruction = 'Resultierende Kraft und Beschleunigung'
  }
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && KB_LEVEL_RULES[1].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction,
      note,
      steps,
      cards: [GRUNDGESETZ_CARDS.formel],
      answerLabel: result.sym,
      resultLatex: T`${result.sym} = ${qtyLatex(result.si / UNIT_FACTOR[result.unit], result.unit)}`,
      resultForces: figure,
      resultText: ALONG,
    },
    form: `kb:1:${variant}:${mode}`,
    substance: mv.id,
  }
}

// ---------------------------------------------------------------- Vertiefung: Kraft und Bewegung

type By = 't' | 's'
type DeepVariant = 'kraft' | 'masse' | 'bewegung'

// Beschleunigung (Betrag) aus der Bewegung: Formel je Fall
function accelFormula(by: By, brake: boolean, v0Zero: boolean, vZero: boolean): { right: Fx; alts: AltFx[] } {
  // beim Bremsen: v0 > v, Betrag
  const hi = brake ? 'v_0' : 'v'
  const lo = brake ? 'v' : 'v_0'
  const hiF = (q: Q) => (brake ? q.v0 : q.v)
  const loF = (q: Q) => (brake ? q.v : q.v0)
  const zero = brake ? vZero : v0Zero
  const as = brake ? '|a|' : 'a'
  if (by === 't') {
    const d = zero ? hi : T`${hi} - ${lo}`
    const dF = (q: Q) => hiF(q) - loF(q)
    const alts: AltFx[] = [
      { rule: 'phys-bew-kehrwert', tex: T`${as} = \frac{t}{${d}}`, f: (q) => q.t / dF(q) },
      { rule: 'phys-bew-mal-statt-geteilt', tex: zero ? T`${as} = ${hi}\,t` : T`${as} = (${d})\,t`, f: (q) => dF(q) * q.t },
    ]
    if (!zero) alts.push({ rule: 'phys-bew-ohne-v0', tex: T`${as} = \frac{${hi}}{t}`, f: (q) => hiF(q) / q.t })
    return { right: { tex: T`${as} = \frac{${d}}{t}`, f: (q) => dF(q) / q.t }, alts }
  }
  const d = zero ? T`${hi}^2` : T`${hi}^2 - ${lo}^2`
  const dF = (q: Q) => hiF(q) ** 2 - loF(q) ** 2
  const alts: AltFx[] = [
    { rule: 'phys-bew-halb-vergessen', tex: T`${as} = \frac{${d}}{s}`, f: (q) => dF(q) / q.s },
    { rule: 'phys-bew-kehrwert', tex: T`${as} = \frac{2\,s}{${d}}`, f: (q) => (2 * q.s) / dF(q) },
  ]
  if (zero) alts.push({ rule: 'phys-bew-quadrat-vergessen', tex: T`${as} = \frac{${hi}}{2\,s}`, f: (q) => hiF(q) / (2 * q.s) })
  else {
    alts.push({ rule: 'phys-bew-differenz-quadrat', tex: T`${as} = \frac{(${hi} - ${lo})^2}{2\,s}`, f: (q) => (hiF(q) - loF(q)) ** 2 / (2 * q.s) })
    alts.push({ rule: 'phys-bew-ohne-v0', tex: T`${as} = \frac{${hi}^2}{2\,s}`, f: (q) => hiF(q) ** 2 / (2 * q.s) })
  }
  return { right: { tex: T`${as} = \frac{${d}}{2\,s}`, f: (q) => dF(q) / (2 * q.s) }, alts }
}

// gesuchte Zeit oder Strecke aus der Beschleunigung (Betrag)
function motionFormula(by: By, brake: boolean, v0Zero: boolean, vZero: boolean): { right: Fx; alts: AltFx[] } {
  const hi = brake ? 'v_0' : 'v'
  const lo = brake ? 'v' : 'v_0'
  const hiF = (q: Q) => (brake ? q.v0 : q.v)
  const loF = (q: Q) => (brake ? q.v : q.v0)
  const zero = brake ? vZero : v0Zero
  const as = brake ? '|a|' : 'a'
  if (by === 't') {
    const d = zero ? hi : T`${hi} - ${lo}`
    const dF = (q: Q) => hiF(q) - loF(q)
    const alts: AltFx[] = [
      { rule: 'phys-bew-kehrwert', tex: T`t = \frac{${as}}{${d}}`, f: (q) => q.a / dF(q) },
      { rule: 'phys-bew-mal-statt-geteilt', tex: zero ? T`t = ${hi}\,${as}` : T`t = (${d})\,${as}`, f: (q) => dF(q) * q.a },
    ]
    if (!zero) alts.push({ rule: 'phys-bew-ohne-v0', tex: T`t = \frac{${hi}}{${as}}`, f: (q) => hiF(q) / q.a })
    return { right: { tex: T`t = \frac{${d}}{${as}}`, f: (q) => dF(q) / q.a }, alts }
  }
  const d = zero ? T`${hi}^2` : T`${hi}^2 - ${lo}^2`
  const dF = (q: Q) => hiF(q) ** 2 - loF(q) ** 2
  const alts: AltFx[] = [
    { rule: 'phys-bew-halb-vergessen', tex: T`s = \frac{${d}}{${as}}`, f: (q) => dF(q) / q.a },
    { rule: 'phys-bew-kehrwert', tex: T`s = \frac{2\,${as}}{${d}}`, f: (q) => (2 * q.a) / dF(q) },
  ]
  if (zero) alts.push({ rule: 'phys-bew-quadrat-vergessen', tex: T`s = \frac{${hi}}{2\,${as}}`, f: (q) => hiF(q) / (2 * q.a) })
  else {
    alts.push({ rule: 'phys-bew-differenz-quadrat', tex: T`s = \frac{(${hi} - ${lo})^2}{2\,${as}}`, f: (q) => (hiF(q) - loF(q)) ** 2 / (2 * q.a) })
    alts.push({ rule: 'phys-bew-ohne-v0', tex: T`s = \frac{${hi}^2}{2\,${as}}`, f: (q) => hiF(q) ** 2 / (2 * q.a) })
  }
  return { right: { tex: T`s = \frac{${d}}{2\,${as}}`, f: (q) => dF(q) / (2 * q.a) }, alts }
}

// Bewegung erfinden: Geschwindigkeiten und gefällige Zeit oder Strecke, Beschleunigung (Betrag) daraus in der Nähe der Liste
function drawMotion(rng: Rng, mv: Mover, brake: boolean, by: By, fromStand: boolean): { v0: number; v: number; t: number; s: number; a: number; vShown: [number, number] } | null {
  const list = brake ? mv.brakes : mv.accels
  const speeds = [...mv.speeds].sort((x, y) => x - y)
  const fast = rng.pick(speeds)
  const slower = speeds.filter((x) => x <= 0.7 * fast)
  const slow = fromStand || slower.length === 0 ? 0 : rng.pick(slower)
  if (!fromStand && slow === 0) return null
  const hi = toSi(fast, mv.kind)
  const lo = toSi(slow, mv.kind)
  const aGuess = rng.pick(list)
  const lo2 = Math.min(...list) * 0.7
  const hi2 = Math.max(...list) * 1.3
  const exact = by === 't' ? (hi - lo) / aGuess : (hi * hi - lo * lo) / (2 * aGuess)
  const cands = niceIn(exact * 0.75, exact * 1.33)
  if (cands.length === 0) return null
  const x = rng.pick(cands)
  const a = by === 't' ? (hi - lo) / x : (hi * hi - lo * lo) / (2 * x)
  if (a < lo2 || a > hi2) return null
  const t = by === 't' ? x : (hi - lo) / a
  const s = by === 's' ? x : ((hi + lo) / 2) * t
  return brake ? { v0: hi, v: lo, t, s, a, vShown: [fast, slow] } : { v0: lo, v: hi, t, s, a, vShown: [slow, fast] }
}

function motionText(mv: Mover, brake: boolean, by: By, m: { v0: number; v: number; t: number; s: number; vShown: [number, number] }): string {
  const [first, second] = m.vShown
  const span = by === 't' ? `in $t = ${givenLatex(m.t, 's', 3)}$` : `auf $s = ${givenLatex(m.s, 'm', 3)}$`
  if (brake) {
    if (second === 0) return `${mv.verb} mit $v_0 = ${givenSpeed(mv, first)}$ ${mv.where} und bremst gleichmäßig ${span} bis zum Stillstand`
    return `${mv.verb} mit $v_0 = ${givenSpeed(mv, first)}$ ${mv.where} und bremst gleichmäßig ${span} auf $v = ${givenSpeed(mv, second)}$`
  }
  if (first === 0) return `${mv.start!} und erreicht ${span} gleichmäßig beschleunigt $v = ${givenSpeed(mv, second)}$`
  return `${mv.verb} mit $v_0 = ${givenSpeed(mv, first)}$ ${mv.where} und beschleunigt gleichmäßig ${span} auf $v = ${givenSpeed(mv, second)}$`
}

const kmhNote = (mv: Mover) => (mv.kind === 'kmh' ? T` Rechne zuerst in SI-Einheiten um: $1\,\mathrm{m/s} = 3{,}6\,\mathrm{km/h}$.` : '')

function deepTask(rng: Rng, ref: TaskRef, focus: string | undefined, mv: Mover, variant: DeepVariant, mode: Mode, by: By): PhysCalc | null {
  const brake = mode === 'brems'
  if (brake ? !canBrake(mv) : !canStart(mv)) return null
  const mGiven = rng.pick(mv.masses)
  const m = massKg(mv, mGiven)
  // Schuss und Schlag: immer aus der Ruhe
  const fromStand = mv.drive === 'K' || rng.chance(0.7)
  const drive = DRIVES[mv.drive]
  const fs = brake ? BRAKE_TEX : drive.tex
  const forceName = brake ? 'die Bremskraft' : drive.nom
  const as = brake ? '|a|' : 'a'
  const steps: GuidedStep[] = []
  const slipsBase = { kmh: mv.kind === 'kmh', mass: mv.massUnit }
  let note: string
  let result: { sym: string; si: number; unit: string }
  let motion: { v0: number; v: number; t: number; a: number }
  let F: number
  const only = 'Andere Kräfte längs der Bewegung kannst du vernachlässigen.'
  if (variant === 'kraft' || variant === 'masse') {
    const mo = drawMotion(rng, mv, brake, by, fromStand)
    if (!mo) return null
    const v0Zero = mo.v0 === 0
    const vZero = mo.v === 0
    let q: Q = { m, a: mo.a, F: 0, Fw: 0, v: mo.v, v0: mo.v0, t: mo.t, s: mo.s }
    let FGiven = 0
    if (variant === 'masse') {
      FGiven = two(m * mo.a)
      if (!readable(FGiven)) return null
      q = { ...q, F: FGiven }
    }
    const af = accelFormula(by, brake, v0Zero, vZero)
    const fc = formulaChoices(rng, af.right, af.alts, q, focus)
    steps.push({
      id: 'formel',
      title: 'Beschleunigung aus der Bewegung',
      question: `Zuerst die Beschleunigung: Welche Formel liefert ${brake ? 'den Betrag der Verzögerung' : 'sie'} aus den Angaben zur Bewegung?`,
      choices: fc.choices,
      hint: T`Die Bewegung ist gleichmäßig beschleunigt. ${by === 't' ? T`Gegeben ist die Zeit: $v = v_0 + a\,t$.` : T`Gegeben ist der Weg, nicht die Zeit: $v^2 = v_0^2 + 2\,a\,s$.`}${brake ? ' Beim Bremsen rechnest du mit dem Betrag.' : ''}`,
      explanation: {
        detailed: T`${by === 't' ? T`Aus $v = v_0 + a\,t$` : T`Aus $v^2 = v_0^2 + 2\,a\,s$`} folgt ${brake ? 'für den Betrag ' : ''}$${af.right.tex}$.${(brake ? vZero : v0Zero) ? (brake ? ' Bis zum Stillstand ist $v = 0$.' : ' Aus dem Stand ist $v_0 = 0$.') : ''}`,
        short: `$${af.right.tex}$`,
      },
      established: af.right.tex,
      cards: [GRUNDGESETZ_CARDS.bewegung],
    })
    const aWrongs: Wrong[] = [...fc.kept.map((x) => ({ rule: x.rule, value: x.f(q) })), ...slipWrongs(af.right.f, q, { ...slipsBase, mass: null, kN: [] })]
    const insertA = valueStep(rng, {
      id: 'beschleunigung',
      title: 'Beschleunigung einsetzen',
      question: `Wie groß ist ${brake ? 'die Verzögerung' : 'die Beschleunigung'}?`,
      sym: as,
      si: mo.a,
      unit: 'm/s^2',
      wrongs: aWrongs,
      hint: `Setze die Werte in SI-Einheiten in $${af.right.tex}$ ein.${kmhNote(mv)}`,
      detailed: T`$${af.right.tex}$ mit ${(brake ? [['v_0', mo.v0], ...(vZero ? [] : [['v', mo.v]])] : [...(v0Zero ? [] : [['v_0', mo.v0]]), ['v', mo.v]]).map(([n, x]) => T`$${n} = ${qtyLatex(x as number, 'm/s')}$`).join(', ')}${by === 't' ? T`, $t = ${givenLatex(mo.t, 's', 3)}$` : T`, $s = ${givenLatex(mo.s, 'm', 3)}$`}: $${as} = ${qtyLatex(mo.a, 'm/s^2')}$.`,
      cards: [GRUNDGESETZ_CARDS.bewegung],
      focus,
    })
    steps.push(insertA.step)
    const carriedA = insertA.kept
    if (variant === 'kraft') {
      F = m * mo.a
      const wr: Wrong[] = [
        ...carriedA.map((w) => ({ rule: w.rule, value: m * w.value })),
        ...slipWrongs((x) => x.m * x.a, q, { ...slipsBase, kmh: false, kN: [] }),
        { rule: 'phys-kb-g-eingemischt', value: m * G },
        { rule: 'phys-kb-mal-geteilt', value: m / mo.a },
      ]
      const unit = outUnitOf('F', F, mv)
      steps.push(
        resultStep(rng, {
          id: 'kraft',
          title: 'Kraft',
          question: `Mit dem 2. Axiom: Wie groß ist ${forceName}?`,
          sym: fs,
          si: F,
          unit,
          wrongs: wr,
          hint: T`$${fs} = m\,${as}$ mit der Masse in Kilogramm.${mv.massUnit === 't' ? T` $1\,\mathrm{t} = 1000\,\mathrm{kg}$.` : mv.massUnit === 'g' ? T` $1\,\mathrm{g} = 10^{-3}\,\mathrm{kg}$.` : ''}`,
          detailed: T`$${fs} = m\,${as} = ${givenLatex(m, 'kg', 3)} \cdot ${qtyLatex(mo.a, 'm/s^2')} = ${qtyLatex(F / UNIT_FACTOR[unit], unit)}$.`,
          cards: [GRUNDGESETZ_CARDS.formel, GRUNDGESETZ_CARDS.bewegung],
          focus,
        }),
      )
      result = { sym: fs, si: F, unit }
      note = `${mv.who} (${mv.massWords ?? 'Masse'} $m = ${givenMass(mv, mGiven)}$) ${motionText(mv, brake, by, mo)}. ${only} Wie groß ist ${forceName}?`
    } else {
      F = FGiven
      const mOut = FGiven / mo.a
      const wr: Wrong[] = [
        ...carriedA.map((w) => ({ rule: w.rule, value: FGiven / w.value })),
        ...slipWrongs((x) => x.F / x.a, q, { kmh: false, mass: null, kN: FGiven >= 1e4 ? ['F'] : [] }),
        { rule: 'phys-kb-g-eingemischt', value: FGiven / G },
        { rule: 'phys-kb-mal-geteilt', value: FGiven * mo.a },
      ]
      const unit = outUnitOf('m', mOut, mv)
      steps.push(
        resultStep(rng, {
          id: 'masse',
          title: 'Masse',
          question: `Mit dem 2. Axiom: Welche Masse hat ${mv.the}?`,
          sym: 'm',
          si: mOut,
          unit,
          wrongs: wr,
          hint: T`$m = \frac{${fs}}{${as}}$ mit der Kraft in Newton.${FGiven >= 1e4 ? T` $1\,\mathrm{kN} = 1000\,\mathrm{N}$.` : ''}`,
          detailed: T`$m = \frac{${fs}}{${as}} = \frac{${givenLatex(FGiven, 'N', 2)}}{${qtyLatex(mo.a, 'm/s^2')}} = ${qtyLatex(mOut / UNIT_FACTOR[unit], unit)}$.`,
          cards: [GRUNDGESETZ_CARDS.formel, GRUNDGESETZ_CARDS.bewegung],
          focus,
        }),
      )
      result = { sym: 'm', si: mOut, unit }
      note = `${mv.who} ${motionText(mv, brake, by, mo)}. Dabei wirkt ${forceName} $${fs} = ${givenForce(FGiven)}$; ${only.charAt(0).toLowerCase() + only.slice(1)} Welche Masse hat ${mv.the}?`
    }
    motion = { v0: mo.v0, v: mo.v, t: mo.t, a: brake ? -mo.a : mo.a }
  } else {
    // aus der Kraft die Bewegung: Bremsweg, Bremszeit, Anfahrzeit oder Anfahrweg (aus dem Stand bzw. bis zum Stillstand)
    const aList = rng.pick(brake ? mv.brakes : mv.accels)
    F = two(m * aList)
    if (!readable(F)) return null
    const a = F / m
    const speed = rng.pick(mv.speeds)
    const vSi = toSi(speed, mv.kind)
    const q: Q = brake ? { m, a, F, Fw: 0, v: 0, v0: vSi, t: vSi / a, s: (vSi * vSi) / (2 * a) } : { m, a, F, Fw: 0, v: vSi, v0: 0, t: vSi / a, s: (vSi * vSi) / (2 * a) }
    const kN: ('F' | 'Fw')[] = F >= 1e4 ? ['F'] : []
    const aWrongs: Wrong[] = [
      { rule: 'phys-kb-kehrwert', value: m / F },
      { rule: 'phys-kb-g-eingemischt', value: F / (m * G) },
      ...slipWrongs((x) => x.F / x.m, q, { kmh: false, mass: mv.massUnit, kN }),
    ]
    const insertA = valueStep(rng, {
      id: 'beschleunigung',
      title: 'Beschleunigung aus der Kraft',
      question: `Zuerst mit dem 2. Axiom: Wie groß ist ${brake ? 'die Verzögerung' : 'die Beschleunigung'}?`,
      sym: as,
      si: a,
      unit: 'm/s^2',
      wrongs: aWrongs,
      hint: T`$${as} = \frac{${fs}}{m}$ mit der Kraft in Newton und der Masse in Kilogramm.`,
      detailed: T`$${as} = \frac{${fs}}{m} = \frac{${givenLatex(F, 'N', 2)}}{${givenLatex(m, 'kg', 3)}} = ${qtyLatex(a, 'm/s^2')}$.`,
      cards: [GRUNDGESETZ_CARDS.formel, GRUNDGESETZ_CARDS.bewegung],
      focus,
    })
    steps.push(insertA.step)
    const mf = motionFormula(by, brake, !brake, brake)
    const fc = formulaChoices(rng, mf.right, mf.alts, q, focus)
    const wantName = by === 't' ? (brake ? 'die Bremszeit' : 'die Zeit') : brake ? 'den Bremsweg' : 'den Weg'
    steps.push({
      id: 'formel',
      title: 'Formel wählen',
      question: `Welche Formel liefert ${wantName}?`,
      choices: fc.choices,
      hint: by === 't' ? T`Aus $v = v_0 + a\,t$; ${brake ? 'am Ende steht es: $v = 0$.' : 'aus dem Stand: $v_0 = 0$.'}` : T`Aus $v^2 = v_0^2 + 2\,a\,s$, die Zeit brauchst du nicht; ${brake ? 'am Ende steht es: $v = 0$.' : 'aus dem Stand: $v_0 = 0$.'}`,
      explanation: { detailed: T`${by === 't' ? T`Aus $v = v_0 + a\,t$` : T`Aus $v^2 = v_0^2 + 2\,a\,s$`} folgt mit ${brake ? '$v = 0$ und dem Betrag der Verzögerung' : '$v_0 = 0$'} $${mf.right.tex}$.`, short: `$${mf.right.tex}$` },
      established: mf.right.tex,
      cards: [GRUNDGESETZ_CARDS.bewegung],
    })
    const want = mf.right.f(q)
    const wr: Wrong[] = [
      ...fc.kept.map((x) => ({ rule: x.rule, value: x.f(q) })),
      ...insertA.kept.map((w) => ({ rule: w.rule, value: mf.right.f({ ...q, a: w.value }) })),
      ...slipWrongs(mf.right.f, q, { kmh: mv.kind === 'kmh', mass: null, kN: [] }),
    ]
    const sym = by === 't' ? 't' : 's'
    const symUnit = by === 't' ? 's' : 'm'
    steps.push(
      resultStep(rng, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: `Wie groß ist ${wantName.replace(/^den /, 'der ')}?`,
        sym,
        si: want,
        unit: symUnit,
        wrongs: wr,
        hint: `Setze ${brake ? '$v_0$' : '$v$'} in Meter pro Sekunde und ${brake ? '$|a|$' : '$a$'} in $\\mathrm{m/s^2}$ ein.${kmhNote(mv)}`,
        detailed: T`$${mf.right.tex}$ mit $${brake ? 'v_0' : 'v'} = ${qtyLatex(vSi, 'm/s')}$ und $${as} = ${qtyLatex(a, 'm/s^2')}$: $${sym} = ${qtyLatex(want, symUnit)}$.`,
        cards: [GRUNDGESETZ_CARDS.bewegung],
        focus,
      }),
    )
    result = { sym, si: want, unit: symUnit }
    const what = by === 't' ? (brake ? 'Wie lange dauert es bis zum Stillstand?' : `Wie lange dauert es, bis ${mv.pron} $v = ${givenSpeed(mv, speed)}$ schnell ist?`) : brake ? 'Wie lang ist der Bremsweg?' : `Welchen Weg braucht ${mv.the}, bis ${mv.pron} $v = ${givenSpeed(mv, speed)}$ schnell ist?`
    note = brake
      ? `${mv.who} (${mv.massWords ?? 'Masse'} $m = ${givenMass(mv, mGiven)}$) ${mv.verb} mit $v_0 = ${givenSpeed(mv, speed)}$ ${mv.where} und bremst mit der Bremskraft $${BRAKE_TEX} = ${givenForce(F)}$ bis zum Stillstand. ${only} ${what}`
      : `${mv.who} (${mv.massWords ?? 'Masse'} $m = ${givenMass(mv, mGiven)}$) ${mv.start}; ${forceName} beträgt $${drive.tex} = ${givenForce(F)}$. ${only} ${what}`
    motion = brake ? { v0: vSi, v: 0, t: vSi / a, a: -a } : { v0: 0, v: vSi, t: vSi / a, a }
  }
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && KB_LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  const pushes: Push[] = [{ id: 'f', tex: fs, size: F, dir: brake ? -1 : 1, tone: brake ? 'b' : 'a' }]
  return {
    task: {
      ref,
      instruction: variant === 'bewegung' ? 'Aus der Kraft die Bewegung' : 'Aus der Bewegung die Kraft',
      note,
      steps,
      cards: [GRUNDGESETZ_CARDS.bewegung, GRUNDGESETZ_CARDS.formel],
      answerLabel: result.sym,
      resultLatex: T`${result.sym} = ${qtyLatex(result.si / UNIT_FACTOR[result.unit], result.unit)}`,
      resultForces: forceFigure(mv, pushes, brake ? -1 : 1),
      resultText: ALONG,
      resultMotion: motionFigure(mv, motion.v0, motion.a, motion.t, `${mv.the} ${brake ? 'bremst' : 'beschleunigt'} gleichmäßig mit $${valueText(Math.abs(motion.a))}\\,\\mathrm{m/s^2}$, ${valueText(motion.t)} s lang.`),
    },
    form: `kb:2:${variant}:${mode}:${by}`,
    substance: mv.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau: mehrere Kräfte längs der Fahrt

type ExamVariant = 'widerstand' | 'noetig' | 'ausrollen' | 'bremsen'

type Grenz = { readonly question: string; readonly right: string; readonly wrong: readonly string[]; readonly detailed: string }

function examTask(rng: Rng, ref: TaskRef, focus: string | undefined, mv: Mover, variant: ExamVariant, by: By): PhysCalc | null {
  if (!mv.resist) return null
  const brakeLike = variant === 'ausrollen' || variant === 'bremsen'
  if (variant === 'bremsen' ? !canBrake(mv) : variant === 'ausrollen' ? mv.noCoast === true : !canStart(mv)) return null
  const res = RESISTS[mv.resist.key]
  const drive = DRIVES[mv.drive]
  const Fa = drive.tex
  const Fw = res.tex
  const mGiven = rng.pick(mv.masses)
  const m = massKg(mv, mGiven)
  const FwSi = two(rng.pick(mv.resist.shares) * m * G)
  if (!readable(FwSi)) return null
  const speed = rng.pick(mv.speeds)
  const vSi = toSi(speed, mv.kind)
  const steps: GuidedStep[] = []
  const massPart = `${mv.massWords ?? 'Masse'} $m = ${givenMass(mv, mGiven)}$`
  let ansatzRight: string
  let ansatzWrong: { rule: string; content: string }[]
  let general: { right: Fx; alts: AltFx[] }
  let grenz: Grenz
  let q: Q
  let pushes: Push[]
  let note: string
  let wantSym: 'F' | 't' | 's'
  let resultSym: string
  let motion: { v0: number; a: number; t: number }
  let kN: ('F' | 'Fw')[] = FwSi >= 1e4 ? ['Fw'] : []
  const vw = by === 't' ? 't' : 's'
  if (variant === 'widerstand') {
    // Antriebskraft gegen den Fahrwiderstand: Zeit oder Weg bis v (aus dem Stand)
    const aNet = rng.pick(mv.accels)
    const FaSi = Number((FwSi + m * aNet).toPrecision(3))
    if (!readable(FaSi)) return null
    if (FaSi >= 1e4) kN = [...kN, 'F']
    const a = (FaSi - FwSi) / m
    q = { m, a, F: FaSi, Fw: FwSi, v: vSi, v0: 0, t: vSi / a, s: (vSi * vSi) / (2 * a) }
    ansatzRight = T`${Fa} - ${Fw} = m\,a`
    ansatzWrong = [
      { rule: 'phys-kb-gegen-addiert', content: `$${Fa} + ${Fw} = m\\,a$` },
      { rule: 'phys-kb-kraft-vergessen', content: `$${Fa} = m\\,a$` },
      { rule: 'phys-fk-res-null', content: `$${Fa} - ${Fw} = 0$` },
    ]
    general =
      by === 't'
        ? {
            right: { tex: T`t = \frac{m\,v}{${Fa} - ${Fw}}`, f: (x) => (x.m * x.v) / (x.F - x.Fw) },
            alts: [
              { rule: 'phys-kb-gegen-addiert', tex: T`t = \frac{m\,v}{${Fa} + ${Fw}}`, f: (x) => (x.m * x.v) / (x.F + x.Fw) },
              { rule: 'phys-kb-kraft-vergessen', tex: T`t = \frac{m\,v}{${Fa}}`, f: (x) => (x.m * x.v) / x.F },
              { rule: 'phys-kb-kehrwert', tex: T`t = \frac{(${Fa} - ${Fw})\,v}{m}`, f: (x) => ((x.F - x.Fw) * x.v) / x.m },
              { rule: 'phys-kb-masse-vergessen', tex: T`t = \frac{v}{${Fa} - ${Fw}}`, f: (x) => x.v / (x.F - x.Fw) },
            ],
          }
        : {
            right: { tex: T`s = \frac{m\,v^2}{2\,(${Fa} - ${Fw})}`, f: (x) => (x.m * x.v * x.v) / (2 * (x.F - x.Fw)) },
            alts: [
              { rule: 'phys-kb-gegen-addiert', tex: T`s = \frac{m\,v^2}{2\,(${Fa} + ${Fw})}`, f: (x) => (x.m * x.v * x.v) / (2 * (x.F + x.Fw)) },
              { rule: 'phys-kb-kraft-vergessen', tex: T`s = \frac{m\,v^2}{2\,${Fa}}`, f: (x) => (x.m * x.v * x.v) / (2 * x.F) },
              { rule: 'phys-bew-halb-vergessen', tex: T`s = \frac{m\,v^2}{${Fa} - ${Fw}}`, f: (x) => (x.m * x.v * x.v) / (x.F - x.Fw) },
              { rule: 'phys-kb-masse-vergessen', tex: T`s = \frac{v^2}{2\,(${Fa} - ${Fw})}`, f: (x) => (x.v * x.v) / (2 * (x.F - x.Fw)) },
            ],
          }
    grenz = {
      question: `Prüfe die allgemeine Lösung an einem Grenzfall: Was folgt aus ihr, wenn $${Fa}$ nur wenig größer ist als $${Fw}$?`,
      right: `$${vw}$ wird sehr groß: Fast die ganze Antriebskraft hebt nur noch den Widerstand auf.`,
      wrong: [`$${vw}$ wird sehr klein, weil kaum noch eine Kraft gegen die Fahrt übrig bleibt.`, `$${vw}$ ändert sich kaum, denn die Antriebskraft selbst ist ja unverändert groß geblieben.`],
      detailed: `Im Nenner steht $${Fa} - ${Fw}$, die resultierende Kraft. Ist sie fast $0$, ist auch die Beschleunigung fast $0$, und $${vw}$ wird sehr groß. Bei $${Fa} = ${Fw}$ fährt ${mv.the} nach dem 1. Axiom gleichförmig und wird nie schneller.`,
    }
    pushes = [
      { id: 'fa', tex: Fa, size: FaSi, dir: 1, tone: 'a' },
      { id: 'fw', tex: Fw, size: FwSi, dir: -1, tone: 'b' },
    ]
    const ask = by === 't' ? `Wie lange dauert es, bis ${mv.pron} $v = ${givenSpeed(mv, speed)}$ schnell ist?` : `Welchen Weg braucht ${mv.the}, bis ${mv.pron} $v = ${givenSpeed(mv, speed)}$ schnell ist?`
    note = `${mv.who} (${massPart}) ${mv.start}. ${cap(drive.nom)} beträgt $${Fa} = ${givenForce(FaSi)}$, dagegen wirkt ${res.nom} $${Fw} = ${givenForce(FwSi)}$; beide bleiben gleich. ${ask}`
    wantSym = by
    resultSym = by
    motion = { v0: 0, a, t: q.t }
  } else if (variant === 'noetig') {
    // nötige Antriebskraft für eine Anfahrt aus dem Stand in t oder auf s
    const aGuess = rng.pick(mv.accels)
    const exact = by === 't' ? vSi / aGuess : (vSi * vSi) / (2 * aGuess)
    const cands = niceIn(exact * 0.75, exact * 1.33)
    if (cands.length === 0) return null
    const x = rng.pick(cands)
    const a = by === 't' ? vSi / x : (vSi * vSi) / (2 * x)
    if (a < Math.min(...mv.accels) * 0.7 || a > Math.max(...mv.accels) * 1.3) return null
    const t = by === 't' ? x : vSi / a
    const s = by === 's' ? x : (vSi * t) / 2
    const FaSi = m * a + FwSi
    q = { m, a, F: FaSi, Fw: FwSi, v: vSi, v0: 0, t, s }
    ansatzRight = T`${Fa} - ${Fw} = m\,a`
    ansatzWrong = [
      { rule: 'phys-kb-gegen-addiert', content: `$${Fa} + ${Fw} = m\\,a$` },
      { rule: 'phys-kb-kraft-vergessen', content: `$${Fa} = m\\,a$` },
      { rule: 'phys-fk-res-null', content: `$${Fa} - ${Fw} = 0$` },
    ]
    general =
      by === 't'
        ? {
            right: { tex: T`${Fa} = \frac{m\,v}{t} + ${Fw}`, f: (y) => (y.m * y.v) / y.t + y.Fw },
            alts: [
              { rule: 'phys-kb-widerstand-falsch', tex: T`${Fa} = \frac{m\,v}{t} - ${Fw}`, f: (y) => (y.m * y.v) / y.t - y.Fw },
              { rule: 'phys-kb-kraft-vergessen', tex: T`${Fa} = \frac{m\,v}{t}`, f: (y) => (y.m * y.v) / y.t },
              { rule: 'phys-bew-kehrwert', tex: T`${Fa} = \frac{m\,t}{v} + ${Fw}`, f: (y) => (y.m * y.t) / y.v + y.Fw },
            ],
          }
        : {
            right: { tex: T`${Fa} = \frac{m\,v^2}{2\,s} + ${Fw}`, f: (y) => (y.m * y.v * y.v) / (2 * y.s) + y.Fw },
            alts: [
              { rule: 'phys-kb-widerstand-falsch', tex: T`${Fa} = \frac{m\,v^2}{2\,s} - ${Fw}`, f: (y) => (y.m * y.v * y.v) / (2 * y.s) - y.Fw },
              { rule: 'phys-kb-kraft-vergessen', tex: T`${Fa} = \frac{m\,v^2}{2\,s}`, f: (y) => (y.m * y.v * y.v) / (2 * y.s) },
              { rule: 'phys-bew-halb-vergessen', tex: T`${Fa} = \frac{m\,v^2}{s} + ${Fw}`, f: (y) => (y.m * y.v * y.v) / y.s + y.Fw },
              { rule: 'phys-bew-quadrat-vergessen', tex: T`${Fa} = \frac{m\,v}{2\,s} + ${Fw}`, f: (y) => (y.m * y.v) / (2 * y.s) + y.Fw },
            ],
          }
    grenz = {
      question: `Prüfe die allgemeine Lösung an einem Grenzfall: Was folgt aus ihr, wenn ${mv.the} sich sehr viel ${by === 't' ? 'Zeit' : 'Weg'} zum Beschleunigen lässt (sehr großes $${vw}$)?`,
      right: `$${Fa}$ nähert sich $${Fw}$: Der Antrieb hebt dann nur noch den Widerstand auf.`,
      wrong: [`$${Fa}$ nähert sich $0$: Wer kaum noch beschleunigt, braucht gar keine Antriebskraft.`, `$${Fa}$ wird sehr groß, weil der Widerstand länger bremst.`],
      detailed: `Der erste Teil, $m\\,a$, wird bei sehr großem $${vw}$ klein; übrig bleibt $${Fa} = ${Fw}$. Das ist das 1. Axiom: Ohne resultierende Kraft fährt ${mv.the} gleichförmig, die Antriebskraft hält nur den Widerstand im Gleichgewicht.`,
    }
    pushes = [
      { id: 'fa', tex: Fa, size: FaSi, dir: 1, tone: 'a' },
      { id: 'fw', tex: Fw, size: FwSi, dir: -1, tone: 'b' },
    ]
    const span = by === 't' ? `in $t = ${givenLatex(t, 's', 3)}$` : `auf $s = ${givenLatex(s, 'm', 3)}$`
    note = `${mv.who} (${massPart}) ${mv.start} und soll ${span} gleichmäßig auf $v = ${givenSpeed(mv, speed)}$ kommen. Dabei wirkt ${res.nom} $${Fw} = ${givenForce(FwSi)}$. Wie groß muss ${drive.nom} sein?`
    wantSym = 'F'
    resultSym = Fa
    motion = { v0: 0, a, t }
  } else if (variant === 'ausrollen') {
    // ohne Antrieb rollt das Fahrzeug aus: nur der Widerstand bremst
    const a = FwSi / m
    const t = vSi / a
    const s = (vSi * vSi) / (2 * a)
    if (s > 20000 || t > 3600) return null
    q = { m, a, F: 0, Fw: FwSi, v: 0, v0: vSi, t, s }
    ansatzRight = T`-${Fw} = m\,a`
    ansatzWrong = [
      { rule: 'phys-fk-res-null', content: '$0 = m\\,a$' },
      { rule: 'phys-kb-widerstand-falsch', content: `$${Fw} = m\\,a$` },
    ]
    general =
      by === 't'
        ? {
            right: { tex: T`t = \frac{m\,v_0}{${Fw}}`, f: (y) => (y.m * y.v0) / y.Fw },
            alts: [
              { rule: 'phys-kb-masse-vergessen', tex: T`t = \frac{v_0}{${Fw}}`, f: (y) => y.v0 / y.Fw },
              { rule: 'phys-kb-kehrwert', tex: T`t = \frac{${Fw}\,v_0}{m}`, f: (y) => (y.Fw * y.v0) / y.m },
            ],
          }
        : {
            right: { tex: T`s = \frac{m\,v_0^2}{2\,${Fw}}`, f: (y) => (y.m * y.v0 * y.v0) / (2 * y.Fw) },
            alts: [
              { rule: 'phys-bew-halb-vergessen', tex: T`s = \frac{m\,v_0^2}{${Fw}}`, f: (y) => (y.m * y.v0 * y.v0) / y.Fw },
              { rule: 'phys-kb-masse-vergessen', tex: T`s = \frac{v_0^2}{2\,${Fw}}`, f: (y) => (y.v0 * y.v0) / (2 * y.Fw) },
              { rule: 'phys-bew-quadrat-vergessen', tex: T`s = \frac{m\,v_0}{2\,${Fw}}`, f: (y) => (y.m * y.v0) / (2 * y.Fw) },
            ],
          }
    grenz = {
      question: `Prüfe die allgemeine Lösung an einem Grenzfall: Was folgt aus ihr, wenn $${Fw}$ immer kleiner wird?`,
      right: `$${vw}$ wird beliebig groß: Ohne bremsende Kraft rollt ${mv.the} immer weiter.`,
      wrong: [`$${vw}$ wird immer kleiner: Ohne Widerstand bleibt ${mv.the} nicht in Bewegung.`, `$${vw}$ bleibt endlich, weil jeder Körper wegen seiner Masse irgendwann von selbst stehen bleibt.`],
      detailed: `$${Fw}$ steht im Nenner. Wird der Widerstand klein, wird die Verzögerung klein und $${vw}$ groß; ganz ohne Widerstand gäbe es keine resultierende Kraft, und ${mv.the} behielte nach dem 1. Axiom seine Geschwindigkeit.`,
    }
    pushes = [{ id: 'fw', tex: Fw, size: FwSi, dir: -1, tone: 'b' }]
    const roll = mv.verb === 'gleitet' ? 'gleitet' : 'rollt'
    const ask = by === 't' ? 'Wie lange dauert es bis zum Stillstand?' : `Wie weit ${roll} ${mv.pron} noch?`
    note = `${mv.who} (${massPart}) ${mv.verb} mit $v_0 = ${givenSpeed(mv, speed)}$ ${mv.where}. Dann wirkt keine ${drive.nom.replace(/^die /, '')} mehr, und ${mv.the} ${roll} aus; ${res.nom} $${Fw} = ${givenForce(FwSi)}$ bleibt gleich. ${ask}`
    wantSym = by
    resultSym = by
    motion = { v0: vSi, a: -a, t }
  } else {
    // Bremsen bis zum Stillstand auf einem Weg, der Fahrwiderstand bremst mit
    const aGuess = rng.pick(mv.brakes)
    const exact = (vSi * vSi) / (2 * aGuess)
    const cands = niceIn(exact * 0.75, exact * 1.33)
    if (cands.length === 0) return null
    const s = rng.pick(cands)
    const a = (vSi * vSi) / (2 * s)
    if (a < Math.min(...mv.brakes) * 0.7 || a > Math.max(...mv.brakes) * 1.3) return null
    const FbSi = m * a - FwSi
    if (!(FbSi > FwSi)) return null
    q = { m, a, F: FbSi, Fw: FwSi, v: 0, v0: vSi, t: vSi / a, s }
    ansatzRight = T`-${BRAKE_TEX} - ${Fw} = m\,a`
    ansatzWrong = [
      { rule: 'phys-kb-widerstand-falsch', content: `$-${BRAKE_TEX} + ${Fw} = m\\,a$` },
      { rule: 'phys-kb-kraft-vergessen', content: `$-${BRAKE_TEX} = m\\,a$` },
      { rule: 'phys-fk-res-null', content: `$-${BRAKE_TEX} - ${Fw} = 0$` },
    ]
    general = {
      right: { tex: T`${BRAKE_TEX} = \frac{m\,v_0^2}{2\,s} - ${Fw}`, f: (y) => (y.m * y.v0 * y.v0) / (2 * y.s) - y.Fw },
      alts: [
        { rule: 'phys-kb-widerstand-falsch', tex: T`${BRAKE_TEX} = \frac{m\,v_0^2}{2\,s} + ${Fw}`, f: (y) => (y.m * y.v0 * y.v0) / (2 * y.s) + y.Fw },
        { rule: 'phys-kb-kraft-vergessen', tex: T`${BRAKE_TEX} = \frac{m\,v_0^2}{2\,s}`, f: (y) => (y.m * y.v0 * y.v0) / (2 * y.s) },
        { rule: 'phys-bew-halb-vergessen', tex: T`${BRAKE_TEX} = \frac{m\,v_0^2}{s} - ${Fw}`, f: (y) => (y.m * y.v0 * y.v0) / y.s - y.Fw },
        { rule: 'phys-bew-quadrat-vergessen', tex: T`${BRAKE_TEX} = \frac{m\,v_0}{2\,s} - ${Fw}`, f: (y) => (y.m * y.v0) / (2 * y.s) - y.Fw },
      ],
    }
    grenz = {
      question: `Prüfe die allgemeine Lösung an einem Grenzfall: Was folgt aus ihr ohne Fahrwiderstand ($${Fw} = 0$)?`,
      right: `$${BRAKE_TEX} = \\frac{m\\,v_0^2}{2\\,s}$: Die Bremse muss die ganze Verzögerung dann allein schaffen.`,
      wrong: [`$${BRAKE_TEX}$ wird kleiner, weil ohne Widerstand weniger Kraft gegen die Fahrt wirkt.`, `$${BRAKE_TEX} = 0$: Ohne Widerstand gibt es nichts, wogegen man bremsen müsste.`],
      detailed: `Ohne $${Fw}$ fällt der abgezogene Teil weg: $${BRAKE_TEX} = \\frac{m\\,v_0^2}{2\\,s}$. Die gesamte resultierende Kraft $m\\,|a|$ muss dann die Bremse liefern; mit Widerstand hilft dieser beim Bremsen.`,
    }
    pushes = [
      { id: 'fb', tex: BRAKE_TEX, size: FbSi, dir: -1, tone: 'b' },
      { id: 'fw', tex: Fw, size: FwSi, dir: -1, tone: 'c' },
    ]
    note = `${mv.who} (${massPart}) ${mv.verb} mit $v_0 = ${givenSpeed(mv, speed)}$ ${mv.where} und soll auf $s = ${givenLatex(s, 'm', 3)}$ gleichmäßig bis zum Stillstand bremsen. ${cap(res.nom)} $${Fw} = ${givenForce(FwSi)}$ bremst mit. Wie groß muss die Bremskraft sein?`
    wantSym = 'F'
    resultSym = BRAKE_TEX
    motion = { v0: vSi, a: -a, t: vSi / a }
  }
  // 1. Ansatz in Fahrtrichtung
  const fig = forceFigure(mv, pushes, brakeLike ? -1 : 1)
  steps.push({
    id: 'ansatz',
    title: 'Ansatz',
    question: `Die Achse $x$ zeigt in Fahrtrichtung, $a$ ist die Beschleunigung längs $x$. Welche Gleichung gilt nach dem 2. Axiom ${variant === 'ausrollen' ? 'beim Ausrollen' : variant === 'bremsen' ? 'beim Bremsen' : 'beim Anfahren'}?`,
    choices: textChoices(rng, `$${ansatzRight}$`, ansatzWrong, focus),
    forces: fig,
    hint: 'Schreibe jede Kraft längs der Fahrt mit Vorzeichen: in Fahrtrichtung plus, dagegen minus. Ihre Summe ist $m\\,a$, nicht $0$, solange sich die Geschwindigkeit ändert.',
    explanation: {
      detailed: `Längs der Fahrt ${pushes.length === 1 ? 'wirkt nur' : 'wirken'} ${pushes.map((p) => `$${p.tex}$ ${p.dir === 1 ? 'in Fahrtrichtung (+)' : 'gegen die Fahrtrichtung (−)'}`).join(' und ')}. Ihre Summe ist nach dem 2. Axiom $m\\,a$: $${ansatzRight}$.${brakeLike ? ' Dabei ist $a < 0$, weil ' + mv.the + ' langsamer wird.' : ''} ${ALONG}`,
      short: `$${ansatzRight}$`,
    },
    established: ansatzRight,
    cards: [GRUNDGESETZ_CARDS.widerstand],
  })
  // 2. allgemein lösen
  const gc = formulaChoices(rng, general.right, general.alts, q, focus)
  steps.push({
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: `Löse erst allgemein, ohne Zahlen: ${wantSym === 'F' ? `Wie groß ist $${resultSym}$?` : `Wie ${by === 't' ? 'lange dauert es' : 'lang ist der Weg'}?`} Nutze den Ansatz und ${by === 't' ? '$v = v_0 + a\\,t$' : '$v^2 = v_0^2 + 2\\,a\\,s$'}.`,
    choices: gc.choices,
    hint: `Löse den Ansatz nach $a$ auf und setze ${by === 't' ? '$a$ in $v = v_0 + a\\,t$' : '$a$ in $v^2 = v_0^2 + 2\\,a\\,s$'} ein (oder umgekehrt). Prüfe die Einheit: ${wantSym === 'F' ? 'Masse mal Beschleunigung ist eine Kraft' : wantSym === 't' ? 'Masse mal Geschwindigkeit durch Kraft ist eine Zeit' : 'Masse mal Geschwindigkeit zum Quadrat durch Kraft ist eine Länge'}.`,
    explanation: { detailed: `Aus dem Ansatz und ${by === 't' ? '$v = v_0 + a\\,t$' : '$v^2 = v_0^2 + 2\\,a\\,s$'}${brakeLike ? (variant === 'ausrollen' ? ' mit $v = 0$ am Ende' : ' mit $v = 0$ am Ende') : ' mit $v_0 = 0$'}: $${general.right.tex}$.`, short: `$${general.right.tex}$` },
    established: general.right.tex,
    cards: [GRUNDGESETZ_CARDS.widerstand],
  })
  // 3. Grenzfall
  steps.push({
    id: 'grenzfall',
    title: 'Grenzfall prüfen',
    question: grenz.question,
    choices: textChoices(
      rng,
      grenz.right,
      grenz.wrong.map((w) => ({ rule: 'phys-kb-grenzfall', content: w })),
      focus,
    ),
    hint: 'Sieh nach, wo die Größe in der allgemeinen Lösung steht: im Zähler, im Nenner oder als Summand.',
    explanation: { detailed: grenz.detailed, short: grenz.right },
    cards: [GRUNDGESETZ_CARDS.widerstand],
  })
  // 4. Einsetzen
  const value = general.right.f(q)
  if (!(value > 0)) return null
  const unit = wantSym === 'F' ? forceUnit(value) : wantSym === 't' ? 's' : 'm'
  const wrongs: Wrong[] = [...gc.kept.map((x) => ({ rule: x.rule, value: x.f(q) })), ...slipWrongs(general.right.f, q, { kmh: mv.kind === 'kmh', mass: mv.massUnit, kN })]
  const given = [`$m = ${givenLatex(m, 'kg', 3)}$`, ...(variant === 'widerstand' ? [`$${Fa} = ${givenLatex(q.F, 'N', 2)}$`] : []), `$${Fw} = ${givenLatex(FwSi, 'N', 2)}$`, variant === 'widerstand' || variant === 'noetig' ? `$v = ${qtyLatex(vSi, 'm/s')}$` : `$v_0 = ${qtyLatex(vSi, 'm/s')}$`, ...(variant === 'noetig' ? [by === 't' ? `$t = ${givenLatex(q.t, 's', 3)}$` : `$s = ${givenLatex(q.s, 'm', 3)}$`] : variant === 'bremsen' ? [`$s = ${givenLatex(q.s, 'm', 3)}$`] : [])]
  steps.push(
    resultStep(rng, {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: `Setze jetzt ein: ${wantSym === 'F' ? `Wie groß ist $${resultSym}$?` : by === 't' ? 'Wie lange dauert es?' : 'Wie lang ist der Weg?'}`,
      sym: resultSym,
      si: value,
      unit,
      wrongs,
      hint: `Alles in SI-Einheiten: Masse in Kilogramm, Kräfte in Newton, Geschwindigkeiten in Meter pro Sekunde.${kmhNote(mv)}`,
      detailed: T`In $${general.right.tex}$ mit ${given.join(', ')}: $${resultSym} = ${qtyLatex(value / UNIT_FACTOR[unit], unit)}$.`,
      cards: [GRUNDGESETZ_CARDS.widerstand],
      focus,
    }),
  )
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && KB_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  const finalPushes = wantSym === 'F' ? pushes.map((p) => (p.id === 'fa' || p.id === 'fb' ? { ...p, size: value } : p)) : pushes
  return {
    task: {
      ref,
      instruction: 'Mehrere Kräfte längs der Fahrt',
      note,
      steps,
      cards: [GRUNDGESETZ_CARDS.widerstand],
      answerLabel: resultSym,
      resultLatex: T`${resultSym} = ${qtyLatex(value / UNIT_FACTOR[unit], unit)}`,
      resultForces: forceFigure(mv, finalPushes, brakeLike ? -1 : 1),
      resultText: ALONG,
      resultMotion: motionFigure(mv, motion.v0, motion.a, motion.t, `${mv.the} ${brakeLike ? 'wird gleichmäßig langsamer' : 'wird gleichmäßig schneller'}, $a = ${valueLatex(motion.a)}\\,\\mathrm{m/s^2}$, ${valueText(motion.t)} s lang.`),
    },
    form: `kb:3:${variant}:${by}`,
    substance: mv.id,
  }
}

// ---------------------------------------------------------------- Rechenart „kraft-beschleunigung“

const BASIC_VARIANTS: readonly BasicVariant[] = ['F', 'a', 'm', 'res-gegen', 'res-mit']
const DEEP_VARIANTS: readonly DeepVariant[] = ['kraft', 'masse', 'bewegung']
const EXAM_VARIANTS: readonly ExamVariant[] = ['widerstand', 'noetig', 'ausrollen', 'bremsen']

const basicModes = (mv: Mover, v: BasicVariant): Mode[] => {
  if (v === 'res-gegen') return mv.resist && canStart(mv) ? ['an'] : []
  if (v === 'res-mit') return [...(mv.pair ? (['an'] as const) : []), ...(mv.resist && canBrake(mv) ? (['brems'] as const) : [])]
  return [...(canStart(mv) ? (['an'] as const) : []), ...(canBrake(mv) ? (['brems'] as const) : [])]
}
const examUsable = (mv: Mover, v: ExamVariant) => mv.resist !== undefined && (v === 'bremsen' ? canBrake(mv) : v === 'ausrollen' ? !mv.noCoast : canStart(mv))

// Fehler, die in einer Variante überhaupt vorkommen können (gezielt üben)
const BASIC_RULES: Readonly<Record<BasicVariant, readonly string[]>> = {
  F: ['phys-kb-mal-geteilt', 'phys-kb-kehrwert', 'phys-kb-g-eingemischt'],
  a: ['phys-kb-mal-geteilt', 'phys-kb-kehrwert', 'phys-kb-g-eingemischt'],
  m: ['phys-kb-mal-geteilt', 'phys-kb-kehrwert', 'phys-kb-g-eingemischt'],
  'res-gegen': ['phys-kb-gegen-addiert', 'phys-kb-kraft-vergessen', 'phys-kb-kehrwert', 'phys-kb-g-eingemischt'],
  'res-mit': ['phys-kb-mit-abgezogen', 'phys-kb-kraft-vergessen', 'phys-kb-kehrwert', 'phys-kb-g-eingemischt'],
}

function kbTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const lv = level >= 3 ? 3 : level === 2 ? 2 : 1
  const own = focus !== undefined && KB_LEVEL_RULES[lv].includes(focus)
  if (lv === 1) {
    const variants = BASIC_VARIANTS.filter((v) => (!sub || v === sub) && (!own || BASIC_RULES[v].includes(focus!)))
    const variant = rng.pick(variants)
    const pool = MOVERS.filter((mv) => basicMover(mv) && basicModes(mv, variant).length > 0)
    const mv = rng.pick(pool)
    const mode = rng.pick(basicModes(mv, variant))
    return retry(() => basicTask(rng, ref, focus, mv, variant, mode))
  }
  if (lv === 2) {
    const variant = DEEP_VARIANTS.find((v) => v === sub) ?? rng.pick(DEEP_VARIANTS)
    const by: By = rng.pick(['t', 's'])
    for (let i = 0; i < 20; i++) {
      const mv = rng.pick(MOVERS)
      const modes: Mode[] = [...(canStart(mv) ? (['an'] as const) : []), ...(canBrake(mv) ? (['brems'] as const) : [])]
      if (modes.length === 0) continue
      const mode = rng.pick(modes)
      const calc = retry(() => deepTask(rng, ref, focus, mv, variant, mode, by))
      if (calc) return calc
    }
    return null
  }
  const variant = EXAM_VARIANTS.find((v) => v === sub) ?? rng.pick(EXAM_VARIANTS)
  const pool = MOVERS.filter((mv) => examUsable(mv, variant))
  const mv = rng.pick(pool)
  const by: By = variant === 'bremsen' ? 's' : rng.pick(['t', 's'])
  return retry(() => examTask(rng, ref, focus, mv, variant, by))
}

// ---------------------------------------------------------------- Rechenart „kraft-faktor“

type FSym = 'v0' | 'm' | 'F'
type Factor = { readonly sym: FSym; readonly exp: number }
type FactorKind = {
  readonly id: string
  readonly level: 2 | 3
  readonly target: { readonly tex: string; readonly unit: 'm' | 's' | 'm/s^2'; readonly name: string; readonly braking: boolean }
  readonly formula: string
  readonly factors: readonly Factor[]
  readonly wrongs: readonly { readonly rule: string; readonly factors: readonly Factor[] }[]
}

const SB = { tex: 's_\\mathrm{B}', unit: 'm', name: 'der Bremsweg', braking: true } as const
const TB = { tex: 't_\\mathrm{B}', unit: 's', name: 'die Bremszeit', braking: true } as const
const TA = { tex: 't', unit: 's', name: 'die Anfahrzeit', braking: false } as const
const AA = { tex: 'a', unit: 'm/s^2', name: 'die Beschleunigung', braking: false } as const
const SB_FORMULA = T`s_\mathrm{B} = \frac{m\,v_0^2}{2\,F_\mathrm{B}}`
const TB_FORMULA = T`t_\mathrm{B} = \frac{m\,v_0}{F_\mathrm{B}}`
const TA_FORMULA = T`t = \frac{m\,v}{F_\mathrm{A}}`
const AA_FORMULA = T`a = \frac{F_\mathrm{A}}{m}`
const f = (sym: FSym, exp: number): Factor => ({ sym, exp })

export const KRAFT_FACTOR_KINDS: readonly FactorKind[] = [
  { id: 'bremsweg-v', level: 2, target: SB, formula: SB_FORMULA, factors: [f('v0', 2)], wrongs: [{ rule: 'phys-bew-faktor-linear', factors: [f('v0', 1)] }, { rule: 'phys-bew-faktor-kehrwert', factors: [f('v0', -2)] }] },
  { id: 'bremsweg-m', level: 2, target: SB, formula: SB_FORMULA, factors: [f('m', 1)], wrongs: [{ rule: 'phys-bew-faktor-kehrwert', factors: [f('m', -1)] }, { rule: 'phys-bew-faktor-quadrat', factors: [f('m', 2)] }] },
  { id: 'bremsweg-f', level: 2, target: SB, formula: SB_FORMULA, factors: [f('F', -1)], wrongs: [{ rule: 'phys-bew-faktor-kehrwert', factors: [f('F', 1)] }, { rule: 'phys-bew-faktor-quadrat', factors: [f('F', -2)] }] },
  { id: 'bremszeit-v', level: 2, target: TB, formula: TB_FORMULA, factors: [f('v0', 1)], wrongs: [{ rule: 'phys-bew-faktor-quadrat', factors: [f('v0', 2)] }, { rule: 'phys-bew-faktor-kehrwert', factors: [f('v0', -1)] }] },
  { id: 'anfahrzeit-m', level: 2, target: TA, formula: TA_FORMULA, factors: [f('m', 1)], wrongs: [{ rule: 'phys-bew-faktor-kehrwert', factors: [f('m', -1)] }, { rule: 'phys-bew-faktor-quadrat', factors: [f('m', 2)] }] },
  { id: 'beschleunigung-m', level: 2, target: AA, formula: AA_FORMULA, factors: [f('m', -1)], wrongs: [{ rule: 'phys-bew-faktor-kehrwert', factors: [f('m', 1)] }, { rule: 'phys-bew-faktor-quadrat', factors: [f('m', -2)] }] },
  {
    id: 'bremsweg-vm',
    level: 3,
    target: SB,
    formula: SB_FORMULA,
    factors: [f('v0', 2), f('m', 1)],
    wrongs: [
      { rule: 'phys-bew-faktor-linear', factors: [f('v0', 1), f('m', 1)] },
      { rule: 'phys-bew-faktor-kehrwert', factors: [f('v0', 2), f('m', -1)] },
      { rule: 'phys-bew-faktor-quadrat', factors: [f('v0', 2), f('m', 2)] },
    ],
  },
  {
    id: 'bremsweg-vf',
    level: 3,
    target: SB,
    formula: SB_FORMULA,
    factors: [f('v0', 2), f('F', -1)],
    wrongs: [
      { rule: 'phys-bew-faktor-linear', factors: [f('v0', 1), f('F', -1)] },
      { rule: 'phys-bew-faktor-kehrwert', factors: [f('v0', 2), f('F', 1)] },
      { rule: 'phys-bew-faktor-quadrat', factors: [f('v0', 2), f('F', -2)] },
    ],
  },
  {
    id: 'anfahrzeit-mf',
    level: 3,
    target: TA,
    formula: TA_FORMULA,
    factors: [f('m', 1), f('F', -1)],
    wrongs: [
      { rule: 'phys-bew-faktor-kehrwert', factors: [f('m', -1), f('F', -1)] },
      { rule: 'phys-bew-faktor-quadrat', factors: [f('m', 2), f('F', -1)] },
    ],
  },
  {
    id: 'bremszeit-vm',
    level: 3,
    target: TB,
    formula: TB_FORMULA,
    factors: [f('v0', 1), f('m', 1)],
    wrongs: [
      { rule: 'phys-bew-faktor-quadrat', factors: [f('v0', 2), f('m', 1)] },
      { rule: 'phys-bew-faktor-kehrwert', factors: [f('v0', 1), f('m', -1)] },
    ],
  },
]

const SYM_TEX: Readonly<Record<FSym, string>> = { v0: 'v_0', m: 'm', F: 'F' }
function propLatex(kind: FactorKind, factors: readonly Factor[]): string {
  const name = (s: FSym) => (s === 'F' ? (kind.target.braking ? 'F_\\mathrm{B}' : 'F_\\mathrm{A}') : s === 'v0' && !kind.target.braking ? 'v' : SYM_TEX[s])
  const pow = (x: Factor) => (Math.abs(x.exp) === 1 ? name(x.sym) : `${name(x.sym)}^{${Math.abs(x.exp)}}`)
  const up = factors.filter((x) => x.exp > 0).map(pow)
  const down = factors.filter((x) => x.exp < 0).map(pow)
  const num = up.length > 0 ? up.join('\\,') : '1'
  return down.length > 0 ? T`${kind.target.tex} \sim \frac{${num}}{${down.join('\\,')}}` : T`${kind.target.tex} \sim ${num}`
}
const ratioOf = (factors: readonly Factor[], r: Readonly<Record<FSym, number>>) => factors.reduce((k, x) => k * r[x.sym] ** x.exp, 1)
const FORCE_SCALE = [1.25, 1.5, 2, 0.8, 0.75, 0.5]

export const KRAFT_FAKTOR_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: [],
  2: ['phys-bew-faktor-linear', 'phys-bew-faktor-quadrat', 'phys-bew-faktor-kehrwert'],
  3: ['phys-bew-faktor-linear', 'phys-bew-faktor-quadrat', 'phys-bew-faktor-kehrwert'],
  4: [],
  5: [],
}

function factorTask(rng: Rng, ref: TaskRef, focus: string | undefined, kind: FactorKind, mv: Mover): PhysCalc | null {
  const changes = (s: FSym) => kind.factors.some((x) => x.sym === s)
  const brake = kind.target.braking
  const speeds = [...mv.speeds]
  const pairOf = (list: readonly number[]) => {
    const pairs = list.flatMap((a) => list.filter((b) => Math.abs(b / a - 1) >= 0.2 && Number((b / a).toFixed(2)) === b / a).map((b) => [a, b] as const))
    return pairs.length > 0 ? rng.pick(pairs) : null
  }
  const vPair = changes('v0') ? pairOf(speeds) : null
  if (changes('v0') && !vPair) return null
  const mPair = changes('m') ? pairOf(mv.masses) : null
  if (changes('m') && !mPair) return null
  const v1 = vPair ? vPair[0] : rng.pick(speeds)
  const v2 = vPair ? vPair[1] : v1
  const m1 = mPair ? mPair[0] : rng.pick(mv.masses)
  const m2 = mPair ? mPair[1] : m1
  const a1 = rng.pick(brake ? mv.brakes : mv.accels)
  const F1 = two(massKg(mv, m1) * a1)
  const fk = changes('F') ? rng.pick(FORCE_SCALE) : 1
  const F2 = F1 * fk
  if (!readable(F1) || !readable(F2)) return null
  const v1Si = toSi(v1, mv.kind)
  const exactOld = kind.target.unit === 'm' ? (massKg(mv, m1) * v1Si * v1Si) / (2 * F1) : kind.target.unit === 's' ? (massKg(mv, m1) * v1Si) / F1 : F1 / massKg(mv, m1)
  const q1 = two(exactOld)
  if (!(q1 > 0)) return null
  const ratios: Record<FSym, number> = { v0: v2 / v1, m: m2 / m1, F: fk }
  const k = ratioOf(kind.factors, ratios)
  if (Math.abs(k - 1) < 0.05) return null
  const result = q1 * k
  const qTex = (x: number) => givenLatex(x, kind.target.unit, 3)
  const vName = brake ? 'v_0' : 'v'
  // Text: der alte Wert, dann was sich ändert
  const parts: string[] = []
  if (changes('v0')) parts.push(`bei $${givenSpeed(mv, v2)}$ statt $${givenSpeed(mv, v1)}$`)
  if (changes('m')) parts.push(`mit der Masse $${givenMass(mv, m2)}$ statt $${givenMass(mv, m1)}$`)
  if (changes('F')) parts.push(`mit ${brake ? 'einer Bremskraft' : `einer ${DRIVES[mv.drive].nom.replace(/^die /, '')}`}, die $${givenNumber(fk, 2)}$-mal so groß ist`)
  const same: string[] = []
  if (!changes('F') && kind.id !== 'beschleunigung-m') same.push(brake ? 'die Bremskraft' : DRIVES[mv.drive].nom)
  if (!changes('m')) same.push('die Masse')
  if (kind.id === 'beschleunigung-m') same.push(DRIVES[mv.drive].nom)
  if (kind.id === 'anfahrzeit-m' || kind.id === 'anfahrzeit-mf') same.push('die Endgeschwindigkeit')
  let note: string
  const massTxt = changes('m') ? '' : ` (Masse $${givenMass(mv, m1)}$)`
  if (kind.target.unit === 'm') note = `${mv.who}${massTxt} ${mv.verb} mit $v_0 = ${givenSpeed(mv, v1)}$ ${mv.where}${changes('m') ? `, die Masse beträgt $${givenMass(mv, m1)}$` : ''}. Bei einer Vollbremsung kommt ${mv.pron} nach $s_\\mathrm{B} = ${qTex(q1)}$ zum Stehen.`
  else if (brake) note = `${mv.who}${massTxt} ${mv.verb} mit $v_0 = ${givenSpeed(mv, v1)}$ ${mv.where}${changes('m') ? `, die Masse beträgt $${givenMass(mv, m1)}$` : ''}. Eine Vollbremsung dauert $t_\\mathrm{B} = ${qTex(q1)}$.`
  else if (kind.id === 'anfahrzeit-m' || kind.id === 'anfahrzeit-mf') note = `${mv.who}${massTxt} ${mv.start}${changes('m') ? `; die Masse beträgt $${givenMass(mv, m1)}$` : ''}. Bis $v = ${givenSpeed(mv, v1)}$ braucht ${mv.pron} $t = ${qTex(q1)}$.`
  else note = `${mv.who} ${mv.start}; mit der Masse $${givenMass(mv, m1)}$ beschleunigt ${mv.pron} mit $a = ${qTex(q1)}$.`
  const askWhat = kind.target.unit === 'm' ? 'Wie lang ist der Bremsweg' : brake ? 'Wie lange dauert die Vollbremsung' : kind.target.unit === 's' ? 'Wie lange braucht es' : 'Wie stark beschleunigt es'
  note += ` ${askWhat.replace(/es$/, mv.pron)} ${parts.join(' und ')}, wenn ${same.join(' und ')} gleich ${same.length > 1 ? 'bleiben' : 'bleibt'}?`
  void vName
  const steps: GuidedStep[] = []
  const prop = propLatex(kind, kind.factors)
  const varName = (x: Factor) => (x.sym === 'v0' ? 'der Anfangsgeschwindigkeit' : x.sym === 'm' ? 'der Masse' : brake ? 'der Bremskraft' : 'der Antriebskraft')
  steps.push({
    id: 'abhaengig',
    title: 'Wie hängt es ab?',
    question: `Wie hängt ${kind.target.name} von ${kind.factors.map(varName).join(' und ')} ab, wenn alles andere gleich bleibt? Denk an $${kind.formula}$.`,
    choices: textChoices(
      rng,
      `$${prop}$`,
      kind.wrongs.map((w) => ({ rule: w.rule, content: `$${propLatex(kind, w.factors)}$` })),
      focus,
    ),
    hint: `Lies in der Formel ab, mit welcher Hochzahl jede Größe vorkommt und ob sie im Zähler oder im Nenner steht.`,
    explanation: {
      detailed: T`Aus $${kind.formula}$ folgt $${prop}$. ${kind.factors.some((x) => x.sym === 'm' && x.exp > 0) ? `Mehr Masse heißt bei gleicher Kraft weniger ${kind.target.braking ? 'Verzögerung' : 'Beschleunigung'}, also ${kind.target.unit === 'm' ? 'ein längerer Weg' : 'eine längere Zeit'}. ` : ''}Ändert sich eine Größe um einen Faktor, ändert sich ${kind.target.name} um diesen Faktor hoch der Hochzahl, im Nenner umgekehrt.`,
      short: `$${prop}$`,
    },
    established: prop,
    cards: [GRUNDGESETZ_CARDS.faktor],
  })
  const kWrong = kind.wrongs.map((w) => ({ rule: w.rule, value: ratioOf(w.factors, ratios) }))
  const pairs: Record<FSym, readonly [number, number]> = { v0: [v1, v2], m: [m1, m2], F: [1, fk] }
  const factorText = kind.factors
    .map((x) => {
      const [before, after] = pairs[x.sym]
      const up = x.exp > 0 ? after : before
      const down = x.exp > 0 ? before : after
      const r = T`\frac{${givenNumber(up, 2)}}{${givenNumber(down, 2)}}`
      const e = Math.abs(x.exp)
      return e === 1 ? r : T`\left(${r}\right)^{${e}}`
    })
    .join(T` \cdot `)
  if (kind.level === 3) {
    const showK = (y: number) => T`k = ${valueLatex(y)}`
    const kc = valueChoices(rng, k, kWrong, showK, focus)
    if (kc.choices.length < 3) return null
    steps.push({
      id: 'faktor',
      title: 'Faktor',
      question: `Um welchen Faktor $k$ ändert sich ${kind.target.name}?`,
      choices: kc.choices,
      hint: 'Jede Größe, die sich ändert, bringt ihren Faktor mit ihrer Hochzahl mit; die Faktoren werden malgenommen.',
      explanation: { detailed: T`$k = ${factorText} = ${valueLatex(k)}$.`, short: `$${showK(k)}$` },
      established: showK(k),
      cards: [GRUNDGESETZ_CARDS.faktor],
    })
  }
  const showR = (y: number) => T`${kind.target.tex} = ${qtyLatex(y, kind.target.unit)}`
  const wrong: Wrong[] = kWrong.map((w) => ({ rule: w.rule, value: q1 * w.value }))
  const { choices, kept } = valueChoices(rng, result, wrong, showR, focus)
  if (choices.length < 3) return null
  steps.push({
    id: 'ergebnis',
    title: 'Ergebnis',
    question: `Wie groß ist ${kind.target.name} jetzt?`,
    choices,
    hint: 'Nimm den alten Wert mal den Faktor. Neu in die ganze Formel einsetzen ist nicht nötig.',
    explanation: { detailed: T`$k = ${factorText} = ${valueLatex(k)}$, also $${kind.target.tex} = ${qTex(q1)} \cdot ${valueLatex(k)} = ${qtyLatex(result, kind.target.unit)}$.`, short: `$${showR(result)}$` },
    established: showR(result),
    cards: [GRUNDGESETZ_CARDS.faktor],
    numeric: numericOf(result, kept, kind.target.unit, OPTIONS[kind.target.unit] ?? null),
  })
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && KRAFT_FAKTOR_RULES[kind.level].includes(focus) && !has(steps, focus)) return null
  // Bild: die neue Situation (Bremsen bis zum Stillstand bzw. Anfahren aus dem Stand)
  const v2Si = toSi(v2, mv.kind)
  let figure: MotionFigure
  if (kind.target.unit === 'm') {
    const a = (v2Si * v2Si) / (2 * result)
    figure = motionFigure(mv, v2Si, -a, v2Si / a, `${mv.the} bremst mit den neuen Werten bis zum Stillstand, ${valueText(result)} m weit.`)
  } else if (brake) {
    const a = v2Si / result
    figure = motionFigure(mv, v2Si, -a, result, `${mv.the} bremst mit den neuen Werten bis zum Stillstand, ${valueText(result)} s lang.`)
  } else if (kind.target.unit === 's') {
    const a = v2Si / result
    figure = motionFigure(mv, 0, a, result, `${mv.the} beschleunigt mit den neuen Werten aus dem Stand, ${valueText(result)} s lang.`)
  } else {
    figure = motionFigure(mv, 0, result, Math.min(toSi(Math.max(...speeds), mv.kind) / result, 60), `${mv.the} beschleunigt mit den neuen Werten aus dem Stand.`)
  }
  return {
    task: {
      ref,
      instruction: 'Faktorfrage: ohne neu einzusetzen',
      note,
      steps,
      cards: [GRUNDGESETZ_CARDS.faktor],
      answerLabel: kind.target.tex,
      resultLatex: showR(result),
      resultMotion: figure,
    },
    form: `kb-faktor:${kind.level}:${kind.id}`,
    substance: mv.id,
  }
}

function faktorTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const lv = level >= 3 ? 3 : 2
  const own = focus !== undefined && KRAFT_FAKTOR_RULES[lv].includes(focus)
  const kinds = KRAFT_FACTOR_KINDS.filter((k) => k.level === lv && (!own || k.wrongs.some((w) => w.rule === focus)))
  if (kinds.length === 0) return null
  const kind = kinds.find((k) => k.id === sub) ?? rng.pick(kinds)
  const pool = MOVERS.filter((mv) => (kind.target.braking ? canBrake(mv) : canStart(mv)) && (!kind.factors.some((x) => x.sym === 'm') || mv.masses.length > 1))
  const mv = rng.pick(pool)
  return retry(() => factorTask(rng, ref, focus, kind, mv))
}

// ---------------------------------------------------------------- Rechenarten

const unique = (lists: readonly (readonly string[])[]) => [...new Set(lists.flat())]

export const GRUNDGESETZ_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'kraft-beschleunigung',
    part: GRUNDGESETZ_PART,
    weights: { 1: 1, 2: 0.75, 3: 0.75 },
    errors: unique([KB_LEVEL_RULES[1], KB_LEVEL_RULES[2], KB_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => kbTask(level, rng, ref, focus),
    example: (level, rng, sub) => kbTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'kraft-faktor',
    part: GRUNDGESETZ_PART,
    weights: { 2: 0.25, 3: 0.25 },
    errors: unique([KRAFT_FAKTOR_RULES[2], KRAFT_FAKTOR_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => faktorTask(level, rng, ref, focus),
    example: (level, rng, sub) => faktorTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
