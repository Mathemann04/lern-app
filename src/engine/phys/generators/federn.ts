import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type ForceFigure, G } from '../forces.ts'
import { numLatex, plainLatex, ratOf, sig3 } from '../gravity.ts'
import { unitTex } from '../motion.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { D_GES, FF_TEX, FG_TEX, type KennPoint, type SpringStage, kennGraph, meterFigure, pullFigure, stackFigure } from '../springs.ts'
import { type Wrong, textChoices } from './gleichfoermig.ts'
import { type PhysCalc, type PhysGenerator, physChoices } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3b-3), Baustein „Federn“ (Id „federn“; docs/PHYSIK.md, „Kräfte“: Hookesches Gesetz, Kennlinie,
// parallel und in Reihe, Ersatzfeder, an beiden Enden gezogen). Zwei Rechenarten, beide auch frei:
// - „feder“ (eine Feder): Grundlagen F = D x nach Kraft, Auslenkung oder Federkonstante (mit Einheiten wie N/cm, mm). Vertiefung mit
//   angehängter Masse, Länge der Feder (gedehnt, zusammengedrückt, Federkonstante aus zwei Längen), Kennlinie ablesen, Gummi oder
//   Feder an beiden Enden gezogen. Klausurniveau Messreihe (Federkonstante, Länge ohne Last, Vorhersage), Kraftmesser zwischen zwei
//   Lasten über Rollen, Kennlinien zweier Federn mit Ersatzfeder.
// - „ersatzfeder“ (mehrere Federn): Grundlagen Federkonstante der Ersatzfeder parallel bzw. in Reihe, zwei gleiche Federn. Vertiefung
//   mit Last (Auslenkung, Kraft je Feder bzw. Auslenkung einer Feder), n gleiche Federn. Klausurniveau gemischte Anordnung (Labor,
//   Auto mit Feder und Reifen an vier Rädern), Feder zerschneiden, zweite Feder auslegen (allgemein lösen, Grenzfall).
// Bild „Ersatzfeder“ (phys/springs.ts): in den Schritten die entspannten Federn mit ihren Namen, beim Ergebnis gedehnt mit allen
// Kräften, der Ersatzfeder daneben und „Last anhängen“; Kennlinie als Diagramm (task.graph bzw. task.resultGraph).

const T = String.raw
export const FEDERN_PART = 'federn'
export const FEDERN_CARDS = {
  hooke: 'phys-hooke',
  kennlinie: 'phys-kennlinie',
  enden: 'phys-feder-enden',
  ersatz: 'phys-ersatzfeder',
} as const
const C = FEDERN_CARDS
const G_TEXT = T`Rechne mit $g = 9{,}81\,\mathrm{m/s^2}$.`
const NO_MASS = 'Die Masse der Federn kannst du vernachlässigen.'

// ---------------------------------------------------------------- Zahlen und Antworten

type DUnit = 'N/m' | 'N/cm' | 'N/mm'
type XUnit = 'cm' | 'mm'
type Kind = 'N' | 'kN' | DUnit | XUnit | 'kg' | 'g'
const FACTOR: Readonly<Record<Kind, number>> = { N: 1, kN: 1000, 'N/m': 1, 'N/cm': 100, 'N/mm': 1000, cm: 0.01, mm: 0.001, kg: 1, g: 0.001 }
const OPTIONS: Readonly<Record<Kind, readonly string[]>> = {
  N: ['N', 'kN', 'N/m'],
  kN: ['kN', 'N', 'N/m'],
  'N/m': ['N/m', 'N/cm', 'N'],
  'N/cm': ['N/cm', 'N/m', 'N'],
  'N/mm': ['N/mm', 'N/m', 'N'],
  cm: ['cm', 'mm', 'm'],
  mm: ['mm', 'cm', 'm'],
  kg: ['kg', 'g', 'N'],
  g: ['g', 'kg', 'N'],
}
const forceKind = (newton: number): Kind => (newton >= 1e4 ? 'kN' : 'N')
// Wert in SI, angezeigt in der Einheit k mit drei gültigen Ziffern
const fq = (si: number, k: Kind) => T`${numLatex(si / FACTOR[k])}\,${unitTex(k)}`
// gegebene Zahl, wie sie im Text steht
const given = (x: number, u: string) => T`${plainLatex(x)}\,${unitTex(u)}`
// gegebene Kraft: ab 1000 N in kN
const givenForce = (newton: number) => (newton >= 1000 ? given(newton / 1000, 'kN') : given(newton, 'N'))
const numText = (x: number) => numLatex(x).replace('{,}', ',')

type Ctx = { readonly rng: Rng; readonly focus: string | undefined }

// Text zu „$m\,g$ geteilt statt mal“ (Fehler phys-kb-mal-geteilt bei der Gewichtskraft, auch weitergerechnet)
const WEIGHT_DIVIDED = {
  detailed: T`Die Gewichtskraft ist Masse **mal** Fallbeschleunigung, wie $F = m\,a$ mit $a = g$. Geteilt käme $\mathrm{kg}/(\mathrm{m/s^2})$ heraus, keine Kraft.`,
  short: 'Gewichtskraft: Masse mal g.',
}

type ValueSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly sym: string
  // Wert in SI, angezeigt in kind
  readonly si: number
  readonly kind: Kind
  // falsche Werte in SI
  readonly wrongs: readonly Wrong[]
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly forces?: ForceFigure
  // Zahl für den freien Modus (letzter Schritt)
  readonly free?: boolean
}

// Schritt mit einer Zahl: falsche Werte mindestens 6 % neben der Lösung und 3 % auseinander (am größeren Wert gemessen, nur
// positive); kept: falsche Werte, die als Antwort dastehen (nur sie rechnen spätere Schritte weiter)
function valueStep(c: Ctx, o: ValueSpec): { step: GuidedStep; kept: Wrong[] } {
  const k = FACTOR[o.kind]
  const show = (si: number) => T`${o.sym} = ${fq(si, o.kind)}`
  const shownOf = (si: number) => sig3(si / k)
  const far = (a: number, b: number, share: number) => Math.abs(shownOf(a) - shownOf(b)) >= share * Math.max(Math.abs(shownOf(a)), Math.abs(shownOf(b)))
  const kept: Wrong[] = []
  for (const w of o.wrongs) {
    if (!Number.isFinite(w.value) || !(w.value > 0)) continue
    if (far(w.value, o.si, 0.06) && kept.every((x) => far(w.value, x.value, 0.03))) kept.push(w)
  }
  const choices = physChoices(
    c.rng,
    { key: show(o.si), content: `$${show(o.si)}$` },
    kept.map((w) => ({ rule: w.rule, key: show(w.value), content: `$${show(w.value)}$`, value: ratOf(w.value / k) })),
    c.focus,
  )
  const shown = kept.filter((w) => choices.some((ch) => ch.errorRuleId === w.rule && ch.content === `$${show(w.value)}$`))
  // „mal und geteilt verwechselt“ (F = m a) kommt hier nur von der Gewichtskraft: eigener Text (der allgemeine sagt „Faktor gesucht“)
  const fitted = choices.map((ch) => (ch.errorRuleId === 'phys-kb-mal-geteilt' ? { ...ch, whyWrong: WEIGHT_DIVIDED } : ch))
  const numeric = o.free
    ? physNumeric(
        ratOf(o.si / k),
        kept.map((w) => ({ rule: w.rule, value: ratOf(w.value / k) })),
        unitTex(o.kind),
        { units: unitChoices(o.kind, OPTIONS[o.kind]) },
      )
    : undefined
  return {
    step: {
      id: o.id,
      title: o.title,
      question: o.question,
      choices: fitted,
      hint: o.hint,
      explanation: { detailed: o.detailed, short: `$${show(o.si)}$` },
      established: show(o.si),
      cards: [...o.cards],
      ...(numeric ? { numeric } : {}),
      ...(o.forces ? { forces: o.forces } : {}),
    },
    kept: shown,
  }
}

type Q = Readonly<Record<string, number>>
type Fx = { readonly tex: string; readonly f: (q: Q) => number }
type AltFx = Fx & { readonly rule: string }
const alike = (a: number, b: number) => Math.abs(a - b) <= 0.01 * Math.max(Math.abs(a), Math.abs(b), 1e-300)

// Formel wählen: falsche nur, wo sie mit den Werten der Aufgabe etwas anderes (Positives) ergeben; shown: falsche, die dastehen
function formulaStep(c: Ctx, o: { id: string; title: string; question: string; right: Fx; alts: readonly AltFx[]; q: Q; hint: string; detailed: string; cards: readonly string[]; forces?: ForceFigure }): { step: GuidedStep; shown: Wrong[] } {
  const r = o.right.f(o.q)
  const kept = o.alts.filter((a) => Number.isFinite(a.f(o.q)) && a.f(o.q) > 0 && !alike(a.f(o.q), r))
  const choices = textChoices(c.rng, `$${o.right.tex}$`, kept.map((a) => ({ rule: a.rule, content: `$${a.tex}$` })), c.focus)
  const shown = kept.filter((a) => choices.some((ch) => ch.content === `$${a.tex}$`)).map((a) => ({ rule: a.rule, value: a.f(o.q) }))
  return {
    step: {
      id: o.id,
      title: o.title,
      question: o.question,
      choices,
      hint: o.hint,
      explanation: { detailed: o.detailed, short: `$${o.right.tex}$` },
      established: o.right.tex,
      cards: [...o.cards],
      ...(o.forces ? { forces: o.forces } : {}),
    },
    shown,
  }
}

// Auswahl aus Gleichungen oder Sätzen ohne Wert (Ansatz, Entscheidung, Grenzfall): jede falsche steht da
function textStep(c: Ctx, o: { id: string; title: string; question: string; right: string; wrong: readonly { rule: string; content: string }[]; hint: string; detailed: string; cards: readonly string[]; forces?: ForceFigure; formula?: boolean; established?: string }): GuidedStep {
  const wrap = (s: string) => (o.formula === false ? s : `$${s}$`)
  const established = o.established ?? (o.formula === false ? undefined : o.right)
  return {
    id: o.id,
    title: o.title,
    question: o.question,
    choices: textChoices(c.rng, wrap(o.right), o.wrong.map((w) => ({ rule: w.rule, content: wrap(w.content) })), c.focus),
    hint: o.hint,
    explanation: { detailed: o.detailed, short: wrap(o.right) },
    ...(established ? { established } : {}),
    cards: [...o.cards],
    ...(o.forces ? { forces: o.forces } : {}),
  }
}

// Rückfragen statt der allgemeinen Erklärungen einzelner Fehler, wo diese die Antwort des Schritts nennten
function withAsked(step: GuidedStep, asked: Readonly<Record<string, { detailed: string; short: string }>>): GuidedStep {
  return { ...step, choices: step.choices.map((ch) => (ch.errorRuleId && asked[ch.errorRuleId] ? { ...ch, whyWrong: asked[ch.errorRuleId] } : ch)) }
}

const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((ch) => ch.errorRuleId === rule))
const ok = (steps: readonly GuidedStep[]) => steps.every((st) => st.choices.length >= 3)
// fertig, wenn jeder Schritt drei Antworten hat und der geübte Fehler dasteht (falls er zur Variante gehört)
const usable = (steps: readonly GuidedStep[], focus: string | undefined, rules: readonly string[]) => ok(steps) && !(focus && rules.includes(focus) && !has(steps, focus))

function attempt(make: () => PhysCalc | null, tries = 160): PhysCalc | null {
  for (let i = 0; i < tries; i++) {
    const calc = make()
    if (calc) return calc
  }
  return null
}
const unique = (lists: readonly (readonly string[])[]) => [...new Set(lists.flat())]
const levelRules = <V extends string>(variants: Readonly<Record<1 | 2 | 3, readonly V[]>>, rules: Readonly<Record<V, readonly string[]>>): Readonly<Record<Level, readonly string[]>> => ({
  1: unique(variants[1].map((v) => rules[v])),
  2: unique(variants[2].map((v) => rules[v])),
  3: unique(variants[3].map((v) => rules[v])),
  4: [],
  5: [],
})
// Formelfehler, die im Schritt davor dastanden, mit eigenem Wert: gerechnet mit den Zahlen, wie sie in der Aufgabe stehen (so verrechnet
// man sich wirklich; in SI gerechnet kämen bei N/mm oder cm absurd kleine Werte heraus)
const shownAs = (shown: readonly Wrong[], values: Readonly<Record<string, number>>): Wrong[] => shown.flatMap((w) => (w.rule in values ? [{ rule: w.rule, value: values[w.rule] }] : []))
// weitergerechnete falsche Werte: aus jedem falschen Wert eines früheren Schritts
const carry = (kept: readonly Wrong[], f: (v: number) => number): Wrong[] => kept.map((w) => ({ rule: w.rule, value: f(w.value) }))

// Angaben im Text: „$D = 25\,\mathrm{N/m}$“ (die Tests lesen sie so)
const eq = (sym: string, x: number, u: string) => T`$${sym} = ${given(x, u)}$`
const eqForce = (sym: string, newton: number) => T`$${sym} = ${givenForce(newton)}$`
const nice = (x: number) => Number(x.toPrecision(12))

// ---------------------------------------------------------------- Namen

type Noun = { readonly nom: string; readonly acc: string; readonly dat: string; readonly ind: string; readonly indDat: string }
const der = (w: string): Noun => ({ nom: `der ${w}`, acc: `den ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, indDat: `einem ${w}` })
const die = (w: string): Noun => ({ nom: `die ${w}`, acc: `die ${w}`, dat: `der ${w}`, ind: `eine ${w}`, indDat: `einer ${w}` })

// ================================================================ Rechenart „feder“

// Eine Feder in einer Situation. Die Feder selbst ist immer weiblich („sie“): Feder, Schraubenfeder, Zugfeder …
type OneSit = {
  readonly id: string
  readonly names: readonly Noun[]
  readonly mode: 'hang' | 'press'
  readonly dUnit: DUnit
  readonly D: readonly number[]
  readonly xUnit: XUnit
  readonly x: readonly number[]
  // Kräfte in N, mit denen man zieht bzw. drückt
  readonly F: readonly number[]
  // Massen der Last (fehlt: keine Last in dieser Situation)
  readonly m?: readonly number[]
  readonly mUnit?: 'g' | 'kg'
  // Länge ohne Last in xUnit
  readonly l0?: readonly number[]
  // Auslenkung, die zu dieser Feder passt (in xUnit)
  readonly xRange: readonly [number, number]
  readonly where: (n: Noun) => string
  readonly load?: (m: string) => string
  readonly push: (F: string) => string
}

const ONE: readonly OneSit[] = [
  {
    id: 'labor',
    names: [die('Schraubenfeder'), die('Stahlfeder'), die('Zugfeder')],
    mode: 'hang',
    dUnit: 'N/m',
    D: [10, 12, 15, 20, 25, 30, 40, 50],
    xUnit: 'cm',
    x: [2, 3, 4, 5, 6, 8, 10, 12],
    F: [0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3],
    m: [50, 80, 100, 120, 150, 200, 250, 300],
    mUnit: 'g',
    l0: [8, 10, 12, 15, 18, 20],
    xRange: [1, 30],
    where: (n) => `An einem Stativ im Labor hängt ${n.ind}.`,
    load: (m) => `Man hängt ein Wägestück mit der Masse ${m} an ihr unteres Ende.`,
    push: (F) => `Man zieht mit einem Kraftmesser an ihrem unteren Ende, mit ${F}.`,
  },
  {
    id: 'kraftmesser',
    names: [der('Kraftmesser'), die('Federwaage')],
    mode: 'hang',
    dUnit: 'N/m',
    D: [50, 80, 100, 125, 160, 200, 250],
    xUnit: 'cm',
    x: [1.5, 2, 3, 4, 5, 6, 8],
    F: [1, 2, 2.5, 3, 4, 5, 6, 8],
    m: [100, 150, 200, 250, 300, 400, 500, 600],
    mUnit: 'g',
    l0: [6, 8, 10, 12],
    xRange: [0.5, 12],
    where: (n) => `In ${n.indDat} aus der Physiksammlung steckt eine Schraubenfeder.`,
    load: (m) => `An den Haken hängt man einen Körper mit der Masse ${m}.`,
    push: (F) => `Man zieht am Haken mit ${F}.`,
  },
  {
    id: 'markt',
    names: [die('Federwaage'), die('Hängewaage')],
    mode: 'hang',
    dUnit: 'N/cm',
    D: [5, 8, 10, 12, 15, 20],
    xUnit: 'cm',
    x: [1, 1.5, 2, 3, 4, 5, 6],
    F: [10, 15, 20, 25, 30, 40, 50],
    m: [0.5, 1, 1.5, 2, 2.5, 3, 4, 5],
    mUnit: 'kg',
    l0: [12, 14, 15, 16, 18, 20],
    xRange: [0.5, 10],
    where: (n) => `Auf einem Wochenmarkt hängt ${n.ind}; in ihr steckt eine Zugfeder.`,
    load: (m) => `In die Schale legt man Äpfel mit der Masse ${m}; die Schale selbst kannst du vernachlässigen.`,
    push: (F) => `Man zieht von Hand an der Schale, mit ${F}.`,
  },
  {
    id: 'sattel',
    names: [die('Sattelfeder'), die('Druckfeder')],
    mode: 'press',
    dUnit: 'N/mm',
    D: [15, 20, 25, 30, 35, 40],
    xUnit: 'mm',
    x: [5, 8, 10, 12, 15, 18],
    F: [100, 150, 200, 250, 300, 400],
    m: [30, 35, 40, 45, 50, 55, 60],
    mUnit: 'kg',
    l0: [50, 55, 60, 65, 70],
    xRange: [4, 30],
    where: (n) => `Unter dem Sattel eines Fahrrads sitzt ${n.ind}.`,
    load: (m) => `Beim Sitzen lastet auf ihr eine Masse von ${m}.`,
    push: (F) => `Beim Sitzen drückt der Sattel mit ${F} auf sie.`,
  },
  {
    id: 'fahrwerk',
    names: [die('Fahrwerksfeder'), die('Schraubenfeder')],
    mode: 'press',
    dUnit: 'N/mm',
    D: [20, 25, 30, 35, 40],
    xUnit: 'mm',
    x: [20, 30, 40, 50, 60],
    F: [2000, 2500, 3000, 3500, 4000],
    m: [250, 300, 350, 400, 450],
    mUnit: 'kg',
    l0: [250, 280, 300, 320, 350],
    xRange: [40, 200],
    where: (n) => `Bei einem Auto stützt sich die Karosserie an einem Rad auf ${n.ind}.`,
    load: (m) => `Auf diese Feder drückt ein Teil des Autos mit der Masse ${m}.`,
    push: (F) => `Die Karosserie drückt mit ${F} auf sie.`,
  },
  {
    id: 'ventil',
    names: [die('Ventilfeder')],
    mode: 'press',
    dUnit: 'N/mm',
    D: [25, 30, 35, 40, 50],
    xUnit: 'mm',
    x: [4, 5, 6, 8, 10],
    F: [150, 200, 250, 300, 400],
    xRange: [3, 16],
    where: (n) => `Im Zylinderkopf eines Motors drückt ${n.ind} ein Ventil zu.`,
    push: (F) => `Beim Öffnen drückt die Nockenwelle das Ventil mit ${F} gegen die Feder.`,
  },
  {
    id: 'kuli',
    names: [die('Druckfeder')],
    mode: 'press',
    dUnit: 'N/m',
    D: [200, 250, 300, 400, 500],
    xUnit: 'mm',
    x: [3, 4, 5, 6, 8],
    F: [1, 1.5, 2, 2.5, 3],
    xRange: [2, 12],
    where: (n) => `In einem Kugelschreiber steckt ${n.ind}.`,
    push: (F) => `Drückt man den Knopf, wirkt auf sie eine Kraft von ${F}.`,
  },
  {
    id: 'trampolin',
    names: [die('Zugfeder')],
    mode: 'hang',
    dUnit: 'N/cm',
    D: [30, 40, 50, 60],
    xUnit: 'cm',
    x: [3, 4, 5, 6, 8, 10],
    F: [150, 200, 250, 300, 400],
    xRange: [2, 15],
    where: (n) => `Am Rand eines Trampolins hält ${n.ind} das Sprungtuch am Rahmen.`,
    push: (F) => `Bei einem Sprung zieht das Tuch mit ${F} an ihr.`,
  },
  {
    id: 'tor',
    names: [die('Zugfeder')],
    mode: 'hang',
    dUnit: 'N/mm',
    D: [2, 3, 4, 5, 6],
    xUnit: 'mm',
    x: [100, 150, 200, 250, 300],
    F: [300, 450, 600, 800, 1000],
    xRange: [60, 400],
    where: (n) => `An einem Garagentor hilft ${n.ind}, das Tor anzuheben.`,
    push: (F) => `Ist das Tor geschlossen, zieht es mit ${F} an der Feder.`,
  },
  {
    id: 'kueche',
    names: [die('Druckfeder'), die('Messfeder')],
    mode: 'press',
    dUnit: 'N/m',
    D: [300, 400, 500, 600, 800, 1000],
    xUnit: 'mm',
    x: [5, 8, 10, 12, 15, 20],
    F: [2, 3, 4, 5, 6, 8],
    m: [200, 300, 400, 500, 600, 800, 1000],
    mUnit: 'g',
    l0: [40, 45, 50, 60],
    xRange: [3, 25],
    where: (n) => `In einer alten Küchenwaage trägt ${n.ind} die Schale.`,
    load: (m) => `Man legt Mehl mit der Masse ${m} in die Schale; die Schale selbst kannst du vernachlässigen.`,
    push: (F) => `Man drückt mit dem Finger mit ${F} auf die Schale.`,
  },
  {
    id: 'personenwaage',
    names: [die('Messfeder'), die('Druckfeder')],
    mode: 'press',
    dUnit: 'N/mm',
    D: [40, 50, 60, 80, 100],
    xUnit: 'mm',
    x: [4, 5, 6, 8, 10, 12],
    F: [400, 500, 600, 700, 800],
    m: [50, 55, 60, 65, 70, 75, 80, 90],
    mUnit: 'kg',
    l0: [30, 35, 40],
    xRange: [3, 20],
    where: (n) => `In einer mechanischen Personenwaage gibt ${n.ind} unter der Trittplatte nach.`,
    load: (m) => `Eine Person mit der Masse ${m} stellt sich darauf; die Trittplatte kannst du vernachlässigen.`,
    push: (F) => `Man drückt die Trittplatte mit ${F} hinunter.`,
  },
  {
    id: 'spielzeug',
    names: [die('Druckfeder')],
    mode: 'press',
    dUnit: 'N/m',
    D: [100, 150, 200, 250, 300, 400],
    xUnit: 'cm',
    x: [2, 3, 4, 5, 6],
    F: [3, 4, 5, 6, 8, 10],
    xRange: [1, 8],
    where: (n) => `In einer Spielzeugkanone schießt ${n.ind} eine Kugel ab.`,
    push: (F) => `Zum Spannen drückt man die Kugel mit ${F} in das Rohr.`,
  },
  {
    id: 'kranwaage',
    names: [die('Kranwaage'), die('Hängewaage')],
    mode: 'hang',
    dUnit: 'N/mm',
    D: [50, 80, 100, 150, 200],
    xUnit: 'mm',
    x: [5, 8, 10, 15, 20, 25],
    F: [500, 800, 1000, 1500, 2000, 2500],
    m: [100, 150, 200, 250, 300, 400, 500],
    mUnit: 'kg',
    l0: [120, 150, 180, 200],
    xRange: [4, 40],
    where: (n) => `In ${n.indDat} an einem Kranhaken steckt eine kräftige Zugfeder.`,
    load: (m) => `Man hängt eine Last mit der Masse ${m} an.`,
    push: (F) => `Der Haken wird mit ${F} nach unten gezogen.`,
  },
]

const verbOf = (s: { mode: 'hang' | 'press' }) => (s.mode === 'hang' ? 'gedehnt' : 'zusammengedrückt')
const inRange = (s: { xRange: readonly [number, number] }, xu: number) => xu >= s.xRange[0] - 1e-9 && xu <= s.xRange[1] + 1e-9

// Bild der Feder: entspannt (in den Schritten) bzw. gedehnt mit Kräften und „Last anhängen“ (Ergebnis)
function oneFigure(s: OneSit, D: number, F: number, stage: 'given' | 'done', o: { loadTex?: string; push?: boolean; body: string; dTex?: string }): ForceFigure {
  const x = F / D
  const verb = verbOf(s)
  return stackFigure({
    stages: [{ items: [{ tex: o.dTex ?? 'D', D }] }],
    F,
    stage,
    press: s.mode === 'press',
    ...(o.loadTex ? { loadTex: o.loadTex } : {}),
    ...(o.push ? { pushTex: 'F' } : {}),
    body: o.body,
    load: {
      x,
      unit: s.xUnit,
      words: `Last anhängen: Die Kraft wächst langsam bis ${numText(F)} N, die Feder wird dabei gleichmäßig ${verb}, am Ende um ${numText(x / FACTOR[s.xUnit])} ${s.xUnit}.`,
      caption: T`Die Federkraft wächst im selben Verhältnis wie die Auslenkung, $${FF_TEX} = D\,x$. Am Ende hält sie ${o.push ? 'der Kraft $F$' : 'der Gewichtskraft'} das Gleichgewicht: $${FF_TEX} = ${fq(F, forceKind(F))}$ bei $x = ${fq(x, s.xUnit)}$.`,
    },
  })
}

// Masse in g oder kg: Gewichtskraft (Schritt) mit den Fehlern „Masse statt Gewicht“ und „Gramm als Kilogramm“
function weightStep(c: Ctx, o: { mu: number; mUnit: 'g' | 'kg'; cards: readonly string[]; forces?: ForceFigure; sym?: string; share?: number; shareTex?: string }): { step: GuidedStep; kept: Wrong[]; F: number } {
  const share = o.share ?? 1
  const m = o.mu * FACTOR[o.mUnit]
  const F = m * G * share
  const sym = o.sym ?? FG_TEX
  const wrongs: Wrong[] = [
    { rule: 'phys-grav-masse-gewicht', value: m * share },
    { rule: 'phys-kb-mal-geteilt', value: (m / G) * share },
    ...(o.mUnit === 'g' ? [{ rule: 'phys-kb-masse-nicht-kg', value: o.mu * G * share }] : []),
  ]
  if (share !== 1) wrongs.push({ rule: 'phys-fed-anzahl-vergessen', value: m * G })
  const vs = valueStep(c, {
    id: 'gewicht',
    title: share === 1 ? 'Gewichtskraft' : 'Kraft je Rad',
    question: share === 1 ? 'Wie groß ist die Gewichtskraft der Last?' : 'Mit welcher Kraft drückt das Auto auf ein Rad?',
    sym,
    si: F,
    kind: forceKind(F),
    wrongs,
    hint: share === 1 ? T`$${FG_TEX} = m\,g$ mit der Masse in Kilogramm.` : 'Das Gewicht des Autos verteilt sich gleichmäßig auf alle Räder.',
    detailed:
      share === 1
        ? T`$${FG_TEX} = m\,g = ${given(m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(F, forceKind(F))}$.`
        : T`$${sym} = ${o.shareTex ?? ''}m\,g = ${fq(F, forceKind(F))}$: Jedes Rad trägt ein Viertel der Gewichtskraft.`,
    cards: o.cards,
    ...(o.forces ? { forces: o.forces } : {}),
  })
  return { step: vs.step, kept: vs.kept, F }
}

// Fehler der Einheiten bei F = D x: Auslenkung nicht in m (cm-nicht-m), Federkonstante in N/cm wie N/m (einheit-d)
type Units = { readonly dUnit: DUnit; readonly xUnit: XUnit }
// Kraft aus D und x (beide in SI) mit den gegebenen Zahlen Du, xu
const forceSlips = (u: Units, D: number, x: number): Wrong[] => [
  { rule: 'phys-fed-cm-nicht-m', value: D * (x / FACTOR[u.xUnit]) },
  ...(u.dUnit !== 'N/m' ? [{ rule: 'phys-fed-einheit-d', value: (D / FACTOR[u.dUnit]) * x }] : []),
]
// Auslenkung aus F und D: Ergebnis in m, aber als cm bzw. mm hingeschrieben; D in N/cm wie N/m
const stretchSlips = (u: Units, F: number, D: number): Wrong[] => [
  { rule: 'phys-fed-cm-nicht-m', value: (F / D) * FACTOR[u.xUnit] },
  ...(u.dUnit !== 'N/m' ? [{ rule: 'phys-fed-einheit-d', value: F / (D / FACTOR[u.dUnit]) }] : []),
]
// Federkonstante aus F und x: x nicht in m (nur bei N/m), Ergebnis in N/m als N/cm bzw. N/mm hingeschrieben
const constantSlips = (u: Units, F: number, x: number): Wrong[] =>
  u.dUnit === 'N/m' ? [{ rule: 'phys-fed-cm-nicht-m', value: F / (x / FACTOR[u.xUnit]) }] : [{ rule: 'phys-fed-einheit-d', value: (F / x) * FACTOR[u.dUnit] }]

// Formeln des Hookeschen Gesetzes nach Kraft, Auslenkung oder Federkonstante
const HOOKE: Readonly<Record<'F' | 'x' | 'D', { right: Fx; alts: readonly AltFx[] }>> = {
  F: {
    right: { tex: T`${FF_TEX} = D\,x`, f: (q) => q.D * q.x },
    alts: [
      { rule: 'phys-fed-mal-geteilt', tex: T`${FF_TEX} = \frac{D}{x}`, f: (q) => q.D / q.x },
      { rule: 'phys-fed-kehrwert', tex: T`${FF_TEX} = \frac{x}{D}`, f: (q) => q.x / q.D },
    ],
  },
  x: {
    right: { tex: T`x = \frac{F}{D}`, f: (q) => q.F / q.D },
    alts: [
      { rule: 'phys-fed-mal-geteilt', tex: T`x = F \cdot D`, f: (q) => q.F * q.D },
      { rule: 'phys-fed-kehrwert', tex: T`x = \frac{D}{F}`, f: (q) => q.D / q.F },
    ],
  },
  D: {
    right: { tex: T`D = \frac{F}{x}`, f: (q) => q.F / q.x },
    alts: [
      { rule: 'phys-fed-mal-geteilt', tex: T`D = F \cdot x`, f: (q) => q.F * q.x },
      { rule: 'phys-fed-kehrwert', tex: T`D = \frac{x}{F}`, f: (q) => q.x / q.F },
    ],
  },
}
const HOOKE_DETAILED = T`Das Hookesche Gesetz: Die Federkraft ist proportional zur Auslenkung, $${FF_TEX} = D\,x$. Die Federkonstante $D$ sagt, wie viel Kraft man für einen Meter Auslenkung bräuchte; eine harte Feder hat ein großes $D$.`

// ---------------------------------------------------------------- Varianten und ihre Fehler

type FederVariant = 'kraft' | 'auslenkung' | 'federkonstante' | 'masse' | 'laenge' | 'kennlinie' | 'enden' | 'messreihe' | 'rollen' | 'kennlinien'
const FEDER_VARIANTS: Readonly<Record<1 | 2 | 3, readonly FederVariant[]>> = {
  1: ['kraft', 'auslenkung', 'federkonstante'],
  2: ['masse', 'laenge', 'kennlinie', 'enden'],
  3: ['messreihe', 'rollen', 'kennlinien'],
}
const UNIT_RULES = ['phys-fed-cm-nicht-m', 'phys-fed-einheit-d']
const FEDER_RULES: Readonly<Record<FederVariant, readonly string[]>> = {
  kraft: ['phys-fed-mal-geteilt', 'phys-fed-kehrwert', ...UNIT_RULES],
  auslenkung: ['phys-fed-mal-geteilt', 'phys-fed-kehrwert', ...UNIT_RULES],
  federkonstante: ['phys-fed-mal-geteilt', 'phys-fed-kehrwert', ...UNIT_RULES],
  masse: ['phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg', 'phys-kb-mal-geteilt', 'phys-fed-mal-geteilt', 'phys-fed-kehrwert', ...UNIT_RULES],
  laenge: ['phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg', 'phys-kb-mal-geteilt', 'phys-fed-laenge-auslenkung', 'phys-fed-druck-plus', 'phys-fed-kehrwert', ...UNIT_RULES],
  kennlinie: ['phys-fed-kehrwert', 'phys-fed-mal-geteilt', ...UNIT_RULES],
  enden: ['phys-fed-beide-enden-doppelt', 'phys-fed-beide-enden-halb', 'phys-fed-kraefte-aufheben', 'phys-fed-kehrwert', 'phys-fed-cm-nicht-m'],
  messreihe: ['phys-fed-laenge-auslenkung', 'phys-fed-kehrwert', 'phys-fed-l0-erste-messung', ...UNIT_RULES],
  rollen: ['phys-fed-beide-enden-doppelt', 'phys-fed-beide-enden-halb', 'phys-fed-kraefte-aufheben', 'phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg', 'phys-fed-cm-nicht-m'],
  kennlinien: ['phys-fed-kehrwert', 'phys-fed-cm-nicht-m', 'phys-fed-einheit-d', 'phys-fed-parallel-wie-reihe', 'phys-fed-reihe-wie-parallel', 'phys-fed-mittelwert', 'phys-fed-kehrwert-vergessen'],
}
export const FEDER_LEVEL_RULES = levelRules(FEDER_VARIANTS, FEDER_RULES)

// ---------------------------------------------------------------- Grundlagen: F = D x

type OneSetup = { readonly s: OneSit; readonly ni: number; readonly n: Noun; readonly Du: number; readonly D: number }
function setupOne(c: Ctx, s: OneSit): OneSetup {
  const ni = c.rng.int(0, s.names.length - 1)
  const Du = c.rng.pick(s.D)
  return { s, ni, n: s.names[ni], Du, D: Du * FACTOR[s.dUnit] }
}

function kraftTask(c: Ctx, ref: TaskRef, s: OneSit): PhysCalc | null {
  const o = setupOne(c, s)
  const xu = c.rng.pick(s.x)
  const x = xu * FACTOR[s.xUnit]
  const F = o.D * x
  const q: Q = { D: o.D, x }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: 'Welche Gleichung gilt für die Federkraft?',
    right: HOOKE.F.right,
    alts: HOOKE.F.alts,
    q,
    hint: 'Je weiter man eine Feder auslenkt, desto stärker zieht bzw. drückt sie zurück, und zwar im selben Verhältnis.',
    detailed: HOOKE_DETAILED,
    cards: [C.hooke],
    forces: oneFigure(s, o.D, F, 'given', { push: true, body: 'die Feder' }),
  })
  const u = forceKind(F)
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Federkraft $${FF_TEX}$?`,
    sym: FF_TEX,
    si: F,
    kind: u,
    wrongs: [...shownAs(fs.shown, { 'phys-fed-mal-geteilt': o.Du / xu, 'phys-fed-kehrwert': xu / o.Du }), ...forceSlips(s, o.D, x)],
    free: true,
    hint: s.dUnit === 'N/m' ? T`Rechne die Auslenkung erst in Meter um: $1\,\mathrm{${s.xUnit}} = ${plainLatex(FACTOR[s.xUnit])}\,\mathrm{m}$.` : T`Bringe Federkonstante und Auslenkung auf dieselbe Länge: $1\,\mathrm{${s.dUnit}} = ${plainLatex(FACTOR[s.dUnit])}\,\mathrm{N/m}$.`,
    detailed: T`$${FF_TEX} = D\,x = ${given(o.D, 'N/m')} \cdot ${given(nice(x), 'm')} = ${fq(F, u)}$.`,
    cards: [C.hooke],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, FEDER_RULES.kraft)) return null
  return {
    task: {
      ref,
      instruction: 'Hookesches Gesetz',
      note: `${s.where(o.n)} Ihre Federkonstante ist ${eq('D', o.Du, s.dUnit)}. Sie wird um ${eq('x', xu, s.xUnit)} ${verbOf(s)}. Wie groß ist die Federkraft $${FF_TEX}$?`,
      steps,
      cards: [C.hooke],
      answerLabel: FF_TEX,
      resultLatex: T`${FF_TEX} = ${fq(F, u)}`,
      resultForces: oneFigure(s, o.D, F, 'done', { push: true, body: 'die Feder' }),
    },
    form: 'fed:1:kraft',
    substance: `${s.id}-${o.ni}`,
  }
}

function auslenkungTask(c: Ctx, ref: TaskRef, s: OneSit): PhysCalc | null {
  const o = setupOne(c, s)
  const F = c.rng.pick(s.F)
  const x = F / o.D
  if (!inRange(s, x / FACTOR[s.xUnit])) return null
  const q: Q = { D: o.D, F }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: 'Welche Gleichung liefert die Auslenkung der Feder?',
    right: HOOKE.x.right,
    alts: HOOKE.x.alts,
    q,
    hint: T`Stelle $F = D\,x$ nach $x$ um.`,
    detailed: T`${HOOKE_DETAILED} Nach $x$ umgestellt: $x = \frac{F}{D}$. Eine härtere Feder dehnt sich bei derselben Kraft weniger.`,
    cards: [C.hooke],
    forces: oneFigure(s, o.D, F, 'given', { push: true, body: 'die Feder' }),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: `Setze ein: Um wie viel wird die Feder ${verbOf(s)}?`,
    sym: 'x',
    si: x,
    kind: s.xUnit,
    wrongs: [...shownAs(fs.shown, { 'phys-fed-mal-geteilt': F * o.Du * FACTOR[s.xUnit], 'phys-fed-kehrwert': (o.Du / F) * FACTOR[s.xUnit] }), ...stretchSlips(s, F, o.D)],
    free: true,
    hint: s.dUnit === 'N/m' ? T`Mit $D$ in $\mathrm{N/m}$ kommt $x$ in Metern heraus; rechne es dann in $\mathrm{${s.xUnit}}$ um.` : T`Mit $D$ in $\mathrm{${s.dUnit}}$ kommt $x$ direkt in $\mathrm{${s.dUnit.slice(2)}}$ heraus.`,
    detailed: T`$x = \frac{F}{D} = \frac{${givenForce(F)}}{${given(o.Du, s.dUnit)}} = ${fq(x, s.xUnit)}$.`,
    cards: [C.hooke],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, FEDER_RULES.auslenkung)) return null
  return {
    task: {
      ref,
      instruction: 'Hookesches Gesetz',
      note: `${s.where(o.n)} Ihre Federkonstante ist ${eq('D', o.Du, s.dUnit)}. ${s.push(eqForce('F', F))} Um wie viel wird sie ${verbOf(s)}?`,
      steps,
      cards: [C.hooke],
      answerLabel: 'x',
      resultLatex: T`x = ${fq(x, s.xUnit)}`,
      resultForces: oneFigure(s, o.D, F, 'done', { push: true, body: 'die Feder' }),
    },
    form: 'fed:1:auslenkung',
    substance: `${s.id}-${o.ni}`,
  }
}

function konstanteTask(c: Ctx, ref: TaskRef, s: OneSit): PhysCalc | null {
  const ni = c.rng.int(0, s.names.length - 1)
  const F = c.rng.pick(s.F)
  const xu = c.rng.pick(s.x)
  const x = xu * FACTOR[s.xUnit]
  const D = F / x
  const Du = D / FACTOR[s.dUnit]
  // passend zu den Federn dieser Situation
  if (Du < Math.min(...s.D) * 0.5 || Du > Math.max(...s.D) * 2) return null
  const q: Q = { F, x }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: 'Welche Gleichung liefert die Federkonstante?',
    right: HOOKE.D.right,
    alts: HOOKE.D.alts,
    q,
    hint: T`Stelle $F = D\,x$ nach $D$ um.`,
    detailed: T`${HOOKE_DETAILED} Nach $D$ umgestellt: $D = \frac{F}{x}$, Kraft je Länge, in $\mathrm{N/m}$.`,
    cards: [C.hooke],
    forces: oneFigure(s, D, F, 'given', { push: true, body: 'die Feder' }),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Federkonstante?',
    sym: 'D',
    si: D,
    kind: s.dUnit,
    wrongs: [...shownAs(fs.shown, { 'phys-fed-mal-geteilt': F * xu * FACTOR[s.dUnit], 'phys-fed-kehrwert': (xu / F) * FACTOR[s.dUnit] }), ...constantSlips(s, F, x)],
    free: true,
    hint: s.dUnit === 'N/m' ? T`Rechne die Auslenkung erst in Meter um.` : T`Kraft durch Auslenkung in $\mathrm{${s.xUnit}}$ gibt die Federkonstante direkt in $\mathrm{N/${s.xUnit}}$.`,
    detailed: T`$D = \frac{F}{x} = \frac{${givenForce(F)}}{${given(xu, s.xUnit)}} = ${fq(D, s.dUnit)}$${s.dUnit === 'N/m' ? '' : T` $= ${fq(D, 'N/m')}$`}.`,
    cards: [C.hooke],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, FEDER_RULES.federkonstante)) return null
  return {
    task: {
      ref,
      instruction: 'Hookesches Gesetz',
      note: `${s.where(s.names[ni])} ${s.push(eqForce('F', F))} Dabei wird sie um ${eq('x', xu, s.xUnit)} ${verbOf(s)}. Wie groß ist ihre Federkonstante $D$?`,
      steps,
      cards: [C.hooke],
      answerLabel: 'D',
      resultLatex: T`D = ${fq(D, s.dUnit)}`,
      resultForces: oneFigure(s, D, F, 'done', { push: true, body: 'die Feder' }),
    },
    form: 'fed:1:federkonstante',
    substance: `${s.id}-${ni}`,
  }
}

// ---------------------------------------------------------------- Vertiefung

function masseTask(c: Ctx, ref: TaskRef, s: OneSit): PhysCalc | null {
  if (!s.m || !s.mUnit || !s.load) return null
  const o = setupOne(c, s)
  const mu = c.rng.pick(s.m)
  const F = mu * FACTOR[s.mUnit] * G
  const x = F / o.D
  if (!inRange(s, x / FACTOR[s.xUnit])) return null
  const w = weightStep(c, { mu, mUnit: s.mUnit, cards: [C.hooke], forces: oneFigure(s, o.D, F, 'given', { loadTex: 'm', body: 'die Last' }) })
  const vs = valueStep(c, {
    id: 'auslenkung',
    title: 'Auslenkung',
    question: `Um wie viel wird die Feder ${verbOf(s)}?`,
    sym: 'x',
    si: x,
    kind: s.xUnit,
    wrongs: [...carry(w.kept, (Fw) => Fw / o.D), { rule: 'phys-fed-mal-geteilt', value: F * o.Du * FACTOR[s.xUnit] }, { rule: 'phys-fed-kehrwert', value: (o.Du / F) * FACTOR[s.xUnit] }, ...stretchSlips(s, F, o.D)],
    free: true,
    hint: T`Im Gleichgewicht ist die Federkraft so groß wie die Gewichtskraft: $D\,x = ${FG_TEX}$.`,
    detailed: T`Die Last ruht: $D\,x = ${FG_TEX}$, also $x = \frac{${FG_TEX}}{D} = \frac{${fq(F, forceKind(F))}}{${given(o.Du, s.dUnit)}} = ${fq(x, s.xUnit)}$.`,
    cards: [C.hooke],
  })
  const steps = [w.step, vs.step]
  if (!usable(steps, c.focus, FEDER_RULES.masse)) return null
  return {
    task: {
      ref,
      instruction: 'Feder mit Last',
      note: `${s.where(o.n)} Ihre Federkonstante ist ${eq('D', o.Du, s.dUnit)}. ${s.load(eq('m', mu, s.mUnit))} ${G_TEXT} Um wie viel wird die Feder ${verbOf(s)}, wenn alles ruht?`,
      steps,
      cards: [C.hooke],
      answerLabel: 'x',
      resultLatex: T`x = ${fq(x, s.xUnit)}`,
      resultForces: oneFigure(s, o.D, F, 'done', { loadTex: 'm', body: 'die Last' }),
    },
    form: 'fed:2:masse',
    substance: `${s.id}-${o.ni}`,
  }
}

// Länge der Feder: 'l' gesucht (gedehnt oder gedrückt) oder 'D' aus zwei Längen
function laengeTask(c: Ctx, ref: TaskRef, s: OneSit, ask: 'l' | 'D'): PhysCalc | null {
  if (!s.m || !s.mUnit || !s.load || !s.l0) return null
  const ni = c.rng.int(0, s.names.length - 1)
  const mu = c.rng.pick(s.m)
  const l0u = c.rng.pick(s.l0)
  const l0 = l0u * FACTOR[s.xUnit]
  const F = mu * FACTOR[s.mUnit] * G
  const press = s.mode === 'press'
  const sign = press ? -1 : 1
  if (ask === 'l') {
    const Du = c.rng.pick(s.D)
    const D = Du * FACTOR[s.dUnit]
    const x = F / D
    if (!inRange(s, x / FACTOR[s.xUnit]) || (press && x > 0.5 * l0)) return null
    const l = l0 + sign * x
    const fig = oneFigure(s, D, F, 'given', { loadTex: 'm', body: 'die Last' })
    const w = weightStep(c, { mu, mUnit: s.mUnit, cards: [C.hooke], forces: fig })
    const st2 = valueStep(c, {
      id: 'auslenkung',
      title: 'Auslenkung',
      question: `Um wie viel wird die Feder ${verbOf(s)}?`,
      sym: 'x',
      si: x,
      kind: s.xUnit,
      wrongs: [...carry(w.kept, (Fw) => Fw / D), { rule: 'phys-fed-kehrwert', value: (Du / F) * FACTOR[s.xUnit] }, ...stretchSlips(s, F, D)],
      hint: T`Im Gleichgewicht ist $D\,x = ${FG_TEX}$.`,
      detailed: T`$x = \frac{${FG_TEX}}{D} = \frac{${fq(F, forceKind(F))}}{${given(Du, s.dUnit)}} = ${fq(x, s.xUnit)}$.`,
      cards: [C.hooke],
    })
    const st3 = valueStep(c, {
      id: 'laenge',
      title: 'Länge',
      question: press ? 'Wie lang ist die Feder unter der Last noch?' : 'Wie lang ist die Feder mit der Last?',
      sym: 'l',
      si: l,
      kind: s.xUnit,
      wrongs: [
        ...carry(st2.kept, (xw) => l0 + sign * xw),
        { rule: 'phys-fed-laenge-auslenkung', value: x },
        ...(press ? [{ rule: 'phys-fed-druck-plus', value: l0 + x }] : []),
      ],
      free: true,
      hint: press ? 'Unter der Last wird die Druckfeder kürzer.' : 'Die Auslenkung kommt zur Länge ohne Last dazu.',
      detailed: press ? T`$l = l_0 - x = ${given(l0u, s.xUnit)} - ${fq(x, s.xUnit)} = ${fq(l, s.xUnit)}$.` : T`$l = l_0 + x = ${given(l0u, s.xUnit)} + ${fq(x, s.xUnit)} = ${fq(l, s.xUnit)}$.`,
      cards: [C.hooke],
    })
    const steps = [w.step, st2.step, st3.step]
    if (!usable(steps, c.focus, FEDER_RULES.laenge)) return null
    return {
      task: {
        ref,
        instruction: 'Länge der Feder',
        note: `${s.where(s.names[ni])} Ohne Last ist sie ${eq('l_0', l0u, s.xUnit)} lang, ihre Federkonstante ist ${eq('D', Du, s.dUnit)}. ${s.load(eq('m', mu, s.mUnit))} ${G_TEXT} Wie lang ist die Feder dann${press ? ' noch' : ''}?`,
        steps,
        cards: [C.hooke],
        answerLabel: 'l',
        resultLatex: T`l = ${fq(l, s.xUnit)}`,
        resultForces: oneFigure(s, D, F, 'done', { loadTex: 'm', body: 'die Last' }),
      },
      form: `fed:2:laenge:${press ? 'druck' : 'zug'}`,
      substance: `${s.id}-${ni}`,
    }
  }
  // Federkonstante aus der Länge ohne und mit Last (die Länge mit Last als gerundete Messung)
  const Dtrue = c.rng.pick(s.D) * FACTOR[s.dUnit]
  const xTrue = F / Dtrue
  if (!inRange(s, xTrue / FACTOR[s.xUnit]) || (press && xTrue > 0.5 * l0)) return null
  const lu = Number((l0u + (sign * xTrue) / FACTOR[s.xUnit]).toFixed(1))
  const l = lu * FACTOR[s.xUnit]
  const x = Math.abs(l - l0)
  if (x <= 0) return null
  const D = F / x
  const fig = oneFigure(s, D, F, 'given', { loadTex: 'm', body: 'die Last' })
  const w = weightStep(c, { mu, mUnit: s.mUnit, cards: [C.hooke], forces: fig })
  const st2 = valueStep(c, {
    id: 'auslenkung',
    title: 'Auslenkung',
    question: `Um wie viel ist die Feder ${verbOf(s)}?`,
    sym: 'x',
    si: x,
    kind: s.xUnit,
    wrongs: [
      { rule: 'phys-fed-laenge-auslenkung', value: l },
      { rule: 'phys-fed-laenge-auslenkung', value: l0 },
    ],
    hint: press ? 'Vergleiche die beiden Längen: Um wie viel ist die Feder kürzer geworden?' : 'Vergleiche die beiden Längen: Um wie viel ist die Feder länger geworden?',
    detailed: T`$x = ${press ? T`l_0 - l` : T`l - l_0`} = ${fq(x, s.xUnit)}$.`,
    cards: [C.hooke],
  })
  const st3 = valueStep(c, {
    id: 'federkonstante',
    title: 'Federkonstante',
    question: 'Wie groß ist die Federkonstante?',
    sym: 'D',
    si: D,
    kind: s.dUnit,
    wrongs: [...carry(w.kept, (Fw) => Fw / x), { rule: 'phys-fed-laenge-auslenkung', value: F / l }, { rule: 'phys-fed-kehrwert', value: (x / FACTOR[s.xUnit] / F) * FACTOR[s.dUnit] }, ...constantSlips(s, F, x)],
    free: true,
    hint: T`$D = \frac{${FG_TEX}}{x}$ mit der Längenänderung $x$, nicht mit der Länge.`,
    detailed: T`$D = \frac{${FG_TEX}}{x} = \frac{${fq(F, forceKind(F))}}{${fq(x, s.xUnit)}} = ${fq(D, s.dUnit)}$.`,
    cards: [C.hooke],
  })
  const steps = [w.step, st2.step, st3.step]
  if (!usable(steps, c.focus, FEDER_RULES.laenge)) return null
  return {
    task: {
      ref,
      instruction: 'Federkonstante aus zwei Längen',
      note: `${s.where(s.names[ni])} Ohne Last ist sie ${eq('l_0', l0u, s.xUnit)} lang. ${s.load(eq('m', mu, s.mUnit))} Danach ist sie ${eq('l', lu, s.xUnit)} lang. ${G_TEXT} Wie groß ist ihre Federkonstante $D$?`,
      steps,
      cards: [C.hooke],
      answerLabel: 'D',
      resultLatex: T`D = ${fq(D, s.dUnit)}`,
      resultForces: oneFigure(s, D, F, 'done', { loadTex: 'm', body: 'die Last' }),
    },
    form: `fed:2:laenge:federkonstante${press ? ':druck' : ''}`,
    substance: `${s.id}-${ni}`,
  }
}

// Kennlinie einer Feder: Federkonstante am markierten Punkt ablesen, dann Kraft bzw. Auslenkung an einer Stelle außerhalb des Bilds
function kennlinieTask(c: Ctx, ref: TaskRef, s: OneSit, ask: 'kraft' | 'weg'): PhysCalc | null {
  const o = setupOne(c, s)
  const xP = c.rng.pick(s.x)
  const FP = nice(o.D * xP * FACTOR[s.xUnit])
  // gut ablesbar: höchstens zwei Nachkommastellen
  if (Math.abs(FP * 100 - Math.round(FP * 100)) > 1e-6) return null
  const graph = kennGraph({
    lines: [{ D: o.D, color: 'a' }],
    points: [{ x: xP, F: FP, label: 'P', color: 'a' }],
    xMax: xP * 1.25,
    FMax: FP * 1.25,
    unit: s.xUnit,
    xSym: 'x',
    caption: T`Kennlinie der Feder: Kraft $F$ über der Auslenkung $x$. Am Punkt $P$ gehören $x = ${given(xP, s.xUnit)}$ und $F = ${givenForce(FP)}$ zusammen.`,
  })
  const st1 = valueStep(c, {
    id: 'federkonstante',
    title: 'Federkonstante ablesen',
    question: 'Lies am Punkt $P$ der Kennlinie ab: Wie groß ist die Federkonstante?',
    sym: 'D',
    si: o.D,
    kind: s.dUnit,
    wrongs: [{ rule: 'phys-fed-kehrwert', value: (xP / FP) * FACTOR[s.dUnit] }, ...constantSlips(s, FP, xP * FACTOR[s.xUnit])],
    hint: 'Die Kennlinie ist eine Gerade durch den Ursprung; ihre Steigung, Kraft durch Auslenkung, ist die Federkonstante.',
    detailed: T`Die Steigung der Geraden ist $D = \frac{F}{x} = \frac{${givenForce(FP)}}{${given(xP, s.xUnit)}} = ${fq(o.D, s.dUnit)}$${s.dUnit === 'N/m' ? '' : T` $= ${fq(o.D, 'N/m')}$`}.`,
    cards: [C.kennlinie],
  })
  const far = c.rng.pick([1.6, 2, 2.5, 3])
  let st2
  let result: string
  let label: string
  let Q2: { x: number; F: number }
  let note: string
  if (ask === 'kraft') {
    const x2u = nice(xP * far)
    const x2 = x2u * FACTOR[s.xUnit]
    const F2 = o.D * x2
    Q2 = { x: x2u, F: F2 }
    st2 = valueStep(c, {
      id: 'kraft',
      title: 'Kraft',
      question: T`Welche Kraft braucht man für $x_2 = ${given(x2u, s.xUnit)}$?`,
      sym: 'F',
      si: F2,
      kind: forceKind(F2),
      wrongs: [...carry(st1.kept, (Dw) => Dw * x2), { rule: 'phys-fed-mal-geteilt', value: o.Du / x2u }, ...forceSlips(s, o.D, x2)],
      free: true,
      hint: T`Solange die Kennlinie eine Gerade ist, gilt $F = D\,x$ auch außerhalb des Bilds.`,
      detailed: T`$F = D\,x_2 = ${fq(o.D, s.dUnit)} \cdot ${given(x2u, s.xUnit)} = ${fq(F2, forceKind(F2))}$.`,
      cards: [C.kennlinie],
    })
    result = T`F = ${fq(F2, forceKind(F2))}`
    label = 'F'
    note = T`${s.where(o.n)} Ihre Kennlinie ist unten gemessen. Welche Kraft braucht man, um sie um $x_2 = ${given(x2u, s.xUnit)}$ ${s.mode === 'hang' ? 'zu dehnen' : 'zusammenzudrücken'}?`
  } else {
    const F2 = nice(FP * far)
    const x2 = F2 / o.D
    Q2 = { x: x2 / FACTOR[s.xUnit], F: F2 }
    st2 = valueStep(c, {
      id: 'auslenkung',
      title: 'Auslenkung',
      question: T`Um wie viel wird die Feder von $F_2 = ${givenForce(F2)}$ ${verbOf(s)}?`,
      sym: 'x',
      si: x2,
      kind: s.xUnit,
      wrongs: [...carry(st1.kept, (Dw) => F2 / Dw), { rule: 'phys-fed-mal-geteilt', value: F2 * o.Du * FACTOR[s.xUnit] }, ...stretchSlips(s, F2, o.D)],
      free: true,
      hint: T`Solange die Kennlinie eine Gerade ist, gilt $x = \frac{F}{D}$ auch außerhalb des Bilds.`,
      detailed: T`$x = \frac{F_2}{D} = \frac{${givenForce(F2)}}{${fq(o.D, s.dUnit)}} = ${fq(x2, s.xUnit)}$.`,
      cards: [C.kennlinie],
    })
    result = T`x = ${fq(x2, s.xUnit)}`
    label = 'x'
    note = T`${s.where(o.n)} Ihre Kennlinie ist unten gemessen. Um wie viel wird sie von $F_2 = ${givenForce(F2)}$ ${verbOf(s)}?`
  }
  const steps = [st1.step, st2.step]
  if (!usable(steps, c.focus, FEDER_RULES.kennlinie)) return null
  const resultGraph = kennGraph({
    lines: [{ D: o.D, color: 'a' }],
    points: [
      { x: xP, F: FP, label: 'P', color: 'a' },
      { x: Q2.x, F: Q2.F, label: 'Q', color: 'r' },
    ],
    xMax: Math.max(xP, Q2.x) * 1.1,
    FMax: Math.max(FP, Q2.F) * 1.1,
    unit: s.xUnit,
    xSym: 'x',
    caption: T`Die Gerade geht weiter: Von $P$ bis $Q$ wachsen Kraft und Auslenkung im selben Verhältnis (Hookesches Gesetz), solange die Feder nicht überdehnt wird.`,
  })
  return {
    task: {
      ref,
      instruction: 'Kennlinie einer Feder',
      note,
      steps,
      cards: [C.kennlinie],
      answerLabel: label,
      resultLatex: result,
      graph,
      resultGraph,
    },
    form: `fed:2:kennlinie:${ask}`,
    substance: `${s.id}-${o.ni}`,
  }
}

// Feder oder Gummiband an beiden Enden gezogen (zwei Hände) bzw. an einer Wand festgemacht
type EndSit = {
  readonly id: string
  readonly ends: 'hands' | 'wall'
  readonly dUnit: DUnit
  readonly D: readonly number[]
  readonly F: readonly number[]
  readonly xRange: readonly [number, number]
  // Gegenstand im Satz (Nominativ) und als Name im Bild
  readonly thing: string
  // was das andere Ende hält (nur bei 'wall', Nominativ)
  readonly anchor?: string
  readonly text: (F: string, D: string) => string
}
const ENDS: readonly EndSit[] = [
  {
    id: 'gummi',
    ends: 'hands',
    dUnit: 'N/m',
    D: [80, 100, 120, 150, 200],
    F: [15, 20, 25, 30, 40],
    xRange: [8, 40],
    thing: 'das Gummiband',
    text: (F, D) => `Zwei Kinder ziehen an den Enden eines Gummibands in entgegengesetzte Richtungen, jedes mit ${F}. Im genutzten Bereich verhält sich das Gummiband wie eine Feder mit ${D}.`,
  },
  {
    id: 'expander',
    ends: 'hands',
    dUnit: 'N/m',
    D: [200, 250, 300, 400, 500],
    F: [50, 60, 80, 100, 120],
    xRange: [10, 50],
    thing: 'die Feder',
    text: (F, D) => `Beim Training zieht jemand die beiden Griffe eines Expanders mit einer Feder auseinander, mit jeder Hand mit ${F}. Die Feder hat ${D}.`,
  },
  {
    id: 'tauziehen',
    ends: 'hands',
    dUnit: 'N/cm',
    D: [40, 50, 60, 80, 100],
    F: [300, 400, 500, 600, 800],
    xRange: [3, 20],
    thing: 'die Feder',
    text: (F, D) => `Beim Tauziehen ist in das Seil ein Kraftmesser eingebaut; seine Feder hat ${D}. Beide Mannschaften ziehen, jede mit ${F}; niemand bewegt sich.`,
  },
  {
    id: 'wand',
    ends: 'wall',
    dUnit: 'N/m',
    D: [40, 50, 60, 80, 100],
    F: [4, 5, 6, 8, 10, 12],
    xRange: [4, 30],
    thing: 'die Feder',
    anchor: 'der Haken',
    text: (F, D) => `Eine Schraubenfeder mit ${D} ist mit einem Ende an einem Haken in der Wand festgemacht. Am anderen Ende zieht man waagerecht mit ${F}.`,
  },
  {
    id: 'hundeleine',
    ends: 'wall',
    dUnit: 'N/m',
    D: [300, 400, 500, 600],
    F: [40, 50, 60, 80, 100],
    xRange: [6, 30],
    thing: 'das Gummiband',
    anchor: 'der Zaunpfahl',
    text: (F, D) => `Eine Hundeleine ist an einem Zaunpfahl festgebunden; ein Stück von ihr ist ein Gummiband, das sich wie eine Feder mit ${D} verhält. Der Hund zieht mit ${F}.`,
  },
]

function endenTask(c: Ctx, ref: TaskRef, s: EndSit): PhysCalc | null {
  const Du = c.rng.pick(s.D)
  const D = Du * FACTOR[s.dUnit]
  const F = c.rng.pick(s.F)
  const x = F / D
  if (!inRange(s, x / FACTOR.cm)) return null
  const fq0 = (v: number) => fq(v, forceKind(v))
  const fig = (stage: 'given' | 'done') =>
    pullFigure({
      tex: 'D',
      F,
      ends: s.ends,
      stage,
      forceTex: 'F',
      body: s.thing,
      load: {
        x,
        unit: 'cm',
        words: `Last anhängen: Die Kraft an ${s.ends === 'hands' ? 'beiden Enden' : 'der Hand'} wächst bis ${numText(F)} N, die Feder dehnt sich gleichmäßig um ${numText(x / FACTOR.cm)} cm.`,
        caption: T`An beiden Enden zieht dieselbe Kraft $F$${s.anchor ? `, auch ${s.anchor}` : ''}: Gespannt ist ${s.thing} mit $${FF_TEX} = F = ${fq0(F)}$, nicht mit $2\,F$.`,
      },
    })
  const st1 = textStep(c, {
    id: 'spannkraft',
    title: 'Spannkraft',
    question: `Mit welcher Kraft ist ${s.thing} gespannt?`,
    right: T`$${FF_TEX} = F = ${fq0(F)}$`,
    wrong: [
      { rule: 'phys-fed-beide-enden-doppelt', content: T`$${FF_TEX} = 2\,F = ${fq0(2 * F)}$` },
      { rule: 'phys-fed-beide-enden-halb', content: T`$${FF_TEX} = \frac{F}{2} = ${fq0(F / 2)}$` },
      { rule: 'phys-fed-kraefte-aufheben', content: T`$${FF_TEX} = 0$, weil sich die Kräfte aufheben` },
    ],
    hint: s.anchor ? `Was tut ${s.anchor}, damit ${s.thing} nicht mitwandert?` : 'Stell dir vor, statt der einen Hand hielte ein Haken das Ende fest.',
    detailed: T`An jedem Ende zieht eine Kraft $F$ von ${s.thing.startsWith('das') ? 'dem Gummiband' : 'der Feder'} weg${s.anchor ? `; ${s.anchor} hält mit derselben Kraft dagegen, sonst würde ${s.thing} mitwandern` : ''}. Das ist genau die Lage einer Feder, die an einem Haken hängt und an der unten $F$ zieht: gespannt mit $${FF_TEX} = F$.`,
    cards: [C.enden],
    forces: fig('given'),
    formula: false,
    established: T`${FF_TEX} = ${fq0(F)}`,
  })
  const st1Asked = withAsked(st1, {
    'phys-fed-beide-enden-doppelt': s.anchor
      ? { detailed: `Wie stark muss ${s.anchor} ziehen, damit nichts mitwandert? Ist ${s.thing} dann stärker gespannt als an einem Haken, an dessen anderem Ende dieselbe Kraft zieht?`, short: 'Stärker gespannt als am Haken?' }
      : { detailed: 'Stell dir vor, statt der zweiten Hand hielte ein fester Haken das Ende. Müsste der Haken stärker ziehen als die Hand vorher, damit sich nichts bewegt?', short: 'Was müsste ein Haken halten?' },
    'phys-fed-beide-enden-halb': { detailed: 'Mit welcher Kraft wird an jedem einzelnen Ende gezogen? Kommt an einem Ende nur ein Teil davon an?', short: 'Wie stark wird an einem Ende gezogen?' },
    'phys-fed-kraefte-aufheben': { detailed: `Die Kräfte heben sich für ${s.thing} als Ganzes auf. Wäre ${s.thing} deshalb entspannt, obwohl an beiden Enden gezogen wird?`, short: 'Wäre es dann entspannt?' },
  })
  const st2 = valueStep(c, {
    id: 'auslenkung',
    title: 'Auslenkung',
    question: `Um wie viel wird ${s.thing} gedehnt?`,
    sym: 'x',
    si: x,
    kind: 'cm',
    wrongs: [
      { rule: 'phys-fed-beide-enden-doppelt', value: (2 * F) / D },
      { rule: 'phys-fed-beide-enden-halb', value: F / (2 * D) },
      { rule: 'phys-fed-kehrwert', value: (Du / F) * FACTOR.cm },
      { rule: 'phys-fed-cm-nicht-m', value: x * FACTOR.cm },
    ],
    free: true,
    hint: T`$x = \frac{${FF_TEX}}{D}$ mit der Kraft, mit der die Feder gespannt ist.`,
    detailed: T`$x = \frac{${FF_TEX}}{D} = \frac{${fq0(F)}}{${given(Du, s.dUnit)}} = ${fq(x, 'cm')}$.`,
    cards: [C.enden],
  })
  const steps = [st1Asked, st2.step]
  if (!usable(steps, c.focus, FEDER_RULES.enden)) return null
  return {
    task: {
      ref,
      instruction: 'An beiden Enden gezogen',
      note: `${s.text(eqForce('F', F), eq('D', Du, s.dUnit))} Um wie viel wird ${s.thing} gedehnt?`,
      steps,
      cards: [C.enden],
      answerLabel: 'x',
      resultLatex: T`x = ${fq(x, 'cm')}`,
      resultForces: fig('done'),
    },
    form: `fed:2:enden:${s.ends}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Klausurniveau

// Messreihe: Kräfte in gleichen Schritten, gemessene Längen (genau, ohne Streuung); D aus zwei Zeilen, Länge ohne Last, Vorhersage
type MessSit = {
  readonly id: string
  readonly names: readonly Noun[]
  readonly dUnit: 'N/m' | 'N/mm'
  readonly xUnit: XUnit
  readonly D: readonly number[]
  // Schritt der Kraft in N
  readonly step: readonly number[]
  readonly l0: readonly number[]
  readonly maxStretch: number
  readonly text: (n: Noun) => string
}
const MESS: readonly MessSit[] = [
  {
    id: 'labor',
    names: [die('Schraubenfeder'), die('Zugfeder'), die('Stahlfeder')],
    dUnit: 'N/m',
    xUnit: 'cm',
    D: [10, 20, 25, 40, 50],
    step: [0.5, 1, 2],
    l0: [8, 10, 12, 15],
    maxStretch: 30,
    text: (n) => `Im Praktikum hängt ${n.ind} an einem Stativ. Man belastet sie nacheinander mit verschiedenen Kräften und misst jedes Mal ihre Länge:`,
  },
  {
    id: 'pruefstand',
    names: [die('Zugfeder'), die('Rückholfeder')],
    dUnit: 'N/mm',
    xUnit: 'mm',
    D: [2, 2.5, 4, 5, 10],
    step: [20, 50, 100],
    l0: [60, 80, 100, 120],
    maxStretch: 120,
    text: (n) => `Auf einem Prüfstand wird ${n.ind} für eine Maschine gezogen. Bei verschiedenen Kräften misst man ihre Länge:`,
  },
  {
    id: 'kraftmesser',
    names: [der('Kraftmesser'), die('Federwaage')],
    dUnit: 'N/m',
    xUnit: 'cm',
    D: [20, 25, 40, 50],
    step: [0.5, 1, 2],
    l0: [6, 8, 10],
    maxStretch: 20,
    text: (n) => `Für ${n.acc} einer Schülergruppe wird eine neue Feder geprüft. Man hängt verschiedene Gewichtsstücke an und misst die Länge der Feder:`,
  },
]

const tableLatex = (Fs: readonly number[], ls: readonly number[], xUnit: XUnit) =>
  T`\begin{array}{l|${Fs.map(() => 'c').join('')}} F \text{ in N} & ${Fs.map((f) => plainLatex(f)).join(' & ')} \\ \hline l \text{ in ${xUnit}} & ${ls.map((l) => plainLatex(l)).join(' & ')} \end{array}`

function messreiheTask(c: Ctx, ref: TaskRef, s: MessSit, ask: 'laenge' | 'kraft'): PhysCalc | null {
  const ni = c.rng.int(0, s.names.length - 1)
  const Du = c.rng.pick(s.D)
  const D = Du * FACTOR[s.dUnit]
  const step = c.rng.pick(s.step)
  const l0u = c.rng.pick(s.l0)
  const start = c.rng.pick([1, 2])
  const Fs = [0, 1, 2].map((i) => nice(step * (start + i)))
  const per = (f: number) => nice(f / D / FACTOR[s.xUnit])
  // Längen genau mit höchstens einer Nachkommastelle
  const ls = Fs.map((f) => nice(l0u + per(f)))
  if (ls.some((l) => Math.abs(l * 10 - Math.round(l * 10)) > 1e-6)) return null
  if (per(Fs[2]) > s.maxStretch || per(step) < 1) return null
  const X = FACTOR[s.xUnit]
  const st1 = valueStep(c, {
    id: 'federkonstante',
    title: 'Federkonstante',
    question: 'Wie groß ist die Federkonstante der Feder?',
    sym: 'D',
    si: D,
    kind: s.dUnit,
    wrongs: [
      { rule: 'phys-fed-laenge-auslenkung', value: Fs[2] / (ls[2] * X) },
      { rule: 'phys-fed-kehrwert', value: ((ls[2] - ls[0]) / (Fs[2] - Fs[0])) * FACTOR[s.dUnit] },
      ...constantSlips(s, Fs[2] - Fs[0], (ls[2] - ls[0]) * X),
    ],
    hint: 'Vergleiche zwei Zeilen: Um wie viel wächst die Länge, wenn die Kraft um einen Schritt wächst? Die Länge selbst ist nicht die Auslenkung.',
    detailed: T`Aus der ersten und der letzten Messung: $D = \frac{\Delta F}{\Delta l} = \frac{${given(Fs[2], 'N')} - ${given(Fs[0], 'N')}}{${given(ls[2], s.xUnit)} - ${given(ls[0], s.xUnit)}} = ${fq(D, s.dUnit)}$. Die Längen sind nicht die Auslenkungen: Schon ohne Last ist die Feder lang.`,
    cards: [C.kennlinie],
  })
  const l0 = l0u * X
  const st2 = valueStep(c, {
    id: 'laenge0',
    title: 'Länge ohne Last',
    question: 'Wie lang ist die Feder ohne Last?',
    sym: 'l_0',
    si: l0,
    kind: s.xUnit,
    wrongs: [
      { rule: 'phys-fed-l0-erste-messung', value: ls[0] * X },
      { rule: 'phys-fed-laenge-auslenkung', value: Fs[0] / D },
      ...carry(st1.kept, (Dw) => ls[0] * X - Fs[0] / Dw),
    ],
    hint: 'Auch bei der ersten Messung ist die Feder schon gedehnt: Um wie viel?',
    detailed: T`Bei der ersten Messung ist die Feder um $x_1 = \frac{F_1}{D} = ${fq(Fs[0] / D, s.xUnit)}$ gedehnt, also $l_0 = l_1 - x_1 = ${given(ls[0], s.xUnit)} - ${fq(Fs[0] / D, s.xUnit)} = ${fq(l0, s.xUnit)}$.`,
    cards: [C.kennlinie],
  })
  let st3
  let note: string
  let result: string
  let label: string
  let star: { x: number; F: number }
  const head = s.text(s.names[ni])
  if (ask === 'laenge') {
    const Fstar = nice(step * c.rng.pick([5, 6, 7]))
    const l = l0 + Fstar / D
    if (Fstar / D / X > s.maxStretch * 1.6) return null
    star = { x: l / X, F: Fstar }
    st3 = valueStep(c, {
      id: 'laenge',
      title: 'Vorhersage',
      question: T`Wie lang ist die Feder bei $F^* = ${given(Fstar, 'N')}$?`,
      sym: 'l^*',
      si: l,
      kind: s.xUnit,
      wrongs: [
        { rule: 'phys-fed-laenge-auslenkung', value: Fstar / D },
        { rule: 'phys-fed-l0-erste-messung', value: ls[0] * X + Fstar / D },
        ...carry(st1.kept, (Dw) => l0 + Fstar / Dw),
      ],
      free: true,
      hint: 'Länge ohne Last plus die Auslenkung durch die neue Kraft.',
      detailed: T`$l^* = l_0 + \frac{F^*}{D} = ${fq(l0, s.xUnit)} + ${fq(Fstar / D, s.xUnit)} = ${fq(l, s.xUnit)}$.`,
      cards: [C.kennlinie],
    })
    note = `${head}\n$${tableLatex(Fs, ls, s.xUnit)}$\n` + T`Wie lang ist die Feder bei $F^* = ${given(Fstar, 'N')}$, wenn sie sich weiter so verhält?`
    result = T`l^* = ${fq(l, s.xUnit)}`
    label = 'l^*'
  } else {
    const lstar = nice(ls[2] + per(step) * c.rng.pick([2, 3, 4]))
    const Fstar = D * (lstar * X - l0)
    star = { x: lstar, F: Fstar }
    st3 = valueStep(c, {
      id: 'kraft',
      title: 'Vorhersage',
      question: T`Welche Kraft dehnt die Feder auf $l^* = ${given(lstar, s.xUnit)}$?`,
      sym: 'F^*',
      si: Fstar,
      kind: forceKind(Fstar),
      wrongs: [
        { rule: 'phys-fed-laenge-auslenkung', value: D * lstar * X },
        { rule: 'phys-fed-l0-erste-messung', value: D * (lstar - ls[0]) * X },
        ...carry(st1.kept, (Dw) => Dw * (lstar * X - l0)),
      ],
      free: true,
      hint: 'Erst die Auslenkung gegenüber der Länge ohne Last, dann das Hookesche Gesetz.',
      detailed: T`$F^* = D\,(l^* - l_0) = ${fq(D, s.dUnit)} \cdot ${fq(lstar * X - l0, s.xUnit)} = ${fq(Fstar, forceKind(Fstar))}$.`,
      cards: [C.kennlinie],
    })
    note = `${head}\n$${tableLatex(Fs, ls, s.xUnit)}$\n` + T`Mit welcher Kraft muss man ziehen, damit sie $l^* = ${given(lstar, s.xUnit)}$ lang ist?`
    result = T`F^* = ${fq(Fstar, forceKind(Fstar))}`
    label = 'F^*'
  }
  const steps = [st1.step, st2.step, st3.step]
  if (!usable(steps, c.focus, FEDER_RULES.messreihe)) return null
  const points: KennPoint[] = [...Fs.map((f, i) => ({ x: ls[i], F: f, color: 'a' as const })), { x: l0u, F: 0, label: 'l_0', color: 'b', hollow: true }, { x: star.x, F: star.F, label: '*', color: 'r' }]
  const resultGraph = kennGraph({
    lines: [{ D, start: l0u, color: 'a' }],
    points,
    xMax: Math.max(star.x, ...ls) * 1.08,
    FMax: Math.max(star.F, ...Fs) * 1.1,
    unit: s.xUnit,
    xSym: 'l',
    caption: T`Kennlinie aus der Messreihe: Die Messpunkte liegen auf einer Geraden mit der Steigung $D$. Sie schneidet die Achse $F = 0$ bei der Länge ohne Last $l_0 = ${fq(l0, s.xUnit)}$, nicht bei $0$.`,
  })
  return {
    task: {
      ref,
      instruction: 'Messreihe einer Feder',
      note,
      steps,
      cards: [C.kennlinie],
      answerLabel: label,
      resultLatex: result,
      resultGraph,
    },
    form: `fed:3:messreihe:${ask}`,
    substance: `${s.id}-${ni}`,
  }
}

// Kraftmesser zwischen zwei gleichen Lasten über zwei Rollen
type MeterSit = {
  readonly id: string
  readonly dUnit: DUnit
  readonly D: readonly number[]
  readonly mUnit: 'g' | 'kg'
  readonly m: readonly number[]
  readonly xRange: readonly [number, number]
  // Wörter für die Last
  readonly words: readonly string[]
  readonly text: (m: string, D: string, word: string) => string
}
const METERS: readonly MeterSit[] = [
  {
    id: 'labor',
    dUnit: 'N/m',
    D: [50, 80, 100, 125, 200],
    mUnit: 'g',
    m: [100, 150, 200, 250, 300, 400],
    xRange: [1, 12],
    words: ['Wägestück', 'Gewichtsstück'],
    text: (m, D, w) => `Ein Kraftmesser liegt auf einem glatten Tisch. An seinen beiden Enden sind Fäden befestigt, die über Rollen an den Tischkanten laufen; an jedem Faden hängt ein ${w} mit ${m}. Die Feder im Kraftmesser hat ${D}.`,
  },
  {
    id: 'werkstatt',
    dUnit: 'N/cm',
    D: [2, 3, 4, 5],
    mUnit: 'kg',
    m: [1, 1.5, 2, 2.5, 3],
    xRange: [1, 15],
    words: ['Eimer', 'Kanister'],
    text: (m, D, w) => `Eine Federwaage liegt waagerecht auf einer glatten Werkbank. Von jedem ihrer Enden läuft ein Seil über eine Rolle an der Kante der Werkbank zu einem ${w} mit ${m}. Die Feder der Waage hat ${D}.`,
  },
  {
    id: 'turnhalle',
    dUnit: 'N/cm',
    D: [5, 8, 10, 12],
    mUnit: 'kg',
    m: [4, 5, 6, 8, 10],
    xRange: [2, 15],
    words: ['Sandsack', 'Medizinball im Netz'],
    text: (m, D, w) => `In einer Turnhalle liegt ein Kraftmesser mit einer Feder mit ${D} auf einem glatten Kasten. Von seinen Enden laufen Seile über Rollen an den Kanten des Kastens; an jedem hängt ein ${w} mit ${m}.`,
  },
  {
    id: 'geruest',
    dUnit: 'N/mm',
    D: [2, 3, 4, 5],
    mUnit: 'kg',
    m: [10, 15, 20, 25, 30],
    xRange: [2, 15],
    words: ['Eimer mit Mörtel', 'Kübel mit Steinen'],
    text: (m, D, w) => `Auf einem Gerüst liegt eine Federwaage mit einer Feder mit ${D} auf einer glatten Bohle. Von jedem Ende läuft ein Seil über eine Rolle an der Kante; an jedem hängt ein ${w} mit ${m}.`,
  },
]

function rollenTask(c: Ctx, ref: TaskRef, s: MeterSit): PhysCalc | null {
  const wi = c.rng.int(0, s.words.length - 1)
  const Du = c.rng.pick(s.D)
  const D = Du * FACTOR[s.dUnit]
  const mu = c.rng.pick(s.m)
  const m = mu * FACTOR[s.mUnit]
  const F = m * G
  const x = F / D
  if (!inRange(s, x / FACTOR.cm)) return null
  const fig = (stage: 'given' | 'done') =>
    meterFigure({
      F,
      stage,
      loadTex: 'm',
      forceTex: T`F_\mathrm{S}`,
      body: 'den Kraftmesser',
      load: {
        x,
        unit: 'cm',
        words: `Last anhängen: Beide Lasten ziehen gleich stark, die Feder dehnt sich um ${numText(x / FACTOR.cm)} cm.`,
        caption: T`Jedes Seil zieht mit $F_\mathrm{S} = m\,g$. Der Kraftmesser zeigt $${fq(F, 'N')}$: so viel, als hinge an ihm nur eine Last und das andere Ende an einem Haken.`,
      },
    })
  const st1 = textStep(c, {
    id: 'anzeige',
    title: 'Anzeige',
    question: 'Welche Kraft zeigt der Kraftmesser an?',
    right: T`F = m\,g = ${fq(F, 'N')}`,
    wrong: [
      { rule: 'phys-fed-beide-enden-doppelt', content: T`F = 2\,m\,g = ${fq(2 * F, 'N')}` },
      { rule: 'phys-fed-beide-enden-halb', content: T`F = \frac{m\,g}{2} = ${fq(F / 2, 'N')}` },
      { rule: 'phys-fed-kraefte-aufheben', content: T`F = 0` },
    ],
    hint: 'Jedes Seil zieht mit der Gewichtskraft einer Last. Wie wäre es, wenn das eine Ende an einem Haken hinge?',
    detailed: T`Beide Lasten ruhen, jedes Seil zieht mit $F_\mathrm{S} = m\,g$. Der Kraftmesser wird an beiden Enden mit $m\,g$ gezogen, so wie eine Feder am Haken mit einer Last daran: Er zeigt $m\,g = ${fq(F, 'N')}$.`,
    cards: [C.enden],
    forces: fig('given'),
  })
  const st2 = valueStep(c, {
    id: 'auslenkung',
    title: 'Auslenkung',
    question: 'Um wie viel ist die Feder im Kraftmesser gedehnt?',
    sym: 'x',
    si: x,
    kind: 'cm',
    wrongs: [
      { rule: 'phys-fed-beide-enden-doppelt', value: (2 * F) / D },
      { rule: 'phys-fed-beide-enden-halb', value: F / (2 * D) },
      { rule: 'phys-grav-masse-gewicht', value: m / D },
      ...(s.mUnit === 'g' ? [{ rule: 'phys-kb-masse-nicht-kg', value: (mu * G) / D }] : []),
      { rule: 'phys-fed-cm-nicht-m', value: x * FACTOR.cm },
    ],
    free: true,
    hint: T`$x = \frac{F}{D}$ mit der Kraft, die der Kraftmesser anzeigt.`,
    detailed: T`$x = \frac{m\,g}{D} = \frac{${fq(F, 'N')}}{${given(Du, s.dUnit)}} = ${fq(x, 'cm')}$.`,
    cards: [C.enden],
  })
  const st1Asked = withAsked(st1, {
    'phys-fed-beide-enden-doppelt': { detailed: 'Ersetze eine der beiden Lasten in Gedanken durch einen Haken in der Wand. Müsste der Haken stärker ziehen als die Last vorher, damit sich nichts bewegt?', short: 'Was müsste ein Haken halten?' },
    'phys-fed-beide-enden-halb': { detailed: 'Mit welcher Kraft zieht jedes Seil an seinem Ende des Kraftmessers?', short: 'Wie stark zieht jedes Seil?' },
    'phys-fed-kraefte-aufheben': { detailed: 'An beiden Enden wird gezogen. Kann die Feder im Kraftmesser dabei entspannt bleiben?', short: 'Bleibt die Feder entspannt?' },
  })
  const steps = [st1Asked, st2.step]
  if (!usable(steps, c.focus, FEDER_RULES.rollen)) return null
  return {
    task: {
      ref,
      instruction: 'Kraftmesser zwischen zwei Lasten',
      note: `${s.text(eq('m', mu, s.mUnit), eq('D', Du, s.dUnit), s.words[wi])} Reibung und die Massen von Seilen und Rollen kannst du vernachlässigen. ${G_TEXT} Um wie viel ist die Feder gedehnt, wenn alles ruht?`,
      steps,
      cards: [C.enden],
      answerLabel: 'x',
      resultLatex: T`x = ${fq(x, 'cm')}`,
      resultForces: fig('done'),
    },
    form: 'fed:3:rollen',
    substance: `${s.id}-${wi}`,
  }
}

// Kennlinien zweier Federn ablesen, dann die Ersatzfeder und die Auslenkung unter einer Last
const PURPOSES = ['Für einen Versuch im Praktikum', 'Für eine Federwaage', 'Für den Haken eines Spielzeugkrans', 'Für ein Messgerät in der Werkstatt'] as const
function kennlinienTask(c: Ctx, ref: TaskRef, s: OneSit, arr: 'parallel' | 'reihe'): PhysCalc | null {
  const pi = c.rng.int(0, PURPOSES.length - 1)
  const [DAu, DBu] = c.rng.shuffle([...s.D]).slice(0, 2).sort((a, b) => b - a)
  if (DAu / DBu < 1.4) return null
  const DA = DAu * FACTOR[s.dUnit]
  const DB = DBu * FACTOR[s.dUnit]
  const xP = c.rng.pick(s.x)
  const X = FACTOR[s.xUnit]
  const FA = nice(DA * xP * X)
  const FB = nice(DB * xP * X)
  if ([FA, FB].some((f) => Math.abs(f * 100 - Math.round(f * 100)) > 1e-6)) return null
  const Dg = arr === 'parallel' ? DA + DB : (DA * DB) / (DA + DB)
  const F = c.rng.pick(s.F)
  const x = F / Dg
  if (!inRange(s, x / X)) return null
  const graph = kennGraph({
    lines: [
      { D: DA, color: 'a', label: 'A' },
      { D: DB, color: 'b', label: 'B' },
    ],
    points: [
      { x: xP, F: FA, color: 'a' },
      { x: xP, F: FB, color: 'b' },
    ],
    xMax: xP * 1.3,
    FMax: FA * 1.3,
    unit: s.xUnit,
    xSym: 'x',
    caption: T`Kennlinien der Federn A und B; die Punkte liegen bei $x = ${given(xP, s.xUnit)}$.`,
  })
  const st1 = valueStep(c, {
    id: 'feder-a',
    title: 'Feder A',
    question: 'Lies ab: Wie groß ist die Federkonstante von Feder A?',
    sym: 'D_\\mathrm{A}',
    si: DA,
    kind: s.dUnit,
    wrongs: [{ rule: 'phys-fed-kehrwert', value: (xP / FA) * FACTOR[s.dUnit] }, ...constantSlips(s, FA, xP * X)],
    hint: 'Die Steigung der Kennlinie ist die Federkonstante.',
    detailed: T`$D_\mathrm{A} = \frac{${givenForce(FA)}}{${given(xP, s.xUnit)}} = ${fq(DA, s.dUnit)}$.`,
    cards: [C.kennlinie],
  })
  const st2 = valueStep(c, {
    id: 'feder-b',
    title: 'Feder B',
    question: 'Und von Feder B?',
    sym: 'D_\\mathrm{B}',
    si: DB,
    kind: s.dUnit,
    wrongs: [{ rule: 'phys-fed-kehrwert', value: (xP / FB) * FACTOR[s.dUnit] }, ...constantSlips(s, FB, xP * X)],
    hint: 'Die flachere Kennlinie gehört zur weicheren Feder.',
    detailed: T`$D_\mathrm{B} = \frac{${givenForce(FB)}}{${given(xP, s.xUnit)}} = ${fq(DB, s.dUnit)}$.`,
    cards: [C.kennlinie],
  })
  const st3 = valueStep(c, {
    id: 'ersatz',
    title: 'Ersatzfeder',
    question: arr === 'parallel' ? 'Die Federn werden nebeneinander gehängt und tragen die Last gemeinsam. Wie groß ist die Federkonstante der Ersatzfeder?' : 'Die Federn werden hintereinander gehängt. Wie groß ist die Federkonstante der Ersatzfeder?',
    sym: D_GES,
    si: Dg,
    kind: s.dUnit,
    wrongs:
      arr === 'parallel'
        ? [{ rule: 'phys-fed-parallel-wie-reihe', value: (DA * DB) / (DA + DB) }, { rule: 'phys-fed-mittelwert', value: (DA + DB) / 2 }]
        : [{ rule: 'phys-fed-reihe-wie-parallel', value: DA + DB }, { rule: 'phys-fed-mittelwert', value: (DA + DB) / 2 }, { rule: 'phys-fed-kehrwert-vergessen', value: (1 / DAu + 1 / DBu) * FACTOR[s.dUnit] }],
    hint: arr === 'parallel' ? 'Nebeneinander dehnen sich beide gleich weit; ihre Kräfte addieren sich.' : 'Hintereinander trägt jede die ganze Last; ihre Auslenkungen addieren sich.',
    detailed: arr === 'parallel' ? T`$${D_GES} = D_\mathrm{A} + D_\mathrm{B} = ${fq(Dg, s.dUnit)}$.` : T`$\frac{1}{${D_GES}} = \frac{1}{D_\mathrm{A}} + \frac{1}{D_\mathrm{B}}$, also $${D_GES} = \frac{D_\mathrm{A}\,D_\mathrm{B}}{D_\mathrm{A} + D_\mathrm{B}} = ${fq(Dg, s.dUnit)}$.`,
    cards: [C.ersatz],
  })
  const st4 = valueStep(c, {
    id: 'auslenkung',
    title: 'Auslenkung',
    question: T`Um wie viel dehnt die Kraft $F = ${givenForce(F)}$ die beiden Federn zusammen?`,
    sym: 'x',
    si: x,
    kind: s.xUnit,
    wrongs: [...carry(st3.kept, (Dw) => F / Dw), ...carry(st1.kept, (Dw) => F / (arr === 'parallel' ? Dw + DB : (Dw * DB) / (Dw + DB))), ...stretchSlips({ dUnit: 'N/m', xUnit: s.xUnit }, F, Dg)],
    free: true,
    hint: T`$x = \frac{F}{${D_GES}}$.`,
    detailed: T`$x = \frac{F}{${D_GES}} = \frac{${givenForce(F)}}{${fq(Dg, s.dUnit)}} = ${fq(x, s.xUnit)}$.`,
    cards: [C.ersatz],
  })
  const steps = [st1.step, st2.step, st3.step, st4.step]
  if (!usable(steps, c.focus, FEDER_RULES.kennlinien)) return null
  const stages: SpringStage[] = arr === 'parallel' ? [{ items: [{ tex: 'D_\\mathrm{A}', D: DA }, { tex: 'D_\\mathrm{B}', D: DB }] }] : [{ items: [{ tex: 'D_\\mathrm{A}', D: DA }], xTex: 'x_\\mathrm{A}' }, { items: [{ tex: 'D_\\mathrm{B}', D: DB }], xTex: 'x_\\mathrm{B}' }]
  return {
    task: {
      ref,
      instruction: 'Zwei Kennlinien',
      note: T`${PURPOSES[pi]} vergleicht man zwei Federn A und B; ihre Kennlinien sind unten gemessen. Beide Federn werden ${arr === 'parallel' ? 'nebeneinander an eine Querstange gehängt, die waagerecht bleibt, und tragen eine Last gemeinsam' : 'hintereinander gehängt, B an das untere Ende von A'}. ${NO_MASS} Um wie viel dehnt die Kraft $F = ${givenForce(F)}$ die beiden Federn zusammen?`,
      steps,
      cards: [C.kennlinie, C.ersatz],
      answerLabel: 'x',
      resultLatex: T`x = ${fq(x, s.xUnit)}`,
      graph,
      resultForces: ersatzFigure(stages, F, 'done', s.mode === 'press', s.xUnit, { pushTex: 'F', body: 'den Griff', dUnit: s.dUnit }),
    },
    form: `fed:3:kennlinien:${arr}`,
    substance: `${s.id}-${pi}`,
  }
}

function federTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = FEDER_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => FEDER_RULES[v].includes(focus)) : all
  const variant = (sub && all.includes(sub as FederVariant) ? sub : rng.pick(fitting.length > 0 ? fitting : all)) as FederVariant
  const loaded = ONE.filter((s) => s.m && s.load)
  switch (variant) {
    case 'kraft':
      return attempt(() => kraftTask(c, ref, rng.pick(ONE)))
    case 'auslenkung':
      return attempt(() => auslenkungTask(c, ref, rng.pick(ONE)))
    case 'federkonstante':
      return attempt(() => konstanteTask(c, ref, rng.pick(ONE)))
    case 'masse':
      return attempt(() => masseTask(c, ref, rng.pick(loaded)))
    case 'laenge': {
      // gezielt „gedrückt länger gerechnet“: nur Druckfedern
      const pool = focus === 'phys-fed-druck-plus' ? loaded.filter((s) => s.mode === 'press') : loaded
      const ask = focus === 'phys-fed-druck-plus' ? 'l' : rng.pick(['l', 'l', 'D'] as const)
      return attempt(() => laengeTask(c, ref, rng.pick(pool), ask))
    }
    case 'kennlinie':
      return attempt(() => kennlinieTask(c, ref, rng.pick(ONE), rng.pick(['kraft', 'weg'] as const)))
    case 'enden':
      return attempt(() => endenTask(c, ref, rng.pick(ENDS)))
    case 'messreihe':
      return attempt(() => messreiheTask(c, ref, rng.pick(MESS), rng.pick(['laenge', 'kraft'] as const)))
    case 'rollen':
      return attempt(() => rollenTask(c, ref, rng.pick(METERS)))
    case 'kennlinien': {
      const arr = focus === 'phys-fed-parallel-wie-reihe' ? 'parallel' : focus && ['phys-fed-reihe-wie-parallel', 'phys-fed-kehrwert-vergessen'].includes(focus) ? 'reihe' : rng.pick(['parallel', 'reihe'] as const)
      return attempt(() => kennlinienTask(c, ref, rng.pick(ONE.filter((s) => s.mode === 'hang')), arr))
    }
  }
}

// ================================================================ Rechenart „ersatzfeder“

// Bild der Anordnung: entspannt (Schritte) bzw. gedehnt mit Ersatzfeder und „Last anhängen“ (Ergebnis)
// dUnit: Einheit der Ersatzfeder unter dem Bild; example: die Kraft steht nicht in der Aufgabe, sie ist nur ein Beispiel
function ersatzFigure(stages: readonly SpringStage[], F: number, stage: 'given' | 'done', press: boolean, xUnit: XUnit, o: { loadTex?: string; pushTex?: string; body: string; dUnit?: DUnit; example?: boolean }): ForceFigure {
  const dUnit = o.dUnit ?? 'N/m'
  const intro = o.example ? T`Zum Beispiel mit $F = ${givenForce(F)}$: ` : ''
  const many = stages.length > 1 || stages[0].items.length > 1
  const sameSprings = stages.every((st) => st.items.every((it) => it.D === st.items[0].D))
  const x = stages.reduce((sum, st) => sum + F / st.items.reduce((a, it) => a + it.D, 0), 0)
  const Dg = F / x
  return stackFigure({
    stages,
    F,
    stage,
    press,
    ...(many ? { equivalent: D_GES } : {}),
    ...(o.loadTex ? { loadTex: o.loadTex } : {}),
    ...(o.pushTex ? { pushTex: o.pushTex } : {}),
    body: o.body,
    load: {
      x,
      unit: xUnit,
      words: many
        ? `Last anhängen${o.example ? ` (Beispiel mit ${numText(F)} N)` : ''}: Die Anordnung und die Ersatzfeder daneben werden gleich belastet und ${press ? 'zusammengedrückt' : 'gedehnt'}, beide um ${numText(x / FACTOR[xUnit])} ${xUnit}.`
        : `Last anhängen: Die Feder wird langsam belastet und ${press ? 'zusammengedrückt' : 'gedehnt'}, am Ende um ${numText(x / FACTOR[xUnit])} ${xUnit}.`,
      caption: !many
        ? T`${intro}Ein Stück der Feder ${press ? 'wird' : 'dehnt sich'} bei derselben Last weniger weit${press ? ' zusammengedrückt' : ''} als die ganze Feder: $x = ${fq(x, xUnit)}$.`
        : stages.length > 1 && stages.some((st) => st.items.length > 1)
          ? T`${intro}Die Federn nebeneinander dehnen sich gleich weit, ihre Federkonstanten addieren sich; mit der anderen Feder hängen sie in Reihe, jede Stufe trägt die ganze Last. Die Ersatzfeder mit $${D_GES} = ${fq(Dg, dUnit)}$ dehnt sich unter derselben Last genauso weit: $x = ${fq(x, xUnit)}$.`
          : stages.length > 1
          ? T`${intro}In Reihe trägt jede Feder die ganze Last, die Auslenkungen addieren sich. Die Ersatzfeder mit $${D_GES} = ${fq(Dg, dUnit)}$ ${press ? 'wird' : 'dehnt sich'} unter derselben Last genauso weit${press ? ' zusammengedrückt' : ''}: $x = ${fq(x, xUnit)}$.`
          : T`${intro}Parallel dehnen sich alle Federn gleich weit${sameSprings ? ' und teilen sich die Last' : ', die härtere trägt mehr'}. Die Ersatzfeder mit $${D_GES} = ${fq(Dg, dUnit)}$ ${press ? 'wird' : 'dehnt sich'} unter derselben Last genauso weit${press ? ' zusammengedrückt' : ''}: $x = ${fq(x, xUnit)}$.`,
    },
  })
}

type Arr = 'parallel' | 'reihe'
type PairSit = {
  readonly id: string
  readonly arr: readonly Arr[]
  readonly mode: 'hang' | 'press'
  readonly dUnit: DUnit
  readonly D1: readonly number[]
  readonly D2?: readonly number[]
  readonly xUnit: XUnit
  readonly mUnit: 'g' | 'kg'
  readonly m: readonly number[]
  readonly xRange: readonly [number, number]
  // Varianten eines Worts im Text (Feder, Gerät …)
  readonly words: readonly string[]
  // Name der Feder mit D_1 im Satz (Nominativ)
  readonly first: (arr: Arr, word: string) => string
  readonly text: (arr: Arr, D1: string, D2: string, word: string) => string
  readonly load: (arr: Arr, m: string) => string
}
const PAIRS: readonly PairSit[] = [
  {
    id: 'labor',
    arr: ['parallel', 'reihe'],
    mode: 'hang',
    dUnit: 'N/m',
    D1: [10, 15, 20, 25, 30, 40, 50, 60],
    xUnit: 'cm',
    mUnit: 'g',
    m: [50, 80, 100, 120, 150, 200, 250, 300],
    xRange: [1, 40],
    words: ['Schraubenfedern', 'Stahlfedern', 'Zugfedern'],
    first: (arr) => (arr === 'parallel' ? 'die erste Feder' : 'die obere Feder'),
    text: (arr, D1, D2, w) =>
      arr === 'parallel'
        ? `Zwei ${w} mit ${D1} und ${D2} hängen nebeneinander an einem Stativ; ihre unteren Enden sind an einer leichten Querstange befestigt.`
        : `Zwei ${w} mit ${D1} und ${D2} hängen hintereinander an einem Stativ: Die zweite hängt am unteren Ende der ersten.`,
    load: (arr, m) => (arr === 'parallel' ? `An die Querstange hängt man ein Wägestück mit ${m}, so dass die Stange waagerecht bleibt.` : `An das untere Ende hängt man ein Wägestück mit ${m}.`),
  },
  {
    id: 'kraftmesser',
    arr: ['reihe'],
    mode: 'hang',
    dUnit: 'N/m',
    D1: [50, 80, 100, 125, 160, 200],
    xUnit: 'cm',
    mUnit: 'g',
    m: [100, 150, 200, 250, 300, 400, 500],
    xRange: [1, 20],
    words: ['Kraftmesser', 'Federkraftmesser'],
    first: (_arr, w) => `die Feder im oberen ${w}`,
    text: (_arr, D1, D2, w) => `Zwei ${w} hängen hintereinander, der untere am Haken des oberen. Die Feder im oberen hat ${D1}, die im unteren ${D2}.`,
    load: (_arr, m) => `Unten hängt man einen Körper mit ${m} an.`,
  },
  {
    id: 'lampe',
    arr: ['reihe'],
    mode: 'hang',
    dUnit: 'N/m',
    D1: [100, 150, 200, 250, 300],
    D2: [400, 500, 600, 800],
    xUnit: 'cm',
    mUnit: 'kg',
    m: [0.5, 0.8, 1, 1.2, 1.5, 2],
    xRange: [1, 20],
    words: ['Gummiband', 'Gummiseil'],
    first: (_arr, w) => `das ${w}`,
    text: (_arr, D1, D2, w) => `Eine Lampe hängt an einer Schraubenfeder mit ${D2}. Die Feder hängt an einem ${w}, das an der Decke befestigt ist und sich wie eine Feder mit ${D1} verhält.`,
    load: (_arr, m) => `Die Lampe hat die Masse ${m}.`,
  },
  {
    id: 'hopser',
    arr: ['parallel'],
    mode: 'hang',
    dUnit: 'N/m',
    D1: [150, 200, 250, 300, 400, 500],
    xUnit: 'cm',
    mUnit: 'kg',
    m: [6, 7, 8, 9, 10, 12],
    xRange: [5, 40],
    words: ['Gummibändern', 'Expanderseilen'],
    first: (_arr, w) => (w === 'Gummibändern' ? 'das erste Gummiband' : 'das erste Expanderseil'),
    text: (_arr, D1, D2, w) => `Ein Babyhopser hängt im Türrahmen an zwei ${w} nebeneinander, die wie Federn mit ${D1} und ${D2} wirken.`,
    load: (_arr, m) => `Im Sitz sitzt ein Baby mit ${m}; der Sitz hängt waagerecht und hat fast keine Masse.`,
  },
  {
    id: 'anhaenger',
    arr: ['parallel'],
    mode: 'press',
    dUnit: 'N/mm',
    D1: [30, 40, 50, 60, 80],
    xUnit: 'mm',
    mUnit: 'kg',
    m: [200, 300, 400, 500, 600, 800],
    xRange: [10, 120],
    words: ['Anhängers', 'Bootsanhängers'],
    first: () => 'die erste Feder',
    text: (_arr, D1, D2, w) => `Die Achse eines ${w} ist über zwei Federn mit dem Rahmen verbunden. Nach einer Reparatur hat die eine Feder ${D1}, die andere ${D2}.`,
    load: (_arr, m) => `Er wird so beladen, dass der Rahmen waagerecht bleibt; auf die beiden Federn drückt zusammen eine Masse von ${m}.`,
  },
  {
    id: 'maschine',
    arr: ['parallel'],
    mode: 'press',
    dUnit: 'N/mm',
    D1: [20, 25, 30, 40, 50, 60],
    xUnit: 'mm',
    mUnit: 'kg',
    m: [100, 150, 200, 250, 300, 400],
    xRange: [5, 60],
    words: ['Pumpe', 'Werkzeugmaschine', 'Waschmaschine'],
    first: () => 'das erste Federelement',
    text: (_arr, D1, D2, w) => `Eine ${w} steht auf zwei verschieden harten Federelementen nebeneinander, mit ${D1} und ${D2}.`,
    load: (_arr, m) => `Sie hat die Masse ${m} und ist so aufgestellt, dass sie waagerecht bleibt.`,
  },
  {
    id: 'gabel',
    arr: ['parallel'],
    mode: 'press',
    dUnit: 'N/mm',
    D1: [3, 4, 5, 6, 8],
    xUnit: 'mm',
    mUnit: 'kg',
    m: [25, 30, 35, 40],
    xRange: [10, 60],
    words: ['Mountainbikes', 'Trekkingrads'],
    first: () => 'die Feder im linken Holm',
    text: (_arr, D1, D2, w) => `Die Federgabel eines ${w} hat zwei Holme nebeneinander. Im linken steckt eine Feder mit ${D1}, im rechten eine mit ${D2}.`,
    load: (_arr, m) => `Auf die Gabel drückt beim Fahren eine Masse von ${m}; die Gabelbrücke bleibt dabei waagerecht.`,
  },
  {
    id: 'sitz',
    arr: ['reihe'],
    mode: 'press',
    dUnit: 'N/mm',
    D1: [5, 8, 10, 12, 15],
    D2: [20, 25, 30, 40],
    xUnit: 'mm',
    mUnit: 'kg',
    m: [50, 60, 70, 80, 90],
    xRange: [10, 160],
    words: ['Bürostuhl', 'Fahrersitz'],
    first: () => 'das Polster',
    text: (_arr, D1, D2, w) => `Ein ${w} hat ein Schaumstoffpolster mit ${D1}, das auf einer Stahlfeder mit ${D2} liegt: Polster und Feder geben hintereinander nach.`,
    load: (_arr, m) => `Auf den Sitz drückt eine Masse von ${m}.`,
  },
  {
    id: 'rad',
    arr: ['reihe'],
    mode: 'press',
    dUnit: 'N/mm',
    D1: [20, 25, 30, 35],
    D2: [150, 180, 200, 220, 250],
    xUnit: 'mm',
    mUnit: 'kg',
    m: [250, 300, 350, 400, 450],
    xRange: [40, 250],
    words: ['Autos', 'Kleintransporters'],
    first: () => 'die Fahrwerksfeder',
    text: (_arr, D1, D2, w) => `An einem Rad eines ${w} federn die Fahrwerksfeder mit ${D1} und der Reifen mit ${D2} hintereinander: Der Reifen trägt die Feder, die Feder die Karosserie.`,
    load: (_arr, m) => `Auf dieses Rad drückt eine Masse von ${m}.`,
  },
]

type PairSetup = { readonly s: PairSit; readonly wi: number; readonly arr: Arr; readonly D1u: number; readonly D2u: number; readonly D1: number; readonly D2: number; readonly Dg: number }
function setupPair(c: Ctx, s: PairSit, arr?: Arr): PairSetup | null {
  const a = arr ?? c.rng.pick(s.arr)
  if (!s.arr.includes(a)) return null
  const D1u = c.rng.pick(s.D1)
  const D2u = c.rng.pick(s.D2 ?? s.D1)
  if (D1u === D2u) return null
  const ratio = Math.max(D1u, D2u) / Math.min(D1u, D2u)
  // nicht zu ungleich (sonst sind die Maßlinien im Bild zu kurz), aber deutlich verschieden
  if (s.D2 === undefined && (ratio > 3 || ratio < 1.2)) return null
  const D1 = D1u * FACTOR[s.dUnit]
  const D2 = D2u * FACTOR[s.dUnit]
  const Dg = a === 'parallel' ? D1 + D2 : (D1 * D2) / (D1 + D2)
  return { s, wi: c.rng.int(0, s.words.length - 1), arr: a, D1u, D2u, D1, D2, Dg }
}
const pairStages = (p: PairSetup): SpringStage[] => {
  if (p.arr === 'parallel') return [{ items: [{ tex: 'D_1', D: p.D1 }, { tex: 'D_2', D: p.D2 }] }]
  const one: SpringStage = { items: [{ tex: 'D_1', D: p.D1 }], xTex: 'x_1' }
  const two: SpringStage = { items: [{ tex: 'D_2', D: p.D2 }], xTex: 'x_2' }
  // auf dem Boden: die untere (tragende) Feder zuerst
  return p.s.mode === 'press' ? [two, one] : [one, two]
}
const firstOf = (p: PairSetup) => p.s.first(p.arr, p.s.words[p.wi])
const pairText = (p: PairSetup) => p.s.text(p.arr, eq('D_1', p.D1u, p.s.dUnit), eq('D_2', p.D2u, p.s.dUnit), p.s.words[p.wi])

// Formeln der Ersatzfeder für zwei Federn
const PARALLEL_FX: { right: Fx; alts: readonly AltFx[] } = {
  right: { tex: T`${D_GES} = D_1 + D_2`, f: (q) => q.D1 + q.D2 },
  alts: [
    { rule: 'phys-fed-parallel-wie-reihe', tex: T`\frac{1}{${D_GES}} = \frac{1}{D_1} + \frac{1}{D_2}`, f: (q) => (q.D1 * q.D2) / (q.D1 + q.D2) },
    { rule: 'phys-fed-mittelwert', tex: T`${D_GES} = \frac{D_1 + D_2}{2}`, f: (q) => (q.D1 + q.D2) / 2 },
  ],
}
const SERIES_FX: { right: Fx; alts: readonly AltFx[] } = {
  right: { tex: T`\frac{1}{${D_GES}} = \frac{1}{D_1} + \frac{1}{D_2}`, f: (q) => (q.D1 * q.D2) / (q.D1 + q.D2) },
  alts: [
    { rule: 'phys-fed-reihe-wie-parallel', tex: T`${D_GES} = D_1 + D_2`, f: (q) => q.D1 + q.D2 },
    { rule: 'phys-fed-mittelwert', tex: T`${D_GES} = \frac{D_1 + D_2}{2}`, f: (q) => (q.D1 + q.D2) / 2 },
  ],
}
const PARALLEL_DETAILED = T`Nebeneinander dehnen sich beide Federn um dasselbe $x$; jede zieht mit $D_i\,x$, zusammen $(D_1 + D_2)\,x$. Eine einzelne Feder, die das ebenso leistet (Ersatzfeder), hat $${D_GES} = D_1 + D_2$: Parallel wird es härter.`
const SERIES_DETAILED = T`Hintereinander trägt jede Feder die ganze Kraft $F$ und dehnt sich um $\frac{F}{D_i}$; zusammen $x = \frac{F}{D_1} + \frac{F}{D_2}$. Die Ersatzfeder hat darum $\frac{1}{${D_GES}} = \frac{1}{D_1} + \frac{1}{D_2}$, für zwei Federn $${D_GES} = \frac{D_1\,D_2}{D_1 + D_2}$: In Reihe wird es weicher.`
// falsche Werte der Ersatzfeder (in SI) mit den Zahlen Du der Aufgabe
const ersatzWrongs = (p: { arr: Arr; D1: number; D2: number; D1u: number; D2u: number; dUnit: DUnit }): Wrong[] =>
  p.arr === 'parallel'
    ? [{ rule: 'phys-fed-parallel-wie-reihe', value: (p.D1 * p.D2) / (p.D1 + p.D2) }, { rule: 'phys-fed-mittelwert', value: (p.D1 + p.D2) / 2 }]
    : [{ rule: 'phys-fed-reihe-wie-parallel', value: p.D1 + p.D2 }, { rule: 'phys-fed-mittelwert', value: (p.D1 + p.D2) / 2 }, { rule: 'phys-fed-kehrwert-vergessen', value: (1 / p.D1u + 1 / p.D2u) * FACTOR[p.dUnit] }]

type ErsatzVariant = 'parallel-d' | 'reihe-d' | 'gleiche' | 'parallel-last' | 'reihe-last' | 'anzahl' | 'gemischt' | 'zerschneiden' | 'auslegen'
const ERSATZ_VARIANTS: Readonly<Record<1 | 2 | 3, readonly ErsatzVariant[]>> = {
  1: ['parallel-d', 'reihe-d', 'gleiche'],
  2: ['parallel-last', 'reihe-last', 'anzahl'],
  3: ['gemischt', 'zerschneiden', 'auslegen'],
}
const WEIGHT_RULES = ['phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg', 'phys-kb-mal-geteilt']
const ERSATZ_RULES: Readonly<Record<ErsatzVariant, readonly string[]>> = {
  'parallel-d': ['phys-fed-parallel-wie-reihe', 'phys-fed-mittelwert'],
  'reihe-d': ['phys-fed-reihe-wie-parallel', 'phys-fed-mittelwert', 'phys-fed-kehrwert-vergessen'],
  gleiche: ['phys-fed-parallel-wie-reihe', 'phys-fed-reihe-wie-parallel', 'phys-fed-anzahl-vergessen', 'phys-fed-kehrwert', 'phys-fed-cm-nicht-m'],
  'parallel-last': [...WEIGHT_RULES, 'phys-fed-parallel-wie-reihe', 'phys-fed-mittelwert', 'phys-fed-last-halbiert', 'phys-fed-cm-nicht-m'],
  'reihe-last': [...WEIGHT_RULES, 'phys-fed-reihe-wie-parallel', 'phys-fed-mittelwert', 'phys-fed-kehrwert-vergessen', 'phys-fed-reihe-kraft-geteilt', 'phys-fed-kehrwert', 'phys-fed-cm-nicht-m'],
  anzahl: [...WEIGHT_RULES, 'phys-fed-anzahl-vergessen', 'phys-fed-parallel-wie-reihe', 'phys-fed-reihe-wie-parallel', 'phys-fed-cm-nicht-m'],
  gemischt: [...WEIGHT_RULES, 'phys-fed-reihe-wie-parallel', 'phys-fed-parallel-wie-reihe', 'phys-fed-gruppen-vertauscht', 'phys-fed-anzahl-vergessen', 'phys-fed-mittelwert', 'phys-fed-kehrwert-vergessen', 'phys-fed-cm-nicht-m'],
  zerschneiden: [...WEIGHT_RULES, 'phys-fed-haelfte-halb', 'phys-fed-haelfte-gleich', 'phys-fed-parallel-wie-reihe', 'phys-fed-mittelwert', 'phys-fed-cm-nicht-m'],
  auslegen: ['phys-fed-reihe-wie-parallel', 'phys-fed-mittelwert', 'phys-fed-umstellen-vorzeichen', 'phys-fed-kehrwert-vergessen', 'phys-kb-grenzfall'],
}
export const ERSATZ_LEVEL_RULES = levelRules(ERSATZ_VARIANTS, ERSATZ_RULES)

// ---------------------------------------------------------------- Grundlagen

function ersatzDTask(c: Ctx, ref: TaskRef, s: PairSit, arr: Arr): PhysCalc | null {
  const p = setupPair(c, s, arr)
  if (!p) return null
  // Beispielkraft für das Bild (steht nicht in der Aufgabe): rund, mittlere Auslenkung der Situation
  const F = Number((p.Dg * ((s.xRange[0] + s.xRange[1]) / 2) * 0.6 * FACTOR[s.xUnit]).toPrecision(1))
  const fx = arr === 'parallel' ? PARALLEL_FX : SERIES_FX
  const q: Q = { D1: p.D1, D2: p.D2 }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: arr === 'parallel' ? 'Die Federn sind parallel geschaltet. Welche Gleichung gilt für die Ersatzfeder?' : 'Die Federn sind in Reihe geschaltet. Welche Gleichung gilt für die Ersatzfeder?',
    right: fx.right,
    alts: fx.alts,
    q,
    hint: arr === 'parallel' ? 'Nebeneinander dehnen sich beide gleich weit. Was addiert sich dann?' : 'Hintereinander trägt jede Feder die ganze Last. Was addiert sich dann?',
    detailed: arr === 'parallel' ? PARALLEL_DETAILED : SERIES_DETAILED,
    cards: [C.ersatz],
    forces: ersatzFigure(pairStages(p), F, 'given', s.mode === 'press', s.xUnit, { pushTex: 'F', body: 'den Griff', dUnit: s.dUnit, example: true }),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${D_GES}$?`,
    sym: D_GES,
    si: p.Dg,
    kind: s.dUnit,
    wrongs: [...fs.shown, ...(arr === 'reihe' ? [{ rule: 'phys-fed-kehrwert-vergessen', value: (1 / p.D1u + 1 / p.D2u) * FACTOR[s.dUnit] }] : [])],
    free: true,
    hint: arr === 'parallel' ? 'Beide Federkonstanten in derselben Einheit addieren.' : T`Erst die Kehrwerte addieren, dann davon den Kehrwert nehmen, oder gleich $\frac{D_1\,D_2}{D_1 + D_2}$.`,
    detailed: arr === 'parallel' ? T`$${D_GES} = ${given(p.D1u, s.dUnit)} + ${given(p.D2u, s.dUnit)} = ${fq(p.Dg, s.dUnit)}$.` : T`$${D_GES} = \frac{D_1\,D_2}{D_1 + D_2} = \frac{${plainLatex(p.D1u)} \cdot ${plainLatex(p.D2u)}}{${plainLatex(p.D1u)} + ${plainLatex(p.D2u)}}\,\mathrm{${s.dUnit}} = ${fq(p.Dg, s.dUnit)}$.`,
    cards: [C.ersatz],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, ERSATZ_RULES[arr === 'parallel' ? 'parallel-d' : 'reihe-d'])) return null
  return {
    task: {
      ref,
      instruction: arr === 'parallel' ? 'Federn parallel' : 'Federn in Reihe',
      note: T`${pairText(p)} ${NO_MASS} Welche Federkonstante $${D_GES}$ hat eine einzelne Feder, die sich unter derselben Last genauso weit ${s.mode === 'press' ? 'zusammendrücken lässt' : 'dehnt'} (Ersatzfeder)?`,
      steps,
      cards: [C.ersatz],
      answerLabel: D_GES,
      resultLatex: T`${D_GES} = ${fq(p.Dg, s.dUnit)}`,
      resultForces: ersatzFigure(pairStages(p), F, 'done', s.mode === 'press', s.xUnit, { pushTex: 'F', body: 'den Griff', dUnit: s.dUnit, example: true }),
    },
    form: `ers:1:${arr}-d`,
    substance: `${s.id}-${p.wi}`,
  }
}

// zwei gleiche Federn: Ersatzfeder, dann die Auslenkung unter einer Kraft
type SameSit = { readonly id: string; readonly dUnit: DUnit; readonly D: readonly number[]; readonly F: readonly number[]; readonly xUnit: XUnit; readonly xRange: readonly [number, number]; readonly text: (arr: Arr, D: string, F: string) => string }
const SAMES: readonly SameSit[] = [
  {
    id: 'labor',
    dUnit: 'N/m',
    D: [10, 20, 25, 30, 40, 50],
    F: [0.5, 1, 1.5, 2, 3],
    xUnit: 'cm',
    xRange: [1, 40],
    text: (arr, D, F) => `Zwei gleiche Schraubenfedern mit je ${D} hängen ${arr === 'parallel' ? 'nebeneinander an einem Stativ, unten verbunden durch eine leichte Querstange' : 'hintereinander an einem Stativ'}. Unten zieht man mit ${F}.`,
  },
  {
    id: 'expander',
    dUnit: 'N/m',
    D: [100, 150, 200, 250, 300],
    F: [20, 30, 40, 50, 60],
    xUnit: 'cm',
    xRange: [4, 60],
    text: (arr, D, F) => (arr === 'parallel' ? `Ein Expander hat zwei gleiche Federn mit je ${D} nebeneinander zwischen den Griffen. Man zieht die Griffe mit ${F} auseinander.` : `Zwei gleiche Federn mit je ${D} sind hintereinander zu einer langen Feder zusammengehakt. Man zieht an den Enden mit ${F}.`),
  },
  {
    id: 'puffer',
    dUnit: 'N/mm',
    D: [50, 80, 100, 120, 150],
    F: [2000, 3000, 4000, 5000, 6000],
    xUnit: 'mm',
    xRange: [5, 80],
    text: (arr, D, F) => (arr === 'parallel' ? `Ein Prellbock hat zwei gleiche Pufferfedern mit je ${D} nebeneinander. Ein Wagen drückt mit ${F} gegen beide Puffer zugleich.` : `In einem Stoßdämpfer sitzen zwei gleiche Federn mit je ${D} hintereinander. Er wird mit ${F} zusammengedrückt.`),
  },
]

function gleicheTask(c: Ctx, ref: TaskRef, s: SameSit, arr: Arr): PhysCalc | null {
  const Du = c.rng.pick(s.D)
  const D = Du * FACTOR[s.dUnit]
  const F = c.rng.pick(s.F)
  const Dg = arr === 'parallel' ? 2 * D : D / 2
  const x = F / Dg
  if (!inRange(s, x / FACTOR[s.xUnit])) return null
  const press = s.id === 'puffer'
  const stages: SpringStage[] = arr === 'parallel' ? [{ items: [{ tex: 'D', D }, { tex: 'D', D }] }] : [{ items: [{ tex: 'D', D }], xTex: 'x_1' }, { items: [{ tex: 'D', D }], xTex: 'x_2' }]
  const st1 = valueStep(c, {
    id: 'ersatz',
    title: 'Ersatzfeder',
    question: T`Wie groß ist die Federkonstante $${D_GES}$ der beiden Federn zusammen?`,
    sym: D_GES,
    si: Dg,
    kind: s.dUnit,
    wrongs: arr === 'parallel' ? [{ rule: 'phys-fed-parallel-wie-reihe', value: D / 2 }, { rule: 'phys-fed-anzahl-vergessen', value: D }] : [{ rule: 'phys-fed-reihe-wie-parallel', value: 2 * D }, { rule: 'phys-fed-anzahl-vergessen', value: D }],
    hint: arr === 'parallel' ? 'Nebeneinander tragen beide Federn je einen Teil der Kraft.' : 'Hintereinander trägt jede die ganze Kraft und dehnt sich um ihr eigenes Stück.',
    detailed: arr === 'parallel' ? T`Parallel: $${D_GES} = D + D = 2\,D = ${fq(Dg, s.dUnit)}$. Jede Feder trägt die Hälfte der Kraft.` : T`In Reihe: $\frac{1}{${D_GES}} = \frac{1}{D} + \frac{1}{D} = \frac{2}{D}$, also $${D_GES} = \frac{D}{2} = ${fq(Dg, s.dUnit)}$. Jede Feder dehnt sich so weit wie allein; zusammen doppelt so weit.`,
    cards: [C.ersatz],
    forces: ersatzFigure(stages, F, 'given', press, s.xUnit, { pushTex: 'F', body: 'den Griff', dUnit: s.dUnit }),
  })
  const st2 = valueStep(c, {
    id: 'auslenkung',
    title: 'Auslenkung',
    question: press ? 'Um wie viel werden die Federn zusammengedrückt?' : 'Um wie viel werden die Federn zusammen gedehnt?',
    sym: 'x',
    si: x,
    kind: s.xUnit,
    wrongs: [...carry(st1.kept, (Dw) => F / Dw), { rule: 'phys-fed-kehrwert', value: (Dg / FACTOR[s.dUnit] / F) * FACTOR[s.xUnit] }, ...stretchSlips({ dUnit: 'N/m', xUnit: s.xUnit }, F, Dg)],
    free: true,
    hint: T`$x = \frac{F}{${D_GES}}$.`,
    detailed: T`$x = \frac{F}{${D_GES}} = \frac{${givenForce(F)}}{${fq(Dg, s.dUnit)}} = ${fq(x, s.xUnit)}$.`,
    cards: [C.ersatz],
  })
  const steps = [st1.step, st2.step]
  if (!usable(steps, c.focus, ERSATZ_RULES.gleiche)) return null
  return {
    task: {
      ref,
      instruction: 'Zwei gleiche Federn',
      note: `${s.text(arr, eq('D', Du, s.dUnit), eqForce('F', F))} ${NO_MASS} Um wie viel werden die Federn ${press ? 'zusammengedrückt' : 'zusammen gedehnt'}?`,
      steps,
      cards: [C.ersatz],
      answerLabel: 'x',
      resultLatex: T`x = ${fq(x, s.xUnit)}`,
      resultForces: ersatzFigure(stages, F, 'done', press, s.xUnit, { pushTex: 'F', body: 'den Griff', dUnit: s.dUnit }),
    },
    form: `ers:1:gleiche:${arr}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Vertiefung

function parallelLastTask(c: Ctx, ref: TaskRef, s: PairSit, ask: 'weg' | 'kraft'): PhysCalc | null {
  const p = setupPair(c, s, 'parallel')
  if (!p) return null
  const mu = c.rng.pick(s.m)
  const F = mu * FACTOR[s.mUnit] * G
  const x = F / p.Dg
  if (!inRange(s, x / FACTOR[s.xUnit])) return null
  const fig = ersatzFigure(pairStages(p), F, 'given', s.mode === 'press', s.xUnit, { loadTex: 'm', body: 'die Last mit der Querstange', dUnit: s.dUnit })
  const w = weightStep(c, { mu, mUnit: s.mUnit, cards: [C.ersatz], forces: fig })
  const st2 = valueStep(c, {
    id: 'ersatz',
    title: 'Ersatzfeder',
    question: T`Wie groß ist $${D_GES}$ der beiden parallelen Federn?`,
    sym: D_GES,
    si: p.Dg,
    kind: s.dUnit,
    wrongs: ersatzWrongs({ ...p, dUnit: s.dUnit }),
    hint: 'Nebeneinander dehnen sich beide gleich weit; ihre Kräfte addieren sich.',
    detailed: T`$${D_GES} = D_1 + D_2 = ${fq(p.Dg, s.dUnit)}$.`,
    cards: [C.ersatz],
  })
  const st3 = valueStep(c, {
    id: 'auslenkung',
    title: 'Auslenkung',
    question: `Um wie viel werden die Federn ${s.mode === 'press' ? 'zusammengedrückt' : 'gedehnt'}?`,
    sym: 'x',
    si: x,
    kind: s.xUnit,
    wrongs: [...carry(st2.kept, (Dw) => F / Dw), ...carry(w.kept, (Fw) => Fw / p.Dg), ...stretchSlips({ dUnit: 'N/m', xUnit: s.xUnit }, F, p.Dg)],
    free: ask === 'weg',
    hint: T`Im Gleichgewicht: $${D_GES}\,x = ${FG_TEX}$.`,
    detailed: T`$x = \frac{${FG_TEX}}{${D_GES}} = \frac{${fq(F, forceKind(F))}}{${fq(p.Dg, s.dUnit)}} = ${fq(x, s.xUnit)}$.`,
    cards: [C.ersatz],
  })
  const steps = [w.step, st2.step, st3.step]
  let result = T`x = ${fq(x, s.xUnit)}`
  let label = 'x'
  let question = `Um wie viel werden die Federn ${s.mode === 'press' ? 'zusammengedrückt' : 'gedehnt'}?`
  if (ask === 'kraft') {
    const F1 = p.D1 * x
    const st4 = valueStep(c, {
      id: 'kraft1',
      title: 'Kraft einer Feder',
      question: T`Mit welcher Kraft $F_{\mathrm{F},1}$ trägt ${firstOf(p)} die Last?`,
      sym: T`F_{\mathrm{F},1}`,
      si: F1,
      kind: forceKind(F1),
      wrongs: [{ rule: 'phys-fed-last-halbiert', value: F / 2 }, ...carry(st3.kept, (xw) => p.D1 * xw)],
      free: true,
      hint: 'Beide Federn sind gleich weit gedehnt; jede zieht mit ihrer eigenen Federkonstante mal dieser Auslenkung.',
      detailed: T`$F_{\mathrm{F},1} = D_1\,x = ${given(p.D1u, s.dUnit)} \cdot ${fq(x, s.xUnit)} = ${fq(F1, forceKind(F1))}$; Feder 2 trägt den Rest, $${fq(p.D2 * x, forceKind(p.D2 * x))}$. Die härtere Feder trägt mehr.`,
      cards: [C.ersatz],
    })
    steps.push(st4.step)
    result = T`F_{\mathrm{F},1} = ${fq(F1, forceKind(F1))}`
    label = T`F_{\mathrm{F},1}`
    question = T`Mit welcher Kraft $F_{\mathrm{F},1}$ trägt ${firstOf(p)} ($D_1$) die Last?`
  }
  if (!usable(steps, c.focus, ERSATZ_RULES['parallel-last'])) return null
  return {
    task: {
      ref,
      instruction: 'Parallele Federn mit Last',
      note: `${pairText(p)} ${s.load('parallel', eq('m', mu, s.mUnit))} ${NO_MASS} ${G_TEXT} ${question}`,
      steps,
      cards: [C.ersatz],
      answerLabel: label,
      resultLatex: result,
      resultForces: ersatzFigure(pairStages(p), F, 'done', s.mode === 'press', s.xUnit, { loadTex: 'm', body: 'die Last mit der Querstange', dUnit: s.dUnit }),
    },
    form: `ers:2:parallel-last:${ask}`,
    substance: `${s.id}-${p.wi}`,
  }
}

function reiheLastTask(c: Ctx, ref: TaskRef, s: PairSit, ask: 'ges' | 'einzeln'): PhysCalc | null {
  const p = setupPair(c, s, 'reihe')
  if (!p) return null
  const mu = c.rng.pick(s.m)
  const F = mu * FACTOR[s.mUnit] * G
  const x = F / p.Dg
  if (!inRange(s, x / FACTOR[s.xUnit])) return null
  const press = s.mode === 'press'
  const fig = ersatzFigure(pairStages(p), F, 'given', press, s.xUnit, { loadTex: 'm', body: 'die Last', dUnit: s.dUnit })
  const w = weightStep(c, { mu, mUnit: s.mUnit, cards: [C.ersatz], forces: fig })
  const steps: GuidedStep[] = [w.step]
  let result: string
  let label: string
  let question: string
  if (ask === 'ges') {
    const st2 = valueStep(c, {
      id: 'ersatz',
      title: 'Ersatzfeder',
      question: T`Wie groß ist $${D_GES}$ der beiden Federn in Reihe?`,
      sym: D_GES,
      si: p.Dg,
      kind: s.dUnit,
      wrongs: ersatzWrongs({ ...p, dUnit: s.dUnit }),
      hint: 'Hintereinander trägt jede die ganze Last; die Auslenkungen addieren sich.',
      detailed: T`$${D_GES} = \frac{D_1\,D_2}{D_1 + D_2} = ${fq(p.Dg, s.dUnit)}$.`,
      cards: [C.ersatz],
    })
    const st3 = valueStep(c, {
      id: 'auslenkung',
      title: 'Auslenkung',
      question: `Um wie viel werden beide Federn zusammen ${press ? 'zusammengedrückt' : 'gedehnt'}?`,
      sym: 'x',
      si: x,
      kind: s.xUnit,
      wrongs: [...carry(st2.kept, (Dw) => F / Dw), ...carry(w.kept, (Fw) => Fw / p.Dg), { rule: 'phys-fed-reihe-kraft-geteilt', value: x / 2 }, ...stretchSlips({ dUnit: 'N/m', xUnit: s.xUnit }, F, p.Dg)],
      free: true,
      hint: T`$x = \frac{${FG_TEX}}{${D_GES}}$, oder die Auslenkungen beider Federn addiert.`,
      detailed: T`$x = \frac{${FG_TEX}}{${D_GES}} = ${fq(x, s.xUnit)}$; genauso $x = \frac{${FG_TEX}}{D_1} + \frac{${FG_TEX}}{D_2} = ${fq(F / p.D1, s.xUnit)} + ${fq(F / p.D2, s.xUnit)}$.`,
      cards: [C.ersatz],
    })
    steps.push(st2.step, st3.step)
    result = T`x = ${fq(x, s.xUnit)}`
    label = 'x'
    question = `Um wie viel werden beide Federn zusammen ${press ? 'zusammengedrückt' : 'gedehnt'}?`
  } else {
    const x1 = F / p.D1
    const st2 = valueStep(c, {
      id: 'auslenkung1',
      title: 'Eine Feder',
      question: `Um wie viel wird ${firstOf(p)} ${press ? 'zusammengedrückt' : 'gedehnt'}?`,
      sym: 'x_1',
      si: x1,
      kind: s.xUnit,
      wrongs: [{ rule: 'phys-fed-reihe-kraft-geteilt', value: F / (2 * p.D1) }, ...carry(w.kept, (Fw) => Fw / p.D1), { rule: 'phys-fed-kehrwert', value: (p.D1u / F) * FACTOR[s.xUnit] }, ...stretchSlips({ dUnit: 'N/m', xUnit: s.xUnit }, F, p.D1)],
      free: true,
      hint: 'Welche Kraft trägt eine Feder, an der die andere mit der Last hängt bzw. auf der die andere mit der Last steht?',
      detailed: T`Jede Feder trägt die ganze Last: $x_1 = \frac{${FG_TEX}}{D_1} = \frac{${fq(F, forceKind(F))}}{${given(p.D1u, s.dUnit)}} = ${fq(x1, s.xUnit)}$.`,
      cards: [C.ersatz],
    })
    steps.push(st2.step)
    result = T`x_1 = ${fq(x1, s.xUnit)}`
    label = 'x_1'
    question = T`Um wie viel wird ${firstOf(p)} ($D_1$) ${press ? 'zusammengedrückt' : 'gedehnt'}?`
  }
  if (!usable(steps, c.focus, ERSATZ_RULES['reihe-last'])) return null
  return {
    task: {
      ref,
      instruction: 'Federn in Reihe mit Last',
      note: `${pairText(p)} ${s.load('reihe', eq('m', mu, s.mUnit))} ${NO_MASS} ${G_TEXT} ${question}`,
      steps,
      cards: [C.ersatz],
      answerLabel: label,
      resultLatex: result,
      resultForces: ersatzFigure(pairStages(p), F, 'done', press, s.xUnit, { loadTex: 'm', body: 'die Last', dUnit: s.dUnit }),
    },
    form: `ers:2:reihe-last:${ask}`,
    substance: `${s.id}-${p.wi}`,
  }
}

// n gleiche Federn: Maschine auf n Federn (parallel, gedrückt) oder Kette aus n Federn (in Reihe, hängend)
type ManySit = { readonly id: string; readonly arr: Arr; readonly ns: readonly number[]; readonly dUnit: DUnit; readonly D: readonly number[]; readonly mUnit: 'g' | 'kg'; readonly m: readonly number[]; readonly xUnit: XUnit; readonly xRange: readonly [number, number]; readonly words: readonly string[]; readonly text: (n: number, D: string, m: string, word: string) => string }
const MANY: readonly ManySit[] = [
  {
    id: 'maschine',
    arr: 'parallel',
    ns: [3, 4, 6],
    dUnit: 'N/mm',
    D: [20, 25, 30, 40, 50],
    mUnit: 'kg',
    m: [200, 300, 400, 500, 600, 800, 1000],
    xUnit: 'mm',
    xRange: [3, 60],
    words: ['Maschine', 'Pumpe', 'Kompressor'],
    text: (n, D, m, w) => `${w === 'Kompressor' ? 'Ein' : 'Eine'} ${w} mit ${m} steht zur Dämpfung auf ${['', '', '', 'drei', 'vier', '', 'sechs'][n]} gleichen Federn mit je ${D}, die alle gleich belastet werden.`,
  },
  {
    id: 'matratze',
    arr: 'parallel',
    ns: [3, 4],
    dUnit: 'N/cm',
    D: [20, 25, 30, 40],
    mUnit: 'kg',
    m: [60, 70, 80, 90, 100],
    xUnit: 'cm',
    xRange: [1, 15],
    words: ['Matratze', 'Sprungfedermatratze', 'Gartenliege'],
    text: (n, D, m, w) => `Unter der Stelle, an der jemand mit ${m} auf einer ${w} kniet, geben ${['', '', '', 'drei', 'vier'][n]} gleiche Federn mit je ${D} gleichmäßig nach.`,
  },
  {
    id: 'kette',
    arr: 'reihe',
    ns: [2, 3, 4],
    dUnit: 'N/m',
    D: [20, 30, 40, 50, 60, 80],
    mUnit: 'g',
    m: [50, 100, 150, 200, 250],
    xUnit: 'cm',
    xRange: [2, 50],
    words: ['Schraubenfedern', 'Zugfedern', 'Stahlfedern'],
    text: (n, D, m, w) => `An einem Stativ hängen ${['', '', 'zwei', 'drei', 'vier'][n]} gleiche ${w} mit je ${D} hintereinander. Unten hängt ein Wägestück mit ${m}.`,
  },
]

function anzahlTask(c: Ctx, ref: TaskRef, s: ManySit): PhysCalc | null {
  const wi = c.rng.int(0, s.words.length - 1)
  const n = c.rng.pick(s.ns)
  const Du = c.rng.pick(s.D)
  const D = Du * FACTOR[s.dUnit]
  const mu = c.rng.pick(s.m)
  const F = mu * FACTOR[s.mUnit] * G
  const Dg = s.arr === 'parallel' ? n * D : D / n
  const x = F / Dg
  if (!inRange(s, x / FACTOR[s.xUnit])) return null
  const press = s.arr === 'parallel'
  const stages: SpringStage[] =
    s.arr === 'parallel' ? [{ items: Array.from({ length: n }, (_, i) => ({ tex: i === 0 ? 'D' : '', D })) }] : Array.from({ length: n }, (_, i) => ({ items: [{ tex: 'D', D }], ...(n <= 2 ? { xTex: `x_${i + 1}` } : {}) }))
  const fig = ersatzFigure(stages, F, 'given', press, s.xUnit, { loadTex: 'm', body: 'die Last', dUnit: s.dUnit })
  const w = weightStep(c, { mu, mUnit: s.mUnit, cards: [C.ersatz], forces: fig })
  const st2 = valueStep(c, {
    id: 'ersatz',
    title: 'Ersatzfeder',
    question: T`Wie groß ist die Federkonstante $${D_GES}$ aller ${n} Federn zusammen?`,
    sym: D_GES,
    si: Dg,
    kind: s.dUnit,
    wrongs: s.arr === 'parallel' ? [{ rule: 'phys-fed-anzahl-vergessen', value: D }, { rule: 'phys-fed-parallel-wie-reihe', value: D / n }] : [{ rule: 'phys-fed-anzahl-vergessen', value: D }, { rule: 'phys-fed-reihe-wie-parallel', value: n * D }],
    hint: s.arr === 'parallel' ? 'Alle Federn geben gleich weit nach und tragen je einen Teil der Last.' : 'Jede Feder trägt die ganze Last und dehnt sich um dasselbe Stück.',
    detailed: s.arr === 'parallel' ? T`Parallel: $${D_GES} = ${n}\,D = ${fq(Dg, s.dUnit)}$.` : T`In Reihe: $\frac{1}{${D_GES}} = \frac{${n}}{D}$, also $${D_GES} = \frac{D}{${n}} = ${fq(Dg, s.dUnit)}$.`,
    cards: [C.ersatz],
  })
  const st3 = valueStep(c, {
    id: 'auslenkung',
    title: 'Auslenkung',
    question: press ? 'Um wie viel geben die Federn nach?' : 'Um wie viel wird die Kette gedehnt?',
    sym: 'x',
    si: x,
    kind: s.xUnit,
    wrongs: [...carry(st2.kept, (Dw) => F / Dw), ...carry(w.kept, (Fw) => Fw / Dg), ...stretchSlips({ dUnit: 'N/m', xUnit: s.xUnit }, F, Dg)],
    free: true,
    hint: T`$x = \frac{${FG_TEX}}{${D_GES}}$.`,
    detailed: T`$x = \frac{${FG_TEX}}{${D_GES}} = \frac{${fq(F, forceKind(F))}}{${fq(Dg, s.dUnit)}} = ${fq(x, s.xUnit)}$.`,
    cards: [C.ersatz],
  })
  const steps = [w.step, st2.step, st3.step]
  if (!usable(steps, c.focus, ERSATZ_RULES.anzahl)) return null
  return {
    task: {
      ref,
      instruction: s.arr === 'parallel' ? 'Mehrere gleiche Federn nebeneinander' : 'Mehrere gleiche Federn hintereinander',
      note: `${s.text(n, eq('D', Du, s.dUnit), eq('m', mu, s.mUnit), s.words[wi])} ${NO_MASS} ${G_TEXT} ${press ? 'Um wie viel geben die Federn nach?' : 'Um wie viel wird die Kette gedehnt?'}`,
      steps,
      cards: [C.ersatz],
      answerLabel: 'x',
      resultLatex: T`x = ${fq(x, s.xUnit)}`,
      resultForces: ersatzFigure(stages, F, 'done', press, s.xUnit, { loadTex: 'm', body: 'die Last', dUnit: s.dUnit }),
    },
    form: `ers:2:anzahl:${s.arr}:${n}`,
    substance: `${s.id}-${wi}`,
  }
}

// ---------------------------------------------------------------- Klausurniveau

// gemischt im Labor: zwei parallele Federn hängen an einer dritten (oder die dritte an ihnen)
const PLACES = ['An einem Stativ', 'An einem Haken an der Decke', 'An einem Gestell im Labor'] as const
function gemischtTask(c: Ctx, ref: TaskRef, top: 'einzeln' | 'parallel'): PhysCalc | null {
  const pi = c.rng.int(0, PLACES.length - 1)
  const Ds = [10, 15, 20, 25, 30, 40, 50, 60]
  const [D1u, D2u, D3u] = [c.rng.pick(Ds), c.rng.pick(Ds), c.rng.pick(Ds)]
  if (D1u === D2u) return null
  const D1 = D1u
  const D2 = D2u
  const D3 = D3u
  const Dp = D1 + D2
  const Dg = (Dp * D3) / (Dp + D3)
  const mu = c.rng.pick([50, 80, 100, 120, 150, 200])
  const F = mu * 0.001 * G
  const x = F / Dg
  if (x / FACTOR.cm < 2 || x / FACTOR.cm > 40) return null
  // nicht zu ungleich (Maßlinien im Bild)
  if (Math.max(Dp, D3) / Math.min(Dp, D3) > 3.5) return null
  const par: SpringStage = { items: [{ tex: 'D_1', D: D1 }, { tex: 'D_2', D: D2 }], xTex: 'x_{12}' }
  const one: SpringStage = { items: [{ tex: 'D_3', D: D3 }], xTex: 'x_3' }
  const stages = top === 'einzeln' ? [one, par] : [par, one]
  const fig = ersatzFigure(stages, F, 'given', false, 'cm', { loadTex: 'm', body: 'die Last' })
  const q: Q = { D1, D2, D3 }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Ersatzfeder',
    question: 'Welche Gleichung gilt für die Federkonstante der ganzen Anordnung?',
    right: { tex: T`${D_GES} = \frac{(D_1 + D_2)\,D_3}{D_1 + D_2 + D_3}`, f: (v) => ((v.D1 + v.D2) * v.D3) / (v.D1 + v.D2 + v.D3) },
    alts: [
      { rule: 'phys-fed-reihe-wie-parallel', tex: T`${D_GES} = D_1 + D_2 + D_3`, f: (v) => v.D1 + v.D2 + v.D3 },
      { rule: 'phys-fed-parallel-wie-reihe', tex: T`\frac{1}{${D_GES}} = \frac{1}{D_1} + \frac{1}{D_2} + \frac{1}{D_3}`, f: (v) => 1 / (1 / v.D1 + 1 / v.D2 + 1 / v.D3) },
      { rule: 'phys-fed-gruppen-vertauscht', tex: T`${D_GES} = \frac{D_1\,D_2}{D_1 + D_2} + D_3`, f: (v) => (v.D1 * v.D2) / (v.D1 + v.D2) + v.D3 },
    ],
    q,
    hint: 'Fasse zuerst die beiden Federn zusammen, die nebeneinander zwischen denselben Stangen hängen. Wie hängt ihre Ersatzfeder mit der dritten zusammen?',
    detailed: T`Feder 1 und 2 hängen nebeneinander: zusammen $D_1 + D_2$. Diese Ersatzfeder hängt in Reihe mit Feder 3 (jede trägt die ganze Last): $\frac{1}{${D_GES}} = \frac{1}{D_1 + D_2} + \frac{1}{D_3}$, also $${D_GES} = \frac{(D_1 + D_2)\,D_3}{D_1 + D_2 + D_3}$.`,
    cards: [C.ersatz],
    forces: fig,
  })
  const vs = valueStep(c, {
    id: 'ersatz',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${D_GES}$?`,
    sym: D_GES,
    si: Dg,
    kind: 'N/m',
    wrongs: fs.shown,
    hint: 'Alle Federkonstanten in N/m.',
    detailed: T`$${D_GES} = \frac{${plainLatex(Dp)} \cdot ${plainLatex(D3)}}{${plainLatex(Dp)} + ${plainLatex(D3)}}\,\mathrm{N/m} = ${fq(Dg, 'N/m')}$.`,
    cards: [C.ersatz],
  })
  const w = weightStep(c, { mu, mUnit: 'g', cards: [C.ersatz] })
  const st4 = valueStep(c, {
    id: 'auslenkung',
    title: 'Auslenkung',
    question: 'Um wie viel sinkt die Last insgesamt?',
    sym: 'x',
    si: x,
    kind: 'cm',
    wrongs: [...carry(vs.kept, (Dw) => F / Dw), ...carry(w.kept, (Fw) => Fw / Dg), ...stretchSlips({ dUnit: 'N/m', xUnit: 'cm' }, F, Dg)],
    free: true,
    hint: T`$x = \frac{${FG_TEX}}{${D_GES}}$.`,
    detailed: T`$x = \frac{${FG_TEX}}{${D_GES}} = \frac{${fq(F, 'N')}}{${fq(Dg, 'N/m')}} = ${fq(x, 'cm')}$: davon $${fq(F / Dp, 'cm')}$ bei den parallelen Federn und $${fq(F / D3, 'cm')}$ bei Feder 3.`,
    cards: [C.ersatz],
  })
  const steps = [fs.step, vs.step, w.step, st4.step]
  if (!usable(steps, c.focus, ERSATZ_RULES.gemischt)) return null
  const where =
    top === 'einzeln'
      ? T`${PLACES[pi]} hängt eine Feder mit ${eq('D_3', D3u, 'N/m')}. An ihrem unteren Ende hängt eine leichte Querstange, und an dieser hängen nebeneinander zwei Federn mit ${eq('D_1', D1u, 'N/m')} und ${eq('D_2', D2u, 'N/m')}; ihre unteren Enden trägt eine zweite Querstange.`
      : T`${PLACES[pi]} hängen nebeneinander zwei Federn mit ${eq('D_1', D1u, 'N/m')} und ${eq('D_2', D2u, 'N/m')}; ihre unteren Enden sind an einer leichten Querstange befestigt. An der Stange hängt eine dritte Feder mit ${eq('D_3', D3u, 'N/m')}, an der Stelle, an der die Stange waagerecht bleibt.`
  return {
    task: {
      ref,
      instruction: 'Gemischte Anordnung',
      note: `${where} Unten hängt man ein Wägestück mit ${eq('m', mu, 'g')} an${top === 'einzeln' ? ', so dass beide Querstangen waagerecht bleiben' : ''}. ${NO_MASS} ${G_TEXT} Um wie viel sinkt die Last insgesamt?`,
      steps,
      cards: [C.ersatz],
      answerLabel: 'x',
      resultLatex: T`x = ${fq(x, 'cm')}`,
      resultForces: ersatzFigure(stages, F, 'done', false, 'cm', { loadTex: 'm', body: 'die Last' }),
    },
    form: `ers:3:gemischt:${top}`,
    substance: `labor-${pi}`,
  }
}

// gemischt am Auto: vier Räder, an jedem Fahrwerksfeder und Reifen in Reihe
const CARS = [
  { name: 'Ein Kleinwagen', m: [900, 1000, 1100, 1200] },
  { name: 'Ein Kombi', m: [1400, 1500, 1600] },
  { name: 'Ein Lieferwagen', m: [1800, 2000, 2200, 2400] },
  { name: 'Ein Geländewagen', m: [1800, 2000, 2200] },
] as const
function autoTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const ci = c.rng.int(0, CARS.length - 1)
  const DFu = c.rng.pick([20, 25, 30, 35, 40])
  const DRu = c.rng.pick([150, 180, 200, 220, 250])
  const DF = DFu * 1000
  const DR = DRu * 1000
  const Mu = c.rng.pick(CARS[ci].m)
  const F = (Mu * G) / 4
  const Dr = (DF * DR) / (DF + DR)
  const x = F / Dr
  const fig = ersatzFigure(
    [
      { items: [{ tex: 'D_\\mathrm{R}', D: DR }], xTex: 'x_\\mathrm{R}' },
      { items: [{ tex: 'D_\\mathrm{F}', D: DF }], xTex: 'x_\\mathrm{F}' },
    ],
    F,
    'given',
    true,
    'mm',
    { loadTex: T`\tfrac{m}{4}`, body: 'ein Viertel des Autos', dUnit: 'N/mm' },
  )
  const w = weightStep(c, { mu: Mu, mUnit: 'kg', cards: [C.ersatz], forces: fig, sym: 'F', share: 0.25, shareTex: T`\tfrac{1}{4}\,` })
  const st2 = valueStep(c, {
    id: 'ersatz',
    title: 'Federung eines Rads',
    question: T`Wie groß ist die Federkonstante $${D_GES}$ eines Rads aus Feder und Reifen?`,
    sym: D_GES,
    si: Dr,
    kind: 'N/mm',
    wrongs: [{ rule: 'phys-fed-reihe-wie-parallel', value: DF + DR }, { rule: 'phys-fed-mittelwert', value: (DF + DR) / 2 }, { rule: 'phys-fed-kehrwert-vergessen', value: (1 / DFu + 1 / DRu) * 1000 }],
    hint: 'Feder und Reifen geben hintereinander nach; jeder trägt die ganze Kraft des Rads.',
    detailed: T`In Reihe: $${D_GES} = \frac{D_\mathrm{F}\,D_\mathrm{R}}{D_\mathrm{F} + D_\mathrm{R}} = ${fq(Dr, 'N/mm')}$, etwas weicher als die Feder allein.`,
    cards: [C.ersatz],
  })
  const st3 = valueStep(c, {
    id: 'auslenkung',
    title: 'Einfedern',
    question: 'Um wie viel federt das Auto ein, wenn man es auf die Räder stellt?',
    sym: 'x',
    si: x,
    kind: 'mm',
    wrongs: [...carry(st2.kept, (Dw) => F / Dw), ...carry(w.kept, (Fw) => Fw / Dr), ...stretchSlips({ dUnit: 'N/m', xUnit: 'mm' }, F, Dr)],
    free: true,
    hint: 'Kraft je Rad durch die Federkonstante je Rad.',
    detailed: T`$x = \frac{F}{${D_GES}} = \frac{${fq(F, 'N')}}{${fq(Dr, 'N/mm')}} = ${fq(x, 'mm')}$, davon $${fq(F / DF, 'mm')}$ in der Feder und $${fq(F / DR, 'mm')}$ im Reifen.`,
    cards: [C.ersatz],
  })
  const steps = [w.step, st2.step, st3.step]
  if (!usable(steps, c.focus, ERSATZ_RULES.gemischt)) return null
  return {
    task: {
      ref,
      instruction: 'Federung eines Autos',
      note: T`${CARS[ci].name} mit ${eq('m', Mu, 'kg')} steht auf vier Rädern, die gleich belastet werden. An jedem Rad geben die Fahrwerksfeder mit ${eq('D_\\mathrm{F}', DFu, 'N/mm')} und der Reifen mit ${eq('D_\\mathrm{R}', DRu, 'N/mm')} hintereinander nach. ${G_TEXT} Um wie viel federt das Auto ein, wenn man es von der Hebebühne auf die Räder stellt?`,
      steps,
      cards: [C.ersatz],
      answerLabel: 'x',
      resultLatex: T`x = ${fq(x, 'mm')}`,
      resultForces: ersatzFigure(
        [
          { items: [{ tex: 'D_\\mathrm{R}', D: DR }], xTex: 'x_\\mathrm{R}' },
          { items: [{ tex: 'D_\\mathrm{F}', D: DF }], xTex: 'x_\\mathrm{F}' },
        ],
        F,
        'done',
        true,
        'mm',
        { loadTex: T`\tfrac{m}{4}`, body: 'ein Viertel des Autos', dUnit: 'N/mm' },
      ),
    },
    form: 'ers:3:gemischt:auto',
    substance: `auto-${ci}`,
  }
}

// Feder in k gleiche Stücke schneiden: alle Stücke nebeneinander (parallel) oder nur eines davon
type CutSit = { readonly id: string; readonly spring: string; readonly D: readonly number[]; readonly m: readonly number[] }
const CUTS: readonly CutSit[] = [
  { id: 'labor', spring: 'Eine Schraubenfeder', D: [10, 15, 20, 25, 30, 40], m: [100, 150, 200, 250, 300, 400, 500] },
  { id: 'lager', spring: 'Eine Zugfeder aus dem Ersatzteillager', D: [20, 25, 40, 50, 60], m: [200, 300, 400, 500, 600, 800] },
  { id: 'kraftmesser', spring: 'Die Feder eines alten Kraftmessers', D: [40, 50, 80, 100], m: [200, 300, 400, 500, 600] },
]

function zerschneidenTask(c: Ctx, ref: TaskRef, s: CutSit, mode: 'parallel' | 'einzeln'): PhysCalc | null {
  const k = c.rng.pick([2, 2, 3])
  const Du = c.rng.pick(s.D)
  const D = Du
  const mu = c.rng.pick(s.m)
  const F = mu * 0.001 * G
  const Dt = k * D
  const Dg = mode === 'parallel' ? k * Dt : Dt
  const x = F / Dg
  if (x / FACTOR.cm < 0.8 || x / FACTOR.cm > 25) return null
  const word = k === 2 ? 'zwei gleich lange Hälften' : 'drei gleich lange Stücke'
  const piece = k === 2 ? 'eine Hälfte' : 'ein Stück'
  const pieceGen = k === 2 ? 'einer Hälfte' : 'eines Stücks'
  const its = k === 2 ? 'ihr' : 'sein'
  const allOf = k === 2 ? 'beide' : 'alle drei'
  const stages: SpringStage[] = mode === 'parallel' ? [{ items: Array.from({ length: k }, (_, i) => ({ tex: i === 0 ? 'D_\\mathrm{St}' : '', D: Dt })) }] : [{ items: [{ tex: 'D_\\mathrm{St}', D: Dt }] }]
  const body = mode === 'parallel' ? 'die Last mit der Querstange' : 'die Last'
  const fig = ersatzFigure(stages, F, 'given', false, 'cm', { loadTex: 'm', body })
  const st1 = valueStep(c, {
    id: 'stueck',
    title: 'Ein Stück',
    question: T`Wie groß ist die Federkonstante $D_\mathrm{St}$ ${pieceGen}?`,
    sym: 'D_\\mathrm{St}',
    si: Dt,
    kind: 'N/m',
    wrongs: [
      { rule: 'phys-fed-haelfte-halb', value: D / k },
      { rule: 'phys-fed-haelfte-gleich', value: D },
    ],
    hint: `Die ganze Feder ist wie ${word} hintereinander, und jedes Teilstück trägt die ganze Kraft. Wie weit dehnt sich dann ${piece}?`,
    detailed: T`Die ganze Feder besteht aus ${k} Stücken in Reihe: $\frac{1}{D} = \frac{${k}}{D_\mathrm{St}}$, also $D_\mathrm{St} = ${k}\,D = ${fq(Dt, 'N/m')}$. Jedes Stück dehnt sich bei derselben Kraft nur ${k === 2 ? 'halb' : 'ein Drittel'} so weit wie die ganze Feder.`,
    cards: [C.ersatz],
    forces: fig,
  })
  const steps: GuidedStep[] = [st1.step]
  let kept = st1.kept
  if (mode === 'parallel') {
    const st2 = valueStep(c, {
      id: 'ersatz',
      title: 'Nebeneinander',
      question: T`Alle Stücke hängen nebeneinander. Wie groß ist $${D_GES}$?`,
      sym: D_GES,
      si: Dg,
      kind: 'N/m',
      wrongs: [{ rule: 'phys-fed-parallel-wie-reihe', value: Dt / k }, { rule: 'phys-fed-mittelwert', value: Dt }, ...carry(st1.kept, (Dw) => k * Dw)],
      hint: 'Nebeneinander addieren sich die Federkonstanten.',
      detailed: T`Parallel: $${D_GES} = ${k}\,D_\mathrm{St} = ${k * k}\,D = ${fq(Dg, 'N/m')}$.`,
      cards: [C.ersatz],
    })
    steps.push(st2.step)
    kept = st2.kept
  }
  const w = weightStep(c, { mu, mUnit: 'g', cards: [C.ersatz] })
  const sym = mode === 'parallel' ? D_GES : 'D_\\mathrm{St}'
  const st4 = valueStep(c, {
    id: 'auslenkung',
    title: 'Auslenkung',
    question: mode === 'parallel' ? 'Um wie viel werden die Stücke gedehnt?' : 'Um wie viel wird das Stück gedehnt?',
    sym: 'x',
    si: x,
    kind: 'cm',
    wrongs: [...carry(kept, (Dw) => F / Dw), ...carry(w.kept, (Fw) => Fw / Dg), ...stretchSlips({ dUnit: 'N/m', xUnit: 'cm' }, F, Dg)],
    free: true,
    hint: T`$x = \frac{${FG_TEX}}{${sym}}$.`,
    detailed: T`$x = \frac{${FG_TEX}}{${sym}} = \frac{${fq(F, 'N')}}{${fq(Dg, 'N/m')}} = ${fq(x, 'cm')}$. Die ganze Feder hätte sich um $${fq(F / D, 'cm')}$ gedehnt, ${mode === 'parallel' ? k * k : k}-mal so weit.`,
    cards: [C.ersatz],
  })
  steps.push(w.step, st4.step)
  if (!usable(steps, c.focus, ERSATZ_RULES.zerschneiden)) return null
  const setup = mode === 'parallel' ? `hängt ${allOf} nebeneinander an ein Stativ; unten verbindet sie eine leichte Querstange. An die Mitte der Stange hängt man` : `hängt nur ${piece} an ein Stativ. An ${its} unteres Ende hängt man`
  return {
    task: {
      ref,
      instruction: 'Feder zerschneiden',
      note: T`${s.spring} hat ${eq('D', Du, 'N/m')}. Man schneidet sie in ${word} und ${setup} ein Wägestück mit ${eq('m', mu, 'g')}. ${NO_MASS} ${G_TEXT} ${mode === 'parallel' ? 'Um wie viel werden die Stücke gedehnt?' : 'Um wie viel wird das Stück gedehnt?'}`,
      steps,
      cards: [C.ersatz],
      answerLabel: 'x',
      resultLatex: T`x = ${fq(x, 'cm')}`,
      resultForces: ersatzFigure(stages, F, 'done', false, 'cm', { loadTex: 'm', body }),
    },
    form: `ers:3:zerschneiden:${mode}:${k}`,
    substance: s.id,
  }
}

// zweite Feder in Reihe so auslegen, dass die Anordnung die Federkonstante D_ges hat
type DesignSit = { readonly id: string; readonly dUnit: DUnit; readonly pairs: readonly (readonly [number, number])[]; readonly text: (D1: string, Dg: string, variant: 0 | 1) => string; readonly ask: string; readonly names: readonly [string, string] }
const DESIGNS: readonly DesignSit[] = [
  {
    id: 'labor',
    dUnit: 'N/m',
    pairs: [
      [30, 20],
      [40, 60],
      [60, 30],
      [20, 80],
      [50, 50],
      [30, 60],
      [40, 10],
      [60, 90],
      [90, 45],
      [100, 25],
    ],
    names: ['D_1', 'D_2'],
    text: (D1, Dg, v) =>
      v === 0
        ? `Eine Feder mit ${D1} ist für einen Versuch zu hart. Man hängt eine zweite Feder an ihr unteres Ende, damit beide zusammen nur noch ${Dg} haben.`
        : `Für ein Schwingungsexperiment braucht man eine Federkonstante von ${Dg}, hat aber nur eine Feder mit ${D1}. Man will eine zweite Feder hintereinander dazuhängen.`,
    ask: 'Welche Federkonstante muss die zweite Feder haben?',
  },
  {
    id: 'reifen',
    dUnit: 'N/mm',
    pairs: [
      [30, 120],
      [25, 100],
      [30, 150],
      [20, 180],
      [24, 120],
      [35, 140],
    ],
    names: ['D_\\mathrm{F}', 'D_\\mathrm{R}'],
    text: (D1, Dg, v) =>
      v === 0
        ? `An einem Rad eines Autos geben die Fahrwerksfeder mit ${D1} und der Reifen hintereinander nach. Auf dem Prüfstand misst man für beide zusammen ${Dg}.`
        : `Bei einem Motorrad federn am Hinterrad das Federbein mit ${D1} und der Reifen hintereinander. Zusammen messen sie ${Dg}.`,
    ask: 'Wie groß ist die Federkonstante des Reifens?',
  },
  {
    id: 'waage',
    dUnit: 'N/m',
    pairs: [
      [20, 30],
      [30, 30],
      [40, 40],
      [60, 40],
      [50, 75],
      [80, 20],
    ],
    names: ['D_1', 'D_2'],
    text: (D1, Dg, v) => `Eine ${v === 0 ? 'Federwaage' : 'Küchenwaage'} mit einer Feder mit ${D1} soll für ${v === 0 ? 'leichte Briefe' : 'kleine Mengen Gewürz'} empfindlicher werden. Man hängt eine zweite Feder an ihre Feder, damit beide zusammen nur noch ${Dg} haben.`,
    ask: 'Welche Federkonstante muss die zweite Feder haben?',
  },
  {
    id: 'sitz',
    dUnit: 'N/mm',
    pairs: [
      [30, 10],
      [40, 10],
      [20, 5],
      [24, 8],
      [30, 15],
      [36, 12],
    ],
    names: ['D_\\mathrm{F}', 'D_\\mathrm{P}'],
    text: (D1, Dg, v) => `Ein ${v === 0 ? 'Bürostuhl' : 'Traktorsitz'} soll beim Hinsetzen insgesamt mit ${Dg} nachgeben. Unter dem Polster sitzt eine Stahlfeder mit ${D1}; Polster und Feder geben hintereinander nach.`,
    ask: 'Wie hart muss das Polster sein?',
  },
]

function auslegenTask(c: Ctx, ref: TaskRef, s: DesignSit): PhysCalc | null {
  const v = c.rng.pick([0, 1] as const)
  const [D1u, D2u] = c.rng.pick(s.pairs)
  const Dgu = nice((D1u * D2u) / (D1u + D2u))
  // die Angabe muss genau und kurz sein
  if (Math.abs(Dgu * 100 - Math.round(Dgu * 100)) > 1e-6) return null
  const f = FACTOR[s.dUnit]
  const [n1, n2] = s.names
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: 'Welche Gleichung verbindet die Federkonstanten?',
    right: T`\frac{1}{${D_GES}} = \frac{1}{${n1}} + \frac{1}{${n2}}`,
    wrong: [
      { rule: 'phys-fed-reihe-wie-parallel', content: T`${D_GES} = ${n1} + ${n2}` },
      { rule: 'phys-fed-mittelwert', content: T`${D_GES} = \frac{${n1} + ${n2}}{2}` },
    ],
    hint: 'Hintereinander tragen beide die ganze Kraft; ihre Auslenkungen addieren sich.',
    detailed: T`In Reihe addieren sich die Auslenkungen $\frac{F}{${n1}} + \frac{F}{${n2}}$, also die Kehrwerte: $\frac{1}{${D_GES}} = \frac{1}{${n1}} + \frac{1}{${n2}}$.`,
    cards: [C.ersatz],
  })
  const q: Q = { D1: D1u * f, Dg: Dgu * f }
  const gc = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse nach $${n2}$ auf: Welche Gleichung gilt?`,
    right: { tex: T`${n2} = \frac{${n1}\,${D_GES}}{${n1} - ${D_GES}}`, f: (v) => (v.D1 * v.Dg) / (v.D1 - v.Dg) },
    alts: [
      { rule: 'phys-fed-umstellen-vorzeichen', tex: T`${n2} = \frac{${n1}\,${D_GES}}{${n1} + ${D_GES}}`, f: (v) => (v.D1 * v.Dg) / (v.D1 + v.Dg) },
      // mit den Zahlen der Aufgabe gerechnet (in ihrer Einheit), wie man es hinschriebe
      { rule: 'phys-fed-kehrwert-vergessen', tex: T`${n2} = \frac{${n1} - ${D_GES}}{${n1}\,${D_GES}}`, f: (v) => (f * f * (v.D1 - v.Dg)) / (v.D1 * v.Dg) },
      { rule: 'phys-fed-mittelwert', tex: T`${n2} = 2\,${D_GES} - ${n1}`, f: (v) => 2 * v.Dg - v.D1 },
    ],
    q,
    hint: T`$\frac{1}{${n2}} = \frac{1}{${D_GES}} - \frac{1}{${n1}}$; auf den Hauptnenner bringen, dann den Kehrwert nehmen.`,
    detailed: T`$\frac{1}{${n2}} = \frac{1}{${D_GES}} - \frac{1}{${n1}} = \frac{${n1} - ${D_GES}}{${n1}\,${D_GES}}$, also $${n2} = \frac{${n1}\,${D_GES}}{${n1} - ${D_GES}}$.`,
    cards: [C.ersatz],
  })
  const st3 = textStep(c, {
    id: 'grenzfall',
    title: 'Grenzfall prüfen',
    question: T`Prüfe die Lösung an einem Grenzfall: Was folgt, wenn $${D_GES}$ fast so groß wie $${n1}$ sein soll?`,
    right: T`$${n2}$ wird sehr groß: Eine fast starre zweite Feder gibt kaum nach, die Anordnung ist dann fast so hart wie die erste allein.`,
    wrong: [
      { rule: 'phys-kb-grenzfall', content: T`$${n2}$ geht gegen $0$, weil sich die beiden Federkonstanten im Nenner aufheben.` },
      { rule: 'phys-kb-grenzfall', content: T`$${n2}$ nähert sich $${n1}$: Zwei gleiche Federn ergeben dieselbe Federkonstante.` },
    ],
    hint: 'Sieh nach, was mit dem Nenner passiert.',
    detailed: T`Der Nenner $${n1} - ${D_GES}$ wird klein, der Bruch groß. Das passt: Damit die Reihe kaum weicher als Feder 1 wird, darf die zweite Feder fast nicht nachgeben. Weicher als $${n1}$ ist die Reihe immer, härter kann sie nie werden.`,
    cards: [C.ersatz],
    formula: false,
  })
  const D2 = D2u * f
  const st4 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${n2}$?`,
    sym: n2,
    si: D2,
    kind: s.dUnit,
    wrongs: gc.shown,
    free: true,
    hint: 'Beide Federkonstanten in derselben Einheit einsetzen.',
    detailed: T`$${n2} = \frac{${plainLatex(D1u)} \cdot ${plainLatex(Dgu)}}{${plainLatex(D1u)} - ${plainLatex(Dgu)}}\,\mathrm{${s.dUnit}} = ${fq(D2, s.dUnit)}$.`,
    cards: [C.ersatz],
  })
  const steps = [st1, gc.step, st3, st4.step]
  if (!usable(steps, c.focus, ERSATZ_RULES.auslegen)) return null
  const stages: SpringStage[] = [
    { items: [{ tex: n1, D: D1u * f }], xTex: 'x_1' },
    { items: [{ tex: n2, D: D2 }], xTex: 'x_2' },
  ]
  const press = s.id === 'reifen' || s.id === 'sitz'
  const F = press ? (s.id === 'reifen' ? 3000 : 600) : 1
  return {
    task: {
      ref,
      instruction: 'Feder auslegen',
      note: `${s.text(eq(n1, D1u, s.dUnit), eq(D_GES, Dgu, s.dUnit), v)} Löse erst allgemein: ${s.ask}`,
      steps,
      cards: [C.ersatz],
      answerLabel: n2,
      resultLatex: T`${n2} = ${fq(D2, s.dUnit)}`,
      resultForces: ersatzFigure(s.id === 'reifen' ? [stages[1], stages[0]] : stages, F, 'done', press, press ? 'mm' : 'cm', { pushTex: 'F', body: 'den Griff', dUnit: s.dUnit, example: true }),
    },
    form: `ers:3:auslegen:${s.id}`,
    substance: `${s.id}-${v}`,
  }
}

function ersatzTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = ERSATZ_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => ERSATZ_RULES[v].includes(focus)) : all
  const variant = (sub && all.includes(sub as ErsatzVariant) ? sub : rng.pick(fitting.length > 0 ? fitting : all)) as ErsatzVariant
  const of = (arr: Arr) => PAIRS.filter((s) => s.arr.includes(arr))
  // Anordnung nach dem geübten Fehler
  const arrFor = (): Arr => (focus === 'phys-fed-parallel-wie-reihe' ? 'parallel' : focus && ['phys-fed-reihe-wie-parallel', 'phys-fed-kehrwert-vergessen'].includes(focus) ? 'reihe' : rng.pick(['parallel', 'reihe'] as const))
  switch (variant) {
    case 'parallel-d':
      return attempt(() => ersatzDTask(c, ref, rng.pick(of('parallel')), 'parallel'))
    case 'reihe-d':
      return attempt(() => ersatzDTask(c, ref, rng.pick(of('reihe')), 'reihe'))
    case 'gleiche': {
      const arr = arrFor()
      return attempt(() => gleicheTask(c, ref, rng.pick(SAMES), arr))
    }
    case 'parallel-last': {
      const ask = focus === 'phys-fed-last-halbiert' ? 'kraft' : rng.pick(['weg', 'kraft'] as const)
      return attempt(() => parallelLastTask(c, ref, rng.pick(of('parallel')), ask))
    }
    case 'reihe-last': {
      const ask = focus && ['phys-fed-reihe-wie-parallel', 'phys-fed-mittelwert', 'phys-fed-kehrwert-vergessen'].includes(focus) ? 'ges' : focus === 'phys-fed-kehrwert' ? 'einzeln' : rng.pick(['ges', 'einzeln'] as const)
      return attempt(() => reiheLastTask(c, ref, rng.pick(of('reihe')), ask))
    }
    case 'anzahl': {
      const pool = focus === 'phys-fed-parallel-wie-reihe' ? MANY.filter((s) => s.arr === 'parallel') : focus === 'phys-fed-reihe-wie-parallel' ? MANY.filter((s) => s.arr === 'reihe') : MANY
      return attempt(() => anzahlTask(c, ref, rng.pick(pool)))
    }
    case 'gemischt': {
      const auto = focus === 'phys-fed-anzahl-vergessen' || focus === 'phys-fed-kehrwert-vergessen' || focus === 'phys-fed-mittelwert' ? true : focus && ['phys-fed-gruppen-vertauscht', 'phys-fed-parallel-wie-reihe', 'phys-kb-masse-nicht-kg'].includes(focus) ? false : rng.chance(0.35)
      return attempt(() => (auto ? autoTask(c, ref) : gemischtTask(c, ref, rng.pick(['einzeln', 'parallel'] as const))))
    }
    case 'zerschneiden': {
      const mode = focus === 'phys-fed-parallel-wie-reihe' || focus === 'phys-fed-mittelwert' ? 'parallel' : rng.pick(['parallel', 'einzeln'] as const)
      return attempt(() => zerschneidenTask(c, ref, rng.pick(CUTS), mode))
    }
    case 'auslegen':
      return attempt(() => auslegenTask(c, ref, rng.pick(DESIGNS)))
  }
}

// ================================================================ Rechenarten

export const FEDERN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'feder',
    part: FEDERN_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([FEDER_LEVEL_RULES[1], FEDER_LEVEL_RULES[2], FEDER_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => federTask(level, rng, ref, focus),
    example: (level, rng, sub) => federTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'ersatzfeder',
    part: FEDERN_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([ERSATZ_LEVEL_RULES[1], ERSATZ_LEVEL_RULES[2], ERSATZ_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => ersatzTask(level, rng, ref, focus),
    example: (level, rng, sub) => ersatzTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
