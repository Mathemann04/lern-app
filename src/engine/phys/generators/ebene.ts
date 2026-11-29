import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type ForceFigure, type SlopeSpec, G } from '../forces.ts'
import { angleTex, shownAngle } from '../forceAdd.ts'
import { numLatex, plainLatex, ratOf, sig3 } from '../gravity.ts'
import { unitTex } from '../motion.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { FH_TEX, FN_TEX, FRG_TEX, FRH_TEX, FS_TEX, cosd, holds, sind, slopeFigure, tand, tiltResult } from '../slope.ts'
import { type Wrong, cap, textChoices } from './gleichfoermig.ts'
import { type PhysCalc, type PhysGenerator, physChoices } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3c-1), Baustein „Schiefe Ebene“ (Id „ebene“; docs/PHYSIK.md, „Kräfte“: schiefe Ebene, Hangabtrieb
// und Normalkraft, Neigung aus Maßen, rutscht der Körper?, Beschleunigung beim Gleiten, Grenzwinkel, zusätzliche Kraft am Hang).
// Zwei Rechenarten, beide auch frei:
// - „hangabtrieb“ (ohne Reibung): Grundlagen Hangabtrieb oder Normalkraft aus m und α, Kraft zum Festhalten oder gleichförmigen
//   Ziehen. Vertiefung Neigung aus Höhe und Länge, Grundseite oder Steigung in Prozent, steilste Neigung für ein Seil, glatte Ebene
//   hinab (Beschleunigung, dann Zeit oder Geschwindigkeit). Klausurniveau Ansatz längs der Ebene, allgemein lösen, Grenzfall,
//   einsetzen: Hinaufziehen mit Beschleunigung, waagerechte Kraft hält den Körper (auch die Normalkraft), Hinaufrollen (Strecke
//   oder Höhe).
// - „rutschen“ (mit Reibung): Grundlagen Grenzwinkel bzw. Haftreibungszahl aus dem Grenzwinkel, Haftreibungskraft auf einen
//   ruhenden Körper. Vertiefung Beschleunigung beim Gleiten, „Rutscht er los?“ mit der Reibungskraft, Zeit oder Geschwindigkeit
//   nach einer Strecke. Klausurniveau Hinaufziehen mit Gleitreibung, angestoßen die Ebene hinauf, Gleitreibungszahl aus einer
//   Messung.
// Bild „Schiefe Ebene“ (phys/slope.ts): in den Schritten nur das Gegebene, beim Ergebnis alle Kräfte und der Regler für die Neigung.

const T = String.raw
export const EBENE_PART = 'ebene'
export const EBENE_CARDS = {
  zerlegen: 'phys-schiefe-ebene',
  neigung: 'phys-neigung',
  reibung: 'phys-ebene-reibung',
  zusatz: 'phys-ebene-zusatzkraft',
} as const
const C = EBENE_CARDS

const G_TEXT = T`Rechne mit $g = 9{,}81\,\mathrm{m/s^2}$.`
const MU_H = T`\mu_\mathrm{H}`
const MU_G = T`\mu_\mathrm{G}`
const A_GRENZ = T`\alpha_\mathrm{grenz}`
const RAD = Math.PI / 180
const asinD = (x: number) => (Math.abs(x) <= 1 ? Math.asin(x) / RAD : NaN)
const acosD = (x: number) => (Math.abs(x) <= 1 ? Math.acos(x) / RAD : NaN)
const atanD = (x: number) => Math.atan(x) / RAD

// ---------------------------------------------------------------- Zahlen und Antworten

type Unit = 'N' | 'kN' | 'm/s^2' | 's' | 'm/s' | 'm'
type Kind = Unit | 'angle' | 'mu'
const FACTOR: Readonly<Record<Unit, number>> = { N: 1, kN: 1000, 'm/s^2': 1, s: 1, 'm/s': 1, m: 1 }
const OPTIONS: Readonly<Record<Unit, readonly string[]>> = {
  N: ['N', 'kN', 'kg'],
  kN: ['kN', 'N', 'kg'],
  'm/s^2': ['m/s^2', 'm/s', 'N'],
  s: ['s', 'min', 'm/s'],
  'm/s': ['m/s', 'km/h', 'm/s^2'],
  m: ['m', 'cm', 'km', 'm/s'],
}
// Winkel als Ergebnis: richtig bis 0,3 % oder 0,1° daneben (wie in „Kräfte addieren und zerlegen“)
const ANGLE_TOLERANCE = { share: 0.003, absolute: 0.1 }
const forceKind = (newton: number): Unit => (newton >= 1e4 ? 'kN' : 'N')
const shownOf = (si: number, k: Kind) => (k === 'angle' ? shownAngle(si) : k === 'mu' ? sig3(si) : sig3(si / FACTOR[k]))
const valueTex = (si: number, k: Kind) => (k === 'angle' ? angleTex(si) : k === 'mu' ? numLatex(si) : T`${numLatex(si / FACTOR[k])}\,${unitTex(k)}`)
// gegebene Zahl, wie sie im Text steht
const given = (x: number, u: string) => T`${plainLatex(x)}\,${unitTex(u)}`
const fq = (si: number, k: Unit) => valueTex(si, k)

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

// Schritt mit einer Zahl: falsche Werte positiv, mindestens 6 % neben der Lösung und 3 % auseinander (an den angezeigten Werten, am
// größeren gemessen); der geübte Fehler kommt zuerst dran. kept: falsche Werte, die als Antwort dastehen (nur sie rechnen weiter)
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

type Grenz = { readonly question: string; readonly right: string; readonly wrong: readonly string[]; readonly detailed: string }
function grenzStep(c: Ctx, g: Grenz, card: string): GuidedStep {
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

// eigene Rückfrage statt des allgemeinen Texts, wo dieser die Antwort nahelegen würde
function withAsked(step: GuidedStep, asked: Readonly<Record<string, { detailed: string; short: string }>>): GuidedStep {
  return { ...step, choices: step.choices.map((ch) => (ch.errorRuleId && asked[ch.errorRuleId] ? { ...ch, whyWrong: asked[ch.errorRuleId] } : ch)) }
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

type Noun = { readonly nom: string; readonly acc: string; readonly dat: string; readonly ind: string; readonly pron: string; readonly pronAcc: string }
const der = (w: string): Noun => ({ nom: `der ${w}`, acc: `den ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, pron: 'er', pronAcc: 'ihn' })
const die = (w: string): Noun => ({ nom: `die ${w}`, acc: `die ${w}`, dat: `der ${w}`, ind: `eine ${w}`, pron: 'sie', pronAcc: 'sie' })
const das = (w: string): Noun => ({ nom: `das ${w}`, acc: `das ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, pron: 'es', pronAcc: 'es' })

// Rampe mit Maßen: Höhe h und Länge l längs der Schräge oder Grundseite b (in m)
type Ramp = { readonly h: number; readonly l?: number; readonly b?: number }

type Sit = {
  readonly id: string
  readonly names: readonly Noun[]
  readonly surface: Noun
  readonly unit: 'g' | 'kg' | 't'
  readonly masses: readonly number[]
  readonly angles: readonly number[]
  // Satz: der Körper mit seiner Masse (m als Formel) auf der Ebene
  readonly lay: (b: Noun, m: string) => string
  readonly up?: string
  readonly down: string
  // Reibungszahlen [Haften, Gleiten]; fehlt: nur ohne Reibung
  readonly mus?: readonly (readonly [number, number])[]
  // ohne Reibung: der Satz dazu und wie sich der Körper bewegt
  readonly smooth?: string
  readonly roll?: 'rollt' | 'gleitet'
  // Länge der Ebene bzw. Strecken in m
  readonly lengths: readonly number[]
  readonly ramps?: readonly Ramp[]
  readonly percents?: readonly number[]
  // Seil parallel zur Ebene (Satzanfang, Nominativ)
  readonly rope?: string
  // eine waagerechte Kraft kann den Körper halten
  readonly push?: boolean
  // die Neigung lässt sich langsam vergrößern (Satz)
  readonly tilts?: string
  // angestoßen die Ebene hinauf (mit Reibung) bzw. hinaufrollen (ohne): Geschwindigkeiten in m/s
  readonly shoves?: readonly number[]
  readonly v0s?: readonly number[]
}

const SITS: readonly Sit[] = [
  {
    id: 'lager',
    names: [die('Holzkiste'), die('Transportkiste'), der('Werkzeugkasten')],
    surface: die('Laderampe'),
    unit: 'kg',
    masses: [15, 20, 25, 30, 40, 50, 60, 80],
    angles: [10, 12, 15, 18, 20, 22, 25, 28, 30, 32, 35],
    lay: (b, m) => `Auf einer Laderampe steht ${b.ind} (${m}).`,
    up: 'die Rampe hinauf',
    down: 'die Rampe hinab',
    mus: [
      [0.5, 0.3],
      [0.55, 0.35],
      [0.6, 0.4],
      [0.45, 0.3],
    ],
    lengths: [2, 2.5, 3, 4, 5],
    ramps: [{ h: 1.2, l: 4 }, { h: 1, l: 3.5 }, { h: 1.5, l: 5 }, { h: 1.2, b: 3.6 }, { h: 0.9, b: 3 }],
    rope: 'Ein Seil parallel zur Rampe',
    tilts: 'Die Neigung der Rampe lässt sich verstellen; man stellt sie langsam steiler.',
    shoves: [1, 1.5, 2, 2.5],
  },
  {
    id: 'labor',
    names: [der('Holzklotz'), der('Quader'), der('Messingklotz')],
    surface: das('Brett'),
    unit: 'g',
    masses: [150, 200, 250, 300, 400, 500, 600],
    angles: [10, 12, 15, 18, 20, 22, 25, 28, 30, 35, 40],
    lay: (b, m) => `Auf einem geneigten Brett liegt ${b.ind} (${m}).`,
    up: 'das Brett hinauf',
    down: 'das Brett hinab',
    mus: [
      [0.5, 0.3],
      [0.45, 0.3],
      [0.6, 0.4],
      [0.4, 0.25],
    ],
    smooth: 'Das Brett ist sehr glatt; Reibung kannst du vernachlässigen.',
    roll: 'gleitet',
    lengths: [0.8, 1, 1.2, 1.5],
    ramps: [{ h: 0.3, l: 1 }, { h: 0.25, l: 0.8 }, { h: 0.4, l: 1.2 }, { h: 0.5, l: 1.5 }, { h: 0.3, b: 0.9 }, { h: 0.25, b: 0.75 }],
    rope: 'Ein Faden parallel zum Brett',
    push: true,
    tilts: 'Man hebt ein Ende des Bretts langsam an.',
    shoves: [1, 1.5, 2, 2.5],
    v0s: [1, 1.5, 2, 2.5],
  },
  {
    id: 'dach',
    names: [der('Dachziegel'), der('Ziegelstein')],
    surface: das('Dach'),
    unit: 'kg',
    masses: [1.5, 2, 2.5, 3, 4],
    angles: [25, 28, 30, 32, 35, 38, 40, 45],
    lay: (b, m) => `Auf einem Dach liegt ${b.ind} (${m}).`,
    down: 'das Dach hinab',
    mus: [
      [0.65, 0.45],
      [0.7, 0.5],
      [0.75, 0.5],
      [0.8, 0.55],
    ],
    lengths: [3, 4, 5, 6],
    ramps: [{ h: 3, b: 4 }, { h: 2.5, b: 3.5 }, { h: 3.5, b: 4.2 }, { h: 2, b: 3 }],
  },
  {
    id: 'rutsche',
    names: [das('Paket'), der('Karton'), das('Päckchen')],
    surface: die('Paketrutsche'),
    unit: 'kg',
    masses: [1, 2, 3, 4, 5, 8, 10, 12],
    angles: [12, 15, 18, 20, 22, 25, 28, 30, 35],
    lay: (b, m) => `Auf einer Paketrutsche liegt ${b.ind} (${m}).`,
    up: 'die Rutsche hinauf',
    down: 'die Rutsche hinab',
    mus: [
      [0.4, 0.25],
      [0.35, 0.2],
      [0.45, 0.3],
    ],
    smooth: 'Die Rutsche ist eine Rollenbahn; Reibung kannst du vernachlässigen.',
    roll: 'rollt',
    lengths: [2, 3, 4, 5, 6],
    ramps: [{ h: 1, l: 3 }, { h: 1.5, l: 4 }, { h: 2, l: 5 }, { h: 1.2, b: 3 }],
    rope: 'Ein Seil parallel zur Rutsche',
    tilts: 'Die Neigung der Rutsche lässt sich verstellen; man stellt sie langsam steiler.',
    shoves: [1, 1.5, 2],
    v0s: [1, 1.5, 2],
  },
  {
    id: 'piste',
    names: [der('Schlitten'), der('Holzschlitten'), der('Rodelschlitten')],
    surface: der('Hang'),
    unit: 'kg',
    masses: [5, 6, 8, 10, 12, 15],
    angles: [8, 10, 12, 14, 16, 18, 20],
    lay: (b, m) => `Auf einem verschneiten Hang steht ${b.ind} (${m}).`,
    up: 'den Hang hinauf',
    down: 'den Hang hinab',
    mus: [
      [0.1, 0.05],
      [0.12, 0.06],
      [0.14, 0.07],
      [0.15, 0.08],
    ],
    lengths: [20, 30, 40, 50, 60],
    rope: 'Ein Seil parallel zum Hang',
    shoves: [2, 3, 4, 5],
  },
  {
    id: 'kipper',
    names: [die('Kiste'), der('Betonblock'), die('Palette mit Steinen')],
    surface: die('Ladefläche'),
    unit: 'kg',
    masses: [200, 300, 400, 500, 600, 800],
    angles: [10, 15, 18, 20, 22, 25, 28, 30, 35],
    lay: (b, m) => `Auf der Ladefläche eines Kippers steht ${b.ind} (${m}).`,
    down: 'die Ladefläche hinab',
    mus: [
      [0.5, 0.35],
      [0.6, 0.4],
      [0.45, 0.3],
      [0.55, 0.4],
    ],
    lengths: [3, 4, 5],
    tilts: 'Der Kipper hebt die Ladefläche langsam an.',
  },
  {
    id: 'werkstatt',
    names: [der('Rollwagen'), der('Werkstattwagen'), der('Transportwagen')],
    surface: die('Auffahrrampe'),
    unit: 'kg',
    masses: [30, 40, 50, 60, 80, 100, 120],
    angles: [6, 8, 10, 12, 15, 18, 20],
    lay: (b, m) => `Auf einer Auffahrrampe steht ${b.ind} (${m}).`,
    up: 'die Rampe hinauf',
    down: 'die Rampe hinab',
    smooth: 'Die Räder laufen leicht; Reibung kannst du vernachlässigen.',
    roll: 'rollt',
    lengths: [2, 2.5, 3, 4],
    ramps: [{ h: 0.4, l: 2 }, { h: 0.5, l: 2.5 }, { h: 0.6, l: 3 }, { h: 0.5, b: 2 }, { h: 0.4, b: 1.6 }],
    rope: 'Ein Seil parallel zur Rampe',
    push: true,
    v0s: [1, 1.5, 2, 2.5, 3],
  },
  {
    id: 'strasse',
    names: [das('Auto'), der('Kleinwagen'), der('Lieferwagen')],
    surface: die('Straße'),
    unit: 't',
    masses: [0.9, 1.1, 1.2, 1.4, 1.6, 2.2],
    angles: [4, 5, 6, 8, 10],
    lay: (b, m) => `Auf einer Bergstraße steht ${b.ind} (${m}).`,
    up: 'die Straße hinauf',
    down: 'die Straße hinab',
    smooth: 'Rollreibung und Luftwiderstand kannst du vernachlässigen.',
    roll: 'rollt',
    lengths: [30, 50, 80, 100],
    percents: [6, 8, 10, 12, 15, 18],
    rope: 'Ein Abschleppseil parallel zur Straße',
    v0s: [4, 5, 6, 8, 10],
  },
  {
    id: 'bahn',
    names: [der('Wagen'), die('Kabine')],
    surface: die('Strecke'),
    unit: 't',
    masses: [2, 2.5, 3, 4, 5],
    angles: [15, 18, 20, 22, 25, 28, 30],
    lay: (b, m) => `Auf der schrägen Strecke einer Standseilbahn steht ${b.ind} (${m}).`,
    up: 'die Strecke hinauf',
    down: 'die Strecke hinab',
    smooth: 'Reibung kannst du vernachlässigen.',
    roll: 'rollt',
    lengths: [100, 150, 200, 300],
    percents: [30, 35, 40, 45, 50, 60],
    rope: 'Das Zugseil parallel zu den Schienen',
  },
  {
    id: 'boot',
    names: [der('Bootsanhänger'), der('Anhänger mit einem Ruderboot')],
    surface: die('Slipanlage'),
    unit: 'kg',
    masses: [250, 300, 400, 500, 600],
    angles: [5, 6, 8, 10, 12],
    lay: (b, m) => `Auf einer Slipanlage am See steht ${b.ind} (${m}).`,
    up: 'die Slipanlage hinauf',
    down: 'die Slipanlage hinab',
    smooth: 'Die Räder rollen leicht; Reibung kannst du vernachlässigen.',
    roll: 'rollt',
    lengths: [8, 10, 12, 15],
    percents: [8, 10, 12, 15],
    rope: 'Das Seil einer Winde',
  },
  {
    id: 'rollstuhl',
    names: [der('Rollstuhl')],
    surface: die('Rampe'),
    unit: 'kg',
    masses: [70, 80, 90, 100, 110],
    angles: [3, 4, 5, 6],
    lay: (b, m) => `Auf einer Rampe steht ${b.ind}, in dem eine Person sitzt; zusammen haben sie ${m}.`,
    up: 'die Rampe hinauf',
    down: 'die Rampe hinab',
    smooth: 'Die Räder rollen leicht; Reibung kannst du vernachlässigen.',
    roll: 'rollt',
    lengths: [3, 5, 6, 8],
    percents: [5, 6, 8],
    v0s: [0.8, 1, 1.2, 1.5],
  },
]

const UNIT_KG: Readonly<Record<'g' | 'kg' | 't', number>> = { g: 0.001, kg: 1, t: 1000 }
// das Seil bzw. der Faden der Situation (für Fragen)
const ropeNoun = (sit: Sit) => (sit.rope?.includes('Faden') ? 'der Faden' : 'das Seil')

type Setup = { readonly sit: Sit; readonly ni: number; readonly b: Noun; readonly m: number; readonly lay: string; readonly alpha: number }
function setup(c: Ctx, sit: Sit, angleOk: (a: number) => boolean = () => true): Setup | null {
  const angles = sit.angles.filter(angleOk)
  if (angles.length === 0) return null
  const ni = c.rng.int(0, sit.names.length - 1)
  const mu = c.rng.pick(sit.masses)
  const b = sit.names[ni]
  return { sit, ni, b, m: mu * UNIT_KG[sit.unit], lay: sit.lay(b, T`$m = ${given(mu, sit.unit)}$`), alpha: c.rng.pick(angles) }
}
const inclineText = (s: Setup) => T`${cap(s.sit.surface.nom)} ist um $\alpha = ${s.alpha}^\circ$ geneigt.`
const kNof = (s: Setup) => forceKind(s.m * G) === 'kN'
const sub = (s: Setup) => `${s.sit.id}-${s.ni}`
// Masse in Gramm oder Tonnen angegeben, aber so eingesetzt (Kraft 1000-mal zu groß bzw. zu klein)
const massSlip = (sit: Sit, value: number): Wrong[] => (sit.unit === 'g' ? [{ rule: 'phys-kb-masse-nicht-kg', value: value * 1000 }] : sit.unit === 't' ? [{ rule: 'phys-kb-masse-nicht-kg', value: value / 1000 }] : [])
// Taschenrechner im Bogenmaß: Winkelfunktion des Gradwerts als Radiant bzw. Umkehrfunktion in Radiant (als Grad gelesen)
const radSin = (alpha: number) => Math.sin(alpha)
const radCos = (alpha: number) => Math.cos(alpha)
const radTan = (alpha: number) => Math.tan(alpha)

const frictionText = (s: Setup, muH: number, muG: number) => T`Zwischen ${s.b.dat} und ${s.sit.surface.dat} ist die Haftreibungszahl $${MU_H} = ${plainLatex(muH)}$, die Gleitreibungszahl $${MU_G} = ${plainLatex(muG)}$.`

function specOf(s: Setup, extra: Partial<SlopeSpec> & Pick<SlopeSpec, 'mode'>): SlopeSpec {
  return { m: s.m, kN: kNof(s), body: s.b.nom, ...extra }
}
const givenFig = (s: Setup, extra: { angleTex?: string; dims?: 'laenge' | 'grund'; alpha?: number } = {}) =>
  slopeFigure({ spec: specOf(s, { mode: 'glatt' }), alpha: extra.alpha ?? s.alpha, stage: 'given', ...(extra.angleTex ? { angleTex: extra.angleTex } : {}), ...(extra.dims ? { dims: extra.dims } : {}) })
const tiltMin = (alpha: number) => Math.max(1, Math.min(5, Math.floor(alpha) - 1))
const tilted = (spec: SlopeSpec, alpha: number, caption: string, max = 50) => tiltResult({ spec, alpha, min: tiltMin(alpha), max, caption })

const CAPTION_GLATT = T`Verschiebe die Neigung: Der Hangabtrieb $${FH_TEX} = m\,g\sin\alpha$ wächst, die Normalkraft $${FN_TEX} = m\,g\cos\alpha$ nimmt ab. Die beiden gestrichelten Teile ergeben zusammen die Gewichtskraft.`
const captionReibung = (muH: number) =>
  T`Verschiebe die Neigung: Bis zum Grenzwinkel $${A_GRENZ} = ${angleTex(atanD(muH))}$ (dort ist $\tan\alpha = ${MU_H}$) hält die Haftreibung dem Hangabtrieb das Gleichgewicht. Darüber rutscht der Körper, und es wirkt die Gleitreibung; „Loslassen“ lässt ihn hinabgleiten.`

// ================================================================ Rechenart „hangabtrieb“ (ohne Reibung)

type HangVariant = 'zerlegen' | 'halten' | 'neigung' | 'steilste' | 'glatt' | 'hinaufziehen' | 'waagerecht' | 'hinaufrollen'
const HANG_VARIANTS: Readonly<Record<1 | 2 | 3, readonly HangVariant[]>> = {
  1: ['zerlegen', 'halten'],
  2: ['neigung', 'steilste', 'glatt'],
  3: ['hinaufziehen', 'waagerecht', 'hinaufrollen'],
}
const HANG_RULES: Readonly<Record<HangVariant, readonly string[]>> = {
  zerlegen: ['phys-se-sin-cos', 'phys-se-ganze-last', 'phys-se-tan', 'phys-se-normal-mg', 'phys-grav-masse-gewicht', 'phys-zer-bogenmass', 'phys-kb-masse-nicht-kg'],
  halten: ['phys-se-sin-cos', 'phys-se-ganze-last', 'phys-se-tan', 'phys-grav-masse-gewicht', 'phys-zer-bogenmass', 'phys-kb-masse-nicht-kg'],
  neigung: ['phys-se-mass-sin-tan', 'phys-se-mass-seiten', 'phys-se-sin-cos', 'phys-se-prozent-grad', 'phys-zer-bogenmass', 'phys-se-ganze-last', 'phys-se-normal-mg', 'phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg'],
  steilste: ['phys-se-sin-cos', 'phys-se-tan', 'phys-zer-bogenmass'],
  glatt: ['phys-se-a-g', 'phys-se-sin-cos', 'phys-se-tan', 'phys-bew-halb-vergessen', 'phys-bew-wurzel-vergessen'],
  hinaufziehen: ['phys-se-hang-vergessen', 'phys-se-ganze-last', 'phys-se-sin-cos', 'phys-kb-grenzfall', 'phys-kb-masse-nicht-kg', 'phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen'],
  waagerecht: ['phys-se-waagerecht-laengs', 'phys-se-sin-cos', 'phys-se-ganze-last', 'phys-se-normal-fest', 'phys-se-normal-mg', 'phys-zer-ganze-kraft', 'phys-kb-masse-nicht-kg'],
  hinaufrollen: ['phys-se-a-g', 'phys-se-sin-cos', 'phys-se-hang-vergessen', 'phys-se-hoehe-strecke', 'phys-bew-halb-vergessen', 'phys-kb-grenzfall'],
}
export const HANG_LEVEL_RULES = levelRules(HANG_VARIANTS, HANG_RULES)

const smoothSits = SITS.filter((s) => s.smooth)
const roughSits = SITS.filter((s) => s.mus)

// ---------------------------------------------------------------- Grundlagen

const ZERLEGEN_HANG = T`Der Hangabtrieb ist der Teil der Gewichtskraft längs der Ebene. Im rechtwinkligen Dreieck aus $F_\mathrm{G}$ und seinen beiden Teilen liegt der Winkel $\alpha$ zwischen $F_\mathrm{G}$ und dem Teil senkrecht zur Ebene; der Hangabtrieb liegt ihm gegenüber: $${FH_TEX} = m\,g\sin\alpha$. Probe: Bei $\alpha = 0$ ist er $0$, bei $90^\circ$ die ganze Gewichtskraft.`
const ZERLEGEN_NORMAL = T`Die Ebene drückt so stark zurück, wie der Körper senkrecht auf sie drückt: $${FN_TEX} = F_{\mathrm{G},\perp} = m\,g\cos\alpha$. Probe: Bei $\alpha = 0$ ist sie $m\,g$, an einer senkrechten Wand ($90^\circ$) $0$.`
const ZERLEGEN_HINT = T`Zerlege die Gewichtskraft in einen Teil längs der Ebene und einen senkrecht dazu. Der Winkel zwischen $F_\mathrm{G}$ und der Senkrechten zur Ebene ist $\alpha$.`

// ruhender Körper: mit Reibung die Haftreibungszahl (und tan α deutlich darunter), sonst der Satz „ohne Reibung“; dazu das Bild
function restOf(c: Ctx, s: Setup): { text: string; spec: SlopeSpec; caption: string } | null {
  if (s.sit.smooth && (!s.sit.mus || c.rng.chance(0.5))) return { text: s.sit.smooth, spec: specOf(s, { mode: 'glatt' }), caption: CAPTION_GLATT }
  const pairs = (s.sit.mus ?? []).filter(([h]) => tand(s.alpha) <= 0.85 * h)
  if (pairs.length === 0) return null
  const [muH, muG] = c.rng.pick(pairs)
  return { text: T`Die Haftreibungszahl ist $${MU_H} = ${plainLatex(muH)}$; ${s.b.nom} rutscht nicht.`, spec: specOf(s, { mode: 'reibung', muH, muG }), caption: captionReibung(muH) }
}

function zerlegenTask(c: Ctx, ref: TaskRef, sit: Sit, ask: 'hang' | 'normal'): PhysCalc | null {
  const s = setup(c, sit)
  if (!s) return null
  const rest = restOf(c, s)
  if (!rest) return null
  const FG = s.m * G
  const [sin, cos, tan] = [sind(s.alpha), cosd(s.alpha), tand(s.alpha)]
  const hang = ask === 'hang'
  const sym = hang ? FH_TEX : FN_TEX
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: hang ? T`Welche Formel gilt für den Hangabtrieb $${FH_TEX}$?` : T`Welche Formel gilt für die Normalkraft $${FN_TEX}$?`,
    right: hang ? { tex: T`${FH_TEX} = m\,g\sin\alpha`, f: () => FG * sin } : { tex: T`${FN_TEX} = m\,g\cos\alpha`, f: () => FG * cos },
    alts: hang
      ? [
          { rule: 'phys-se-sin-cos', tex: T`${FH_TEX} = m\,g\cos\alpha`, f: () => FG * cos },
          { rule: 'phys-se-ganze-last', tex: T`${FH_TEX} = m\,g`, f: () => FG },
          { rule: 'phys-se-tan', tex: T`${FH_TEX} = m\,g\tan\alpha`, f: () => FG * tan },
        ]
      : [
          { rule: 'phys-se-sin-cos', tex: T`${FN_TEX} = m\,g\sin\alpha`, f: () => FG * sin },
          { rule: 'phys-se-normal-mg', tex: T`${FN_TEX} = m\,g`, f: () => FG },
          { rule: 'phys-grav-masse-gewicht', tex: T`${FN_TEX} = m\cos\alpha`, f: () => s.m * cos },
        ],
    hint: ZERLEGEN_HINT,
    detailed: hang ? ZERLEGEN_HANG : ZERLEGEN_NORMAL,
    cards: [C.zerlegen],
    forces: givenFig(s),
  })
  const value = hang ? FG * sin : FG * cos
  const u = forceKind(value)
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: hang ? T`Setze ein: Wie groß ist der Hangabtrieb?` : T`Setze ein: Wie groß ist die Normalkraft?`,
    sym,
    si: value,
    kind: u,
    wrongs: [...fs.shown, { rule: 'phys-grav-masse-gewicht', value: s.m * (hang ? sin : cos) }, { rule: 'phys-zer-bogenmass', value: FG * (hang ? radSin(s.alpha) : radCos(s.alpha)) }, ...massSlip(sit, value)],
    free: true,
    hint: 'Masse in Kilogramm; der Taschenrechner muss auf Grad (DEG) stehen.',
    detailed: T`$${sym} = m\,g${hang ? T`\sin` : T`\cos`}\alpha = ${given(s.m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} \cdot ${hang ? T`\sin` : T`\cos`} ${s.alpha}^\circ = ${fq(value, u)}$.`,
    cards: [C.zerlegen],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, HANG_RULES.zerlegen)) return null
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: Gewichtskraft zerlegen',
      note: `${s.lay} ${inclineText(s)} ${rest.text} ${G_TEXT} ${hang ? T`Wie groß ist der Hangabtrieb $${FH_TEX}$?` : T`Wie groß ist die Normalkraft $${FN_TEX}$ auf ${s.b.acc}?`}`,
      steps,
      cards: [C.zerlegen],
      answerLabel: sym,
      resultLatex: T`${sym} = ${fq(value, u)}`,
      resultForces: tilted(rest.spec, s.alpha, rest.caption),
    },
    form: `se:1:zerlegen:${ask}`,
    substance: sub(s),
  }
}

function haltenTask(c: Ctx, ref: TaskRef, sit: Sit, how: 'fest' | 'hinauf' | 'hinab'): PhysCalc | null {
  if (how !== 'fest' && !sit.rope) return null
  const s = setup(c, sit)
  if (!s) return null
  const FG = s.m * G
  const [sin, cos, tan] = [sind(s.alpha), cosd(s.alpha), tand(s.alpha)]
  const sym = how === 'fest' ? 'F' : FS_TEX
  const story =
    how === 'fest'
      ? ''
      : how === 'hinauf'
        ? T`${sit.rope} zieht ${s.b.acc} mit gleichbleibender Geschwindigkeit ${sit.up}.`
        : T`${sit.rope} hält ${s.b.acc}; ${s.b.nom} ${sit.roll} dabei mit gleichbleibender Geschwindigkeit ${sit.down}.`
  const question = how === 'fest' ? T`Mit welcher Kraft $F$ parallel zur Ebene muss man ${s.b.acc} festhalten?` : T`Mit welcher Kraft $${FS_TEX}$ zieht ${ropeNoun(sit)}?`
  const still = how === 'fest' ? 'Ruht' : 'Bewegt sich'
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für $${sym}$?`,
    right: { tex: T`${sym} = m\,g\sin\alpha`, f: () => FG * sin },
    alts: [
      { rule: 'phys-se-sin-cos', tex: T`${sym} = m\,g\cos\alpha`, f: () => FG * cos },
      { rule: 'phys-se-ganze-last', tex: T`${sym} = m\,g`, f: () => FG },
      { rule: 'phys-se-tan', tex: T`${sym} = m\,g\tan\alpha`, f: () => FG * tan },
    ],
    hint: 'In Ruhe oder bei gleichbleibender Geschwindigkeit ist die Summe der Kräfte längs der Ebene $0$. Welche Kraft zieht längs der Ebene hinab?',
    detailed: T`Längs der Ebene wirken nur der Hangabtrieb (hinab) und $${sym}$ (hinauf); die Normalkraft hebt den anderen Teil der Gewichtskraft auf. ${still === 'Ruht' ? `Ruht ${s.b.nom}` : `Bewegt sich ${s.b.nom} gleichförmig`}, ist die Summe der Kräfte $0$: $${sym} = ${FH_TEX} = m\,g\sin\alpha$.`,
    cards: [C.zerlegen],
    forces: givenFig(s),
  })
  const value = FG * sin
  const u = forceKind(value)
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${sym}$?`,
    sym,
    si: value,
    kind: u,
    wrongs: [...fs.shown, { rule: 'phys-grav-masse-gewicht', value: s.m * sin }, { rule: 'phys-zer-bogenmass', value: FG * radSin(s.alpha) }, ...massSlip(sit, value)],
    free: true,
    hint: 'Masse in Kilogramm; der Taschenrechner muss auf Grad (DEG) stehen.',
    detailed: T`$${sym} = m\,g\sin\alpha = ${given(s.m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} \cdot \sin ${s.alpha}^\circ = ${fq(value, u)}$.`,
    cards: [C.zerlegen],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, HANG_RULES.halten)) return null
  const caption = T`Verschiebe die Neigung: Je steiler die Ebene, desto größer der Hangabtrieb und desto mehr Kraft braucht es längs der Ebene. Ob ${s.b.nom} ruht oder sich gleichförmig bewegt, ist dafür gleich.`
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: Kraft längs der Ebene',
      note: `${s.lay} ${inclineText(s)} ${story ? `${story} ` : ''}${sit.smooth} ${G_TEXT} ${question}`,
      steps,
      cards: [C.zerlegen],
      answerLabel: sym,
      resultLatex: T`${sym} = ${fq(value, u)}`,
      resultForces: tilted(specOf(s, { mode: 'zug', a: 0, muG: 0, still: how === 'fest', down: how === 'hinab', pullTex: sym }), s.alpha, caption),
    },
    form: `se:1:halten:${how}`,
    substance: sub(s),
  }
}

// ---------------------------------------------------------------- Vertiefung

type MeasureKind = 'laenge' | 'grund' | 'prozent'
function neigungTask(c: Ctx, ref: TaskRef, sit: Sit, kind: MeasureKind, ask: 'hang' | 'normal'): PhysCalc | null {
  let ramp: Ramp | null = null
  let p = 0
  if (kind === 'prozent') {
    if (!sit.percents) return null
    p = c.rng.pick(sit.percents)
  } else {
    const ramps = (sit.ramps ?? []).filter((r) => (kind === 'laenge' ? r.l !== undefined : r.b !== undefined))
    if (ramps.length === 0) return null
    ramp = c.rng.pick(ramps)
  }
  const alpha = kind === 'prozent' ? atanD(p / 100) : kind === 'laenge' ? asinD(ramp!.h / ramp!.l!) : atanD(ramp!.h / ramp!.b!)
  const base = setup(c, sit)
  if (!base) return null
  const s: Setup = { ...base, alpha }
  const rest = restOf(c, s)
  if (!rest) return null
  const surf = cap(sit.surface.nom)
  const measure =
    kind === 'prozent'
      ? T`${surf} hat eine Steigung von $p = ${plainLatex(p)}\,\%$.`
      : kind === 'laenge'
        ? T`${surf} ist längs der Schräge $l = ${given(ramp!.l!, 'm')}$ lang und überwindet die Höhe $h = ${given(ramp!.h, 'm')}$.`
        : T`${surf} steigt auf der waagerechten Strecke $b = ${given(ramp!.b!, 'm')}$ um $h = ${given(ramp!.h, 'm')}$ an.`
  const hb = ramp ? ramp.h / (ramp.l ?? ramp.b!) : p / 100
  const formulas: { right: Fx; alts: AltFx[]; detailed: string } =
    kind === 'laenge'
      ? {
          right: { tex: T`\sin\alpha = \frac{h}{l}`, f: () => asinD(hb) },
          alts: [
            { rule: 'phys-se-mass-sin-tan', tex: T`\tan\alpha = \frac{h}{l}`, f: () => atanD(hb) },
            { rule: 'phys-se-mass-seiten', tex: T`\cos\alpha = \frac{h}{l}`, f: () => acosD(hb) },
          ],
          detailed: T`Höhe $h$, Grundseite und Schräge $l$ bilden ein rechtwinkliges Dreieck mit dem rechten Winkel unter dem oberen Ende. Die Höhe liegt dem Winkel $\alpha$ gegenüber, die Schräge ist die längste Seite: $\sin\alpha = \frac{h}{l}$.`,
        }
      : kind === 'grund'
        ? {
            right: { tex: T`\tan\alpha = \frac{h}{b}`, f: () => atanD(hb) },
            alts: [
              { rule: 'phys-se-mass-sin-tan', tex: T`\sin\alpha = \frac{h}{b}`, f: () => asinD(hb) },
              { rule: 'phys-se-mass-seiten', tex: T`\tan\alpha = \frac{b}{h}`, f: () => atanD(1 / hb) },
            ],
            detailed: T`Höhe $h$ und Grundseite $b$ sind die beiden Seiten am rechten Winkel. Die Höhe liegt dem Winkel $\alpha$ gegenüber, die Grundseite liegt an ihm: $\tan\alpha = \frac{h}{b}$.`,
          }
        : {
            right: { tex: T`\tan\alpha = \frac{p}{100\,\%}`, f: () => atanD(hb) },
            alts: [
              { rule: 'phys-se-prozent-grad', tex: T`\alpha = ${plainLatex(p)}^\circ`, f: () => p },
              { rule: 'phys-se-mass-sin-tan', tex: T`\sin\alpha = \frac{p}{100\,\%}`, f: () => asinD(hb) },
              { rule: 'phys-se-mass-seiten', tex: T`\tan\alpha = \frac{100\,\%}{p}`, f: () => atanD(1 / hb) },
            ],
            detailed: T`Eine Steigung von $p$ heißt: auf $100\,\mathrm{m}$ waagerechter Strecke $p$ Meter höher. Höhe durch Grundseite ist der Tangens: $\tan\alpha = \frac{p}{100\,\%}$. Die Prozentzahl ist kein Winkel: $100\,\%$ sind $45^\circ$.`,
          }
  const dims = kind === 'grund' || kind === 'prozent' ? 'grund' : 'laenge'
  const fig = givenFig(s, { angleTex: T`\alpha`, dims })
  const st1 = formulaStep(c, {
    id: 'winkel-formel',
    title: 'Neigungswinkel',
    question: T`Mit welcher Formel bekommst du den Neigungswinkel $\alpha$?`,
    right: formulas.right,
    alts: formulas.alts,
    hint: kind === 'prozent' ? 'Die Steigung in Prozent ist Höhe durch waagerechte Strecke, mal 100 %.' : 'Zeichne das rechtwinklige Dreieck: Welche Seite liegt dem Winkel gegenüber, welche an ihm, welche ist die längste?',
    detailed: formulas.detailed,
    cards: [C.neigung],
    forces: fig,
  })
  const st2 = valueStep(c, {
    id: 'winkel',
    title: 'Winkel ausrechnen',
    question: T`Wie groß ist der Neigungswinkel $\alpha$?`,
    sym: T`\alpha`,
    si: alpha,
    kind: 'angle',
    wrongs: [...st1.shown, { rule: 'phys-zer-bogenmass', value: alpha * RAD }],
    hint: kind === 'laenge' ? T`$\alpha = \arcsin\frac{h}{l}$, Taschenrechner auf Grad (DEG).` : T`$\alpha = \arctan$ des Verhältnisses, Taschenrechner auf Grad (DEG).`,
    detailed: kind === 'laenge' ? T`$\alpha = \arcsin\frac{${given(ramp!.h, 'm')}}{${given(ramp!.l!, 'm')}} = ${angleTex(alpha)}$.` : kind === 'grund' ? T`$\alpha = \arctan\frac{${given(ramp!.h, 'm')}}{${given(ramp!.b!, 'm')}} = ${angleTex(alpha)}$.` : T`$\alpha = \arctan ${plainLatex(p / 100)} = ${angleTex(alpha)}$.`,
    cards: [C.neigung],
  })
  const FG = s.m * G
  const hang = ask === 'hang'
  const sym = hang ? FH_TEX : FN_TEX
  const value = hang ? FG * sind(alpha) : FG * cosd(alpha)
  const u = forceKind(value)
  const comp = (a: number) => (hang ? FG * sind(a) : FG * cosd(a))
  const st3 = valueStep(c, {
    id: 'kraft',
    title: hang ? 'Hangabtrieb' : 'Normalkraft',
    question: hang ? T`Wie groß ist der Hangabtrieb $${FH_TEX}$?` : T`Wie groß ist die Normalkraft $${FN_TEX}$?`,
    sym,
    si: value,
    kind: u,
    wrongs: [
      { rule: 'phys-se-sin-cos', value: hang ? FG * cosd(alpha) : FG * sind(alpha) },
      { rule: hang ? 'phys-se-ganze-last' : 'phys-se-normal-mg', value: FG },
      { rule: 'phys-grav-masse-gewicht', value: s.m * (hang ? sind(alpha) : cosd(alpha)) },
      ...st2.kept.map((w) => ({ rule: w.rule, value: comp(w.value) })),
      ...massSlip(sit, value),
    ],
    free: true,
    hint: hang ? T`$${FH_TEX} = m\,g\sin\alpha$ mit dem Winkel von eben.` : T`$${FN_TEX} = m\,g\cos\alpha$ mit dem Winkel von eben.`,
    detailed: T`$${sym} = m\,g${hang ? T`\sin` : T`\cos`}\alpha = ${given(s.m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} \cdot ${hang ? T`\sin` : T`\cos`} ${angleTex(alpha)} = ${fq(value, u)}$.`,
    cards: [C.zerlegen],
  })
  const steps = [st1.step, st2.step, st3.step]
  if (!usable(steps, c.focus, HANG_RULES.neigung)) return null
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: Neigung aus den Maßen',
      note: `${s.lay} ${measure} ${rest.text} ${G_TEXT} ${hang ? T`Wie groß ist der Hangabtrieb $${FH_TEX}$?` : T`Wie groß ist die Normalkraft $${FN_TEX}$ auf ${s.b.acc}?`}`,
      steps,
      cards: [C.neigung, C.zerlegen],
      answerLabel: sym,
      resultLatex: T`${sym} = ${fq(value, u)}`,
      resultForces: tilted(rest.spec, Number(alpha.toFixed(1)), rest.caption),
    },
    form: `se:2:neigung:${kind}:${ask}`,
    substance: sub(s),
  }
}

function steilsteTask(c: Ctx, ref: TaskRef, sit: Sit): PhysCalc | null {
  if (!sit.rope) return null
  const s = setup(c, sit)
  if (!s) return null
  const rope = ropeNoun(sit)
  const Rope = cap(rope)
  const FG = s.m * G
  const u = forceKind(FG)
  // höchste Kraft des Seils auf zwei gültige Ziffern in der Einheit der Anzeige, so dass die steilste Neigung zu den Neigungen der
  // Situation passt (Zielwinkel s.alpha; eine Bergstraße wird nicht 37° steil)
  const Fmax = Number(((sind(s.alpha) * FG) / FACTOR[u]).toPrecision(2)) * FACTOR[u]
  const ratio = Fmax / FG
  if (ratio <= 0.05 || ratio >= 0.8) return null
  const alpha = asinD(ratio)
  if (alpha < Math.min(...sit.angles) - 1 || alpha > Math.max(...sit.angles) + 1) return null
  const F_MAX = T`F_\mathrm{max}`
  const st1 = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Bei der steilsten Neigung hält ${rope} gerade noch: Welche Formel gilt dann für $\alpha$?`,
    right: { tex: T`\sin\alpha = \frac{${F_MAX}}{m\,g}`, f: () => alpha },
    alts: [
      { rule: 'phys-se-sin-cos', tex: T`\cos\alpha = \frac{${F_MAX}}{m\,g}`, f: () => acosD(ratio) },
      { rule: 'phys-se-tan', tex: T`\tan\alpha = \frac{${F_MAX}}{m\,g}`, f: () => atanD(ratio) },
    ],
    hint: T`${Rope} hält dem Hangabtrieb das Gleichgewicht. Bei der steilsten Neigung ist der Hangabtrieb so groß wie $${F_MAX}$.`,
    detailed: T`${Rope} muss den Hangabtrieb $m\,g\sin\alpha$ halten. Am steilsten wird es, wenn das gerade $${F_MAX}$ ist: $m\,g\sin\alpha = ${F_MAX}$, also $\sin\alpha = \frac{${F_MAX}}{m\,g}$.`,
    cards: [C.neigung],
    forces: givenFig(s, { angleTex: T`\alpha`, alpha: Math.round(alpha) }),
  })
  const vs = valueStep(c, {
    id: 'winkel',
    title: 'Einsetzen',
    question: T`Setze ein: Wie steil darf ${sit.surface.nom} höchstens sein?`,
    sym: T`\alpha`,
    si: alpha,
    kind: 'angle',
    wrongs: [...st1.shown, { rule: 'phys-zer-bogenmass', value: alpha * RAD }],
    free: true,
    hint: T`$\alpha = \arcsin\frac{${F_MAX}}{m\,g}$; Kraft in Newton, Masse in Kilogramm, Taschenrechner auf Grad.`,
    detailed: T`$\alpha = \arcsin\frac{${fq(Fmax, u)}}{${given(s.m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2}} = \arcsin ${numLatex(ratio)} = ${angleTex(alpha)}$.`,
    cards: [C.neigung],
  })
  const steps = [st1.step, vs.step]
  if (!usable(steps, c.focus, HANG_RULES.steilste)) return null
  const caption = T`Verschiebe die Neigung: Bis $\alpha = ${angleTex(alpha)}$ reicht ${rope} mit $${F_MAX} = ${fq(Fmax, u)}$; bei steilerer Ebene müsste es mehr halten.`
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: steilste Neigung',
      note: `${s.lay} ${sit.smooth} ${sit.rope} hält ${s.b.acc} fest und hält selbst höchstens $${F_MAX} = ${fq(Fmax, u)}$ aus. ${G_TEXT} Wie steil darf ${sit.surface.nom} höchstens sein?`,
      steps,
      cards: [C.neigung],
      answerLabel: T`\alpha`,
      resultLatex: T`\alpha = ${angleTex(alpha)}`,
      resultForces: tilted(specOf(s, { mode: 'zug', a: 0, muG: 0, still: true }), Number(alpha.toFixed(1)), caption),
    },
    form: 'se:2:steilste',
    substance: sub(s),
  }
}

function glattTask(c: Ctx, ref: TaskRef, sit: Sit, ask: 'v' | 't'): PhysCalc | null {
  const s = setup(c, sit)
  if (!s) return null
  const l = c.rng.pick(sit.lengths)
  const [sin, cos, tan] = [sind(s.alpha), cosd(s.alpha), tand(s.alpha)]
  const a = G * sin
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Beschleunigung',
    question: T`Welche Formel gilt für die Beschleunigung längs der glatten Ebene?`,
    right: { tex: T`a = g\sin\alpha`, f: () => a },
    alts: [
      { rule: 'phys-se-a-g', tex: 'a = g', f: () => G },
      { rule: 'phys-se-sin-cos', tex: T`a = g\cos\alpha`, f: () => G * cos },
      { rule: 'phys-se-tan', tex: T`a = g\tan\alpha`, f: () => G * tan },
    ],
    hint: 'Längs der Ebene wirkt nur der Hangabtrieb. Teile ihn durch die Masse.',
    detailed: T`Längs der Ebene wirkt nur der Hangabtrieb: $m\,a = m\,g\sin\alpha$. Die Masse kürzt sich: $a = g\sin\alpha$, für jeden Körper gleich.`,
    cards: [C.zerlegen],
    forces: givenFig(s),
  })
  const st2 = valueStep(c, {
    id: 'a',
    title: 'Beschleunigung ausrechnen',
    question: 'Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: fs.shown,
    hint: T`$a = 9{,}81\,\mathrm{m/s^2} \cdot \sin\alpha$.`,
    detailed: T`$a = 9{,}81\,\mathrm{m/s^2} \cdot \sin ${s.alpha}^\circ = ${fq(a, 'm/s^2')}$.`,
    cards: [C.zerlegen],
  })
  const v = Math.sqrt(2 * a * l)
  const t = Math.sqrt((2 * l) / a)
  const st3 =
    ask === 'v'
      ? valueStep(c, {
          id: 'v',
          title: 'Geschwindigkeit',
          question: T`Wie schnell ist ${s.b.nom} nach $l = ${given(l, 'm')}$?`,
          sym: 'v',
          si: v,
          kind: 'm/s',
          wrongs: [{ rule: 'phys-bew-halb-vergessen', value: Math.sqrt(a * l) }, { rule: 'phys-bew-wurzel-vergessen', value: 2 * a * l }, ...st2.kept.map((w) => ({ rule: w.rule, value: Math.sqrt(2 * w.value * l) }))],
          free: true,
          hint: T`Aus der Ruhe gleichmäßig beschleunigt: $v^2 = 2\,a\,l$.`,
          detailed: T`$v = \sqrt{2\,a\,l} = \sqrt{2 \cdot ${fq(a, 'm/s^2')} \cdot ${given(l, 'm')}} = ${fq(v, 'm/s')}$.`,
          cards: [C.zerlegen],
        })
      : valueStep(c, {
          id: 't',
          title: 'Zeit',
          question: T`Wie lange braucht ${s.b.nom} für $l = ${given(l, 'm')}$?`,
          sym: 't',
          si: t,
          kind: 's',
          wrongs: [{ rule: 'phys-bew-halb-vergessen', value: Math.sqrt(l / a) }, { rule: 'phys-bew-wurzel-vergessen', value: (2 * l) / a }, ...st2.kept.map((w) => ({ rule: w.rule, value: Math.sqrt((2 * l) / w.value) }))],
          free: true,
          hint: T`Aus der Ruhe gleichmäßig beschleunigt: $l = \frac{1}{2}\,a\,t^2$.`,
          detailed: T`$t = \sqrt{\frac{2\,l}{a}} = \sqrt{\frac{2 \cdot ${given(l, 'm')}}{${fq(a, 'm/s^2')}}} = ${fq(t, 's')}$.`,
          cards: [C.zerlegen],
        })
  const steps = [fs.step, st2.step, st3.step]
  if (!usable(steps, c.focus, HANG_RULES.glatt)) return null
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: glatt hinab',
      note: `${s.lay} ${inclineText(s)} ${sit.smooth} Man lässt ${s.b.acc} los; ${s.b.pron} ${sit.roll} aus der Ruhe $l = ${given(l, 'm')}$ weit ${sit.down}. ${G_TEXT} ${ask === 'v' ? `Wie schnell ist ${s.b.nom} danach?` : `Wie lange braucht ${s.b.nom} für diese Strecke?`}`,
      steps,
      cards: [C.zerlegen],
      answerLabel: ask,
      resultLatex: ask === 'v' ? T`v = ${fq(v, 'm/s')}` : T`t = ${fq(t, 's')}`,
      resultForces: tilted(specOf(s, { mode: 'glatt' }), s.alpha, CAPTION_GLATT),
    },
    form: `se:2:glatt:${ask}`,
    substance: sub(s),
  }
}

// ---------------------------------------------------------------- Klausurniveau

const ACCELS = [0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5]

function hinaufziehenTask(c: Ctx, ref: TaskRef, sit: Sit, given2: 'a' | 'vs'): PhysCalc | null {
  if (!sit.rope || !sit.up) return null
  const s = setup(c, sit)
  if (!s) return null
  const rope = ropeNoun(sit)
  const Rope = cap(rope)
  const [sin, cos] = [sind(s.alpha), cosd(s.alpha)]
  const steps: GuidedStep[] = []
  let a: number
  let accelWrongs: Wrong[] = []
  let story: string
  if (given2 === 'a') {
    a = c.rng.pick(ACCELS)
    story = T`${sit.rope} zieht ${s.b.acc} aus der Ruhe mit der Beschleunigung $a = ${given(a, 'm/s^2')}$ ${sit.up}.`
  } else {
    const d = c.rng.pick(sit.lengths)
    const v = Number(Math.sqrt(2 * c.rng.pick(ACCELS) * d).toFixed(1))
    a = (v * v) / (2 * d)
    if (v < 0.5 || a < 0.1 || a > 2) return null
    story = T`${sit.rope} zieht ${s.b.acc} aus der Ruhe gleichmäßig beschleunigt ${sit.up}; nach $s = ${given(d, 'm')}$ ist ${s.b.nom} $v = ${given(v, 'm/s')}$ schnell.`
    const st0 = valueStep(c, {
      id: 'a',
      title: 'Beschleunigung',
      question: 'Wie groß ist die Beschleunigung?',
      sym: 'a',
      si: a,
      kind: 'm/s^2',
      wrongs: [
        { rule: 'phys-bew-halb-vergessen', value: (v * v) / d },
        { rule: 'phys-bew-quadrat-vergessen', value: v / (2 * d) },
      ],
      hint: T`Aus der Ruhe gleichmäßig beschleunigt: $v^2 = 2\,a\,s$.`,
      detailed: T`$a = \frac{v^2}{2\,s} = \frac{(${given(v, 'm/s')})^2}{2 \cdot ${given(d, 'm')}} = ${fq(a, 'm/s^2')}$.`,
      cards: [C.zusatz],
      forces: givenFig(s),
    })
    steps.push(st0.step)
    accelWrongs = st0.kept
  }
  const ansatz = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz längs der Ebene',
    question: 'Schneide den Körper frei und stelle das 2. Axiom längs der Ebene auf (Achse die Ebene hinauf). Welche Gleichung stimmt?',
    right: T`m\,a = ${FS_TEX} - m\,g\sin\alpha`,
    wrong: [
      { rule: 'phys-se-hang-vergessen', content: T`m\,a = ${FS_TEX}` },
      { rule: 'phys-se-ganze-last', content: T`m\,a = ${FS_TEX} - m\,g` },
      { rule: 'phys-se-sin-cos', content: T`m\,a = ${FS_TEX} - m\,g\cos\alpha` },
    ],
    hint: `Längs der Ebene ziehen ${rope} hinauf und der Hangabtrieb hinab. Die Normalkraft und der andere Teil der Gewichtskraft stehen senkrecht dazu.`,
    detailed: T`Längs der Ebene wirken die Seilkraft (hinauf) und der Hangabtrieb $m\,g\sin\alpha$ (hinab). Ihre Differenz beschleunigt: $m\,a = ${FS_TEX} - m\,g\sin\alpha$.`,
    cards: [C.zusatz],
    ...(steps.length === 0 ? { forces: givenFig(s) } : {}),
  })
  const gc = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein nach $${FS_TEX}$ auf:`,
    right: { tex: T`${FS_TEX} = m\,(a + g\sin\alpha)`, f: () => s.m * (a + G * sin) },
    alts: [
      { rule: 'phys-se-hang-vergessen', tex: T`${FS_TEX} = m\,a`, f: () => s.m * a },
      { rule: 'phys-se-ganze-last', tex: T`${FS_TEX} = m\,(a + g)`, f: () => s.m * (a + G) },
      { rule: 'phys-se-sin-cos', tex: T`${FS_TEX} = m\,(a + g\cos\alpha)`, f: () => s.m * (a + G * cos) },
    ],
    hint: 'Bringe den Hangabtrieb auf die andere Seite und klammere die Masse aus.',
    detailed: T`$${FS_TEX} = m\,a + m\,g\sin\alpha = m\,(a + g\sin\alpha)$.`,
    cards: [C.zusatz],
  })
  const flat = c.rng.chance(0.5)
  const grenz = grenzStep(
    c,
    flat
      ? {
          question: T`Prüfe die allgemeine Lösung: Was folgt aus ihr für eine waagerechte Ebene ($\alpha = 0$)?`,
          right: T`$${FS_TEX} = m\,a$: Auf glattem, waagerechtem Boden muss ${rope} nur beschleunigen.`,
          wrong: [T`$${FS_TEX} = m\,(a + g)$: ${Rope} trägt dann auch die ganze Gewichtskraft.`, T`$${FS_TEX} = 0$: Auf waagerechtem Boden braucht man keine Kraft.`],
          detailed: T`Mit $\sin 0 = 0$ bleibt $${FS_TEX} = m\,a$, genau das 2. Axiom auf glattem Boden. Das passt.`,
        }
      : {
          question: T`Prüfe die allgemeine Lösung: Was folgt aus ihr für eine senkrechte Wand ($\alpha = 90^\circ$)?`,
          right: T`$${FS_TEX} = m\,(a + g)$: ${Rope} hebt ${s.b.acc} senkrecht, wie ein Kran.`,
          wrong: [T`$${FS_TEX} = m\,a$: Längs einer senkrechten Wand wirkt keine Gewichtskraft.`, T`$${FS_TEX} = m\,g$: Beim senkrechten Heben zählt nur die Gewichtskraft.`],
          detailed: T`Mit $\sin 90^\circ = 1$ wird $${FS_TEX} = m\,(a + g)$: ${Rope} muss die ganze Gewichtskraft tragen und zusätzlich beschleunigen, wie beim Heben mit einem Kran. Das passt.`,
        },
    C.zusatz,
  )
  const FS = s.m * (a + G * sin)
  const u = forceKind(FS)
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Seilkraft $${FS_TEX}$?`,
    sym: FS_TEX,
    si: FS,
    kind: u,
    wrongs: [...gc.shown, ...accelWrongs.map((w) => ({ rule: w.rule, value: s.m * (w.value + G * sin) })), ...massSlip(sit, FS)],
    free: true,
    hint: 'Masse in Kilogramm, Taschenrechner auf Grad.',
    detailed: T`$${FS_TEX} = ${given(s.m, 'kg')} \cdot (${fq(a, 'm/s^2')} + 9{,}81\,\mathrm{m/s^2} \cdot \sin ${s.alpha}^\circ) = ${fq(FS, u)}$.`,
    cards: [C.zusatz],
  })
  steps.push(ansatz, gc.step, grenz, vs.step)
  if (!usable(steps, c.focus, HANG_RULES.hinaufziehen)) return null
  const caption = T`Verschiebe die Neigung: ${Rope} muss den Hangabtrieb halten und zusätzlich $m\,a$ aufbringen; je steiler, desto mehr.`
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: hinaufziehen',
      note: `${s.lay} ${inclineText(s)} ${story} ${sit.smooth} ${G_TEXT} Löse erst allgemein: Mit welcher Kraft $${FS_TEX}$ zieht ${ropeNoun(sit)}?`,
      steps,
      cards: [C.zusatz],
      answerLabel: FS_TEX,
      resultLatex: T`${FS_TEX} = ${fq(FS, u)}`,
      resultForces: tilted(specOf(s, { mode: 'zug', a, muG: 0 }), s.alpha, caption),
    },
    form: `se:3:hinaufziehen:${given2}`,
    substance: sub(s),
  }
}

function waagerechtTask(c: Ctx, ref: TaskRef, sit: Sit, ask: 'f' | 'n'): PhysCalc | null {
  if (!sit.push) return null
  const s = setup(c, sit, (a) => a <= 40)
  if (!s) return null
  const FG = s.m * G
  const [sin, cos, tan] = [sind(s.alpha), cosd(s.alpha), tand(s.alpha)]
  const ansatz = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz längs der Ebene',
    question: 'Zerlege alle Kräfte längs der Ebene und senkrecht dazu. Welche Gleichung gilt längs der Ebene?',
    right: T`F\cos\alpha = m\,g\sin\alpha`,
    wrong: [
      { rule: 'phys-se-waagerecht-laengs', content: T`F = m\,g\sin\alpha` },
      { rule: 'phys-se-sin-cos', content: T`F\sin\alpha = m\,g\cos\alpha` },
      { rule: 'phys-se-ganze-last', content: T`F = m\,g` },
    ],
    hint: T`Zerlege auch $F$: Nur ihr Teil längs der Ebene hält dem Hangabtrieb das Gleichgewicht.`,
    detailed: T`Die waagerechte Kraft $F$ schließt mit der Ebene den Winkel $\alpha$ ein; ihr Teil längs der Ebene ist $F\cos\alpha$ (hinauf). Er hält dem Hangabtrieb $m\,g\sin\alpha$ das Gleichgewicht: $F\cos\alpha = m\,g\sin\alpha$.`,
    cards: [C.zusatz],
    forces: givenFig(s),
  })
  const F = FG * tan
  const fu = forceKind(F)
  const stF = valueStep(c, {
    id: 'kraft',
    title: ask === 'f' ? 'Einsetzen' : 'Waagerechte Kraft',
    question: T`Wie groß ist die waagerechte Kraft $F$?`,
    sym: 'F',
    si: F,
    kind: fu,
    wrongs: [
      { rule: 'phys-se-waagerecht-laengs', value: FG * sin },
      { rule: 'phys-se-sin-cos', value: FG / tan },
      { rule: 'phys-se-ganze-last', value: FG },
      ...massSlip(sit, F),
    ],
    free: ask === 'f',
    hint: T`Aus $F\cos\alpha = m\,g\sin\alpha$ folgt $F = m\,g\tan\alpha$.`,
    detailed: T`$F = m\,g\,\frac{\sin\alpha}{\cos\alpha} = m\,g\tan\alpha = ${given(s.m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} \cdot \tan ${s.alpha}^\circ = ${fq(F, fu)}$.`,
    cards: [C.zusatz],
  })
  const steps: GuidedStep[] = [ansatz, stF.step]
  let result = T`F = ${fq(F, fu)}`
  let label = 'F'
  if (ask === 'n') {
    const FN = FG / cos
    const nu = forceKind(FN)
    const nf = formulaStep(c, {
      id: 'normal-formel',
      title: 'Normalkraft',
      question: 'Welche Gleichung gilt senkrecht zur Ebene?',
      right: { tex: T`${FN_TEX} = m\,g\cos\alpha + F\sin\alpha`, f: () => FN },
      alts: [
        { rule: 'phys-se-normal-fest', tex: T`${FN_TEX} = m\,g\cos\alpha`, f: () => FG * cos },
        { rule: 'phys-se-normal-mg', tex: T`${FN_TEX} = m\,g`, f: () => FG },
        { rule: 'phys-zer-ganze-kraft', tex: T`${FN_TEX} = m\,g\cos\alpha + F`, f: () => FG * cos + F },
      ],
      hint: T`Auch $F$ hat einen Teil senkrecht zur Ebene: Er drückt den Körper zusätzlich auf die Ebene.`,
      detailed: T`Senkrecht zur Ebene drücken $F_{\mathrm{G},\perp} = m\,g\cos\alpha$ und der Teil $F\sin\alpha$ der waagerechten Kraft den Körper auf die Ebene; die Normalkraft hält beiden das Gleichgewicht: $${FN_TEX} = m\,g\cos\alpha + F\sin\alpha$.`,
      cards: [C.zusatz],
    })
    const stN = valueStep(c, {
      id: 'normal',
      title: 'Einsetzen',
      question: T`Setze ein: Wie groß ist die Normalkraft $${FN_TEX}$?`,
      sym: FN_TEX,
      si: FN,
      kind: nu,
      wrongs: [...nf.shown, ...stF.kept.filter((w) => w.rule !== 'phys-kb-masse-nicht-kg').map((w) => ({ rule: w.rule, value: FG * cos + w.value * sin })), ...massSlip(sit, FN)],
      free: true,
      hint: T`Mit $F$ von eben; es kommt $\frac{m\,g}{\cos\alpha}$ heraus.`,
      detailed: T`$${FN_TEX} = m\,g\cos\alpha + F\sin\alpha = m\,g\left(\cos\alpha + \frac{\sin^2\alpha}{\cos\alpha}\right) = \frac{m\,g}{\cos\alpha} = ${fq(FN, nu)}$.`,
      cards: [C.zusatz],
    })
    steps.push(nf.step, stN.step)
    result = T`${FN_TEX} = ${fq(FN, nu)}`
    label = FN_TEX
  }
  if (!usable(steps, c.focus, HANG_RULES.waagerecht)) return null
  const caption = T`Verschiebe die Neigung: Die waagerechte Kraft wächst mit $\tan\alpha$. Weil sie auch gegen die Ebene drückt, ist die Normalkraft größer als $m\,g\cos\alpha$, sogar größer als $m\,g$.`
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: waagerechte Kraft',
      note: `${s.lay} ${inclineText(s)} ${sit.smooth} Eine waagerechte Kraft $F$ hält ${s.b.acc} auf ${sit.surface.dat} fest. ${G_TEXT} ${ask === 'f' ? 'Wie groß ist $F$?' : T`Wie groß ist die Normalkraft $${FN_TEX}$ auf ${s.b.acc}?`}`,
      steps,
      cards: [C.zusatz],
      answerLabel: label,
      resultLatex: result,
      resultForces: tilted(specOf(s, { mode: 'waagerecht' }), s.alpha, caption, 45),
    },
    form: `se:3:waagerecht:${ask}`,
    substance: sub(s),
  }
}

function hinaufrollenTask(c: Ctx, ref: TaskRef, sit: Sit, ask: 's' | 'h'): PhysCalc | null {
  if (!sit.v0s || !sit.up) return null
  const s = setup(c, sit)
  if (!s) return null
  const v0 = c.rng.pick(sit.v0s)
  const [sin, cos, tan] = [sind(s.alpha), cosd(s.alpha), tand(s.alpha)]
  const dist = (v0 * v0) / (2 * G * sin)
  const height = (v0 * v0) / (2 * G)
  const ansatz = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz längs der Ebene',
    question: T`Stelle das 2. Axiom längs der Ebene auf (Achse die Ebene hinauf). Welche Gleichung stimmt, solange ${s.b.nom} hinauf${sit.roll}?`,
    right: T`m\,a = -m\,g\sin\alpha`,
    wrong: [
      { rule: 'phys-se-a-g', content: T`m\,a = -m\,g` },
      { rule: 'phys-se-sin-cos', content: T`m\,a = -m\,g\cos\alpha` },
      { rule: 'phys-se-hang-vergessen', content: T`m\,a = 0` },
    ],
    hint: 'Ohne Reibung wirkt längs der Ebene nur der Hangabtrieb, und der zeigt hinab.',
    detailed: T`Längs der Ebene wirkt nur der Hangabtrieb, entgegen der Achse: $m\,a = -m\,g\sin\alpha$. ${cap(s.b.nom)} wird gleichmäßig langsamer mit $|a| = g\sin\alpha$.`,
    cards: [C.zusatz],
    forces: givenFig(s),
  })
  const gc =
    ask === 's'
      ? formulaStep(c, {
          id: 'allgemein',
          title: 'Allgemein lösen',
          question: T`Löse allgemein: Welche Strecke $s$ längs der Ebene legt ${s.b.nom} bis zum Umkehren zurück?`,
          right: { tex: T`s = \frac{v_0^2}{2\,g\sin\alpha}`, f: () => dist },
          alts: [
            { rule: 'phys-se-hoehe-strecke', tex: T`s = \frac{v_0^2}{2\,g}`, f: () => height },
            { rule: 'phys-se-sin-cos', tex: T`s = \frac{v_0^2}{2\,g\cos\alpha}`, f: () => (v0 * v0) / (2 * G * cos) },
            { rule: 'phys-bew-halb-vergessen', tex: T`s = \frac{v_0^2}{g\sin\alpha}`, f: () => (v0 * v0) / (G * sin) },
          ],
          hint: T`Gleichmäßig langsamer bis zum Stillstand: $0 = v_0^2 - 2\,|a|\,s$.`,
          detailed: T`Aus $0 = v_0^2 - 2\,g\sin\alpha \cdot s$ folgt $s = \frac{v_0^2}{2\,g\sin\alpha}$.`,
          cards: [C.zusatz],
        })
      : formulaStep(c, {
          id: 'allgemein',
          title: 'Allgemein lösen',
          question: T`Löse allgemein: Wie hoch steigt ${s.b.nom} bis zum Umkehren?`,
          right: { tex: T`h = \frac{v_0^2}{2\,g}`, f: () => height },
          alts: [
            { rule: 'phys-se-hoehe-strecke', tex: T`h = \frac{v_0^2}{2\,g\sin\alpha}`, f: () => dist },
            { rule: 'phys-se-sin-cos', tex: T`h = \frac{v_0^2}{2\,g\tan\alpha}`, f: () => (v0 * v0) / (2 * G * tan) },
            { rule: 'phys-bew-halb-vergessen', tex: T`h = \frac{v_0^2}{g}`, f: () => (v0 * v0) / G },
          ],
          hint: T`Erst die Strecke längs der Ebene, $s = \frac{v_0^2}{2\,g\sin\alpha}$; die Höhe ist $h = s\sin\alpha$.`,
          detailed: T`Längs der Ebene: $s = \frac{v_0^2}{2\,g\sin\alpha}$. Die Höhe ist der Teil davon, der nach oben geht: $h = s\sin\alpha = \frac{v_0^2}{2\,g}$. Der Winkel fällt heraus.`,
          cards: [C.zusatz],
        })
  const grenz = grenzStep(
    c,
    ask === 's'
      ? {
          question: T`Prüfe die allgemeine Lösung: Was folgt aus ihr für eine senkrechte Wand ($\alpha = 90^\circ$)?`,
          right: T`$s = \frac{v_0^2}{2\,g}$: wie beim senkrechten Wurf nach oben.`,
          wrong: [T`$s = 0$: An einer senkrechten Wand kommt nichts hinauf.`, T`$s$ wird beliebig groß: Bei $90^\circ$ bremst nichts mehr.`],
          detailed: T`Mit $\sin 90^\circ = 1$ wird $s = \frac{v_0^2}{2\,g}$, die Steighöhe beim senkrechten Wurf. Das passt: Senkrecht hinauf bremst die ganze Gewichtskraft.`,
        }
      : {
          question: 'Was sagt die allgemeine Lösung darüber, wie die Neigung die Höhe beeinflusst?',
          right: `Gar nicht: Auf jeder glatten Ebene kommt ${s.b.nom} gleich hoch, nur der Weg dorthin ist verschieden lang.`,
          wrong: ['Je steiler die Ebene, desto höher, weil der Weg kürzer ist.', 'Je flacher die Ebene, desto höher, weil die bremsende Kraft kleiner ist.'],
          detailed: T`In $h = \frac{v_0^2}{2\,g}$ kommt $\alpha$ nicht vor. Auf einer flachen Ebene bremst der Hangabtrieb schwächer, dafür ist der Weg länger; beides gleicht sich genau aus.`,
        },
    C.zusatz,
  )
  const value = ask === 's' ? dist : height
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: ask === 's' ? T`Setze ein: Wie groß ist $s$?` : T`Setze ein: Wie groß ist $h$?`,
    sym: ask,
    si: value,
    kind: 'm',
    wrongs: gc.shown,
    free: true,
    hint: T`Geschwindigkeit in $\mathrm{m/s}$, Taschenrechner auf Grad.`,
    detailed: ask === 's' ? T`$s = \frac{(${given(v0, 'm/s')})^2}{2 \cdot 9{,}81\,\mathrm{m/s^2} \cdot \sin ${s.alpha}^\circ} = ${fq(dist, 'm')}$.` : T`$h = \frac{(${given(v0, 'm/s')})^2}{2 \cdot 9{,}81\,\mathrm{m/s^2}} = ${fq(height, 'm')}$.`,
    cards: [C.zusatz],
  })
  const steps = [ansatz, gc.step, grenz, vs.step]
  if (!usable(steps, c.focus, HANG_RULES.hinaufrollen)) return null
  const caption = T`Verschiebe die Neigung: Je steiler, desto stärker bremst der Hangabtrieb und desto kürzer ist der Weg $s$; die Höhe $h = s\sin\alpha = \frac{v_0^2}{2\,g}$ bleibt dieselbe.`
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: hinaufrollen',
      note: `${s.lay} ${inclineText(s)} ${sit.smooth} ${cap(s.b.nom)} ${sit.roll} mit $v_0 = ${given(v0, 'm/s')}$ ${sit.up}. ${G_TEXT} Löse erst allgemein: ${ask === 's' ? T`Welche Strecke $s$ längs der Ebene legt ${s.b.nom} zurück, bis ${s.b.pron} umkehrt?` : T`Wie hoch steigt ${s.b.nom}, bis ${s.b.pron} umkehrt?`}`,
      steps,
      cards: [C.zusatz],
      answerLabel: ask,
      resultLatex: T`${ask} = ${fq(value, 'm')}`,
      resultForces: tilted(specOf(s, { mode: 'hinauf', muG: 0, v0 }), s.alpha, caption),
    },
    form: `se:3:hinaufrollen:${ask}`,
    substance: sub(s),
  }
}

function hangTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = HANG_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => HANG_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as HangVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as HangVariant
  switch (variant) {
    case 'zerlegen': {
      const ask = focus === 'phys-se-normal-mg' ? 'normal' : focus === 'phys-se-ganze-last' || focus === 'phys-se-tan' ? 'hang' : rng.pick(['hang', 'normal'] as const)
      return attempt(() => zerlegenTask(c, ref, rng.pick(SITS), ask))
    }
    case 'halten':
      return attempt(() => haltenTask(c, ref, rng.pick(smoothSits), rng.pick(['fest', 'hinauf', 'hinab'] as const)))
    case 'neigung': {
      const kind: MeasureKind = focus === 'phys-se-prozent-grad' ? 'prozent' : rng.pick(['laenge', 'grund', 'prozent'] as const)
      const ask = focus === 'phys-se-normal-mg' ? 'normal' : focus === 'phys-se-ganze-last' ? 'hang' : rng.pick(['hang', 'normal'] as const)
      return attempt(() => neigungTask(c, ref, rng.pick(SITS), kind, ask))
    }
    case 'steilste':
      return attempt(() => steilsteTask(c, ref, rng.pick(smoothSits)))
    case 'glatt':
      return attempt(() => glattTask(c, ref, rng.pick(smoothSits), rng.pick(['v', 't'] as const)))
    case 'hinaufziehen': {
      const g2 = focus === 'phys-bew-halb-vergessen' || focus === 'phys-bew-quadrat-vergessen' ? 'vs' : rng.pick(['a', 'vs'] as const)
      return attempt(() => hinaufziehenTask(c, ref, rng.pick(smoothSits), g2))
    }
    case 'waagerecht': {
      const ask = ['phys-se-normal-fest', 'phys-se-normal-mg', 'phys-zer-ganze-kraft'].includes(focus ?? '') ? 'n' : rng.pick(['f', 'n'] as const)
      return attempt(() => waagerechtTask(c, ref, rng.pick(smoothSits), ask))
    }
    case 'hinaufrollen':
      return attempt(() => hinaufrollenTask(c, ref, rng.pick(smoothSits), rng.pick(['s', 'h'] as const)))
  }
}

// ================================================================ Rechenart „rutschen“ (mit Reibung)

type ReibVariant = 'grenzwinkel' | 'haftreibung' | 'gleiten' | 'loslassen' | 'weg' | 'hinaufziehen' | 'bergauf' | 'messen'
const REIB_VARIANTS: Readonly<Record<1 | 2 | 3, readonly ReibVariant[]>> = {
  1: ['grenzwinkel', 'haftreibung'],
  2: ['gleiten', 'loslassen', 'weg'],
  3: ['hinaufziehen', 'bergauf', 'messen'],
}
const REIB_RULES: Readonly<Record<ReibVariant, readonly string[]>> = {
  grenzwinkel: ['phys-se-normal-mg', 'phys-se-sin-cos', 'phys-rol-gleit-statt-haft', 'phys-zer-bogenmass'],
  haftreibung: ['phys-rol-haft-maximal', 'phys-se-sin-cos', 'phys-se-normal-mg', 'phys-rol-gleit-statt-haft', 'phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg'],
  gleiten: ['phys-se-normal-mg', 'phys-se-reibung-richtung', 'phys-se-sin-cos', 'phys-rol-reibung-vergessen', 'phys-rol-haft-gleit'],
  loslassen: ['phys-se-rutscht-immer', 'phys-se-schwer-rutscht', 'phys-se-normal-mg', 'phys-rol-haft-unbegrenzt', 'phys-rol-gleit-statt-haft', 'phys-rol-haft-gleit', 'phys-rol-haft-gleich-last', 'phys-rol-haft-maximal', 'phys-se-sin-cos', 'phys-kb-masse-nicht-kg'],
  weg: ['phys-se-normal-mg', 'phys-se-reibung-richtung', 'phys-rol-reibung-vergessen', 'phys-rol-haft-gleit', 'phys-bew-halb-vergessen', 'phys-bew-wurzel-vergessen'],
  hinaufziehen: ['phys-se-reibung-richtung', 'phys-se-normal-mg', 'phys-se-hang-vergessen', 'phys-kb-grenzfall', 'phys-rol-haft-gleit', 'phys-kb-masse-nicht-kg'],
  bergauf: ['phys-se-reibung-richtung', 'phys-se-hang-vergessen', 'phys-se-normal-mg', 'phys-bew-halb-vergessen', 'phys-kb-grenzfall', 'phys-rol-haft-gleit'],
  messen: ['phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen', 'phys-se-mu-ohne-a', 'phys-se-normal-mg', 'phys-se-reibung-richtung', 'phys-kb-grenzfall'],
}
export const REIB_LEVEL_RULES = levelRules(REIB_VARIANTS, REIB_RULES)

// Reibungspaar zur Neigung: rutscht (tan α mindestens 10 % über μ_H) oder haftet (tan α höchstens 85 % von μ_H)
function pairFor(c: Ctx, s: Setup, moves: boolean): readonly [number, number] | null {
  const t = tand(s.alpha)
  const pairs = (s.sit.mus ?? []).filter(([h]) => (moves ? t >= 1.1 * h : t <= 0.85 * h))
  return pairs.length > 0 ? c.rng.pick(pairs) : null
}
const reibSpec = (s: Setup, muH: number, muG: number) => specOf(s, { mode: 'reibung', muH, muG })

function grenzTask(c: Ctx, ref: TaskRef, sit: Sit, ask: 'winkel' | 'mu'): PhysCalc | null {
  if (!sit.tilts || !sit.mus) return null
  const s = setup(c, sit)
  if (!s) return null
  const [muH0, muG] = c.rng.pick(sit.mus)
  // gefragt μ_H: Grenzwinkel in ganzen Grad nahe am Paar der Situation
  const limit = ask === 'mu' ? Math.round(atanD(muH0)) + c.rng.int(-2, 2) : atanD(muH0)
  const muH = ask === 'mu' ? tand(limit) : muH0
  if (!(muG < 0.95 * muH)) return null
  const steps: GuidedStep[] = []
  const fig = givenFig(s, { angleTex: A_GRENZ, alpha: ask === 'mu' ? limit : Math.round(limit) })
  const detailed = T`Am Grenzwinkel hält die größte Haftreibung gerade noch dem Hangabtrieb das Gleichgewicht: $m\,g\sin\alpha = ${MU_H}\,m\,g\cos\alpha$. Die Masse kürzt sich, und $\frac{\sin\alpha}{\cos\alpha} = \tan\alpha$: $\tan${A_GRENZ} = ${MU_H}$.`
  if (ask === 'winkel') {
    const fs = formulaStep(c, {
      id: 'formel',
      title: 'Formel',
      question: T`Welche Bedingung gilt für den Grenzwinkel $${A_GRENZ}$?`,
      right: { tex: T`\tan${A_GRENZ} = ${MU_H}`, f: () => limit },
      alts: [
        { rule: 'phys-se-normal-mg', tex: T`\sin${A_GRENZ} = ${MU_H}`, f: () => asinD(muH) },
        { rule: 'phys-se-sin-cos', tex: T`\tan${A_GRENZ} = \frac{1}{${MU_H}}`, f: () => atanD(1 / muH) },
        { rule: 'phys-rol-gleit-statt-haft', tex: T`\tan${A_GRENZ} = ${MU_G}`, f: () => atanD(muG) },
      ],
      hint: 'Am Grenzwinkel ist der Hangabtrieb gerade so groß wie die größte Haftreibungskraft.',
      detailed,
      cards: [C.reibung],
      forces: fig,
    })
    const vs = valueStep(c, {
      id: 'winkel',
      title: 'Einsetzen',
      question: T`Setze ein: Wie groß ist der Grenzwinkel?`,
      sym: A_GRENZ,
      si: limit,
      kind: 'angle',
      wrongs: [...fs.shown, { rule: 'phys-zer-bogenmass', value: limit * RAD }],
      free: true,
      hint: T`$${A_GRENZ} = \arctan ${MU_H}$, Taschenrechner auf Grad.`,
      detailed: T`$${A_GRENZ} = \arctan ${plainLatex(muH)} = ${angleTex(limit)}$. Die Masse spielt keine Rolle.`,
      cards: [C.reibung],
    })
    steps.push(fs.step, vs.step)
  } else {
    const fs = formulaStep(c, {
      id: 'formel',
      title: 'Formel',
      question: T`Welche Formel gilt für die Haftreibungszahl?`,
      right: { tex: T`${MU_H} = \tan${A_GRENZ}`, f: () => muH },
      alts: [
        { rule: 'phys-se-normal-mg', tex: T`${MU_H} = \sin${A_GRENZ}`, f: () => sind(limit) },
        { rule: 'phys-se-sin-cos', tex: T`${MU_H} = \frac{1}{\tan${A_GRENZ}}`, f: () => 1 / muH },
      ],
      hint: 'Am Grenzwinkel ist der Hangabtrieb gerade so groß wie die größte Haftreibungskraft.',
      detailed,
      cards: [C.reibung],
      forces: fig,
    })
    const vs = valueStep(c, {
      id: 'mu',
      title: 'Einsetzen',
      question: T`Setze ein: Wie groß ist $${MU_H}$?`,
      sym: MU_H,
      si: muH,
      kind: 'mu',
      wrongs: [...fs.shown, { rule: 'phys-zer-bogenmass', value: radTan(limit) }],
      free: true,
      hint: 'Taschenrechner auf Grad; die Reibungszahl hat keine Einheit.',
      detailed: T`$${MU_H} = \tan ${limit}^\circ = ${numLatex(muH)}$.`,
      cards: [C.reibung],
    })
    steps.push(fs.step, vs.step)
  }
  if (!usable(steps, c.focus, REIB_RULES.grenzwinkel)) return null
  const text =
    ask === 'winkel'
      ? `${s.lay} ${sit.tilts} ${frictionText(s, muH, muG)} Bei welchem Neigungswinkel $${A_GRENZ}$ rutscht ${s.b.nom} los?`
      : T`${s.lay} ${sit.tilts} Bei $${A_GRENZ} = ${limit}^\circ$ rutscht ${s.b.nom} gerade los; danach gleitet ${s.b.pron} mit der Gleitreibungszahl $${MU_G} = ${plainLatex(muG)}$. Wie groß ist die Haftreibungszahl $${MU_H}$ zwischen ${s.b.dat} und ${sit.surface.dat}?`
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: Grenzwinkel',
      note: text,
      steps,
      cards: [C.reibung],
      answerLabel: ask === 'winkel' ? A_GRENZ : MU_H,
      resultLatex: ask === 'winkel' ? T`${A_GRENZ} = ${angleTex(limit)}` : T`${MU_H} = ${numLatex(muH)}`,
      resultForces: tilted(reibSpec(s, muH, muG), ask === 'mu' ? limit : Number(limit.toFixed(1)), captionReibung(muH)),
    },
    form: `se-r:1:grenzwinkel:${ask}`,
    substance: sub(s),
  }
}

function haftTask(c: Ctx, ref: TaskRef, sit: Sit): PhysCalc | null {
  if (!sit.mus) return null
  const s = setup(c, sit)
  if (!s) return null
  const pair = pairFor(c, s, false)
  if (!pair) return null
  const [muH, muG] = pair
  const FG = s.m * G
  const [sin, cos] = [sind(s.alpha), cosd(s.alpha)]
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`${cap(s.b.nom)} ruht. Welche Formel gilt für die Haftreibungskraft $${FRH_TEX}$?`,
    right: { tex: T`${FRH_TEX} = m\,g\sin\alpha`, f: () => FG * sin },
    alts: [
      { rule: 'phys-rol-haft-maximal', tex: T`${FRH_TEX} = ${MU_H}\,m\,g\cos\alpha`, f: () => muH * FG * cos },
      { rule: 'phys-se-sin-cos', tex: T`${FRH_TEX} = m\,g\cos\alpha`, f: () => FG * cos },
      { rule: 'phys-se-normal-mg', tex: T`${FRH_TEX} = ${MU_H}\,m\,g`, f: () => muH * FG },
    ],
    hint: 'Der Körper ruht: Die Summe der Kräfte längs der Ebene ist $0$.',
    detailed: T`Längs der Ebene wirken der Hangabtrieb (hinab) und die Haftreibung (hinauf). In Ruhe heben sie sich auf: $${FRH_TEX} = m\,g\sin\alpha$. $${MU_H}\,${FN_TEX}$ ist nur der Höchstwert, den die Haftreibung erreichen könnte.`,
    cards: [C.reibung],
    forces: givenFig(s),
  })
  const value = FG * sin
  const u = forceKind(value)
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Haftreibungskraft?`,
    sym: FRH_TEX,
    si: value,
    kind: u,
    wrongs: [...fs.shown, { rule: 'phys-rol-gleit-statt-haft', value: muG * FG * cos }, { rule: 'phys-grav-masse-gewicht', value: s.m * sin }, ...massSlip(sit, value)],
    free: true,
    hint: 'Masse in Kilogramm, Taschenrechner auf Grad.',
    detailed: T`$${FRH_TEX} = m\,g\sin\alpha = ${given(s.m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} \cdot \sin ${s.alpha}^\circ = ${fq(value, u)}$. Das ist weniger als der Höchstwert $${MU_H}\,m\,g\cos\alpha = ${fq(muH * FG * cos, u)}$.`,
    cards: [C.reibung],
  })
  // der allgemeine Text zu „Normalkraft m g“ nennt μ F_N; in Ruhe ist das nur der Höchstwert: eigene Rückfrage
  const asked = {
    'phys-se-normal-mg': {
      detailed: T`Hier stecken zwei Fragen: Drückt ${s.b.nom} auf der Schräge mit der ganzen Gewichtskraft auf ${sit.surface.acc}? Und ${s.b.pron} ruht: Ist $${MU_H}\,${FN_TEX}$ dann die Haftreibung, die wirklich wirkt, oder nur die größte, die wirken könnte?`,
      short: 'Ganze Gewichtskraft? Und in Ruhe der Höchstwert?',
    },
  }
  const steps = [withAsked(fs.step, asked), withAsked(vs.step, asked)]
  if (!usable(steps, c.focus, REIB_RULES.haftreibung)) return null
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: Haftreibung',
      note: `${s.lay} ${inclineText(s)} ${frictionText(s, muH, muG)} ${cap(s.b.nom)} rutscht nicht. ${G_TEXT} Wie groß ist die Haftreibungskraft $${FRH_TEX}$ auf ${s.b.acc}?`,
      steps,
      cards: [C.reibung],
      answerLabel: FRH_TEX,
      resultLatex: T`${FRH_TEX} = ${fq(value, u)}`,
      resultForces: tilted(reibSpec(s, muH, muG), s.alpha, captionReibung(muH)),
    },
    form: 'se-r:1:haftreibung',
    substance: sub(s),
  }
}

// Formeln der Beschleunigung beim Gleiten hinab mit ihren Werten
function gleitAlts(muG: number, alpha: number): { right: Fx; alts: AltFx[] } {
  const [sin, cos] = [sind(alpha), cosd(alpha)]
  return {
    right: { tex: T`a = g\,(\sin\alpha - ${MU_G}\cos\alpha)`, f: () => G * (sin - muG * cos) },
    alts: [
      { rule: 'phys-se-normal-mg', tex: T`a = g\,(\sin\alpha - ${MU_G})`, f: () => G * (sin - muG) },
      { rule: 'phys-se-reibung-richtung', tex: T`a = g\,(\sin\alpha + ${MU_G}\cos\alpha)`, f: () => G * (sin + muG * cos) },
      { rule: 'phys-se-sin-cos', tex: T`a = g\,(\cos\alpha - ${MU_G}\sin\alpha)`, f: () => G * (cos - muG * sin) },
      { rule: 'phys-rol-reibung-vergessen', tex: T`a = g\sin\alpha`, f: () => G * sin },
    ],
  }
}
const GLEIT_DETAILED = T`Längs der Ebene ziehen der Hangabtrieb $m\,g\sin\alpha$ hinab und die Gleitreibung $${MU_G}\,${FN_TEX} = ${MU_G}\,m\,g\cos\alpha$ hinauf (gegen die Bewegung): $m\,a = m\,g\sin\alpha - ${MU_G}\,m\,g\cos\alpha$. Die Masse kürzt sich: $a = g\,(\sin\alpha - ${MU_G}\cos\alpha)$.`

function gleitenTask(c: Ctx, ref: TaskRef, sit: Sit): PhysCalc | null {
  if (!sit.mus) return null
  const s = setup(c, sit)
  if (!s) return null
  const pair = pairFor(c, s, true)
  if (!pair) return null
  const [muH, muG] = pair
  const { right, alts } = gleitAlts(muG, s.alpha)
  const a = right.f()
  if (a < 0.4) return null
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: 'Welche Formel gilt für die Beschleunigung beim Rutschen hinab?',
    right,
    alts,
    hint: T`Hangabtrieb hinab, Gleitreibung gegen die Bewegung; die Gleitreibung ist $${MU_G}\,${FN_TEX}$.`,
    detailed: GLEIT_DETAILED,
    cards: [C.reibung],
    forces: givenFig(s),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: [...fs.shown, { rule: 'phys-rol-haft-gleit', value: G * (sind(s.alpha) - muH * cosd(s.alpha)) }],
    free: true,
    hint: T`Beim Rutschen gilt die Gleitreibungszahl; Taschenrechner auf Grad.`,
    detailed: T`$a = 9{,}81\,\mathrm{m/s^2} \cdot (\sin ${s.alpha}^\circ - ${plainLatex(muG)} \cdot \cos ${s.alpha}^\circ) = ${fq(a, 'm/s^2')}$.`,
    cards: [C.reibung],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, REIB_RULES.gleiten)) return null
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: Gleiten',
      note: `${s.lay} ${inclineText(s)} ${frictionText(s, muH, muG)} ${cap(s.b.nom)} rutscht ${sit.down}. ${G_TEXT} Mit welcher Beschleunigung rutscht ${s.b.nom}?`,
      steps,
      cards: [C.reibung],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(a, 'm/s^2')}`,
      resultForces: tilted(reibSpec(s, muH, muG), s.alpha, captionReibung(muH)),
    },
    form: 'se-r:2:gleiten',
    substance: sub(s),
  }
}

function loslassenTask(c: Ctx, ref: TaskRef, sit: Sit, moves: boolean): PhysCalc | null {
  if (!sit.mus) return null
  const s = setup(c, sit)
  if (!s) return null
  const pair = pairFor(c, s, moves)
  if (!pair) return null
  const [muH, muG] = pair
  const FG = s.m * G
  const [sin, cos, tan] = [sind(s.alpha), cosd(s.alpha), tand(s.alpha)]
  // haftet: tan α über μ_G, damit „größer als μ_G“ als falscher Schluss dasteht
  if (!moves && tan <= 1.05 * muG) return null
  if (moves && G * (sin - muG * cos) < 0.3) return null
  const tanTex = T`\tan\alpha = ${numLatex(tan)}`
  const wrong = moves
    ? [
        { rule: 'phys-se-rutscht-immer', content: 'Ja: Auf einer geneigten Ebene rutscht jeder Körper, sobald man ihn loslässt.' },
        { rule: 'phys-se-schwer-rutscht', content: `Nein: ${cap(s.b.nom)} ist so schwer, dass die Haftreibung ${s.b.pronAcc} hält.` },
        sin < 0.95 * muH && c.focus !== 'phys-rol-haft-unbegrenzt'
          ? { rule: 'phys-se-normal-mg', content: T`Nein: $\sin\alpha = ${numLatex(sin)}$ ist kleiner als $${MU_H} = ${plainLatex(muH)}$.` }
          : { rule: 'phys-rol-haft-unbegrenzt', content: 'Nein: Die Haftreibung wird so groß wie nötig und hält jeden Körper fest.' },
      ]
    : [
        { rule: 'phys-se-rutscht-immer', content: 'Ja: Auf einer geneigten Ebene rutscht jeder Körper, sobald man ihn loslässt.' },
        { rule: 'phys-rol-gleit-statt-haft', content: T`Ja: $${tanTex}$ ist größer als $${MU_G} = ${plainLatex(muG)}$.` },
        { rule: 'phys-se-schwer-rutscht', content: `Nein: ${cap(s.b.nom)} ist so schwer, dass die Haftreibung ${s.b.pronAcc} hält.` },
      ]
  const st1 = textStep(c, {
    id: 'entscheidung',
    title: `Rutscht ${s.b.pron} los?`,
    question: `Rutscht ${s.b.nom} los, wenn man loslässt?`,
    right: moves ? T`Ja: $${tanTex}$ ist größer als $${MU_H} = ${plainLatex(muH)}$.` : T`Nein: $${tanTex}$ ist kleiner als $${MU_H} = ${plainLatex(muH)}$.`,
    wrong,
    hint: T`Vergleiche $\tan\alpha$ mit der Haftreibungszahl: Das ist der Vergleich von Hangabtrieb und größter Haftreibung, die Masse kürzt sich.`,
    detailed: moves
      ? T`Der Hangabtrieb $m\,g\sin\alpha$ ist größer als die größte Haftreibung $${MU_H}\,m\,g\cos\alpha$, wenn $\tan\alpha > ${MU_H}$. Hier ist $${tanTex} > ${plainLatex(muH)}$: ${cap(s.b.nom)} rutscht los, egal wie schwer ${s.b.pron} ist.`
      : T`Der Hangabtrieb $m\,g\sin\alpha$ ist kleiner als die größte Haftreibung $${MU_H}\,m\,g\cos\alpha$, solange $\tan\alpha \le ${MU_H}$. Hier ist $${tanTex} < ${plainLatex(muH)}$: ${cap(s.b.nom)} bleibt liegen, egal wie schwer ${s.b.pron} ist.`,
    cards: [C.reibung],
    forces: givenFig(s),
    formula: false,
  })
  const value = moves ? muG * FG * cos : FG * sin
  const u = forceKind(value)
  const sym = moves ? FRG_TEX : FRH_TEX
  const st2 = valueStep(c, {
    id: 'reibung',
    title: moves ? 'Gleitreibung' : 'Haftreibung',
    question: moves ? T`Wie groß ist die Gleitreibungskraft $${FRG_TEX}$ beim Rutschen?` : T`Wie groß ist die Haftreibungskraft $${FRH_TEX}$, die ${s.b.acc} hält?`,
    sym,
    si: value,
    kind: u,
    wrongs: moves
      ? [{ rule: 'phys-rol-haft-gleit', value: muH * FG * cos }, { rule: 'phys-se-normal-mg', value: muG * FG }, { rule: 'phys-rol-haft-gleich-last', value: FG * sin }, ...massSlip(sit, value)]
      : [{ rule: 'phys-rol-haft-maximal', value: muH * FG * cos }, { rule: 'phys-rol-gleit-statt-haft', value: muG * FG * cos }, { rule: 'phys-se-sin-cos', value: FG * cos }, ...massSlip(sit, value)],
    free: true,
    hint: moves ? T`Beim Rutschen: $${FRG_TEX} = ${MU_G}\,${FN_TEX}$ mit $${FN_TEX} = m\,g\cos\alpha$.` : T`In Ruhe ist die Haftreibung genau so groß wie der Hangabtrieb.`,
    detailed: moves
      ? T`$${FRG_TEX} = ${MU_G}\,m\,g\cos\alpha = ${plainLatex(muG)} \cdot ${given(s.m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} \cdot \cos ${s.alpha}^\circ = ${fq(value, u)}$.`
      : T`$${FRH_TEX} = m\,g\sin\alpha = ${given(s.m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} \cdot \sin ${s.alpha}^\circ = ${fq(value, u)}$; der Höchstwert $${MU_H}\,m\,g\cos\alpha$ wird nicht erreicht.`,
    cards: [C.reibung],
  })
  const steps = [st1, st2.step]
  if (!usable(steps, c.focus, REIB_RULES.loslassen)) return null
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: Haften oder Gleiten',
      note: `${s.lay} ${inclineText(s)} ${frictionText(s, muH, muG)} Zunächst hält man ${s.b.acc} fest. ${G_TEXT} Rutscht ${s.b.nom} los, wenn man loslässt? Wie groß ist dann die Reibungskraft auf ${s.b.acc}?`,
      steps,
      cards: [C.reibung],
      answerLabel: sym,
      resultLatex: T`${sym} = ${fq(value, u)}`,
      resultForces: tilted(reibSpec(s, muH, muG), s.alpha, captionReibung(muH)),
    },
    form: `se-r:2:loslassen:${moves ? 'los' : 'haftet'}`,
    substance: sub(s),
  }
}

function wegTask(c: Ctx, ref: TaskRef, sit: Sit, ask: 't' | 'v'): PhysCalc | null {
  if (!sit.mus) return null
  const s = setup(c, sit)
  if (!s) return null
  const pair = pairFor(c, s, true)
  if (!pair) return null
  const [muH, muG] = pair
  const { right, alts } = gleitAlts(muG, s.alpha)
  const a = right.f()
  if (a < 0.4) return null
  const l = c.rng.pick(sit.lengths)
  const st1 = valueStep(c, {
    id: 'a',
    title: 'Beschleunigung',
    question: 'Wie groß ist die Beschleunigung beim Rutschen?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: [...alts.filter((x) => x.rule !== 'phys-se-sin-cos').map((x) => ({ rule: x.rule, value: x.f() })), { rule: 'phys-rol-haft-gleit', value: G * (sind(s.alpha) - muH * cosd(s.alpha)) }],
    hint: T`$a = g\,(\sin\alpha - ${MU_G}\cos\alpha)$; beim Rutschen gilt die Gleitreibungszahl.`,
    detailed: T`${GLEIT_DETAILED} Mit den Zahlen: $a = ${fq(a, 'm/s^2')}$.`,
    cards: [C.reibung],
    forces: givenFig(s),
  })
  const v = Math.sqrt(2 * a * l)
  const t = Math.sqrt((2 * l) / a)
  const st2 =
    ask === 'v'
      ? valueStep(c, {
          id: 'v',
          title: 'Geschwindigkeit',
          question: T`Wie schnell ist ${s.b.nom} nach $l = ${given(l, 'm')}$?`,
          sym: 'v',
          si: v,
          kind: 'm/s',
          wrongs: [{ rule: 'phys-bew-halb-vergessen', value: Math.sqrt(a * l) }, { rule: 'phys-bew-wurzel-vergessen', value: 2 * a * l }, ...st1.kept.map((w) => ({ rule: w.rule, value: Math.sqrt(2 * w.value * l) }))],
          free: true,
          hint: T`Aus der Ruhe gleichmäßig beschleunigt: $v^2 = 2\,a\,l$.`,
          detailed: T`$v = \sqrt{2\,a\,l} = \sqrt{2 \cdot ${fq(a, 'm/s^2')} \cdot ${given(l, 'm')}} = ${fq(v, 'm/s')}$.`,
          cards: [C.reibung],
        })
      : valueStep(c, {
          id: 't',
          title: 'Zeit',
          question: T`Wie lange braucht ${s.b.nom} für $l = ${given(l, 'm')}$?`,
          sym: 't',
          si: t,
          kind: 's',
          wrongs: [{ rule: 'phys-bew-halb-vergessen', value: Math.sqrt(l / a) }, { rule: 'phys-bew-wurzel-vergessen', value: (2 * l) / a }, ...st1.kept.map((w) => ({ rule: w.rule, value: Math.sqrt((2 * l) / w.value) }))],
          free: true,
          hint: T`Aus der Ruhe gleichmäßig beschleunigt: $l = \frac{1}{2}\,a\,t^2$.`,
          detailed: T`$t = \sqrt{\frac{2\,l}{a}} = \sqrt{\frac{2 \cdot ${given(l, 'm')}}{${fq(a, 'm/s^2')}}} = ${fq(t, 's')}$.`,
          cards: [C.reibung],
        })
  const steps = [st1.step, st2.step]
  if (!usable(steps, c.focus, REIB_RULES.weg)) return null
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: Rutschen über eine Strecke',
      note: `${s.lay} ${inclineText(s)} ${frictionText(s, muH, muG)} Man lässt ${s.b.acc} los; ${s.b.pron} rutscht aus der Ruhe $l = ${given(l, 'm')}$ weit ${sit.down}. ${G_TEXT} ${ask === 'v' ? `Wie schnell ist ${s.b.nom} danach?` : `Wie lange braucht ${s.b.nom} für diese Strecke?`}`,
      steps,
      cards: [C.reibung],
      answerLabel: ask,
      resultLatex: ask === 'v' ? T`v = ${fq(v, 'm/s')}` : T`t = ${fq(t, 's')}`,
      resultForces: tilted(reibSpec(s, muH, muG), s.alpha, captionReibung(muH)),
    },
    form: `se-r:2:weg:${ask}`,
    substance: sub(s),
  }
}

function hinaufReibTask(c: Ctx, ref: TaskRef, sit: Sit, kind: 'gleich' | 'beschl'): PhysCalc | null {
  if (!sit.mus || !sit.rope || !sit.up) return null
  const s = setup(c, sit)
  if (!s) return null
  const rope = ropeNoun(sit)
  const Rope = cap(rope)
  const [muH, muG] = c.rng.pick(sit.mus)
  const a = kind === 'gleich' ? 0 : c.rng.pick(ACCELS)
  const FG = s.m * G
  const [sin, cos] = [sind(s.alpha), cosd(s.alpha)]
  const ma = kind === 'gleich' ? '0' : T`m\,a`
  const story = kind === 'gleich' ? T`${sit.rope} zieht ${s.b.acc} mit gleichbleibender Geschwindigkeit ${sit.up}.` : T`${sit.rope} zieht ${s.b.acc} mit der Beschleunigung $a = ${given(a, 'm/s^2')}$ ${sit.up}.`
  const ansatz = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz längs der Ebene',
    question: 'Schneide den Körper frei und stelle das 2. Axiom längs der Ebene auf (Achse die Ebene hinauf). Welche Gleichung stimmt?',
    right: T`${ma} = ${FS_TEX} - m\,g\sin\alpha - ${MU_G}\,m\,g\cos\alpha`,
    wrong: [
      { rule: 'phys-se-reibung-richtung', content: T`${ma} = ${FS_TEX} - m\,g\sin\alpha + ${MU_G}\,m\,g\cos\alpha` },
      { rule: 'phys-se-normal-mg', content: T`${ma} = ${FS_TEX} - m\,g\sin\alpha - ${MU_G}\,m\,g` },
      { rule: 'phys-se-hang-vergessen', content: T`${ma} = ${FS_TEX} - ${MU_G}\,m\,g\cos\alpha` },
    ],
    hint: `${Rope} zieht hinauf; der Hangabtrieb zieht hinab, und die Gleitreibung wirkt gegen die Bewegung, also auch hinab.`,
    detailed: T`${cap(s.b.nom)} bewegt sich hinauf: Hangabtrieb $m\,g\sin\alpha$ und Gleitreibung $${MU_G}\,m\,g\cos\alpha$ zeigen beide hinab. ${kind === 'gleich' ? 'Gleichförmig heißt Summe $0$' : 'Ihre Summe mit der Seilkraft beschleunigt'}: $${ma} = ${FS_TEX} - m\,g\sin\alpha - ${MU_G}\,m\,g\cos\alpha$.`,
    cards: [C.zusatz],
    forces: givenFig(s),
  })
  const plusA = kind === 'gleich' ? '' : 'a + '
  const right: Fx =
    kind === 'gleich'
      ? { tex: T`${FS_TEX} = m\,g\,(\sin\alpha + ${MU_G}\cos\alpha)`, f: () => FG * (sin + muG * cos) }
      : { tex: T`${FS_TEX} = m\,(a + g\sin\alpha + ${MU_G}\,g\cos\alpha)`, f: () => s.m * (a + G * sin + muG * G * cos) }
  const alts: AltFx[] =
    kind === 'gleich'
      ? [
          { rule: 'phys-se-reibung-richtung', tex: T`${FS_TEX} = m\,g\,(\sin\alpha - ${MU_G}\cos\alpha)`, f: () => FG * (sin - muG * cos) },
          { rule: 'phys-se-normal-mg', tex: T`${FS_TEX} = m\,g\,(\sin\alpha + ${MU_G})`, f: () => FG * (sin + muG) },
          { rule: 'phys-se-hang-vergessen', tex: T`${FS_TEX} = ${MU_G}\,m\,g\cos\alpha`, f: () => muG * FG * cos },
        ]
      : [
          { rule: 'phys-se-reibung-richtung', tex: T`${FS_TEX} = m\,(${plusA}g\sin\alpha - ${MU_G}\,g\cos\alpha)`, f: () => s.m * (a + G * sin - muG * G * cos) },
          { rule: 'phys-se-normal-mg', tex: T`${FS_TEX} = m\,(${plusA}g\sin\alpha + ${MU_G}\,g)`, f: () => s.m * (a + G * sin + muG * G) },
          { rule: 'phys-se-hang-vergessen', tex: T`${FS_TEX} = m\,(${plusA}${MU_G}\,g\cos\alpha)`, f: () => s.m * (a + muG * G * cos) },
        ]
  const gc = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein nach $${FS_TEX}$ auf:`,
    right,
    alts,
    hint: 'Bringe alle Glieder außer der Seilkraft auf die andere Seite und klammere aus.',
    detailed: T`$${right.tex}$.`,
    cards: [C.zusatz],
  })
  const smooth = c.rng.chance(0.5)
  const extraA = kind === 'gleich' ? '' : T` + m\,a`
  const grenz = grenzStep(
    c,
    smooth
      ? {
          question: T`Prüfe die allgemeine Lösung: Was folgt aus ihr ohne Reibung ($${MU_G} = 0$)?`,
          right: T`$${FS_TEX} = m\,g\sin\alpha${extraA}$: Dann bleibt nur der Hangabtrieb${kind === 'gleich' ? '' : ' und die Beschleunigung'}, wie auf einer glatten Ebene.`,
          wrong: [T`$${FS_TEX} = ${kind === 'gleich' ? '0' : 'm\\,a'}$: Ohne Reibung muss ${rope} ${kind === 'gleich' ? 'gar nicht' : 'nur beschleunigen und nichts'} halten.`, T`$${FS_TEX} = m\,g${extraA}$: Ohne Reibung trägt ${rope} die ganze Gewichtskraft.`],
          detailed: T`Mit $${MU_G} = 0$ fällt das Reibungsglied weg: $${FS_TEX} = m\,g\sin\alpha${extraA}$. Das ist die Kraft auf einer glatten Ebene. Das passt.`,
        }
      : {
          question: T`Prüfe die allgemeine Lösung: Was folgt aus ihr für eine waagerechte Ebene ($\alpha = 0$)?`,
          right: T`$${FS_TEX} = ${MU_G}\,m\,g${extraA}$: wie beim Ziehen über waagerechten Boden.`,
          wrong: [T`$${FS_TEX} = ${kind === 'gleich' ? '0' : 'm\\,a'}$: Auf waagerechtem Boden gibt es keine Reibung.`, T`$${FS_TEX} = (1 + ${MU_G})\,m\,g${extraA}$: ${Rope} trägt dann zusätzlich die Gewichtskraft.`],
          detailed: T`Mit $\sin 0 = 0$ und $\cos 0 = 1$ bleibt $${FS_TEX} = ${MU_G}\,m\,g${extraA}$: auf waagerechtem Boden die Gleitreibung $${MU_G}\,m\,g$. Das passt.`,
        },
    C.zusatz,
  )
  const FS = right.f()
  const u = forceKind(FS)
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Seilkraft $${FS_TEX}$?`,
    sym: FS_TEX,
    si: FS,
    kind: u,
    wrongs: [...gc.shown, { rule: 'phys-rol-haft-gleit', value: s.m * (a + G * sin + muH * G * cos) }, ...massSlip(sit, FS)],
    free: true,
    hint: 'Beim Ziehen rutscht der Körper: Gleitreibungszahl. Masse in Kilogramm, Taschenrechner auf Grad.',
    detailed: kind === 'gleich' ? T`$${FS_TEX} = ${given(s.m, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} \cdot (\sin ${s.alpha}^\circ + ${plainLatex(muG)} \cdot \cos ${s.alpha}^\circ) = ${fq(FS, u)}$.` : T`$${FS_TEX} = ${given(s.m, 'kg')} \cdot (${fq(a, 'm/s^2')} + 9{,}81\,\mathrm{m/s^2} \cdot \sin ${s.alpha}^\circ + ${plainLatex(muG)} \cdot 9{,}81\,\mathrm{m/s^2} \cdot \cos ${s.alpha}^\circ) = ${fq(FS, u)}$.`,
    cards: [C.zusatz],
  })
  const steps = [ansatz, gc.step, grenz, vs.step]
  if (!usable(steps, c.focus, REIB_RULES.hinaufziehen)) return null
  const caption = T`Verschiebe die Neigung: Hangabtrieb und Gleitreibung zeigen beim Hinaufziehen beide hinab; je steiler, desto größer der Hangabtrieb und desto kleiner die Reibung.`
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: hinaufziehen mit Reibung',
      note: `${s.lay} ${inclineText(s)} ${frictionText(s, muH, muG)} ${story} ${G_TEXT} Löse erst allgemein: Mit welcher Kraft $${FS_TEX}$ zieht ${ropeNoun(sit)}?`,
      steps,
      cards: [C.zusatz],
      answerLabel: FS_TEX,
      resultLatex: T`${FS_TEX} = ${fq(FS, u)}`,
      resultForces: tilted(specOf(s, { mode: 'zug', a, muG }), s.alpha, caption),
    },
    form: `se-r:3:hinaufziehen:${kind}`,
    substance: sub(s),
  }
}

function bergaufTask(c: Ctx, ref: TaskRef, sit: Sit): PhysCalc | null {
  if (!sit.mus || !sit.shoves || !sit.up) return null
  const s = setup(c, sit)
  if (!s) return null
  const [muH, muG] = c.rng.pick(sit.mus)
  const v0 = c.rng.pick(sit.shoves)
  const [sin, cos, tan] = [sind(s.alpha), cosd(s.alpha), tand(s.alpha)]
  const ansatz = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz längs der Ebene',
    question: T`Stelle das 2. Axiom längs der Ebene auf (Achse die Ebene hinauf). Welche Gleichung stimmt, solange ${s.b.nom} hinaufgleitet?`,
    right: T`m\,a = -m\,g\sin\alpha - ${MU_G}\,m\,g\cos\alpha`,
    wrong: [
      { rule: 'phys-se-reibung-richtung', content: T`m\,a = -m\,g\sin\alpha + ${MU_G}\,m\,g\cos\alpha` },
      { rule: 'phys-se-hang-vergessen', content: T`m\,a = -${MU_G}\,m\,g\cos\alpha` },
      { rule: 'phys-se-normal-mg', content: T`m\,a = -m\,g\sin\alpha - ${MU_G}\,m\,g` },
    ],
    hint: 'Beim Hinaufgleiten zeigt die Gleitreibung gegen die Bewegung, also hinab, genau wie der Hangabtrieb.',
    detailed: T`Hangabtrieb und Gleitreibung zeigen beide hinab, gegen die Achse: $m\,a = -m\,g\sin\alpha - ${MU_G}\,m\,g\cos\alpha$. ${cap(s.b.nom)} wird gleichmäßig langsamer mit $|a| = g\,(\sin\alpha + ${MU_G}\cos\alpha)$.`,
    cards: [C.zusatz],
    forces: givenFig(s),
  })
  const decel = G * (sin + muG * cos)
  const dist = (v0 * v0) / (2 * decel)
  const gc = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein: Welche Strecke $s$ legt ${s.b.nom} bis zum Stillstand zurück?`,
    right: { tex: T`s = \frac{v_0^2}{2\,g\,(\sin\alpha + ${MU_G}\cos\alpha)}`, f: () => dist },
    alts: [
      { rule: 'phys-se-reibung-richtung', tex: T`s = \frac{v_0^2}{2\,g\,(\sin\alpha - ${MU_G}\cos\alpha)}`, f: () => (v0 * v0) / (2 * G * (sin - muG * cos)) },
      { rule: 'phys-se-hang-vergessen', tex: T`s = \frac{v_0^2}{2\,${MU_G}\,g\cos\alpha}`, f: () => (v0 * v0) / (2 * muG * G * cos) },
      { rule: 'phys-bew-halb-vergessen', tex: T`s = \frac{v_0^2}{g\,(\sin\alpha + ${MU_G}\cos\alpha)}`, f: () => (v0 * v0) / decel },
      { rule: 'phys-se-normal-mg', tex: T`s = \frac{v_0^2}{2\,g\,(\sin\alpha + ${MU_G})}`, f: () => (v0 * v0) / (2 * G * (sin + muG)) },
    ],
    hint: T`Gleichmäßig langsamer bis zum Stillstand: $0 = v_0^2 - 2\,|a|\,s$.`,
    detailed: T`Aus $0 = v_0^2 - 2\,g\,(\sin\alpha + ${MU_G}\cos\alpha)\,s$ folgt $s = \frac{v_0^2}{2\,g\,(\sin\alpha + ${MU_G}\cos\alpha)}$.`,
    cards: [C.zusatz],
  })
  const grenz = grenzStep(
    c,
    {
      question: T`Prüfe die allgemeine Lösung: Was folgt aus ihr ohne Reibung ($${MU_G} = 0$)?`,
      right: T`$s = \frac{v_0^2}{2\,g\sin\alpha}$: wie auf einer glatten Ebene, nur der Hangabtrieb bremst.`,
      wrong: [T`$s$ wird beliebig groß: Ohne Reibung bremst nichts mehr.`, T`$s = \frac{v_0^2}{2\,g}$: wie beim senkrechten Wurf nach oben.`],
      detailed: T`Mit $${MU_G} = 0$ bleibt $s = \frac{v_0^2}{2\,g\sin\alpha}$: Auch ohne Reibung bremst der Hangabtrieb, aber weniger stark, also wird $s$ länger. Das passt.`,
    },
    C.zusatz,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $s$?`,
    sym: 's',
    si: dist,
    kind: 'm',
    wrongs: [...gc.shown, { rule: 'phys-rol-haft-gleit', value: (v0 * v0) / (2 * G * (sin + muH * cos)) }],
    free: true,
    hint: 'Beim Gleiten gilt die Gleitreibungszahl; Taschenrechner auf Grad.',
    detailed: T`$s = \frac{(${given(v0, 'm/s')})^2}{2 \cdot 9{,}81\,\mathrm{m/s^2} \cdot (\sin ${s.alpha}^\circ + ${plainLatex(muG)} \cdot \cos ${s.alpha}^\circ)} = ${fq(dist, 'm')}$.`,
    cards: [C.zusatz],
  })
  const steps = [ansatz, gc.step, grenz, vs.step]
  if (!usable(steps, c.focus, REIB_RULES.bergauf)) return null
  const back = !holds(s.alpha, muH)
  const caption = T`Verschiebe die Neigung: Je steiler, desto stärker bremsen Hangabtrieb und Reibung zusammen, desto kürzer der Weg.`
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: angestoßen hinauf',
      note: `${s.lay} ${inclineText(s)} ${frictionText(s, muH, muG)} ${cap(s.b.nom)} wird angestoßen und gleitet mit $v_0 = ${given(v0, 'm/s')}$ ${sit.up}. ${G_TEXT} Löse erst allgemein: Welche Strecke $s$ legt ${s.b.nom} bis zum Stillstand zurück?`,
      steps,
      cards: [C.zusatz],
      answerLabel: 's',
      resultLatex: T`s = ${fq(dist, 'm')}`,
      resultNote: back
        ? T`Oben bleibt ${s.b.nom} nicht liegen: $\tan\alpha = ${numLatex(tan)}$ ist größer als $${MU_H} = ${plainLatex(muH)}$, ${s.b.pron} rutscht wieder hinab.`
        : T`Oben bleibt ${s.b.nom} liegen: $\tan\alpha = ${numLatex(tan)}$ ist kleiner als $${MU_H} = ${plainLatex(muH)}$.`,
      resultForces: tilted(specOf(s, { mode: 'hinauf', muG, v0 }), s.alpha, caption),
    },
    form: `se-r:3:bergauf:${back ? 'zurueck' : 'bleibt'}`,
    substance: sub(s),
  }
}

const TIMES = [0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2, 2.2, 2.5, 3, 3.5, 4, 5, 6, 8, 10]
function messenTask(c: Ctx, ref: TaskRef, sit: Sit): PhysCalc | null {
  if (!sit.mus) return null
  const s = setup(c, sit)
  if (!s) return null
  const l = c.rng.pick(sit.lengths)
  const t = c.rng.pick(TIMES)
  const a = (2 * l) / (t * t)
  const [sin, cos, tan] = [sind(s.alpha), cosd(s.alpha), tand(s.alpha)]
  const mu = tan - a / (G * cos)
  // glaubhafte Reibungszahl, nicht klein gegen tan α (sonst entscheidet die Rundung von a)
  if (!(mu >= 0.1 && mu <= 0.7 && mu >= 0.35 * tan)) return null
  const st1 = valueStep(c, {
    id: 'a',
    title: 'Beschleunigung',
    question: 'Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: [
      { rule: 'phys-bew-halb-vergessen', value: l / (t * t) },
      { rule: 'phys-bew-quadrat-vergessen', value: (2 * l) / t },
    ],
    hint: T`Aus der Ruhe gleichmäßig beschleunigt: $l = \frac{1}{2}\,a\,t^2$.`,
    detailed: T`$a = \frac{2\,l}{t^2} = \frac{2 \cdot ${given(l, 'm')}}{(${given(t, 's')})^2} = ${fq(a, 'm/s^2')}$.`,
    cards: [C.reibung],
    forces: givenFig(s),
  })
  const gc = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Aus dem Ansatz $m\,a = m\,g\sin\alpha - ${MU_G}\,m\,g\cos\alpha$: Wie groß ist $${MU_G}$ allgemein?`,
    right: { tex: T`${MU_G} = \tan\alpha - \frac{a}{g\cos\alpha}`, f: () => mu },
    alts: [
      { rule: 'phys-se-mu-ohne-a', tex: T`${MU_G} = \tan\alpha`, f: () => tan },
      { rule: 'phys-se-normal-mg', tex: T`${MU_G} = \frac{g\sin\alpha - a}{g}`, f: () => (G * sin - a) / G },
      { rule: 'phys-se-reibung-richtung', tex: T`${MU_G} = \tan\alpha + \frac{a}{g\cos\alpha}`, f: () => tan + a / (G * cos) },
    ],
    hint: T`Kürze $m$, bringe $a$ auf die andere Seite und teile durch $g\cos\alpha$.`,
    detailed: T`$${MU_G}\,g\cos\alpha = g\sin\alpha - a$, also $${MU_G} = \frac{g\sin\alpha - a}{g\cos\alpha} = \tan\alpha - \frac{a}{g\cos\alpha}$.`,
    cards: [C.reibung],
  })
  const grenz = grenzStep(
    c,
    {
      question: T`Prüfe die allgemeine Lösung: Was folgt aus ihr, wenn ${s.b.nom} gleichförmig rutscht ($a = 0$)?`,
      right: T`$${MU_G} = \tan\alpha$: Dann hält die Gleitreibung dem Hangabtrieb genau das Gleichgewicht.`,
      wrong: [T`$${MU_G} = 0$: Ohne Beschleunigung gibt es keine Reibung.`, T`$${MU_G} = \sin\alpha$: Dann zählt nur der Hangabtrieb.`],
      detailed: T`Mit $a = 0$ bleibt $${MU_G} = \tan\alpha$: Gleitreibung und Hangabtrieb heben sich auf, wie am Grenzwinkel beim Haften. So misst man $${MU_G}$ am einfachsten. Das passt.`,
    },
    C.reibung,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${MU_G}$?`,
    sym: MU_G,
    si: mu,
    kind: 'mu',
    wrongs: [...gc.shown, ...st1.kept.map((w) => ({ rule: w.rule, value: tan - w.value / (G * cos) }))],
    free: true,
    hint: 'Mit der Beschleunigung von eben; Taschenrechner auf Grad.',
    detailed: T`$${MU_G} = \tan ${s.alpha}^\circ - \frac{${fq(a, 'm/s^2')}}{9{,}81\,\mathrm{m/s^2} \cdot \cos ${s.alpha}^\circ} = ${numLatex(mu)}$.`,
    cards: [C.reibung],
  })
  const steps = [st1.step, gc.step, grenz, vs.step]
  if (!usable(steps, c.focus, REIB_RULES.messen)) return null
  return {
    task: {
      ref,
      instruction: 'Schiefe Ebene: Gleitreibungszahl messen',
      note: `${s.lay} ${inclineText(s)} Man lässt ${s.b.acc} los; ${s.b.pron} rutscht aus der Ruhe $l = ${given(l, 'm')}$ weit ${sit.down} und braucht dafür $t = ${given(t, 's')}$. ${G_TEXT} Löse erst allgemein: Wie groß ist die Gleitreibungszahl $${MU_G}$?`,
      steps,
      cards: [C.reibung],
      answerLabel: MU_G,
      resultLatex: T`${MU_G} = ${numLatex(mu)}`,
      resultForces: slopeFigure({ spec: specOf(s, { mode: 'reibung', muG: mu }), alpha: s.alpha, stage: 'done' }),
    },
    form: 'se-r:3:messen',
    substance: sub(s),
  }
}

function reibTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = REIB_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => REIB_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as ReibVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as ReibVariant
  switch (variant) {
    case 'grenzwinkel': {
      const ask = focus === 'phys-rol-gleit-statt-haft' ? 'winkel' : rng.pick(['winkel', 'mu'] as const)
      return attempt(() => grenzTask(c, ref, rng.pick(roughSits), ask))
    }
    case 'haftreibung':
      return attempt(() => haftTask(c, ref, rng.pick(roughSits)))
    case 'gleiten':
      return attempt(() => gleitenTask(c, ref, rng.pick(roughSits)))
    case 'loslassen': {
      // der Fall vor den Versuchen, sonst gewönne der häufiger mögliche; Fehler nur eines Falls wählen ihn
      const onlyMoves = ['phys-se-normal-mg', 'phys-rol-haft-unbegrenzt', 'phys-rol-haft-gleit', 'phys-rol-haft-gleich-last']
      const onlyRest = ['phys-rol-gleit-statt-haft', 'phys-rol-haft-maximal', 'phys-se-sin-cos']
      const moves = focus && onlyMoves.includes(focus) ? true : focus && onlyRest.includes(focus) ? false : rng.chance(0.5)
      return attempt(() => loslassenTask(c, ref, rng.pick(roughSits), moves))
    }
    case 'weg':
      return attempt(() => wegTask(c, ref, rng.pick(roughSits), rng.pick(['t', 'v'] as const)))
    case 'hinaufziehen':
      return attempt(() => hinaufReibTask(c, ref, rng.pick(roughSits), rng.pick(['gleich', 'beschl'] as const)))
    case 'bergauf':
      return attempt(() => bergaufTask(c, ref, rng.pick(roughSits)))
    case 'messen':
      return attempt(() => messenTask(c, ref, rng.pick(roughSits)))
  }
}

// ================================================================ Rechenarten

export const EBENE_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'hangabtrieb',
    part: EBENE_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([HANG_LEVEL_RULES[1], HANG_LEVEL_RULES[2], HANG_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => hangTask(level, rng, ref, focus),
    example: (level, rng, sub) => hangTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'rutschen',
    part: EBENE_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([REIB_LEVEL_RULES[1], REIB_LEVEL_RULES[2], REIB_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => reibTask(level, rng, ref, focus),
    example: (level, rng, sub) => reibTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
