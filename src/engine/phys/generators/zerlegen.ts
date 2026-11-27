import type { GuidedStep } from '../../guided/types.ts'
import type { VectorDrawing } from '../../linalg/figures.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type Vec } from '../displacement.ts'
import { G } from '../forces.ts'
import { angleTex, asinDeg, atanDeg, chainDrawing, componentDrawing, cosd, degTex, directionOf, forceVec, mod360, parallelogramDrawing, pulleyDrawing, rawArctan, ropesDrawing, shownAngle, sind } from '../forceAdd.ts'
import { numLatex, plainLatex, ratOf, sig3 } from '../gravity.ts'
import { unitTex } from '../motion.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { type Wrong, cap, textChoices } from './gleichfoermig.ts'
import { type PhysCalc, type PhysGenerator, physChoices } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3b-1), Baustein „Kräfte addieren und zerlegen“ (Id „zerlegen“; docs/PHYSIK.md, „Kräfte“:
// Kräfteparallelogramm, Kräfte addieren und zerlegen, Aufhängung an zwei Seilen). Zwei Rechenarten, beide auch frei:
// - „kraefte-addieren“: Grundlagen zwei Kräfte im rechten Winkel (Betrag mit Pythagoras oder Winkel gegen $F_1$). Vertiefung zwei
//   Kräfte unter dem Winkel $\varphi$ (Betrag mit $F_\mathrm{R} = \sqrt{F_1^2 + F_2^2 + 2\,F_1 F_2 \cos\varphi}$ oder Richtung über
//   die Komponenten). Klausurniveau drei Kräfte mit Winkeln gegen die $x$-Achse (Komponenten, Betrag, Richtung mit Quadrant), die
//   dritte Kraft für das Gleichgewicht und die Kraft auf die Achse einer Umlenkrolle aus dem Ablenkwinkel.
// - „kraefte-zerlegen“: Grundlagen Komponente einer schrägen Kraft (Winkel gegen die Waagerechte). Vertiefung Winkel gegen die
//   Senkrechte und Last an zwei gleich geneigten Seilen. Klausurniveau Last an zwei verschieden geneigten Seilen (beide
//   Gleichgewichtsbedingungen, allgemein lösen) und Seil mit Durchhang (Winkel aus Durchhang und Spannweite, dann die Seilkraft).
// Bilder (phys/forceAdd.ts): „Kräfteparallelogramm“, „Krafteck“, „Zerlegen“, „Last an zwei Seilen“, „Umlenkrolle“.

const T = String.raw
export const ZERLEGEN_PART = 'zerlegen'
export const ZERLEGEN_CARDS = {
  addieren: 'phys-kraefte-addieren',
  winkel: 'phys-kraefte-winkel',
  komponenten: 'phys-kraefte-komponenten',
  zerlegen: 'phys-kraft-zerlegen',
  seile: 'phys-seilkraefte',
} as const
const C = ZERLEGEN_CARDS

const F_R = T`F_\mathrm{R}`
const F_G = T`F_\mathrm{G}`
const F_S = T`F_\mathrm{S}`
const F_A = T`F_\mathrm{A}`
// Komponenten der resultierenden Kraft
const F_RX = T`F_{\mathrm{R},x}`
const F_RY = T`F_{\mathrm{R},y}`
const G_LATEX = T`g = 9{,}81\,\mathrm{m/s^2}`

// ---------------------------------------------------------------- Zahlen und Antworten

type U = 'N' | 'kN'
const given = (x: number, u: string) => T`${plainLatex(x)}\,${unitTex(u)}`
const fq = (x: number, u: U) => T`${numLatex(x)}\,${unitTex(u)}`
// Gewichtskräfte ab 10 kN in kN
const unitFor = (newton: number): U => (newton >= 1e4 ? 'kN' : 'N')
const inUnit = (newton: number, u: U) => (u === 'kN' ? newton / 1000 : newton)
const range = (from: number, to: number, step: number) => {
  const out: number[] = []
  for (let x = from; x <= to + 1e-9; x += step) out.push(Number(x.toFixed(4)))
  return out
}
const FORCE_UNITS: Readonly<Record<U, readonly string[]>> = { N: ['N', 'kN', 'kg'], kN: ['kN', 'N', 'kg'] }
// Winkel als Ergebnis: richtig bis 0,3 % oder 0,1° daneben (mit gerundeten Komponenten weitergerechnet liegt man darin)
const ANGLE_TOLERANCE = { share: 0.003, absolute: 0.1 }

type Ctx = { readonly rng: Rng; readonly focus: string | undefined }

type ValueSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly sym: string
  readonly value: number
  // Kraft in N oder kN bzw. Winkel in Grad
  readonly kind: U | 'angle'
  readonly wrongs: readonly Wrong[]
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly drawing?: VectorDrawing
  // Zahl für den freien Modus (letzter Schritt)
  readonly free?: boolean
  // Abstand der falschen Werte gemessen an diesem Betrag (Komponenten: an der größten Kraft), sonst an der Lösung
  readonly scale?: number
  // Beträge: nur positive falsche Werte
  readonly positive?: boolean
  // weitere richtige Werte im freien Modus (Richtung −30° statt 330°)
  readonly also?: readonly number[]
}

// Schritt mit einer Zahl als Antwort; kept: falsche Werte, die als Antwort dastehen (nur sie rechnen spätere Schritte weiter)
function valueStep(c: Ctx, o: ValueSpec): { step: GuidedStep; kept: Wrong[] } {
  const show = (x: number) => (o.kind === 'angle' ? T`${o.sym} = ${angleTex(x)}` : T`${o.sym} = ${fq(x, o.kind)}`)
  // verglichen werden die angezeigten Werte: falsche mindestens 6 % neben der Lösung und 3 % auseinander, gemessen an scale
  // (Komponenten mit Vorzeichen, Richtungen) oder am größeren der beiden Werte (Beträge: falsche liegen oft Zehnerpotenzen daneben)
  const shownOf = (x: number) => (o.kind === 'angle' ? shownAngle(x) : sig3(x))
  // Winkel auf dem Kreis gemessen: −45° und 315° sind dieselbe Richtung
  const gap = (a: number, b: number) => {
    const d = Math.abs(shownOf(a) - shownOf(b))
    return o.kind === 'angle' ? Math.min(d % 360, 360 - (d % 360)) : d
  }
  const far = (a: number, b: number, share: number) => gap(a, b) >= share * (o.scale ?? Math.max(Math.abs(a), Math.abs(b)))
  const kept: Wrong[] = []
  for (const w of o.wrongs) {
    if (!Number.isFinite(w.value) || (o.positive && !(w.value > 0))) continue
    if (far(w.value, o.value, 0.06) && kept.every((k) => far(w.value, k.value, 0.03))) kept.push(w)
  }
  const choices = physChoices(
    c.rng,
    { key: show(o.value), content: `$${show(o.value)}$` },
    kept.map((w) => ({ rule: w.rule, key: show(w.value), content: `$${show(w.value)}$`, value: ratOf(w.value) })),
    c.focus,
  )
  const shown = kept.filter((w) => choices.some((ch) => ch.errorRuleId === w.rule && ch.content === `$${show(w.value)}$`))
  const wrongValues = kept.map((w) => ({ rule: w.rule, value: ratOf(w.value) }))
  const numeric = !o.free
    ? undefined
    : o.kind === 'angle'
      ? physNumeric(ratOf(o.value), wrongValues, T`{}^\circ`, { tolerance: ANGLE_TOLERANCE, also: (o.also ?? []).map(ratOf) })
      : physNumeric(ratOf(o.value), wrongValues, unitTex(o.kind), { units: unitChoices(o.kind, FORCE_UNITS[o.kind]) })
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
      ...(o.drawing ? { drawing: o.drawing } : {}),
    },
    kept: shown,
  }
}

type Q = Readonly<Record<string, number>>
type Fx = { readonly tex: string; readonly f: (q: Q) => number }
type AltFx = Fx & { readonly rule: string }
const alike = (a: number, b: number) => Math.abs(a - b) <= 0.01 * Math.max(Math.abs(a), Math.abs(b), 1e-300)

type FormulaSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly right: Fx
  readonly alts: readonly AltFx[]
  readonly q: Q
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly drawing?: VectorDrawing
}

// Formel oder Gleichung wählen: falsche nur, wo sie mit den Werten der Aufgabe etwas anderes ergeben; shown: falsche, die
// dastehen, mit ihrem Wert (für den nächsten Schritt)
function formulaStep(c: Ctx, o: FormulaSpec): { step: GuidedStep; shown: Wrong[] } {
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
      ...(o.drawing ? { drawing: o.drawing } : {}),
    },
    shown,
  }
}

// Auswahl aus Formeln ohne Wert (Ansatz, Bedingung, Winkel): jede falsche steht da
function textStep(c: Ctx, o: { id: string; title: string; question: string; right: string; wrong: readonly { rule: string; tex: string }[]; hint: string; detailed: string; cards: readonly string[]; drawing?: VectorDrawing }): GuidedStep {
  return {
    id: o.id,
    title: o.title,
    question: o.question,
    choices: textChoices(c.rng, `$${o.right}$`, o.wrong.map((w) => ({ rule: w.rule, content: `$${w.tex}$` })), c.focus),
    hint: o.hint,
    explanation: { detailed: o.detailed, short: `$${o.right}$` },
    established: o.right,
    cards: [...o.cards],
    ...(o.drawing ? { drawing: o.drawing } : {}),
  }
}

// Winkelfunktion als LaTeX: „cos“ wird zu „\cos“
const tex = (fn: string) => `\\${fn}`

const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((ch) => ch.errorRuleId === rule))
const ok = (steps: readonly GuidedStep[]) => steps.every((st) => st.choices.length >= 3)
// fertig, wenn jeder Schritt drei Antworten hat und der geübte Fehler dasteht (falls er zur Variante gehört)
const usable = (steps: readonly GuidedStep[], focus: string | undefined, rules: readonly string[]) => ok(steps) && !(focus && rules.includes(focus) && !has(steps, focus))

// Erst die Situation, dann die Zahlen, bis eine brauchbare Aufgabe entsteht
function attempt(make: () => PhysCalc | null, tries = 120): PhysCalc | null {
  for (let i = 0; i < tries; i++) {
    const calc = make()
    if (calc) return calc
  }
  return null
}

const unique = (lists: readonly (readonly string[])[]) => [...new Set(lists.flat())]

// Gewichtskraft aus der Masse (eigener Schritt): Masse in kg oder t, Ergebnis in N bzw. kN
type Mass = { readonly kg: number; readonly unit: 'kg' | 't' }
const massText = (m: Mass) => (m.unit === 't' ? given(m.kg / 1000, 't') : given(m.kg, 'kg'))
const MASS_RULES = ['phys-grav-masse-gewicht', 'phys-kb-mal-geteilt', 'phys-kb-masse-nicht-kg'] as const

function weightStep(c: Ctx, m: Mass, u: U, cards: readonly string[]): { step: GuidedStep; kept: Wrong[] } {
  const FG = m.kg * G
  const wrongs: Wrong[] = [
    { rule: 'phys-grav-masse-gewicht', value: inUnit(m.kg, u) },
    { rule: 'phys-kb-mal-geteilt', value: inUnit(m.kg / G, u) },
    ...(m.unit === 't' ? [{ rule: 'phys-kb-masse-nicht-kg', value: inUnit((m.kg / 1000) * G, u) }] : []),
  ]
  return valueStep(c, {
    id: 'gewicht',
    title: 'Gewichtskraft',
    question: T`Wie groß ist die Gewichtskraft $${F_G}$ der Last?`,
    sym: F_G,
    value: inUnit(FG, u),
    kind: u,
    wrongs,
    positive: true,
    hint: T`$${F_G} = m\,g$ mit der Masse in Kilogramm; $1\,\mathrm{kg} \cdot 1\,\mathrm{m/s^2} = 1\,\mathrm{N}$.`,
    detailed: T`$${F_G} = m\,g = ${given(m.kg, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(inUnit(FG, u), u)}$.`,
    cards,
  })
}

// ================================================================ Rechenart „kraefte-addieren“

// ---------------------------------------------------------------- Grundlagen: zwei Kräfte im rechten Winkel

type Perp = {
  readonly id: string
  readonly unit: U
  // Beträge in der Einheit der Aufgabe
  readonly values: readonly number[]
  readonly objects: readonly string[]
  // beide Kräfte gleich groß (Umlenkrolle): nur der Betrag ist gefragt
  readonly equal?: true
  // Satz mit den Angaben a = „F_1 = …“, b = „F_2 = …“ (bei equal: a = „F_1 = F_2 = …“)
  readonly text: (o: string, a: string, b: string) => string
}

const PERP: readonly Perp[] = [
  {
    id: 'zaun',
    unit: 'N',
    values: range(300, 900, 50),
    objects: ['Weidezauns', 'Gartenzauns', 'Maschendrahtzauns'],
    text: (o, a, b) => `An einem Eckpfosten eines ${o} ziehen zwei gespannte Drähte waagerecht und im rechten Winkel zueinander: der eine mit $${a}$, der andere mit $${b}$.`,
  },
  {
    id: 'schlepper',
    unit: 'kN',
    values: range(20, 90, 5),
    objects: ['einen Frachter', 'einen Tanker', 'ein Containerschiff', 'einen Schwimmkran'],
    text: (o, a, b) => `Zwei Schlepper ziehen ${o} an Leinen, die im rechten Winkel zueinander stehen. Der eine zieht mit $${a}$, der andere mit $${b}$.`,
  },
  {
    id: 'schlitten',
    unit: 'N',
    values: range(30, 120, 5),
    objects: ['Zwei Kinder', 'Zwei Geschwister', 'Ein Vater und seine Tochter'],
    text: (o, a, b) => `${o} ziehen einen Schlitten an zwei Seilen waagerecht über eine glatte Eisfläche; die Seile stehen im rechten Winkel zueinander. Das eine Seil zieht mit $${a}$, das andere mit $${b}$.`,
  },
  {
    id: 'mast',
    unit: 'kN',
    values: range(4, 16, 0.5),
    objects: ['einem Strommast', 'einem Telefonmast', 'einem Mast der Oberleitung'],
    text: (o, a, b) => `An ${o} knickt die Leitung um $90^\\circ$ ab. Die beiden Leitungsstränge ziehen waagerecht mit $${a}$ und $${b}$ am Mast.`,
  },
  {
    id: 'ring',
    unit: 'N',
    values: range(1.5, 9, 0.5),
    objects: ['ein Metallring', 'ein Schlüsselring', 'ein Karabinerhaken'],
    text: (o, a, b) => `Auf einem Tisch liegt ${o}. Zwei Federkraftmesser ziehen waagerecht und im rechten Winkel zueinander daran, der eine mit $${a}$, der andere mit $${b}$.`,
  },
  {
    id: 'umlenkrolle',
    unit: 'N',
    values: range(400, 2000, 100),
    objects: ['einem Baugerüst', 'einem Bootssteg', 'einem Kletterturm'],
    equal: true,
    text: (o, a) => `An ${o} läuft ein Seil über eine Umlenkrolle und ändert dort seine Richtung um $90^\\circ$. Beide Seilstücke ziehen mit $${a}$ an der Rolle, jedes in seine Richtung.`,
  },
  {
    id: 'hunde',
    unit: 'N',
    values: range(40, 160, 10),
    objects: ['Zwei Hunde', 'Zwei junge Hunde', 'Ein Hund und eine Hündin'],
    text: (o, a, b) => `${o} zerren an einem Seilspielzeug, im rechten Winkel zueinander: der eine mit $${a}$, der andere mit $${b}$.`,
  },
  {
    id: 'kiste',
    unit: 'N',
    values: range(100, 400, 10),
    objects: ['eine schwere Kiste', 'einen Schrank', 'eine Werkbank'],
    text: (o, a, b) => `Zwei Personen schieben ${o} auf Rollen über den Hallenboden: Die eine drückt mit $${a}$ nach vorn, die andere mit $${b}$ von der Seite, im rechten Winkel dazu.`,
  },
  {
    id: 'anker',
    unit: 'N',
    values: range(300, 1500, 50),
    objects: ['Segelboot', 'Hausboot', 'Fischerboot'],
    text: (o, a, b) => `Ein ${o} liegt vor Anker. Der Wind drückt mit $${a}$ nach Osten, die Strömung mit $${b}$ nach Norden.`,
  },
]

type AddVariant = 'senkrecht-betrag' | 'senkrecht-winkel' | 'schraeg-betrag' | 'schraeg-richtung' | 'drei-betrag' | 'drei-richtung' | 'gleichgewicht-betrag' | 'gleichgewicht-richtung' | 'umlenkrolle'
const ADD_VARIANTS: Readonly<Record<1 | 2 | 3, readonly AddVariant[]>> = {
  1: ['senkrecht-betrag', 'senkrecht-winkel'],
  2: ['schraeg-betrag', 'schraeg-richtung'],
  3: ['drei-betrag', 'drei-richtung', 'gleichgewicht-betrag', 'gleichgewicht-richtung', 'umlenkrolle'],
}
const ADD_RULES: Readonly<Record<AddVariant, readonly string[]>> = {
  'senkrecht-betrag': ['phys-zer-betraege-addiert', 'phys-zer-wurzel-vergessen', 'phys-zer-betraege-abgezogen'],
  'senkrecht-winkel': ['phys-zer-winkel-bezug', 'phys-zer-sin-statt-tan', 'phys-zer-betraege-addiert', 'phys-zer-bogenmass'],
  'schraeg-betrag': ['phys-zer-kosinus-vorzeichen', 'phys-zer-rechter-winkel', 'phys-zer-betraege-addiert', 'phys-zer-bogenmass'],
  'schraeg-richtung': ['phys-zer-sin-cos', 'phys-zer-rechter-winkel', 'phys-zer-komponente-vergessen', 'phys-zer-quadrant'],
  'drei-betrag': ['phys-zer-sin-cos', 'phys-zer-komponente-vorzeichen', 'phys-zer-bogenmass', 'phys-zer-betraege-addiert', 'phys-zer-wurzel-vergessen'],
  'drei-richtung': ['phys-zer-sin-cos', 'phys-zer-komponente-vorzeichen', 'phys-zer-bogenmass', 'phys-zer-quadrant', 'phys-zer-winkel-bezug'],
  'gleichgewicht-betrag': ['phys-zer-gleichgewicht-vorzeichen', 'phys-zer-betraege-addiert', 'phys-zer-sin-cos', 'phys-zer-bogenmass', 'phys-zer-wurzel-vergessen'],
  'gleichgewicht-richtung': ['phys-zer-gleichgewicht-vorzeichen', 'phys-zer-betraege-addiert', 'phys-zer-sin-cos', 'phys-zer-bogenmass', 'phys-zer-quadrant', 'phys-zer-winkel-bezug'],
  umlenkrolle: ['phys-grav-masse-gewicht', 'phys-kb-mal-geteilt', 'phys-zer-umlenk-winkel', 'phys-zer-rechter-winkel', 'phys-zer-betraege-addiert', 'phys-zer-umlenk-eine-kraft'],
}

const levelRules = <V extends string>(variants: Readonly<Record<1 | 2 | 3, readonly V[]>>, rules: Readonly<Record<V, readonly string[]>>): Readonly<Record<Level, readonly string[]>> => ({
  1: unique(variants[1].map((v) => rules[v])),
  2: unique(variants[2].map((v) => rules[v])),
  3: unique(variants[3].map((v) => rules[v])),
  4: [],
  5: [],
})
export const ADDIEREN_LEVEL_RULES = levelRules(ADD_VARIANTS, ADD_RULES)

const PERP_CAPTION = 'Kräfteparallelogramm: beide Kräfte am gemeinsamen Angriffspunkt, im Verhältnis ihrer Beträge.'
const SOLVED_CAPTION = T`Die resultierende Kraft $${F_R}$ ist die Diagonale des Kräfteparallelogramms. „Abspielen“ hängt $F_2$ an die Spitze von $F_1$ (Krafteck): Der Pfeil vom Anfang bis zur letzten Spitze ist dieselbe Resultierende.`

function perpTask(c: Ctx, ref: TaskRef, sc: Perp, ask: 'betrag' | 'winkel'): PhysCalc | null {
  const { rng } = c
  const F1 = rng.pick(sc.values)
  const F2 = sc.equal ? F1 : rng.pick(sc.values)
  if (!sc.equal && (F1 === F2 || F2 / F1 > 3 || F1 / F2 > 3)) return null
  const oi = rng.int(0, sc.objects.length - 1)
  const u = sc.unit
  const R = Math.hypot(F1, F2)
  const gamma = atanDeg(F2 / F1)
  if (ask === 'winkel' && Math.abs(gamma - 45) < 4) return null
  const a = sc.equal ? T`F_1 = F_2 = ${given(F1, u)}` : T`F_1 = ${given(F1, u)}`
  const b = T`F_2 = ${given(F2, u)}`
  const f1 = { v: [F1, 0] as Vec, tex: 'F_1' }
  const f2 = { v: [0, F2] as Vec, tex: 'F_2' }
  const drawing = parallelogramDrawing({ f1, f2, phiLabel: '90^\\circ', caption: PERP_CAPTION })
  const solved = parallelogramDrawing({ f1, f2, phiLabel: '90^\\circ', result: { tex: F_R, ...(ask === 'winkel' ? { gammaLabel: T`\gamma = ${angleTex(gamma)}` } : {}) }, caption: SOLVED_CAPTION })
  const steps: GuidedStep[] = []
  const q: Q = { F1, F2 }
  if (ask === 'betrag') {
    const fs = formulaStep(c, {
      id: 'formel',
      title: 'Formel wählen',
      question: 'Die beiden Kräfte stehen senkrecht aufeinander. Welche Formel liefert den Betrag der resultierenden Kraft?',
      right: { tex: T`${F_R} = \sqrt{F_1^2 + F_2^2}`, f: (x) => Math.hypot(x.F1, x.F2) },
      alts: [
        { rule: 'phys-zer-betraege-addiert', tex: T`${F_R} = F_1 + F_2`, f: (x) => x.F1 + x.F2 },
        { rule: 'phys-zer-wurzel-vergessen', tex: T`${F_R} = F_1^2 + F_2^2`, f: (x) => x.F1 ** 2 + x.F2 ** 2 },
        { rule: 'phys-zer-betraege-abgezogen', tex: T`${F_R} = \left|F_1 - F_2\right|`, f: (x) => Math.abs(x.F1 - x.F2) },
      ],
      q,
      hint: 'Zeichne die beiden Kräfte als Seiten eines Rechtecks. Welche Strecke ist die resultierende Kraft, und welcher Satz gilt im rechtwinkligen Dreieck?',
      detailed: T`Die resultierende Kraft ist die Diagonale des Kräfteparallelogramms, hier eines Rechtecks. Sie ist die Hypotenuse eines rechtwinkligen Dreiecks mit den Katheten $F_1$ und $F_2$, also nach Pythagoras $${F_R} = \sqrt{F_1^2 + F_2^2}$.`,
      cards: [C.addieren],
      drawing,
    })
    steps.push(fs.step)
    steps.push(
      valueStep(c, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: T`Setze ein: Wie groß ist $${F_R}$?`,
        sym: F_R,
        value: R,
        kind: u,
        wrongs: fs.shown,
        positive: true,
        free: true,
        hint: 'Erst quadrieren und addieren, dann die Wurzel ziehen.',
        detailed: T`$${F_R} = \sqrt{(${given(F1, u)})^2 + (${given(F2, u)})^2} = ${fq(R, u)}$.`,
        cards: [C.addieren],
      }).step,
    )
  } else {
    const fs = formulaStep(c, {
      id: 'formel',
      title: 'Formel wählen',
      question: T`Welche Formel liefert den Winkel $\gamma$ zwischen $${F_R}$ und $F_1$?`,
      right: { tex: T`\gamma = \arctan\frac{F_2}{F_1}`, f: (x) => atanDeg(x.F2 / x.F1) },
      alts: [
        { rule: 'phys-zer-winkel-bezug', tex: T`\gamma = \arctan\frac{F_1}{F_2}`, f: (x) => atanDeg(x.F1 / x.F2) },
        { rule: 'phys-zer-sin-statt-tan', tex: T`\gamma = \arcsin\frac{F_2}{F_1}`, f: (x) => asinDeg(x.F2 / x.F1) },
        { rule: 'phys-zer-betraege-addiert', tex: T`\gamma = \arcsin\frac{F_2}{F_1 + F_2}`, f: (x) => asinDeg(x.F2 / (x.F1 + x.F2)) },
      ],
      q,
      hint: T`Im rechtwinkligen Dreieck aus $F_1$, $F_2$ und $${F_R}$ liegt $F_1$ am Winkel $\gamma$ an, $F_2$ liegt ihm gegenüber.`,
      detailed: T`$F_1$ ist die Ankathete von $\gamma$, $F_2$ die Gegenkathete. Der Tangens ist Gegenkathete durch Ankathete: $\tan\gamma = \frac{F_2}{F_1}$, also $\gamma = \arctan\frac{F_2}{F_1}$.`,
      cards: [C.addieren],
      drawing,
    })
    steps.push(fs.step)
    steps.push(
      valueStep(c, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: T`Setze ein: Unter welchem Winkel $\gamma$ gegen $F_1$ zeigt $${F_R}$?`,
        sym: T`\gamma`,
        value: gamma,
        kind: 'angle',
        wrongs: [...fs.shown, { rule: 'phys-zer-bogenmass', value: Math.atan(F2 / F1) }],
        positive: true,
        free: true,
        hint: 'Stelle den Taschenrechner auf Grad (DEG), bevor du arctan rechnest.',
        detailed: T`$\gamma = \arctan\frac{${given(F2, u)}}{${given(F1, u)}} = ${angleTex(gamma)}$.`,
        cards: [C.addieren],
      }).step,
    )
  }
  if (!usable(steps, c.focus, ADD_RULES[`senkrecht-${ask}`])) return null
  const question = ask === 'betrag' ? T`Wie groß ist die resultierende Kraft $${F_R}$?` : T`Unter welchem Winkel $\gamma$ gegen $F_1$ zeigt die resultierende Kraft $${F_R}$?`
  return {
    task: {
      ref,
      instruction: 'Zwei Kräfte im rechten Winkel',
      note: `${sc.text(sc.objects[oi], a, b)} ${question}`,
      steps,
      cards: [C.addieren],
      answerLabel: ask === 'betrag' ? F_R : T`\gamma`,
      resultLatex: ask === 'betrag' ? T`${F_R} = ${fq(R, u)}` : T`\gamma = ${angleTex(gamma)}`,
      resultDrawing: solved,
    },
    form: `zr-add:1:senkrecht:${ask}`,
    substance: `${sc.id}-${oi}`,
  }
}

// ---------------------------------------------------------------- Vertiefung: zwei Kräfte unter dem Winkel φ

type Oblique = Perp & { readonly phis: readonly number[] }

const SHIPS = ['einen Frachter', 'einen Tanker', 'ein Containerschiff', 'einen Schwimmkran']
const BOATS = ['Segelboot', 'Hausboot', 'Fischerboot']

const OBLIQUE: readonly Oblique[] = [
  {
    id: 'schlepper',
    unit: 'kN',
    values: range(20, 80, 5),
    phis: [25, 30, 35, 40, 50, 55, 60, 70],
    objects: SHIPS,
    text: (o, a, b) => `Zwei Schlepper ziehen ${o} aus dem Hafen; der eine zieht mit $${a}$, der andere mit $${b}$.`,
  },
  {
    id: 'baumstamm',
    unit: 'kN',
    values: range(6, 20, 1),
    phis: [20, 25, 30, 35, 40, 50, 55, 60],
    objects: ['einen Baumstamm', 'einen Wurzelstock', 'einen umgestürzten Baum'],
    text: (o, a, b) => `Zwei Traktoren ziehen ${o} an Ketten aus dem Wald; die Zugkräfte sind $${a}$ und $${b}$.`,
  },
  {
    id: 'gurte',
    unit: 'N',
    values: range(120, 400, 10),
    phis: [30, 35, 40, 50, 55, 60, 70, 75],
    objects: ['einen Schrank', 'ein Klavier', 'einen Kühlschrank'],
    text: (o, a, b) => `Zwei Umzugshelfer ziehen ${o} an Gurten über den Boden; der eine zieht mit $${a}$, der andere mit $${b}$.`,
  },
  {
    id: 'mast',
    unit: 'kN',
    values: range(4, 16, 0.5),
    phis: [100, 110, 115, 120, 130, 135, 140, 150, 160],
    objects: ['einem Strommast', 'einem Telefonmast', 'einem Mast der Oberleitung'],
    text: (o, a, b) => `An ${o} ändert die Leitung ihre Richtung; die beiden Stränge ziehen waagerecht mit $${a}$ und $${b}$ am Mast.`,
  },
  {
    id: 'umlenkrolle',
    unit: 'N',
    values: range(400, 2000, 100),
    phis: [30, 40, 50, 60, 70, 110, 120, 130, 140, 150],
    objects: ['einem Baugerüst', 'einem Bootssteg', 'einem Kletterturm'],
    equal: true,
    text: (o, a) => `An ${o} läuft ein Seil über eine Umlenkrolle. Beide Seilstücke ziehen mit $${a}$ an der Rolle, jedes in seine Richtung.`,
  },
  {
    id: 'huskys',
    unit: 'N',
    values: range(150, 400, 10),
    phis: [15, 20, 25, 30, 35, 40, 45],
    objects: ['einen Hundeschlitten', 'einen Lastschlitten', 'einen Rettungsschlitten'],
    text: (o, a, b) => `Zwei Huskys ziehen ${o}, der eine mit $${a}$, der andere mit $${b}$.`,
  },
  {
    id: 'ring',
    unit: 'N',
    values: range(1.5, 9, 0.5),
    phis: [30, 40, 50, 60, 70, 110, 120, 130, 140, 150],
    objects: ['einem Metallring', 'einem Schlüsselring', 'einem Karabinerhaken'],
    text: (o, a, b) => `Zwei Federkraftmesser ziehen auf einem Tisch waagerecht an ${o}; sie zeigen $${a}$ und $${b}$.`,
  },
  {
    id: 'anker',
    unit: 'N',
    values: range(300, 1500, 50),
    phis: [30, 40, 50, 60, 70, 110, 120, 130, 140, 150],
    objects: BOATS,
    text: (o, a, b) => `Ein ${o} liegt vor Anker. Der Wind drückt mit $${a}$, die Strömung mit $${b}$.`,
  },
]

const OBLIQUE_CAPTION = T`Kräfteparallelogramm: beide Kräfte am gemeinsamen Angriffspunkt, im Verhältnis ihrer Beträge, mit dem Winkel $\varphi$ zwischen ihnen.`

function obliqueTask(c: Ctx, ref: TaskRef, sc: Oblique, ask: 'betrag' | 'richtung'): PhysCalc | null {
  const { rng } = c
  const F1 = rng.pick(sc.values)
  const F2 = sc.equal ? F1 : rng.pick(sc.values)
  if (!sc.equal && (F1 === F2 || F2 / F1 > 3 || F1 / F2 > 3)) return null
  const phi = rng.pick(sc.phis)
  const oi = rng.int(0, sc.objects.length - 1)
  const u = sc.unit
  const Fx = F1 + F2 * cosd(phi)
  const Fy = F2 * sind(phi)
  const R = Math.hypot(Fx, Fy)
  if (R < 0.2 * Math.max(F1, F2)) return null
  const gamma = directionOf([Fx, Fy])
  const a = sc.equal ? T`F_1 = F_2 = ${given(F1, u)}` : T`F_1 = ${given(F1, u)}`
  const b = T`F_2 = ${given(F2, u)}`
  const f1 = { v: [F1, 0] as Vec, tex: 'F_1' }
  const f2 = { v: forceVec(F2, phi), tex: 'F_2' }
  const phiLabel = T`\varphi = ${degTex(phi)}`
  const drawing = parallelogramDrawing({ f1, f2, phiLabel, caption: OBLIQUE_CAPTION })
  const solved = parallelogramDrawing({ f1, f2, phiLabel, result: { tex: F_R, ...(ask === 'richtung' ? { gammaLabel: T`\gamma = ${angleTex(gamma)}` } : {}) }, caption: SOLVED_CAPTION })
  const q: Q = { F1, F2, phi }
  const steps: GuidedStep[] = []
  if (ask === 'betrag') {
    const fs = formulaStep(c, {
      id: 'formel',
      title: 'Formel wählen',
      question: T`Die Kräfte schließen den Winkel $\varphi$ ein. Welche Formel liefert den Betrag der resultierenden Kraft?`,
      right: { tex: T`${F_R} = \sqrt{F_1^2 + F_2^2 + 2\,F_1 F_2 \cos\varphi}`, f: (x) => Math.sqrt(x.F1 ** 2 + x.F2 ** 2 + 2 * x.F1 * x.F2 * cosd(x.phi)) },
      alts: [
        { rule: 'phys-zer-kosinus-vorzeichen', tex: T`${F_R} = \sqrt{F_1^2 + F_2^2 - 2\,F_1 F_2 \cos\varphi}`, f: (x) => Math.sqrt(x.F1 ** 2 + x.F2 ** 2 - 2 * x.F1 * x.F2 * cosd(x.phi)) },
        { rule: 'phys-zer-rechter-winkel', tex: T`${F_R} = \sqrt{F_1^2 + F_2^2}`, f: (x) => Math.hypot(x.F1, x.F2) },
        { rule: 'phys-zer-betraege-addiert', tex: T`${F_R} = F_1 + F_2`, f: (x) => x.F1 + x.F2 },
      ],
      q,
      hint: T`Bei $\varphi = 0^\circ$ (gleiche Richtung) muss $F_1 + F_2$ herauskommen, bei $\varphi = 90^\circ$ der Pythagoras. Welche Formel kann beides?`,
      detailed: T`Die resultierende Kraft ist die Diagonale des Parallelogramms. Komponentenweise mit $F_1$ auf der $x$-Achse: $${F_R}^2 = (F_1 + F_2\cos\varphi)^2 + (F_2\sin\varphi)^2 = F_1^2 + F_2^2 + 2\,F_1 F_2 \cos\varphi$. Bei $\varphi = 0^\circ$ gibt das $F_1 + F_2$, bei $90^\circ$ den Pythagoras.`,
      cards: [C.winkel],
      drawing,
    })
    steps.push(fs.step)
    const radWrong = Math.sqrt(F1 ** 2 + F2 ** 2 + 2 * F1 * F2 * Math.cos(phi))
    steps.push(
      valueStep(c, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: T`Setze ein: Wie groß ist $${F_R}$?`,
        sym: F_R,
        value: R,
        kind: u,
        wrongs: [...fs.shown, { rule: 'phys-zer-bogenmass', value: radWrong }],
        positive: true,
        free: true,
        hint: T`Achte auf das Vorzeichen von $\cos\varphi$: Über $90^\circ$ ist er negativ. Der Taschenrechner muss auf Grad (DEG) stehen.`,
        detailed: T`$${F_R} = \sqrt{(${given(F1, u)})^2 + (${given(F2, u)})^2 + 2 \cdot ${given(F1, u)} \cdot ${given(F2, u)} \cdot \cos ${degTex(phi)}} = ${fq(R, u)}$.`,
        cards: [C.winkel],
      }).step,
    )
  } else {
    if (sc.equal) return null
    const fs = formulaStep(c, {
      id: 'formel',
      title: 'Formel wählen',
      question: T`Lege $F_1$ auf die $x$-Achse. Mit welcher Formel bekommst du den Winkel $\gamma$ der resultierenden Kraft gegen $F_1$?`,
      right: { tex: T`\tan\gamma = \frac{F_2 \sin\varphi}{F_1 + F_2 \cos\varphi}`, f: () => gamma },
      alts: [
        { rule: 'phys-zer-sin-cos', tex: T`\tan\gamma = \frac{F_2 \cos\varphi}{F_1 + F_2 \sin\varphi}`, f: (x) => atanDeg((x.F2 * cosd(x.phi)) / (x.F1 + x.F2 * sind(x.phi))) },
        { rule: 'phys-zer-rechter-winkel', tex: T`\tan\gamma = \frac{F_2}{F_1}`, f: (x) => atanDeg(x.F2 / x.F1) },
        { rule: 'phys-zer-komponente-vergessen', tex: T`\tan\gamma = \frac{F_2 \sin\varphi}{F_1}`, f: (x) => atanDeg((x.F2 * sind(x.phi)) / x.F1) },
      ],
      q,
      hint: T`Zerlege $F_2$ in einen Teil längs $F_1$ und einen quer dazu. Längs $F_1$ kommen beide Kräfte zusammen, quer nur $F_2$.`,
      detailed: T`Mit $F_1$ auf der $x$-Achse ist $${F_RX} = F_1 + F_2\cos\varphi$ und $${F_RY} = F_2\sin\varphi$. Der Winkel gegen $F_1$ folgt aus $\tan\gamma = \frac{${F_RY}}{${F_RX}}$.`,
      cards: [C.winkel],
      drawing,
    })
    steps.push(fs.step)
    const quadrant = Fx < 0 ? [{ rule: 'phys-zer-quadrant', value: rawArctan([Fx, Fy]) }] : []
    const turn = Fx < 0 ? T` Weil $${F_RX} < 0$ ist, zeigt $${F_R}$ nach hinten: Der Taschenrechner gibt $\arctan = ${angleTex(rawArctan([Fx, Fy]))}$, richtig ist $${angleTex(rawArctan([Fx, Fy]))} + 180^\circ = ${angleTex(gamma)}$.` : ''
    steps.push(
      valueStep(c, {
        id: 'einsetzen',
        title: 'Einsetzen',
        question: T`Setze ein: Unter welchem Winkel $\gamma$ gegen $F_1$ zeigt $${F_R}$?`,
        sym: T`\gamma`,
        value: gamma,
        kind: 'angle',
        wrongs: [...fs.shown, ...quadrant],
        free: true,
        hint: T`Rechne erst Zähler und Nenner aus. Ist der Nenner negativ, zeigt $${F_R}$ schräg nach hinten, und $\gamma$ liegt über $90^\circ$.`,
        detailed: T`$${F_RX} = ${given(F1, u)} + ${given(F2, u)} \cdot \cos ${degTex(phi)} = ${fq(Fx, u)}$, $${F_RY} = ${given(F2, u)} \cdot \sin ${degTex(phi)} = ${fq(Fy, u)}$, also $\tan\gamma = \frac{${numLatex(Fy)}}{${numLatex(Fx)}}$ und $\gamma = ${angleTex(gamma)}$.${turn}`,
        cards: [C.winkel],
      }).step,
    )
  }
  if (!usable(steps, c.focus, ADD_RULES[`schraeg-${ask}`])) return null
  const question = ask === 'betrag' ? T`Wie groß ist die resultierende Kraft $${F_R}$?` : T`Unter welchem Winkel $\gamma$ gegen $F_1$ zeigt die resultierende Kraft $${F_R}$?`
  return {
    task: {
      ref,
      instruction: 'Zwei Kräfte unter einem Winkel',
      note: `${sc.text(sc.objects[oi], a, b)} Die beiden Kräfte schließen den Winkel $${phiLabel}$ ein. ${question}`,
      steps,
      cards: [C.winkel],
      answerLabel: ask === 'betrag' ? F_R : T`\gamma`,
      resultLatex: ask === 'betrag' ? T`${F_R} = ${fq(R, u)}` : T`\gamma = ${angleTex(gamma)}`,
      resultDrawing: solved,
    },
    form: `zr-add:2:schraeg:${ask}`,
    substance: `${sc.id}-${oi}`,
  }
}

// ---------------------------------------------------------------- Klausurniveau: drei Kräfte, Gleichgewicht

type Plane = {
  readonly id: string
  readonly unit: U
  readonly values: readonly number[]
  // Körper: wie er im Satz der Szene steht und mit bestimmtem Artikel im Nominativ („der Stahlring“)
  readonly objects: readonly (readonly [string, string])[]
  readonly scene: (o: string, n: 'zwei' | 'drei') => string
  // wer die Kräfte ausübt (für „Seile: F_1 = …“)
  readonly which: string
  // wer die dritte Kraft im Gleichgewicht aufbringt
  readonly third: string
}

const PLANE: readonly Plane[] = [
  {
    id: 'ring',
    unit: 'N',
    values: range(200, 900, 50),
    objects: [
      ['einem Stahlring', 'der Stahlring'],
      ['einem Karabinerhaken', 'der Karabinerhaken'],
      ['einer Öse', 'die Öse'],
    ],
    scene: (o, n) => `${cap(n)} Seile ziehen waagerecht an ${o} auf dem Hallenboden (Ansicht von oben).`,
    which: 'Seile',
    third: 'ein drittes Seil',
  },
  {
    id: 'schiff',
    unit: 'kN',
    values: range(10, 60, 5),
    objects: [
      ['einem Tanker', 'der Tanker'],
      ['einem Containerschiff', 'das Containerschiff'],
      ['einem Schwimmkran', 'der Schwimmkran'],
    ],
    scene: (o, n) => `${cap(n)} Schlepper ziehen an ${o} im Hafenbecken (Ansicht von oben).`,
    which: 'Schlepper',
    third: 'ein dritter Schlepper',
  },
  {
    id: 'knotenblech',
    unit: 'kN',
    values: range(2, 12, 0.5),
    objects: [
      ['eines Fachwerks', 'das Knotenblech'],
      ['einer Brücke', 'das Knotenblech'],
      ['eines Kranauslegers', 'das Knotenblech'],
    ],
    scene: (o, n) => `Auf ein Knotenblech ${o} wirken in seiner Ebene ${n} Stabkräfte.`,
    which: 'Stabkräfte',
    third: 'ein dritter Stab',
  },
  {
    id: 'reifen',
    unit: 'N',
    values: range(40, 200, 10),
    objects: [
      ['einem Reifen', 'der Reifen'],
      ['einem Schwimmring', 'der Schwimmring'],
      ['einem Gymnastikreifen', 'der Gymnastikreifen'],
    ],
    scene: (o, n) => `${cap(n)} Kinder ziehen auf einer Eisfläche waagerecht an ${o} (Ansicht von oben).`,
    which: 'Kinder',
    third: 'ein drittes Kind',
  },
  {
    id: 'boje',
    unit: 'N',
    values: range(100, 800, 50),
    objects: [
      ['einer Boje', 'die Boje'],
      ['einem Schwimmponton', 'der Schwimmponton'],
      ['einer Rettungsinsel', 'die Rettungsinsel'],
    ],
    scene: (o, n) => `${cap(n)} Leinen ziehen waagerecht an ${o} im ruhigen Wasser (Ansicht von oben).`,
    which: 'Leinen',
    third: 'eine dritte Leine',
  },
]

// Winkel aus drei Bereichen, damit die Kräfte in verschiedene Richtungen zeigen
const SECTORS: readonly (readonly number[])[] = [range(10, 80, 5), range(100, 170, 5), range(190, 260, 5), range(280, 350, 5)]

function pickForces(rng: Rng, sc: Plane, n: 2 | 3): { sizes: number[]; angles: number[] } {
  const sectors = rng.shuffle([0, 1, 2, 3]).slice(0, n).sort((x, y) => x - y)
  const angles = sectors.map((s) => rng.pick(SECTORS[s]))
  const sizes = angles.map(() => rng.pick(sc.values))
  return { sizes, angles }
}

const sumOf = (sizes: readonly number[], angles: readonly number[], f: (d: number) => number) => sizes.reduce((acc, F, i) => acc + F * f(angles[i]), 0)
const sumAbs = (sizes: readonly number[], angles: readonly number[], f: (d: number) => number) => sizes.reduce((acc, F, i) => acc + Math.abs(F * f(angles[i])), 0)

// Angaben „F_1 = … unter α_1 = …“
function forcesText(sizes: readonly number[], angles: readonly number[], u: U, start = 1): string {
  const parts = sizes.map((F, i) => T`$F_${start + i} = ${given(F, u)}$ unter $\alpha_${start + i} = ${degTex(angles[i])}$`)
  return parts.length === 2 ? `${parts[0]} und ${parts[1]}` : `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}`
}

const ANGLE_NOTE = 'Die Winkel sind gegen die $x$-Achse gemessen, gegen den Uhrzeigersinn.'
const RANGE_NOTE = T`(gegen die $x$-Achse, gegen den Uhrzeigersinn, zwischen $0^\circ$ und $360^\circ$)`

function sumTerms(sizes: readonly number[], angles: readonly number[], u: U, fn: 'cos' | 'sin'): string {
  return sizes.map((F, i) => `${given(F, u)} \\cdot \\${fn} ${degTex(angles[i])}`).join(' + ')
}

function threeTask(c: Ctx, ref: TaskRef, sc: Plane, ask: 'betrag' | 'richtung'): PhysCalc | null {
  const { rng, focus } = c
  const { sizes, angles } = pickForces(rng, sc, 3)
  const u = sc.unit
  const Fx = sumOf(sizes, angles, cosd)
  const Fy = sumOf(sizes, angles, sind)
  const R = Math.hypot(Fx, Fy)
  const big = Math.max(...sizes)
  if (R < 0.3 * big || Math.abs(Fx) < 0.15 * R || Math.abs(Fy) < 0.15 * R || Math.abs(Fx) < 0.08 * big || Math.abs(Fy) < 0.08 * big) return null
  if (focus === 'phys-zer-quadrant' && Fx > 0) return null
  const gamma = directionOf([Fx, Fy])
  const oi = rng.int(0, sc.objects.length - 1)
  const forces = sizes.map((F, i) => ({ v: forceVec(F, angles[i]), tex: `F_${i + 1}` }))
  const caption = T`Die drei Kräfte am gemeinsamen Angriffspunkt, im Verhältnis ihrer Beträge; gestrichelt die $x$-Achse.`
  const drawing = chainDrawing({ forces, mode: 'summe', asked: { tex: F_R }, solved: false, caption })
  const solvedCaption = T`„Abspielen“ hängt die Kräfte hintereinander (Krafteck); die resultierende Kraft $${F_R}$ führt vom Anfang zur letzten Spitze.`
  const solved = chainDrawing({ forces, mode: 'summe', asked: { tex: F_R, ...(ask === 'richtung' ? { gammaLabel: T`\gamma = ${angleTex(gamma)}` } : {}) }, solved: true, caption: solvedCaption })
  const sx = F_RX
  const sy = F_RY
  const steps: GuidedStep[] = []
  const s1 = valueStep(c, {
    id: 'x',
    title: 'Summe in x',
    question: T`Wie groß ist die Summe der $x$-Komponenten?`,
    sym: sx,
    value: Fx,
    kind: u,
    wrongs: [
      { rule: 'phys-zer-sin-cos', value: Fy },
      { rule: 'phys-zer-komponente-vorzeichen', value: sumAbs(sizes, angles, cosd) },
      { rule: 'phys-zer-bogenmass', value: sizes.reduce((acc, F, i) => acc + F * Math.cos(angles[i]), 0) },
    ],
    scale: big,
    hint: T`Jede Kraft trägt $F_i \cos\alpha_i$ bei; zeigt sie nach links, ist der Kosinus negativ.`,
    detailed: T`$${sx} = ${sumTerms(sizes, angles, u, 'cos')} = ${fq(Fx, u)}$.`,
    cards: [C.komponenten],
    drawing,
  })
  const s2 = valueStep(c, {
    id: 'y',
    title: 'Summe in y',
    question: T`Wie groß ist die Summe der $y$-Komponenten?`,
    sym: sy,
    value: Fy,
    kind: u,
    wrongs: [
      { rule: 'phys-zer-sin-cos', value: Fx },
      { rule: 'phys-zer-komponente-vorzeichen', value: sumAbs(sizes, angles, sind) },
      { rule: 'phys-zer-bogenmass', value: sizes.reduce((acc, F, i) => acc + F * Math.sin(angles[i]), 0) },
    ],
    scale: big,
    hint: T`Jede Kraft trägt $F_i \sin\alpha_i$ bei; zeigt sie nach unten, ist der Sinus negativ.`,
    detailed: T`$${sy} = ${sumTerms(sizes, angles, u, 'sin')} = ${fq(Fy, u)}$.`,
    cards: [C.komponenten],
  })
  steps.push(s1.step, s2.step)
  const signShown = s1.kept.some((w) => w.rule === 'phys-zer-komponente-vorzeichen') && s2.kept.some((w) => w.rule === 'phys-zer-komponente-vorzeichen')
  const swapShown = s1.kept.some((w) => w.rule === 'phys-zer-sin-cos') || s2.kept.some((w) => w.rule === 'phys-zer-sin-cos')
  if (ask === 'betrag') {
    steps.push(
      valueStep(c, {
        id: 'betrag',
        title: 'Betrag',
        question: T`Wie groß ist die resultierende Kraft $${F_R}$?`,
        sym: F_R,
        value: R,
        kind: u,
        wrongs: [
          { rule: 'phys-zer-betraege-addiert', value: sizes.reduce((acc, F) => acc + F, 0) },
          { rule: 'phys-zer-wurzel-vergessen', value: Fx * Fx + Fy * Fy },
          ...(signShown ? [{ rule: 'phys-zer-komponente-vorzeichen', value: Math.hypot(sumAbs(sizes, angles, cosd), sumAbs(sizes, angles, sind)) }] : []),
        ],
        positive: true,
        free: true,
        hint: T`Die beiden Summen stehen senkrecht aufeinander: Pythagoras.`,
        detailed: T`$${F_R} = \sqrt{${sx}^2 + ${sy}^2} = \sqrt{(${numLatex(Fx)})^2 + (${numLatex(Fy)})^2}\,${unitTex(u)} = ${fq(R, u)}$.`,
        cards: [C.komponenten],
      }).step,
    )
  } else {
    const raw = rawArctan([Fx, Fy])
    const turn = Fx < 0 ? T` Weil $${sx} < 0$ ist, zeigt $${F_R}$ nach links: Der Taschenrechner gibt $${angleTex(raw)}$, dazu kommen $180^\circ$.` : Fy < 0 ? T` Der Taschenrechner gibt $${angleTex(raw)}$; gegen den Uhrzeigersinn gemessen sind das $${angleTex(raw)} + 360^\circ$.` : ''
    steps.push(
      valueStep(c, {
        id: 'richtung',
        title: 'Richtung',
        question: T`In welche Richtung zeigt $${F_R}$? Gib den Winkel $\gamma$ ${RANGE_NOTE} an.`,
        sym: T`\gamma`,
        value: gamma,
        kind: 'angle',
        wrongs: [
          ...(Fx < 0 ? [{ rule: 'phys-zer-quadrant', value: raw }] : []),
          { rule: 'phys-zer-winkel-bezug', value: atanDeg(Fx / Fy) },
          ...(swapShown ? [{ rule: 'phys-zer-sin-cos', value: directionOf([Fy, Fx]) }] : []),
        ],
        scale: 100,
        free: true,
        also: [gamma - 360],
        hint: T`$\tan\gamma = \frac{${sy}}{${sx}}$; lies den Quadranten an den Vorzeichen der beiden Summen ab.`,
        detailed: T`$\tan\gamma = \frac{${sy}}{${sx}} = \frac{${numLatex(Fy)}}{${numLatex(Fx)}}$, und mit dem Quadranten $\gamma = ${angleTex(gamma)}$.${turn}`,
        cards: [C.komponenten],
      }).step,
    )
  }
  if (!usable(steps, focus, ADD_RULES[`drei-${ask}`])) return null
  const question = ask === 'betrag' ? T`Wie groß ist die resultierende Kraft $${F_R}$?` : T`In welche Richtung $\gamma$ ${RANGE_NOTE} zeigt die resultierende Kraft?`
  return {
    task: {
      ref,
      instruction: 'Drei Kräfte addieren',
      note: `${sc.scene(sc.objects[oi][0], 'drei')} ${ANGLE_NOTE} ${cap(sc.which)}: ${forcesText(sizes, angles, u)}. ${question}`,
      steps,
      cards: [C.komponenten],
      answerLabel: ask === 'betrag' ? F_R : T`\gamma`,
      resultLatex: ask === 'betrag' ? T`${F_R} = ${fq(R, u)}` : T`\gamma = ${angleTex(gamma)}`,
      resultDrawing: solved,
    },
    form: `zr-add:3:drei:${ask}`,
    substance: `${sc.id}-${oi}`,
  }
}

function balanceTask(c: Ctx, ref: TaskRef, sc: Plane, ask: 'betrag' | 'richtung'): PhysCalc | null {
  const { rng, focus } = c
  const { sizes, angles } = pickForces(rng, sc, 2)
  const u = sc.unit
  const x3 = -sumOf(sizes, angles, cosd)
  const y3 = -sumOf(sizes, angles, sind)
  const F3 = Math.hypot(x3, y3)
  const big = Math.max(...sizes)
  if (F3 < 0.3 * big || Math.abs(x3) < 0.15 * F3 || Math.abs(y3) < 0.15 * F3) return null
  if (focus === 'phys-zer-quadrant' && x3 > 0) return null
  const gamma = directionOf([x3, y3])
  const oi = rng.int(0, sc.objects.length - 1)
  const forces = sizes.map((F, i) => ({ v: forceVec(F, angles[i]), tex: `F_${i + 1}` }))
  const caption = T`Die beiden gegebenen Kräfte am gemeinsamen Angriffspunkt, im Verhältnis ihrer Beträge; gestrichelt die $x$-Achse.`
  const drawing = chainDrawing({ forces, mode: 'gleichgewicht', asked: { tex: 'F_3' }, solved: false, caption })
  const solvedCaption = T`$F_3$ hebt die beiden anderen Kräfte auf: „Abspielen“ hängt $F_1$, $F_2$ und $F_3$ hintereinander, das Krafteck schließt sich.`
  const solved = chainDrawing({ forces, mode: 'gleichgewicht', asked: { tex: 'F_3', ...(ask === 'richtung' ? { gammaLabel: T`\gamma_3 = ${angleTex(gamma)}` } : {}) }, solved: true, caption: solvedCaption })
  const sx = T`F_{3,x}`
  const sy = T`F_{3,y}`
  const steps: GuidedStep[] = []
  steps.push(
    textStep(c, {
      id: 'ansatz',
      title: 'Gleichgewicht',
      question: T`Der Körper soll in Ruhe bleiben. Was gilt für $\vec F_3$?`,
      right: T`\vec F_3 = -\left(\vec F_1 + \vec F_2\right)`,
      wrong: [
        { rule: 'phys-zer-gleichgewicht-vorzeichen', tex: T`\vec F_3 = \vec F_1 + \vec F_2` },
        { rule: 'phys-zer-betraege-addiert', tex: T`F_3 = F_1 + F_2` },
      ],
      hint: T`In Ruhe heben sich alle Kräfte auf: $\vec F_1 + \vec F_2 + \vec F_3 = \vec 0$.`,
      detailed: T`Aus $\vec F_1 + \vec F_2 + \vec F_3 = \vec 0$ folgt $\vec F_3 = -\left(\vec F_1 + \vec F_2\right)$: gleich groß wie die Resultierende der beiden anderen, aber genau entgegengesetzt.`,
      cards: [C.komponenten],
      drawing,
    }),
  )
  const s1 = valueStep(c, {
    id: 'x',
    title: 'x-Komponente',
    question: T`Wie groß ist die $x$-Komponente von $F_3$?`,
    sym: sx,
    value: x3,
    kind: u,
    wrongs: [
      { rule: 'phys-zer-gleichgewicht-vorzeichen', value: -x3 },
      { rule: 'phys-zer-sin-cos', value: y3 },
      { rule: 'phys-zer-bogenmass', value: -sizes.reduce((acc, F, i) => acc + F * Math.cos(angles[i]), 0) },
    ],
    scale: big,
    hint: T`$${sx} = -\left(F_1 \cos\alpha_1 + F_2 \cos\alpha_2\right)$.`,
    detailed: T`$${sx} = -\left(${sumTerms(sizes, angles, u, 'cos')}\right) = ${fq(x3, u)}$.`,
    cards: [C.komponenten],
  })
  const s2 = valueStep(c, {
    id: 'y',
    title: 'y-Komponente',
    question: T`Wie groß ist die $y$-Komponente von $F_3$?`,
    sym: sy,
    value: y3,
    kind: u,
    wrongs: [
      { rule: 'phys-zer-gleichgewicht-vorzeichen', value: -y3 },
      { rule: 'phys-zer-sin-cos', value: x3 },
      { rule: 'phys-zer-bogenmass', value: -sizes.reduce((acc, F, i) => acc + F * Math.sin(angles[i]), 0) },
    ],
    scale: big,
    hint: T`$${sy} = -\left(F_1 \sin\alpha_1 + F_2 \sin\alpha_2\right)$.`,
    detailed: T`$${sy} = -\left(${sumTerms(sizes, angles, u, 'sin')}\right) = ${fq(y3, u)}$.`,
    cards: [C.komponenten],
  })
  steps.push(s1.step, s2.step)
  const flipShown = s1.kept.some((w) => w.rule === 'phys-zer-gleichgewicht-vorzeichen') || s2.kept.some((w) => w.rule === 'phys-zer-gleichgewicht-vorzeichen')
  if (ask === 'betrag') {
    steps.push(
      valueStep(c, {
        id: 'betrag',
        title: 'Betrag',
        question: T`Wie groß ist $F_3$?`,
        sym: 'F_3',
        value: F3,
        kind: u,
        wrongs: [
          { rule: 'phys-zer-betraege-addiert', value: sizes[0] + sizes[1] },
          { rule: 'phys-zer-wurzel-vergessen', value: x3 * x3 + y3 * y3 },
        ],
        positive: true,
        free: true,
        hint: 'Pythagoras aus den beiden Komponenten.',
        detailed: T`$F_3 = \sqrt{${sx}^2 + ${sy}^2} = \sqrt{(${numLatex(x3)})^2 + (${numLatex(y3)})^2}\,${unitTex(u)} = ${fq(F3, u)}$.`,
        cards: [C.komponenten],
      }).step,
    )
  } else {
    const raw = rawArctan([x3, y3])
    const turn = x3 < 0 ? T` Weil $${sx} < 0$ ist, zeigt $F_3$ nach links: Der Taschenrechner gibt $${angleTex(raw)}$, dazu kommen $180^\circ$.` : y3 < 0 ? T` Der Taschenrechner gibt $${angleTex(raw)}$; gegen den Uhrzeigersinn gemessen sind das $${angleTex(raw)} + 360^\circ$.` : ''
    steps.push(
      valueStep(c, {
        id: 'richtung',
        title: 'Richtung',
        question: T`In welche Richtung zeigt $F_3$? Gib den Winkel $\gamma_3$ ${RANGE_NOTE} an.`,
        sym: T`\gamma_3`,
        value: gamma,
        kind: 'angle',
        // Vorzeichen vergessen und Quadrant übersehen zeigen bei x3 < 0 in dieselbe Richtung (um 180° gedreht); es bleibt der erste,
        // beim gezielten Üben der geübte
        wrongs: [
          ...(focus === 'phys-zer-quadrant' && x3 < 0 ? [{ rule: 'phys-zer-quadrant', value: raw }] : []),
          ...(flipShown ? [{ rule: 'phys-zer-gleichgewicht-vorzeichen', value: mod360(gamma + 180) }] : []),
          ...(focus !== 'phys-zer-quadrant' && x3 < 0 ? [{ rule: 'phys-zer-quadrant', value: raw }] : []),
          { rule: 'phys-zer-winkel-bezug', value: atanDeg(x3 / y3) },
        ],
        scale: 100,
        free: true,
        also: [gamma - 360],
        hint: T`$\tan\gamma_3 = \frac{${sy}}{${sx}}$; den Quadranten zeigen die Vorzeichen der Komponenten.`,
        detailed: T`$\tan\gamma_3 = \frac{${numLatex(y3)}}{${numLatex(x3)}}$, mit dem Quadranten $\gamma_3 = ${angleTex(gamma)}$.${turn}`,
        cards: [C.komponenten],
      }).step,
    )
  }
  if (!usable(steps, focus, ADD_RULES[`gleichgewicht-${ask}`])) return null
  const question = ask === 'betrag' ? T`Wie groß muss die Kraft $F_3$ sein, die ${sc.third} aufbringt, damit ${sc.objects[oi][1]} in Ruhe bleibt?` : T`In welche Richtung $\gamma_3$ ${RANGE_NOTE} muss die Kraft $F_3$ zeigen, die ${sc.third} aufbringt, damit ${sc.objects[oi][1]} in Ruhe bleibt?`
  return {
    task: {
      ref,
      instruction: 'Kräfte im Gleichgewicht',
      note: `${sc.scene(sc.objects[oi][0], 'zwei')} ${ANGLE_NOTE} ${cap(sc.which)}: ${forcesText(sizes, angles, u)}. ${question}`,
      steps,
      cards: [C.komponenten],
      answerLabel: ask === 'betrag' ? 'F_3' : T`\gamma_3`,
      resultLatex: ask === 'betrag' ? T`F_3 = ${fq(F3, u)}` : T`\gamma_3 = ${angleTex(gamma)}`,
      resultDrawing: solved,
    },
    form: `zr-add:3:gleichgewicht:${ask}`,
    substance: `${sc.id}-${oi}`,
  }
}

// ---------------------------------------------------------------- Klausurniveau: Umlenkrolle

type Pulley = {
  readonly id: string
  // Masse der Last in kg oder (ohne Masse) Seilkraft in N
  readonly masses?: readonly number[]
  readonly forces?: readonly number[]
  readonly objects: readonly string[]
  readonly text: (o: string, given: string, delta: string) => string
}

const PULLEYS: readonly Pulley[] = [
  {
    id: 'fitness',
    masses: range(20, 50, 2.5),
    objects: ['Kabelzug', 'Latzug', 'Seilzugturm'],
    text: (o, g, d) => `Am ${o} im Fitnessstudio hängt ein Gewichtsstapel mit $${g}$ ruhig am Seil. Das Seil läuft über eine Umlenkrolle und ändert dort seine Richtung um den Ablenkwinkel $${d}$.`,
  },
  {
    id: 'geruest',
    masses: range(20, 60, 5),
    objects: ['Eimer mit Mörtel', 'Sack Zement', 'Kübel mit Ziegeln'],
    text: (o, g, d) => `Ein ${o} ($${g}$) hängt ruhig an einem Seil, das über eine Umlenkrolle am Gerüst läuft. Dort ändert das Seil seine Richtung um den Ablenkwinkel $${d}$.`,
  },
  {
    id: 'brunnen',
    masses: range(8, 16, 1),
    objects: ['Eimer', 'Wassereimer', 'Holzeimer'],
    text: (o, g, d) => `Ein voller ${o} ($${g}$) hängt ruhig im Brunnenschacht. Sein Seil läuft über eine Umlenkrolle und ändert dort seine Richtung um den Ablenkwinkel $${d}$.`,
  },
  {
    id: 'segel',
    forces: range(200, 900, 50),
    objects: ['Segelboot', 'Jollenkreuzer', 'Katamaran'],
    text: (o, g, d) => `Auf einem ${o} läuft die Schot über einen Umlenkblock und ändert dort ihre Richtung um den Ablenkwinkel $${d}$; sie zieht mit $${g}$.`,
  },
  {
    id: 'kran',
    masses: range(300, 1500, 100),
    objects: ['Betonkübel', 'Stahlträger', 'Gitterkorb'],
    text: (o, g, d) => `Ein Kran hält einen ${o} ($${g}$) ruhig in der Luft. Das Hubseil läuft über eine Umlenkrolle am Ausleger und ändert dort seine Richtung um den Ablenkwinkel $${d}$.`,
  },
]

// Ablenkwinkel: Mit hängender Last (Masse gegeben) hängt das Seilstück zur Last senkrecht; unter 90° käme das andere Seilstück von oben.
// Kleine Winkel nur, wo kein Gewicht am Seil hängt (Schot am Umlenkblock)
const DELTAS_HANGING = [100, 110, 120, 130, 135, 140, 150, 160]
const DELTAS = [30, 40, 50, 60, 70, 110, 120, 130, 140, 150]

function pulleyTask(c: Ctx, ref: TaskRef, sc: Pulley): PhysCalc | null {
  const { rng, focus } = c
  const oi = rng.int(0, sc.objects.length - 1)
  const delta = rng.pick(sc.masses ? DELTAS_HANGING : DELTAS)
  const phi = 180 - delta
  const m = sc.masses ? rng.pick(sc.masses) : null
  const FSn = m !== null ? m * G : rng.pick(sc.forces!)
  const u = unitFor(FSn)
  const FS = inUnit(FSn, u)
  const FA = 2 * FS * cosd(phi / 2)
  const steps: GuidedStep[] = []
  const deltaTex = T`\delta = ${degTex(delta)}`
  const hanging = sc.masses !== undefined
  const drawing = pulleyDrawing({ delta, hanging, deltaLabel: deltaTex, texs: { s: F_S, A: F_A }, caption: T`Umlenkrolle: Das Seil ändert seine Richtung um $\delta$. Beide Seilstücke ziehen mit $${F_S}$ an der Rolle, jedes in seine Richtung.` })
  const solvedCaption = T`Die beiden Seilkräfte schließen $\varphi = 180^\circ - \delta$ ein. „Abspielen“ hängt sie hintereinander; ihre Resultierende $${F_A}$ belastet die Achse der Rolle.`
  const solved = pulleyDrawing({ delta, hanging, deltaLabel: deltaTex, texs: { s: F_S, A: F_A }, solved: { phiLabel: T`\varphi = ${degTex(phi)}` }, caption: solvedCaption })
  let massSlips: Wrong[] = []
  if (m !== null) {
    const ws = valueStep(c, {
      id: 'seilkraft',
      title: 'Seilkraft',
      question: T`Die Last hängt ruhig am Seil. Wie groß ist die Seilkraft $${F_S}$?`,
      sym: F_S,
      value: FS,
      kind: u,
      wrongs: [
        { rule: 'phys-grav-masse-gewicht', value: inUnit(m, u) },
        { rule: 'phys-kb-mal-geteilt', value: inUnit(m / G, u) },
      ],
      positive: true,
      hint: T`In Ruhe hält das Seil die Gewichtskraft der Last; eine feste Rolle lenkt das Seil nur um.`,
      detailed: T`Die Last hängt in Ruhe, also trägt das Seil ihre Gewichtskraft: $${F_S} = m\,g = ${given(m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(FS, u)}$. An der festen Rolle ist die Seilkraft auf beiden Seiten gleich.`,
      cards: [C.seile],
      drawing,
    })
    steps.push(ws.step)
    massSlips = ws.kept
  }
  steps.push(
    textStep(c, {
      id: 'winkel',
      title: 'Winkel der Seilkräfte',
      question: T`Beide Seilstücke ziehen an der Rolle, jedes von ihr weg. Welchen Winkel $\varphi$ schließen die beiden Seilkräfte ein?`,
      right: T`\varphi = 180^\circ - \delta = ${degTex(phi)}`,
      wrong: [
        { rule: 'phys-zer-umlenk-winkel', tex: T`\varphi = \delta = ${degTex(delta)}` },
        { rule: 'phys-zer-rechter-winkel', tex: T`\varphi = 90^\circ` },
      ],
      hint: T`Liefe das Seil gerade weiter ($\delta = 0^\circ$), zögen beide Stücke genau entgegengesetzt. Wie groß wäre dann $\varphi$?`,
      detailed: T`Das ankommende Seil zieht die Rolle zurück, entgegen seiner Laufrichtung; das abgehende zieht in seine neue Richtung. Ohne Umlenkung wären das genau entgegengesetzte Richtungen, $\varphi = 180^\circ$. Jedes Grad Umlenkung verkleinert den Winkel: $\varphi = 180^\circ - \delta = ${degTex(phi)}$.`,
      cards: [C.seile, C.winkel],
      ...(m === null ? { drawing } : {}),
    }),
  )
  const wrongsA: Wrong[] = [
    { rule: 'phys-zer-umlenk-winkel', value: 2 * FS * cosd(delta / 2) },
    { rule: 'phys-zer-rechter-winkel', value: Math.SQRT2 * FS },
    { rule: 'phys-zer-betraege-addiert', value: 2 * FS },
    { rule: 'phys-zer-umlenk-eine-kraft', value: FS },
    ...massSlips.map((w) => ({ rule: w.rule, value: 2 * w.value * cosd(phi / 2) })),
  ]
  steps.push(
    valueStep(c, {
      id: 'achse',
      title: 'Kraft auf die Achse',
      question: T`Wie groß ist die Kraft $${F_A}$, die das Seil auf die Achse der Rolle ausübt?`,
      sym: F_A,
      value: FA,
      kind: u,
      wrongs: wrongsA,
      positive: true,
      free: true,
      hint: T`Zwei gleich große Kräfte $${F_S}$ unter dem Winkel $\varphi$: Kräfteparallelogramm, $${F_A} = \sqrt{${F_S}^2 + ${F_S}^2 + 2\,${F_S}^2 \cos\varphi}$.`,
      detailed: T`$${F_A} = \sqrt{2\,${F_S}^2\,(1 + \cos\varphi)} = 2\,${F_S} \cos\frac{\varphi}{2} = 2 \cdot ${fq(FS, u)} \cdot \cos ${plainLatex(phi / 2)}^\circ = ${fq(FA, u)}$.`,
      cards: [C.seile, C.winkel],
    }).step,
  )
  if (!usable(steps, focus, ADD_RULES.umlenkrolle)) return null
  const givenTex = m !== null ? T`m = ${given(m, 'kg')}` : T`${F_S} = ${given(FS, u)}`
  return {
    task: {
      ref,
      instruction: 'Kraft auf eine Umlenkrolle',
      note: `${sc.text(sc.objects[oi], givenTex, deltaTex)}${m !== null ? ` Rechne mit $${G_LATEX}$.` : ''} Wie groß ist die Kraft $${F_A}$ auf die Achse der Rolle?`,
      steps,
      cards: [C.seile, C.winkel],
      answerLabel: F_A,
      resultLatex: T`${F_A} = ${fq(FA, u)}`,
      resultDrawing: solved,
    },
    form: `zr-add:3:umlenkrolle:${m !== null ? 'masse' : 'kraft'}`,
    substance: `${sc.id}-${oi}`,
  }
}

function addierenTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const lv = (level >= 3 ? 3 : level) as 1 | 2 | 3
  const c: Ctx = { rng, focus }
  const own = focus !== undefined && ADDIEREN_LEVEL_RULES[lv].includes(focus)
  const variants = ADD_VARIANTS[lv].filter((v) => !own || ADD_RULES[v].includes(focus!))
  const variant = variants.find((v) => v === sub || v.startsWith(`${sub}-`)) ?? rng.pick(variants)
  // Quadrant nur, wo die Resultierende über 90° zeigen kann
  const obtuse = OBLIQUE.filter((s) => !s.equal && s.phis.some((p) => p > 90))
  switch (variant) {
    case 'senkrecht-betrag':
      return attempt(() => perpTask(c, ref, rng.pick(PERP), 'betrag'))
    case 'senkrecht-winkel':
      return attempt(() => perpTask(c, ref, rng.pick(PERP.filter((s) => !s.equal)), 'winkel'))
    case 'schraeg-betrag':
      return attempt(() => obliqueTask(c, ref, rng.pick(OBLIQUE), 'betrag'))
    case 'schraeg-richtung':
      return attempt(() => obliqueTask(c, ref, rng.pick(focus === 'phys-zer-quadrant' ? obtuse : OBLIQUE.filter((s) => !s.equal)), 'richtung'), 300)
    case 'drei-betrag':
      return attempt(() => threeTask(c, ref, rng.pick(PLANE), 'betrag'))
    case 'drei-richtung':
      return attempt(() => threeTask(c, ref, rng.pick(PLANE), 'richtung'))
    case 'gleichgewicht-betrag':
      return attempt(() => balanceTask(c, ref, rng.pick(PLANE), 'betrag'))
    case 'gleichgewicht-richtung':
      return attempt(() => balanceTask(c, ref, rng.pick(PLANE), 'richtung'))
    case 'umlenkrolle': {
      const massFocus = focus !== undefined && MASS_RULES.includes(focus as (typeof MASS_RULES)[number])
      return attempt(() => pulleyTask(c, ref, rng.pick(massFocus ? PULLEYS.filter((p) => p.masses) : PULLEYS)))
    }
  }
}

// ================================================================ Rechenart „kraefte-zerlegen“

// ---------------------------------------------------------------- Grundlagen und Vertiefung: eine Kraft zerlegen

type Slant = {
  readonly id: string
  readonly unit: U
  readonly values: readonly number[]
  readonly angles: readonly number[]
  // die Kraft zeigt schräg nach oben (1) oder nach unten (−1)
  readonly dir: 1 | -1
  readonly objects: readonly string[]
  // Satz mit Kraft und Winkel
  readonly text: (o: string, F: string, angle: string) => string
  // wozu die Komponenten gut sind: „der den Schlitten vorwärts zieht“
  readonly x: string
  readonly y: string
}

// Winkel nicht nahe 45°, sonst gäben sin und cos fast dasselbe
const NOT_45 = (list: readonly number[]) => list.filter((a) => Math.abs(a - 45) >= 8)

const SLANTS: readonly Slant[] = [
  {
    id: 'schlitten',
    unit: 'N',
    values: range(40, 120, 5),
    angles: NOT_45(range(20, 40, 5)),
    dir: 1,
    objects: ['Ein Kind', 'Eine Mutter', 'Ein Großvater'],
    text: (o, F, a) => `${o} zieht einen Schlitten an einem Seil mit $${F}$. Das Seil zeigt unter $${a}$ gegen die Waagerechte schräg nach oben.`,
    x: 'der den Schlitten vorwärts zieht',
    y: 'der den Schlitten etwas anhebt',
  },
  {
    id: 'koffer',
    unit: 'N',
    values: range(20, 60, 2),
    angles: NOT_45(range(35, 65, 5)),
    dir: 1,
    objects: ['Eine Reisende', 'Ein Pilot', 'Ein Student'],
    text: (o, F, a) => `${o} zieht einen Rollkoffer am Griff mit $${F}$; der Griff ist um $${a}$ gegen die Waagerechte geneigt.`,
    x: 'der den Koffer vorwärts zieht',
    y: 'der den Koffer anhebt',
  },
  {
    id: 'maeher',
    unit: 'N',
    values: range(60, 150, 5),
    angles: NOT_45(range(25, 55, 5)),
    dir: -1,
    objects: ['Ein Gärtner', 'Eine Hausmeisterin', 'Ein Nachbar'],
    text: (o, F, a) => `${o} schiebt einen Rasenmäher mit $${F}$ am Holm; die Kraft zeigt unter $${a}$ gegen die Waagerechte schräg nach unten.`,
    x: 'der den Mäher vorwärts schiebt',
    y: 'der den Mäher auf den Boden drückt',
  },
  {
    id: 'kinderwagen',
    unit: 'N',
    values: range(30, 90, 5),
    angles: NOT_45(range(20, 40, 5)),
    dir: -1,
    objects: ['Ein Vater', 'Eine Mutter', 'Eine Großmutter'],
    text: (o, F, a) => `${o} schiebt einen Kinderwagen mit $${F}$ am Griff; die Kraft zeigt unter $${a}$ gegen die Waagerechte schräg nach unten.`,
    x: 'der den Kinderwagen vorwärts schiebt',
    y: 'der den Kinderwagen auf den Boden drückt',
  },
  {
    id: 'bollerwagen',
    unit: 'N',
    values: range(30, 90, 5),
    angles: NOT_45(range(20, 40, 5)),
    dir: 1,
    objects: ['Ein Kind', 'Ein Junge', 'Eine Lehrerin'],
    text: (o, F, a) => `${o} zieht einen Bollerwagen an der Deichsel mit $${F}$; die Deichsel ist um $${a}$ gegen die Waagerechte nach oben geneigt.`,
    x: 'der den Wagen vorwärts zieht',
    y: 'der die Deichsel nach oben zieht',
  },
  {
    id: 'treidel',
    unit: 'kN',
    values: range(0.8, 3, 0.1),
    angles: range(15, 35, 5),
    dir: 1,
    objects: ['Ein Pferd', 'Eine Lok am Ufer', 'Ein Traktor am Ufer'],
    text: (o, F, a) => `${o} treidelt einen Lastkahn: Das Seil zum Kahn zieht mit $${F}$ und schließt mit der Kanalrichtung den Winkel $${a}$ ein.`,
    x: 'längs des Kanals, der den Kahn vorwärts zieht',
    y: 'quer zum Kanal, der den Kahn zum Ufer zieht',
  },
  {
    id: 'drachen',
    unit: 'N',
    values: range(10, 40, 2),
    angles: NOT_45(range(40, 70, 5)),
    dir: 1,
    objects: ['Ein Kind', 'Ein Vater', 'Eine Schülerin'],
    text: (o, F, a) => `${o} hält einen Drachen an der Schnur. Die Schnur zieht mit $${F}$ unter $${a}$ gegen die Waagerechte schräg nach oben an der Hand.`,
    x: 'der die Hand nach vorn zieht',
    y: 'der die Hand nach oben zieht',
  },
  {
    id: 'wasserski',
    unit: 'N',
    values: range(300, 600, 20),
    angles: range(10, 20, 2),
    dir: 1,
    objects: ['Eine Wasserskifahrerin', 'Ein Wasserskifahrer', 'Eine Wakeboarderin'],
    text: (o, F, a) => `${o} hängt an der Leine eines Motorboots. Die Leine zieht mit $${F}$ unter $${a}$ gegen die Waagerechte schräg nach oben.`,
    x: 'der nach vorn zieht',
    y: 'der nach oben zieht',
  },
  {
    id: 'besen',
    unit: 'N',
    values: range(15, 40, 1),
    angles: NOT_45(range(30, 60, 5)),
    dir: -1,
    objects: ['Ein Hausmeister', 'Eine Schülerin', 'Ein Koch'],
    text: (o, F, a) => `${o} schiebt einen Besen mit $${F}$ am Stiel; die Kraft zeigt unter $${a}$ gegen die Waagerechte schräg nach unten.`,
    x: 'der den Besen vorwärts schiebt',
    y: 'der den Besen auf den Boden drückt',
  },
]

// Winkel gegen die Senkrechte (Vertiefung)
const UPRIGHTS: readonly Slant[] = [
  {
    id: 'kran',
    unit: 'kN',
    values: range(4, 20, 1),
    angles: range(5, 20, 1),
    dir: 1,
    objects: ['eine Palette Ziegel', 'einen Betonkübel', 'eine Stahlplatte'],
    text: (o, F, a) => `Ein Kran zieht ${o} an; das Hubseil ist um $${a}$ gegen die Senkrechte geneigt und zieht mit $${F}$.`,
    x: 'der die Last zur Seite zieht',
    y: 'der die Last nach oben zieht',
  },
  {
    id: 'abspannseil',
    unit: 'kN',
    values: range(2, 9, 0.5),
    angles: range(20, 37, 1),
    dir: -1,
    objects: ['Funkmast', 'Windmessmast', 'Zeltmast'],
    text: (o, F, a) => `Ein Abspannseil hält einen ${o}. Es ist um $${a}$ gegen die Senkrechte geneigt und zieht mit $${F}$ schräg nach unten am Mast.`,
    x: 'der den Mast seitlich hält',
    y: 'der den Mast nach unten zieht',
  },
  {
    id: 'schaukel',
    unit: 'N',
    values: range(250, 500, 10),
    angles: range(15, 35, 1),
    dir: 1,
    objects: ['Ein Kind', 'Ein Junge', 'Ein Mädchen'],
    text: (o, F, a) => `${o} sitzt auf einer Schaukel und wird zur Seite gezogen und festgehalten. Die Ketten sind um $${a}$ gegen die Senkrechte geneigt und ziehen zusammen mit $${F}$.`,
    x: 'der zurück zur Mitte zieht',
    y: 'der das Gewicht trägt',
  },
  {
    id: 'stuetze',
    unit: 'kN',
    values: range(1, 5, 0.2),
    angles: range(15, 37, 1),
    dir: 1,
    objects: ['eine Mauer', 'eine Hauswand', 'eine Schalwand'],
    text: (o, F, a) => `Eine schräge Stütze drückt mit $${F}$ gegen ${o}; sie ist um $${a}$ gegen die Senkrechte geneigt.`,
    x: 'der die Wand seitlich stützt',
    y: 'der nach oben drückt',
  },
  {
    id: 'sicherung',
    unit: 'N',
    values: range(600, 900, 20),
    angles: range(8, 30, 1),
    dir: 1,
    objects: ['Ein Kletterer', 'Eine Kletterin', 'Ein Bergsteiger'],
    text: (o, F, a) => `${o} hängt im Sicherungsseil; das Seil ist um $${a}$ gegen die Senkrechte geneigt und zieht mit $${F}$.`,
    x: 'der zur Seite zieht',
    y: 'der das Gewicht trägt',
  },
]

type ZerVariant = 'komponente' | 'senkrecht' | 'zwei-gleich' | 'zwei-seile' | 'durchhang'
const ZER_VARIANTS: Readonly<Record<1 | 2 | 3, readonly ZerVariant[]>> = { 1: ['komponente'], 2: ['senkrecht', 'zwei-gleich'], 3: ['zwei-seile', 'durchhang'] }
const ZER_RULES: Readonly<Record<ZerVariant, readonly string[]>> = {
  komponente: ['phys-zer-sin-cos', 'phys-zer-ganze-kraft', 'phys-zer-bogenmass'],
  senkrecht: ['phys-zer-winkel-achse', 'phys-zer-ganze-kraft', 'phys-zer-bogenmass'],
  'zwei-gleich': ['phys-grav-masse-gewicht', 'phys-kb-mal-geteilt', 'phys-kb-masse-nicht-kg', 'phys-zer-sin-cos', 'phys-zer-winkel-achse', 'phys-zer-faktor-zwei', 'phys-zer-last-halbiert', 'phys-zer-bogenmass'],
  'zwei-seile': ['phys-grav-masse-gewicht', 'phys-kb-mal-geteilt', 'phys-kb-masse-nicht-kg', 'phys-zer-sin-cos', 'phys-zer-last-halbiert', 'phys-zer-komponente-vorzeichen', 'phys-zer-betraege-addiert', 'phys-zer-seile-vertauscht', 'phys-zer-bogenmass'],
  durchhang: ['phys-grav-masse-gewicht', 'phys-kb-mal-geteilt', 'phys-zer-durchhang-halb', 'phys-zer-winkel-bezug', 'phys-zer-bogenmass', 'phys-zer-sin-cos', 'phys-zer-faktor-zwei', 'phys-zer-last-halbiert'],
}
export const ZERLEGEN_LEVEL_RULES = levelRules(ZER_VARIANTS, ZER_RULES)

function slantTask(c: Ctx, ref: TaskRef, sc: Slant, ref0: 'x' | 'y', ask: 'x' | 'y'): PhysCalc | null {
  const { rng, focus } = c
  const F = rng.pick(sc.values)
  const angle = rng.pick(sc.angles)
  const oi = rng.int(0, sc.objects.length - 1)
  const u = sc.unit
  const mirrored = rng.next() < 0.5
  // Winkel gegen die Waagerechte (ref0 x) bzw. gegen die Senkrechte (ref0 y)
  const alpha = ref0 === 'x' ? angle : 90 - angle
  const Fx = F * cosd(alpha)
  const Fy = F * sind(alpha)
  const sym = ask === 'x' ? 'F_x' : 'F_y'
  const value = ask === 'x' ? Fx : Fy
  const name = ref0 === 'x' ? T`\alpha` : T`\beta`
  const angleLabel = T`${name} = ${degTex(angle)}`
  const deg = sc.dir === 1 ? alpha : -alpha
  const force = { v: forceVec(F, mirrored ? 180 - deg : deg), tex: 'F' }
  const caption = ref0 === 'x' ? T`Die Kraft $F$ und die Bezugsrichtung (gestrichelt); $\alpha$ liegt zwischen beiden.` : T`Die Kraft $F$ und die Senkrechte (gestrichelt); $\beta$ liegt zwischen beiden.`
  const drawing = componentDrawing({ force, ref: ref0, angleLabel, names: { x: 'F_x', y: 'F_y' }, solved: false, caption })
  const solvedCaption = T`„Abspielen“ zerlegt $F$ in $F_x$ (längs der Bezugsrichtung) und $F_y$ (senkrecht dazu). Die beiden Komponenten ersetzen $F$; sie sind keine zusätzlichen Kräfte.`
  const solved = componentDrawing({ force, ref: ref0, angleLabel, names: { x: 'F_x', y: 'F_y' }, solved: true, caption: solvedCaption })
  // Funktion an der Bezugsrichtung: cos, senkrecht dazu: sin; bei Winkel gegen die Senkrechte umgekehrt
  const fnRight = (ask === 'x') === (ref0 === 'x') ? 'cos' : 'sin'
  const fnWrong = fnRight === 'cos' ? 'sin' : 'cos'
  const swapRule = ref0 === 'x' ? 'phys-zer-sin-cos' : 'phys-zer-winkel-achse'
  const ev = (fn: string, a: number) => (fn === 'cos' ? cosd(a) : sind(a))
  const rad = (fn: string, a: number) => (fn === 'cos' ? Math.cos(a) : Math.sin(a))
  const q: Q = { F, a: angle }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel wählen',
    question: T`Welche Formel liefert $${sym}$?`,
    right: { tex: T`${sym} = F ${tex(fnRight)}${name}`, f: (x) => x.F * ev(fnRight, x.a) },
    alts: [
      { rule: swapRule, tex: T`${sym} = F ${tex(fnWrong)}${name}`, f: (x) => x.F * ev(fnWrong, x.a) },
      { rule: 'phys-zer-ganze-kraft', tex: T`${sym} = F`, f: (x) => x.F },
    ],
    q,
    hint: ref0 === 'x' ? T`Die Komponente am Winkel (längs der Bezugsrichtung) bekommt den Kosinus, die gegenüber den Sinus.` : T`Der Winkel $\beta$ liegt an der Senkrechten: Die senkrechte Komponente liegt an ihm an, die waagerechte gegenüber.`,
    detailed:
      ref0 === 'x'
        ? T`$F$ ist die Hypotenuse eines rechtwinkligen Dreiecks. Die Komponente längs der Bezugsrichtung liegt am Winkel $\alpha$ an: $F_x = F\cos\alpha$; die senkrecht dazu liegt ihm gegenüber: $F_y = F\sin\alpha$.`
        : T`Der Winkel $\beta$ liegt an der Senkrechten. Darum gehört der Kosinus zur senkrechten Komponente, $F_y = F\cos\beta$, und der Sinus zur waagerechten, $F_x = F\sin\beta$.`,
    cards: [C.zerlegen],
    drawing,
  })
  const s2 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${sym}$?`,
    sym,
    value,
    kind: u,
    wrongs: [...fs.shown, { rule: 'phys-zer-bogenmass', value: F * rad(fnRight, angle) }],
    positive: true,
    free: true,
    hint: 'Der Taschenrechner muss auf Grad (DEG) stehen.',
    detailed: T`$${sym} = ${given(F, u)} \cdot ${tex(fnRight)} ${degTex(angle)} = ${fq(value, u)}$.`,
    cards: [C.zerlegen],
  })
  const steps = [fs.step, s2.step]
  const variant = ref0 === 'x' ? 'komponente' : 'senkrecht'
  if (!usable(steps, focus, ZER_RULES[variant])) return null
  const purpose = ask === 'x' ? sc.x : sc.y
  return {
    task: {
      ref,
      instruction: 'Eine Kraft zerlegen',
      note: `${sc.text(sc.objects[oi], T`F = ${given(F, u)}`, angleLabel)} Wie groß ist der Anteil $${sym}$ der Kraft, ${purpose}?`,
      steps,
      cards: [C.zerlegen],
      answerLabel: sym,
      resultLatex: T`${sym} = ${fq(value, u)}`,
      resultDrawing: solved,
    },
    form: `zr-zer:${ref0 === 'x' ? 1 : 2}:${variant}:${ask}`,
    substance: `${sc.id}-${oi}`,
  }
}

// ---------------------------------------------------------------- Last an zwei Seilen

type Hanging = {
  readonly id: string
  // Masse (kg oder t) oder gegebene Gewichtskraft (N oder kN)
  readonly mass?: { readonly unit: 'kg' | 't'; readonly values: readonly number[] }
  readonly weight?: { readonly unit: U; readonly values: readonly number[] }
  readonly angles: readonly number[]
  // gleich geneigte Seile: Winkel gegen die Waagerechte (x) oder die Senkrechte (y)
  readonly ref: 'x' | 'y'
  readonly objects: readonly string[]
  readonly text: (o: string, load: string, a: string, b: string) => string
}

const SYMMETRIC: readonly Hanging[] = [
  {
    id: 'ampel',
    mass: { unit: 'kg', values: range(25, 60, 5) },
    angles: range(8, 20, 1),
    ref: 'x',
    objects: ['Eine Ampel', 'Eine Verkehrsampel', 'Eine Fußgängerampel'],
    text: (o, l, a) => `${o} mit $${l}$ hängt in der Mitte über der Straße an zwei gleich langen Seilen; jedes Seil ist um $${a}$ gegen die Waagerechte geneigt.`,
  },
  {
    id: 'lampe',
    mass: { unit: 'kg', values: range(3, 15, 1) },
    angles: NOT_45(range(30, 65, 5)),
    ref: 'x',
    objects: ['Eine Lampe', 'Eine Leuchte', 'Eine Laterne'],
    text: (o, l, a) => `${o} mit $${l}$ hängt an zwei gleich langen Seilen, die jeweils unter $${a}$ gegen die Waagerechte zu zwei Haken an der Decke führen.`,
  },
  {
    id: 'bild',
    mass: { unit: 'kg', values: range(2, 10, 0.5) },
    angles: range(15, 35, 5),
    ref: 'x',
    objects: ['Ein Bild', 'Ein Spiegel', 'Eine Wanduhr'],
    text: (o, l, a) => `${o} mit $${l}$ hängt an einem Draht über einem Nagel; beide Drahthälften sind um $${a}$ gegen die Waagerechte geneigt.`,
  },
  {
    id: 'haengematte',
    weight: { unit: 'N', values: range(500, 1000, 50) },
    angles: range(20, 35, 5),
    ref: 'x',
    objects: ['eine Person', 'ein Wanderer', 'eine Studentin'],
    text: (o, l, a) => `In einer Hängematte liegt ${o}; mit der Matte wirkt die Gewichtskraft $${l}$. Die Seile an beiden Enden sind gleich steil, je $${a}$ gegen die Waagerechte.`,
  },
  {
    id: 'kranlast',
    mass: { unit: 't', values: range(0.8, 3, 0.2) },
    angles: range(20, 37, 1),
    ref: 'y',
    objects: ['einen Betonträger', 'ein Rohrbündel', 'eine Maschine'],
    text: (o, l, a) => `Ein Kran hebt ${o} mit $${l}$ ruhig an zwei Seilsträngen an; jeder Strang ist um $${a}$ gegen die Senkrechte geneigt.`,
  },
  {
    id: 'schild',
    weight: { unit: 'N', values: range(80, 300, 10) },
    angles: range(15, 37, 1),
    ref: 'y',
    objects: ['Wirtshausschild', 'Ladenschild', 'Hinweisschild'],
    text: (o, l, a) => `Ein ${o} hängt an zwei gleich langen Ketten, die jeweils um $${a}$ gegen die Senkrechte geneigt sind; seine Gewichtskraft beträgt $${l}$.`,
  },
]

const ASYMMETRIC: readonly Hanging[] = [
  {
    id: 'ampel',
    mass: { unit: 'kg', values: range(25, 60, 5) },
    angles: range(8, 30, 1),
    ref: 'x',
    objects: ['Eine Ampel', 'Eine Verkehrsampel', 'Eine Signalleuchte'],
    text: (o, l, a, b) => `${o} mit $${l}$ hängt an zwei Seilen zwischen zwei Masten. Das linke Seil ist um $${a}$, das rechte um $${b}$ gegen die Waagerechte geneigt.`,
  },
  {
    id: 'seilbahn',
    weight: { unit: 'kN', values: range(2, 8, 0.5) },
    angles: range(10, 35, 1),
    ref: 'x',
    objects: ['einer Materialseilbahn', 'einer Lastenseilbahn', 'einer Baustellenseilbahn'],
    text: (o, l, a, b) => `Das Gehänge ${o} ist mit einer Klemme fest am Tragseil angebracht und hängt still; mit Ladung wirkt auf es $${l}$. Links steigt das Seil unter $${a}$, rechts unter $${b}$ gegen die Waagerechte an.`,
  },
  {
    id: 'lampe',
    mass: { unit: 'kg', values: range(3, 15, 1) },
    angles: range(25, 70, 5),
    ref: 'x',
    objects: ['Eine Lampe', 'Eine Leuchte', 'Eine Laterne'],
    text: (o, l, a, b) => `${o} mit $${l}$ hängt an zwei verschieden langen Seilen an zwei Haken. Das linke Seil ist um $${a}$, das rechte um $${b}$ gegen die Waagerechte geneigt.`,
  },
  {
    id: 'haengematte',
    weight: { unit: 'N', values: range(500, 1000, 50) },
    angles: range(15, 45, 5),
    ref: 'x',
    objects: ['einer Person', 'einem Wanderer', 'einer Studentin'],
    text: (o, l, a, b) => `Eine Hängematte hängt zwischen zwei Bäumen, an einem höher als am anderen; mit ${o} darin wirkt $${l}$. Das linke Seil ist um $${a}$, das rechte um $${b}$ gegen die Waagerechte geneigt.`,
  },
  {
    id: 'zweikrane',
    mass: { unit: 't', values: range(1, 4, 0.2) },
    angles: range(40, 75, 5),
    ref: 'x',
    objects: ['ein Rohr', 'einen Träger', 'eine Kiste'],
    text: (o, l, a, b) => `Zwei Krane halten gemeinsam ${o} mit $${l}$ an einem gemeinsamen Haken. Das linke Seil ist um $${a}$, das rechte um $${b}$ gegen die Waagerechte geneigt.`,
  },
]

// Last und Einheit der Kräfte: aus der Masse (mit Schritt „Gewichtskraft“) oder gegeben
function loadOf(rng: Rng, sc: Hanging): { mass: Mass | null; FG: number; u: U; text: string } {
  if (sc.mass) {
    const mv = rng.pick(sc.mass.values)
    const mass: Mass = { kg: sc.mass.unit === 't' ? mv * 1000 : mv, unit: sc.mass.unit }
    const u = unitFor(mass.kg * G)
    return { mass, FG: inUnit(mass.kg * G, u), u, text: T`m = ${massText(mass)}` }
  }
  const w = sc.weight!
  const FG = rng.pick(w.values)
  return { mass: null, FG, u: w.unit, text: T`${F_G} = ${given(FG, w.unit)}` }
}

function symmetricTask(c: Ctx, ref: TaskRef, sc: Hanging): PhysCalc | null {
  const { rng, focus } = c
  const load = loadOf(rng, sc)
  const { FG, u } = load
  const angle = rng.pick(sc.angles)
  const oi = rng.int(0, sc.objects.length - 1)
  const x = sc.ref === 'x'
  const name = x ? T`\alpha` : T`\beta`
  const fn = x ? 'sin' : 'cos'
  const ev = (a: number) => (x ? sind(a) : cosd(a))
  const evWrong = (a: number) => (x ? cosd(a) : sind(a))
  const FS = FG / (2 * ev(angle))
  const angleLabel = T`${name} = ${degTex(angle)}`
  const horizontal = x ? angle : 90 - angle
  const texs = { F1: F_S, F2: F_S, FG: F_G }
  const caption = T`Last an zwei gleich geneigten Seilen, gehalten am Knoten; nach unten zieht die Gewichtskraft. Die Seilkräfte wirken längs der Seile.`
  const drawing = ropesDrawing({ alpha: horizontal, beta: horizontal, labels: { alpha: name, beta: name }, ref: sc.ref, texs, forces: { F1: FS, F2: FS, FG }, weightOnly: true, solved: false, caption })
  const solvedCaption = T`Die Kräfte im Verhältnis ihrer Beträge. „Abspielen“ hängt $${F_G}$ und die beiden Seilkräfte hintereinander: Das Krafteck schließt sich, die Last ist im Gleichgewicht.`
  const solved = ropesDrawing({ alpha: horizontal, beta: horizontal, labels: { alpha: name, beta: name }, ref: sc.ref, texs, forces: { F1: FS, F2: FS, FG }, solved: true, caption: solvedCaption })
  const steps: GuidedStep[] = []
  let slips: Wrong[] = []
  if (load.mass) {
    const ws = weightStep(c, load.mass, u, [C.seile])
    steps.push({ ...ws.step, drawing })
    slips = ws.kept
  }
  const q: Q = { FG, a: angle }
  const fs = formulaStep(c, {
    id: 'ansatz',
    title: 'Gleichgewicht senkrecht',
    question: T`Was gilt senkrecht für die beiden Seilkräfte $${F_S}$ und die Last?`,
    right: { tex: T`2\,${F_S} ${tex(fn)}${name} = ${F_G}`, f: (v) => v.FG / (2 * ev(v.a)) },
    alts: [
      { rule: x ? 'phys-zer-sin-cos' : 'phys-zer-winkel-achse', tex: T`2\,${F_S} ${tex(x ? 'cos' : 'sin')}${name} = ${F_G}`, f: (v) => v.FG / (2 * evWrong(v.a)) },
      { rule: 'phys-zer-faktor-zwei', tex: T`${F_S} ${tex(fn)}${name} = ${F_G}`, f: (v) => v.FG / ev(v.a) },
      { rule: 'phys-zer-last-halbiert', tex: T`2\,${F_S} = ${F_G}`, f: (v) => v.FG / 2 },
    ],
    q,
    hint: x ? T`Jedes Seil trägt nur mit seiner senkrechten Komponente; der Winkel $\alpha$ liegt an der Waagerechten.` : T`Jedes Seil trägt nur mit seiner senkrechten Komponente; der Winkel $\beta$ liegt an der Senkrechten.`,
    detailed: T`Waagerecht heben sich die beiden Seilkräfte auf. Senkrecht tragen beide zusammen die Last, jede mit ihrer senkrechten Komponente $${F_S} ${tex(fn)}${name}$: $2\,${F_S} ${tex(fn)}${name} = ${F_G}$.`,
    cards: [C.seile],
    ...(load.mass ? {} : { drawing }),
  })
  steps.push(fs.step)
  const rad = x ? Math.sin(angle) : Math.cos(angle)
  steps.push(
    valueStep(c, {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: T`Setze ein: Wie groß ist die Seilkraft $${F_S}$ in jedem Seil?`,
      sym: F_S,
      value: FS,
      kind: u,
      wrongs: [...fs.shown, ...slips.map((w) => ({ rule: w.rule, value: w.value / (2 * ev(angle)) })), { rule: 'phys-zer-bogenmass', value: FG / (2 * rad) }],
      positive: true,
      free: true,
      hint: T`$${F_S} = \frac{${F_G}}{2\,${tex(fn)}${name}}$; der Taschenrechner muss auf Grad (DEG) stehen.`,
      detailed: T`$${F_S} = \frac{${F_G}}{2\,${tex(fn)}${name}} = \frac{${fq(FG, u)}}{2 \cdot ${tex(fn)} ${degTex(angle)}} = ${fq(FS, u)}$.`,
      cards: [C.seile],
    }).step,
  )
  if (!usable(steps, focus, ZER_RULES['zwei-gleich'])) return null
  return {
    task: {
      ref,
      instruction: 'Last an zwei Seilen',
      note: `${sc.text(sc.objects[oi], load.text, angleLabel, angleLabel)}${load.mass ? ` Rechne mit $${G_LATEX}$.` : ''} Wie groß ist die Seilkraft $${F_S}$ in jedem Seil?`,
      steps,
      cards: [C.seile],
      answerLabel: F_S,
      resultLatex: T`${F_S} = ${fq(FS, u)}`,
      resultDrawing: solved,
    },
    form: `zr-zer:2:zwei-gleich:${sc.ref}${load.mass ? ':m' : ''}`,
    substance: `${sc.id}-${oi}`,
  }
}

function asymmetricTask(c: Ctx, ref: TaskRef, sc: Hanging, k: 1 | 2): PhysCalc | null {
  const { rng, focus } = c
  const load = loadOf(rng, sc)
  const { FG, u } = load
  const alpha = rng.pick(sc.angles)
  const beta = rng.pick(sc.angles)
  if (Math.abs(alpha - beta) < 8) return null
  const oi = rng.int(0, sc.objects.length - 1)
  const s = sind(alpha + beta)
  const F1 = (FG * cosd(beta)) / s
  const F2 = (FG * cosd(alpha)) / s
  const Fk = k === 1 ? F1 : F2
  const a = T`\alpha = ${degTex(alpha)}`
  const b = T`\beta = ${degTex(beta)}`
  const texs = { F1: 'F_1', F2: 'F_2', FG: F_G }
  const caption = T`Last an zwei Seilen: links Seil 1 unter $\alpha$, rechts Seil 2 unter $\beta$ gegen die Waagerechte; nach unten zieht die Gewichtskraft.`
  const drawing = ropesDrawing({ alpha, beta, labels: { alpha: T`\alpha`, beta: T`\beta` }, texs, forces: { F1, F2, FG }, weightOnly: true, solved: false, caption })
  const solvedCaption = T`„Abspielen“ hängt $${F_G}$, $F_1$ und $F_2$ hintereinander: Das Krafteck schließt sich. Das steilere Seil trägt mehr.`
  const solved = ropesDrawing({ alpha, beta, labels: { alpha: T`\alpha`, beta: T`\beta` }, texs, forces: { F1, F2, FG }, solved: true, caption: solvedCaption })
  const steps: GuidedStep[] = []
  let slips: Wrong[] = []
  if (load.mass) {
    const ws = weightStep(c, load.mass, u, [C.seile])
    steps.push({ ...ws.step, drawing })
    slips = ws.kept
  }
  steps.push(
    textStep(c, {
      id: 'waagerecht',
      title: 'Gleichgewicht waagerecht',
      question: 'Was gilt waagerecht?',
      right: T`F_1 \cos\alpha = F_2 \cos\beta`,
      wrong: [
        { rule: 'phys-zer-sin-cos', tex: T`F_1 \sin\alpha = F_2 \sin\beta` },
        { rule: 'phys-zer-last-halbiert', tex: T`F_1 = F_2` },
        { rule: 'phys-zer-komponente-vorzeichen', tex: T`F_1 \cos\alpha + F_2 \cos\beta = 0` },
      ],
      hint: 'Die waagerechten Komponenten der beiden Seilkräfte zeigen in entgegengesetzte Richtungen; die Last bewegt sich nicht zur Seite.',
      detailed: T`Waagerecht zieht Seil 1 mit $F_1 \cos\alpha$ nach links, Seil 2 mit $F_2 \cos\beta$ nach rechts. In Ruhe sind beide gleich groß: $F_1 \cos\alpha = F_2 \cos\beta$.`,
      cards: [C.seile],
      ...(load.mass ? {} : { drawing }),
    }),
  )
  steps.push(
    textStep(c, {
      id: 'senkrecht',
      title: 'Gleichgewicht senkrecht',
      question: 'Was gilt senkrecht?',
      right: T`F_1 \sin\alpha + F_2 \sin\beta = ${F_G}`,
      wrong: [
        { rule: 'phys-zer-sin-cos', tex: T`F_1 \cos\alpha + F_2 \cos\beta = ${F_G}` },
        { rule: 'phys-zer-betraege-addiert', tex: T`F_1 + F_2 = ${F_G}` },
        { rule: 'phys-zer-komponente-vorzeichen', tex: T`F_1 \sin\alpha - F_2 \sin\beta = ${F_G}` },
      ],
      hint: 'Beide Seile ziehen nach oben, jedes mit seiner senkrechten Komponente.',
      detailed: T`Senkrecht tragen beide Seile die Last, jedes mit seiner senkrechten Komponente: $F_1 \sin\alpha + F_2 \sin\beta = ${F_G}$.`,
      cards: [C.seile],
    }),
  )
  const q: Q = { FG, a: alpha, b: beta }
  const own = k === 1 ? { right: T`\cos\beta`, swapped: T`\cos\alpha`, sinW: T`\sin\beta` } : { right: T`\cos\alpha`, swapped: T`\cos\beta`, sinW: T`\sin\alpha` }
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse die beiden Gleichungen nach $F_${k}$ auf. Was kommt heraus?`,
    right: { tex: T`F_${k} = \frac{${F_G} ${own.right}}{\sin(\alpha + \beta)}`, f: (v) => (v.FG * (k === 1 ? cosd(v.b) : cosd(v.a))) / sind(v.a + v.b) },
    alts: [
      { rule: 'phys-zer-seile-vertauscht', tex: T`F_${k} = \frac{${F_G} ${own.swapped}}{\sin(\alpha + \beta)}`, f: (v) => (v.FG * (k === 1 ? cosd(v.a) : cosd(v.b))) / sind(v.a + v.b) },
      { rule: 'phys-zer-sin-cos', tex: T`F_${k} = \frac{${F_G} ${own.sinW}}{\sin(\alpha + \beta)}`, f: (v) => (v.FG * (k === 1 ? sind(v.b) : sind(v.a))) / sind(v.a + v.b) },
    ],
    q,
    hint: k === 1 ? T`Aus der waagerechten Gleichung $F_2 = F_1 \frac{\cos\alpha}{\cos\beta}$ in die senkrechte einsetzen; $\sin\alpha\cos\beta + \cos\alpha\sin\beta = \sin(\alpha + \beta)$.` : T`Aus der waagerechten Gleichung $F_1 = F_2 \frac{\cos\beta}{\cos\alpha}$ in die senkrechte einsetzen; $\sin\alpha\cos\beta + \cos\alpha\sin\beta = \sin(\alpha + \beta)$.`,
    detailed:
      k === 1
        ? T`Mit $F_2 = F_1 \frac{\cos\alpha}{\cos\beta}$ wird die senkrechte Gleichung zu $F_1 \frac{\sin\alpha\cos\beta + \cos\alpha\sin\beta}{\cos\beta} = ${F_G}$, also $F_1 = \frac{${F_G} \cos\beta}{\sin(\alpha + \beta)}$. Im Zähler steht der Kosinus des **anderen** Winkels.`
        : T`Mit $F_1 = F_2 \frac{\cos\beta}{\cos\alpha}$ wird die senkrechte Gleichung zu $F_2 \frac{\sin\alpha\cos\beta + \cos\alpha\sin\beta}{\cos\alpha} = ${F_G}$, also $F_2 = \frac{${F_G} \cos\alpha}{\sin(\alpha + \beta)}$. Im Zähler steht der Kosinus des **anderen** Winkels.`,
    cards: [C.seile],
  })
  steps.push(fs.step)
  const radWrong = (FG * Math.cos(k === 1 ? beta : alpha)) / Math.sin(alpha + beta)
  steps.push(
    valueStep(c, {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: T`Setze ein: Wie groß ist $F_${k}$?`,
      sym: `F_${k}`,
      value: Fk,
      kind: u,
      wrongs: [...fs.shown, ...slips.map((w) => ({ rule: w.rule, value: (w.value * Fk) / FG })), { rule: 'phys-zer-bogenmass', value: radWrong }],
      positive: true,
      free: true,
      hint: T`$\alpha + \beta = ${degTex(alpha + beta)}$; der Taschenrechner muss auf Grad (DEG) stehen.`,
      detailed: T`$F_${k} = \frac{${fq(FG, u)} \cdot \cos ${degTex(k === 1 ? beta : alpha)}}{\sin ${degTex(alpha + beta)}} = ${fq(Fk, u)}$.`,
      cards: [C.seile],
    }).step,
  )
  if (!usable(steps, focus, ZER_RULES['zwei-seile'])) return null
  const side = k === 1 ? 'linken' : 'rechten'
  return {
    task: {
      ref,
      instruction: 'Last an zwei Seilen',
      note: `${sc.text(sc.objects[oi], load.text, a, b)}${load.mass ? ` Rechne mit $${G_LATEX}$.` : ''} Wie groß ist die Seilkraft $F_${k}$ im ${side} Seil?`,
      steps,
      cards: [C.seile],
      answerLabel: `F_${k}`,
      resultLatex: T`F_${k} = ${fq(Fk, u)}`,
      resultDrawing: solved,
    },
    form: `zr-zer:3:zwei-seile:${k}${load.mass ? ':m' : ''}`,
    substance: `${sc.id}-${oi}`,
  }
}

// ---------------------------------------------------------------- Seil mit Durchhang

type Sag = {
  readonly id: string
  readonly masses: readonly number[]
  readonly spans: readonly number[]
  readonly sags: readonly number[]
  readonly objects: readonly string[]
  readonly text: (o: string, m: string, l: string, f: string) => string
}

const SAGS: readonly Sag[] = [
  {
    id: 'hochseil',
    masses: range(50, 75, 1),
    spans: range(20, 50, 5),
    sags: range(0.6, 2.5, 0.1),
    objects: ['Eine Seiltänzerin', 'Ein Seiltänzer', 'Eine Artistin'],
    text: (o, m, l, f) => `${o} ($${m}$) steht in der Mitte eines Hochseils. Die Befestigungen sind gleich hoch und $${l}$ voneinander entfernt; in der Mitte hängt das Seil um $${f}$ durch.`,
  },
  {
    id: 'slackline',
    masses: range(50, 85, 1),
    spans: range(8, 15, 1),
    sags: range(0.3, 0.9, 0.05),
    objects: ['Eine Sportlerin', 'Ein Kletterer', 'Ein Schüler'],
    text: (o, m, l, f) => `${o} ($${m}$) steht in der Mitte einer Slackline zwischen zwei Bäumen, die $${l}$ voneinander entfernt sind; dort hängt die Leine um $${f}$ durch.`,
  },
  {
    id: 'waesche',
    masses: range(0.8, 3, 0.1),
    spans: range(3, 6, 0.5),
    sags: range(0.08, 0.25, 0.01),
    objects: ['Ein nasses Handtuch', 'Eine nasse Decke', 'Ein nasser Pullover'],
    text: (o, m, l, f) => `${o} ($${m}$) hängt in der Mitte einer Wäscheleine. Die Pfosten sind $${l}$ voneinander entfernt, die Leine hängt in der Mitte um $${f}$ durch.`,
  },
  {
    id: 'querseil',
    masses: range(8, 40, 1),
    spans: range(14, 30, 2),
    sags: range(0.3, 1, 0.05),
    objects: ['Eine Straßenlaterne', 'Eine Ampel', 'Ein Verkehrsschild'],
    text: (o, m, l, f) => `${o} ($${m}$) hängt an einem Querseil in der Mitte über der Straße. Die Masten sind $${l}$ voneinander entfernt, das Seil hängt in der Mitte um $${f}$ durch.`,
  },
]

function sagTask(c: Ctx, ref: TaskRef, sc: Sag): PhysCalc | null {
  const { rng, focus } = c
  const m = rng.pick(sc.masses)
  const l = rng.pick(sc.spans)
  const f = rng.pick(sc.sags)
  const alpha = atanDeg(f / (l / 2))
  if (alpha < 1.5 || alpha > 12) return null
  const oi = rng.int(0, sc.objects.length - 1)
  const FGn = m * G
  const FSn = FGn / (2 * sind(alpha))
  const uS = unitFor(FSn)
  const steps: GuidedStep[] = []
  const texs = { F1: F_S, F2: F_S, FG: F_G }
  const caption = T`Skizze, nicht maßstäblich: Der Durchhang $f$ ist stark überhöht gezeichnet. $l$ ist der Abstand der Befestigungen.`
  const drawing = ropesDrawing({ alpha: 14, beta: 14, labels: { alpha: T`\alpha`, beta: T`\alpha` }, texs, forces: null, weightOnly: true, solved: false, sag: { l: 'l', f: 'f' }, caption })
  const ratio = FSn / FGn
  const solvedCaption = T`Skizze mit überhöhtem Durchhang. In Wirklichkeit ist das Seil fast waagerecht ($\alpha = ${angleTex(alpha)}$): Jede Seilkraft ist rund $${plainLatex(Number(ratio.toPrecision(2)), 1)}$-mal so groß wie die Gewichtskraft.`
  const ws = weightStep(c, { kg: m, unit: 'kg' }, 'N', [C.seile])
  steps.push({ ...ws.step, drawing })
  const half = l / 2
  const s2 = valueStep(c, {
    id: 'winkel',
    title: 'Neigung des Seils',
    question: T`Unter welchem Winkel $\alpha$ gegen die Waagerechte verläuft jede Seilhälfte?`,
    sym: T`\alpha`,
    value: alpha,
    kind: 'angle',
    wrongs: [
      { rule: 'phys-zer-durchhang-halb', value: atanDeg(f / l) },
      { rule: 'phys-zer-winkel-bezug', value: atanDeg(half / f) },
      { rule: 'phys-zer-bogenmass', value: Math.atan(f / half) },
    ],
    positive: true,
    hint: T`Jede Seilhälfte überbrückt waagerecht $\frac{l}{2}$ und fällt dabei um $f$.`,
    detailed: T`Jede Seilhälfte bildet mit der Waagerechten ein rechtwinkliges Dreieck: waagerecht $\frac{l}{2} = ${given(half, 'm')}$, senkrecht $f = ${given(f, 'm')}$. Also $\tan\alpha = \frac{f}{l/2} = \frac{${plainLatex(f)}}{${plainLatex(half)}}$ und $\alpha = ${angleTex(alpha)}$.`,
    cards: [C.seile],
  })
  steps.push(s2.step)
  const q: Q = { FG: FGn, a: alpha }
  const fs = formulaStep(c, {
    id: 'ansatz',
    title: 'Gleichgewicht senkrecht',
    question: T`Was gilt senkrecht für die beiden Seilkräfte $${F_S}$ und die Last?`,
    right: { tex: T`2\,${F_S} \sin\alpha = ${F_G}`, f: (v) => v.FG / (2 * sind(v.a)) },
    alts: [
      { rule: 'phys-zer-sin-cos', tex: T`2\,${F_S} \cos\alpha = ${F_G}`, f: (v) => v.FG / (2 * cosd(v.a)) },
      { rule: 'phys-zer-faktor-zwei', tex: T`${F_S} \sin\alpha = ${F_G}`, f: (v) => v.FG / sind(v.a) },
      { rule: 'phys-zer-last-halbiert', tex: T`2\,${F_S} = ${F_G}`, f: (v) => v.FG / 2 },
    ],
    q,
    hint: 'Jede Seilhälfte trägt nur mit ihrer senkrechten Komponente.',
    detailed: T`Beide Seilhälften tragen die Last mit ihren senkrechten Komponenten: $2\,${F_S} \sin\alpha = ${F_G}$. Weil $\alpha$ klein ist, ist $\sin\alpha$ klein und $${F_S}$ groß.`,
    cards: [C.seile],
  })
  steps.push(fs.step)
  const carried = (a: number) => FGn / (2 * sind(a))
  steps.push(
    valueStep(c, {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: T`Setze ein: Wie groß ist die Seilkraft $${F_S}$?`,
      sym: F_S,
      value: inUnit(FSn, uS),
      kind: uS,
      wrongs: [
        ...fs.shown.map((w) => ({ rule: w.rule, value: inUnit(w.value, uS) })),
        ...s2.kept.map((w) => ({ rule: w.rule, value: inUnit(carried(w.value), uS) })),
        ...ws.kept.map((w) => ({ rule: w.rule, value: inUnit(w.value / (2 * sind(alpha)), uS) })),
        { rule: 'phys-zer-bogenmass', value: inUnit(FGn / (2 * Math.sin(alpha)), uS) },
      ],
      positive: true,
      free: true,
      hint: T`$${F_S} = \frac{${F_G}}{2\,\sin\alpha}$ mit dem Winkel in Grad.`,
      detailed: T`$${F_S} = \frac{${F_G}}{2\,\sin\alpha} = \frac{${fq(FGn, 'N')}}{2 \cdot \sin ${angleTex(alpha)}} = ${fq(inUnit(FSn, uS), uS)}$.`,
      cards: [C.seile],
    }).step,
  )
  if (!usable(steps, focus, ZER_RULES.durchhang)) return null
  return {
    task: {
      ref,
      instruction: 'Seil mit Durchhang',
      note: `${sc.text(sc.objects[oi], T`m = ${given(m, 'kg')}`, T`l = ${given(l, 'm')}`, T`f = ${given(f, 'm')}`)} Rechne mit $${G_LATEX}$ und vernachlässige die Masse des Seils. Wie groß ist die Seilkraft $${F_S}$?`,
      steps,
      cards: [C.seile],
      answerLabel: F_S,
      resultLatex: T`${F_S} = ${fq(inUnit(FSn, uS), uS)}`,
      resultDrawing: ropesDrawing({ alpha: 14, beta: 14, labels: { alpha: T`\alpha`, beta: T`\alpha` }, texs, forces: null, solved: false, sag: { l: T`l = ${given(l, 'm')}`, f: T`f = ${given(f, 'm')}` }, caption: solvedCaption }),
    },
    form: 'zr-zer:3:durchhang:m',
    substance: `${sc.id}-${oi}`,
  }
}

function zerlegenTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const lv = (level >= 3 ? 3 : level) as 1 | 2 | 3
  const c: Ctx = { rng, focus }
  const own = focus !== undefined && ZERLEGEN_LEVEL_RULES[lv].includes(focus)
  const variants = ZER_VARIANTS[lv].filter((v) => !own || ZER_RULES[v].includes(focus!))
  const variant = variants.find((v) => v === sub) ?? rng.pick(variants)
  const massFocus = focus !== undefined && MASS_RULES.includes(focus as (typeof MASS_RULES)[number])
  const tonnes = focus === 'phys-kb-masse-nicht-kg'
  const loads = (list: readonly Hanging[]) => list.filter((s) => (!massFocus || s.mass) && (!tonnes || s.mass?.unit === 't'))
  switch (variant) {
    case 'komponente':
      return attempt(() => slantTask(c, ref, rng.pick(SLANTS), 'x', rng.pick(['x', 'y'] as const)))
    case 'senkrecht':
      return attempt(() => slantTask(c, ref, rng.pick(UPRIGHTS), 'y', rng.pick(['x', 'y'] as const)))
    case 'zwei-gleich': {
      const swap = focus === 'phys-zer-sin-cos' ? 'x' : focus === 'phys-zer-winkel-achse' ? 'y' : null
      return attempt(() => symmetricTask(c, ref, rng.pick(loads(SYMMETRIC).filter((s) => !swap || s.ref === swap))))
    }
    case 'zwei-seile':
      return attempt(() => asymmetricTask(c, ref, rng.pick(loads(ASYMMETRIC)), rng.pick([1, 2] as const)))
    case 'durchhang':
      return attempt(() => sagTask(c, ref, rng.pick(SAGS)))
  }
}

// ================================================================ Rechenarten

export const ZERLEGEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'kraefte-addieren',
    part: ZERLEGEN_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([ADDIEREN_LEVEL_RULES[1], ADDIEREN_LEVEL_RULES[2], ADDIEREN_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => addierenTask(level, rng, ref, focus),
    example: (level, rng, sub) => addierenTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'kraefte-zerlegen',
    part: ZERLEGEN_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([ZERLEGEN_LEVEL_RULES[1], ZERLEGEN_LEVEL_RULES[2], ZERLEGEN_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => zerlegenTask(level, rng, ref, focus),
    example: (level, rng, sub) => zerlegenTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
