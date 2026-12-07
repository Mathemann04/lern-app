import type { Explanation } from '../../explain/texts.ts'
import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { DIA_TEX, type DiaSegment, type Diagram, type DiagramFigure, diaArea, diaChart, diaEnd } from '../diagram.ts'
import { plainLatex, ratOf, sig3 } from '../gravity.ts'
import { shownValue, unitTex, valueLatex } from '../motion.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { textChoices } from './gleichfoermig.ts'
import { type PhysCalc, type PhysGenerator, physChoices } from './shared.ts'

// Tätigkeit „Diagramme“ (M10 Schritt 4a-1), Baustein „Steigung und Fläche“ (Id „steigung-flaeche“; docs/PHYSIK.md, „Bewegungen
// geradeaus“: Steigung im x-t-Diagramm ist v, im v-t-Diagramm a; Fläche unter v(t) ist die Verschiebung, unter a(t) die Änderung
// der Geschwindigkeit). Die Diagramme sind Streckenzüge mit Ecken auf dem Gitter (phys/diagram.ts); alle Angaben liest man ab.
// Zwei Rechenarten, beide frei:
// - „steigung“: Grundlagen eine Gerade im x-t- bzw. v-t-Diagramm (Formel, ablesen und einsetzen). Vertiefung ein Abschnitt eines
//   Streckenzugs (Steigungsdreieck, dann v in km/h aus km und min bzw. a in m/s² aus km/h und s). Klausurniveau: Der Körper fährt
//   nach dem Diagramm so weiter (x-t: wann erreicht er einen Ort; v-t: wann steht er), mit Ansatz.
// - „flaeche“: Grundlagen Dreieck und Rechteck unter v(t), Rechteck unter a(t). Vertiefung ganze Fahrt in Teilflächen, mittlere
//   Geschwindigkeit, Geschwindigkeit am Ende aus einem a-t-Diagramm. Klausurniveau Bewegung mit Umkehr (Verschiebung, Weg, Endlage)
//   und „wann ist eine Strecke geschafft“ (Ansatz).
// Bild „Diagramm zum Verschieben“ (ui/phys/DiagramFigure.tsx) beim Ergebnis: Steigungsdreieck unter dem Regler bzw. Fläche bis zum
// Regler, mit Anzeige.

const T = String.raw
export const DIAGRAMME_PART = 'steigung-flaeche'
export const DIAGRAMME_CARDS = {
  steigung: 'phys-dia-steigung',
  flaeche: 'phys-dia-flaeche',
  weg: 'phys-dia-verschiebung-weg',
  weiter: 'phys-dia-weiter',
} as const
const C = DIAGRAMME_CARDS

const R = {
  kehrwert: 'phys-dia-kehrwert',
  wert: 'phys-dia-wert-statt-steigung',
  endwert: 'phys-dia-endwert',
  vorzeichen: 'phys-dia-vorzeichen',
  flaecheStatt: 'phys-dia-flaeche-statt-steigung',
  steigungStatt: 'phys-dia-steigung-statt-flaeche',
  halb: 'phys-dia-halb-vergessen',
  startwert: 'phys-dia-startwert',
  unter: 'phys-dia-unter-achse',
  weg: 'phys-dia-weg-verrechnet',
  einheit: 'phys-dia-einheit-achse',
  zeit: 'phys-dia-zeitversatz',
  mittel: 'phys-dia-mittel-arithmetisch',
  rechteck: 'phys-dia-rechteck-ganz',
  groesse: 'phys-dia-falsche-groesse',
} as const

// ---------------------------------------------------------------- Zahlen und Einheiten

export type AUnit = 'm/s' | 'km/h' | 'm/s^2' | 'm' | 'km' | 's' | 'min' | 'h'
export const OPTIONS: Readonly<Record<AUnit, readonly string[]>> = {
  'm/s': ['m/s', 'km/h', 'm/s^2'],
  'km/h': ['km/h', 'm/s', 'm/s^2'],
  'm/s^2': ['m/s^2', 'm/s', 'N'],
  m: ['m', 'km', 'm/s'],
  km: ['km', 'm', 'km/h'],
  s: ['s', 'min', 'm/s'],
  min: ['min', 's', 'h', 'm'],
  h: ['h', 'min', 's', 'km'],
}
// abgelesen (genau, ohne Nullen am Ende) bzw. gerechnet (drei gültige Ziffern)
export const n = (x: number) => plainLatex(x, 3)
export const g = (x: number, u: string) => T`${n(x)}\,${unitTex(u)}`
export const q = (x: number, u: string) => T`${valueLatex(x)}\,${unitTex(u)}`
export const par = (x: number) => (x < 0 ? `(${n(x)})` : n(x))
export const r12 = (x: number) => Number(x.toPrecision(12))
// genau mit drei gültigen Ziffern darstellbar (Steigungen, Flächen), nicht 0
export const nice = (x: number) => Math.abs(x) > 1e-12 && Math.abs(x - sig3(x)) <= 1e-9 * Math.abs(x)
// höchstens drei Nachkommastellen (Werte, die im Text oder in Antworten genau stehen)
export const exact3 = (x: number) => Math.abs(x * 1000 - Math.round(x * 1000)) < 1e-6
export const within = (x: number, [lo, hi]: readonly [number, number]) => Math.abs(x) >= lo - 1e-9 && Math.abs(x) <= hi + 1e-9

export type Ctx = { readonly rng: Rng; readonly focus: string | undefined }
export type Wrong = { readonly rule: string; readonly value: number }

export type NumSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly sym: string
  readonly value: number
  readonly unit: AUnit
  readonly wrongs: readonly Wrong[]
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly free?: boolean
}

// Schritt mit einer Zahl mit Vorzeichen (in der Einheit der Antwort): falsche Werte mindestens 6 % neben der Lösung und 3 %
// auseinander, nie 0; der geübte Fehler zuerst. kept: falsche Werte, die als Antwort dastehen
export function numStep(c: Ctx, o: NumSpec): { step: GuidedStep; kept: Wrong[] } {
  const show = (x: number) => T`${o.sym} = ${q(x, o.unit)}`
  const far = (a: number, b: number, share: number) => {
    const x = shownValue(a)
    const y = shownValue(b)
    return Math.abs(x - y) >= share * Math.max(Math.abs(x), Math.abs(y))
  }
  const ordered = c.focus ? [...o.wrongs.filter((w) => w.rule === c.focus), ...o.wrongs.filter((w) => w.rule !== c.focus)] : o.wrongs
  const kept: Wrong[] = []
  for (const w of ordered) {
    if (!Number.isFinite(w.value) || shownValue(w.value) === 0) continue
    // Weitergerechnete Fehler können abwegig groß oder klein werden (etwa 320 000 h): solche Zahlen fallen auf und fallen weg
    const ratio = Math.abs(w.value / o.value)
    if (ratio > 100 || ratio < 0.01) continue
    if (far(w.value, o.value, 0.06) && kept.every((x) => far(w.value, x.value, 0.03))) kept.push(w)
  }
  const choices = physChoices(
    c.rng,
    { key: show(o.value), content: `$${show(o.value)}$` },
    kept.map((w) => ({ rule: w.rule, key: show(w.value), content: `$${show(w.value)}$`, value: ratOf(w.value) })),
    c.focus,
  )
  const shown = kept.filter((w) => choices.some((ch) => ch.errorRuleId === w.rule && ch.content === `$${show(w.value)}$`))
  const numeric = o.free
    ? physNumeric(
        ratOf(o.value),
        kept.map((w) => ({ rule: w.rule, value: ratOf(w.value) })),
        unitTex(o.unit),
        { units: unitChoices(o.unit, OPTIONS[o.unit]) },
      )
    : undefined
  return {
    step: {
      id: o.id,
      title: o.title,
      question: o.question,
      choices,
      hint: o.hint,
      explanation: { detailed: o.detailed, short: `$${show(o.value)}$` },
      established: show(o.value),
      cards: [...o.cards],
      ...(numeric ? { numeric } : {}),
    },
    kept: shown,
  }
}

export type Fx = { readonly tex: string; readonly value: number }
export type AltFx = Fx & { readonly rule: string }
export const alike = (a: number, b: number) => Math.abs(a - b) <= 0.01 * Math.max(Math.abs(a), Math.abs(b), 1e-300)

// Formel wählen: falsche nur, wo sie mit den Werten der Aufgabe etwas anderes ergeben; shown: falsche, die dastehen, mit ihrem Wert
export function formulaStep(c: Ctx, o: { id: string; title: string; question: string; right: Fx; alts: readonly AltFx[]; hint: string; detailed: string; cards: readonly string[] }): { step: GuidedStep; shown: Wrong[] } {
  const kept = o.alts.filter((a) => Number.isFinite(a.value) && !alike(a.value, o.right.value))
  const choices = textChoices(c.rng, `$${o.right.tex}$`, kept.map((a) => ({ rule: a.rule, content: `$${a.tex}$` })), c.focus)
  const shown = kept.filter((a) => choices.some((ch) => ch.content === `$${a.tex}$`)).map((a) => ({ rule: a.rule, value: a.value }))
  return {
    step: { id: o.id, title: o.title, question: o.question, choices, hint: o.hint, explanation: { detailed: o.detailed, short: `$${o.right.tex}$` }, established: o.right.tex, cards: [...o.cards] },
    shown,
  }
}

// Auswahl aus Gleichungen bzw. abgelesenen Werten (Steigungsdreieck, Teilflächen, Ansatz): jede falsche mit dem Wert, der aus ihr
// folgt (für weitergerechnete Fehler), wahlweise mit eigener Rückfrage. rightValue: der Wert, der aus der richtigen folgt; falsche mit
// demselben Wert fallen weg (etwa x = v t, wenn die verlängerte Gerade durch den Ursprung geht: dieselbe Gleichung). shown: falsche, die
// dastehen
export type TextWrong = { readonly rule: string; readonly content: string; readonly value: number; readonly why?: Explanation }
export function textStep(c: Ctx, o: { id: string; title: string; question: string; right: string; rightValue?: number; wrong: readonly TextWrong[]; hint: string; detailed: string; cards: readonly string[] }): { step: GuidedStep; shown: Wrong[] } {
  const wrap = (s: string) => `$${s}$`
  const wrong = o.wrong.filter((w) => w.content !== o.right && !(o.rightValue !== undefined && alike(w.value, o.rightValue)))
  const own = new Map(wrong.flatMap((w) => (w.why ? [[wrap(w.content), w.why] as const] : [])))
  const choices = textChoices(c.rng, wrap(o.right), wrong.map((w) => ({ rule: w.rule, content: wrap(w.content) })), c.focus).map((ch) => (own.has(ch.content) ? { ...ch, whyWrong: own.get(ch.content)! } : ch))
  const shown = wrong.filter((w) => choices.some((ch) => ch.content === wrap(w.content) && ch.errorRuleId === w.rule)).map((w) => ({ rule: w.rule, value: w.value }))
  return {
    step: { id: o.id, title: o.title, question: o.question, choices, hint: o.hint, explanation: { detailed: o.detailed, short: wrap(o.right) }, established: o.right, cards: [...o.cards] },
    shown,
  }
}

export const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((ch) => ch.errorRuleId === rule))
export const ok = (steps: readonly GuidedStep[]) => steps.every((st) => st.choices.length >= 3)
export const usable = (steps: readonly GuidedStep[], focus: string | undefined, rules: readonly string[]) => ok(steps) && !(focus && rules.includes(focus) && !has(steps, focus))

export function attempt(make: () => PhysCalc | null, tries = 150): PhysCalc | null {
  for (let i = 0; i < tries; i++) {
    const calc = make()
    if (calc) return calc
  }
  return null
}
export const unique = (lists: readonly (readonly string[])[]) => [...new Set(lists.flat())]
export const levelRules = <V extends string>(variants: Readonly<Record<1 | 2 | 3, readonly V[]>>, rules: Readonly<Record<V, readonly string[]>>): Readonly<Record<Level, readonly string[]>> => ({
  1: unique(variants[1].map((v) => rules[v])),
  2: unique(variants[2].map((v) => rules[v])),
  3: unique(variants[3].map((v) => rules[v])),
  4: [],
  5: [],
})

// ---------------------------------------------------------------- Diagramme auf dem Gitter

export type XScale = 'm-s' | 'km-min' | 'km-h'
export type VScale = 'ms-s' | 'kmh-s'
// [Zeit, Wert] je Kästchen
export type Grid = readonly [number, number]

export const X_UNITS: Readonly<Record<XScale, { readonly t: AUnit; readonly y: AUnit; readonly slope: AUnit; readonly factor: number }>> = {
  'm-s': { t: 's', y: 'm', slope: 'm/s', factor: 1 },
  'km-min': { t: 'min', y: 'km', slope: 'km/h', factor: 60 },
  'km-h': { t: 'h', y: 'km', slope: 'km/h', factor: 1 },
}
export const V_UNITS: Readonly<Record<VScale, { readonly y: AUnit; readonly factor: number }>> = {
  'ms-s': { y: 'm/s', factor: 1 },
  'kmh-s': { y: 'km/h', factor: 1 / 3.6 },
}

const xDiagram = (scale: XScale, grid: Grid, segments: readonly DiaSegment[]): Diagram => {
  const u = X_UNITS[scale]
  return { kind: 'x', segments, tUnit: u.t, yUnit: u.y, tStep: grid[0], yStep: grid[1], slopeUnit: u.slope, slopeFactor: u.factor, areaUnit: '', areaFactor: 1 }
}
const vDiagram = (scale: VScale, grid: Grid, segments: readonly DiaSegment[]): Diagram => {
  const u = V_UNITS[scale]
  return { kind: 'v', segments, tUnit: 's', yUnit: u.y, tStep: grid[0], yStep: grid[1], slopeUnit: 'm/s^2', slopeFactor: u.factor, areaUnit: 'm', areaFactor: u.factor }
}
const aDiagram = (grid: Grid, segments: readonly DiaSegment[]): Diagram => ({
  kind: 'a',
  segments,
  tUnit: 's',
  yUnit: 'm/s^2',
  tStep: grid[0],
  yStep: grid[1],
  slopeUnit: 'm/s^3',
  slopeFactor: 1,
  areaUnit: 'm/s',
  areaFactor: 1,
})

// Streckenzug aus Kästchen: Start bei (t0, y0), je Stück [Dauer, Änderung]
function polyline(grid: Grid, y0: number, pieces: readonly (readonly [number, number])[], t0 = 0): DiaSegment[] {
  let t = t0
  let y = y0
  return pieces.map(([dt, dy]) => {
    const s = { t0: r12(t * grid[0]), t1: r12((t + dt) * grid[0]), y0: r12(y * grid[1]), y1: r12((y + dy) * grid[1]) }
    t += dt
    y += dy
    return s
  })
}
// Treppe (a-t-Diagramm): je Stück [Dauer, Wert] in Kästchen
function stairs(grid: Grid, pieces: readonly (readonly [number, number])[]): DiaSegment[] {
  let t = 0
  return pieces.map(([dt, a]) => {
    const s = { t0: r12(t * grid[0]), t1: r12((t + dt) * grid[0]), y0: r12(a * grid[1]), y1: r12(a * grid[1]) }
    t += dt
    return s
  })
}
const extend = (d: Diagram, seg: DiaSegment): Diagram => ({ ...d, segments: [...d.segments, seg] })
const sign = (x: number) => (x > 1e-12 ? '+' : x < -1e-12 ? '-' : '0')
const shapeOf = (segs: readonly DiaSegment[], kind: 'slope' | 'level') => segs.map((s) => sign(kind === 'slope' ? s.y1 - s.y0 : s.y0)).join('')

// ---------------------------------------------------------------- Körper und Situationen

export type Noun = { readonly nom: string; readonly dat: string; readonly gen: string; readonly ind: string; readonly pron: string }
export const der = (w: string, gen = `${w}s`): Noun => ({ nom: `der ${w}`, dat: `dem ${w}`, gen: `des ${gen}`, ind: `ein ${w}`, pron: 'er' })
export const die = (w: string): Noun => ({ nom: `die ${w}`, dat: `der ${w}`, gen: `der ${w}`, ind: `eine ${w}`, pron: 'sie' })
export const das = (w: string, gen = `${w}s`): Noun => ({ nom: `das ${w}`, dat: `dem ${w}`, gen: `des ${gen}`, ind: `ein ${w}`, pron: 'es' })

type XtSpec = { readonly scale: XScale; readonly grids: readonly Grid[]; readonly v: readonly [number, number]; readonly back?: boolean; readonly pool?: boolean }
type VtSpec = { readonly scale: VScale; readonly grids: readonly Grid[]; readonly v: readonly [number, number]; readonly a: readonly [number, number] }
type AtSpec = { readonly grids: readonly Grid[]; readonly a: readonly [number, number]; readonly v0: readonly number[] }
// Bewegung mit Umkehr im v-t-Diagramm (ms-s): plateau = erst gleichförmig, dann gleichmäßig langsamer bis rückwärts
type UmSpec = { readonly grids: readonly Grid[]; readonly v: readonly [number, number]; readonly a: readonly [number, number]; readonly plateau: boolean; readonly text: string }

type Mover = {
  readonly id: string
  readonly n: Noun
  // Zeitwort der Bewegung in der dritten Person („fährt“, „läuft“)
  readonly verb: string
  readonly xt?: XtSpec
  readonly vt?: readonly VtSpec[]
  readonly at?: AtSpec
  readonly um?: UmSpec
}

const MOVERS: readonly Mover[] = [
  {
    id: 'radfahrerin',
    n: die('Radfahrerin'),
    verb: 'fährt',
    xt: { scale: 'km-h', grids: [[0.5, 5], [1, 10], [0.5, 2]], v: [8, 32] },
    vt: [{ scale: 'ms-s', grids: [[2, 1], [5, 2], [1, 1]], v: [2, 12], a: [0.2, 3] }],
  },
  {
    id: 'laeufer',
    n: der('Läufer'),
    verb: 'läuft',
    xt: { scale: 'm-s', grids: [[10, 20], [5, 10], [20, 50]], v: [1.5, 7], back: true },
    vt: [{ scale: 'ms-s', grids: [[1, 1], [2, 1], [1, 2]], v: [2, 9], a: [0.5, 4] }],
  },
  { id: 'schwimmerin', n: die('Schwimmerin'), verb: 'schwimmt', xt: { scale: 'm-s', grids: [[10, 10], [20, 10], [10, 5]], v: [0.5, 2.2], back: true, pool: true } },
  {
    id: 'modellauto',
    n: das('Modellauto'),
    verb: 'fährt',
    xt: { scale: 'm-s', grids: [[1, 1], [2, 1], [1, 0.5]], v: [0.25, 4], back: true },
    vt: [{ scale: 'ms-s', grids: [[1, 0.5], [2, 1], [1, 1]], v: [0.5, 5], a: [0.2, 3] }],
    um: { grids: [[0.5, 0.5], [1, 0.5], [1, 1]], v: [0.5, 3], a: [0.25, 3], plateau: true, text: 'Ein ferngesteuertes Modellauto fährt geradeaus, bremst gleichmäßig und setzt dann zurück.' },
  },
  { id: 'schiff', n: das('Schiff'), verb: 'fährt', xt: { scale: 'km-h', grids: [[0.5, 5], [1, 10], [1, 20]], v: [8, 45], back: true } },
  { id: 'wanderin', n: die('Wanderin'), verb: 'geht', xt: { scale: 'km-h', grids: [[0.5, 1], [1, 2], [1, 5]], v: [2, 6], back: true } },
  {
    id: 'zug',
    n: der('Zug'),
    verb: 'fährt',
    xt: { scale: 'km-min', grids: [[1, 2], [2, 2], [2, 4], [5, 10]], v: [50, 200] },
    vt: [
      { scale: 'kmh-s', grids: [[10, 20], [20, 20], [10, 10]], v: [40, 200], a: [0.1, 1.3] },
      { scale: 'ms-s', grids: [[10, 5], [20, 5], [10, 2]], v: [10, 55], a: [0.1, 1.3] },
    ],
    at: { grids: [[10, 0.1], [20, 0.2], [10, 0.2]], a: [0.1, 1.2], v0: [0, 10, 20] },
  },
  {
    id: 'lkw',
    n: der('Lkw', 'Lkw'),
    verb: 'fährt',
    xt: { scale: 'km-min', grids: [[2, 1], [4, 2], [1, 0.5]], v: [30, 90] },
    vt: [{ scale: 'kmh-s', grids: [[5, 10], [10, 10], [2, 10]], v: [20, 90], a: [0.3, 6] }],
    at: { grids: [[5, 0.5], [2, 0.5], [10, 0.2]], a: [0.2, 3], v0: [0, 10, 15] },
  },
  {
    id: 'auto',
    n: das('Auto'),
    verb: 'fährt',
    xt: { scale: 'km-min', grids: [[1, 1], [2, 2], [2, 1]], v: [30, 130] },
    vt: [
      { scale: 'kmh-s', grids: [[2, 10], [5, 20], [1, 10]], v: [20, 130], a: [0.5, 9] },
      { scale: 'ms-s', grids: [[2, 5], [1, 2], [5, 5]], v: [5, 35], a: [0.5, 9] },
    ],
    at: { grids: [[2, 0.5], [1, 1], [5, 0.5]], a: [0.5, 6], v0: [0, 5, 10, 15, 20] },
  },
  {
    id: 'strassenbahn',
    n: die('Straßenbahn'),
    verb: 'fährt',
    xt: { scale: 'km-min', grids: [[1, 0.5], [2, 0.5], [2, 1]], v: [15, 60] },
    vt: [{ scale: 'ms-s', grids: [[5, 2], [2, 1], [5, 5]], v: [4, 20], a: [0.3, 1.6] }],
    at: { grids: [[5, 0.5], [2, 0.5], [5, 0.2]], a: [0.2, 1.6], v0: [0, 5, 8] },
  },
  {
    id: 'aufzug',
    n: der('Aufzug'),
    verb: 'fährt',
    vt: [{ scale: 'ms-s', grids: [[1, 0.5], [2, 0.5], [1, 1]], v: [0.5, 4], a: [0.25, 1.6] }],
    at: { grids: [[1, 0.5], [2, 0.2], [1, 0.25]], a: [0.2, 1.6], v0: [0, 1, 2] },
  },
  {
    id: 'motorrad',
    n: das('Motorrad'),
    verb: 'fährt',
    xt: { scale: 'km-min', grids: [[1, 1], [1, 2], [2, 3]], v: [40, 160] },
    vt: [{ scale: 'kmh-s', grids: [[2, 20], [1, 10], [5, 20]], v: [30, 160], a: [1, 9] }],
    at: { grids: [[1, 1], [2, 1], [2, 0.5]], a: [1, 7], v0: [0, 10, 20] },
  },
  {
    id: 'sprinterin',
    n: die('Sprinterin'),
    verb: 'läuft',
    xt: { scale: 'm-s', grids: [[2, 10], [1, 5], [2, 20]], v: [4, 11] },
    vt: [{ scale: 'ms-s', grids: [[1, 2], [1, 1], [2, 2]], v: [4, 11], a: [1, 6] }],
    at: { grids: [[1, 1], [2, 0.5], [1, 0.5]], a: [0.5, 5], v0: [0, 4] },
  },
  {
    id: 'flugzeug',
    n: das('Flugzeug'),
    verb: 'fliegt',
    xt: { scale: 'km-h', grids: [[0.5, 200], [1, 500], [0.5, 100]], v: [400, 950] },
    vt: [{ scale: 'kmh-s', grids: [[5, 50], [10, 50], [10, 100]], v: [100, 320], a: [1, 4] }],
    at: { grids: [[5, 0.5], [10, 0.5], [5, 1]], a: [0.5, 4], v0: [0, 20, 40] },
  },
  {
    id: 'rollwagen',
    n: der('Rollwagen'),
    verb: 'rollt',
    um: { grids: [[0.5, 0.2], [1, 0.2], [0.5, 0.1]], v: [0.2, 1.6], a: [0.1, 1.2], plateau: false, text: 'Ein Rollwagen wird eine schräge Fahrbahn hinaufgestoßen. Er wird gleichmäßig langsamer, hält an und rollt wieder hinab.' },
  },
  {
    id: 'kugel',
    n: die('Kugel'),
    verb: 'rollt',
    um: { grids: [[0.5, 0.1], [1, 0.2], [0.2, 0.1]], v: [0.2, 1.2], a: [0.1, 2.5], plateau: false, text: 'Eine Kugel wird in einer geneigten Rinne hinaufgerollt. Sie wird gleichmäßig langsamer, hält an und rollt zurück.' },
  },
  {
    id: 'rangierlok',
    n: die('Rangierlok'),
    verb: 'fährt',
    xt: { scale: 'm-s', grids: [[5, 10], [10, 20], [10, 10]], v: [0.5, 5], back: true },
    um: { grids: [[5, 0.5], [10, 1], [5, 1]], v: [0.5, 4], a: [0.05, 0.6], plateau: true, text: 'Eine Rangierlok fährt auf einem geraden Gleis, bremst gleichmäßig und fährt dann ohne Halt rückwärts.' },
  },
  { id: 'hund', n: der('Hund', 'Hundes'), verb: 'läuft', xt: { scale: 'm-s', grids: [[1, 2], [2, 5], [1, 5]], v: [1, 9], back: true } },
]

const intro = (d: Diagram, m: Mover) => T`Das ${DIA_TEX[d.kind]} zeigt die Bewegung ${m.n.gen}.`
const WHAT: Readonly<Record<Diagram['kind'], string>> = { x: 'Ort', v: 'Geschwindigkeit', a: 'Beschleunigung' }
const chart = (d: Diagram, m: Mover) => ({ ...diaChart(d), caption: T`${WHAT[d.kind]} ${m.n.gen} über der Zeit` })
const figure = (diagram: Diagram, mode: 'slope' | 'area', at: number, caption: string, extra: { from?: number; start?: number } = {}): DiagramFigure => ({
  diagram,
  mode,
  from: extra.from ?? 0,
  to: diaEnd(diagram),
  at,
  caption,
  ...(extra.start !== undefined ? { start: extra.start } : {}),
})

const SLOPE_CAPTION = 'Verschiebe den Punkt: In jedem Abschnitt zeigt das Steigungsdreieck die Steigung.'
const AREA_CAPTION = 'Verschiebe den Regler oder fülle die Fläche: Die Anzeige rechnet die Fläche bis zum Regler.'

// ================================================================ Rechenart „steigung“

type StVariant = 'xt' | 'vt' | 'abschnitt' | 'abschnitt-vt' | 'weiter-x' | 'weiter-v'
const ST_VARIANTS: Readonly<Record<1 | 2 | 3, readonly StVariant[]>> = { 1: ['xt', 'vt'], 2: ['abschnitt', 'abschnitt-vt'], 3: ['weiter-x', 'weiter-v'] }
export const ST_RULES: Readonly<Record<StVariant, readonly string[]>> = {
  xt: [R.kehrwert, R.endwert, R.flaecheStatt, R.wert, R.vorzeichen],
  vt: [R.kehrwert, R.endwert, R.flaecheStatt, R.wert, R.vorzeichen],
  abschnitt: [R.endwert, R.zeit, R.vorzeichen, R.kehrwert, R.einheit],
  'abschnitt-vt': [R.endwert, R.zeit, R.vorzeichen, R.kehrwert, R.einheit],
  'weiter-x': [R.endwert, R.zeit, R.kehrwert, R.startwert],
  'weiter-v': [R.vorzeichen, R.zeit, R.endwert, R.einheit, R.startwert],
}
export const ST_LEVEL_RULES = levelRules(ST_VARIANTS, ST_RULES)

const FORMULA_HINT_X = T`Die Geschwindigkeit ist die Steigung der Kurve im $x$-$t$-Diagramm.`
const FORMULA_HINT_V = T`Die Beschleunigung ist die Steigung der Kurve im $v$-$t$-Diagramm.`

// Stufe 1: eine Gerade im x-t-Diagramm (Einheiten ohne Umrechnung)
function xtTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const m = c.rng.pick(MOVERS.filter((x) => x.xt && X_UNITS[x.xt.scale].factor === 1))
  const spec = m.xt!
  const grid = c.rng.pick(spec.grids)
  const back = !!spec.back && (c.focus === R.vorzeichen || c.rng.chance(0.4))
  const j = c.rng.int(2, 6)
  const k = c.rng.int(1, 5) * (back ? -1 : 1)
  const y0 = back ? c.rng.int(-k, -k + 2) : c.rng.int(1, 3)
  if (y0 + Math.max(k, 0) > 7) return null
  const segs = polyline(grid, y0, [[j, k]])
  const d = xDiagram(spec.scale, grid, segs)
  const s = segs[0]
  const dx = r12(s.y1 - s.y0)
  const dt = r12(s.t1 - s.t0)
  const v = dx / dt
  if (!nice(v) || !within(v, spec.v)) return null
  const yu = d.yUnit as AUnit
  const tu = d.tUnit as AUnit
  const su = d.slopeUnit as AUnit
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Steigung',
    question: T`Wie bestimmt man die Geschwindigkeit $v$ aus dem $x$-$t$-Diagramm?`,
    right: { tex: T`v = \frac{\Delta x}{\Delta t}`, value: v },
    alts: [
      { rule: R.kehrwert, tex: T`v = \frac{\Delta t}{\Delta x}`, value: dt / dx },
      { rule: R.endwert, tex: T`v = \frac{x}{t}`, value: s.y1 / s.t1 },
      { rule: R.flaecheStatt, tex: T`v = \Delta x \cdot \Delta t`, value: dx * dt },
    ],
    hint: FORMULA_HINT_X,
    detailed: T`Die Geschwindigkeit ist die Steigung im $x$-$t$-Diagramm: Änderung des Orts geteilt durch die Zeitspanne, $v = \frac{\Delta x}{\Delta t}$. Der Ort selbst sagt nichts darüber, wie schnell sich der Körper bewegt.`,
    cards: [C.steigung],
  })
  const vs = numStep(c, {
    id: 'einsetzen',
    title: 'Ablesen und einsetzen',
    question: T`Lies das Steigungsdreieck ab: Wie groß ist $v$?`,
    sym: 'v',
    value: v,
    unit: su,
    wrongs: [...fs.shown, { rule: R.wert, value: s.y1 }, ...(v < 0 ? [{ rule: R.vorzeichen, value: -v }] : [])],
    free: true,
    hint: T`Lies $\Delta x$ und $\Delta t$ zwischen Anfang und Ende der Geraden ab; fällt sie, ist $\Delta x$ negativ.`,
    detailed: T`$\Delta x = ${g(s.y1, yu)} - ${g(s.y0, yu)} = ${g(dx, yu)}$ und $\Delta t = ${g(dt, tu)}$, also $v = \frac{\Delta x}{\Delta t} = \frac{${g(dx, yu)}}{${g(dt, tu)}} = ${q(v, su)}$.${v < 0 ? ' Die Gerade fällt: Der Körper bewegt sich gegen die Achsrichtung zurück.' : ''}`,
    cards: [C.steigung],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, ST_RULES.xt)) return null
  return {
    task: {
      ref,
      instruction: T`Diagramme: Geschwindigkeit aus dem $x$-$t$-Diagramm`,
      note: T`${intro(d, m)} Wie groß ist die Geschwindigkeit ${m.n.gen}?`,
      steps,
      cards: [C.steigung],
      graph: chart(d, m),
      answerLabel: 'v',
      resultLatex: T`v = ${q(v, su)}`,
      resultDiagram: figure(d, 'slope', diaEnd(d) / 2, SLOPE_CAPTION),
    },
    form: `st:1:xt:${back ? 'ab' : 'auf'}:${spec.scale}`,
    substance: m.id,
  }
}

// Stufe 1: eine Gerade im v-t-Diagramm (m/s und s)
function vtTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const m = c.rng.pick(MOVERS.filter((x) => x.vt?.some((o) => o.scale === 'ms-s')))
  const spec = c.rng.pick(m.vt!.filter((o) => o.scale === 'ms-s'))
  const grid = c.rng.pick(spec.grids)
  const brake = c.focus === R.vorzeichen || c.rng.chance(0.4)
  const j = c.rng.int(2, 6)
  const k = c.rng.int(1, 5) * (brake ? -1 : 1)
  const fromRest = !brake && c.focus !== R.endwert && c.rng.chance(0.4)
  const y0 = brake ? c.rng.int(-k, -k + 2) : fromRest ? 0 : c.rng.int(1, 3)
  if (y0 + Math.max(k, 0) > 7) return null
  const segs = polyline(grid, y0, [[j, k]])
  const d = vDiagram('ms-s', grid, segs)
  const s = segs[0]
  const dv = r12(s.y1 - s.y0)
  const dt = r12(s.t1 - s.t0)
  const a = dv / dt
  if (!nice(a) || !within(a, spec.a) || Math.max(s.y0, s.y1) > spec.v[1]) return null
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Steigung',
    question: T`Wie bestimmt man die Beschleunigung $a$ aus dem $v$-$t$-Diagramm?`,
    right: { tex: T`a = \frac{\Delta v}{\Delta t}`, value: a },
    alts: [
      { rule: R.kehrwert, tex: T`a = \frac{\Delta t}{\Delta v}`, value: dt / dv },
      { rule: R.endwert, tex: T`a = \frac{v}{t}`, value: s.y1 / s.t1 },
      { rule: R.flaecheStatt, tex: T`a = \Delta v \cdot \Delta t`, value: dv * dt },
    ],
    hint: FORMULA_HINT_V,
    detailed: T`Die Beschleunigung ist die Steigung im $v$-$t$-Diagramm: Änderung der Geschwindigkeit geteilt durch die Zeitspanne, $a = \frac{\Delta v}{\Delta t}$. Die Fläche unter $v(t)$ wäre die Verschiebung.`,
    cards: [C.steigung],
  })
  const vs = numStep(c, {
    id: 'einsetzen',
    title: 'Ablesen und einsetzen',
    question: T`Lies das Steigungsdreieck ab: Wie groß ist $a$?`,
    sym: 'a',
    value: a,
    unit: 'm/s^2',
    wrongs: [...fs.shown, { rule: R.wert, value: s.y1 }, ...(a < 0 ? [{ rule: R.vorzeichen, value: -a }] : [])],
    free: true,
    hint: T`Lies $\Delta v$ und $\Delta t$ zwischen Anfang und Ende der Geraden ab; fällt sie, ist $\Delta v$ negativ.`,
    detailed: T`$\Delta v = ${g(s.y1, 'm/s')} - ${g(s.y0, 'm/s')} = ${g(dv, 'm/s')}$ und $\Delta t = ${g(dt, 's')}$, also $a = \frac{\Delta v}{\Delta t} = \frac{${g(dv, 'm/s')}}{${g(dt, 's')}} = ${q(a, 'm/s^2')}$.${a < 0 ? ' Die Gerade fällt: Der Körper bremst.' : ''}`,
    cards: [C.steigung],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, ST_RULES.vt)) return null
  return {
    task: {
      ref,
      instruction: T`Diagramme: Beschleunigung aus dem $v$-$t$-Diagramm`,
      note: T`${intro(d, m)} Wie groß ist die Beschleunigung ${m.n.gen}?`,
      steps,
      cards: [C.steigung],
      graph: chart(d, m),
      answerLabel: 'a',
      resultLatex: T`a = ${q(a, 'm/s^2')}`,
      resultDiagram: figure(d, 'slope', diaEnd(d) / 2, SLOPE_CAPTION),
    },
    form: `st:1:vt:${brake ? 'brems' : 'an'}:${fromRest ? 'stand' : 'fahrt'}`,
    substance: m.id,
  }
}

// Streckenzug aus drei Stücken; null, wenn er das Feld verlässt oder eine Steigung nicht passt
function threePieces(c: Ctx, grid: Grid, back: boolean, slopeOk: (axisSlope: number) => boolean, yMin: number): { segs: DiaSegment[]; y0: number } | null {
  const y0 = c.rng.int(yMin, yMin + 2)
  const pieces: [number, number][] = []
  let y = y0
  for (let i = 0; i < 3; i++) {
    const dt = c.rng.int(1, 3)
    const dy = c.rng.int(back ? -4 : 0, 4)
    if (y + dy < 0 || y + dy > 7) return null
    y += dy
    pieces.push([dt, dy])
  }
  if (pieces.every(([, dy]) => dy === 0)) return null
  const segs = polyline(grid, y0, pieces)
  for (const s of segs) if (s.y1 !== s.y0 && !slopeOk((s.y1 - s.y0) / (s.t1 - s.t0))) return null
  return { segs, y0 }
}

// Stufe 2: ein Abschnitt eines Streckenzugs. kind x: v aus dem x-t-Diagramm (km/min in km/h), v: a aus dem v-t-Diagramm (km/h und s)
function abschnittTask(c: Ctx, ref: TaskRef, kind: 'x' | 'v'): PhysCalc | null {
  const wantFactor = c.focus === R.einheit
  let d: Diagram
  let m: Mover
  if (kind === 'x') {
    // gezielt „Vorzeichen“: nur Körper, die auch zurückfahren
    m = c.rng.pick(MOVERS.filter((x) => x.xt && (!wantFactor || X_UNITS[x.xt.scale].factor !== 1) && (c.focus !== R.vorzeichen || (x.xt.back && !x.xt.pool))))
    const spec = m.xt!
    const grid = c.rng.pick(spec.grids)
    const f = X_UNITS[spec.scale].factor
    const back = !!spec.back && !spec.pool && (c.focus === R.vorzeichen || c.rng.chance(0.5))
    const p = threePieces(c, grid, back, (sl) => nice(sl * f) && within(sl * f, spec.v), 0)
    if (!p) return null
    d = xDiagram(spec.scale, grid, p.segs)
  } else {
    m = c.rng.pick(MOVERS.filter((x) => x.vt && (!wantFactor || x.vt.some((o) => o.scale === 'kmh-s'))))
    const spec = c.rng.pick(m.vt!.filter((o) => !wantFactor || o.scale === 'kmh-s'))
    const grid = c.rng.pick(spec.grids)
    const f = V_UNITS[spec.scale].factor
    const p = threePieces(c, grid, true, (sl) => nice(sl) && within(sl * f, spec.a), 0)
    if (!p || p.segs.some((s) => Math.max(s.y0, s.y1) > spec.v[1])) return null
    d = vDiagram(spec.scale, grid, p.segs)
  }
  const candidates = [1, 2].filter((i) => d.segments[i].y1 !== d.segments[i].y0 && (c.focus !== R.vorzeichen || d.segments[i].y1 < d.segments[i].y0))
  if (candidates.length === 0) return null
  const i = c.rng.pick(candidates)
  const S = d.segments[i]
  const f = d.slopeFactor
  const dy = r12(S.y1 - S.y0)
  const dt = r12(S.t1 - S.t0)
  const value = (dy / dt) * f
  const yu = d.yUnit as AUnit
  const tu = d.tUnit as AUnit
  const su = d.slopeUnit as AUnit
  const Y = kind === 'x' ? 'x' : 'v'
  const sym = kind === 'x' ? 'v' : 'a'
  const pair = (y: number, t: number) => T`\Delta ${Y} = ${g(y, yu)},\quad \Delta t = ${g(t, tu)}`
  const st1 = textStep(c, {
    id: 'dreieck',
    title: 'Steigungsdreieck',
    question: T`Lies das Steigungsdreieck des Abschnitts von $t = ${g(S.t0, tu)}$ bis $t = ${g(S.t1, tu)}$ ab.`,
    right: pair(dy, dt),
    rightValue: value,
    wrong: [
      { rule: R.endwert, content: pair(S.y1, S.t1), value: (S.y1 / S.t1) * f },
      { rule: R.zeit, content: pair(dy, S.t1), value: (dy / S.t1) * f },
      ...(dy < 0 ? [{ rule: R.vorzeichen, content: pair(-dy, dt), value: -value }] : []),
    ],
    hint: T`Änderungen sind „Ende minus Anfang“ des Abschnitts, für $${Y}$ und für $t$.`,
    detailed: T`Am Anfang des Abschnitts: $t = ${g(S.t0, tu)}$, $${Y} = ${g(S.y0, yu)}$; am Ende: $t = ${g(S.t1, tu)}$, $${Y} = ${g(S.y1, yu)}$. Also $\Delta ${Y} = ${g(S.y1, yu)} - ${g(S.y0, yu)} = ${g(dy, yu)}$ und $\Delta t = ${g(S.t1, tu)} - ${g(S.t0, tu)} = ${g(dt, tu)}$.`,
    cards: [C.steigung],
  })
  const conv =
    f === 60
      ? T` = ${n(dy / dt)}\,\frac{\mathrm{km}}{\mathrm{min}} = ${n(dy / dt)} \cdot 60\,\frac{\mathrm{km}}{\mathrm{h}}`
      : f === 1
        ? ''
        : T` = ${n(dy / dt)}\,\frac{\mathrm{km/h}}{\mathrm{s}} = \frac{${n(dy / dt)}}{3{,}6}\,\frac{\mathrm{m/s}}{\mathrm{s}}`
  const why = f === 60 ? ' Eine Stunde hat 60 Minuten.' : f === 1 ? '' : T` Es ist $1\,\mathrm{km/h} = \frac{1}{3{,}6}\,\mathrm{m/s}$.`
  const vs = numStep(c, {
    id: 'einsetzen',
    title: kind === 'x' ? 'Geschwindigkeit' : 'Beschleunigung',
    question: T`Wie groß ist $${sym}$ in diesem Abschnitt, in $${unitTex(su)}$?`,
    sym,
    value,
    unit: su,
    wrongs: [...st1.shown, { rule: R.kehrwert, value: (dt / dy) * f }, ...(f !== 1 ? [{ rule: R.einheit, value: dy / dt }] : [])],
    free: true,
    hint: f === 1 ? T`Steigung: $${sym} = \frac{\Delta ${Y}}{\Delta t}$.` : T`Steigung $${sym} = \frac{\Delta ${Y}}{\Delta t}$, dann die Einheit umrechnen.`,
    detailed: T`$${sym} = \frac{\Delta ${Y}}{\Delta t} = \frac{${g(dy, yu)}}{${g(dt, tu)}}${conv} = ${q(value, su)}$.${why}`,
    cards: [C.steigung],
  })
  const steps = [st1.step, vs.step]
  const variant: StVariant = kind === 'x' ? 'abschnitt' : 'abschnitt-vt'
  if (!usable(steps, c.focus, ST_RULES[variant])) return null
  const asks = kind === 'x' ? T`Wie groß ist die Geschwindigkeit ${m.n.gen}` : T`Wie groß ist die Beschleunigung ${m.n.gen}`
  return {
    task: {
      ref,
      instruction: kind === 'x' ? T`Diagramme: Geschwindigkeit in einem Abschnitt` : T`Diagramme: Beschleunigung in einem Abschnitt`,
      note: T`${intro(d, m)} ${asks} zwischen $t = ${g(S.t0, tu)}$ und $t = ${g(S.t1, tu)}$, in $${unitTex(su)}$?`,
      steps,
      cards: [C.steigung],
      graph: chart(d, m),
      answerLabel: sym,
      resultLatex: T`${sym} = ${q(value, su)}`,
      resultDiagram: figure(d, 'slope', (S.t0 + S.t1) / 2, SLOPE_CAPTION),
    },
    form: `st:2:${variant}:${kind === 'x' ? m.xt!.scale : d.yUnit === 'km/h' ? 'kmh-s' : 'ms-s'}:${i}:${shapeOf(d.segments, 'slope')}`,
    substance: m.id,
  }
}

// Stufe 3, x-t: Der Körper bewegt sich nach dem Diagramm gleichförmig weiter; wann erreicht er einen Ort?
function weiterXTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const m = c.rng.pick(MOVERS.filter((x) => x.xt && !x.xt.pool && X_UNITS[x.xt.scale].factor === 1))
  const spec = m.xt!
  const grid = c.rng.pick(spec.grids)
  const stands = c.rng.chance(0.4)
  const dt1 = c.rng.int(1, 3)
  const dy1 = stands ? 0 : c.rng.int(1, 3)
  const dt2 = c.rng.int(1, 3)
  const dy2 = c.rng.int(1, 4)
  const y0 = c.rng.int(0, 2)
  if (y0 + dy1 + dy2 > 7) return null
  const segs = polyline(grid, y0, [[dt1, dy1], [dt2, dy2]])
  const d = xDiagram(spec.scale, grid, segs)
  const S = segs[1]
  const dx = r12(S.y1 - S.y0)
  const dt = r12(S.t1 - S.t0)
  const v = dx / dt
  if (!nice(v) || !within(v, spec.v)) return null
  // Form: erst stehen, oder erst schneller bzw. langsamer als am Ende (die Gerade knickt nach unten bzw. oben)
  let first = 'steht'
  if (!stands) {
    const v1 = (segs[0].y1 - segs[0].y0) / (segs[0].t1 - segs[0].t0)
    if (!nice(v1) || !within(v1, spec.v) || alike(v1, v)) return null
    first = v1 > v ? 'schneller' : 'langsamer'
  }
  const e = c.rng.int(2, 6)
  const tZ = r12(S.t1 + e * grid[0])
  const xZ = r12(S.y1 + v * (tZ - S.t1))
  if (!exact3(xZ) || !exact3(tZ)) return null
  const yu = d.yUnit as AUnit
  const tu = d.tUnit as AUnit
  const su = d.slopeUnit as AUnit
  const vs = numStep(c, {
    id: 'geschwindigkeit',
    title: 'Geschwindigkeit',
    question: T`Wie groß ist die Geschwindigkeit $v$ im letzten Abschnitt?`,
    sym: 'v',
    value: v,
    unit: su,
    wrongs: [
      { rule: R.endwert, value: S.y1 / S.t1 },
      { rule: R.zeit, value: dx / S.t1 },
      { rule: R.kehrwert, value: dt / dx },
    ],
    hint: T`Steigungsdreieck des letzten Abschnitts: $v = \frac{\Delta x}{\Delta t}$, beides „Ende minus Anfang“.`,
    detailed: T`$v = \frac{\Delta x}{\Delta t} = \frac{${g(S.y1, yu)} - ${g(S.y0, yu)}}{${g(S.t1, tu)} - ${g(S.t0, tu)}} = \frac{${g(dx, yu)}}{${g(dt, tu)}} = ${q(v, su)}$.`,
    cards: [C.steigung],
  })
  const eq = (rhs: string) => T`${n(xZ)} = ${rhs}`
  const st2 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Der letzte Punkt des Diagramms ist $(${n(S.t1)} \mid ${n(S.y1)})$. Welche Gleichung gilt für den Zeitpunkt $t$ (in $${unitTex(tu)}$), zu dem ${m.n.pron} $x = ${g(xZ, yu)}$ erreicht?`,
    right: eq(T`${n(S.y1)} + ${n(v)} \cdot (t - ${n(S.t1)})`),
    rightValue: tZ,
    wrong: [
      { rule: R.startwert, content: eq(T`${n(v)} \cdot t`), value: xZ / v },
      { rule: R.zeit, content: eq(T`${n(S.y1)} + ${n(v)} \cdot t`), value: (xZ - S.y1) / v },
      { rule: R.startwert, content: eq(T`${n(v)} \cdot (t - ${n(S.t1)})`), value: S.t1 + xZ / v },
    ],
    hint: T`Vom letzten Punkt aus geht es mit derselben Steigung weiter: Ort dort plus $v$ mal die Zeit seitdem.`,
    detailed: T`Ab dem letzten Punkt gilt $x = x_\mathrm{E} + v\,(t - t_\mathrm{E})$ mit $t_\mathrm{E} = ${g(S.t1, tu)}$ und $x_\mathrm{E} = ${g(S.y1, yu)}$: $${n(xZ)} = ${n(S.y1)} + ${n(v)} \cdot (t - ${n(S.t1)})$.`,
    cards: [C.weiter],
  })
  const ts = numStep(c, {
    id: 'zeitpunkt',
    title: 'Zeitpunkt',
    question: T`Zu welchem Zeitpunkt $t$ erreicht ${m.n.pron} $x = ${g(xZ, yu)}$?`,
    sym: 't',
    value: tZ,
    unit: tu,
    wrongs: [...st2.shown, ...vs.kept.map((w) => ({ rule: w.rule, value: S.t1 + (xZ - S.y1) / w.value }))],
    free: true,
    hint: T`Nach $t$ auflösen: erst $x_\mathrm{E}$ abziehen, durch $v$ teilen, dann $t_\mathrm{E}$ addieren.`,
    detailed: T`$t - ${n(S.t1)} = \frac{${n(xZ)} - ${n(S.y1)}}{${n(v)}} = ${n(tZ - S.t1)}$, also $t = ${q(tZ, tu)}$.`,
    cards: [C.weiter],
  })
  const steps = [vs.step, st2.step, ts.step]
  if (!usable(steps, c.focus, ST_RULES['weiter-x'])) return null
  const long = extend(d, { t0: S.t1, t1: tZ, y0: S.y1, y1: xZ })
  return {
    task: {
      ref,
      instruction: T`Diagramme: Wann ist der Ort erreicht?`,
      note: T`${intro(d, m)} Danach ${m.verb} ${m.n.pron} gleichförmig so weiter wie im letzten Abschnitt. Zu welchem Zeitpunkt erreicht ${m.n.pron} den Ort $x = ${g(xZ, yu)}$?`,
      steps,
      cards: [C.weiter],
      graph: chart(d, m),
      answerLabel: 't',
      resultLatex: T`t = ${q(tZ, tu)}`,
      resultDiagram: figure(long, 'slope', (S.t1 + tZ) / 2, T`Die Gerade geht mit derselben Steigung weiter, bis $x = ${g(xZ, yu)}$ erreicht ist.`),
    },
    form: `st:3:weiter-x:${spec.scale}:${first}`,
    substance: m.id,
  }
}

// Stufe 3, v-t: Der Körper bremst nach dem Diagramm gleichmäßig weiter; wann steht er?
function weiterVTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const wantFactor = c.focus === R.einheit
  const m = c.rng.pick(MOVERS.filter((x) => x.vt && (!wantFactor || x.vt.some((o) => o.scale === 'kmh-s'))))
  const spec = c.rng.pick(m.vt!.filter((o) => !wantFactor || o.scale === 'kmh-s'))
  const grid = c.rng.pick(spec.grids)
  const f = V_UNITS[spec.scale].factor
  const first = c.rng.pick(['konstant', 'an'] as const)
  const dt1 = c.rng.int(1, 3)
  const va = c.rng.int(3, 6)
  const v0 = first === 'konstant' ? va : c.rng.int(0, va - 2)
  const dt2 = c.rng.int(1, 3)
  const dv2 = -c.rng.int(1, va - 1)
  const segs = polyline(grid, v0, [[dt1, va - v0], [dt2, dv2]])
  const d = vDiagram(spec.scale, grid, segs)
  const S = segs[1]
  const dv = r12(S.y1 - S.y0)
  const dt = r12(S.t1 - S.t0)
  const aAxis = dv / dt
  const a = aAxis * f
  if (!nice(aAxis) || !within(a, spec.a) || S.y0 > spec.v[1]) return null
  if (first === 'an') {
    const a1 = (segs[0].y1 - segs[0].y0) / (segs[0].t1 - segs[0].t0)
    if (!nice(a1) || !within(a1 * f, spec.a)) return null
  }
  const tS = r12(S.t1 - S.y1 / aAxis)
  if (!exact3(tS)) return null
  const yu = d.yUnit as AUnit
  const vbSI = S.y1 * f
  const as = numStep(c, {
    id: 'beschleunigung',
    title: 'Beschleunigung',
    question: T`Wie groß ist die Beschleunigung $a$ beim Bremsen, in $\mathrm{m/s^2}$?`,
    sym: 'a',
    value: a,
    unit: 'm/s^2',
    wrongs: [
      { rule: R.vorzeichen, value: -a },
      { rule: R.zeit, value: (dv / S.t1) * f },
      { rule: R.endwert, value: (S.y1 / S.t1) * f },
      ...(f !== 1 ? [{ rule: R.einheit, value: aAxis }] : []),
    ],
    hint: T`Steigung des letzten Abschnitts; er fällt, also ist $a$ negativ.${f !== 1 ? T` Dann $\mathrm{km/h}$ in $\mathrm{m/s}$ umrechnen.` : ''}`,
    detailed: T`$a = \frac{\Delta v}{\Delta t} = \frac{${g(S.y1, yu)} - ${g(S.y0, yu)}}{${g(S.t1, 's')} - ${g(S.t0, 's')}} = \frac{${g(dv, yu)}}{${g(dt, 's')}}${f !== 1 ? T` = \frac{${n(aAxis)}}{3{,}6}\,\mathrm{m/s^2}` : ''} = ${q(a, 'm/s^2')}$.`,
    cards: [C.steigung],
  })
  const TS = T`t_\mathrm{S}`
  const st2 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Der letzte Punkt des Diagramms ist $(t_\mathrm{E} \mid v_\mathrm{E})$. Welche Gleichung gilt für den Zeitpunkt $${TS}$, zu dem ${m.n.pron} steht?`,
    right: T`0 = v_\mathrm{E} + a\,(${TS} - t_\mathrm{E})`,
    rightValue: tS,
    wrong: [
      { rule: R.zeit, content: T`0 = v_\mathrm{E} + a\,${TS}`, value: -vbSI / a },
      { rule: R.startwert, content: T`0 = a\,(${TS} - t_\mathrm{E})`, value: S.t1 },
      { rule: R.vorzeichen, content: T`0 = v_\mathrm{E} - a\,(${TS} - t_\mathrm{E})`, value: S.t1 + vbSI / a },
    ],
    hint: T`Ab dem letzten Punkt nimmt $v$ in jeder Sekunde um $|a|$ ab, bis $v = 0$.`,
    detailed: T`Ab dem letzten Punkt gilt $v = v_\mathrm{E} + a\,(t - t_\mathrm{E})$ mit $a < 0$. Beim Stillstand ist $v = 0$: $0 = v_\mathrm{E} + a\,(${TS} - t_\mathrm{E})$.`,
    cards: [C.weiter],
  })
  const ts = numStep(c, {
    id: 'zeitpunkt',
    title: 'Zeitpunkt',
    question: T`Zu welchem Zeitpunkt $${TS}$ steht ${m.n.pron}?`,
    sym: TS,
    value: tS,
    unit: 's',
    wrongs: [...st2.shown, ...as.kept.map((w) => ({ rule: w.rule, value: S.t1 + vbSI / Math.abs(w.value) }))],
    free: true,
    hint: T`$${TS} = t_\mathrm{E} - \frac{v_\mathrm{E}}{a}$, mit $v_\mathrm{E}$ in $\mathrm{m/s}$.`,
    detailed: T`$t_\mathrm{E} = ${g(S.t1, 's')}$, $v_\mathrm{E} = ${g(S.y1, yu)}${f !== 1 ? T` = ${q(vbSI, 'm/s')}` : ''}$: $${TS} = ${g(S.t1, 's')} - \frac{${f !== 1 ? q(vbSI, 'm/s') : g(S.y1, yu)}}{${q(a, 'm/s^2')}} = ${q(tS, 's')}$.`,
    cards: [C.weiter],
  })
  const steps = [as.step, st2.step, ts.step]
  if (!usable(steps, c.focus, ST_RULES['weiter-v'])) return null
  const long = extend(d, { t0: S.t1, t1: tS, y0: S.y1, y1: 0 })
  return {
    task: {
      ref,
      instruction: T`Diagramme: Wann steht der Körper?`,
      note: T`${intro(d, m)} Am Ende des Diagramms bremst ${m.n.pron} noch, und zwar gleichmäßig so weiter bis zum Stillstand. Zu welchem Zeitpunkt steht ${m.n.pron}?`,
      steps,
      cards: [C.weiter],
      graph: chart(d, m),
      answerLabel: TS,
      resultLatex: T`${TS} = ${q(tS, 's')}`,
      resultDiagram: figure(long, 'slope', (S.t1 + tS) / 2, T`Die Gerade geht mit derselben Steigung weiter bis $v = 0$.`),
    },
    form: `st:3:weiter-v:${spec.scale}:${first}`,
    substance: m.id,
  }
}

function stTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = ST_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => ST_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as StVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as StVariant
  switch (variant) {
    case 'xt':
      return attempt(() => xtTask(c, ref))
    case 'vt':
      return attempt(() => vtTask(c, ref))
    case 'abschnitt':
      return attempt(() => abschnittTask(c, ref, 'x'))
    case 'abschnitt-vt':
      return attempt(() => abschnittTask(c, ref, 'v'))
    case 'weiter-x':
      return attempt(() => weiterXTask(c, ref))
    case 'weiter-v':
      return attempt(() => weiterVTask(c, ref))
  }
}

// ================================================================ Rechenart „flaeche“

type FlVariant = 'dreieck' | 'rechteck' | 'at' | 'gesamt' | 'mittel' | 'at-v' | 'umkehr' | 'wann'
const FL_VARIANTS: Readonly<Record<1 | 2 | 3, readonly FlVariant[]>> = { 1: ['dreieck', 'rechteck', 'at'], 2: ['gesamt', 'mittel', 'at-v'], 3: ['umkehr', 'wann'] }
export const FL_RULES: Readonly<Record<FlVariant, readonly string[]>> = {
  dreieck: [R.halb, R.steigungStatt],
  rechteck: [R.zeit, R.steigungStatt],
  at: [R.groesse, R.steigungStatt, R.vorzeichen, R.zeit],
  gesamt: [R.halb, R.rechteck, R.zeit, R.einheit],
  mittel: [R.halb, R.rechteck, R.zeit, R.einheit, R.mittel],
  'at-v': [R.unter, R.groesse, R.zeit, R.startwert],
  umkehr: [R.unter, R.halb, R.zeit, R.weg, R.startwert],
  wann: [R.halb, R.einheit, R.rechteck, R.zeit, R.startwert],
}
export const FL_LEVEL_RULES = levelRules(FL_VARIANTS, FL_RULES)

const msMovers = () => MOVERS.filter((x) => x.vt?.some((o) => o.scale === 'ms-s'))
const msSpec = (m: Mover) => m.vt!.filter((o) => o.scale === 'ms-s')

// Stufe 1: Dreieck unter v(t) (aus dem Stand anfahren bzw. bis zum Stillstand bremsen)
function dreieckTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const m = c.rng.pick(msMovers())
  const spec = c.rng.pick(msSpec(m))
  const grid = c.rng.pick(spec.grids)
  const brake = c.rng.chance(0.5)
  const j = c.rng.int(2, 6)
  const k = c.rng.int(2, 6)
  const segs = polyline(grid, brake ? k : 0, [[j, brake ? -k : k]])
  const d = vDiagram('ms-s', grid, segs)
  const s = segs[0]
  const v1 = Math.max(s.y0, s.y1)
  const t1 = s.t1
  const dx = 0.5 * v1 * t1
  if (!within((s.y1 - s.y0) / t1, spec.a) || v1 > spec.v[1] || !nice(dx)) return null
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Fläche',
    question: T`Die Fläche unter $v(t)$ ist ein Dreieck mit der größten Geschwindigkeit $v_1$ und der Dauer $t_1$. Wie groß ist die Verschiebung $\Delta x$?`,
    right: { tex: T`\Delta x = \frac{1}{2}\,v_1\,t_1`, value: dx },
    alts: [
      { rule: R.halb, tex: T`\Delta x = v_1\,t_1`, value: v1 * t1 },
      { rule: R.steigungStatt, tex: T`\Delta x = \frac{v_1}{t_1}`, value: v1 / t1 },
    ],
    hint: 'Ein Dreieck ist ein halbes Rechteck.',
    detailed: T`Die Verschiebung ist die Fläche unter $v(t)$. Das Dreieck ist ein halbes Rechteck: $\Delta x = \frac{1}{2}\,v_1\,t_1$. Der Quotient $\frac{v_1}{t_1}$ wäre die Steigung, also die Beschleunigung.`,
    cards: [C.flaeche],
  })
  const vs = numStep(c, {
    id: 'einsetzen',
    title: 'Ablesen und einsetzen',
    question: T`Lies ab und setze ein: Wie groß ist $\Delta x$?`,
    sym: T`\Delta x`,
    value: dx,
    unit: 'm',
    wrongs: fs.shown,
    free: true,
    hint: T`$v_1$ ist der größte Wert an der senkrechten Achse, $t_1$ die Dauer an der Zeitachse.`,
    detailed: T`$v_1 = ${g(v1, 'm/s')}$, $t_1 = ${g(t1, 's')}$: $\Delta x = \frac{1}{2} \cdot ${g(v1, 'm/s')} \cdot ${g(t1, 's')} = ${q(dx, 'm')}$.`,
    cards: [C.flaeche],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, FL_RULES.dreieck)) return null
  return {
    task: {
      ref,
      instruction: T`Diagramme: Fläche unter dem $v$-$t$-Diagramm`,
      note: T`${intro(d, m)} Wie weit ${m.verb} ${m.n.pron} in dieser Zeit?`,
      steps,
      cards: [C.flaeche],
      graph: chart(d, m),
      answerLabel: T`\Delta x`,
      resultLatex: T`\Delta x = ${q(dx, 'm')}`,
      resultDiagram: figure(d, 'area', t1, AREA_CAPTION),
    },
    form: `fl:1:dreieck:${brake ? 'brems' : 'an'}`,
    substance: m.id,
  }
}

// Stufe 1: Rechteck unter v(t) zwischen zwei Zeitpunkten (vorher anfahren bzw. abbremsen)
function rechteckTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const m = c.rng.pick(msMovers())
  const spec = c.rng.pick(msSpec(m))
  const grid = c.rng.pick(spec.grids)
  const before = c.rng.pick(['an', 'brems'] as const)
  const V = c.rng.int(2, 5)
  const start = before === 'an' ? 0 : V + c.rng.int(1, 2)
  const dt1 = c.rng.int(1, 3)
  const dt2 = c.rng.int(2, 5)
  const segs = polyline(grid, start, [[dt1, V - start], [dt2, 0]])
  const d = vDiagram('ms-s', grid, segs)
  const [s1, S] = segs
  const v = S.y0
  const dt = r12(S.t1 - S.t0)
  const dx = v * dt
  if (!within((s1.y1 - s1.y0) / (s1.t1 - s1.t0), spec.a) || !within(v, spec.v) || s1.y0 > spec.v[1] || !nice(dx)) return null
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Fläche',
    question: T`Unter $v(t)$ liegt zwischen $t_1$ und $t_2$ ein Rechteck. Wie groß ist die Verschiebung $\Delta x$ in dieser Zeit?`,
    right: { tex: T`\Delta x = v\,(t_2 - t_1)`, value: dx },
    alts: [
      { rule: R.zeit, tex: T`\Delta x = v\,t_2`, value: v * S.t1 },
      { rule: R.steigungStatt, tex: T`\Delta x = \frac{v}{t_2 - t_1}`, value: v / dt },
    ],
    hint: 'Fläche eines Rechtecks: Höhe mal Breite. Die Breite ist eine Zeitspanne.',
    detailed: T`Die Verschiebung ist die Fläche unter $v(t)$: Höhe $v$ mal Breite $t_2 - t_1$. Mit $t_2$ allein zählte man die Zeit vor $t_1$ mit.`,
    cards: [C.flaeche],
  })
  const vs = numStep(c, {
    id: 'einsetzen',
    title: 'Ablesen und einsetzen',
    question: T`Lies ab und setze ein: Wie groß ist $\Delta x$?`,
    sym: T`\Delta x`,
    value: dx,
    unit: 'm',
    wrongs: fs.shown,
    free: true,
    hint: T`Lies $v$ zwischen $t_1$ und $t_2$ ab.`,
    detailed: T`$\Delta x = ${g(v, 'm/s')} \cdot (${g(S.t1, 's')} - ${g(S.t0, 's')}) = ${g(v, 'm/s')} \cdot ${g(dt, 's')} = ${q(dx, 'm')}$.`,
    cards: [C.flaeche],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, FL_RULES.rechteck)) return null
  return {
    task: {
      ref,
      instruction: T`Diagramme: Fläche unter dem $v$-$t$-Diagramm`,
      note: T`${intro(d, m)} Wie weit ${m.verb} ${m.n.pron} zwischen $t_1 = ${g(S.t0, 's')}$ und $t_2 = ${g(S.t1, 's')}$?`,
      steps,
      cards: [C.flaeche],
      graph: chart(d, m),
      answerLabel: T`\Delta x`,
      resultLatex: T`\Delta x = ${q(dx, 'm')}`,
      resultDiagram: figure(d, 'area', S.t1, AREA_CAPTION, { from: S.t0 }),
    },
    form: `fl:1:rechteck:${before}`,
    substance: m.id,
  }
}

// Stufe 1: Rechteck unter a(t): Änderung der Geschwindigkeit
function atTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const m = c.rng.pick(MOVERS.filter((x) => x.at))
  const spec = m.at!
  const grid = c.rng.pick(spec.grids)
  const brake = c.focus === R.vorzeichen || (c.focus !== R.groesse && c.rng.chance(0.35))
  const later = c.focus === R.zeit || c.rng.chance(0.5)
  const ak = c.rng.int(1, 5) * (brake ? -1 : 1)
  const dtA = c.rng.int(2, 5)
  const pieces: [number, number][] = later ? [[c.rng.int(1, 3), 0], [dtA, ak]] : [[dtA, ak], [c.rng.int(1, 3), 0]]
  const segs = stairs(grid, pieces)
  const d = aDiagram(grid, segs)
  const S = segs[later ? 1 : 0]
  const a = S.y0
  const dt = r12(S.t1 - S.t0)
  const dv = a * dt
  if (!within(a, spec.a) || !nice(dv) || Math.abs(dv) > 40) return null
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Fläche',
    question: T`Was gibt die Fläche unter $a(t)$ in der Zeitspanne $\Delta t$ an?`,
    right: { tex: T`\Delta v = a\,\Delta t`, value: dv },
    alts: [
      { rule: R.groesse, tex: T`\Delta x = \frac{1}{2}\,a\,\Delta t^2`, value: 0.5 * a * dt * dt },
      { rule: R.steigungStatt, tex: T`\Delta v = \frac{a}{\Delta t}`, value: a / dt },
    ],
    hint: T`Einheit der Fläche: $\mathrm{m/s^2} \cdot \mathrm{s}$.`,
    detailed: T`Die Fläche unter $a(t)$ ist die Änderung der Geschwindigkeit: $\Delta v = a\,\Delta t$, Einheit $\mathrm{m/s^2} \cdot \mathrm{s} = \mathrm{m/s}$. Die Verschiebung ist die Fläche unter $v(t)$, nicht unter $a(t)$.`,
    cards: [C.flaeche],
  })
  const vs = numStep(c, {
    id: 'einsetzen',
    title: 'Ablesen und einsetzen',
    question: T`Lies ab und setze ein: Um wie viel ändert sich die Geschwindigkeit, $\Delta v$?`,
    sym: T`\Delta v`,
    value: dv,
    unit: 'm/s',
    wrongs: [...fs.shown, ...(dv < 0 ? [{ rule: R.vorzeichen, value: -dv }] : []), ...(later ? [{ rule: R.zeit, value: a * S.t1 }] : [])],
    free: true,
    hint: T`Die Breite des Rechtecks ist die Zeitspanne, in der $a$ wirkt; liegt es unter der Zeitachse, ist die Fläche negativ.`,
    detailed: T`$\Delta v = a\,\Delta t = ${g(a, 'm/s^2')} \cdot ${g(dt, 's')} = ${q(dv, 'm/s')}$.${dv < 0 ? ' Die Fläche liegt unter der Zeitachse: Die Geschwindigkeit nimmt ab.' : ''}`,
    cards: [C.flaeche],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, FL_RULES.at)) return null
  return {
    task: {
      ref,
      instruction: T`Diagramme: Fläche unter dem $a$-$t$-Diagramm`,
      note: T`${intro(d, m)} Um wie viel ändert sich die Geschwindigkeit zwischen $t = ${g(S.t0, 's')}$ und $t = ${g(S.t1, 's')}$?`,
      steps,
      cards: [C.flaeche],
      graph: chart(d, m),
      answerLabel: T`\Delta v`,
      resultLatex: T`\Delta v = ${q(dv, 'm/s')}`,
      resultDiagram: figure(d, 'area', S.t1, AREA_CAPTION, { from: S.t0 }),
    },
    form: `fl:1:at:${brake ? 'brems' : 'an'}:${later ? 'spaeter' : 'gleich'}`,
    substance: m.id,
  }
}

// Fahrt mit zwei oder drei Stücken über der Zeitachse (v ≥ 0, kein Stück mit v = 0), mindestens eine Rampe
function tripShape(c: Ctx, spec: VtSpec, grid: Grid): DiaSegment[] | null {
  const count = c.rng.int(2, 3)
  let y = c.rng.chance(0.6) ? 0 : c.rng.int(1, 3)
  const y0 = y
  const pieces: [number, number][] = []
  for (let i = 0; i < count; i++) {
    const dt = c.rng.int(1, 4)
    const dy = c.rng.int(-4, 4)
    if (y + dy < 0 || y + dy > 7 || (y === 0 && dy === 0)) return null
    y += dy
    pieces.push([dt, dy])
  }
  if (pieces.every(([, dy]) => dy === 0) || pieces.reduce((s, [dt]) => s + dt, 0) > 9) return null
  const segs = polyline(grid, y0, pieces)
  const f = V_UNITS[spec.scale].factor
  for (const s of segs) {
    if (s.y0 === s.y1) continue
    const sl = (s.y1 - s.y0) / (s.t1 - s.t0)
    if (!within(sl * f, spec.a)) return null
  }
  if (Math.max(...segs.map((s) => Math.max(s.y0, s.y1))) > spec.v[1]) return null
  return segs
}

// Teilflächen als Rechnung mit Zahlen (Einheiten der Achsen): richtig, ½ beim ersten Dreieck vergessen, Zeitpunkte statt
// Zeitspannen, alles als ein Rechteck
function pieceTerm(s: DiaSegment, dt: number, half = true): string {
  if (s.y0 === s.y1) return T`${n(s.y0)} \cdot ${n(dt)}`
  if (s.y0 === 0 || s.y1 === 0) return half ? T`\frac{1}{2} \cdot ${n(s.y0 + s.y1)} \cdot ${n(dt)}` : T`${n(s.y0 + s.y1)} \cdot ${n(dt)}`
  return half ? T`\frac{${n(s.y0)} + ${n(s.y1)}}{2} \cdot ${n(dt)}` : T`${n(Math.max(s.y0, s.y1))} \cdot ${n(dt)}`
}
type AreaWays = { readonly right: number; readonly halb: number; readonly zeit: number; readonly rechteck: number; readonly tex: { right: string; halb: string; zeit: string; rechteck: string } }
function areaWays(segs: readonly DiaSegment[]): AreaWays {
  const ramp = segs.findIndex((s) => s.y0 !== s.y1)
  const mean = (s: DiaSegment) => (s.y0 + s.y1) / 2
  const right = segs.reduce((sum, s) => sum + mean(s) * (s.t1 - s.t0), 0)
  const halb = segs.reduce((sum, s, i) => sum + (i === ramp ? Math.max(s.y0, s.y1) : mean(s)) * (s.t1 - s.t0), 0)
  const zeit = segs.reduce((sum, s) => sum + mean(s) * s.t1, 0)
  const top = Math.max(...segs.map((s) => Math.max(s.y0, s.y1)))
  const end = segs.at(-1)!.t1
  const sum = (terms: string[]) => T`\Delta x = ${terms.join(' + ')}`
  return {
    right,
    halb,
    zeit,
    rechteck: top * end,
    tex: {
      right: sum(segs.map((s) => pieceTerm(s, r12(s.t1 - s.t0)))),
      halb: sum(segs.map((s, i) => pieceTerm(s, r12(s.t1 - s.t0), i !== ramp))),
      zeit: sum(segs.map((s) => pieceTerm(s, s.t1))),
      rechteck: T`\Delta x = ${n(top)} \cdot ${n(end)}`,
    },
  }
}

// Stufe 2: ganze Fahrt in Teilflächen (gesamt) bzw. danach die mittlere Geschwindigkeit (mittel)
function gesamtTask(c: Ctx, ref: TaskRef, mean: boolean): PhysCalc | null {
  const wantFactor = c.focus === R.einheit
  const m = c.rng.pick(MOVERS.filter((x) => x.vt && (!wantFactor || x.vt.some((o) => o.scale === 'kmh-s'))))
  const spec = c.rng.pick(m.vt!.filter((o) => !wantFactor || o.scale === 'kmh-s'))
  const grid = c.rng.pick(spec.grids)
  const segs = tripShape(c, spec, grid)
  if (!segs) return null
  const d = vDiagram(spec.scale, grid, segs)
  const f = d.areaFactor
  const yu = d.yUnit as AUnit
  const w = areaWays(segs)
  const end = diaEnd(d)
  const dx = w.right * f
  if (!nice(w.right) || Math.abs(diaArea(d, 0, end) - w.right) > 1e-6 * w.right) return null
  const unitsText = T`(Zahlen in $${unitTex(yu)}$ und $\mathrm{s}$)`
  const st1 = mean
    ? null
    : textStep(c, {
        id: 'teilflaechen',
        title: 'Teilflächen',
        question: T`Welche Rechnung gibt die Fläche unter $v(t)$ von $t = 0$ bis $t = ${g(end, 's')}$? ${unitsText}`,
        right: w.tex.right,
        rightValue: w.right,
        wrong: [
          { rule: R.halb, content: w.tex.halb, value: w.halb },
          { rule: R.zeit, content: w.tex.zeit, value: w.zeit },
          { rule: R.rechteck, content: w.tex.rechteck, value: w.rechteck },
        ],
        hint: 'Zerlege die Fläche an den Ecken in Rechtecke, Dreiecke und Trapeze; jede Breite ist eine Zeitspanne.',
        detailed: T`Je Abschnitt: Rechteck Höhe mal Breite, Dreieck die Hälfte davon, Trapez mittlere Höhe mal Breite. Zusammen: $${w.tex.right}$.`,
        cards: [C.flaeche],
      })
  const conv = f !== 1 ? T` = \frac{${n(w.right)}}{3{,}6}\,\mathrm{m}` : ''
  const xs = numStep(c, {
    id: 'verschiebung',
    title: 'Verschiebung',
    question: T`Wie groß ist die Verschiebung $\Delta x$ von $t = 0$ bis $t = ${g(end, 's')}$, in $\mathrm{m}$?`,
    sym: T`\Delta x`,
    value: dx,
    unit: 'm',
    wrongs: [
      ...(st1 ? st1.shown.map((x) => ({ rule: x.rule, value: x.value * f })) : [{ rule: R.halb, value: w.halb * f }, { rule: R.zeit, value: w.zeit * f }, { rule: R.rechteck, value: w.rechteck * f }]),
      ...(f !== 1 ? [{ rule: R.einheit, value: w.right }] : []),
    ],
    free: !mean,
    hint: f !== 1 ? T`Fläche in $\mathrm{km/h} \cdot \mathrm{s}$, dann durch $3{,}6$ teilen.` : T`Fläche unter $v(t)$ in Teilflächen zerlegen.`,
    detailed: T`$${w.tex.right} = ${n(w.right)}${conv}$, also $\Delta x = ${q(dx, 'm')}$.${f !== 1 ? T` Es ist $1\,\mathrm{km/h} \cdot \mathrm{s} = \frac{1000\,\mathrm{m}}{3600\,\mathrm{s}} \cdot \mathrm{s} = \frac{1}{3{,}6}\,\mathrm{m}$.` : ''}`,
    cards: [C.flaeche],
  })
  if (!mean) {
    const steps = [st1!.step, xs.step]
    if (!usable(steps, c.focus, FL_RULES.gesamt)) return null
    return {
      task: {
        ref,
        instruction: T`Diagramme: Fläche in Teilen`,
        note: T`${intro(d, m)} Wie weit ${m.verb} ${m.n.pron} insgesamt, in $\mathrm{m}$?`,
        steps,
        cards: [C.flaeche],
        graph: chart(d, m),
        answerLabel: T`\Delta x`,
        resultLatex: T`\Delta x = ${q(dx, 'm')}`,
        resultDiagram: figure(d, 'area', end, AREA_CAPTION),
      },
      form: `fl:2:gesamt:${spec.scale}:${shapeOf(segs, 'slope')}:${segs[0].y0 === 0 ? 'stand' : 'fahrt'}`,
      substance: m.id,
    }
  }
  // mittlere Geschwindigkeit in der Einheit der Achse
  const vm = w.right / end
  const arith = segs.reduce((s, x) => s + (x.y0 + x.y1) / 2, 0) / segs.length
  const vs = numStep(c, {
    id: 'mittel',
    title: 'Mittlere Geschwindigkeit',
    question: T`Wie groß ist die mittlere Geschwindigkeit $\bar v$ in $${unitTex(yu)}$?`,
    sym: T`\bar v`,
    value: vm,
    unit: yu,
    wrongs: [{ rule: R.mittel, value: arith }, ...xs.kept.map((x) => ({ rule: x.rule, value: x.value / f / end })), ...(f !== 1 ? [{ rule: R.einheit, value: vm * f }] : [])],
    free: true,
    hint: T`$\bar v = \frac{\Delta x}{\Delta t}$ über die ganze Zeit.${f !== 1 ? T` Das Ergebnis in $\mathrm{m/s}$ mal $3{,}6$ gibt $\mathrm{km/h}$.` : ''}`,
    detailed: T`$\bar v = \frac{\Delta x}{\Delta t} = \frac{${q(dx, 'm')}}{${g(end, 's')}}${f !== 1 ? T` = ${q(dx / end, 'm/s')}` : ''} = ${q(vm, yu)}$. Der Mittelwert der Geschwindigkeiten der Abschnitte zählte jeden Abschnitt gleich, egal wie lange er dauert.`,
    cards: [C.flaeche],
  })
  const steps = [xs.step, vs.step]
  if (!usable(steps, c.focus, FL_RULES.mittel)) return null
  return {
    task: {
      ref,
      instruction: T`Diagramme: mittlere Geschwindigkeit`,
      note: T`${intro(d, m)} Wie groß ist die mittlere Geschwindigkeit ${m.n.gen} von $t = 0$ bis $t = ${g(end, 's')}$?`,
      steps,
      cards: [C.flaeche],
      graph: chart(d, m),
      answerLabel: T`\bar v`,
      resultLatex: T`\bar v = ${q(vm, yu)}`,
      resultDiagram: figure(d, 'area', end, AREA_CAPTION),
    },
    form: `fl:2:mittel:${spec.scale}:${shapeOf(segs, 'slope')}:${segs[0].y0 === 0 ? 'stand' : 'fahrt'}`,
    substance: m.id,
  }
}

// Stufe 2: Geschwindigkeit am Ende aus einem a-t-Diagramm und der Anfangsgeschwindigkeit
function atVTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const m = c.rng.pick(MOVERS.filter((x) => x.at && x.at.v0.some((v) => v > 0)))
  const spec = m.at!
  const grid = c.rng.pick(spec.grids)
  const v0 = c.rng.pick(spec.v0.filter((v) => v > 0))
  const count = c.rng.int(2, 3)
  const pieces: [number, number][] = []
  for (let i = 0; i < count; i++) pieces.push([c.rng.int(1, 4), c.rng.int(-4, 4)])
  if (c.focus === R.unter && pieces.every(([, a]) => a >= 0)) return null
  if (pieces.filter(([, a]) => a !== 0).length < 2) return null
  const segs = stairs(grid, pieces)
  const d = aDiagram(grid, segs)
  let v = v0
  for (const s of segs) {
    if (s.y0 !== 0 && !within(s.y0, spec.a)) return null
    v += s.y0 * (s.t1 - s.t0)
    if (v < 0) return null
  }
  const dv = diaArea(d, 0, diaEnd(d))
  const vEnd = v0 + dv
  if (!nice(dv) || vEnd <= 0 || !exact3(vEnd)) return null
  const unter = segs.reduce((s, x) => s + Math.abs(x.y0) * (x.t1 - x.t0), 0)
  const groesse = segs.reduce((s, x) => s + 0.5 * x.y0 * (x.t1 - x.t0) ** 2, 0)
  const zeit = segs.reduce((s, x) => s + x.y0 * x.t1, 0)
  const terms = segs.filter((s) => s.y0 !== 0).map((s) => T`${par(s.y0)} \cdot ${n(r12(s.t1 - s.t0))}`)
  const st1 = numStep(c, {
    id: 'flaeche',
    title: 'Fläche',
    question: T`Wie groß ist die Fläche unter $a(t)$ über die ganze Zeit, also $\Delta v$?`,
    sym: T`\Delta v`,
    value: dv,
    unit: 'm/s',
    wrongs: [
      ...(unter !== Math.abs(dv) && segs.some((s) => s.y0 < 0) ? [{ rule: R.unter, value: unter }] : []),
      { rule: R.groesse, value: groesse },
      { rule: R.zeit, value: zeit },
    ],
    hint: 'Rechtecke unter der Zeitachse zählen negativ.',
    detailed: T`$\Delta v = ${terms.join(' + ')} = ${q(dv, 'm/s')}$ (Zahlen in $\mathrm{m/s^2}$ und $\mathrm{s}$).`,
    cards: [C.flaeche],
  })
  const vs = numStep(c, {
    id: 'endgeschwindigkeit',
    title: 'Geschwindigkeit am Ende',
    question: T`Wie schnell ist ${m.n.pron} bei $t = ${g(diaEnd(d), 's')}$?`,
    sym: 'v',
    value: vEnd,
    unit: 'm/s',
    wrongs: [{ rule: R.startwert, value: dv }, ...st1.kept.map((x) => ({ rule: x.rule, value: v0 + x.value }))],
    free: true,
    hint: T`Die Fläche gibt nur die Änderung; dazu kommt die Geschwindigkeit am Anfang.`,
    detailed: T`$v = v_0 + \Delta v = ${g(v0, 'm/s')} + ${dv < 0 ? T`(${q(dv, 'm/s')})` : q(dv, 'm/s')} = ${q(vEnd, 'm/s')}$.`,
    cards: [C.weg],
  })
  const steps = [st1.step, vs.step]
  if (!usable(steps, c.focus, FL_RULES['at-v'])) return null
  return {
    task: {
      ref,
      instruction: T`Diagramme: Geschwindigkeit aus dem $a$-$t$-Diagramm`,
      note: T`${intro(d, m)} Bei $t = 0$ hat ${m.n.pron} die Geschwindigkeit $v_0 = ${g(v0, 'm/s')}$. Wie schnell ist ${m.n.pron} bei $t = ${g(diaEnd(d), 's')}$?`,
      steps,
      cards: [C.flaeche, C.weg],
      graph: chart(d, m),
      answerLabel: 'v',
      resultLatex: T`v = ${q(vEnd, 'm/s')}`,
      resultDiagram: figure(d, 'area', diaEnd(d), AREA_CAPTION, { start: v0 }),
    },
    form: `fl:2:at-v:${shapeOf(segs, 'level')}`,
    substance: m.id,
  }
}

// Stufe 3: Bewegung mit Umkehr: Verschiebung, Weg oder Ort am Ende
type UmAsk = 'verschiebung' | 'weg' | 'ort'
function umkehrTask(c: Ctx, ref: TaskRef, askIn?: UmAsk): PhysCalc | null {
  const m = c.rng.pick(MOVERS.filter((x) => x.um))
  const spec = m.um!
  const grid = c.rng.pick(spec.grids)
  const ask: UmAsk = askIn ?? c.rng.pick(['verschiebung', 'weg', 'ort'])
  const k = c.rng.int(1, 2)
  const u = c.rng.int(1, 3)
  const w = c.rng.int(1, 3)
  const p = k * u
  const qd = k * w
  if (p > 5 || qd > 4) return null
  const plateau = spec.plateau ? c.rng.int(1, 3) : 0
  const pieces: [number, number][] = [...(plateau > 0 ? [[plateau, 0] as [number, number]] : []), [u + w, -(p + qd)]]
  const segs = polyline(grid, p, pieces)
  const d = vDiagram('ms-s', grid, segs)
  const V = p * grid[1]
  const a = (-k * grid[1]) / grid[0]
  if (!within(V, spec.v) || !within(a, spec.a)) return null
  const tA = plateau * grid[0]
  const tU = r12(tA + u * grid[0])
  const tE = diaEnd(d)
  const W = qd * grid[1]
  const A1 = V * tA + 0.5 * V * (tU - tA)
  const A2 = -0.5 * W * (tE - tU)
  if (!exact3(A1) || !exact3(A2) || Math.abs(A1 + A2) < 1e-9) return null
  const A1h = V * tA + V * (tU - tA)
  const A2h = -W * (tE - tU)
  const A2z = -0.5 * W * tE
  const x0 = ask === 'ort' ? r12(c.rng.int(1, 9) * (grid[1] * grid[0] * 2)) : 0
  if (!exact3(x0)) return null
  const areas = (x: number, y: number) => T`A_1 = ${g(x, 'm')},\quad A_2 = ${g(y, 'm')}`
  const valueOf = (x: number, y: number, how: 'signed' | 'path' | 'place') => (how === 'signed' ? x + y : how === 'path' ? Math.abs(x) + Math.abs(y) : x0 + x + y)
  const how = ask === 'verschiebung' ? 'signed' : ask === 'weg' ? 'path' : 'place'
  const st1 = textStep(c, {
    id: 'teilflaechen',
    title: 'Teilflächen',
    question: T`$A_1$ ist die Fläche über der Zeitachse (bis $t = ${g(tU, 's')}$), $A_2$ die Fläche unter der Zeitachse. Wie groß sind sie, mit Vorzeichen?`,
    right: areas(A1, A2),
    wrong: [
      { rule: R.unter, content: areas(A1, -A2), value: valueOf(A1, -A2, how) },
      { rule: R.halb, content: areas(A1h, A2h), value: valueOf(A1h, A2h, how) },
      { rule: R.zeit, content: areas(A1, A2z), value: valueOf(A1, A2z, how) },
    ],
    hint: T`Die Kurve schneidet die Zeitachse bei $t = ${g(tU, 's')}$: Dort kehrt ${m.n.pron} um. Dreiecke sind halbe Rechtecke.`,
    detailed: T`$A_1 = ${plateau > 0 ? T`${g(V, 'm/s')} \cdot ${g(tA, 's')} + ` : ''}\frac{1}{2} \cdot ${g(V, 'm/s')} \cdot ${g(r12(tU - tA), 's')} = ${g(A1, 'm')}$; unter der Achse ist $v < 0$: $A_2 = -\frac{1}{2} \cdot ${g(W, 'm/s')} \cdot ${g(r12(tE - tU), 's')} = ${g(A2, 'm')}$.`,
    cards: [C.weg],
  })
  const right = valueOf(A1, A2, how)
  const sym = ask === 'verschiebung' ? T`\Delta x` : ask === 'weg' ? 's' : 'x'
  const extra: Wrong[] =
    ask === 'verschiebung'
      ? [{ rule: R.unter, value: A1 - A2 }]
      : ask === 'weg'
        ? [{ rule: R.weg, value: A1 + A2 }]
        : [
            { rule: R.startwert, value: A1 + A2 },
            { rule: R.unter, value: x0 + A1 - A2 },
          ]
  const vs = numStep(c, {
    id: ask,
    title: ask === 'verschiebung' ? 'Verschiebung' : ask === 'weg' ? 'Weg' : 'Ort am Ende',
    question:
      ask === 'verschiebung'
        ? T`Wie groß ist die Verschiebung $\Delta x$ von $t = 0$ bis $t = ${g(tE, 's')}$?`
        : ask === 'weg'
          ? T`Wie lang ist der Weg $s$, den ${m.n.pron} von $t = 0$ bis $t = ${g(tE, 's')}$ zurücklegt?`
          : T`Wo ist ${m.n.pron} bei $t = ${g(tE, 's')}$?`,
    sym,
    value: right,
    unit: 'm',
    wrongs: [...extra, ...st1.shown],
    free: true,
    hint:
      ask === 'verschiebung'
        ? 'Die Verschiebung ist die Summe der Flächen mit Vorzeichen.'
        : ask === 'weg'
          ? 'Der Weg zählt jedes Stück positiv, auch das zurück.'
          : T`Die Flächen geben nur die Verschiebung; dazu kommt der Ort bei $t = 0$.`,
    detailed:
      ask === 'verschiebung'
        ? T`$\Delta x = A_1 + A_2 = ${g(A1, 'm')} + (${g(A2, 'm')}) = ${q(right, 'm')}$: Zuerst geht es $${g(A1, 'm')}$ vorwärts, dann $${g(-A2, 'm')}$ zurück.`
        : ask === 'weg'
          ? T`$s = |A_1| + |A_2| = ${g(A1, 'm')} + ${g(-A2, 'm')} = ${q(right, 'm')}$: Hin und zurück zählen beide.`
          : T`$x = x_0 + A_1 + A_2 = ${g(x0, 'm')} + ${g(A1, 'm')} + (${g(A2, 'm')}) = ${q(right, 'm')}$.`,
    cards: [C.weg],
  })
  const steps = [st1.step, vs.step]
  if (!usable(steps, c.focus, FL_RULES.umkehr)) return null
  const question =
    ask === 'verschiebung'
      ? T`Wie groß ist die Verschiebung $\Delta x$ von $t = 0$ bis $t = ${g(tE, 's')}$?`
      : ask === 'weg'
        ? T`Welchen Weg $s$ legt ${m.n.pron} von $t = 0$ bis $t = ${g(tE, 's')}$ zurück?`
        : T`Bei $t = 0$ ist ${m.n.pron} am Ort $x_0 = ${g(x0, 'm')}$. Wo ist ${m.n.pron} bei $t = ${g(tE, 's')}$?`
  return {
    task: {
      ref,
      instruction: T`Diagramme: Bewegung mit Umkehr`,
      note: T`${spec.text} ${intro(d, m)} ${question}`,
      steps,
      cards: [C.weg],
      graph: chart(d, m),
      answerLabel: sym,
      resultLatex: T`${sym} = ${q(right, 'm')}`,
      resultDiagram: figure(d, 'area', tE, AREA_CAPTION, ask === 'ort' ? { start: x0 } : {}),
    },
    form: `fl:3:umkehr:${ask}:${plateau > 0 ? 'erst-gleich' : 'gleich-bremsen'}`,
    substance: m.id,
  }
}

// Stufe 3: Anfahren, dann gleichförmig; nach welcher Zeit ist eine Strecke geschafft?
function wannTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const wantFactor = c.focus === R.einheit
  const m = c.rng.pick(MOVERS.filter((x) => x.vt && (!wantFactor || x.vt.some((o) => o.scale === 'kmh-s'))))
  const spec = c.rng.pick(m.vt!.filter((o) => !wantFactor || o.scale === 'kmh-s'))
  const grid = c.rng.pick(spec.grids)
  const f = V_UNITS[spec.scale].factor
  const t1c = c.rng.int(1, 3)
  const Vc = c.rng.int(2, 6)
  const t2c = c.rng.int(1, 3)
  const segs = polyline(grid, 0, [[t1c, Vc], [t2c, 0]])
  const d = vDiagram(spec.scale, grid, segs)
  const V = Vc * grid[1]
  const t1 = segs[0].t1
  const tb = segs[1].t1
  if (!within((V / t1) * f, spec.a) || !within(V, spec.v)) return null
  const vSI = V * f
  const A1 = 0.5 * V * t1 * f
  const later = tb + c.rng.int(1, 6) * grid[0]
  const D = Number((A1 + vSI * (later - t1)).toPrecision(2))
  const tD = t1 + (D - A1) / vSI
  if (!(D > diaArea(d, 0, tb) * f) || !exact3(D)) return null
  const yu = d.yUnit as AUnit
  const DX1 = T`\Delta x_1`
  const st1 = numStep(c, {
    id: 'anfahren',
    title: 'Fläche beim Anfahren',
    question: T`Wie weit kommt ${m.n.pron} beim Anfahren bis $t_1 = ${g(t1, 's')}$, in $\mathrm{m}$?`,
    sym: DX1,
    value: A1,
    unit: 'm',
    wrongs: [{ rule: R.halb, value: V * t1 * f }, ...(f !== 1 ? [{ rule: R.einheit, value: 0.5 * V * t1 }] : [])],
    hint: T`Dreieck unter $v(t)$ von $0$ bis $t_1$.${f !== 1 ? T` Geschwindigkeit in $\mathrm{m/s}$ umrechnen.` : ''}`,
    detailed: T`$${DX1} = \frac{1}{2}\,v\,t_1 = \frac{1}{2} \cdot ${f !== 1 ? q(vSI, 'm/s') : g(V, yu)} \cdot ${g(t1, 's')} = ${q(A1, 'm')}$.${f !== 1 ? T` Dabei ist $${g(V, yu)} = ${q(vSI, 'm/s')}$.` : ''}`,
    cards: [C.flaeche],
  })
  const DD = T`D`
  const st2 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Gesucht ist der Zeitpunkt $t$, zu dem ${m.n.pron} vom Start an $${DD}$ zurückgelegt hat; $v$ ist die Geschwindigkeit nach dem Anfahren. Welche Gleichung gilt?`,
    right: T`${DD} = ${DX1} + v\,(t - t_1)`,
    rightValue: tD,
    wrong: [
      { rule: R.rechteck, content: T`${DD} = v\,t`, value: D / vSI },
      { rule: R.zeit, content: T`${DD} = ${DX1} + v\,t`, value: (D - A1) / vSI },
      { rule: R.startwert, content: T`${DD} = v\,(t - t_1)`, value: t1 + D / vSI },
    ],
    hint: T`Die Fläche bis $t$ ist ein Dreieck bis $t_1$ und dahinter ein Rechteck.`,
    detailed: T`Fläche bis $t$: Dreieck $${DX1}$ bis $t_1$, dahinter ein Rechteck mit der Höhe $v$ und der Breite $t - t_1$. Also $${DD} = ${DX1} + v\,(t - t_1)$.`,
    cards: [C.weiter],
  })
  const ts = numStep(c, {
    id: 'zeitpunkt',
    title: 'Zeitpunkt',
    question: T`Zu welchem Zeitpunkt $t$ hat ${m.n.pron} $${DD} = ${g(D, 'm')}$ zurückgelegt?`,
    sym: 't',
    value: tD,
    unit: 's',
    wrongs: [...st2.shown, ...st1.kept.map((x) => ({ rule: x.rule, value: t1 + (D - x.value) / vSI }))],
    free: true,
    hint: T`$t = t_1 + \frac{${DD} - ${DX1}}{v}$, mit $v$ in $\mathrm{m/s}$.`,
    detailed: T`$t = t_1 + \frac{${DD} - ${DX1}}{v} = ${g(t1, 's')} + \frac{${g(D, 'm')} - ${q(A1, 'm')}}{${q(vSI, 'm/s')}} = ${q(tD, 's')}$.`,
    cards: [C.weiter],
  })
  const steps = [st1.step, st2.step, ts.step]
  if (!usable(steps, c.focus, FL_RULES.wann)) return null
  const long = extend(d, { t0: tb, t1: r12(tD), y0: V, y1: V })
  return {
    task: {
      ref,
      instruction: T`Diagramme: Wann ist die Strecke geschafft?`,
      note: T`${intro(d, m)} Nach dem Diagramm ${m.verb} ${m.n.pron} gleichförmig weiter. Zu welchem Zeitpunkt hat ${m.n.pron} vom Start an $${DD} = ${g(D, 'm')}$ zurückgelegt?`,
      steps,
      cards: [C.weiter],
      graph: chart(d, m),
      answerLabel: 't',
      resultLatex: T`t = ${q(tD, 's')}`,
      resultDiagram: figure(long, 'area', r12(tD), AREA_CAPTION),
    },
    form: `fl:3:wann:${spec.scale}:${t2c}`,
    substance: m.id,
  }
}

function flTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = FL_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => FL_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as FlVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as FlVariant
  switch (variant) {
    case 'dreieck':
      return attempt(() => dreieckTask(c, ref))
    case 'rechteck':
      return attempt(() => rechteckTask(c, ref))
    case 'at':
      return attempt(() => atTask(c, ref))
    case 'gesamt':
      return attempt(() => gesamtTask(c, ref, false))
    case 'mittel':
      return attempt(() => gesamtTask(c, ref, true))
    case 'at-v':
      return attempt(() => atVTask(c, ref))
    case 'umkehr': {
      const ask: UmAsk | undefined = focus === R.weg ? 'weg' : focus === R.startwert ? 'ort' : undefined
      return attempt(() => umkehrTask(c, ref, ask))
    }
    case 'wann':
      return attempt(() => wannTask(c, ref))
  }
}

// ================================================================ Rechenarten

export const DIAGRAMME_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'steigung',
    part: DIAGRAMME_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([ST_LEVEL_RULES[1], ST_LEVEL_RULES[2], ST_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => stTask(level, rng, ref, focus),
    example: (level, rng, sub) => stTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'flaeche',
    part: DIAGRAMME_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([FL_LEVEL_RULES[1], FL_LEVEL_RULES[2], FL_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => flTask(level, rng, ref, focus),
    example: (level, rng, sub) => flTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
