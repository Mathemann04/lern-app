import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type MotionBody, type MotionFigure, type MotionPiece, type MotionSketch, chainPieces, givenLatex, qtyLatex, valueLatex } from '../motion.ts'
import { G } from './fall.ts'
import { FREE_UNITS, type Wrong, cap, numericOf, retry, textChoices, valueChoices, valueText } from './gleichfoermig.ts'
import { QUAD_SLIPS, coefLatex, quadRoots, termsLatex } from './quadratic.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'

// Baustein „Bewegung in Abschnitten“ der Tätigkeit „Bewegungen“ (M10 Schritt 2b-2, docs/PHYSIK.md „Bewegungen geradeaus“:
// „Bewegung in mehreren Abschnitten“ und „Fahrt in Abschnitten“). Hier die Rechenart „abschnitte“ (alle Stufen, auch frei):
// Abschnitte mit konstanter Beschleunigung, die Endwerte eines Abschnitts sind die Startwerte des nächsten.
// - Grundlagen: zwei Abschnitte in SI-Einheiten (anfahren und gleichförmig weiter, gleichförmig und bremsen, anfahren und bremsen,
//   zweimal beschleunigen); je Abschnitt ein Endwert und eine Strecke, Formeln stehen im Tipp.
// - Vertiefung: drei Abschnitte (anfahren, gleichförmig, bremsen) mit km/h; zuerst die Skizze („Welches v-t-Diagramm passt?“),
//   dann Strecken je Abschnitt und Gesamtstrecke, Gesamtzeit aus dem Abstand oder die mittlere Geschwindigkeit.
// - Klausurniveau: senkrecht mit der Achse z nach oben: Fallschirmsprung (Fall, Bremsen, gleichmäßiges Sinken) und Rakete
//   (Antrieb, dann nur noch die Schwerkraft), zuerst „Welches a-t-Diagramm passt?“; dazu die Höchstgeschwindigkeit aus Abstand
//   und Fahrzeit (quadratische Gleichung, die zweite Lösung passt nicht in die Fahrzeit).
// Die Rechenart „fahrt-grenzen“ (gleichförmige Abschnitte mit zwei Grenzen) steht in grenzen.ts. Bild „Bewegung abspielen“ mit
// den Grenzen der Abschnitte und dem a-t-Diagramm.

const T = String.raw
const PART = 'abschnitte'
const MS = 'm/s'
const MS2 = 'm/s^2'
const G_TEX = T`9{,}81\,\mathrm{m/s^2}`

export const ABSCHNITTE_CARDS = {
  abschnitte: 'phys-abschnitte',
  diagramme: 'phys-abschnitte-diagramme',
  senkrecht: 'phys-abschnitte-senkrecht',
  grenzen: 'phys-fahrt-grenzen',
} as const

// ---------------------------------------------------------------- Situationen waagerecht (und der Aufzug)

export type Mover = {
  readonly id: string
  // „Eine S-Bahn“ (Satzanfang), „die S-Bahn“
  readonly who: string
  readonly the: string
  readonly body: MotionBody
  readonly verb: string
  // nach who: „fährt an einer Haltestelle an“
  readonly start: string
  // „bis zum Stillstand an der nächsten Haltestelle“
  readonly stop: string
  // Reisegeschwindigkeit in km/h (kmh) bzw. m/s; ab Vertiefung so angegeben
  readonly kmh: boolean
  readonly speeds: readonly number[]
  // Anfahren und Bremsen (Beträge) in m/s², Dauer des gleichförmigen Abschnitts in s
  readonly accels: readonly number[]
  readonly brakes: readonly number[]
  readonly cruise: readonly number[]
  // zweite, schwächere Beschleunigung (zweimal beschleunigen)
  readonly accel2?: readonly number[]
  readonly noBrake?: true
  // Aufzug: senkrecht nach oben (nur Grundlagen und Höchstgeschwindigkeit)
  readonly vertical?: true
}

const VEHICLE: Pick<Mover, 'body' | 'verb' | 'kmh'> = { body: 'vehicle', verb: 'fährt', kmh: true }

export const MOVERS: readonly Mover[] = [
  { id: 'sbahn', who: 'Eine S-Bahn', the: 'die S-Bahn', ...VEHICLE, start: 'fährt an einer Haltestelle an', stop: 'bis zum Stillstand an der nächsten Haltestelle', speeds: [54, 72, 90], accels: [0.8, 1, 1.2], brakes: [0.8, 1, 1.2], cruise: [30, 40, 60, 90] },
  { id: 'strassenbahn', who: 'Eine Straßenbahn', the: 'die Straßenbahn', ...VEHICLE, start: 'fährt an einer Haltestelle an', stop: 'bis zum Stillstand an der nächsten Haltestelle', speeds: [36, 45, 54], accels: [1, 1.2, 1.3], brakes: [1.2, 1.5], cruise: [15, 20, 30, 40] },
  { id: 'ubahn', who: 'Eine U-Bahn', the: 'die U-Bahn', ...VEHICLE, start: 'fährt in einem Bahnhof an', stop: 'bis zum Stillstand im nächsten Bahnhof', speeds: [54, 63, 72], accels: [1, 1.2, 1.3], brakes: [1, 1.2], cruise: [20, 30, 45] },
  { id: 'auto', who: 'Ein Auto', the: 'das Auto', ...VEHICLE, start: 'fährt an einer Ampel an', stop: 'bis zum Stillstand an der nächsten Ampel', speeds: [36, 45, 54], accels: [2, 2.5, 3], brakes: [2.5, 3, 4], cruise: [10, 15, 20, 25], accel2: [1, 1.5] },
  { id: 'radfahrerin', who: 'Eine Radfahrerin', the: 'die Radfahrerin', body: 'person', verb: 'fährt', kmh: true, start: 'fährt an einer Kreuzung an', stop: 'bis zum Stillstand an der nächsten Kreuzung', speeds: [18, 21.6, 25.2], accels: [0.8, 1, 1.25], brakes: [1.5, 2], cruise: [20, 30, 45, 60] },
  { id: 'sprinterin', who: 'Eine Sprinterin', the: 'die Sprinterin', body: 'person', verb: 'läuft', kmh: false, start: 'startet aus dem Startblock', stop: '', speeds: [9, 9.5, 10], accels: [3, 3.5, 4], brakes: [], cruise: [5, 6, 7, 8], accel2: [0.5, 1], noBrake: true },
  { id: 'roboter', who: 'Ein Lagerroboter', the: 'der Lagerroboter', body: 'object', verb: 'fährt', kmh: true, start: 'fährt an einer Ladestation an', stop: 'bis zum Stillstand vor einem Regal', speeds: [5.4, 7.2], accels: [0.4, 0.5, 0.6], brakes: [0.5, 0.75], cruise: [10, 15, 20, 30] },
  { id: 'regionalzug', who: 'Ein Regionalzug', the: 'der Regionalzug', ...VEHICLE, start: 'fährt in einem Bahnhof an', stop: 'bis zum Stillstand im nächsten Bahnhof', speeds: [90, 108, 126], accels: [0.5, 0.6, 0.8], brakes: [0.6, 0.8], cruise: [60, 90, 120, 180], accel2: [0.2, 0.3] },
  { id: 'motorrad', who: 'Ein Motorrad', the: 'das Motorrad', ...VEHICLE, start: 'fährt an einer Ampel an', stop: 'bis zum Stillstand an einem Stoppschild', speeds: [45, 54, 63], accels: [3, 4, 5], brakes: [4, 5], cruise: [8, 10, 15], accel2: [1.5, 2] },
  { id: 'skaterin', who: 'Eine Inlineskaterin', the: 'die Inlineskaterin', body: 'person', verb: 'rollt', kmh: true, start: 'fährt an einer Parkbank an', stop: 'bis zum Stillstand an einem Brunnen', speeds: [14.4, 18], accels: [0.5, 0.8, 1], brakes: [0.8, 1], cruise: [10, 15, 20] },
  { id: 'bus', who: 'Ein Linienbus', the: 'der Linienbus', ...VEHICLE, start: 'fährt an einer Haltestelle an', stop: 'bis zum Stillstand an der nächsten Haltestelle', speeds: [36, 45, 54], accels: [1, 1.2, 1.5], brakes: [1.2, 1.5], cruise: [15, 20, 30], accel2: [0.5, 0.8] },
  { id: 'aufzug', who: 'Ein Aufzug', the: 'der Aufzug', body: 'object', verb: 'fährt', kmh: false, start: 'fährt im Erdgeschoss nach oben an', stop: 'bis zum Stillstand im obersten Stockwerk', speeds: [1.5, 2, 2.5], accels: [0.5, 0.8, 1], brakes: [0.5, 0.8, 1], cruise: [5, 8, 10, 15], vertical: true },
]

// Geschwindigkeit in SI
const siOf = (m: Mover, speed: number) => (m.kmh ? speed / 3.6 : speed)

// ---------------------------------------------------------------- Hilfen

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b), 1)
const sq = (x: number) => x * x
// Fürwörter nach dem Geschlecht (am Artikel erkannt)
const pron = (the: string) => (the.startsWith('die ') ? 'sie' : the.startsWith('das ') ? 'es' : 'er')
const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((c) => c.errorRuleId === rule))
// falsche Werte eines Schritts: eigene Fehler zuerst, weitergerechnete nur mit anderen Regeln (eine Regel, ein Wert)
const carry = (direct: readonly Wrong[], carried: readonly Wrong[]): Wrong[] => [...direct, ...carried].filter((w, i, all) => all.findIndex((x) => x.rule === w.rule) === i)
// Fehler, die im vorigen Schritt wirklich als Antwort standen, mit f weitergerechnet
const via = (shown: readonly Wrong[], f: (x: number) => number): Wrong[] => shown.map((k) => ({ rule: k.rule, value: f(k.value) }))
const giv = (x: number, u: string, d = 2) => givenLatex(x, u, d)

type Built = { readonly step: GuidedStep; readonly shown: readonly Wrong[] }

// Schritt mit Zahlen als Antworten; unit nur im letzten Schritt (Zahl für den freien Modus). null, wenn zu wenige Antworten bleiben.
function valueStep(
  rng: Rng,
  focus: string | undefined,
  o: {
    readonly id: string
    readonly title: string
    readonly question: string
    readonly right: number
    readonly wrong: readonly Wrong[]
    readonly show: (x: number) => string
    readonly hint: string
    readonly detailed: string
    readonly card: string
    readonly unit?: string
    readonly positive?: true
  },
): Built | null {
  const c = valueChoices(rng, o.right, o.wrong, o.show, focus, o.positive ? { positive: true } : {})
  if (c.choices.length < 3) return null
  return {
    shown: c.kept.filter((k) => c.choices.some((ch) => ch.errorRuleId === k.rule)),
    step: {
      id: o.id,
      title: o.title,
      question: o.question,
      choices: c.choices,
      hint: o.hint,
      explanation: { detailed: o.detailed, short: `$${o.show(o.right)}$` },
      established: o.show(o.right),
      cards: [o.card],
      ...(o.unit ? { numeric: numericOf(o.right, c.kept, o.unit, FREE_UNITS[o.unit] ?? null) } : {}),
    },
  }
}

// ---------------------------------------------------------------- Bild und Skizzen

const boundsOf = (pieces: readonly MotionPiece[]) => pieces.slice(1).map((p) => p.t0)

function sectionFigure(o: {
  readonly body: MotionBody
  readonly the: string
  readonly pieces: readonly MotionPiece[]
  readonly marks: readonly { at: number; label: string }[]
  readonly words: string
  readonly caption: string
  readonly vertical?: boolean
}): MotionFigure {
  return {
    body: o.body,
    name: o.the,
    pieces: o.pieces,
    xUnit: 'm',
    tUnit: 's',
    vUnit: MS,
    vFactor: 1,
    aUnit: MS2,
    aFactor: 1,
    aPanel: true,
    sections: boundsOf(o.pieces),
    marks: o.marks,
    words: `Bewegung abspielen: ${o.words}`,
    caption: o.caption,
    ...(o.vertical ? { vertical: true, xName: 'z', ground: 0 } : {}),
  }
}

type Phase = 'an' | 'gleich' | 'brems'
const PHASE_A: Readonly<Record<Phase, string>> = { an: 'über der Achse', gleich: 'auf der Achse', brems: 'unter der Achse' }
const PHASE_V: Readonly<Record<Phase, string>> = { an: 'steigt', gleich: 'bleibt waagerecht', brems: 'fällt' }

// Satz unter dem Bild für waagerechte Abschnitte
function phaseCaption(phases: readonly Phase[]): string {
  const a = phases.map((p, i) => `${i + 1}: ${PHASE_A[p]}`).join(', ')
  const v = phases.map((p) => PHASE_V[p]).join(', dann ')
  return T`Im $a$-$t$-Diagramm ist jeder Abschnitt eine waagerechte Stufe (${a}); an den Grenzen springt $a$. Das $v$-$t$-Diagramm ${v}, ohne Sprung: Der Endwert eines Abschnitts ist der Startwert des nächsten. Die Fläche unter $v(t)$ ist die Strecke.`
}

type SketchOption = { readonly content: string; readonly sketch: MotionSketch; readonly rule?: string }

// Text mit $…$-Formeln als eine Formel (für established, das als Formel gesetzt wird): Text in \text{…}, Formeln wie sie sind
const asLatex = (content: string) => content.split('$').map((part, i) => (i % 2 === 1 ? part : part ? T`\text{${part}}` : '')).join('')

// Schritt „Skizze“: Diagramme als Antworten (die richtige ohne Regel)
function sketchStep(rng: Rng, focus: string | undefined, o: { readonly id: string; readonly title: string; readonly question: string; readonly options: readonly SketchOption[]; readonly hint: string; readonly detailed: string; readonly card: string }): GuidedStep | null {
  const right = o.options.find((x) => x.rule === undefined)!
  const wrong = o.options.filter((x) => x.rule !== undefined)
  if (new Set(o.options.map((x) => x.content)).size !== o.options.length) return null
  const choices: Choice[] = textChoices(rng, right.content, wrong.map((w) => ({ rule: w.rule!, content: w.content })), focus).map((c) => ({ ...c, motionSketch: o.options.find((x) => x.content === c.content)!.sketch }))
  if (choices.length < 3) return null
  return {
    id: o.id,
    title: o.title,
    question: o.question,
    choices,
    hint: o.hint,
    explanation: { detailed: o.detailed, short: right.content },
    established: asLatex(right.content),
    cards: [o.card],
  }
}

const sketchOf = (axis: MotionSketch['axis'], shape: MotionSketch['shape'], pieces: readonly MotionPiece[]): MotionSketch => ({ axis, shape, pieces, sections: boundsOf(pieces) })

// v-t-Skizze waagerechter Abschnitte (Vertiefung, Höchstgeschwindigkeit): richtig, Ortskurve, a-t-Form, Bremsen steigend
function vtOptions(pieces: readonly MotionPiece[], phases: readonly Phase[]): SketchOption[] {
  const words = (list: readonly string[]) => list.join(', dann ')
  // steigendes Bremsen: v wächst weiter, ohne Sprung (x ist für die v-Skizze ohne Bedeutung)
  const chained: MotionPiece[] = []
  for (const [i, p] of pieces.entries()) {
    const prev = chained.at(-1)
    chained.push({ ...p, v0: prev ? prev.v0 + prev.a * (prev.t1 - prev.t0) : p.v0, a: phases[i] === 'brems' ? -p.a : p.a })
  }
  return [
    { content: T`$v$-$t$-Diagramm: ${words(phases.map((p) => PHASE_V[p]))} (bis $0$)`, sketch: sketchOf('v', 'v', pieces) },
    { content: T`$v$-Achse, aber die Form des Orts: steigt immer weiter`, sketch: sketchOf('v', 'x', pieces), rule: 'phys-abs-diagramm-ort' },
    { content: T`$v$-Achse, aber die Form von $a$: Stufen ${words(phases.map((p) => PHASE_A[p]))}`, sketch: sketchOf('v', 'a', pieces), rule: 'phys-abs-diagramm-a' },
    { content: T`$v$-$t$-Diagramm: ${words(phases.map((p) => (p === 'brems' ? 'steigt weiter' : PHASE_V[p])))}`, sketch: sketchOf('v', 'v', chained), rule: 'phys-abs-diagramm-bremsen' },
  ]
}

// ---------------------------------------------------------------- Grundlagen: zwei Abschnitte in SI

export type Variant = 'anfahren-fahren' | 'fahren-bremsen' | 'anfahren-bremsen' | 'zwei-beschleunigungen'
const VARIANT_ASKS: Readonly<Record<Variant, readonly string[]>> = {
  'anfahren-fahren': ['strecke'],
  'fahren-bremsen': ['strecke', 'bremsweg'],
  'anfahren-bremsen': ['strecke', 'bremszeit'],
  'zwei-beschleunigungen': ['strecke', 'v'],
}
const variantsOf = (m: Mover): Variant[] => ['anfahren-fahren', ...(m.noBrake ? [] : (['fahren-bremsen', 'anfahren-bremsen'] as const)), ...(m.accel2 ? (['zwei-beschleunigungen'] as const) : [])]

const vShow = (sub: string) => (x: number) => T`v_${sub} = ${qtyLatex(x, MS)}`
const sShow = (sub: string) => (x: number) => T`s_${sub} = ${qtyLatex(x, 'm')}`
const tShow = (sub: string) => (x: number) => T`t_${sub} = ${qtyLatex(x, 's')}`
const totalS = (x: number) => T`s = ${qtyLatex(x, 'm')}`

// Ende des Anfahrens aus dem Stand: v₁ = a₁ t₁
function endOfStart(rng: Rng, focus: string | undefined, the: string, a1: number, t1: number, card: string, question?: string): Built | null {
  const v1 = a1 * t1
  return valueStep(rng, focus, {
    id: 'ende-1',
    title: 'Abschnitt 1: Endwert',
    question: question ?? `Wie schnell ist ${the} am Ende von Abschnitt 1?`,
    right: v1,
    wrong: [
      { rule: 'phys-abs-ort-statt-v', value: 0.5 * a1 * sq(t1) },
      { rule: 'phys-bew-mal-statt-geteilt', value: a1 / t1 },
      { rule: 'phys-abs-mittel-statt-ende', value: 0.5 * a1 * t1 },
    ],
    show: vShow('1'),
    hint: T`Aus dem Stand wächst die Geschwindigkeit in jeder Sekunde um $a_1$: $v_1 = a_1 \cdot t_1$.`,
    detailed: T`$v_1 = a_1 \cdot t_1 = ${giv(a1, MS2)} \cdot ${giv(t1, 's')} = ${qtyLatex(v1, MS)}$. Das ist der Endwert von Abschnitt 1 und zugleich der Startwert von Abschnitt 2.`,
    card,
    positive: true,
  })
}

// Strecke beim Anfahren aus dem Stand: s₁ = ½ a₁ t₁²
function startDistance(rng: Rng, focus: string | undefined, the: string, a1: number, t1: number, carried: readonly Wrong[], card: string, sym = 's'): Built | null {
  const s1 = 0.5 * a1 * sq(t1)
  return valueStep(rng, focus, {
    id: 'strecke-1',
    title: 'Abschnitt 1: Strecke',
    question: sym === 's' ? `Welche Strecke legt ${the} in Abschnitt 1 zurück?` : `In welcher Höhe ist ${the} beim Brennschluss?`,
    right: s1,
    wrong: carry(
      [
        { rule: 'phys-bew-halb-vergessen', value: a1 * sq(t1) },
        { rule: 'phys-bew-quadrat-vergessen', value: 0.5 * a1 * t1 },
      ],
      via(carried, (v) => 0.5 * v * t1),
    ),
    show: (x) => T`${sym}_1 = ${qtyLatex(x, 'm')}`,
    hint: T`Aus dem Stand gilt $${sym}_1 = \frac{1}{2}\,a_1\,t_1^2$, oder mit der mittleren Geschwindigkeit $${sym}_1 = \frac{v_1}{2} \cdot t_1$.`,
    detailed: T`$${sym}_1 = \frac{1}{2}\,a_1\,t_1^2 = \frac{1}{2} \cdot ${giv(a1, MS2)} \cdot (${giv(t1, 's')})^2 = ${qtyLatex(s1, 'm')}$.`,
    card,
    positive: true,
  })
}

function basicTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Mover, variant: Variant, ask: string): PhysCalc | null {
  const card = ABSCHNITTE_CARDS.abschnitte
  const he = pron(m.the)
  const vT = siOf(m, rng.pick(m.speeds))
  const vMax = siOf(m, Math.max(...m.speeds))
  const steps: GuidedStep[] = []
  let pieces: MotionPiece[]
  let phases: Phase[]
  let note: string
  let result: number
  let show: (x: number) => string
  let label: string
  const push = (b: Built | null) => {
    if (!b) return false
    steps.push(b.step)
    return true
  }
  if (variant === 'anfahren-fahren') {
    const a1 = rng.pick(m.accels)
    const t1 = Math.round(vT / a1)
    const t2 = rng.pick(m.cruise)
    const v1 = a1 * t1
    if (t1 < 2 || v1 > 1.2 * vMax) return null
    note = T`${m.who} ${m.start} und beschleunigt $t_1 = ${giv(t1, 's')}$ lang gleichmäßig mit $a_1 = ${giv(a1, MS2)}$. Danach ${m.verb} ${he} $t_2 = ${giv(t2, 's')}$ lang mit gleichbleibender Geschwindigkeit weiter. Welche Strecke legt ${m.the} in beiden Abschnitten zusammen zurück?`
    const e1 = endOfStart(rng, focus, m.the, a1, t1, card)
    if (!push(e1)) return null
    const s1b = startDistance(rng, focus, m.the, a1, t1, e1!.shown, card)
    if (!push(s1b)) return null
    const s1 = 0.5 * a1 * sq(t1)
    const s2 = v1 * t2
    const s2b = valueStep(rng, focus, {
      id: 'strecke-2',
      title: 'Abschnitt 2: Strecke',
      question: `Welche Strecke legt ${m.the} in Abschnitt 2 zurück?`,
      right: s2,
      wrong: carry(
        [
          { rule: 'phys-abs-a-weiter', value: v1 * t2 + 0.5 * a1 * sq(t2) },
          { rule: 'phys-abs-zeit-ab-start', value: v1 * (t1 + t2) },
        ],
        via(e1!.shown, (v) => v * t2),
      ),
      show: sShow('2'),
      hint: T`In Abschnitt 2 ist $a = 0$: ${cap(m.the)} fährt die ganze Zeit $t_2$ mit dem Startwert $v_1$.`,
      detailed: T`Startwert von Abschnitt 2 ist der Endwert $v_1 = ${qtyLatex(v1, MS)}$, und er bleibt gleich: $s_2 = v_1 \cdot t_2 = ${qtyLatex(v1, MS)} \cdot ${giv(t2, 's')} = ${qtyLatex(s2, 'm')}$.`,
      card,
      positive: true,
    })
    if (!push(s2b)) return null
    result = s1 + s2
    const total = valueStep(rng, focus, {
      id: 'gesamt',
      title: 'Gesamtstrecke',
      question: 'Welche Strecke ist es zusammen?',
      right: result,
      wrong: carry(
        [
          { rule: 'phys-abs-abschnitt-vergessen', value: s2 },
          { rule: 'phys-abs-ganz-gleichfoermig', value: v1 * (t1 + t2) },
          { rule: 'phys-abs-ganz-beschleunigt', value: 0.5 * a1 * sq(t1 + t2) },
        ],
        [...via(s1b!.shown, (x) => x + s2), ...via(s2b!.shown, (x) => s1 + x)],
      ),
      show: totalS,
      hint: 'Die Strecken der Abschnitte zählen zusammen.',
      detailed: T`$s = s_1 + s_2 = ${qtyLatex(s1, 'm')} + ${qtyLatex(s2, 'm')} = ${qtyLatex(result, 'm')}$.`,
      card,
      unit: 'm',
      positive: true,
    })
    if (!push(total)) return null
    pieces = chainPieces({ t: 0, x: 0 }, [
      { duration: t1, v: 0, a: a1 },
      { duration: t2, v: v1 },
    ])
    phases = ['an', 'gleich']
    show = totalS
    label = 's'
  } else if (variant === 'fahren-bremsen') {
    const v = vT
    const t1 = rng.pick(m.cruise)
    const a2 = rng.pick(m.brakes)
    const t2 = v / a2
    note = T`${m.who} ${m.verb} $t_1 = ${giv(t1, 's')}$ lang mit der gleichbleibenden Geschwindigkeit $v_1 = ${giv(v, MS)}$. Dann bremst ${he} gleichmäßig mit einer Verzögerung von $|a_2| = ${giv(a2, MS2)}$ ${m.stop}. ${ask === 'bremsweg' ? 'Wie lang ist der Bremsweg?' : `Welche Strecke legt ${m.the} in beiden Abschnitten zusammen zurück?`}`
    const tb = valueStep(rng, focus, {
      id: 'bremszeit',
      title: 'Abschnitt 2: Bremszeit',
      question: `Wie lange dauert das Bremsen?`,
      right: t2,
      wrong: [
        { rule: 'phys-bew-kehrwert', value: a2 / v },
        { rule: 'phys-bew-mal-statt-geteilt', value: v * a2 },
      ],
      show: tShow('2'),
      hint: T`Startwert des Bremsens ist $v_1$, am Ende ist $v = 0$. In jeder Sekunde nimmt $v$ um $|a_2|$ ab: $t_2 = \frac{v_1}{|a_2|}$.`,
      detailed: T`$t_2 = \frac{v_1}{|a_2|} = \frac{${giv(v, MS)}}{${giv(a2, MS2)}} = ${qtyLatex(t2, 's')}$.`,
      card,
      positive: true,
    })
    if (!push(tb)) return null
    const s2 = 0.5 * v * t2
    const last = ask === 'bremsweg'
    const sb = valueStep(rng, focus, {
      id: 'bremsweg',
      title: 'Abschnitt 2: Bremsweg',
      question: 'Wie lang ist der Bremsweg?',
      right: s2,
      wrong: carry(
        [
          { rule: 'phys-bew-formel-gleichfoermig', value: v * t2 },
          { rule: 'phys-bew-quadrat-vergessen', value: v / (2 * a2) },
        ],
        via(tb!.shown, (t) => 0.5 * v * t),
      ),
      show: sShow('2'),
      hint: T`Beim Bremsen nimmt $v$ gleichmäßig von $v_1$ auf $0$ ab; im Mittel ist ${m.the} halb so schnell: $s_2 = \frac{v_1}{2} \cdot t_2$.`,
      detailed: T`$s_2 = \frac{v_1}{2} \cdot t_2 = \frac{${giv(v, MS)}}{2} \cdot ${qtyLatex(t2, 's')} = ${qtyLatex(s2, 'm')}$, ebenso $\frac{v_1^2}{2\,|a_2|}$.`,
      card,
      positive: true,
      ...(last ? { unit: 'm' } : {}),
    })
    if (!push(sb)) return null
    if (last) {
      result = s2
      show = sShow('2')
      label = 's_2'
    } else {
      result = v * t1 + s2
      const total = valueStep(rng, focus, {
        id: 'gesamt',
        title: 'Gesamtstrecke',
        question: 'Welche Strecke ist es zusammen?',
        right: result,
        wrong: carry(
          [
            { rule: 'phys-abs-abschnitt-vergessen', value: v * t1 },
            { rule: 'phys-abs-ganz-gleichfoermig', value: v * (t1 + t2) },
          ],
          via(sb!.shown, (x) => v * t1 + x),
        ),
        show: totalS,
        hint: T`Abschnitt 1 ist gleichförmig: $s_1 = v_1 \cdot t_1$. Dazu kommt der Bremsweg.`,
        detailed: T`$s = v_1 \cdot t_1 + s_2 = ${qtyLatex(v * t1, 'm')} + ${qtyLatex(s2, 'm')} = ${qtyLatex(result, 'm')}$.`,
        card,
        unit: 'm',
        positive: true,
      })
      if (!push(total)) return null
      show = totalS
      label = 's'
    }
    pieces = chainPieces({ t: 0, x: 0 }, [
      { duration: t1, v },
      { duration: t2, v, a: -a2 },
    ])
    phases = ['gleich', 'brems']
  } else if (variant === 'anfahren-bremsen') {
    const a1 = rng.pick(m.accels)
    const a2 = rng.pick(m.brakes)
    const t1 = Math.round((vT * rng.pick([0.6, 0.8, 1])) / a1)
    const v1 = a1 * t1
    if (t1 < 2 || v1 > 1.2 * vMax || near(a1, a2)) return null
    const t2 = v1 / a2
    note = T`${m.who} ${m.start}, beschleunigt $t_1 = ${giv(t1, 's')}$ lang gleichmäßig mit $a_1 = ${giv(a1, MS2)}$ und bremst sofort danach gleichmäßig mit einer Verzögerung von $|a_2| = ${giv(a2, MS2)}$ ${m.stop}. ${ask === 'bremszeit' ? 'Wie lange dauert das Bremsen?' : `Welche Strecke legt ${m.the} insgesamt zurück?`}`
    const e1 = endOfStart(rng, focus, m.the, a1, t1, card)
    if (!push(e1)) return null
    const last = ask === 'bremszeit'
    const tb = valueStep(rng, focus, {
      id: 'bremszeit',
      title: 'Abschnitt 2: Bremszeit',
      question: 'Wie lange dauert das Bremsen?',
      right: t2,
      wrong: carry(
        [
          { rule: 'phys-abs-a-weiter', value: v1 / a1 },
          { rule: 'phys-bew-kehrwert', value: a2 / v1 },
        ],
        via(e1!.shown, (v) => v / a2),
      ),
      show: tShow('2'),
      hint: T`Startwert des Bremsens ist der Endwert $v_1$ von Abschnitt 1; gebremst wird mit $|a_2|$: $t_2 = \frac{v_1}{|a_2|}$.`,
      detailed: T`$t_2 = \frac{v_1}{|a_2|} = \frac{${qtyLatex(v1, MS)}}{${giv(a2, MS2)}} = ${qtyLatex(t2, 's')}$.`,
      card,
      positive: true,
      ...(last ? { unit: 's' } : {}),
    })
    if (!push(tb)) return null
    if (last) {
      result = t2
      show = tShow('2')
      label = 't_2'
    } else {
      result = 0.5 * v1 * (t1 + t2)
      const total = valueStep(rng, focus, {
        id: 'gesamt',
        title: 'Gesamtstrecke',
        question: 'Welche Strecke ist es zusammen?',
        right: result,
        wrong: carry(
          [
            { rule: 'phys-bew-formel-gleichfoermig', value: v1 * (t1 + t2) },
            { rule: 'phys-abs-abschnitt-vergessen', value: 0.5 * v1 * t2 },
          ],
          via(tb!.shown, (t) => 0.5 * v1 * (t1 + t)),
        ),
        show: totalS,
        hint: T`In beiden Abschnitten ist die mittlere Geschwindigkeit $\frac{v_1}{2}$: $s = \frac{v_1}{2}\,t_1 + \frac{v_1}{2}\,t_2$.`,
        detailed: T`$s = \frac{v_1}{2}\,(t_1 + t_2) = \frac{${qtyLatex(v1, MS)}}{2} \cdot (${giv(t1, 's')} + ${qtyLatex(t2, 's')}) = ${qtyLatex(result, 'm')}$. Im $v$-$t$-Diagramm ist das die Fläche eines Dreiecks.`,
        card,
        unit: 'm',
        positive: true,
      })
      if (!push(total)) return null
      show = totalS
      label = 's'
    }
    pieces = chainPieces({ t: 0, x: 0 }, [
      { duration: t1, v: 0, a: a1 },
      { duration: t2, v: v1, a: -a2 },
    ])
    phases = ['an', 'brems']
  } else {
    const a1 = rng.pick(m.accels)
    const a2 = rng.pick(m.accel2 ?? [])
    const t1 = Math.round((0.6 * vT) / a1)
    const v1 = a1 * t1
    // zweite Dauer so, dass am Ende etwa die Reisegeschwindigkeit erreicht ist (ganze Sekunden)
    const t2 = Math.max(2, Math.round((vT * rng.pick([1, 1.1, 1.2]) - v1) / a2))
    const v2 = v1 + a2 * t2
    if (t1 < 2 || v2 > 1.25 * vMax) return null
    note = T`${m.who} ${m.start} und beschleunigt $t_1 = ${giv(t1, 's')}$ lang gleichmäßig mit $a_1 = ${giv(a1, MS2)}$, danach $t_2 = ${giv(t2, 's')}$ lang schwächer mit $a_2 = ${giv(a2, MS2)}$. ${ask === 'v' ? `Wie schnell ist ${he} am Ende?` : `Welche Strecke legt ${m.the} in beiden Abschnitten zusammen zurück?`}`
    const e1 = endOfStart(rng, focus, m.the, a1, t1, card)
    if (!push(e1)) return null
    if (ask === 'v') {
      result = v2
      const e2 = valueStep(rng, focus, {
        id: 'ende-2',
        title: 'Abschnitt 2: Endwert',
        question: `Wie schnell ist ${m.the} am Ende von Abschnitt 2?`,
        right: v2,
        wrong: carry(
          [
            { rule: 'phys-abs-startwert', value: a2 * t2 },
            { rule: 'phys-abs-zeit-ab-start', value: v1 + a2 * (t1 + t2) },
            { rule: 'phys-abs-a-weiter', value: v1 + a1 * t2 },
          ],
          via(e1!.shown, (v) => v + a2 * t2),
        ),
        show: vShow('2'),
        hint: T`Abschnitt 2 beginnt nicht aus dem Stand: Startwert ist $v_1$. Dazu kommt, was $a_2$ in $t_2$ ändert.`,
        detailed: T`$v_2 = v_1 + a_2 \cdot t_2 = ${qtyLatex(v1, MS)} + ${giv(a2, MS2)} \cdot ${giv(t2, 's')} = ${qtyLatex(v2, MS)}$.`,
        card,
        unit: MS,
        positive: true,
      })
      if (!push(e2)) return null
      show = vShow('2')
      label = 'v_2'
    } else {
      const s1b = startDistance(rng, focus, m.the, a1, t1, e1!.shown, card)
      if (!push(s1b)) return null
      const s1 = 0.5 * a1 * sq(t1)
      const s2 = v1 * t2 + 0.5 * a2 * sq(t2)
      const s2b = valueStep(rng, focus, {
        id: 'strecke-2',
        title: 'Abschnitt 2: Strecke',
        question: `Welche Strecke legt ${m.the} in Abschnitt 2 zurück?`,
        right: s2,
        wrong: carry(
          [
            { rule: 'phys-abs-startwert', value: 0.5 * a2 * sq(t2) },
            { rule: 'phys-bew-formel-gleichfoermig', value: v1 * t2 },
            { rule: 'phys-bew-halb-vergessen', value: v1 * t2 + a2 * sq(t2) },
          ],
          via(e1!.shown, (v) => v * t2 + 0.5 * a2 * sq(t2)),
        ),
        show: sShow('2'),
        hint: T`Abschnitt 2 beginnt mit $v_1$: $s_2 = v_1\,t_2 + \frac{1}{2}\,a_2\,t_2^2$.`,
        detailed: T`$s_2 = v_1\,t_2 + \frac{1}{2}\,a_2\,t_2^2 = ${qtyLatex(v1, MS)} \cdot ${giv(t2, 's')} + \frac{1}{2} \cdot ${giv(a2, MS2)} \cdot (${giv(t2, 's')})^2 = ${qtyLatex(s2, 'm')}$.`,
        card,
        positive: true,
      })
      if (!push(s2b)) return null
      result = s1 + s2
      const total = valueStep(rng, focus, {
        id: 'gesamt',
        title: 'Gesamtstrecke',
        question: 'Welche Strecke ist es zusammen?',
        right: result,
        wrong: carry(
          [
            { rule: 'phys-abs-abschnitt-vergessen', value: s2 },
            { rule: 'phys-abs-ganz-beschleunigt', value: 0.5 * a1 * sq(t1 + t2) },
          ],
          [...via(s1b!.shown, (x) => x + s2), ...via(s2b!.shown, (x) => s1 + x)],
        ),
        show: totalS,
        hint: 'Die Strecken der Abschnitte zählen zusammen.',
        detailed: T`$s = s_1 + s_2 = ${qtyLatex(s1, 'm')} + ${qtyLatex(s2, 'm')} = ${qtyLatex(result, 'm')}$.`,
        card,
        unit: 'm',
        positive: true,
      })
      if (!push(total)) return null
      show = totalS
      label = 's'
    }
    pieces = chainPieces({ t: 0, x: 0 }, [
      { duration: t1, v: 0, a: a1 },
      { duration: t2, v: v1, a: a2 },
    ])
    phases = ['an', 'an']
  }
  if (focus !== undefined && LEVEL_RULES[1].includes(focus) && !has(steps, focus)) return null
  const end = pieces.at(-1)!
  const xEnd = end.x0 + end.v0 * (end.t1 - end.t0) + 0.5 * end.a * sq(end.t1 - end.t0)
  return {
    task: {
      ref,
      instruction: 'Bewegung in Abschnitten',
      note,
      steps,
      cards: [card],
      answerLabel: label,
      resultLatex: show(result),
      resultMotion: sectionFigure({
        body: m.body,
        the: m.the,
        pieces,
        marks: [
          { at: 0, label: 'Start' },
          { at: xEnd, label: `${valueText(xEnd)} m` },
        ],
        words: `${m.the} in ${pieces.length} Abschnitten, zusammen ${valueText(xEnd)} m in ${valueText(end.t1)} s.`,
        caption: phaseCaption(phases),
        vertical: m.vertical === true,
      }),
    },
    form: `abschnitte:1:${variant}:${ask}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Vertiefung: anfahren, gleichförmig, bremsen (km/h)

export type DeepAsk = 'strecke-a' | 'strecke-t' | 'zeit' | 'mittel'
export const DEEP_ASKS: readonly DeepAsk[] = ['strecke-a', 'strecke-t', 'zeit', 'mittel']
const DEEP_MOVERS = MOVERS.filter((m) => m.kmh && !m.noBrake)

const KMH = 'km/h'

function deepTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Mover, ask: DeepAsk): PhysCalc | null {
  const card = ABSCHNITTE_CARDS.diagramme
  const he = pron(m.the)
  const speed = rng.pick(m.speeds)
  const v = speed / 3.6
  const a1 = rng.pick(m.accels)
  const a3 = rng.pick(m.brakes)
  const byAccel = ask === 'strecke-a'
  // Dauer von Anfahren und Bremsen: aus a (genau) oder als ganze Sekunden angegeben
  const t1 = byAccel ? v / a1 : Math.round(v / a1)
  const t3 = byAccel ? v / a3 : Math.round(v / a3)
  if (t1 < 2 || t3 < 2) return null
  const s1 = 0.5 * v * t1
  const s3 = 0.5 * v * t3
  let t2 = rng.pick(m.cruise)
  let d = 0
  if (ask === 'zeit') {
    d = Number((s1 + s3 + v * t2).toPrecision(2))
    t2 = (d - s1 - s3) / v
    if (!(d - s1 - s3 >= 0.25 * d)) return null
  }
  const s2 = v * t2
  const steps: GuidedStep[] = []
  const push = (b: Built | GuidedStep | null) => {
    if (!b) return false
    steps.push('step' in b ? b.step : b)
    return true
  }
  const sec1 = byAccel ? T`mit $a_1 = ${giv(a1, MS2)}$` : T`in $t_1 = ${giv(t1, 's')}$`
  const sec3 = byAccel ? T`mit einer Verzögerung von $|a_3| = ${giv(a3, MS2)}$` : T`in $t_3 = ${giv(t3, 's')}$`
  const sec2 = ask === 'zeit' ? 'eine Weile' : T`$t_2 = ${giv(t2, 's')}$ lang`
  const question =
    ask === 'zeit' ? `Wie lange dauert die ganze Fahrt?` : ask === 'mittel' ? `Wie groß ist die mittlere Geschwindigkeit auf der ganzen Fahrt?` : `Welche Strecke legt ${m.the} insgesamt zurück?`
  const note = T`${m.who} ${m.start} und beschleunigt ${sec1} gleichmäßig auf $v = ${giv(speed, KMH)}$. Dann ${m.verb} ${he} ${sec2} mit dieser Geschwindigkeit und bremst zuletzt ${sec3} gleichmäßig ${m.stop}.${ask === 'zeit' ? T` Vom Anfahren bis zum Stillstand legt ${m.the} $d = ${d >= 1000 ? giv(d / 1000, 'km', 3) : giv(d, 'm')}$ zurück.` : ''} ${question}`
  const pieces = chainPieces({ t: 0, x: 0 }, [
    { duration: t1, v: 0, a: byAccel ? a1 : v / t1 },
    { duration: t2, v },
    { duration: t3, v, a: -v / t3 },
  ])
  const phases: Phase[] = ['an', 'gleich', 'brems']
  // 1. Skizze: v-t-Diagramm
  if (
    !push(
      sketchStep(rng, focus, {
        id: 'skizze',
        title: 'Skizze',
        question: T`Welches $v$-$t$-Diagramm passt zu dieser Fahrt?`,
        options: vtOptions(pieces, phases),
        hint: 'Geh die Abschnitte nacheinander durch: Was macht die Geschwindigkeit beim Anfahren, beim gleichförmigen Fahren und beim Bremsen? Springen kann sie nicht.',
        detailed: T`Beim Anfahren wächst $v$ gleichmäßig (steigende Gerade), dann bleibt es gleich (waagerecht), beim Bremsen nimmt es gleichmäßig bis $0$ ab (fallende Gerade). Jeder Abschnitt beginnt mit dem Endwert des vorigen.`,
        card,
      }),
    )
  )
    return null
  // 2. und 3. Anfahren und Bremsen
  const rampStep = (n: '1' | '3', a: number, t: number): Built | null => {
    const s = 0.5 * v * t
    const what = n === '1' ? 'beim Anfahren' : 'beim Bremsen'
    const aTex = n === '1' ? 'a_1' : '|a_3|'
    const wrong: Wrong[] = byAccel
      ? [
          { rule: 'phys-bew-halb-vergessen', value: sq(v) / a },
          { rule: 'phys-bew-quadrat-vergessen', value: v / (2 * a) },
          { rule: 'phys-bew-nicht-umgerechnet', value: sq(speed) / (2 * a) },
        ]
      : [
          { rule: 'phys-bew-formel-gleichfoermig', value: v * t },
          { rule: 'phys-bew-nicht-umgerechnet', value: 0.5 * speed * t },
          { rule: 'phys-bew-kmh-mal', value: 0.5 * speed * 3.6 * t },
        ]
    return valueStep(rng, focus, {
      id: `strecke-${n}`,
      title: `Abschnitt ${n}: ${n === '1' ? 'Anfahren' : 'Bremsen'}`,
      question: `Welche Strecke legt ${m.the} ${what} zurück?`,
      right: s,
      wrong,
      show: sShow(n),
      hint: byAccel
        ? T`Rechne $v$ in $\mathrm{m/s}$ um. ${n === '1' ? 'Aus dem Stand' : 'Bis zum Stillstand'} gilt $v^2 = 2\,${aTex}\,s_${n}$, also $s_${n} = \frac{v^2}{2\,${aTex}}$.`
        : T`Rechne $v$ in $\mathrm{m/s}$ um. ${cap(what)} ist ${m.the} im Mittel halb so schnell: $s_${n} = \frac{v}{2} \cdot t_${n}$.`,
      detailed: byAccel
        ? T`$v = ${giv(speed, KMH)} = ${qtyLatex(v, MS)}$, $s_${n} = \frac{v^2}{2\,${aTex}} = \frac{(${qtyLatex(v, MS)})^2}{2 \cdot ${giv(a, MS2)}} = ${qtyLatex(s, 'm')}$.`
        : T`$v = ${giv(speed, KMH)} = ${qtyLatex(v, MS)}$, $s_${n} = \frac{v}{2} \cdot t_${n} = \frac{${qtyLatex(v, MS)}}{2} \cdot ${giv(t, 's')} = ${qtyLatex(s, 'm')}$.`,
      card,
      positive: true,
    })
  }
  const r1 = rampStep('1', a1, t1)
  if (!push(r1)) return null
  const r3 = rampStep('3', a3, t3)
  if (!push(r3)) return null
  let result: number
  let show: (x: number) => string
  let label: string
  let unit: string
  if (ask === 'zeit') {
    const tb = valueStep(rng, focus, {
      id: 'zeit-2',
      title: 'Abschnitt 2: Dauer',
      question: `Wie lange ${m.verb} ${he} gleichförmig?`,
      right: t2,
      wrong: carry(
        [
          { rule: 'phys-abs-reststrecke', value: d / v },
          { rule: 'phys-abs-abschnitt-vergessen', value: (d - s1) / v },
          { rule: 'phys-bew-nicht-umgerechnet', value: (d - s1 - s3) / speed },
        ],
        [...via(r1!.shown, (x) => (d - x - s3) / v), ...via(r3!.shown, (x) => (d - s1 - x) / v)],
      ),
      show: tShow('2'),
      hint: T`Gleichförmig fährt ${m.the} nur den Rest: $s_2 = d - s_1 - s_3$, und das mit $v$.`,
      detailed: T`$s_2 = d - s_1 - s_3 = ${qtyLatex(s2, 'm')}$, $t_2 = \frac{s_2}{v} = \frac{${qtyLatex(s2, 'm')}}{${qtyLatex(v, MS)}} = ${qtyLatex(t2, 's')}$.`,
      card,
      positive: true,
    })
    if (!push(tb)) return null
    result = t1 + t2 + t3
    show = (x) => T`t = ${qtyLatex(x, 's')}`
    label = 't'
    unit = 's'
    const total = valueStep(rng, focus, {
      id: 'gesamt',
      title: 'Gesamtzeit',
      question: 'Wie lange dauert die ganze Fahrt?',
      right: result,
      wrong: carry(
        [
          { rule: 'phys-abs-ganz-gleichfoermig', value: d / v },
          { rule: 'phys-abs-abschnitt-vergessen', value: t1 + t2 },
        ],
        via(tb!.shown, (x) => t1 + x + t3),
      ),
      show,
      hint: 'Die Zeiten der drei Abschnitte zählen zusammen.',
      detailed: T`$t = t_1 + t_2 + t_3 = ${giv(t1, 's')} + ${qtyLatex(t2, 's')} + ${giv(t3, 's')} = ${qtyLatex(result, 's')}$.`,
      card,
      unit,
      positive: true,
    })
    if (!push(total)) return null
  } else {
    const sb = valueStep(rng, focus, {
      id: 'strecke-2',
      title: 'Abschnitt 2: gleichförmig',
      question: `Welche Strecke legt ${m.the} mit gleichbleibender Geschwindigkeit zurück?`,
      right: s2,
      wrong: [
        { rule: 'phys-bew-nicht-umgerechnet', value: speed * t2 },
        { rule: 'phys-abs-zeit-ab-start', value: v * (t1 + t2) },
        { rule: 'phys-bew-kmh-mal', value: speed * 3.6 * t2 },
      ],
      show: sShow('2'),
      hint: T`In Abschnitt 2 ist $a = 0$: $s_2 = v \cdot t_2$ mit $v$ in $\mathrm{m/s}$.`,
      detailed: T`$s_2 = v \cdot t_2 = ${qtyLatex(v, MS)} \cdot ${giv(t2, 's')} = ${qtyLatex(s2, 'm')}$.`,
      card,
      positive: true,
    })
    if (!push(sb)) return null
    const s = s1 + s2 + s3
    const sWrong = [...via(r1!.shown, (x) => x + s2 + s3), ...via(sb!.shown, (x) => s1 + x + s3), ...via(r3!.shown, (x) => s1 + s2 + x)]
    if (ask === 'mittel') {
      const t = t1 + t2 + t3
      result = (s / t) * 3.6
      show = (x) => T`\bar v = ${qtyLatex(x, KMH)}`
      label = T`\bar v`
      unit = KMH
      const total = valueStep(rng, focus, {
        id: 'mittel',
        title: 'Mittlere Geschwindigkeit',
        question: `Wie groß ist die mittlere Geschwindigkeit auf der ganzen Fahrt?`,
        right: result,
        wrong: carry(
          [
            { rule: 'phys-bew-mittel-der-geschwindigkeiten', value: ((speed / 2 + speed + speed / 2) / 3) },
            { rule: 'phys-abs-ganz-gleichfoermig', value: speed },
            { rule: 'phys-bew-einheit-ergebnis', value: s / t },
          ],
          via(sWrong, (x) => (x / t) * 3.6),
        ),
        show,
        hint: T`Mittlere Geschwindigkeit: ganze Strecke durch ganze Zeit, $\bar v = \frac{s_1 + s_2 + s_3}{t_1 + t_2 + t_3}$.`,
        detailed: T`$\bar v = \frac{${qtyLatex(s, 'm')}}{${qtyLatex(t, 's')}} = ${qtyLatex(s / t, MS)} = ${qtyLatex(result, KMH)}$.`,
        card,
        unit,
        positive: true,
      })
      if (!push(total)) return null
    } else {
      result = s
      show = totalS
      label = 's'
      unit = 'm'
      const total = valueStep(rng, focus, {
        id: 'gesamt',
        title: 'Gesamtstrecke',
        question: 'Welche Strecke ist es zusammen?',
        right: s,
        wrong: carry(
          [
            { rule: 'phys-abs-ganz-gleichfoermig', value: v * (t1 + t2 + t3) },
            { rule: 'phys-abs-abschnitt-vergessen', value: s1 + s2 },
          ],
          sWrong,
        ),
        show,
        hint: 'Die Strecken der drei Abschnitte zählen zusammen.',
        detailed: T`$s = s_1 + s_2 + s_3 = ${qtyLatex(s1, 'm')} + ${qtyLatex(s2, 'm')} + ${qtyLatex(s3, 'm')} = ${qtyLatex(s, 'm')}$.`,
        card,
        unit,
        positive: true,
      })
      if (!push(total)) return null
    }
  }
  if (focus !== undefined && LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  const xEnd = s1 + s2 + s3
  const tEnd = t1 + t2 + t3
  return {
    task: {
      ref,
      instruction: 'Bewegung in Abschnitten',
      note,
      steps,
      cards: [card],
      answerLabel: label,
      resultLatex: show(result),
      resultMotion: sectionFigure({
        body: m.body,
        the: m.the,
        pieces,
        marks: [
          { at: 0, label: 'Start' },
          { at: xEnd, label: `${valueText(xEnd)} m` },
        ],
        words: `${m.the} fährt an, fährt gleichförmig und bremst: ${valueText(xEnd)} m in ${valueText(tEnd)} s.`,
        caption: phaseCaption(phases),
      }),
    },
    form: `abschnitte:2:${ask}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau: senkrecht mit der Achse z nach oben

const AXIS_NOTE = T`Lege die Achse $z$ nach oben, mit $z = 0$ am Boden.`
const G_NOTE = T`Rechne im freien Fall ohne Luftwiderstand mit $g = ${G_TEX}$.`
const AXIS_ROCKET = T`Lege die Achse $z$ nach oben, mit $z = 0$ am Boden, und rechne ohne Luftwiderstand mit $g = ${G_TEX}$.`

export type Jumper = {
  readonly id: string
  readonly who: string
  readonly the: string
  readonly body: MotionBody
  // nach who; h = Höhe als Formel oder null (dann ohne Höhe)
  readonly from: (h: string | null) => string
  // „öffnet sie den Schirm“
  readonly open: string
  // „Absprung“ oder „Abwurf“
  readonly leave: string
  readonly heights: readonly number[]
  readonly falls: readonly number[]
  readonly brakeTimes: readonly number[]
  readonly brakeDists: readonly number[]
  readonly sinks: readonly number[]
  readonly sinkTimes: readonly number[]
}

export const JUMPERS: readonly Jumper[] = [
  {
    id: 'springerin',
    who: 'Eine Fallschirmspringerin',
    the: 'die Fallschirmspringerin',
    body: 'person',
    from: (h) => (h ? `springt aus einem Hubschrauber, der in ${h} Höhe über dem Boden schwebt` : 'springt aus einem Hubschrauber, der still in der Luft schwebt'),
    open: 'öffnet sie den Schirm',
    leave: 'Absprung',
    heights: [800, 1000, 1200],
    falls: [3, 4, 5],
    brakeTimes: [3, 4],
    brakeDists: [60, 80, 100],
    sinks: [4, 5, 6],
    sinkTimes: [90, 120, 150],
  },
  {
    id: 'springer',
    who: 'Ein Fallschirmspringer',
    the: 'der Fallschirmspringer',
    body: 'person',
    from: (h) => (h ? `springt aus einem Heißluftballon, der in ${h} Höhe still in der Luft steht` : 'springt aus einem Heißluftballon, der still in der Luft steht'),
    open: 'öffnet er den Schirm',
    leave: 'Absprung',
    heights: [600, 800, 1000],
    falls: [3, 4],
    brakeTimes: [3, 4],
    brakeDists: [50, 60, 80],
    sinks: [4, 5, 6],
    sinkTimes: [60, 90, 120],
  },
  {
    id: 'paket',
    who: 'Ein Hilfspaket',
    the: 'das Hilfspaket',
    body: 'object',
    from: (h) => (h ? `wird aus einem Hubschrauber abgeworfen, der in ${h} Höhe schwebt` : 'wird aus einem Hubschrauber abgeworfen, der still in der Luft schwebt'),
    open: 'öffnet sich sein Fallschirm',
    leave: 'Abwurf',
    heights: [300, 400, 500],
    falls: [2, 3],
    brakeTimes: [2, 3],
    brakeDists: [30, 40, 50],
    sinks: [6, 7, 8],
    sinkTimes: [30, 40, 50],
  },
  {
    id: 'basejumper',
    who: 'Ein Basejumper',
    the: 'der Basejumper',
    body: 'person',
    from: (h) => (h ? `springt von einer Felskante, ${h} über dem Talboden` : 'springt von einer hohen Felskante'),
    open: 'öffnet er den Schirm',
    leave: 'Absprung',
    heights: [400, 500, 600],
    falls: [2, 3, 4],
    brakeTimes: [2, 3],
    brakeDists: [40, 50, 60],
    sinks: [5, 6],
    sinkTimes: [40, 60, 80],
  },
  {
    id: 'stuntfrau',
    who: 'Eine Stuntfrau',
    the: 'die Stuntfrau',
    body: 'person',
    from: (h) => (h ? `springt für einen Film vom Dach eines Hochhauses, ${h} über der Straße` : 'springt für einen Film vom Dach eines Hochhauses'),
    open: 'öffnet sie den Schirm',
    leave: 'Absprung',
    heights: [200, 250, 300],
    falls: [2, 3],
    brakeTimes: [2],
    brakeDists: [20, 30],
    sinks: [5, 6],
    sinkTimes: [20, 30, 40],
  },
]

export type JumpAsk = 'zeit' | 'zeit-weg' | 'bremsen' | 'hoehe'
export const JUMP_ASKS: readonly JumpAsk[] = ['zeit', 'zeit-weg', 'bremsen', 'hoehe']

const zShow = (sub: string) => (x: number) => T`z_${sub} = ${qtyLatex(x, 'm')}`

// a-t-Skizze: schematische Dauern (die Sinkzeit wäre sonst viel länger als der Rest), echte Beschleunigungen
function atPieces(accels: readonly number[], durations: readonly number[]): MotionPiece[] {
  return chainPieces({ t: 0, x: 0 }, accels.map((a, i) => ({ duration: durations[i], v: 0, a })))
}

function jumpTask(rng: Rng, ref: TaskRef, focus: string | undefined, j: Jumper, ask: JumpAsk): PhysCalc | null {
  const card = ABSCHNITTE_CARDS.senkrecht
  const he = pron(j.the)
  const t1 = rng.pick(j.falls)
  const vs = rng.pick(j.sinks)
  const v1 = -G * t1
  const s1 = 0.5 * G * sq(t1)
  const byDist = ask === 'zeit-weg' || ask === 'bremsen'
  // Bremsen: über eine Strecke oder eine Dauer (beides passt immer zusammen)
  const tb = rng.pick(j.brakeTimes)
  const s2 = byDist ? rng.pick(j.brakeDists) : 0.5 * (G * t1 + vs) * tb
  const t2 = byDist ? (2 * s2) / (G * t1 + vs) : tb
  const a2 = (sq(v1) - sq(vs)) / (2 * s2)
  if (!(a2 > 3 && a2 < 70)) return null
  let H: number
  let t3: number
  let Ttotal = 0
  if (ask === 'hoehe') {
    t3 = rng.pick(j.sinkTimes)
    H = s1 + s2 + vs * t3
    Ttotal = t1 + t2 + t3
  } else {
    H = rng.pick(j.heights)
    t3 = (H - s1 - s2) / vs
    if (!(H - s1 - s2 >= 0.3 * H)) return null
  }
  const z2 = H - s1 - s2
  const hText = T`$H = ${giv(H, 'm')}$`
  const brakeText = byDist ? T`auf den nächsten $s_2 = ${giv(s2, 'm')}$ wird ${he} gleichmäßig auf $v_s = ${giv(vs, MS)}$ abgebremst` : T`${he} wird in $t_2 = ${giv(t2, 's')}$ gleichmäßig auf $v_s = ${giv(vs, MS)}$ abgebremst`
  const sinkText = ' und sinkt dann gleichmäßig bis zum Boden'
  const question: Readonly<Record<JumpAsk, string>> = {
    zeit: `Wie lange dauert es vom ${j.leave} bis zur Landung?`,
    'zeit-weg': `Wie lange dauert es vom ${j.leave} bis zur Landung?`,
    bremsen: T`Wie groß ist die Beschleunigung beim Bremsen (mit Vorzeichen)?`,
    hoehe: `In welcher Höhe über dem Boden war der ${j.leave}?`,
  }
  const from = j.from(ask === 'hoehe' ? null : hText)
  const totalText = ask === 'hoehe' ? T` Vom ${j.leave} bis zur Landung vergehen $T = ${giv(Ttotal, 's')}$.` : ''
  const note = T`${j.who} ${from}. Nach $t_1 = ${giv(t1, 's')}$ freiem Fall ${j.open}; ${brakeText}${sinkText}.${totalText} ${G_NOTE} ${AXIS_NOTE} ${question[ask]}`
  const steps: GuidedStep[] = []
  const push = (b: Built | GuidedStep | null) => {
    if (!b) return false
    steps.push('step' in b ? b.step : b)
    return true
  }
  // 1. Skizze: a-t-Diagramm
  const dur = [1, 0.8, 1.6]
  const aRight = [-G, a2, 0]
  const atStep = sketchStep(rng, focus, {
    id: 'skizze',
    title: 'Skizze',
    question: T`Welches $a$-$t$-Diagramm passt zu diesem Sprung (Achse $z$ nach oben)?`,
    options: [
      { content: T`$a$-$t$-Diagramm: im Fall $-g$, beim Bremsen über der Achse, beim Sinken $0$`, sketch: sketchOf('a', 'a', atPieces(aRight, dur)) },
      { content: T`$a$-$t$-Diagramm: im Fall $-g$, beim Bremsen unter der Achse, beim Sinken $0$`, sketch: sketchOf('a', 'a', atPieces([-G, -a2, 0], dur)), rule: 'phys-abs-bremsen-negativ' },
      { content: T`$a$-$t$-Diagramm: im Fall $-g$, beim Bremsen über der Achse, beim Sinken wieder $-g$`, sketch: sketchOf('a', 'a', atPieces([-G, a2, -G], dur)), rule: 'phys-abs-sinken-g' },
      { content: T`$a$-$t$-Diagramm: im Fall $+g$, beim Bremsen über der Achse, beim Sinken $0$`, sketch: sketchOf('a', 'a', atPieces([G, a2, 0], dur)), rule: 'phys-fall-plus-g' },
    ],
    hint: T`$a$ zeigt im Fall nach unten. Beim Bremsen wird der Fall langsamer: Wohin zeigt dann die Änderung der Geschwindigkeit? Beim gleichmäßigen Sinken ändert sich $v$ nicht mehr.`,
    detailed: T`Im freien Fall ist $a = -g$ (nach unten). Beim Bremsen nimmt der Betrag der nach unten gerichteten Geschwindigkeit ab: $a$ zeigt nach oben, ist also positiv, obwohl ${j.the} weiter fällt. Beim gleichmäßigen Sinken ist $a = 0$.`,
    card,
  })
  if (!push(atStep)) return null
  // 2. Endwert des freien Falls
  const e1 = valueStep(rng, focus, {
    id: 'ende-1',
    title: 'Abschnitt 1: Endwert',
    question: 'Wie groß ist die Geschwindigkeit am Ende des freien Falls (mit Vorzeichen)?',
    right: v1,
    wrong: [
      { rule: 'phys-bew-vorzeichen', value: -v1 },
      { rule: 'phys-abs-ort-statt-v', value: -s1 },
      { rule: 'phys-bew-mal-statt-geteilt', value: -G / t1 },
    ],
    show: vShow('1'),
    hint: T`Freier Fall aus der Ruhe mit $a = -g$: $v_1 = -g\,t_1$. Nach unten heißt bei der Achse nach oben: negativ.`,
    detailed: T`$v_1 = -g\,t_1 = -${G_TEX} \cdot ${giv(t1, 's')} = ${qtyLatex(v1, MS)}$. Das ist der Startwert des Bremsens.`,
    card,
  })
  if (!push(e1)) return null
  const fall = Math.abs(v1)
  const vText = qtyLatex(fall, MS)
  let result: number
  let show: (x: number) => string
  let label: string
  let unit: string
  if (ask === 'bremsen') {
    result = a2
    show = (x) => T`a_2 = ${qtyLatex(x, MS2)}`
    label = 'a_2'
    unit = MS2
    const ab = valueStep(rng, focus, {
      id: 'beschleunigung-2',
      title: 'Abschnitt 2: Bremsen',
      question: T`Wie groß ist die Beschleunigung $a_2$ beim Bremsen?`,
      right: a2,
      wrong: carry(
        [
          { rule: 'phys-abs-bremsen-negativ', value: -a2 },
          { rule: 'phys-abs-endwert-null', value: sq(v1) / (2 * s2) },
          { rule: 'phys-bew-differenz-quadrat', value: sq(fall - vs) / (2 * s2) },
          { rule: 'phys-bew-halb-vergessen', value: (sq(v1) - sq(vs)) / s2 },
        ],
        via(e1!.shown, (v) => (sq(v) - sq(vs)) / (2 * s2)),
      ),
      show,
      hint: T`Ohne Zeit: $v^2 = v_0^2 + 2\,a\,\Delta z$ mit $v_0 = v_1$, $v = -v_s$ und $\Delta z = -s_2$ (es geht nach unten). Nach $a$ umstellen.`,
      detailed: T`$a_2 = \frac{v_s^2 - v_1^2}{2\,\Delta z} = \frac{(${giv(vs, MS)})^2 - (${vText})^2}{2 \cdot (-${giv(s2, 'm')})} = ${qtyLatex(a2, MS2)}$. Positiv: $a$ zeigt beim Bremsen nach oben.`,
      card,
      unit,
    })
    if (!push(ab)) return null
  } else if (ask === 'hoehe') {
    const sf = valueStep(rng, focus, {
      id: 'strecke-1',
      title: 'Abschnitt 1: Fallstrecke',
      question: `Wie tief fällt ${he} im freien Fall?`,
      right: s1,
      wrong: [
        { rule: 'phys-bew-halb-vergessen', value: G * sq(t1) },
        { rule: 'phys-bew-quadrat-vergessen', value: 0.5 * G * t1 },
      ],
      show: sShow('1'),
      hint: T`Aus der Ruhe: $s_1 = \frac{1}{2}\,g\,t_1^2$.`,
      detailed: T`$s_1 = \frac{1}{2}\,g\,t_1^2 = \frac{1}{2} \cdot ${G_TEX} \cdot (${giv(t1, 's')})^2 = ${qtyLatex(s1, 'm')}$.`,
      card,
      positive: true,
    })
    if (!push(sf)) return null
    const sb = valueStep(rng, focus, {
      id: 'strecke-2',
      title: 'Abschnitt 2: Bremsweg',
      question: `Welche Strecke legt ${he} beim Bremsen zurück?`,
      right: s2,
      wrong: carry(
        [
          { rule: 'phys-bew-formel-gleichfoermig', value: fall * t2 },
          { rule: 'phys-abs-endwert-null', value: 0.5 * fall * t2 },
        ],
        via(e1!.shown, (v) => 0.5 * (Math.abs(v) + vs) * t2),
      ),
      show: sShow('2'),
      hint: T`Beim gleichmäßigen Bremsen zählt die mittlere Geschwindigkeit $\frac{|v_1| + v_s}{2}$.`,
      detailed: T`$s_2 = \frac{|v_1| + v_s}{2} \cdot t_2 = \frac{${vText} + ${giv(vs, MS)}}{2} \cdot ${giv(t2, 's')} = ${qtyLatex(s2, 'm')}$.`,
      card,
      positive: true,
    })
    if (!push(sb)) return null
    const s3 = vs * t3
    const sk = valueStep(rng, focus, {
      id: 'strecke-3',
      title: 'Abschnitt 3: Sinken',
      question: `Welche Strecke sinkt ${he} gleichmäßig?`,
      right: s3,
      wrong: [
        { rule: 'phys-abs-zeit-ab-start', value: vs * Ttotal },
        { rule: 'phys-abs-abschnitt-vergessen', value: vs * (Ttotal - t1) },
        { rule: 'phys-abs-endwert-null', value: 0.5 * vs * t3 },
      ],
      show: sShow('3'),
      hint: T`Für das Sinken bleibt nur, was von $T$ nach Fall und Bremsen übrig ist: $t_3 = T - t_1 - t_2$.`,
      detailed: T`$t_3 = T - t_1 - t_2 = ${giv(t3, 's')}$, $s_3 = v_s \cdot t_3 = ${giv(vs, MS)} \cdot ${giv(t3, 's')} = ${qtyLatex(s3, 'm')}$.`,
      card,
      positive: true,
    })
    if (!push(sk)) return null
    result = H
    show = (x) => T`H = ${qtyLatex(x, 'm')}`
    label = 'H'
    unit = 'm'
    const hb = valueStep(rng, focus, {
      id: 'hoehe',
      title: `${j.leave}höhe`,
      question: `In welcher Höhe war der ${j.leave}?`,
      right: H,
      wrong: carry(
        [
          { rule: 'phys-abs-abschnitt-vergessen', value: s1 + s3 },
          { rule: 'phys-abs-ganz-beschleunigt', value: 0.5 * G * sq(Ttotal) },
        ],
        [...via(sf!.shown, (x) => x + s2 + s3), ...via(sb!.shown, (x) => s1 + x + s3), ...via(sk!.shown, (x) => s1 + s2 + x)],
      ),
      show,
      hint: `Die Strecken der drei Abschnitte zusammen reichen vom ${j.leave} bis zum Boden.`,
      detailed: T`$H = s_1 + s_2 + s_3 = ${qtyLatex(s1, 'm')} + ${qtyLatex(s2, 'm')} + ${qtyLatex(s3, 'm')} = ${qtyLatex(H, 'm')}$.`,
      card,
      unit,
      positive: true,
    })
    if (!push(hb)) return null
  } else {
    let t2Shown: readonly Wrong[] = []
    if (ask === 'zeit-weg') {
      const tb = valueStep(rng, focus, {
        id: 'zeit-2',
        title: 'Abschnitt 2: Bremsdauer',
        question: 'Wie lange dauert das Bremsen?',
        right: t2,
        wrong: carry(
          [
            { rule: 'phys-bew-formel-gleichfoermig', value: s2 / fall },
            { rule: 'phys-abs-endwert-null', value: (2 * s2) / fall },
          ],
          via(e1!.shown, (v) => (2 * s2) / (Math.abs(v) + vs)),
        ),
        show: tShow('2'),
        hint: T`Beim gleichmäßigen Bremsen zählt die mittlere Geschwindigkeit $\frac{|v_1| + v_s}{2}$: $t_2 = \frac{s_2}{(|v_1| + v_s)/2}$.`,
        detailed: T`$t_2 = \frac{2\,s_2}{|v_1| + v_s} = \frac{2 \cdot ${giv(s2, 'm')}}{${vText} + ${giv(vs, MS)}} = ${qtyLatex(t2, 's')}$.`,
        card,
        positive: true,
      })
      if (!push(tb)) return null
      t2Shown = tb!.shown
    }
    const zb = valueStep(rng, focus, {
      id: 'hoehe-2',
      title: 'Abschnitt 2: Endwert',
      question: 'In welcher Höhe endet das Bremsen?',
      right: z2,
      wrong: byDist
        ? [
            { rule: 'phys-abs-abschnitt-vergessen', value: H - s2 },
            { rule: 'phys-bew-halb-vergessen', value: H - G * sq(t1) - s2 },
            { rule: 'phys-abs-strecke-statt-ort', value: s1 + s2 },
          ]
        : carry(
            [
              { rule: 'phys-bew-formel-gleichfoermig', value: H - s1 - fall * t2 },
              { rule: 'phys-abs-abschnitt-vergessen', value: H - s2 },
              { rule: 'phys-abs-strecke-statt-ort', value: s1 + s2 },
              { rule: 'phys-bew-halb-vergessen', value: H - G * sq(t1) - s2 },
            ],
            via(e1!.shown, (v) => H - s1 - 0.5 * (Math.abs(v) + vs) * t2),
          ),
      show: zShow('2'),
      hint: byDist
        ? T`Von $H$ geht es erst die Fallstrecke $\frac{1}{2}\,g\,t_1^2$ hinunter, dann den Bremsweg $s_2$.`
        : T`Von $H$ geht es erst die Fallstrecke $\frac{1}{2}\,g\,t_1^2$ hinunter, dann den Bremsweg; beim gleichmäßigen Bremsen zählt die mittlere Geschwindigkeit $\frac{|v_1| + v_s}{2}$.`,
      detailed: byDist
        ? T`$z_2 = H - \frac{1}{2}\,g\,t_1^2 - s_2 = ${giv(H, 'm')} - ${qtyLatex(s1, 'm')} - ${giv(s2, 'm')} = ${qtyLatex(z2, 'm')}$.`
        : T`Fallstrecke $\frac{1}{2}\,g\,t_1^2 = ${qtyLatex(s1, 'm')}$, Bremsweg $\frac{${vText} + ${giv(vs, MS)}}{2} \cdot ${giv(t2, 's')} = ${qtyLatex(s2, 'm')}$, also $z_2 = ${giv(H, 'm')} - ${qtyLatex(s1, 'm')} - ${qtyLatex(s2, 'm')} = ${qtyLatex(z2, 'm')}$.`,
      card,
      positive: true,
    })
    if (!push(zb)) return null
    const t3b = valueStep(rng, focus, {
      id: 'zeit-3',
      title: 'Abschnitt 3: Sinken',
      question: `Wie lange sinkt ${he} gleichmäßig bis zum Boden?`,
      right: t3,
      wrong: carry(
        [
          { rule: 'phys-abs-startwert', value: H / vs },
          { rule: 'phys-bew-mal-statt-geteilt', value: z2 * vs },
        ],
        via(zb!.shown, (z) => z / vs),
      ),
      show: tShow('3'),
      hint: T`Beim gleichmäßigen Sinken ist $a = 0$: Von $z_2$ bis zum Boden mit $v_s$, also $t_3 = \frac{z_2}{v_s}$.`,
      detailed: T`$t_3 = \frac{z_2}{v_s} = \frac{${qtyLatex(z2, 'm')}}{${giv(vs, MS)}} = ${qtyLatex(t3, 's')}$.`,
      card,
      positive: true,
    })
    if (!push(t3b)) return null
    result = t1 + t2 + t3
    show = (x) => T`T = ${qtyLatex(x, 's')}`
    label = 'T'
    unit = 's'
    const total = valueStep(rng, focus, {
      id: 'gesamt',
      title: 'Gesamtzeit',
      question: `Wie lange dauert es vom ${j.leave} bis zur Landung?`,
      right: result,
      wrong: carry(
        [
          { rule: 'phys-abs-abschnitt-vergessen', value: t1 + t3 },
          { rule: 'phys-abs-ganz-beschleunigt', value: Math.sqrt((2 * H) / G) },
        ],
        [...via(t3b!.shown, (x) => t1 + t2 + x), ...via(t2Shown, (x) => t1 + x + t3)],
      ),
      show,
      hint: 'Die Zeiten von Fall, Bremsen und Sinken zählen zusammen.',
      detailed: T`$T = t_1 + t_2 + t_3 = ${giv(t1, 's')} + ${qtyLatex(t2, 's')} + ${qtyLatex(t3, 's')} = ${qtyLatex(result, 's')}$.`,
      card,
      unit,
      positive: true,
    })
    if (!push(total)) return null
  }
  if (focus !== undefined && LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  const pieces = chainPieces({ t: 0, x: H }, [
    { duration: t1, v: 0, a: -G },
    { duration: t2, v: v1, a: a2 },
    { duration: t3, v: -vs },
  ])
  return {
    task: {
      ref,
      instruction: 'Fallschirmsprung in Abschnitten',
      note,
      steps,
      cards: [card],
      answerLabel: label,
      resultLatex: show(result),
      resultMotion: sectionFigure({
        body: j.body,
        the: j.the,
        pieces,
        marks: [
          { at: H, label: j.leave },
          { at: H - s1, label: 'Schirm auf' },
          { at: 0, label: 'Boden' },
        ],
        words: `${j.the} fällt frei, bremst am Schirm und sinkt gleichmäßig bis zum Boden.`,
        caption: T`Im $a$-$t$-Diagramm: im Fall $-g$, beim Bremsen positiv (die Änderung der Geschwindigkeit zeigt nach oben, obwohl es weiter nach unten geht), beim Sinken $0$. Die $v$-$t$-Kurve fällt erst, steigt beim Bremsen wieder auf $-v_s$ und bleibt dann waagerecht; sie springt nie. Die $z$-$t$-Kurve endet am Boden.`,
        vertical: true,
      }),
    },
    form: `abschnitte:3:fallschirm:${ask}`,
    substance: j.id,
  }
}

export type Rocket = {
  readonly id: string
  readonly who: string
  readonly the: string
  // nach who: „startet senkrecht vom Boden“
  readonly launch: string
  // Satzanfang: „Ihr Treibsatz beschleunigt sie“
  readonly motor: string
  readonly accels: readonly number[]
  readonly burns: readonly number[]
  // zerplatzt im Gipfel (nur Gipfel und Steigzeit)
  readonly noLanding?: true
}

export const ROCKETS: readonly Rocket[] = [
  { id: 'modellrakete', who: 'Eine Modellrakete', the: 'die Modellrakete', launch: 'startet senkrecht vom Boden', motor: 'Ihr Treibsatz beschleunigt sie', accels: [30, 40, 50], burns: [1, 1.5, 2] },
  { id: 'wasserrakete', who: 'Eine Wasserrakete', the: 'die Wasserrakete', launch: 'startet senkrecht von einer Wiese', motor: 'Das ausströmende Wasser beschleunigt sie', accels: [60, 80, 100], burns: [0.2, 0.25, 0.3] },
  { id: 'signalrakete', who: 'Eine Signalrakete', the: 'die Signalrakete', launch: 'wird auf einem Feld senkrecht abgeschossen', motor: 'Ihr Treibsatz beschleunigt sie', accels: [40, 50, 60], burns: [1, 1.2, 1.5] },
  { id: 'feuerwerk', who: 'Eine Feuerwerksrakete', the: 'die Feuerwerksrakete', launch: 'startet senkrecht vom Boden', motor: 'Ihr Treibsatz beschleunigt sie', accels: [40, 50, 60], burns: [0.8, 1, 1.2], noLanding: true },
]

export type RocketAsk = 'gipfel' | 'steigzeit' | 'aufprall' | 'flugzeit'
export const rocketAsks = (r: Rocket): RocketAsk[] => (r.noLanding ? ['gipfel', 'steigzeit'] : ['gipfel', 'steigzeit', 'aufprall', 'flugzeit'])

function rocketTask(rng: Rng, ref: TaskRef, focus: string | undefined, r: Rocket, ask: RocketAsk): PhysCalc | null {
  const card = ABSCHNITTE_CARDS.senkrecht
  const a1 = rng.pick(r.accels)
  const t1 = rng.pick(r.burns)
  const v1 = a1 * t1
  const z1 = 0.5 * a1 * sq(t1)
  const tUp = v1 / G
  const zMax = z1 + sq(v1) / (2 * G)
  const tFall = Math.sqrt((2 * zMax) / G)
  const question: Readonly<Record<RocketAsk, string>> = {
    gipfel: 'Wie hoch steigt sie?',
    steigzeit: 'Wie lange dauert es vom Start bis zum höchsten Punkt?',
    aufprall: 'Mit welcher Geschwindigkeit (mit Vorzeichen) schlägt sie wieder auf dem Boden auf?',
    flugzeit: 'Wie lange ist sie vom Start bis zum Aufprall unterwegs?',
  }
  const note = T`${r.who} ${r.launch}. ${r.motor} $t_1 = ${giv(t1, 's')}$ lang gleichmäßig mit $a_1 = ${giv(a1, MS2)}$ nach oben; dann ist der Antrieb aus (Brennschluss), und sie fliegt ohne Antrieb weiter.${r.noLanding ? ' Im höchsten Punkt zerplatzt sie.' : ''} ${AXIS_ROCKET} ${question[ask]}`
  const steps: GuidedStep[] = []
  const push = (b: Built | GuidedStep | null) => {
    if (!b) return false
    steps.push('step' in b ? b.step : b)
    return true
  }
  // 1. Skizze: a-t-Diagramm (schematisch: Antrieb kurz, Flug länger)
  const up = 1.2
  const down = r.noLanding ? 0 : 1.4
  const right = atPieces([a1, -G], [1, up + down])
  const plusG = r.noLanding ? atPieces([a1, G], [1, up]) : atPieces([a1, -G, G], [1, up, down])
  const vShape = chainPieces({ t: 0, x: 0 }, [
    { duration: 1, v: 0, a: 2 },
    { duration: up + down, v: 2, a: -2 / up },
  ])
  const atStep = sketchStep(rng, focus, {
    id: 'skizze',
    title: 'Skizze',
    question: T`Welches $a$-$t$-Diagramm passt zu diesem Flug (Achse $z$ nach oben)?`,
    options: [
      { content: T`$a$-$t$-Diagramm: erst $a_1$ über der Achse, nach Brennschluss $-g$ bis zum Ende`, sketch: sketchOf('a', 'a', right) },
      { content: T`$a$-$t$-Diagramm: erst $a_1$ über der Achse, nach Brennschluss $0$`, sketch: sketchOf('a', 'a', atPieces([a1, 0], [1, up + down])), rule: 'phys-abs-brennschluss-a-null' },
      {
        content: r.noLanding ? T`$a$-$t$-Diagramm: erst $a_1$, nach Brennschluss $+g$ über der Achse` : T`$a$-$t$-Diagramm: erst $a_1$, dann $-g$ bis zum Gipfel, beim Fallen $+g$`,
        sketch: sketchOf('a', 'a', plusG),
        rule: 'phys-fall-plus-g',
      },
      { content: T`$a$-Achse, aber die Form von $v$: steigt, dann fällt gleichmäßig`, sketch: { axis: 'a', shape: 'v', pieces: vShape, sections: [1] }, rule: 'phys-abs-diagramm-v' },
    ],
    hint: 'Was beschleunigt die Rakete, solange der Antrieb läuft, und was danach? Die Schwerkraft wirkt immer und zeigt immer nach unten.',
    detailed: T`Solange der Antrieb läuft, ist $a = a_1$ (nach oben). Nach Brennschluss wirkt nur noch die Schwerkraft: $a = -g$, beim Steigen wie beim Fallen. ${cap(r.the)} wird erst langsamer, steht im Gipfel kurz still${r.noLanding ? '' : ' und fällt dann'}.`,
    card,
  })
  if (!push(atStep)) return null
  const e1 = endOfStart(rng, focus, r.the, a1, t1, card, 'Wie schnell ist sie beim Brennschluss?')
  if (!push(e1)) return null
  let result: number
  let show: (x: number) => string
  let label: string
  let unit: string
  if (ask === 'steigzeit') {
    result = t1 + tUp
    show = (x) => T`t_s = ${qtyLatex(x, 's')}`
    label = 't_s'
    unit = 's'
    const sb = valueStep(rng, focus, {
      id: 'steigzeit',
      title: 'Steigzeit',
      question: 'Wie lange dauert es vom Start bis zum höchsten Punkt?',
      right: result,
      wrong: carry(
        [
          { rule: 'phys-abs-abschnitt-vergessen', value: tUp },
          { rule: 'phys-abs-gipfel-brennschluss', value: t1 },
        ],
        via(e1!.shown, (v) => t1 + v / G),
      ),
      show,
      hint: T`Nach Brennschluss steigt sie weiter, bis $v = 0$ ist; dabei nimmt $v$ in jeder Sekunde um $g$ ab. Dazu kommt die Zeit mit Antrieb.`,
      detailed: T`Nach Brennschluss: $0 = v_1 - g\,t_2$, also $t_2 = \frac{v_1}{g} = \frac{${qtyLatex(v1, MS)}}{${G_TEX}} = ${qtyLatex(tUp, 's')}$. Vom Start an: $t_s = t_1 + t_2 = ${qtyLatex(result, 's')}$.`,
      card,
      unit,
      positive: true,
    })
    if (!push(sb)) return null
  } else {
    const zb = startDistance(rng, focus, r.the, a1, t1, e1!.shown, card, 'z')
    if (!push(zb)) return null
    const last = ask === 'gipfel'
    const gb = valueStep(rng, focus, {
      id: 'gipfel',
      title: 'Höchster Punkt',
      question: 'Wie hoch steigt sie?',
      right: zMax,
      wrong: carry(
        [
          { rule: 'phys-abs-startwert', value: sq(v1) / (2 * G) },
          { rule: 'phys-abs-gipfel-brennschluss', value: z1 },
          { rule: 'phys-bew-halb-vergessen', value: z1 + sq(v1) / G },
        ],
        [...via(zb!.shown, (z) => z + sq(v1) / (2 * G)), ...via(e1!.shown, (v) => z1 + sq(v) / (2 * G))],
      ),
      show: (x) => T`z_\text{max} = ${qtyLatex(x, 'm')}`,
      hint: T`Nach Brennschluss steigt sie mit $a = -g$ weiter, bis $v = 0$: Dabei gewinnt sie $\frac{v_1^2}{2\,g}$ an Höhe, und zwar ab $z_1$.`,
      detailed: T`$z_\text{max} = z_1 + \frac{v_1^2}{2\,g} = ${qtyLatex(z1, 'm')} + \frac{(${qtyLatex(v1, MS)})^2}{2 \cdot ${G_TEX}} = ${qtyLatex(zMax, 'm')}$.`,
      card,
      positive: true,
      ...(last ? { unit: 'm' } : {}),
    })
    if (!push(gb)) return null
    if (last) {
      result = zMax
      show = (x) => T`z_\text{max} = ${qtyLatex(x, 'm')}`
      label = T`z_\text{max}`
      unit = 'm'
    } else if (ask === 'aufprall') {
      result = -Math.sqrt(2 * G * zMax)
      show = (x) => T`v_A = ${qtyLatex(x, MS)}`
      label = 'v_A'
      unit = MS
      const ib = valueStep(rng, focus, {
        id: 'aufprall',
        title: 'Aufprall',
        question: 'Mit welcher Geschwindigkeit schlägt sie auf?',
        right: result,
        wrong: carry(
          [
            { rule: 'phys-abs-symmetrie', value: -v1 },
            { rule: 'phys-bew-vorzeichen', value: -result },
            { rule: 'phys-bew-halb-vergessen', value: -Math.sqrt(G * zMax) },
          ],
          via(gb!.shown, (z) => -Math.sqrt(2 * G * z)),
        ),
        show,
        hint: T`Vom Gipfel fällt sie aus der Ruhe die ganze Höhe $z_\text{max}$ bis zum Boden: $v_A^2 = 2\,g\,z_\text{max}$, und die Richtung ist nach unten.`,
        detailed: T`$v_A = -\sqrt{2\,g\,z_\text{max}} = -\sqrt{2 \cdot ${G_TEX} \cdot ${qtyLatex(zMax, 'm')}} = ${qtyLatex(result, MS)}$. Sie ist schneller als beim Brennschluss, weil sie tiefer fällt, als sie ohne Antrieb gestiegen ist.`,
        card,
        unit,
      })
      if (!push(ib)) return null
    } else {
      const fb = valueStep(rng, focus, {
        id: 'fallzeit',
        title: 'Fallzeit',
        question: 'Wie lange fällt sie vom höchsten Punkt bis zum Boden?',
        right: tFall,
        wrong: carry(
          [
            { rule: 'phys-abs-symmetrie', value: tUp },
            { rule: 'phys-bew-halb-vergessen', value: Math.sqrt(zMax / G) },
            { rule: 'phys-bew-wurzel-vergessen', value: (2 * zMax) / G },
          ],
          via(gb!.shown, (z) => Math.sqrt((2 * z) / G)),
        ),
        show: (x) => T`t_F = ${qtyLatex(x, 's')}`,
        hint: T`Vom Gipfel fällt sie aus der Ruhe die ganze Höhe: $z_\text{max} = \frac{1}{2}\,g\,t_F^2$.`,
        detailed: T`$t_F = \sqrt{\frac{2\,z_\text{max}}{g}} = \sqrt{\frac{2 \cdot ${qtyLatex(zMax, 'm')}}{${G_TEX}}} = ${qtyLatex(tFall, 's')}$.`,
        card,
        positive: true,
      })
      if (!push(fb)) return null
      result = t1 + tUp + tFall
      show = (x) => T`t = ${qtyLatex(x, 's')}`
      label = 't'
      unit = 's'
      const tb = valueStep(rng, focus, {
        id: 'flugzeit',
        title: 'Flugzeit',
        question: 'Wie lange ist sie vom Start bis zum Aufprall unterwegs?',
        right: result,
        wrong: carry(
          [
            { rule: 'phys-abs-symmetrie', value: 2 * (t1 + tUp) },
            { rule: 'phys-abs-abschnitt-vergessen', value: tUp + tFall },
          ],
          via(fb!.shown, (x) => t1 + tUp + x),
        ),
        show,
        hint: T`Drei Zeiten: mit Antrieb $t_1$, Steigen ohne Antrieb $\frac{v_1}{g}$, Fallen $t_F$.`,
        detailed: T`$t = t_1 + \frac{v_1}{g} + t_F = ${giv(t1, 's')} + ${qtyLatex(tUp, 's')} + ${qtyLatex(tFall, 's')} = ${qtyLatex(result, 's')}$.`,
        card,
        unit,
        positive: true,
      })
      if (!push(tb)) return null
    }
  }
  if (focus !== undefined && LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  const flight = r.noLanding ? tUp : tUp + tFall
  const pieces = chainPieces({ t: 0, x: 0 }, [
    { duration: t1, v: 0, a: a1 },
    { duration: flight, v: v1, a: -G },
  ])
  return {
    task: {
      ref,
      instruction: 'Rakete in Abschnitten',
      note,
      steps,
      cards: [card],
      answerLabel: label,
      resultLatex: show(result),
      resultMotion: sectionFigure({
        body: 'object',
        the: r.the,
        pieces,
        marks: [
          { at: 0, label: 'Start' },
          { at: z1, label: 'Brennschluss' },
          { at: zMax, label: 'Gipfel' },
        ],
        words: `${r.the} steigt mit Antrieb, dann ohne Antrieb bis zum Gipfel in ${valueText(zMax)} m${r.noLanding ? '' : ' und fällt zurück'}.`,
        caption: T`Im $a$-$t$-Diagramm zwei Stufen: mit Antrieb $a_1$, danach $-g$, beim Steigen wie beim Fallen. Die $v$-$t$-Kurve hat am Brennschluss einen Knick, aber keinen Sprung: Sie fällt danach mit der Steigung $-g$ und schneidet die $t$-Achse im Gipfel. Der Gipfel liegt also nicht beim Brennschluss.`,
        vertical: true,
      }),
    },
    form: `abschnitte:3:rakete:${ask}`,
    substance: r.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau: Höchstgeschwindigkeit aus Abstand und Fahrzeit

export type TopAsk = 'v' | 'dauer'
const TOP_MOVERS = MOVERS.filter((m) => !m.noBrake)

// Lösungen zweier Geschwindigkeiten als Text
const vPairLatex = (r: readonly [number, number]) => T`$v_1 \approx ${valueLatex(r[0])}\,\mathrm{m/s}$ und $v_2 \approx ${valueLatex(r[1])}\,\mathrm{m/s}$`

function topTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: Mover, ask: TopAsk): PhysCalc | null {
  const card = ABSCHNITTE_CARDS.diagramme
  const he = pron(m.the)
  const poss = m.the.startsWith('die ') ? 'ihre' : 'seine'
  const vTrue = siOf(m, rng.pick(m.speeds))
  const a1 = rng.pick(m.accels)
  const a3 = rng.pick(m.brakes)
  const tc = rng.pick(m.cruise)
  const T0 = Math.round(vTrue / a1 + tc + vTrue / a3)
  const d = Number((sq(vTrue) / (2 * a1) + vTrue * tc + sq(vTrue) / (2 * a3)).toPrecision(3))
  const k = 1 / (2 * a1) + 1 / (2 * a3)
  const roots = quadRoots(k, -T0, d)
  if (!roots) return null
  const v = roots[1]
  const t1 = v / a1
  const t3 = v / a3
  const t2 = T0 - t1 - t3
  if (!(t2 > 0.15 * T0) || !(v > 0)) return null
  const where = m.vertical ? 'nach oben' : ''
  const ansatz = T`d = \frac{v^2}{2\,a_1} + v\,\left(T - \frac{v}{a_1} - \frac{v}{|a_3|}\right) + \frac{v^2}{2\,|a_3|}`
  const note = T`${m.who} ${m.start}, beschleunigt gleichmäßig mit $a_1 = ${giv(a1, MS2)}$ auf ${poss} Höchstgeschwindigkeit $v$, ${m.verb} mit ihr gleichförmig weiter und bremst dann gleichmäßig mit einer Verzögerung von $|a_3| = ${giv(a3, MS2)}$ ${m.stop}. Für die ganze Strecke $d = ${giv(d, 'm', 1)}$${where ? ` ${where}` : ''} braucht ${he} $T = ${giv(T0, 's')}$. ${ask === 'v' ? 'Wie groß ist die Höchstgeschwindigkeit $v$?' : `Wie lange ${m.verb} ${he} mit der Höchstgeschwindigkeit?`}`
  const steps: GuidedStep[] = []
  // 1. Ansatz
  const ansatzChoices = textChoices(
    rng,
    `$${ansatz}$`,
    [
      { rule: 'phys-abs-zeit-ab-start', content: T`$d = \frac{v^2}{2\,a_1} + v\,T + \frac{v^2}{2\,|a_3|}$` },
      { rule: 'phys-abs-ganz-gleichfoermig', content: T`$d = v\,T$` },
      { rule: 'phys-bew-quadrat-vergessen', content: T`$d = \frac{v}{2\,a_1} + v\,\left(T - \frac{v}{a_1} - \frac{v}{|a_3|}\right) + \frac{v}{2\,|a_3|}$` },
    ],
    focus,
  )
  steps.push({
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Welche Gleichung beschreibt die Strecke $d$ mit der unbekannten Höchstgeschwindigkeit $v$?`,
    choices: ansatzChoices,
    hint: T`Anfahren dauert $\frac{v}{a_1}$, Bremsen $\frac{v}{|a_3|}$; nur der Rest von $T$ ist gleichförmig. Beim Anfahren aus dem Stand und Bremsen bis zum Stillstand ist die Strecke $\frac{v^2}{2\,a}$.`,
    explanation: { detailed: T`Die drei Strecken zusammen sind $d$; die gleichförmige Fahrt dauert nur $T - \frac{v}{a_1} - \frac{v}{|a_3|}$: $${ansatz}$.`, short: `$${ansatz}$` },
    established: ansatz,
    cards: [card],
  })
  // 2. Gleichung mit Zahlen
  const eq = (a: number, b: number, c: number) => T`$${termsLatex([
    { coef: a, power: 2 },
    { coef: b, power: 1 },
    { coef: c, power: 0 },
  ], 'v')} = 0$`
  const rightEq = eq(k, -T0, d)
  steps.push({
    id: 'gleichung',
    title: 'Gleichung mit Zahlen',
    question: T`Ausmultipliziert und geordnet: Welche quadratische Gleichung für $v$ (in $\mathrm{m/s}$) ergibt sich?`,
    choices: textChoices(
      rng,
      rightEq,
      [
        { rule: 'phys-abs-zeit-ab-start', content: eq(k, T0, -d) },
        { rule: 'phys-bew-umstellen-vorzeichen', content: eq(k, -T0, -d) },
      ],
      focus,
    ),
    hint: T`Multipliziere die Klammer aus: $-\frac{v^2}{a_1}$ und $\frac{v^2}{2\,a_1}$ ergeben zusammen $-\frac{v^2}{2\,a_1}$. Bring alles auf eine Seite.`,
    explanation: {
      detailed: T`Aus dem Ansatz wird $d = v\,T - \frac{v^2}{2\,a_1} - \frac{v^2}{2\,|a_3|}$, geordnet $\left(\frac{1}{2\,a_1} + \frac{1}{2\,|a_3|}\right) v^2 - T\,v + d = 0$, mit Zahlen ${rightEq}.`,
      short: rightEq,
    },
    established: rightEq.slice(1, -1),
    cards: [card],
  })
  // 3. Lösungen
  const rightPair = vPairLatex(roots)
  const slips = QUAD_SLIPS.map((s) => ({ rule: s.rule, roots: s.roots(roots) }))
  steps.push({
    id: 'loesungen',
    title: 'Quadratische Gleichung lösen',
    question: 'Löse die Gleichung mit der Lösungsformel. Welche Lösungen hat sie?',
    choices: textChoices(rng, rightPair, slips.map((s) => ({ rule: s.rule, content: vPairLatex(s.roots) })).filter((w) => w.content !== rightPair), focus),
    hint: T`$v_{1,2} = \frac{-b \pm \sqrt{b^2 - 4\,a\,c}}{2\,a}$ mit $a = ${coefLatex(k)}$, $b = -${coefLatex(T0)}$, $c = ${coefLatex(d)}$.`,
    explanation: { detailed: T`Mit der Lösungsformel: ${rightPair}.`, short: rightPair },
    established: T`v_1 \approx ${valueLatex(roots[0])}\,\mathrm{m/s},\ v_2 \approx ${valueLatex(roots[1])}\,\mathrm{m/s}`,
    cards: [card],
  })
  // 4. sinnvolle Lösung
  const vShowTop = (x: number) => T`v = ${qtyLatex(x, MS)}`
  const shownSlips = slips.filter((s) => steps[2].choices.some((c) => c.errorRuleId === s.rule)).map((s) => ({ rule: s.rule, value: s.roots[1] }))
  const vb = valueStep(rng, focus, {
    id: 'sinnvoll',
    title: 'Sinnvolle Lösung',
    question: 'Welche Lösung ist die Höchstgeschwindigkeit?',
    right: v,
    wrong: carry(
      [
        { rule: 'phys-abs-zu-schnell', value: roots[0] },
        { rule: 'phys-abs-ganz-gleichfoermig', value: d / T0 },
      ],
      shownSlips,
    ),
    show: vShowTop,
    hint: T`Prüfe beide: Wie lange dauern Anfahren und Bremsen zusammen, $\frac{v}{a_1} + \frac{v}{|a_3|}$? Das muss in $T$ passen.`,
    detailed: T`Mit $v_1 \approx ${valueLatex(roots[0])}\,\mathrm{m/s}$ dauerten Anfahren und Bremsen $${qtyLatex(roots[0] / a1 + roots[0] / a3, 's')}$, länger als $T$. Also $v = ${qtyLatex(v, MS)}$ ($${qtyLatex(v * 3.6, KMH)}$), Anfahren und Bremsen dauern $${qtyLatex(t1 + t3, 's')}$.`,
    card,
    positive: true,
    ...(ask === 'v' ? { unit: MS } : {}),
  })
  if (!vb) return null
  steps.push(vb.step)
  let result = v
  let show = vShowTop
  let label = 'v'
  if (ask === 'dauer') {
    result = t2
    show = (x) => T`t_2 = ${qtyLatex(x, 's')}`
    label = 't_2'
    const db = valueStep(rng, focus, {
      id: 'dauer',
      title: 'Gleichförmige Fahrt',
      question: `Wie lange ${m.verb} ${he} mit der Höchstgeschwindigkeit?`,
      right: t2,
      wrong: carry(
        [
          { rule: 'phys-abs-abschnitt-vergessen', value: T0 - t1 },
          { rule: 'phys-abs-reststrecke', value: d / v },
        ],
        via(vb.shown, (w) => T0 - w / a1 - w / a3),
      ),
      show,
      hint: T`Von $T$ gehen die Zeiten für Anfahren $\frac{v}{a_1}$ und Bremsen $\frac{v}{|a_3|}$ ab.`,
      detailed: T`$t_2 = T - \frac{v}{a_1} - \frac{v}{|a_3|} = ${giv(T0, 's')} - ${qtyLatex(t1, 's')} - ${qtyLatex(t3, 's')} = ${qtyLatex(t2, 's')}$.`,
      card,
      unit: 's',
      positive: true,
    })
    if (!db) return null
    steps.push(db.step)
  }
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus !== undefined && LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  const pieces = chainPieces({ t: 0, x: 0 }, [
    { duration: t1, v: 0, a: a1 },
    { duration: t2, v },
    { duration: t3, v, a: -a3 },
  ])
  const xEnd = sq(v) / (2 * a1) + v * t2 + sq(v) / (2 * a3)
  return {
    task: {
      ref,
      instruction: 'Höchstgeschwindigkeit aus der Fahrzeit',
      note,
      steps,
      cards: [card],
      answerLabel: label,
      resultLatex: show(result),
      resultMotion: sectionFigure({
        body: m.body,
        the: m.the,
        pieces,
        marks: [
          { at: 0, label: 'Start' },
          { at: xEnd, label: `${valueText(xEnd)} m` },
        ],
        words: `${m.the} fährt an, fährt gleichförmig mit ${valueText(v)} m/s und bremst: ${valueText(xEnd)} m in ${valueText(T0)} s.`,
        caption: phaseCaption(['an', 'gleich', 'brems']) + T` Die zweite Lösung der Gleichung gehört zu keinem solchen Trapez: Anfahren und Bremsen allein dauerten schon länger als $T$.`,
        vertical: m.vertical === true,
      }),
    },
    form: `abschnitte:3:hoechst:${ask}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Rechenart „abschnitte“

// Fehler je Stufe (gezieltes Üben): Aufgaben, in denen der Fehler im Fokus nicht unter den Antworten steht, werden verworfen
export const LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: [
    'phys-abs-ort-statt-v',
    'phys-abs-mittel-statt-ende',
    'phys-bew-mal-statt-geteilt',
    'phys-bew-halb-vergessen',
    'phys-bew-quadrat-vergessen',
    'phys-abs-a-weiter',
    'phys-abs-zeit-ab-start',
    'phys-abs-abschnitt-vergessen',
    'phys-abs-ganz-gleichfoermig',
    'phys-abs-ganz-beschleunigt',
    'phys-bew-kehrwert',
    'phys-bew-formel-gleichfoermig',
    'phys-abs-startwert',
  ],
  2: [
    'phys-abs-diagramm-ort',
    'phys-abs-diagramm-a',
    'phys-abs-diagramm-bremsen',
    'phys-bew-halb-vergessen',
    'phys-bew-quadrat-vergessen',
    'phys-bew-nicht-umgerechnet',
    'phys-bew-formel-gleichfoermig',
    'phys-bew-kmh-mal',
    'phys-abs-reststrecke',
    'phys-abs-abschnitt-vergessen',
    'phys-abs-zeit-ab-start',
    'phys-abs-ganz-gleichfoermig',
    'phys-bew-mittel-der-geschwindigkeiten',
    'phys-bew-einheit-ergebnis',
  ],
  3: [
    'phys-abs-bremsen-negativ',
    'phys-abs-mittel-statt-ende',
    'phys-abs-sinken-g',
    'phys-fall-plus-g',
    'phys-bew-vorzeichen',
    'phys-abs-ort-statt-v',
    'phys-bew-mal-statt-geteilt',
    'phys-abs-strecke-statt-ort',
    'phys-bew-halb-vergessen',
    'phys-bew-quadrat-vergessen',
    'phys-bew-formel-gleichfoermig',
    'phys-abs-abschnitt-vergessen',
    'phys-abs-startwert',
    'phys-abs-ganz-beschleunigt',
    'phys-abs-endwert-null',
    'phys-bew-differenz-quadrat',
    'phys-abs-zeit-ab-start',
    'phys-abs-brennschluss-a-null',
    'phys-abs-diagramm-v',
    'phys-abs-gipfel-brennschluss',
    'phys-abs-symmetrie',
    'phys-bew-wurzel-vergessen',
    'phys-abs-ganz-gleichfoermig',
    'phys-bew-umstellen-vorzeichen',
    'phys-quad-nenner',
    'phys-quad-minus-b',
    'phys-abs-zu-schnell',
    'phys-abs-reststrecke',
  ],
  4: [],
  5: [],
}

// Versuche: ohne Fokus eine feste Situation, dann neue Zahlen; mit Fokus auch andere Situationen und Fragen
function attempt(focus: string | undefined, sub: string | undefined, build: (sub: string | undefined) => PhysCalc | null, fix: () => string): PhysCalc | null {
  if (sub) return retry(() => build(sub))
  if (!focus) {
    const fixed = fix()
    return retry(() => build(fixed))
  }
  for (let i = 0; i < 400; i++) {
    const calc = build(undefined)
    if (calc) return calc
  }
  return null
}

const pickOf = <X extends { readonly id: string }>(rng: Rng, list: readonly X[], id: string | undefined) => list.find((x) => x.id === id) ?? rng.pick(list)
const oneOf = <X extends string>(rng: Rng, list: readonly X[], value: string | undefined): X => (list as readonly string[]).includes(value ?? '') ? (value as X) : rng.pick(list)

function abschnitteTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const own = focus !== undefined && LEVEL_RULES[level].includes(focus) ? focus : undefined
  if (level === 1) {
    // Untertyp: Variante:Frage:Situation
    const build = (x: string | undefined) => {
      const [variantSub, askSub, moverSub] = (x ?? '').split(':')
      const m = pickOf(rng, MOVERS, moverSub)
      const variant = oneOf(rng, variantsOf(m), variantSub)
      return basicTask(rng, ref, focus, m, variant, oneOf(rng, VARIANT_ASKS[variant], askSub))
    }
    return attempt(own, sub, build, () => {
      const m = rng.pick(MOVERS)
      const variant = rng.pick(variantsOf(m))
      return `${variant}:${rng.pick(VARIANT_ASKS[variant])}:${m.id}`
    })
  }
  if (level === 2) {
    const build = (x: string | undefined) => {
      const [askSub, moverSub] = (x ?? '').split(':')
      return deepTask(rng, ref, focus, pickOf(rng, DEEP_MOVERS, moverSub), oneOf(rng, DEEP_ASKS, askSub))
    }
    return attempt(own, sub, build, () => `${rng.pick(DEEP_ASKS)}:${rng.pick(DEEP_MOVERS).id}`)
  }
  // Klausurniveau: Untertyp Art:Frage:Situation
  const build = (x: string | undefined) => {
    const [kindSub, askSub, idSub] = (x ?? '').split(':')
    const kind = oneOf(rng, ['fallschirm', 'rakete', 'hoechst'] as const, kindSub)
    if (kind === 'fallschirm') return jumpTask(rng, ref, focus, pickOf(rng, JUMPERS, idSub), oneOf(rng, JUMP_ASKS, askSub))
    if (kind === 'rakete') {
      const r = pickOf(rng, ROCKETS, idSub)
      return rocketTask(rng, ref, focus, r, oneOf(rng, rocketAsks(r), askSub))
    }
    return topTask(rng, ref, focus, pickOf(rng, TOP_MOVERS, idSub), oneOf(rng, ['v', 'dauer'] as const, askSub))
  }
  return attempt(own, sub, build, () => {
    const kind = rng.pick(['fallschirm', 'fallschirm', 'rakete', 'rakete', 'hoechst'] as const)
    if (kind === 'fallschirm') return `fallschirm:${rng.pick(JUMP_ASKS)}:${rng.pick(JUMPERS).id}`
    if (kind === 'rakete') {
      const r = rng.pick(ROCKETS)
      return `rakete:${rng.pick(rocketAsks(r))}:${r.id}`
    }
    return `hoechst:${rng.pick(['v', 'dauer'] as const)}:${rng.pick(TOP_MOVERS).id}`
  })
}

export const ABSCHNITTE_LEVEL_RULES = LEVEL_RULES

export const ABSCHNITTE_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'abschnitte',
    part: PART,
    weights: { 1: 0.65, 2: 0.6, 3: 0.65 },
    errors: [...new Set([...LEVEL_RULES[1], ...LEVEL_RULES[2], ...LEVEL_RULES[3]])],
    free: true,
    generate: (level, rng, ref, focus) => abschnitteTask(level, rng, ref, focus),
    example: (level, rng, sub) => abschnitteTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
