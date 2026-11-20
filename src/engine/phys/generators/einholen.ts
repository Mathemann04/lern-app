import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type MotionBody, type MotionFigure, type MotionPiece, chainPieces, clockText, givenLatex, givenNumber, qtyLatex } from '../motion.ts'
import { FREE_UNITS, type Given, type Wrong, cap, givenOf, low, numericOf, retry, textChoices, valueChoices, valueText } from './gleichfoermig.ts'
import { coefLatex, quadRoots, rootsStep, termsLatex } from './quadratic.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'

// Baustein „Einholen und Treffen“ der Tätigkeit „Bewegungen“ (M10 Schritt 2b-1, docs/PHYSIK.md „Bewegungen geradeaus“:
// „Einholen oder Treffen zweier Körper“). Zwei Rechenarten:
// - „einholen“ (alle Stufen, auch frei):
//   - Grundlagen: zwei gleichförmige Körper starten gleichzeitig, aufeinander zu (Abstand d) oder hintereinander (Vorsprung d);
//     Formel schon aufgelöst wählen (t = d/(v₁ + v₂) bzw. d/(v₁ − v₂)), einsetzen; gefragt Zeit, Strecke eines Körpers, die
//     Geschwindigkeit des anderen aus der Zeit der Begegnung oder der Abstand nach einer Zeit.
//   - Vertiefung: Ortsfunktionen mit einem gemeinsamen Nullpunkt und einer Uhr aufstellen (späterer Start mit t − t₀),
//     gleichsetzen, allgemein nach t auflösen, in passende Einheiten umrechnen und einsetzen; gefragt Zeit, Ort, Strecke des
//     zweiten Körpers oder seine Fahrzeit.
//   - Klausurniveau: ein Körper fährt aus dem Stand an (auch mit Verzögerung t₀ an einer Ampel), der andere gleichförmig:
//     Ortsfunktionen mit Zahlen, gleichsetzen, quadratische Gleichung lösen, sinnvolle Lösung (die andere liegt vor dem Start);
//     gefragt Zeit, Ort, Geschwindigkeit beim Einholen oder der größte Abstand davor (wenn beide gleich schnell sind).
// - „fahrplan“ (nur Klausurniveau, nur geführt): zwei Züge, Schiffe oder Autos mit Abfahrtszeiten; Zeitversatz in Stunden,
//   Ortsfunktionen mit Zahlen, Zeit der Begegnung, Uhrzeit oder Ort.
// Bild „Bewegung abspielen“ mit zwei Körpern auf zwei Spuren, x-t-Diagramm mit dem Treffpunkt als Schnittpunkt.

const T = String.raw
const PART = 'einholen'

export const EINHOLEN_CARDS = {
  treffen: 'phys-treffen',
  orte: 'phys-ortsfunktionen-gleichsetzen',
  anfahren: 'phys-einholen-anfahren',
} as const

// ---------------------------------------------------------------- Körper

type Agent = {
  // „Ein Lkw“ (Satzanfang), „der Lkw“, „den Lkw“, „dem Lkw“, „des Lkw“
  readonly who: string
  readonly the: string
  readonly acc: string
  readonly dat: string
  readonly gen: string
  // Index in den Formeln (x_L, v_L)
  readonly idx: string
  readonly body: MotionBody
  // „fährt“, „läuft“, „geht“
  readonly verb: string
}

const ag = (who: string, the: string, acc: string, dat: string, gen: string, idx: string, body: MotionBody, verb: string): Agent => ({ who, the, acc, dat, gen, idx, body, verb })

const LKW = ag('Ein Lkw', 'der Lkw', 'den Lkw', 'dem Lkw', 'des Lkw', 'L', 'vehicle', 'fährt')
const AUTO = ag('Ein Auto', 'das Auto', 'das Auto', 'dem Auto', 'des Autos', 'A', 'vehicle', 'fährt')
const GUETERZUG = ag('Ein Güterzug', 'der Güterzug', 'den Güterzug', 'dem Güterzug', 'des Güterzugs', 'G', 'vehicle', 'fährt')
const ICE = ag('Ein ICE', 'der ICE', 'den ICE', 'dem ICE', 'des ICE', 'I', 'vehicle', 'fährt')
const RADFAHRERIN = ag('Eine Radfahrerin', 'die Radfahrerin', 'die Radfahrerin', 'der Radfahrerin', 'der Radfahrerin', 'R', 'person', 'fährt')
const RADFAHRER = ag('Ein Radfahrer', 'der Radfahrer', 'den Radfahrer', 'dem Radfahrer', 'des Radfahrers', 'R', 'person', 'fährt')
const WANDERER = ag('Ein Wanderer', 'der Wanderer', 'den Wanderer', 'dem Wanderer', 'des Wanderers', 'W', 'person', 'geht')
const JOGGERIN = ag('Eine Joggerin', 'die Joggerin', 'die Joggerin', 'der Joggerin', 'der Joggerin', 'J', 'person', 'läuft')
const LAEUFER = ag('Ein Läufer', 'der Läufer', 'den Läufer', 'dem Läufer', 'des Läufers', 'L', 'person', 'läuft')
const HUND = ag('Ein Hund', 'der Hund', 'den Hund', 'dem Hund', 'des Hundes', 'H', 'object', 'läuft')
const FRACHTSCHIFF = ag('Ein Frachtschiff', 'das Frachtschiff', 'das Frachtschiff', 'dem Frachtschiff', 'des Frachtschiffs', 'F', 'vehicle', 'fährt')
const MOTORBOOT = ag('Ein Motorboot', 'das Motorboot', 'das Motorboot', 'dem Motorboot', 'des Motorboots', 'B', 'vehicle', 'fährt')
const RUDERBOOT = ag('Ein Ruderboot', 'das Ruderboot', 'das Ruderboot', 'dem Ruderboot', 'des Ruderboots', 'R', 'vehicle', 'fährt')
const BUS = ag('Ein Bus', 'der Bus', 'den Bus', 'dem Bus', 'des Busses', 'B', 'vehicle', 'fährt')
const TRAKTOR = ag('Ein Traktor', 'der Traktor', 'den Traktor', 'dem Traktor', 'des Traktors', 'T', 'vehicle', 'fährt')
const DROHNE = ag('Eine Drohne', 'die Drohne', 'die Drohne', 'der Drohne', 'der Drohne', 'D', 'object', 'fliegt')
const ROBOTER = ag('Ein Lagerroboter', 'der Lagerroboter', 'den Lagerroboter', 'dem Lagerroboter', 'des Lagerroboters', 'R', 'object', 'fährt')
const STAPLER = ag('Ein Gabelstapler', 'der Gabelstapler', 'den Gabelstapler', 'dem Gabelstapler', 'des Gabelstaplers', 'G', 'vehicle', 'fährt')
const SKATERIN = ag('Eine Inlineskaterin', 'die Inlineskaterin', 'die Inlineskaterin', 'der Inlineskaterin', 'der Inlineskaterin', 'I', 'person', 'rollt')
const SKATER = ag('Ein Inlineskater', 'der Inlineskater', 'den Inlineskater', 'dem Inlineskater', 'des Inlineskaters', 'I', 'person', 'rollt')
const RENNRAD = ag('Eine Rennradfahrerin', 'die Rennradfahrerin', 'die Rennradfahrerin', 'der Rennradfahrerin', 'der Rennradfahrerin', 'R', 'person', 'fährt')
const MOPED = ag('Ein Moped', 'das Moped', 'das Moped', 'dem Moped', 'des Mopeds', 'M', 'vehicle', 'fährt')
const MOTORRAD = ag('Ein Motorrad', 'das Motorrad', 'das Motorrad', 'dem Motorrad', 'des Motorrads', 'M', 'vehicle', 'fährt')
const STREIFENWAGEN = ag('Ein Streifenwagen', 'der Streifenwagen', 'den Streifenwagen', 'dem Streifenwagen', 'des Streifenwagens', 'S', 'vehicle', 'fährt')
const GEPARD = ag('Ein Gepard', 'der Gepard', 'den Gepard', 'dem Gepard', 'des Gepards', 'G', 'object', 'läuft')
const HASE = ag('Ein Hase', 'der Hase', 'den Hasen', 'dem Hasen', 'des Hasen', 'H', 'object', 'läuft')
const SBAHN = ag('Eine S-Bahn', 'die S-Bahn', 'die S-Bahn', 'der S-Bahn', 'der S-Bahn', 'S', 'vehicle', 'fährt')

// ---------------------------------------------------------------- Paare gleichförmiger Körper (Grundlagen, Vertiefung, Fahrplan)

type Unit = 'kmh' | 'ms'
const UNITS: Readonly<Record<Unit, { readonly x: string; readonly t: string; readonly v: string; readonly delay: string }>> = {
  kmh: { x: 'km', t: 'h', v: 'km/h', delay: 'min' },
  ms: { x: 'm', t: 's', v: 'm/s', delay: 's' },
}

export type Pair = {
  readonly id: string
  // treffen: a startet bei x = 0, b kommt ihm von x = d entgegen; einholen: a ist der schnellere, b der langsamere
  readonly mode: 'treffen' | 'einholen'
  readonly a: Agent
  readonly b: Agent
  readonly unit: Unit
  // Geschwindigkeiten in km/h bzw. m/s, Abstand bzw. Vorsprung in km bzw. m, späterer Start in min bzw. s
  readonly va: readonly number[]
  readonly vb: readonly number[]
  readonly gaps: readonly number[]
  readonly delays: readonly number[]
  readonly where: string
  // einholen: Stelle, an der beide vorbeikommen (späterer Start), unbestimmt und im Dativ
  readonly mark?: { readonly at: string; readonly def: string; readonly dat: string }
  // ms: in der Vertiefung steht diese Geschwindigkeit in km/h im Text (Umrechnen)
  readonly kmhIn?: 'a' | 'b'
  // Fahrplan (Klausurniveau): Abfahrtsort, Ziel; Abstände in km
  readonly timetable?: { readonly from: string; readonly to: string; readonly gaps: readonly number[] }
}

export const PAIRS: readonly Pair[] = [
  // aufeinander zu
  { id: 'zuege', mode: 'treffen', a: GUETERZUG, b: ICE, unit: 'kmh', va: [60, 72, 80, 90, 100], vb: [140, 160, 180, 200, 220, 240], gaps: [10, 12, 15, 16, 18, 20, 24, 30, 36, 40], delays: [2, 3, 4, 5, 6, 8, 10], where: 'auf zwei parallelen Gleisen', timetable: { from: 'Altdorf', to: 'Neuburg', gaps: [40, 45, 48, 50, 54, 60, 72, 80] } },
  { id: 'rad-wanderer', mode: 'treffen', a: RADFAHRERIN, b: WANDERER, unit: 'kmh', va: [12, 15, 16, 18, 20, 24], vb: [3, 4, 4.5, 5, 6], gaps: [3, 4, 4.5, 5, 6, 7.5, 8, 9], delays: [6, 10, 12, 15, 20, 30], where: 'auf einem geraden Feldweg' },
  { id: 'schiffe', mode: 'treffen', a: FRACHTSCHIFF, b: MOTORBOOT, unit: 'kmh', va: [12, 14, 15, 16, 18], vb: [24, 25, 30, 36, 40], gaps: [6, 7, 8, 9, 10, 12, 15], delays: [5, 6, 10, 12, 15], where: 'auf einem geraden Flussabschnitt', timetable: { from: 'Altheim', to: 'Bergen', gaps: [12, 15, 18, 20, 24, 27, 30] } },
  { id: 'park', mode: 'treffen', a: JOGGERIN, b: LAEUFER, unit: 'ms', va: [2.5, 3, 3.5, 4], vb: [3, 3.5, 4, 4.5, 5], gaps: [180, 200, 240, 300, 360, 400, 450], delays: [10, 15, 20, 30, 40], where: 'auf einem geraden Weg im Park', kmhIn: 'a' },
  { id: 'lager', mode: 'treffen', a: ROBOTER, b: STAPLER, unit: 'ms', va: [1.2, 1.5, 2], vb: [2, 2.5, 3], gaps: [24, 30, 36, 40, 45, 50, 60], delays: [2, 3, 4, 5, 6], where: 'in einem langen Gang einer Lagerhalle', kmhIn: 'b' },
  { id: 'landstrasse', mode: 'treffen', a: TRAKTOR, b: LKW, unit: 'kmh', va: [24, 30, 36, 40], vb: [60, 72, 80, 90], gaps: [2, 2.5, 3, 4, 5, 6], delays: [1, 2, 3, 4], where: 'auf einer geraden Landstraße' },
  { id: 'bus-rad', mode: 'treffen', a: BUS, b: RADFAHRER, unit: 'kmh', va: [30, 36, 40, 45, 50], vb: [15, 18, 20, 24], gaps: [2, 3, 4, 5, 6, 8], delays: [2, 3, 4, 5], where: 'auf einer geraden Straße' },
  { id: 'radweg', mode: 'treffen', a: SKATERIN, b: RADFAHRER, unit: 'ms', va: [4, 4.5, 5, 5.5], vb: [5, 6, 7, 8], gaps: [100, 120, 150, 180, 200, 250], delays: [5, 8, 10, 12, 15], where: 'auf einem geraden Radweg', kmhIn: 'b' },
  // hintereinander
  { id: 'autobahn', mode: 'einholen', a: AUTO, b: LKW, unit: 'kmh', va: [100, 110, 120, 130], vb: [72, 80, 85, 90], gaps: [0.5, 1, 1.5, 2, 2.5, 3, 4], delays: [1, 2, 3, 4, 5], where: 'auf der Autobahn', mark: { at: 'an einer Ausfahrt', def: 'an der Ausfahrt', dat: 'der Ausfahrt' }, timetable: { from: 'Lindenau', to: 'Eichstedt', gaps: [] } },
  { id: 'wanderweg', mode: 'einholen', a: RADFAHRER, b: WANDERER, unit: 'kmh', va: [15, 16, 18, 20, 24], vb: [4, 4.5, 5, 6], gaps: [1, 1.5, 2, 2.5, 3, 4], delays: [10, 12, 15, 20, 30], where: 'auf einem geraden Wanderweg', mark: { at: 'an einer Bank', def: 'an der Bank', dat: 'der Bank' } },
  { id: 'gleise', mode: 'einholen', a: ICE, b: GUETERZUG, unit: 'kmh', va: [200, 220, 240, 250], vb: [80, 90, 100], gaps: [5, 6, 8, 10, 12, 15, 20], delays: [3, 4, 5, 6, 8, 10], where: 'auf einer zweigleisigen Strecke', mark: { at: 'an einem Stellwerk', def: 'am Stellwerk', dat: 'dem Stellwerk' }, timetable: { from: 'Altdorf', to: 'Neuburg', gaps: [] } },
  { id: 'fluss', mode: 'einholen', a: MOTORBOOT, b: FRACHTSCHIFF, unit: 'kmh', va: [30, 36, 40, 45], vb: [12, 15, 18], gaps: [2, 3, 4, 5, 6], delays: [5, 6, 10, 12, 15], where: 'auf einem geraden Flussabschnitt', mark: { at: 'an einer Brücke', def: 'an der Brücke', dat: 'der Brücke' }, timetable: { from: 'Altheim', to: 'Bergen', gaps: [] } },
  { id: 'hund', mode: 'einholen', a: HUND, b: JOGGERIN, unit: 'ms', va: [5, 6, 7, 8], vb: [2.5, 3, 3.5], gaps: [20, 24, 30, 36, 40, 50, 60], delays: [4, 5, 6, 8, 10, 12], where: 'auf einem geraden Weg im Park', mark: { at: 'an einem Baum', def: 'am Baum', dat: 'dem Baum' }, kmhIn: 'b' },
  { id: 'drohne', mode: 'einholen', a: DROHNE, b: LAEUFER, unit: 'ms', va: [8, 10, 12], vb: [4, 4.5, 5], gaps: [20, 30, 40, 50, 60], delays: [3, 4, 5, 6, 8], where: 'auf einer geraden Laufstrecke', mark: { at: 'an einer Fahne', def: 'an der Fahne', dat: 'der Fahne' }, kmhIn: 'b' },
  { id: 'rennrad', mode: 'einholen', a: RENNRAD, b: SKATERIN, unit: 'ms', va: [8, 9, 10], vb: [4, 4.5, 5, 5.5], gaps: [50, 60, 80, 100, 120, 150], delays: [8, 10, 12, 15, 20], where: 'auf einem langen Radweg', mark: { at: 'an einer Laterne', def: 'an der Laterne', dat: 'der Laterne' }, kmhIn: 'a' },
  { id: 'traktor', mode: 'einholen', a: AUTO, b: TRAKTOR, unit: 'kmh', va: [60, 70, 80, 90], vb: [24, 30, 36, 40], gaps: [0.5, 1, 1.5, 2, 3], delays: [1, 2, 3, 4, 5], where: 'auf einer geraden Landstraße', mark: { at: 'an einem Ortsschild', def: 'am Ortsschild', dat: 'dem Ortsschild' } },
]

// ---------------------------------------------------------------- Hilfen

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b), 1)
const fewDecimals = (x: number, d: number) => Math.abs(x * 10 ** d - Math.round(x * 10 ** d)) < 1e-6
// Fehler einer Auswahl, die dort wirklich als Antwort standen (nur sie werden im nächsten Schritt weitergerechnet)
const shownKept = (c: { readonly choices: readonly { readonly errorRuleId?: string }[]; readonly kept: readonly Wrong[] }) => c.kept.filter((k) => c.choices.some((ch) => ch.errorRuleId === k.rule))
// falsche Werte eines Schritts: eigene Fehler zuerst, weitergerechnete nur mit anderen Regeln (eine Regel, ein Wert)
const carry = (direct: readonly Wrong[], carried: readonly Wrong[]): Wrong[] => [...direct, ...carried.filter((c) => !direct.some((d) => d.rule === c.rule))]
const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((c) => c.errorRuleId === rule))
// Fürwörter nach dem Geschlecht (am Artikel erkannt)
const fem = (g: Agent) => g.the.startsWith('die ')
const pron = (g: Agent) => (fem(g) ? 'sie' : g.the.startsWith('das ') ? 'es' : 'er')
const pronAcc = (g: Agent) => (fem(g) ? 'sie' : g.the.startsWith('das ') ? 'es' : 'ihn')
const possDat = (g: Agent) => (fem(g) ? 'ihrem' : 'seinem')
const possDatF = (g: Agent) => (fem(g) ? 'ihrer' : 'seiner')
const vs = (g: Agent) => T`v_\mathrm{${g.idx}}`
const xs = (g: Agent) => T`x_\mathrm{${g.idx}}`
const sTex = (g: Agent) => T`s_\mathrm{${g.idx}}`
// zwei Ortsfunktionen untereinander in einer Formel (am Handy bricht sonst die Formel mitten im Term um)
const twoLines = (a: string, b: string) => T`$\begin{aligned} ${a.replace(' = ', ' &= ')} \\ ${b.replace(' = ', ' &= ')} \end{aligned}$`
// kleiner Bruch für km/h in Ortsfunktionen mit Zahlen
const KMH = T`\mathrm{\tfrac{km}{h}}`

// Zeit in der Einheit der Rechnung; bei km/h zusätzlich in Minuten
function timeShow(t: number, unit: Unit, lhs = 't'): string {
  return unit === 'kmh' ? T`${lhs} = ${qtyLatex(t, 'h')} = ${qtyLatex(t * 60, 'min')}` : T`${lhs} = ${qtyLatex(t, 's')}`
}

// ---------------------------------------------------------------- Bild: zwei Körper

type Lane = { readonly agent: Agent; readonly pieces: readonly MotionPiece[] }

const CAPTION_LINEAR = T`Im $x$-$t$-Diagramm sind beide Bewegungen Geraden. Wo sie sich schneiden, sind beide zur selben Zeit am selben Ort: Das ist der Treffpunkt. Das $v$-$t$-Diagramm zeigt nur, wie schnell jeder ist, keinen Treffpunkt.`
const CAPTION_DELAY = T` Wer später startet, steht bis $t_0$ still; seine Gerade beginnt erst dort.`
const CAPTION_PASS = T` Wer erst bei $t_0$ am Nullpunkt vorbeikommt, ist vorher noch dahinter: Seine Gerade beginnt unter der Zeitachse und kreuzt sie bei $t_0$.`
const CAPTION_AGAINST = T` Wer gegen die Achse fährt, hat im $v$-$t$-Diagramm eine Gerade unter der Zeitachse.`
const CAPTION_START = T`Die Gerade des gleichförmigen und die Parabel des anfahrenden Körpers schneiden sich im Treffpunkt. Im $v$-$t$-Diagramm schneiden sich ihre Geraden dort, wo beide gleich schnell sind: Bis dahin wächst der Abstand, danach schrumpft er.`
const CAPTION_START_AGAINST = T`Die Gerade des gleichförmigen und die Parabel des anfahrenden Körpers schneiden sich im Treffpunkt. Weil sie sich entgegenkommen, schrumpft der Abstand von Anfang an; im $v$-$t$-Diagramm liegt die Gerade des Entgegenkommenden unter der Zeitachse.`

function pairFigure(o: {
  readonly first: Lane
  readonly second: Lane
  readonly meet: { readonly t: number; readonly x: number }
  readonly unit: Unit | 'si'
  readonly marks: readonly { at: number; label: string }[]
  readonly words: string
  readonly caption: string
  readonly clock?: number
  readonly accel?: true
}): MotionFigure {
  const kmh = o.unit === 'kmh'
  return {
    body: o.first.agent.body,
    name: o.first.agent.the,
    idx: o.first.agent.idx,
    pieces: o.first.pieces,
    second: { body: o.second.agent.body, name: o.second.agent.the, idx: o.second.agent.idx, pieces: o.second.pieces },
    meet: o.meet,
    xUnit: kmh ? 'km' : 'm',
    tUnit: kmh ? 'min' : 's',
    vUnit: kmh ? 'km/h' : 'm/s',
    vFactor: kmh ? 60 : 1,
    ...(o.clock !== undefined ? { clock: o.clock } : {}),
    ...(o.accel ? { aUnit: 'm/s^2', aFactor: 1 } : {}),
    marks: o.marks,
    words: `Bewegung abspielen: ${o.words}`,
    caption: o.caption,
  }
}

// gleichförmige Körper: erster bei 0 ab t = 0, zweiter bei s2 ab t0 (davor still; mit passing ist er schon unterwegs und kommt
// bei t0 an s2 vorbei), Richtung sign; Zeiten in h bzw. s. zero: Name des Nullpunkts im Bild
function linearFigure(first: Agent, second: Agent, v: { readonly v1: number; readonly v2: number; readonly s2: number; readonly sign: 1 | -1; readonly t0: number; readonly passing?: true }, meet: number, unit: Unit, words: string, clock?: number, zero = 'Start'): MotionFigure {
  // im Bild: km und min bzw. m und s
  const k = unit === 'kmh' ? 60 : 1
  const end = meet * 1.25
  const p1 = chainPieces({ t: 0, x: 0 }, [{ duration: end * k, v: v.v1 / k }])
  const p2 = v.passing
    ? chainPieces({ t: 0, x: v.s2 - v.sign * v.v2 * v.t0 }, [{ duration: end * k, v: (v.sign * v.v2) / k }])
    : chainPieces({ t: 0, x: v.s2 }, [...(v.t0 > 0 ? [{ duration: v.t0 * k, v: 0 }] : []), { duration: (end - v.t0) * k, v: (v.sign * v.v2) / k }])
  const xMeet = v.v1 * meet
  const marks = [{ at: 0, label: zero }, ...(v.s2 !== 0 ? [{ at: v.s2, label: `${valueText(v.s2)} ${UNITS[unit].x}` }] : [])]
  return pairFigure({
    first: { agent: first, pieces: p1 },
    second: { agent: second, pieces: p2 },
    meet: { t: meet * k, x: xMeet },
    unit,
    marks,
    words,
    caption: CAPTION_LINEAR + (v.passing ? CAPTION_PASS : v.t0 > 0 ? CAPTION_DELAY : '') + (v.sign < 0 ? CAPTION_AGAINST : ''),
    ...(clock !== undefined ? { clock } : {}),
  })
}

// ---------------------------------------------------------------- Angaben

// gegebene Größen der Vertiefung: in der Einheit der Rechnung (km, h, km/h bzw. m, s, m/s) mit Umrechnung und Fehlern
type Input = Given & { readonly name: string }

function delayGiven(value: number, unit: Unit): Given {
  if (unit === 'ms') return givenOf(value, 's')
  const text = givenLatex(value, 'min')
  const si = value / 60
  return {
    value,
    unit: 'min',
    si,
    convert: T`$${text} = \frac{${givenNumber(value)}}{60}\,\mathrm{h} ${fewDecimals(si, 3) ? '=' : T`\approx`} ${qtyLatex(si, 'h')}$`,
    slips: [
      { rule: 'phys-zeit-dezimal', si: value / 100 },
      { rule: 'phys-bew-nicht-umgerechnet', si: value },
    ],
  }
}

function speedGiven(mps: number, unit: Unit, asKmh: boolean): Given {
  // km/h-Paare rechnen in km und h: kein Umrechnen
  if (unit === 'kmh') return { value: mps, unit: 'km/h', si: mps, convert: '', slips: [] }
  if (!asKmh) return givenOf(mps, 'm/s')
  const kmh = Math.round(mps * 3.6 * 1000) / 1000
  const g = givenOf(kmh, 'km/h')
  return { ...g, slips: [...g.slips, { rule: 'phys-bew-nicht-umgerechnet', si: kmh }] }
}

// ---------------------------------------------------------------- Formeln der gleichförmigen Fälle

type Vals = { readonly v1: number; readonly v2: number; readonly d: number; readonly t0: number }
type Syms = { readonly v1: string; readonly v2: string }
type Alt = { readonly rule: string; readonly tex: string; readonly f: (x: Vals) => number }

// Fälle mit gleichförmigen Körpern: erster Körper x₁ = v₁ t, zweiter x₂ wie hier
type Config = 'treffen' | 'treffen-spaeter' | 'vorsprung' | 'spaeter'
type ConfigSpec = {
  readonly x2: (s: Syms) => string
  readonly x2Alts: (s: Syms) => readonly Alt[]
  readonly t: (x: Vals) => number
  readonly tTex: (s: Syms) => string
  readonly tAlts: (s: Syms, bigFirst: boolean) => readonly Alt[]
  // Ort des zweiten Körpers am Start und Richtung
  readonly s2: (x: Vals) => number
  readonly sign: 1 | -1
}

const big = (s: Syms, bigFirst: boolean) => (bigFirst ? `${s.v1} - ${s.v2}` : `${s.v2} - ${s.v1}`)

export const CONFIGS: Readonly<Record<Config, ConfigSpec>> = {
  treffen: {
    x2: (s) => T`d - ${s.v2}\,t`,
    x2Alts: (s) => [
      { rule: 'phys-bew-vorzeichen', tex: T`d + ${s.v2}\,t`, f: (x) => x.d / (x.v1 - x.v2) },
      { rule: 'phys-bew-startort', tex: T`-${s.v2}\,t`, f: () => 0 },
    ],
    t: (x) => x.d / (x.v1 + x.v2),
    tTex: (s) => T`t = \frac{d}{${s.v1} + ${s.v2}}`,
    tAlts: (s, bigFirst) => [
      { rule: 'phys-ein-relativ-differenz', tex: T`t = \frac{d}{${big(s, bigFirst)}}`, f: (x) => x.d / Math.abs(x.v1 - x.v2) },
      { rule: 'phys-bew-kehrwert', tex: T`t = \frac{${s.v1} + ${s.v2}}{d}`, f: (x) => (x.v1 + x.v2) / x.d },
      { rule: 'phys-ein-nur-einer', tex: T`t = \frac{d}{${s.v1}}`, f: (x) => x.d / x.v1 },
    ],
    s2: (x) => x.d,
    sign: -1,
  },
  'treffen-spaeter': {
    x2: (s) => T`d - ${s.v2}\,(t - t_0)`,
    x2Alts: (s) => [
      { rule: 'phys-ein-zeitversatz-vergessen', tex: T`d - ${s.v2}\,t`, f: (x) => x.d / (x.v1 + x.v2) },
      { rule: 'phys-ein-zeitversatz-vorzeichen', tex: T`d - ${s.v2}\,(t + t_0)`, f: (x) => (x.d - x.v2 * x.t0) / (x.v1 + x.v2) },
      { rule: 'phys-bew-vorzeichen', tex: T`d + ${s.v2}\,(t - t_0)`, f: (x) => (x.d - x.v2 * x.t0) / (x.v1 - x.v2) },
    ],
    t: (x) => (x.d + x.v2 * x.t0) / (x.v1 + x.v2),
    tTex: (s) => T`t = \frac{d + ${s.v2}\,t_0}{${s.v1} + ${s.v2}}`,
    tAlts: (s, bigFirst) => [
      { rule: 'phys-ein-zeitversatz-vorzeichen', tex: T`t = \frac{d - ${s.v2}\,t_0}{${s.v1} + ${s.v2}}`, f: (x) => (x.d - x.v2 * x.t0) / (x.v1 + x.v2) },
      { rule: 'phys-ein-relativ-differenz', tex: T`t = \frac{d + ${s.v2}\,t_0}{${big(s, bigFirst)}}`, f: (x) => (x.d + x.v2 * x.t0) / Math.abs(x.v1 - x.v2) },
      { rule: 'phys-bew-kehrwert', tex: T`t = \frac{${s.v1} + ${s.v2}}{d + ${s.v2}\,t_0}`, f: (x) => (x.v1 + x.v2) / (x.d + x.v2 * x.t0) },
    ],
    s2: (x) => x.d,
    sign: -1,
  },
  vorsprung: {
    x2: (s) => T`d + ${s.v2}\,t`,
    x2Alts: (s) => [
      { rule: 'phys-bew-vorzeichen', tex: T`d - ${s.v2}\,t`, f: (x) => x.d / (x.v1 + x.v2) },
      { rule: 'phys-bew-startort', tex: T`${s.v2}\,t`, f: () => 0 },
    ],
    t: (x) => x.d / (x.v1 - x.v2),
    tTex: (s) => T`t = \frac{d}{${s.v1} - ${s.v2}}`,
    tAlts: (s) => [
      { rule: 'phys-ein-relativ-summe', tex: T`t = \frac{d}{${s.v1} + ${s.v2}}`, f: (x) => x.d / (x.v1 + x.v2) },
      { rule: 'phys-bew-kehrwert', tex: T`t = \frac{${s.v1} - ${s.v2}}{d}`, f: (x) => (x.v1 - x.v2) / x.d },
      { rule: 'phys-ein-nur-einer', tex: T`t = \frac{d}{${s.v1}}`, f: (x) => x.d / x.v1 },
    ],
    s2: (x) => x.d,
    sign: 1,
  },
  spaeter: {
    x2: (s) => T`${s.v2}\,(t - t_0)`,
    x2Alts: (s) => [
      { rule: 'phys-ein-zeitversatz-vergessen', tex: T`${s.v2}\,t`, f: () => 0 },
      { rule: 'phys-ein-zeitversatz-vorzeichen', tex: T`${s.v2}\,(t + t_0)`, f: (x) => (-x.v2 * x.t0) / (x.v2 - x.v1) },
    ],
    t: (x) => (x.v2 * x.t0) / (x.v2 - x.v1),
    tTex: (s) => T`t = \frac{${s.v2}\,t_0}{${s.v2} - ${s.v1}}`,
    tAlts: (s) => [
      { rule: 'phys-ein-relativ-summe', tex: T`t = \frac{${s.v2}\,t_0}{${s.v1} + ${s.v2}}`, f: (x) => (x.v2 * x.t0) / (x.v1 + x.v2) },
      { rule: 'phys-bew-kehrwert', tex: T`t = \frac{${s.v2} - ${s.v1}}{${s.v2}\,t_0}`, f: (x) => (x.v2 - x.v1) / (x.v2 * x.t0) },
      { rule: 'phys-ein-falsche-uhr', tex: T`t = \frac{${s.v1}\,t_0}{${s.v2} - ${s.v1}}`, f: (x) => (x.v1 * x.t0) / (x.v2 - x.v1) },
    ],
    s2: () => 0,
    sign: 1,
  },
}

// ---------------------------------------------------------------- Grundlagen: Formel schon aufgelöst

type BasicAsk = 'zeit' | 'weg-a' | 'weg-b' | 'geschwindigkeit' | 'abstand'
const BASIC_ASKS: readonly BasicAsk[] = ['zeit', 'weg-a', 'weg-b', 'geschwindigkeit', 'abstand']

export const EINHOLEN_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-ein-relativ-summe', 'phys-ein-relativ-differenz', 'phys-ein-nur-einer', 'phys-bew-kehrwert', 'phys-ein-anderer-koerper'],
  2: [
    'phys-bew-vorzeichen',
    'phys-bew-startort',
    'phys-ein-zeitversatz-vergessen',
    'phys-ein-zeitversatz-vorzeichen',
    'phys-ein-relativ-summe',
    'phys-ein-relativ-differenz',
    'phys-ein-nur-einer',
    'phys-bew-kehrwert',
    'phys-ein-falsche-uhr',
    'phys-ein-anderer-koerper',
    'phys-zeit-dezimal',
    'phys-bew-nicht-umgerechnet',
    'phys-bew-kmh-mal',
  ],
  3: [
    'phys-bew-nicht-umgerechnet',
    'phys-bew-kmh-mal',
    'phys-bew-halb-vergessen',
    'phys-ein-zeitversatz-vergessen',
    'phys-ein-zeitversatz-vorzeichen',
    'phys-bew-startort',
    'phys-bew-vorzeichen',
    'phys-ein-binom',
    'phys-bew-umstellen-vorzeichen',
    'phys-quad-nenner',
    'phys-quad-minus-b',
    'phys-quad-negative-zeit',
    'phys-ein-start-loesung',
    'phys-ein-gleich-schnell',
    'phys-ein-abstand-treffpunkt',
    'phys-ein-abstand-start',
    'phys-bew-kehrwert',
    'phys-bew-mal-statt-geteilt',
    'phys-ein-nur-einer',
    'phys-ein-anderer-koerper',
  ],
  4: [],
  5: [],
}

export const FAHRPLAN_RULES: readonly string[] = [
  'phys-zeit-dezimal',
  'phys-bew-startzeit',
  'phys-ein-zeitversatz-vergessen',
  'phys-ein-zeitversatz-vorzeichen',
  'phys-bew-vorzeichen',
  'phys-ein-relativ-differenz',
  'phys-ein-relativ-summe',
  'phys-ein-falsche-uhr',
  'phys-ein-anderer-koerper',
]

const ownFocus = (level: Level, focus: string | undefined) => focus !== undefined && EINHOLEN_LEVEL_RULES[level].includes(focus)

function basicText(p: Pair, ask: BasicAsk, g: { d: string; va: string; vb: string; t: string; t1: string }): string {
  const { a, b } = p
  if (p.mode === 'treffen') {
    const intro = `${a.who} und ${low(b.who)} sind ${p.where} $${g.d}$ voneinander entfernt.`
    if (ask === 'geschwindigkeit') return `${intro} Sie starten gleichzeitig und bewegen sich gleichmäßig aufeinander zu, ${a.the} mit $${g.va}$. Nach $${g.t}$ begegnen sie sich. Wie schnell ist ${b.the}?`
    const move = `Sie starten gleichzeitig und bewegen sich gleichmäßig aufeinander zu: ${a.the} mit $${g.va}$, ${b.the} mit $${g.vb}$.`
    const q: Readonly<Record<BasicAsk, string>> = {
      zeit: 'Nach welcher Zeit begegnen sie sich?',
      'weg-a': `Welche Strecke legt ${a.the} bis zur Begegnung zurück?`,
      'weg-b': `Welche Strecke legt ${b.the} bis zur Begegnung zurück?`,
      geschwindigkeit: '',
      abstand: `Wie weit sind sie nach $${g.t1}$ noch voneinander entfernt?`,
    }
    return `${intro} ${move} ${q[ask]}`
  }
  const lead = `${b.who} ${b.verb} ${p.where} gleichmäßig mit $${g.vb}$.`
  if (ask === 'geschwindigkeit') return `${lead} ${a.who} ist $${g.d}$ hinter ${b.dat}, ${a.verb} gleichmäßig in dieselbe Richtung und holt ${b.acc} nach $${g.t}$ ein. Wie schnell ist ${a.the}?`
  const chase = `${a.who} ist $${g.d}$ hinter ${b.dat} und ${a.verb} gleichmäßig mit $${g.va}$ in dieselbe Richtung.`
  const q: Readonly<Record<BasicAsk, string>> = {
    zeit: `Nach welcher Zeit holt ${a.the} ${b.acc} ein?`,
    'weg-a': `Welche Strecke legt ${a.the} bis zum Einholen zurück?`,
    'weg-b': `Welche Strecke legt ${b.the} zurück, bis ${a.the} ${pronAcc(b)} einholt?`,
    geschwindigkeit: '',
    abstand: `Wie groß ist der Abstand zwischen beiden nach $${g.t1}$ noch?`,
  }
  return `${lead} ${chase} ${q[ask]}`
}

function basicTask(rng: Rng, ref: TaskRef, focus: string | undefined, p: Pair, ask: BasicAsk): PhysCalc | null {
  const u = UNITS[p.unit]
  const kmh = p.unit === 'kmh'
  const va = rng.pick(p.va)
  const vb = rng.pick(p.vb)
  const d = rng.pick(p.gaps)
  const toward = p.mode === 'treffen'
  if (!toward && !(va > vb * 1.15)) return null
  const rel = toward ? va + vb : va - vb
  const t = d / rel
  // steht die Zeit im Text, geht sie auf: in Stunden mit höchstens drei Nachkommastellen, in Sekunden mit einer
  const inText = ask === 'geschwindigkeit' || ask === 'abstand'
  if (kmh ? !((!inText || fewDecimals(t, 3)) && t >= 0.04 && t <= 3) : !((!inText || fewDecimals(t, 1)) && t >= 4 && t <= 600)) return null
  const t1 = ask === 'abstand' ? t * rng.pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8]) : 0
  if (ask === 'abstand' && !(kmh ? fewDecimals(t1, 3) : fewDecimals(t1, 0))) return null
  const g = { d: givenLatex(d, u.x), va: givenLatex(va, u.v), vb: givenLatex(vb, u.v), t: givenLatex(t, u.t, 3), t1: givenLatex(t1, u.t, 3) }
  const { a, b } = p
  const s: Syms = { v1: vs(a), v2: vs(b) }
  const card = EINHOLEN_CARDS.treffen
  const steps: GuidedStep[] = []
  const relText = toward ? T`Kommen sie sich entgegen, wird der Abstand in jeder ${kmh ? 'Stunde' : 'Sekunde'} um $${s.v1} + ${s.v2}$ kleiner.` : T`Fahren sie in dieselbe Richtung, holt ${a.the} in jeder ${kmh ? 'Stunde' : 'Sekunde'} nur $${s.v1} - ${s.v2}$ auf.`
  const formulaStep = (right: string, wrong: readonly { rule: string; tex: string }[], question: string, why: string): GuidedStep => ({
    id: 'formel',
    title: 'Formel wählen',
    question,
    choices: textChoices(rng, `$${right}$`, wrong.map((w) => ({ rule: w.rule, content: `$${w.tex}$` })), focus),
    hint: toward ? 'Beide verkürzen den Abstand: Um wie viel wird er zusammen in jeder Zeiteinheit kleiner?' : 'Der Vordere fährt weiter: Um wie viel kommt der Hintere in jeder Zeiteinheit näher?',
    explanation: { detailed: `${relText} ${why}`, short: `$${right}$` },
    established: right,
    cards: [card],
  })
  let result: number
  let show: (x: number) => string
  let label: string
  let resultNote: string | undefined
  if (ask === 'zeit' || ask === 'weg-a' || ask === 'weg-b') {
    const spec = CONFIGS[toward ? 'treffen' : 'vorsprung']
    const vals: Vals = { v1: va, v2: vb, d, t0: 0 }
    const alts = spec.tAlts(s, va > vb)
    steps.push(formulaStep(spec.tTex(s), alts, `Der Abstand ist $d = ${g.d}$. Welche Formel liefert die Zeit bis ${toward ? 'zur Begegnung' : 'zum Einholen'}?`, T`Bis ${toward ? 'zur Begegnung' : 'zum Einholen'} muss so der ganze Abstand $d$ verschwinden: $${spec.tTex(s)}$.`))
    const tShow = (x: number) => timeShow(x, p.unit)
    const tWrong: Wrong[] = alts.map((w) => ({ rule: w.rule, value: w.f(vals) }))
    const tc = valueChoices(rng, t, tWrong, tShow, focus, { positive: true })
    if (tc.choices.length < 3) return null
    const inserted = toward ? T`t = \frac{${g.d}}{${g.va} + ${g.vb}}` : T`t = \frac{${g.d}}{${g.va} - ${g.vb}}`
    steps.push({
      id: 'einsetzen',
      title: 'Einsetzen',
      question: `Setze ein: Nach welcher Zeit ${toward ? 'begegnen sie sich' : `holt ${a.the} ${b.acc} ein`}?`,
      choices: tc.choices,
      hint: T`Setze die Werte mit Einheiten ein; ${kmh ? 'Kilometer durch Kilometer pro Stunde gibt Stunden' : 'Meter durch Meter pro Sekunde gibt Sekunden'}.`,
      explanation: { detailed: T`$${inserted} = ${qtyLatex(t, u.t)}$${kmh ? T`, also $${qtyLatex(t * 60, 'min')}$` : ''}.`, short: `$${tShow(t)}$` },
      established: tShow(t),
      cards: [card],
      ...(ask === 'zeit' ? { numeric: numericOf(t, tc.kept, u.t, FREE_UNITS[u.t]) } : {}),
    })
    result = t
    show = tShow
    label = 't'
    if (ask !== 'zeit') {
      const who = ask === 'weg-a' ? a : b
      const other = ask === 'weg-a' ? b : a
      const v = ask === 'weg-a' ? va : vb
      const ov = ask === 'weg-a' ? vb : va
      const way = v * t
      const wShow = (x: number) => T`${sTex(who)} = ${qtyLatex(x, u.x)}`
      const wWrong = carry([{ rule: 'phys-ein-anderer-koerper', value: ov * t }], shownKept(tc).map((k) => ({ rule: k.rule, value: v * k.value })))
      const wc = valueChoices(rng, way, wWrong, wShow, focus, { positive: true })
      if (wc.choices.length < 3) return null
      steps.push({
        id: 'strecke',
        title: 'Strecke',
        question: `Welche Strecke legt ${who.the} in dieser Zeit zurück?`,
        choices: wc.choices,
        hint: T`Jeder Körper fährt die ganze Zeit $t$ mit seiner eigenen Geschwindigkeit.`,
        explanation: {
          detailed: T`${cap(who.the)} ${who.verb} $t = ${qtyLatex(t, u.t)}$ lang mit $${givenLatex(v, u.v)}$: $${sTex(who)} = ${vs(who)} \cdot t = ${qtyLatex(way, u.x)}$. ${toward ? T`Zusammen mit der Strecke ${other.gen} ergibt das den Abstand $d$.` : T`${cap(other.the)} kommt in derselben Zeit $${qtyLatex(ov * t, u.x)}$ weit; der Unterschied ist der Vorsprung $d$.`}`,
          short: `$${wShow(way)}$`,
        },
        established: wShow(way),
        cards: [card],
        numeric: numericOf(way, wc.kept, u.x, FREE_UNITS[u.x]),
      })
      result = way
      show = wShow
      label = sTex(who)
      resultNote = `Erst $${tShow(t)}$, dann $${wShow(way)}$.`
    }
  } else if (ask === 'geschwindigkeit') {
    // gesucht: treffen die Geschwindigkeit von b, einholen die von a
    const who = toward ? b : a
    const known = toward ? a : b
    const want = toward ? vb : va
    const kv = toward ? va : vb
    const right = toward ? T`${vs(b)} = \frac{d}{t} - ${vs(a)}` : T`${vs(a)} = \frac{d}{t} + ${vs(b)}`
    const alts = toward
      ? [
          { rule: 'phys-ein-relativ-differenz', tex: T`${vs(b)} = \frac{d}{t} + ${vs(a)}`, f: () => d / t + kv },
          { rule: 'phys-ein-nur-einer', tex: T`${vs(b)} = \frac{d}{t}`, f: () => d / t },
          { rule: 'phys-bew-kehrwert', tex: T`${vs(b)} = \frac{t}{d} - ${vs(a)}`, f: () => t / d - kv },
        ]
      : [
          { rule: 'phys-ein-relativ-summe', tex: T`${vs(a)} = \frac{d}{t} - ${vs(b)}`, f: () => d / t - kv },
          { rule: 'phys-ein-nur-einer', tex: T`${vs(a)} = \frac{d}{t}`, f: () => d / t },
          { rule: 'phys-bew-kehrwert', tex: T`${vs(a)} = \frac{t}{d} + ${vs(b)}`, f: () => t / d + kv },
        ]
    steps.push(formulaStep(right, alts, `Der Abstand ist $d = ${g.d}$, die Zeit $t = ${g.t}$. Welche Formel liefert die Geschwindigkeit ${who.gen}?`, T`In der Zeit $t$ wird der ganze Abstand aufgezehrt: $d = (${toward ? `${s.v1} + ${s.v2}` : `${s.v1} - ${s.v2}`})\,t$. Nach der gesuchten Geschwindigkeit aufgelöst: $${right}$.`))
    show = (x: number) => T`${vs(who)} = ${qtyLatex(x, u.v)}`
    const vc = valueChoices(rng, want, alts.map((w) => ({ rule: w.rule, value: w.f() })), show, focus, { positive: true })
    if (vc.choices.length < 3) return null
    steps.push({
      id: 'einsetzen',
      title: 'Einsetzen',
      question: `Setze ein: Wie schnell ist ${who.the}?`,
      choices: vc.choices,
      hint: T`Rechne erst $\frac{d}{t}$ aus: So schnell wird der Abstand kleiner.`,
      explanation: {
        detailed: T`$\frac{d}{t} = \frac{${g.d}}{${g.t}} = ${qtyLatex(d / t, u.v)}$; ${toward ? T`davon schafft ${known.the} $${givenLatex(kv, u.v)}$, also $${vs(who)} = ${qtyLatex(d / t, u.v)} - ${givenLatex(kv, u.v)}$` : T`um so viel ist ${who.the} schneller als ${known.the}, also $${vs(who)} = ${qtyLatex(d / t, u.v)} + ${givenLatex(kv, u.v)}$`} $= ${qtyLatex(want, u.v)}$.`,
        short: `$${show(want)}$`,
      },
      established: show(want),
      cards: [card],
      numeric: numericOf(want, vc.kept, u.v, FREE_UNITS[u.v]),
    })
    result = want
    label = vs(who)
  } else {
    const gap = d - rel * t1
    const right = toward ? T`\Delta x = d - (${s.v1} + ${s.v2})\,t` : T`\Delta x = d - (${s.v1} - ${s.v2})\,t`
    const alts = toward
      ? [
          { rule: 'phys-ein-relativ-differenz', tex: T`\Delta x = d - (${big(s, va > vb)})\,t`, f: () => d - Math.abs(va - vb) * t1 },
          { rule: 'phys-ein-nur-einer', tex: T`\Delta x = d - ${s.v1}\,t`, f: () => d - va * t1 },
        ]
      : [
          { rule: 'phys-ein-relativ-summe', tex: T`\Delta x = d - (${s.v1} + ${s.v2})\,t`, f: () => d - (va + vb) * t1 },
          { rule: 'phys-ein-nur-einer', tex: T`\Delta x = d - ${s.v1}\,t`, f: () => d - va * t1 },
        ]
    steps.push(formulaStep(right, alts, `Am Anfang ist der Abstand $d = ${g.d}$. Welche Formel liefert den Abstand $\\Delta x$ nach der Zeit $t$?`, T`Nach der Zeit $t$ ist davon so viel weg: $${right}$.`))
    show = (x: number) => T`\Delta x = ${qtyLatex(x, u.x)}`
    // falsche Abstände dürfen negativ sein: Wer so rechnet, bekommt eine negative Zahl
    const gc = valueChoices(rng, gap, alts.map((w) => ({ rule: w.rule, value: w.f() })), show, focus)
    if (gc.choices.length < 3) return null
    steps.push({
      id: 'einsetzen',
      title: 'Einsetzen',
      question: `Setze $t = ${g.t1}$ ein: Wie groß ist der Abstand dann noch?`,
      choices: gc.choices,
      hint: 'Erst ausrechnen, wie viel vom Abstand schon aufgezehrt ist, dann abziehen.',
      explanation: {
        detailed: T`$\Delta x = ${g.d} - (${g.va} ${toward ? '+' : '-'} ${g.vb}) \cdot ${g.t1} = ${g.d} - ${qtyLatex(rel * t1, u.x)} = ${qtyLatex(gap, u.x)}$.`,
        short: `$${show(gap)}$`,
      },
      established: show(gap),
      cards: [card],
      numeric: numericOf(gap, gc.kept, u.x, FREE_UNITS[u.x]),
    })
    result = gap
    label = T`\Delta x`
  }
  if (steps.some((st) => st.choices.length < 3)) return null
  if (ownFocus(1, focus) && !has(steps, focus!)) return null
  const tMeet = t
  return {
    task: {
      ref,
      instruction: toward ? 'Treffen' : 'Einholen',
      note: basicText(p, ask, g),
      steps,
      cards: [card],
      answerLabel: label,
      resultLatex: show(result),
      ...(resultNote ? { resultNote } : {}),
      resultMotion: linearFigure(a, b, { v1: va, v2: vb, s2: d, sign: toward ? -1 : 1, t0: 0 }, tMeet, p.unit, `${a.the} und ${b.the} ${toward ? 'begegnen sich' : 'sind am selben Ort'} nach ${valueText(tMeet)} ${u.t}, ${valueText(va * tMeet)} ${u.x} vom Start ${a.gen} entfernt.`),
    },
    form: `einholen:1:${p.mode}:${ask}`,
    substance: p.id,
  }
}

// ---------------------------------------------------------------- Vertiefung: Ortsfunktionen gleichsetzen

type DeepAsk = 'zeit' | 'ort' | 'weg-b' | 'fahrzeit'
const DEEP_ASKS: Readonly<Record<Config, readonly DeepAsk[]>> = {
  treffen: ['zeit', 'ort', 'weg-b'],
  'treffen-spaeter': ['zeit', 'ort', 'weg-b', 'fahrzeit'],
  vorsprung: ['zeit', 'ort', 'weg-b'],
  spaeter: ['zeit', 'ort', 'fahrzeit'],
}

// erster und zweiter Körper eines Falls (der erste startet bei x = 0 zur Zeit 0)
function rolesOf(p: Pair, c: Config): { first: Agent; second: Agent; v1: readonly number[]; v2: readonly number[] } {
  return c === 'spaeter' ? { first: p.b, second: p.a, v1: p.vb, v2: p.va } : { first: p.a, second: p.b, v1: p.va, v2: p.vb }
}

function deepText(p: Pair, c: Config, ask: DeepAsk, first: Agent, second: Agent, g: { d: string; v1: string; v2: string; t0: string }): string {
  const zero = `Die Zeit $t$ zählt ab dem Start ${first.gen}.`
  if (c === 'treffen' || c === 'treffen-spaeter') {
    const intro = `${first.who} und ${low(second.who)} sind ${p.where} $${g.d}$ voneinander entfernt und bewegen sich gleichmäßig aufeinander zu: ${first.the} mit $${g.v1}$, ${second.the} mit $${g.v2}$.`
    const start = c === 'treffen' ? 'Beide starten gleichzeitig.' : `${cap(second.the)} startet $${g.t0}$ später als ${first.the}. ${zero}`
    const q: Readonly<Record<DeepAsk, string>> = {
      zeit: c === 'treffen' ? 'Nach welcher Zeit begegnen sie sich?' : 'Nach welcher Zeit $t$ begegnen sie sich?',
      ort: `Wie weit vom Startpunkt ${first.gen} entfernt begegnen sie sich?`,
      'weg-b': `Welche Strecke legt ${second.the} bis zur Begegnung zurück?`,
      fahrzeit: `Wie lange ist ${second.the} bis zur Begegnung unterwegs?`,
    }
    return `${intro} ${start} ${q[ask]}`
  }
  if (c === 'vorsprung') {
    const q: Readonly<Record<DeepAsk, string>> = {
      zeit: `Nach welcher Zeit holt ${first.the} ${second.acc} ein?`,
      ort: `Welche Strecke legt ${first.the} bis zum Einholen zurück?`,
      'weg-b': `Welche Strecke legt ${second.the} zurück, bis ${first.the} ${pronAcc(second)} einholt?`,
      fahrzeit: '',
    }
    return `${second.who} ${second.verb} ${p.where} gleichmäßig mit $${g.v2}$. In diesem Augenblick ist ${low(first.who)} $${g.d}$ hinter ${second.dat} und ${first.verb} gleichmäßig mit $${g.v1}$ in dieselbe Richtung. ${q[ask]}`
  }
  const mark = p.mark!
  const q: Readonly<Record<DeepAsk, string>> = {
    zeit: `Nach welcher Zeit $t$ holt ${second.the} ${first.acc} ein?`,
    ort: `Wie weit hinter ${mark.dat} holt ${second.the} ${first.acc} ein?`,
    'weg-b': '',
    fahrzeit: `Wie lange braucht ${second.the} von ${mark.dat} aus, um ${first.acc} einzuholen?`,
  }
  return `${first.who} ${first.verb} ${p.where} gleichmäßig mit $${g.v1}$ ${mark.at} vorbei. $${g.t0}$ später ${second.verb} ${low(second.who)} dort mit gleichbleibend $${g.v2}$ in derselben Richtung vorbei. Die Zeit $t$ zählt ab dem Augenblick, in dem ${first.the} ${mark.def} ist. ${q[ask]}`
}

function deepTask(rng: Rng, ref: TaskRef, focus: string | undefined, p: Pair, c: Config, ask: DeepAsk): PhysCalc | null {
  const u = UNITS[p.unit]
  const kmh = p.unit === 'kmh'
  const spec = CONFIGS[c]
  const { first, second, v1: v1s, v2: v2s } = rolesOf(p, c)
  const v1 = rng.pick(v1s)
  const v2 = rng.pick(v2s)
  const d = c === 'spaeter' ? 0 : rng.pick(p.gaps)
  const delayed = c === 'spaeter' || c === 'treffen-spaeter'
  const delay = delayed ? rng.pick(p.delays) : 0
  // Angaben im Text (km/h nur bei m/s-Paaren für einen der beiden)
  const kmhFirst = p.kmhIn !== undefined && (c === 'spaeter' ? p.kmhIn === 'b' : p.kmhIn === 'a')
  const kmhSecond = p.kmhIn !== undefined && !kmhFirst
  const g1 = speedGiven(v1, p.unit, kmhFirst)
  const g2 = speedGiven(v2, p.unit, kmhSecond)
  const gt0 = delayGiven(delay, p.unit)
  const vals: Vals = { v1, v2, d, t0: delayed ? gt0.si : 0 }
  if ((c === 'vorsprung' && !(v1 > v2 * 1.15)) || (c === 'spaeter' && !(v2 > v1 * 1.15))) return null
  const t = spec.t(vals)
  if (!(t > 0) || (delayed && !(t > vals.t0 * 1.3))) return null
  if (kmh ? !(t * 60 >= 2 && t <= 4) : !(t >= 4 && t <= 900)) return null
  const g = { d: givenLatex(d, u.x), v1: givenLatex(g1.value, kmhFirst ? 'km/h' : u.v), v2: givenLatex(g2.value, kmhSecond ? 'km/h' : u.v), t0: givenLatex(delay, u.delay) }
  const s: Syms = { v1: vs(first), v2: vs(second) }
  const card = EINHOLEN_CARDS.orte
  const steps: GuidedStep[] = []
  const x1 = T`${xs(first)}(t) = ${s.v1}\,t`
  const pairTex = (x2: string, x1t = x1) => twoLines(x1t, T`${xs(second)}(t) = ${x2}`)
  const x2Alts = spec.x2Alts(s)
  const toward = c === 'treffen' || c === 'treffen-spaeter'
  const symbols = [d > 0 ? `$d$ für den ${toward ? 'Abstand' : 'Vorsprung'}` : '', delayed ? '$t_0$ für den späteren Start' : ''].filter(Boolean).join(' und ')
  // wie sich der zweite Körper bewegt (Erklärung der Ortsfunktionen)
  const secondText: Readonly<Record<Config, string>> = {
    treffen: T`${cap(second.the)} startet bei $x = d$ und bewegt sich gegen die Achse, also mit $-${s.v2}$`,
    'treffen-spaeter': T`${cap(second.the)} startet erst bei $t_0$ an der Stelle $x = d$ und bewegt sich dann gegen die Achse, also mit $-${s.v2}$; bis $t_0$ steht ${pron(second)}, darum steht in ${possDatF(second)} Ortsfunktion $t - t_0$ (sie gilt ab $t_0$)`,
    vorsprung: T`${cap(second.the)} ist bei $t = 0$ schon bei $x = d$ und bewegt sich ebenfalls in Richtung der Achse`,
    spaeter: T`${cap(second.the)} kommt erst bei $t = t_0$ am Nullpunkt vorbei, ebenfalls in Richtung der Achse; vorher ist ${pron(second)} noch dahinter, bei negativem $x$. Darum steht dort $t - t_0$`,
  }
  steps.push({
    id: 'ortsfunktionen',
    title: 'Ortsfunktionen',
    question: `Die Achse zeigt in Bewegungsrichtung ${first.gen}, ihr Nullpunkt liegt ${c === 'spaeter' ? p.mark!.def : `an ${possDat(first)} Startpunkt`}${delayed ? '' : ', die Uhr startet beim Start'}. Welche Ortsfunktionen gelten (mit ${symbols})?`,
    choices: textChoices(
      rng,
      pairTex(spec.x2(s)),
      [...x2Alts.map((w) => ({ rule: w.rule, content: pairTex(w.tex) })), ...(toward ? [{ rule: 'phys-bew-vorzeichen', content: pairTex(spec.x2(s), T`${xs(first)}(t) = -${s.v1}\,t`) }] : [])],
      focus,
    ),
    hint: `Ein Nullpunkt und eine Uhr für beide. Wo ist ${second.the} bei $t = 0$, in welche Richtung bewegt ${pron(second)} sich${c === 'spaeter' ? `, und wann kommt ${pron(second)} am Nullpunkt vorbei` : delayed ? ', und ab wann' : ''}?`,
    explanation: {
      detailed: T`${cap(first.the)} ${toward ? 'startet im Nullpunkt in Richtung der Achse' : T`ist bei $t = 0$ im Nullpunkt und bewegt sich in Richtung der Achse`}: $${x1}$. ${secondText[c]}: $${xs(second)}(t) = ${spec.x2(s)}$.`,
      short: pairTex(spec.x2(s)),
    },
    established: T`${x1},\ ${xs(second)}(t) = ${spec.x2(s)}`,
    cards: [card],
  })
  const tAlts = spec.tAlts(s, v1 > v2)
  steps.push({
    id: 'gleichsetzen',
    title: 'Gleichsetzen',
    question: `Am Treffpunkt sind beide am selben Ort: $${xs(first)}(t) = ${xs(second)}(t)$. Löse nach $t$ auf.`,
    choices: textChoices(rng, `$${spec.tTex(s)}$`, tAlts.map((w) => ({ rule: w.rule, content: `$${w.tex}$` })), focus),
    hint: 'Bring alle Glieder mit $t$ auf eine Seite, klammere $t$ aus und teile.',
    explanation: {
      detailed: T`$${s.v1}\,t = ${spec.x2(s)}$; die Glieder mit $t$ auf eine Seite gebracht und $t$ ausgeklammert ergibt $${spec.tTex(s)}$.`,
      short: `$${spec.tTex(s)}$`,
    },
    established: spec.tTex(s),
    cards: [card],
  })
  // Einsetzen: in die Einheit der Rechnung umrechnen
  const inputs: readonly Input[] = [
    { ...g1, name: 'v1' },
    { ...g2, name: 'v2' },
    ...(delayed ? [{ ...gt0, name: 't0' }] : []),
  ]
  const converts = inputs.filter((x) => x.convert !== '').map((x) => x.convert)
  const tShow = (x: number) => timeShow(x, p.unit)
  // weitergerechnet werden nur Formeln, die wirklich zur Wahl standen (gleiche Regel kann mehrere Formeln haben)
  const shownT = new Set(steps.flatMap((st) => st.choices.map((ch) => ch.content)))
  const tWrong: Wrong[] = [
    ...tAlts.filter((w) => shownT.has(`$${w.tex}$`)).map((w) => ({ rule: w.rule, value: w.f(vals) })),
    ...x2Alts.filter((w) => shownT.has(pairTex(w.tex))).map((w) => ({ rule: w.rule, value: w.f(vals) })),
    ...inputs.flatMap((x) => x.slips.map((sl) => ({ rule: sl.rule, value: spec.t({ ...vals, [x.name]: sl.si }) }))),
  ]
  const tc = valueChoices(rng, t, tWrong, tShow, focus, { positive: true })
  if (tc.choices.length < 3) return null
  const uShow = (x: Given, tu: string) => (x.convert === '' ? givenLatex(x.value, x.unit, 3) : qtyLatex(x.si, tu))
  const ins: Readonly<Record<Config, string>> = {
    treffen: T`\frac{${g.d}}{${uShow(g1, u.v)} + ${uShow(g2, u.v)}}`,
    'treffen-spaeter': T`\frac{${g.d} + ${uShow(g2, u.v)} \cdot ${uShow(gt0, u.t)}}{${uShow(g1, u.v)} + ${uShow(g2, u.v)}}`,
    vorsprung: T`\frac{${g.d}}{${uShow(g1, u.v)} - ${uShow(g2, u.v)}}`,
    spaeter: T`\frac{${uShow(g2, u.v)} \cdot ${uShow(gt0, u.t)}}{${uShow(g2, u.v)} - ${uShow(g1, u.v)}}`,
  }
  steps.push({
    id: 'einsetzen',
    title: 'Einsetzen',
    question: `${converts.length > 0 ? (kmh ? 'Rechne $t_0$ in Stunden um und setze ein. ' : 'Rechne in SI-Einheiten um und setze ein. ') : 'Setze ein. '}Nach welcher Zeit $t$ ${toward ? 'begegnen sie sich' : 'sind beide am selben Ort'}?`,
    choices: tc.choices,
    hint: kmh ? 'Rechne mit Kilometern, Stunden und Kilometern pro Stunde; Minuten erst in Stunden umrechnen.' : 'Rechne mit Metern, Sekunden und Metern pro Sekunde.',
    explanation: {
      detailed: T`${converts.length > 0 ? `${converts.join(', ')}. ` : ''}$t = ${ins[c]} = ${qtyLatex(t, u.t)}$${kmh ? T`, also $${qtyLatex(t * 60, 'min')}$` : ''}.`,
      short: `$${tShow(t)}$`,
    },
    established: tShow(t),
    cards: [card],
    ...(ask === 'zeit' ? { numeric: numericOf(t, tc.kept, u.t, FREE_UNITS[u.t]) } : {}),
  })
  let resultLatex = tShow(t)
  let answerLabel = 't'
  let resultNote: string | undefined
  const tKept = shownKept(tc).filter((k) => k.value > vals.t0)
  // ab wann die Uhr zählt
  const zeroText = c === 'spaeter' ? `dem Augenblick, in dem ${first.the} ${p.mark!.def} ist` : `dem Start ${first.gen}`
  if (ask === 'ort') {
    const x = v1 * t
    const show = (y: number) => T`x = ${qtyLatex(y, u.x)}`
    const wrong = carry(
      c === 'spaeter' ? [{ rule: 'phys-ein-zeitversatz-vergessen', value: v2 * t }] : [{ rule: 'phys-ein-anderer-koerper', value: v2 * (t - vals.t0) }],
      tKept.map((k) => ({ rule: k.rule, value: v1 * k.value })),
    )
    const xc = valueChoices(rng, x, wrong, show, focus, { positive: true })
    if (xc.choices.length < 3) return null
    steps.push({
      id: 'ort',
      title: 'Treffpunkt',
      question: c === 'spaeter' ? `Wie weit hinter ${p.mark!.dat} sind beide dann?` : `Wie weit vom Startpunkt ${first.gen} entfernt ist der Treffpunkt?`,
      choices: xc.choices,
      hint: 'Setze $t$ in eine der beiden Ortsfunktionen ein; die erste ist die einfachere.',
      explanation: {
        detailed: T`$x = ${xs(first)}(t) = ${s.v1}\,t = ${uShow(g1, u.v)} \cdot ${qtyLatex(t, u.t)} = ${qtyLatex(x, u.x)}$. Probe mit der anderen Ortsfunktion: $${xs(second)}(t) = ${qtyLatex(spec.s2(vals) + spec.sign * v2 * (t - vals.t0), u.x)}$.`,
        short: `$${show(x)}$`,
      },
      established: show(x),
      cards: [card],
      numeric: numericOf(x, xc.kept, u.x, FREE_UNITS[u.x]),
    })
    resultLatex = show(x)
    answerLabel = 'x'
    resultNote = `Erst $${tShow(t)}$, dann $${show(x)}$.`
  } else if (ask === 'weg-b') {
    const w = v2 * (t - vals.t0)
    const show = (y: number) => T`${sTex(second)} = ${qtyLatex(y, u.x)}`
    const wrong = carry(
      [{ rule: 'phys-ein-anderer-koerper', value: v1 * t }, ...(delayed ? [{ rule: 'phys-ein-zeitversatz-vergessen', value: v2 * t }] : [])],
      tKept.map((k) => ({ rule: k.rule, value: v2 * (k.value - vals.t0) })),
    )
    const wc = valueChoices(rng, w, wrong, show, focus, { positive: true })
    if (wc.choices.length < 3) return null
    steps.push({
      id: 'strecke',
      title: 'Strecke',
      question: `Welche Strecke legt ${second.the} bis dahin zurück?`,
      choices: wc.choices,
      hint: `${cap(second.the)} ist nur ${delayed ? 'ab $t_0$' : 'die Zeit $t$'} mit der eigenen Geschwindigkeit unterwegs.`,
      explanation: {
        detailed: T`${cap(second.the)} ist ${delayed ? T`$t - t_0 = ${qtyLatex(t - vals.t0, u.t)}$` : T`$t = ${qtyLatex(t, u.t)}$`} lang unterwegs: $${sTex(second)} = ${s.v2} \cdot ${delayed ? '(t - t_0)' : 't'} = ${qtyLatex(w, u.x)}$.`,
        short: `$${show(w)}$`,
      },
      established: show(w),
      cards: [card],
      numeric: numericOf(w, wc.kept, u.x, FREE_UNITS[u.x]),
    })
    resultLatex = show(w)
    answerLabel = sTex(second)
    resultNote = `Erst $${tShow(t)}$, dann $${show(w)}$.`
  } else if (ask === 'fahrzeit') {
    const dt = t - vals.t0
    const show = (y: number) => timeShow(y, p.unit, 't - t_0')
    const wrong = carry(
      [
        { rule: 'phys-ein-falsche-uhr', value: t },
        { rule: 'phys-ein-zeitversatz-vorzeichen', value: t + vals.t0 },
      ],
      tKept.map((k) => ({ rule: k.rule, value: k.value - vals.t0 })),
    )
    const fc = valueChoices(rng, dt, wrong, show, focus, { positive: true })
    if (fc.choices.length < 3) return null
    steps.push({
      id: 'fahrzeit',
      title: 'Fahrzeit',
      question: `Wie lange ist ${second.the} ${c === 'spaeter' ? `ab ${p.mark!.dat}` : 'ab dem eigenen Start'} bis dahin unterwegs?`,
      choices: fc.choices,
      hint: `$t$ zählt ab ${zeroText}. ${cap(second.the)} kommt erst bei $t_0$ dazu.`,
      explanation: {
        detailed: T`Die Uhr läuft ab ${zeroText}; ${second.the} ist erst ab $t_0 = ${qtyLatex(vals.t0, u.t)}$ ${c === 'spaeter' ? `an ${p.mark!.dat}` : 'unterwegs'}: $t - t_0 = ${qtyLatex(t, u.t)} - ${qtyLatex(vals.t0, u.t)} = ${qtyLatex(dt, u.t)}$${kmh ? T`, also $${qtyLatex(dt * 60, 'min')}$` : ''}.`,
        short: `$${show(dt)}$`,
      },
      established: show(dt),
      cards: [card],
      numeric: numericOf(dt, fc.kept, u.t, FREE_UNITS[u.t]),
    })
    resultLatex = show(dt)
    answerLabel = 't - t_0'
    resultNote = `Erst $${tShow(t)}$ ab ${zeroText}, dann $${show(dt)}$.`
  }
  if (steps.some((st) => st.choices.length < 3)) return null
  if (ownFocus(2, focus) && !has(steps, focus!)) return null
  const xMeet = v1 * t
  return {
    task: {
      ref,
      instruction: toward ? 'Treffen' : 'Einholen',
      note: deepText(p, c, ask, first, second, g),
      steps,
      cards: [card, EINHOLEN_CARDS.treffen],
      answerLabel,
      resultLatex,
      ...(resultNote ? { resultNote } : {}),
      resultMotion: linearFigure(
        first,
        second,
        { v1, v2, s2: spec.s2(vals), sign: spec.sign, t0: vals.t0, ...(c === 'spaeter' ? { passing: true as const } : {}) },
        t,
        p.unit,
        `${first.the} und ${second.the} sind nach ${valueText(kmh ? t * 60 : t)} ${kmh ? 'min' : 's'} am selben Ort, ${valueText(xMeet)} ${u.x} vom Nullpunkt entfernt.`,
        undefined,
        c === 'spaeter' ? cap(p.mark!.dat.replace(/^(der|dem) /, '')) : 'Start',
      ),
    },
    form: `einholen:2:${c}:${ask}`,
    substance: p.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau: aus dem Stand anfahren

type StartMode = 'ampel' | 'vorsprung' | 'entgegen'

export type Starter = {
  readonly id: string
  readonly mode: StartMode
  // gleichförmig (c) und aus dem Stand (s)
  readonly c: Agent
  readonly s: Agent
  // Geschwindigkeiten von c in m/s (in km/h genau: mal 3,6); kmh: darf in km/h im Text stehen
  readonly speeds: readonly number[]
  readonly kmh: boolean
  readonly accels: readonly number[]
  // Ampel: späterer Start von s in s (0 erlaubt); vorsprung und entgegen: Abstand in m
  readonly delays?: readonly number[]
  readonly gaps?: readonly number[]
  // höchste glaubhafte Geschwindigkeit von s beim Treffen in m/s
  readonly vmax: number
  // Text mit {v}, {a}, {d}, {start}; Nullpunkt und Uhr im Text oder in zero (danach)
  readonly scene: string
  readonly zero: string
  // Ort des Nullpunkts mit „von“: „von der Ampel“
  readonly spot: string
}

export const STARTERS: readonly Starter[] = [
  {
    id: 'moped',
    mode: 'ampel',
    c: RADFAHRER,
    s: MOPED,
    speeds: [4, 5, 6, 7],
    kmh: true,
    accels: [1, 1.2, 1.5, 2],
    delays: [0, 1, 2, 3, 4],
    vmax: 12.5,
    scene: 'Ein Radfahrer fährt mit gleichbleibend {v} an einer Ampel vorbei, an der ein Moped wartet; ab diesem Augenblick zählt die Zeit $t$, der Nullpunkt der Achse liegt an der Ampel. {start} fährt das Moped aus dem Stand los und beschleunigt gleichmäßig mit {a} in dieselbe Richtung.',
    zero: '',
    spot: 'von der Ampel',
  },
  {
    id: 'polizei',
    mode: 'ampel',
    c: MOTORRAD,
    s: STREIFENWAGEN,
    speeds: [20, 25, 30],
    kmh: true,
    accels: [2.5, 3, 3.5, 4],
    delays: [0, 2, 3, 4, 5],
    vmax: 61,
    scene: 'Ein Motorrad fährt mit gleichbleibend {v} an einem Streifenwagen vorbei, der am Straßenrand steht; ab diesem Augenblick zählt die Zeit $t$, der Nullpunkt der Achse liegt am Streifenwagen. {start} fährt der Streifenwagen aus dem Stand los und beschleunigt gleichmäßig mit {a} hinterher.',
    zero: '',
    spot: 'vom Nullpunkt',
  },
  {
    id: 'ampel-lkw',
    mode: 'ampel',
    c: LKW,
    s: AUTO,
    speeds: [10, 12.5, 15, 20],
    kmh: true,
    accels: [2, 2.5, 3],
    delays: [0, 1, 1.5, 2],
    vmax: 28,
    scene: 'Ein Auto wartet an einer Ampel. Als sie grün wird, fährt gerade ein Lkw mit gleichbleibend {v} an ihm vorbei; ab diesem Augenblick zählt die Zeit $t$, der Nullpunkt der Achse liegt an der Ampel. {start} fährt das Auto aus dem Stand los und beschleunigt gleichmäßig mit {a}.',
    zero: '',
    spot: 'von der Ampel',
  },
  {
    id: 'bahnhof-ice',
    mode: 'ampel',
    c: GUETERZUG,
    s: ICE,
    speeds: [12.5, 15, 20, 25],
    kmh: true,
    accels: [0.5, 0.6, 0.75, 0.8],
    delays: [0, 5, 10, 15, 20],
    vmax: 70,
    scene: 'Ein ICE steht in einem Bahnhof. Auf dem Nachbargleis fährt ein Güterzug mit gleichbleibend {v} an der Spitze des ICE vorbei; ab diesem Augenblick zählt die Zeit $t$, dort liegt der Nullpunkt der Achse. {start} fährt der ICE aus dem Stand los und beschleunigt gleichmäßig mit {a} in dieselbe Richtung.',
    zero: '',
    spot: 'vom Nullpunkt',
  },
  {
    id: 'kreuzung-skater',
    mode: 'ampel',
    c: SKATER,
    s: RADFAHRERIN,
    speeds: [3, 3.5, 4, 4.5, 5],
    kmh: true,
    accels: [0.6, 0.8, 1, 1.2],
    delays: [0, 1, 2, 3],
    vmax: 11,
    scene: 'Eine Radfahrerin wartet an einer Kreuzung. Ein Inlineskater rollt mit gleichbleibend {v} an ihr vorbei; ab diesem Augenblick zählt die Zeit $t$, der Nullpunkt der Achse liegt an der Kreuzung. {start} fährt sie aus dem Stand los und beschleunigt gleichmäßig mit {a} in dieselbe Richtung.',
    zero: '',
    spot: 'von der Kreuzung',
  },
  {
    id: 'gepard',
    mode: 'vorsprung',
    c: HASE,
    s: GEPARD,
    speeds: [8, 9, 10],
    kmh: true,
    accels: [6, 7, 7.5, 8],
    gaps: [10, 12, 15, 18, 20],
    vmax: 31,
    scene: 'Ein Gepard entdeckt einen Hasen, der {d} vor ihm mit gleichbleibend {v} davonläuft. Der Gepard startet aus dem Stand und beschleunigt gleichmäßig mit {a} hinterher.',
    zero: 'Die Zeit $t$ zählt ab dem Start des Gepards; der Nullpunkt der Achse liegt an seinem Startpunkt.',
    spot: 'von seinem Startpunkt',
  },
  {
    id: 'hund',
    mode: 'vorsprung',
    c: JOGGERIN,
    s: HUND,
    speeds: [2.5, 3, 3.5],
    kmh: true,
    accels: [2, 2.5, 3, 4],
    gaps: [6, 8, 10, 12, 15],
    vmax: 14,
    scene: 'Eine Joggerin läuft mit gleichbleibend {v} an einem Hund vorbei, der auf einer Wiese sitzt. Als sie {d} weiter ist, rennt der Hund aus dem Stand los und beschleunigt gleichmäßig mit {a} hinter ihr her.',
    zero: 'Die Zeit $t$ zählt ab dem Start des Hundes; der Nullpunkt der Achse liegt an seinem Startpunkt.',
    spot: 'von seinem Startpunkt',
  },
  {
    id: 'bus',
    mode: 'vorsprung',
    c: RADFAHRERIN,
    s: BUS,
    speeds: [4, 5, 6],
    kmh: true,
    accels: [1, 1.2, 1.5],
    gaps: [10, 15, 20, 25, 30],
    vmax: 16.7,
    scene: 'Ein Bus fährt an einer Haltestelle aus dem Stand los und beschleunigt gleichmäßig mit {a}. Im selben Augenblick ist eine Radfahrerin schon {d} weiter und fährt mit gleichbleibend {v} in dieselbe Richtung.',
    zero: 'Die Zeit $t$ zählt ab dem Anfahren des Busses; der Nullpunkt der Achse liegt an der Haltestelle.',
    spot: 'von der Haltestelle',
  },
  {
    id: 'kreuzung-auto',
    mode: 'entgegen',
    c: RADFAHRER,
    s: AUTO,
    speeds: [4, 5, 6, 7],
    kmh: true,
    accels: [2, 2.5, 3],
    gaps: [50, 60, 80, 100, 120],
    vmax: 20,
    scene: 'Ein Auto fährt an einer Kreuzung aus dem Stand los und beschleunigt gleichmäßig mit {a}. Im selben Augenblick ist ein Radfahrer {d} entfernt und kommt ihm auf derselben Straße mit gleichbleibend {v} entgegen.',
    zero: 'Die Zeit $t$ zählt ab dem Anfahren; der Nullpunkt der Achse liegt an der Kreuzung, die Achse zeigt in Fahrtrichtung des Autos.',
    spot: 'von der Kreuzung',
  },
  {
    id: 'bahnhof-sbahn',
    mode: 'entgegen',
    c: GUETERZUG,
    s: SBAHN,
    speeds: [15, 20, 25],
    kmh: true,
    accels: [0.8, 1, 1.2],
    gaps: [400, 500, 600, 800, 1000],
    vmax: 34,
    scene: 'Eine S-Bahn fährt in einem Bahnhof aus dem Stand los und beschleunigt gleichmäßig mit {a}. Im selben Augenblick ist auf dem Nachbargleis ein Güterzug {d} entfernt und fährt ihr mit gleichbleibend {v} entgegen.',
    zero: 'Die Zeit $t$ zählt ab dem Anfahren; der Nullpunkt der Achse liegt am Bahnhof, die Achse zeigt in Fahrtrichtung der S-Bahn.',
    spot: 'vom Bahnhof',
  },
  {
    id: 'steg',
    mode: 'entgegen',
    c: RUDERBOOT,
    s: MOTORBOOT,
    speeds: [1.5, 2, 2.5, 3],
    kmh: true,
    accels: [0.8, 1, 1.5, 2],
    gaps: [40, 50, 60, 80],
    vmax: 15,
    scene: 'Ein Motorboot legt an einem Steg ab, fährt aus dem Stand los und beschleunigt gleichmäßig mit {a}. Im selben Augenblick ist ein Ruderboot {d} entfernt und kommt ihm mit gleichbleibend {v} entgegen.',
    zero: 'Die Zeit $t$ zählt ab dem Ablegen; der Nullpunkt der Achse liegt am Steg, die Achse zeigt in Fahrtrichtung des Motorboots.',
    spot: 'vom Steg',
  },
]

type StartAsk = 'zeit' | 'ort' | 'geschwindigkeit' | 'abstand'
const START_ASKS: Readonly<Record<StartMode, readonly StartAsk[]>> = {
  ampel: ['zeit', 'ort', 'geschwindigkeit', 'abstand'],
  vorsprung: ['zeit', 'ort', 'geschwindigkeit', 'abstand'],
  entgegen: ['zeit', 'ort', 'geschwindigkeit'],
}

// Treffen von c (c₀ + cv t) und s (h (t − τ)² ab τ): größere Lösung von h t² − (2 h τ + cv) t + h τ² − c₀ = 0, sonst NaN
export function meetRoot(c0: number, cv: number, h: number, tau: number): number {
  const r = quadRoots(h, -(2 * h * tau + cv), h * tau * tau - c0)
  return r && r[0] > tau + 1e-9 ? r[0] : Number.NaN
}

// Gleichung h t² + B t + C = 0 als LaTeX
const eqTex = (h: number, b: number, c: number) =>
  `$${termsLatex([
    { coef: h, power: 2 },
    { coef: b, power: 1 },
    { coef: c, power: 0 },
  ])} = 0$`

function startTask(rng: Rng, ref: TaskRef, focus: string | undefined, st: Starter, ask: StartAsk, useKmh: boolean): PhysCalc | null {
  const { c, s } = st
  const v = rng.pick(st.speeds)
  const a = rng.pick(st.accels)
  const tau = st.mode === 'ampel' ? rng.pick(st.delays!) : 0
  const d = st.mode === 'ampel' ? 0 : rng.pick(st.gaps!)
  const h = a / 2
  const c0 = d
  const cv = st.mode === 'entgegen' ? -v : v
  const t = meetRoot(c0, cv, h, tau)
  if (!(t > 0)) return null
  const vS = a * (t - tau)
  if (vS > st.vmax || t > 120) return null
  const vGiven = useKmh ? givenOf(Math.round(v * 3.6 * 1000) / 1000, 'km/h') : givenOf(v, 'm/s')
  const vText = givenLatex(vGiven.value, vGiven.unit)
  const aText = givenLatex(a, 'm/s^2')
  const start = tau === 0 ? 'Im selben Augenblick' : `$${givenLatex(tau, 's', 1)}$ später`
  const scene = st.scene.replace('{v}', `$${vText}$`).replace('{a}', `$${aText}$`).replace('{d}', `$${givenLatex(d, 'm')}$`).replace('{start}', start)
  const asks: Readonly<Record<StartAsk, string>> = {
    zeit: st.mode === 'entgegen' ? 'Nach welcher Zeit begegnen sie sich?' : `Nach welcher Zeit holt ${s.the} ${c.acc} ein?`,
    ort: st.mode === 'entgegen' ? `Wie weit ${st.spot} entfernt begegnen sie sich?` : `Wie weit ${st.spot} entfernt holt ${s.the} ${c.acc} ein?`,
    geschwindigkeit: `Wie schnell ist ${s.the} ${st.mode === 'entgegen' ? 'bei der Begegnung' : 'beim Einholen'}?`,
    abstand: `Wie groß wird der Abstand zwischen ${c.dat} und ${s.dat} höchstens, bevor ${s.the} ${c.acc} einholt?`,
  }
  const note = [scene, st.zero, asks[ask]].filter(Boolean).join(' ')
  const card = EINHOLEN_CARDS.anfahren
  const steps: GuidedStep[] = []
  // Ortsfunktionen mit Zahlen (SI, t in s)
  const hTex = coefLatex(h)
  const sFun = (hh: number, tt: number, sign = -1) => (tt === 0 ? T`${coefLatex(hh)}\,t^2` : T`${coefLatex(hh)}\,(t ${sign < 0 ? '-' : '+'} ${coefLatex(tt)})^2`)
  const cFun = (cc0: number, ccv: number) => termsLatex([{ coef: cc0, power: 0 }, { coef: ccv, power: 1 }])
  const pairOf = (cf: string, sf: string) => twoLines(T`${xs(c)}(t) = ${cf}`, T`${xs(s)}(t) = ${sf}`)
  const right1 = pairOf(cFun(c0, cv), sFun(h, tau))
  const conv = vGiven.convert !== ''
  const wrong1: { rule: string; content: string; f: () => number }[] = [
    { rule: 'phys-bew-halb-vergessen', content: pairOf(cFun(c0, cv), sFun(a, tau)), f: () => meetRoot(c0, cv, a, tau) },
    ...(conv
      ? [
          { rule: 'phys-bew-nicht-umgerechnet', content: pairOf(cFun(c0, Math.sign(cv) * vGiven.value), sFun(h, tau)), f: () => meetRoot(c0, Math.sign(cv) * vGiven.value, h, tau) },
          { rule: 'phys-bew-kmh-mal', content: pairOf(cFun(c0, Math.sign(cv) * vGiven.slips[0].si), sFun(h, tau)), f: () => meetRoot(c0, Math.sign(cv) * vGiven.slips[0].si, h, tau) },
        ]
      : []),
    ...(tau > 0
      ? [
          { rule: 'phys-ein-zeitversatz-vergessen', content: pairOf(cFun(c0, cv), sFun(h, 0)), f: () => meetRoot(c0, cv, h, 0) },
          { rule: 'phys-ein-zeitversatz-vorzeichen', content: pairOf(cFun(c0, cv), sFun(h, tau, 1)), f: () => meetRoot(c0, cv, h, -tau) },
        ]
      : []),
    ...(st.mode === 'vorsprung' ? [{ rule: 'phys-bew-startort', content: pairOf(cFun(0, cv), sFun(h, tau)), f: () => meetRoot(0, cv, h, tau) }] : []),
    ...(st.mode === 'entgegen'
      ? [
          { rule: 'phys-bew-vorzeichen', content: pairOf(cFun(c0, -cv), sFun(h, tau)), f: () => meetRoot(c0, -cv, h, tau) },
          { rule: 'phys-bew-startort', content: pairOf(cFun(0, cv), sFun(h, tau)), f: () => Number.NaN },
        ]
      : []),
  ]
  const choices1 = textChoices(rng, right1, wrong1, focus)
  // weitergerechnet werden nur Antworten, die wirklich zur Wahl standen (eine Regel kann mehrere haben)
  const shown1 = new Set(choices1.map((ch) => ch.content))
  steps.push({
    id: 'ortsfunktionen',
    title: 'Ortsfunktionen',
    question: T`Rechne in SI-Einheiten, $t$ in Sekunden. Welche Ortsfunktionen gelten${tau > 0 ? T` (für ${s.acc} ab $t = ${coefLatex(tau)}\,\mathrm{s}$)` : ''}?`,
    choices: choices1,
    hint: `${cap(c.the)}: $x = x_0 + v\\,t$ mit Vorzeichen. ${cap(s.the)} aus dem Stand: $x = \\frac{1}{2}\\,a\\,t^2$, ${tau > 0 ? 'aber erst ab dem eigenen Start: $t - t_0$ statt $t$.' : 'ab $t = 0$.'}`,
    explanation: {
      detailed: T`${conv ? `${vGiven.convert}. ` : ''}${cap(c.the)} bewegt sich gleichförmig${st.mode === 'entgegen' ? ' gegen die Achse' : ''}${c0 !== 0 ? T` und ist bei $t = 0$ schon bei $x = ${coefLatex(c0)}\,\mathrm{m}$` : ''}: $${xs(c)}(t) = ${cFun(c0, cv)}$. ${cap(s.the)} startet aus dem Stand mit $\frac{1}{2}\,a = ${hTex}\,\mathrm{m/s^2}$${tau > 0 ? T`, aber erst bei $t_0 = ${coefLatex(tau)}\,\mathrm{s}$; bis dahin steht ${s.the} bei $x = 0$` : ''}: $${xs(s)}(t) = ${sFun(h, tau)}$.`,
      short: right1,
    },
    established: T`${xs(c)}(t) = ${cFun(c0, cv)},\ ${xs(s)}(t) = ${sFun(h, tau)}`,
    cards: [card],
  })
  if (ask === 'abstand') return distanceTask(rng, ref, focus, st, { v, a, tau, h, c0, cv, t, vGiven, note, steps, useKmh })
  // Gleichung
  const B = -(2 * h * tau + cv)
  const C = h * tau * tau - c0
  const wrong2: { rule: string; content: string; h2?: number; b: number; c: number }[] = []
  if (st.mode === 'ampel' && tau > 0) {
    wrong2.push({ rule: 'phys-ein-binom', content: eqTex(h, -cv, -h * tau * tau), b: -cv, c: -h * tau * tau })
    wrong2.push({ rule: 'phys-ein-binom', content: eqTex(h, -(h * tau + cv), h * tau * tau), b: -(h * tau + cv), c: h * tau * tau })
    wrong2.push({ rule: 'phys-bew-umstellen-vorzeichen', content: eqTex(h, -(2 * h * tau - cv), C), b: -(2 * h * tau - cv), c: C })
  } else if (st.mode === 'ampel') {
    wrong2.push({ rule: 'phys-bew-umstellen-vorzeichen', content: eqTex(h, cv, 0), b: cv, c: 0 })
    wrong2.push({ rule: 'phys-bew-halb-vergessen', content: eqTex(a, -cv, 0), h2: a, b: -cv, c: 0 })
  } else {
    wrong2.push({ rule: 'phys-bew-umstellen-vorzeichen', content: eqTex(h, B, -C), b: B, c: -C })
    wrong2.push({ rule: 'phys-bew-umstellen-vorzeichen', content: eqTex(h, -B, C), b: -B, c: C })
    wrong2.push({ rule: 'phys-bew-startort', content: eqTex(h, B, 0), b: B, c: 0 })
  }
  const choices2 = textChoices(rng, eqTex(h, B, C), wrong2, focus)
  const shown2 = new Set(choices2.map((ch) => ch.content))
  steps.push({
    id: 'gleichung',
    title: 'Gleichsetzen',
    question: `Am Treffpunkt gilt $${xs(c)}(t) = ${xs(s)}(t)$. ${tau > 0 ? 'Multipliziere die Klammer aus und bring' : 'Bring'} alles auf eine Seite. Welche Gleichung ergibt sich?`,
    choices: choices2,
    hint: tau > 0 ? T`$(t - t_0)^2 = t^2 - 2\,t_0\,t + t_0^2$. Wer ein Glied auf die andere Seite bringt, dreht sein Vorzeichen um.` : 'Wer ein Glied auf die andere Seite bringt, dreht sein Vorzeichen um.',
    explanation: {
      detailed: T`$${sFun(h, tau)} = ${cFun(c0, cv)}$${tau > 0 ? T`; ausmultipliziert $${hTex}\,(t^2 - ${coefLatex(2 * tau)}\,t + ${coefLatex(tau * tau)})$` : ''}; alles auf die linke Seite: ${eqTex(h, B, C)}.`,
      short: eqTex(h, B, C),
    },
    established: eqTex(h, B, C).slice(1, -1),
    cards: [card],
  })
  const solved = rootsStep(rng, { a: h, b: B, c: C, v: 't', focus, card })
  if (!solved) return null
  steps.push(C === 0 ? { ...solved.step, hint: T`Ohne Glied ohne $t$ geht es schneller: $t$ ausklammern. Ein Produkt ist $0$, wenn ein Faktor $0$ ist.` } : solved.step)
  const [r1, r2] = solved.roots
  if (!near(r1, t)) return null
  // die andere Lösung: vor dem Start (Ampel: zwischen 0 und t₀ bzw. genau 0) oder negativ
  const otherRule = r2 < -1e-9 ? 'phys-quad-negative-zeit' : 'phys-ein-start-loesung'
  const carried: Wrong[] = [
    { rule: otherRule, value: r2 },
    { rule: 'phys-quad-nenner', value: 2 * r1 },
    { rule: 'phys-quad-minus-b', value: -r2 },
    // Fehler der ersten beiden Schritte weitergerechnet (nur die, die dort zur Wahl standen), sinnvolle Lösung > 0
    ...[
      ...wrong1.filter((w) => shown1.has(w.content)).map((w) => ({ rule: w.rule, value: w.f() })),
      ...wrong2.filter((w) => shown2.has(w.content)).map((w) => {
        const r = quadRoots(w.h2 ?? h, w.b, w.c)
        return { rule: w.rule, value: r ? r[0] : Number.NaN }
      }),
    ].filter((w) => w.value > 1e-9),
  ].filter((w) => Number.isFinite(w.value))
  const tShow = (x: number) => T`t = ${qtyLatex(x, 's')}`
  const pick = valueChoices(rng, t, carried, tShow, focus, { scale: t })
  if (pick.choices.length < 3) return null
  const otherText =
    otherRule === 'phys-quad-negative-zeit'
      ? T`Die negative Lösung $t_2 \approx ${qtyLatex(r2, 's')}$ läge vor dem Start; dort gilt die Parabel ${s.gen} noch nicht.`
      : r2 > 1e-9
        ? T`Die Lösung $t_2 \approx ${qtyLatex(r2, 's')}$ liegt vor $t_0$: Da steht ${s.the} noch; die Parabel $${sFun(h, tau)}$ beschreibt dort keine echte Bewegung.`
        : T`Die Lösung $t_2 = 0$ ist der Augenblick, in dem beide am Nullpunkt sind: Da fährt ${s.the} erst los, das ist kein Einholen.`
  steps.push({
    id: 'auswahl',
    title: 'Sinnvolle Lösung',
    question: `Welche Lösung ist die gesuchte Zeit?`,
    choices: pick.choices,
    hint: `Prüfe jede Lösung an der Situation: Fährt ${s.the} zu dieser Zeit schon?`,
    explanation: {
      detailed: T`Gesucht ist eine Zeit, zu der beide Ortsfunktionen wirklich gelten: $${tShow(t)}$. ${otherText}`,
      short: `$${tShow(t)}$`,
    },
    established: tShow(t),
    cards: [card],
    ...(ask === 'zeit' ? { numeric: numericOf(t, pick.kept, 's', FREE_UNITS.s) } : {}),
  })
  const tKept = shownKept(pick).filter((k) => !k.sameValue && k.value > tau + 1e-9)
  let resultLatex = tShow(t)
  let answerLabel = 't'
  let resultNote: string | undefined
  const x = c0 + cv * t
  if (ask === 'ort') {
    const show = (y: number) => T`x = ${qtyLatex(y, 'm')}`
    const wrong = carry(
      [
        ...(tau > 0 ? [{ rule: 'phys-ein-zeitversatz-vergessen', value: h * t * t }] : []),
        ...(st.mode === 'vorsprung' ? [{ rule: 'phys-bew-startort', value: v * t }] : []),
        ...(st.mode === 'entgegen' ? [{ rule: 'phys-ein-anderer-koerper', value: v * t }] : []),
      ],
      tKept.map((k) => ({ rule: k.rule, value: c0 + cv * k.value })),
    )
    const xc = valueChoices(rng, x, wrong, show, focus, { positive: true })
    if (xc.choices.length < 3) return null
    steps.push({
      id: 'ort',
      title: 'Treffpunkt',
      question: `Setze $t$ in eine Ortsfunktion ein: Wie weit ${st.spot} entfernt ist der Treffpunkt?`,
      choices: xc.choices,
      hint: tau > 0 ? `Beide Ortsfunktionen müssen dasselbe ergeben; bei ${s.dat} zählt $t - t_0$.` : `Beide Ortsfunktionen müssen dasselbe ergeben; die ${c.gen} ist die einfachere.`,
      explanation: {
        detailed: T`Mit dem ungerundeten $t$: $${xs(c)}(t) = ${cFun(c0, cv)} \approx ${qtyLatex(x, 'm')}$. Probe: $${xs(s)}(t) = ${sFun(h, tau)} \approx ${qtyLatex(h * (t - tau) ** 2, 'm')}$.`,
        short: `$${show(x)}$`,
      },
      established: show(x),
      cards: [card],
      numeric: numericOf(x, xc.kept, 'm', FREE_UNITS.m),
    })
    resultLatex = show(x)
    answerLabel = 'x'
    resultNote = `Erst $${tShow(t)}$, dann $${show(x)}$.`
  } else if (ask === 'geschwindigkeit') {
    const show = (y: number) => T`${vs(s)} = ${qtyLatex(y, 'm/s')}`
    const wrong = carry(
      [...(st.mode !== 'entgegen' ? [{ rule: 'phys-ein-gleich-schnell', value: v }] : []), ...(tau > 0 ? [{ rule: 'phys-ein-zeitversatz-vergessen', value: a * t }] : [])],
      tKept.map((k) => ({ rule: k.rule, value: a * (k.value - tau) })),
    )
    const vc = valueChoices(rng, vS, wrong, show, focus, { positive: true })
    if (vc.choices.length < 3) return null
    steps.push({
      id: 'geschwindigkeit',
      title: 'Geschwindigkeit',
      question: `Wie schnell ist ${s.the} ${st.mode === 'entgegen' ? 'bei der Begegnung' : 'beim Einholen'}?`,
      choices: vc.choices,
      hint: T`Aus dem Stand: $v = a\,t$, gezählt ab dem eigenen Start.`,
      explanation: {
        detailed: T`$${vs(s)} = ${tau > 0 ? T`a\,(t - t_0)` : T`a\,t`} = ${aText} \cdot ${qtyLatex(t - tau, 's')} =${qtyLatex(vS, 'm/s')}$${useKmh ? T`, also $${qtyLatex(vS * 3.6, 'km/h')}$` : ''}.${st.mode === 'ampel' && tau === 0 ? T` Genau doppelt so schnell wie ${c.the}: Beide legen in derselben Zeit denselben Weg zurück, also hat ${s.the} dieselbe mittlere Geschwindigkeit $\frac{0 + ${vs(s)}}{2} = ${vs(c)}$.` : ''}`,
        short: `$${show(vS)}$`,
      },
      established: show(vS),
      cards: [card],
      numeric: numericOf(vS, vc.kept, 'm/s', FREE_UNITS['m/s']),
    })
    resultLatex = show(vS)
    answerLabel = vs(s)
    resultNote = `Erst $${tShow(t)}$, dann $${show(vS)}$.`
  }
  if (steps.some((x2) => x2.choices.length < 3)) return null
  if (ownFocus(3, focus) && !has(steps, focus!)) return null
  return {
    task: {
      ref,
      instruction: st.mode === 'entgegen' ? 'Treffen' : 'Einholen',
      note,
      steps,
      cards: [card, EINHOLEN_CARDS.orte],
      answerLabel,
      resultLatex,
      ...(resultNote ? { resultNote } : {}),
      resultMotion: startFigure(st, { v: cv, c0, h, tau, t }, `${s.the} ${st.mode === 'entgegen' ? `begegnet ${c.dat}` : `holt ${c.acc} ein`} nach ${valueText(t)} s, ${valueText(x)} m vom Nullpunkt entfernt; ${s.the} ist dann ${valueText(vS)} m/s schnell.`),
    },
    form: `einholen:3:${st.mode}:${ask}${st.mode === 'ampel' ? (tau > 0 ? ':spaeter' : ':gleich') : ''}${useKmh ? ':kmh' : ''}`,
    substance: st.id,
  }
}

function startFigure(st: Starter, m: { readonly v: number; readonly c0: number; readonly h: number; readonly tau: number; readonly t: number }, words: string): MotionFigure {
  const end = m.t * 1.2
  const pc = chainPieces({ t: 0, x: m.c0 }, [{ duration: end, v: m.v }])
  const ps = chainPieces({ t: 0, x: 0 }, [...(m.tau > 0 ? [{ duration: m.tau, v: 0 }] : []), { duration: end - m.tau, v: 0, a: 2 * m.h }])
  const marks = [{ at: 0, label: 'Start' }, ...(m.c0 !== 0 ? [{ at: m.c0, label: `${valueText(m.c0)} m` }] : [])]
  return pairFigure({
    first: { agent: st.c, pieces: pc },
    second: { agent: st.s, pieces: ps },
    meet: { t: m.t, x: m.c0 + m.v * m.t },
    unit: 'si',
    marks,
    words,
    caption: st.mode === 'entgegen' ? CAPTION_START_AGAINST : CAPTION_START,
    accel: true,
  })
}

// größter Abstand: wenn beide gleich schnell sind
function distanceTask(
  rng: Rng,
  ref: TaskRef,
  focus: string | undefined,
  st: Starter,
  o: { v: number; a: number; tau: number; h: number; c0: number; cv: number; t: number; vGiven: Given; note: string; steps: GuidedStep[]; useKmh: boolean },
): PhysCalc | null {
  const { c, s } = st
  const { v, a, tau, c0, h, steps } = o
  const card = EINHOLEN_CARDS.anfahren
  const startText = tau > 0 ? T`$t = t_0$: wenn ${s.the} losfährt` : T`$t = 0$: beim Anfahren`
  const right = T`$${vs(s)} = ${vs(c)}$: wenn beide gleich schnell sind`
  steps.push({
    id: 'bedingung',
    title: 'Bedingung',
    question: `Wann ist der Abstand zwischen beiden am größten?`,
    choices: textChoices(
      rng,
      right,
      [
        { rule: 'phys-ein-abstand-treffpunkt', content: T`$${xs(s)} = ${xs(c)}$: wenn beide am selben Ort sind` },
        { rule: 'phys-ein-abstand-start', content: startText },
      ],
      focus,
    ),
    hint: `Solange ${c.the} schneller ist, wächst der Abstand. Wann hört das auf?`,
    explanation: {
      detailed: T`Ist ${c.the} schneller, wächst der Abstand; ist ${s.the} schneller, schrumpft er. Am größten ist er dazwischen, wenn beide gleich schnell sind: $${vs(s)} = ${vs(c)}$. Am selben Ort sind sie erst beim Einholen, da ist der Abstand $0$.`,
      short: right,
    },
    established: T`${vs(s)} = ${vs(c)}`,
    cards: [card],
  })
  const ts = tau + v / a
  const tShow = (x: number) => T`t = ${qtyLatex(x, 's')}`
  const conv = o.vGiven.convert !== ''
  const tWrong: Wrong[] = [
    ...(tau > 0 ? [{ rule: 'phys-ein-zeitversatz-vergessen', value: v / a }] : []),
    { rule: 'phys-bew-kehrwert', value: tau + a / v },
    { rule: 'phys-bew-mal-statt-geteilt', value: tau + a * v },
    { rule: 'phys-ein-abstand-treffpunkt', value: o.t },
    ...(conv ? [{ rule: 'phys-bew-nicht-umgerechnet', value: tau + o.vGiven.value / a }] : []),
  ]
  const tc = valueChoices(rng, ts, tWrong, tShow, focus, { positive: true })
  if (tc.choices.length < 3) return null
  steps.push({
    id: 'zeitpunkt',
    title: 'Zeitpunkt',
    question: T`Aus $${vs(s)} = ${tau > 0 ? T`a\,(t - t_0)` : T`a\,t`}$ und $${vs(s)} = ${vs(c)}$: Wann sind beide gleich schnell?`,
    choices: tc.choices,
    hint: T`Löse $${tau > 0 ? T`a\,(t - t_0)` : T`a\,t`} = ${vs(c)}$ nach $t$ auf.`,
    explanation: {
      detailed: tau > 0 ? T`$t = t_0 + \frac{${vs(c)}}{a} = ${qtyLatex(tau, 's')} + \frac{${qtyLatex(v, 'm/s')}}{${givenLatex(a, 'm/s^2')}} = ${qtyLatex(ts, 's')}$.` : T`$t = \frac{${vs(c)}}{a} = \frac{${qtyLatex(v, 'm/s')}}{${givenLatex(a, 'm/s^2')}} = ${qtyLatex(ts, 's')}$.`,
      short: `$${tShow(ts)}$`,
    },
    established: tShow(ts),
    cards: [card],
  })
  const gap = c0 + v * ts - h * (ts - tau) ** 2
  const show = (x: number) => T`\Delta x = ${qtyLatex(x, 'm')}`
  const gWrong = carry(
    [...(c0 !== 0 ? [{ rule: 'phys-bew-startort', value: gap - c0 }] : []), { rule: 'phys-bew-halb-vergessen', value: c0 + v * ts - a * (ts - tau) ** 2 }, { rule: 'phys-ein-nur-einer', value: c0 + v * ts }],
    shownKept(tc)
      .filter((k) => !k.sameValue)
      .map((k) => ({ rule: k.rule, value: c0 + v * k.value - h * Math.max(0, k.value - tau) ** 2 })),
  ).filter((w) => w.value >= 0)
  const gc = valueChoices(rng, gap, gWrong, show, focus)
  if (gc.choices.length < 3) return null
  steps.push({
    id: 'abstand',
    title: 'Größter Abstand',
    question: `Setze diese Zeit in beide Ortsfunktionen ein: Wie groß ist der Abstand dann?`,
    choices: gc.choices,
    hint: `Abstand = Ort ${c.gen} minus Ort ${s.gen}, beide zur selben Zeit.`,
    explanation: {
      detailed: T`$\Delta x = ${xs(c)}(t) - ${xs(s)}(t) = ${qtyLatex(c0 + v * ts, 'm')} - ${qtyLatex(h * (ts - tau) ** 2, 'm')} = ${qtyLatex(gap, 'm')}$.`,
      short: `$${show(gap)}$`,
    },
    established: show(gap),
    cards: [card],
    numeric: numericOf(gap, gc.kept, 'm', FREE_UNITS.m),
  })
  if (steps.some((x) => x.choices.length < 3)) return null
  if (ownFocus(3, focus) && !has(steps, focus!)) return null
  return {
    task: {
      ref,
      instruction: 'Einholen',
      note: o.note,
      steps,
      cards: [card, EINHOLEN_CARDS.orte],
      answerLabel: T`\Delta x`,
      resultLatex: show(gap),
      resultNote: `Erst $${tShow(ts)}$ (beide gleich schnell), dann $${show(gap)}$.`,
      resultMotion: startFigure(st, { v: o.cv, c0, h, tau, t: o.t }, `Der Abstand ist nach ${valueText(ts)} s am größten, ${valueText(gap)} m; ${s.the} holt ${c.acc} nach ${valueText(o.t)} s ein.`),
    },
    form: `einholen:3:${st.mode}:abstand${st.mode === 'ampel' ? (tau > 0 ? ':spaeter' : ':gleich') : ''}${o.useKmh ? ':kmh' : ''}`,
    substance: st.id,
  }
}

// ---------------------------------------------------------------- Fahrplan (Klausurniveau, nur geführt)

type PlanAsk = 'uhrzeit' | 'ort'

function planTask(rng: Rng, ref: TaskRef, focus: string | undefined, p: Pair, ask: PlanAsk): PhysCalc | null {
  const tt = p.timetable!
  const c: Config = p.mode === 'treffen' ? 'treffen-spaeter' : 'spaeter'
  const spec = CONFIGS[c]
  const { first, second, v1: v1s, v2: v2s } = rolesOf(p, c)
  const v1 = rng.pick(v1s)
  const v2 = rng.pick(v2s)
  const d = c === 'spaeter' ? 0 : rng.pick(tt.gaps)
  const tauMin = rng.pick([6, 9, 12, 15, 18, 21, 24, 30, 36, 45])
  const c1 = 3 * rng.int(6 * 20, 19 * 20)
  const c2 = c1 + tauMin
  const tau = tauMin / 60
  const vals: Vals = { v1, v2, d, t0: tau }
  if (c === 'spaeter' && !(v2 > v1 * 1.15)) return null
  const t = spec.t(vals)
  if (!(t > tau * 1.2) || !fewDecimals(t * 60, 0) || t > 3) return null
  const s: Syms = { v1: vs(first), v2: vs(second) }
  const g = { d: givenLatex(d, 'km'), v1: givenLatex(v1, 'km/h'), v2: givenLatex(v2, 'km/h') }
  const toward = p.mode === 'treffen'
  const text = toward
    ? `${first.who} verlässt ${tt.from} um ${clockText(c1)} und fährt gleichmäßig mit $${g.v1}$ in Richtung ${tt.to}, das $${g.d}$ entfernt liegt. Um ${clockText(c2)} verlässt ${low(second.who)} ${tt.to} und fährt ${first.dat} gleichmäßig mit $${g.v2}$ entgegen.`
    : `${first.who} verlässt ${tt.from} um ${clockText(c1)} und fährt gleichmäßig mit $${g.v1}$ in Richtung ${tt.to}. Um ${clockText(c2)} verlässt ${low(second.who)} ${tt.from} auf derselben Strecke und fährt gleichmäßig mit $${g.v2}$ hinterher.`
  const asks: Readonly<Record<PlanAsk, string>> = {
    uhrzeit: toward ? 'Um wie viel Uhr begegnen sie sich?' : `Um wie viel Uhr holt ${second.the} ${first.acc} ein?`,
    ort: toward ? `Wie weit von ${tt.from} entfernt begegnen sie sich?` : `Wie weit von ${tt.from} entfernt holt ${second.the} ${first.acc} ein?`,
  }
  const card = EINHOLEN_CARDS.orte
  const steps: GuidedStep[] = []
  const right0 = T`$t_0 = ${tauMin}\,\mathrm{min} = ${givenNumber(tau, 3)}\,\mathrm{h}$`
  steps.push({
    id: 'zeitversatz',
    title: 'Späterer Start',
    question: `Die Zeit $t$ zählt ab ${clockText(c1)}, in Stunden. Bei welchem $t_0$ fährt ${second.the} los?`,
    choices: textChoices(
      rng,
      right0,
      [
        { rule: 'phys-zeit-dezimal', content: T`$t_0 = ${tauMin}\,\mathrm{min} = ${givenNumber(tauMin / 100, 3)}\,\mathrm{h}$` },
        { rule: 'phys-bew-startzeit', content: T`$t_0 = ${givenNumber(c2 / 60, 3)}\,\mathrm{h}$` },
      ],
      focus,
    ),
    hint: 'Zähle die Minuten von Abfahrt zu Abfahrt und teile durch 60.',
    explanation: {
      detailed: T`Von ${clockText(c1)} bis ${clockText(c2)} sind es $${tauMin}\,\mathrm{min}$, also $t_0 = \frac{${tauMin}}{60}\,\mathrm{h} = ${givenNumber(tau, 3)}\,\mathrm{h}$. Eingesetzt wird diese Zeitspanne, nicht die Uhrzeit.`,
      short: right0,
    },
    established: T`t_0 = ${givenNumber(tau, 3)}\,\mathrm{h}`,
    cards: [card],
  })
  const t0Tex = T`${givenNumber(tau, 3)}\,\mathrm{h}`
  const x1 = T`${xs(first)}(t) = ${givenNumber(v1)}\,${KMH} \cdot t`
  const x2Num = (sign: '-' | '+', shift: '-' | '+' | null, start = true) => {
    const motion = shift === null ? T`${givenNumber(v2)}\,${KMH} \cdot t` : T`${givenNumber(v2)}\,${KMH} \cdot (t ${shift} ${t0Tex})`
    return start ? T`${givenNumber(d)}\,\mathrm{km} ${sign} ${motion}` : motion
  }
  const pairTex = (x2: string) => twoLines(x1, T`${xs(second)}(t) = ${x2}`)
  const rightF = toward ? x2Num('-', '-') : x2Num('+', '-', false)
  const wrongF = toward
    ? [
        { rule: 'phys-ein-zeitversatz-vergessen', content: pairTex(x2Num('-', null)) },
        { rule: 'phys-ein-zeitversatz-vorzeichen', content: pairTex(x2Num('-', '+')) },
        { rule: 'phys-bew-vorzeichen', content: pairTex(x2Num('+', '-')) },
      ]
    : [
        { rule: 'phys-ein-zeitversatz-vergessen', content: pairTex(x2Num('+', null, false)) },
        { rule: 'phys-ein-zeitversatz-vorzeichen', content: pairTex(x2Num('+', '+', false)) },
      ]
  const choicesF = textChoices(rng, pairTex(rightF), wrongF, focus)
  steps.push({
    id: 'ortsfunktionen',
    title: 'Ortsfunktionen',
    question: `Die Achse zeigt von ${tt.from} ${toward ? `nach ${tt.to}` : 'in Fahrtrichtung'}, ihr Nullpunkt liegt in ${tt.from}. Welche Ortsfunktionen gelten (in $\\mathrm{km}$ und $\\mathrm{h}$)?`,
    choices: choicesF,
    hint: `${cap(second.the)} fährt erst ab $t_0$: In ${possDatF(second)} Ortsfunktion steht $t - t_0$.`,
    explanation: {
      detailed: T`${cap(first.the)} startet bei $t = 0$ im Nullpunkt: $${x1}$. ${cap(second.the)} startet bei $t_0 = ${t0Tex}$ ${toward ? T`in ${tt.to}, also bei $x = ${g.d}$, und fährt gegen die Achse` : T`ebenfalls im Nullpunkt`}: $${xs(second)}(t) = ${rightF}$.`,
      short: pairTex(rightF),
    },
    established: T`${x1},\ ${xs(second)}(t) = ${rightF}`,
    cards: [card],
  })
  const shown = new Set([...steps.flatMap((st) => st.choices.map((ch) => ch.errorRuleId))])
  const tShow = (x: number) => timeShow(x, 'kmh')
  const tAlts = spec.tAlts(s, v1 > v2)
  const tWrong: Wrong[] = [
    ...spec.x2Alts(s).filter((w) => shown.has(w.rule)).map((w) => ({ rule: w.rule, value: w.f(vals) })),
    ...(shown.has('phys-zeit-dezimal') ? [{ rule: 'phys-zeit-dezimal', value: spec.t({ ...vals, t0: tauMin / 100 }) }] : []),
    ...tAlts.filter((w) => w.rule.startsWith('phys-ein-relativ') || w.rule === 'phys-ein-falsche-uhr').map((w) => ({ rule: w.rule, value: w.f(vals) })),
  ]
  const tc = valueChoices(rng, t, tWrong, tShow, focus, { positive: true })
  if (tc.choices.length < 3) return null
  const t0Plain = givenNumber(tau, 3)
  const plainEq = toward ? T`${givenNumber(v1)}\,t = ${givenNumber(d)} - ${givenNumber(v2)}\,(t - ${t0Plain})` : T`${givenNumber(v1)}\,t = ${givenNumber(v2)}\,(t - ${t0Plain})`
  steps.push({
    id: 'treffzeit',
    title: 'Gleichsetzen',
    question: `Setze die Orte gleich und löse nach $t$ auf: Nach welcher Zeit $t$ sind beide am selben Ort?`,
    choices: tc.choices,
    hint: 'Klammer ausmultiplizieren, alle Glieder mit $t$ auf eine Seite, $t$ ausklammern.',
    explanation: {
      detailed: T`$${plainEq}$ (Zahlen in $\mathrm{km}$ und $\mathrm{h}$) ergibt $${spec.tTex(s)} = ${qtyLatex(t, 'h')}$, also $${qtyLatex(t * 60, 'min')}$ nach ${clockText(c1)}.`,
      short: `$${tShow(t)}$`,
    },
    established: tShow(t),
    cards: [card],
  })
  const tKept = shownKept(tc).filter((k) => !k.sameValue && k.value > 0)
  let resultLatex: string
  let answerLabel: string
  if (ask === 'uhrzeit') {
    const at = (x: number) => clockText(c1 + Math.round(x * 60))
    const right = `um ${at(t)}`
    const decimal = Math.floor(t) * 60 + Math.round((t - Math.floor(t)) * 100)
    const wrong = [
      { rule: 'phys-ein-falsche-uhr', content: `um ${clockText(c2 + Math.round(t * 60))}` },
      ...(Math.round((t - Math.floor(t)) * 100) < 60 && Math.abs(decimal - t * 60) > 0.5 ? [{ rule: 'phys-zeit-dezimal', content: `um ${clockText(c1 + decimal)}` }] : []),
      ...tKept.filter((k) => k.rule !== 'phys-ein-falsche-uhr' && k.rule !== 'phys-zeit-dezimal').map((k) => ({ rule: k.rule, content: `um ${at(k.value)}` })),
    ].filter((w) => w.content !== right)
    const choices = textChoices(rng, right, wrong, focus)
    steps.push({
      id: 'uhrzeit',
      title: 'Uhrzeit',
      question: asks.uhrzeit,
      choices,
      hint: `$t$ zählt ab ${clockText(c1)}: Rechne $t$ in Minuten um und zähle sie zu dieser Uhrzeit dazu.`,
      explanation: {
        detailed: T`$t = ${qtyLatex(t, 'h')} = ${qtyLatex(t * 60, 'min')}$ nach ${clockText(c1)}: ${right}. Die Uhr läuft ab der ersten Abfahrt, nicht ab der zweiten.`,
        short: right,
      },
      established: T`\text{${right}}`,
      cards: [card],
    })
    resultLatex = T`\text{${right}}`
    answerLabel = T`\text{Uhrzeit}`
  } else {
    const x = v1 * t
    const show = (y: number) => T`x = ${qtyLatex(y, 'km')}`
    const wrong = carry([{ rule: 'phys-ein-anderer-koerper', value: v2 * (t - tau) }], tKept.map((k) => ({ rule: k.rule, value: v1 * k.value })))
    const xc = valueChoices(rng, x, wrong, show, focus, { positive: true })
    if (xc.choices.length < 3) return null
    steps.push({
      id: 'ort',
      title: 'Treffpunkt',
      question: asks.ort,
      choices: xc.choices,
      hint: `Setze $t$ in die Ortsfunktion ${first.gen} ein.`,
      explanation: {
        detailed: T`$x = ${givenNumber(v1)}\,${KMH} \cdot ${qtyLatex(t, 'h')} = ${qtyLatex(x, 'km')}$ von ${tt.from}.`,
        short: `$${show(x)}$`,
      },
      established: show(x),
      cards: [card],
      numeric: numericOf(x, xc.kept, 'km', FREE_UNITS.km),
    })
    resultLatex = show(x)
    answerLabel = 'x'
  }
  if (steps.some((x2) => x2.choices.length < 3)) return null
  if (focus && FAHRPLAN_RULES.includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: toward ? 'Treffen nach Fahrplan' : 'Einholen nach Fahrplan',
      note: `${text} ${asks[ask]}`,
      steps,
      cards: [card],
      answerLabel,
      resultLatex,
      resultNote: `Nach $${tShow(t)}$, gezählt ab ${clockText(c1)}.`,
      resultMotion: linearFigure(first, second, { v1, v2, s2: spec.s2(vals), sign: spec.sign, t0: tau }, t, 'kmh', `${first.the} und ${second.the} sind um ${clockText(c1 + Math.round(t * 60))} am selben Ort, ${valueText(v1 * t)} km von ${tt.from} entfernt.`, c1),
    },
    form: `fahrplan:3:${p.mode}:${ask}`,
    substance: p.id,
  }
}

// ---------------------------------------------------------------- Rechenarten

function pickBasic(rng: Rng, ref: TaskRef, focus: string | undefined, sub?: string): PhysCalc | null {
  const [pairId, askSub] = (sub ?? '').split(':')
  const p = PAIRS.find((x) => x.id === pairId) ?? rng.pick(PAIRS)
  const ask = (BASIC_ASKS as readonly string[]).includes(askSub) ? (askSub as BasicAsk) : rng.pick(BASIC_ASKS)
  return basicTask(rng, ref, focus, p, ask)
}

function pickDeep(rng: Rng, ref: TaskRef, focus: string | undefined, sub?: string): PhysCalc | null {
  const [pairId, cSub, askSub] = (sub ?? '').split(':')
  const p = PAIRS.find((x) => x.id === pairId) ?? rng.pick(PAIRS)
  const configs: readonly Config[] = p.mode === 'treffen' ? ['treffen', 'treffen-spaeter'] : ['vorsprung', 'spaeter']
  const c = (configs as readonly string[]).includes(cSub) ? (cSub as Config) : rng.pick(configs)
  const asks = DEEP_ASKS[c]
  const ask = (asks as readonly string[]).includes(askSub) ? (askSub as DeepAsk) : rng.pick(asks)
  return deepTask(rng, ref, focus, p, c, ask)
}

function pickStart(rng: Rng, ref: TaskRef, focus: string | undefined, sub?: string): PhysCalc | null {
  const [stId, askSub, kmhSub] = (sub ?? '').split(':')
  const st = STARTERS.find((x) => x.id === stId) ?? rng.pick(STARTERS)
  const asks = START_ASKS[st.mode]
  const ask = (asks as readonly string[]).includes(askSub) ? (askSub as StartAsk) : rng.pick(asks)
  const useKmh = kmhSub ? kmhSub === 'kmh' : st.kmh && rng.chance(0.6)
  return startTask(rng, ref, focus, st, ask, useKmh)
}

// Versuche: ohne Fokus eine Situation, dann neue Zahlen (jede Situation gleich oft); mit Fokus auch andere Situationen
function attempt(focus: string | undefined, sub: string | undefined, build: (sub: string | undefined) => PhysCalc | null, fix: () => string): PhysCalc | null {
  if (sub) return retry(() => build(sub))
  if (!focus) {
    const fixed = fix()
    return retry(() => build(fixed))
  }
  for (let i = 0; i < 300; i++) {
    const calc = build(undefined)
    if (calc) return calc
  }
  return null
}

function einholenTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const f = ownFocus(level, focus) ? focus : undefined
  if (level === 1) return attempt(f, sub, (x) => pickBasic(rng, ref, focus, x), () => `${rng.pick(PAIRS).id}:${rng.pick(BASIC_ASKS)}`)
  if (level === 2)
    return attempt(f, sub, (x) => pickDeep(rng, ref, focus, x), () => {
      const p = rng.pick(PAIRS)
      const c = rng.pick(p.mode === 'treffen' ? (['treffen', 'treffen-spaeter'] as const) : (['vorsprung', 'spaeter'] as const))
      return `${p.id}:${c}:${rng.pick(DEEP_ASKS[c])}`
    })
  return attempt(f, sub, (x) => pickStart(rng, ref, focus, x), () => {
    const st = rng.pick(STARTERS)
    return `${st.id}:${rng.pick(START_ASKS[st.mode])}:${st.kmh && rng.chance(0.6) ? 'kmh' : 'ms'}`
  })
}

const PLAN_PAIRS = PAIRS.filter((p) => p.timetable)

function fahrplanTask(rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const own = focus !== undefined && FAHRPLAN_RULES.includes(focus)
  const build = (x: string | undefined) => {
    const [pairId, askSub] = (x ?? '').split(':')
    const p = PLAN_PAIRS.find((q) => q.id === pairId) ?? rng.pick(PLAN_PAIRS)
    const ask: PlanAsk = askSub === 'ort' || askSub === 'uhrzeit' ? askSub : rng.pick(['uhrzeit', 'ort'] as const)
    return planTask(rng, ref, focus, p, ask)
  }
  return attempt(own ? focus : undefined, sub, build, () => `${rng.pick(PLAN_PAIRS).id}:${rng.pick(['uhrzeit', 'ort'] as const)}`)
}

export const EINHOLEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'einholen',
    part: PART,
    weights: { 1: 1, 2: 1, 3: 0.75 },
    errors: [...new Set([...EINHOLEN_LEVEL_RULES[1], ...EINHOLEN_LEVEL_RULES[2], ...EINHOLEN_LEVEL_RULES[3]])],
    free: true,
    generate: (level, rng, ref, focus) => einholenTask(level, rng, ref, focus),
    example: (level, rng, sub) => einholenTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'fahrplan',
    part: PART,
    weights: { 3: 0.25 },
    errors: [...FAHRPLAN_RULES],
    generate: (_level, rng, ref, focus) => fahrplanTask(rng, ref, focus),
    example: (_level, rng, sub) => fahrplanTask(rng, { level: 3, seed: 0 }, undefined, sub),
  },
]
