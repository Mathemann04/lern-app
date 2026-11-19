import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type MotionFigure, chainPieces, givenLatex, qtyLatex } from '../motion.ts'
import { FREE_UNITS, type Given, type Wrong, cap, givenOf, numericOf, retry, textChoices, valueChoices, valueText } from './gleichfoermig.ts'
import { coefLatex, quadRoots, rootsStep, termsLatex } from './quadratic.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'

// Baustein „Freier Fall und senkrechter Wurf“ der Tätigkeit „Bewegungen“ (M10 Schritt 2a-3, docs/PHYSIK.md „Bewegungen
// geradeaus“ und „Kinematik im Buch“), Rechenart „fall“ mit dem Rechenweg der Vorlesung:
// - Grundlagen: freier Fall aus der Ruhe (Fallhöhe h, Fallzeit t, Aufprallgeschwindigkeit v als Betrag) und Wurf nach oben
//   (Steigzeit tₛ, Gipfelhöhe hₛ, Flugzeit t_F zurück zur Abwurfstelle); Formel schon aufgelöst wählen, einsetzen.
// - Vertiefung: Achse z nach oben, a = −g; Schritte „Achse und Werte“ bzw. „Höchster Punkt“ (v = 0, a bleibt −g), Grundformel
//   wählen, allgemein umstellen (mit der Wurzel, die zur Richtung passt), einsetzen und prüfen. Aufprall mit Vorzeichen, Höhe
//   aus der Aufprallgeschwindigkeit (auch km/h), Gipfel, Flugzeit, Geschwindigkeit in einer Höhe hinauf oder zurück.
// - Klausurniveau: Wurf von einer Höhe nach oben oder unten mit quadratischer Gleichung in t und der sinnvollen Lösung
//   (Aufprallzeit, Aufprallgeschwindigkeit, Zeit bis zu einer Höhe) oder höchster Punkt über dem Boden; Wurf nach oben mit
//   zwei positiven Lösungen (hinauf und zurück).
// Bild „Bewegung abspielen“ senkrecht (MotionFigure mit vertical): Körper auf der z-Achse, Pfeile für v und a, z-t- und v-t-Diagramm.

const T = String.raw
const PART = 'fall'
export const G = 9.81
const G_TEX = T`9{,}81\,\mathrm{m/s^2}`
const G_NOTE = T`Rechne ohne Luftwiderstand mit $g = ${G_TEX}$.`

export const FALL_CARDS = {
  fall: 'phys-freier-fall',
  wurf: 'phys-senkrechter-wurf',
  quadratisch: 'phys-zeit-quadratisch',
} as const

// ---------------------------------------------------------------- Situationen

type Place = { readonly acc: string; readonly dat: string; readonly at: string; readonly to: string; readonly name: string }
const BODEN: Place = { acc: 'den Boden', dat: 'dem Boden', at: 'am Boden', to: 'zum Boden', name: 'Boden' }
const WASSER: Place = { acc: 'das Wasser', dat: 'dem Wasser', at: 'an der Wasseroberfläche', to: 'zum Wasser', name: 'Wasser' }

type Origin = { readonly acc: string; readonly dat: string; readonly name: string }
const ABWURF: Origin = { acc: 'die Abwurfstelle', dat: 'der Abwurfstelle', name: 'Abwurf' }
const ABSCHUSS: Origin = { acc: 'die Abschussstelle', dat: 'der Abschussstelle', name: 'Abschuss' }
const DUESE: Origin = { acc: 'die Düse', dat: 'der Düse', name: 'Düse' }

export type Faller = {
  readonly id: string
  // „Ein Stein“ (Satzanfang), „der Stein“ (im Satz), „er“, „Sein“
  readonly who: string
  readonly the: string
  readonly pron: string
  readonly his: string
  // freier Fall aus der Ruhe: Satzteil nach who, Fallhöhen in m, Aufprall auf
  readonly drop?: { readonly start: string; readonly heights: readonly number[]; readonly ground: Place }
  // senkrecht nach oben (zurück an derselben Stelle): Prädikat mit @ für „mit v₀“, Geschwindigkeiten in m/s; kmh: in km/h angeben
  readonly up?: { readonly verb: string; readonly speeds: readonly number[]; readonly origin: Origin; readonly kmh?: true }
  // von einer Höhe über dem Boden geworfen (Klausurniveau): Ort, Verb, Höhen in m, Beträge von v₀ in m/s, auch nach unten?
  readonly high?: { readonly place: string; readonly verb: string; readonly heights: readonly number[]; readonly speeds: readonly number[]; readonly ground: Place; readonly down: boolean }
  // Masse in kg als ablenkende Angabe (Vertiefung)
  readonly mass?: readonly number[]
}

export const FALLERS: readonly Faller[] = [
  { id: 'stein-brunnen', who: 'Ein Stein', the: 'der Stein', pron: 'er', his: 'Sein', drop: { start: 'fällt aus der Ruhe in einen Brunnen', heights: [5, 8, 10, 12, 15, 18, 20, 25], ground: WASSER }, mass: [0.2, 0.3, 0.5] },
  { id: 'apfel', who: 'Ein Apfel', the: 'der Apfel', pron: 'er', his: 'Sein', drop: { start: 'löst sich vom Ast und fällt aus der Ruhe nach unten', heights: [1.5, 2, 2.5, 3, 3.5, 4, 5], ground: BODEN }, mass: [0.15, 0.2, 0.25] },
  { id: 'schraube', who: 'Eine Schraube', the: 'die Schraube', pron: 'sie', his: 'Ihr', drop: { start: 'löst sich von einem Baugerüst und fällt aus der Ruhe nach unten', heights: [6, 8, 10, 12, 15, 18, 20, 25], ground: BODEN }, high: { place: 'von einem Baugerüst', verb: 'geworfen', heights: [8, 10, 12, 15, 18], speeds: [2, 3, 4, 5, 6], ground: BODEN, down: true }, mass: [0.02, 0.05] },
  { id: 'tropfen', who: 'Ein Wassertropfen', the: 'der Tropfen', pron: 'er', his: 'Sein', drop: { start: 'löst sich von einer Dachrinne und fällt aus der Ruhe nach unten', heights: [4, 5, 6, 7, 8, 10, 12], ground: BODEN } },
  { id: 'stahlkugel', who: 'Eine Stahlkugel', the: 'die Stahlkugel', pron: 'sie', his: 'Ihr', drop: { start: 'wird von einem Turm aus der Ruhe fallen gelassen', heights: [20, 25, 30, 35, 40, 45, 50], ground: BODEN }, high: { place: 'von einem Turm', verb: 'geworfen', heights: [20, 25, 30, 35, 40], speeds: [5, 6, 8, 10, 12, 15], ground: BODEN, down: true }, mass: [1, 2, 5] },
  { id: 'ball', who: 'Ein Ball', the: 'der Ball', pron: 'er', his: 'Sein', up: { verb: 'wird @ senkrecht nach oben geworfen', speeds: [6, 8, 10, 12, 14, 15, 16, 18, 20], origin: ABWURF }, high: { place: 'von einer Brücke', verb: 'geworfen', heights: [8, 10, 12, 15, 18, 20], speeds: [4, 5, 6, 8, 10, 12], ground: WASSER, down: true }, mass: [0.4, 0.45, 0.6] },
  { id: 'pfeil', who: 'Ein Pfeil', the: 'der Pfeil', pron: 'er', his: 'Sein', up: { verb: 'wird @ senkrecht nach oben geschossen', speeds: [25, 30, 35, 40, 45, 50], origin: ABSCHUSS, kmh: true }, high: { place: 'von einem Turm', verb: 'geschossen', heights: [15, 20, 25, 30], speeds: [25, 30, 35, 40], ground: BODEN, down: false }, mass: [0.02, 0.03] },
  { id: 'jonglierball', who: 'Ein Jonglierball', the: 'der Jonglierball', pron: 'er', his: 'Sein', up: { verb: 'wird @ senkrecht nach oben geworfen', speeds: [3, 3.5, 4, 4.5, 5, 5.5, 6], origin: ABWURF }, mass: [0.1, 0.12] },
  { id: 'muenze', who: 'Eine Münze', the: 'die Münze', pron: 'sie', his: 'Ihr', up: { verb: 'wird @ senkrecht nach oben geschnippt', speeds: [2, 2.5, 3, 3.5, 4], origin: ABWURF }, high: { place: 'von einer Brücke', verb: 'geschnippt', heights: [5, 6, 8, 10, 12], speeds: [2, 3, 4, 5], ground: WASSER, down: false }, mass: [0.005, 0.0075] },
  { id: 'leuchtkugel', who: 'Eine Leuchtkugel', the: 'die Leuchtkugel', pron: 'sie', his: 'Ihr', up: { verb: 'wird @ senkrecht nach oben abgeschossen', speeds: [40, 45, 50, 55, 60, 70], origin: ABSCHUSS, kmh: true }, high: { place: 'von einem Schiff', verb: 'abgeschossen', heights: [4, 5, 6, 8, 10], speeds: [40, 45, 50, 60], ground: WASSER, down: false } },
  { id: 'fontaene', who: 'Ein Wassertropfen einer Fontäne', the: 'der Tropfen', pron: 'er', his: 'Sein', up: { verb: 'tritt @ senkrecht nach oben aus der Düse aus', speeds: [5, 6, 7, 8, 10, 12, 15], origin: DUESE } },
  { id: 'schluessel', who: 'Ein Schlüsselbund', the: 'der Schlüsselbund', pron: 'er', his: 'Sein', drop: { start: 'fällt aus der Ruhe von einem Balkon', heights: [4, 5, 6, 7.5, 9, 12], ground: BODEN }, high: { place: 'von einem Balkon', verb: 'geworfen', heights: [4, 5, 6, 7.5, 9, 12], speeds: [2, 3, 4, 5, 6], ground: BODEN, down: true }, mass: [0.1, 0.15] },
  { id: 'stein-klippe', who: 'Ein Stein', the: 'der Stein', pron: 'er', his: 'Sein', drop: { start: 'fällt aus der Ruhe von einer Klippe ins Meer', heights: [15, 20, 25, 30, 40, 50], ground: WASSER }, high: { place: 'von einer Klippe', verb: 'geworfen', heights: [15, 20, 25, 30, 40], speeds: [3, 5, 6, 8, 10, 12], ground: WASSER, down: true }, mass: [0.3, 0.5, 1] },
  { id: 'sandsack', who: 'Ein Sandsack', the: 'der Sandsack', pron: 'er', his: 'Sein', drop: { start: 'fällt aus einem schwebenden Heißluftballon aus der Ruhe nach unten', heights: [20, 30, 40, 50, 60, 80], ground: BODEN }, high: { place: 'aus einem schwebenden Heißluftballon', verb: 'geworfen', heights: [30, 40, 50, 60], speeds: [2, 3, 4, 5], ground: BODEN, down: true }, mass: [5, 10, 15] },
  { id: 'hammer', who: 'Ein Hammer', the: 'der Hammer', pron: 'er', his: 'Sein', drop: { start: 'fällt aus der Ruhe von einem Flachdach', heights: [6, 8, 9, 10, 12, 15], ground: BODEN }, high: { place: 'von einem Flachdach', verb: 'geworfen', heights: [6, 8, 9, 10, 12], speeds: [2, 3, 4, 5], ground: BODEN, down: true }, mass: [0.5, 0.8, 1] },
  { id: 'tennisball', who: 'Ein Tennisball', the: 'der Tennisball', pron: 'er', his: 'Sein', up: { verb: 'wird beim Aufschlag @ senkrecht nach oben geworfen', speeds: [3, 4, 4.5, 5, 6, 7], origin: ABWURF }, high: { place: 'aus der Hand', verb: 'geworfen', heights: [1.6, 1.8, 2, 2.2], speeds: [3, 4, 5, 6, 7], ground: BODEN, down: false }, mass: [0.057] },
  { id: 'murmel', who: 'Eine Murmel', the: 'die Murmel', pron: 'sie', his: 'Ihr', drop: { start: 'fällt aus der Ruhe aus einem Fenster', heights: [5, 6, 8, 10, 12, 15], ground: BODEN }, high: { place: 'aus einem Fenster', verb: 'geworfen', heights: [5, 6, 8, 10, 12, 15], speeds: [2, 3, 4, 5, 6], ground: BODEN, down: true }, mass: [0.005, 0.01] },
]

const byId = (id: string | undefined) => FALLERS.find((m) => m.id === id)
// zwei gültige Ziffern, wie eine gemessene Angabe im Text
const two = (x: number) => Number(x.toPrecision(2))
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(Math.abs(a), Math.abs(b), 1e-9)
// zu nah, um als falsche Formel zu taugen (1 %, wie die Toleranz beim Eintippen)
const alike = (a: number, b: number) => Math.abs(a - b) <= 0.01 * Math.max(Math.abs(a), Math.abs(b), 1e-9)
const has = (c: { choices: readonly { errorRuleId?: string }[] }[], rule: string) => c.some((st) => st.choices.some((x) => x.errorRuleId === rule))

const massLatex = (kg: number) => (kg < 1 ? givenLatex(kg * 1000, 'g', 1) : givenLatex(kg, 'kg'))
const massText = (m: Faller, kg: number) => `${cap(m.the)} hat eine Masse von $${massLatex(kg)}$.`
const upText = (m: Faller, speed: string | null) => `${m.who} ${m.up!.verb.replace(speed === null ? ' @' : '@', speed === null ? '' : `mit ${speed}`)}.`

// Geschwindigkeit, wie sie im Text steht: in m/s oder (Pfeil, Leuchtkugel) in km/h
function speedGiven(mps: number, kmh: boolean): Given {
  return kmh ? givenOf(Math.round(mps * 3.6 * 1000) / 1000, 'km/h') : givenOf(mps, 'm/s')
}

// ---------------------------------------------------------------- Bild „Bewegung abspielen“, senkrecht

const FALL_CAPTION = T`Die Achse $z$ zeigt nach oben, und $a = -g$ bleibt die ganze Zeit gleich: Die $v$-$t$-Kurve ist eine fallende Gerade mit der Steigung $-g$, die $z$-$t$-Kurve eine nach unten geöffnete Parabel.`
const UP_CAPTION = T`Beim Steigen zeigt $v$ nach oben und $a$ nach unten: Der Körper wird langsamer. Im höchsten Punkt ist $v = 0$, die Beschleunigung bleibt $a = -g$. Danach fällt er, und $v$ wird negativ; die $v$-$t$-Gerade schneidet die $t$-Achse im Gipfel.`

function fallFigure(m: Faller, motion: { readonly z0: number; readonly v0: number; readonly t1: number }, marks: readonly { at: number; label: string }[], words: string, opts: { readonly ground?: number; readonly platform?: number } = {}): MotionFigure {
  return {
    body: 'ball',
    name: m.the,
    pieces: chainPieces({ t: 0, x: motion.z0 }, [{ duration: motion.t1, v: motion.v0, a: -G }]),
    xUnit: 'm',
    tUnit: 's',
    vUnit: 'm/s',
    vFactor: 1,
    aUnit: 'm/s^2',
    aFactor: 1,
    marks,
    words: `Bewegung abspielen: ${words}`,
    caption: motion.v0 > 0 ? UP_CAPTION : FALL_CAPTION,
    vertical: true,
    xName: 'z',
    ...(opts.ground !== undefined ? { ground: opts.ground } : {}),
    ...(opts.platform !== undefined ? { platform: opts.platform } : {}),
  }
}

// ---------------------------------------------------------------- Grundlagen: Formel schon aufgelöst, einsetzen

type FSym = 'h' | 't' | 'v' | 'v0' | 'ts' | 'hs' | 'tf'
const F_TEX: Readonly<Record<FSym, string>> = { h: 'h', t: 't', v: 'v', v0: 'v_0', ts: 't_s', hs: 'h_s', tf: 't_F' }
const F_UNIT: Readonly<Record<FSym, string>> = { h: 'm', t: 's', v: 'm/s', v0: 'm/s', ts: 's', hs: 'm', tf: 's' }
const F_NOUN: Readonly<Record<FSym, string>> = {
  h: 'die Fallhöhe $h$',
  t: 'die Fallzeit $t$',
  v: 'die Aufprallgeschwindigkeit $v$',
  v0: 'die Abwurfgeschwindigkeit $v_0$',
  ts: 'die Steigzeit $t_s$',
  hs: 'die Gipfelhöhe $h_s$',
  tf: 'die Flugzeit $t_F$',
}
type FQ = Readonly<Record<FSym, number>>
type BF = { readonly tex: string; readonly f: (q: FQ) => number }
type BAlt = BF & { readonly rule: string }
type BasicCase = { readonly mode: 'fall' | 'up'; readonly given: FSym; readonly want: FSym; readonly right: BF; readonly alts: readonly BAlt[] }

const sq = (x: number) => x * x
const root = (x: number) => (x < 0 ? Number.NaN : Math.sqrt(x))

export const BASIC: readonly BasicCase[] = [
  {
    mode: 'fall',
    given: 'h',
    want: 't',
    right: { tex: T`t = \sqrt{\frac{2\,h}{g}}`, f: (q) => root((2 * q.h) / G) },
    alts: [
      { rule: 'phys-bew-wurzel-vergessen', tex: T`t = \frac{2\,h}{g}`, f: (q) => (2 * q.h) / G },
      { rule: 'phys-bew-halb-vergessen', tex: T`t = \sqrt{\frac{h}{g}}`, f: (q) => root(q.h / G) },
      { rule: 'phys-bew-kehrwert', tex: T`t = \sqrt{\frac{g}{2\,h}}`, f: (q) => root(G / (2 * q.h)) },
    ],
  },
  {
    mode: 'fall',
    given: 'h',
    want: 'v',
    right: { tex: T`v = \sqrt{2\,g\,h}`, f: (q) => root(2 * G * q.h) },
    alts: [
      { rule: 'phys-bew-wurzel-vergessen', tex: T`v = 2\,g\,h`, f: (q) => 2 * G * q.h },
      { rule: 'phys-bew-halb-vergessen', tex: T`v = \sqrt{g\,h}`, f: (q) => root(G * q.h) },
    ],
  },
  {
    mode: 'fall',
    given: 't',
    want: 'h',
    right: { tex: T`h = \frac{1}{2}\,g\,t^2`, f: (q) => 0.5 * G * sq(q.t) },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`h = g\,t^2`, f: (q) => G * sq(q.t) },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`h = \frac{1}{2}\,g\,t`, f: (q) => 0.5 * G * q.t },
      { rule: 'phys-bew-formel-verwechselt', tex: T`h = g\,t`, f: (q) => G * q.t },
    ],
  },
  {
    mode: 'fall',
    given: 't',
    want: 'v',
    right: { tex: T`v = g\,t`, f: (q) => G * q.t },
    alts: [
      { rule: 'phys-bew-formel-verwechselt', tex: T`v = \frac{1}{2}\,g\,t^2`, f: (q) => 0.5 * G * sq(q.t) },
      { rule: 'phys-bew-mal-statt-geteilt', tex: T`v = \frac{g}{t}`, f: (q) => G / q.t },
      { rule: 'phys-bew-kehrwert', tex: T`v = \frac{t}{g}`, f: (q) => q.t / G },
    ],
  },
  {
    mode: 'fall',
    given: 'v',
    want: 'h',
    right: { tex: T`h = \frac{v^2}{2\,g}`, f: (q) => sq(q.v) / (2 * G) },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`h = \frac{v^2}{g}`, f: (q) => sq(q.v) / G },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`h = \frac{v}{2\,g}`, f: (q) => q.v / (2 * G) },
      { rule: 'phys-bew-kehrwert', tex: T`h = \frac{2\,g}{v^2}`, f: (q) => (2 * G) / sq(q.v) },
    ],
  },
  {
    mode: 'fall',
    given: 'v',
    want: 't',
    right: { tex: T`t = \frac{v}{g}`, f: (q) => q.v / G },
    alts: [
      { rule: 'phys-bew-kehrwert', tex: T`t = \frac{g}{v}`, f: (q) => G / q.v },
      { rule: 'phys-bew-mal-statt-geteilt', tex: T`t = v\,g`, f: (q) => q.v * G },
    ],
  },
  {
    mode: 'up',
    given: 'v0',
    want: 'ts',
    right: { tex: T`t_s = \frac{v_0}{g}`, f: (q) => q.v0 / G },
    alts: [
      { rule: 'phys-bew-kehrwert', tex: T`t_s = \frac{g}{v_0}`, f: (q) => G / q.v0 },
      { rule: 'phys-bew-mal-statt-geteilt', tex: T`t_s = v_0\,g`, f: (q) => q.v0 * G },
      { rule: 'phys-fall-steig-flug', tex: T`t_s = \frac{2\,v_0}{g}`, f: (q) => (2 * q.v0) / G },
    ],
  },
  {
    mode: 'up',
    given: 'v0',
    want: 'hs',
    right: { tex: T`h_s = \frac{v_0^2}{2\,g}`, f: (q) => sq(q.v0) / (2 * G) },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`h_s = \frac{v_0^2}{g}`, f: (q) => sq(q.v0) / G },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`h_s = \frac{v_0}{2\,g}`, f: (q) => q.v0 / (2 * G) },
      { rule: 'phys-bew-kehrwert', tex: T`h_s = \frac{2\,g}{v_0^2}`, f: (q) => (2 * G) / sq(q.v0) },
    ],
  },
  {
    mode: 'up',
    given: 'v0',
    want: 'tf',
    right: { tex: T`t_F = \frac{2\,v_0}{g}`, f: (q) => (2 * q.v0) / G },
    alts: [
      { rule: 'phys-fall-steig-flug', tex: T`t_F = \frac{v_0}{g}`, f: (q) => q.v0 / G },
      { rule: 'phys-bew-kehrwert', tex: T`t_F = \frac{g}{2\,v_0}`, f: (q) => G / (2 * q.v0) },
      { rule: 'phys-bew-mal-statt-geteilt', tex: T`t_F = 2\,v_0\,g`, f: (q) => 2 * q.v0 * G },
    ],
  },
  {
    mode: 'up',
    given: 'hs',
    want: 'v0',
    right: { tex: T`v_0 = \sqrt{2\,g\,h_s}`, f: (q) => root(2 * G * q.hs) },
    alts: [
      { rule: 'phys-bew-wurzel-vergessen', tex: T`v_0 = 2\,g\,h_s`, f: (q) => 2 * G * q.hs },
      { rule: 'phys-bew-halb-vergessen', tex: T`v_0 = \sqrt{g\,h_s}`, f: (q) => root(G * q.hs) },
    ],
  },
  {
    mode: 'up',
    given: 'ts',
    want: 'v0',
    right: { tex: T`v_0 = g\,t_s`, f: (q) => G * q.ts },
    alts: [
      { rule: 'phys-bew-mal-statt-geteilt', tex: T`v_0 = \frac{g}{t_s}`, f: (q) => G / q.ts },
      { rule: 'phys-bew-kehrwert', tex: T`v_0 = \frac{t_s}{g}`, f: (q) => q.ts / G },
      { rule: 'phys-fall-steig-flug', tex: T`v_0 = \frac{1}{2}\,g\,t_s`, f: (q) => 0.5 * G * q.ts },
    ],
  },
]

const basicKey = (c: BasicCase) => `${c.given}-${c.want}`

// alle Größen des freien Falls aus der Ruhe bzw. des Wurfs nach oben aus einer
function fallOf(sym: FSym, value: number): FQ {
  const h = sym === 'h' ? value : sym === 't' ? 0.5 * G * value * value : (value * value) / (2 * G)
  const t = Math.sqrt((2 * h) / G)
  return { h, t, v: G * t, v0: 0, ts: 0, hs: 0, tf: 0 }
}
function upOf(sym: FSym, value: number): FQ {
  const v0 = sym === 'v0' ? value : sym === 'ts' ? G * value : sym === 'hs' ? Math.sqrt(2 * G * value) : (G * value) / 2
  return { h: 0, t: 0, v: 0, v0, ts: v0 / G, hs: (v0 * v0) / (2 * G), tf: (2 * v0) / G }
}

function basicText(m: Faller, c: BasicCase, g: string): string {
  const ask: Readonly<Record<FSym, string>> = {
    t: `Wie lange fällt ${m.the}?`,
    h: 'Wie groß ist die Fallhöhe?',
    v: `Wie schnell ist ${m.the} beim Aufprall?`,
    ts: `Wie lange steigt ${m.the}?`,
    hs: `Wie hoch steigt ${m.the} über ${m.up?.origin.acc ?? ''}?`,
    v0: `Mit welcher Geschwindigkeit $v_0$ startete ${m.the}?`,
    tf: `Nach welcher Zeit ist ${m.the} wieder an ${m.up?.origin.dat ?? ''}?`,
  }
  const parts: string[] = []
  if (c.mode === 'fall') {
    const d = m.drop!
    parts.push(`${m.who} ${d.start}.`)
    if (c.given === 'h') parts.push(`Die Fallhöhe bis ${d.ground.to} beträgt $${g}$.`)
    else if (c.given === 't') parts.push(`${cap(m.pron)} braucht $${g}$ bis ${d.ground.to}.`)
    else parts.push(`${cap(m.pron)} trifft mit $${g}$ auf ${d.ground.acc}.`)
  } else {
    const o = m.up!.origin
    if (c.given === 'v0') parts.push(upText(m, `$${g}$`))
    else {
      parts.push(upText(m, null))
      if (c.given === 'hs') parts.push(`${m.his} höchster Punkt liegt $${g}$ über ${o.dat}.`)
      else parts.push(`${cap(m.pron)} erreicht nach $${g}$ den höchsten Punkt.`)
    }
  }
  parts.push(G_NOTE, ask[c.want])
  return parts.join(' ')
}

function basicTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Faller, c: BasicCase): PhysCalc | null {
  let q: FQ
  let given: number
  if (c.mode === 'fall') {
    const h0 = rng.pick(m.drop!.heights)
    const base = fallOf('h', h0)
    given = c.given === 'h' ? h0 : two(base[c.given])
    q = fallOf(c.given, given)
  } else {
    const v0 = rng.pick(m.up!.speeds)
    const base = upOf('v0', v0)
    given = c.given === 'v0' ? v0 : two(base[c.given])
    q = upOf(c.given, given)
  }
  if (!(given > 0)) return null
  const w = c.want
  const result = c.right.f(q)
  if (!near(result, q[w])) return null
  const show = (y: number) => T`${F_TEX[w]} = ${qtyLatex(y, F_UNIT[w])}`
  const g = givenLatex(given, F_UNIT[c.given], 2)
  const wrong: Wrong[] = c.alts.map((alt) => ({ rule: alt.rule, value: alt.f(q) }))
  const { choices, kept } = valueChoices(rng, result, wrong, show, focus)
  if (choices.length < 3) return null
  const card = c.mode === 'fall' ? FALL_CARDS.fall : FALL_CARDS.wurf
  const f = c.right
  const formula: GuidedStep = {
    id: 'formel',
    title: 'Formel wählen',
    question: `Welche Formel liefert ${F_NOUN[w]} aus $${F_TEX[c.given]}$?`,
    choices: textChoices(rng, `$${f.tex}$`, c.alts.filter((alt) => !alike(alt.f(q), result)).map((alt) => ({ rule: alt.rule, content: `$${alt.tex}$` })), focus),
    hint:
      c.mode === 'fall'
        ? T`Freier Fall aus der Ruhe: $v = g\,t$ und $h = \frac{1}{2}\,g\,t^2$, daraus $v^2 = 2\,g\,h$. Prüfe die Einheit: Kommt $\mathrm{${F_UNIT[w]}}$ heraus?`
        : T`Im höchsten Punkt ist $v = 0$: Steigzeit $t_s = \frac{v_0}{g}$, Gipfelhöhe $h_s = \frac{v_0^2}{2\,g}$. Hinauf und wieder hinab dauert gleich lange.`,
    explanation: {
      detailed:
        c.mode === 'fall'
          ? T`Beim freien Fall aus der Ruhe ist $v_0 = 0$, und der Körper wird gleichmäßig mit $g$ schneller: wie beim Anfahren aus dem Stand $v = g\,t$ und $h = \frac{1}{2}\,g\,t^2$, daraus $t = \sqrt{\frac{2\,h}{g}}$ und $v = \sqrt{2\,g\,h}$. Für ${F_NOUN[w]} aus $${F_TEX[c.given]}$: $${f.tex}$.`
          : T`Beim Wurf nach oben nimmt die Geschwindigkeit je Sekunde um $9{,}81\,\mathrm{m/s}$ ab, bis sie im höchsten Punkt $0$ ist: nach $t_s = \frac{v_0}{g}$, in der Höhe $h_s = \frac{v_0^2}{2\,g}$. Zurück dauert es genauso lange wie hinauf, zusammen $t_F = \frac{2\,v_0}{g}$. Für ${F_NOUN[w]} aus $${F_TEX[c.given]}$: $${f.tex}$.`,
      short: `$${f.tex}$`,
    },
    established: f.tex,
    cards: [card],
  }
  const insert: GuidedStep = {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: `Setze ein: Wie groß ist ${F_NOUN[w]}?`,
    choices,
    hint: T`Setze die Werte mit ihren Einheiten in $${f.tex}$ ein, mit $g = ${G_TEX}$, und rechne die Einheiten mit.`,
    explanation: { detailed: T`Mit $${F_TEX[c.given]} = ${g}$ und $g = ${G_TEX}$ in $${f.tex}$: $${show(result)}$.`, short: `$${show(result)}$` },
    established: show(result),
    cards: [card],
    numeric: numericOf(result, kept, F_UNIT[w], FREE_UNITS[F_UNIT[w]]),
  }
  const steps = [formula, insert]
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && FALL_LEVEL_RULES[1].includes(focus) && !has(steps, focus)) return null
  const figure =
    c.mode === 'fall'
      ? fallFigure(m, { z0: q.h, v0: 0, t1: q.t }, [{ at: 0, label: m.drop!.ground.name }, { at: q.h, label: `${valueText(q.h)} m` }], `${m.the} fällt aus der Ruhe ${valueText(q.h)} m tief und trifft nach ${valueText(q.t)} s mit ${valueText(q.v)} m/s auf.`, { ground: 0 })
      : fallFigure(
          m,
          { z0: 0, v0: q.v0, t1: w === 'tf' ? q.tf : q.ts },
          [{ at: 0, label: m.up!.origin.name }, { at: q.hs, label: `Gipfel ${valueText(q.hs)} m` }],
          w === 'tf'
            ? `${m.the} steigt mit ${valueText(q.v0)} m/s los, erreicht nach ${valueText(q.ts)} s den Gipfel und ist nach ${valueText(q.tf)} s wieder unten.`
            : `${m.the} steigt mit ${valueText(q.v0)} m/s los und erreicht nach ${valueText(q.ts)} s den Gipfel in ${valueText(q.hs)} m Höhe.`,
        )
  return {
    task: {
      ref,
      instruction: c.mode === 'fall' ? 'Freier Fall' : 'Senkrechter Wurf nach oben',
      note: basicText(m, c, g),
      steps,
      cards: [card],
      answerLabel: F_TEX[w],
      resultLatex: show(result),
      resultMotion: figure,
    },
    form: `fall:1:${basicKey(c)}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Vertiefung: Achse nach oben, a = −g

type ZSym = 'z0' | 'z' | 'v0' | 'v' | 't'
const Z_TEX: Readonly<Record<ZSym, string>> = { z0: 'z_0', z: 'z', v0: 'v_0', v: 'v', t: 't' }
const Z_UNIT: Readonly<Record<ZSym, string>> = { z0: 'm', z: 'm', v0: 'm/s', v: 'm/s', t: 's' }
const Z_NOUN: Readonly<Record<ZSym, string>> = { z0: 'die Fallhöhe $z_0$', z: 'die Höhe $z$', v0: 'die Anfangsgeschwindigkeit $v_0$', v: 'die Geschwindigkeit $v$', t: 'die Zeit $t$' }
export type Env = Readonly<Record<ZSym, number>>
type ZF = { readonly tex: string; readonly f: (e: Env, g: number) => number }
type ZAlt = ZF & { readonly rule: string }
type ZMissing = 't' | 'z' | 'v'

// Grundformeln mit der Achse nach oben (a = −g), je nach der Größe, die in ihr fehlt
export const BASE_Z: Readonly<Record<ZMissing, string>> = {
  t: T`v^2 = v_0^2 - 2\,g\,(z - z_0)`,
  z: T`v = v_0 - g\,t`,
  v: T`z = z_0 + v_0\,t - \frac{1}{2}\,g\,t^2`,
}
const BASE_PLUS: Readonly<Record<ZMissing, string>> = {
  t: T`v^2 = v_0^2 + 2\,g\,(z - z_0)`,
  z: T`v = v_0 + g\,t`,
  v: T`z = z_0 + v_0\,t + \frac{1}{2}\,g\,t^2`,
}

type DeepId = 'aufprall-v' | 'aufprall-t' | 'hoehe-aus-v' | 'gipfel-t' | 'gipfel-h' | 'v0-aus-hoehe' | 'flugzeit' | 'v-hinauf' | 'v-zurueck'

type DeepCase = {
  readonly id: DeepId
  readonly mode: 'fall' | 'up'
  readonly want: ZSym
  readonly missing: ZMissing
  readonly first: 'achse' | 'gipfel'
  readonly right: ZF
  readonly alts: readonly ZAlt[]
  // was vor dem Umstellen schon feststeht (Satz vor „Stelle … um“)
  readonly prep?: string
}

const dz = (e: Env) => e.z - e.z0

export const DEEP: readonly DeepCase[] = [
  {
    id: 'aufprall-v',
    mode: 'fall',
    want: 'v',
    missing: 't',
    first: 'achse',
    prep: 'Der Körper bewegt sich nach unten.',
    right: { tex: T`v = -\sqrt{v_0^2 - 2\,g\,(z - z_0)}`, f: (e, g) => -root(sq(e.v0) - 2 * g * dz(e)) },
    alts: [
      { rule: 'phys-fall-vorzeichen', tex: T`v = \sqrt{v_0^2 - 2\,g\,(z - z_0)}`, f: (e, g) => root(sq(e.v0) - 2 * g * dz(e)) },
      { rule: 'phys-bew-wurzel-vergessen', tex: T`v = v_0^2 - 2\,g\,(z - z_0)`, f: (e, g) => sq(e.v0) - 2 * g * dz(e) },
      { rule: 'phys-bew-halb-vergessen', tex: T`v = -\sqrt{v_0^2 - g\,(z - z_0)}`, f: (e, g) => -root(sq(e.v0) - g * dz(e)) },
    ],
  },
  {
    id: 'aufprall-t',
    mode: 'fall',
    want: 't',
    missing: 'v',
    first: 'achse',
    prep: T`Mit $v_0 = 0$ bleibt $z = z_0 - \frac{1}{2}\,g\,t^2$.`,
    right: { tex: T`t = \sqrt{\frac{2\,(z_0 - z)}{g}}`, f: (e, g) => root((2 * (e.z0 - e.z)) / g) },
    alts: [
      { rule: 'phys-bew-wurzel-vergessen', tex: T`t = \frac{2\,(z_0 - z)}{g}`, f: (e, g) => (2 * (e.z0 - e.z)) / g },
      { rule: 'phys-bew-halb-vergessen', tex: T`t = \sqrt{\frac{z_0 - z}{g}}`, f: (e, g) => root((e.z0 - e.z) / g) },
      { rule: 'phys-bew-start-ende-vertauscht', tex: T`t = \sqrt{\frac{2\,(z - z_0)}{g}}`, f: (e, g) => root((2 * (e.z - e.z0)) / g) },
      { rule: 'phys-bew-kehrwert', tex: T`t = \sqrt{\frac{g}{2\,(z_0 - z)}}`, f: (e, g) => root(g / (2 * (e.z0 - e.z))) },
    ],
  },
  {
    id: 'hoehe-aus-v',
    mode: 'fall',
    want: 'z0',
    missing: 't',
    first: 'achse',
    right: { tex: T`z_0 = z + \frac{v^2 - v_0^2}{2\,g}`, f: (e, g) => e.z + (sq(e.v) - sq(e.v0)) / (2 * g) },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`z_0 = z + \frac{v^2 - v_0^2}{g}`, f: (e, g) => e.z + (sq(e.v) - sq(e.v0)) / g },
      { rule: 'phys-bew-start-ende-vertauscht', tex: T`z_0 = z + \frac{v_0^2 - v^2}{2\,g}`, f: (e, g) => e.z + (sq(e.v0) - sq(e.v)) / (2 * g) },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`z_0 = z + \frac{v - v_0}{2\,g}`, f: (e, g) => e.z + (e.v - e.v0) / (2 * g) },
      { rule: 'phys-bew-kehrwert', tex: T`z_0 = z + \frac{2\,g}{v^2 - v_0^2}`, f: (e, g) => e.z + (2 * g) / (sq(e.v) - sq(e.v0)) },
    ],
  },
  {
    id: 'gipfel-t',
    mode: 'up',
    want: 't',
    missing: 'z',
    first: 'gipfel',
    right: { tex: T`t = \frac{v_0 - v}{g}`, f: (e, g) => (e.v0 - e.v) / g },
    alts: [
      { rule: 'phys-bew-start-ende-vertauscht', tex: T`t = \frac{v - v_0}{g}`, f: (e, g) => (e.v - e.v0) / g },
      { rule: 'phys-bew-kehrwert', tex: T`t = \frac{g}{v_0 - v}`, f: (e, g) => g / (e.v0 - e.v) },
      { rule: 'phys-fall-steig-flug', tex: T`t = \frac{2\,(v_0 - v)}{g}`, f: (e, g) => (2 * (e.v0 - e.v)) / g },
    ],
  },
  {
    id: 'gipfel-h',
    mode: 'up',
    want: 'z',
    missing: 't',
    first: 'gipfel',
    right: { tex: T`z = z_0 + \frac{v_0^2 - v^2}{2\,g}`, f: (e, g) => e.z0 + (sq(e.v0) - sq(e.v)) / (2 * g) },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`z = z_0 + \frac{v_0^2 - v^2}{g}`, f: (e, g) => e.z0 + (sq(e.v0) - sq(e.v)) / g },
      { rule: 'phys-bew-start-ende-vertauscht', tex: T`z = z_0 + \frac{v^2 - v_0^2}{2\,g}`, f: (e, g) => e.z0 + (sq(e.v) - sq(e.v0)) / (2 * g) },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`z = z_0 + \frac{v_0 - v}{2\,g}`, f: (e, g) => e.z0 + (e.v0 - e.v) / (2 * g) },
    ],
  },
  {
    id: 'v0-aus-hoehe',
    mode: 'up',
    want: 'v0',
    missing: 't',
    first: 'gipfel',
    right: { tex: T`v_0 = \sqrt{v^2 + 2\,g\,(z - z_0)}`, f: (e, g) => root(sq(e.v) + 2 * g * dz(e)) },
    alts: [
      { rule: 'phys-bew-wurzel-vergessen', tex: T`v_0 = v^2 + 2\,g\,(z - z_0)`, f: (e, g) => sq(e.v) + 2 * g * dz(e) },
      { rule: 'phys-bew-halb-vergessen', tex: T`v_0 = \sqrt{v^2 + g\,(z - z_0)}`, f: (e, g) => root(sq(e.v) + g * dz(e)) },
      { rule: 'phys-bew-umstellen-vorzeichen', tex: T`v_0 = \sqrt{v^2 - 2\,g\,(z - z_0)}`, f: (e, g) => root(sq(e.v) - 2 * g * dz(e)) },
    ],
  },
  {
    id: 'flugzeit',
    mode: 'up',
    want: 't',
    missing: 'v',
    first: 'achse',
    prep: T`Zurück an der Abwurfstelle ist $z = z_0$, also $0 = t\,\left(v_0 - \frac{1}{2}\,g\,t\right)$; gesucht ist die Lösung $t \neq 0$.`,
    right: { tex: T`t = \frac{2\,v_0}{g}`, f: (e, g) => (2 * e.v0) / g },
    alts: [
      { rule: 'phys-fall-steig-flug', tex: T`t = \frac{v_0}{g}`, f: (e, g) => e.v0 / g },
      { rule: 'phys-bew-kehrwert', tex: T`t = \frac{g}{2\,v_0}`, f: (e, g) => g / (2 * e.v0) },
      { rule: 'phys-fall-plus-g', tex: T`t = -\frac{2\,v_0}{g}`, f: (e, g) => (-2 * e.v0) / g },
    ],
  },
  {
    id: 'v-hinauf',
    mode: 'up',
    want: 'v',
    missing: 't',
    first: 'achse',
    prep: 'Der Körper ist noch auf dem Weg nach oben.',
    right: { tex: T`v = \sqrt{v_0^2 - 2\,g\,(z - z_0)}`, f: (e, g) => root(sq(e.v0) - 2 * g * dz(e)) },
    alts: [
      { rule: 'phys-fall-vorzeichen', tex: T`v = -\sqrt{v_0^2 - 2\,g\,(z - z_0)}`, f: (e, g) => -root(sq(e.v0) - 2 * g * dz(e)) },
      { rule: 'phys-bew-halb-vergessen', tex: T`v = \sqrt{v_0^2 - g\,(z - z_0)}`, f: (e, g) => root(sq(e.v0) - g * dz(e)) },
      { rule: 'phys-bew-wurzel-einzeln', tex: T`v = v_0 - \sqrt{2\,g\,(z - z_0)}`, f: (e, g) => e.v0 - root(2 * g * dz(e)) },
    ],
  },
  {
    id: 'v-zurueck',
    mode: 'up',
    want: 'v',
    missing: 't',
    first: 'achse',
    prep: 'Der Körper ist auf dem Rückweg nach unten.',
    right: { tex: T`v = -\sqrt{v_0^2 - 2\,g\,(z - z_0)}`, f: (e, g) => -root(sq(e.v0) - 2 * g * dz(e)) },
    alts: [
      { rule: 'phys-fall-vorzeichen', tex: T`v = \sqrt{v_0^2 - 2\,g\,(z - z_0)}`, f: (e, g) => root(sq(e.v0) - 2 * g * dz(e)) },
      { rule: 'phys-bew-halb-vergessen', tex: T`v = -\sqrt{v_0^2 - g\,(z - z_0)}`, f: (e, g) => -root(sq(e.v0) - g * dz(e)) },
      { rule: 'phys-bew-wurzel-einzeln', tex: T`v = -\left(v_0 - \sqrt{2\,g\,(z - z_0)}\right)`, f: (e, g) => -(e.v0 - root(2 * g * dz(e))) },
    ],
  },
]

// eine Angabe auf der Achse: Größe, Wert im Text (Betrag mit Einheit) und Vorzeichen auf der Achse
type ZGiven = { readonly sym: ZSym; readonly given: Given; readonly sign: 1 | -1 }

type DeepSetup = {
  // alle Größen der Bewegung in SI (die gesuchte eingeschlossen)
  readonly full: Env
  // bekannt: aus dem Text (shown) und aus der Lage (fixed)
  readonly shown: readonly ZGiven[]
  readonly fixed: Partial<Env>
  readonly text: string
  readonly kmh: boolean
  readonly mass: boolean
  readonly figure: MotionFigure
}

const fillEnv = (p: Partial<Env>): Env => ({ z0: p.z0 ?? 0, z: p.z ?? 0, v0: p.v0 ?? 0, v: p.v ?? 0, t: p.t ?? 0 })
const siOfZ = (x: ZGiven) => x.sign * x.given.si

function deepSetup(rng: Rng, m: Faller, c: DeepCase): DeepSetup | null {
  const massChance = m.mass ? rng.chance(0.3) : false
  const massSentence = massChance ? [massText(m, rng.pick(m.mass!))] : []
  if (c.mode === 'fall') {
    const d = m.drop!
    const h0 = rng.pick(d.heights)
    let shown: ZGiven
    let h: number
    let kmh = false
    if (c.id === 'hoehe-aus-v') {
      const vAbs = Math.sqrt(2 * G * h0)
      kmh = vAbs >= 10 && rng.chance(0.45)
      const given = kmh ? givenOf(two(vAbs * 3.6), 'km/h') : givenOf(two(vAbs), 'm/s')
      shown = { sym: 'v', given, sign: -1 }
      h = sq(given.si) / (2 * G)
    } else {
      shown = { sym: 'z0', given: givenOf(h0, 'm'), sign: 1 }
      h = h0
    }
    const t = Math.sqrt((2 * h) / G)
    const full: Env = { z0: h, z: 0, v0: 0, v: -G * t, t }
    const g = `$${givenLatex(shown.given.value, shown.given.unit, 2)}$`
    const ask: Readonly<Partial<Record<DeepId, string>>> = {
      'aufprall-v': `Welche Geschwindigkeit $v$ hat ${m.the} beim Aufprall, auf einer nach oben zeigenden Achse?`,
      'aufprall-t': `Wie lange fällt ${m.the}?`,
      'hoehe-aus-v': `Aus welcher Höhe ist ${m.the} gefallen?`,
    }
    const given = c.id === 'hoehe-aus-v' ? `${cap(m.pron)} trifft mit ${g} auf ${d.ground.acc}.` : `Die Fallhöhe bis ${d.ground.to} beträgt ${g}.`
    return {
      full,
      shown: [shown],
      fixed: { z: 0, v0: 0 },
      text: [`${m.who} ${d.start}.`, given, ...massSentence, G_NOTE, ask[c.id]!].join(' '),
      kmh,
      mass: massChance,
      figure: fallFigure(m, { z0: h, v0: 0, t1: t }, [{ at: 0, label: d.ground.name }, { at: h, label: `${valueText(h)} m` }], `${m.the} fällt aus ${valueText(h)} m Höhe und trifft nach ${valueText(t)} s mit ${valueText(G * t)} m/s nach unten auf.`, { ground: 0 }),
    }
  }
  const u = m.up!
  const kmh = u.kmh === true
  const v0Pick = rng.pick(u.speeds)
  const o = u.origin
  if (c.id === 'v0-aus-hoehe') {
    const hs = two(sq(v0Pick) / (2 * G))
    const v0 = Math.sqrt(2 * G * hs)
    const shown: ZGiven = { sym: 'z', given: givenOf(hs, 'm'), sign: 1 }
    const full: Env = { z0: 0, z: hs, v0, v: 0, t: v0 / G }
    return {
      full,
      shown: [shown],
      fixed: { z0: 0, v: 0 },
      text: [`${upText(m, null).slice(0, -1)} und soll $${givenLatex(hs, 'm', 3)}$ über ${o.acc} steigen.`, ...massSentence, G_NOTE, 'Wie groß muss die Anfangsgeschwindigkeit $v_0$ sein?'].join(' '),
      kmh: false,
      mass: massChance,
      figure: fallFigure(m, { z0: 0, v0, t1: v0 / G }, [{ at: 0, label: o.name }, { at: hs, label: `${valueText(hs)} m` }], `${m.the} steigt mit ${valueText(v0)} m/s los und erreicht nach ${valueText(v0 / G)} s den Gipfel in ${valueText(hs)} m Höhe.`),
    }
  }
  const v0Given: ZGiven = { sym: 'v0', given: speedGiven(v0Pick, kmh), sign: 1 }
  const v0 = v0Given.given.si
  const hs = sq(v0) / (2 * G)
  const intro = upText(m, `$${givenLatex(v0Given.given.value, v0Given.given.unit, 2)}$`)
  const gipfelMark = { at: hs, label: `Gipfel ${valueText(hs)} m` }
  if (c.id === 'gipfel-t' || c.id === 'gipfel-h') {
    const full: Env = { z0: 0, z: hs, v0, v: 0, t: v0 / G }
    const ask = c.id === 'gipfel-t' ? `Nach welcher Zeit erreicht ${m.the} den höchsten Punkt?` : `Wie hoch steigt ${m.the} über ${o.acc}?`
    return {
      full,
      shown: [v0Given],
      fixed: { z0: 0, v: 0 },
      text: [intro, ...massSentence, G_NOTE, ask].join(' '),
      kmh,
      mass: massChance,
      figure: fallFigure(m, { z0: 0, v0, t1: v0 / G }, [{ at: 0, label: o.name }, gipfelMark], `${m.the} steigt mit ${valueText(v0)} m/s los und erreicht nach ${valueText(v0 / G)} s den Gipfel in ${valueText(hs)} m Höhe.`),
    }
  }
  if (c.id === 'flugzeit') {
    const tf = (2 * v0) / G
    const full: Env = { z0: 0, z: 0, v0, v: -v0, t: tf }
    return {
      full,
      shown: [v0Given],
      fixed: { z0: 0, z: 0 },
      text: [intro, ...massSentence, G_NOTE, `Nach welcher Zeit ist ${m.the} wieder an ${o.dat}?`].join(' '),
      kmh,
      mass: massChance,
      figure: fallFigure(m, { z0: 0, v0, t1: tf }, [{ at: 0, label: o.name }, gipfelMark], `${m.the} steigt mit ${valueText(v0)} m/s los, erreicht nach ${valueText(v0 / G)} s den Gipfel und ist nach ${valueText(tf)} s wieder an ${o.dat}.`),
    }
  }
  // Geschwindigkeit in einer Höhe unter dem Gipfel, hinauf oder zurück
  const zh = two(hs * rng.pick([0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8]))
  if (!(zh >= 0.2) || zh >= 0.92 * hs) return null
  const vAbs = Math.sqrt(sq(v0) - 2 * G * zh)
  const back = c.id === 'v-zurueck'
  const v = back ? -vAbs : vAbs
  const t = (v0 - v) / G
  const full: Env = { z0: 0, z: zh, v0, v, t }
  const zTex = givenLatex(zh, 'm', 3)
  return {
    full,
    shown: [v0Given, { sym: 'z', given: givenOf(zh, 'm'), sign: 1 }],
    fixed: { z0: 0 },
    text: [intro, ...massSentence, G_NOTE, `Welche Geschwindigkeit $v$ hat ${m.the} ${back ? 'auf dem Rückweg' : 'auf dem Weg nach oben'} $${zTex}$ über ${o.dat}, auf einer nach oben zeigenden Achse?`].join(' '),
    kmh,
    mass: massChance,
    figure: fallFigure(m, { z0: 0, v0, t1: t }, [{ at: 0, label: o.name }, { at: zh, label: `${valueText(zh)} m` }, gipfelMark], `${m.the} steigt mit ${valueText(v0)} m/s los und ist nach ${valueText(t)} s ${back ? 'auf dem Rückweg' : 'auf dem Weg nach oben'} in ${valueText(zh)} m Höhe, mit ${valueText(vAbs)} m/s ${back ? 'nach unten' : 'nach oben'}.`),
  }
}

// Angabe in einer Zeile „Achse und Werte“: Zeichen = Wert, mit Vorzeichen (nach oben mit +)
function signedLatex(x: ZGiven | { readonly sym: ZSym; readonly value: number }, flip = false): string {
  if ('given' in x) {
    const s = (flip ? -x.sign : x.sign) < 0 ? '-' : '+'
    return T`${Z_TEX[x.sym]} = ${x.sym === 'z0' || x.sym === 'z' ? '' : s}${givenLatex(x.given.value, x.given.unit, 2)}`
  }
  return T`${Z_TEX[x.sym]} = ${x.value === 0 ? '0' : qtyLatex(x.value, Z_UNIT[x.sym])}`
}

type AxisItem = { readonly right: string; readonly wrong?: readonly { readonly rule: string; readonly text: string }[] }

// Schritt „Achse und Werte“: eine Zeile mit allen Werten; jede falsche Antwort ändert genau einen davon
function axisStep(rng: Rng, question: string, items: readonly AxisItem[], focus: string | undefined, card: string, explanation: string): GuidedStep {
  const join = (texts: readonly string[]) => (texts.length > 1 ? `${texts.slice(0, -1).map((x) => `$${x}$`).join(', ')} und $${texts.at(-1)}$` : `$${texts[0]}$`)
  const rights = items.map((i) => i.right)
  const right = join(rights)
  const wrong = items.flatMap((item, k) => (item.wrong ?? []).map((w) => ({ rule: w.rule, content: join(rights.map((r, j) => (j === k ? w.text : r))) })))
  return {
    id: 'achse',
    title: 'Achse und Werte',
    question,
    choices: textChoices(rng, right, wrong, focus),
    hint: T`Nach oben ist positiv, nach unten negativ. Die Fallbeschleunigung zeigt immer nach unten, beim Steigen wie beim Fallen.`,
    explanation: { detailed: `${explanation} Also ${right}.`, short: right },
    established: rights,
    cards: [FALL_CARDS.wurf, card],
  }
}

const A_RIGHT = T`a = -${G_TEX}`
const A_PLUS = { rule: 'phys-fall-plus-g', text: T`a = +${G_TEX}` }

// Schritt „Höchster Punkt“: v = 0, die Beschleunigung bleibt −g
function topStep(rng: Rng, m: Faller, focus: string | undefined, zeroAt: string | null): GuidedStep {
  const right = T`$v = 0$; die Beschleunigung bleibt $a = -${G_TEX}$.`
  return {
    id: 'gipfel',
    title: 'Höchster Punkt',
    question: zeroAt ? T`Die Achse $z$ zeigt nach oben, $z = 0$ liegt ${zeroAt}. Was gilt im höchsten Punkt?` : 'Was gilt im höchsten Punkt?',
    choices: textChoices(
      rng,
      right,
      [
        { rule: 'phys-fall-gipfel-a-null', content: T`$a = 0$; ${m.the} hält dort ja kurz an.` },
        { rule: 'phys-fall-gipfel-a-null', content: T`$v = 0$ und $a = 0$; dort wirkt nichts mehr.` },
        { rule: 'phys-fall-plus-g', content: T`$v = 0$; ab dort ist $a = +${G_TEX}$, weil ${m.pron} nun fällt.` },
      ],
      focus,
    ),
    hint: 'Im höchsten Punkt kehrt der Körper um. Welche Größe ist dort für einen Augenblick $0$, welche ändert sich gar nicht?',
    explanation: {
      detailed: T`Im höchsten Punkt kehrt ${m.the} um: Für einen Augenblick ist $v = 0$. Die Beschleunigung ist auf dem ganzen Weg dieselbe, $a = -g$; wäre sie im Gipfel $0$, bliebe ${m.the} dort oben stehen.`,
      short: right,
    },
    established: [T`v = 0`, A_RIGHT],
    cards: [FALL_CARDS.wurf],
  }
}

// Schritt „Formel wählen“ mit der Achse nach oben
function zFormulaStep(rng: Rng, c: DeepCase, known: readonly ZSym[], focus: string | undefined): GuidedStep {
  const others = (['t', 'z', 'v'] as const).filter((x) => x !== c.missing).map((x) => ({ rule: 'phys-bew-formel-unbekannte', content: `$${BASE_Z[x]}$` }))
  const wrong = [...others, { rule: 'phys-fall-plus-g', content: `$${BASE_PLUS[c.missing]}$` }, ...(c.missing === 'v' ? [{ rule: 'phys-bew-formel-gleichfoermig', content: T`$z = z_0 + v_0\,t$` }] : [])]
  const list = known.map((x) => `$${Z_TEX[x]}$`).join(', ')
  return {
    id: 'formel',
    title: 'Formel wählen',
    question: `Bekannt sind ${list} und $g$, gesucht ist $${Z_TEX[c.want]}$. Welche Formel passt?`,
    choices: textChoices(rng, `$${BASE_Z[c.missing]}$`, wrong, focus),
    hint: T`Mit der Achse nach oben ist $a = -g$. Welche Größe kennst du nicht und brauchst du auch nicht? Nimm die Formel, in der sie nicht vorkommt.`,
    explanation: {
      detailed: T`Mit $a = -g$ werden die Grundformeln zu $v = v_0 - g\,t$, $z = z_0 + v_0\,t - \frac{1}{2}\,g\,t^2$ und $v^2 = v_0^2 - 2\,g\,(z - z_0)$. Gesucht ist $${Z_TEX[c.want]}$, und $${Z_TEX[c.missing]}$ braucht man nicht: In $${BASE_Z[c.missing]}$ kommt es nicht vor.`,
      short: `$${BASE_Z[c.missing]}$`,
    },
    established: BASE_Z[c.missing],
    cards: [FALL_CARDS.wurf],
  }
}

function zRearrangeStep(rng: Rng, c: DeepCase, full: Env, focus: string | undefined): GuidedStep {
  const right = c.right.f(full, G)
  const alts = c.alts.filter((a) => !alike(a.f(full, G), right) || !Number.isFinite(a.f(full, G)))
  return {
    id: 'umstellen',
    title: 'Allgemein umstellen',
    question: T`${c.prep ? `${c.prep} ` : ''}Stelle $${BASE_Z[c.missing]}$ nach $${Z_TEX[c.want]}$ um.`,
    choices: textChoices(rng, `$${c.right.tex}$`, alts.map((a) => ({ rule: a.rule, content: `$${a.tex}$` })), focus),
    hint: T`Erst allgemein umstellen, Zahlen zuletzt. Nach einer Wurzel bleibt das Vorzeichen offen: Es richtet sich danach, ob der Körper nach oben oder nach unten fliegt.`,
    explanation: {
      detailed: T`Aus $${BASE_Z[c.missing]}$ folgt $${c.right.tex}$. Probe mit den Einheiten: Rechts kommt $\mathrm{${Z_UNIT[c.want]}}$ heraus.${c.want === 'v' ? T` Das Vorzeichen vor der Wurzel sagt die Richtung: nach oben $+$, nach unten $-$.` : ''}`,
      short: `$${c.right.tex}$`,
    },
    established: c.right.tex,
    cards: [FALL_CARDS.wurf],
  }
}

function deepCheck(c: DeepCase, m: Faller, result: number): string {
  if (c.want === 'v') return result < 0 ? ` Probe: $v$ ist negativ, denn ${m.the} bewegt sich nach unten.` : ` Probe: $v$ ist positiv, denn ${m.the} steigt noch.`
  if (c.want === 't') return ' Probe: Die Zeit ist positiv, und die Einheit ist eine Zeit.'
  if (c.want === 'v0') return ' Probe: $v_0$ ist positiv, der Wurf geht nach oben.'
  return ' Probe: Die Höhe ist positiv, und die Einheit ist eine Länge.'
}

function deepTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Faller, c: DeepCase): PhysCalc | null {
  const st = deepSetup(rng, m, c)
  if (!st) return null
  const { full, shown } = st
  const known = fillEnv({ ...st.fixed, ...Object.fromEntries(shown.map((x) => [x.sym, siOfZ(x)])) })
  const result = c.right.f(known, G)
  if (!near(result, full[c.want])) return null
  const show = (y: number) => T`${Z_TEX[c.want]} = ${qtyLatex(y, Z_UNIT[c.want])}`
  const steps: GuidedStep[] = []
  if (c.first === 'gipfel') steps.push(topStep(rng, m, focus, `an ${m.up!.origin.dat}`))
  else if (c.mode === 'fall') {
    const d = m.drop!
    const items: AxisItem[] = [
      shown[0].sym === 'z0'
        ? { right: signedLatex(shown[0]), wrong: [{ rule: 'phys-fall-abwurfhoehe-vergessen', text: T`z_0 = 0` }] }
        : { right: T`v_0 = 0` },
      ...(shown[0].sym === 'z0' ? [{ right: T`v_0 = 0` }] : [{ right: `${signedLatex(shown[0])}\\ \\text{beim Aufprall}`, wrong: [{ rule: 'phys-fall-vorzeichen', text: `${signedLatex(shown[0], true)}\\ \\text{beim Aufprall}` }] }]),
      { right: A_RIGHT, wrong: [A_PLUS, { rule: 'phys-bew-stand-a-null', text: T`a = 0` }] },
    ]
    steps.push(
      axisStep(
        rng,
        `Die Achse $z$ zeigt nach oben, $z = 0$ liegt ${d.ground.at}. Welche Werte gelten?`,
        items,
        focus,
        FALL_CARDS.fall,
        T`${cap(m.the)} startet aus der Ruhe, $v_0 = 0$${shown[0].sym === 'z0' ? ', in der Höhe $z_0$ über dem Nullpunkt' : ''}. ${shown[0].sym === 'v' ? `Beim Aufprall bewegt ${m.pron} sich nach unten, gegen die Achse: $v < 0$. ` : ''}Die Fallbeschleunigung zeigt nach unten: $a = -g$, auch wenn ${m.the} dabei schneller wird. „Aus der Ruhe“ betrifft die Geschwindigkeit, nicht $a$.`,
      ),
    )
  } else {
    const o = m.up!.origin
    steps.push(
      axisStep(
        rng,
        `Die Achse $z$ zeigt nach oben, $z = 0$ liegt an ${o.dat}. Welche Werte gelten beim Abwurf?`,
        [{ right: T`z_0 = 0` }, { right: signedLatex(shown[0]), wrong: [{ rule: 'phys-fall-vorzeichen', text: signedLatex(shown[0], true) }] }, { right: A_RIGHT, wrong: [A_PLUS] }],
        focus,
        FALL_CARDS.wurf,
        T`${cap(m.the)} startet an ${o.dat}, also $z_0 = 0$, und fliegt nach oben, in Richtung der Achse: $v_0 > 0$. Die Fallbeschleunigung zeigt nach unten: $a = -g$.`,
      ),
    )
  }
  const knownSyms = (['z0', 'z', 'v0', 'v'] as const).filter((x) => x !== c.want && (st.fixed[x] !== undefined || shown.some((s) => s.sym === x)))
  steps.push(zFormulaStep(rng, c, knownSyms, focus))
  const rearranged = zRearrangeStep(rng, c, full, focus)
  steps.push(rearranged)
  // falsche Zahlen: Formeln, die zur Wahl standen, a = +g, km/h nicht oder falsch umgerechnet
  const shownAlts = c.alts.filter((a) => rearranged.choices.some((x) => x.content === `$${a.tex}$`))
  const raw = fillEnv({ ...st.fixed, ...Object.fromEntries(shown.map((x) => [x.sym, x.sign * x.given.value])) })
  const wrong: Wrong[] = [
    ...shownAlts.map((a) => ({ rule: a.rule, value: a.f(known, G) })),
    { rule: 'phys-fall-plus-g', value: c.right.f(known, -G) },
    ...(shown.some((x) => x.given.convert !== '') ? [{ rule: 'phys-bew-nicht-umgerechnet', value: c.right.f(raw, G) }] : []),
    ...shown.flatMap((x) => x.given.slips.map((s) => ({ rule: s.rule, value: c.right.f(fillEnv({ ...known, [x.sym]: x.sign * s.si }), G) }))),
  ]
  const { choices, kept } = valueChoices(rng, result, wrong, show, focus, { scale: Math.abs(result) })
  if (choices.length < 3) return null
  const conv = shown.filter((x) => x.given.convert !== '').map((x) => x.given.convert)
  const values = [
    ...knownSyms.map((x) => {
      const s = shown.find((y) => y.sym === x)
      return `$${Z_TEX[x]} = ${s ? (s.given.convert === '' && s.sign > 0 ? givenLatex(s.given.value, s.given.unit, 2) : qtyLatex(siOfZ(s), Z_UNIT[x])) : known[x] === 0 ? '0' : qtyLatex(known[x], Z_UNIT[x])}$`
    }),
    `$g = ${G_TEX}$`,
  ]
  const list = `${values.slice(0, -1).join(', ')} und ${values.at(-1)}`
  steps.push({
    id: 'einsetzen',
    title: 'Einsetzen und prüfen',
    question: `${conv.length > 0 ? 'Rechne in SI-Einheiten um und setze ein.' : 'Setze ein.'} Wie groß ist ${Z_NOUN[c.want]}?`,
    choices,
    hint: T`Setze mit Vorzeichen ein: nach oben positiv, nach unten negativ${conv.length > 0 ? T`, Geschwindigkeiten in $\mathrm{m/s}$ ($1\,\mathrm{m/s} = 3{,}6\,\mathrm{km/h}$)` : ''}. Prüfe am Ende Vorzeichen und Einheit.`,
    explanation: {
      detailed: `${conv.length > 0 ? `In SI-Einheiten: ${conv.join(', ')}. ` : ''}Mit ${list} in $${c.right.tex}$: $${show(result)}$.${deepCheck(c, m, result)}`,
      short: `$${show(result)}$`,
    },
    established: show(result),
    cards: [c.mode === 'fall' ? FALL_CARDS.fall : FALL_CARDS.wurf],
    numeric: numericOf(result, kept, Z_UNIT[c.want], FREE_UNITS[Z_UNIT[c.want]]),
  })
  if (steps.some((s) => s.choices.length < 3)) return null
  if (focus && FALL_LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  const cards = c.mode === 'fall' ? [FALL_CARDS.fall, FALL_CARDS.wurf] : [FALL_CARDS.wurf]
  return {
    task: {
      ref,
      instruction: c.mode === 'fall' ? 'Freier Fall mit Achse' : 'Senkrechter Wurf',
      note: st.text,
      steps,
      cards,
      answerLabel: Z_TEX[c.want],
      resultLatex: show(result),
      resultMotion: st.figure,
    },
    form: `fall:2:${c.id}${st.kmh ? ':kmh' : ''}${st.mass ? ':m' : ''}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau: Wurf von einer Höhe, quadratische Gleichung

export type HighKind = 'zeit' | 'aufprall' | 'gipfel' | 'marke'
export type Dir = 'auf' | 'ab'

// kleinste positive Lösung (bzw. die gewählte von zwei positiven) einer quadratischen Gleichung, sonst NaN
function positiveRoot(a: number, b: number, c: number, which: 'erste' | 'zweite' = 'erste'): number {
  const r = quadRoots(a, b, c)
  if (!r) return Number.NaN
  const pos = [r[1], r[0]].filter((x) => x > 1e-9)
  if (pos.length === 0) return Number.NaN
  return which === 'erste' ? pos[0] : pos.at(-1)!
}

// Schritt „Ansatz“: Ortsfunktion mit den Zahlen der Aufgabe gleich der gesuchten Höhe
function ansatzStep(rng: Rng, o: { readonly lhs: number; readonly z0: number; readonly v0: number; readonly v0Raw?: number; readonly event: string; readonly focus: string | undefined; readonly z0Rule?: true; readonly linear?: true }): GuidedStep {
  const eq = (z0: number, v0: number, a2: number) =>
    `$${o.lhs === 0 ? '0' : coefLatex(o.lhs)} = ${termsLatex([
      { coef: z0, power: 0 },
      { coef: v0, power: 1 },
      { coef: a2, power: 2 },
    ])}$`
  const right = eq(o.z0, o.v0, -G / 2)
  const wrong = [
    { rule: 'phys-fall-plus-g', content: eq(o.z0, o.v0, G / 2) },
    { rule: 'phys-bew-halb-vergessen', content: eq(o.z0, o.v0, -G) },
    { rule: 'phys-fall-vorzeichen', content: eq(o.z0, -o.v0, -G / 2) },
    ...(o.z0Rule && o.z0 !== 0 ? [{ rule: 'phys-fall-abwurfhoehe-vergessen', content: eq(0, o.v0, -G / 2) }] : []),
    ...(o.linear ? [{ rule: 'phys-bew-formel-gleichfoermig', content: `$${coefLatex(o.lhs)} = ${termsLatex([{ coef: o.v0, power: 1 }])}$` }] : []),
    ...(o.v0Raw !== undefined ? [{ rule: 'phys-bew-nicht-umgerechnet', content: eq(o.z0, o.v0Raw, -G / 2) }] : []),
  ]
  return {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Setze in $z = z_0 + v_0\,t - \frac{1}{2}\,g\,t^2$ ein (Zahlen in SI-Einheiten, $t$ in Sekunden). Welche Gleichung gilt für ${o.event}?`,
    choices: textChoices(rng, right, wrong, o.focus),
    hint: T`Setze $z_0$, $v_0$ mit Vorzeichen und $\frac{1}{2}\,g = 4{,}905\,\mathrm{m/s^2}$ ein; links steht die Höhe, um die es geht.`,
    explanation: {
      detailed: T`Mit $z_0 = ${coefLatex(o.z0)}\,\mathrm{m}$, $v_0 = ${o.v0 < 0 ? '-' : ''}${coefLatex(o.v0)}\,\mathrm{m/s}$ und $\frac{1}{2}\,g = 4{,}905\,\mathrm{m/s^2}$ wird aus der Ortsfunktion für ${o.event} die Gleichung ${right}. Das ist eine quadratische Gleichung in $t$.`,
      short: right,
    },
    established: right.slice(1, -1),
    cards: [FALL_CARDS.quadratisch],
  }
}

function highTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Faller, kind: HighKind, dir: Dir): PhysCalc | null {
  const hi = m.high!
  if (dir === 'ab' && !hi.down) return null
  if (kind === 'gipfel' && dir === 'ab') return null
  const h = rng.pick(hi.heights)
  const kmh = m.up?.kmh === true
  const vGiven = speedGiven(rng.pick(hi.speeds), kmh)
  const sign = dir === 'auf' ? 1 : -1
  const v0 = sign * vGiven.si
  const v0Raw = sign * vGiven.value
  const ground = hi.ground
  const vTex = givenLatex(vGiven.value, vGiven.unit, 2)
  const hTex = givenLatex(h, 'm', 2)
  const target = kind === 'marke' ? two(h * rng.pick([0.25, 0.3, 0.4, 0.5, 0.6, 0.7])) : 0
  if (kind === 'marke' && !(target > 0 && target < h)) return null
  const asks: Readonly<Record<HighKind, string>> = {
    zeit: `Nach welcher Zeit trifft ${m.the} auf ${ground.acc}?`,
    aufprall: `Mit welcher Geschwindigkeit $v_A$ trifft ${m.the} auf ${ground.acc}, auf einer nach oben zeigenden Achse?`,
    gipfel: `Wie hoch über ${ground.dat} kommt ${m.the} höchstens?`,
    marke: `Nach welcher Zeit ist ${m.the} nur noch $${givenLatex(target, 'm', 3)}$ über ${ground.dat}?`,
  }
  const note = [`${m.who} wird ${hi.place} mit $${vTex}$ senkrecht nach ${dir === 'auf' ? 'oben' : 'unten'} ${hi.verb}.`, `Die Abwurfstelle liegt $${hTex}$ über ${ground.dat}.`, G_NOTE, asks[kind]].join(' ')
  const card = FALL_CARDS.quadratisch
  const steps: GuidedStep[] = []
  const v0Item: ZGiven = { sym: 'v0', given: vGiven, sign: sign as 1 | -1 }
  steps.push(
    axisStep(
      rng,
      `Die Achse $z$ zeigt nach oben, $z = 0$ liegt ${ground.at}. Welche Werte gelten beim Abwurf?`,
      [
        { right: T`z_0 = ${hTex}`, wrong: [{ rule: 'phys-fall-abwurfhoehe-vergessen', text: T`z_0 = 0` }] },
        { right: signedLatex(v0Item), wrong: [{ rule: 'phys-fall-vorzeichen', text: signedLatex(v0Item, true) }] },
        { right: A_RIGHT, wrong: [A_PLUS] },
      ],
      focus,
      card,
      T`Der Nullpunkt liegt ${ground.at}, die Abwurfstelle also bei $z_0 = ${hTex}$. ${cap(m.the)} fliegt zuerst nach ${dir === 'auf' ? 'oben, in Richtung der Achse: $v_0 > 0$' : 'unten, gegen die Achse: $v_0 < 0$'}. Die Fallbeschleunigung zeigt nach unten: $a = -g$.`,
    ),
  )
  const hs = (v0 * v0) / (2 * G)
  const marks: { at: number; label: string }[] = [
    { at: 0, label: ground.name },
    { at: h, label: `Abwurf ${valueText(h)} m` },
  ]
  if (kind === 'gipfel') {
    const top = h + hs
    steps.push(topStep(rng, m, focus, null))
    const hsShow = (y: number) => T`z - z_0 = ${qtyLatex(y, 'm')}`
    const conv = vGiven.convert !== ''
    const hsWrong: (Wrong & { readonly full: number })[] = [
      { rule: 'phys-bew-halb-vergessen', value: (v0 * v0) / G, full: h + (v0 * v0) / G },
      { rule: 'phys-bew-quadrat-vergessen', value: Math.abs(v0) / (2 * G), full: h + Math.abs(v0) / (2 * G) },
      { rule: 'phys-fall-plus-g', value: -hs, full: h - hs },
      ...(conv ? [{ rule: 'phys-bew-nicht-umgerechnet', value: (v0Raw * v0Raw) / (2 * G), full: h + (v0Raw * v0Raw) / (2 * G) }] : []),
      ...vGiven.slips.map((s) => ({ rule: s.rule, value: (s.si * s.si) / (2 * G), full: h + (s.si * s.si) / (2 * G) })),
    ]
    const first = valueChoices(rng, hs, hsWrong, hsShow, focus)
    if (first.choices.length < 3) return null
    steps.push({
      id: 'steighoehe',
      title: 'Höhe über der Abwurfstelle',
      question: `${conv ? 'Rechne in SI-Einheiten um. ' : ''}Wie hoch steigt ${m.the} über die Abwurfstelle?`,
      choices: first.choices,
      hint: T`Aus $v^2 = v_0^2 - 2\,g\,(z - z_0)$ mit $v = 0$ im Gipfel.`,
      explanation: {
        detailed: T`${conv ? `In SI-Einheiten: ${vGiven.convert}. ` : ''}Mit $v = 0$ wird aus $v^2 = v_0^2 - 2\,g\,(z - z_0)$ die Steighöhe $z - z_0 = \frac{v_0^2}{2\,g} = ${qtyLatex(hs, 'm')}$.`,
        short: `$${hsShow(hs)}$`,
      },
      established: hsShow(hs),
      cards: [FALL_CARDS.wurf],
    })
    const topShow = (y: number) => T`z_\text{max} = ${qtyLatex(y, 'm')}`
    const topWrong: Wrong[] = [{ rule: 'phys-fall-abwurfhoehe-vergessen', value: hs }, ...(first.kept as (Wrong & { full: number })[]).map((k) => ({ rule: k.rule, value: k.full }))]
    const second = valueChoices(rng, top, topWrong, topShow, focus)
    if (second.choices.length < 3) return null
    steps.push({
      id: 'hoechste-hoehe',
      title: 'Höhe über dem Boden',
      question: `Wie hoch über ${ground.dat} kommt ${m.the} höchstens?`,
      choices: second.choices,
      hint: 'Die Steighöhe zählt ab der Abwurfstelle, nicht ab dem Nullpunkt der Achse.',
      explanation: {
        detailed: T`Die Abwurfstelle liegt schon $${hTex}$ hoch: $z_\text{max} = z_0 + \frac{v_0^2}{2\,g} = ${hTex} + ${qtyLatex(hs, 'm')} = ${qtyLatex(top, 'm')}$.`,
        short: `$${topShow(top)}$`,
      },
      established: topShow(top),
      cards: [card],
      numeric: numericOf(top, second.kept, 'm', FREE_UNITS.m),
    })
    if (steps.some((s) => s.choices.length < 3)) return null
    if (focus && FALL_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
    const ts = v0 / G
    return {
      task: {
        ref,
        instruction: 'Wurf von einer Höhe',
        note,
        steps,
        cards: [card, FALL_CARDS.wurf],
        answerLabel: T`z_\text{max}`,
        resultLatex: topShow(top),
        resultNote: `Erst $${hsShow(hs)}$ über der Abwurfstelle, dann $${topShow(top)}$.`,
        resultMotion: fallFigure(m, { z0: h, v0, t1: ts }, [...marks, { at: top, label: `Gipfel ${valueText(top)} m` }], `${m.the} wird in ${valueText(h)} m Höhe mit ${valueText(v0)} m/s nach oben geworfen und erreicht nach ${valueText(ts)} s den höchsten Punkt in ${valueText(top)} m Höhe.`, { ground: 0, platform: h }),
      },
      form: `fall:3:gipfel:auf${kmh ? ':kmh' : ''}`,
      substance: m.id,
    }
  }
  // Ansatz, Lösungen, sinnvolle Lösung
  const event = kind === 'marke' ? `die Höhe $z = ${givenLatex(target, 'm', 3)}$` : `den Aufprall ($z = 0$)`
  steps.push(ansatzStep(rng, { lhs: target, z0: h, v0, ...(vGiven.convert !== '' ? { v0Raw } : {}), event, focus, z0Rule: true }))
  const a = -G / 2
  const cc = h - target
  const solved = rootsStep(rng, { a, b: v0, c: cc, v: 't', focus, card })
  if (!solved) return null
  steps.push(solved.step)
  const [r1, r2] = solved.roots
  if (!(r1 > 0 && r2 < 0)) return null
  const tSym = kind === 'marke' ? 't' : 't_A'
  const tShow = (y: number) => T`${tSym} = ${qtyLatex(y, 's')}`
  const carried = [
    { rule: 'phys-quad-negative-zeit', value: r2 },
    { rule: 'phys-quad-nenner', value: 2 * r1 },
    { rule: 'phys-quad-minus-b', value: -r2 },
    { rule: 'phys-fall-abwurfhoehe-vergessen', value: positiveRoot(a, v0, -target) },
    { rule: 'phys-fall-plus-g', value: positiveRoot(-a, v0, cc) },
    { rule: 'phys-fall-vorzeichen', value: positiveRoot(a, -v0, cc) },
    { rule: 'phys-bew-halb-vergessen', value: positiveRoot(-G, v0, cc) },
  ]
  const pickChoices = valueChoices(rng, r1, carried, tShow, focus, { scale: r1 })
  if (pickChoices.choices.length < 3) return null
  const lastIsTime = kind !== 'aufprall'
  steps.push({
    id: 'auswahl',
    title: 'Sinnvolle Lösung',
    question: `Welche Lösung ist die gesuchte Zeit?`,
    choices: pickChoices.choices,
    hint: 'Die Uhr startet beim Abwurf. Eine Zeit davor gehört nicht zu diesem Wurf.',
    explanation: {
      detailed: T`Die Zeit läuft ab dem Abwurf, also zählt nur eine Lösung mit $t > 0$: $${tShow(r1)}$. Die negative Lösung $t_2 \approx ${qtyLatex(r2, 's')}$ läge vor dem Abwurf; dort war ${m.the} noch gar nicht auf dieser Bahn.`,
      short: `$${tShow(r1)}$`,
    },
    established: tShow(r1),
    cards: [card],
    ...(lastIsTime ? { numeric: numericOf(r1, pickChoices.kept, 's', FREE_UNITS.s) } : {}),
  })
  let resultLatex = tShow(r1)
  let answerLabel = tSym
  let resultNote: string | undefined
  if (kind === 'aufprall') {
    const vA = v0 - G * r1
    const vShow = (y: number) => T`v_A = ${qtyLatex(y, 'm/s')}`
    const vWrong: Wrong[] = [
      { rule: 'phys-fall-vorzeichen', value: -vA },
      { rule: 'phys-fall-plus-g', value: v0 + G * r1 },
      { rule: 'phys-bew-ohne-v0', value: -G * r1 },
      ...(pickChoices.kept.filter((k) => !k.sameValue).map((k) => ({ rule: k.rule, value: v0 - G * k.value }))),
    ]
    const impact = valueChoices(rng, vA, vWrong, vShow, focus)
    if (impact.choices.length < 3) return null
    steps.push({
      id: 'aufprall',
      title: 'Aufprallgeschwindigkeit',
      question: T`Setze $t_A$ in $v = v_0 - g\,t$ ein. Mit welcher Geschwindigkeit trifft ${m.the} auf?`,
      choices: impact.choices,
      hint: T`Rechne mit dem ungerundeten $t_A$ weiter und achte auf das Vorzeichen von $v_0$.`,
      explanation: {
        detailed: T`$v_A = v_0 - g\,t_A = ${qtyLatex(v0, 'm/s')} - ${G_TEX} \cdot ${qtyLatex(r1, 's')} = ${qtyLatex(vA, 'm/s')}$. Probe ohne Zeit: $v_A = -\sqrt{v_0^2 + 2\,g\,z_0} = ${qtyLatex(-Math.sqrt(v0 * v0 + 2 * G * h), 'm/s')}$; das Minus heißt nach unten.`,
        short: `$${vShow(vA)}$`,
      },
      established: vShow(vA),
      cards: [card],
      numeric: numericOf(vA, impact.kept, 'm/s', FREE_UNITS['m/s']),
    })
    resultLatex = vShow(vA)
    answerLabel = 'v_A'
    resultNote = `Erst $${tShow(r1)}$, dann $${vShow(vA)}$.`
  }
  if (steps.some((s) => s.choices.length < 3)) return null
  if (focus && FALL_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  const figMarks = [...marks, ...(dir === 'auf' ? [{ at: h + hs, label: `Gipfel ${valueText(h + hs)} m` }] : []), ...(kind === 'marke' ? [{ at: target, label: `${valueText(target)} m` }] : [])]
  return {
    task: {
      ref,
      instruction: 'Wurf von einer Höhe',
      note,
      steps,
      cards: [card, FALL_CARDS.wurf],
      answerLabel,
      resultLatex,
      ...(resultNote ? { resultNote } : {}),
      resultMotion: fallFigure(
        m,
        { z0: h, v0, t1: r1 },
        figMarks,
        `${m.the} wird in ${valueText(h)} m Höhe mit ${valueText(Math.abs(v0))} m/s nach ${dir === 'auf' ? 'oben' : 'unten'} geworfen und ist nach ${valueText(r1)} s ${kind === 'marke' ? `in ${valueText(target)} m Höhe` : 'unten'}.`,
        { ground: 0, platform: h },
      ),
    },
    form: `fall:3:${kind}:${dir}${kmh ? ':kmh' : ''}`,
    substance: m.id,
  }
}

// Wurf nach oben: zwei positive Lösungen für eine Höhe unter dem Gipfel (hinauf und zurück)
export type Pass = 'hinauf' | 'zurueck'

function twoTimesTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Faller, pass: Pass): PhysCalc | null {
  const u = m.up!
  const kmh = u.kmh === true
  const vGiven = speedGiven(rng.pick(u.speeds), kmh)
  const v0 = vGiven.si
  const hs = (v0 * v0) / (2 * G)
  const zh = two(hs * rng.pick([0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8]))
  if (!(zh >= 0.2) || zh >= 0.92 * hs) return null
  const o = u.origin
  const zTex = givenLatex(zh, 'm', 3)
  const note = [upText(m, `$${givenLatex(vGiven.value, vGiven.unit, 2)}$`), G_NOTE, `Nach welcher Zeit ist ${m.the} ${pass === 'hinauf' ? 'zum ersten Mal' : 'auf dem Rückweg'} $${zTex}$ über ${o.dat}?`].join(' ')
  const card = FALL_CARDS.quadratisch
  const steps: GuidedStep[] = []
  const v0Item: ZGiven = { sym: 'v0', given: vGiven, sign: 1 }
  steps.push(
    axisStep(
      rng,
      `Die Achse $z$ zeigt nach oben, $z = 0$ liegt an ${o.dat}. Welche Werte gelten beim Abwurf?`,
      [{ right: T`z_0 = 0` }, { right: signedLatex(v0Item), wrong: [{ rule: 'phys-fall-vorzeichen', text: signedLatex(v0Item, true) }] }, { right: A_RIGHT, wrong: [A_PLUS] }],
      focus,
      FALL_CARDS.wurf,
      T`${cap(m.the)} startet an ${o.dat}, also $z_0 = 0$, und fliegt nach oben, in Richtung der Achse: $v_0 > 0$. Die Fallbeschleunigung zeigt nach unten: $a = -g$.`,
    ),
  )
  steps.push(ansatzStep(rng, { lhs: zh, z0: 0, v0, ...(vGiven.convert !== '' ? { v0Raw: vGiven.value } : {}), event: `die Höhe $z = ${zTex}$`, focus, linear: true }))
  const a = -G / 2
  const solved = rootsStep(rng, { a, b: v0, c: -zh, v: 't', focus, card })
  if (!solved) return null
  steps.push(solved.step)
  const [r1, r2] = solved.roots
  if (!(r2 > 0)) return null
  const right = pass === 'hinauf' ? r2 : r1
  const other = pass === 'hinauf' ? r1 : r2
  const tShow = (y: number) => T`t = ${qtyLatex(y, 's')}`
  const carried = [
    { rule: 'phys-quad-andere-loesung', value: other },
    { rule: 'phys-quad-nenner', value: 2 * right },
    { rule: 'phys-quad-minus-b', value: -other },
    { rule: 'phys-bew-formel-gleichfoermig', value: zh / v0 },
    { rule: 'phys-bew-halb-vergessen', value: positiveRoot(-G, v0, -zh, pass === 'hinauf' ? 'erste' : 'zweite') },
  ]
  const pick = valueChoices(rng, right, carried, tShow, focus, { scale: right })
  if (pick.choices.length < 3) return null
  steps.push({
    id: 'auswahl',
    title: 'Sinnvolle Lösung',
    question: `Welche Lösung ist die gesuchte Zeit?`,
    choices: pick.choices,
    hint: `Beide Lösungen sind positiv: ${cap(m.the)} kommt zweimal durch diese Höhe. Welches Mal ist gefragt?`,
    explanation: {
      detailed: T`${cap(m.the)} ist zweimal $${zTex}$ hoch: nach $t_2 \approx ${qtyLatex(r2, 's')}$ auf dem Weg nach oben und nach $t_1 \approx ${qtyLatex(r1, 's')}$ auf dem Rückweg (der Gipfel liegt dazwischen, bei $${qtyLatex(v0 / G, 's')}$). Gefragt ist ${pass === 'hinauf' ? 'das erste Mal' : 'der Rückweg'}: $${tShow(right)}$.`,
      short: `$${tShow(right)}$`,
    },
    established: tShow(right),
    cards: [card],
    numeric: numericOf(right, pick.kept, 's', FREE_UNITS.s),
  })
  if (steps.some((s) => s.choices.length < 3)) return null
  if (focus && FALL_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Senkrechter Wurf: zwei Lösungen',
      note,
      steps,
      cards: [card, FALL_CARDS.wurf],
      answerLabel: 't',
      resultLatex: tShow(right),
      resultMotion: fallFigure(
        m,
        { z0: 0, v0, t1: right },
        [
          { at: 0, label: o.name },
          { at: zh, label: `${valueText(zh)} m` },
          { at: hs, label: `Gipfel ${valueText(hs)} m` },
        ],
        `${m.the} steigt mit ${valueText(v0)} m/s los und ist nach ${valueText(right)} s ${pass === 'hinauf' ? 'auf dem Weg nach oben' : 'auf dem Rückweg'} in ${valueText(zh)} m Höhe.`,
      ),
    },
    form: `fall:3:zwei:${pass}${kmh ? ':kmh' : ''}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Rechenart „fall“

// Fehler je Stufe (gezielt üben: kommt der Fehler in der Stufe nicht vor, zählt er dort nicht)
export const FALL_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-bew-wurzel-vergessen', 'phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen', 'phys-bew-kehrwert', 'phys-bew-mal-statt-geteilt', 'phys-bew-formel-verwechselt', 'phys-fall-steig-flug'],
  2: [
    'phys-fall-plus-g',
    'phys-fall-gipfel-a-null',
    'phys-fall-vorzeichen',
    'phys-fall-abwurfhoehe-vergessen',
    'phys-fall-steig-flug',
    'phys-bew-stand-a-null',
    'phys-bew-formel-unbekannte',
    'phys-bew-formel-gleichfoermig',
    'phys-bew-wurzel-vergessen',
    'phys-bew-halb-vergessen',
    'phys-bew-quadrat-vergessen',
    'phys-bew-kehrwert',
    'phys-bew-start-ende-vertauscht',
    'phys-bew-umstellen-vorzeichen',
    'phys-bew-wurzel-einzeln',
    'phys-bew-nicht-umgerechnet',
    'phys-bew-kmh-mal',
  ],
  3: [
    'phys-fall-plus-g',
    'phys-fall-gipfel-a-null',
    'phys-fall-vorzeichen',
    'phys-fall-abwurfhoehe-vergessen',
    'phys-quad-negative-zeit',
    'phys-quad-nenner',
    'phys-quad-minus-b',
    'phys-quad-andere-loesung',
    'phys-bew-halb-vergessen',
    'phys-bew-quadrat-vergessen',
    'phys-bew-ohne-v0',
    'phys-bew-formel-gleichfoermig',
    'phys-bew-nicht-umgerechnet',
    'phys-bew-kmh-mal',
  ],
  4: [],
  5: [],
}

const HIGH_KINDS: readonly HighKind[] = ['zeit', 'aufprall', 'gipfel', 'marke']

// Versuche in zufälliger Reihenfolge (mit Fokus: bis eine Variante den Fehler zeigt), je Variante neue Zahlen
function firstOf(rng: Rng, focus: string | undefined, own: boolean, options: readonly (() => PhysCalc | null)[]): PhysCalc | null {
  const order = own && focus ? rng.shuffle([...options]) : [rng.pick(options)]
  for (const attempt of order) {
    const calc = retry(attempt)
    if (calc) return calc
  }
  return null
}

function fallTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const [moverSub, ...rest] = (sub ?? '').split(':')
  const own = focus !== undefined && FALL_LEVEL_RULES[level].includes(focus)
  if (level === 1) {
    const cases = BASIC.filter((c) => !sub || basicKey(c) === rest[0])
    const options = cases.flatMap((c) => {
      const pool = FALLERS.filter((m) => (c.mode === 'fall' ? m.drop : m.up) && (!moverSub || m.id === moverSub))
      return pool.length > 0 ? [() => basicTask(rng, ref, focus, byId(moverSub) ?? rng.pick(pool), c)] : []
    })
    // erst die Art (fall oder up, etwa gleich oft), dann die Rechnung
    if (!sub && !own) {
      const mode = rng.chance(0.5) ? 'fall' : 'up'
      const c = rng.pick(BASIC.filter((x) => x.mode === mode))
      const pool = FALLERS.filter((m) => (mode === 'fall' ? m.drop : m.up))
      const m = rng.pick(pool)
      return retry(() => basicTask(rng, ref, focus, m, c))
    }
    return firstOf(rng, focus, own, options)
  }
  if (level === 2) {
    const cases = DEEP.filter((c) => !sub || c.id === rest[0])
    const options = cases.flatMap((c) => {
      const pool = FALLERS.filter((m) => (c.mode === 'fall' ? m.drop : m.up) && (!moverSub || m.id === moverSub))
      if (pool.length === 0) return []
      const m = rng.pick(pool)
      return [() => deepTask(rng, ref, focus, m, c)]
    })
    return firstOf(rng, focus, own, options)
  }
  // Klausurniveau: Wurf von einer Höhe (vier Fragen) oder zwei Zeiten beim Wurf nach oben
  const options: (() => PhysCalc | null)[] = []
  const wantKind = rest[0]
  for (const kind of [...HIGH_KINDS, 'zwei'] as const) {
    if (sub && wantKind !== kind) continue
    if (kind === 'zwei') {
      const pool = FALLERS.filter((m) => m.up && (!moverSub || m.id === moverSub))
      if (pool.length === 0) continue
      const passes: readonly Pass[] = sub && rest[1] ? [rest[1] as Pass] : ['hinauf', 'zurueck']
      const m = rng.pick(pool)
      options.push(() => twoTimesTask(rng, ref, focus, m, rng.pick(passes)))
      continue
    }
    const dirs: readonly Dir[] = sub && rest[1] ? [rest[1] as Dir] : kind === 'gipfel' ? ['auf'] : ['auf', 'ab']
    const pool = FALLERS.filter((m) => m.high && (!moverSub || m.id === moverSub))
    if (pool.length === 0) continue
    const dir = rng.pick(dirs)
    const usable = pool.filter((m) => dir === 'auf' || m.high!.down)
    if (usable.length === 0) continue
    const m = rng.pick(usable)
    options.push(() => highTask(rng, ref, focus, m, kind, dir))
  }
  if (options.length === 0) return null
  return firstOf(rng, focus, own, options)
}

export const FALL_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'fall',
    part: PART,
    weights: { 1: 1, 2: 1, 3: 1 },
    errors: [...new Set([...FALL_LEVEL_RULES[1], ...FALL_LEVEL_RULES[2], ...FALL_LEVEL_RULES[3]])],
    free: true,
    generate: (level, rng, ref, focus) => fallTask(level, rng, ref, focus),
    example: (level, rng, sub) => fallTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
