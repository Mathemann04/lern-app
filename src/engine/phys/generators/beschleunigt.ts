import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type MotionBody, type MotionFigure, chainPieces, givenLatex, givenNumber, qtyLatex, valueLatex } from '../motion.ts'
import { FREE_UNITS, type Given, type Wrong, cap, fewDecimals, givenOf, numericOf, retry, textChoices, valueChoices, valueText } from './gleichfoermig.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'
import { FALL_CARDS } from './fall.ts'
import { quadRoots, rootsStep, termsLatex } from './quadratic.ts'

// Baustein „Beschleunigen und Bremsen“ der Tätigkeit „Bewegungen“ (M10 Schritt 2a-2, docs/PHYSIK.md „Bewegungen geradeaus“),
// zwei Rechenarten mit dem Rechenweg der Vorlesung (docs/PLAN-M10.md, „Rechnungen, geführt“):
// - „beschleunigt“: die vier Grundformeln bei konstanter Beschleunigung (t₀ = 0, x₀ = 0, s = zurückgelegte Strecke).
//   Grundlagen: aus dem Stand, zwei Angaben in SI-Einheiten, Formel wählen und einsetzen (zwölf Arten). Vertiefung: drei
//   Angaben, auch km/h und km, „aus dem Stand“ und „bis zum Stillstand“ als Angabe, beim Bremsen die Achse in
//   Bewegungsrichtung (a < 0), die Formel ohne die Größe, die man weder kennt noch braucht, allgemein umstellen, in SI
//   einsetzen; manchmal eine Masse als ablenkende Angabe. Klausurniveau: zwei gesuchte Größen nacheinander (die zweite mit
//   der ersten) oder der Anhalteweg aus Reaktionsweg und Bremsweg.
// - „bremsweg-faktor“: Faktorfragen ohne einzusetzen (doppelte Geschwindigkeit, vierfacher Bremsweg, aber doppelte
//   Bremszeit; aus dem Stand doppelte Zeit, vierfache Strecke). Vertiefung eine Änderung, Klausurniveau zwei auf einmal.
// Geprüft wird beim Einsetzen: Vorzeichen (beim Bremsen ist a negativ), Einheit, Größenordnung; der Schritt mit der Zahl ist
// der letzte (freier Modus). Bild „Bewegung abspielen“ mit Pfeil für a und schräger v-t-Geraden beim Ergebnis.

const T = String.raw
const PART = 'beschleunigt'

export const BESCHLEUNIGT_CARDS = {
  formeln: 'phys-beschleunigt',
  bremsen: 'phys-bremsen',
  faktor: 'phys-bremsweg-faktor',
} as const

// ---------------------------------------------------------------- Größen

export type Sym = 'v0' | 'v' | 'a' | 't' | 's'
export const SYMS: readonly Sym[] = ['v0', 'v', 'a', 't', 's']
// Werte in SI (m/s, m/s², s, m); beim Bremsen ist a negativ (Achse in Bewegungsrichtung)
export type Q5 = Readonly<Record<Sym, number>>

const TEX: Readonly<Record<Sym, string>> = { v0: 'v_0', v: 'v', a: 'a', t: 't', s: 's' }
const SI: Readonly<Record<Sym, string>> = { v0: 'm/s', v: 'm/s', a: 'm/s^2', t: 's', s: 'm' }
const NAME: Readonly<Record<Sym, string>> = { v0: 'die Anfangsgeschwindigkeit', v: 'die Endgeschwindigkeit', a: 'die Beschleunigung', t: 'die Zeit', s: 'die Strecke' }

// Die übrigen Größen aus drei (oder vier) bekannten; null, wenn es so nicht geht (negative Wurzel, Umkehr, keine Zeit)
export function complete(k: Partial<Record<Sym, number>>): Q5 | null {
  let { v0, v, a, t, s } = k
  const no = (x: number | undefined) => x === undefined
  if (no(v0) && no(v)) {
    v0 = s! / t! - 0.5 * a! * t!
    v = v0 + a! * t!
  } else if (no(v0) && no(a)) {
    v0 = (2 * s!) / t! - v!
    a = (v! - v0) / t!
  } else if (no(v0) && no(t)) {
    v0 = Math.sqrt(v! * v! - 2 * a! * s!)
    t = (v! - v0) / a!
  } else if (no(v0) && no(s)) {
    v0 = v! - a! * t!
    s = ((v0 + v!) / 2) * t!
  } else if (no(v) && no(a)) {
    a = (2 * (s! - v0! * t!)) / t! ** 2
    v = v0! + a * t!
  } else if (no(v) && no(t)) {
    v = Math.sqrt(v0! * v0! + 2 * a! * s!)
    t = Math.abs(a!) < 1e-12 ? s! / v0! : (v - v0!) / a!
  } else if (no(v) && no(s)) {
    v = v0! + a! * t!
    s = ((v0! + v) / 2) * t!
  } else if (no(a) && no(t)) {
    t = (2 * s!) / (v0! + v!)
    a = (v! - v0!) / t
  } else if (no(a) && no(s)) {
    a = (v! - v0!) / t!
    s = ((v0! + v!) / 2) * t!
  } else if (no(t) && no(s)) {
    t = (v! - v0!) / a!
    s = ((v0! + v!) / 2) * t
  }
  if (no(v0)) v0 = v! - a! * t!
  if (no(v)) v = v0! + a! * t!
  if (no(a)) a = (v! - v0!) / t!
  if (no(t)) t = (2 * s!) / (v0! + v!)
  if (no(s)) s = ((v0! + v!) / 2) * t!
  const q = { v0: v0!, v: v!, a: a!, t: t!, s: s! }
  if (!SYMS.every((x) => Number.isFinite(q[x]))) return null
  if (!(q.t > 0) || !(q.s > 0) || q.v0 < -1e-9 || q.v < -1e-9) return null
  return { ...q, v0: Math.max(0, q.v0), v: Math.max(0, q.v) }
}

// ---------------------------------------------------------------- Situationen

type Kind = 'kmh' | 'ms'

export type Accelerator = {
  readonly id: string
  // „Ein Auto“ (Satzanfang), „das Auto“ (im Satz), „es“
  readonly who: string
  readonly the: string
  readonly pron: string
  // „fährt“, „läuft“ (gleichbleibend unterwegs)
  readonly verb: string
  readonly where: string
  readonly body: MotionBody
  readonly kind: Kind
  // Anfahren aus dem Stand als Satzteil nach who („fährt an einer Ampel aus dem Stand an“); ohne Angabe kein Anfahren
  readonly start?: string
  // Geschwindigkeiten in der Einheit der Art, Beschleunigungen beim Anfahren und Beträge beim Bremsen in m/s²
  readonly speeds: readonly number[]
  readonly accels: readonly number[]
  readonly brakes: readonly number[]
  // Masse in kg als ablenkende Angabe (Vertiefung, Klausurniveau)
  readonly mass?: readonly number[]
  // wer bremst (Anhalteweg): „Die Fahrerin“; ohne Angabe kein Anhalteweg
  readonly driver?: string
  // lange Bremswege in Kilometern angeben (Züge)
  readonly km?: true
  // Faktorfragen mit trockener und nasser Straße
  readonly road?: true
}

export const ACCELERATORS: readonly Accelerator[] = [
  { id: 'auto', who: 'Ein Auto', the: 'das Auto', pron: 'es', verb: 'fährt', where: 'auf einer Landstraße', body: 'vehicle', kind: 'kmh', start: 'fährt an einer Ampel aus dem Stand an', speeds: [36, 45, 50, 54, 60, 72, 80, 90, 100, 108], accels: [1.5, 2, 2.5, 3, 3.5], brakes: [4, 5, 6, 6.5, 7, 7.5, 8], mass: [1200, 1350, 1500, 1800], driver: 'Die Fahrerin', road: true },
  { id: 'motorrad', who: 'Ein Motorrad', the: 'das Motorrad', pron: 'es', verb: 'fährt', where: 'auf einer Bundesstraße', body: 'vehicle', kind: 'kmh', start: 'fährt an einer Ampel aus dem Stand an', speeds: [45, 54, 60, 72, 90, 108], accels: [3, 3.5, 4, 4.5, 5], brakes: [6, 6.5, 7, 7.5, 8, 8.5], mass: [180, 220, 250], driver: 'Der Fahrer', road: true },
  { id: 'lkw', who: 'Ein Lkw', the: 'der Lkw', pron: 'er', verb: 'fährt', where: 'auf der Autobahn', body: 'vehicle', kind: 'kmh', start: 'fährt an einer Baustelle aus dem Stand an', speeds: [36, 45, 54, 60, 72, 80, 90], accels: [0.5, 0.6, 0.8, 1, 1.2], brakes: [3, 3.5, 4, 4.5, 5], mass: [12000, 18000, 24000, 40000], driver: 'Der Fahrer', road: true },
  { id: 'bus', who: 'Ein Linienbus', the: 'der Bus', pron: 'er', verb: 'fährt', where: 'in der Stadt', body: 'vehicle', kind: 'kmh', start: 'fährt an einer Haltestelle aus dem Stand an', speeds: [30, 36, 40, 45, 50, 54], accels: [1, 1.2, 1.5], brakes: [1.5, 2, 2.5, 3], mass: [12000, 15000], driver: 'Die Busfahrerin', road: true },
  { id: 'strassenbahn', who: 'Eine Straßenbahn', the: 'die Straßenbahn', pron: 'sie', verb: 'fährt', where: 'durch die Innenstadt', body: 'vehicle', kind: 'kmh', start: 'fährt an einer Haltestelle aus dem Stand an', speeds: [30, 36, 40, 45, 54], accels: [0.8, 1, 1.2, 1.3], brakes: [1.2, 1.5, 2, 2.5], driver: 'Der Fahrer' },
  { id: 'ice', who: 'Ein ICE', the: 'der ICE', pron: 'er', verb: 'fährt', where: 'auf einer Schnellfahrstrecke', body: 'vehicle', kind: 'kmh', start: 'fährt in einem Bahnhof aus dem Stand an', speeds: [108, 144, 162, 180, 198, 216, 252, 270], accels: [0.4, 0.5, 0.6], brakes: [0.5, 0.6, 0.8, 1], mass: [400000, 450000], driver: 'Die Lokführerin', km: true },
  { id: 'gueterzug', who: 'Ein Güterzug', the: 'der Güterzug', pron: 'er', verb: 'fährt', where: 'auf einer Bahnstrecke', body: 'vehicle', kind: 'kmh', start: 'fährt in einem Bahnhof aus dem Stand an', speeds: [36, 45, 54, 60, 72, 80, 90], accels: [0.1, 0.15, 0.2, 0.25], brakes: [0.3, 0.4, 0.5], mass: [1500000, 2000000], driver: 'Der Lokführer', km: true },
  { id: 'ubahn', who: 'Eine U-Bahn', the: 'die U-Bahn', pron: 'sie', verb: 'fährt', where: 'zwischen zwei Stationen', body: 'vehicle', kind: 'kmh', start: 'fährt an einer Station aus dem Stand an', speeds: [36, 45, 54, 60, 72, 80], accels: [0.8, 1, 1.2, 1.3], brakes: [1, 1.2, 1.3, 1.5], driver: 'Die Fahrerin' },
  { id: 'radfahrerin', who: 'Eine Radfahrerin', the: 'die Radfahrerin', pron: 'sie', verb: 'fährt', where: 'auf einem Radweg', body: 'person', kind: 'kmh', start: 'fährt an einer Ampel aus dem Stand los', speeds: [12, 15, 18, 20, 24, 27, 30], accels: [0.5, 0.8, 1, 1.2, 1.5], brakes: [2, 2.5, 3, 3.5, 4], mass: [70, 80, 90], driver: 'Die Radfahrerin', road: true },
  { id: 'escooter', who: 'Ein E-Scooter', the: 'der E-Scooter', pron: 'er', verb: 'fährt', where: 'auf einem Radweg', body: 'person', kind: 'kmh', start: 'fährt aus dem Stand los', speeds: [10, 12, 15, 18, 20], accels: [0.8, 1, 1.2, 1.5], brakes: [2, 2.5, 3, 3.5], driver: 'Der Fahrer' },
  { id: 'sprinterin', who: 'Eine Sprinterin', the: 'die Sprinterin', pron: 'sie', verb: 'läuft', where: 'auf der Laufbahn', body: 'person', kind: 'ms', start: 'läuft aus dem Stand los', speeds: [6, 7, 8, 8.5, 9, 9.5, 10], accels: [2, 2.5, 3, 3.5, 4], brakes: [2, 2.5, 3, 4], mass: [55, 60, 65] },
  { id: 'skifahrer', who: 'Ein Skifahrer', the: 'der Skifahrer', pron: 'er', verb: 'fährt', where: 'im flachen Auslauf einer Piste', body: 'person', kind: 'ms', speeds: [8, 10, 12, 14, 15, 16, 18], accels: [], brakes: [1.5, 2, 2.5, 3, 3.5], mass: [70, 80, 90] },
  { id: 'flugzeug', who: 'Ein Verkehrsflugzeug', the: 'das Flugzeug', pron: 'es', verb: 'rollt', where: 'auf der Startbahn', body: 'vehicle', kind: 'kmh', start: 'rollt auf der Startbahn aus dem Stand an', speeds: [180, 216, 234, 252, 270, 288], accels: [1.8, 2, 2.2, 2.5, 3], brakes: [], mass: [60000, 70000, 75000] },
  { id: 'landung', who: 'Ein Verkehrsflugzeug', the: 'das Flugzeug', pron: 'es', verb: 'rollt', where: 'nach dem Aufsetzen auf der Landebahn', body: 'vehicle', kind: 'kmh', speeds: [216, 234, 252, 270], accels: [], brakes: [2, 2.5, 3, 3.5], mass: [60000, 70000, 75000] },
  { id: 'paket', who: 'Ein Paket', the: 'das Paket', pron: 'es', verb: 'fährt', where: 'auf einem Förderband', body: 'object', kind: 'ms', start: 'setzt sich mit dem Band aus dem Stand in Bewegung', speeds: [0.5, 0.6, 0.8, 1, 1.2, 1.5], accels: [0.2, 0.25, 0.3, 0.4, 0.5], brakes: [0.25, 0.3, 0.4, 0.5], mass: [2, 5, 8, 12] },
  { id: 'laufkatze', who: 'Die Laufkatze eines Hallenkrans', the: 'die Laufkatze', pron: 'sie', verb: 'fährt', where: 'unter der Hallendecke', body: 'object', kind: 'ms', start: 'fährt aus dem Stand an', speeds: [0.5, 0.6, 0.8, 1, 1.25], accels: [0.2, 0.25, 0.3, 0.4], brakes: [0.2, 0.25, 0.3, 0.4, 0.5], mass: [500, 800, 1200] },
  { id: 'rennwagen', who: 'Ein Rennwagen', the: 'der Rennwagen', pron: 'er', verb: 'fährt', where: 'auf einer Rennstrecke', body: 'vehicle', kind: 'kmh', start: 'startet aus dem Stand', speeds: [108, 144, 180, 198, 216, 252], accels: [6, 7, 8, 9, 10], brakes: [10, 12, 14, 15], mass: [750, 800], driver: 'Die Fahrerin' },
  { id: 'gepard', who: 'Ein Gepard', the: 'der Gepard', pron: 'er', verb: 'rennt', where: 'durch die Savanne', body: 'object', kind: 'ms', start: 'sprintet aus dem Stand los', speeds: [15, 18, 20, 22, 25], accels: [5, 6, 7, 8], brakes: [6, 7, 8, 9], mass: [40, 50, 60] },
  { id: 'inlineskaterin', who: 'Eine Inlineskaterin', the: 'die Inlineskaterin', pron: 'sie', verb: 'rollt', where: 'auf einem Radweg', body: 'person', kind: 'ms', start: 'rollt aus dem Stand los', speeds: [3, 4, 5, 6], accels: [0.5, 0.8, 1, 1.2], brakes: [0.8, 1, 1.2, 1.5], driver: 'Die Inlineskaterin' },
]

const SPEED_UNIT: Readonly<Record<Kind, string>> = { kmh: 'km/h', ms: 'm/s' }
const toSi = (speed: number, kind: Kind) => (kind === 'kmh' ? speed / 3.6 : speed)

// ---------------------------------------------------------------- Formeln

type F = { readonly tex: string; readonly f: (q: Q5) => number }
type Alt = F & { readonly rule: string }
type Solved = { readonly right: F; readonly alts: readonly Alt[]; readonly isolated?: true }

const sq = (x: number) => x * x
const root = (x: number) => (x < 0 ? Number.NaN : Math.sqrt(x))

// die vier Grundformeln (t₀ = 0, x₀ = 0), je nach der Größe, die in ihr fehlt
export type Missing = 't' | 's' | 'a' | 'v'
export const BASE: Readonly<Record<Missing, string>> = {
  s: T`v = v_0 + a\,t`,
  v: T`s = v_0\,t + \frac{1}{2}\,a\,t^2`,
  t: T`v^2 = v_0^2 + 2\,a\,s`,
  a: T`s = \frac{v_0 + v}{2}\,t`,
}
const MISSING: readonly Missing[] = ['s', 'v', 't', 'a']

// nach jeder Größe umgestellt, mit den typischen Fehlern beim Umstellen (und beim Ausrechnen, wenn die Formel schon nach der
// Größe aufgelöst ist)
export const SOLVED: Readonly<Record<Missing, Partial<Readonly<Record<Sym, Solved>>>>> = {
  t: {
    v: {
      right: { tex: T`v = \sqrt{v_0^2 + 2\,a\,s}`, f: (q) => root(sq(q.v0) + 2 * q.a * q.s) },
      alts: [
        { rule: 'phys-bew-wurzel-einzeln', tex: T`v = v_0 + \sqrt{2\,a\,s}`, f: (q) => q.v0 + root(2 * q.a * q.s) },
        { rule: 'phys-bew-wurzel-vergessen', tex: T`v = v_0^2 + 2\,a\,s`, f: (q) => sq(q.v0) + 2 * q.a * q.s },
        { rule: 'phys-bew-halb-vergessen', tex: T`v = \sqrt{v_0^2 + a\,s}`, f: (q) => root(sq(q.v0) + q.a * q.s) },
        { rule: 'phys-bew-ohne-v0', tex: T`v = \sqrt{2\,a\,s}`, f: (q) => root(2 * q.a * q.s) },
      ],
    },
    v0: {
      right: { tex: T`v_0 = \sqrt{v^2 - 2\,a\,s}`, f: (q) => root(sq(q.v) - 2 * q.a * q.s) },
      alts: [
        { rule: 'phys-bew-umstellen-vorzeichen', tex: T`v_0 = \sqrt{v^2 + 2\,a\,s}`, f: (q) => root(sq(q.v) + 2 * q.a * q.s) },
        { rule: 'phys-bew-wurzel-einzeln', tex: T`v_0 = v - \sqrt{2\,a\,s}`, f: (q) => q.v - root(2 * q.a * q.s) },
        { rule: 'phys-bew-halb-vergessen', tex: T`v_0 = \sqrt{v^2 - a\,s}`, f: (q) => root(sq(q.v) - q.a * q.s) },
        { rule: 'phys-bew-wurzel-vergessen', tex: T`v_0 = v^2 - 2\,a\,s`, f: (q) => sq(q.v) - 2 * q.a * q.s },
      ],
    },
    a: {
      right: { tex: T`a = \frac{v^2 - v_0^2}{2\,s}`, f: (q) => (sq(q.v) - sq(q.v0)) / (2 * q.s) },
      alts: [
        { rule: 'phys-bew-halb-vergessen', tex: T`a = \frac{v^2 - v_0^2}{s}`, f: (q) => (sq(q.v) - sq(q.v0)) / q.s },
        { rule: 'phys-bew-start-ende-vertauscht', tex: T`a = \frac{v_0^2 - v^2}{2\,s}`, f: (q) => (sq(q.v0) - sq(q.v)) / (2 * q.s) },
        { rule: 'phys-bew-differenz-quadrat', tex: T`a = \frac{(v - v_0)^2}{2\,s}`, f: (q) => sq(q.v - q.v0) / (2 * q.s) },
        { rule: 'phys-bew-kehrwert', tex: T`a = \frac{2\,s}{v^2 - v_0^2}`, f: (q) => (2 * q.s) / (sq(q.v) - sq(q.v0)) },
      ],
    },
    s: {
      right: { tex: T`s = \frac{v^2 - v_0^2}{2\,a}`, f: (q) => (sq(q.v) - sq(q.v0)) / (2 * q.a) },
      alts: [
        { rule: 'phys-bew-halb-vergessen', tex: T`s = \frac{v^2 - v_0^2}{a}`, f: (q) => (sq(q.v) - sq(q.v0)) / q.a },
        { rule: 'phys-bew-start-ende-vertauscht', tex: T`s = \frac{v_0^2 - v^2}{2\,a}`, f: (q) => (sq(q.v0) - sq(q.v)) / (2 * q.a) },
        { rule: 'phys-bew-differenz-quadrat', tex: T`s = \frac{(v - v_0)^2}{2\,a}`, f: (q) => sq(q.v - q.v0) / (2 * q.a) },
        { rule: 'phys-bew-kehrwert', tex: T`s = \frac{2\,a}{v^2 - v_0^2}`, f: (q) => (2 * q.a) / (sq(q.v) - sq(q.v0)) },
      ],
    },
  },
  s: {
    v: {
      isolated: true,
      right: { tex: T`v = v_0 + a\,t`, f: (q) => q.v0 + q.a * q.t },
      alts: [
        { rule: 'phys-bew-ohne-v0', tex: T`v = a\,t`, f: (q) => q.a * q.t },
        { rule: 'phys-bew-mal-statt-geteilt', tex: T`v = v_0 + \frac{a}{t}`, f: (q) => q.v0 + q.a / q.t },
        { rule: 'phys-bew-formel-verwechselt', tex: T`v = v_0\,t + \frac{1}{2}\,a\,t^2`, f: (q) => q.v0 * q.t + 0.5 * q.a * sq(q.t) },
      ],
    },
    v0: {
      right: { tex: T`v_0 = v - a\,t`, f: (q) => q.v - q.a * q.t },
      alts: [
        { rule: 'phys-bew-umstellen-vorzeichen', tex: T`v_0 = v + a\,t`, f: (q) => q.v + q.a * q.t },
        { rule: 'phys-bew-mal-statt-geteilt', tex: T`v_0 = v - \frac{a}{t}`, f: (q) => q.v - q.a / q.t },
      ],
    },
    a: {
      right: { tex: T`a = \frac{v - v_0}{t}`, f: (q) => (q.v - q.v0) / q.t },
      alts: [
        { rule: 'phys-bew-start-ende-vertauscht', tex: T`a = \frac{v_0 - v}{t}`, f: (q) => (q.v0 - q.v) / q.t },
        { rule: 'phys-bew-kehrwert', tex: T`a = \frac{t}{v - v_0}`, f: (q) => q.t / (q.v - q.v0) },
        { rule: 'phys-bew-umstellen-vorzeichen', tex: T`a = \frac{v + v_0}{t}`, f: (q) => (q.v + q.v0) / q.t },
      ],
    },
    t: {
      right: { tex: T`t = \frac{v - v_0}{a}`, f: (q) => (q.v - q.v0) / q.a },
      alts: [
        { rule: 'phys-bew-start-ende-vertauscht', tex: T`t = \frac{v_0 - v}{a}`, f: (q) => (q.v0 - q.v) / q.a },
        { rule: 'phys-bew-kehrwert', tex: T`t = \frac{a}{v - v_0}`, f: (q) => q.a / (q.v - q.v0) },
        { rule: 'phys-bew-umstellen-vorzeichen', tex: T`t = \frac{v + v_0}{a}`, f: (q) => (q.v + q.v0) / q.a },
      ],
    },
  },
  a: {
    s: {
      isolated: true,
      right: { tex: T`s = \frac{v_0 + v}{2}\,t`, f: (q) => ((q.v0 + q.v) / 2) * q.t },
      alts: [
        { rule: 'phys-bew-halb-vergessen', tex: T`s = (v_0 + v)\,t`, f: (q) => (q.v0 + q.v) * q.t },
        { rule: 'phys-bew-formel-gleichfoermig', tex: T`s = v_0 \cdot t`, f: (q) => q.v0 * q.t },
        { rule: 'phys-bew-formel-gleichfoermig', tex: T`s = v \cdot t`, f: (q) => q.v * q.t },
      ],
    },
    t: {
      right: { tex: T`t = \frac{2\,s}{v_0 + v}`, f: (q) => (2 * q.s) / (q.v0 + q.v) },
      alts: [
        { rule: 'phys-bew-halb-vergessen', tex: T`t = \frac{s}{v_0 + v}`, f: (q) => q.s / (q.v0 + q.v) },
        { rule: 'phys-bew-kehrwert', tex: T`t = \frac{v_0 + v}{2\,s}`, f: (q) => (q.v0 + q.v) / (2 * q.s) },
        { rule: 'phys-bew-ohne-v0', tex: T`t = \frac{2\,s}{v}`, f: (q) => (2 * q.s) / q.v },
      ],
    },
    v: {
      right: { tex: T`v = \frac{2\,s}{t} - v_0`, f: (q) => (2 * q.s) / q.t - q.v0 },
      alts: [
        { rule: 'phys-bew-halb-vergessen', tex: T`v = \frac{s}{t} - v_0`, f: (q) => q.s / q.t - q.v0 },
        { rule: 'phys-bew-umstellen-vorzeichen', tex: T`v = \frac{2\,s}{t} + v_0`, f: (q) => (2 * q.s) / q.t + q.v0 },
        { rule: 'phys-bew-ohne-v0', tex: T`v = \frac{2\,s}{t}`, f: (q) => (2 * q.s) / q.t },
      ],
    },
    v0: {
      right: { tex: T`v_0 = \frac{2\,s}{t} - v`, f: (q) => (2 * q.s) / q.t - q.v },
      alts: [
        { rule: 'phys-bew-halb-vergessen', tex: T`v_0 = \frac{s}{t} - v`, f: (q) => q.s / q.t - q.v },
        { rule: 'phys-bew-umstellen-vorzeichen', tex: T`v_0 = \frac{2\,s}{t} + v`, f: (q) => (2 * q.s) / q.t + q.v },
      ],
    },
  },
  v: {
    s: {
      isolated: true,
      right: { tex: T`s = v_0\,t + \frac{1}{2}\,a\,t^2`, f: (q) => q.v0 * q.t + 0.5 * q.a * sq(q.t) },
      alts: [
        { rule: 'phys-bew-halb-vergessen', tex: T`s = v_0\,t + a\,t^2`, f: (q) => q.v0 * q.t + q.a * sq(q.t) },
        { rule: 'phys-bew-quadrat-vergessen', tex: T`s = v_0\,t + \frac{1}{2}\,a\,t`, f: (q) => q.v0 * q.t + 0.5 * q.a * q.t },
        { rule: 'phys-bew-ohne-v0', tex: T`s = \frac{1}{2}\,a\,t^2`, f: (q) => 0.5 * q.a * sq(q.t) },
      ],
    },
    a: {
      right: { tex: T`a = \frac{2\,(s - v_0\,t)}{t^2}`, f: (q) => (2 * (q.s - q.v0 * q.t)) / sq(q.t) },
      alts: [
        { rule: 'phys-bew-halb-vergessen', tex: T`a = \frac{s - v_0\,t}{t^2}`, f: (q) => (q.s - q.v0 * q.t) / sq(q.t) },
        { rule: 'phys-bew-umstellen-vorzeichen', tex: T`a = \frac{2\,(s + v_0\,t)}{t^2}`, f: (q) => (2 * (q.s + q.v0 * q.t)) / sq(q.t) },
        { rule: 'phys-bew-ohne-v0', tex: T`a = \frac{2\,s}{t^2}`, f: (q) => (2 * q.s) / sq(q.t) },
      ],
    },
    v0: {
      right: { tex: T`v_0 = \frac{s}{t} - \frac{1}{2}\,a\,t`, f: (q) => q.s / q.t - 0.5 * q.a * q.t },
      alts: [
        { rule: 'phys-bew-umstellen-vorzeichen', tex: T`v_0 = \frac{s}{t} + \frac{1}{2}\,a\,t`, f: (q) => q.s / q.t + 0.5 * q.a * q.t },
        { rule: 'phys-bew-halb-vergessen', tex: T`v_0 = \frac{s}{t} - a\,t`, f: (q) => q.s / q.t - q.a * q.t },
      ],
    },
  },
}

// Grundlagen: aus dem Stand (v₀ = 0), zwei Angaben, gesucht eine der beiden anderen; Formeln schon nach der Größe aufgelöst
type RestCase = { readonly given: readonly [Sym, Sym]; readonly want: Sym; readonly right: F; readonly alts: readonly Alt[] }

export const REST: readonly RestCase[] = [
  {
    given: ['a', 't'],
    want: 'v',
    right: { tex: T`v = a \cdot t`, f: (q) => q.a * q.t },
    alts: [
      { rule: 'phys-bew-mal-statt-geteilt', tex: T`v = \frac{a}{t}`, f: (q) => q.a / q.t },
      { rule: 'phys-bew-kehrwert', tex: T`v = \frac{t}{a}`, f: (q) => q.t / q.a },
      { rule: 'phys-bew-formel-verwechselt', tex: T`v = \frac{1}{2}\,a\,t^2`, f: (q) => 0.5 * q.a * sq(q.t) },
    ],
  },
  {
    given: ['a', 't'],
    want: 's',
    right: { tex: T`s = \frac{1}{2}\,a\,t^2`, f: (q) => 0.5 * q.a * sq(q.t) },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`s = a\,t^2`, f: (q) => q.a * sq(q.t) },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`s = \frac{1}{2}\,a\,t`, f: (q) => 0.5 * q.a * q.t },
      { rule: 'phys-bew-formel-verwechselt', tex: T`s = a \cdot t`, f: (q) => q.a * q.t },
    ],
  },
  {
    given: ['v', 't'],
    want: 'a',
    right: { tex: T`a = \frac{v}{t}`, f: (q) => q.v / q.t },
    alts: [
      { rule: 'phys-bew-kehrwert', tex: T`a = \frac{t}{v}`, f: (q) => q.t / q.v },
      { rule: 'phys-bew-mal-statt-geteilt', tex: T`a = v \cdot t`, f: (q) => q.v * q.t },
      { rule: 'phys-bew-formel-verwechselt', tex: T`a = \frac{2\,v}{t^2}`, f: (q) => (2 * q.v) / sq(q.t) },
    ],
  },
  {
    given: ['v', 't'],
    want: 's',
    right: { tex: T`s = \frac{1}{2}\,v\,t`, f: (q) => 0.5 * q.v * q.t },
    alts: [
      { rule: 'phys-bew-formel-gleichfoermig', tex: T`s = v \cdot t`, f: (q) => q.v * q.t },
      { rule: 'phys-bew-mal-statt-geteilt', tex: T`s = \frac{v}{2\,t}`, f: (q) => q.v / (2 * q.t) },
      { rule: 'phys-bew-formel-verwechselt', tex: T`s = \frac{1}{2}\,v\,t^2`, f: (q) => 0.5 * q.v * sq(q.t) },
    ],
  },
  {
    given: ['a', 's'],
    want: 'v',
    right: { tex: T`v = \sqrt{2\,a\,s}`, f: (q) => root(2 * q.a * q.s) },
    alts: [
      { rule: 'phys-bew-wurzel-vergessen', tex: T`v = 2\,a\,s`, f: (q) => 2 * q.a * q.s },
      { rule: 'phys-bew-halb-vergessen', tex: T`v = \sqrt{a\,s}`, f: (q) => root(q.a * q.s) },
      { rule: 'phys-bew-formel-verwechselt', tex: T`v = \sqrt{\frac{2\,s}{a}}`, f: (q) => root((2 * q.s) / q.a) },
    ],
  },
  {
    given: ['a', 's'],
    want: 't',
    right: { tex: T`t = \sqrt{\frac{2\,s}{a}}`, f: (q) => root((2 * q.s) / q.a) },
    alts: [
      { rule: 'phys-bew-wurzel-vergessen', tex: T`t = \frac{2\,s}{a}`, f: (q) => (2 * q.s) / q.a },
      { rule: 'phys-bew-halb-vergessen', tex: T`t = \sqrt{\frac{s}{a}}`, f: (q) => root(q.s / q.a) },
      { rule: 'phys-bew-kehrwert', tex: T`t = \sqrt{\frac{a}{2\,s}}`, f: (q) => root(q.a / (2 * q.s)) },
    ],
  },
  {
    given: ['v', 'a'],
    want: 't',
    right: { tex: T`t = \frac{v}{a}`, f: (q) => q.v / q.a },
    alts: [
      { rule: 'phys-bew-kehrwert', tex: T`t = \frac{a}{v}`, f: (q) => q.a / q.v },
      { rule: 'phys-bew-mal-statt-geteilt', tex: T`t = v \cdot a`, f: (q) => q.v * q.a },
      { rule: 'phys-bew-formel-verwechselt', tex: T`t = \frac{v^2}{2\,a}`, f: (q) => sq(q.v) / (2 * q.a) },
    ],
  },
  {
    given: ['v', 'a'],
    want: 's',
    right: { tex: T`s = \frac{v^2}{2\,a}`, f: (q) => sq(q.v) / (2 * q.a) },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`s = \frac{v^2}{a}`, f: (q) => sq(q.v) / q.a },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`s = \frac{v}{2\,a}`, f: (q) => q.v / (2 * q.a) },
      { rule: 'phys-bew-kehrwert', tex: T`s = \frac{2\,a}{v^2}`, f: (q) => (2 * q.a) / sq(q.v) },
    ],
  },
  {
    given: ['v', 's'],
    want: 'a',
    right: { tex: T`a = \frac{v^2}{2\,s}`, f: (q) => sq(q.v) / (2 * q.s) },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`a = \frac{v^2}{s}`, f: (q) => sq(q.v) / q.s },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`a = \frac{v}{2\,s}`, f: (q) => q.v / (2 * q.s) },
      { rule: 'phys-bew-kehrwert', tex: T`a = \frac{2\,s}{v^2}`, f: (q) => (2 * q.s) / sq(q.v) },
    ],
  },
  {
    given: ['v', 's'],
    want: 't',
    right: { tex: T`t = \frac{2\,s}{v}`, f: (q) => (2 * q.s) / q.v },
    alts: [
      { rule: 'phys-bew-formel-gleichfoermig', tex: T`t = \frac{s}{v}`, f: (q) => q.s / q.v },
      { rule: 'phys-bew-kehrwert', tex: T`t = \frac{v}{2\,s}`, f: (q) => q.v / (2 * q.s) },
      { rule: 'phys-bew-formel-verwechselt', tex: T`t = \sqrt{\frac{2\,s}{v}}`, f: (q) => root((2 * q.s) / q.v) },
    ],
  },
  {
    given: ['t', 's'],
    want: 'a',
    right: { tex: T`a = \frac{2\,s}{t^2}`, f: (q) => (2 * q.s) / sq(q.t) },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`a = \frac{s}{t^2}`, f: (q) => q.s / sq(q.t) },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`a = \frac{2\,s}{t}`, f: (q) => (2 * q.s) / q.t },
      { rule: 'phys-bew-kehrwert', tex: T`a = \frac{t^2}{2\,s}`, f: (q) => sq(q.t) / (2 * q.s) },
    ],
  },
  {
    given: ['t', 's'],
    want: 'v',
    right: { tex: T`v = \frac{2\,s}{t}`, f: (q) => (2 * q.s) / q.t },
    alts: [
      { rule: 'phys-bew-formel-gleichfoermig', tex: T`v = \frac{s}{t}`, f: (q) => q.s / q.t },
      { rule: 'phys-bew-kehrwert', tex: T`v = \frac{t}{2\,s}`, f: (q) => q.t / (2 * q.s) },
      { rule: 'phys-bew-formel-verwechselt', tex: T`v = \frac{2\,s}{t^2}`, f: (q) => (2 * q.s) / sq(q.t) },
    ],
  },
]

const restKey = (c: RestCase) => `${c.given.join('')}-${c.want}`

// Fehler je Stufe (gezielt üben: kommt der Fehler in der Stufe nicht vor, zählt er dort nicht)
export const BESCHL_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen', 'phys-bew-wurzel-vergessen', 'phys-bew-formel-verwechselt', 'phys-bew-formel-gleichfoermig', 'phys-bew-kehrwert', 'phys-bew-mal-statt-geteilt'],
  2: [
    'phys-bew-stand-a-null',
    'phys-bew-start-ende-vertauscht',
    'phys-bew-bremsen-positiv',
    'phys-bew-gleichmaessig-a-null',
    'phys-bew-vorzeichen',
    'phys-bew-formel-unbekannte',
    'phys-bew-formel-gleichfoermig',
    'phys-bew-ohne-v0',
    'phys-bew-halb-vergessen',
    'phys-bew-wurzel-einzeln',
    'phys-bew-differenz-quadrat',
    'phys-bew-umstellen-vorzeichen',
    'phys-bew-kehrwert',
    'phys-bew-nicht-umgerechnet',
    'phys-bew-kmh-mal',
    'phys-vorsatz-falsch',
  ],
  3: [
    'phys-bew-stand-a-null',
    'phys-bew-start-ende-vertauscht',
    'phys-bew-bremsen-positiv',
    'phys-bew-gleichmaessig-a-null',
    'phys-bew-formel-unbekannte',
    'phys-bew-ohne-v0',
    'phys-bew-halb-vergessen',
    'phys-bew-differenz-quadrat',
    'phys-bew-umstellen-vorzeichen',
    'phys-bew-kehrwert',
    'phys-bew-nicht-umgerechnet',
    'phys-bew-kmh-mal',
    'phys-vorsatz-falsch',
    'phys-bew-reaktion-vergessen',
    'phys-bew-zweite-loesung',
    'phys-quad-negative-zeit',
    'phys-quad-nenner',
    'phys-quad-minus-b',
    'phys-bew-formel-gleichfoermig',
  ],
  4: [],
  5: [],
}

// ---------------------------------------------------------------- Bausteine der Schritte

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(Math.abs(a), Math.abs(b), 1e-9)
// zu nah, um als falsche Antwort zu taugen (1 %, wie die Toleranz beim Eintippen)
const alike = (a: number, b: number) => Math.abs(a - b) <= 0.01 * Math.max(Math.abs(a), Math.abs(b), 1e-9)
const show = (w: Sym) => (y: number) => T`${TEX[w]} = ${qtyLatex(y, SI[w])}`
const has = (c: { choices: readonly { errorRuleId?: string }[] }[], rule: string) => c.some((st) => st.choices.some((x) => x.errorRuleId === rule))

// Bild „Bewegung abspielen“ einer beschleunigten Bewegung (Stücke in m und s, Geschwindigkeit wie in der Aufgabe)
function accelFigure(m: Accelerator, parts: readonly { readonly duration: number; readonly v: number; readonly a: number }[], marks: readonly { at: number; label: string }[], words: string, caption: string): MotionFigure {
  const kmh = m.kind === 'kmh'
  return {
    body: m.body,
    name: m.the,
    pieces: chainPieces({ t: 0, x: 0 }, parts),
    xUnit: 'm',
    tUnit: 's',
    vUnit: kmh ? 'km/h' : 'm/s',
    vFactor: kmh ? 3.6 : 1,
    aUnit: 'm/s^2',
    aFactor: 1,
    marks,
    words,
    caption,
  }
}

const ACCEL_CAPTION = T`Die Beschleunigung $a$ bleibt gleich: Die $v$-$t$-Kurve ist eine schräge Gerade mit der Steigung $a$, die $x$-$t$-Kurve eine Parabel. Die Fläche unter $v(t)$ ist die Strecke.`
const BRAKE_CAPTION = T`Beim Bremsen zeigt der Pfeil für $a$ gegen die Bewegung: Die $v$-$t$-Gerade fällt mit der Steigung $a < 0$, die $x$-$t$-Kurve wird immer flacher. Die Fläche unter $v(t)$ ist der Bremsweg.`

function figureOf(m: Accelerator, q: Q5): MotionFigure {
  const brake = q.a < 0
  return accelFigure(
    m,
    [{ duration: q.t, v: q.v0, a: q.a }],
    [
      { at: 0, label: 'Start' },
      { at: q.s, label: `${valueText(q.s)} m` },
    ],
    `Bewegung abspielen: ${m.the} ${brake ? 'bremst' : 'beschleunigt'} gleichmäßig in ${valueText(q.t)} s von ${valueText(q.v0 * (m.kind === 'kmh' ? 3.6 : 1))} auf ${valueText(q.v * (m.kind === 'kmh' ? 3.6 : 1))} ${SPEED_UNIT[m.kind]} und kommt dabei ${valueText(q.s)} m weit.`,
    brake ? BRAKE_CAPTION : ACCEL_CAPTION,
  )
}

// Schritt „Formel wählen“ (Vertiefung, Klausurniveau): die Grundformel ohne die Größe, die man weder kennt noch braucht
function formulaStep(rng: Rng, missing: Missing, want: Sym, given: readonly Sym[], v0Zero: boolean, focus: string | undefined, card: string): GuidedStep {
  const others = MISSING.filter((x) => x !== missing).map((x) => ({ rule: 'phys-bew-formel-unbekannte', content: `$${BASE[x]}$` }))
  const wrong = [
    ...others,
    { rule: 'phys-bew-formel-gleichfoermig', content: T`$s = v \cdot t$` },
    // ohne v₀ ist das nur falsch, wenn v₀ nicht 0 ist
    ...(missing === 't' && !v0Zero ? [{ rule: 'phys-bew-ohne-v0', content: T`$v^2 = 2\,a\,s$` }] : []),
  ]
  const known = given.map((x) => `$${TEX[x]}$`).join(', ')
  return {
    id: 'formel',
    title: 'Formel wählen',
    question: `Gegeben sind ${known}, gesucht ist $${TEX[want]}$. Welche Formel passt?`,
    choices: textChoices(rng, `$${BASE[missing]}$`, wrong, focus),
    hint: T`Welche Größe kennst du nicht und brauchst du auch nicht? Nimm die Grundformel, in der sie gar nicht vorkommt. $s = v \cdot t$ gilt nur ohne Beschleunigung.`,
    explanation: {
      detailed: T`Von den fünf Größen $v_0$, $v$, $a$, $t$, $s$ sind drei gegeben, gesucht ist $${TEX[want]}$. Die fünfte, $${TEX[missing]}$, kennt man nicht und braucht sie nicht: In $${BASE[missing]}$ kommt sie nicht vor. Jede andere Grundformel enthält $${TEX[missing]}$ als weitere Unbekannte.`,
      short: `$${BASE[missing]}$`,
    },
    established: BASE[missing],
    cards: [card],
  }
}

// Schritt „Allgemein umstellen“ (die falschen Formeln nur, wo sie mit den Werten der Aufgabe wirklich etwas anderes ergeben)
function rearrangeStep(rng: Rng, missing: Missing, want: Sym, solved: Solved, q: Q5, focus: string | undefined, card: string): GuidedStep {
  const right = solved.right.f(q)
  const alts = solved.alts.filter((a) => !alike(a.f(q), right) || !Number.isFinite(a.f(q)))
  return {
    id: 'umstellen',
    title: 'Allgemein umstellen',
    question: T`Stelle $${BASE[missing]}$ nach $${TEX[want]}$ um.`,
    choices: textChoices(rng, `$${solved.right.tex}$`, alts.map((a) => ({ rule: a.rule, content: `$${a.tex}$` })), focus),
    hint: 'Erst allgemein umstellen, Zahlen kommen zuletzt. Bringe alles ohne die gesuchte Größe auf die andere Seite, mit umgekehrtem Rechenzeichen; ziehe eine Wurzel erst ganz am Ende.',
    explanation: {
      detailed: T`Aus $${BASE[missing]}$ folgt $${solved.right.tex}$. Probe mit den Einheiten: Rechts kommt die Einheit von $${TEX[want]}$ heraus, $\mathrm{${SI[want]}}$.`,
      short: `$${solved.right.tex}$`,
    },
    established: solved.right.tex,
    cards: [card],
  }
}

// Schritt „Achse und Art“ beim Bremsen: Achse in Bewegungsrichtung, a zeigt dagegen
function axisStep(rng: Rng, m: Accelerator, aGiven: number | null, focus: string | undefined, card: string): GuidedStep {
  const right = T`$v_0 > 0$ und $a < 0$: Die Beschleunigung zeigt gegen die Bewegung.`
  return {
    id: 'achse',
    title: 'Achse und Art',
    question: `Die Achse zeigt in Bewegungsrichtung. Welche Vorzeichen haben $v_0$ und $a$, während ${m.the} bremst?`,
    choices: textChoices(
      rng,
      right,
      [
        { rule: 'phys-bew-bremsen-positiv', content: T`$v_0 > 0$ und $a > 0$: Die Verzögerung steht ja positiv im Text.` },
        { rule: 'phys-bew-vorzeichen', content: T`$v_0 < 0$ und $a < 0$: Beim Bremsen sind beide negativ.` },
        { rule: 'phys-bew-gleichmaessig-a-null', content: T`$v_0 > 0$ und $a = 0$: Gleichmäßig bremsen heißt ohne Beschleunigung.` },
      ],
      focus,
    ),
    hint: T`Das Vorzeichen sagt die Richtung auf der Achse. Wohin zeigt $v$, wohin zeigt die Änderung von $v$?`,
    explanation: {
      detailed: T`${cap(m.the)} bewegt sich in Richtung der Achse: $v_0 > 0$. Beim Bremsen wird $v$ kleiner, die Änderung von $v$ zeigt also gegen die Achse: $a < 0$.${aGiven !== null ? T` Die Verzögerung $${qtyLatex(aGiven, 'm/s^2')}$ ist der Betrag, eingesetzt wird $a = ${qtyLatex(-aGiven, 'm/s^2')}$.` : ''} „Gleichmäßig“ heißt: $a$ bleibt gleich, nicht $a = 0$.`,
      short: right,
    },
    established: aGiven !== null ? T`a = ${qtyLatex(-aGiven, 'm/s^2')}` : T`a < 0`,
    cards: [BESCHLEUNIGT_CARDS.bremsen, card],
  }
}

// Schritt „Gegeben und gesucht“ bei „aus dem Stand“ oder „bis zum Stillstand“
function standStep(rng: Rng, which: 'v0' | 'v', m: Accelerator, focus: string | undefined, card: string): GuidedStep {
  const start = which === 'v0'
  const phrase = start ? '„aus dem Stand“' : '„bis zum Stillstand“'
  const right = start ? T`$v_0 = 0$: Am Anfang ist die Geschwindigkeit $0$.` : T`$v = 0$: Am Ende ist die Geschwindigkeit $0$.`
  return {
    id: 'gegeben',
    title: 'Gegeben und gesucht',
    question: `Was heißt ${phrase} für die Größen der Formeln?`,
    choices: textChoices(
      rng,
      right,
      [
        { rule: 'phys-bew-start-ende-vertauscht', content: start ? T`$v = 0$: Am Ende steht alles still.` : T`$v_0 = 0$: Am Anfang steht alles still.` },
        { rule: 'phys-bew-stand-a-null', content: start ? T`$a = 0$: Im Stand wirkt noch keine Beschleunigung.` : T`$a = 0$: Wer steht, wird nicht mehr beschleunigt.` },
      ],
      focus,
    ),
    hint: T`$v_0$ ist die Geschwindigkeit am Anfang, $v$ die am Ende. Stand und Stillstand sagen etwas über eine Geschwindigkeit, nicht über die Beschleunigung.`,
    explanation: {
      detailed: start
        ? T`„Aus dem Stand“ heißt: Am Anfang ist die Geschwindigkeit $0$, also $v_0 = 0$. Die Beschleunigung ist dabei nicht $0$, sonst käme ${m.the} nie in Bewegung.`
        : T`„Bis zum Stillstand“ heißt: Am Ende ist die Geschwindigkeit $0$, also $v = 0$. Während des Bremsens ist die Beschleunigung nicht $0$, sonst würde ${m.the} gar nicht langsamer.`,
      short: right,
    },
    established: start ? 'v_0 = 0' : 'v = 0',
    cards: [card],
  }
}

// ---------------------------------------------------------------- Grundlagen: aus dem Stand

const TIMES = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120]

function restText(m: Accelerator, c: RestCase, g: (x: Sym) => string): string {
  const s0 = `${m.who} ${m.start}`
  const key = restKey(c)
  const p = m.pron
  switch (key) {
    case 'at-v':
      return `${s0} und beschleunigt gleichmäßig mit $${g('a')}$. Wie schnell ist ${m.the} nach $${g('t')}$?`
    case 'at-s':
      return `${s0} und beschleunigt gleichmäßig mit $${g('a')}$. Wie weit kommt ${m.the} in den ersten $${g('t')}$?`
    case 'vt-a':
      return `${s0} und beschleunigt gleichmäßig; nach $${g('t')}$ hat ${p} eine Geschwindigkeit von $${g('v')}$. Wie groß ist die Beschleunigung?`
    case 'vt-s':
      return `${s0} und beschleunigt gleichmäßig; nach $${g('t')}$ hat ${p} eine Geschwindigkeit von $${g('v')}$. Welche Strecke legt ${m.the} dabei zurück?`
    case 'as-v':
      return `${s0} und beschleunigt gleichmäßig mit $${g('a')}$. Wie schnell ist ${m.the} nach $${g('s')}$?`
    case 'as-t':
      return `${s0} und beschleunigt gleichmäßig mit $${g('a')}$. Wie lange braucht ${m.the} für die ersten $${g('s')}$?`
    case 'va-t':
      return `${s0} und beschleunigt gleichmäßig mit $${g('a')}$. Wie lange dauert es, bis ${p} $${g('v')}$ schnell ist?`
    case 'va-s':
      return `${s0} und beschleunigt gleichmäßig mit $${g('a')}$. Welche Strecke braucht ${m.the}, bis ${p} $${g('v')}$ schnell ist?`
    case 'vs-a':
      return `${s0} und beschleunigt gleichmäßig; nach $${g('s')}$ hat ${p} eine Geschwindigkeit von $${g('v')}$. Wie groß ist die Beschleunigung?`
    case 'vs-t':
      return `${s0} und beschleunigt gleichmäßig; nach $${g('s')}$ hat ${p} eine Geschwindigkeit von $${g('v')}$. Wie lange hat das gedauert?`
    case 'ts-a':
      return `${s0} und beschleunigt gleichmäßig; in den ersten $${g('t')}$ legt ${p} $${g('s')}$ zurück. Wie groß ist die Beschleunigung?`
    default:
      return `${s0} und beschleunigt gleichmäßig; in den ersten $${g('t')}$ legt ${p} $${g('s')}$ zurück. Wie schnell ist ${m.the} dann?`
  }
}

// gut lesbar: höchstens drei gültige Ziffern und zwei Nachkommastellen
const readable = (x: number) => x > 0 && fewDecimals(x, 2) && Number(x.toPrecision(3)) === Number(x.toFixed(6))

function restTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Accelerator, c: RestCase): PhysCalc | null {
  const a = rng.pick(m.accels)
  const vMax = toSi(Math.max(...m.speeds), m.kind)
  const tMax = (vMax / a) * 1.05
  const times = TIMES.filter((t) => t <= tMax && t >= 0.25 * tMax)
  if (times.length === 0) return null
  const t = rng.pick(times)
  const q: Q5 = { v0: 0, v: a * t, a, t, s: 0.5 * a * t * t }
  for (const x of c.given) if (!readable(q[x])) return null
  const g = (x: Sym) => givenLatex(q[x], SI[x], 2)
  const result = c.right.f(q)
  const w = c.want
  const wrong: Wrong[] = c.alts.map((alt) => ({ rule: alt.rule, value: alt.f(q) }))
  const { choices, kept } = valueChoices(rng, result, wrong, show(w), focus)
  if (choices.length < 3) return null
  const f = c.right
  const formula: GuidedStep = {
    id: 'formel',
    title: 'Formel wählen',
    question: `Aus dem Stand: Welche Formel liefert ${NAME[w]} aus $${TEX[c.given[0]]}$ und $${TEX[c.given[1]]}$?`,
    choices: textChoices(rng, `$${f.tex}$`, c.alts.filter((alt) => !alike(alt.f(q), result)).map((alt) => ({ rule: alt.rule, content: `$${alt.tex}$` })), focus),
    hint: T`Aus dem Stand ist $v_0 = 0$: dann $v = a\,t$, $s = \frac{1}{2}\,a\,t^2$ und $v^2 = 2\,a\,s$. Prüfe die Einheit: Kommt $\mathrm{${SI[w]}}$ heraus?`,
    explanation: {
      detailed: T`Bei gleichmäßiger Beschleunigung aus dem Stand gilt $v = a\,t$ und $s = \frac{1}{2}\,a\,t^2$ (die Fläche unter der schrägen $v$-$t$-Geraden ist ein Dreieck), daraus auch $v^2 = 2\,a\,s$ und $s = \frac{1}{2}\,v\,t$. Für ${NAME[w]} aus $${TEX[c.given[0]]}$ und $${TEX[c.given[1]]}$: $${f.tex}$.`,
      short: `$${f.tex}$`,
    },
    established: f.tex,
    cards: [BESCHLEUNIGT_CARDS.formeln],
  }
  const values = c.given.map((x) => `$${TEX[x]} = ${g(x)}$`).join(' und ')
  const insert: GuidedStep = {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: `Setze ein: Wie groß ist ${NAME[w]}?`,
    choices,
    hint: T`Setze die Werte mit ihren Einheiten in $${f.tex}$ ein und rechne die Einheiten mit.`,
    explanation: { detailed: T`Mit ${values} in $${f.tex}$: $${show(w)(result)}$.`, short: `$${show(w)(result)}$` },
    established: show(w)(result),
    cards: [BESCHLEUNIGT_CARDS.formeln],
    numeric: numericOf(result, kept, SI[w], FREE_UNITS[SI[w]]),
  }
  const steps = [formula, insert]
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && BESCHL_LEVEL_RULES[1].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Beschleunigen aus dem Stand',
      note: restText(m, c, g),
      steps,
      cards: [BESCHLEUNIGT_CARDS.formeln],
      answerLabel: TEX[w],
      resultLatex: show(w)(result),
      resultMotion: figureOf(m, q),
    },
    form: `beschleunigt:1:${restKey(c)}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Vertiefung und Klausurniveau: Angaben und Text

type Mode = 'an' | 'brems'

// gegebene Werte, wie sie im Text stehen, mit Umrechnung in SI und den typischen Fehlern beim Umrechnen
type Shown = { readonly sym: Sym; readonly given: Given; readonly zero?: true }

// Grundbewegung zum Erfinden der Zahlen: beschleunigen (auch aus dem Stand) oder bremsen (auch bis zum Stillstand)
function drawBase(rng: Rng, m: Accelerator, mode: Mode, opts: { standStart?: boolean; standStop?: boolean }): Q5 | null {
  const speeds = [...m.speeds].sort((x, y) => x - y)
  if (mode === 'an') {
    if (m.accels.length === 0) return null
    const fromRest = opts.standStart ?? false
    const v0 = fromRest ? 0 : rng.pick(speeds.slice(0, -1))
    const v = rng.pick(speeds.filter((x) => x > v0))
    if (v === undefined) return null
    const a = rng.pick(m.accels)
    const q = complete({ v0: toSi(v0, m.kind), v: toSi(v, m.kind), a })
    return q
  }
  if (m.brakes.length === 0) return null
  const toRest = opts.standStop ?? false
  const v0 = rng.pick(speeds.slice(1))
  const v = toRest ? 0 : rng.pick(speeds.filter((x) => x < v0))
  if (v === undefined) return null
  const a = -rng.pick(m.brakes)
  return complete({ v0: toSi(v0, m.kind), v: toSi(v, m.kind), a })
}

// Angabe einer Größe so, wie sie im Text steht (Geschwindigkeit in der Einheit der Art, Zeit und Strecke auf zwei gültige
// Ziffern, lange Strecken bei Zügen in km)
function shownOf(m: Accelerator, sym: Sym, q: Q5): Shown {
  if (sym === 'v0' || sym === 'v') {
    const value = q[sym]
    if (value === 0) return { sym, given: { value: 0, unit: 'm/s', si: 0, convert: '', slips: [] }, zero: true }
    const inKind = m.kind === 'kmh' ? Math.round(value * 3.6 * 1000) / 1000 : value
    return { sym, given: givenOf(inKind, SPEED_UNIT[m.kind]) }
  }
  if (sym === 'a') return { sym, given: givenOf(Math.abs(q.a), 'm/s^2') }
  if (sym === 't') return { sym, given: givenOf(Number(q.t.toPrecision(2)), 's') }
  if (m.km && q.s >= 1000) return { sym, given: givenOf(Number((q.s / 1000).toPrecision(2)), 'km') }
  return { sym, given: givenOf(Number(q.s.toPrecision(2)), 'm') }
}

const shownTex = (x: Shown) => (x.zero ? '0' : givenLatex(x.given.value, x.given.unit, 3))
// Wert in SI, wie er eingesetzt wird (a beim Bremsen negativ)
const siOf = (x: Shown, mode: Mode) => (x.sym === 'a' && mode === 'brems' ? -x.given.si : x.given.si)

// Text der Aufgabe aus den Angaben; ask = Frage am Ende
function accelText(m: Accelerator, mode: Mode, shown: readonly Shown[], mass: number | null, ask: string): string {
  const by = (sym: Sym) => shown.find((x) => x.sym === sym)
  const v0 = by('v0')
  const v = by('v')
  const g = (x: Shown) => `$${shownTex(x)}$`
  let first: string
  if (mode === 'an') {
    if (v0?.zero) first = v ? `${m.who} ${m.start} und beschleunigt gleichmäßig auf ${g(v)}.` : `${m.who} ${m.start} und beschleunigt gleichmäßig.`
    else if (v0 && v) first = `${m.who} beschleunigt ${m.where} gleichmäßig von ${g(v0)} auf ${g(v)}.`
    else if (v0) first = `${m.who} ${m.verb} ${m.where} mit ${g(v0)} und beschleunigt dann gleichmäßig.`
    else if (v) first = `${m.who} beschleunigt ${m.where} gleichmäßig auf ${g(v)}.`
    else first = `${m.who} beschleunigt ${m.where} gleichmäßig.`
  } else {
    if (v0 && v?.zero) first = `${m.who} ${m.verb} ${m.where} mit ${g(v0)} und bremst dann gleichmäßig bis zum Stillstand.`
    else if (v0 && v) first = `${m.who} bremst ${m.where} gleichmäßig von ${g(v0)} auf ${g(v)} ab.`
    else if (v0) first = `${m.who} ${m.verb} ${m.where} mit ${g(v0)} und bremst dann gleichmäßig.`
    else if (v?.zero) first = `${m.who} bremst ${m.where} gleichmäßig bis zum Stillstand.`
    else if (v) first = `${m.who} bremst ${m.where} gleichmäßig auf ${g(v)} ab.`
    else first = `${m.who} bremst ${m.where} gleichmäßig.`
  }
  const parts = [first]
  const a = by('a')
  if (a) parts.push(mode === 'an' ? `Die Beschleunigung beträgt ${g(a)}.` : `Die Verzögerung beträgt ${g(a)}.`)
  const t = by('t')
  if (t) parts.push(mode === 'an' ? `Das dauert ${g(t)}.` : `Das Bremsen dauert ${g(t)}.`)
  const s = by('s')
  if (s) parts.push(mode === 'an' ? `Dabei legt ${m.the} ${g(s)} zurück.` : `Der Bremsweg ist ${g(s)} lang.`)
  if (mass !== null) parts.push(`${cap(m.the)} hat eine Masse von $${givenLatex(mass, 'kg')}$.`)
  parts.push(ask)
  return parts.join(' ')
}

function askOf(m: Accelerator, mode: Mode, w: Sym): string {
  switch (w) {
    case 't':
      return mode === 'an' ? 'Wie lange dauert das Beschleunigen?' : 'Wie lange dauert das Bremsen?'
    case 's':
      return mode === 'an' ? `Welche Strecke legt ${m.the} dabei zurück?` : 'Wie lang ist der Bremsweg?'
    case 'a':
      return 'Wie groß ist die Beschleunigung auf einer Achse in Bewegungsrichtung?'
    case 'v':
      return mode === 'an' ? `Wie schnell ist ${m.the} am Ende?` : `Wie schnell ist ${m.the} nach dem Bremsen?`
    default:
      return mode === 'an' ? `Wie schnell war ${m.the} zu Beginn?` : `Wie schnell war ${m.the}, bevor ${m.pron} zu bremsen begann?`
  }
}

// Namen zweier gesuchter Größen (Klausurniveau)
const NOUN: Readonly<Record<Sym, string>> = { v0: 'die Anfangsgeschwindigkeit $v_0$', v: 'die Endgeschwindigkeit $v$', a: 'die Beschleunigung $a$', t: 'die Dauer $t$', s: 'die Strecke $s$' }

// Werte in SI aus den Angaben: wie sie dastehen (raw, nicht umgerechnet), richtig umgerechnet und mit einem Fehler beim
// Umrechnen; bekannt sind nur die Angaben (die übrigen Größen 0)
type Inputs = { readonly right: Partial<Record<Sym, number>>; readonly raw: Partial<Record<Sym, number>>; readonly slips: readonly { readonly rule: string; readonly vals: Partial<Record<Sym, number>> }[] }

function inputsOf(shown: readonly Shown[], mode: Mode): Inputs {
  const right: Partial<Record<Sym, number>> = {}
  const raw: Partial<Record<Sym, number>> = {}
  for (const x of shown) {
    right[x.sym] = siOf(x, mode)
    raw[x.sym] = x.sym === 'a' && mode === 'brems' ? -x.given.value : x.given.value
  }
  // ein Fehler beim Umrechnen trifft alle Angaben dieser Einheit (beide Geschwindigkeiten in km/h mal 3,6)
  const byRule = new Map<string, Partial<Record<Sym, number>>>()
  for (const x of shown) for (const slip of x.given.slips) byRule.set(slip.rule, { ...(byRule.get(slip.rule) ?? right), [x.sym]: slip.si })
  return { right, raw, slips: [...byRule].map(([rule, vals]) => ({ rule, vals })) }
}

const fill = (p: Partial<Record<Sym, number>>): Q5 => ({ v0: p.v0 ?? 0, v: p.v ?? 0, a: p.a ?? 0, t: p.t ?? 0, s: p.s ?? 0 })

// Erklärung zum Einsetzen: Umrechnungen und eingesetzte Werte
function insertExplanation(shown: readonly Shown[], mode: Mode, formula: string, w: Sym, result: number, extra: readonly string[] = []): string {
  const conv = shown.filter((x) => x.given.convert !== '').map((x) => x.given.convert)
  const values = [
    ...shown.map((x) => {
      const si = siOf(x, mode)
      const tex = x.zero ? '0' : x.given.convert === '' && !(x.sym === 'a' && mode === 'brems') ? givenLatex(x.given.value, x.given.unit, 3) : qtyLatex(si, SI[x.sym])
      return `$${TEX[x.sym]} = ${tex}$`
    }),
    ...extra,
  ]
  const list = values.length > 1 ? `${values.slice(0, -1).join(', ')} und ${values.at(-1)}` : values[0]
  return `${conv.length > 0 ? `In SI-Einheiten: ${conv.join(', ')}. ` : ''}Mit ${list} in $${formula}$: $${show(w)(result)}$.`
}

// Prüfen am Ende: Vorzeichen und Größenordnung
function checkNote(w: Sym, mode: Mode, result: number, m: Accelerator): string {
  if (w === 'a') return mode === 'brems' ? ' Probe: $a$ ist negativ, wie es beim Bremsen auf dieser Achse sein muss.' : ' Probe: $a$ ist positiv, denn die Geschwindigkeit nimmt zu.'
  if (w === 't') return ' Probe: Die Zeit ist positiv, und die Einheit ist eine Zeit.'
  if (w === 's') return mode === 'brems' ? ' Probe: Der Bremsweg ist positiv, wie es sein muss.' : ' Probe: Die Strecke ist positiv, und die Einheit ist eine Länge.'
  const kmh = result * 3.6
  return m.kind === 'kmh' ? T` Zum Vergleich mit dem Text: $${qtyLatex(result, 'm/s')} = ${qtyLatex(kmh, 'km/h')}$.` : ' Probe: Die Geschwindigkeit ist positiv, und die Einheit passt.'
}

// ---------------------------------------------------------------- Vertiefung: eine gesuchte Größe

type Combo = { readonly missing: Missing; readonly want: Sym }

const COMBOS: readonly Combo[] = (['t', 's', 'a', 'v'] as const).flatMap((missing) =>
  SYMS.filter((want) => want !== missing && SOLVED[missing][want] !== undefined).map((want) => ({ missing, want })),
)

// Wie weit das Ergebnis vom erfundenen Ausgangswert abweichen darf (gerundete Angaben)
const plausible = (q: Q5, base: Q5) => SYMS.every((x) => Math.abs(q[x] - base[x]) <= 0.3 * Math.max(Math.abs(base[x]), 0.5))

type Setup = { readonly m: Accelerator; readonly mode: Mode; readonly base: Q5; readonly shown: readonly Shown[]; readonly q: Q5; readonly inputs: Inputs; readonly mass: number | null }

function setup(rng: Rng, m: Accelerator, mode: Mode, unknown: readonly Sym[], massChance: number): Setup | null {
  const knownSyms = SYMS.filter((x) => !unknown.includes(x))
  // aus dem Stand bzw. bis zum Stillstand nur, wenn diese Geschwindigkeit bekannt ist
  const standStart = mode === 'an' && m.start !== undefined && knownSyms.includes('v0') && rng.chance(0.35)
  const standStop = mode === 'brems' && knownSyms.includes('v') && rng.chance(0.55)
  const base = drawBase(rng, m, mode, { standStart, standStop })
  // mindestens anderthalb Sekunden, sonst wirken die Zahlen erfunden
  if (!base || base.t < 1.5) return null
  // Geschwindigkeit 0 nie gesucht und nie die fehlende Größe
  if (unknown.some((x) => (x === 'v0' || x === 'v') && base[x] === 0)) return null
  const shown = knownSyms.map((x) => shownOf(m, x, base))
  const inputs = inputsOf(shown, mode)
  const q = complete(inputs.right)
  if (!q || !plausible(q, base)) return null
  if (mode === 'brems' ? !(q.a < 0) : !(q.a > 0)) return null
  const mass = m.mass && rng.chance(massChance) ? rng.pick(m.mass) : null
  return { m, mode, base, shown, q, inputs, mass }
}

// Werte der typischen Fehler beim Einsetzen: nicht umgerechnet, falsch umgerechnet, Bremsen mit a > 0, falsch umgestellt.
// vals: die Werte, mit denen der Fehler rechnet (Klausurniveau: mit ihnen geht es im zweiten Teil weiter)
type InsertWrong = Wrong & { readonly vals: Q5 }

// falsche Formeln, die zur Wahl standen (sonst alle: schon aufgelöste Formeln stehen nicht zur Wahl)
const shownAlts = (alts: readonly Alt[], step: GuidedStep | undefined) => (step ? alts.filter((a) => step.choices.some((c) => c.content === `$${a.tex}$`)) : alts)

function insertWrongs(f: F, alts: readonly Alt[], st: Setup, w: Sym): InsertWrong[] {
  const out: InsertWrong[] = []
  const { inputs, mode, q } = st
  const right = fill(inputs.right)
  if (st.shown.some((x) => x.given.convert !== '')) out.push({ rule: 'phys-bew-nicht-umgerechnet', value: f.f(fill(inputs.raw)), vals: fill(inputs.raw) })
  for (const slip of inputs.slips) out.push({ rule: slip.rule, value: f.f(fill(slip.vals)), vals: fill(slip.vals) })
  if (mode === 'brems') {
    if (inputs.right.a !== undefined) out.push({ rule: 'phys-bew-bremsen-positiv', value: f.f({ ...right, a: -right.a }), vals: { ...right, a: -right.a } })
    else if (w === 'a') out.push({ rule: 'phys-bew-bremsen-positiv', value: -q.a, vals: right })
  }
  for (const alt of alts) out.push({ rule: alt.rule, value: alt.f(right), vals: right })
  return out
}

function deeperTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Accelerator, mode: Mode, combo: Combo): PhysCalc | null {
  const { missing, want: w } = combo
  const st = setup(rng, m, mode, [missing, w], 0.3)
  if (!st) return null
  const solved = SOLVED[missing][w]!
  const { q, shown } = st
  const result = q[w]
  if (!near(solved.right.f(fill(st.inputs.right)), result)) return null
  const card = mode === 'brems' ? BESCHLEUNIGT_CARDS.bremsen : BESCHLEUNIGT_CARDS.formeln
  const steps: GuidedStep[] = []
  const zero = shown.find((x) => x.zero)
  if (zero) steps.push(standStep(rng, zero.sym as 'v0' | 'v', m, focus, BESCHLEUNIGT_CARDS.formeln))
  if (mode === 'brems') steps.push(axisStep(rng, m, shown.find((x) => x.sym === 'a')?.given.value ?? null, focus, card))
  steps.push(formulaStep(rng, missing, w, shown.map((x) => x.sym), q.v0 === 0, focus, BESCHLEUNIGT_CARDS.formeln))
  const rearranged = solved.isolated ? undefined : rearrangeStep(rng, missing, w, solved, q, focus, BESCHLEUNIGT_CARDS.formeln)
  if (rearranged) steps.push(rearranged)
  const wrong = insertWrongs(solved.right, shownAlts(solved.alts, rearranged), st, w)
  const { choices, kept } = valueChoices(rng, result, wrong, show(w), focus, { scale: Math.abs(result) })
  if (choices.length < 3) return null
  steps.push({
    id: 'einsetzen',
    title: 'Einsetzen und prüfen',
    question: `Rechne in SI-Einheiten um und setze ein. Wie groß ist ${NAME[w]}?`,
    choices,
    hint: T`Erst alle Angaben in Meter, Sekunden, Meter pro Sekunde umrechnen ($1\,\mathrm{m/s} = 3{,}6\,\mathrm{km/h}$)${mode === 'brems' ? T`, beim Bremsen $a$ negativ einsetzen` : ''}. Prüfe am Ende Vorzeichen und Einheit.`,
    explanation: { detailed: insertExplanation(shown, mode, solved.right.tex, w, result) + checkNote(w, mode, result, m), short: `$${show(w)(result)}$` },
    established: show(w)(result),
    cards: [card],
    numeric: numericOf(result, kept, SI[w], FREE_UNITS[SI[w]]),
  })
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && BESCHL_LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: mode === 'brems' ? 'Gleichmäßig bremsen' : 'Gleichmäßig beschleunigen',
      note: accelText(m, mode, shown, st.mass, askOf(m, mode, w)),
      steps,
      cards: mode === 'brems' ? [BESCHLEUNIGT_CARDS.bremsen, BESCHLEUNIGT_CARDS.formeln] : [BESCHLEUNIGT_CARDS.formeln],
      answerLabel: TEX[w],
      resultLatex: show(w)(result),
      resultMotion: figureOf(m, q),
    },
    form: `beschleunigt:2:${mode}:${missing}-${w}${zero ? `:${zero.sym}0` : ''}${shown.some((x) => x.given.unit === 'km') ? ':km' : ''}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau: zwei gesuchte Größen nacheinander

// erste gesuchte Größe x (mit der Formel ohne die zweite), dann die zweite y mit x (Formel ohne eine gegebene Größe)
type Chain = { readonly x: Sym; readonly y: Sym; readonly my: Missing }

export const CHAINS: readonly Chain[] = [
  { x: 'a', y: 't', my: 's' },
  { x: 't', y: 'a', my: 's' },
  { x: 'a', y: 's', my: 'v' },
  { x: 's', y: 'a', my: 't' },
  { x: 't', y: 's', my: 'a' },
  { x: 's', y: 't', my: 'a' },
  { x: 'v', y: 's', my: 'a' },
  { x: 'v', y: 't', my: 's' },
  { x: 'v0', y: 's', my: 'a' },
  { x: 'v0', y: 't', my: 's' },
  { x: 'v', y: 'a', my: 's' },
  { x: 'a', y: 'v', my: 's' },
]

function chainTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Accelerator, mode: Mode, chain: Chain): PhysCalc | null {
  const { x, y, my } = chain
  const mx = y as Missing
  const solvedX = SOLVED[mx][x]
  const solvedY = SOLVED[my][y]
  if (!solvedX || !solvedY) return null
  const st = setup(rng, m, mode, [x, y], 0.35)
  if (!st) return null
  const { q, shown } = st
  const right = fill(st.inputs.right)
  if (!near(solvedX.right.f(right), q[x])) return null
  const xValue = q[x]
  const result = q[y]
  if (!near(solvedY.right.f({ ...right, [x]: xValue }), result)) return null
  const card = mode === 'brems' ? BESCHLEUNIGT_CARDS.bremsen : BESCHLEUNIGT_CARDS.formeln
  const steps: GuidedStep[] = []
  const zero = shown.find((s) => s.zero)
  if (zero) steps.push(standStep(rng, zero.sym as 'v0' | 'v', m, focus, BESCHLEUNIGT_CARDS.formeln))
  if (mode === 'brems') steps.push(axisStep(rng, m, shown.find((s) => s.sym === 'a')?.given.value ?? null, focus, card))
  steps.push(formulaStep(rng, mx, x, shown.map((s) => s.sym), q.v0 === 0, focus, BESCHLEUNIGT_CARDS.formeln))
  const rearranged = solvedX.isolated ? undefined : rearrangeStep(rng, mx, x, solvedX, q, focus, BESCHLEUNIGT_CARDS.formeln)
  if (rearranged) steps.push(rearranged)
  const xWrong = insertWrongs(solvedX.right, shownAlts(solvedX.alts, rearranged), st, x)
  const first = valueChoices(rng, xValue, xWrong, show(x), focus, { scale: Math.abs(xValue) })
  if (first.choices.length < 3) return null
  steps.push({
    id: 'einsetzen-1',
    title: 'Erste Größe',
    question: `Rechne in SI-Einheiten um und setze ein. Wie groß ist ${NAME[x]}?`,
    choices: first.choices,
    hint: T`Erst alle Angaben in SI umrechnen${mode === 'brems' ? T`, $a$ beim Bremsen negativ` : ''}. Prüfe Vorzeichen und Einheit.`,
    explanation: { detailed: insertExplanation(shown, mode, solvedX.right.tex, x, xValue) + checkNote(x, mode, xValue, m), short: `$${show(x)(xValue)}$` },
    established: show(x)(xValue),
    cards: [card],
  })
  // zweite Formel: schon nach y aufgelöst, mit den Fehlern beim Umstellen
  const yAll = solvedY.alts.filter((a) => !alike(a.f(q), result) || !Number.isFinite(a.f(q)))
  steps.push({
    id: 'formel-2',
    title: 'Zweite Größe',
    question: T`Jetzt ist auch $${TEX[x]}$ bekannt. Welche Formel liefert $${TEX[y]}$?`,
    choices: textChoices(rng, `$${solvedY.right.tex}$`, yAll.map((a) => ({ rule: a.rule, content: `$${a.tex}$` })), focus),
    hint: T`Nimm eine Grundformel mit $${TEX[y]}$ und $${TEX[x]}$, in der sonst nur Gegebenes steht, und stelle sie nach $${TEX[y]}$ um.`,
    explanation: {
      detailed: T`In $${BASE[my]}$ stehen $${TEX[y]}$, das eben berechnete $${TEX[x]}$ und gegebene Größen. Nach $${TEX[y]}$ umgestellt: $${solvedY.right.tex}$.`,
      short: `$${solvedY.right.tex}$`,
    },
    established: solvedY.right.tex,
    cards: [BESCHLEUNIGT_CARDS.formeln],
  })
  // Fehler der ersten Größe, die dort zur Wahl standen, mit ihren Werten weitergerechnet, dazu die falschen Formeln, die zur
  // Wahl standen (seit 2a-3: nur gezeigte Fehler der ersten Größe, sonst stand eine Folge da, deren Ursache nie zu sehen war)
  const yAlts = shownAlts(yAll, steps.at(-1))
  const known = fill(st.inputs.right)
  const firstShown = (first.kept as InsertWrong[]).filter((k) => !k.sameValue && first.choices.some((c) => c.errorRuleId === k.rule && c.content === `$${show(x)(k.value)}$`))
  const yWrong: Wrong[] = [
    ...firstShown.map((k) => ({ rule: k.rule, value: solvedY.right.f({ ...k.vals, [x]: k.value }) })),
    ...yAlts.map((a) => ({ rule: a.rule, value: a.f({ ...known, [x]: xValue }) })),
  ]
  const second = valueChoices(rng, result, yWrong, show(y), focus, { scale: Math.abs(result) })
  if (second.choices.length < 3) return null
  steps.push({
    id: 'einsetzen',
    title: 'Einsetzen und prüfen',
    question: `Setze ein: Wie groß ist ${NAME[y]}?`,
    choices: second.choices,
    hint: T`Rechne mit dem Wert von $${TEX[x]}$ weiter, ohne ihn vorher stark zu runden.${y === 'a' && mode === 'brems' ? T` Beim Bremsen muss $a$ negativ herauskommen.` : ''}`,
    explanation: {
      detailed: insertExplanation(shown, mode, solvedY.right.tex, y, result, [`$${show(x)(xValue)}$`]) + checkNote(y, mode, result, m),
      short: `$${show(y)(result)}$`,
    },
    established: show(y)(result),
    cards: [card],
    numeric: numericOf(result, second.kept, SI[y], FREE_UNITS[SI[y]]),
  })
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && BESCHL_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: mode === 'brems' ? 'Gleichmäßig bremsen: zwei Größen' : 'Gleichmäßig beschleunigen: zwei Größen',
      note: accelText(m, mode, shown, st.mass, `Wie groß sind ${NOUN[x]} und ${NOUN[y]}?`),
      steps,
      cards: mode === 'brems' ? [BESCHLEUNIGT_CARDS.bremsen, BESCHLEUNIGT_CARDS.formeln] : [BESCHLEUNIGT_CARDS.formeln],
      answerLabel: TEX[y],
      resultLatex: show(y)(result),
      resultNote: `Erst $${show(x)(xValue)}$, dann $${show(y)(result)}$.`,
      resultMotion: figureOf(m, q),
    },
    form: `beschleunigt:3:zwei:${mode}:${x}-${y}${zero ? `:${zero.sym}0` : ''}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau: Anhalteweg

const REACTIONS = [0.6, 0.7, 0.8, 0.9, 1, 1.2, 1.5]

function stopTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Accelerator): PhysCalc | null {
  if (!m.driver || m.kind !== 'kmh' || m.brakes.length === 0) return null
  const speed = rng.pick(m.speeds)
  const tR = rng.pick(REACTIONS)
  const b = rng.pick(m.brakes)
  const gv = givenOf(speed, 'km/h')
  const v0 = gv.si
  const sR = v0 * tR
  const sB = (v0 * v0) / (2 * b)
  const total = sR + sB
  const tB = v0 / b
  const raw = { sR: speed * tR, sB: (speed * speed) / (2 * b) }
  const slip = gv.slips[0].si
  const card = BESCHLEUNIGT_CARDS.bremsen
  const showS = (name: string) => (y: number) => T`${name} = ${qtyLatex(y, 'm')}`
  const steps: GuidedStep[] = []
  const reaction = valueChoices(
    rng,
    sR,
    [
      { rule: 'phys-bew-nicht-umgerechnet', value: raw.sR },
      { rule: 'phys-bew-kmh-mal', value: slip * tR },
    ],
    showS('s_R'),
    focus,
  )
  if (reaction.choices.length < 3) return null
  steps.push({
    id: 'reaktionsweg',
    title: 'Reaktionsweg',
    question: `Wie weit kommt ${m.the} während der Reaktionszeit?`,
    choices: reaction.choices,
    hint: T`In der Reaktionszeit wird noch nicht gebremst: gleichförmig, $s_R = v_0 \cdot t_R$. Erst $\mathrm{km/h}$ in $\mathrm{m/s}$ umrechnen.`,
    explanation: { detailed: T`${gv.convert}. Gleichförmig: $s_R = v_0 \cdot t_R = ${qtyLatex(v0, 'm/s')} \cdot ${givenLatex(tR, 's')} = ${qtyLatex(sR, 'm')}$.`, short: `$${showS('s_R')(sR)}$` },
    established: showS('s_R')(sR),
    cards: [card],
  })
  steps.push(axisStep(rng, m, b, focus, card))
  const braking = valueChoices(
    rng,
    sB,
    [
      { rule: 'phys-bew-halb-vergessen', value: (v0 * v0) / b },
      { rule: 'phys-bew-bremsen-positiv', value: -sB },
      { rule: 'phys-bew-nicht-umgerechnet', value: raw.sB },
      { rule: 'phys-bew-kmh-mal', value: (slip * slip) / (2 * b) },
    ],
    showS('s_B'),
    focus,
  )
  if (braking.choices.length < 3) return null
  steps.push({
    id: 'bremsweg',
    title: 'Bremsweg',
    question: T`Wie lang ist der Bremsweg $s_B$ vom Beginn des Bremsens bis zum Stillstand?`,
    choices: braking.choices,
    hint: T`Ohne die Bremszeit: $v^2 = v_0^2 + 2\,a\,s$ mit $v = 0$ und $a < 0$, nach $s$ umgestellt.`,
    explanation: {
      detailed: T`Mit $v = 0$: $0 = v_0^2 + 2\,a\,s_B$, also $s_B = -\frac{v_0^2}{2\,a} = -\frac{(${qtyLatex(v0, 'm/s')})^2}{2 \cdot (${qtyLatex(-b, 'm/s^2')})} = ${qtyLatex(sB, 'm')}$. Positiv, wie es sein muss: Das Minus von $a$ hebt das Minus davor auf.`,
      short: `$${showS('s_B')(sB)}$`,
    },
    established: showS('s_B')(sB),
    cards: [card],
  })
  const totalWrong: Wrong[] = [
    { rule: 'phys-bew-reaktion-vergessen', value: sB },
    ...braking.kept.filter((k) => !k.sameValue).map((k) => ({ rule: k.rule, value: k.rule === 'phys-bew-nicht-umgerechnet' ? raw.sR + k.value : k.rule === 'phys-bew-kmh-mal' ? slip * tR + k.value : sR + k.value })),
  ]
  const { choices, kept } = valueChoices(rng, total, totalWrong, showS('s_A'), focus, { positive: true })
  if (choices.length < 3) return null
  steps.push({
    id: 'anhalteweg',
    title: 'Anhalteweg',
    question: T`Wie lang ist der Anhalteweg $s_A$ vom Erkennen des Hindernisses bis zum Stillstand?`,
    choices,
    hint: 'Der Anhalteweg besteht aus zwei Abschnitten: erst der Reaktionsweg, dann der Bremsweg.',
    explanation: { detailed: T`$s_A = s_R + s_B = ${qtyLatex(sR, 'm')} + ${qtyLatex(sB, 'm')} = ${qtyLatex(total, 'm')}$. Der Reaktionsweg wächst mit $v_0$, der Bremsweg mit $v_0^2$.`, short: `$${showS('s_A')(total)}$` },
    established: showS('s_A')(total),
    cards: [card],
    numeric: numericOf(total, kept, 'm', FREE_UNITS.m),
  })
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && BESCHL_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  const driver = m.driver === cap(m.the) ? cap(m.pron) : m.driver
  const note = `${m.who} ${m.verb} ${m.where} mit $${givenLatex(speed, 'km/h')}$. ${driver} sieht ein Hindernis und beginnt nach einer Reaktionszeit von $${givenLatex(tR, 's')}$ zu bremsen; dann bremst ${m.the} gleichmäßig mit einer Verzögerung von $${givenLatex(b, 'm/s^2')}$ bis zum Stillstand. Wie lang ist der Anhalteweg vom Erkennen des Hindernisses bis zum Stillstand?`
  return {
    task: {
      ref,
      instruction: 'Anhalteweg: Reaktionsweg und Bremsweg',
      note,
      steps,
      cards: [card, BESCHLEUNIGT_CARDS.formeln],
      answerLabel: 's_A',
      resultLatex: showS('s_A')(total),
      resultMotion: accelFigure(
        m,
        [
          { duration: tR, v: v0, a: 0 },
          { duration: tB, v: v0, a: -b },
        ],
        [
          { at: 0, label: 'Start' },
          { at: sR, label: 'Bremse' },
          { at: total, label: 'Halt' },
        ],
        `Bewegung abspielen: ${m.the} fährt ${valueText(tR)} s lang gleichmäßig ${valueText(sR)} m weit und bremst dann in ${valueText(tB)} s auf ${valueText(sB)} m bis zum Stillstand.`,
        T`Erst gleichförmig (Reaktionszeit, $a = 0$), dann gebremst: Im $v$-$t$-Diagramm eine waagerechte Stufe, dann eine fallende Gerade. Die Fläche darunter ist der Anhalteweg: ein Rechteck (Reaktionsweg) und ein Dreieck (Bremsweg).`,
      ),
    },
    form: 'beschleunigt:3:anhalteweg',
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau: Zeit bis zu einem Ort (seit Schritt 2a-3)

// s = v₀ t + ½ a t² nach t: quadratische Gleichung; beim Bremsen liegt die zweite Lösung nach dem Stillstand, beim
// Beschleunigen vor dem Start
function timeTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Accelerator, mode: Mode): PhysCalc | null {
  const speeds = [...m.speeds].sort((x, y) => x - y)
  const v0g = givenOf(rng.pick(mode === 'an' ? speeds.slice(0, -1) : speeds), SPEED_UNIT[m.kind])
  const v0 = v0g.si
  const aAbs = rng.pick(mode === 'an' ? m.accels : m.brakes)
  const a = mode === 'an' ? aAbs : -aAbs
  let s: number
  if (mode === 'an') {
    const tMax = (toSi(Math.max(...m.speeds), m.kind) - v0) / a
    if (!(tMax > 1.5)) return null
    const t0 = tMax * rng.pick([0.4, 0.5, 0.6, 0.7, 0.8])
    s = Number((v0 * t0 + 0.5 * a * t0 * t0).toPrecision(2))
  } else {
    const sB = (v0 * v0) / (2 * aAbs)
    s = Number((sB * rng.pick([0.3, 0.4, 0.5, 0.6, 0.7, 0.8])).toPrecision(2))
    if (!(s < 0.95 * sB)) return null
  }
  const roots = quadRoots(a / 2, v0, -s)
  if (!roots) return null
  const [r1, r2] = roots
  const right = mode === 'an' ? r1 : r2
  const other = mode === 'an' ? r2 : r1
  if (!(right > 1) || (mode === 'an' ? !(other < 0) : !(other > right))) return null
  const q = complete({ v0, a, t: right })
  if (!q || !near(q.s, s)) return null
  const card = mode === 'brems' ? BESCHLEUNIGT_CARDS.bremsen : BESCHLEUNIGT_CARDS.formeln
  const steps: GuidedStep[] = []
  if (mode === 'brems') steps.push(axisStep(rng, m, aAbs, focus, card))
  steps.push(formulaStep(rng, 'v', 't', ['v0', 'a', 's'], false, focus, BESCHLEUNIGT_CARDS.formeln))
  const eq = (aa: number, vv: number) =>
    `$${termsLatex([
      { coef: aa / 2, power: 2 },
      { coef: vv, power: 1 },
      { coef: -s, power: 0 },
    ])} = 0$`
  const raw = v0g.value
  const slips = v0g.slips
  const conv = v0g.convert !== ''
  steps.push({
    id: 'ansatz',
    title: 'Quadratische Gleichung',
    question: T`Setze in SI-Einheiten ein und bringe alles auf eine Seite ($t$ in Sekunden). Welche Gleichung ergibt sich?`,
    choices: textChoices(
      rng,
      eq(a, v0),
      [
        ...(mode === 'brems' ? [{ rule: 'phys-bew-bremsen-positiv', content: eq(-a, v0) }] : []),
        { rule: 'phys-bew-halb-vergessen', content: eq(2 * a, v0) },
        ...(conv ? [{ rule: 'phys-bew-nicht-umgerechnet', content: eq(a, raw) }] : []),
        ...slips.map((x) => ({ rule: x.rule, content: eq(a, x.si) })),
      ],
      focus,
    ),
    hint: T`Setze $v_0$ in $\mathrm{m/s}$ und $a$ mit Vorzeichen in $s = v_0\,t + \frac{1}{2}\,a\,t^2$ ein und ziehe $s$ auf die andere Seite.`,
    explanation: {
      detailed: T`${conv ? `In SI-Einheiten: ${v0g.convert}. ` : ''}Mit $v_0 = ${qtyLatex(v0, 'm/s')}$, $a = ${qtyLatex(a, 'm/s^2')}$ und $s = ${givenLatex(s, 'm', 3)}$ wird aus $s = v_0\,t + \frac{1}{2}\,a\,t^2$ die Gleichung ${eq(a, v0)}, eine quadratische Gleichung in $t$.`,
      short: eq(a, v0),
    },
    established: eq(a, v0).slice(1, -1),
    cards: [FALL_CARDS.quadratisch],
  })
  const solved = rootsStep(rng, { a: a / 2, b: v0, c: -s, v: 't', focus, card: FALL_CARDS.quadratisch })
  if (!solved) return null
  steps.push(solved.step)
  const rootOf = (aa: number, vv: number) => {
    const r = quadRoots(aa / 2, vv, -s)
    const pos = r ? [r[1], r[0]].filter((x) => x > 1e-9) : []
    return pos.length > 0 ? pos[0] : Number.NaN
  }
  const tShow = (y: number) => T`t = ${qtyLatex(y, 's')}`
  const wrong: Wrong[] = [
    { rule: mode === 'an' ? 'phys-quad-negative-zeit' : 'phys-bew-zweite-loesung', value: other },
    { rule: 'phys-quad-nenner', value: 2 * right },
    { rule: 'phys-quad-minus-b', value: -other },
    { rule: 'phys-bew-formel-gleichfoermig', value: s / v0 },
    ...(mode === 'brems' ? [{ rule: 'phys-bew-bremsen-positiv', value: rootOf(-a, v0) }] : []),
    { rule: 'phys-bew-halb-vergessen', value: rootOf(2 * a, v0) },
    ...(conv ? [{ rule: 'phys-bew-nicht-umgerechnet', value: rootOf(a, raw) }] : []),
    ...slips.map((x) => ({ rule: x.rule, value: rootOf(a, x.si) })),
  ]
  const pick = valueChoices(rng, right, wrong, tShow, focus, { scale: right })
  if (pick.choices.length < 3) return null
  const tB = v0 / aAbs
  steps.push({
    id: 'einsetzen',
    title: 'Sinnvolle Lösung',
    question: `Welche Lösung ist die gesuchte Zeit?`,
    choices: pick.choices,
    hint: mode === 'brems' ? T`Die Formel gilt nur, solange sich ${m.the} noch bewegt: bis $t_B = \frac{v_0}{|a|}$.` : 'Die Uhr startet, wenn das Beschleunigen beginnt. Eine Zeit davor gehört nicht dazu.',
    explanation: {
      detailed:
        mode === 'brems'
          ? T`Beide Lösungen sind positiv. Die Formel gilt aber nur bis zum Stillstand bei $t_B = \frac{v_0}{|a|} = ${qtyLatex(tB, 's')}$; $t_1 \approx ${qtyLatex(r1, 's')}$ liegt danach; sie beschriebe eine Bewegung rückwärts nach dem Anhalten. Also $${tShow(right)}$.`
          : T`Die Zeit läuft ab dem Beginn des Beschleunigens; die negative Lösung $t_2 \approx ${qtyLatex(r2, 's')}$ läge davor. Also $${tShow(right)}$.`,
      short: `$${tShow(right)}$`,
    },
    established: tShow(right),
    cards: [FALL_CARDS.quadratisch],
    numeric: numericOf(right, pick.kept, 's', FREE_UNITS.s),
  })
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && BESCHL_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  const g = (x: Given) => `$${givenLatex(x.value, x.unit, 3)}$`
  const sTex = `$${givenLatex(s, 'm', 3)}$`
  const note =
    mode === 'an'
      ? `${m.who} ${m.verb} ${m.where} mit ${g(v0g)} und beschleunigt dann gleichmäßig mit $${givenLatex(aAbs, 'm/s^2', 3)}$. Nach welcher Zeit hat ${m.the} ab dem Beginn des Beschleunigens ${sTex} zurückgelegt?`
      : `${m.who} ${m.verb} ${m.where} mit ${g(v0g)} und bremst dann gleichmäßig. Die Verzögerung beträgt $${givenLatex(aAbs, 'm/s^2', 3)}$. Nach welcher Zeit hat ${m.the} beim Bremsen ${sTex} zurückgelegt?`
  return {
    task: {
      ref,
      instruction: mode === 'brems' ? 'Bremsen: Zeit bis zu einem Ort' : 'Beschleunigen: Zeit bis zu einem Ort',
      note,
      steps,
      cards: [card, FALL_CARDS.quadratisch],
      answerLabel: 't',
      resultLatex: tShow(right),
      resultMotion: figureOf(m, q),
    },
    form: `beschleunigt:3:zeit:${mode}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Rechenart „beschleunigt“

const usable = (m: Accelerator, mode: Mode) => (mode === 'an' ? m.accels.length > 0 : m.brakes.length > 0)

// gezielt üben: Fehler, die nur beim Bremsen oder nur in einer Art vorkommen
const BRAKE_ONLY = new Set(['phys-bew-bremsen-positiv', 'phys-bew-gleichmaessig-a-null', 'phys-bew-vorzeichen', 'phys-bew-zweite-loesung'])
// gezielt üben: Fehler, die nur bei der Zeit bis zu einem Ort vorkommen (Klausurniveau)
const TIME_ONLY = new Set(['phys-bew-zweite-loesung', 'phys-quad-negative-zeit', 'phys-quad-nenner', 'phys-quad-minus-b'])

function beschleunigtTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const [moverSub, ...rest] = (sub ?? '').split(':')
  if (level === 1) {
    const pool = ACCELERATORS.filter((m) => m.start !== undefined && m.accels.length > 0)
    const m = pool.find((x) => x.id === moverSub) ?? rng.pick(pool)
    const c = REST.find((x) => restKey(x) === rest[0]) ?? rng.pick(REST)
    return retry(() => restTask(rng, ref, focus, m, c))
  }
  const modeSub = (['an', 'brems'] as const).find((x) => x === rest[0])
  if (level === 3) {
    const stop = rest[0] === 'anhalteweg' || (!modeSub && !sub && (focus === 'phys-bew-reaktion-vergessen' || (!focus && rng.chance(0.3))))
    if (stop) {
      const pool = ACCELERATORS.filter((m) => m.driver && m.kind === 'kmh' && m.brakes.length > 0)
      const m = pool.find((x) => x.id === moverSub) ?? rng.pick(pool)
      return retry(() => stopTask(rng, ref, focus, m))
    }
  }
  // seit Schritt 2a-3: Zeit bis zu einem Ort mit quadratischer Gleichung (etwa ein Viertel der übrigen Aufgaben)
  const time = level === 3 && (rest[1] === 'zeit' || (!sub && (focus ? TIME_ONLY.has(focus) : rng.chance(0.25))))
  const mode: Mode = modeSub ?? (focus === 'phys-quad-negative-zeit' ? 'an' : focus && BRAKE_ONLY.has(focus) ? 'brems' : rng.pick(['an', 'brems'] as const))
  if (time) {
    const kmhOnly = focus === 'phys-bew-kmh-mal' || focus === 'phys-bew-nicht-umgerechnet'
    const pool = ACCELERATORS.filter((m) => usable(m, mode) && (!kmhOnly || m.kind === 'kmh'))
    const m = pool.find((x) => x.id === moverSub) ?? rng.pick(pool)
    return retry(() => timeTask(rng, ref, focus, m, mode))
  }
  // gezielt üben: Fehler beim Umrechnen nur, wo es etwas umzurechnen gibt (km/h, bei Zügen km für lange Strecken)
  const kmOnly = focus === 'phys-vorsatz-falsch'
  const kmhOnly = focus === 'phys-bew-kmh-mal' || focus === 'phys-bew-nicht-umgerechnet'
  const pool = ACCELERATORS.filter((m) => usable(m, mode) && (!kmOnly || m.km === true) && (!kmhOnly || m.kind === 'kmh'))
  const m = pool.find((x) => x.id === moverSub) ?? rng.pick(pool)
  if (level === 2) {
    const combos = kmOnly ? COMBOS.filter((c) => c.missing !== 's' && c.want !== 's') : COMBOS
    const combo = COMBOS.find((c) => `${c.missing}-${c.want}` === rest[1]) ?? rng.pick(combos)
    return retry(() => deeperTask(rng, ref, focus, m, mode, combo))
  }
  const chains = kmOnly ? CHAINS.filter((c) => c.x !== 's' && c.y !== 's') : CHAINS
  const chain = CHAINS.find((c) => `${c.x}-${c.y}` === rest[1]) ?? rng.pick(chains)
  return retry(() => chainTask(rng, ref, focus, m, mode, chain))
}

// ---------------------------------------------------------------- Rechenart „bremsweg-faktor“

// Wie hängt eine Größe von anderen ab: Größe ~ Π (Größe)^Hochzahl, bei gleichen übrigen Größen
type Factor = { readonly sym: string; readonly exp: number }
type FactorKind = {
  readonly id: string
  readonly level: 2 | 3
  // gesuchte Größe: Zeichen, Einheit, Name
  readonly target: { readonly tex: string; readonly unit: string; readonly name: string }
  readonly formula: string
  // Abhängigkeit (richtig) und die typischen falschen
  readonly factors: readonly Factor[]
  readonly wrongs: readonly { readonly rule: string; readonly factors: readonly Factor[] }[]
  // Bremsen (Fahrzeuge mit Bremswerten) oder aus dem Stand
  readonly braking: boolean
}

const VB = 'v_0'
const AB = '|a|'

export const FACTOR_KINDS: readonly FactorKind[] = [
  {
    id: 'bremsweg-v',
    level: 2,
    target: { tex: 's_B', unit: 'm', name: 'der Bremsweg' },
    formula: T`s_B = \frac{v_0^2}{2\,|a|}`,
    factors: [{ sym: VB, exp: 2 }],
    wrongs: [
      { rule: 'phys-bew-faktor-linear', factors: [{ sym: VB, exp: 1 }] },
      { rule: 'phys-bew-faktor-kehrwert', factors: [{ sym: VB, exp: -2 }] },
    ],
    braking: true,
  },
  {
    id: 'bremszeit-v',
    level: 2,
    target: { tex: 't_B', unit: 's', name: 'die Bremszeit' },
    formula: T`t_B = \frac{v_0}{|a|}`,
    factors: [{ sym: VB, exp: 1 }],
    wrongs: [
      { rule: 'phys-bew-faktor-quadrat', factors: [{ sym: VB, exp: 2 }] },
      { rule: 'phys-bew-faktor-kehrwert', factors: [{ sym: VB, exp: -1 }] },
    ],
    braking: true,
  },
  {
    id: 'bremsweg-a',
    level: 2,
    target: { tex: 's_B', unit: 'm', name: 'der Bremsweg' },
    formula: T`s_B = \frac{v_0^2}{2\,|a|}`,
    factors: [{ sym: AB, exp: -1 }],
    wrongs: [
      { rule: 'phys-bew-faktor-kehrwert', factors: [{ sym: AB, exp: 1 }] },
      { rule: 'phys-bew-faktor-quadrat', factors: [{ sym: AB, exp: -2 }] },
    ],
    braking: true,
  },
  {
    id: 'strecke-t',
    level: 2,
    target: { tex: 's', unit: 'm', name: 'die Strecke' },
    formula: T`s = \frac{1}{2}\,a\,t^2`,
    factors: [{ sym: 't', exp: 2 }],
    wrongs: [
      { rule: 'phys-bew-faktor-linear', factors: [{ sym: 't', exp: 1 }] },
      { rule: 'phys-bew-faktor-kehrwert', factors: [{ sym: 't', exp: -2 }] },
    ],
    braking: false,
  },
  {
    id: 'tempo-s',
    level: 2,
    target: { tex: 'v', unit: 'm/s', name: 'die Geschwindigkeit' },
    formula: T`v = \sqrt{2\,a\,s}`,
    factors: [{ sym: 's', exp: 0.5 }],
    wrongs: [
      { rule: 'phys-bew-faktor-linear', factors: [{ sym: 's', exp: 1 }] },
      { rule: 'phys-bew-faktor-quadrat', factors: [{ sym: 's', exp: 2 }] },
    ],
    braking: false,
  },
  {
    id: 'bremsweg-va',
    level: 3,
    target: { tex: 's_B', unit: 'm', name: 'der Bremsweg' },
    formula: T`s_B = \frac{v_0^2}{2\,|a|}`,
    factors: [
      { sym: VB, exp: 2 },
      { sym: AB, exp: -1 },
    ],
    wrongs: [
      {
        rule: 'phys-bew-faktor-linear',
        factors: [
          { sym: VB, exp: 1 },
          { sym: AB, exp: -1 },
        ],
      },
      {
        rule: 'phys-bew-faktor-kehrwert',
        factors: [
          { sym: VB, exp: 2 },
          { sym: AB, exp: 1 },
        ],
      },
      {
        rule: 'phys-bew-faktor-quadrat',
        factors: [
          { sym: VB, exp: 2 },
          { sym: AB, exp: -2 },
        ],
      },
    ],
    braking: true,
  },
  {
    id: 'bremszeit-va',
    level: 3,
    target: { tex: 't_B', unit: 's', name: 'die Bremszeit' },
    formula: T`t_B = \frac{v_0}{|a|}`,
    factors: [
      { sym: VB, exp: 1 },
      { sym: AB, exp: -1 },
    ],
    wrongs: [
      {
        rule: 'phys-bew-faktor-quadrat',
        factors: [
          { sym: VB, exp: 2 },
          { sym: AB, exp: -1 },
        ],
      },
      {
        rule: 'phys-bew-faktor-kehrwert',
        factors: [
          { sym: VB, exp: 1 },
          { sym: AB, exp: 1 },
        ],
      },
    ],
    braking: true,
  },
]

// „s_B ~ v_0^2 / |a|“ als LaTeX
function propLatex(target: string, factors: readonly Factor[]): string {
  const pow = (f: Factor) => {
    const e = Math.abs(f.exp)
    if (e === 0.5) return T`\sqrt{${f.sym}}`
    if (e === 1) return f.sym
    return f.sym === AB ? T`a^{${e}}` : T`${f.sym}^{${e}}`
  }
  const up = factors.filter((f) => f.exp > 0).map(pow)
  const down = factors.filter((f) => f.exp < 0).map(pow)
  const num = up.length > 0 ? up.join(T`\,`) : '1'
  return down.length > 0 ? T`${target} \sim \frac{${num}}{${down.join(T`\,`)}}` : T`${target} \sim ${num}`
}

const ratioOf = (factors: readonly Factor[], ratios: Readonly<Record<string, number>>) => factors.reduce((k, f) => k * ratios[f.sym] ** f.exp, 1)

// Paare von Geschwindigkeiten der Situation mit einfachem Verhältnis (höchstens zwei Nachkommastellen, mindestens 20 % anders);
// Zeiten und Strecken mit einfachem Faktor
const speedPairs = (m: Accelerator) => m.speeds.flatMap((v1) => m.speeds.filter((v2) => fewDecimals(v2 / v1, 2) && Math.abs(v2 / v1 - 1) >= 0.2).map((v2) => [v1, v2] as const))
const SCALE = [2, 3, 0.5, 1.5, 4, 2.5]
// Verzögerung auf nasser Straße in Prozent der trockenen
const WET_SHARES = [50, 60, 70, 75, 80]
const ROOT_SCALE = [4, 9, 0.25, 2.25, 16]

// Bild zur Faktorfrage: die zweite Situation (Bremsen mit den neuen Werten bis zum Stillstand oder Anfahren aus dem Stand)
function factorFigure(m: Accelerator, kind: FactorKind, motion: { readonly v0: number; readonly a: number; readonly t: number }): MotionFigure {
  const s = motion.v0 * motion.t + 0.5 * motion.a * motion.t * motion.t
  const caption = kind.braking
    ? kind.target.unit === 'm'
      ? T`So sieht die Bremsung mit den neuen Werten aus. Der Bremsweg ist die Dreiecksfläche unter der $v$-$t$-Geraden, mit der Höhe $v_0$ und der Länge $t_B = \frac{v_0}{|a|}$: Mehr Geschwindigkeit macht das Dreieck höher und länger, eine kleinere Verzögerung nur länger.`
      : T`So sieht die Bremsung mit den neuen Werten aus. Die Bremszeit ist die Länge des Dreiecks unter der $v$-$t$-Geraden, $t_B = \frac{v_0}{|a|}$: Mehr Geschwindigkeit und eine kleinere Verzögerung machen es länger.`
    : kind.target.unit === 'm'
      ? T`Aus dem Stand wächst die Strecke mit $t^2$: Die Fläche unter der $v$-$t$-Geraden ist ein Dreieck, in $k$-facher Zeit $k$-mal so hoch und $k$-mal so breit.`
      : T`Aus dem Stand gilt $v^2 = 2\,a\,s$: Erst die vierfache Strecke bringt die doppelte Geschwindigkeit.`
  return accelFigure(
    m,
    [{ duration: motion.t, v: motion.v0, a: motion.a }],
    [
      { at: 0, label: kind.braking ? 'Bremsbeginn' : 'Start' },
      { at: s, label: kind.braking ? 'Halt' : `${valueText(s)} m` },
    ],
    `Bewegung abspielen: ${m.the} ${kind.braking ? 'bremst gleichmäßig bis zum Stillstand' : 'beschleunigt gleichmäßig aus dem Stand'}, ${valueText(motion.t)} s lang und ${valueText(s)} m weit.`,
    caption,
  )
}

function factorTask(rng: Rng, ref: TaskRef, focus: string | undefined, kind: FactorKind, m: Accelerator): PhysCalc | null {
  const tex = kind.target.tex
  const unitV = SPEED_UNIT[m.kind]
  let note: string
  let q1: number
  let ratios: Record<string, number>
  // angegebene Zahlen je Größe (alt, neu) für den Rechenweg
  let pairs: Record<string, readonly [number, number]>
  let motion: { v0: number; a: number; t: number }
  if (kind.braking) {
    const changesV = kind.factors.some((f) => f.sym === VB)
    const changesA = kind.factors.some((f) => f.sym === AB)
    const speeds = speedPairs(m)
    if (speeds.length === 0) return null
    const [v1, v2Pick] = rng.pick(speeds)
    const v2 = changesV ? v2Pick : v1
    // die Verzögerung selbst steht nicht im Text (sonst widerspräche ihr der gerundete alte Wert), auf nasser Straße nur ihr Anteil
    const a1 = rng.pick(m.brakes)
    const share = changesA ? rng.pick(WET_SHARES) : 100
    const v1Si = toSi(v1, m.kind)
    const v2Si = toSi(v2, m.kind)
    ratios = { [VB]: v2Si / v1Si, [AB]: share / 100 }
    pairs = { [VB]: [v1, v2], [AB]: [100, share] }
    const isWay = kind.target.unit === 'm'
    q1 = Number((isWay ? (v1Si * v1Si) / (2 * a1) : v1Si / a1).toPrecision(2))
    const q1Tex = givenLatex(q1, kind.target.unit, 2)
    const vTex = (v: number) => givenLatex(v, unitV)
    const what = isWay ? `kommt ${m.the} nach $${q1Tex}$ zum Stehen` : `dauert eine Vollbremsung $${q1Tex}$`
    const askOld = isWay ? 'Wie lang ist der Bremsweg' : 'Wie lange dauert die Vollbremsung'
    const wet = `Auf nasser Straße ist die Verzögerung nur $${share}\\,\\%$ so groß.`
    if (changesV && changesA) {
      note = `${m.who} ${m.verb} ${m.where}. Bei $${vTex(v1)}$ auf trockener Straße ${what}. ${wet} ${askOld} dann bei $${vTex(v2)}$?`
    } else if (changesV) {
      note = `${m.who} ${m.verb} ${m.where}. Bei $${vTex(v1)}$ ${what}. ${askOld} bei $${vTex(v2)}$ mit derselben Verzögerung?`
    } else {
      note = `${m.who} ${m.verb} ${m.where}. Auf trockener Straße kommt ${m.the} von $${vTex(v1)}$ aus nach $${q1Tex}$ zum Stehen. ${wet} Wie lang ist der Bremsweg dann bei derselben Geschwindigkeit?`
    }
    // Bild mit dem Ergebnis (gerundeter alter Wert mal Faktor), damit Bild und Antwort zusammenpassen
    const result = q1 * ratioOf(kind.factors, ratios)
    const aFig = isWay ? (v2Si * v2Si) / (2 * result) : v2Si / result
    motion = { v0: v2Si, a: -aFig, t: v2Si / aFig }
  } else {
    if (!m.start || m.accels.length === 0) return null
    const a = rng.pick(m.accels)
    const vMax = toSi(Math.max(...m.speeds), m.kind)
    if (kind.id === 'strecke-t') {
      const t1 = rng.pick([2, 3, 4, 5, 6, 8, 10])
      const k = rng.pick(SCALE)
      const t2 = t1 * k
      if (!fewDecimals(t2, 1) || a * Math.max(t1, t2) > vMax * 1.1) return null
      q1 = Number((0.5 * a * t1 * t1).toPrecision(2))
      ratios = { t: t2 / t1 }
      pairs = { t: [t1, t2] }
      note = `${m.who} ${m.start} und beschleunigt gleichmäßig. In den ersten $${givenLatex(t1, 's')}$ kommt ${m.pron} $${givenLatex(q1, 'm', 2)}$ weit. Wie weit kommt ${m.pron} in den ersten $${givenLatex(t2, 's', 1)}$, wenn die Beschleunigung gleich bleibt?`
      motion = { v0: 0, a: (2 * q1) / (t1 * t1), t: t2 }
    } else {
      const s1 = rng.pick([5, 10, 20, 25, 40, 50, 100])
      const k = rng.pick(ROOT_SCALE)
      const s2 = s1 * k
      if (Math.sqrt(2 * a * Math.max(s1, s2)) > vMax * 1.1) return null
      q1 = Number(Math.sqrt(2 * a * s1).toPrecision(2))
      ratios = { s: k }
      pairs = { s: [s1, s2] }
      note = `${m.who} ${m.start} und beschleunigt gleichmäßig. Nach $${givenLatex(s1, 'm')}$ hat ${m.pron} eine Geschwindigkeit von $${givenLatex(q1, 'm/s', 2)}$. Wie schnell ist ${m.pron} nach $${givenLatex(s2, 'm', 2)}$, wenn die Beschleunigung gleich bleibt?`
      const aFig = (q1 * q1) / (2 * s1)
      motion = { v0: 0, a: aFig, t: Math.sqrt((2 * s2) / aFig) }
    }
  }
  const k = ratioOf(kind.factors, ratios)
  if (Math.abs(k - 1) < 0.05) return null
  const result = q1 * k
  const showR = (y: number) => T`${tex} = ${qtyLatex(y, kind.target.unit)}`
  const steps: GuidedStep[] = []
  const varName = (f: Factor) => (f.sym === VB ? 'der Anfangsgeschwindigkeit' : f.sym === AB ? 'der Verzögerung' : f.sym === 't' ? 'der Zeit' : 'der Strecke')
  const prop = propLatex(tex, kind.factors)
  steps.push({
    id: 'abhaengig',
    title: 'Wie hängt es ab?',
    question: `Wie hängt ${kind.target.name} von ${kind.factors.map(varName).join(' und ')} ab, wenn alles andere gleich bleibt? Denk an $${kind.formula}$.`,
    choices: textChoices(
      rng,
      `$${prop}$`,
      kind.wrongs.map((w) => ({ rule: w.rule, content: `$${propLatex(tex, w.factors)}$` })),
      focus,
    ),
    hint: `Schreibe die Formel für ${kind.target.name} auf und sieh nach, mit welcher Hochzahl jede Größe darin steht.`,
    explanation: {
      detailed: T`Aus $${kind.formula}$ folgt $${prop}$. Ändert sich eine Größe um einen Faktor, ändert sich ${kind.target.name} um diesen Faktor hoch der Hochzahl, mit der die Größe in der Formel steht.`,
      short: `$${prop}$`,
    },
    established: prop,
    cards: [BESCHLEUNIGT_CARDS.faktor],
  })
  const kWrong = kind.wrongs.map((w) => ({ rule: w.rule, value: ratioOf(w.factors, ratios) }))
  const factorText = kind.factors
    .map((f) => {
      const [before, after] = pairs[f.sym]
      const up = f.exp > 0 ? after : before
      const down = f.exp > 0 ? before : after
      const r = T`\frac{${givenNumber(up, 2)}}{${givenNumber(down, 2)}}`
      const e = Math.abs(f.exp)
      return e === 1 ? r : e === 0.5 ? T`\sqrt{${r}}` : T`\left(${r}\right)^{${e}}`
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
      cards: [BESCHLEUNIGT_CARDS.faktor],
    })
  }
  const wrong: Wrong[] = kWrong.map((w) => ({ rule: w.rule, value: q1 * w.value }))
  const { choices, kept } = valueChoices(rng, result, wrong, showR, focus)
  if (choices.length < 3) return null
  steps.push({
    id: 'ergebnis',
    title: 'Ergebnis',
    question: `Wie groß ist ${kind.target.name} jetzt?`,
    choices,
    hint: 'Nimm den alten Wert mal den Faktor. Neu in die ganze Formel einsetzen ist nicht nötig.',
    explanation: { detailed: T`$k = ${factorText} = ${valueLatex(k)}$, also $${tex} = ${givenLatex(q1, kind.target.unit, 2)} \cdot ${valueLatex(k)} = ${qtyLatex(result, kind.target.unit)}$.`, short: `$${showR(result)}$` },
    established: showR(result),
    cards: [BESCHLEUNIGT_CARDS.faktor],
    numeric: numericOf(result, kept, kind.target.unit, FREE_UNITS[kind.target.unit]),
  })
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && FAKTOR_LEVEL_RULES[kind.level].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Faktorfrage: ohne neu einzusetzen',
      note,
      steps,
      cards: [BESCHLEUNIGT_CARDS.faktor],
      answerLabel: tex,
      resultLatex: showR(result),
      resultMotion: factorFigure(m, kind, motion),
    },
    form: `bremsweg-faktor:${kind.level}:${kind.id}`,
    substance: m.id,
  }
}

export const FAKTOR_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: [],
  2: ['phys-bew-faktor-linear', 'phys-bew-faktor-quadrat', 'phys-bew-faktor-kehrwert'],
  3: ['phys-bew-faktor-linear', 'phys-bew-faktor-quadrat', 'phys-bew-faktor-kehrwert'],
  4: [],
  5: [],
}

function faktorTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const [moverSub, kindSub] = (sub ?? '').split(':')
  // gezielt üben: nur die Arten, in denen der Fehler vorkommt (Fehler anderer Bausteine ändern nichts)
  const own = focus !== undefined && FAKTOR_LEVEL_RULES[level].includes(focus)
  const kinds = FACTOR_KINDS.filter((k) => k.level === level && (!own || k.wrongs.some((w) => w.rule === focus)))
  if (kinds.length === 0) return null
  const kind = kinds.find((k) => k.id === kindSub) ?? rng.pick(kinds)
  const changesA = kind.factors.some((f) => f.sym === AB)
  const pool = ACCELERATORS.filter((m) => (kind.braking ? m.kind === 'kmh' && m.brakes.length > 0 && (!changesA || m.road === true) : m.start !== undefined && m.accels.length > 0))
  const m = pool.find((x) => x.id === moverSub) ?? rng.pick(pool)
  return retry(() => factorTask(rng, ref, focus, kind, m))
}

// ---------------------------------------------------------------- Rechenarten

const unique = (lists: readonly (readonly string[])[]) => [...new Set(lists.flat())]

export const BESCHLEUNIGT_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'beschleunigt',
    part: PART,
    weights: { 1: 1, 2: 0.7, 3: 0.7 },
    errors: unique([BESCHL_LEVEL_RULES[1], BESCHL_LEVEL_RULES[2], BESCHL_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => beschleunigtTask(level, rng, ref, focus),
    example: (level, rng, sub) => beschleunigtTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'bremsweg-faktor',
    part: PART,
    weights: { 2: 0.3, 3: 0.3 },
    errors: unique([FAKTOR_LEVEL_RULES[2], FAKTOR_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => faktorTask(level, rng, ref, focus),
    example: (level, rng, sub) => faktorTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]

export { COMBOS }
