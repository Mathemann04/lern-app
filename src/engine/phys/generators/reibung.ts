import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type ForceFigure, type ForcePull, type PullSpec, G } from '../forces.ts'
import { angleTex, shownAngle } from '../forceAdd.ts'
import { MU_G_TEX, MU_H_TEX, MU_R_TEX, breakForce, pullChart, pullFigure, pullResult } from '../friction.ts'
import { numLatex, plainLatex, ratOf, sig3 } from '../gravity.ts'
import { unitTex } from '../motion.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { FN_TEX, FRG_TEX, FRH_MAX_TEX, FRH_TEX, cosd, sind } from '../slope.ts'
import { type Wrong, cap, textChoices } from './gleichfoermig.ts'
import { type PhysCalc, type PhysGenerator, physChoices } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3c-2), Baustein „Reibung“ (Id „reibung“; docs/PHYSIK.md, „Kräfte“: Haft-, Gleit- und Rollreibung,
// Reibung bei wachsender Zugkraft, Zusätzliche Kraft auf der Ebene). Zwei Rechenarten, beide auch frei:
// - „reibungskraft“ (waagerechte Unterlage, Kraft waagerecht): Grundlagen Kraft zum gleichförmigen Ziehen (Gleit- oder Rollreibung),
//   Kraft beim Losreißen, Reibungszahl aus einer Messung mit dem Kraftmesser. Vertiefung Reibung bei wachsender Zugkraft („Rutscht
//   er los?“), Beschleunigung beim Ziehen, Ausgleiten bis zum Stillstand (Weg oder Zeit), Rollwagen mit Ladung. Klausurniveau
//   Beschleunigung gleich nach dem Losreißen (Ansatz, allgemein, Grenzfall, einsetzen), Messung als Diagramm ablesen, Bremsweg mit
//   und ohne ABS.
// - „schraeg“ (schräg gezogen oder gedrückt): Grundlagen Normalkraft bzw. Gleitreibung, wenn die Kraft schräg zieht oder drückt.
//   Vertiefung Beschleunigung, „Rutscht er los?“. Klausurniveau Kraft für gleichförmiges Gleiten (Ansatz, allgemein, Grenzfall,
//   einsetzen), günstigster Winkel zum Ziehen.
// Bild „Reibungskraft gegen Zugkraft“ (phys/friction.ts): in den Schritten nur das Gegebene, beim Ergebnis alle Kräfte; wo der Körper
// aus der Ruhe gezogen wird, der Regler für die Kraft mit dem Diagramm.

const T = String.raw
export const REIBUNG_PART = 'reibung'
export const REIBUNG_CARDS = {
  arten: 'phys-reibungsarten',
  zug: 'phys-reibung-zugkraft',
  bremsen: 'phys-reibung-bremsen',
  schraeg: 'phys-reibung-schraeg',
} as const
const C = REIBUNG_CARDS

const G_TEXT = T`Rechne mit $g = 9{,}81\,\mathrm{m/s^2}$.`
const MU_H = MU_H_TEX
const MU_G = MU_G_TEX
const MU_R = MU_R_TEX
const RAD = Math.PI / 180
const atanD = (x: number) => Math.atan(x) / RAD
const asinD = (x: number) => (Math.abs(x) <= 1 ? Math.asin(x) / RAD : NaN)

// ---------------------------------------------------------------- Zahlen und Antworten

type Unit = 'N' | 'kN' | 'm/s^2' | 's' | 'm' | 'm/s'
type Kind = Unit | 'angle' | 'mu'
const FACTOR: Readonly<Record<Unit, number>> = { N: 1, kN: 1000, 'm/s^2': 1, s: 1, m: 1, 'm/s': 1 }
const OPTIONS: Readonly<Record<Unit, readonly string[]>> = {
  N: ['N', 'kN', 'kg'],
  kN: ['kN', 'N', 'kg'],
  'm/s^2': ['m/s^2', 'm/s', 'N'],
  s: ['s', 'min', 'm/s'],
  m: ['m', 'cm', 'km', 'm/s'],
  'm/s': ['m/s', 'km/h', 'm/s^2'],
}
const ANGLE_TOLERANCE = { share: 0.003, absolute: 0.1 }
const forceKind = (newton: number): Unit => (newton >= 1e4 ? 'kN' : 'N')
const shownOf = (si: number, k: Kind) => (k === 'angle' ? shownAngle(si) : k === 'mu' ? sig3(si) : sig3(si / FACTOR[k]))
const valueTex = (si: number, k: Kind) => (k === 'angle' ? angleTex(si) : k === 'mu' ? numLatex(si) : T`${numLatex(si / FACTOR[k])}\,${unitTex(k)}`)
// gegebene Zahl, wie sie im Text steht
const given = (x: number, u: string) => T`${plainLatex(x)}\,${unitTex(u)}`
const fq = (si: number, k: Unit) => valueTex(si, k)
// gerundet auf zwei bzw. drei gültige Ziffern (gegebene Kräfte und Messwerte)
const nice = (x: number, digits = 2) => Number(x.toPrecision(digits))
// Kraft, wie sie im Text steht (in N, ab 10 kN in kN): gerundeter Wert in N und LaTeX
function givenForce(newton: number, digits = 2): { readonly F: number; readonly tex: string } {
  const u = forceKind(newton)
  const shown = nice(newton / FACTOR[u], digits)
  return { F: shown * FACTOR[u], tex: given(shown, u) }
}
// obere Grenze des Reglers: aufgerundet auf zwei gültige Ziffern
function ceilNice(x: number): number {
  const p = 10 ** (Math.floor(Math.log10(x)) - 1)
  return Math.ceil(x / p - 1e-9) * p
}

type Ctx = { readonly rng: Rng; readonly focus: string | undefined }

type ValueSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly sym: string
  // Wert in SI (Winkel in Grad, Reibungszahl ohne Einheit), angezeigt in kind
  readonly si: number
  readonly kind: Kind
  readonly wrongs: readonly Wrong[]
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly forces?: ForceFigure
  // Zahl für den freien Modus (letzter Schritt)
  readonly free?: boolean
}

// Schritt mit einer Zahl (wie in „Schiefe Ebene“): falsche Werte positiv, mindestens 6 % neben der Lösung und 3 % auseinander (an
// den angezeigten Werten, am größeren gemessen); der geübte Fehler kommt zuerst dran. kept: falsche Werte, die als Antwort dastehen
function valueStep(c: Ctx, o: ValueSpec): { step: GuidedStep; kept: Wrong[] } {
  const show = (si: number) => T`${o.sym} = ${valueTex(si, o.kind)}`
  const far = (a: number, b: number, share: number) => {
    const x = shownOf(a, o.kind)
    const y = shownOf(b, o.kind)
    return Math.abs(x - y) >= share * Math.max(Math.abs(x), Math.abs(y))
  }
  const ordered = c.focus ? [...o.wrongs.filter((w) => w.rule === c.focus), ...o.wrongs.filter((w) => w.rule !== c.focus)] : o.wrongs
  const kept: Wrong[] = []
  for (const w of ordered) {
    if (!Number.isFinite(w.value) || !(w.value > 0)) continue
    if (far(w.value, o.si, 0.06) && kept.every((x) => far(w.value, x.value, 0.03))) kept.push(w)
  }
  const ratShown = (si: number) => ratOf(o.kind === 'angle' || o.kind === 'mu' ? si : si / FACTOR[o.kind])
  const choices = physChoices(
    c.rng,
    { key: show(o.si), content: `$${show(o.si)}$` },
    kept.map((w) => ({ rule: w.rule, key: show(w.value), content: `$${show(w.value)}$`, value: ratShown(w.value) })),
    c.focus,
  )
  const shown = kept.filter((w) => choices.some((ch) => ch.errorRuleId === w.rule && ch.content === `$${show(w.value)}$`))
  const wrongValues = kept.map((w) => ({ rule: w.rule, value: ratShown(w.value) }))
  const numeric = !o.free
    ? undefined
    : o.kind === 'angle'
      ? physNumeric(ratOf(o.si), wrongValues, T`{}^\circ`, { tolerance: ANGLE_TOLERANCE })
      : o.kind === 'mu'
        ? physNumeric(ratOf(o.si), wrongValues, '')
        : physNumeric(ratShown(o.si), wrongValues, unitTex(o.kind), { units: unitChoices(o.kind, OPTIONS[o.kind]) })
  return {
    step: {
      id: o.id,
      title: o.title,
      question: o.question,
      choices,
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

type Fx = { readonly tex: string; readonly f: () => number }
type AltFx = Fx & { readonly rule: string }
const alike = (a: number, b: number) => Math.abs(a - b) <= 0.01 * Math.max(Math.abs(a), Math.abs(b), 1e-300)

// Formel wählen: falsche nur, wo sie mit den Werten der Aufgabe etwas anderes (Positives) ergeben; shown: falsche, die dastehen, mit
// ihrem Wert (für den nächsten Schritt)
function formulaStep(c: Ctx, o: { id: string; title: string; question: string; right: Fx; alts: readonly AltFx[]; hint: string; detailed: string; cards: readonly string[]; forces?: ForceFigure }): { step: GuidedStep; shown: Wrong[] } {
  const r = o.right.f()
  const kept = o.alts.filter((a) => Number.isFinite(a.f()) && a.f() > 0 && !alike(a.f(), r))
  const choices = textChoices(c.rng, `$${o.right.tex}$`, kept.map((a) => ({ rule: a.rule, content: `$${a.tex}$` })), c.focus)
  const shown = kept.filter((a) => choices.some((ch) => ch.content === `$${a.tex}$`)).map((a) => ({ rule: a.rule, value: a.f() }))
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
function textStep(c: Ctx, o: { id: string; title: string; question: string; right: string; wrong: readonly { rule: string; content: string }[]; hint: string; detailed: string; cards: readonly string[]; forces?: ForceFigure; formula?: boolean }): GuidedStep {
  const wrap = (s: string) => (o.formula === false ? s : `$${s}$`)
  return {
    id: o.id,
    title: o.title,
    question: o.question,
    choices: textChoices(c.rng, wrap(o.right), o.wrong.map((w) => ({ rule: w.rule, content: wrap(w.content) })), c.focus),
    hint: o.hint,
    explanation: { detailed: o.detailed, short: wrap(o.right) },
    ...(o.formula === false ? {} : { established: o.right }),
    cards: [...o.cards],
    ...(o.forces ? { forces: o.forces } : {}),
  }
}

function grenzStep(c: Ctx, g: { question: string; right: string; wrong: readonly string[]; detailed: string }, card: string): GuidedStep {
  return textStep(c, {
    id: 'grenzfall',
    title: 'Grenzfall prüfen',
    question: g.question,
    right: g.right,
    wrong: g.wrong.map((w) => ({ rule: 'phys-kb-grenzfall', content: w })),
    hint: 'Setze den Grenzfall in die allgemeine Lösung ein und vergleiche mit dem, was du ohne Rechnung erwartest.',
    detailed: g.detailed,
    cards: [card],
    formula: false,
  })
}

const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((ch) => ch.errorRuleId === rule))
const ok = (steps: readonly GuidedStep[]) => steps.every((st) => st.choices.length >= 3)
// fertig, wenn jeder Schritt drei Antworten hat und der geübte Fehler dasteht (falls er zur Variante gehört)
const usable = (steps: readonly GuidedStep[], focus: string | undefined, rules: readonly string[]) => ok(steps) && !(focus && rules.includes(focus) && !has(steps, focus))

function attempt(make: () => PhysCalc | null, tries = 120): PhysCalc | null {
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

// ---------------------------------------------------------------- Namen und Situationen

type Noun = { readonly nom: string; readonly acc: string; readonly dat: string; readonly ind: string; readonly indDat: string; readonly pron: string; readonly pronAcc: string }
const der = (w: string): Noun => ({ nom: `der ${w}`, acc: `den ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, indDat: `einem ${w}`, pron: 'er', pronAcc: 'ihn' })
const die = (w: string): Noun => ({ nom: `die ${w}`, acc: `die ${w}`, dat: `der ${w}`, ind: `eine ${w}`, indDat: `einer ${w}`, pron: 'sie', pronAcc: 'sie' })
const das = (w: string): Noun => ({ nom: `das ${w}`, acc: `das ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, indDat: `einem ${w}`, pron: 'es', pronAcc: 'es' })

const UNIT_KG: Readonly<Record<'g' | 'kg' | 't', number>> = { g: 0.001, kg: 1, t: 1000 }
type MassUnit = 'g' | 'kg' | 't'

// Masse in g oder t nicht umgerechnet: Werte, die linear in m sind, um den Faktor 1000 daneben (inverse: Größen mit m im Nenner)
const massSlip = (unit: MassUnit, value: number, inverse = false): Wrong[] => {
  if (unit === 'kg') return []
  const up = unit === 'g' ? !inverse : inverse
  return [{ rule: 'phys-kb-masse-nicht-kg', value: up ? value * 1000 : value / 1000 }]
}

// waagerechte Unterlage, die Kraft wirkt waagerecht
type Flat = {
  readonly id: string
  readonly names: readonly Noun[]
  readonly surface: Noun
  readonly unit: MassUnit
  readonly masses: readonly number[]
  // Reibungszahlen [Haften, Gleiten]
  readonly mus: readonly (readonly [number, number])[]
  // Satz: der Körper mit seiner Masse (m als Formel) auf der Unterlage
  readonly lay: (b: Noun, m: string) => string
  // wer die Kraft ausübt, Verb, wie (Satzteil nach dem Körper)
  readonly who: string
  readonly verb: string
  readonly how: string
  readonly push?: boolean
  // Kraftmesser (Satzanfang, Nominativ) für Messungen
  readonly gauge?: string
}

const FLATS: readonly Flat[] = [
  {
    id: 'lager',
    names: [die('Holzkiste'), die('Umzugskiste'), die('Transportkiste')],
    surface: der('Hallenboden'),
    unit: 'kg',
    masses: [12, 15, 18, 20, 24, 28, 32, 36, 40, 45],
    mus: [
      [0.5, 0.35],
      [0.55, 0.4],
      [0.6, 0.45],
      [0.45, 0.32],
    ],
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} steht auf dem Hallenboden.`,
    who: 'Ein Lagerarbeiter',
    verb: 'zieht',
    how: 'an einem waagerechten Gurt',
    gauge: 'Ein Kraftmesser im Gurt',
  },
  {
    id: 'labor',
    names: [der('Holzklotz'), der('Holzquader'), der('Reibungsklotz')],
    surface: das('Brett'),
    unit: 'g',
    masses: [150, 200, 250, 300, 350, 400, 450, 500, 600],
    mus: [
      [0.5, 0.3],
      [0.45, 0.3],
      [0.6, 0.4],
      [0.4, 0.25],
      [0.55, 0.35],
    ],
    lay: (b, m) => `Im Praktikum liegt ${b.ind} mit der Masse ${m} auf einem waagerechten Brett.`,
    who: 'Man',
    verb: 'zieht',
    how: 'mit einem Kraftmesser waagerecht',
    gauge: 'Der Kraftmesser',
  },
  {
    id: 'werkbank',
    names: [der('Stahlblock'), das('Werkstück aus Stahl'), die('Stahlplatte')],
    surface: die('Werkbank'),
    unit: 'kg',
    masses: [2, 2.5, 3, 4, 5, 6, 8, 10],
    mus: [
      [0.2, 0.15],
      [0.25, 0.18],
      [0.3, 0.2],
      [0.18, 0.12],
    ],
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} liegt auf einer Werkbank aus Stahl.`,
    who: 'Eine Mechanikerin',
    verb: 'schiebt',
    how: 'waagerecht',
    push: true,
  },
  {
    id: 'moebel',
    names: [der('Schrank'), die('Kommode'), das('Bücherregal')],
    surface: das('Parkett'),
    unit: 'kg',
    masses: [35, 40, 45, 50, 60, 70, 80],
    mus: [
      [0.4, 0.3],
      [0.45, 0.35],
      [0.5, 0.38],
      [0.35, 0.25],
    ],
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} steht auf dem Parkett.`,
    who: 'Jemand',
    verb: 'schiebt',
    how: 'waagerecht',
    push: true,
  },
  {
    id: 'maschine',
    names: [die('Fräsmaschine'), die('Drehmaschine'), der('Schaltschrank')],
    surface: der('Stahlboden'),
    unit: 't',
    masses: [1.2, 1.5, 1.8, 2, 2.5, 3, 4, 5],
    mus: [
      [0.25, 0.18],
      [0.3, 0.2],
      [0.2, 0.15],
      [0.22, 0.16],
    ],
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} steht auf dem Stahlboden einer Werkhalle.`,
    who: 'Eine Seilwinde',
    verb: 'zieht',
    how: 'an einem waagerechten Stahlseil',
    gauge: 'Ein Kraftmesser im Stahlseil',
  },
  {
    id: 'schnee',
    names: [der('Lastschlitten'), der('Holzschlitten'), der('Transportschlitten')],
    surface: der('Schnee'),
    unit: 'kg',
    masses: [12, 15, 20, 25, 30, 40, 50],
    mus: [
      [0.12, 0.08],
      [0.15, 0.1],
      [0.1, 0.06],
      [0.14, 0.09],
    ],
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} steht auf ebenem Schnee.`,
    who: 'Ein Wanderer',
    verb: 'zieht',
    how: 'an einer waagerechten Leine',
    gauge: 'Eine Federwaage in der Leine',
  },
  {
    id: 'eis',
    names: [die('Werkzeugkiste'), die('Angelkiste'), der('Kanister')],
    surface: das('Eis'),
    unit: 'kg',
    masses: [10, 12, 15, 18, 20, 25],
    mus: [
      [0.1, 0.05],
      [0.08, 0.04],
      [0.12, 0.07],
      [0.09, 0.05],
    ],
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} steht auf dem Eis eines zugefrorenen Sees.`,
    who: 'Ein Eisangler',
    verb: 'zieht',
    how: 'an einer waagerechten Schnur',
    gauge: 'Ein Kraftmesser in der Schnur',
  },
  {
    id: 'palette',
    names: [die('Palette mit Ziegeln'), die('Palette mit Fliesen'), die('Palette mit Zementsäcken')],
    surface: der('Betonboden'),
    unit: 'kg',
    masses: [150, 200, 250, 300, 400, 500],
    mus: [
      [0.6, 0.45],
      [0.55, 0.4],
      [0.5, 0.38],
      [0.65, 0.5],
    ],
    lay: (b, m) => `${cap(b.ind)} hat die Masse ${m} und steht auf dem Betonboden.`,
    who: 'Ein Gabelstapler',
    verb: 'schiebt',
    how: 'waagerecht',
    push: true,
  },
  {
    id: 'matte',
    names: [die('Gummimatte'), die('Antirutschmatte'), der('Gummiblock')],
    surface: der('Betonboden'),
    unit: 'kg',
    masses: [5, 8, 10, 12, 15, 20],
    mus: [
      [1.1, 0.8],
      [1, 0.75],
      [0.9, 0.7],
      [1.2, 0.9],
    ],
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} liegt auf einem trockenen Betonboden.`,
    who: 'Ein Trainer',
    verb: 'zieht',
    how: 'an einem waagerechten Seil',
    gauge: 'Ein Kraftmesser im Seil',
  },
  {
    id: 'tisch',
    names: [das('Buch'), die('Schachtel'), der('Karton')],
    surface: der('Holztisch'),
    unit: 'g',
    masses: [300, 400, 500, 600, 750, 800, 900],
    mus: [
      [0.4, 0.3],
      [0.35, 0.25],
      [0.45, 0.32],
      [0.5, 0.35],
    ],
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} liegt auf einem Holztisch.`,
    who: 'Man',
    verb: 'schiebt',
    how: 'mit einem Finger waagerecht',
    push: true,
  },
]
const GAUGED = FLATS.filter((s) => s.gauge)

// Wagen auf Rädern: Rollreibung; mit wagon (Masse des leeren Wagens) auch beladen
type Roller = {
  readonly id: string
  readonly names: readonly Noun[]
  readonly surface: Noun
  readonly unit: MassUnit
  readonly masses: readonly number[]
  readonly mus: readonly number[]
  readonly lay: (b: Noun, m: string) => string
  readonly who: string
  readonly verb: string
  readonly how: string
  readonly push?: boolean
  // beladen: Masse des leeren Wagens, Satz mit der Ladung (Masse m als Formel)
  readonly wagon?: { readonly masses: readonly number[]; readonly loads: readonly number[]; readonly prep: 'Auf' | 'In'; readonly load: (m: string) => string }
}

const ROLLERS: readonly Roller[] = [
  {
    id: 'rollwagen',
    names: [der('Rollwagen'), der('Transportwagen'), der('Plattformwagen')],
    surface: der('Hallenboden'),
    unit: 'kg',
    masses: [30, 40, 50, 60, 80, 100, 120],
    mus: [0.02, 0.025, 0.03, 0.04, 0.05],
    lay: (b, m) => `${cap(b.ind)} mit Ladung hat zusammen die Masse ${m}.`,
    who: 'Eine Lageristin',
    verb: 'schiebt',
    how: 'waagerecht',
    push: true,
    wagon: { masses: [8, 10, 12, 15, 18], loads: [20, 25, 30, 40, 50, 60], prep: 'Auf', load: (m) => `liegt eine Kiste mit der Masse ${m}` },
  },
  {
    id: 'bollerwagen',
    names: [der('Bollerwagen'), der('Handwagen')],
    surface: der('Feldweg'),
    unit: 'kg',
    masses: [25, 30, 40, 50, 60],
    mus: [0.05, 0.06, 0.08],
    lay: (b, m) => `${cap(b.ind)} mit Getränkekisten hat zusammen die Masse ${m}.`,
    who: 'Ein Wanderer',
    verb: 'zieht',
    how: 'an der waagerecht gehaltenen Deichsel',
    wagon: { masses: [10, 12, 15], loads: [20, 30, 36, 40], prep: 'In', load: (m) => `stehen Getränkekisten mit zusammen ${m}` },
  },
  {
    id: 'einkauf',
    names: [der('Einkaufswagen')],
    surface: der('Fliesenboden'),
    unit: 'kg',
    masses: [15, 20, 25, 30, 40],
    mus: [0.01, 0.015, 0.02],
    lay: (b, m) => `${cap(b.ind)} mit Einkäufen hat zusammen die Masse ${m}.`,
    who: 'Eine Kundin',
    verb: 'schiebt',
    how: 'waagerecht',
    push: true,
    wagon: { masses: [12, 15, 18], loads: [10, 15, 20, 25, 30], prep: 'In', load: (m) => `liegen Einkäufe mit zusammen ${m}` },
  },
  {
    id: 'gueter',
    names: [der('Güterwagen'), der('Kesselwagen'), der('Containerwagen')],
    surface: das('Gleis'),
    unit: 't',
    masses: [20, 25, 30, 40, 50, 60, 80],
    mus: [0.002, 0.0025, 0.003],
    lay: (b, m) => `${cap(b.ind)} hat mit Ladung die Masse ${m}.`,
    who: 'Eine Rangierlok',
    verb: 'schiebt',
    how: 'waagerecht',
    push: true,
    wagon: { masses: [20, 22, 25], loads: [30, 35, 40, 50, 55], prep: 'In', load: (m) => `liegt Ladung mit der Masse ${m}` },
  },
  {
    id: 'auto',
    names: [das('Auto'), der('Kleinwagen'), der('Lieferwagen')],
    surface: die('Straße'),
    unit: 't',
    masses: [0.9, 1.1, 1.2, 1.4, 1.6, 2.2],
    mus: [0.012, 0.013, 0.015],
    lay: (b, m) => `${cap(b.ind)} mit leerem Tank hat die Masse ${m}.`,
    who: 'Ein Helfer',
    verb: 'schiebt',
    how: 'waagerecht',
    push: true,
  },
  {
    id: 'gepaeck',
    names: [der('Gepäckwagen'), der('Kofferkuli')],
    surface: der('Bahnsteig'),
    unit: 'kg',
    masses: [30, 40, 50, 60],
    mus: [0.02, 0.03],
    lay: (b, m) => `${cap(b.ind)} mit Koffern hat zusammen die Masse ${m}.`,
    who: 'Ein Reisender',
    verb: 'schiebt',
    how: 'waagerecht',
    push: true,
    wagon: { masses: [12, 15], loads: [20, 25, 30, 40], prep: 'Auf', load: (m) => `liegen Koffer mit zusammen ${m}` },
  },
]
const LOADED = ROLLERS.filter((r) => r.wagon)

// Ausgleiten: nur die Reibung bremst; Geschwindigkeiten in m/s bzw. km/h
type Slider = {
  readonly id: string
  readonly names: readonly Noun[]
  readonly surface: Noun
  readonly unit: MassUnit
  readonly masses: readonly number[]
  readonly mus: readonly number[]
  readonly speeds: readonly number[]
  readonly kmh?: boolean
  // Satz mit der Geschwindigkeit (v als Formel); Satz mit der Masse
  readonly start: (b: Noun, v: string) => string
  readonly mass: (b: Noun, m: string) => string
}

const SLIDERS: readonly Slider[] = [
  {
    id: 'puck',
    names: [der('Puck')],
    surface: das('Eis'),
    unit: 'g',
    masses: [160, 165, 170],
    mus: [0.05, 0.06, 0.08, 0.1],
    speeds: [8, 10, 12, 15],
    start: (b, v) => `Ein Eishockeyspieler schlägt ${b.acc} über das Eis; ${b.pron} gleitet mit ${v} davon und wird nur durch die Reibung gebremst.`,
    mass: (b, m) => `${cap(b.nom)} hat die Masse ${m}.`,
  },
  {
    id: 'curling',
    names: [der('Curlingstein')],
    surface: das('Eis'),
    unit: 'kg',
    masses: [18, 19, 20],
    mus: [0.012, 0.015, 0.02, 0.025],
    speeds: [1.5, 2, 2.2, 2.5, 3],
    start: (b, v) => `Eine Spielerin lässt ${b.acc} mit ${v} los; ${b.pron} gleitet über das Eis und wird nur durch die Reibung gebremst.`,
    mass: (b, m) => `${cap(b.nom)} hat die Masse ${m}.`,
  },
  {
    id: 'tisch',
    names: [das('Buch'), die('Schachtel'), das('Handy')],
    surface: der('Tisch'),
    unit: 'g',
    masses: [150, 200, 300, 500, 800],
    mus: [0.3, 0.35, 0.4, 0.25],
    speeds: [0.8, 1, 1.2, 1.5, 2],
    start: (b, v) => `Man stößt ${b.acc} an; ${b.pron} gleitet mit ${v} über den Tisch und wird nur durch die Reibung gebremst.`,
    mass: (b, m) => `${cap(b.nom)} hat die Masse ${m}.`,
  },
  {
    id: 'paket',
    names: [das('Paket'), der('Karton'), die('Kiste')],
    surface: der('Hallenboden'),
    unit: 'kg',
    masses: [4, 5, 8, 10, 12, 15],
    mus: [0.4, 0.45, 0.5, 0.35],
    speeds: [1.5, 2, 2.5, 3, 3.5],
    start: (b, v) => `Am Ende einer Rutsche gleitet ${b.nom} mit ${v} auf den waagerechten Hallenboden und wird dort nur durch die Reibung gebremst.`,
    mass: (b, m) => `${cap(b.nom)} hat die Masse ${m}.`,
  },
  {
    id: 'rodel',
    names: [der('Schlitten'), der('Rodel'), der('Bob')],
    surface: der('Schnee'),
    unit: 'kg',
    masses: [25, 30, 40, 50, 60],
    mus: [0.06, 0.08, 0.1, 0.12],
    speeds: [4, 5, 6, 7, 8],
    start: (b, v) => `Ein Kind rodelt einen Hang hinab; unten gleitet ${b.nom} mit ${v} auf ebenen Schnee und wird dort nur durch die Reibung gebremst.`,
    mass: (b, m) => `${cap(b.nom)} mit Kind hat zusammen die Masse ${m}.`,
  },
  {
    id: 'ski',
    names: [der('Skifahrer'), die('Skifahrerin')],
    surface: der('Schnee'),
    unit: 'kg',
    masses: [55, 60, 70, 75, 80, 90],
    mus: [0.04, 0.05, 0.06, 0.08],
    speeds: [27, 30, 36, 40, 45, 54],
    kmh: true,
    start: (b, v) => `Am Ende der Piste fährt ${b.nom} mit ${v} in einen ebenen Auslauf und lässt die Ski ausgleiten; den Luftwiderstand vernachlässigen wir.`,
    mass: (b, m) => `${cap(b.nom)} hat mit Ausrüstung die Masse ${m}.`,
  },
]

// Bremsen mit und ohne ABS
type Road = { readonly text: string; readonly mus: readonly (readonly [number, number])[]; readonly speeds: readonly number[] }
const CARS: readonly Noun[] = [das('Auto'), der('Kleinwagen'), der('Lieferwagen'), der('Kombi')]
const CAR_MASSES = [0.9, 1.1, 1.3, 1.5, 1.8, 2.4]
const ROADS: readonly Road[] = [
  {
    text: 'trockenem Asphalt',
    mus: [
      [0.9, 0.7],
      [0.85, 0.65],
      [1, 0.8],
      [0.8, 0.6],
    ],
    speeds: [50, 60, 70, 80, 90, 100, 120],
  },
  {
    text: 'nassem Asphalt',
    mus: [
      [0.55, 0.4],
      [0.5, 0.35],
      [0.6, 0.45],
    ],
    speeds: [50, 60, 70, 80, 90, 100],
  },
  {
    text: 'festgefahrenem Schnee',
    mus: [
      [0.25, 0.18],
      [0.2, 0.15],
      [0.3, 0.2],
    ],
    speeds: [30, 40, 50, 60],
  },
]

// schräg gezogen (push: false, Kraft nach oben) oder gedrückt (Kraft schräg von oben)
type Slant = {
  readonly id: string
  readonly names: readonly Noun[]
  readonly surface: Noun
  readonly masses: readonly number[]
  readonly mus: readonly (readonly [number, number])[]
  readonly angles: readonly number[]
  readonly push: boolean
  readonly lay: (b: Noun, m: string) => string
  readonly who: string
  readonly verb: string
  // Satzteil nach dem Körper mit dem Winkel (β als Formel)
  readonly how: (beta: string) => string
}

const SLANTS: readonly Slant[] = [
  {
    id: 'schlitten',
    names: [der('Schlitten'), der('Holzschlitten'), der('Lastschlitten')],
    surface: der('Schnee'),
    masses: [15, 20, 25, 30, 35, 40],
    mus: [
      [0.12, 0.08],
      [0.15, 0.1],
      [0.1, 0.07],
    ],
    angles: [20, 25, 30, 35, 40],
    push: false,
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} steht auf ebenem Schnee.`,
    who: 'Ein Kind',
    verb: 'zieht',
    how: (beta) => `an einem Seil, das um ${beta} gegen die Waagerechte nach oben geneigt ist`,
  },
  {
    id: 'kiste',
    names: [die('Holzkiste'), die('Werkzeugkiste'), die('Umzugskiste')],
    surface: der('Hallenboden'),
    masses: [15, 20, 25, 30, 40],
    mus: [
      [0.5, 0.35],
      [0.55, 0.4],
      [0.45, 0.32],
    ],
    angles: [15, 20, 25, 30, 35],
    push: false,
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} steht auf dem Hallenboden.`,
    who: 'Eine Arbeiterin',
    verb: 'zieht',
    how: (beta) => `an einem Gurt, der um ${beta} gegen die Waagerechte schräg nach oben zeigt`,
  },
  {
    id: 'sack',
    names: [der('Sack Zement'), der('Sack Kartoffeln'), der('Sack Sand')],
    surface: das('Pflaster'),
    masses: [25, 30, 40, 50],
    mus: [
      [0.6, 0.45],
      [0.55, 0.42],
      [0.65, 0.5],
    ],
    angles: [20, 25, 30, 35, 40],
    push: false,
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} liegt auf dem Pflaster eines Hofs.`,
    who: 'Ein Bauarbeiter',
    verb: 'zieht',
    how: (beta) => `an einem Seil, das um ${beta} gegen die Waagerechte nach oben geneigt ist`,
  },
  {
    id: 'reifen',
    names: [der('Traktorreifen'), der('Autoreifen')],
    surface: der('Kunstrasen'),
    masses: [15, 20, 25, 30, 40],
    mus: [
      [0.7, 0.55],
      [0.8, 0.6],
      [0.75, 0.6],
    ],
    angles: [15, 20, 25, 30],
    push: false,
    lay: (b, m) => `Beim Training liegt ${b.ind} mit der Masse ${m} flach auf dem Kunstrasen.`,
    who: 'Eine Sportlerin',
    verb: 'zieht',
    how: (beta) => `an einem Seil, das um ${beta} gegen die Waagerechte schräg nach oben führt`,
  },
  {
    id: 'stamm',
    names: [der('Baumstamm'), der('Holzstamm')],
    surface: der('Waldboden'),
    masses: [80, 100, 120, 150, 200],
    mus: [
      [0.6, 0.45],
      [0.5, 0.4],
      [0.55, 0.42],
    ],
    angles: [20, 25, 30, 35],
    push: false,
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} liegt auf dem Waldboden.`,
    who: 'Ein Pferd',
    verb: 'zieht',
    how: (beta) => `an einer Kette, die um ${beta} gegen die Waagerechte nach oben geneigt ist`,
  },
  {
    id: 'stange',
    names: [die('Holzkiste'), die('Getränkekiste'), der('Karton')],
    surface: der('Hallenboden'),
    masses: [10, 12, 15, 20, 25],
    mus: [
      [0.5, 0.35],
      [0.45, 0.32],
      [0.4, 0.3],
    ],
    angles: [20, 25, 30, 35],
    push: true,
    lay: (b, m) => `${cap(b.ind)} mit der Masse ${m} steht auf dem Hallenboden.`,
    who: 'Jemand',
    verb: 'schiebt',
    how: (beta) => `mit einem Besenstiel, der um ${beta} gegen die Waagerechte geneigt ist und schräg von oben drückt`,
  },
  {
    id: 'schieber',
    names: [der('Schneeschieber'), die('Schneeschaufel')],
    surface: der('Gehweg'),
    masses: [6, 8, 10, 12, 15],
    mus: [
      [0.2, 0.12],
      [0.25, 0.15],
      [0.15, 0.1],
    ],
    angles: [30, 35, 40, 45],
    push: true,
    lay: (b, m) => `${cap(b.ind)} mit Schnee darauf hat zusammen die Masse ${m} und liegt auf dem Gehweg.`,
    who: 'Ein Hausmeister',
    verb: 'schiebt',
    how: (beta) => `am Stiel, der um ${beta} gegen die Waagerechte geneigt ist und schräg von oben drückt`,
  },
  {
    id: 'schiebeschlitten',
    names: [der('Kinderschlitten'), der('Schiebeschlitten')],
    surface: der('Schnee'),
    masses: [20, 25, 30, 35],
    mus: [
      [0.12, 0.08],
      [0.15, 0.1],
    ],
    angles: [30, 35, 40, 45],
    push: true,
    lay: (b, m) => `${cap(b.ind)} mit Kind hat zusammen die Masse ${m}.`,
    who: 'Ein Vater',
    verb: 'schiebt',
    how: (beta) => `an einer Schiebestange, die um ${beta} gegen die Waagerechte geneigt ist und schräg von oben drückt`,
  },
]
const PULLED = SLANTS.filter((s) => !s.push)

// ---------------------------------------------------------------- Bausteine der Aufgaben

type FlatSetup = { readonly sit: Flat; readonly ni: number; readonly b: Noun; readonly mv: number; readonly m: number; readonly muH: number; readonly muG: number }
function flatSetup(c: Ctx, sit: Flat): FlatSetup {
  const ni = c.rng.int(0, sit.names.length - 1)
  const mv = c.rng.pick(sit.masses)
  const [muH, muG] = c.rng.pick(sit.mus)
  return { sit, ni, b: sit.names[ni], mv, m: mv * UNIT_KG[sit.unit], muH, muG }
}
const massTex = (mv: number, unit: string, sym = 'm') => T`$${sym} = ${given(mv, unit)}$`
const flatLay = (s: FlatSetup) => s.sit.lay(s.b, massTex(s.mv, s.sit.unit))
const flatFriction = (s: FlatSetup) => T`Zwischen ${s.b.dat} und ${s.sit.surface.dat} ist die Haftreibungszahl $${MU_H} = ${plainLatex(s.muH)}$, die Gleitreibungszahl $${MU_G} = ${plainLatex(s.muG)}$.`
const flatAct = (s: FlatSetup) => `${s.sit.who} ${s.sit.verb} ${s.b.acc} ${s.sit.how}`
const subOf = (id: string, ni: number) => `${id}-${ni}`
const kgTex = (m: number) => given(m, 'kg')

function flatSpec(s: FlatSetup, muH = s.muH, muG = s.muG): PullSpec {
  return { m: s.m, muH, muG, beta: 0, push: s.sit.push, kN: forceKind(muH * s.m * G) === 'kN', body: s.b.nom }
}
const flatGiven = (s: FlatSetup, F = 0) => pullFigure({ spec: flatSpec(s), F, stage: 'given', pullGiven: F > 0 })

// Regler: von 0 bis gut über die Kraft beim Losreißen und die Kraft der Aufgabe
const sliderMax = (spec: PullSpec, F: number) => ceilNice(Math.max(1.6 * breakForce(spec), 1.25 * F))
const captionZug = (s: { b: Noun }, roll = false, slanted = false) =>
  roll
    ? T`Verschiebe die Kraft: Solange sie nicht größer ist als die Rollreibung $${MU_R}\,${FN_TEX}$, steht ${s.b.nom}; darüber rollt ${s.b.pron} und wird schneller.`
    : T`Verschiebe die Kraft: Bis zur größten Haftreibung $${FRH_MAX_TEX} = ${MU_H}\,${FN_TEX}$ haftet ${s.b.nom}, die Haftreibung ist so groß wie ${slanted ? 'der Teil der Kraft längs des Bodens, $F\\cos\\beta$' : 'die Kraft'}. Darüber gleitet ${s.b.pron}, und die Reibung springt auf die kleinere Gleitreibung $${MU_G}\,${FN_TEX}$. Das Diagramm gilt für eine Kraft, die aus der Ruhe langsam wächst.`

function zugResult(s: { b: Noun }, spec: PullSpec, F: number, extra: Partial<ForcePull> = {}): ForceFigure {
  return pullResult({ spec, F, max: sliderMax(spec, F), caption: captionZug(s, spec.roll, Math.abs(spec.beta) > 0.5), ...extra })
}

// ================================================================ Rechenart „reibungskraft“ (waagerecht)

type KraftVariant = 'gleiten' | 'losreissen' | 'messen' | 'zugkraft' | 'beschleunigen' | 'ausgleiten' | 'rollwagen' | 'ruck' | 'diagramm' | 'abs'
const KRAFT_VARIANTS: Readonly<Record<1 | 2 | 3, readonly KraftVariant[]>> = {
  1: ['gleiten', 'losreissen', 'messen'],
  2: ['zugkraft', 'beschleunigen', 'ausgleiten', 'rollwagen'],
  3: ['ruck', 'diagramm', 'abs'],
}
const KRAFT_RULES: Readonly<Record<KraftVariant, readonly string[]>> = {
  gleiten: ['phys-rol-haft-gleit', 'phys-rb-mu-vergessen', 'phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg'],
  losreissen: ['phys-rol-gleit-statt-haft', 'phys-rb-mu-vergessen', 'phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg'],
  messen: ['phys-rb-haft-gleit-vertauscht', 'phys-grav-masse-gewicht', 'phys-rb-mu-kehrwert', 'phys-kb-masse-nicht-kg'],
  zugkraft: ['phys-rol-gleit-statt-haft', 'phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg', 'phys-rb-bewegt-immer', 'phys-rb-mu-vergessen', 'phys-rol-haft-unbegrenzt', 'phys-rol-haft-maximal', 'phys-rol-haft-gleich-last', 'phys-rol-haft-gleit'],
  beschleunigen: ['phys-rol-haft-gleit', 'phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg', 'phys-rol-reibung-vergessen', 'phys-rol-reibung-plus', 'phys-rb-masse-nicht-geteilt'],
  ausgleiten: ['phys-rb-masse-nicht-geteilt', 'phys-rb-mu-vergessen', 'phys-rb-g-vergessen', 'phys-bew-halb-vergessen', 'phys-bew-nicht-umgerechnet'],
  rollwagen: ['phys-rb-masse-vergessen', 'phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg', 'phys-rb-mu-vergessen'],
  ruck: ['phys-rol-reibung-vergessen', 'phys-rol-reibung-plus', 'phys-rol-haft-gleit', 'phys-rb-masse-nicht-geteilt', 'phys-kb-grenzfall'],
  diagramm: ['phys-rb-haft-gleit-vertauscht', 'phys-rb-zugkraft-abgelesen', 'phys-grav-masse-gewicht', 'phys-rb-mu-kehrwert', 'phys-kb-masse-nicht-kg', 'phys-rol-reibung-vergessen', 'phys-rol-reibung-plus', 'phys-rb-masse-nicht-geteilt'],
  abs: ['phys-rb-abs-vertauscht', 'phys-rb-masse-nicht-geteilt', 'phys-rb-kehrwert-differenz', 'phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen', 'phys-kb-grenzfall', 'phys-bew-nicht-umgerechnet'],
}
export const KRAFT_LEVEL_RULES = levelRules(KRAFT_VARIANTS, KRAFT_RULES)

const GLEICH_HINT = 'Gleichbleibende Geschwindigkeit: Die Summe der Kräfte längs des Bodens ist $0$.'

function gleitenTask(c: Ctx, ref: TaskRef, sit: Flat): PhysCalc | null {
  const s = flatSetup(c, sit)
  const FG = s.m * G
  const value = s.muG * FG
  const u = forceKind(value)
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`${cap(s.b.nom)} gleitet mit gleichbleibender Geschwindigkeit. Welche Formel gilt für die Kraft $F$?`,
    right: { tex: T`F = ${MU_G}\,m\,g`, f: () => value },
    alts: [
      { rule: 'phys-rol-haft-gleit', tex: T`F = ${MU_H}\,m\,g`, f: () => s.muH * FG },
      { rule: 'phys-rb-mu-vergessen', tex: T`F = m\,g`, f: () => FG },
      { rule: 'phys-grav-masse-gewicht', tex: T`F = ${MU_G}\,m`, f: () => s.muG * s.m },
    ],
    hint: GLEICH_HINT,
    detailed: T`Mit gleichbleibender Geschwindigkeit ist die Summe der Kräfte $0$: Die Kraft ist so groß wie die Gleitreibung. Auf waagerechtem Boden ist die Normalkraft so groß wie die Gewichtskraft, $${FN_TEX} = m\,g$, also $F = ${FRG_TEX} = ${MU_G}\,m\,g$.`,
    cards: [C.arten],
    forces: flatGiven(s),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Kraft?',
    sym: 'F',
    si: value,
    kind: u,
    wrongs: [...fs.shown, ...massSlip(sit.unit, value)],
    free: true,
    hint: 'Masse in Kilogramm, die Gleitreibungszahl, weil der Körper gleitet.',
    detailed: T`$F = ${MU_G}\,m\,g = ${plainLatex(s.muG)} \cdot ${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(value, u)}$.`,
    cards: [C.arten],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, KRAFT_RULES.gleiten)) return null
  return {
    task: {
      ref,
      instruction: `Reibung: gleichförmig ${sit.push ? 'schieben' : 'ziehen'}`,
      note: `${flatLay(s)} ${flatFriction(s)} ${flatAct(s)} mit gleichbleibender Geschwindigkeit über ${sit.surface.acc}. ${G_TEXT} Wie groß ist die Kraft $F$?`,
      steps,
      cards: [C.arten],
      answerLabel: 'F',
      resultLatex: T`F = ${fq(value, u)}`,
      resultForces: pullFigure({ spec: flatSpec(s), F: value, stage: 'done', motion: 'v' }),
    },
    form: 'rb:1:gleiten:gleit',
    substance: subOf(sit.id, s.ni),
  }
}

function rollTask(c: Ctx, ref: TaskRef, sit: Roller): PhysCalc | null {
  const ni = c.rng.int(0, sit.names.length - 1)
  const b = sit.names[ni]
  const mv = c.rng.pick(sit.masses)
  const m = mv * UNIT_KG[sit.unit]
  const mu = c.rng.pick(sit.mus)
  const FG = m * G
  const value = mu * FG
  const u = forceKind(value)
  const spec: PullSpec = { m, muH: mu, muG: mu, roll: true, beta: 0, push: sit.push, kN: u === 'kN', body: b.nom }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`${cap(b.nom)} rollt mit gleichbleibender Geschwindigkeit. Welche Formel gilt für die Kraft $F$?`,
    right: { tex: T`F = ${MU_R}\,m\,g`, f: () => value },
    alts: [
      { rule: 'phys-rb-mu-vergessen', tex: T`F = m\,g`, f: () => FG },
      { rule: 'phys-grav-masse-gewicht', tex: T`F = ${MU_R}\,m`, f: () => mu * m },
    ],
    hint: GLEICH_HINT,
    detailed: T`Rollt der Wagen gleichförmig, hält die Kraft der Rollreibung das Gleichgewicht: $F = ${MU_R}\,${FN_TEX} = ${MU_R}\,m\,g$. Die Rollreibung ist viel kleiner als die Gleitreibung, darum rollt man schwere Lasten auf Rädern.`,
    cards: [C.arten],
    forces: pullFigure({ spec, F: 0, stage: 'given' }),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Kraft?',
    sym: 'F',
    si: value,
    kind: u,
    wrongs: [...fs.shown, ...massSlip(sit.unit, value)],
    free: true,
    hint: 'Masse in Kilogramm.',
    detailed: T`$F = ${MU_R}\,m\,g = ${plainLatex(mu, 4)} \cdot ${kgTex(m)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(value, u)}$.`,
    cards: [C.arten],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, KRAFT_RULES.gleiten)) return null
  return {
    task: {
      ref,
      instruction: `Reibung: Wagen gleichförmig ${sit.push ? 'schieben' : 'ziehen'}`,
      note: `${sit.lay(b, massTex(mv, sit.unit))} Die Rollreibungszahl ist $${MU_R} = ${plainLatex(mu, 4)}$. ${sit.who} ${sit.verb} ${b.acc} ${sit.how} mit gleichbleibender Geschwindigkeit über ${sit.surface.acc}. ${G_TEXT} Wie groß ist die Kraft $F$?`,
      steps,
      cards: [C.arten],
      answerLabel: 'F',
      resultLatex: T`F = ${fq(value, u)}`,
      resultForces: pullFigure({ spec, F: value, stage: 'done', motion: 'v' }),
    },
    form: 'rb:1:gleiten:roll',
    substance: subOf(sit.id, ni),
  }
}

function losreissenTask(c: Ctx, ref: TaskRef, sit: Flat): PhysCalc | null {
  const s = flatSetup(c, sit)
  const FG = s.m * G
  const value = s.muH * FG
  const u = forceKind(value)
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für die Kraft $F$, bei der ${s.b.nom} losrutscht?`,
    right: { tex: T`F = ${MU_H}\,m\,g`, f: () => value },
    alts: [
      { rule: 'phys-rol-gleit-statt-haft', tex: T`F = ${MU_G}\,m\,g`, f: () => s.muG * FG },
      { rule: 'phys-rb-mu-vergessen', tex: T`F = m\,g`, f: () => FG },
      { rule: 'phys-grav-masse-gewicht', tex: T`F = ${MU_H}\,m`, f: () => s.muH * s.m },
    ],
    hint: 'Solange der Körper ruht, hält die Haftreibung dagegen, höchstens mit ihrem Höchstwert.',
    detailed: T`Ruht ${s.b.nom}, ist die Haftreibung so groß wie die Kraft, aber höchstens $${FRH_MAX_TEX} = ${MU_H}\,${FN_TEX} = ${MU_H}\,m\,g$. Erreicht die Kraft diesen Höchstwert, rutscht ${s.b.pron} los: $F = ${MU_H}\,m\,g$.`,
    cards: [C.arten],
    forces: flatGiven(s),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Ab welcher Kraft rutscht der Körper los?',
    sym: 'F',
    si: value,
    kind: u,
    wrongs: [...fs.shown, ...massSlip(sit.unit, value)],
    free: true,
    hint: 'Masse in Kilogramm, die Haftreibungszahl, weil der Körper noch ruht.',
    detailed: T`$F = ${MU_H}\,m\,g = ${plainLatex(s.muH)} \cdot ${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(value, u)}$. Danach reicht eine kleinere Kraft, $${MU_G}\,m\,g$, um ${s.b.acc} gleichförmig weiterzuziehen.`,
    cards: [C.arten],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, KRAFT_RULES.losreissen)) return null
  return {
    task: {
      ref,
      instruction: 'Reibung: Losreißen',
      note: `${flatLay(s)} ${flatFriction(s)} ${flatAct(s)} und vergrößert die Kraft $F$ langsam. ${G_TEXT} Ab welcher Kraft $F$ rutscht ${s.b.nom} los?`,
      steps,
      cards: [C.arten],
      answerLabel: 'F',
      resultLatex: T`F = ${fq(value, u)}`,
      resultForces: zugResult(s, flatSpec(s), value),
    },
    form: 'rb:1:losreissen',
    substance: subOf(sit.id, s.ni),
  }
}

// Messung mit dem Kraftmesser: F_1 beim Losreißen, F_2 beim gleichförmigen Gleiten (drei gültige Ziffern)
function measured(s: FlatSetup): { F1: number; F2: number; t1: string; t2: string } | null {
  const a = givenForce(s.muH * s.m * G, 3)
  const b = givenForce(s.muG * s.m * G, 3)
  if (forceKind(a.F) !== forceKind(b.F) || b.F >= 0.9 * a.F) return null
  return { F1: a.F, F2: b.F, t1: a.tex, t2: b.tex }
}

function messenTask(c: Ctx, ref: TaskRef, sit: Flat, ask: 'haft' | 'gleit'): PhysCalc | null {
  const s = flatSetup(c, sit)
  const meas = measured(s)
  if (!meas) return null
  const FG = s.m * G
  const haft = ask === 'haft'
  const [Fr, Fo] = haft ? [meas.F1, meas.F2] : [meas.F2, meas.F1]
  const [ir, io] = haft ? ['F_1', 'F_2'] : ['F_2', 'F_1']
  const mu = haft ? MU_H : MU_G
  const value = Fr / FG
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für die ${haft ? 'Haftreibungszahl' : 'Gleitreibungszahl'} $${mu}$?`,
    right: { tex: T`${mu} = \frac{${ir}}{m\,g}`, f: () => value },
    alts: [
      { rule: 'phys-rb-haft-gleit-vertauscht', tex: T`${mu} = \frac{${io}}{m\,g}`, f: () => Fo / FG },
      { rule: 'phys-grav-masse-gewicht', tex: T`${mu} = \frac{${ir}}{m}`, f: () => Fr / s.m },
      { rule: 'phys-rb-mu-kehrwert', tex: T`${mu} = \frac{m\,g}{${ir}}`, f: () => FG / Fr },
    ],
    hint: haft ? 'Kurz vor dem Losrutschen ist die Haftreibung am Höchstwert $\\mu_\\mathrm{H}\\,F_\\mathrm{N}$.' : 'Beim gleichförmigen Gleiten ist die Kraft so groß wie die Gleitreibung $\\mu_\\mathrm{G}\\,F_\\mathrm{N}$.',
    detailed: haft
      ? T`Kurz vor dem Losrutschen hält die Haftreibung mit ihrem Höchstwert dagegen: $F_1 = ${MU_H}\,m\,g$, also $${MU_H} = \frac{F_1}{m\,g}$. Die kleinere Anzeige $F_2$ gehört zum Gleiten.`
      : T`Beim gleichförmigen Gleiten ist die Summe der Kräfte $0$, die Kraft so groß wie die Gleitreibung: $F_2 = ${MU_G}\,m\,g$, also $${MU_G} = \frac{F_2}{m\,g}$. Die größere Anzeige $F_1$ gehört zum Losreißen.`,
    cards: [C.arten],
    forces: flatGiven(s),
  })
  const vs = valueStep(c, {
    id: 'mu',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${mu}$?`,
    sym: mu,
    si: value,
    kind: 'mu',
    wrongs: [...fs.shown, ...massSlip(sit.unit, value, true)],
    free: true,
    hint: 'Masse in Kilogramm; eine Reibungszahl hat keine Einheit.',
    detailed: T`$${mu} = \frac{${ir}}{m\,g} = \frac{${fq(Fr, forceKind(Fr))}}{${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2}} = ${numLatex(value)}$.`,
    cards: [C.arten],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, KRAFT_RULES.messen)) return null
  const spec = flatSpec(s, meas.F1 / FG, meas.F2 / FG)
  return {
    task: {
      ref,
      instruction: 'Reibung: Reibungszahl messen',
      note: `${flatLay(s)} ${flatAct(s)} und vergrößert die Kraft langsam. ${sit.gauge} zeigt kurz vor dem Losrutschen höchstens $F_1 = ${meas.t1}$, danach beim gleichförmigen Gleiten $F_2 = ${meas.t2}$. ${G_TEXT} Wie groß ist die ${haft ? 'Haftreibungszahl' : 'Gleitreibungszahl'} zwischen ${s.b.dat} und ${sit.surface.dat}?`,
      steps,
      cards: [C.arten],
      answerLabel: mu,
      resultLatex: T`${mu} = ${numLatex(value)}`,
      resultForces: zugResult(s, spec, meas.F1),
    },
    form: `rb:1:messen:${ask}`,
    substance: subOf(sit.id, s.ni),
  }
}

// ---------------------------------------------------------------- Vertiefung

function zugkraftTask(c: Ctx, ref: TaskRef, sit: Flat, moves: boolean): PhysCalc | null {
  const s = flatSetup(c, sit)
  const FG = s.m * G
  const max = s.muH * FG
  const gleit = s.muG * FG
  // haftet: über der Gleitreibung (sonst stünde „größer als μ_G m g“ nicht als falscher Schluss da), deutlich unter dem Höchstwert
  const target = moves ? max * (1.15 + 0.4 * c.rng.next()) : gleit * 1.08 + (max * 0.88 - gleit * 1.08) * c.rng.next()
  const g = givenForce(target)
  const F = g.F
  if (moves ? F < 1.12 * max : F <= 1.06 * gleit || F >= 0.9 * max) return null
  const u = forceKind(max)
  const st1 = valueStep(c, {
    id: 'haftmax',
    title: 'Größte Haftreibung',
    question: T`Wie groß ist die größte Haftreibungskraft $${FRH_MAX_TEX}$?`,
    sym: FRH_MAX_TEX,
    si: max,
    kind: u,
    wrongs: [{ rule: 'phys-rol-gleit-statt-haft', value: gleit }, { rule: 'phys-grav-masse-gewicht', value: s.muH * s.m }, ...massSlip(sit.unit, max)],
    hint: T`$${FRH_MAX_TEX} = ${MU_H}\,${FN_TEX}$; auf waagerechtem Boden ist $${FN_TEX} = m\,g$.`,
    detailed: T`$${FRH_MAX_TEX} = ${MU_H}\,m\,g = ${plainLatex(s.muH)} \cdot ${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(max, u)}$.`,
    cards: [C.zug],
    forces: flatGiven(s, F),
  })
  const FT = T`F = ${g.tex}`
  const maxT = T`${FRH_MAX_TEX} = ${fq(max, u)}`
  // „kleiner als die Gewichtskraft“ nur, wo es stimmt (bei Gummi auf Beton ist die Kraft oft größer als m g)
  const belowWeight = F < 0.95 * FG
  const weightWrong = { rule: 'phys-rb-mu-vergessen', content: T`Nein: $${FT}$ ist kleiner als die Gewichtskraft $m\,g = ${fq(FG, forceKind(FG))}$.` }
  const unlimited = { rule: 'phys-rol-haft-unbegrenzt', content: 'Nein: Die Haftreibung wird so groß wie nötig und hält jede Kraft aus.' }
  const always = { rule: 'phys-rb-bewegt-immer', content: `Ja: Jede Kraft setzt ${s.b.acc} in Bewegung, eine kleine nur langsamer.` }
  const wrong = moves
    ? [unlimited, ...(belowWeight ? [weightWrong] : []), always]
    : [always, { rule: 'phys-rol-gleit-statt-haft', content: T`Ja: $${FT}$ ist größer als $${MU_G}\,m\,g = ${fq(gleit, u)}$.` }, belowWeight ? weightWrong : unlimited]
  const st2 = textStep(c, {
    id: 'entscheidung',
    title: `Rutscht ${s.b.pron} los?`,
    question: `Rutscht ${s.b.nom} los?`,
    right: moves ? T`Ja: $${FT}$ ist größer als $${maxT}$.` : T`Nein: $${FT}$ ist kleiner als $${maxT}$.`,
    wrong,
    hint: 'Vergleiche die Kraft mit der größten Haftreibung.',
    detailed: moves
      ? T`Die Haftreibung kann höchstens $${maxT}$ aufbringen. Die Kraft $${FT}$ ist größer: ${cap(s.b.nom)} rutscht los.`
      : T`Die Haftreibung kann bis zu $${maxT}$ aufbringen. Die Kraft $${FT}$ ist kleiner: ${cap(s.b.nom)} bleibt liegen. Dass sie größer als die Gleitreibung ist, zählt nicht; die gilt erst, wenn ${s.b.pron} gleitet.`,
    cards: [C.zug],
    formula: false,
  })
  const value = moves ? gleit : F
  const sym = moves ? FRG_TEX : FRH_TEX
  const st3 = valueStep(c, {
    id: 'reibung',
    title: moves ? 'Gleitreibung' : 'Haftreibung',
    question: T`Wie groß ist die Reibungskraft auf ${s.b.acc}?`,
    sym,
    si: value,
    kind: u,
    wrongs: moves
      ? [{ rule: 'phys-rol-haft-gleich-last', value: F }, { rule: 'phys-rol-haft-gleit', value: max }, { rule: 'phys-grav-masse-gewicht', value: s.muG * s.m }, ...massSlip(sit.unit, value)]
      : [{ rule: 'phys-rol-haft-maximal', value: max }, { rule: 'phys-rol-gleit-statt-haft', value: gleit }, { rule: 'phys-grav-masse-gewicht', value: s.muH * s.m }],
    free: true,
    hint: moves ? T`Gleitet der Körper, ist die Reibung $${MU_G}\,${FN_TEX}$, egal wie stark gezogen wird.` : 'Ruht der Körper, ist die Summe der Kräfte $0$.',
    detailed: moves
      ? T`${cap(s.b.nom)} gleitet: $${FRG_TEX} = ${MU_G}\,m\,g = ${plainLatex(s.muG)} \cdot ${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(value, u)}$. Der Rest des Zugs beschleunigt ${s.b.pronAcc}.`
      : T`${cap(s.b.nom)} ruht, also heben sich die Kraft und die Haftreibung auf: $${FRH_TEX} = F = ${g.tex}$. Der Höchstwert $${maxT}$ wird nicht erreicht.`,
    cards: [C.zug],
  })
  const steps = [st1.step, st2, st3.step]
  if (!usable(steps, c.focus, KRAFT_RULES.zugkraft)) return null
  return {
    task: {
      ref,
      instruction: 'Reibung: Haften oder Gleiten',
      note: `${flatLay(s)} ${flatFriction(s)} ${flatAct(s)} mit der Kraft $${FT}$. ${G_TEXT} Rutscht ${s.b.nom} los? Wie groß ist die Reibungskraft auf ${s.b.acc}?`,
      steps,
      cards: [C.zug],
      answerLabel: sym,
      resultLatex: T`${sym} = ${fq(value, u)}`,
      resultForces: zugResult(s, flatSpec(s), F),
    },
    form: `rb:2:zugkraft:${moves ? 'gleitet' : 'haftet'}`,
    substance: subOf(sit.id, s.ni),
  }
}

function beschleunigenTask(c: Ctx, ref: TaskRef, sit: Flat): PhysCalc | null {
  const s = flatSetup(c, sit)
  const FG = s.m * G
  const max = s.muH * FG
  const g = givenForce(max * (1.25 + 0.55 * c.rng.next()))
  const F = g.F
  if (F < 1.2 * max) return null
  const FR = s.muG * FG
  const u = forceKind(F)
  const st1 = valueStep(c, {
    id: 'reibung',
    title: 'Gleitreibung',
    question: T`Wie groß ist die Gleitreibungskraft $${FRG_TEX}$?`,
    sym: FRG_TEX,
    si: FR,
    kind: u,
    wrongs: [{ rule: 'phys-rol-haft-gleit', value: max }, { rule: 'phys-grav-masse-gewicht', value: s.muG * s.m }, ...massSlip(sit.unit, FR)],
    hint: T`Der Körper gleitet: $${FRG_TEX} = ${MU_G}\,${FN_TEX}$ mit $${FN_TEX} = m\,g$.`,
    detailed: T`$${FRG_TEX} = ${MU_G}\,m\,g = ${plainLatex(s.muG)} \cdot ${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(FR, u)}$.`,
    cards: [C.zug],
    forces: flatGiven(s, F),
  })
  const a = (F - FR) / s.m
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: 'Welche Formel gilt für die Beschleunigung?',
    right: { tex: T`a = \frac{F - ${FRG_TEX}}{m}`, f: () => a },
    alts: [
      { rule: 'phys-rol-reibung-vergessen', tex: T`a = \frac{F}{m}`, f: () => F / s.m },
      { rule: 'phys-rol-reibung-plus', tex: T`a = \frac{F + ${FRG_TEX}}{m}`, f: () => (F + FR) / s.m },
      { rule: 'phys-rb-masse-nicht-geteilt', tex: T`a = F - ${FRG_TEX}`, f: () => F - FR },
    ],
    hint: 'Die resultierende Kraft ist die Kraft $F$ minus die Reibung; sie beschleunigt die Masse.',
    detailed: T`Längs des Bodens zieht $F$ vorwärts, die Gleitreibung bremst: $m\,a = F - ${FRG_TEX}$, also $a = \frac{F - ${FRG_TEX}}{m}$.`,
    cards: [C.zug],
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: [...fs.shown, ...st1.kept.filter((w) => w.rule === 'phys-rol-haft-gleit').map((w) => ({ rule: w.rule, value: (F - w.value) / s.m }))],
    free: true,
    hint: 'Masse in Kilogramm.',
    detailed: T`$a = \frac{F - ${FRG_TEX}}{m} = \frac{${g.tex} - ${fq(FR, u)}}{${kgTex(s.m)}} = ${fq(a, 'm/s^2')}$.`,
    cards: [C.zug],
  })
  const steps = [st1.step, fs.step, vs.step]
  if (!usable(steps, c.focus, KRAFT_RULES.beschleunigen)) return null
  return {
    task: {
      ref,
      instruction: `Reibung: ${sit.push ? 'schieben' : 'ziehen'} und beschleunigen`,
      note: `${flatLay(s)} ${flatFriction(s)} ${flatAct(s)} mit der Kraft $F = ${g.tex}$; ${s.b.nom} rutscht los. ${G_TEXT} Mit welcher Beschleunigung gleitet ${s.b.nom}?`,
      steps,
      cards: [C.zug],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(a, 'm/s^2')}`,
      resultForces: zugResult(s, flatSpec(s), F),
    },
    form: 'rb:2:beschleunigen',
    substance: subOf(sit.id, s.ni),
  }
}

function ausgleitenTask(c: Ctx, ref: TaskRef, sit: Slider, ask: 's' | 't'): PhysCalc | null {
  const ni = c.rng.int(0, sit.names.length - 1)
  const b = sit.names[ni]
  const mv = c.rng.pick(sit.masses)
  const m = mv * UNIT_KG[sit.unit]
  const mu = c.rng.pick(sit.mus)
  const vv = c.rng.pick(sit.speeds)
  const v0 = sit.kmh ? vv / 3.6 : vv
  const vTex = T`$v_0 = ${given(vv, sit.kmh ? 'km/h' : 'm/s')}$`
  const a = mu * G
  const st1 = valueStep(c, {
    id: 'a',
    title: 'Verzögerung',
    question: 'Wie groß ist die Verzögerung durch die Reibung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: [
      { rule: 'phys-rb-masse-nicht-geteilt', value: mu * m * G },
      { rule: 'phys-rb-mu-vergessen', value: G },
      { rule: 'phys-rb-g-vergessen', value: mu },
    ],
    hint: T`Nur die Gleitreibung $${MU_G}\,m\,g$ bremst; nach dem 2. Axiom ist $a = \frac{F}{m}$.`,
    detailed: T`Die Gleitreibung $${MU_G}\,m\,g$ ist die einzige Kraft längs des Bodens: $m\,a = ${MU_G}\,m\,g$. Die Masse kürzt sich: $a = ${MU_G}\,g = ${plainLatex(mu)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(a, 'm/s^2')}$.`,
    cards: [C.bremsen],
    forces: pullFigure({ spec: { m, muH: mu, muG: mu, beta: 0, body: b.nom }, F: 0, stage: 'given', motion: 'brake' }),
  })
  const value = ask === 's' ? (v0 * v0) / (2 * a) : v0 / a
  const carry = st1.kept.map((w) => ({ rule: w.rule, value: ask === 's' ? (v0 * v0) / (2 * w.value) : v0 / w.value }))
  const slips: Wrong[] = sit.kmh ? [{ rule: 'phys-bew-nicht-umgerechnet', value: ask === 's' ? (vv * vv) / (2 * a) : vv / a }] : []
  const st2 = valueStep(c, {
    id: ask,
    title: ask === 's' ? 'Weg' : 'Zeit',
    question: ask === 's' ? 'Wie weit gleitet er bis zum Stillstand?' : 'Wie lange dauert es bis zum Stillstand?',
    sym: ask,
    si: value,
    kind: ask === 's' ? 'm' : 's',
    wrongs: [...(ask === 's' ? [{ rule: 'phys-bew-halb-vergessen', value: (v0 * v0) / a }] : []), ...slips, ...carry],
    free: true,
    hint: ask === 's' ? T`Bremsen bis zum Stillstand: $v_0^2 = 2\,a\,s$; Geschwindigkeit in $\mathrm{m/s}$.` : T`Bremsen bis zum Stillstand: $v_0 = a\,t$; Geschwindigkeit in $\mathrm{m/s}$.`,
    detailed:
      ask === 's'
        ? T`$s = \frac{v_0^2}{2\,a} = \frac{(${given(v0, 'm/s')})^2}{2 \cdot ${fq(a, 'm/s^2')}} = ${fq(value, 'm')}$. Die Masse spielt keine Rolle.`
        : T`$t = \frac{v_0}{a} = \frac{${given(v0, 'm/s')}}{${fq(a, 'm/s^2')}} = ${fq(value, 's')}$. Die Masse spielt keine Rolle.`,
    cards: [C.bremsen],
  })
  const steps = [st1.step, st2.step]
  if (!usable(steps, c.focus, KRAFT_RULES.ausgleiten)) return null
  const spec: PullSpec = { m, muH: mu, muG: mu, beta: 0, body: b.nom }
  return {
    task: {
      ref,
      instruction: 'Reibung: Ausgleiten',
      note: `${sit.start(b, vTex)} ${sit.mass(b, massTex(mv, sit.unit))} Die Gleitreibungszahl zwischen ${b.dat} und ${sit.surface.dat} ist $${MU_G} = ${plainLatex(mu)}$. ${G_TEXT} ${ask === 's' ? `Wie weit gleitet ${b.nom} bis zum Stillstand?` : `Wie lange dauert es, bis ${b.nom} steht?`}`,
      steps,
      cards: [C.bremsen],
      answerLabel: ask,
      resultLatex: T`${ask} = ${fq(value, ask === 's' ? 'm' : 's')}`,
      resultForces: pullFigure({ spec, F: 0, stage: 'done', motion: 'brake', brake: 'gleit' }),
    },
    form: `rb:2:ausgleiten:${ask}`,
    substance: subOf(sit.id, ni),
  }
}

function rollwagenTask(c: Ctx, ref: TaskRef, sit: Roller): PhysCalc | null {
  const w = sit.wagon
  if (!w) return null
  const ni = c.rng.int(0, sit.names.length - 1)
  const b = sit.names[ni]
  const [mw, ml] = [c.rng.pick(w.masses), c.rng.pick(w.loads)]
  const k = UNIT_KG[sit.unit]
  const [mW, mL] = [mw * k, ml * k]
  const mu = c.rng.pick(sit.mus)
  const FN = (mW + mL) * G
  const uN = forceKind(FN)
  const st1 = valueStep(c, {
    id: 'normal',
    title: 'Normalkraft',
    question: T`Wie groß ist die Normalkraft $${FN_TEX}$ auf die Räder?`,
    sym: FN_TEX,
    si: FN,
    kind: uN,
    wrongs: [{ rule: 'phys-rb-masse-vergessen', value: mL * G }, { rule: 'phys-rb-masse-vergessen', value: mW * G }, { rule: 'phys-grav-masse-gewicht', value: mW + mL }, ...massSlip(sit.unit, FN)],
    hint: 'Auf die Räder drückt alles, was rollt: der Wagen und seine Ladung.',
    detailed: T`Die Räder tragen Wagen und Ladung: $${FN_TEX} = (m_\mathrm{W} + m)\,g = (${kgTex(mW)} + ${kgTex(mL)}) \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(FN, uN)}$.`,
    cards: [C.arten],
    forces: pullFigure({ spec: { m: mW + mL, muH: mu, muG: mu, roll: true, beta: 0, push: sit.push, body: b.nom }, F: 0, stage: 'given' }),
  })
  const value = mu * FN
  const u = forceKind(value)
  const st2 = valueStep(c, {
    id: 'kraft',
    title: 'Kraft',
    question: 'Wie groß ist die Kraft $F$, mit der der Wagen gleichförmig rollt, wenn man an ihm zieht oder ihn schiebt?',
    sym: 'F',
    si: value,
    kind: u,
    wrongs: [...st1.kept.map((x) => ({ rule: x.rule, value: mu * x.value })), { rule: 'phys-rb-mu-vergessen', value: FN }],
    free: true,
    hint: T`Gleichförmig: $F = ${MU_R}\,${FN_TEX}$.`,
    detailed: T`Gleichförmig hält die Kraft der Rollreibung das Gleichgewicht: $F = ${MU_R}\,${FN_TEX} = ${plainLatex(mu, 4)} \cdot ${fq(FN, uN)} = ${fq(value, u)}$.`,
    cards: [C.arten],
  })
  const steps = [st1.step, st2.step]
  if (!usable(steps, c.focus, KRAFT_RULES.rollwagen)) return null
  const unitT = sit.unit
  return {
    task: {
      ref,
      instruction: 'Reibung: beladener Wagen',
      note: `${w.prep} ${b.indDat} mit der Masse ${massTex(mw, unitT, T`m_\mathrm{W}`)} ${w.load(massTex(ml, unitT))}. Die Rollreibungszahl ist $${MU_R} = ${plainLatex(mu, 4)}$. ${sit.who} ${sit.verb} ${b.acc} ${sit.how} mit gleichbleibender Geschwindigkeit über ${sit.surface.acc}. ${G_TEXT} Wie groß ist die Kraft $F$?`,
      steps,
      cards: [C.arten],
      answerLabel: 'F',
      resultLatex: T`F = ${fq(value, u)}`,
      resultForces: pullFigure({ spec: { m: mW + mL, muH: mu, muG: mu, roll: true, beta: 0, push: sit.push, kN: u === 'kN', body: b.nom }, F: value, stage: 'done', motion: 'v' }),
    },
    form: 'rb:2:rollwagen',
    substance: subOf(sit.id, ni),
  }
}

// ---------------------------------------------------------------- Klausurniveau

function ruckTask(c: Ctx, ref: TaskRef, sit: Flat): PhysCalc | null {
  const s = flatSetup(c, sit)
  const FG = s.m * G
  const a = (s.muH - s.muG) * G
  if (a < 0.2) return null
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Stelle das 2. Axiom längs des Bodens auf, gleich nachdem ${s.b.nom} losgerutscht ist.`,
    right: T`m\,a = ${MU_H}\,m\,g - ${MU_G}\,m\,g`,
    wrong: [
      { rule: 'phys-rol-reibung-vergessen', content: T`m\,a = ${MU_H}\,m\,g` },
      { rule: 'phys-rol-reibung-plus', content: T`m\,a = ${MU_H}\,m\,g + ${MU_G}\,m\,g` },
      { rule: 'phys-rol-haft-gleit', content: T`m\,a = ${MU_H}\,m\,g - ${MU_H}\,m\,g` },
    ],
    hint: 'Die Kraft bleibt beim Wert des Losreißens; gebremst wird jetzt mit der Gleitreibung.',
    detailed: T`Die Kraft bleibt so groß wie beim Losreißen, $F = ${MU_H}\,m\,g$. Sobald ${s.b.nom} gleitet, bremst nur noch die Gleitreibung $${MU_G}\,m\,g$: $m\,a = ${MU_H}\,m\,g - ${MU_G}\,m\,g$.`,
    cards: [C.zug],
    forces: flatGiven(s),
  })
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: 'Löse allgemein nach der Beschleunigung auf.',
    right: { tex: T`a = (${MU_H} - ${MU_G})\,g`, f: () => a },
    alts: [
      { rule: 'phys-rol-reibung-vergessen', tex: T`a = ${MU_H}\,g`, f: () => s.muH * G },
      { rule: 'phys-rol-reibung-plus', tex: T`a = (${MU_H} + ${MU_G})\,g`, f: () => (s.muH + s.muG) * G },
      { rule: 'phys-rb-masse-nicht-geteilt', tex: T`a = (${MU_H} - ${MU_G})\,m\,g`, f: () => (s.muH - s.muG) * FG },
    ],
    hint: 'Teile durch die Masse; sie steht in jedem Glied.',
    detailed: T`Teilen durch $m$: $a = (${MU_H} - ${MU_G})\,g$. Die Masse kürzt sich: Ein schwerer und ein leichter Körper aus demselben Stoff fahren beim Losreißen gleich stark an.`,
    cards: [C.zug],
  })
  const st3 = grenzStep(
    c,
    {
      question: 'Prüfe die allgemeine Lösung: Was folgt, wenn Haft- und Gleitreibungszahl gleich groß wären?',
      right: 'Dann wäre $a = 0$: Ohne Unterschied würde der Körper nicht schneller.',
      wrong: [T`Dann wäre $a = ${MU_H}\,g$: Ohne Unterschied fiele die Reibung ganz weg.`, 'Dann hinge die Beschleunigung wieder von der Masse ab.', 'Dann würde die Beschleunigung unendlich groß.'],
      detailed: T`Mit $${MU_H} = ${MU_G}$ ist $(${MU_H} - ${MU_G})\,g = 0$. Dass der Körper beim Losreißen plötzlich schneller wird, kommt also nur vom Unterschied der Reibungszahlen; das ist auch die Ursache von Stick-Slip.`,
    },
    C.zug,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: fs.shown,
    free: true,
    hint: 'Die Masse brauchst du nicht.',
    detailed: T`$a = (${plainLatex(s.muH)} - ${plainLatex(s.muG)}) \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(a, 'm/s^2')}$.`,
    cards: [C.zug],
  })
  const steps = [st1, fs.step, st3, vs.step]
  if (!usable(steps, c.focus, KRAFT_RULES.ruck)) return null
  const spec = flatSpec(s)
  return {
    task: {
      ref,
      instruction: 'Reibung: Beschleunigung beim Losreißen',
      note: `${flatLay(s)} ${flatFriction(s)} ${flatAct(s)} und vergrößert die Kraft langsam, bis ${s.b.nom} losrutscht; danach bleibt die Kraft gleich. ${G_TEXT} Mit welcher Beschleunigung setzt sich ${s.b.nom} in Bewegung?`,
      steps,
      cards: [C.zug],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(a, 'm/s^2')}`,
      resultForces: zugResult(s, spec, breakForce(spec) * (1 + 1e-6)),
    },
    form: 'rb:3:ruck',
    substance: subOf(sit.id, s.ni),
  }
}

// Gitter für die Messung im Diagramm: Abstand 1, 2 oder 5 mal eine Zehnerpotenz, F_1 auf der vierten bis neunten Linie
const STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]

function diagrammTask(c: Ctx, ref: TaskRef, sit: Flat, ask: 'haft' | 'gleit' | 'a'): PhysCalc | null {
  const s = flatSetup(c, sit)
  const FG = s.m * G
  const target1 = s.muH * FG
  const step = STEPS.find((d) => target1 / d <= 9.5)
  if (!step) return null
  const k1 = Math.round(target1 / step)
  const k2 = Math.round((s.muG * FG) / step)
  if (k1 < 4 || k2 < 2 || k2 > k1 - 1) return null
  const F1 = k1 * step
  const F2 = k2 * step
  const u = forceKind(F1)
  const spec = flatSpec(s, F1 / FG, F2 / FG)
  const xMax = Math.ceil(1.6 * k1) * step
  const grid = { x: (xMax / step > 12 ? 2 : 1) * step / FACTOR[u], y: step / FACTOR[u] }
  const pull: ForcePull = { spec: { ...spec, kN: u === 'kN' }, F: F1, max: xMax, caption: captionZug(s), grid }
  const read = (id: string, title: string, question: string, sym: string, right: number, other: number): { step: GuidedStep; kept: Wrong[] } =>
    valueStep(c, {
      id,
      title,
      question,
      sym,
      si: right,
      kind: u,
      wrongs: [{ rule: 'phys-rb-haft-gleit-vertauscht', value: other }, { rule: 'phys-rb-zugkraft-abgelesen', value: xMax }],
      hint: T`Die Reibungskraft steht an der senkrechten Achse. Bis zum Losreißen steigt sie mit der Kraft $F$, beim Losreißen fällt sie auf die Gleitreibung.`,
      detailed:
        right === F1
          ? T`Die Reibung wächst mit der Kraft $F$ bis zum Knick oben, dem Höchstwert der Haftreibung: $${FRH_MAX_TEX} = ${fq(F1, u)}$. Danach fällt sie auf die Gleitreibung $${fq(F2, u)}$.`
          : T`Nach dem Losreißen bleibt die Reibung auf der waagerechten Linie, der Gleitreibung: $${FRG_TEX} = ${fq(F2, u)}$. Der höhere Wert $${fq(F1, u)}$ davor ist der Höchstwert der Haftreibung.`,
      cards: [C.zug],
    })
  const tail = `${flatLay(s)} ${flatAct(s)} und vergrößert die Kraft $F$ langsam. Das Diagramm zeigt die gemessene Reibungskraft $F_\\mathrm{R}$ über der Kraft $F$. ${G_TEXT}`
  let steps: GuidedStep[]
  let value: number
  let sym: string
  let resultKind: Kind
  let question: string
  if (ask === 'a') {
    const r1 = read('ablesen', 'Ablesen', T`Wie groß ist die größte Haftreibung $${FRH_MAX_TEX}$?`, FRH_MAX_TEX, F1, F2)
    const r2 = read('ablesen-2', 'Ablesen', T`Wie groß ist die Gleitreibung $${FRG_TEX}$?`, FRG_TEX, F2, F1)
    value = (F1 - F2) / s.m
    const fs = formulaStep(c, {
      id: 'formel',
      title: 'Formel',
      question: 'Die Kraft bleibt ab dem Losreißen gleich. Welche Formel gilt für die Beschleunigung gleich danach?',
      right: { tex: T`a = \frac{${FRH_MAX_TEX} - ${FRG_TEX}}{m}`, f: () => value },
      alts: [
        { rule: 'phys-rol-reibung-vergessen', tex: T`a = \frac{${FRH_MAX_TEX}}{m}`, f: () => F1 / s.m },
        { rule: 'phys-rol-reibung-plus', tex: T`a = \frac{${FRH_MAX_TEX} + ${FRG_TEX}}{m}`, f: () => (F1 + F2) / s.m },
        { rule: 'phys-rb-masse-nicht-geteilt', tex: T`a = ${FRH_MAX_TEX} - ${FRG_TEX}`, f: () => F1 - F2 },
      ],
      hint: 'Die Kraft ist beim Losreißen so groß wie die größte Haftreibung; gebremst wird danach mit der Gleitreibung.',
      detailed: T`Beim Losreißen zieht $F = ${FRH_MAX_TEX}$; gleich danach bremst die Gleitreibung: $m\,a = ${FRH_MAX_TEX} - ${FRG_TEX}$.`,
      cards: [C.zug],
    })
    const vs = valueStep(c, {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: 'Setze ein: Wie groß ist die Beschleunigung?',
      sym: 'a',
      si: value,
      kind: 'm/s^2',
      wrongs: [...fs.shown, ...massSlip(sit.unit, value, true)],
      free: true,
      hint: 'Masse in Kilogramm.',
      detailed: T`$a = \frac{${fq(F1, u)} - ${fq(F2, u)}}{${kgTex(s.m)}} = ${fq(value, 'm/s^2')}$.`,
      cards: [C.zug],
    })
    steps = [r1.step, r2.step, fs.step, vs.step]
    sym = 'a'
    resultKind = 'm/s^2'
    question = `Mit welcher Beschleunigung setzt sich ${s.b.nom} in Bewegung, wenn die Kraft ab dem Losreißen gleich bleibt?`
  } else {
    const haft = ask === 'haft'
    const [Fr, Fo] = haft ? [F1, F2] : [F2, F1]
    const name = haft ? FRH_MAX_TEX : FRG_TEX
    const r = read('ablesen', 'Ablesen', haft ? T`Wie groß ist die größte Haftreibung $${FRH_MAX_TEX}$?` : T`Wie groß ist die Gleitreibung $${FRG_TEX}$?`, name, Fr, Fo)
    sym = haft ? MU_H : MU_G
    value = Fr / FG
    const vs = valueStep(c, {
      id: 'mu',
      title: haft ? 'Haftreibungszahl' : 'Gleitreibungszahl',
      question: T`Wie groß ist $${sym}$?`,
      sym,
      si: value,
      kind: 'mu',
      wrongs: [{ rule: 'phys-rb-haft-gleit-vertauscht', value: Fo / FG }, { rule: 'phys-grav-masse-gewicht', value: Fr / s.m }, { rule: 'phys-rb-mu-kehrwert', value: FG / Fr }, ...massSlip(sit.unit, value, true)],
      free: true,
      hint: T`$${name} = ${sym}\,${FN_TEX}$ mit $${FN_TEX} = m\,g$; Masse in Kilogramm.`,
      detailed: T`$${sym} = \frac{${name}}{m\,g} = \frac{${fq(Fr, u)}}{${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2}} = ${numLatex(value)}$.`,
      cards: [C.zug],
    })
    steps = [r.step, vs.step]
    resultKind = 'mu'
    question = `Wie groß ist die ${haft ? 'Haftreibungszahl' : 'Gleitreibungszahl'} zwischen ${s.b.dat} und ${sit.surface.dat}?`
  }
  if (!usable(steps, c.focus, KRAFT_RULES.diagramm)) return null
  return {
    task: {
      ref,
      instruction: 'Reibung: Messung im Diagramm',
      note: `${tail} ${question}`,
      steps,
      cards: [C.zug],
      answerLabel: sym,
      graph: { ...pullChart(pull, null), caption: T`Gemessene Reibungskraft, während die Kraft $F$ langsam wächst.` },
      resultLatex: T`${sym} = ${valueTex(value, resultKind)}`,
      resultForces: pullResult({ ...pull, F: ask === 'a' ? F1 * (1 + 1e-6) : F1 }),
    },
    form: `rb:3:diagramm:${ask}`,
    substance: subOf(sit.id, s.ni),
  }
}

function absTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const ni = c.rng.int(0, CARS.length - 1)
  const b = CARS[ni]
  const road = c.rng.pick(ROADS)
  const ri = ROADS.indexOf(road)
  const [muH, muG] = c.rng.pick(road.mus)
  const vv = c.rng.pick(road.speeds)
  const v0 = vv / 3.6
  const mt = c.rng.pick(CAR_MASSES)
  const m = mt * 1000
  const sH = (v0 * v0) / (2 * muH * G)
  const sG = (v0 * v0) / (2 * muG * G)
  const value = sG - sH
  const st1 = textStep(c, {
    id: 'verzoegerung',
    title: 'Verzögerungen',
    question: 'Welche Verzögerungen gelten mit und ohne ABS?',
    right: T`Mit ABS $a = ${MU_H}\,g$, blockiert $a = ${MU_G}\,g$: Rollende Räder haften auf der Straße.`,
    wrong: [
      { rule: 'phys-rb-abs-vertauscht', content: T`Mit ABS $a = ${MU_G}\,g$, blockiert $a = ${MU_H}\,g$: Blockierte Räder halten die Straße am festesten.` },
      { rule: 'phys-rb-masse-nicht-geteilt', content: T`Mit ABS $a = ${MU_H}\,m\,g$, blockiert $a = ${MU_G}\,m\,g$: Schwere Autos bremsen stärker.` },
    ],
    hint: 'Rollt ein Rad, ohne zu rutschen, ruht die Stelle des Reifens, die gerade die Straße berührt.',
    detailed: T`Mit ABS rollen die Räder weiter; der Reifen haftet an der Berührstelle, die Reibung kann bis $${MU_H}\,m\,g$ gehen. Blockierte Räder rutschen: Gleitreibung $${MU_G}\,m\,g$. Geteilt durch die Masse: $a = ${MU_H}\,g$ bzw. $a = ${MU_G}\,g$.`,
    cards: [C.bremsen],
    formula: false,
    forces: pullFigure({ spec: { m, muH, muG, roll: true, beta: 0, kN: true, body: b.nom }, F: 0, stage: 'given', motion: 'brake' }),
  })
  const k = (v0 * v0) / (2 * G)
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Wie groß ist der Unterschied $\Delta s$ der Bremswege, allgemein?`,
    right: { tex: T`\Delta s = \frac{v_0^2}{2\,g}\left(\frac{1}{${MU_G}} - \frac{1}{${MU_H}}\right)`, f: () => value },
    alts: [
      { rule: 'phys-rb-kehrwert-differenz', tex: T`\Delta s = \frac{v_0^2}{2\,g\,(${MU_H} - ${MU_G})}`, f: () => k / (muH - muG) },
      { rule: 'phys-bew-halb-vergessen', tex: T`\Delta s = \frac{v_0^2}{g}\left(\frac{1}{${MU_G}} - \frac{1}{${MU_H}}\right)`, f: () => 2 * value },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`\Delta s = \frac{v_0}{2\,g}\left(\frac{1}{${MU_G}} - \frac{1}{${MU_H}}\right)`, f: () => (v0 / (2 * G)) * (1 / muG - 1 / muH) },
    ],
    hint: T`Bremsweg bis zum Stillstand: $s = \frac{v_0^2}{2\,a}$; zieh den kürzeren vom längeren ab.`,
    detailed: T`Mit $s = \frac{v_0^2}{2\,a}$ ist $s_\mathrm{blockiert} = \frac{v_0^2}{2\,${MU_G}\,g}$ und $s_\mathrm{ABS} = \frac{v_0^2}{2\,${MU_H}\,g}$. Der Unterschied: $\Delta s = \frac{v_0^2}{2\,g}\left(\frac{1}{${MU_G}} - \frac{1}{${MU_H}}\right)$.`,
    cards: [C.bremsen],
  })
  const st3 = grenzStep(
    c,
    {
      question: 'Prüfe die allgemeine Lösung: Was folgt, wenn Haft- und Gleitreibungszahl gleich wären?',
      right: T`Dann wäre $\Delta s = 0$: ABS verkürzte den Bremsweg nicht.`,
      wrong: ['Dann wäre der Bremsweg ohne ABS doppelt so lang, weil die Räder rutschen.', T`Dann würde $\Delta s$ unendlich groß.`],
      detailed: T`Mit $${MU_H} = ${MU_G}$ ist $\frac{1}{${MU_G}} - \frac{1}{${MU_H}} = 0$: Der Vorteil von ABS beim Bremsweg kommt nur daher, dass die Haftreibung größer ist als die Gleitreibung. (Dazu bleibt das Auto mit ABS lenkbar.)`,
    },
    C.bremsen,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Um wie viel ist der Bremsweg ohne ABS länger?',
    sym: T`\Delta s`,
    si: value,
    kind: 'm',
    wrongs: [...fs.shown, { rule: 'phys-bew-nicht-umgerechnet', value: value * 3.6 * 3.6 }],
    free: true,
    hint: T`Geschwindigkeit in $\mathrm{m/s}$; die Masse brauchst du nicht.`,
    detailed: T`$v_0 = ${given(vv, 'km/h')} = ${fq(v0, 'm/s')}$: $\Delta s = \frac{(${fq(v0, 'm/s')})^2}{2 \cdot 9{,}81\,\mathrm{m/s^2}}\left(\frac{1}{${plainLatex(muG)}} - \frac{1}{${plainLatex(muH)}}\right) = ${fq(value, 'm')}$.`,
    cards: [C.bremsen],
  })
  const steps = [st1, fs.step, st3, vs.step]
  if (!usable(steps, c.focus, KRAFT_RULES.abs)) return null
  return {
    task: {
      ref,
      instruction: 'Reibung: Bremsen mit und ohne ABS',
      note: `${cap(b.ind)} mit der Masse ${massTex(mt, 't')} fährt mit $v_0 = ${given(vv, 'km/h')}$ auf ${road.text} und bremst voll. Mit ABS rollen die Räder dabei weiter, ohne ABS blockieren sie und rutschen. Zwischen Reifen und Straße ist die Haftreibungszahl $${MU_H} = ${plainLatex(muH)}$, die Gleitreibungszahl $${MU_G} = ${plainLatex(muG)}$; die Reaktionszeit zählt nicht mit. ${G_TEXT} Um wie viel ist der Bremsweg ohne ABS länger?`,
      steps,
      cards: [C.bremsen],
      answerLabel: T`\Delta s`,
      resultLatex: T`\Delta s = ${fq(value, 'm')}`,
      resultNote: T`Mit ABS $s = ${fq(sH, 'm')}$, mit blockierten Rädern $s = ${fq(sG, 'm')}$. Das Bild zeigt das Bremsen mit blockierten Rädern.`,
      resultForces: pullFigure({ spec: { m, muH, muG, roll: true, beta: 0, kN: true, body: b.nom }, F: 0, stage: 'done', motion: 'brake', brake: 'gleit' }),
    },
    form: 'rb:3:abs',
    substance: `abs-${ri}-${ni}`,
  }
}

function kraftTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = KRAFT_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => KRAFT_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as KraftVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as KraftVariant
  switch (variant) {
    case 'gleiten': {
      // Rollreibung nur ohne die Fehler, die sie nicht hat
      const roll = focus === 'phys-rol-haft-gleit' ? false : rng.chance(0.4)
      return roll ? attempt(() => rollTask(c, ref, rng.pick(ROLLERS))) : attempt(() => gleitenTask(c, ref, rng.pick(FLATS)))
    }
    case 'losreissen':
      return attempt(() => losreissenTask(c, ref, rng.pick(FLATS)))
    case 'messen':
      return attempt(() => messenTask(c, ref, rng.pick(GAUGED), rng.pick(['haft', 'gleit'] as const)))
    case 'zugkraft': {
      const onlyMoves = ['phys-rol-haft-unbegrenzt', 'phys-rol-haft-gleich-last', 'phys-rol-haft-gleit', 'phys-kb-masse-nicht-kg']
      const onlyRest = ['phys-rol-haft-maximal']
      const moves = focus && onlyMoves.includes(focus) ? true : focus && onlyRest.includes(focus) ? false : rng.chance(0.5)
      return attempt(() => zugkraftTask(c, ref, rng.pick(FLATS), moves))
    }
    case 'beschleunigen':
      return attempt(() => beschleunigenTask(c, ref, rng.pick(FLATS)))
    case 'ausgleiten': {
      const ask = rng.pick(['s', 't'] as const)
      const sliders = focus === 'phys-bew-nicht-umgerechnet' ? SLIDERS.filter((x) => x.kmh) : SLIDERS
      return attempt(() => ausgleitenTask(c, ref, rng.pick(sliders), focus === 'phys-bew-halb-vergessen' ? 's' : ask))
    }
    case 'rollwagen':
      return attempt(() => rollwagenTask(c, ref, rng.pick(LOADED)))
    case 'ruck':
      return attempt(() => ruckTask(c, ref, rng.pick(FLATS)))
    case 'diagramm': {
      const onlyA = ['phys-rol-reibung-vergessen', 'phys-rol-reibung-plus', 'phys-rb-masse-nicht-geteilt']
      const onlyMu = ['phys-grav-masse-gewicht', 'phys-rb-mu-kehrwert']
      const ask = focus && onlyA.includes(focus) ? 'a' : focus && onlyMu.includes(focus) ? rng.pick(['haft', 'gleit'] as const) : rng.pick(['haft', 'gleit', 'a'] as const)
      return attempt(() => diagrammTask(c, ref, rng.pick(GAUGED), ask))
    }
    case 'abs':
      return attempt(() => absTask(c, ref))
  }
}

// ================================================================ Rechenart „schraeg“ (schräg gezogen oder gedrückt)

type SchraegVariant = 'normal' | 'reibung' | 'beschleunigen' | 'los' | 'gleichfoermig' | 'winkel'
const SCHRAEG_VARIANTS: Readonly<Record<1 | 2 | 3, readonly SchraegVariant[]>> = {
  1: ['normal', 'reibung'],
  2: ['beschleunigen', 'los'],
  3: ['gleichfoermig', 'winkel'],
}
const SCHRAEG_RULES: Readonly<Record<SchraegVariant, readonly string[]>> = {
  normal: ['phys-rb-normal-fest', 'phys-rb-quer-vorzeichen', 'phys-zer-sin-cos'],
  reibung: ['phys-rb-normal-fest', 'phys-rb-quer-vorzeichen', 'phys-zer-sin-cos'],
  beschleunigen: ['phys-rb-normal-fest', 'phys-rb-quer-vorzeichen', 'phys-zer-sin-cos', 'phys-rol-haft-gleit', 'phys-zer-ganze-kraft', 'phys-rol-reibung-vergessen', 'phys-rol-reibung-plus'],
  los: ['phys-rb-normal-fest', 'phys-rb-quer-vorzeichen', 'phys-zer-sin-cos', 'phys-rb-bewegt-immer', 'phys-rol-haft-unbegrenzt', 'phys-rol-gleit-statt-haft', 'phys-rb-mu-vergessen', 'phys-zer-ganze-kraft', 'phys-rol-haft-maximal', 'phys-rol-haft-gleich-last', 'phys-rol-haft-gleit'],
  gleichfoermig: ['phys-rb-normal-fest', 'phys-rb-quer-vorzeichen', 'phys-zer-ganze-kraft', 'phys-zer-sin-cos', 'phys-kb-grenzfall'],
  winkel: ['phys-rb-normal-fest', 'phys-rb-quer-vorzeichen', 'phys-rb-winkel-kehrwert', 'phys-rb-winkel-45', 'phys-rb-winkel-sin', 'phys-zer-bogenmass'],
}
export const SCHRAEG_LEVEL_RULES = levelRules(SCHRAEG_VARIANTS, SCHRAEG_RULES)

type SlantSetup = { readonly sit: Slant; readonly ni: number; readonly b: Noun; readonly m: number; readonly muH: number; readonly muG: number; readonly beta: number }
function slantSetup(c: Ctx, sit: Slant): SlantSetup {
  const ni = c.rng.int(0, sit.names.length - 1)
  const [muH, muG] = c.rng.pick(sit.mus)
  return { sit, ni, b: sit.names[ni], m: c.rng.pick(sit.masses), muH, muG, beta: c.rng.pick(sit.angles) }
}
const betaTex = (s: SlantSetup) => T`$\beta = ${s.beta}^\circ$`
const slantLay = (s: SlantSetup) => s.sit.lay(s.b, massTex(s.m, 'kg'))
const slantFriction = (s: SlantSetup, both: boolean) =>
  both
    ? T`Zwischen ${s.b.dat} und ${s.sit.surface.dat} ist die Haftreibungszahl $${MU_H} = ${plainLatex(s.muH)}$, die Gleitreibungszahl $${MU_G} = ${plainLatex(s.muG)}$.`
    : T`Die Gleitreibungszahl zwischen ${s.b.dat} und ${s.sit.surface.dat} ist $${MU_G} = ${plainLatex(s.muG)}$.`
const slantAct = (s: SlantSetup) => `${s.sit.who} ${s.sit.verb} ${s.b.acc} ${s.sit.how(betaTex(s))}`
// Richtung der Kraft im Bild: gezogen nach oben, gedrückt schräg von oben
const dirOf = (s: SlantSetup) => (s.sit.push ? -s.beta : s.beta)
const slantSpec = (s: SlantSetup, muH = s.muH, muG = s.muG): PullSpec => ({ m: s.m, muH, muG, beta: dirOf(s), push: s.sit.push, kN: false, body: s.b.nom })
const slantGiven = (s: SlantSetup, F = 0) => pullFigure({ spec: slantSpec(s), F, stage: 'given', pullGiven: F > 0 })
const pm = (s: SlantSetup) => (s.sit.push ? '+' : '-')
const mp = (s: SlantSetup) => (s.sit.push ? '-' : '+')
// Normalkraft mit dem Teil der Kraft quer zum Boden: gezogen weniger, gedrückt mehr
const normalOf = (s: SlantSetup, F: number) => s.m * G + (s.sit.push ? 1 : -1) * F * sind(s.beta)
const NORMAL_HINT = 'Zerlege die Kraft: Ihr Teil quer zum Boden ändert, wie stark der Körper auf den Boden drückt.'
const normalDetailed = (s: SlantSetup) =>
  s.sit.push
    ? T`Senkrecht zum Boden heben sich die Kräfte auf. Gedrückt hat die Kraft einen Teil $F\sin\beta$ nach unten; er drückt ${s.b.acc} zusätzlich an den Boden: $${FN_TEX} = m\,g + F\sin\beta$.`
    : T`Senkrecht zum Boden heben sich die Kräfte auf. Gezogen hat die Kraft einen Teil $F\sin\beta$ nach oben; er hebt ${s.b.acc} ein wenig an: $${FN_TEX} = m\,g - F\sin\beta$.`

// Normalkraft als Formel (mit Werten) und ihre typischen Fehler
function normalAlts(s: SlantSetup, F: number): { right: Fx; alts: AltFx[] } {
  const mg = s.m * G
  const sb = F * sind(s.beta)
  const cb = F * cosd(s.beta)
  const k = s.sit.push ? 1 : -1
  return {
    right: { tex: T`${FN_TEX} = m\,g ${pm(s)} F\sin\beta`, f: () => mg + k * sb },
    alts: [
      { rule: 'phys-rb-normal-fest', tex: T`${FN_TEX} = m\,g`, f: () => mg },
      { rule: 'phys-rb-quer-vorzeichen', tex: T`${FN_TEX} = m\,g ${mp(s)} F\sin\beta`, f: () => mg - k * sb },
      { rule: 'phys-zer-sin-cos', tex: T`${FN_TEX} = m\,g ${pm(s)} F\cos\beta`, f: () => mg + k * cb },
    ],
  }
}

// gegebene Kraft: Anteil der Gewichtskraft (gezogen 15 bis 50 %, gedrückt 20 bis 60 %), auf zwei gültige Ziffern
// gegebene Kraft, mit der der Körper gleitet: mindestens so groß wie für gleichförmiges Gleiten nötig (bis 30 % mehr), auf zwei gültige
// Ziffern; null, wenn die Rundung darunter fällt oder der Körper fast abheben würde
function glidingForce(c: Ctx, s: SlantSetup): { readonly F: number; readonly tex: string } | null {
  const k = s.sit.push ? -1 : 1
  const den = cosd(s.beta) + k * s.muG * sind(s.beta)
  if (den < 0.35) return null
  const steady = (s.muG * s.m * G) / den
  const g = givenForce(steady * (1.02 + 0.28 * c.rng.next()))
  if (g.F < steady || normalOf(s, g.F) < 0.3 * s.m * G) return null
  return g
}

function slantNormalTask(c: Ctx, ref: TaskRef, sit: Slant): PhysCalc | null {
  const s = slantSetup(c, sit)
  const g = glidingForce(c, s)
  if (!g) return null
  const { right, alts } = normalAlts(s, g.F)
  const value = right.f()
  const u = forceKind(value)
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für die Normalkraft $${FN_TEX}$?`,
    right,
    alts,
    hint: NORMAL_HINT,
    detailed: normalDetailed(s),
    cards: [C.schraeg],
    forces: slantGiven(s, g.F),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Normalkraft?',
    sym: FN_TEX,
    si: value,
    kind: u,
    wrongs: fs.shown,
    free: true,
    hint: 'Taschenrechner auf Grad.',
    detailed: T`$${FN_TEX} = ${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2} ${pm(s)} ${g.tex} \cdot \sin ${s.beta}^\circ = ${fq(value, u)}$.`,
    cards: [C.schraeg],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, SCHRAEG_RULES.normal)) return null
  return {
    task: {
      ref,
      instruction: sit.push ? 'Reibung: schräg gedrückt' : 'Reibung: schräg gezogen',
      note: `${slantLay(s)} ${slantAct(s)}, mit der Kraft $F = ${g.tex}$; ${s.b.nom} gleitet über ${sit.surface.acc}. ${G_TEXT} Wie groß ist die Normalkraft $${FN_TEX}$ auf ${s.b.acc}?`,
      steps,
      cards: [C.schraeg],
      answerLabel: FN_TEX,
      resultLatex: T`${FN_TEX} = ${fq(value, u)}`,
      resultForces: pullFigure({ spec: slantSpec(s), F: g.F, stage: 'done', motion: 'v' }),
    },
    form: `rb-s:1:normal:${sit.push ? 'drueck' : 'zieh'}`,
    substance: subOf(sit.id, s.ni),
  }
}

function slantFrictionTask(c: Ctx, ref: TaskRef, sit: Slant): PhysCalc | null {
  const s = slantSetup(c, sit)
  const g = glidingForce(c, s)
  if (!g) return null
  const { right, alts } = normalAlts(s, g.F)
  const tail = (tex: string) => tex.replace(T`${FN_TEX} = `, '')
  const value = s.muG * right.f()
  const u = forceKind(value)
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`${cap(s.b.nom)} gleitet. Welche Formel gilt für die Gleitreibungskraft $${FRG_TEX}$?`,
    right: { tex: T`${FRG_TEX} = ${MU_G}\,(${tail(right.tex)})`, f: () => value },
    alts: alts.map((a) => ({ rule: a.rule, tex: a.rule === 'phys-rb-normal-fest' ? T`${FRG_TEX} = ${MU_G}\,m\,g` : T`${FRG_TEX} = ${MU_G}\,(${tail(a.tex)})`, f: () => s.muG * a.f() })),
    hint: T`$${FRG_TEX} = ${MU_G}\,${FN_TEX}$. ${NORMAL_HINT}`,
    detailed: T`${normalDetailed(s)} Damit ist $${FRG_TEX} = ${MU_G}\,${FN_TEX} = ${MU_G}\,(${tail(right.tex)})$.`,
    cards: [C.schraeg],
    forces: slantGiven(s, g.F),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Gleitreibungskraft?',
    sym: FRG_TEX,
    si: value,
    kind: u,
    wrongs: fs.shown,
    free: true,
    hint: 'Taschenrechner auf Grad.',
    detailed: T`$${FRG_TEX} = ${plainLatex(s.muG)} \cdot (${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2} ${pm(s)} ${g.tex} \cdot \sin ${s.beta}^\circ) = ${fq(value, u)}$.`,
    cards: [C.schraeg],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, SCHRAEG_RULES.reibung)) return null
  return {
    task: {
      ref,
      instruction: sit.push ? 'Reibung: schräg gedrückt' : 'Reibung: schräg gezogen',
      note: `${slantLay(s)} ${slantFriction(s, false)} ${slantAct(s)}, mit der Kraft $F = ${g.tex}$; ${s.b.nom} gleitet über ${sit.surface.acc}. ${G_TEXT} Wie groß ist die Gleitreibungskraft $${FRG_TEX}$?`,
      steps,
      cards: [C.schraeg],
      answerLabel: FRG_TEX,
      resultLatex: T`${FRG_TEX} = ${fq(value, u)}`,
      resultForces: pullFigure({ spec: slantSpec(s), F: g.F, stage: 'done', motion: 'v' }),
    },
    form: `rb-s:1:reibung:${sit.push ? 'drueck' : 'zieh'}`,
    substance: subOf(sit.id, s.ni),
  }
}

// Schritt „Normalkraft“ mit Zahlen (Vertiefung)
function normalValueStep(c: Ctx, s: SlantSetup, F: number, Ftex: string, card: string): { step: GuidedStep; kept: Wrong[] } {
  const { right, alts } = normalAlts(s, F)
  const value = right.f()
  const u = forceKind(value)
  return valueStep(c, {
    id: 'normal',
    title: 'Normalkraft',
    question: T`Wie groß ist die Normalkraft $${FN_TEX}$?`,
    sym: FN_TEX,
    si: value,
    kind: u,
    wrongs: alts.map((a) => ({ rule: a.rule, value: a.f() })),
    hint: NORMAL_HINT,
    detailed: T`${normalDetailed(s)} $${FN_TEX} = ${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2} ${pm(s)} ${Ftex} \cdot \sin ${s.beta}^\circ = ${fq(value, u)}$.`,
    cards: [card],
    forces: slantGiven(s, F),
  })
}

function slantAccelTask(c: Ctx, ref: TaskRef, sit: Slant): PhysCalc | null {
  const s = slantSetup(c, sit)
  const spec = slantSpec(s)
  const Fs = breakForce(spec)
  if (!(Fs > 0) || cosd(s.beta) - s.muH * sind(s.beta) < 0.35) return null
  const g = givenForce(Fs * (1.25 + 0.5 * c.rng.next()))
  const F = g.F
  if (F < 1.2 * Fs || normalOf(s, F) < 0.3 * s.m * G) return null
  const FN = normalOf(s, F)
  const Fx = F * cosd(s.beta)
  const st1 = normalValueStep(c, s, F, g.tex, C.schraeg)
  const FR = s.muG * FN
  const u = forceKind(FR)
  const st2 = valueStep(c, {
    id: 'reibung',
    title: 'Gleitreibung',
    question: T`Wie groß ist die Gleitreibungskraft $${FRG_TEX}$?`,
    sym: FRG_TEX,
    si: FR,
    kind: u,
    wrongs: [...st1.kept.map((w) => ({ rule: w.rule, value: s.muG * w.value })), { rule: 'phys-rol-haft-gleit', value: s.muH * FN }],
    hint: T`Der Körper gleitet: $${FRG_TEX} = ${MU_G}\,${FN_TEX}$.`,
    detailed: T`$${FRG_TEX} = ${MU_G}\,${FN_TEX} = ${plainLatex(s.muG)} \cdot ${fq(FN, forceKind(FN))} = ${fq(FR, u)}$.`,
    cards: [C.schraeg],
  })
  const a = (Fx - FR) / s.m
  const st3 = valueStep(c, {
    id: 'a',
    title: 'Beschleunigung',
    question: 'Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: [
      { rule: 'phys-zer-ganze-kraft', value: (F - FR) / s.m },
      { rule: 'phys-rol-reibung-vergessen', value: Fx / s.m },
      { rule: 'phys-rol-reibung-plus', value: (Fx + FR) / s.m },
      ...st2.kept.map((w) => ({ rule: w.rule, value: (Fx - w.value) / s.m })),
    ],
    free: true,
    hint: T`Längs des Bodens zieht nur der Teil $F\cos\beta$; die Gleitreibung bremst.`,
    detailed: T`Längs des Bodens: $m\,a = F\cos\beta - ${FRG_TEX}$, also $a = \frac{${g.tex} \cdot \cos ${s.beta}^\circ - ${fq(FR, u)}}{${kgTex(s.m)}} = ${fq(a, 'm/s^2')}$.`,
    cards: [C.schraeg],
  })
  const steps = [st1.step, st2.step, st3.step]
  if (!usable(steps, c.focus, SCHRAEG_RULES.beschleunigen)) return null
  return {
    task: {
      ref,
      instruction: sit.push ? 'Reibung: schräg gedrückt' : 'Reibung: schräg gezogen',
      note: `${slantLay(s)} ${slantFriction(s, true)} ${slantAct(s)}, mit der Kraft $F = ${g.tex}$; ${s.b.nom} rutscht los. ${G_TEXT} Mit welcher Beschleunigung gleitet ${s.b.nom}?`,
      steps,
      cards: [C.schraeg],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(a, 'm/s^2')}`,
      resultForces: zugResult(s, spec, F),
    },
    form: `rb-s:2:beschleunigen:${sit.push ? 'drueck' : 'zieh'}`,
    substance: subOf(sit.id, s.ni),
  }
}

function slantLosTask(c: Ctx, ref: TaskRef, sit: Slant, moves: boolean): PhysCalc | null {
  const s = slantSetup(c, sit)
  const spec = slantSpec(s)
  const Fs = breakForce(spec)
  if (!(Fs > 0) || cosd(s.beta) - s.muH * sind(s.beta) < 0.35) return null
  const cos = cosd(s.beta)
  // haftet: F cos β zwischen 1,08 μ_G F_N und 0,9 μ_H F_N (gesucht über F, Normalkraft hängt von F ab)
  let target: number
  if (moves) target = Fs * (1.15 + 0.4 * c.rng.next())
  else {
    const k = s.sit.push ? 1 : -1
    // F cos β = q μ F_N = q μ (m g + k F sin β) → F = q μ m g / (cos β − k q μ sin β)
    const at = (q: number, mu: number) => (q * mu * s.m * G) / (cos - k * q * mu * sind(s.beta))
    const lo = at(1.1, s.muG)
    const hi = at(0.88, s.muH)
    if (!(hi > lo)) return null
    target = lo + (hi - lo) * c.rng.next()
  }
  const g = givenForce(target)
  const F = g.F
  const FN = normalOf(s, F)
  const Fx = F * cos
  const max = s.muH * FN
  const gleit = s.muG * FN
  if (moves ? Fx < 1.12 * max : Fx <= 1.06 * gleit || Fx >= 0.9 * max) return null
  if (FN < 0.3 * s.m * G) return null
  const st1 = normalValueStep(c, s, F, g.tex, C.schraeg)
  const uN = forceKind(Math.max(max, Fx))
  const FxT = T`F_x = F\cos\beta = ${fq(Fx, uN)}`
  const maxT = T`${FRH_MAX_TEX} = ${MU_H}\,${FN_TEX} = ${fq(max, uN)}`
  const mg = s.m * G
  const wrong: { rule: string; content: string }[] = []
  if (moves) {
    wrong.push({ rule: 'phys-rol-haft-unbegrenzt', content: 'Nein: Die Haftreibung wird so groß wie nötig und hält jede Kraft aus.' })
    if (!s.sit.push && Fx < 0.95 * s.muH * mg) wrong.push({ rule: 'phys-rb-normal-fest', content: T`Nein: $${FxT}$ ist kleiner als $${MU_H}\,m\,g = ${fq(s.muH * mg, uN)}$.` })
    else if (Fx < 0.95 * mg) wrong.push({ rule: 'phys-rb-mu-vergessen', content: T`Nein: $${FxT}$ ist kleiner als die Gewichtskraft $m\,g = ${fq(mg, forceKind(mg))}$.` })
    wrong.push({ rule: 'phys-rb-bewegt-immer', content: `Ja: Jede Kraft setzt ${s.b.acc} in Bewegung, eine kleine nur langsamer.` })
  } else {
    // zwei falsche „Ja“ (die ganze Kraft verglichen, wo sie über dem Höchstwert liegt, sonst „jede Kraft bewegt“) und ein „Nein“
    wrong.push({ rule: 'phys-rol-gleit-statt-haft', content: T`Ja: $${FxT}$ ist größer als $${MU_G}\,${FN_TEX} = ${fq(gleit, uN)}$.` })
    if (F > 1.06 * max) wrong.push({ rule: 'phys-zer-ganze-kraft', content: T`Ja: $F = ${g.tex}$ ist größer als $${FRH_MAX_TEX} = ${fq(max, uN)}$.` })
    else wrong.push({ rule: 'phys-rb-bewegt-immer', content: `Ja: Jede Kraft setzt ${s.b.acc} in Bewegung, eine kleine nur langsamer.` })
    wrong.push({ rule: 'phys-rol-haft-unbegrenzt', content: 'Nein: Die Haftreibung wird so groß wie nötig und hält jede Kraft aus.' })
  }
  const st2 = textStep(c, {
    id: 'entscheidung',
    title: `Rutscht ${s.b.pron} los?`,
    question: `Rutscht ${s.b.nom} los?`,
    right: moves ? T`Ja: $${FxT}$ ist größer als $${maxT}$.` : T`Nein: $${FxT}$ ist kleiner als $${maxT}$.`,
    wrong,
    hint: T`Vergleiche den Teil der Kraft längs des Bodens mit der größten Haftreibung $${MU_H}\,${FN_TEX}$.`,
    detailed: moves
      ? T`Längs des Bodens zieht $${FxT}$, die Haftreibung schafft höchstens $${maxT}$: ${cap(s.b.nom)} rutscht los.`
      : T`Längs des Bodens zieht $${FxT}$, die Haftreibung schafft bis zu $${maxT}$: ${cap(s.b.nom)} bleibt liegen.`,
    cards: [C.schraeg],
    formula: false,
  })
  const value = moves ? gleit : Fx
  const sym = moves ? FRG_TEX : FRH_TEX
  const u = forceKind(value)
  const st3 = valueStep(c, {
    id: 'reibung',
    title: moves ? 'Gleitreibung' : 'Haftreibung',
    question: T`Wie groß ist die Reibungskraft auf ${s.b.acc}?`,
    sym,
    si: value,
    kind: u,
    wrongs: moves
      ? [{ rule: 'phys-rol-haft-gleich-last', value: Fx }, { rule: 'phys-rol-haft-gleit', value: max }, { rule: 'phys-rb-normal-fest', value: s.muG * mg }]
      : [{ rule: 'phys-zer-ganze-kraft', value: F }, { rule: 'phys-rol-haft-maximal', value: max }, { rule: 'phys-rol-gleit-statt-haft', value: gleit }],
    free: true,
    hint: moves ? T`Gleitet der Körper, ist die Reibung $${MU_G}\,${FN_TEX}$.` : 'Ruht der Körper, ist die Summe der Kräfte längs des Bodens $0$.',
    detailed: moves
      ? T`${cap(s.b.nom)} gleitet: $${FRG_TEX} = ${MU_G}\,${FN_TEX} = ${plainLatex(s.muG)} \cdot ${fq(FN, forceKind(FN))} = ${fq(value, u)}$.`
      : T`${cap(s.b.nom)} ruht: Längs des Bodens heben sich $F\cos\beta$ und die Haftreibung auf, $${FRH_TEX} = F\cos\beta = ${fq(value, u)}$.`,
    cards: [C.schraeg],
  })
  const steps = [st1.step, st2, st3.step]
  if (!usable(steps, c.focus, SCHRAEG_RULES.los)) return null
  return {
    task: {
      ref,
      instruction: sit.push ? 'Reibung: schräg gedrückt' : 'Reibung: schräg gezogen',
      note: `${slantLay(s)} ${slantFriction(s, true)} ${slantAct(s)}, mit der Kraft $F = ${g.tex}$. ${G_TEXT} Rutscht ${s.b.nom} los? Wie groß ist die Reibungskraft auf ${s.b.acc}?`,
      steps,
      cards: [C.schraeg],
      answerLabel: sym,
      resultLatex: T`${sym} = ${fq(value, u)}`,
      resultForces: zugResult(s, spec, F),
    },
    form: `rb-s:2:los:${sit.push ? 'drueck' : 'zieh'}:${moves ? 'gleitet' : 'haftet'}`,
    substance: subOf(sit.id, s.ni),
  }
}

// Kraft für gleichförmiges Gleiten: F cos β = μ_G (m g ∓ F sin β)
function slantSteadyTask(c: Ctx, ref: TaskRef, sit: Slant): PhysCalc | null {
  const s = slantSetup(c, sit)
  const [sin, cos] = [sind(s.beta), cosd(s.beta)]
  const k = s.sit.push ? -1 : 1
  const mg = s.m * G
  const den = cos + k * s.muG * sin
  if (den < 0.35) return null
  const value = (s.muG * mg) / den
  const u = forceKind(value)
  const ansatzRight = T`F\cos\beta = ${MU_G}\,(m\,g ${pm(s)} F\sin\beta)`
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: 'Gleichförmig heißt: Die Kräfte heben sich auf. Welche Gleichung gilt längs des Bodens?',
    right: ansatzRight,
    wrong: [
      { rule: 'phys-rb-normal-fest', content: T`F\cos\beta = ${MU_G}\,m\,g` },
      { rule: 'phys-rb-quer-vorzeichen', content: T`F\cos\beta = ${MU_G}\,(m\,g ${mp(s)} F\sin\beta)` },
      { rule: 'phys-zer-ganze-kraft', content: T`F = ${MU_G}\,(m\,g ${pm(s)} F\sin\beta)` },
    ],
    hint: T`Längs des Bodens: $F\cos\beta = ${FRG_TEX}$. Quer dazu: die Normalkraft mit dem Teil $F\sin\beta$.`,
    detailed: T`Längs des Bodens hält $F\cos\beta$ der Gleitreibung $${MU_G}\,${FN_TEX}$ das Gleichgewicht. ${normalDetailed(s)} Zusammen: $${ansatzRight}$.`,
    cards: [C.schraeg],
    forces: slantGiven(s),
  })
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: 'Löse allgemein nach der Kraft auf.',
    right: { tex: T`F = \frac{${MU_G}\,m\,g}{\cos\beta ${k > 0 ? '+' : '-'} ${MU_G}\sin\beta}`, f: () => value },
    alts: [
      { rule: 'phys-rb-normal-fest', tex: T`F = \frac{${MU_G}\,m\,g}{\cos\beta}`, f: () => (s.muG * mg) / cos },
      { rule: 'phys-rb-quer-vorzeichen', tex: T`F = \frac{${MU_G}\,m\,g}{\cos\beta ${k > 0 ? '-' : '+'} ${MU_G}\sin\beta}`, f: () => (s.muG * mg) / (cos - k * s.muG * sin) },
      { rule: 'phys-zer-sin-cos', tex: T`F = \frac{${MU_G}\,m\,g}{\sin\beta ${k > 0 ? '+' : '-'} ${MU_G}\cos\beta}`, f: () => (s.muG * mg) / (sin + k * s.muG * cos) },
    ],
    hint: T`Bringe alle Glieder mit $F$ auf eine Seite und klammere $F$ aus.`,
    detailed: T`$F\cos\beta ${k > 0 ? '+' : '-'} ${MU_G}\,F\sin\beta = ${MU_G}\,m\,g$, also $F = \frac{${MU_G}\,m\,g}{\cos\beta ${k > 0 ? '+' : '-'} ${MU_G}\sin\beta}$.`,
    cards: [C.schraeg],
  })
  const st3 = grenzStep(
    c,
    {
      question: T`Prüfe die allgemeine Lösung: Was folgt für $\beta = 0$, also eine waagerechte Kraft?`,
      right: T`Dann wäre $F = ${MU_G}\,m\,g$, wie beim waagerechten Ziehen.`,
      wrong: [T`Dann wäre $F = 0$: Ohne Winkel bräuchte man keine Kraft.`, T`Dann wäre $F = m\,g$: Man müsste die ganze Gewichtskraft aufbringen.`],
      detailed: T`Mit $\beta = 0$ ist $\cos\beta = 1$ und $\sin\beta = 0$: $F = ${MU_G}\,m\,g$. Das ist die Gleitreibung auf waagerechtem Boden, wie es sein muss.`,
    },
    C.schraeg,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Kraft?',
    sym: 'F',
    si: value,
    kind: u,
    wrongs: fs.shown,
    free: true,
    hint: 'Taschenrechner auf Grad.',
    detailed: T`$F = \frac{${plainLatex(s.muG)} \cdot ${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2}}{\cos ${s.beta}^\circ ${k > 0 ? '+' : '-'} ${plainLatex(s.muG)} \cdot \sin ${s.beta}^\circ} = ${fq(value, u)}$.`,
    cards: [C.schraeg],
  })
  const steps = [st1, fs.step, st3, vs.step]
  if (!usable(steps, c.focus, SCHRAEG_RULES.gleichfoermig)) return null
  return {
    task: {
      ref,
      instruction: sit.push ? 'Reibung: schräg gedrückt' : 'Reibung: schräg gezogen',
      note: `${slantLay(s)} ${slantFriction(s, false)} ${slantAct(s)}, sodass ${s.b.nom} mit gleichbleibender Geschwindigkeit über ${sit.surface.acc} gleitet. ${G_TEXT} Wie groß ist die Kraft $F$?`,
      steps,
      cards: [C.schraeg],
      answerLabel: 'F',
      resultLatex: T`F = ${fq(value, u)}`,
      resultForces: pullFigure({ spec: slantSpec(s), F: value, stage: 'done', motion: 'v' }),
    },
    form: `rb-s:3:gleichfoermig:${sit.push ? 'drueck' : 'zieh'}`,
    substance: subOf(sit.id, s.ni),
  }
}

// günstigster Winkel zum Ziehen: tan β = μ_G, dann F_min = μ_G m g / √(1 + μ_G²)
function slantAngleTask(c: Ctx, ref: TaskRef, sit: Slant, ask: 'winkel' | 'kraft'): PhysCalc | null {
  const s = slantSetup(c, sit)
  const mu = s.muG
  const mg = s.m * G
  const best = atanD(mu)
  const Fmin = (mu * mg) / (cosd(best) + mu * sind(best))
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Kraft und Winkel',
    question: T`Wie hängt die Kraft für gleichförmiges Gleiten vom Winkel $\beta$ ab?`,
    right: T`F = \frac{${MU_G}\,m\,g}{\cos\beta + ${MU_G}\sin\beta}`,
    wrong: [
      { rule: 'phys-rb-normal-fest', content: T`F = \frac{${MU_G}\,m\,g}{\cos\beta}` },
      { rule: 'phys-rb-quer-vorzeichen', content: T`F = \frac{${MU_G}\,m\,g}{\cos\beta - ${MU_G}\sin\beta}` },
    ],
    hint: T`Längs: $F\cos\beta = ${MU_G}\,${FN_TEX}$; quer: $${FN_TEX} = m\,g - F\sin\beta$.`,
    detailed: T`Aus $F\cos\beta = ${MU_G}\,(m\,g - F\sin\beta)$ folgt $F = \frac{${MU_G}\,m\,g}{\cos\beta + ${MU_G}\sin\beta}$. Ziehen nach oben hat zwei Folgen: Längs zieht nur $F\cos\beta$, dafür wird die Normalkraft und mit ihr die Reibung kleiner.`,
    cards: [C.schraeg],
    forces: pullFigure({ spec: { ...slantSpec(s), beta: 20 }, F: 0, stage: 'given', angleTex: T`\beta` }),
  })
  const fs = formulaStep(c, {
    id: 'bedingung',
    title: 'Bedingung',
    question: T`Die Kraft ist am kleinsten, wo der Nenner $\cos\beta + ${MU_G}\sin\beta$ am größten ist. Welche Bedingung gilt dort?`,
    right: { tex: T`\tan\beta = ${MU_G}`, f: () => best },
    alts: [
      { rule: 'phys-rb-winkel-kehrwert', tex: T`\tan\beta = \frac{1}{${MU_G}}`, f: () => atanD(1 / mu) },
      { rule: 'phys-rb-winkel-45', tex: T`\beta = 45^\circ`, f: () => 45 },
      { rule: 'phys-rb-winkel-sin', tex: T`\sin\beta = ${MU_G}`, f: () => asinD(mu) },
    ],
    hint: T`Leite den Nenner nach $\beta$ ab und setze die Ableitung $0$.`,
    detailed: T`$\frac{\mathrm{d}}{\mathrm{d}\beta}(\cos\beta + ${MU_G}\sin\beta) = -\sin\beta + ${MU_G}\cos\beta = 0$, also $\tan\beta = ${MU_G}$. Je kleiner die Reibungszahl, desto flacher zieht man am besten.`,
    cards: [C.schraeg],
  })
  const st3 = valueStep(c, {
    id: 'winkel',
    title: 'Winkel',
    question: 'Wie groß ist der günstigste Winkel?',
    sym: T`\beta`,
    si: best,
    kind: 'angle',
    wrongs: [...fs.shown, { rule: 'phys-zer-bogenmass', value: Math.atan(mu) }],
    free: ask === 'winkel',
    hint: T`$\beta = \arctan ${MU_G}$; Taschenrechner auf Grad.`,
    detailed: T`$\beta = \arctan ${plainLatex(mu)} = ${angleTex(best)}$.`,
    cards: [C.schraeg],
  })
  const steps: GuidedStep[] = [st1, fs.step, st3.step]
  if (ask === 'kraft') {
    const u = forceKind(Fmin)
    const at = (b: number) => (mu * mg) / (cosd(b) + mu * sind(b))
    const vs = valueStep(c, {
      id: 'kraft',
      title: 'Kleinste Kraft',
      question: 'Wie groß ist die Kraft beim günstigsten Winkel?',
      sym: 'F',
      si: Fmin,
      kind: u,
      wrongs: [
        ...st3.kept.filter((w) => w.rule !== 'phys-zer-bogenmass').map((w) => ({ rule: w.rule, value: at(w.value) })),
        { rule: 'phys-rb-normal-fest', value: (mu * mg) / cosd(best) },
        { rule: 'phys-rb-quer-vorzeichen', value: (mu * mg) / (cosd(best) - mu * sind(best)) },
      ],
      free: true,
      hint: 'Setze den Winkel in die Formel für die Kraft ein.',
      detailed: T`$F = \frac{${plainLatex(mu)} \cdot ${kgTex(s.m)} \cdot 9{,}81\,\mathrm{m/s^2}}{\cos ${angleTex(best)} + ${plainLatex(mu)} \cdot \sin ${angleTex(best)}} = ${fq(Fmin, u)}$, etwas weniger als waagerecht, $${MU_G}\,m\,g = ${fq(mu * mg, u)}$.`,
      cards: [C.schraeg],
    })
    steps.push(vs.step)
  }
  if (!usable(steps, c.focus, SCHRAEG_RULES.winkel)) return null
  const u = forceKind(Fmin)
  return {
    task: {
      ref,
      instruction: 'Reibung: günstigster Winkel',
      note: `${slantLay(s)} ${slantFriction(s, false)} ${s.sit.who} ${s.sit.verb} ${s.b.acc} an einem Seil schräg nach oben, sodass ${s.b.pron} mit gleichbleibender Geschwindigkeit über ${sit.surface.acc} gleitet. ${G_TEXT} ${ask === 'winkel' ? T`Unter welchem Winkel $\beta$ gegen die Waagerechte braucht man die kleinste Kraft?` : 'Wie groß ist die kleinste Kraft, mit der das geht, wenn man den Winkel günstig wählt?'}`,
      steps,
      cards: [C.schraeg],
      answerLabel: ask === 'winkel' ? T`\beta` : 'F',
      resultLatex: ask === 'winkel' ? T`\beta = ${angleTex(best)}` : T`F = ${fq(Fmin, u)}`,
      resultForces: pullFigure({ spec: { ...slantSpec(s), beta: best }, F: Fmin, stage: 'done', motion: 'v', angleTex: angleTex(best) }),
    },
    form: `rb-s:3:winkel:${ask}`,
    substance: subOf(sit.id, s.ni),
  }
}

function schraegTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = SCHRAEG_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => SCHRAEG_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as SchraegVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as SchraegVariant
  switch (variant) {
    case 'normal':
      return attempt(() => slantNormalTask(c, ref, rng.pick(SLANTS)))
    case 'reibung':
      return attempt(() => slantFrictionTask(c, ref, rng.pick(SLANTS)))
    case 'beschleunigen':
      return attempt(() => slantAccelTask(c, ref, rng.pick(SLANTS)))
    case 'los': {
      const onlyMoves = ['phys-rol-haft-unbegrenzt', 'phys-rb-mu-vergessen', 'phys-rol-haft-gleich-last', 'phys-rol-haft-gleit', 'phys-rb-normal-fest']
      const onlyRest = ['phys-rol-gleit-statt-haft', 'phys-zer-ganze-kraft', 'phys-rol-haft-maximal']
      const moves = focus && onlyMoves.includes(focus) ? true : focus && onlyRest.includes(focus) ? false : rng.chance(0.5)
      return attempt(() => slantLosTask(c, ref, rng.pick(SLANTS), moves))
    }
    case 'gleichfoermig':
      return attempt(() => slantSteadyTask(c, ref, rng.pick(SLANTS)))
    case 'winkel': {
      const ask = focus === 'phys-zer-bogenmass' ? 'winkel' : rng.pick(['winkel', 'kraft'] as const)
      return attempt(() => slantAngleTask(c, ref, rng.pick(PULLED), ask))
    }
  }
}

// ================================================================ Rechenarten

export const REIBUNG_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'reibungskraft',
    part: REIBUNG_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([KRAFT_LEVEL_RULES[1], KRAFT_LEVEL_RULES[2], KRAFT_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => kraftTask(level, rng, ref, focus),
    example: (level, rng, sub) => kraftTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'schraeg',
    part: REIBUNG_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([SCHRAEG_LEVEL_RULES[1], SCHRAEG_LEVEL_RULES[2], SCHRAEG_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => schraegTask(level, rng, ref, focus),
    example: (level, rng, sub) => schraegTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
