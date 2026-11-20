import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { parseDecimal } from '../../rational.ts'
import { type MotionBody, type MotionFigure, chainPieces, clockText, givenLatex, givenNumber, preciseRat, qtyLatex, shownValue, unitTex } from '../motion.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { type PhysCalc, type PhysGenerator, type WrongValue, physChoices } from './shared.ts'

// Baustein „Gleichförmige Bewegung“ der Tätigkeit „Bewegungen“ (M10 Schritt 2a-1, docs/PHYSIK.md „Bewegungen geradeaus“),
// zwei Rechenarten mit dem Rechenweg der Vorlesung (docs/PLAN-M10.md, „Rechnungen, geführt“):
// - „gleichfoermig“: Strecke, Zeit oder Geschwindigkeit bei gleichbleibender Geschwindigkeit. Grundlagen: Formel wählen und
//   einsetzen, Einheiten passen schon. Vertiefung: Formel wählen, allgemein umstellen, in SI umrechnen und einsetzen.
//   Klausurniveau: Kilometer und Uhrzeiten auf einer Achse (Ortsfunktion x(t) = x₀ + v·t mit Vorzeichen, Zeitspanne aus
//   Uhrzeiten, Startort und Startzeit).
// - „mittlere-geschwindigkeit“: Fahrt in Abschnitten, mittlere Geschwindigkeit = Verschiebung durch Gesamtzeit. Grundlagen:
//   Strecken und Zeiten gegeben. Vertiefung: Strecken und Geschwindigkeiten, auch mit Pause. Klausurniveau: Hin- und
//   Rückweg (mittlere Geschwindigkeit und mittleres Tempo) oder die nötige Geschwindigkeit auf dem Rest der Strecke.
// Bild „Bewegung abspielen“ (motion.ts) beim Ergebnis. Typische Fehler aus PHYSIK.md: km/h nicht umgerechnet, Mittelwert der
// Geschwindigkeiten statt Verschiebung durch Gesamtzeit, Wartezeit vergessen, Startzeit übersehen; dazu Vorzeichen gegen die
// Achse, Startort vergessen, falsch umgestellt.

const T = String.raw
const PART = 'gleichfoermig'

export const BEWEGUNG_CARDS = {
  gleichfoermig: 'phys-gleichfoermig',
  ort: 'phys-ortsfunktion',
  mittel: 'phys-mittlere-geschwindigkeit',
} as const

// Zahl mit drei gültigen Ziffern als Text („21,0“) für Beschriftungen im Bild
export const valueText = (x: number) => givenNumber(Number(x.toPrecision(3)), 3).replace('{,}', ',')
// Kommazahl als Bruch, auch kleine Werte mit zwölf gültigen Ziffern (für Toleranz und freien Modus); ab 10¹⁵ über die
// Zehnerpotenz (seit Schritt 3a-3: Kräfte zwischen Himmelskörpern, x.toFixed versagt ab 10²¹)
export const toRat = (x: number) => (Math.abs(x) >= 1e15 ? preciseRat(x) : parseDecimal(x.toFixed(Math.min(20, Math.max(9, 12 - Math.floor(Math.log10(Math.abs(x) || 1))))))!)
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

// ---------------------------------------------------------------- Situationen

// Einheiten der Angaben in Grundlagen: zueinander passend (km/h mit km und h, m/s mit m und s, mm/s mit mm und s)
type Kind = 'kmh' | 'ms' | 'mms'
const UNITS: Readonly<Record<Kind, { readonly v: string; readonly s: string; readonly t: string }>> = {
  kmh: { v: 'km/h', s: 'km', t: 'h' },
  ms: { v: 'm/s', s: 'm', t: 's' },
  mms: { v: 'mm/s', s: 'mm', t: 's' },
}

export type Mover = {
  readonly id: string
  // „Ein Lkw“ (Satzanfang) und „der Lkw“ (im Satz)
  readonly who: string
  readonly the: string
  readonly verb: string
  readonly where: string
  readonly body: MotionBody
  readonly kind: Kind
  // Geschwindigkeiten in der Einheit der Art (km/h, m/s, mm/s)
  readonly speeds: readonly number[]
  // Pause als Satz, @ für „der Lkw“, # für die Dauer; ohne Angabe keine Pause
  readonly pause?: string
  // nur in Grundlagen (sehr kleine Geschwindigkeiten)
  readonly basicOnly?: true
  // kann umkehren (Hin- und Rückweg)
  readonly back?: true
}

export const MOVERS: readonly Mover[] = [
  { id: 'lkw', who: 'Ein Lkw', the: 'der Lkw', verb: 'fährt', where: 'auf der Autobahn', body: 'vehicle', kind: 'kmh', speeds: [72, 76, 80, 84, 88], pause: 'Danach macht @ # Pause.', back: true },
  { id: 'ice', who: 'Ein ICE', the: 'der ICE', verb: 'fährt', where: 'auf einer Schnellfahrstrecke', body: 'vehicle', kind: 'kmh', speeds: [200, 220, 240, 250, 280, 300], pause: 'Danach hält @ # in einem Bahnhof.' },
  { id: 'radfahrerin', who: 'Eine Radfahrerin', the: 'die Radfahrerin', verb: 'fährt', where: 'auf einem Radweg', body: 'person', kind: 'kmh', speeds: [14, 16, 18, 20, 22, 24], pause: 'Danach macht @ # Pause.', back: true },
  { id: 'wanderer', who: 'Ein Wanderer', the: 'der Wanderer', verb: 'geht', where: 'auf einem Feldweg', body: 'person', kind: 'kmh', speeds: [3.6, 4, 4.2, 4.5, 4.8, 5], pause: 'Danach rastet @ #.', back: true },
  { id: 'frachtschiff', who: 'Ein Frachtschiff', the: 'das Schiff', verb: 'fährt', where: 'auf einem Fluss', body: 'vehicle', kind: 'kmh', speeds: [12, 14, 15, 16, 18, 20], pause: 'Danach liegt @ # an einer Schleuse.', back: true },
  { id: 'flugzeug', who: 'Ein Verkehrsflugzeug', the: 'das Flugzeug', verb: 'fliegt', where: 'in Reiseflughöhe', body: 'vehicle', kind: 'kmh', speeds: [780, 800, 840, 860, 900] },
  { id: 'traktor', who: 'Ein Traktor', the: 'der Traktor', verb: 'fährt', where: 'auf einer Landstraße', body: 'vehicle', kind: 'kmh', speeds: [20, 24, 25, 30, 32, 36, 40], pause: 'Danach wartet @ # an einer Baustelle.', back: true },
  { id: 'linienbus', who: 'Ein Linienbus', the: 'der Bus', verb: 'fährt', where: 'durch die Stadt', body: 'vehicle', kind: 'kmh', speeds: [24, 30, 36, 40, 45], pause: 'Danach hält @ # an einer Haltestelle.' },
  { id: 'regionalzug', who: 'Ein Regionalzug', the: 'der Zug', verb: 'fährt', where: 'zwischen zwei Städten', body: 'vehicle', kind: 'kmh', speeds: [80, 90, 100, 110, 120], pause: 'Danach hält @ # in einem Bahnhof.' },
  { id: 'laeuferin', who: 'Eine Läuferin', the: 'die Läuferin', verb: 'läuft', where: 'auf einer Laufbahn', body: 'person', kind: 'ms', speeds: [3.2, 3.5, 4, 4.5, 5], pause: 'Danach bleibt @ # stehen.', back: true },
  { id: 'paket', who: 'Ein Paket', the: 'das Paket', verb: 'fährt', where: 'auf einem Förderband', body: 'object', kind: 'ms', speeds: [0.25, 0.4, 0.5, 0.6, 0.8, 1.2], pause: 'Danach hält das Band # an.' },
  { id: 'drohne', who: 'Eine Drohne', the: 'die Drohne', verb: 'fliegt', where: 'über einem Feld', body: 'object', kind: 'ms', speeds: [5, 6, 8, 10, 12, 15], pause: 'Danach schwebt @ # an einer Stelle.', back: true },
  { id: 'ruderboot', who: 'Ein Ruderboot', the: 'das Boot', verb: 'fährt', where: 'auf einem See', body: 'vehicle', kind: 'ms', speeds: [2.5, 3, 3.5, 4, 4.5], pause: 'Danach liegt @ # still.', back: true },
  { id: 'schwimmer', who: 'Ein Schwimmer', the: 'der Schwimmer', verb: 'krault', where: 'im Schwimmbecken', body: 'person', kind: 'ms', speeds: [1.2, 1.4, 1.5, 1.6, 1.8], pause: 'Danach ruht sich @ # am Beckenrand aus.', back: true },
  { id: 'laufkatze', who: 'Die Laufkatze eines Hallenkrans', the: 'die Laufkatze', verb: 'fährt', where: 'unter der Hallendecke', body: 'object', kind: 'ms', speeds: [0.4, 0.5, 0.6, 0.8, 0.9, 1.25], pause: 'Danach hält @ #.', back: true },
  { id: 'inlineskater', who: 'Ein Inlineskater', the: 'der Inlineskater', verb: 'rollt', where: 'auf einem Radweg', body: 'person', kind: 'ms', speeds: [4, 4.5, 5, 5.5, 6], pause: 'Danach macht @ # Pause.', back: true },
  { id: 'schnecke', who: 'Eine Weinbergschnecke', the: 'die Schnecke', verb: 'kriecht', where: 'über eine Mauer', body: 'object', kind: 'mms', speeds: [1.2, 1.5, 2, 2.5], basicOnly: true },
  { id: 'ameise', who: 'Eine Ameise', the: 'die Ameise', verb: 'läuft', where: 'über einen Tisch', body: 'object', kind: 'mms', speeds: [8, 10, 12, 15, 20], basicOnly: true },
]

// Fahrten mit Kilometerangaben und Uhrzeiten (Klausurniveau)
export type Route = {
  readonly id: string
  readonly who: string
  readonly the: string
  // „er“, „sie“, „es“
  readonly pron: string
  readonly verb: string
  readonly road: string
  readonly body: MotionBody
  readonly speeds: readonly number[]
}

export const ROUTES: readonly Route[] = [
  { id: 'lkw', who: 'Ein Lkw', the: 'der Lkw', pron: 'er', verb: 'fährt', road: 'auf der Autobahn', body: 'vehicle', speeds: [72, 76, 78, 80, 84, 86, 88, 90] },
  { id: 'reisebus', who: 'Ein Reisebus', the: 'der Bus', pron: 'er', verb: 'fährt', road: 'auf der Autobahn', body: 'vehicle', speeds: [80, 84, 88, 90, 96, 100] },
  { id: 'wohnmobil', who: 'Ein Wohnmobil', the: 'das Wohnmobil', pron: 'es', verb: 'fährt', road: 'auf der Autobahn', body: 'vehicle', speeds: [86, 90, 94, 96, 100, 104] },
  { id: 'auto', who: 'Ein Auto', the: 'das Auto', pron: 'es', verb: 'fährt', road: 'auf einer Bundesstraße', body: 'vehicle', speeds: [60, 64, 66, 70, 74, 76, 80] },
  { id: 'gueterzug', who: 'Ein Güterzug', the: 'der Güterzug', pron: 'er', verb: 'fährt', road: 'auf einer Bahnstrecke', body: 'vehicle', speeds: [56, 60, 64, 70, 72, 80, 90] },
  { id: 'regionalzug', who: 'Ein Regionalzug', the: 'der Zug', pron: 'er', verb: 'fährt', road: 'auf einer Bahnstrecke', body: 'vehicle', speeds: [90, 96, 100, 110, 120] },
  { id: 'frachtschiff', who: 'Ein Frachtschiff', the: 'das Schiff', pron: 'es', verb: 'fährt', road: 'auf einem Fluss mit Kilometertafeln am Ufer', body: 'vehicle', speeds: [12, 14, 15, 16, 18, 20] },
  { id: 'radfahrer', who: 'Ein Radfahrer', the: 'der Radfahrer', pron: 'er', verb: 'fährt', road: 'auf einem Radweg mit Kilometersteinen', body: 'person', speeds: [14, 16, 18, 20, 22, 24, 26] },
  { id: 'motorrad', who: 'Eine Motorradfahrerin', the: 'die Motorradfahrerin', pron: 'sie', verb: 'fährt', road: 'auf einer Bundesstraße', body: 'vehicle', speeds: [64, 70, 76, 80, 84, 90] },
]

// ---------------------------------------------------------------- Antworten mit Zahlen

export type Wrong = {
  readonly rule: string
  readonly value: number
  // Antwort als Text mit Formeln (sonst der Wert)
  readonly content?: string
  // gleicher Wert, aber falsche Einheit: zählt nicht als Zahl (nur geführt)
  readonly sameValue?: true
}

// Antworten mit Zahlen: falsche Werte mindestens 6 % neben der Lösung und 3 % auseinander (wie in Chemie), gemessen an den
// angezeigten Werten und an scale (Orte: an der zurückgelegten Strecke, sonst am Betrag der Lösung). Leer, wenn zu wenige
// übrig bleiben, damit der Aufrufer neu zieht.
export function valueChoices(rng: Rng, correct: number, wrong: readonly Wrong[], show: (x: number) => string, focus: string | undefined, opts: { readonly content?: string; readonly scale?: number; readonly positive?: true } = {}): { choices: Choice[]; kept: Wrong[] } {
  const scale = opts.scale ?? Math.abs(correct)
  const far = (a: number, b: number, share: number) => (scale < 1e-12 ? Math.abs(shownValue(a) - shownValue(b)) > 1e-9 : Math.abs(shownValue(a) - shownValue(b)) >= share * scale)
  const kept: Wrong[] = []
  for (const w of wrong) {
    if (!Number.isFinite(w.value) || (opts.positive && !(w.value > 0))) continue
    // seit 3b-1: ein winziger Wert stünde als „0“ da (valueLatex), wäre also nicht der Wert seines Fehlers
    if (w.value !== 0 && Math.abs(w.value) < 1e-12) continue
    if (w.sameValue) {
      kept.push(w)
      continue
    }
    if (far(w.value, correct, 0.06) && kept.every((k) => k.sameValue || far(w.value, k.value, 0.03))) kept.push(w)
  }
  const right = { key: show(correct), content: opts.content ?? `$${show(correct)}$` }
  const values: WrongValue[] = kept.map((w) => ({ rule: w.rule, key: `${show(w.value)}${w.sameValue ? `:${w.rule}` : ''}`, content: w.content ?? `$${show(w.value)}$`, value: toRat(w.value) }))
  return { choices: physChoices(rng, right, values, focus), kept }
}

// Antworten als Formeln oder Sätze (ohne Zahlen)
export function textChoices(rng: Rng, correct: string, wrong: readonly { rule: string; content: string }[], focus: string | undefined): Choice[] {
  return physChoices(rng, { key: correct, content: correct }, wrong.map((w) => ({ rule: w.rule, key: w.content, content: w.content })), focus)
}

// Zahl für den freien Modus: richtiger Wert und die Werte der typischen Fehler (ohne die mit gleichem Wert)
export function numericOf(correct: number, kept: readonly Wrong[], u: string, options: readonly string[] | null, tolerance?: { share: number; absolute: number }) {
  return physNumeric(
    toRat(correct),
    kept.filter((w) => !w.sameValue).map((w) => ({ rule: w.rule, value: toRat(w.value) })),
    unitTex(u),
    { ...(options ? { units: unitChoices(u, options) } : {}), ...(tolerance ? { tolerance } : {}) },
  )
}

export const FREE_UNITS: Readonly<Record<string, readonly string[]>> = {
  s: ['s', 'min', 'h', 'm'],
  h: ['h', 'min', 's', 'km'],
  min: ['min', 's', 'h', 'm'],
  m: ['m', 'km', 'cm', 'm/s'],
  km: ['km', 'm', 'km/h'],
  mm: ['mm', 'cm', 'm', 'mm/s'],
  'm/s': ['m/s', 'km/h', 'm'],
  'km/h': ['km/h', 'm/s', 'km'],
  'mm/s': ['mm/s', 'cm/s', 'm/s', 'mm'],
  // seit Schritt 2a-2: Beschleunigung
  'm/s^2': ['m/s^2', 'm/s', 's'],
}

// ---------------------------------------------------------------- Formeln der gleichförmigen Bewegung

type Sym = 's' | 't' | 'v'

// gesuchte Größe aus den beiden anderen: richtig, Kehrwert, mal statt geteilt
const SOLVE: Readonly<Record<Sym, { right: string; inverse: string; swapped: string; accel: string }>> = {
  s: { right: T`s = v \cdot t`, inverse: T`s = \frac{t}{v}`, swapped: T`s = \frac{v}{t}`, accel: T`s = \frac{1}{2}\,a\,t^2` },
  t: { right: T`t = \frac{s}{v}`, inverse: T`t = \frac{v}{s}`, swapped: T`t = s \cdot v`, accel: T`t = \sqrt{\frac{2s}{a}}` },
  v: { right: T`v = \frac{s}{t}`, inverse: T`v = \frac{t}{s}`, swapped: T`v = s \cdot t`, accel: T`v = a \cdot t` },
}

type Vals = { readonly s: number; readonly t: number; readonly v: number }
const solveRight = (w: Sym, x: Vals) => (w === 's' ? x.v * x.t : w === 't' ? x.s / x.v : x.s / x.t)
const solveInverse = (w: Sym, x: Vals) => (w === 's' ? x.t / x.v : w === 't' ? x.v / x.s : x.t / x.s)
const solveSwapped = (w: Sym, x: Vals) => (w === 's' ? x.v / x.t : w === 't' ? x.s * x.v : x.s * x.t)

const SYM_NAME: Readonly<Record<Sym, string>> = { s: 'die Strecke', t: 'die Zeit', v: 'die Geschwindigkeit' }
const SYM_DATIVE: Readonly<Record<Sym, string>> = { s: 'der Strecke', t: 'der Zeit', v: 'der Geschwindigkeit' }

const GLEICH_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-bew-formel-beschleunigt', 'phys-bew-mal-statt-geteilt', 'phys-bew-kehrwert', 'phys-bew-einheit-ergebnis'],
  2: ['phys-bew-formel-beschleunigt', 'phys-bew-mal-statt-geteilt', 'phys-bew-kehrwert', 'phys-bew-nicht-umgerechnet', 'phys-bew-kmh-mal', 'phys-zeit-dezimal', 'phys-vorsatz-falsch', 'phys-bew-einheit-ergebnis'],
  3: ['phys-bew-vorzeichen', 'phys-bew-startort', 'phys-zeit-dezimal', 'phys-bew-startzeit', 'phys-bew-kehrwert', 'phys-bew-differenz-vertauscht', 'phys-bew-ort-statt-verschiebung', 'phys-bew-einheit-ergebnis'],
  4: [],
  5: [],
}

// Text der Aufgabe: Satz mit den Angaben und die Frage
function plainText(m: Mover, w: Sym, given: { s?: string; t?: string; v?: string }): string {
  if (w === 't') return `${m.who} ${m.verb} ${m.where} gleichmäßig mit $${given.v}$. Wie lange braucht ${m.the} für $${given.s}$?`
  if (w === 's') return `${m.who} ${m.verb} ${m.where} $${given.t}$ lang gleichmäßig mit $${given.v}$. Wie weit kommt ${m.the} in dieser Zeit?`
  return `${m.who} ${m.verb} ${m.where} gleichmäßig und legt dabei in $${given.t}$ eine Strecke von $${given.s}$ zurück. Wie schnell ist ${m.the}?`
}

const formulaStepL1 = (rng: Rng, w: Sym, focus: string | undefined): GuidedStep => {
  const f = SOLVE[w]
  return {
    id: 'formel',
    title: 'Formel wählen',
    question: `Welche Formel liefert ${SYM_NAME[w]}?`,
    choices: textChoices(
      rng,
      `$${f.right}$`,
      [
        { rule: 'phys-bew-kehrwert', content: `$${f.inverse}$` },
        { rule: 'phys-bew-mal-statt-geteilt', content: `$${f.swapped}$` },
        { rule: 'phys-bew-formel-beschleunigt', content: `$${f.accel}$` },
      ],
      focus,
    ),
    hint: T`Gleichförmig heißt: Die Geschwindigkeit bleibt gleich, es gibt keine Beschleunigung. Prüfe bei jeder Formel die Einheit: Kommt ${SYM_NAME[w]} heraus?`,
    explanation: {
      detailed: T`Bei gleichbleibender Geschwindigkeit gilt $s = v \cdot t$: In jeder Sekunde kommt der Körper gleich weit. Nach ${SYM_DATIVE[w]} aufgelöst: $${f.right}$. Die Einheit passt: ${w === 's' ? T`$\mathrm{\frac{m}{s}} \cdot \mathrm{s} = \mathrm{m}$` : w === 't' ? T`$\frac{\mathrm{m}}{\mathrm{m/s}} = \mathrm{s}$` : T`$\frac{\mathrm{m}}{\mathrm{s}}$`}.`,
      short: `$${f.right}$`,
    },
    established: f.right,
    cards: [BEWEGUNG_CARDS.gleichfoermig],
  }
}

// Figur einer gleichförmigen Fahrt vom Nullpunkt aus (Grundlagen und Vertiefung): in den Einheiten der Rechnung, lange Zeiten
// in Minuten
function plainFigure(m: Mover, x: Vals, units: { s: string; t: string; v: string }): MotionFigure {
  let tUnit = units.t
  let vFactor = 1
  let T0 = x.t
  let v = x.v
  if (units.t === 'h' && x.t <= 1) {
    tUnit = 'min'
    T0 = x.t * 60
    v = x.v / 60
    vFactor = 60
  } else if (units.t === 's' && x.t > 300) {
    tUnit = 'min'
    T0 = x.t / 60
    v = x.v * 60
    vFactor = 1 / 60
  }
  return {
    body: m.body,
    name: m.the,
    pieces: chainPieces({ t: 0, x: 0 }, [{ duration: T0, v }]),
    xUnit: units.s,
    tUnit,
    vUnit: units.v,
    vFactor,
    marks: [
      { at: 0, label: 'Start' },
      { at: x.s, label: `${valueText(x.s)} ${units.s}` },
    ],
    words: `Bewegung abspielen: ${m.the} bewegt sich gleichmäßig ${valueText(x.s)} ${units.s} weit in ${valueText(x.t)} ${units.t}.`,
    caption: T`Die $x$-$t$-Kurve ist eine Gerade: In gleichen Zeiten kommt ${m.the} gleich weit. Im $v$-$t$-Diagramm bleibt $v$ gleich; die Fläche darunter ist die Strecke.`,
  }
}

const TIMES: Readonly<Record<Kind, readonly number[]>> = {
  kmh: [0.25, 0.5, 0.75, 1.25, 1.5, 2, 2.5, 3],
  ms: [6, 8, 12, 15, 20, 24, 30, 40, 45, 50, 60, 75, 90, 120],
  mms: [20, 30, 40, 45, 60, 80, 90, 120],
}

export const fewDecimals = (x: number, d: number) => Math.abs(x * 10 ** d - Math.round(x * 10 ** d)) < 1e-6

function pickMover(rng: Rng, level: Level, sub: string | undefined, filter: (m: Mover) => boolean = () => true): Mover {
  const pool = MOVERS.filter((m) => (level === 1 || !m.basicOnly) && filter(m))
  return pool.find((m) => m.id === sub) ?? rng.pick(pool)
}

// Grundlagen: zwei Schritte, Einheiten passen
function plainBasic(rng: Rng, ref: TaskRef, focus: string | undefined, sub?: string): PhysCalc | null {
  const [moverId, wantedSub] = (sub ?? '').split(':')
  const m = pickMover(rng, 1, moverId || undefined, (x) => focus !== 'phys-bew-einheit-ergebnis' || x.kind === 'kmh')
  const units = UNITS[m.kind]
  const w: Sym = (['s', 't', 'v'] as const).find((x) => x === wantedSub) ?? (focus === 'phys-bew-einheit-ergebnis' ? 't' : rng.pick(['s', 't', 'v'] as const))
  const v = rng.pick(m.speeds)
  const t = rng.pick(TIMES[m.kind])
  const s = v * t
  if (!fewDecimals(s, 3)) return null
  const x: Vals = { s, t, v }
  const given = { s: givenLatex(s, units.s, 3), t: givenLatex(t, units.t), v: givenLatex(v, units.v) }
  const result = solveRight(w, x)
  const u = units[w]
  const show = (y: number) => T`${w} = ${qtyLatex(y, u)}`
  const wrong: Wrong[] = [
    { rule: 'phys-bew-kehrwert', value: solveInverse(w, x) },
    { rule: 'phys-bew-mal-statt-geteilt', value: solveSwapped(w, x) },
    // km durch km/h als Minuten gelesen
    ...(w === 't' && m.kind === 'kmh' ? [{ rule: 'phys-bew-einheit-ergebnis', value: result, content: T`$t = ${qtyLatex(result, 'min')}$`, sameValue: true as const }] : []),
  ]
  const { choices, kept } = valueChoices(rng, result, wrong, show, focus)
  if (choices.length < 3) return null
  const inserted =
    w === 's' ? T`s = ${given.v} \cdot ${given.t}` : w === 't' ? T`t = \frac{${given.s}}{${given.v}}` : T`v = \frac{${given.s}}{${given.t}}`
  const unitNote = w === 't' && m.kind === 'kmh' ? T` Die Kilometer kürzen sich, übrig bleiben Stunden.` : ''
  const steps: GuidedStep[] = [
    formulaStepL1(rng, w, focus),
    {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: `Setze ein: Wie groß ist ${SYM_NAME[w]}?`,
      choices,
      hint: T`Setze die Werte mit ihren Einheiten in $${SOLVE[w].right}$ ein und rechne die Einheiten mit.`,
      explanation: { detailed: T`$${inserted} = ${qtyLatex(result, u)}$.${unitNote}`, short: `$${show(result)}$` },
      established: show(result),
      cards: [BEWEGUNG_CARDS.gleichfoermig],
      numeric: numericOf(result, kept, u, FREE_UNITS[u]),
    },
  ]
  if (focus && GLEICH_LEVEL_RULES[1].includes(focus) && !steps.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  return {
    task: {
      ref,
      instruction: 'Gleichförmige Bewegung',
      note: plainText(m, w, given),
      steps,
      cards: [BEWEGUNG_CARDS.gleichfoermig],
      answerLabel: w,
      resultLatex: show(result),
      resultMotion: plainFigure(m, { s, t, v }, units),
    },
    form: `gleichfoermig:1:${w}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Vertiefung: Einheiten umrechnen

// Angabe einer Größe in einer Einheit mit Umrechnung in SI und den typischen Fehlern beim Umrechnen
export type Given = {
  readonly value: number
  readonly unit: string
  readonly si: number
  // Umrechnung als Text mit Formel (leer, wenn schon SI)
  readonly convert: string
  // falsch umgerechnet: Regel und Wert in SI
  readonly slips: readonly { readonly rule: string; readonly si: number }[]
}

const SI_UNIT: Readonly<Record<Sym, string>> = { s: 'm', t: 's', v: 'm/s' }

function givenOf(value: number, u: string): Given {
  const text = givenLatex(value, u, 3)
  const approx = (si: number, siUnit: string) => (Math.abs(shownValue(si) - si) < 1e-9 * Math.max(1, Math.abs(si)) ? '=' : T`\approx`) + T` ${qtyLatex(si, siUnit)}`
  switch (u) {
    case 'km/h': {
      const si = value / 3.6
      return { value, unit: u, si, convert: T`$${text} = \frac{${givenNumber(value)}}{3{,}6}\,\mathrm{m/s} ${approx(si, 'm/s')}$`, slips: [{ rule: 'phys-bew-kmh-mal', si: value * 3.6 }] }
    }
    case 'km':
      return { value, unit: u, si: value * 1000, convert: T`$${text} = ${qtyLatex(value * 1000, 'm')}$`, slips: [{ rule: 'phys-vorsatz-falsch', si: value * 100 }] }
    case 'cm':
      return { value, unit: u, si: value / 100, convert: T`$${text} = ${qtyLatex(value / 100, 'm')}$`, slips: [{ rule: 'phys-vorsatz-falsch', si: value / 10 }] }
    case 'min':
      return { value, unit: u, si: value * 60, convert: T`$${text} = ${givenNumber(value)} \cdot 60\,\mathrm{s} = ${qtyLatex(value * 60, 's')}$`, slips: [{ rule: 'phys-zeit-dezimal', si: value * 100 }] }
    default:
      return { value, unit: u, si: value, convert: '', slips: [] }
  }
}

// Wert in SI mit Einheit für das Einsetzen (gegebene SI-Werte so, wie sie dastehen)
const siLatex = (g: Given, siUnit: string) => (g.convert === '' ? givenLatex(g.value, g.unit, 3) : qtyLatex(g.si, siUnit))

// Vertiefung: Formel wählen, umstellen, in SI einsetzen
function plainDeeper(rng: Rng, ref: TaskRef, focus: string | undefined, sub?: string): PhysCalc | null {
  const [moverId, wantedSub] = (sub ?? '').split(':')
  const m = pickMover(rng, 2, moverId || undefined, (x) => (focus !== 'phys-bew-kmh-mal' && focus !== 'phys-bew-einheit-ergebnis') || x.kind === 'kmh')
  const forcedWanted: Sym | undefined =
    focus === 'phys-zeit-dezimal' ? rng.pick(['s', 'v'] as const) : focus === 'phys-bew-einheit-ergebnis' ? 't' : focus === 'phys-vorsatz-falsch' || focus === 'phys-bew-kehrwert' ? rng.pick(['t', 'v'] as const) : undefined
  const w: Sym = (['s', 't', 'v'] as const).find((x) => x === wantedSub) ?? forcedWanted ?? rng.pick(['s', 't', 'v'] as const)
  const fast = m.kind === 'kmh' ? m.speeds[0] >= 10 : m.speeds[0] >= 2
  const vTrue = rng.pick(m.speeds)
  // Angaben: Geschwindigkeit in der Einheit der Art, Strecke in m, km oder cm, Zeit in min (oder s)
  let gv: Given | null = null
  let gs: Given | null = null
  let gt: Given | null = null
  if (w !== 'v') gv = givenOf(vTrue, m.kind === 'kmh' ? 'km/h' : 'm/s')
  const vSi = m.kind === 'kmh' ? vTrue / 3.6 : vTrue
  if (w === 't') {
    // Strecke so, dass die Zeit zwischen etwa 20 s und 2 h liegt
    const tTarget = rng.pick([24, 36, 45, 50, 75, 90, 150, 240, 420, 600, 900, 1500, 2400, 4800])
    const sSi = vSi * tTarget
    if (sSi >= 2000 || (m.kind === 'ms' && fast && rng.chance(0.4))) gs = givenOf(Number((sSi / 1000).toPrecision(2)), 'km')
    else if (sSi < 20) gs = givenOf(Math.round(sSi * 100), 'cm')
    else gs = givenOf(Number(sSi.toPrecision(2)), 'm')
  }
  if (w === 's' || w === 'v') {
    const minutes = rng.pick(m.kind === 'kmh' && m.speeds[0] >= 200 ? [2.5, 4, 5, 6, 8, 12, 15, 20] : [0.5, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 12, 15])
    gt = givenOf(minutes, 'min')
    if (w === 'v') {
      const sSi = vSi * minutes * 60
      gs = sSi >= 1000 ? givenOf(Number((sSi / 1000).toPrecision(2)), 'km') : sSi < 20 ? givenOf(Math.round(sSi * 100), 'cm') : givenOf(Number(sSi.toPrecision(2)), 'm')
    }
  }
  const raw: Vals = { s: gs?.value ?? 0, t: gt?.value ?? 0, v: gv?.value ?? 0 }
  const si: Vals = { s: gs?.si ?? 0, t: gt?.si ?? 0, v: gv?.si ?? 0 }
  const givens = [gs, gt, gv].filter((g): g is Given => g !== null)
  if (givens.every((g) => g.convert === '')) return null
  const result = solveRight(w, si)
  const u = SI_UNIT[w]
  if (!(result > 0) || !Number.isFinite(result)) return null
  // falsch umgestellt darf nicht zufällig dasselbe ergeben (etwa mal statt geteilt bei v = 1 m/s, also 3,6 km/h)
  if (w !== 's' && [solveInverse(w, si), solveSwapped(w, si)].some((y) => Math.abs(y - result) <= 0.01 * result)) return null
  // Einsetzen mit Werten in SI: Bruch bzw. Produkt mit Einheiten
  const expr = (vals: { s?: string; t?: string; v?: string }) => (w === 's' ? T`${vals.v} \cdot ${vals.t}` : w === 't' ? T`\frac{${vals.s}}{${vals.v}}` : T`\frac{${vals.s}}{${vals.t}}`)
  const siTex = { s: gs ? siLatex(gs, 'm') : '', t: gt ? siLatex(gt, 's') : '', v: gv ? siLatex(gv, 'm/s') : '' }
  const rawTex = { s: gs ? givenLatex(gs.value, gs.unit, 3) : '', t: gt ? givenLatex(gt.value, gt.unit) : '', v: gv ? givenLatex(gv.value, gv.unit) : '' }
  const line = (vals: { s?: string; t?: string; v?: string }, y: number) => T`$${w} = ${expr(vals)} ${Math.abs(shownValue(y) - y) < 1e-9 * Math.max(1, Math.abs(y)) ? '=' : T`\approx`} ${qtyLatex(y, u)}$`
  const wrong: Wrong[] = []
  // nicht umgerechnet: die Zahlen, wie sie dastehen
  const rawResult = solveRight(w, raw)
  // Kilometer mit Kilometern pro Stunde passen zueinander: Das Ergebnis stimmt dann in Stunden, falsch ist nur die Einheit
  const consistent = w === 't' && gs?.unit === 'km' && gv?.unit === 'km/h'
  wrong.push({ rule: consistent ? 'phys-bew-einheit-ergebnis' : 'phys-bew-nicht-umgerechnet', value: rawResult, content: line(rawTex, rawResult) })
  for (const [sym, g] of [['s', gs], ['t', gt], ['v', gv]] as const) {
    if (!g) continue
    for (const slip of g.slips) {
      const vals: Vals = { s: sym === 's' ? slip.si : si.s, t: sym === 't' ? slip.si : si.t, v: sym === 'v' ? slip.si : si.v }
      const y = solveRight(w, vals)
      const tex = qtyLatex(slip.si, SI_UNIT[sym])
      wrong.push({ rule: slip.rule, value: y, content: line({ s: sym === 's' ? tex : siTex.s, t: sym === 't' ? tex : siTex.t, v: sym === 'v' ? tex : siTex.v }, y) })
    }
  }
  // falsch umgestellt, mit richtig umgerechneten Werten
  if (w !== 's') wrong.push({ rule: 'phys-bew-kehrwert', value: solveInverse(w, si), content: T`$${w} = ${w === 't' ? T`\frac{${siTex.v}}{${siTex.s}}` : T`\frac{${siTex.t}}{${siTex.s}}`} \approx ${qtyLatex(solveInverse(w, si), u)}$` })
  const { choices, kept } = valueChoices(rng, result, wrong, (y) => T`${w} = ${qtyLatex(y, u)}`, focus, { content: line(siTex, result) })
  if (choices.length < 3) return null
  const steps: GuidedStep[] = []
  steps.push({
    id: 'formel',
    title: 'Formel wählen',
    question: 'Welche Formel beschreibt die Bewegung?',
    choices: textChoices(
      rng,
      T`$s = v \cdot t$`,
      [
        { rule: 'phys-bew-formel-beschleunigt', content: T`$s = \frac{1}{2}\,a\,t^2$` },
        { rule: 'phys-bew-mal-statt-geteilt', content: T`$s = \frac{v}{t}$` },
        { rule: 'phys-bew-formel-beschleunigt', content: T`$v = a \cdot t$` },
      ],
      focus,
    ),
    hint: 'Gleichförmig heißt: Die Geschwindigkeit bleibt gleich. Welche Formel kommt ohne Beschleunigung aus? Prüfe auch die Einheit.',
    explanation: {
      detailed: T`Bei gleichbleibender Geschwindigkeit wächst die Strecke gleichmäßig mit der Zeit: $s = v \cdot t$. Formeln mit $a$ gehören zum Beschleunigen und Bremsen; hier ist $a = 0$.`,
      short: T`$s = v \cdot t$`,
    },
    established: T`s = v \cdot t`,
    cards: [BEWEGUNG_CARDS.gleichfoermig],
  })
  if (w !== 's') {
    const f = SOLVE[w]
    steps.push({
      id: 'umstellen',
      title: 'Allgemein umstellen',
      question: T`Stelle $s = v \cdot t$ nach $${w}$ um.`,
      choices: textChoices(rng, `$${f.right}$`, [{ rule: 'phys-bew-kehrwert', content: `$${f.inverse}$` }, { rule: 'phys-bew-mal-statt-geteilt', content: `$${f.swapped}$` }], focus),
      hint: 'Erst allgemein umstellen, Zahlen kommen zuletzt. Teile beide Seiten durch die Größe, die beim Gesuchten als Faktor steht.',
      explanation: {
        detailed: T`$s = v \cdot t$ auf beiden Seiten durch $${w === 't' ? 'v' : 't'}$ teilen: $${f.right}$. Probe mit den Einheiten: ${w === 't' ? T`$\frac{\mathrm{m}}{\mathrm{m/s}} = \mathrm{s}$` : T`$\frac{\mathrm{m}}{\mathrm{s}}$`} passt.`,
        short: `$${f.right}$`,
      },
      established: f.right,
      cards: [BEWEGUNG_CARDS.gleichfoermig],
    })
  }
  const conversions = givens.filter((g) => g.convert !== '').map((g) => g.convert)
  steps.push({
    id: 'einsetzen',
    title: 'Einsetzen',
    question: `Rechne in SI-Einheiten um und setze ein. Wie groß ist ${SYM_NAME[w]}?`,
    choices,
    hint: T`Rechne zuerst alle Angaben in Meter, Sekunden und Meter pro Sekunde um: $1\,\mathrm{m/s} = 3{,}6\,\mathrm{km/h}$, $1\,\mathrm{min} = 60\,\mathrm{s}$, $1\,\mathrm{km} = 1000\,\mathrm{m}$.`,
    explanation: {
      detailed: `In SI-Einheiten: ${conversions.join(', ')}. Eingesetzt: ${line(siTex, result)}.`,
      short: `$${w} = ${qtyLatex(result, u)}$`,
    },
    established: T`${w} = ${qtyLatex(result, u)}`,
    cards: [BEWEGUNG_CARDS.gleichfoermig],
    numeric: numericOf(result, kept, u, FREE_UNITS[u]),
  })
  if (focus && GLEICH_LEVEL_RULES[2].includes(focus) && !steps.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  const given = { s: rawTex.s, t: rawTex.t, v: rawTex.v }
  const shapes = givens.map((g) => g.unit).join('-')
  return {
    task: {
      ref,
      instruction: 'Gleichförmige Bewegung',
      note: plainText(m, w, given),
      steps,
      cards: [BEWEGUNG_CARDS.gleichfoermig],
      answerLabel: w,
      resultLatex: T`${w} = ${qtyLatex(result, u)}`,
      resultMotion: plainFigure(m, { s: si.s || result, t: si.t || result, v: si.v || result }, { s: 'm', t: 's', v: 'm/s' }),
    },
    form: `gleichfoermig:2:${w}:${shapes}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau: Kilometer und Uhrzeiten

type Variant = 'ort' | 'zeit' | 'geschwindigkeit'

// Zeitspannen in Minuten: Vielfache von 3 min (genau in Hundertsteln einer Stunde), in Stunden gelesen nie wie im Zehnersystem
const SPANS = [12, 15, 18, 21, 24, 27, 33, 36, 39, 42, 45, 48, 51, 54, 57, 72, 78, 84, 96, 102, 108]

// „45 min“, „1 h 12 min“ als LaTeX
const spanLatex = (minutes: number) => (minutes < 60 ? T`${minutes}\,\mathrm{min}` : T`${Math.floor(minutes / 60)}\,\mathrm{h}\;${minutes % 60}\,\mathrm{min}`)
// falsch im Zehnersystem gelesen: 45 min = 0,45 h, 1 h 12 min = 1,12 h
const decimalSlip = (minutes: number) => Math.floor(minutes / 60) + (minutes % 60) / 100
const hoursOf = (clock: number) => clock / 60

const kmLatex = (x: number) => T`${givenNumber(x, 1)}`

function routeFigure(r: Route, x0: number, v: number, minutes: number, clock: number, marks: readonly number[]): MotionFigure {
  return {
    body: r.body,
    name: r.the,
    pieces: chainPieces({ t: 0, x: x0 }, [{ duration: minutes, v: v / 60 }]),
    xUnit: 'km',
    tUnit: 'min',
    vUnit: 'km/h',
    vFactor: 60,
    clock,
    marks: marks.map((at) => ({ at, label: `km ${givenNumber(at, 1).replace('{,}', ',')}` })),
    words: `Bewegung abspielen: ${r.the} fährt von Kilometer ${givenNumber(x0, 1).replace('{,}', ',')} in ${minutes} Minuten zu ${v < 0 ? 'kleineren' : 'größeren'} Kilometern.`,
    caption:
      v < 0
        ? T`Gegen die Achse wird der Ort mit der Zeit kleiner: $v$ ist negativ, die $x$-$t$-Kurve fällt, und im $v$-$t$-Diagramm liegt die Fläche unter der Zeitachse.`
        : T`In Richtung der Achse wächst der Ort gleichmäßig: $v$ ist positiv, die $x$-$t$-Kurve steigt, beginnend beim Startort $x_0$.`,
  }
}

function routeTask(rng: Rng, ref: TaskRef, focus: string | undefined, sub?: string): PhysCalc | null {
  const [routeId, variantSub] = (sub ?? '').split(':')
  const r = ROUTES.find((x) => x.id === routeId) ?? rng.pick(ROUTES)
  const forced: Variant | undefined =
    focus === 'phys-bew-startzeit' ? rng.pick(['ort', 'geschwindigkeit'] as const) : focus === 'phys-bew-kehrwert' || focus === 'phys-bew-einheit-ergebnis' ? 'zeit' : focus === 'phys-bew-differenz-vertauscht' || focus === 'phys-bew-ort-statt-verschiebung' ? 'geschwindigkeit' : undefined
  const variant: Variant = (['ort', 'zeit', 'geschwindigkeit'] as const).find((x) => x === variantSub) ?? forced ?? rng.pick(['ort', 'zeit', 'geschwindigkeit'] as const)
  const speed = rng.pick(r.speeds)
  const minutes = rng.pick(SPANS)
  // Verschiebung höchstens eine Nachkommastelle
  if ((speed * minutes) % 6 !== 0) return null
  const greater = rng.chance(0.5)
  const v = greater ? speed : -speed
  const dx = (v * minutes) / 60
  const x0 = rng.int(Math.ceil(Math.abs(dx)) + 8, 420)
  const x1 = x0 + dx
  const t0 = rng.int(6 * 60, 20 * 60)
  const t1 = t0 + minutes
  const h = minutes / 60
  const dir = greater ? 'größeren' : 'kleineren'
  const axis = `Die Achse zeigt in Richtung der größeren Kilometer, ihr Nullpunkt liegt bei Kilometer $0$; die Zeit $t$ zählt ab ${clockText(t0)}.`
  const vTex = T`${givenNumber(Math.abs(v))}\,\mathrm{\tfrac{km}{h}}`
  // im Text der Aufgabe als km/h, in der Ortsfunktion als kleiner Bruch
  const vText = givenLatex(Math.abs(v), 'km/h')
  const fn = (x: number, vv: number) => (Math.abs(x) < 1e-9 ? T`x(t) = ${vv < 0 ? '-' : ''}${vTex} \cdot t` : T`x(t) = ${kmLatex(x)}\,\mathrm{km} ${vv < 0 ? '-' : '+'} ${vTex} \cdot t`)
  const steps: GuidedStep[] = []
  const timeStep = (): GuidedStep => {
    const right = T`$t = ${spanLatex(minutes)} = ${givenNumber(h)}\,\mathrm{h}$`
    return {
      id: 'zeitspanne',
      title: 'Zeitspanne',
      question: `Wie viel Zeit $t$ vergeht von ${clockText(t0)} bis ${clockText(t1)}?`,
      choices: textChoices(
        rng,
        right,
        [
          { rule: 'phys-zeit-dezimal', content: T`$t = ${spanLatex(minutes)} = ${givenNumber(decimalSlip(minutes))}\,\mathrm{h}$` },
          { rule: 'phys-bew-startzeit', content: T`$t = ${givenNumber(hoursOf(t1))}\,\mathrm{h}$` },
        ],
        focus,
      ),
      hint: 'Erst die Minuten von Uhrzeit zu Uhrzeit zählen. Eine Stunde hat 60 Minuten: Teile die Minuten durch 60.',
      explanation: {
        detailed: T`Von ${clockText(t0)} bis ${clockText(t1)} sind es $${spanLatex(minutes)}$. In Stunden: $${minutes}\,\mathrm{min} = \frac{${minutes}}{60}\,\mathrm{h} = ${givenNumber(h)}\,\mathrm{h}$. Eingesetzt wird diese Zeitspanne, nicht die Uhrzeit.`,
        short: right,
      },
      established: T`t = ${givenNumber(h)}\,\mathrm{h}`,
      cards: [BEWEGUNG_CARDS.ort],
    }
  }
  const functionStep = (): GuidedStep => ({
    id: 'ortsfunktion',
    title: 'Achse und Art',
    question: 'Wie lautet die Ortsfunktion auf dieser Achse?',
    choices: textChoices(
      rng,
      `$${fn(x0, v)}$`,
      [
        { rule: 'phys-bew-vorzeichen', content: `$${fn(x0, -v)}$` },
        { rule: 'phys-bew-startort', content: `$${fn(0, v)}$` },
        { rule: 'phys-bew-startort', content: `$${fn(0, -v)}$` },
      ],
      focus,
    ),
    hint: T`Gleichförmig: $x(t) = x_0 + v\,t$. Wo ist ${r.the} bei $t = 0$? Fährt ${r.pron} in Richtung der Achse oder dagegen?`,
    explanation: {
      detailed: T`Gleichförmig: $x(t) = x_0 + v\,t$ mit dem Startort $x_0 = ${kmLatex(x0)}\,\mathrm{km}$. ${greater ? T`In Richtung der größeren Kilometer zeigt auch die Achse, also ist $v = +${vTex}$.` : T`Gegen die Achse, zu kleineren Kilometern, ist $v = -${vTex}$: Der Ort nimmt ab.`}`,
      short: `$${fn(x0, v)}$`,
    },
    established: fn(x0, v),
    cards: [BEWEGUNG_CARDS.ort],
  })
  let note: string
  let result: number
  let u: string
  let answer: string
  let resultNote: string | undefined
  let tolerance: { share: number; absolute: number } | undefined
  if (variant === 'ort') {
    note = `Um ${clockText(t0)} ist ${low(r.who)} ${r.road} bei Kilometer $${kmLatex(x0)}$. Mit gleichbleibend $${vText}$ ${r.verb} ${r.pron} in Richtung der ${dir} Kilometer. ${axis} Bei welchem Kilometer ist ${r.the} um ${clockText(t1)}?`
    steps.push(functionStep(), timeStep())
    result = x1
    u = 'km'
    answer = 'x'
    const at = (x: number, vv: number, t: number) => x + vv * t
    const show = (y: number) => T`x = ${givenNumber(y, 1)}\,\mathrm{km}`
    const wrong: Wrong[] = [
      { rule: 'phys-bew-vorzeichen', value: at(x0, -v, h) },
      { rule: 'phys-bew-startort', value: at(0, v, h) },
      { rule: 'phys-zeit-dezimal', value: at(x0, v, decimalSlip(minutes)) },
      { rule: 'phys-bew-startzeit', value: at(x0, v, hoursOf(t1)) },
    ]
    const { choices, kept } = valueChoices(rng, result, wrong, show, focus, { scale: Math.abs(dx) })
    if (choices.length < 3) return null
    tolerance = { share: 0, absolute: Math.max(0.01 * Math.abs(dx), 0.05) }
    steps.push({
      id: 'einsetzen',
      title: 'Einsetzen',
      question: T`Setze $t$ in die Ortsfunktion ein. Wo ist ${r.the} um ${clockText(t1)}?`,
      choices,
      hint: 'Setze die Zeitspanne in Stunden ein, nicht die Uhrzeit. Die Einheiten: Kilometer pro Stunde mal Stunden ergibt Kilometer.',
      explanation: {
        detailed: T`$x(${givenNumber(h)}\,\mathrm{h}) = ${kmLatex(x0)}\,\mathrm{km} ${v < 0 ? '-' : '+'} ${vTex} \cdot ${givenNumber(h)}\,\mathrm{h} = ${kmLatex(x0)}\,\mathrm{km} ${v < 0 ? '-' : '+'} ${kmLatex(Math.abs(dx))}\,\mathrm{km} = ${givenNumber(x1, 1)}\,\mathrm{km}$. ${cap(r.the)} ist dann bei Kilometer $${givenNumber(x1, 1)}$.`,
        short: `$${show(result)}$`,
      },
      established: show(result),
      cards: [BEWEGUNG_CARDS.ort],
      numeric: numericOf(result, kept, u, ['km', 'm', 'km/h'], tolerance),
    })
  } else if (variant === 'zeit') {
    note = `Um ${clockText(t0)} ist ${low(r.who)} ${r.road} bei Kilometer $${kmLatex(x0)}$. Mit gleichbleibend $${vText}$ ${r.verb} ${r.pron} in Richtung der ${dir} Kilometer. ${axis} Wie viele Minuten später ist ${r.pron} bei Kilometer $${kmLatex(x1)}$?`
    steps.push(functionStep())
    const show = (y: number) => T`t = ${qtyLatex(y, 'h')}`
    const wrong: Wrong[] = [
      { rule: 'phys-bew-vorzeichen', value: (x1 - x0) / -v },
      { rule: 'phys-bew-startort', value: x1 / v },
      { rule: 'phys-bew-kehrwert', value: v / (x1 - x0) },
    ]
    const hChoices = valueChoices(rng, h, wrong, show, focus)
    if (hChoices.choices.length < 3) return null
    steps.push({
      id: 'umstellen',
      title: 'Umstellen und einsetzen',
      question: T`Setze $x(t) = ${kmLatex(x1)}\,\mathrm{km}$ und stelle nach $t$ um. Welche Zeit kommt heraus?`,
      choices: hChoices.choices,
      hint: T`Aus $x = x_0 + v\,t$ wird $t = \frac{x - x_0}{v}$. Achte auf die Vorzeichen: Eine Zeit nach dem Start ist positiv.`,
      explanation: {
        detailed: T`$t = \frac{x - x_0}{v} = \frac{${kmLatex(x1)}\,\mathrm{km} - ${kmLatex(x0)}\,\mathrm{km}}{${v < 0 ? '-' : ''}${vTex}} = ${qtyLatex(h, 'h')}$. Zähler und Nenner haben dasselbe Vorzeichen, die Zeit ist positiv.`,
        short: `$${show(h)}$`,
      },
      established: show(h),
      cards: [BEWEGUNG_CARDS.ort],
    })
    result = minutes
    u = 'min'
    answer = 't'
    const showMin = (y: number) => T`t = ${qtyLatex(y, 'min')}`
    // Fehler beim Umrechnen: im Zehnersystem gelesen oder die Zahl der Stunden als Minuten übernommen
    const minWrong: Wrong[] = [
      { rule: 'phys-zeit-dezimal', value: h * 100 },
      { rule: 'phys-bew-einheit-ergebnis', value: h },
    ]
    const { choices, kept } = valueChoices(rng, result, minWrong, showMin, focus)
    if (choices.length < 3) return null
    steps.push({
      id: 'minuten',
      title: 'In Minuten',
      question: T`Wie viele Minuten sind $${qtyLatex(h, 'h')}$?`,
      choices,
      hint: 'Eine Stunde hat 60 Minuten.',
      explanation: { detailed: T`$${qtyLatex(h, 'h')} = ${givenNumber(h)} \cdot 60\,\mathrm{min} = ${qtyLatex(minutes, 'min')}$.`, short: `$${showMin(result)}$` },
      established: showMin(result),
      cards: [BEWEGUNG_CARDS.ort],
      numeric: numericOf(result, kept, u, null),
    })
    resultNote = `${cap(r.pron)} ist um ${clockText(t1)} bei Kilometer $${kmLatex(x1)}$.`
  } else {
    note = `Um ${clockText(t0)} ist ${low(r.who)} ${r.road} bei Kilometer $${kmLatex(x0)}$, um ${clockText(t1)} bei Kilometer $${kmLatex(x1)}$. Dazwischen ${r.verb} ${r.pron} gleichmäßig. Welche Geschwindigkeit hat ${r.pron} auf einer Achse in Richtung der größeren Kilometer?`
    steps.push(timeStep())
    const showX = (y: number) => T`\Delta x = ${givenNumber(y, 1)}\,\mathrm{km}`
    const dxChoices = valueChoices(
      rng,
      dx,
      [
        { rule: 'phys-bew-differenz-vertauscht', value: -dx },
        { rule: 'phys-bew-ort-statt-verschiebung', value: x1 },
        { rule: 'phys-bew-ort-statt-verschiebung', value: x0 },
      ],
      showX,
      focus,
    )
    if (dxChoices.choices.length < 3) return null
    steps.push({
      id: 'verschiebung',
      title: 'Verschiebung',
      question: T`Wie groß ist die Verschiebung $\Delta x$ auf der Achse?`,
      choices: dxChoices.choices,
      hint: T`Verschiebung heißt Ende minus Anfang: $\Delta x = x_2 - x_1$. Das Vorzeichen sagt die Richtung.`,
      explanation: {
        detailed: T`$\Delta x = x_2 - x_1 = ${kmLatex(x1)}\,\mathrm{km} - ${kmLatex(x0)}\,\mathrm{km} = ${givenNumber(dx, 1)}\,\mathrm{km}$. ${dx < 0 ? 'Negativ: Die Fahrt geht gegen die Achse.' : 'Positiv: Die Fahrt geht in Richtung der Achse.'}`,
        short: `$${showX(dx)}$`,
      },
      established: showX(dx),
      cards: [BEWEGUNG_CARDS.ort],
    })
    result = v
    u = 'km/h'
    answer = 'v'
    const showV = (y: number) => T`v = ${qtyLatex(y, 'km/h')}`
    const wrong: Wrong[] = [
      { rule: 'phys-bew-differenz-vertauscht', value: -v },
      { rule: 'phys-zeit-dezimal', value: dx / decimalSlip(minutes) },
      { rule: 'phys-bew-ort-statt-verschiebung', value: x1 / h },
      { rule: 'phys-bew-startzeit', value: dx / hoursOf(t1) },
    ]
    const { choices, kept } = valueChoices(rng, result, wrong, showV, focus)
    if (choices.length < 3) return null
    steps.push({
      id: 'geschwindigkeit',
      title: 'Geschwindigkeit',
      question: T`Welche Geschwindigkeit $v = \frac{\Delta x}{t}$ hat ${r.the} auf der Achse?`,
      choices,
      hint: 'Teile die Verschiebung mit ihrem Vorzeichen durch die Zeitspanne in Stunden.',
      explanation: {
        detailed: T`$v = \frac{\Delta x}{t} = \frac{${givenNumber(dx, 1)}\,\mathrm{km}}{${givenNumber(h)}\,\mathrm{h}} = ${qtyLatex(v, 'km/h')}$. ${v < 0 ? 'Das Minus heißt: gegen die Achse, zu kleineren Kilometern.' : 'Positiv: in Richtung der Achse.'}`,
        short: `$${showV(result)}$`,
      },
      established: showV(result),
      cards: [BEWEGUNG_CARDS.ort],
      numeric: numericOf(result, kept, u, ['km/h', 'm/s', 'km']),
    })
  }
  if (focus && GLEICH_LEVEL_RULES[3].includes(focus) && !steps.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  const last = steps.at(-1)!
  return {
    task: {
      ref,
      instruction: 'Gleichförmige Bewegung auf einer Achse',
      note,
      steps,
      cards: [BEWEGUNG_CARDS.ort, BEWEGUNG_CARDS.gleichfoermig],
      answerLabel: answer,
      resultLatex: last.established as string,
      ...(resultNote ? { resultNote } : {}),
      resultMotion: routeFigure(r, x0, v, minutes, t0, [x0, x1]),
    },
    form: `gleichfoermig:3:${variant}:${greater ? 'mit' : 'gegen'}`,
    substance: r.id,
  }
}

// Erst die Situation wählen, dann die Zahlen bis zu einer brauchbaren Aufgabe: So kommt jede Situation gleich oft dran, auch
// wenn ihre Zahlen öfter verworfen werden (sonst überwogen die Situationen, deren Zahlen fast immer passen)
export function retry(attempt: () => PhysCalc | null): PhysCalc | null {
  for (let i = 0; i < 40; i++) {
    const calc = attempt()
    if (calc) return calc
  }
  return null
}

function gleichfoermigTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  if (level === 3) {
    const fixed = sub ?? `${rng.pick(ROUTES).id}:${focus ? '' : rng.pick(['ort', 'zeit', 'geschwindigkeit'] as const)}`
    return retry(() => routeTask(rng, ref, focus, fixed))
  }
  const fixed = sub ?? rng.pick(MOVERS.filter((m) => level === 1 || !m.basicOnly)).id
  return retry(() => (level === 1 ? plainBasic(rng, ref, focus, fixed) : plainDeeper(rng, ref, focus, fixed)))
}

// ---------------------------------------------------------------- Rechenart „mittlere-geschwindigkeit“

type Section = { readonly s: number; readonly t: number; readonly v: number }

const MITTEL_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-bew-mittel-der-geschwindigkeiten', 'phys-bew-kehrwert'],
  2: ['phys-bew-mal-statt-geteilt', 'phys-bew-kehrwert', 'phys-bew-wartezeit', 'phys-zeit-dezimal', 'phys-bew-mittel-der-geschwindigkeiten'],
  3: [
    'phys-bew-wartezeit',
    'phys-zeit-dezimal',
    'phys-bew-weg-statt-verschiebung',
    'phys-bew-differenz-vertauscht',
    'phys-bew-rueckweg-vergessen',
    'phys-bew-mittel-der-geschwindigkeiten',
    'phys-bew-verschiebung-statt-weg',
    'phys-bew-mal-statt-geteilt',
    'phys-bew-kehrwert',
    'phys-bew-restzeit',
    'phys-bew-ganze-strecke',
  ],
  4: [],
  5: [],
}

// Abschnitte als Satzteil: „zuerst A und dann B“, „zuerst A, dann B und zuletzt C“
function sequence(parts: readonly string[]): string {
  if (parts.length === 1) return parts[0]
  if (parts.length === 2) return `zuerst ${parts[0]} und dann ${parts[1]}`
  return `zuerst ${parts[0]}, dann ${parts[1]} und zuletzt ${parts[2]}`
}

// Bild einer Fahrt in Abschnitten (Pause: Abschnitt mit v = 0, zurück: v < 0); Zeiten in tUnit, Geschwindigkeiten in
// xUnit/tUnit
function sectionsFigure(m: Mover, parts: readonly { duration: number; v: number }[], units: { s: string; t: string; v: string }, vFactor: number, caption: string): MotionFigure {
  const pieces = chainPieces({ t: 0, x: 0 }, parts)
  const end = pieces.at(-1)!
  const xEnd = end.x0 + end.v0 * (end.t1 - end.t0)
  return {
    body: m.body,
    name: m.the,
    pieces,
    xUnit: units.s,
    tUnit: units.t,
    vUnit: units.v,
    vFactor,
    marks: [{ at: 0, label: 'Start' }, ...(Math.abs(xEnd) > 1e-9 ? [{ at: xEnd, label: 'Ende' }] : [])],
    words: `Bewegung abspielen: ${m.the} in ${parts.length} Abschnitten, die gestrichelte Gerade vom Start zum Ende hat die Steigung der mittleren Geschwindigkeit.`,
    caption,
    secant: true,
  }
}

const SECANT_CAPTION = T`Je Abschnitt eine Gerade im $x$-$t$-Diagramm, im $v$-$t$-Diagramm eine Stufe. Die gestrichelte Gerade vom Start zum Ende hat als Steigung die mittlere Geschwindigkeit $\bar v = \frac{\Delta x}{\Delta t}$.`

// Grundlagen: Strecken und Zeiten der Abschnitte gegeben
function meanBasic(rng: Rng, ref: TaskRef, focus: string | undefined, sub?: string): PhysCalc | null {
  const m = pickMover(rng, 1, sub)
  const units = UNITS[m.kind]
  const count = rng.chance(0.65) ? 2 : 3
  const times = TIMES[m.kind]
  const sections: Section[] = []
  for (let i = 0; i < count; i++) {
    const v = rng.pick(m.speeds)
    const t = rng.pick(times)
    const s = v * t
    if (!fewDecimals(s, 2)) return null
    sections.push({ s, t, v })
  }
  if (new Set(sections.map((x) => x.v)).size < 2) return null
  const S = sections.reduce((a, x) => a + x.s, 0)
  const Tt = sections.reduce((a, x) => a + x.t, 0)
  const mean = S / Tt
  const plainMean = sections.reduce((a, x) => a + x.v, 0) / count
  const u = units.v
  const show = (y: number) => T`\bar v = ${qtyLatex(y, u)}`
  const sumS = sections.map((_, i) => `s_${i + 1}`).join(' + ')
  const sumT = sections.map((_, i) => `t_${i + 1}`).join(' + ')
  const sumV = sections.map((_, i) => `v_${i + 1}`).join(' + ')
  const right = T`$\bar v = \frac{${sumS}}{${sumT}}$`
  const formula: GuidedStep = {
    id: 'formel',
    title: 'Formel wählen',
    question: 'Wie berechnet man die mittlere Geschwindigkeit?',
    choices: textChoices(
      rng,
      right,
      [
        { rule: 'phys-bew-mittel-der-geschwindigkeiten', content: T`$\bar v = \frac{${sumV}}{${count}}$` },
        { rule: 'phys-bew-kehrwert', content: T`$\bar v = \frac{${sumT}}{${sumS}}$` },
      ],
      focus,
    ),
    hint: 'Die mittlere Geschwindigkeit ist die Verschiebung vom Start zum Ende durch die ganze Zeit dafür.',
    explanation: {
      detailed: T`Mittlere Geschwindigkeit: $\bar v = \frac{\Delta x}{\Delta t}$, Verschiebung durch Gesamtzeit. Geht es immer in dieselbe Richtung, ist die Verschiebung die Summe der Strecken: $${right.slice(1, -1)}$.`,
      short: right,
    },
    established: right.slice(1, -1),
    cards: [BEWEGUNG_CARDS.mittel],
  }
  const wrong: Wrong[] = [
    { rule: 'phys-bew-mittel-der-geschwindigkeiten', value: plainMean },
    { rule: 'phys-bew-kehrwert', value: Tt / S },
  ]
  const { choices, kept } = valueChoices(rng, mean, wrong, show, focus)
  if (choices.length < 3) return null
  // der Mittelwert der Geschwindigkeiten soll deutlich daneben liegen (sonst kein Lerneffekt)
  if (Math.abs(plainMean / mean - 1) < 0.08) return null
  const parts = sections.map((x) => T`$${givenLatex(x.s, units.s)}$ in $${givenLatex(x.t, units.t)}$`)
  const steps: GuidedStep[] = [
    formula,
    {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: 'Wie groß ist die mittlere Geschwindigkeit vom Start bis zum Ende?',
      choices,
      hint: 'Addiere alle Strecken und alle Zeiten, dann teile.',
      explanation: {
        detailed: T`$\bar v = \frac{${sections.map((x) => givenLatex(x.s, units.s)).join(' + ')}}{${sections.map((x) => givenLatex(x.t, units.t)).join(' + ')}} = \frac{${givenLatex(S, units.s)}}{${givenLatex(Tt, units.t)}} = ${qtyLatex(mean, u)}$. Der Mittelwert der Geschwindigkeiten (${qtyInline(plainMean, u)}) passt nicht: Die Abschnitte dauern verschieden lange.`,
        short: `$${show(mean)}$`,
      },
      established: show(mean),
      cards: [BEWEGUNG_CARDS.mittel],
      numeric: numericOf(mean, kept, u, FREE_UNITS[u]),
    },
  ]
  if (focus && MITTEL_LEVEL_RULES[1].includes(focus) && !steps.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  const fig = timeUnitsOf(units, Tt)
  return {
    task: {
      ref,
      instruction: 'Mittlere Geschwindigkeit',
      note: `${m.who} ${m.verb} ${m.where} ${sequence(parts)}, jeweils gleichmäßig und in dieselbe Richtung. Wie groß ist die mittlere Geschwindigkeit vom Start bis zum Ende?`,
      steps,
      cards: [BEWEGUNG_CARDS.mittel],
      answerLabel: T`\bar v`,
      resultLatex: show(mean),
      resultMotion: sectionsFigure(m, sections.map((x) => ({ duration: x.t * fig.scale, v: x.v / fig.scale })), { ...units, t: fig.t }, fig.vFactor, SECANT_CAPTION),
    },
    form: `mittel:1:${count}`,
    substance: m.id,
  }
}

const qtyInline = (y: number, u: string) => `$${qtyLatex(y, u)}$`

// Zeiteinheit des Bilds: lange Fahrten in Stunden bleiben Stunden, kurze in Minuten; Sekunden über fünf Minuten in Minuten
function timeUnitsOf(units: { t: string }, total: number): { t: string; scale: number; vFactor: number } {
  if (units.t === 'h' && total <= 1.5) return { t: 'min', scale: 60, vFactor: 60 }
  if (units.t === 's' && total > 300) return { t: 'min', scale: 1 / 60, vFactor: 1 / 60 }
  return { t: units.t, scale: 1, vFactor: 1 }
}

// Pause: bei km/h in Minuten (umzurechnen in Stunden, Falle „Zeit wie im Zehnersystem“), bei m/s in Sekunden
const PAUSES_MIN = [6, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45]
const PAUSES_S = [5, 8, 10, 12, 15, 20, 25, 30]

type Pause = { readonly tex: string; readonly inT: number; readonly slip: number | null; readonly sentence: string }

function drawPause(rng: Rng, m: Mover, want: boolean, chance: number, minutes: readonly number[] = PAUSES_MIN): Pause | null {
  if (!m.pause || !(want || rng.chance(chance))) return null
  const inMinutes = m.kind === 'kmh'
  const value = rng.pick(inMinutes ? minutes : PAUSES_S)
  const tex = givenLatex(value, inMinutes ? 'min' : 's')
  return { tex, inT: inMinutes ? value / 60 : value, slip: inMinutes ? value / 100 : null, sentence: m.pause.replace('@', m.the).replace('#', `$${tex}$`) }
}

// Vertiefung: Strecken und Geschwindigkeiten, Zeiten je Abschnitt ausrechnen, Pause in Minuten
function meanDeeper(rng: Rng, ref: TaskRef, focus: string | undefined, sub?: string): PhysCalc | null {
  const wantPause = focus === 'phys-bew-wartezeit' || focus === 'phys-zeit-dezimal'
  const m = pickMover(rng, 2, sub, (x) => (!wantPause || x.pause !== undefined) && (focus !== 'phys-zeit-dezimal' || x.kind === 'kmh'))
  const units = UNITS[m.kind]
  const count = rng.chance(0.6) ? 2 : 3
  const sections: Section[] = []
  for (let i = 0; i < count; i++) {
    const v = rng.pick(m.speeds)
    const t = rng.pick(TIMES[m.kind])
    // Strecke auf zwei gültige Ziffern, die Zeit folgt
    const s = Number((v * t).toPrecision(2))
    sections.push({ s, t: s / v, v })
  }
  if (new Set(sections.map((x) => x.v)).size < 2) return null
  const p = drawPause(rng, m, wantPause, 0.55)
  const pause = p ? 1 : 0
  // Pause in der Zeiteinheit der Rechnung: Stunden (kmh) bzw. Sekunden (ms)
  const pauseT = p?.inT ?? 0
  const S = sections.reduce((a, x) => a + x.s, 0)
  const drive = sections.reduce((a, x) => a + x.t, 0)
  const total = drive + pauseT
  const mean = S / total
  const plainMean = sections.reduce((a, x) => a + x.v, 0) / count
  const u = units.v
  const tu = units.t
  const show = (y: number) => T`\bar v = ${qtyLatex(y, u)}`
  const steps: GuidedStep[] = []
  // Zeiten der Abschnitte
  const timesLatex = (ts: readonly number[]) => ts.map((t, i) => T`t_${i + 1} = ${qtyLatex(t, tu)}`).join(T`,\ `)
  const timesRight = `$${timesLatex(sections.map((x) => x.t))}$`
  const timesChoices = textChoices(
    rng,
    timesRight,
    [
      { rule: 'phys-bew-mal-statt-geteilt', content: `$${timesLatex(sections.map((x) => x.s * x.v))}$` },
      { rule: 'phys-bew-kehrwert', content: `$${timesLatex(sections.map((x) => x.v / x.s))}$` },
    ],
    focus,
  )
  steps.push({
    id: 'zeiten',
    title: 'Zeit je Abschnitt',
    question: 'Wie lange dauert jeder Abschnitt?',
    choices: timesChoices,
    hint: T`Je Abschnitt ist die Geschwindigkeit gleich: $t = \frac{s}{v}$.`,
    explanation: {
      detailed: `Je Abschnitt $t = \\frac{s}{v}$: ${sections.map((x, i) => T`$t_${i + 1} = \frac{${givenLatex(x.s, units.s)}}{${givenLatex(x.v, u)}} = ${qtyLatex(x.t, tu)}$`).join(', ')}.`,
      short: timesRight,
    },
    established: timesLatex(sections.map((x) => x.t)),
    cards: [BEWEGUNG_CARDS.mittel, BEWEGUNG_CARDS.gleichfoermig],
  })
  const pauseTex = p?.tex ?? ''
  if (pause > 0) {
    const showT = (y: number) => T`\Delta t = ${qtyLatex(y, tu)}`
    const totalChoices = valueChoices(
      rng,
      total,
      [
        { rule: 'phys-bew-wartezeit', value: drive },
        ...(p?.slip != null ? [{ rule: 'phys-zeit-dezimal', value: drive + p.slip }] : []),
        // Zeiten der Abschnitte mit mal statt geteilt (Folgefehler aus dem Schritt davor)
        { rule: 'phys-bew-mal-statt-geteilt', value: sections.reduce((a, x) => a + x.s * x.v, 0) + pauseT },
      ],
      showT,
      focus,
      { positive: true },
    )
    if (totalChoices.choices.length < 3) return null
    steps.push({
      id: 'gesamtzeit',
      title: 'Gesamtzeit',
      question: T`Wie lange dauert es insgesamt vom Start bis zum Ende ($\Delta t$)?`,
      choices: totalChoices.choices,
      hint: `Zähle alles mit, was zwischen Start und Ende vergeht.${p?.slip != null ? ' Die Pause steht in Minuten: Rechne sie erst in Stunden um.' : ''}`,
      explanation: {
        detailed: T`Die Pause gehört dazu: $${pauseTex} = ${qtyLatex(pauseT, tu)}$. Zusammen: $\Delta t = ${sections.map((x) => qtyLatex(x.t, tu)).join(' + ')} + ${qtyLatex(pauseT, tu)} = ${qtyLatex(total, tu)}$.`,
        short: `$${showT(total)}$`,
      },
      established: showT(total),
      cards: [BEWEGUNG_CARDS.mittel],
    })
  }
  const wrong: Wrong[] = [
    { rule: 'phys-bew-mittel-der-geschwindigkeiten', value: plainMean },
    ...(p ? [{ rule: 'phys-bew-wartezeit', value: S / drive }] : []),
    ...(p?.slip != null ? [{ rule: 'phys-zeit-dezimal', value: S / (drive + p.slip) }] : []),
    { rule: 'phys-bew-mal-statt-geteilt', value: S / (sections.reduce((a, x) => a + x.s * x.v, 0) + pauseT) },
    { rule: 'phys-bew-kehrwert', value: S / (sections.reduce((a, x) => a + x.v / x.s, 0) + pauseT) },
  ]
  const { choices, kept } = valueChoices(rng, mean, wrong, show, focus)
  if (choices.length < 3) return null
  if (Math.abs(plainMean / mean - 1) < 0.08) return null
  steps.push({
    id: 'mittel',
    title: 'Mittlere Geschwindigkeit',
    question: 'Wie groß ist die mittlere Geschwindigkeit vom Start bis zum Ende?',
    choices,
    hint: T`$\bar v = \frac{\Delta x}{\Delta t}$: alle Strecken zusammen durch die ganze Zeit.`,
    explanation: {
      detailed: T`$\bar v = \frac{\Delta x}{\Delta t} = \frac{${givenLatex(S, units.s)}}{${qtyLatex(total, tu)}} = ${qtyLatex(mean, u)}$. Der Mittelwert der Geschwindigkeiten (${qtyInline(plainMean, u)}) passt nicht: Jeder Abschnitt zählt so viel, wie er dauert${pause > 0 ? ', und die Pause zählt mit' : ''}.`,
      short: `$${show(mean)}$`,
    },
    established: show(mean),
    cards: [BEWEGUNG_CARDS.mittel],
    numeric: numericOf(mean, kept, u, FREE_UNITS[u]),
  })
  if (focus && MITTEL_LEVEL_RULES[2].includes(focus) && !steps.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  const legs = sections.map((x) => T`$${givenLatex(x.s, units.s)}$ mit $${givenLatex(x.v, u)}$`)
  const text =
    pause > 0
      ? `${m.who} ${m.verb} ${m.where} ${legs[0]}. ${p!.sentence} Dann ${m.verb} ${m.the} ${legs.length === 2 ? legs[1] : `${legs[1]} und zuletzt ${legs[2]}`}.`
      : `${m.who} ${m.verb} ${m.where} ${sequence(legs)}.`
  const fig = timeUnitsOf(units, total)
  const parts = [{ duration: sections[0].t, v: sections[0].v }, ...(pause > 0 ? [{ duration: pauseT, v: 0 }] : []), ...sections.slice(1).map((x) => ({ duration: x.t, v: x.v }))]
  return {
    task: {
      ref,
      instruction: 'Mittlere Geschwindigkeit',
      note: `${text} Jeder Abschnitt geht gleichmäßig und in dieselbe Richtung. Wie groß ist die mittlere Geschwindigkeit vom Start bis zum Ende?`,
      steps,
      cards: [BEWEGUNG_CARDS.mittel],
      answerLabel: T`\bar v`,
      resultLatex: show(mean),
      resultMotion: sectionsFigure(m, parts.map((p) => ({ duration: p.duration * fig.scale, v: p.v / fig.scale })), { ...units, t: fig.t }, fig.vFactor, SECANT_CAPTION),
    },
    form: `mittel:2:${count}:${pause > 0 ? 'pause' : 'ohne'}`,
    substance: m.id,
  }
}

// Klausurniveau, Hin- und Rückweg: mittlere Geschwindigkeit (Verschiebung durch Zeit) und mittleres Tempo (Weg durch Zeit)
function meanBack(rng: Rng, ref: TaskRef, focus: string | undefined, sub?: string): PhysCalc | null {
  const wantPause = focus === 'phys-bew-wartezeit' || focus === 'phys-zeit-dezimal'
  const m = pickMover(rng, 3, sub, (x) => x.back === true && (!wantPause || x.pause !== undefined) && (focus !== 'phys-zeit-dezimal' || x.kind === 'kmh'))
  const units = UNITS[m.kind]
  const u = units.v
  const tu = units.t
  const v1 = rng.pick(m.speeds)
  const v2 = rng.pick(m.speeds.filter((x) => x !== v1))
  const t1 = rng.pick(TIMES[m.kind])
  const s1 = Number((v1 * t1).toPrecision(2))
  // ganz zurück (Δx = 0) oder ein Teil zurück
  const full = focus === 'phys-bew-differenz-vertauscht' ? false : rng.chance(0.3)
  const s2 = full ? s1 : Number((s1 * rng.pick([0.3, 0.4, 0.5, 0.6, 0.7])).toPrecision(2))
  if (s2 <= 0 || s2 > s1) return null
  const p = drawPause(rng, m, wantPause, 0.5)
  const pause = p ? 1 : 0
  const pauseT = p?.inT ?? 0
  const ta = s1 / v1
  const tb = s2 / v2
  const drive = ta + tb
  const total = drive + pauseT
  const dx = s1 - s2
  const path = s1 + s2
  const vMean = dx / total
  const tempo = path / total
  const plainMean = (v1 + v2) / 2
  const steps: GuidedStep[] = []
  // Gesamtzeit
  const showT = (y: number) => T`\Delta t = ${qtyLatex(y, tu)}`
  const totalWrong: Wrong[] =
    pause > 0
      ? [
          { rule: 'phys-bew-wartezeit', value: drive },
          ...(p?.slip != null ? [{ rule: 'phys-zeit-dezimal', value: drive + p.slip }] : []),
          { rule: 'phys-bew-mal-statt-geteilt', value: s1 * v1 + s2 * v2 + pauseT },
        ]
      : [
          { rule: 'phys-bew-mal-statt-geteilt', value: s1 * v1 + s2 * v2 },
          { rule: 'phys-bew-kehrwert', value: v1 / s1 + v2 / s2 },
        ]
  const totalChoices = valueChoices(rng, total, totalWrong, showT, focus, { positive: true })
  if (totalChoices.choices.length < 3) return null
  const pauseTex = p?.tex ?? ''
  steps.push({
    id: 'gesamtzeit',
    title: 'Gesamtzeit',
    question: T`Wie lange dauert es insgesamt vom Start bis zum Ende ($\Delta t$)?`,
    choices: totalChoices.choices,
    hint: T`Je Abschnitt $t = \frac{s}{v}$${pause > 0 ? ', dazu die Pause' : ''}.`,
    explanation: {
      detailed: T`Hinweg $t_1 = \frac{${givenLatex(s1, units.s)}}{${givenLatex(v1, u)}} = ${qtyLatex(ta, tu)}$, Rückweg $t_2 = \frac{${givenLatex(s2, units.s)}}{${givenLatex(v2, u)}} = ${qtyLatex(tb, tu)}$${pause > 0 ? T`, Pause $${pauseTex} = ${qtyLatex(pauseT, tu)}$` : ''}. Zusammen $\Delta t = ${qtyLatex(total, tu)}$.`,
      short: `$${showT(total)}$`,
    },
    established: showT(total),
    cards: [BEWEGUNG_CARDS.mittel],
  })
  // Verschiebung
  const showX = (y: number) => T`\Delta x = ${qtyLatex(y, units.s)}`
  const dxWrong: Wrong[] = [
    { rule: 'phys-bew-weg-statt-verschiebung', value: path },
    { rule: 'phys-bew-differenz-vertauscht', value: -dx },
    { rule: 'phys-bew-rueckweg-vergessen', value: s1 },
  ]
  const dxChoices = valueChoices(rng, dx, dxWrong, showX, focus, { scale: path })
  if (dxChoices.choices.length < 3) return null
  steps.push({
    id: 'verschiebung',
    title: 'Verschiebung',
    question: T`Wie groß ist die Verschiebung $\Delta x$ vom Start bis zum Ende?`,
    choices: dxChoices.choices,
    hint: 'Die Achse zeigt in Richtung des Hinwegs. Der Rückweg zählt gegen die Achse.',
    explanation: {
      detailed: T`Hin in Richtung der Achse, zurück dagegen: $\Delta x = ${givenLatex(s1, units.s)} - ${givenLatex(s2, units.s)} = ${qtyLatex(dx, units.s)}$.${full ? ' Zurück am Start ist die Verschiebung $0$.' : ''}`,
      short: `$${showX(dx)}$`,
    },
    established: showX(dx),
    cards: [BEWEGUNG_CARDS.mittel],
  })
  // mittlere Geschwindigkeit
  const showV = (y: number) => T`\bar v = ${qtyLatex(y, u)}`
  const vWrong: Wrong[] = [
    { rule: 'phys-bew-weg-statt-verschiebung', value: tempo },
    { rule: 'phys-bew-mittel-der-geschwindigkeiten', value: plainMean },
    ...(pause > 0 && !full ? [{ rule: 'phys-bew-wartezeit', value: dx / drive }] : []),
    ...(!full ? [{ rule: 'phys-bew-differenz-vertauscht', value: -vMean }] : []),
  ]
  const vChoices = valueChoices(rng, vMean, vWrong, showV, focus, { scale: tempo })
  if (vChoices.choices.length < 3) return null
  steps.push({
    id: 'geschwindigkeit',
    title: 'Mittlere Geschwindigkeit',
    question: T`Wie groß ist die mittlere Geschwindigkeit $\bar v$?`,
    choices: vChoices.choices,
    hint: T`$\bar v = \frac{\Delta x}{\Delta t}$: Verschiebung, nicht Weg.`,
    explanation: {
      detailed: T`$\bar v = \frac{\Delta x}{\Delta t} = \frac{${qtyLatex(dx, units.s)}}{${qtyLatex(total, tu)}} = ${qtyLatex(vMean, u)}$.${full ? ' Wer zum Start zurückkehrt, hat im Mittel die Geschwindigkeit $0$, auch wenn er die ganze Zeit unterwegs war.' : ' Positiv: Am Ende ist der Körper weiter in Richtung des Hinwegs als am Start.'}`,
      short: `$${showV(vMean)}$`,
    },
    established: showV(vMean),
    cards: [BEWEGUNG_CARDS.mittel],
  })
  // mittleres Tempo
  const showTempo = (y: number) => T`\text{Tempo} = ${qtyLatex(y, u)}`
  const tempoWrong: Wrong[] = [
    ...(!full ? [{ rule: 'phys-bew-verschiebung-statt-weg', value: Math.abs(vMean) }] : [{ rule: 'phys-bew-verschiebung-statt-weg', value: 0 }]),
    { rule: 'phys-bew-mittel-der-geschwindigkeiten', value: plainMean },
    ...(p ? [{ rule: 'phys-bew-wartezeit', value: path / drive }] : []),
    ...(p?.slip != null ? [{ rule: 'phys-zeit-dezimal', value: path / (drive + p.slip) }] : []),
  ]
  const { choices, kept } = valueChoices(rng, tempo, tempoWrong, showTempo, focus)
  if (choices.length < 3) return null
  if (Math.abs(plainMean / tempo - 1) < 0.06) return null
  steps.push({
    id: 'tempo',
    title: 'Mittleres Tempo',
    question: 'Wie groß ist das mittlere Tempo (Weg durch Zeit)?',
    choices,
    hint: 'Der Weg zählt jeden Abschnitt voll, auch den Rückweg.',
    explanation: {
      detailed: T`Weg: $${givenLatex(s1, units.s)} + ${givenLatex(s2, units.s)} = ${givenLatex(path, units.s)}$. Mittleres Tempo $= \frac{${givenLatex(path, units.s)}}{${qtyLatex(total, tu)}} = ${qtyLatex(tempo, u)}$. Es ist größer als der Betrag der mittleren Geschwindigkeit, weil der Rückweg beim Weg dazukommt, bei der Verschiebung aber abgezogen wird.`,
      short: `$${showTempo(tempo)}$`,
    },
    established: showTempo(tempo),
    cards: [BEWEGUNG_CARDS.mittel],
    numeric: numericOf(tempo, kept, u, FREE_UNITS[u]),
  })
  if (focus && MITTEL_LEVEL_RULES[3].includes(focus) && !steps.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  const pauseText = p ? ` ${p.sentence}` : ''
  const note = `${m.who} ${m.verb} ${m.where} $${givenLatex(s1, units.s)}$ mit $${givenLatex(v1, u)}$ geradeaus.${pauseText} Dann ${m.verb} ${m.the} $${givenLatex(s2, units.s)}$ mit $${givenLatex(v2, u)}$ auf demselben Weg zurück${full ? ' bis zum Start' : ''}. Die Achse zeigt in Richtung des Hinwegs. Wie groß sind die mittlere Geschwindigkeit und das mittlere Tempo?`
  const fig = timeUnitsOf(units, total)
  const parts = [{ duration: ta, v: v1 }, ...(pause > 0 ? [{ duration: pauseT, v: 0 }] : []), { duration: tb, v: -v2 }]
  return {
    task: {
      ref,
      instruction: 'Hin und zurück',
      note,
      steps,
      cards: [BEWEGUNG_CARDS.mittel],
      answerLabel: T`\text{Tempo}`,
      resultLatex: showTempo(tempo),
      resultNote: T`Mittlere Geschwindigkeit: $${showV(vMean)}$.`,
      resultMotion: sectionsFigure(
        m,
        parts.map((p) => ({ duration: p.duration * fig.scale, v: p.v / fig.scale })),
        { ...units, t: fig.t },
        fig.vFactor,
        T`Hin steigt die $x$-$t$-Kurve, zurück fällt sie; im $v$-$t$-Diagramm liegt der Rückweg unter der Zeitachse. Die gestrichelte Gerade vom Start zum Ende hat als Steigung die mittlere Geschwindigkeit; der Weg zählt beide Flächen, die Verschiebung zieht die untere ab.`,
      ),
    },
    form: `mittel:3:rueckweg:${full ? 'ganz' : 'teil'}:${pause > 0 ? 'pause' : 'ohne'}`,
    substance: m.id,
  }
}

// Klausurniveau, Rest der Strecke: Wie schnell muss der Körper auf dem Rest sein, damit der Mittelwert stimmt?
function meanRest(rng: Rng, ref: TaskRef, focus: string | undefined, sub?: string): PhysCalc | null {
  const wantPause = focus === 'phys-bew-wartezeit' || focus === 'phys-zeit-dezimal'
  const m = pickMover(rng, 3, sub, (x) => x.kind === 'kmh' && (!wantPause || x.pause !== undefined))
  const units = UNITS[m.kind]
  const u = units.v
  const tu = units.t
  const vBar = rng.pick(m.speeds)
  const S = Number((vBar * rng.pick([0.75, 1, 1.25, 1.5, 2, 2.5])).toPrecision(2))
  const s1 = Number((S * rng.pick([0.3, 0.35, 0.4, 0.45, 0.5])).toPrecision(2))
  const v1 = Number((vBar * rng.pick([0.6, 0.65, 0.7, 0.75, 0.8])).toPrecision(2))
  const p = drawPause(rng, m, wantPause, 0.4, [3, 4, 5, 6, 8, 10])
  const pause = p ? 1 : 0
  const pauseT = p?.inT ?? 0
  const total = S / vBar
  const t1 = s1 / v1
  const t2 = total - t1 - pauseT
  if (!(t2 > 0.05 * total)) return null
  const s2 = S - s1
  const v2 = s2 / t2
  // erreichbar: höchstens doppelt so schnell wie der Mittelwert
  if (v2 > 1.12 * Math.max(...m.speeds) || v2 <= vBar) return null
  // gleich lange Teile: Dann stimmte der Mittelwert der Geschwindigkeiten zufällig (kein Lerneffekt)
  if (Math.abs((2 * vBar - v1) / v2 - 1) < 0.08) return null
  const steps: GuidedStep[] = []
  const showT = (y: number) => T`t_\mathrm{ges} = ${qtyLatex(y, tu)}`
  const totalChoices = valueChoices(
    rng,
    total,
    [
      { rule: 'phys-bew-mal-statt-geteilt', value: S * vBar },
      { rule: 'phys-bew-kehrwert', value: vBar / S },
    ],
    showT,
    focus,
  )
  if (totalChoices.choices.length < 3) return null
  steps.push({
    id: 'gesamtzeit',
    title: 'Gesamtzeit',
    question: 'Wie viel Zeit darf die ganze Strecke dauern?',
    choices: totalChoices.choices,
    hint: T`Aus $\bar v = \frac{s}{t_\mathrm{ges}}$ folgt die erlaubte Gesamtzeit.`,
    explanation: {
      detailed: T`$t_\mathrm{ges} = \frac{s}{\bar v} = \frac{${givenLatex(S, units.s)}}{${givenLatex(vBar, u)}} = ${qtyLatex(total, tu)}$.`,
      short: `$${showT(total)}$`,
    },
    established: showT(total),
    cards: [BEWEGUNG_CARDS.mittel],
  })
  const show2 = (y: number) => T`t_2 = ${qtyLatex(y, tu)}`
  const restWrong: Wrong[] = [
    ...(p ? [{ rule: 'phys-bew-wartezeit', value: total - t1 }] : []),
    ...(p?.slip != null ? [{ rule: 'phys-zeit-dezimal', value: total - t1 - p.slip }] : []),
    { rule: 'phys-bew-restzeit', value: total },
    // erster Teil mit dem Kehrwert gerechnet
    { rule: 'phys-bew-kehrwert', value: total - v1 / s1 - pauseT },
  ]
  const restChoices = valueChoices(rng, t2, restWrong, show2, focus, { positive: true })
  if (restChoices.choices.length < 3) return null
  const pauseTex = p?.tex ?? ''
  steps.push({
    id: 'restzeit',
    title: 'Restzeit',
    question: T`Wie viel Zeit $t_2$ bleibt für den Rest der Strecke?`,
    choices: restChoices.choices,
    hint: `Ziehe von der Gesamtzeit ab, was schon verbraucht ist: die Zeit für den ersten Teil${pause > 0 ? ' und die Pause' : ''}.`,
    explanation: {
      detailed: T`Erster Teil: $t_1 = \frac{${givenLatex(s1, units.s)}}{${givenLatex(v1, u)}} = ${qtyLatex(t1, tu)}$.${pause > 0 ? T` Pause: $${pauseTex} = ${qtyLatex(pauseT, tu)}$.` : ''} Übrig: $t_2 = ${qtyLatex(total, tu)} - ${qtyLatex(t1, tu)}${pause > 0 ? T` - ${qtyLatex(pauseT, tu)}` : ''} = ${qtyLatex(t2, tu)}$.`,
      short: `$${show2(t2)}$`,
    },
    established: show2(t2),
    cards: [BEWEGUNG_CARDS.mittel],
  })
  const showV = (y: number) => T`v_2 = ${qtyLatex(y, u)}`
  const vWrong: Wrong[] = [
    { rule: 'phys-bew-mittel-der-geschwindigkeiten', value: 2 * vBar - v1 },
    { rule: 'phys-bew-restzeit', value: s2 / total },
    { rule: 'phys-bew-ganze-strecke', value: S / t2 },
    ...(pause > 0 ? [{ rule: 'phys-bew-wartezeit', value: s2 / (total - t1) }] : []),
  ]
  const { choices, kept } = valueChoices(rng, v2, vWrong, showV, focus)
  if (choices.length < 3) return null
  steps.push({
    id: 'geschwindigkeit',
    title: 'Geschwindigkeit auf dem Rest',
    question: T`Wie schnell muss ${m.the} auf dem Rest der Strecke sein?`,
    choices,
    hint: T`Reststrecke durch Restzeit: $v_2 = \frac{s - s_1}{t_2}$.`,
    explanation: {
      detailed: T`Reststrecke $s_2 = ${givenLatex(S, units.s)} - ${givenLatex(s1, units.s)} = ${givenLatex(s2, units.s)}$, also $v_2 = \frac{${givenLatex(s2, units.s)}}{${qtyLatex(t2, tu)}} = ${qtyLatex(v2, u)}$. Probe: $\frac{${givenLatex(S, units.s)}}{${qtyLatex(total, tu)}} = ${givenLatex(vBar, u)}$. Der Mittelwert der Geschwindigkeiten ($${qtyLatex(2 * vBar - v1, u)}$) passt nicht: Die beiden Teile dauern verschieden lange.`,
      short: `$${showV(v2)}$`,
    },
    established: showV(v2),
    cards: [BEWEGUNG_CARDS.mittel],
    numeric: numericOf(v2, kept, u, FREE_UNITS[u]),
  })
  if (focus && MITTEL_LEVEL_RULES[3].includes(focus) && !steps.some((st) => st.choices.some((c) => c.errorRuleId === focus))) return null
  const pauseText = p ? ` ${p.sentence}` : ''
  const note = `${m.who} soll ${m.where} $${givenLatex(S, units.s)}$ mit einer mittleren Geschwindigkeit von $${givenLatex(vBar, u)}$ zurücklegen. Die ersten $${givenLatex(s1, units.s)}$ schafft ${m.the} nur mit $${givenLatex(v1, u)}$.${pauseText} Wie schnell muss ${m.the} auf dem Rest der Strecke gleichmäßig sein?`
  const fig = timeUnitsOf(units, total)
  const parts = [{ duration: t1, v: v1 }, ...(pause > 0 ? [{ duration: pauseT, v: 0 }] : []), { duration: t2, v: v2 }]
  return {
    task: {
      ref,
      instruction: 'Mittlere Geschwindigkeit',
      note,
      steps,
      cards: [BEWEGUNG_CARDS.mittel],
      answerLabel: T`v_2`,
      resultLatex: showV(v2),
      resultMotion: sectionsFigure(m, parts.map((p) => ({ duration: p.duration * fig.scale, v: p.v / fig.scale })), { ...units, t: fig.t }, fig.vFactor, SECANT_CAPTION),
    },
    form: `mittel:3:rest:${pause > 0 ? 'pause' : 'ohne'}`,
    substance: m.id,
  }
}

const MEAN_FOCUS_VARIANT: Readonly<Record<string, 'rueckweg' | 'rest'>> = {
  'phys-bew-weg-statt-verschiebung': 'rueckweg',
  'phys-bew-rueckweg-vergessen': 'rueckweg',
  'phys-bew-verschiebung-statt-weg': 'rueckweg',
  'phys-bew-differenz-vertauscht': 'rueckweg',
  'phys-bew-restzeit': 'rest',
  'phys-bew-ganze-strecke': 'rest',
}

function meanTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  if (level < 3) {
    const fixed = sub ?? rng.pick(MOVERS.filter((m) => level === 1 || !m.basicOnly)).id
    return retry(() => (level === 1 ? meanBasic(rng, ref, focus, fixed) : meanDeeper(rng, ref, focus, fixed)))
  }
  const [variantSub, moverSub] = (sub ?? '').split(':')
  const variant = (['rueckweg', 'rest'] as const).find((x) => x === variantSub) ?? (focus ? MEAN_FOCUS_VARIANT[focus] : undefined) ?? rng.pick(['rueckweg', 'rest'] as const)
  const pool = MOVERS.filter((m) => !m.basicOnly && (variant === 'rueckweg' ? m.back === true : m.kind === 'kmh'))
  const moverId = moverSub || rng.pick(pool).id
  return retry(() => (variant === 'rueckweg' ? meanBack(rng, ref, focus, moverId) : meanRest(rng, ref, focus, moverId)))
}

// ---------------------------------------------------------------- Rechenarten

const unique = (lists: readonly (readonly string[])[]) => [...new Set(lists.flat())]

export const GLEICHFOERMIG_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'gleichfoermig',
    part: PART,
    weights: { 1: 0.55, 2: 0.55, 3: 0.5 },
    errors: unique([GLEICH_LEVEL_RULES[1], GLEICH_LEVEL_RULES[2], GLEICH_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => gleichfoermigTask(level, rng, ref, focus),
    example: (level, rng, sub) => gleichfoermigTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'mittlere-geschwindigkeit',
    part: PART,
    weights: { 1: 0.45, 2: 0.45, 3: 0.5 },
    errors: unique([MITTEL_LEVEL_RULES[1], MITTEL_LEVEL_RULES[2], MITTEL_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => meanTask(level, rng, ref, focus),
    example: (level, rng, sub) => meanTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]

export { GLEICH_LEVEL_RULES, MITTEL_LEVEL_RULES, decimalSlip, givenOf, solveInverse, solveRight, solveSwapped }
