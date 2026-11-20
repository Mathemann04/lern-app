import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { VectorDrawing } from '../../linalg/figures.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { G, angleGap, norm360 } from '../forces.ts'
import { type SumForce, componentDrawing, knotDrawing, pairDrawing, polygonDrawing, sagDrawing, towDrawing } from '../forceSum.ts'
import { givenLatex, qtyLatex, valueLatex } from '../motion.ts'
import { type Wrong, cap, numericOf, retry, textChoices, valueChoices } from './gleichfoermig.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3b-1), Baustein „Kräfte addieren und zerlegen“ (Id „zerlegen“): Kräfteparallelogramm, Kraft
// in Komponenten, Kräfte komponentenweise addieren mit Richtung und Quadrant, Gleichgewicht, Last an zwei Seilen und eine Kraft
// in zwei Richtungen zerlegen (docs/PHYSIK.md, „Kräfte“: Kräfteparallelogramm, Aufhängung an zwei Seilen). Zwei Rechenarten,
// beide auch frei (Ergebnis ist immer ein Betrag, die Richtung fragen nur die Schritte davor):
// - „resultierende“: Grundlagen zwei Kräfte im rechten Winkel (resultierende Kraft oder eine Teilkraft mit Pythagoras) und eine
//   schräge Kraft in Komponenten. Vertiefung: zwei Kräfte mit dem Winkel φ zwischen sich (Kosinussatz der Formelsammlung) und
//   zwei Kräfte mit Winkeln gegen die x-Achse komponentenweise. Klausurniveau: drei Kräfte mit Richtung samt Quadrant und die
//   Kraft, die zwei Kräfte im Gleichgewicht hält.
// - „seilkraefte“: Grundlagen Last in der Mitte eines Seils (Seilkraft oder Gewichtskraft, Winkel gegen die Waagerechte oder
//   die Senkrechte). Vertiefung: Seil mit Durchhang (Masse, Winkel aus den Maßen, Seilkraft) und größte Last bei begrenzter
//   Seilkraft. Klausurniveau: Last an zwei verschieden geneigten Seilen und zwei Schlepper zu beiden Seiten der Fahrtrichtung,
//   je mit Ansatz in zwei Richtungen, allgemeiner Lösung und Zahl.
// Bilder (phys/forceSum.ts): vor dem Ergebnis nur Gegebenes, beim Ergebnis Kräfteparallelogramm bzw. Krafteck zum Abspielen und,
// wo es passt, „Typischen Fehler zeigen“.

const T = String.raw
export const ZERLEGEN_PART = 'zerlegen'
export const ZERLEGEN_CARDS = {
  komponenten: 'phys-kraft-komponenten',
  parallelogramm: 'phys-kraefteparallelogramm',
  krafteck: 'phys-krafteck',
  seile: 'phys-last-zwei-seile',
} as const

// ---------------------------------------------------------------- Zahlen und Winkel

const RAD = Math.PI / 180
const sinD = (d: number) => Math.sin(d * RAD)
const cosD = (d: number) => Math.cos(d * RAD)
const tanD = (d: number) => Math.tan(d * RAD)
const atanD = (x: number) => Math.atan(x) / RAD
const asinD = (x: number) => Math.asin(x) / RAD
const acosD = (x: number) => Math.acos(x) / RAD
const dirOf = (x: number, y: number) => norm360(Math.atan2(y, x) / RAD)
// auf drei gültige Ziffern gerundet (eine Angabe, mit der weitergerechnet wird)
const three = (x: number) => Number(x.toPrecision(3))
const two = (x: number) => Number(x.toPrecision(2))
// berechneter Winkel mit drei gültigen Ziffern, gegebener ganz
export const angleLatex = (x: number) => T`${valueLatex(x)}^\circ`
const angleGiven = (sym: string, d: number) => T`$${sym} = ${d}^\circ$`
const forceGiven = (sym: string, x: number, unit: string) => T`$${sym} = ${givenLatex(x, unit)}$`

const UNIT_FACTOR: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, g: 0.001, t: 1000, m: 1, cm: 0.01 }
const OPTIONS: Readonly<Record<string, readonly string[]>> = {
  N: ['N', 'kN', 'kg', 'm/s^2'],
  kN: ['kN', 'N', 'kg', 'm/s^2'],
  kg: ['kg', 't', 'g', 'N'],
  t: ['t', 'kg', 'N'],
}
type TrigName = 'sin' | 'cos'
const TRIG: Readonly<Record<TrigName, (d: number) => number>> = { sin: sinD, cos: cosD }
const other = (f: TrigName): TrigName => (f === 'sin' ? 'cos' : 'sin')
// Winkelfunktion als LaTeX
const fn = (f: TrigName | 'tan') => `\\${f}`
// Wert mit dem Taschenrechner im Bogenmaß (die Gradzahl als Radiant genommen)
const RAD_TRIG: Readonly<Record<TrigName, (d: number) => number>> = { sin: Math.sin, cos: Math.cos }

// ---------------------------------------------------------------- Antworten

const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((c) => c.errorRuleId === rule))

type Formula = { readonly rule?: string; readonly tex: string; readonly value?: number }
// Antworten aus Formeln. Eine falsche Formel, die mit den Zahlen der Aufgabe (fast) dasselbe ergibt, wäre hier gleichwertig:
// Dann wird die Aufgabe neu gezogen (null).
function formulaChoices(rng: Rng, right: Formula, alts: readonly Formula[], focus: string | undefined): Choice[] | null {
  if (right.value !== undefined && alts.some((a) => a.value !== undefined && Math.abs(a.value - right.value!) < 0.06 * Math.abs(right.value!))) return null
  return textChoices(rng, `$${right.tex}$`, alts.map((a) => ({ rule: a.rule!, content: `$${a.tex}$` })), focus)
}

type NumberSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly sym: string
  // Wert in SI (Winkel in Grad)
  readonly si: number
  // Einheit der Anzeige; '°' für Winkel
  readonly unit: string
  readonly wrongs: readonly Wrong[]
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly focus: string | undefined
  readonly drawing?: VectorDrawing
  // Werte mit Vorzeichen (Komponenten, Winkel); sonst nur positive falsche Werte
  readonly signed?: boolean
  // Maßstab für „weit genug weg“ (sonst der Betrag der Lösung): Komponenten am Betrag der Kräfte
  readonly scale?: number
}

const showOf = (o: Pick<NumberSpec, 'sym' | 'unit'>) => (y: number) => (o.unit === '°' ? T`${o.sym} = ${angleLatex(y)}` : T`${o.sym} = ${qtyLatex(y, o.unit)}`)
const factorOf = (unit: string) => (unit === '°' ? 1 : UNIT_FACTOR[unit])

// Schritt mit einer Zahl als Antwort. kept: falsche Werte (in SI), die als Antwort dastehen; nur sie werden später weitergerechnet.
// free: letzter Schritt, auch frei. Winkel: Eine falsche Richtung, die dieselbe ist wie die richtige (−30° und 330°), fällt weg.
function numberStep(rng: Rng, o: NumberSpec, free: boolean): { step: GuidedStep; kept: Wrong[] } {
  const k = factorOf(o.unit)
  const show = showOf(o)
  const wrongs = o.unit === '°' ? o.wrongs.filter((w, i) => angleGap(w.value, o.si) > 0.5 && o.wrongs.slice(0, i).every((v) => angleGap(v.value, w.value) > 0.5)) : o.wrongs
  const { choices, kept } = valueChoices(
    rng,
    o.si / k,
    wrongs.map((w) => ({ ...w, value: w.value / k })),
    show,
    o.focus,
    { ...(o.signed ? {} : { positive: true as const }), ...(o.scale ? { scale: o.scale / k } : {}) },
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
      ...(o.drawing ? { drawing: o.drawing } : {}),
      ...(free ? { numeric: numericOf(o.si / k, kept, o.unit, OPTIONS[o.unit] ?? null) } : {}),
    },
    kept: shown.map((w) => ({ ...w, value: w.value * k })),
  }
}
const resultStep = (rng: Rng, o: NumberSpec): GuidedStep => numberStep(rng, o, true).step
const valueStep = (rng: Rng, o: NumberSpec) => numberStep(rng, o, false)

type FormulaSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly right: Formula
  readonly alts: readonly Formula[]
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly drawing?: VectorDrawing
}
function formulaStep(rng: Rng, o: FormulaSpec, focus: string | undefined): GuidedStep | null {
  const choices = formulaChoices(rng, o.right, o.alts, focus)
  if (!choices) return null
  return {
    id: o.id,
    title: o.title,
    question: o.question,
    choices,
    hint: o.hint,
    explanation: { detailed: o.detailed, short: `$${o.right.tex}$` },
    established: o.right.tex,
    cards: [...o.cards],
    ...(o.drawing ? { drawing: o.drawing } : {}),
  }
}

// ================================================================ Rechenart „resultierende“

// ---------------------------------------------------------------- Stufe 1: zwei Kräfte im rechten Winkel

type Square = {
  readonly id: string
  readonly unit: 'N' | 'kN'
  readonly f1: readonly number[]
  readonly f2: readonly number[]
  // Text mit {F1} {F2} (resultierende Kraft gesucht) bzw. {F1} {R} (zweite Kraft gesucht), beide enden mit der Frage
  readonly res: string
  readonly teil: string
  // Richtungen im Bild (Grad gegen die Waagerechte)
  readonly dirs: readonly [number, number]
  readonly body: string
}

export const SQUARES: readonly Square[] = [
  {
    id: 'schlepper',
    unit: 'kN',
    f1: [30, 36, 40, 45, 50, 60],
    f2: [15, 18, 20, 24, 25, 28],
    res: 'Zwei Schlepper ziehen einen Frachter aus dem Hafenbecken, der erste mit {F1} nach Osten, der zweite mit {F2} nach Norden. Wie groß ist die resultierende Kraft auf den Frachter?',
    teil: 'Zwei Schlepper ziehen einen Frachter aus dem Hafenbecken, der erste mit {F1} nach Osten, der zweite nach Norden. Zusammen ziehen sie mit {R}. Mit welcher Kraft zieht der zweite Schlepper?',
    dirs: [0, 90],
    body: 'den Frachter',
  },
  {
    id: 'schlitten',
    unit: 'N',
    f1: [40, 45, 50, 60, 64],
    f2: [24, 25, 30, 35],
    res: 'Zwei Kinder ziehen einen Schlitten über eine ebene Schneefläche; ihre Schnüre bilden einen rechten Winkel. Das eine zieht mit {F1}, das andere mit {F2}. Wie groß ist die resultierende Kraft auf den Schlitten?',
    teil: 'Zwei Kinder ziehen einen Schlitten über eine ebene Schneefläche; ihre Schnüre bilden einen rechten Winkel. Das eine zieht mit {F1}, zusammen ziehen sie mit {R}. Mit welcher Kraft zieht das andere Kind?',
    dirs: [20, 110],
    body: 'den Schlitten',
  },
  {
    id: 'boot',
    unit: 'N',
    f1: [800, 900, 1200, 1500, 1600],
    f2: [300, 400, 450, 500, 600],
    res: 'Der Motor eines Motorboots schiebt es mit {F1} geradeaus, der Seitenwind drückt mit {F2} quer dazu. Wie groß ist die resultierende Kraft auf das Boot?',
    teil: 'Der Motor eines Motorboots schiebt es mit {F1} geradeaus, der Seitenwind drückt quer dazu. Zusammen ergeben beide {R}. Mit welcher Kraft drückt der Wind?',
    dirs: [90, 0],
    body: 'das Boot',
  },
  {
    id: 'pfosten',
    unit: 'N',
    f1: [400, 450, 500, 600, 640],
    f2: [200, 240, 250, 300, 350],
    res: 'An einem Eckpfosten eines Weidezauns ziehen zwei Drähte waagerecht im rechten Winkel zueinander, der eine mit {F1}, der andere mit {F2}. Wie groß ist die resultierende Kraft auf den Pfosten?',
    teil: 'An einem Eckpfosten eines Weidezauns ziehen zwei Drähte waagerecht im rechten Winkel zueinander, der eine mit {F1}; zusammen ziehen sie mit {R}. Mit welcher Kraft zieht der andere Draht?',
    dirs: [180, 270],
    body: 'den Pfosten',
  },
  {
    id: 'haken',
    unit: 'N',
    f1: [60, 80, 90, 120, 150],
    f2: [40, 45, 50, 60],
    res: 'An einem Haken unter der Decke hängt eine Lampe und zieht mit {F1} senkrecht nach unten; ein Kabel zieht am selben Haken mit {F2} waagerecht zur Seite. Wie groß ist die resultierende Kraft auf den Haken?',
    teil: 'An einem Haken unter der Decke hängt eine Lampe und zieht mit {F1} senkrecht nach unten; ein Kabel zieht am selben Haken waagerecht zur Seite. Zusammen ziehen beide mit {R}. Mit welcher Kraft zieht das Kabel?',
    dirs: [270, 0],
    body: 'den Haken',
  },
  {
    id: 'kahn',
    unit: 'kN',
    f1: [8, 10, 12, 15, 16],
    f2: [4, 5, 6, 7.5],
    res: 'Ein Lastkahn liegt im Fluss: Die Strömung drückt ihn mit {F1} flussabwärts, eine Seilwinde am Ufer zieht ihn mit {F2} quer zum Fluss. Wie groß ist die resultierende Kraft auf den Kahn?',
    teil: 'Ein Lastkahn liegt im Fluss: Die Strömung drückt ihn mit {F1} flussabwärts, eine Seilwinde am Ufer zieht ihn quer zum Fluss. Die resultierende Kraft beträgt {R}. Mit welcher Kraft zieht die Winde?',
    dirs: [0, 90],
    body: 'den Kahn',
  },
  {
    id: 'kiste',
    unit: 'N',
    f1: [240, 280, 300, 360, 400],
    f2: [150, 180, 200, 210],
    res: 'Zwei Arbeiter schieben eine schwere Kiste über den Hallenboden, der eine mit {F1} von hinten, der andere mit {F2} von der Seite. Wie groß ist die resultierende Kraft der beiden auf die Kiste?',
    teil: 'Zwei Arbeiter schieben eine schwere Kiste über den Hallenboden, der eine mit {F1} von hinten, der andere von der Seite; zusammen schieben sie mit {R}. Mit welcher Kraft schiebt der zweite Arbeiter?',
    dirs: [0, 90],
    body: 'die Kiste',
  },
  {
    id: 'ballon',
    unit: 'N',
    f1: [24, 30, 36, 40, 45],
    f2: [10, 12, 15, 18],
    res: 'Auf einen Wetterballon wirken die Auftriebskraft abzüglich seiner Gewichtskraft, {F1} senkrecht nach oben, und der Wind mit {F2} waagerecht. Wie groß ist die resultierende Kraft auf den Ballon?',
    teil: 'Auf einen Wetterballon wirken die Auftriebskraft abzüglich seiner Gewichtskraft, {F1} senkrecht nach oben, und der Wind waagerecht. Die resultierende Kraft beträgt {R}. Mit welcher Kraft drückt der Wind?',
    dirs: [90, 0],
    body: 'den Ballon',
  },
  {
    id: 'kranhaken',
    unit: 'kN',
    f1: [12, 15, 18, 20],
    f2: [5, 6, 8],
    res: 'Am Haken eines Krans zieht die Last mit {F1} senkrecht nach unten; ein Führungsseil zieht den Haken mit {F2} waagerecht zur Seite. Wie groß ist die resultierende Kraft auf den Haken?',
    teil: 'Am Haken eines Krans zieht die Last mit {F1} senkrecht nach unten; ein Führungsseil zieht den Haken waagerecht zur Seite. Zusammen ziehen beide mit {R}. Mit welcher Kraft zieht das Führungsseil?',
    dirs: [270, 180],
    body: 'den Haken',
  },
  {
    id: 'flugzeug',
    unit: 'kN',
    f1: [80, 90, 100],
    f2: [25, 30, 36, 40],
    res: 'Die Triebwerke eines Flugzeugs auf der Startbahn schieben es mit {F1} geradeaus, ein Seitenwind drückt mit {F2} quer dazu. Wie groß ist die resultierende Kraft aus Schub und Wind?',
    teil: 'Die Triebwerke eines Flugzeugs auf der Startbahn schieben es mit {F1} geradeaus, ein Seitenwind drückt quer dazu. Schub und Wind ergeben zusammen {R}. Mit welcher Kraft drückt der Wind?',
    dirs: [0, 270],
    body: 'das Flugzeug',
  },
]

const HINT_SQUARE = T`Stehen zwei Kräfte senkrecht aufeinander, ist das Kräfteparallelogramm ein Rechteck; die resultierende Kraft ist seine Diagonale: $F_\mathrm{res} = \sqrt{F_1^2 + F_2^2}$ (Pythagoras).`

function senkrechtTask(rng: Rng, ref: TaskRef, focus: string | undefined, ask: 'res' | 'teil'): PhysCalc | null {
  const s = rng.pick(SQUARES)
  const F1 = rng.pick(s.f1)
  const F2raw = rng.pick(s.f2)
  const u = s.unit
  const k = UNIT_FACTOR[u]
  const f1: SumForce = { name: 'F_1', size: F1, angle: s.dirs[0], color: 'a' }
  const card = [ZERLEGEN_CARDS.parallelogramm]
  const steps: GuidedStep[] = []
  let note: string
  let result: { sym: string; value: number }
  if (ask === 'res') {
    const R = Math.hypot(F1, F2raw)
    note = s.res.replace('{F1}', forceGiven('F_1', F1, u)).replace('{F2}', forceGiven('F_2', F2raw, u))
    const drawing = pairDrawing({ f1, f2: { name: 'F_2', size: F2raw, angle: s.dirs[1], color: 'b' }, between: '', result: { name: T`F_\mathrm{res}`, given: false } }, 'given')
    const formel = formulaStep(
      rng,
      {
        id: 'formel',
        title: 'Formel wählen',
        question: 'Die beiden Kräfte stehen senkrecht aufeinander. Welche Formel liefert den Betrag der resultierenden Kraft?',
        right: { tex: T`F_\mathrm{res} = \sqrt{F_1^2 + F_2^2}`, value: R },
        alts: [
          { rule: 'phys-zl-betraege-addiert', tex: T`F_\mathrm{res} = F_1 + F_2`, value: F1 + F2raw },
          { rule: 'phys-zl-wurzel-vergessen', tex: T`F_\mathrm{res} = F_1^2 + F_2^2` },
          { rule: 'phys-zl-pythagoras-vorzeichen', tex: T`F_\mathrm{res} = \sqrt{F_1^2 - F_2^2}`, value: Math.sqrt(F1 * F1 - F2raw * F2raw) },
        ],
        hint: HINT_SQUARE,
        detailed: T`Kräfte addiert man als Pfeile: Die resultierende Kraft ist die Diagonale des Parallelogramms aus beiden, hier eines Rechtecks. Nach Pythagoras ist $F_\mathrm{res} = \sqrt{F_1^2 + F_2^2}$; einfach addieren darf man die Beträge nur, wenn beide Kräfte in dieselbe Richtung zeigen.`,
        cards: card,
        drawing,
      },
      focus,
    )
    if (!formel) return null
    steps.push(formel)
    steps.push(
      resultStep(rng, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: 'Setze ein: Wie groß ist die resultierende Kraft?',
        sym: T`F_\mathrm{res}`,
        si: R * k,
        unit: u,
        wrongs: [
          { rule: 'phys-zl-betraege-addiert', value: (F1 + F2raw) * k },
          { rule: 'phys-zl-pythagoras-vorzeichen', value: Math.sqrt(F1 * F1 - F2raw * F2raw) * k },
          { rule: 'phys-zl-betraege-addiert', value: (F1 - F2raw) * k },
        ],
        hint: T`$F_\mathrm{res} = \sqrt{F_1^2 + F_2^2}$: erst beide Beträge quadrieren und addieren, dann die Wurzel ziehen.`,
        detailed: T`$F_\mathrm{res} = \sqrt{(${givenLatex(F1, u)})^2 + (${givenLatex(F2raw, u)})^2} = ${qtyLatex(R, u)}$. Das ist weniger als $F_1 + F_2$: Die beiden Kräfte ziehen nicht in dieselbe Richtung.`,
        cards: card,
        focus,
      }),
    )
    result = { sym: T`F_\mathrm{res}`, value: R }
  } else {
    const R = three(Math.hypot(F1, F2raw))
    const F2 = Math.sqrt(R * R - F1 * F1)
    note = s.teil.replace('{F1}', forceGiven('F_1', F1, u)).replace('{R}', forceGiven(T`F_\mathrm{res}`, R, u))
    const f2: SumForce = { name: 'F_2', size: F2, angle: s.dirs[1], color: 'b' }
    const drawing = pairDrawing({ f1, f2, between: '', result: { name: T`F_\mathrm{res}`, given: true }, unknown: 'f2' }, 'given')
    const formel = formulaStep(
      rng,
      {
        id: 'formel',
        title: 'Formel wählen',
        question: T`Die beiden Kräfte stehen senkrecht aufeinander, $F_\mathrm{res}$ ist die Diagonale. Welche Formel liefert $F_2$?`,
        right: { tex: T`F_2 = \sqrt{F_\mathrm{res}^2 - F_1^2}`, value: F2 },
        alts: [
          { rule: 'phys-zl-betraege-addiert', tex: T`F_2 = F_\mathrm{res} - F_1`, value: R - F1 },
          { rule: 'phys-zl-pythagoras-vorzeichen', tex: T`F_2 = \sqrt{F_\mathrm{res}^2 + F_1^2}`, value: Math.hypot(R, F1) },
          { rule: 'phys-zl-wurzel-vergessen', tex: T`F_2 = F_\mathrm{res}^2 - F_1^2` },
        ],
        hint: T`${HINT_SQUARE} Hier ist die Diagonale gegeben: Stelle nach $F_2$ um.`,
        detailed: T`Im Rechteck gilt $F_\mathrm{res}^2 = F_1^2 + F_2^2$, also $F_2^2 = F_\mathrm{res}^2 - F_1^2$ und $F_2 = \sqrt{F_\mathrm{res}^2 - F_1^2}$. Die Diagonale ist die längste Seite, darum Minus.`,
        cards: card,
        drawing,
      },
      focus,
    )
    if (!formel) return null
    steps.push(formel)
    steps.push(
      resultStep(rng, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: T`Setze ein: Wie groß ist $F_2$?`,
        sym: 'F_2',
        si: F2 * k,
        unit: u,
        wrongs: [
          { rule: 'phys-zl-betraege-addiert', value: (R - F1) * k },
          { rule: 'phys-zl-pythagoras-vorzeichen', value: Math.hypot(R, F1) * k },
        ],
        hint: T`$F_2 = \sqrt{F_\mathrm{res}^2 - F_1^2}$.`,
        detailed: T`$F_2 = \sqrt{(${givenLatex(R, u)})^2 - (${givenLatex(F1, u)})^2} = ${qtyLatex(F2, u)}$.`,
        cards: card,
        focus,
      }),
    )
    result = { sym: 'F_2', value: F2 }
  }
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && SENKRECHT_RULES.includes(focus) && !has(steps, focus)) return null
  const Rvalue = ask === 'res' ? result.value : Math.hypot(F1, result.value)
  const F2value = ask === 'res' ? F2raw : result.value
  return {
    task: {
      ref,
      instruction: 'Kräfte addieren',
      note,
      steps,
      cards: card,
      answerLabel: result.sym,
      resultLatex: T`${result.sym} = ${qtyLatex(result.value, u)}`,
      resultDrawing: pairDrawing(
        {
          f1,
          f2: { name: 'F_2', size: F2value, angle: s.dirs[1], color: 'b' },
          between: '',
          result: { name: T`F_\mathrm{res}`, given: ask === 'teil' },
          mistake: { kind: 'sum', caption: T`Typischer Fehler (rot): $F_1 + F_2 = ${qtyLatex(F1 + F2value, u)}$ wäre die resultierende Kraft nur, wenn beide Kräfte in dieselbe Richtung zeigten. Im rechten Winkel ist die Diagonale kürzer: $${qtyLatex(Rvalue, u)}$.` },
        },
        'done',
      ),
      resultNote: `Die resultierende Kraft auf ${s.body} ist die Diagonale des Kräfteparallelogramms, hier eines Rechtecks.`,
    },
    form: `zl:1:senkrecht:${ask}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Stufe 1: eine Kraft in Komponenten

type Slant = {
  readonly id: string
  readonly unit: 'N' | 'kN'
  readonly values: readonly number[]
  // Neigung gegen die Waagerechte (Grad)
  readonly angles: readonly number[]
  readonly refs: readonly ('h' | 'v')[]
  // Kraft schräg nach unten (schieben) statt nach oben (ziehen)
  readonly down: boolean
  // Text mit {F} und {ANG} („um $\alpha = 30^\circ$ gegen die Waagerechte“)
  readonly text: string
  readonly askX: string
  readonly askY: string
  // eigene Angabe des Winkels (Treideln: Winkel mit dem Kanal)
  readonly angleText?: (tex: string) => string
}

export const SLANTS: readonly Slant[] = [
  {
    id: 'schlitten',
    unit: 'N',
    values: [40, 50, 60, 75, 80, 90],
    angles: [20, 25, 30, 35],
    refs: ['h', 'v'],
    down: false,
    text: 'Ein Kind zieht einen Schlitten mit {F} an einer Schnur, die {ANG} geneigt ist (schräg nach oben).',
    askX: 'Wie groß ist der waagerechte Anteil der Zugkraft, der den Schlitten vorwärts zieht?',
    askY: 'Wie groß ist der senkrechte Anteil der Zugkraft, der den Schlitten anhebt?',
  },
  {
    id: 'koffer',
    unit: 'N',
    values: [30, 36, 40, 45, 50],
    angles: [35, 40, 50, 55, 60],
    refs: ['h', 'v'],
    down: false,
    text: 'Ein Reisender zieht seinen Rollkoffer mit {F} am Griff, der {ANG} geneigt ist.',
    askX: 'Wie groß ist der waagerechte Anteil der Zugkraft?',
    askY: 'Wie groß ist der senkrechte Anteil der Zugkraft, der den Koffer anhebt?',
  },
  {
    id: 'rasenmaeher',
    unit: 'N',
    values: [80, 90, 100, 120, 150],
    angles: [30, 35, 40, 55],
    refs: ['h', 'v'],
    down: true,
    text: 'Eine Gärtnerin schiebt einen Rasenmäher mit {F} längs der Schubstange, die {ANG} geneigt ist (schräg nach unten).',
    askX: 'Mit welcher Kraft schiebt sie den Mäher waagerecht vorwärts?',
    askY: 'Mit welcher Kraft drückt sie den Mäher senkrecht auf den Rasen?',
  },
  {
    id: 'kinderwagen',
    unit: 'N',
    values: [40, 50, 60, 70],
    angles: [25, 30, 35, 40],
    refs: ['h', 'v'],
    down: true,
    text: 'Ein Vater schiebt einen Kinderwagen mit {F} am Griff; die Kraft wirkt längs der Stange, die {ANG} geneigt ist (schräg nach unten).',
    askX: 'Wie groß ist der waagerechte Anteil der Schubkraft?',
    askY: 'Mit welcher Kraft drückt er den Wagen senkrecht nach unten?',
  },
  {
    id: 'treideln',
    unit: 'N',
    values: [600, 800, 900, 1000, 1200],
    angles: [15, 20, 25, 30],
    refs: ['h'],
    down: false,
    text: 'Ein Pferd zieht am Ufer ein Boot den Kanal entlang; das Treidelseil ist mit {F} gespannt und {ANG}.',
    askX: 'Mit welcher Kraft zieht das Seil das Boot längs des Kanals ($x$-Richtung)?',
    askY: 'Mit welcher Kraft zieht das Seil das Boot quer zum Kanal zum Ufer hin ($y$-Richtung)?',
    angleText: (tex) => `bildet mit dem Kanal den Winkel ${tex}`,
  },
  {
    id: 'bollerwagen',
    unit: 'N',
    values: [60, 70, 80, 90, 100],
    angles: [30, 35, 40, 50],
    refs: ['h', 'v'],
    down: false,
    text: 'Ein Kind zieht einen Bollerwagen mit {F} an der Deichsel, die {ANG} geneigt ist (schräg nach oben).',
    askX: 'Wie groß ist der waagerechte Anteil der Zugkraft?',
    askY: 'Wie groß ist der senkrechte Anteil der Zugkraft?',
  },
  {
    id: 'abschleppen',
    unit: 'kN',
    values: [1.2, 1.5, 1.8, 2, 2.4],
    angles: [10, 12, 15, 18, 20],
    refs: ['h'],
    down: false,
    text: 'Ein Abschleppwagen zieht ein Auto mit {F} an einem Seil, das {ANG} geneigt ist (schräg nach oben).',
    askX: 'Wie groß ist der waagerechte Anteil der Seilkraft, der das Auto zieht?',
    askY: 'Wie groß ist der senkrechte Anteil der Seilkraft?',
  },
  {
    id: 'schrubber',
    unit: 'N',
    values: [20, 25, 30, 35, 40],
    angles: [35, 40, 50, 55, 60],
    refs: ['h', 'v'],
    down: true,
    text: 'Jemand schiebt einen Schrubber mit {F} längs des Stiels über den Boden; der Stiel ist {ANG} geneigt (schräg nach unten).',
    askX: 'Wie groß ist der waagerechte Anteil der Kraft, der den Schrubber vorwärts schiebt?',
    askY: 'Mit welcher Kraft drückt der Schrubber senkrecht auf den Boden?',
  },
  {
    id: 'skistock',
    unit: 'N',
    values: [60, 80, 90, 100, 120],
    angles: [50, 55, 60, 65],
    refs: ['h', 'v'],
    down: true,
    text: 'Eine Skilangläuferin drückt mit {F} längs ihres Stocks in den Schnee; der Stock ist {ANG} geneigt (schräg nach unten).',
    askX: 'Wie groß ist der waagerechte Anteil der Kraft, mit dem sie sich nach vorn abstößt?',
    askY: 'Mit welcher Kraft drückt der Stock senkrecht in den Schnee?',
  },
  {
    id: 'baumstamm',
    unit: 'kN',
    values: [1.5, 2, 2.4, 3, 3.6],
    angles: [15, 20, 25, 30],
    refs: ['h', 'v'],
    down: false,
    text: 'Ein Pferd zieht einen Baumstamm mit {F} an einer Kette, die {ANG} geneigt ist (schräg nach oben).',
    askX: 'Wie groß ist der waagerechte Anteil der Zugkraft, der den Stamm vorwärts zieht?',
    askY: 'Wie groß ist der senkrechte Anteil der Zugkraft, der den Stamm vorn anhebt?',
  },
]

export const KOMPONENTE_RULES = ['phys-zl-sin-cos', 'phys-zl-mal-geteilt', 'phys-zl-tangens', 'phys-zl-bogenmass']

function komponenteTask(rng: Rng, ref: TaskRef, focus: string | undefined, refKind: 'h' | 'v', c: 'x' | 'y'): PhysCalc | null {
  const s = rng.pick(SLANTS.filter((x) => x.refs.includes(refKind)))
  const F = rng.pick(s.values)
  const a = rng.pick(s.angles)
  const u = s.unit
  const k = UNIT_FACTOR[u]
  const th = refKind === 'h' ? a : 90 - a
  const sym = refKind === 'h' ? T`\alpha` : T`\beta`
  const tex = angleGiven(sym, th)
  const angText = s.angleText ? s.angleText(tex) : refKind === 'h' ? `um ${tex} gegen die Waagerechte` : `um ${tex} gegen die Senkrechte`
  // Kosinus gehört zur Komponente längs des Bezugs, Sinus zur Komponente quer dazu
  const fr: TrigName = (refKind === 'h') === (c === 'x') ? 'cos' : 'sin'
  const fo = other(fr)
  const comp = c === 'x' ? 'F_x' : 'F_y'
  const value = F * TRIG[fr](th)
  const card = [ZERLEGEN_CARDS.komponenten]
  const note = `${s.text.replace('{F}', forceGiven('F', F, u)).replace('{ANG}', angText)} ${c === 'x' ? s.askX : s.askY}`
  const drawingSpec = {
    force: { name: 'F', size: F, angle: s.down ? -a : a, color: 'a' as const },
    ref: refKind,
    angleName: sym,
    names: ['F_x', 'F_y'] as const,
    axisNames: ['x', 'y'] as const,
    ...(s.id === 'treideln' ? { words: { ref: 'gegen den Kanal (Blick von oben)', x: 'längs des Kanals', y: 'quer zum Kanal' } } : {}),
  }
  const refWord = refKind === 'h' ? (s.id === 'treideln' ? 'zum Kanal' : 'zur Waagerechten') : 'zur Senkrechten'
  const formel = formulaStep(
    rng,
    {
      id: 'formel',
      title: 'Formel wählen',
      question: T`Welche Formel liefert die Komponente $${comp}$?`,
      right: { tex: T`${comp} = F\,${fn(fr)}${sym}`, value },
      alts: [
        { rule: 'phys-zl-sin-cos', tex: T`${comp} = F\,${fn(fo)}${sym}`, value: F * TRIG[fo](th) },
        { rule: 'phys-zl-mal-geteilt', tex: T`${comp} = \frac{F}{${fn(fr)}${sym}}`, value: F / TRIG[fr](th) },
        { rule: 'phys-zl-tangens', tex: T`${comp} = F\,\tan${sym}`, value: F * tanD(th) },
      ],
      hint: T`Zeichne das rechtwinklige Dreieck aus der Kraft und ihren Komponenten: Die Kraft ist die Hypotenuse. Die Komponente am Winkel (Ankathete) bekommt den Kosinus, die gegenüber (Gegenkathete) den Sinus.`,
      detailed: T`Der Winkel $${sym}$ liegt zwischen der Kraft und der Richtung ${refWord}. Die Komponente in dieser Richtung ist die Ankathete: $F\,\cos${sym}$; die Komponente quer dazu die Gegenkathete: $F\,\sin${sym}$. Gesucht ist $${comp} = F\,${fn(fr)}${sym}$.`,
      cards: card,
      drawing: componentDrawing(drawingSpec, 'given'),
    },
    focus,
  )
  if (!formel) return null
  const steps: GuidedStep[] = [formel]
  steps.push(
    resultStep(rng, {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: T`Setze ein: Wie groß ist $${comp}$?`,
      sym: comp,
      si: value * k,
      unit: u,
      wrongs: [
        { rule: 'phys-zl-sin-cos', value: F * TRIG[fo](th) * k },
        { rule: 'phys-zl-mal-geteilt', value: (F / TRIG[fr](th)) * k },
        { rule: 'phys-zl-tangens', value: F * tanD(th) * k },
        { rule: 'phys-zl-bogenmass', value: F * RAD_TRIG[fr](th) * k },
      ],
      hint: T`$${comp} = F\,${fn(fr)}${sym}$; der Taschenrechner muss auf Grad (DEG) stehen.`,
      detailed: T`$${comp} = ${givenLatex(F, u)} \cdot ${fn(fr)} ${th}^\circ = ${qtyLatex(value, u)}$. Eine Komponente ist nie größer als die Kraft selbst.`,
      cards: card,
      focus,
    }),
  )
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && KOMPONENTE_RULES.includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Kraft zerlegen',
      note,
      steps,
      cards: card,
      answerLabel: comp,
      resultLatex: T`${comp} = ${qtyLatex(value, u)}`,
      resultDrawing: componentDrawing(drawingSpec, 'done'),
      resultNote: `Die Kraft ist die Diagonale des Rechtecks aus ihren Komponenten; jede Komponente ist kleiner als die Kraft.`,
    },
    form: `zl:1:komponente:${refKind}:${c}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Stufe 2: zwei Kräfte mit dem Winkel φ

type Pair = {
  readonly id: string
  readonly unit: 'N' | 'kN'
  readonly f1: readonly number[]
  readonly f2: readonly number[]
  // Text mit {F1} {F2} {PHI}, endet mit der Frage
  readonly text: string
  readonly body: string
}

export const PAIRS: readonly Pair[] = [
  { id: 'tanker', unit: 'kN', f1: [40, 45, 50, 60], f2: [25, 30, 35, 40], text: 'Zwei Schlepper ziehen einen Tanker an Seilen, die den Winkel {PHI} einschließen: der eine mit {F1}, der andere mit {F2}. Wie groß ist die resultierende Kraft auf den Tanker?', body: 'den Tanker' },
  { id: 'pferde', unit: 'N', f1: [1200, 1500, 1800, 2000], f2: [900, 1000, 1200, 1400], text: 'Zwei Pferde ziehen einen Baumstamm aus dem Wald; ihre Zugketten schließen den Winkel {PHI} ein. Das eine zieht mit {F1}, das andere mit {F2}. Wie groß ist die resultierende Kraft auf den Stamm?', body: 'den Stamm' },
  { id: 'traktoren', unit: 'kN', f1: [12, 15, 16, 18, 20], f2: [8, 9, 10, 12], text: 'Zwei Traktoren ziehen einen festgefahrenen Lkw aus dem Schlamm, der erste mit {F1}, der zweite mit {F2}; ihre Seile bilden den Winkel {PHI}. Wie groß ist die resultierende Kraft auf den Lkw?', body: 'den Lkw' },
  { id: 'kinder', unit: 'N', f1: [60, 70, 80, 90], f2: [40, 45, 50, 60], text: 'Zwei Kinder ziehen einen Schlitten an zwei Schnüren, die den Winkel {PHI} einschließen, mit {F1} und {F2}. Wie groß ist die resultierende Kraft auf den Schlitten?', body: 'den Schlitten' },
  { id: 'hunde', unit: 'N', f1: [200, 240, 250, 300], f2: [150, 160, 180, 200], text: 'Zwei Schlittenhunde ziehen an Leinen, die den Winkel {PHI} einschließen, mit {F1} und {F2} an einem Schlitten. Wie groß ist die resultierende Kraft der Hunde?', body: 'den Schlitten' },
  { id: 'mast', unit: 'N', f1: [600, 800, 900, 1000], f2: [400, 450, 500, 600], text: 'Am Kopf eines Masts ziehen zwei Leitungen waagerecht in verschiedene Richtungen, mit {F1} und {F2}; sie schließen den Winkel {PHI} ein. Wie groß ist die resultierende Kraft auf den Mast?', body: 'den Mast' },
  { id: 'segelboot', unit: 'N', f1: [900, 1000, 1200, 1500], f2: [500, 600, 700, 800], text: 'Auf ein Segelboot wirken die Kraft des Winds auf das Segel, {F1}, und der Schub des Hilfsmotors, {F2}; die beiden Kräfte schließen den Winkel {PHI} ein. Wie groß ist die resultierende Kraft auf das Boot?', body: 'das Boot' },
  { id: 'arbeiter', unit: 'N', f1: [300, 350, 400, 450], f2: [200, 240, 250, 300], text: 'Zwei Arbeiter ziehen eine Kiste an Seilen über den Hof, der eine mit {F1}, der andere mit {F2}; die Seile bilden den Winkel {PHI}. Wie groß ist die resultierende Kraft auf die Kiste?', body: 'die Kiste' },
]
const SHARP = [30, 40, 50, 60, 70, 75]
const BLUNT = [100, 110, 120, 130, 140, 150]

export const SCHRAEG_RULES = ['phys-zl-kosinussatz-minus', 'phys-zl-betraege-addiert', 'phys-zl-pythagoras-schraeg', 'phys-zl-bogenmass']

function schraegTask(rng: Rng, ref: TaskRef, focus: string | undefined, kind: 'spitz' | 'stumpf'): PhysCalc | null {
  const s = rng.pick(PAIRS)
  const F1 = rng.pick(s.f1)
  const F2 = rng.pick(s.f2)
  const phi = rng.pick(kind === 'spitz' ? SHARP : BLUNT)
  const u = s.unit
  const k = UNIT_FACTOR[u]
  const R = Math.sqrt(F1 * F1 + F2 * F2 + 2 * F1 * F2 * cosD(phi))
  const minusR = Math.sqrt(F1 * F1 + F2 * F2 - 2 * F1 * F2 * cosD(phi))
  const base = rng.pick([0, 10, 20])
  const f1: SumForce = { name: 'F_1', size: F1, angle: base, color: 'a' }
  const f2: SumForce = { name: 'F_2', size: F2, angle: base + phi, color: 'b' }
  const card = [ZERLEGEN_CARDS.parallelogramm]
  const note = s.text.replace('{F1}', forceGiven('F_1', F1, u)).replace('{F2}', forceGiven('F_2', F2, u)).replace('{PHI}', angleGiven(T`\varphi`, phi))
  const formel = formulaStep(
    rng,
    {
      id: 'formel',
      title: 'Formel wählen',
      question: T`Die Kräfte schließen den Winkel $\varphi$ ein. Welche Formel liefert den Betrag der resultierenden Kraft?`,
      right: { tex: T`F_\mathrm{res} = \sqrt{F_1^2 + F_2^2 + 2\,F_1\,F_2\cos\varphi}`, value: R },
      alts: [
        { rule: 'phys-zl-kosinussatz-minus', tex: T`F_\mathrm{res} = \sqrt{F_1^2 + F_2^2 - 2\,F_1\,F_2\cos\varphi}`, value: minusR },
        { rule: 'phys-zl-betraege-addiert', tex: T`F_\mathrm{res} = F_1 + F_2`, value: F1 + F2 },
        { rule: 'phys-zl-pythagoras-schraeg', tex: T`F_\mathrm{res} = \sqrt{F_1^2 + F_2^2}`, value: Math.hypot(F1, F2) },
      ],
      hint: T`Die resultierende Kraft ist die Diagonale des Parallelogramms aus beiden Kräften. Für $\varphi = 0^\circ$ muss $F_1 + F_2$ herauskommen, für $\varphi = 90^\circ$ der Pythagoras.`,
      detailed: T`In der Formelsammlung: $F_\mathrm{res} = \sqrt{F_1^2 + F_2^2 + 2\,F_1\,F_2\cos\varphi}$ mit dem Winkel $\varphi$ **zwischen** den Kräften. Probe: Für $\varphi = 0^\circ$ ergibt sie $F_1 + F_2$, für $90^\circ$ den Pythagoras. Das Minus gehört zum Kosinussatz im Dreieck, dort aber mit dem Innenwinkel $180^\circ - \varphi$.`,
      cards: card,
      drawing: pairDrawing({ f1, f2, between: T`\varphi`, result: { name: T`F_\mathrm{res}`, given: false } }, 'given'),
    },
    focus,
  )
  if (!formel) return null
  const steps: GuidedStep[] = [formel]
  steps.push(
    resultStep(rng, {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: 'Setze ein: Wie groß ist die resultierende Kraft?',
      sym: T`F_\mathrm{res}`,
      si: R * k,
      unit: u,
      wrongs: [
        { rule: 'phys-zl-kosinussatz-minus', value: minusR * k },
        { rule: 'phys-zl-betraege-addiert', value: (F1 + F2) * k },
        { rule: 'phys-zl-pythagoras-schraeg', value: Math.hypot(F1, F2) * k },
        { rule: 'phys-zl-bogenmass', value: Math.sqrt(Math.max(0, F1 * F1 + F2 * F2 + 2 * F1 * F2 * Math.cos(phi))) * k },
      ],
      hint: T`Setze in $F_\mathrm{res} = \sqrt{F_1^2 + F_2^2 + 2\,F_1\,F_2\cos\varphi}$ ein, Taschenrechner auf Grad. ${phi > 90 ? T`Bei $\varphi > 90^\circ$ ist $\cos\varphi$ negativ.` : ''}`,
      detailed: T`$F_\mathrm{res} = \sqrt{(${givenLatex(F1, u)})^2 + (${givenLatex(F2, u)})^2 + 2 \cdot ${givenLatex(F1, u)} \cdot ${givenLatex(F2, u)} \cdot \cos ${phi}^\circ} = ${qtyLatex(R, u)}$.${phi > 90 ? ' Bei einem stumpfen Winkel ist die resultierende Kraft kleiner als jede Pythagoras-Rechnung, weil die Kräfte teilweise gegeneinander ziehen.' : ''}`,
      cards: card,
      focus,
    }),
  )
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && SCHRAEG_RULES.includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Kräfte addieren',
      note,
      steps,
      cards: card,
      answerLabel: T`F_\mathrm{res}`,
      resultLatex: T`F_\mathrm{res} = ${qtyLatex(R, u)}`,
      resultDrawing: pairDrawing(
        {
          f1,
          f2,
          between: T`\varphi`,
          result: { name: T`F_\mathrm{res}`, given: false },
          mistake: { kind: 'diagonal', caption: T`Typischer Fehler (rot): Mit Minus im Kosinussatz kommt $${qtyLatex(minusR, u)}$ heraus, die Länge der **anderen** Diagonale des Parallelogramms. Sie gehört zu $F_1 - F_2$, nicht zur Summe.` },
        },
        'done',
      ),
      resultNote: `Die resultierende Kraft auf ${s.body} ist die Diagonale des Kräfteparallelogramms, die vom gemeinsamen Angriffspunkt ausgeht.`,
    },
    form: `zl:2:schraeg:${kind}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Stufen 2 und 3: Kräfte mit Winkeln gegen die x-Achse

type Plane = {
  readonly id: string
  readonly unit: 'N' | 'kN'
  readonly values: readonly number[]
  readonly scene: string
  // Richtungen der Achsen in Worten
  readonly axes: string
}

export const PLANES: readonly Plane[] = [
  { id: 'ring', unit: 'N', values: [300, 350, 400, 450, 500, 600], scene: 'Seile ziehen an einem Ring, der in einer Wand verankert ist (Blick auf die Wand).', axes: 'die $x$-Achse zeigt nach rechts, die $y$-Achse nach oben' },
  { id: 'schiff', unit: 'kN', values: [20, 25, 30, 35, 40, 45], scene: 'Schlepper ziehen an einem Schiff im Hafen (Blick von oben).', axes: 'die $x$-Achse zeigt nach Osten, die $y$-Achse nach Norden' },
  { id: 'pfosten', unit: 'N', values: [200, 250, 300, 350, 400], scene: 'Drähte ziehen an einem Zaunpfosten (Blick von oben).', axes: 'die $x$-Achse zeigt nach Osten, die $y$-Achse nach Norden' },
  { id: 'knotenblech', unit: 'kN', values: [6, 8, 10, 12, 15], scene: 'Stäbe eines Krans ziehen und drücken an einem Knotenblech (Blick von vorn).', axes: 'die $x$-Achse zeigt nach rechts, die $y$-Achse nach oben' },
  { id: 'hof', unit: 'N', values: [150, 180, 200, 240, 250], scene: 'Personen ziehen an Seilen an einer schweren Kiste auf einem Hof (Blick von oben).', axes: 'die $x$-Achse zeigt nach Osten, die $y$-Achse nach Norden' },
  { id: 'hunde', unit: 'N', values: [80, 90, 100, 120, 150], scene: 'Hunde zerren an Leinen, die an einem Pflock im Boden festgemacht sind (Blick von oben).', axes: 'die $x$-Achse zeigt nach Osten, die $y$-Achse nach Norden' },
]

const AXES_NOTE = (p: Plane) => `Alle Winkel sind gegen die $x$-Achse gegen den Uhrzeigersinn gemessen; ${p.axes}.`

// Winkel (Vielfache von 5°) im Bereich [lo, hi]
const angleIn = (rng: Rng, lo: number, hi: number) => 5 * rng.int(Math.ceil(lo / 5), Math.floor(hi / 5))
const quadrantOf = (deg: number): 'I' | 'II' | 'III' | 'IV' => (deg < 90 ? 'I' : deg < 180 ? 'II' : deg < 270 ? 'III' : 'IV')

type Comp = { readonly F: number; readonly a: number }
const sumX = (fs: readonly Comp[], f: TrigName = 'cos') => fs.reduce((s, x) => s + x.F * TRIG[f](x.a), 0)
const sumAbs = (fs: readonly Comp[], f: TrigName) => fs.reduce((s, x) => s + Math.abs(x.F * TRIG[f](x.a)), 0)
const sumRad = (fs: readonly Comp[], f: TrigName) => fs.reduce((s, x) => s + x.F * RAD_TRIG[f](x.a), 0)
const sumTex = (fs: readonly { readonly name: string; readonly angle: string }[], f: TrigName) => fs.map((x) => T`${x.name}${fn(f)}${x.angle}`).join(' + ')

// Summe der Komponenten mit Zahlen (für Erklärungen): 300 N · cos 20° + …
function sumNumbers(fs: readonly Comp[], f: TrigName, u: string) {
  return fs.map((x) => T`${givenLatex(x.F, u)} \cdot ${fn(f)} ${x.a}^\circ`).join(' + ')
}

// Richtungswinkel und die typischen falschen Werte (Taschenrechner ohne Quadrant, Hilfswinkel, Komponenten vertauscht)
function directionWrongs(x: number, y: number): Wrong[] {
  return [
    { rule: 'phys-zl-quadrant', value: atanD(y / x) },
    { rule: 'phys-zl-quadrant', value: atanD(Math.abs(y / x)) },
    { rule: 'phys-zl-arctan-kehrwert', value: atanD(x / y) },
    { rule: 'phys-zl-arctan-kehrwert', value: atanD(Math.abs(x / y)) },
  ]
}

function directionDetail(x: number, y: number, name: string, xs: string, ys: string, u: string) {
  const g = dirOf(x, y)
  const helper = atanD(Math.abs(y / x))
  const q = quadrantOf(g)
  const how = q === 'I' ? `Beide Komponenten sind positiv: erster Quadrant, $${name} = ${angleLatex(g)}$.` : q === 'II' ? T`$${xs} < 0$, $${ys} > 0$: zweiter Quadrant, $${name} = 180^\circ - ${angleLatex(helper)} = ${angleLatex(g)}$.` : q === 'III' ? T`Beide Komponenten sind negativ: dritter Quadrant, $${name} = 180^\circ + ${angleLatex(helper)} = ${angleLatex(g)}$.` : T`$${xs} > 0$, $${ys} < 0$: vierter Quadrant, $${name} = 360^\circ - ${angleLatex(helper)} = ${angleLatex(g)}$.`
  return T`Hilfswinkel: $\tan\varphi' = \frac{|${ys}|}{|${xs}|} = \frac{${qtyLatex(Math.abs(y), u)}}{${qtyLatex(Math.abs(x), u)}}$, also $\varphi' = ${angleLatex(helper)}$. ${how} Der Taschenrechner liefert mit $\arctan$ nur Winkel zwischen $-90^\circ$ und $90^\circ$; den Quadranten liest man an den Vorzeichen ab.`
}

export const KOMPONENTEN_RULES = ['phys-zl-sin-cos', 'phys-zl-vorzeichen', 'phys-zl-bogenmass', 'phys-zl-betraege-addiert', 'phys-zl-komponenten-addiert']
const PATTERNS = { 'I-II': [[15, 75], [105, 165]], 'I-IV': [[15, 75], [285, 345]], 'II-III': [[105, 165], [195, 255]] } as const
type Pattern = keyof typeof PATTERNS

// Schritte für die Komponenten der Summe (x und y); kept: falsche Werte, die dastanden (für den Betrag)
function componentSteps(rng: Rng, fs: readonly Comp[], names: readonly { readonly name: string; readonly angle: string }[], u: string, focus: string | undefined, sign: 1 | -1, target: { x: string; y: string }, card: readonly string[], drawing: VectorDrawing) {
  const k = UNIT_FACTOR[u]
  const big = Math.max(...fs.map((f) => f.F))
  const make = (axis: 'x' | 'y') => {
    const f: TrigName = axis === 'x' ? 'cos' : 'sin'
    const right = sign * sumX(fs, f)
    const sym = axis === 'x' ? target.x : target.y
    const pre = sign === -1 ? '-\\left(' : ''
    const post = sign === -1 ? '\\right)' : ''
    // beim Gleichgewicht die Regel „Richtung der resultierenden“ zuerst: Zeigen beide Kräfte nach links (unten), hat „Vorzeichen“ denselben Wert
    const wrongs: Wrong[] = [
      ...(sign === -1 ? [{ rule: 'phys-zl-gleichgewicht-richtung', value: -right * k }] : []),
      { rule: 'phys-zl-sin-cos', value: sign * sumX(fs, other(f)) * k },
      { rule: 'phys-zl-vorzeichen', value: sign * sumAbs(fs, f) * k },
      { rule: 'phys-zl-bogenmass', value: sign * sumRad(fs, f) * k },
    ]
    return valueStep(rng, {
      id: `komponente-${axis}`,
      title: `Komponente in ${axis}-Richtung`,
      question: sign === 1 ? T`Wie groß ist die Summe der $${axis}$-Komponenten, $${sym}$?` : T`Im Gleichgewicht ist die Summe aller Kräfte $\vec 0$. Wie groß ist die $${axis}$-Komponente der gesuchten Kraft, $${sym}$?`,
      sym,
      si: right * k,
      unit: u,
      wrongs,
      hint: T`Jede Kraft unter dem Winkel $\alpha$ gegen die $x$-Achse hat die Komponenten $F\cos\alpha$ und $F\sin\alpha$, mit Vorzeichen.${sign === -1 ? ' Die gesuchte Kraft hebt die Summe der anderen auf.' : ''}`,
      detailed: T`$${sym} = ${pre}${sumTex(names, f)}${post} = ${pre}${sumNumbers(fs, f, u)}${post} = ${qtyLatex(right, u)}$. Kräfte nach ${axis === 'x' ? 'links' : 'unten'} haben eine negative $${axis}$-Komponente; der Kosinus bzw. Sinus liefert das Vorzeichen von selbst, wenn man die Winkel gegen die $x$-Achse nimmt.`,
      cards: card,
      focus,
      signed: true,
      scale: big * k,
      ...(axis === 'x' ? { drawing } : {}),
    })
  }
  return { x: make('x'), y: make('y') }
}

// Betrag aus den Komponenten (letzter Schritt), mit weitergerechneten Fehlern der Komponenten
function magnitudeStep(rng: Rng, x: number, y: number, keptX: readonly Wrong[], keptY: readonly Wrong[], sum: number, u: string, sym: string, xs: string, ys: string, focus: string | undefined, card: readonly string[], what: string) {
  const k = UNIT_FACTOR[u]
  const R = Math.hypot(x, y)
  const wrongs: Wrong[] = [
    { rule: 'phys-zl-betraege-addiert', value: sum * k },
    { rule: 'phys-zl-komponenten-addiert', value: (Math.abs(x) + Math.abs(y)) * k },
    ...keptX.map((w) => ({ rule: w.rule, value: Math.hypot(w.value / k, y) * k })),
    ...keptY.map((w) => ({ rule: w.rule, value: Math.hypot(x, w.value / k) * k })),
  ]
  return resultStep(rng, {
    id: 'betrag',
    title: 'Betrag',
    question: `Wie groß ist der Betrag ${what}?`,
    sym,
    si: R * k,
    unit: u,
    wrongs,
    hint: T`Die Komponenten stehen senkrecht aufeinander: $${sym} = \sqrt{${xs}^2 + ${ys}^2}$.`,
    detailed: T`$${sym} = \sqrt{${xs}^2 + ${ys}^2} = \sqrt{(${qtyLatex(x, u)})^2 + (${qtyLatex(y, u)})^2} = ${qtyLatex(R, u)}$. Die Summe der Beträge wäre nur richtig, wenn alle Kräfte in dieselbe Richtung zeigten.`,
    cards: card,
    focus,
  })
}

function komponentenTask(rng: Rng, ref: TaskRef, focus: string | undefined, pattern: Pattern): PhysCalc | null {
  const p = rng.pick(PLANES)
  const u = p.unit
  const [r1, r2] = PATTERNS[pattern]
  const fs: Comp[] = [
    { F: rng.pick(p.values), a: angleIn(rng, r1[0], r1[1]) },
    { F: rng.pick(p.values), a: angleIn(rng, r2[0], r2[1]) },
  ]
  if (angleGap(fs[0].a, fs[1].a) < 40) return null
  const x = sumX(fs, 'cos')
  const y = sumX(fs, 'sin')
  const big = Math.max(fs[0].F, fs[1].F)
  if (Math.abs(x) < 0.15 * big || Math.abs(y) < 0.15 * big || Math.hypot(x, y) < 0.3 * big) return null
  const card = [ZERLEGEN_CARDS.krafteck, ZERLEGEN_CARDS.komponenten]
  const names = [
    { name: 'F_1', angle: T`\alpha` },
    { name: 'F_2', angle: T`\beta` },
  ]
  const forces: SumForce[] = [
    { name: 'F_1', size: fs[0].F, angle: fs[0].a, color: 'a', angleName: T`\alpha` },
    { name: 'F_2', size: fs[1].F, angle: fs[1].a, color: 'b', angleName: T`\beta` },
  ]
  const R = Math.hypot(x, y)
  const resultForce: SumForce = { name: T`F_\mathrm{res}`, size: R, angle: dirOf(x, y), color: 'r' }
  const spec = { forces, mode: 'sum' as const, result: resultForce, axisNames: ['x', 'y'] as const }
  const note = `Zwei ${p.scene} ${AXES_NOTE(p)} Es ziehen ${forceGiven('F_1', fs[0].F, u)} unter ${angleGiven(T`\alpha`, fs[0].a)} und ${forceGiven('F_2', fs[1].F, u)} unter ${angleGiven(T`\beta`, fs[1].a)}. Wie groß ist die resultierende Kraft?`
  const comps = componentSteps(rng, fs, names, u, focus, 1, { x: 'F_x', y: 'F_y' }, card, polygonDrawing(spec, 'given'))
  const steps: GuidedStep[] = [comps.x.step, comps.y.step, magnitudeStep(rng, x, y, comps.x.kept, comps.y.kept, fs[0].F + fs[1].F, u, T`F_\mathrm{res}`, 'F_x', 'F_y', focus, card, 'der resultierenden Kraft')]
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && KOMPONENTEN_RULES.includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Kräfte addieren',
      note,
      steps,
      cards: card,
      answerLabel: T`F_\mathrm{res}`,
      resultLatex: T`F_\mathrm{res} = ${qtyLatex(R, u)}`,
      resultDrawing: polygonDrawing(spec, 'done'),
      resultNote: 'Komponentenweise addiert: erst alle $x$-Komponenten, dann alle $y$-Komponenten, zuletzt der Betrag mit Pythagoras.',
    },
    form: `zl:2:komponenten:${pattern}:${quadrantOf(dirOf(x, y))}`,
    substance: p.id,
  }
}

// ---------------------------------------------------------------- Stufe 3: drei Kräfte mit Richtung

export const DREI_RULES = ['phys-zl-sin-cos', 'phys-zl-vorzeichen', 'phys-zl-bogenmass', 'phys-zl-quadrant', 'phys-zl-arctan-kehrwert', 'phys-zl-betraege-addiert', 'phys-zl-komponenten-addiert']

function richtungStep(rng: Rng, x: number, y: number, extra: readonly Wrong[], sym: string, xs: string, ys: string, u: string, focus: string | undefined, card: readonly string[], question: string) {
  return valueStep(rng, {
    id: 'richtung',
    title: 'Richtung',
    question,
    sym,
    si: dirOf(x, y),
    unit: '°',
    wrongs: [...extra, ...directionWrongs(x, y)],
    hint: T`Erst den Hilfswinkel aus $\tan\varphi' = \frac{|${ys}|}{|${xs}|}$, dann an den Vorzeichen von $${xs}$ und $${ys}$ den Quadranten ablesen.`,
    detailed: directionDetail(x, y, sym, xs, ys, u),
    cards: card,
    focus,
    signed: true,
  })
}

function dreiTask(rng: Rng, ref: TaskRef, focus: string | undefined, quadrant: 'II' | 'III' | 'IV'): PhysCalc | null {
  const p = rng.pick(PLANES)
  const u = p.unit
  const fs: Comp[] = []
  for (let i = 0; i < 3; i++) fs.push({ F: rng.pick(p.values), a: angleIn(rng, 0, 355) })
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (angleGap(fs[i].a, fs[j].a) < 40) return null
  const x = sumX(fs, 'cos')
  const y = sumX(fs, 'sin')
  const big = Math.max(...fs.map((f) => f.F))
  if (Math.abs(x) < 0.15 * big || Math.abs(y) < 0.15 * big || Math.hypot(x, y) < 0.3 * big) return null
  const g = dirOf(x, y)
  if (quadrantOf(g) !== quadrant) return null
  const card = [ZERLEGEN_CARDS.krafteck]
  const names = [1, 2, 3].map((i) => ({ name: `F_${i}`, angle: T`\alpha_${i}` }))
  const colors = ['a', 'b', 'c'] as const
  const forces: SumForce[] = fs.map((f, i) => ({ name: `F_${i + 1}`, size: f.F, angle: f.a, color: colors[i], angleName: T`\alpha_${i + 1}` }))
  const R = Math.hypot(x, y)
  const wrongDir = directionWrongs(x, y).find((w) => angleGap(w.value, g) > 0.5)!
  const spec = {
    forces,
    mode: 'sum' as const,
    result: { name: T`F_\mathrm{res}`, size: R, angle: g, color: 'r' as const, angleName: T`\gamma` },
    axisNames: ['x', 'y'] as const,
    mistake: { size: R, angle: wrongDir.value, caption: T`Typischer Fehler (rot): $\gamma = ${angleLatex(wrongDir.value)}$ zeigt in eine falsche Richtung. Der Taschenrechner kennt den Quadranten nicht; erst die Vorzeichen von $F_x$ und $F_y$ sagen, wohin die Kraft zeigt.` },
  }
  const list = fs.map((f, i) => `${forceGiven(`F_${i + 1}`, f.F, u)} unter ${angleGiven(T`\alpha_${i + 1}`, f.a)}`)
  const note = `Drei ${p.scene} ${AXES_NOTE(p)} Es wirken ${list[0]}, ${list[1]} und ${list[2]}. Wie groß ist die resultierende Kraft, und in welche Richtung zeigt sie?`
  const comps = componentSteps(rng, fs, names, u, focus, 1, { x: 'F_x', y: 'F_y' }, card, polygonDrawing(spec, 'given'))
  const dir = richtungStep(rng, x, y, [], T`\gamma`, 'F_x', 'F_y', u, focus, card, T`In welche Richtung zeigt die resultierende Kraft? Gesucht ist ihr Winkel $\gamma$ gegen die $x$-Achse (gegen den Uhrzeigersinn, zwischen $0^\circ$ und $360^\circ$).`)
  const steps: GuidedStep[] = [comps.x.step, comps.y.step, dir.step, magnitudeStep(rng, x, y, comps.x.kept, comps.y.kept, fs.reduce((s, f) => s + f.F, 0), u, T`F_\mathrm{res}`, 'F_x', 'F_y', focus, card, 'der resultierenden Kraft')]
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && DREI_RULES.includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Kräfte addieren',
      note,
      steps,
      cards: card,
      answerLabel: T`F_\mathrm{res}`,
      resultLatex: T`F_\mathrm{res} = ${qtyLatex(R, u)}`,
      resultDrawing: polygonDrawing(spec, 'done'),
      resultNote: T`Die resultierende Kraft zeigt unter $\gamma = ${angleLatex(g)}$ gegen die $x$-Achse.`,
    },
    form: `zl:3:drei:${quadrant}`,
    substance: p.id,
  }
}

// ---------------------------------------------------------------- Stufe 3: Gleichgewicht, die dritte Kraft

type Balance = {
  readonly id: string
  readonly unit: 'N' | 'kN'
  // zwei gegebene Kräfte (Betrag, Winkel)
  readonly forces: (rng: Rng) => readonly [Comp, Comp]
  // Lage mit {F1} {F2} (je mit Winkel) und die Frage (auch mit einem Satz davor)
  readonly text: string
  readonly ask: string
  readonly axes: string
}

export const BALANCES: readonly Balance[] = [
  {
    id: 'ring',
    unit: 'N',
    forces: (rng) => [
      { F: rng.pick([300, 350, 400, 450, 500]), a: angleIn(rng, 10, 80) },
      { F: rng.pick([250, 300, 350, 400]), a: angleIn(rng, 100, 170) },
    ],
    text: 'An einem Ring ziehen zwei Seile: {F1} und {F2}.',
    ask: 'Ein drittes Seil soll den Ring in Ruhe halten. Wie groß muss seine Kraft sein, und in welche Richtung muss es ziehen?',
    axes: 'die $x$-Achse zeigt nach rechts, die $y$-Achse nach oben',
  },
  {
    id: 'boot',
    unit: 'N',
    forces: (rng) => [
      { F: rng.pick([300, 400, 450, 500, 600]), a: angleIn(rng, 20, 160) },
      { F: rng.pick([200, 250, 300, 350]), a: angleIn(rng, 200, 340) },
    ],
    text: 'Auf ein verankertes Boot wirken der Wind mit {F1} und die Strömung mit {F2} (Blick von oben).',
    ask: 'Mit welcher Kraft muss die Ankerleine das Boot halten, damit es an seinem Platz bleibt, und in welche Richtung zieht sie?',
    axes: 'die $x$-Achse zeigt nach Osten, die $y$-Achse nach Norden',
  },
  {
    id: 'drohne',
    unit: 'N',
    forces: (rng) => [
      { F: rng.pick([15, 18, 20, 24, 30]), a: 270 },
      { F: rng.pick([4, 5, 6, 8, 9]), a: rng.pick([0, 180]) },
    ],
    text: 'Auf eine Drohne wirken ihre Gewichtskraft {F1} und der Wind mit {F2}.',
    ask: 'Welche Kraft müssen die Rotoren aufbringen, damit die Drohne an einer Stelle in der Luft stehen bleibt, und in welche Richtung?',
    axes: 'die $x$-Achse zeigt nach rechts, die $y$-Achse nach oben',
  },
  {
    id: 'ballon',
    unit: 'N',
    forces: (rng) => [
      { F: rng.pick([30, 36, 40, 45, 50]), a: 90 },
      { F: rng.pick([12, 15, 18, 20, 24]), a: rng.pick([0, 180]) },
    ],
    text: 'Ein Ballon an einer Leine erfährt die Auftriebskraft abzüglich seiner Gewichtskraft, {F1}, und den Wind mit {F2}.',
    ask: 'Mit welcher Kraft hält die Leine den Ballon, und in welche Richtung zieht sie?',
    axes: 'die $x$-Achse zeigt nach rechts, die $y$-Achse nach oben',
  },
  {
    id: 'pfosten',
    unit: 'N',
    forces: (rng) => [
      { F: rng.pick([200, 250, 300, 350]), a: angleIn(rng, 30, 150) },
      { F: rng.pick([150, 200, 250, 300]), a: angleIn(rng, 180, 260) },
    ],
    text: 'An einem Zaunpfosten ziehen zwei Drähte mit {F1} und {F2} (Blick von oben).',
    ask: 'Eine Strebe soll den Pfosten halten. Welche Kraft muss die Strebe aufbringen, und in welche Richtung?',
    axes: 'die $x$-Achse zeigt nach Osten, die $y$-Achse nach Norden',
  },
  {
    id: 'knotenblech',
    unit: 'kN',
    forces: (rng) => [
      { F: rng.pick([6, 8, 10, 12]), a: angleIn(rng, 20, 70) },
      { F: rng.pick([5, 6, 8, 9]), a: angleIn(rng, 110, 250) },
    ],
    text: 'An einem Knotenblech greifen zwei Stabkräfte an: {F1} und {F2}.',
    ask: 'Welche Kraft muss ein dritter Stab aufbringen, damit das Blech im Gleichgewicht ist, und in welche Richtung?',
    axes: 'die $x$-Achse zeigt nach rechts, die $y$-Achse nach oben',
  },
]

export const GLEICHGEWICHT_RULES = ['phys-zl-gleichgewicht-richtung', 'phys-zl-sin-cos', 'phys-zl-vorzeichen', 'phys-zl-quadrant', 'phys-zl-arctan-kehrwert', 'phys-zl-betraege-addiert', 'phys-zl-komponenten-addiert']

function gleichgewichtTask(rng: Rng, ref: TaskRef, focus: string | undefined, fixed?: Balance): PhysCalc | null {
  const b = fixed ?? rng.pick(BALANCES)
  const u = b.unit
  const fs = b.forces(rng)
  if (angleGap(fs[0].a, fs[1].a) < 40) return null
  const x = -sumX(fs, 'cos')
  const y = -sumX(fs, 'sin')
  const big = Math.max(fs[0].F, fs[1].F)
  if (Math.hypot(x, y) < 0.3 * big) return null
  // Komponenten, die nicht genau null sind, nicht zu klein (sonst rechnet man an der Rundung)
  for (const c of [x, y]) if (Math.abs(c) > 1e-9 && Math.abs(c) < 0.15 * big) return null
  if (Math.abs(x) < 1e-9 || Math.abs(y) < 1e-9) return null
  const g = dirOf(x, y)
  const card = [ZERLEGEN_CARDS.krafteck]
  const names = [
    { name: 'F_1', angle: T`\alpha_1` },
    { name: 'F_2', angle: T`\alpha_2` },
  ]
  const forces: SumForce[] = fs.map((f, i) => ({ name: `F_${i + 1}`, size: f.F, angle: f.a, color: i === 0 ? 'a' : 'b', angleName: T`\alpha_${i + 1}` }))
  const F3 = Math.hypot(x, y)
  const spec = {
    forces,
    mode: 'balance' as const,
    result: { name: 'F_3', size: F3, angle: g, color: 'r' as const, angleName: T`\alpha_3` },
    axisNames: ['x', 'y'] as const,
    mistake: { size: F3, angle: norm360(g + 180), caption: T`Typischer Fehler (rot): Das ist die Richtung der resultierenden Kraft von $F_1$ und $F_2$. Die haltende Kraft muss ihr **entgegen** zeigen, sonst verdoppelt sie die Wirkung, statt sie aufzuheben.` },
  }
  const given = (i: number) => `${forceGiven(`F_${i + 1}`, fs[i].F, u)} unter ${angleGiven(T`\alpha_${i + 1}`, fs[i].a)}`
  const note = `${b.text.replace('{F1}', given(0)).replace('{F2}', given(1))} Alle Winkel sind gegen die $x$-Achse gegen den Uhrzeigersinn gemessen; ${b.axes}. ${b.ask}`
  const comps = componentSteps(rng, fs, names, u, focus, -1, { x: 'F_{3x}', y: 'F_{3y}' }, card, polygonDrawing(spec, 'given'))
  const dir = richtungStep(rng, x, y, [{ rule: 'phys-zl-gleichgewicht-richtung', value: norm360(g + 180) }], T`\alpha_3`, 'F_{3x}', 'F_{3y}', u, focus, card, T`In welche Richtung muss $F_3$ zeigen? Gesucht ist ihr Winkel $\alpha_3$ gegen die $x$-Achse (gegen den Uhrzeigersinn, zwischen $0^\circ$ und $360^\circ$).`)
  const steps: GuidedStep[] = [comps.x.step, comps.y.step, dir.step, magnitudeStep(rng, x, y, comps.x.kept.filter((w) => w.rule !== 'phys-zl-gleichgewicht-richtung'), comps.y.kept.filter((w) => w.rule !== 'phys-zl-gleichgewicht-richtung'), fs[0].F + fs[1].F, u, 'F_3', 'F_{3x}', 'F_{3y}', focus, card, T`der Kraft $F_3$`)]
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && GLEICHGEWICHT_RULES.includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Gleichgewicht',
      note,
      steps,
      cards: card,
      answerLabel: 'F_3',
      resultLatex: T`F_3 = ${qtyLatex(F3, u)}`,
      resultDrawing: polygonDrawing(spec, 'done'),
      resultNote: T`$F_3$ zeigt unter $\alpha_3 = ${angleLatex(g)}$; mit ihr ist die Summe aller drei Kräfte $\vec 0$.`,
    },
    form: `zl:3:gleichgewicht:${quadrantOf(g)}`,
    substance: b.id,
  }
}

// ---------------------------------------------------------------- Rechenart „resultierende“: Auswahl

type RVariant = 'senkrecht-res' | 'senkrecht-teil' | 'komponente-h' | 'komponente-v' | 'schraeg' | 'komponenten' | 'drei' | 'gleichgewicht'
const SENKRECHT_RULES = ['phys-zl-betraege-addiert', 'phys-zl-wurzel-vergessen', 'phys-zl-pythagoras-vorzeichen']
const R_VARIANTS: Readonly<Record<1 | 2 | 3, readonly RVariant[]>> = { 1: ['senkrecht-res', 'senkrecht-teil', 'komponente-h', 'komponente-v'], 2: ['schraeg', 'komponenten'], 3: ['drei', 'gleichgewicht'] }
const R_VARIANT_RULES: Readonly<Record<RVariant, readonly string[]>> = {
  'senkrecht-res': SENKRECHT_RULES,
  'senkrecht-teil': SENKRECHT_RULES,
  'komponente-h': KOMPONENTE_RULES,
  'komponente-v': KOMPONENTE_RULES,
  schraeg: SCHRAEG_RULES,
  komponenten: KOMPONENTEN_RULES,
  drei: DREI_RULES,
  gleichgewicht: GLEICHGEWICHT_RULES,
}
const unique = (lists: readonly (readonly string[])[]) => [...new Set(lists.flat())]
export const RESULTIERENDE_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: unique(R_VARIANTS[1].map((v) => R_VARIANT_RULES[v])),
  2: unique(R_VARIANTS[2].map((v) => R_VARIANT_RULES[v])),
  3: unique(R_VARIANTS[3].map((v) => R_VARIANT_RULES[v])),
  4: [],
  5: [],
}

function resultierendeTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const lv = (level >= 3 ? 3 : level) as 1 | 2 | 3
  const own = focus !== undefined && RESULTIERENDE_LEVEL_RULES[lv].includes(focus)
  const variants = R_VARIANTS[lv].filter((v) => !own || R_VARIANT_RULES[v].includes(focus))
  const variant = variants.find((v) => v === sub) ?? rng.pick(variants)
  // erst die Situation, dann die Zahlen (ohne Fokus): sonst kämen Situationen, deren Zahlen immer passen, zu oft
  const balance = focus ? undefined : rng.pick(BALANCES)
  return retry(() => {
    if (variant === 'senkrecht-res') return senkrechtTask(rng, ref, focus, 'res')
    if (variant === 'senkrecht-teil') return senkrechtTask(rng, ref, focus, 'teil')
    if (variant === 'komponente-h' || variant === 'komponente-v') return komponenteTask(rng, ref, focus, variant === 'komponente-h' ? 'h' : 'v', rng.pick(['x', 'y'] as const))
    if (variant === 'schraeg') return schraegTask(rng, ref, focus, rng.pick(['spitz', 'stumpf'] as const))
    if (variant === 'komponenten') return komponentenTask(rng, ref, focus, rng.pick(['I-II', 'I-IV', 'II-III'] as const))
    if (variant === 'drei') return dreiTask(rng, ref, focus, rng.pick(['II', 'III', 'IV'] as const))
    return gleichgewichtTask(rng, ref, focus, balance)
  })
}

// ================================================================ Rechenart „seilkraefte“

type Hang = {
  readonly id: string
  // Satz, der die Lage beschreibt
  readonly scene: string
  // Last: bestimmt im Nominativ und im Genitiv
  readonly the: string
  readonly gen: string
  // die beiden Seile: Nominativ Plural, „jede(r/s) …“ im Dativ
  readonly items: string
  readonly each: string
  // „Jede Seilhälfte“ (Nominativ)
  readonly one: string
  readonly refs: readonly ('h' | 'v')[]
  readonly unit: 'N' | 'kN'
  readonly weights: readonly number[]
  // Neigung gegen die Waagerechte (h) bzw. gegen die Senkrechte (v)
  readonly anglesH: readonly number[]
  readonly anglesV: readonly number[]
  // Masse der Last (Stufe 2)
  readonly massUnit: 'kg' | 'g' | 't'
  readonly masses: readonly number[]
  // Seil über eine Lücke gespannt (Durchhang): Spannweite bzw. Länge in m, Durchhang in m oder cm
  // line: das Seil mit Artikel im Nominativ
  readonly gap?: { readonly spans: readonly number[]; readonly sags: readonly number[]; readonly sagUnit: 'm' | 'cm'; readonly line: string }
  // größte Kraft je Seil (Stufe 2, Höchstlast), in unit
  readonly limits?: readonly number[]
  // zwei Ketten von der Last zu einem Haken darüber (kein Knoten): eigenes Bild
  readonly sling?: true
}

export const HANGS: readonly Hang[] = [
  {
    id: 'strassenlampe',
    scene: 'Eine Straßenlampe hängt in der Mitte eines Drahtseils, das zwischen zwei Hauswänden gespannt ist.',
    the: 'die Lampe',
    gen: 'der Lampe',
    items: 'beide Seilhälften',
    each: 'jeder Seilhälfte',
    one: 'Jede Seilhälfte',
    refs: ['h'],
    unit: 'N',
    weights: [150, 180, 200, 240, 250, 300],
    anglesH: [6, 8, 10, 12, 15],
    anglesV: [],
    massUnit: 'kg',
    masses: [12, 15, 18, 20, 24],
    gap: { spans: [12, 14, 16, 18, 20], sags: [0.8, 1, 1.2, 1.5], sagUnit: 'm', line: 'das Drahtseil' },
  },
  {
    id: 'waescheleine',
    scene: 'Ein nasses Badetuch hängt in der Mitte einer straff gespannten Wäscheleine.',
    the: 'das Badetuch',
    gen: 'des Badetuchs',
    items: 'beide Hälften der Leine',
    each: 'jeder Hälfte der Leine',
    one: 'Jede Hälfte der Leine',
    refs: ['h'],
    unit: 'N',
    weights: [12, 15, 18, 20, 24],
    anglesH: [5, 6, 8, 10],
    anglesV: [],
    massUnit: 'kg',
    masses: [1.2, 1.5, 1.8, 2],
    gap: { spans: [3, 3.5, 4, 5], sags: [15, 20, 25, 30], sagUnit: 'cm', line: 'die Leine' },
  },
  {
    id: 'seiltaenzerin',
    scene: 'Eine Seiltänzerin steht in der Mitte eines gespannten Seils.',
    the: 'die Seiltänzerin',
    gen: 'der Seiltänzerin',
    items: 'beide Seilhälften',
    each: 'jeder Seilhälfte',
    one: 'Jede Seilhälfte',
    refs: ['h'],
    unit: 'N',
    weights: [500, 550, 600, 650],
    anglesH: [4, 5, 6, 8],
    anglesV: [],
    massUnit: 'kg',
    masses: [52, 56, 60, 64],
    gap: { spans: [10, 12, 15], sags: [0.4, 0.5, 0.6], sagUnit: 'm', line: 'das Seil' },
    limits: [3000, 3500, 4000, 4500],
  },
  {
    id: 'ampel',
    scene: 'Eine Ampel hängt in der Mitte eines Seils, das über eine Kreuzung gespannt ist.',
    the: 'die Ampel',
    gen: 'der Ampel',
    items: 'beide Seilhälften',
    each: 'jeder Seilhälfte',
    one: 'Jede Seilhälfte',
    refs: ['h'],
    unit: 'N',
    weights: [200, 250, 300, 350],
    anglesH: [8, 10, 12, 15],
    anglesV: [],
    massUnit: 'kg',
    masses: [20, 25, 30, 35],
    gap: { spans: [14, 16, 18, 20], sags: [1, 1.2, 1.5], sagUnit: 'm', line: 'das Seil' },
  },
  {
    id: 'bild',
    scene: 'Ein Bild hängt an einer Schnur, die über einen Nagel in der Wand läuft.',
    the: 'das Bild',
    gen: 'des Bilds',
    items: 'beide Hälften der Schnur',
    each: 'jeder Hälfte der Schnur',
    one: 'Jede Hälfte der Schnur',
    refs: ['h', 'v'],
    unit: 'N',
    weights: [20, 30, 40, 45, 60],
    anglesH: [25, 30, 35, 40, 50],
    anglesV: [40, 50, 55, 60, 65],
    massUnit: 'kg',
    masses: [2, 3, 4, 5],
    limits: [60, 80, 100, 120],
    sling: true,
  },
  {
    id: 'haengematte',
    scene: 'Eine Hängematte mit einer Person ist zwischen zwei Bäumen befestigt; die Halteseile an beiden Enden sind gleich stark geneigt.',
    the: 'die Person mit der Hängematte',
    gen: 'der Person mit der Hängematte',
    items: 'beide Halteseile',
    each: 'jedem Halteseil',
    one: 'Jedes Halteseil',
    refs: ['h', 'v'],
    unit: 'N',
    weights: [600, 700, 750, 800, 900],
    anglesH: [20, 25, 30, 35],
    anglesV: [55, 60, 65, 70],
    massUnit: 'kg',
    masses: [60, 70, 80, 90],
    limits: [1500, 1800, 2000, 2400],
  },
  {
    id: 'kranhaken',
    scene: 'Ein Kran hebt eine Betonplatte gleichmäßig langsam an zwei gleich langen Ketten, die oben am Kranhaken zusammenlaufen.',
    the: 'die Platte',
    gen: 'der Platte',
    items: 'beide Ketten',
    each: 'jeder Kette',
    one: 'Jede Kette',
    refs: ['v', 'h'],
    unit: 'kN',
    weights: [12, 15, 18, 20, 24],
    anglesH: [45, 50, 55, 60, 70],
    anglesV: [20, 25, 30, 35, 40],
    massUnit: 't',
    masses: [1.2, 1.5, 2, 2.4],
    limits: [15, 20, 25, 30],
    sling: true,
  },
  {
    id: 'lampion',
    scene: 'Ein Lampion hängt in der Mitte einer Lichterkette zwischen zwei Bäumen.',
    the: 'der Lampion',
    gen: 'des Lampions',
    items: 'beide Hälften der Kette',
    each: 'jeder Hälfte der Kette',
    one: 'Jede Hälfte der Kette',
    refs: ['h'],
    unit: 'N',
    weights: [2, 2.5, 3, 4],
    anglesH: [8, 10, 12, 15],
    anglesV: [],
    massUnit: 'g',
    masses: [200, 250, 300, 400],
    gap: { spans: [4, 5, 6], sags: [20, 25, 30], sagUnit: 'cm', line: 'die Lichterkette' },
  },
  {
    id: 'kletterer',
    scene: 'Ein Kletterer hängt an einer Rolle in der Mitte eines Seils, das über eine Schlucht gespannt ist.',
    the: 'der Kletterer mit Ausrüstung',
    gen: 'des Kletterers mit Ausrüstung',
    items: 'beide Seilhälften',
    each: 'jeder Seilhälfte',
    one: 'Jede Seilhälfte',
    refs: ['h'],
    unit: 'N',
    weights: [700, 750, 800, 850, 900],
    anglesH: [8, 10, 12, 15],
    anglesV: [],
    massUnit: 'kg',
    masses: [70, 75, 80, 85, 90],
    gap: { spans: [20, 25, 30], sags: [2, 2.5, 3], sagUnit: 'm', line: 'das Seil' },
    limits: [3000, 3500, 4000],
  },
  {
    id: 'schild',
    scene: 'Ein Wirtshausschild hängt an zwei gleich langen Ketten, die oben an einem Haken zusammenlaufen.',
    the: 'das Schild',
    gen: 'des Schilds',
    items: 'beide Ketten',
    each: 'jeder Kette',
    one: 'Jede Kette',
    refs: ['v', 'h'],
    unit: 'N',
    weights: [120, 150, 180, 200, 240],
    anglesH: [50, 55, 60, 65, 70],
    anglesV: [20, 25, 30, 35, 40],
    massUnit: 'kg',
    masses: [12, 15, 18, 20],
    limits: [150, 200, 250, 300],
    sling: true,
  },
  {
    id: 'kronleuchter',
    scene: 'Ein Kronleuchter hängt an zwei gleich langen Ketten, die zu zwei Haken an der Decke führen.',
    the: 'der Kronleuchter',
    gen: 'des Kronleuchters',
    items: 'beide Ketten',
    each: 'jeder Kette',
    one: 'Jede Kette',
    refs: ['v', 'h'],
    unit: 'N',
    weights: [250, 300, 350, 400, 450],
    anglesH: [50, 55, 60, 65, 70],
    anglesV: [20, 25, 30, 35, 40],
    massUnit: 'kg',
    masses: [25, 30, 35, 40],
    limits: [300, 400, 500],
  },
  {
    id: 'container',
    scene: 'Ein Kran hebt einen Container gleichmäßig langsam an zwei gleich langen Stahlseilen, die oben am Haken zusammenlaufen.',
    the: 'der Container',
    gen: 'des Containers',
    items: 'beide Seile',
    each: 'jedem Seil',
    one: 'Jedes Seil',
    refs: ['v', 'h'],
    unit: 'kN',
    weights: [20, 24, 30, 36, 40],
    anglesH: [45, 50, 55, 60, 65],
    anglesV: [25, 30, 35, 40, 45],
    massUnit: 't',
    masses: [2, 2.5, 3, 4],
    limits: [25, 30, 40, 50],
    sling: true,
  },
]

const MASS_FACTOR: Readonly<Record<'kg' | 'g' | 't', number>> = { kg: 1, g: 0.001, t: 1000 }
const S = T`F_\mathrm{S}`
const FG = T`F_\mathrm{G}`

// Angaben zum Winkel: Zeichen, Funktion für die senkrechte Komponente der Seilkraft, Text
function hangAngle(refKind: 'h' | 'v', th: number, items: string) {
  const sym = refKind === 'h' ? T`\alpha` : T`\beta`
  const fr: TrigName = refKind === 'h' ? 'sin' : 'cos'
  const text = `${items} sind um ${angleGiven(sym, th)} gegen die ${refKind === 'h' ? 'Waagerechte' : 'Senkrechte'} geneigt`
  // Neigung gegen die Waagerechte (für das Bild)
  const alpha = refKind === 'h' ? th : 90 - th
  return { sym, fr, text, alpha }
}

const HINT_HANG = (sym: string, fr: TrigName) =>
  T`Am Knoten (bzw. an der Last) ist alles im Gleichgewicht: Die senkrechten Anteile der beiden Seilkräfte, je $${S}\,${fn(fr)}${sym}$, tragen zusammen die Gewichtskraft. Die waagerechten Anteile heben sich auf.`
const DETAIL_HANG = (sym: string, fr: TrigName) =>
  T`Senkrecht: $2\,${S}\,${fn(fr)}${sym} = ${FG}$. Der Winkel $${sym}$ liegt an der ${fr === 'sin' ? 'Waagerechten, also gehört zur senkrechten Komponente der Sinus' : 'Senkrechten, also gehört zur senkrechten Komponente der Kosinus'}. Die Last verteilt sich auf zwei Seile, jedes zieht aber schräg: Darum ist jede Seilkraft größer als die halbe Gewichtskraft.`

function hangMistake(FGv: number, u: string, FS: number) {
  return { sizes: [FGv / 2, FGv / 2] as const, caption: T`Typischer Fehler (rot): Mit $${S} = \frac{${FG}}{2} = ${qtyLatex(FGv / 2, u)}$ statt $${qtyLatex(FS, u)}$ in jedem Seil schließt sich das Krafteck nicht: Schräge Seile tragen senkrecht nur einen Teil ihrer Kraft.` }
}

export const SEIL_RULES = ['phys-zl-sin-cos', 'phys-zl-winkel-vergessen', 'phys-zl-zwei-vergessen', 'phys-zl-mal-geteilt', 'phys-zl-bogenmass']

// Stufe 1: Last in der Mitte (Seilkraft oder Gewichtskraft)
function seilTask(rng: Rng, ref: TaskRef, focus: string | undefined, ask: 'seil' | 'last', refKind: 'h' | 'v'): PhysCalc | null {
  const s = rng.pick(HANGS.filter((h) => h.refs.includes(refKind)))
  const th = rng.pick(refKind === 'h' ? s.anglesH : s.anglesV)
  const { sym, fr, text, alpha } = hangAngle(refKind, th, s.items)
  const fo = other(fr)
  const u = s.unit
  const k = UNIT_FACTOR[u]
  const t = TRIG[fr](th)
  const card = [ZERLEGEN_CARDS.seile]
  const sling = s.sling ? ({ sling: true } as const) : {}
  const given = knotDrawing({ alpha, beta: alpha, ref: refKind, angleNames: [sym, sym], names: [S, S], weight: FG, ...sling }, 'given')
  const steps: GuidedStep[] = []
  let note: string
  let FGv: number
  let FSv: number
  let result: { sym: string; value: number }
  if (ask === 'seil') {
    FGv = rng.pick(s.weights)
    FSv = FGv / (2 * t)
    note = `${s.scene} Die Gewichtskraft ${s.gen} beträgt ${forceGiven(FG, FGv, u)}; ${text}. Wie groß ist die Kraft in ${s.each}?`
    const formel = formulaStep(
      rng,
      {
        id: 'formel',
        title: 'Formel wählen',
        question: T`Welche Formel liefert die Kraft $${S}$ in ${s.each}?`,
        right: { tex: T`${S} = \frac{${FG}}{2\,${fn(fr)}${sym}}`, value: FSv },
        alts: [
          { rule: 'phys-zl-sin-cos', tex: T`${S} = \frac{${FG}}{2\,${fn(fo)}${sym}}`, value: FGv / (2 * TRIG[fo](th)) },
          { rule: 'phys-zl-winkel-vergessen', tex: T`${S} = \frac{${FG}}{2}`, value: FGv / 2 },
          { rule: 'phys-zl-zwei-vergessen', tex: T`${S} = \frac{${FG}}{${fn(fr)}${sym}}`, value: FGv / t },
          { rule: 'phys-zl-mal-geteilt', tex: T`${S} = \frac{${FG}\,${fn(fr)}${sym}}{2}`, value: (FGv * t) / 2 },
        ],
        hint: HINT_HANG(sym, fr),
        detailed: T`${DETAIL_HANG(sym, fr)} Also $${S} = \frac{${FG}}{2\,${fn(fr)}${sym}}$.`,
        cards: card,
        drawing: given,
      },
      focus,
    )
    if (!formel) return null
    steps.push(formel)
    steps.push(
      resultStep(rng, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: T`Setze ein: Wie groß ist $${S}$?`,
        sym: S,
        si: FSv * k,
        unit: u,
        wrongs: [
          { rule: 'phys-zl-sin-cos', value: (FGv / (2 * TRIG[fo](th))) * k },
          { rule: 'phys-zl-winkel-vergessen', value: (FGv / 2) * k },
          { rule: 'phys-zl-zwei-vergessen', value: (FGv / t) * k },
          { rule: 'phys-zl-mal-geteilt', value: ((FGv * t) / 2) * k },
          { rule: 'phys-zl-bogenmass', value: (FGv / (2 * RAD_TRIG[fr](th))) * k },
        ],
        hint: T`$${S} = \frac{${FG}}{2\,${fn(fr)}${sym}}$, Taschenrechner auf Grad.`,
        detailed: T`$${S} = \frac{${givenLatex(FGv, u)}}{2 \cdot ${fn(fr)} ${th}^\circ} = ${qtyLatex(FSv, u)}$.${FSv > FGv ? ' Jedes Seil zieht stärker, als die ganze Last wiegt: Je flacher die Seile, desto größer die Seilkraft.' : ''}`,
        cards: card,
        focus,
      }),
    )
    result = { sym: S, value: FSv }
  } else {
    // Seilkraft gegeben (zwei gültige Ziffern), daraus die Gewichtskraft
    FSv = two(rng.pick(s.weights) / (2 * t))
    FGv = 2 * FSv * t
    note = `${s.scene} In ${s.each} wirkt die Kraft ${forceGiven(S, FSv, u)}; ${text}. Wie groß ist die Gewichtskraft ${s.gen}?`
    const formel = formulaStep(
      rng,
      {
        id: 'formel',
        title: 'Formel wählen',
        question: T`Welche Formel liefert die Gewichtskraft $${FG}$ aus der Seilkraft?`,
        right: { tex: T`${FG} = 2\,${S}\,${fn(fr)}${sym}`, value: FGv },
        alts: [
          { rule: 'phys-zl-sin-cos', tex: T`${FG} = 2\,${S}\,${fn(fo)}${sym}`, value: 2 * FSv * TRIG[fo](th) },
          { rule: 'phys-zl-zwei-vergessen', tex: T`${FG} = ${S}\,${fn(fr)}${sym}`, value: FSv * t },
          { rule: 'phys-zl-mal-geteilt', tex: T`${FG} = \frac{2\,${S}}{${fn(fr)}${sym}}`, value: (2 * FSv) / t },
          { rule: 'phys-zl-winkel-vergessen', tex: T`${FG} = 2\,${S}`, value: 2 * FSv },
        ],
        hint: HINT_HANG(sym, fr),
        detailed: T`${DETAIL_HANG(sym, fr)} Also $${FG} = 2\,${S}\,${fn(fr)}${sym}$.`,
        cards: card,
        drawing: given,
      },
      focus,
    )
    if (!formel) return null
    steps.push(formel)
    steps.push(
      resultStep(rng, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: T`Setze ein: Wie groß ist $${FG}$?`,
        sym: FG,
        si: FGv * k,
        unit: u,
        wrongs: [
          { rule: 'phys-zl-sin-cos', value: 2 * FSv * TRIG[fo](th) * k },
          { rule: 'phys-zl-zwei-vergessen', value: FSv * t * k },
          { rule: 'phys-zl-mal-geteilt', value: ((2 * FSv) / t) * k },
          { rule: 'phys-zl-winkel-vergessen', value: 2 * FSv * k },
          { rule: 'phys-zl-bogenmass', value: 2 * FSv * RAD_TRIG[fr](th) * k },
        ],
        hint: T`$${FG} = 2\,${S}\,${fn(fr)}${sym}$, Taschenrechner auf Grad.`,
        detailed: T`$${FG} = 2 \cdot ${givenLatex(FSv, u)} \cdot ${fn(fr)} ${th}^\circ = ${qtyLatex(FGv, u)}$.`,
        cards: card,
        focus,
      }),
    )
    result = { sym: FG, value: FGv }
  }
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && SEIL_RULES.includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Last an zwei Seilen',
      note,
      steps,
      cards: card,
      answerLabel: result.sym,
      resultLatex: T`${result.sym} = ${qtyLatex(result.value, u)}`,
      resultDrawing: knotDrawing({ alpha, beta: alpha, ref: refKind, angleNames: [sym, sym], names: [S, S], weight: FG, sizes: [FSv, FSv, FGv], mistake: hangMistake(FGv, u, FSv), ...sling }, 'done'),
      resultNote: 'Seilkräfte und Gewichtskraft aneinandergelegt ergeben ein geschlossenes Krafteck: Die Last hängt in Ruhe.',
    },
    form: `zl:1:seil:${ask}:${refKind}`,
    substance: s.id,
  }
}

// Stufe 2: Seil mit Durchhang (Masse, Winkel aus den Maßen, Seilkraft)
export const DURCHHANG_RULES = ['phys-grav-masse-gewicht', 'phys-grav-mal-geteilt', 'phys-kb-masse-nicht-kg', 'phys-zl-halbe-spannweite', 'phys-zl-sin-cos', 'phys-zl-arctan-kehrwert', 'phys-vorsatz-nicht-umgerechnet', 'phys-zl-winkel-vergessen', 'phys-zl-zwei-vergessen']

function durchhangTask(rng: Rng, ref: TaskRef, focus: string | undefined, geometry: 'tan' | 'sin', fixed?: Hang): PhysCalc | null {
  const s = fixed ?? rng.pick(HANGS.filter((h) => h.gap))
  const gap = s.gap!
  const span = rng.pick(gap.spans)
  const sagRaw = rng.pick(gap.sags)
  const sag = sagRaw * UNIT_FACTOR[gap.sagUnit]
  const ratio = (2 * sag) / span
  if (ratio >= 1) return null
  const alpha = geometry === 'tan' ? atanD(ratio) : asinD(ratio)
  if (alpha < 3 || alpha > 30) return null
  const massRaw = rng.pick(s.masses)
  const m = massRaw * MASS_FACTOR[s.massUnit]
  const FGv = m * G
  const FSv = FGv / (2 * sinD(alpha))
  const card = [ZERLEGEN_CARDS.seile]
  const spanSym = geometry === 'tan' ? 'd' : 'L'
  const spanText = geometry === 'tan' ? `Die Befestigungen sind $d = ${givenLatex(span, 'm')}$ voneinander entfernt, in der Mitte hängt ${gap.line} um $h = ${givenLatex(sagRaw, gap.sagUnit)}$ durch.` : `${cap(gap.line)} ist zwischen den Befestigungen $L = ${givenLatex(span, 'm')}$ lang und hängt in der Mitte um $h = ${givenLatex(sagRaw, gap.sagUnit)}$ durch.`
  const note = `${s.scene} ${spanText} ${cap(s.the)} hat die Masse $m = ${givenLatex(massRaw, s.massUnit)}$. Wie groß ist die Kraft in ${s.each}?`
  // 1. Gewichtskraft
  const gStep = valueStep(rng, {
    id: 'gewicht',
    title: 'Gewichtskraft',
    question: T`Wie groß ist die Gewichtskraft $${FG}$ der Last?`,
    sym: FG,
    si: FGv,
    unit: 'N',
    wrongs: [
      { rule: 'phys-grav-masse-gewicht', value: m },
      { rule: 'phys-grav-mal-geteilt', value: m / G },
      ...(s.massUnit === 'g' ? [{ rule: 'phys-kb-masse-nicht-kg', value: massRaw * G }] : []),
    ],
    hint: T`$${FG} = m\,g$ mit der Masse in Kilogramm und $g = 9{,}81\,\mathrm{m/s^2}$.`,
    detailed: T`$${FG} = m\,g = ${givenLatex(m, 'kg', 4)} \cdot 9{,}81\,\mathrm{m/s^2} = ${qtyLatex(FGv, 'N')}$.`,
    cards: card,
    focus,
    drawing: sagDrawing({ geometry, alpha, spanName: spanSym, sagName: 'h' }),
  })
  // 2. Winkel aus den Maßen
  const fRight = geometry === 'tan' ? atanD : asinD
  const fComp = geometry === 'tan' ? (x: number) => 90 - atanD(x) : acosD
  const angleWrongs: Wrong[] = [
    { rule: 'phys-zl-halbe-spannweite', value: fRight(sag / span) },
    { rule: geometry === 'tan' ? 'phys-zl-arctan-kehrwert' : 'phys-zl-sin-cos', value: fComp(ratio) },
    ...(gap.sagUnit === 'cm' && (geometry === 'tan' || (2 * sagRaw) / span < 1) ? [{ rule: 'phys-vorsatz-nicht-umgerechnet', value: fRight((2 * sagRaw) / span) }] : []),
  ]
  const fName = geometry === 'tan' ? 'tan' : 'sin'
  const aStep = valueStep(rng, {
    id: 'winkel',
    title: 'Winkel',
    question: `Wie stark sind ${s.items} gegen die Waagerechte geneigt? Gesucht ist $\\alpha$.`,
    sym: T`\alpha`,
    si: alpha,
    unit: '°',
    wrongs: angleWrongs,
    hint:
      geometry === 'tan'
        ? T`Jede Seilhälfte, die halbe Spannweite und der Durchhang bilden ein rechtwinkliges Dreieck. Der Durchhang liegt dem Winkel gegenüber, die halbe Spannweite an ihm: $\tan\alpha = \frac{h}{d/2}$.`
        : T`Jede Seilhälfte ist $\frac{L}{2}$ lang und ist die Hypotenuse des rechtwinkligen Dreiecks mit dem Durchhang: $\sin\alpha = \frac{h}{L/2}$.`,
    detailed: T`$${fn(fName)}\alpha = \frac{h}{${spanSym}/2} = \frac{${givenLatex(sag, 'm', 3)}}{${givenLatex(span / 2, 'm', 3)}}$, also $\alpha = ${angleLatex(alpha)}$.${gap.sagUnit === 'cm' ? ' Den Durchhang erst in Meter umrechnen.' : ''}`,
    cards: card,
    focus,
    signed: true,
  })
  // 3. Seilkraft, auch mit Fehlern der Schritte davor
  const fWrongs: Wrong[] = [
    { rule: 'phys-zl-sin-cos', value: FGv / (2 * cosD(alpha)) },
    { rule: 'phys-zl-winkel-vergessen', value: FGv / 2 },
    { rule: 'phys-zl-zwei-vergessen', value: FGv / sinD(alpha) },
    ...gStep.kept.map((w) => ({ rule: w.rule, value: w.value / (2 * sinD(alpha)) })),
    ...aStep.kept.filter((w) => w.value > 0 && w.value < 90).map((w) => ({ rule: w.rule, value: FGv / (2 * sinD(w.value)) })),
  ]
  const fsStep = resultStep(rng, {
    id: 'seilkraft',
    title: 'Seilkraft',
    question: T`Wie groß ist die Kraft $${S}$ in ${s.each}?`,
    sym: S,
    si: FSv,
    unit: 'N',
    wrongs: fWrongs,
    hint: HINT_HANG(T`\alpha`, 'sin'),
    detailed: T`Senkrecht tragen beide Hälften zusammen die Last: $2\,${S}\sin\alpha = ${FG}$, also $${S} = \frac{${FG}}{2\sin\alpha} = \frac{${qtyLatex(FGv, 'N')}}{2 \cdot \sin ${angleLatex(alpha)}} = ${qtyLatex(FSv, 'N')}$. Jede Seilhälfte zieht stärker, als die halbe Last wiegt: Je straffer ein Seil, desto größer die Kraft darin.`,
    cards: card,
    focus,
  })
  const steps = [gStep.step, aStep.step, fsStep]
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && DURCHHANG_RULES.includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Last an zwei Seilen',
      note,
      steps,
      cards: card,
      answerLabel: S,
      resultLatex: T`${S} = ${qtyLatex(FSv, 'N')}`,
      resultDrawing: knotDrawing({ alpha, beta: alpha, ref: 'h', angleNames: [T`\alpha`, T`\alpha`], names: [S, S], weight: FG, sizes: [FSv, FSv, FGv], mistake: hangMistake(FGv, 'N', FSv) }, 'done'),
      resultNote: 'Je weniger das Seil durchhängt, desto kleiner ist der Winkel und desto größer die Seilkraft; ganz ohne Durchhang ginge es nicht.',
    },
    form: `zl:2:durchhang:${geometry}:${gap.sagUnit}`,
    substance: s.id,
  }
}

// Stufe 2: größte Last bei begrenzter Seilkraft
export const HOECHSTLAST_RULES = ['phys-zl-sin-cos', 'phys-zl-zwei-vergessen', 'phys-zl-mal-geteilt', 'phys-zl-winkel-vergessen', 'phys-zl-bogenmass', 'phys-grav-masse-gewicht', 'phys-grav-mal-geteilt']

function hoechstlastTask(rng: Rng, ref: TaskRef, focus: string | undefined, ask: 'masse' | 'gewicht', refKind: 'h' | 'v'): PhysCalc | null {
  const s = rng.pick(HANGS.filter((h) => h.limits && h.refs.includes(refKind)))
  const th = rng.pick(refKind === 'h' ? s.anglesH : s.anglesV)
  const { sym, fr, text, alpha } = hangAngle(refKind, th, s.items)
  const fo = other(fr)
  const u = s.unit
  const k = UNIT_FACTOR[u]
  const t = TRIG[fr](th)
  const Fmax = rng.pick(s.limits!)
  const FGv = 2 * Fmax * t
  const card = [ZERLEGEN_CARDS.seile]
  const SM = T`F_\mathrm{S,max}`
  const what = ask === 'masse' ? `Welche Masse darf ${s.the} höchstens haben?` : `Wie groß darf die Gewichtskraft ${s.gen} höchstens sein?`
  const note = `${s.scene} ${s.one} hält höchstens ${forceGiven(SM, Fmax, u)}; ${text}. ${what}`
  const formel = formulaStep(
    rng,
    {
      id: 'formel',
      title: 'Formel wählen',
      question: `Welche Formel liefert die größte Gewichtskraft, die ${s.items} zusammen tragen?`,
      right: { tex: T`${FG} = 2\,${SM}\,${fn(fr)}${sym}`, value: FGv },
      alts: [
        { rule: 'phys-zl-sin-cos', tex: T`${FG} = 2\,${SM}\,${fn(fo)}${sym}`, value: 2 * Fmax * TRIG[fo](th) },
        { rule: 'phys-zl-zwei-vergessen', tex: T`${FG} = ${SM}\,${fn(fr)}${sym}`, value: Fmax * t },
        { rule: 'phys-zl-mal-geteilt', tex: T`${FG} = \frac{2\,${SM}}{${fn(fr)}${sym}}`, value: (2 * Fmax) / t },
        { rule: 'phys-zl-winkel-vergessen', tex: T`${FG} = 2\,${SM}`, value: 2 * Fmax },
      ],
      hint: HINT_HANG(sym, fr),
      detailed: T`${DETAIL_HANG(sym, fr)} Mit der größten Seilkraft: $${FG} = 2\,${SM}\,${fn(fr)}${sym}$.`,
      cards: card,
      drawing: knotDrawing({ alpha, beta: alpha, ref: refKind, angleNames: [sym, sym], names: [SM, SM], weight: FG, ...(s.sling ? { sling: true as const } : {}) }, 'given'),
    },
    focus,
  )
  if (!formel) return null
  const steps: GuidedStep[] = [formel]
  const gWrongs: Wrong[] = [
    { rule: 'phys-zl-sin-cos', value: 2 * Fmax * TRIG[fo](th) * k },
    { rule: 'phys-zl-zwei-vergessen', value: Fmax * t * k },
    { rule: 'phys-zl-mal-geteilt', value: ((2 * Fmax) / t) * k },
    { rule: 'phys-zl-winkel-vergessen', value: 2 * Fmax * k },
    { rule: 'phys-zl-bogenmass', value: 2 * Fmax * RAD_TRIG[fr](th) * k },
  ]
  const gSpec: NumberSpec = {
    id: 'gewicht',
    title: 'Gewichtskraft',
    question: T`Setze ein: Wie groß ist die größte Gewichtskraft $${FG}$?`,
    sym: FG,
    si: FGv * k,
    unit: u,
    wrongs: gWrongs,
    hint: T`$${FG} = 2\,${SM}\,${fn(fr)}${sym}$, Taschenrechner auf Grad.`,
    detailed: T`$${FG} = 2 \cdot ${givenLatex(Fmax, u)} \cdot ${fn(fr)} ${th}^\circ = ${qtyLatex(FGv, u)}$.`,
    cards: card,
    focus,
  }
  const mUnit = s.massUnit === 'g' ? 'kg' : s.massUnit
  const mf = MASS_FACTOR[mUnit]
  if (ask === 'gewicht') steps.push(resultStep(rng, gSpec))
  else {
    const g = valueStep(rng, gSpec)
    steps.push(g.step)
    const m = (FGv * k) / G
    steps.push(
      resultStep(rng, {
        id: 'masse',
        title: 'Masse',
        question: `Welche Masse darf ${s.the} also höchstens haben?`,
        sym: T`m_\mathrm{max}`,
        si: m,
        unit: mUnit,
        wrongs: [
          { rule: 'phys-grav-masse-gewicht', value: FGv * k },
          { rule: 'phys-grav-mal-geteilt', value: FGv * k * G },
          ...g.kept.map((w) => ({ rule: w.rule, value: w.value / G })),
        ],
        hint: T`$m = \frac{${FG}}{g}$ mit $g = 9{,}81\,\mathrm{m/s^2}$; $\frac{\mathrm{N}}{\mathrm{m/s^2}} = \mathrm{kg}$.`,
        detailed: T`$m_\mathrm{max} = \frac{${FG}}{g} = \frac{${qtyLatex(FGv * k, 'N')}}{9{,}81\,\mathrm{m/s^2}} = ${qtyLatex(m / mf, mUnit)}$.`,
        cards: card,
        focus,
      }),
    )
  }
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && HOECHSTLAST_RULES.includes(focus) && !has(steps, focus)) return null
  const resultSym = ask === 'masse' ? T`m_\mathrm{max}` : FG
  const resultText = ask === 'masse' ? T`m_\mathrm{max} = ${qtyLatex((FGv * k) / G / mf, mUnit)}` : T`${FG} = ${qtyLatex(FGv, u)}`
  return {
    task: {
      ref,
      instruction: 'Last an zwei Seilen',
      note,
      steps,
      cards: card,
      answerLabel: resultSym,
      resultLatex: resultText,
      resultDrawing: knotDrawing({ alpha, beta: alpha, ref: refKind, angleNames: [sym, sym], names: [SM, SM], weight: FG, sizes: [Fmax, Fmax, FGv], mistake: hangMistake(FGv, u, Fmax), ...(s.sling ? { sling: true as const } : {}) }, 'done'),
      resultNote: 'Bei der größten Last ziehen beide Seile mit ihrer größten Kraft; das Krafteck schließt sich gerade noch.',
    },
    form: `zl:2:hoechstlast:${ask}:${refKind}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Stufe 3: zwei verschieden geneigte Seile

type Uneven = {
  readonly id: string
  readonly scene: string
  readonly the: string
  readonly massUnit: 'kg' | 't'
  readonly masses: readonly number[]
  // Seile oder Ketten
  readonly rope: 'Seil' | 'Kette'
}

export const UNEVENS: readonly Uneven[] = [
  { id: 'werkstattlampe', scene: 'Eine Werkstattlampe hängt an einem Knoten, von dem zwei Seile schräg nach oben zur Decke führen: Seil 1 nach links, Seil 2 nach rechts.', the: 'die Lampe', massUnit: 'kg', masses: [8, 10, 12, 15], rope: 'Seil' },
  { id: 'blumenampel', scene: 'Eine Blumenampel hängt an zwei Ketten, die zu zwei Haken an der Decke führen: Kette 1 nach links, Kette 2 nach rechts.', the: 'die Blumenampel', massUnit: 'kg', masses: [4, 5, 6, 8], rope: 'Kette' },
  { id: 'lautsprecher', scene: 'Ein Lautsprecher hängt in einer Halle an zwei Seilen, die zu zwei Trägern führen: Seil 1 nach links, Seil 2 nach rechts.', the: 'der Lautsprecher', massUnit: 'kg', masses: [30, 40, 45, 60], rope: 'Seil' },
  { id: 'ladenschild', scene: 'Ein Ladenschild hängt an zwei Drahtseilen, die zu zwei Haken an der Hauswand führen: Seil 1 nach links, Seil 2 nach rechts.', the: 'das Schild', massUnit: 'kg', masses: [15, 18, 20, 25], rope: 'Seil' },
  { id: 'ampel', scene: 'Eine Ampel hängt an zwei Seilen zwischen zwei verschieden hohen Masten: Seil 1 führt nach links, Seil 2 nach rechts.', the: 'die Ampel', massUnit: 'kg', masses: [20, 25, 30, 35], rope: 'Seil' },
  { id: 'glocke', scene: 'Eine Glocke hängt in einem Turm an einem Ring, von dem zwei Ketten zu zwei Balken führen: Kette 1 nach links, Kette 2 nach rechts.', the: 'die Glocke', massUnit: 'kg', masses: [250, 400, 500, 800], rope: 'Kette' },
]

export const UNSYM_RULES = ['phys-zl-sin-cos', 'phys-zl-vorzeichen', 'phys-zl-gegebene-kraft-vergessen', 'phys-zl-seile-vertauscht', 'phys-zl-gleich-angenommen', 'phys-grav-masse-gewicht', 'phys-zl-bogenmass']

const twoLines = (a: string, b: string) => T`$\begin{aligned} ${a} \\ ${b} \end{aligned}$`

function unsymTask(rng: Rng, ref: TaskRef, focus: string | undefined, asked: 1 | 2): PhysCalc | null {
  const s = rng.pick(UNEVENS)
  const a = 5 * rng.int(3, 15)
  const b = 5 * rng.int(3, 15)
  if (Math.abs(a - b) < 10 || a + b > 150) return null
  const massRaw = rng.pick(s.masses)
  const m = massRaw * MASS_FACTOR[s.massUnit]
  const FGv = m * G
  const den = sinD(a + b)
  const F1 = (FGv * cosD(b)) / den
  const F2 = (FGv * cosD(a)) / den
  const Fk = asked === 1 ? F1 : F2
  // gefragtes Seil: Winkel des eigenen und des anderen Seils
  const own = asked === 1 ? T`\alpha` : T`\beta`
  const otherA = asked === 1 ? T`\beta` : T`\alpha`
  const ownD = asked === 1 ? a : b
  const otherD = asked === 1 ? b : a
  const name = `F_${asked}`
  const u = FGv >= 1e4 ? 'kN' : 'N'
  const k = UNIT_FACTOR[u]
  const card = [ZERLEGEN_CARDS.seile]
  const note = `${s.scene} ${s.rope} 1 ist um ${angleGiven(T`\alpha`, a)}, ${s.rope} 2 um ${angleGiven(T`\beta`, b)} gegen die Waagerechte geneigt; ${s.the} hat die Masse $m = ${givenLatex(massRaw, s.massUnit)}$. Wie groß ist die Kraft $${name}$ in ${s.rope} ${asked}?`
  const ansatz: GuidedStep = {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Der Knoten ist in Ruhe. Welche beiden Gleichungen gelten ($x$ nach rechts, $y$ nach oben)?`,
    choices: textChoices(
      rng,
      twoLines(T`x\colon\ & F_2\cos\beta - F_1\cos\alpha = 0`, T`y\colon\ & F_1\sin\alpha + F_2\sin\beta - ${FG} = 0`),
      [
        { rule: 'phys-zl-sin-cos', content: twoLines(T`x\colon\ & F_2\sin\beta - F_1\sin\alpha = 0`, T`y\colon\ & F_1\cos\alpha + F_2\cos\beta - ${FG} = 0`) },
        { rule: 'phys-zl-vorzeichen', content: twoLines(T`x\colon\ & F_1\cos\alpha + F_2\cos\beta = 0`, T`y\colon\ & F_1\sin\alpha + F_2\sin\beta - ${FG} = 0`) },
        { rule: 'phys-zl-gegebene-kraft-vergessen', content: twoLines(T`x\colon\ & F_2\cos\beta - F_1\cos\alpha = 0`, T`y\colon\ & F_1\sin\alpha + F_2\sin\beta = 0`) },
      ],
      focus,
    ),
    hint: 'Freikörperbild des Knotens: Seil 1 zieht nach links oben, Seil 2 nach rechts oben, die Last nach unten. Im Gleichgewicht ist die Summe der waagerechten und die der senkrechten Komponenten je $0$.',
    explanation: {
      detailed: T`Waagerecht: Seil 2 zieht mit $F_2\cos\beta$ nach rechts, Seil 1 mit $F_1\cos\alpha$ nach links, also $F_2\cos\beta - F_1\cos\alpha = 0$. Senkrecht: Beide Seile ziehen mit $F_1\sin\alpha$ und $F_2\sin\beta$ nach oben, die Gewichtskraft nach unten: $F_1\sin\alpha + F_2\sin\beta - ${FG} = 0$. Die Winkel liegen an der Waagerechten, darum Kosinus für $x$, Sinus für $y$.`,
      short: 'Summe waagerecht und senkrecht je $0$.',
    },
    established: T`F_2\cos\beta = F_1\cos\alpha,\ F_1\sin\alpha + F_2\sin\beta = ${FG}`,
    cards: card,
    drawing: knotDrawing({ alpha: a, beta: b, ref: 'h', angleNames: [T`\alpha`, T`\beta`], names: ['F_1', 'F_2'], weight: FG }, 'given'),
  }
  const right = T`${name} = \frac{${FG}\cos${otherA}}{\sin(\alpha + \beta)}`
  const formel = formulaStep(
    rng,
    {
      id: 'formel',
      title: 'Allgemein lösen',
      question: T`Löse die beiden Gleichungen allgemein: Welcher Ausdruck gilt für $${name}$?`,
      right: { tex: right, value: Fk },
      alts: [
        { rule: 'phys-zl-seile-vertauscht', tex: T`${name} = \frac{${FG}\cos${own}}{\sin(\alpha + \beta)}`, value: (FGv * cosD(ownD)) / den },
        { rule: 'phys-zl-gleich-angenommen', tex: T`${name} = \frac{${FG}}{\sin\alpha + \sin\beta}`, value: FGv / (sinD(a) + sinD(b)) },
        { rule: 'phys-zl-sin-cos', tex: T`${name} = \frac{${FG}\sin${otherA}}{\sin(\alpha + \beta)}`, value: (FGv * sinD(otherD)) / den },
      ],
      hint: T`Aus der $x$-Gleichung eine Kraft durch die andere ausdrücken und in die $y$-Gleichung einsetzen. Dabei hilft $\sin\alpha\cos\beta + \cos\alpha\sin\beta = \sin(\alpha + \beta)$.`,
      detailed: T`Aus $x$: $F_2 = F_1\,\frac{\cos\alpha}{\cos\beta}$. In $y$ eingesetzt: $F_1\,\frac{\sin\alpha\cos\beta + \cos\alpha\sin\beta}{\cos\beta} = ${FG}$, also $F_1 = \frac{${FG}\cos\beta}{\sin(\alpha + \beta)}$ und ebenso $F_2 = \frac{${FG}\cos\alpha}{\sin(\alpha + \beta)}$. Im Zähler steht der Kosinus des **anderen** Seils: Das steilere Seil trägt mehr. Probe: Für $\alpha = \beta$ kommt $\frac{${FG}}{2\sin\alpha}$ heraus.`,
      cards: card,
    },
    focus,
  )
  if (!formel) return null
  const zahl = resultStep(rng, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${name}$?`,
    sym: name,
    si: Fk,
    unit: u,
    wrongs: [
      { rule: 'phys-zl-seile-vertauscht', value: (FGv * cosD(ownD)) / den },
      { rule: 'phys-zl-gleich-angenommen', value: FGv / (sinD(a) + sinD(b)) },
      { rule: 'phys-zl-sin-cos', value: (FGv * sinD(otherD)) / den },
      { rule: 'phys-grav-masse-gewicht', value: (m * cosD(otherD)) / den },
      { rule: 'phys-zl-bogenmass', value: (FGv * Math.cos(otherD)) / Math.sin(a + b) },
    ],
    hint: T`Erst $${FG} = m\,g$ (Masse in Kilogramm), dann in $${right}$ einsetzen.`,
    detailed: T`$${FG} = ${givenLatex(m, 'kg', 4)} \cdot 9{,}81\,\mathrm{m/s^2} = ${qtyLatex(FGv / k, u)}$, also $${name} = \frac{${qtyLatex(FGv / k, u)} \cdot \cos ${otherD}^\circ}{\sin ${a + b}^\circ} = ${qtyLatex(Fk / k, u)}$.`,
    cards: card,
    focus,
  })
  const steps = [ansatz, formel, zahl]
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && UNSYM_RULES.includes(focus) && !has(steps, focus)) return null
  const vertauscht = [(FGv * cosD(a)) / den, (FGv * cosD(b)) / den] as const
  const steeper = ownD > otherD ? 'steil' : 'flach'
  return {
    task: {
      ref,
      instruction: 'Last an zwei Seilen',
      note,
      steps,
      cards: card,
      answerLabel: name,
      resultLatex: T`${name} = ${qtyLatex(Fk / k, u)}`,
      resultDrawing: knotDrawing(
        {
          alpha: a,
          beta: b,
          ref: 'h',
          angleNames: [T`\alpha`, T`\beta`],
          names: ['F_1', 'F_2'],
          weight: FG,
          sizes: [F1, F2, FGv],
          mistake: { sizes: vertauscht, caption: T`Typischer Fehler (rot): Mit vertauschten Winkeln schließt sich das Krafteck nicht; es bleibt eine Lücke. Das steilere Seil trägt mehr.` },
        },
        'done',
      ),
      resultNote: `Das steilere Seil trägt den größeren Teil der Last.`,
    },
    form: `zl:3:unsym:${asked}:${steeper}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Stufe 3: eine Kraft in zwei Richtungen zerlegen

type Tow = {
  readonly id: string
  readonly unit: 'N' | 'kN'
  readonly totals: readonly number[]
  // Text mit {F} (gesamte Kraft geradeaus) und {ANG} (Winkel der beiden Seile)
  readonly text: string
  // wer an Seil 1 bzw. 2 zieht (Nominativ, für die Frage)
  readonly who: readonly [string, string]
}

export const TOWS: readonly Tow[] = [
  { id: 'frachter', unit: 'kN', totals: [40, 50, 60, 75, 80], text: 'Ein Frachter soll mit der Kraft {F} genau geradeaus gezogen werden. Zwei Schlepper ziehen zu beiden Seiten: {ANG}.', who: ['Schlepper 1', 'Schlepper 2'] },
  { id: 'treidelkahn', unit: 'N', totals: [1500, 1800, 2000, 2400, 2500], text: 'Ein Lastkahn soll mit der Kraft {F} genau in der Mitte des Kanals entlanggezogen werden. Zwei Pferde ziehen an den beiden Ufern: {ANG}.', who: ['Pferd 1', 'Pferd 2'] },
  { id: 'baumstamm', unit: 'kN', totals: [10, 12, 15, 18, 20], text: 'Ein Baumstamm soll mit der Kraft {F} genau geradeaus aus einer Schneise gezogen werden. Zwei Traktoren ziehen schräg von beiden Seiten: {ANG}.', who: ['Traktor 1', 'Traktor 2'] },
  { id: 'maschine', unit: 'kN', totals: [5, 6, 8, 9, 10], text: 'Eine Maschine soll mit der Kraft {F} genau geradeaus in eine Halle gezogen werden. Zwei Seilwinden ziehen schräg von beiden Seiten: {ANG}.', who: ['Winde 1', 'Winde 2'] },
  { id: 'handwagen', unit: 'N', totals: [150, 180, 200, 240, 250], text: 'Ein schwerer Handwagen soll mit der Kraft {F} genau geradeaus gezogen werden. Zwei Personen ziehen an zwei Seilen schräg nach links und rechts: {ANG}.', who: ['Person 1', 'Person 2'] },
]

export const SCHLEPPER_RULES = ['phys-zl-sin-cos', 'phys-zl-vorzeichen', 'phys-zl-gegebene-kraft-vergessen', 'phys-zl-seile-vertauscht', 'phys-zl-gleich-angenommen', 'phys-zl-bogenmass']

function schlepperTask(rng: Rng, ref: TaskRef, focus: string | undefined, asked: 1 | 2): PhysCalc | null {
  const s = rng.pick(TOWS)
  const a = 5 * rng.int(3, 12)
  const b = 5 * rng.int(3, 12)
  if (Math.abs(a - b) < 10) return null
  const F = rng.pick(s.totals)
  const u = s.unit
  const k = UNIT_FACTOR[u]
  const den = sinD(a + b)
  const F1 = (F * sinD(b)) / den
  const F2 = (F * sinD(a)) / den
  const Fk = asked === 1 ? F1 : F2
  const name = `F_${asked}`
  const own = asked === 1 ? T`\alpha` : T`\beta`
  const otherA = asked === 1 ? T`\beta` : T`\alpha`
  const ownD = asked === 1 ? a : b
  const otherD = asked === 1 ? b : a
  const card = [ZERLEGEN_CARDS.seile]
  const ang = `Seil 1 ist um ${angleGiven(T`\alpha`, a)} nach links, Seil 2 um ${angleGiven(T`\beta`, b)} nach rechts gegen die Fahrtrichtung gedreht`
  const note = `${s.text.replace('{F}', forceGiven('F', F, u)).replace('{ANG}', ang)} Mit welcher Kraft $${name}$ muss ${s.who[asked - 1]} ziehen?`
  const ansatz: GuidedStep = {
    id: 'ansatz',
    title: 'Ansatz',
    question: 'Die beiden Seilkräfte sollen zusammen genau die Kraft $F$ in Fahrtrichtung ergeben. Welche beiden Gleichungen gelten (längs und quer zur Fahrt)?',
    choices: textChoices(
      rng,
      twoLines(T`\text{längs:}\ & F_1\cos\alpha + F_2\cos\beta = F`, T`\text{quer:}\ & F_1\sin\alpha - F_2\sin\beta = 0`),
      [
        { rule: 'phys-zl-sin-cos', content: twoLines(T`\text{längs:}\ & F_1\sin\alpha + F_2\sin\beta = F`, T`\text{quer:}\ & F_1\cos\alpha - F_2\cos\beta = 0`) },
        { rule: 'phys-zl-vorzeichen', content: twoLines(T`\text{längs:}\ & F_1\cos\alpha + F_2\cos\beta = F`, T`\text{quer:}\ & F_1\sin\alpha + F_2\sin\beta = 0`) },
        { rule: 'phys-zl-gegebene-kraft-vergessen', content: twoLines(T`\text{längs:}\ & F_1\cos\alpha + F_2\cos\beta = 0`, T`\text{quer:}\ & F_1\sin\alpha - F_2\sin\beta = 0`) },
      ],
      focus,
    ),
    hint: 'Zerlege beide Seilkräfte längs und quer zur Fahrtrichtung. Längs sollen sie zusammen $F$ ergeben, quer dürfen sie nichts übrig lassen.',
    explanation: {
      detailed: T`Längs der Fahrt ziehen beide nach vorn: $F_1\cos\alpha + F_2\cos\beta = F$. Quer zieht Seil 1 nach links, Seil 2 nach rechts; das muss sich aufheben: $F_1\sin\alpha - F_2\sin\beta = 0$. Die Winkel liegen an der Fahrtrichtung, darum Kosinus längs, Sinus quer.`,
      short: 'Längs zusammen $F$, quer $0$.',
    },
    established: T`F_1\cos\alpha + F_2\cos\beta = F,\ F_1\sin\alpha = F_2\sin\beta`,
    cards: card,
    drawing: towDrawing({ alpha: a, beta: b, names: ['F_1', 'F_2'], total: 'F' }, 'given'),
  }
  const right = T`${name} = \frac{F\sin${otherA}}{\sin(\alpha + \beta)}`
  const formel = formulaStep(
    rng,
    {
      id: 'formel',
      title: 'Allgemein lösen',
      question: T`Löse die beiden Gleichungen allgemein: Welcher Ausdruck gilt für $${name}$?`,
      right: { tex: right, value: Fk },
      alts: [
        { rule: 'phys-zl-seile-vertauscht', tex: T`${name} = \frac{F\sin${own}}{\sin(\alpha + \beta)}`, value: (F * sinD(ownD)) / den },
        { rule: 'phys-zl-gleich-angenommen', tex: T`${name} = \frac{F}{\cos\alpha + \cos\beta}`, value: F / (cosD(a) + cosD(b)) },
        { rule: 'phys-zl-sin-cos', tex: T`${name} = \frac{F\cos${otherA}}{\sin(\alpha + \beta)}`, value: (F * cosD(otherD)) / den },
      ],
      hint: T`Aus „quer“ eine Seilkraft durch die andere ausdrücken und in „längs“ einsetzen; $\sin\alpha\cos\beta + \cos\alpha\sin\beta = \sin(\alpha + \beta)$.`,
      detailed: T`Aus „quer“: $F_2 = F_1\,\frac{\sin\alpha}{\sin\beta}$. In „längs“: $F_1\,\frac{\cos\alpha\sin\beta + \sin\alpha\cos\beta}{\sin\beta} = F$, also $F_1 = \frac{F\sin\beta}{\sin(\alpha + \beta)}$ und $F_2 = \frac{F\sin\alpha}{\sin(\alpha + \beta)}$. Im Zähler steht der Sinus des **anderen** Winkels: Das Seil näher an der Fahrtrichtung zieht stärker.`,
      cards: card,
    },
    focus,
  )
  if (!formel) return null
  const zahl = resultStep(rng, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${name}$?`,
    sym: name,
    si: Fk * k,
    unit: u,
    wrongs: [
      { rule: 'phys-zl-seile-vertauscht', value: ((F * sinD(ownD)) / den) * k },
      { rule: 'phys-zl-gleich-angenommen', value: (F / (cosD(a) + cosD(b))) * k },
      { rule: 'phys-zl-sin-cos', value: ((F * cosD(otherD)) / den) * k },
      { rule: 'phys-zl-bogenmass', value: ((F * Math.sin(otherD)) / Math.sin(a + b)) * k },
    ],
    hint: T`$${right}$, Taschenrechner auf Grad.`,
    detailed: T`$${name} = \frac{${givenLatex(F, u)} \cdot \sin ${otherD}^\circ}{\sin ${a + b}^\circ} = ${qtyLatex(Fk, u)}$.`,
    cards: card,
    focus,
  })
  const steps = [ansatz, formel, zahl]
  if (steps.some((st) => st.choices.length < 3)) return null
  if (focus && SCHLEPPER_RULES.includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Kraft zerlegen',
      note,
      steps,
      cards: card,
      answerLabel: name,
      resultLatex: T`${name} = ${qtyLatex(Fk, u)}`,
      resultDrawing: towDrawing({ alpha: a, beta: b, names: ['F_1', 'F_2'], total: 'F', sizes: [F1, F2, F] }, 'done'),
      resultNote: 'Das Seil, das näher an der Fahrtrichtung liegt, muss stärker ziehen.',
    },
    form: `zl:3:schlepper:${asked}:${ownD < otherD ? 'nah' : 'weit'}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Rechenart „seilkraefte“: Auswahl

type SVariant = 'seil-h' | 'seil-v' | 'last-h' | 'last-v' | 'durchhang' | 'hoechstlast' | 'unsym' | 'schlepper'
// in Stufe 1 die Winkel gegen die Waagerechte öfter: Dort gibt es mehr Situationen
const S_VARIANTS: Readonly<Record<1 | 2 | 3, readonly SVariant[]>> = { 1: ['seil-h', 'seil-h', 'seil-v', 'last-h', 'last-h', 'last-v'], 2: ['durchhang', 'hoechstlast'], 3: ['unsym', 'schlepper'] }
const S_VARIANT_RULES: Readonly<Record<SVariant, readonly string[]>> = {
  'seil-h': SEIL_RULES,
  'seil-v': SEIL_RULES,
  'last-h': SEIL_RULES,
  'last-v': SEIL_RULES,
  durchhang: DURCHHANG_RULES,
  hoechstlast: HOECHSTLAST_RULES,
  unsym: UNSYM_RULES,
  schlepper: SCHLEPPER_RULES,
}
export const SEILKRAEFTE_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: unique(S_VARIANTS[1].map((v) => S_VARIANT_RULES[v])),
  2: unique(S_VARIANTS[2].map((v) => S_VARIANT_RULES[v])),
  3: unique(S_VARIANTS[3].map((v) => S_VARIANT_RULES[v])),
  4: [],
  5: [],
}

function seilkraefteTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const lv = (level >= 3 ? 3 : level) as 1 | 2 | 3
  const own = focus !== undefined && SEILKRAEFTE_LEVEL_RULES[lv].includes(focus)
  const variants = S_VARIANTS[lv].filter((v) => !own || S_VARIANT_RULES[v].includes(focus))
  const variant = variants.find((v) => v === sub) ?? rng.pick(variants)
  const hang = focus ? undefined : rng.pick(HANGS.filter((h) => h.gap))
  return retry(() => {
    if (variant === 'seil-h' || variant === 'seil-v' || variant === 'last-h' || variant === 'last-v') {
      const [ask, refKind] = variant.split('-') as ['seil' | 'last', 'h' | 'v']
      return seilTask(rng, ref, focus, ask, refKind)
    }
    if (variant === 'durchhang') return durchhangTask(rng, ref, focus, rng.pick(['tan', 'sin'] as const), hang)
    if (variant === 'hoechstlast') return hoechstlastTask(rng, ref, focus, rng.pick(['masse', 'gewicht'] as const), rng.pick(['h', 'v'] as const))
    if (variant === 'unsym') return unsymTask(rng, ref, focus, rng.pick([1, 2] as const))
    return schlepperTask(rng, ref, focus, rng.pick([1, 2] as const))
  })
}

// ================================================================ Rechenarten

export const ZERLEGEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'resultierende',
    part: ZERLEGEN_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([RESULTIERENDE_LEVEL_RULES[1], RESULTIERENDE_LEVEL_RULES[2], RESULTIERENDE_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => resultierendeTask(level, rng, ref, focus),
    example: (level, rng, sub) => resultierendeTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'seilkraefte',
    part: ZERLEGEN_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([SEILKRAEFTE_LEVEL_RULES[1], SEILKRAEFTE_LEVEL_RULES[2], SEILKRAEFTE_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => seilkraefteTask(level, rng, ref, focus),
    example: (level, rng, sub) => seilkraefteTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]

