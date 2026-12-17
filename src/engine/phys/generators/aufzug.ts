import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type AccelSpec, type ForceAccel, type ForceFigure, G } from '../forces.ts'
import { angleTex, shownAngle } from '../forceAdd.ts'
import { MU_G_TEX, MU_H_TEX } from '../friction.ts'
import { numLatex, plainLatex, ratOf, sig3 } from '../gravity.ts'
import { FT_TEX, accelFigure, accelResult } from '../inertia.ts'
import { unitTex } from '../motion.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { FN_TEX, FRG_TEX, FRH_MAX_TEX, FRH_TEX, FS_TEX } from '../slope.ts'
import { type Wrong, cap, textChoices } from './gleichfoermig.ts'
import { type PhysCalc, type PhysGenerator, physChoices } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3d-1), Baustein „Aufzug und Trägheitskräfte“ (Id „aufzug“; docs/PHYSIK.md, „Kräfte“: Aufzug und
// Trägheitskräfte, Aufzug mit Gegengewicht, Größte Beschleunigung beim Heben; Trägheitskraft F_T = −m a, d'Alembert). Zwei
// Rechenarten, beide auch frei:
// - „aufzug“: Grundlagen Normalkraft einer Person auf der Waage, Anzeige der Waage in kg, Seilkraft der Kabine (je zuerst: Wohin zeigt
//   die Beschleunigung?). Vertiefung Beschleunigung aus der Anzeige, Normalkraft nach Anfahren oder Bremsen aus v und t bzw. s.
//   Klausurniveau Aufzug mit Gegengewicht ohne Motor, größte Beschleunigung beim Heben oder Abbremsen am Seil, Fangvorrichtung
//   (Vielfaches der Gewichtskraft); je Ansatz bzw. allgemein, Grenzfall, einsetzen.
// - „traegheit“ (waagerecht beschleunigte Fahrzeuge): Grundlagen Trägheitskraft auf einen Fahrgast (Richtung, Betrag) und Beschleunigung
//   aus der Kraft der Lehne oder des Gurts. Vertiefung Lot im Fahrzeug (Ausschlag tan φ = a/g oder Beschleunigung daraus), Ladung auf
//   der Ladefläche (größte Beschleunigung, rutscht sie?). Klausurniveau kürzester Bremsweg mit loser Ladung, Fadenkraft eines Lots.
// Bild „Aufzug und Trägheitskraft“ (phys/inertia.ts): in den Schritten nur das Gegebene, beim Ergebnis alle Kräfte mit Regler für die
// Beschleunigung, Sicht von außen oder im beschleunigten System, im Aufzug „Fahrt abspielen“.

const T = String.raw
export const AUFZUG_PART = 'aufzug'
export const AUFZUG_CARDS = {
  waage: 'phys-aufzug',
  seil: 'phys-aufzug-seil',
  traegheit: 'phys-traegheitskraft',
  lot: 'phys-traegheit-lot',
} as const
const C = AUFZUG_CARDS

const G_TEXT = T`Rechne mit $g = 9{,}81\,\mathrm{m/s^2}$.`
const MU_H = MU_H_TEX
const MU_G = MU_G_TEX
const RAD = Math.PI / 180
const MA_TEX = T`m_\mathrm{A}`
const FMAX_TEX = T`F_\mathrm{max}`

// ---------------------------------------------------------------- Zahlen und Antworten

type Unit = 'N' | 'kN' | 'm/s^2' | 's' | 'm' | 'm/s' | 'kg'
type Kind = Unit | 'angle' | 'factor'
const FACTOR: Readonly<Record<Unit, number>> = { N: 1, kN: 1000, 'm/s^2': 1, s: 1, m: 1, 'm/s': 1, kg: 1 }
const OPTIONS: Readonly<Record<Unit, readonly string[]>> = {
  N: ['N', 'kN', 'kg'],
  kN: ['kN', 'N', 'kg'],
  'm/s^2': ['m/s^2', 'm/s', 'N'],
  s: ['s', 'min', 'm/s'],
  m: ['m', 'cm', 'km', 'm/s'],
  'm/s': ['m/s', 'km/h', 'm/s^2'],
  kg: ['kg', 'g', 'N'],
}
const ANGLE_TOLERANCE = { share: 0.003, absolute: 0.1 }
const forceKind = (newton: number): Unit => (newton >= 1e4 ? 'kN' : 'N')
const shownOf = (si: number, k: Kind) => (k === 'angle' ? shownAngle(si) : k === 'factor' ? sig3(si) : sig3(si / FACTOR[k]))
const valueTex = (si: number, k: Kind) => (k === 'angle' ? angleTex(si) : k === 'factor' ? numLatex(si) : T`${numLatex(si / FACTOR[k])}\,${unitTex(k)}`)
// gegebene Zahl, wie sie im Text steht
const given = (x: number, u: string) => T`${plainLatex(x)}\,${unitTex(u)}`
const fq = (si: number, k: Unit) => valueTex(si, k)
const nice = (x: number, digits = 2) => Number(x.toPrecision(digits))
function givenForce(newton: number, digits = 2): { readonly F: number; readonly tex: string } {
  const u = forceKind(newton)
  const shown = nice(newton / FACTOR[u], digits)
  return { F: shown * FACTOR[u], tex: given(shown, u) }
}

type Ctx = { readonly rng: Rng; readonly focus: string | undefined }

type ValueSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly sym: string
  // Wert in SI (Winkel in Grad, Vielfaches ohne Einheit), angezeigt in kind
  readonly si: number
  readonly kind: Kind
  readonly wrongs: readonly Wrong[]
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly forces?: ForceFigure
  readonly free?: boolean
}

// Schritt mit einer Zahl (wie in „Reibung“): falsche Werte positiv, mindestens 6 % neben der Lösung und 3 % auseinander, der geübte
// Fehler zuerst. kept: falsche Werte, die als Antwort dastehen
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
  const ratShown = (si: number) => ratOf(o.kind === 'angle' || o.kind === 'factor' ? si : si / FACTOR[o.kind])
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
      : o.kind === 'factor'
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

// Formel wählen: falsche nur, wo sie mit den Werten der Aufgabe etwas anderes (Positives) ergeben; shown: falsche, die dastehen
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

// Auswahl aus Gleichungen oder Sätzen ohne Wert (Ansatz, Richtung, Entscheidung, Grenzfall): jede falsche steht da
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

type Noun = { readonly nom: string; readonly acc: string; readonly dat: string; readonly ind: string; readonly pron: string; readonly poss: string }
const der = (w: string): Noun => ({ nom: `der ${w}`, acc: `den ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, pron: 'er', poss: 'seiner' })
const die = (w: string): Noun => ({ nom: `die ${w}`, acc: `die ${w}`, dat: `der ${w}`, ind: `eine ${w}`, pron: 'sie', poss: 'ihrer' })
const das = (w: string): Noun => ({ nom: `das ${w}`, acc: `das ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, pron: 'es', poss: 'seiner' })

type MassUnit = 'g' | 'kg' | 't'
const UNIT_KG: Readonly<Record<MassUnit, number>> = { g: 0.001, kg: 1, t: 1000 }
// Masse in g oder t nicht umgerechnet: Werte, die linear in m sind, um den Faktor 1000 daneben (inverse: m im Nenner)
const massSlip = (unit: MassUnit, value: number, inverse = false): Wrong[] => {
  if (unit === 'kg') return []
  const up = unit === 'g' ? !inverse : inverse
  return [{ rule: 'phys-kb-masse-nicht-kg', value: up ? value * 1000 : value / 1000 }]
}
const massTex = (mv: number, unit: string, sym = 'm') => T`$${sym} = ${given(mv, unit)}$`
const kgTex = (m: number) => given(m, 'kg')
const subOf = (id: string, ni: number) => `${id}-${ni}`

// Personen in einer Kabine (Masse in kg)
type Rider = { readonly id: string; readonly who: Noun; readonly masses: readonly number[] }
const RIDERS: readonly Rider[] = [
  { id: 'studentin', who: die('Studentin'), masses: [52, 58, 63, 67] },
  { id: 'monteur', who: der('Monteur'), masses: [78, 84, 91, 96] },
  { id: 'aerztin', who: die('Ärztin'), masses: [55, 61, 68, 72] },
  { id: 'hausmeister', who: der('Hausmeister'), masses: [70, 76, 83, 88] },
  { id: 'schueler', who: der('Schüler'), masses: [38, 44, 49, 54] },
  { id: 'technikerin', who: die('Technikerin'), masses: [60, 66, 74, 79] },
  { id: 'koch', who: der('Koch'), masses: [82, 89, 97, 104] },
]

// Aufzüge: Gebäude (Genitiv), Beschleunigungen (Beträge), Geschwindigkeiten, Bremswege; kmh: Geschwindigkeit auch in km/h
type Lift = { readonly id: string; readonly place: string; readonly accels: readonly number[]; readonly speeds: readonly number[]; readonly kmh?: boolean }
const LIFTS: readonly Lift[] = [
  { id: 'buero', place: 'eines Bürohauses', accels: [0.8, 1.0, 1.2, 1.5], speeds: [1.6, 2.0, 2.5] },
  { id: 'hotel', place: 'eines Hotels', accels: [0.6, 0.9, 1.1, 1.4], speeds: [1.0, 1.6, 2.0] },
  { id: 'klinik', place: 'einer Klinik', accels: [0.5, 0.7, 0.9], speeds: [0.8, 1.0, 1.2] },
  { id: 'turm', place: 'eines Fernsehturms', accels: [1.0, 1.2, 1.5], speeds: [5.0, 6.0, 7.0], kmh: true },
  { id: 'parkhaus', place: 'eines Parkhauses', accels: [0.7, 1.0, 1.3], speeds: [1.0, 1.5] },
  { id: 'hochhaus', place: 'eines Wolkenkratzers', accels: [0.9, 1.2, 1.5], speeds: [6.0, 8.0, 10.0], kmh: true },
  { id: 'kaufhaus', place: 'eines Kaufhauses', accels: [0.8, 1.1, 1.3], speeds: [1.0, 1.6] },
  { id: 'schiff', place: 'eines Kreuzfahrtschiffs', accels: [0.6, 0.8, 1.0], speeds: [1.0, 1.5] },
]

// Fahrt: anfahren oder bremsen, nach oben oder nach unten
type Case = 'an-auf' | 'brems-auf' | 'an-ab' | 'brems-ab'
const CASES: readonly Case[] = ['an-auf', 'brems-auf', 'an-ab', 'brems-ab']
const isUp = (k: Case) => k.endsWith('auf')
const isBrake = (k: Case) => k.startsWith('brems')
// Beschleunigung nach oben: nach oben anfahren oder nach unten bremsen
const aUpOf = (k: Case) => k === 'an-auf' || k === 'brems-ab'
function phaseText(k: Case, aTex: string): string {
  switch (k) {
    case 'an-auf':
      return T`fährt nach oben an und wird dabei mit $a = ${aTex}$ schneller`
    case 'brems-auf':
      return T`fährt nach oben und bremst vor dem Halt mit $a = ${aTex}$ ab`
    case 'an-ab':
      return T`fährt nach unten an und wird dabei mit $a = ${aTex}$ schneller`
    case 'brems-ab':
      return T`fährt nach unten und bremst vor dem Halt mit $a = ${aTex}$ ab`
  }
}
const travelOf = (k: Case): AccelSpec['travel'] => (isUp(k) ? 'auf' : 'ab')

// Wohin zeigt die Beschleunigung? Gegenrichtung: nach der Fahrtrichtung geurteilt (beim Bremsen) bzw. mit der Richtung verwechselt,
// in die man gedrückt wird (beim Anfahren)
function dirStep(c: Ctx, k: Case, what: string, card: string, forces: ForceFigure): GuidedStep {
  const up = aUpOf(k)
  const right = up ? 'Nach oben.' : 'Nach unten.'
  const opposite = up ? 'Nach unten.' : 'Nach oben.'
  return textStep(c, {
    id: 'richtung',
    title: 'Richtung der Beschleunigung',
    question: `In welche Richtung zeigt die Beschleunigung ${what}?`,
    right,
    wrong: [
      { rule: isBrake(k) ? 'phys-af-fahrtrichtung' : 'phys-af-a-wie-traegheit', content: opposite },
      { rule: 'phys-af-keine-beschleunigung', content: 'Es gibt keine: $a = 0$.' },
    ],
    hint: 'Die Beschleunigung zeigt dorthin, wohin sich die Geschwindigkeit ändert: Wird etwas langsamer, zeigt sie gegen die Fahrt.',
    detailed: isBrake(k)
      ? `Der Aufzug fährt nach ${isUp(k) ? 'oben' : 'unten'} und wird langsamer: Die Beschleunigung zeigt gegen die Fahrt, also nach ${up ? 'oben' : 'unten'}.`
      : `Der Aufzug fährt nach ${isUp(k) ? 'oben' : 'unten'} an und wird schneller: Die Beschleunigung zeigt in Fahrtrichtung, also nach ${up ? 'oben' : 'unten'}.`,
    cards: [card],
    forces,
    formula: false,
  })
}

// Formel für eine Kraft im Aufzug, m (g ± a): Vorzeichen falsch (nach der Fahrtrichtung beim Bremsen), Beschleunigung oder Gewicht vergessen
function liftFormula(c: Ctx, o: { k: Case | null; sym: string; mTex: string; m: number; a: number; question: string; card: string; detailed: string; forces?: ForceFigure; extra?: readonly AltFx[] }): { step: GuidedStep; shown: Wrong[] } {
  const up = o.k === null ? o.a > 0 : aUpOf(o.k)
  const a = Math.abs(o.a)
  const pm = up ? '+' : '-'
  const mp = up ? '-' : '+'
  const signRule = o.k !== null && isBrake(o.k) ? 'phys-af-fahrtrichtung' : 'phys-af-vorzeichen'
  return formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: o.question,
    right: { tex: T`${o.sym} = ${o.mTex}\,(g ${pm} a)`, f: () => o.m * (G + (up ? a : -a)) },
    alts: [
      { rule: signRule, tex: T`${o.sym} = ${o.mTex}\,(g ${mp} a)`, f: () => o.m * (G + (up ? -a : a)) },
      { rule: 'phys-af-a-vergessen', tex: T`${o.sym} = ${o.mTex}\,g`, f: () => o.m * G },
      { rule: 'phys-af-g-vergessen', tex: T`${o.sym} = ${o.mTex}\,a`, f: () => o.m * a },
      ...(o.extra ?? []),
    ],
    hint: 'Achse nach oben: Die Summe der Kräfte ist $m\\,a$, mit dem Vorzeichen der Beschleunigung.',
    detailed: o.detailed,
    cards: [o.card],
    ...(o.forces ? { forces: o.forces } : {}),
  })
}

const personSpec = (m: number, travel: AccelSpec['travel'], body: string, extra: Partial<AccelSpec> = {}): AccelSpec => ({ scene: 'person', m, travel, body, ...extra })
// Bildunterschriften: den Satz zu „Fahrt abspielen“ nur, wenn es den Knopf gibt (ride)
const PERSON_CAPTION = (up: boolean, ride: boolean) =>
  T`Verschiebe die Beschleunigung: Zeigt sie nach oben, drückt die Waage stärker als die Gewichtskraft, zeigt sie nach unten, schwächer. Bei $a = g$ nach unten fällt die Kabine frei, und die Waage zeigt $0$.${ride ? ` „Fahrt abspielen“ zeigt eine ganze Fahrt nach ${up ? 'oben' : 'unten'}: Nur beim Anfahren und beim Bremsen ändert sich die Anzeige.` : ''} Im Aufzug betrachtet kommt die Trägheitskraft $${FT_TEX}$ dazu; dann heben sich alle Kräfte auf.`
const CABIN_CAPTION = T`Verschiebe die Beschleunigung: Zeigt sie nach oben, zieht das Seil stärker als die Gewichtskraft, zeigt sie nach unten, schwächer. „Fahrt abspielen“ zeigt eine ganze Fahrt. In der Kabine betrachtet kommt die Trägheitskraft $${FT_TEX}$ dazu; dann heben sich alle Kräfte auf.`
const LOAD_CAPTION = T`Verschiebe die Beschleunigung: Zeigt sie nach oben, zieht das Seil stärker als die Gewichtskraft, zeigt sie nach unten, schwächer. Mitbewegt betrachtet kommt die Trägheitskraft $${FT_TEX}$ dazu; dann heben sich alle Kräfte auf.`
function personResult(spec: AccelSpec, a: number, ride: number | null): ForceFigure {
  const accel: ForceAccel = { spec, a, min: -G, max: Math.max(5, Math.ceil(a + 1)), caption: PERSON_CAPTION(spec.travel !== 'ab', ride !== null), ...(ride !== null ? { ride } : {}) }
  return accelResult(accel)
}

// ================================================================ Rechenart „aufzug“

type LiftVariant = 'normal' | 'anzeige' | 'seil' | 'beschleunigung' | 'fahrt' | 'gegengewicht' | 'max' | 'notbremse'
const LIFT_VARIANTS: Readonly<Record<1 | 2 | 3, readonly LiftVariant[]>> = {
  1: ['normal', 'anzeige', 'seil'],
  2: ['beschleunigung', 'fahrt'],
  3: ['gegengewicht', 'max', 'notbremse'],
}
const DIR_RULES = ['phys-af-fahrtrichtung', 'phys-af-a-wie-traegheit', 'phys-af-keine-beschleunigung']
const FORMULA_RULES = ['phys-af-vorzeichen', 'phys-af-a-vergessen', 'phys-af-g-vergessen']
const LIFT_RULES: Readonly<Record<LiftVariant, readonly string[]>> = {
  normal: [...DIR_RULES, ...FORMULA_RULES],
  anzeige: [...DIR_RULES, 'phys-af-vorzeichen', 'phys-af-a-vergessen', 'phys-af-anzeige-newton'],
  seil: [...DIR_RULES, ...FORMULA_RULES, 'phys-kb-masse-nicht-kg'],
  beschleunigung: [...DIR_RULES, 'phys-af-gewicht-nicht-abgezogen', 'phys-af-falsche-masse', 'phys-kb-kehrwert'],
  fahrt: ['phys-bew-mal-statt-geteilt', 'phys-bew-kehrwert', 'phys-bew-nicht-umgerechnet', 'phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen', 'phys-af-fahrtrichtung', ...FORMULA_RULES],
  gegengewicht: ['phys-rol-nur-eine-masse', 'phys-rol-gegengewicht-vergessen', 'phys-rol-a-g', 'phys-kb-grenzfall', 'phys-af-vorzeichen', 'phys-af-kabinenmasse', 'phys-af-a-vergessen'],
  max: ['phys-af-gewicht-nicht-abgezogen', 'phys-af-fahrtrichtung', 'phys-af-vorzeichen', 'phys-rb-masse-nicht-geteilt', 'phys-kb-grenzfall', 'phys-kb-masse-nicht-kg'],
  notbremse: ['phys-af-fahrtrichtung', 'phys-af-g-vergessen', 'phys-af-vielfaches-ohne-gewicht', 'phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen', 'phys-kb-grenzfall'],
}
export const LIFT_LEVEL_RULES = levelRules(LIFT_VARIANTS, LIFT_RULES)

type RiderSetup = { readonly r: Rider; readonly lift: Lift; readonly m: number; readonly who: Noun }
function riderSetup(c: Ctx, r = c.rng.pick(RIDERS), lift = c.rng.pick(LIFTS)): RiderSetup {
  return { r, lift, m: c.rng.pick(r.masses), who: r.who }
}
const riderLay = (s: RiderSetup) => `Im Aufzug ${s.lift.place} steht ${s.who.ind} mit der Masse ${massTex(s.m, 'kg')} auf einer Personenwaage.`
const SCALE_TEXT = 'Die Waage ist in Kilogramm beschriftet: Sie zeigt die Kraft, mit der sie gedrückt wird, geteilt durch $g$.'

function normalTask(c: Ctx, ref: TaskRef, k: Case): PhysCalc | null {
  const s = riderSetup(c)
  const a = c.rng.pick(s.lift.accels)
  const signed = aUpOf(k) ? a : -a
  const FN = s.m * (G + signed)
  const u = forceKind(FN)
  const spec = personSpec(s.m, travelOf(k), s.who.nom)
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const st1 = dirStep(c, k, 'des Aufzugs', C.waage, fig)
  const pm = signed > 0 ? '+' : '-'
  const fs = liftFormula(c, {
    k,
    sym: FN_TEX,
    mTex: 'm',
    m: s.m,
    a: signed,
    question: T`Welche Formel gilt für die Normalkraft $${FN_TEX}$ der Waage auf ${s.who.acc}?`,
    card: C.waage,
    detailed: T`Auf ${s.who.acc} wirken die Gewichtskraft $m\,g$ nach unten und die Normalkraft $${FN_TEX}$ nach oben. Mit der Achse nach oben gilt $${FN_TEX} - m\,g = ${signed > 0 ? '' : '-'}m\,a$, also $${FN_TEX} = m\,(g ${pm} a)$.`,
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Normalkraft $${FN_TEX}$?`,
    sym: FN_TEX,
    si: FN,
    kind: u,
    wrongs: fs.shown,
    free: true,
    hint: 'Setze den Betrag der Beschleunigung ein; das Vorzeichen steckt schon in der Formel.',
    detailed: T`$${FN_TEX} = m\,(g ${pm} a) = ${kgTex(s.m)} \cdot (9{,}81 ${pm} ${plainLatex(a)})\,\mathrm{m/s^2} = ${fq(FN, u)}$.`,
    cards: [C.waage],
  })
  const steps = [st1, fs.step, vs.step]
  if (!usable(steps, c.focus, LIFT_RULES.normal)) return null
  return {
    task: {
      ref,
      instruction: 'Aufzug: Normalkraft auf der Waage',
      note: `${riderLay(s)} Der Aufzug ${phaseText(k, given(a, 'm/s^2'))}. ${G_TEXT} Wie groß ist die Normalkraft $${FN_TEX}$ der Waage auf ${s.who.acc}?`,
      steps,
      cards: [C.waage],
      answerLabel: FN_TEX,
      resultLatex: T`${FN_TEX} = ${fq(FN, u)}`,
      resultForces: personResult(spec, signed, a),
    },
    form: `af:1:normal:${k}`,
    substance: subOf(s.r.id, LIFTS.indexOf(s.lift)),
  }
}

function anzeigeTask(c: Ctx, ref: TaskRef, k: Case): PhysCalc | null {
  const s = riderSetup(c)
  const a = c.rng.pick(s.lift.accels)
  const signed = aUpOf(k) ? a : -a
  const mA = (s.m * (G + signed)) / G
  const spec = personSpec(s.m, travelOf(k), s.who.nom)
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const st1 = dirStep(c, k, 'des Aufzugs', C.waage, fig)
  const up = signed > 0
  const pm = up ? '+' : '-'
  const mp = up ? '-' : '+'
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für die Anzeige $${MA_TEX}$ der Waage?`,
    right: { tex: T`${MA_TEX} = \frac{${FN_TEX}}{g} = \frac{m\,(g ${pm} a)}{g}`, f: () => mA },
    alts: [
      { rule: isBrake(k) ? 'phys-af-fahrtrichtung' : 'phys-af-vorzeichen', tex: T`${MA_TEX} = \frac{m\,(g ${mp} a)}{g}`, f: () => (s.m * (G - signed)) / G },
      { rule: 'phys-af-a-vergessen', tex: T`${MA_TEX} = m`, f: () => s.m },
      { rule: 'phys-af-anzeige-newton', tex: T`${MA_TEX} = m\,(g ${pm} a)`, f: () => s.m * (G + signed) },
    ],
    hint: T`Die Waage zeigt die Normalkraft geteilt durch $g$; die Normalkraft hängt von der Beschleunigung ab.`,
    detailed: T`Die Normalkraft ist $${FN_TEX} = m\,(g ${pm} a)$, denn mit der Achse nach oben ist $${FN_TEX} - m\,g = ${up ? '' : '-'}m\,a$. Die Waage teilt sie durch $g$: $${MA_TEX} = \frac{m\,(g ${pm} a)}{g}$.`,
    cards: [C.waage],
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Was zeigt die Waage an?`,
    sym: MA_TEX,
    si: mA,
    kind: 'kg',
    wrongs: fs.shown,
    free: true,
    hint: 'Die Waage zeigt mehr als die Masse, wenn die Beschleunigung nach oben zeigt, sonst weniger.',
    detailed: T`$${MA_TEX} = \frac{${kgTex(s.m)} \cdot (9{,}81 ${pm} ${plainLatex(a)})\,\mathrm{m/s^2}}{9{,}81\,\mathrm{m/s^2}} = ${fq(mA, 'kg')}$. Die Masse von ${s.who.dat} bleibt $${kgTex(s.m)}$; nur die Kraft auf die Waage ändert sich.`,
    cards: [C.waage],
  })
  const steps = [st1, fs.step, vs.step]
  if (!usable(steps, c.focus, LIFT_RULES.anzeige)) return null
  return {
    task: {
      ref,
      instruction: 'Aufzug: Anzeige der Waage',
      note: `${riderLay(s)} ${SCALE_TEXT} Der Aufzug ${phaseText(k, given(a, 'm/s^2'))}. ${G_TEXT} Was zeigt die Waage dabei an?`,
      steps,
      cards: [C.waage],
      answerLabel: MA_TEX,
      resultLatex: T`${MA_TEX} = ${fq(mA, 'kg')}`,
      resultForces: personResult(spec, signed, a),
    },
    form: `af:1:anzeige:${k}`,
    substance: subOf(s.r.id, LIFTS.indexOf(s.lift)),
  }
}

// Kabinen am Seil (Masse samt Ladung)
type Load = { readonly id: string; readonly lead: string; readonly pron: string; readonly unit: MassUnit; readonly masses: readonly number[]; readonly accels: readonly number[] }
const LOADS: readonly Load[] = [
  { id: 'fabrik', lead: 'Die Kabine eines Lastenaufzugs in einer Fabrik', pron: 'Sie', unit: 't', masses: [1.2, 1.5, 1.8, 2.4], accels: [0.5, 0.8, 1.0] },
  { id: 'bergwerk', lead: 'Der Förderkorb eines Bergwerks', pron: 'Er', unit: 't', masses: [4.5, 6.0, 7.5, 9.0], accels: [1.0, 1.5, 2.0] },
  { id: 'baustelle', lead: 'Die Kabine eines Bauaufzugs', pron: 'Sie', unit: 'kg', masses: [450, 600, 750, 900], accels: [0.6, 0.9, 1.2] },
  { id: 'klinik', lead: 'Die Kabine eines Bettenaufzugs in einer Klinik', pron: 'Sie', unit: 'kg', masses: [1300, 1600, 1900], accels: [0.5, 0.7] },
  { id: 'parkhaus', lead: 'Die Plattform eines Autoaufzugs', pron: 'Sie', unit: 't', masses: [2.8, 3.2, 3.6], accels: [0.4, 0.6, 0.8] },
  { id: 'buehne', lead: 'Das Hubpodium einer Theaterbühne', pron: 'Es', unit: 't', masses: [3.0, 4.0, 5.0], accels: [0.3, 0.5] },
  { id: 'wohnhaus', lead: 'Die Kabine eines Personenaufzugs mit sechs Fahrgästen', pron: 'Sie', unit: 'kg', masses: [980, 1100, 1250], accels: [0.8, 1.0, 1.2] },
]

function seilTask(c: Ctx, ref: TaskRef, k: Case): PhysCalc | null {
  const ld = c.rng.pick(LOADS)
  const mv = c.rng.pick(ld.masses)
  const m = mv * UNIT_KG[ld.unit]
  const a = c.rng.pick(ld.accels)
  const signed = aUpOf(k) ? a : -a
  const FS = m * (G + signed)
  const u = forceKind(FS)
  const spec: AccelSpec = { scene: 'kabine', m, travel: travelOf(k), body: 'die Kabine', kN: u === 'kN' }
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const st1 = dirStep(c, k, 'der Kabine', C.seil, fig)
  const pm = signed > 0 ? '+' : '-'
  const fs = liftFormula(c, {
    k,
    sym: FS_TEX,
    mTex: 'm',
    m,
    a: signed,
    question: T`Welche Formel gilt für die Seilkraft $${FS_TEX}$?`,
    card: C.seil,
    detailed: T`Auf die Kabine wirken die Gewichtskraft $m\,g$ nach unten und die Seilkraft $${FS_TEX}$ nach oben. Mit der Achse nach oben gilt $${FS_TEX} - m\,g = ${signed > 0 ? '' : '-'}m\,a$, also $${FS_TEX} = m\,(g ${pm} a)$.`,
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Seilkraft $${FS_TEX}$?`,
    sym: FS_TEX,
    si: FS,
    kind: u,
    wrongs: [...fs.shown, ...massSlip(ld.unit, FS)],
    free: true,
    hint: 'Masse in Kilogramm, den Betrag der Beschleunigung mit dem Vorzeichen der Formel.',
    detailed: T`$${FS_TEX} = m\,(g ${pm} a) = ${kgTex(m)} \cdot (9{,}81 ${pm} ${plainLatex(a)})\,\mathrm{m/s^2} = ${fq(FS, u)}$.`,
    cards: [C.seil],
  })
  const steps = [st1, fs.step, vs.step]
  if (!usable(steps, c.focus, LIFT_RULES.seil)) return null
  return {
    task: {
      ref,
      instruction: 'Aufzug: Seilkraft',
      note: `${ld.lead} hat samt Ladung die Masse ${massTex(mv, ld.unit)} und hängt an einem Seil. ${ld.pron} ${phaseText(k, given(a, 'm/s^2'))}. ${G_TEXT} Wie groß ist die Seilkraft $${FS_TEX}$?`,
      steps,
      cards: [C.seil],
      answerLabel: FS_TEX,
      resultLatex: T`${FS_TEX} = ${fq(FS, u)}`,
      resultForces: accelResult({ spec, a: signed, min: -3, max: 3, caption: CABIN_CAPTION, ride: a }),
    },
    form: `af:1:seil:${k}`,
    substance: subOf(ld.id, ld.masses.indexOf(mv)),
  }
}

// Stufe 2: Beschleunigung aus der Anzeige der Waage
function beschleunigungTask(c: Ctx, ref: TaskRef, k: Case): PhysCalc | null {
  const s = riderSetup(c)
  const up = aUpOf(k)
  const a0 = c.rng.pick(s.lift.accels)
  // Anzeige auf eine Nachkommastelle, die Beschleunigung aus der gerundeten Anzeige
  const mA = Math.round(((s.m * (G + (up ? a0 : -a0))) / G) * 10) / 10
  const a = Math.abs(mA / s.m - 1) * G
  if (a < 0.3) return null
  const spec = personSpec(s.m, travelOf(k), s.who.nom)
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const st1 = dirStep(c, k, 'des Aufzugs', C.waage, fig)
  const frac = T`\frac{${MA_TEX}}{m}`
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: 'Welche Formel gilt für den Betrag der Beschleunigung?',
    right: { tex: up ? T`a = \left(${frac} - 1\right) g` : T`a = \left(1 - ${frac}\right) g`, f: () => a },
    alts: [
      { rule: 'phys-af-gewicht-nicht-abgezogen', tex: T`a = ${frac}\,g`, f: () => (mA / s.m) * G },
      { rule: 'phys-af-falsche-masse', tex: up ? T`a = \frac{${MA_TEX} - m}{${MA_TEX}}\,g` : T`a = \frac{m - ${MA_TEX}}{${MA_TEX}}\,g`, f: () => (Math.abs(mA - s.m) / mA) * G },
      { rule: 'phys-kb-kehrwert', tex: up ? T`a = \frac{m}{${MA_TEX} - m}\,g` : T`a = \frac{m}{m - ${MA_TEX}}\,g`, f: () => (s.m / Math.abs(mA - s.m)) * G },
    ],
    hint: T`Die Waage zeigt $${MA_TEX} = \frac{${FN_TEX}}{g}$; aus $${FN_TEX} - m\,g = \pm m\,a$ folgt die Beschleunigung.`,
    detailed: T`Die Waage zeigt $${MA_TEX} = \frac{${FN_TEX}}{g}$, also ist $${FN_TEX} = ${MA_TEX}\,g$. Mit der Achse nach oben gilt $${FN_TEX} - m\,g = ${up ? '' : '-'}m\,a$. Geteilt durch $m$: $a = ${up ? T`\left(${frac} - 1\right) g` : T`\left(1 - ${frac}\right) g`}$.`,
    cards: [C.waage],
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist der Betrag der Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: fs.shown,
    free: true,
    hint: 'Teile die Anzeige durch die wahre Masse.',
    detailed: T`$a = ${up ? T`\left(\frac{${kgTex(mA)}}{${kgTex(s.m)}} - 1\right)` : T`\left(1 - \frac{${kgTex(mA)}}{${kgTex(s.m)}}\right)`} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(a, 'm/s^2')}$, ${up ? 'nach oben' : 'nach unten'}.`,
    cards: [C.waage],
  })
  const steps = [st1, fs.step, vs.step]
  if (!usable(steps, c.focus, LIFT_RULES.beschleunigung)) return null
  const moving = isUp(k) ? 'nach oben fährt' : 'nach unten fährt'
  return {
    task: {
      ref,
      instruction: 'Aufzug: Beschleunigung aus der Anzeige',
      note: `${riderLay(s)} ${SCALE_TEXT} Während der Aufzug ${moving} und ${isBrake(k) ? 'bremst' : 'anfährt'}, zeigt die Waage ${massTex(mA, 'kg', MA_TEX)}. ${G_TEXT} Wie groß ist der Betrag der Beschleunigung des Aufzugs?`,
      steps,
      cards: [C.waage],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(a, 'm/s^2')}`,
      resultForces: personResult(spec, up ? a : -a, a),
    },
    form: `af:2:beschleunigung:${k}`,
    substance: subOf(s.r.id, LIFTS.indexOf(s.lift)),
  }
}

// Stufe 2: Normalkraft nach dem Anfahren (aus v und t) oder beim Bremsen (aus v und s)
function fahrtTask(c: Ctx, ref: TaskRef, k: Case, kmh: boolean): PhysCalc | null {
  const lifts = kmh ? LIFTS.filter((l) => l.kmh) : LIFTS
  const s = riderSetup(c, c.rng.pick(RIDERS), c.rng.pick(lifts))
  const v = c.rng.pick(s.lift.speeds)
  const brake = isBrake(k)
  const fast = v >= 5
  const t = brake ? 0 : c.rng.pick(fast ? [5.0, 6.0, 8.0, 10.0] : [1.5, 2.0, 2.5, 3.0, 4.0])
  const d = brake ? c.rng.pick(fast ? [12.0, 15.0, 20.0, 25.0, 30.0] : [1.0, 1.5, 2.0, 2.5, 3.0, 4.0]) : 0
  const a = brake ? (v * v) / (2 * d) : v / t
  if (a < 0.4 || a > 1.6) return null
  const vk = v * 3.6
  const vTex = kmh ? given(vk, 'km/h') : given(v, 'm/s')
  const spec = personSpec(s.m, travelOf(k), s.who.nom)
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const aWrongs: Wrong[] = brake
    ? [
        { rule: 'phys-bew-halb-vergessen', value: (v * v) / d },
        { rule: 'phys-bew-quadrat-vergessen', value: v / (2 * d) },
        ...(kmh ? [{ rule: 'phys-bew-nicht-umgerechnet', value: (vk * vk) / (2 * d) }] : []),
      ]
    : [{ rule: 'phys-bew-mal-statt-geteilt', value: v * t }, { rule: 'phys-bew-kehrwert', value: t / v }, ...(kmh ? [{ rule: 'phys-bew-nicht-umgerechnet', value: vk / t }] : [])]
  const st1 = valueStep(c, {
    id: 'beschleunigung',
    title: 'Beschleunigung',
    question: brake ? 'Wie groß ist der Betrag der Beschleunigung beim Bremsen?' : 'Wie groß ist die Beschleunigung beim Anfahren?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: aWrongs,
    hint: brake ? T`Gleichmäßig bis zum Stillstand: $v^2 = 2\,a\,s$.` : T`Gleichmäßig aus dem Stand: $v = a\,t$.`,
    detailed: brake
      ? T`Aus $v^2 = 2\,a\,s$: $a = \frac{v^2}{2\,s} = \frac{(${given(v, 'm/s')})^2}{2 \cdot ${given(d, 'm')}} = ${fq(a, 'm/s^2')}$.`
      : T`Aus $v = a\,t$: $a = \frac{v}{t} = \frac{${given(v, 'm/s')}}{${given(t, 's')}} = ${fq(a, 'm/s^2')}$.`,
    cards: [C.waage],
    forces: fig,
  })
  const signed = aUpOf(k) ? a : -a
  const pm = signed > 0 ? '+' : '-'
  const fs = liftFormula(c, {
    k,
    sym: FN_TEX,
    mTex: 'm',
    m: s.m,
    a: signed,
    question: T`Welche Formel gilt dabei für die Normalkraft $${FN_TEX}$ auf ${s.who.acc}?`,
    card: C.waage,
    detailed: T`Der Aufzug ${brake ? 'wird langsamer' : 'wird schneller'}, die Beschleunigung zeigt nach ${signed > 0 ? 'oben' : 'unten'}. Mit der Achse nach oben gilt $${FN_TEX} - m\,g = ${signed > 0 ? '' : '-'}m\,a$, also $${FN_TEX} = m\,(g ${pm} a)$.`,
  })
  const FN = s.m * (G + signed)
  const u = forceKind(FN)
  // Fehler der Beschleunigung, die dastanden, mit der richtigen Formel weitergerechnet
  const carried = st1.kept.map((w) => ({ rule: w.rule, value: s.m * (G + (signed > 0 ? w.value : -w.value)) }))
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Normalkraft $${FN_TEX}$?`,
    sym: FN_TEX,
    si: FN,
    kind: u,
    wrongs: [...fs.shown, ...carried],
    free: true,
    hint: 'Nimm die Beschleunigung aus dem ersten Schritt.',
    detailed: T`$${FN_TEX} = ${kgTex(s.m)} \cdot (9{,}81 ${pm} ${numLatex(a)})\,\mathrm{m/s^2} = ${fq(FN, u)}$.`,
    cards: [C.waage],
  })
  const steps = [st1.step, fs.step, vs.step]
  if (!usable(steps, c.focus, LIFT_RULES.fahrt)) return null
  const dir = isUp(k) ? 'nach oben' : 'nach unten'
  const motion = brake
    ? T`fährt mit $v = ${vTex}$ ${dir} und bremst auf der Strecke $s = ${given(d, 'm')}$ gleichmäßig bis zum Stillstand`
    : T`fährt aus dem Stand ${dir} an und hat nach $t = ${given(t, 's')}$ gleichmäßig die Geschwindigkeit $v = ${vTex}$ erreicht`
  return {
    task: {
      ref,
      instruction: brake ? 'Aufzug: Normalkraft beim Bremsen' : 'Aufzug: Normalkraft beim Anfahren',
      note: `${riderLay(s)} Der Aufzug ${motion}. ${G_TEXT} Mit welcher Kraft $${FN_TEX}$ drückt die Waage dabei auf ${s.who.acc}?`,
      steps,
      cards: [C.waage],
      answerLabel: FN_TEX,
      resultLatex: T`${FN_TEX} = ${fq(FN, u)}`,
      resultForces: personResult(spec, signed, a),
    },
    form: `af:2:fahrt:${k}${kmh ? ':kmh' : ''}`,
    substance: subOf(s.r.id, LIFTS.indexOf(s.lift)),
  }
}

// Stufe 3: Aufzug mit Gegengewicht ohne Motor (Prüfung): a aus beiden Massen, dann die Normalkraft auf die Person
const INSPECTORS: readonly Rider[] = [
  { id: 'pruefer', who: der('Prüfer'), masses: [72, 80, 88] },
  { id: 'prueferin', who: die('Prüferin'), masses: [58, 64, 70] },
  { id: 'techniker', who: der('Techniker'), masses: [76, 84, 93] },
  { id: 'monteurin', who: die('Monteurin'), masses: [61, 67, 74] },
]
function gegengewichtTask(c: Ctx, ref: TaskRef, rises: boolean): PhysCalc | null {
  const lift = c.rng.pick(LIFTS)
  const r = c.rng.pick(INSPECTORS)
  const m = c.rng.pick(r.masses)
  const mK = c.rng.pick([850, 950, 1050, 1150, 1250, 1400])
  const d = c.rng.pick([120, 160, 200, 250, 300])
  const mG = rises ? mK + d : mK - d
  const a = (Math.abs(mG - mK) / (mG + mK)) * G
  const KT = T`m_\mathrm{K}`
  const GT = T`m_\mathrm{G}`
  const spec = personSpec(m, 'stand', r.who.nom, { counterTex: GT, cabinTex: KT })
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const [hi, lo] = rises ? [GT, KT] : [KT, GT]
  const st1 = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: 'Stelle für Kabine und Gegengewicht je das 2. Axiom auf und löse allgemein: Wie groß ist der Betrag der Beschleunigung?',
    right: { tex: T`a = \frac{${hi} - ${lo}}{${GT} + ${KT}}\,g`, f: () => a },
    alts: [
      { rule: 'phys-rol-nur-eine-masse', tex: T`a = \frac{${hi} - ${lo}}{${lo}}\,g`, f: () => (Math.abs(mG - mK) / Math.min(mG, mK)) * G },
      { rule: 'phys-rol-gegengewicht-vergessen', tex: T`a = \frac{${hi}}{${GT} + ${KT}}\,g`, f: () => (Math.max(mG, mK) / (mG + mK)) * G },
      { rule: 'phys-rol-a-g', tex: 'a = g', f: () => G },
    ],
    hint: 'Beide hängen am selben Seil: gleiche Seilkraft, gleicher Betrag der Beschleunigung. Addiere die beiden Gleichungen.',
    detailed: T`Die schwerere Seite sinkt. Für sie gilt $${hi}\,a = ${hi}\,g - ${FS_TEX}$, für die leichtere $${lo}\,a = ${FS_TEX} - ${lo}\,g$. Addiert fällt $${FS_TEX}$ heraus: $(${GT} + ${KT})\,a = (${hi} - ${lo})\,g$.`,
    cards: [C.seil],
    forces: fig,
  })
  const st2 = grenzStep(
    c,
    {
      question: 'Prüfe die allgemeine Lösung: Was folgt, wenn Kabine und Gegengewicht gleich schwer wären?',
      right: 'Dann wäre $a = 0$: Beide blieben in Ruhe hängen.',
      wrong: ['Dann wäre $a = g$: Beide fielen frei.', 'Dann wäre $a = \\frac{g}{2}$: Jede Seite trüge die Hälfte.', 'Dann würde die Beschleunigung unendlich groß.'],
      detailed: 'Mit gleichen Massen ist der Zähler $0$, also $a = 0$. Das passt: Die beiden Gewichtskräfte heben sich über die Rollen auf. Darum hat ein Aufzug ein Gegengewicht; der Motor muss dann nur den Unterschied heben.',
    },
    C.seil,
  )
  const st3 = valueStep(c, {
    id: 'beschleunigung',
    title: 'Beschleunigung',
    question: 'Setze ein: Wie groß ist der Betrag der Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: st1.shown,
    hint: 'Setze die beiden Massen in die allgemeine Lösung ein.',
    detailed: T`$a = \frac{${given(Math.max(mG, mK), 'kg')} - ${given(Math.min(mG, mK), 'kg')}}{${given(mG + mK, 'kg')}} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(a, 'm/s^2')}$. Die Kabine ${rises ? 'steigt' : 'sinkt'}, die Beschleunigung der Kabine zeigt nach ${rises ? 'oben' : 'unten'}.`,
    cards: [C.seil],
  })
  const signed = rises ? a : -a
  const pm = rises ? '+' : '-'
  const fs = liftFormula(c, {
    k: null,
    sym: FN_TEX,
    mTex: 'm',
    m,
    a: signed,
    question: T`Welche Formel gilt für die Normalkraft $${FN_TEX}$ der Waage auf ${r.who.acc}?`,
    card: C.waage,
    detailed: T`${cap(r.who.nom)} wird mit der Kabine nach ${rises ? 'oben' : 'unten'} beschleunigt. Auf ${r.who.acc} wirken nur die eigene Gewichtskraft $m\,g$ und die Normalkraft: $${FN_TEX} - m\,g = ${rises ? '' : '-'}m\,a$, also $${FN_TEX} = m\,(g ${pm} a)$. Die Masse der Kabine steckt schon in $a$.`,
    extra: [{ rule: 'phys-af-kabinenmasse', tex: T`${FN_TEX} = ${KT}\,(g ${pm} a)`, f: () => mK * (G + signed) }],
  })
  const FN = m * (G + signed)
  const u = forceKind(FN)
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Normalkraft $${FN_TEX}$?`,
    sym: FN_TEX,
    si: FN,
    kind: u,
    wrongs: fs.shown,
    free: true,
    hint: T`Nimm die Masse von ${r.who.dat}, nicht die der Kabine.`,
    detailed: T`$${FN_TEX} = ${kgTex(m)} \cdot (9{,}81 ${pm} ${numLatex(a)})\,\mathrm{m/s^2} = ${fq(FN, u)}$.`,
    cards: [C.waage],
  })
  const steps = [st1.step, st2, st3.step, fs.step, vs.step]
  if (!usable(steps, c.focus, LIFT_RULES.gegengewicht)) return null
  const resultSpec = personSpec(m, rises ? 'auf' : 'ab', r.who.nom, { counterTex: GT, cabinTex: KT })
  return {
    task: {
      ref,
      instruction: 'Aufzug: Gegengewicht ohne Motor',
      note: T`Bei einer Prüfung im Aufzug ${lift.place} werden Motor und Bremse ausgekuppelt. Die Kabine hat samt Inhalt die Masse ${massTex(mK, 'kg', KT)}, das Gegengewicht am anderen Ende des Seils ${massTex(mG, 'kg', GT)}; beide setzen sich aus der Ruhe in Bewegung. In der Kabine steht ${r.who.ind} mit ${massTex(m, 'kg')} auf einer Waage. Reibung und die Massen von Seil und Rollen spielen keine Rolle. ${G_TEXT} Mit welcher Kraft $${FN_TEX}$ drückt die Waage auf ${r.who.acc}?`,
      steps,
      cards: [C.seil, C.waage],
      answerLabel: FN_TEX,
      resultLatex: T`${FN_TEX} = ${fq(FN, u)}`,
      resultForces: personResult(resultSpec, signed, null),
    },
    form: `af:3:gegengewicht:${rises ? 'auf' : 'ab'}`,
    substance: subOf(r.id, LIFTS.indexOf(lift)),
  }
}

// Stufe 3: größte Beschleunigung, wenn das Seil höchstens F_max hält (heben oder beim Herablassen abbremsen)
type Lifter = { readonly id: string; readonly thing: Noun; readonly lead: string; readonly unit: MassUnit; readonly masses: readonly number[] }
const LIFTERS: readonly Lifter[] = [
  { id: 'kran', thing: der('Betonkübel'), lead: 'Ein Baukran bewegt an seinem Seil einen Betonkübel', unit: 't', masses: [1.2, 1.6, 2.0, 2.5] },
  { id: 'hubschrauber', thing: die('Ladung'), lead: 'Ein Hubschrauber bewegt an einem Seil eine Ladung Baumaterial', unit: 'kg', masses: [600, 800, 1200] },
  { id: 'winde', thing: die('Kiste'), lead: 'Eine Seilwinde bewegt eine Kiste senkrecht', unit: 'kg', masses: [80, 120, 150, 200] },
  { id: 'bergwerk', thing: der('Förderkorb'), lead: 'Eine Fördermaschine bewegt einen Förderkorb im Schacht', unit: 't', masses: [5.0, 6.5, 8.0] },
  { id: 'bergung', thing: das('Auto'), lead: 'Ein Kranwagen bewegt ein Auto an einem Seil', unit: 't', masses: [1.1, 1.4, 1.8] },
  { id: 'werkstatt', thing: der('Motorblock'), lead: 'Ein Kettenzug in einer Werkstatt bewegt einen Motorblock', unit: 'kg', masses: [180, 240, 320] },
]
function maxTask(c: Ctx, ref: TaskRef, mode: 'heben' | 'senken'): PhysCalc | null {
  const lt = c.rng.pick(LIFTERS)
  const mv = c.rng.pick(lt.masses)
  const m = mv * UNIT_KG[lt.unit]
  const gf = givenForce(m * G * (1.1 + 0.22 * c.rng.next()))
  const Fm = gf.F
  const a = Fm / m - G
  if (a < 0.8 || a > 3.3) return null
  const senken = mode === 'senken'
  const up = isUp(senken ? 'brems-ab' : 'an-auf')
  const spec: AccelSpec = { scene: 'last', m, travel: up ? 'auf' : 'ab', body: lt.thing.nom, kN: forceKind(Fm) === 'kN' }
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Stelle das 2. Axiom für ${lt.thing.acc} auf, wenn das Seil gerade $${FMAX_TEX}$ hält (Achse nach oben, $a$ = Betrag der Beschleunigung).`,
    right: T`m\,a = ${FMAX_TEX} - m\,g`,
    wrong: [
      { rule: 'phys-af-gewicht-nicht-abgezogen', content: T`m\,a = ${FMAX_TEX}` },
      { rule: senken ? 'phys-af-fahrtrichtung' : 'phys-af-vorzeichen', content: T`m\,a = m\,g - ${FMAX_TEX}` },
    ],
    hint: senken ? 'Beim Abbremsen der Abwärtsfahrt zeigt die Beschleunigung nach oben.' : 'Beim Heben aus der Ruhe zeigt die Beschleunigung nach oben.',
    detailed: T`Auf ${lt.thing.acc} wirken die Seilkraft nach oben und die Gewichtskraft nach unten. Die Beschleunigung zeigt ${senken ? 'beim Abbremsen der Abwärtsfahrt' : 'beim Heben'} nach oben: $m\,a = ${FMAX_TEX} - m\,g$.`,
    cards: [C.seil],
    forces: fig,
  })
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: 'Löse allgemein nach der größten Beschleunigung auf.',
    right: { tex: T`a = \frac{${FMAX_TEX}}{m} - g`, f: () => a },
    alts: [
      { rule: 'phys-af-gewicht-nicht-abgezogen', tex: T`a = \frac{${FMAX_TEX}}{m}`, f: () => Fm / m },
      { rule: 'phys-rb-masse-nicht-geteilt', tex: T`a = ${FMAX_TEX} - m\,g`, f: () => Fm - m * G },
    ],
    hint: 'Teile durch die Masse.',
    detailed: T`Durch $m$ geteilt: $a = \frac{${FMAX_TEX}}{m} - g$. Ein Teil der Seilkraft trägt die Gewichtskraft, nur der Rest beschleunigt.`,
    cards: [C.seil],
  })
  const st3 = grenzStep(
    c,
    {
      question: 'Prüfe die allgemeine Lösung: Was folgt, wenn das Seil höchstens genau die Gewichtskraft halten könnte?',
      right: 'Dann wäre $a = 0$: Die Last ließe sich nur halten.',
      wrong: ['Dann wäre $a = g$: Die Last fiele frei herab.', 'Dann wäre $a = \\frac{g}{2}$: Das Seil trüge die Hälfte.', 'Dann würde die Beschleunigung unendlich groß.'],
      detailed: T`Mit $${FMAX_TEX} = m\,g$ ist $\frac{${FMAX_TEX}}{m} - g = 0$. Das passt: Die ganze Kraft des Seils braucht man dann zum Tragen, für eine Beschleunigung bleibt nichts.`,
    },
    C.seil,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die größte Beschleunigung?',
    sym: T`a_\mathrm{max}`,
    si: a,
    kind: 'm/s^2',
    wrongs: [...fs.shown, ...(lt.unit === 'kg' ? [] : [{ rule: 'phys-kb-masse-nicht-kg', value: Fm / mv - G }])],
    free: true,
    hint: 'Kraft in Newton, Masse in Kilogramm.',
    detailed: T`$a = \frac{${fq(Fm, 'N')}}{${kgTex(m)}} - 9{,}81\,\mathrm{m/s^2} = ${fq(a, 'm/s^2')}$.`,
    cards: [C.seil],
  })
  const steps = [st1, fs.step, st3, vs.step]
  if (!usable(steps, c.focus, LIFT_RULES.max)) return null
  const question = senken
    ? `${cap(lt.thing.nom)} wird herabgelassen und vor dem Aufsetzen abgebremst. Wie stark darf ${lt.thing.pron} dabei höchstens abgebremst werden?`
    : `Wie stark darf ${lt.thing.nom} beim Heben aus der Ruhe höchstens nach oben beschleunigt werden?`
  return {
    task: {
      ref,
      instruction: senken ? 'Aufzug: größte Verzögerung beim Herablassen' : 'Aufzug: größte Beschleunigung beim Heben',
      note: T`${lt.lead}; die Masse ist ${massTex(mv, lt.unit)}. Das Seil hält höchstens $${FMAX_TEX} = ${gf.tex}$. ${G_TEXT} ${question}`,
      steps,
      cards: [C.seil],
      answerLabel: T`a_\mathrm{max}`,
      resultLatex: T`a_\mathrm{max} = ${fq(a, 'm/s^2')}`,
      resultForces: accelResult({ spec, a, min: -3, max: 3.5, caption: LOAD_CAPTION }),
    },
    form: `af:3:max:${mode}`,
    substance: subOf(lt.id, lt.masses.indexOf(mv)),
  }
}

// Stufe 3: Fangvorrichtung bremst die Kabine bei der Fahrt nach unten auf der Strecke s; Vielfaches der Gewichtskraft
function notbremseTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const s = riderSetup(c, c.rng.pick(INSPECTORS))
  const v = c.rng.pick([1.5, 2.0, 2.5, 3.0, 3.5])
  const d = c.rng.pick([0.3, 0.4, 0.5, 0.6, 0.8, 1.0])
  const a = (v * v) / (2 * d)
  if (a < 2 || a > G) return null
  const n = 1 + a / G
  const spec = personSpec(s.m, 'ab', s.who.nom)
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Stelle das 2. Axiom für ${s.who.acc} beim Bremsen auf (Achse nach oben, $a$ = Betrag der Beschleunigung).`,
    right: T`m\,a = ${FN_TEX} - m\,g`,
    wrong: [
      { rule: 'phys-af-fahrtrichtung', content: T`m\,a = m\,g - ${FN_TEX}` },
      { rule: 'phys-af-g-vergessen', content: T`m\,a = ${FN_TEX}` },
    ],
    hint: 'Die Kabine fährt nach unten und wird langsamer: Wohin zeigt dann die Beschleunigung?',
    detailed: T`Die Kabine fährt nach unten und wird langsamer, die Beschleunigung zeigt nach oben. Auf ${s.who.acc} wirken die Normalkraft nach oben und die Gewichtskraft nach unten: $m\,a = ${FN_TEX} - m\,g$.`,
    cards: [C.seil],
    forces: fig,
  })
  const q = T`\frac{v^2}{2\,g\,s}`
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein: Das Wievielfache $n = \frac{${FN_TEX}}{m\,g}$ der Gewichtskraft ist die Normalkraft? Setze $a = \frac{v^2}{2\,s}$ ein.`,
    right: { tex: T`n = 1 + ${q}`, f: () => n },
    alts: [
      { rule: 'phys-af-vielfaches-ohne-gewicht', tex: T`n = ${q}`, f: () => a / G },
      { rule: 'phys-af-fahrtrichtung', tex: T`n = 1 - ${q}`, f: () => 1 - a / G },
      { rule: 'phys-bew-halb-vergessen', tex: T`n = 1 + \frac{v^2}{g\,s}`, f: () => 1 + (v * v) / (G * d) },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`n = 1 + \frac{v}{2\,g\,s}`, f: () => 1 + v / (2 * G * d) },
    ],
    hint: 'Teile den Ansatz durch $m\\,g$.',
    detailed: T`Aus $m\,a = ${FN_TEX} - m\,g$ folgt $${FN_TEX} = m\,(g + a)$, geteilt durch $m\,g$: $n = 1 + \frac{a}{g}$. Mit $a = \frac{v^2}{2\,s}$ (gleichmäßig bis zum Stillstand): $n = 1 + ${q}$. Die Masse kürzt sich.`,
    cards: [C.seil],
  })
  const st3 = grenzStep(
    c,
    {
      question: 'Prüfe die allgemeine Lösung: Was folgt für einen sehr langen Bremsweg?',
      right: 'Dann geht $n$ gegen $1$: Man spürt nur sein Gewicht.',
      wrong: ['Dann geht $n$ gegen $0$: Man wäre beim Bremsen fast schwerelos.', 'Dann wird $n$ sehr groß, weil länger gebremst wird.', 'Dann hängt $n$ von der Masse der Person ab.'],
      detailed: 'Wird $s$ groß, wird der Bruch klein, und $n$ geht gegen $1$: Sanftes Bremsen über eine lange Strecke ist kaum zu spüren. Kurze Bremswege geben große Kräfte.',
    },
    C.seil,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Das Wievielfache der Gewichtskraft ist die Normalkraft?',
    sym: 'n',
    si: n,
    kind: 'factor',
    wrongs: fs.shown,
    free: true,
    hint: 'Die Masse brauchst du nicht.',
    detailed: T`$n = 1 + \frac{(${given(v, 'm/s')})^2}{2 \cdot 9{,}81\,\mathrm{m/s^2} \cdot ${given(d, 'm')}} = ${numLatex(n)}$.`,
    cards: [C.seil],
  })
  const steps = [st1, fs.step, st3, vs.step]
  if (!usable(steps, c.focus, LIFT_RULES.notbremse)) return null
  return {
    task: {
      ref,
      instruction: 'Aufzug: Fangvorrichtung',
      note: T`Bei einer Prüfung im Aufzug ${s.lift.place} fährt die Kabine mit $v = ${given(v, 'm/s')}$ nach unten. Die Fangvorrichtung bremst sie auf der Strecke $s = ${given(d, 'm')}$ gleichmäßig bis zum Stillstand. In der Kabine steht ${s.who.ind} mit ${massTex(s.m, 'kg')}. ${G_TEXT} Das Wievielfache ${s.who.poss} Gewichtskraft ist die Kraft, mit der der Boden beim Bremsen auf ${s.who.acc} drückt?`,
      steps,
      cards: [C.seil],
      answerLabel: 'n',
      resultLatex: T`n = ${numLatex(n)}`,
      resultForces: personResult(spec, a, null),
    },
    form: 'af:3:notbremse',
    substance: subOf(s.r.id, LIFTS.indexOf(s.lift)),
  }
}

function liftTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = LIFT_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => LIFT_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as LiftVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as LiftVariant
  // Gezielt üben: nach der Fahrtrichtung geurteilt nur beim Bremsen, Vorzeichen und Verwechslung mit der Trägheit nur beim Anfahren
  const caseFor = (): Case => {
    if (focus === 'phys-af-fahrtrichtung') return rng.pick(['brems-auf', 'brems-ab'] as const)
    if (focus === 'phys-af-a-wie-traegheit' || focus === 'phys-af-vorzeichen') return rng.pick(['an-auf', 'an-ab'] as const)
    return rng.pick(CASES)
  }
  switch (variant) {
    case 'normal':
      return attempt(() => normalTask(c, ref, caseFor()))
    case 'anzeige':
      return attempt(() => anzeigeTask(c, ref, caseFor()))
    case 'seil':
      return attempt(() => seilTask(c, ref, caseFor()))
    case 'beschleunigung':
      return attempt(() => beschleunigungTask(c, ref, caseFor()))
    case 'fahrt': {
      const k = focus === 'phys-bew-mal-statt-geteilt' || focus === 'phys-bew-kehrwert' ? rng.pick(['an-auf', 'an-ab'] as const) : focus === 'phys-bew-halb-vergessen' || focus === 'phys-bew-quadrat-vergessen' ? rng.pick(['brems-auf', 'brems-ab'] as const) : caseFor()
      const kmh = focus === 'phys-bew-nicht-umgerechnet' ? true : rng.chance(0.3)
      return attempt(() => fahrtTask(c, ref, k, kmh))
    }
    case 'gegengewicht':
      return attempt(() => gegengewichtTask(c, ref, rng.chance(0.5)))
    case 'max': {
      const mode = focus === 'phys-af-fahrtrichtung' ? 'senken' : focus === 'phys-af-vorzeichen' ? 'heben' : rng.pick(['heben', 'senken'] as const)
      return attempt(() => maxTask(c, ref, mode))
    }
    case 'notbremse':
      return attempt(() => notbremseTask(c, ref))
  }
}

// ================================================================ Rechenart „traegheit“ (waagerecht beschleunigte Fahrzeuge)

type InertVariant = 'kraft' | 'beschl' | 'lot' | 'ladung' | 'bremsweg' | 'lotseil'
const INERT_VARIANTS: Readonly<Record<1 | 2 | 3, readonly InertVariant[]>> = {
  1: ['kraft', 'beschl'],
  2: ['lot', 'ladung'],
  3: ['bremsweg', 'lotseil'],
}
const INERT_RULES: Readonly<Record<InertVariant, readonly string[]>> = {
  kraft: ['phys-af-traegheit-richtung', 'phys-af-traegheit-gewicht', 'phys-kb-mal-geteilt', 'phys-af-waagerecht-g', 'phys-kb-masse-nicht-kg'],
  beschl: ['phys-kb-mal-geteilt', 'phys-kb-kehrwert', 'phys-kb-g-eingemischt', 'phys-kb-masse-nicht-kg'],
  lot: ['phys-af-traegheit-richtung', 'phys-af-a-vergessen', 'phys-af-sin-statt-tan', 'phys-af-tan-kehrwert', 'phys-zer-sin-cos', 'phys-zer-bogenmass'],
  ladung: ['phys-rol-gleit-statt-haft', 'phys-rb-masse-nicht-geteilt', 'phys-rb-mu-vergessen', 'phys-af-traegheit-gewicht', 'phys-kb-mal-geteilt', 'phys-rol-haft-unbegrenzt', 'phys-rb-bewegt-immer', 'phys-rol-haft-gleich-last', 'phys-rol-haft-gleit', 'phys-rol-haft-maximal'],
  bremsweg: ['phys-rol-gleit-statt-haft', 'phys-rb-mu-vergessen', 'phys-bew-halb-vergessen', 'phys-bew-quadrat-vergessen', 'phys-rb-masse-nicht-geteilt', 'phys-kb-grenzfall', 'phys-bew-nicht-umgerechnet'],
  lotseil: ['phys-bew-mal-statt-geteilt', 'phys-bew-nicht-umgerechnet', 'phys-zer-sin-cos', 'phys-zer-betraege-addiert', 'phys-af-a-vergessen', 'phys-kb-grenzfall', 'phys-kb-masse-nicht-kg'],
}
export const INERT_LEVEL_RULES = levelRules(INERT_VARIANTS, INERT_RULES)

// Fahrzeuge mit Insassen oder Gegenständen (Masse in kg oder g), Satzteile fürs Anfahren und Bremsen, Beträge der Beschleunigung
type Occupant = { readonly n: Noun; readonly masses: readonly number[]; readonly unit: MassUnit }
// hold: was eine Person beim Bremsen zurückhält (Haltestange, Gurt, Bügel); beim Anfahren schiebt die Rückenlehne, Gegenstände auf
// dem Sitz halten die Lehnen
type Vehicle = { readonly id: string; readonly the: Noun; readonly in: string; readonly who: readonly Occupant[]; readonly an: string; readonly brems: string; readonly hold: Noun; readonly accels: readonly number[] }
const person = (n: Noun, masses: readonly number[]): Occupant => ({ n, masses, unit: 'kg' })
const VEHICLES: readonly Vehicle[] = [
  { id: 'bus', the: der('Bus'), in: 'im Bus', who: [person(die('Fahrgästin'), [56, 63, 71]), person(der('Fahrgast'), [68, 77, 86]), { n: der('Rucksack'), masses: [800, 1500, 2400], unit: 'g' }], an: 'fährt von der Haltestelle an', brems: 'bremst vor einer Ampel', hold: die('Haltestange'), accels: [1.2, 1.5, 1.8, 2.0] },
  { id: 'tram', the: die('Straßenbahn'), in: 'in der Straßenbahn', who: [person(die('Schülerin'), [42, 48, 55]), person(der('Rentner'), [66, 74, 82])], an: 'fährt an', brems: 'bremst vor einer Haltestelle', hold: die('Haltestange'), accels: [1.0, 1.3, 1.6] },
  { id: 'auto', the: das('Auto'), in: 'im Auto', who: [person(die('Beifahrerin'), [54, 62, 70]), person(der('Beifahrer'), [72, 80, 90]), { n: die('Wasserflasche'), masses: [600, 1100, 1600], unit: 'g' }], an: 'beschleunigt an der Ampel', brems: 'bremst scharf', hold: der('Gurt'), accels: [2.5, 3.5, 4.5, 6.0] },
  { id: 'zug', the: der('Zug'), in: 'im Zug', who: [person(die('Zugbegleiterin'), [58, 64, 72]), person(der('Schaffner'), [70, 79, 88])], an: 'fährt aus dem Bahnhof an', brems: 'bremst vor einem Signal', hold: die('Haltestange'), accels: [0.5, 0.7, 0.9] },
  { id: 'achterbahn', the: die('Achterbahn'), in: 'in der Achterbahn', who: [person(der('Fahrgast'), [65, 74, 83]), person(die('Fahrgästin'), [52, 59, 66])], an: 'wird beim Start auf der Abschussstrecke beschleunigt', brems: 'wird am Ende der Fahrt abgebremst', hold: der('Bügel'), accels: [6, 8, 10, 12] },
  { id: 'flugzeug', the: das('Flugzeug'), in: 'im Flugzeug', who: [person(die('Passagierin'), [55, 63, 70]), person(der('Passagier'), [70, 78, 87])], an: 'beschleunigt auf der Startbahn', brems: 'bremst nach der Landung', hold: der('Gurt'), accels: [2.0, 2.5, 3.0, 3.5] },
  { id: 'rennwagen', the: der('Rennwagen'), in: 'im Rennwagen', who: [person(die('Fahrerin'), [55, 60, 66]), person(der('Fahrer'), [65, 71, 78])], an: 'beschleunigt aus der Startaufstellung', brems: 'bremst vor einer Kurve', hold: der('Gurt'), accels: [6, 8, 10] },
]

const occMass = (o: Occupant, mv: number) => mv * UNIT_KG[o.unit]
const holderOf = (vh: Vehicle, o: Occupant, brake: boolean): Noun => (o.unit === 'g' ? die(brake ? 'Lehne des Vordersitzes' : 'Lehne des Sitzes') : brake ? vh.hold : die('Rückenlehne'))

function kraftTask(c: Ctx, ref: TaskRef, brake: boolean): PhysCalc | null {
  const vh = c.rng.pick(VEHICLES)
  const oi = c.rng.int(0, vh.who.length - 1)
  const o = vh.who[oi]
  const mv = c.rng.pick(o.masses)
  const m = occMass(o, mv)
  const a = c.rng.pick(vh.accels)
  const FT = m * a
  const u = forceKind(FT)
  const signed = brake ? -a : a
  const spec: AccelSpec = { scene: 'fahrgast', m, travel: 'stand', body: o.n.nom, thing: o.unit === 'g' }
  const back = 'Nach hinten, gegen die Fahrtrichtung.'
  const fwd = 'Nach vorn, in Fahrtrichtung.'
  const st1 = textStep(c, {
    id: 'richtung',
    title: 'Richtung der Trägheitskraft',
    question: `${cap(vh.in)} betrachtet: In welche Richtung zeigt die Trägheitskraft auf ${o.n.acc}?`,
    right: brake ? fwd : back,
    wrong: [
      { rule: 'phys-af-traegheit-richtung', content: brake ? back : fwd },
      { rule: 'phys-af-traegheit-gewicht', content: 'Senkrecht nach unten, wie die Gewichtskraft.' },
    ],
    hint: 'Die Trägheitskraft zeigt entgegen der Beschleunigung des Fahrzeugs.',
    detailed: brake
      ? `${cap(vh.the.nom)} wird langsamer, die Beschleunigung zeigt nach hinten. Die Trägheitskraft $${FT_TEX} = -m\\,\\vec a$ zeigt entgegengesetzt: nach vorn. Darum wird man beim Bremsen nach vorn in den Gurt gedrückt.`
      : `${cap(vh.the.nom)} wird schneller, die Beschleunigung zeigt nach vorn. Die Trägheitskraft $${FT_TEX} = -m\\,\\vec a$ zeigt entgegengesetzt: nach hinten. Darum wird man beim Anfahren in den Sitz gedrückt.`,
    cards: [C.traegheit],
    forces: accelFigure({ spec, a: 0, stage: 'given' }),
    formula: false,
  })
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für den Betrag der Trägheitskraft $${FT_TEX}$?`,
    right: { tex: T`${FT_TEX} = m\,a`, f: () => FT },
    alts: [
      { rule: 'phys-af-traegheit-gewicht', tex: T`${FT_TEX} = m\,g`, f: () => m * G },
      { rule: 'phys-kb-mal-geteilt', tex: T`${FT_TEX} = \frac{m}{a}`, f: () => m / a },
      { rule: 'phys-af-waagerecht-g', tex: T`${FT_TEX} = m\,(g + a)`, f: () => m * (G + a) },
    ],
    hint: 'Die Trägheitskraft ist so groß wie die Kraft, die nötig ist, um den Körper mitzubeschleunigen.',
    detailed: T`Die Trägheitskraft ist $-m\,\vec a$, ihr Betrag ist $m\,a$. Die Fallbeschleunigung gehört nicht dazu: Die Fahrt ist waagerecht.`,
    cards: [C.traegheit],
  })
  // der allgemeine Text zu „mal und geteilt verwechselt“ nennt F = m a, hier die Antwort: eigene Rückfrage
  const formula: GuidedStep = {
    ...fs.step,
    choices: fs.step.choices.map((ch) =>
      ch.errorRuleId === 'phys-kb-mal-geteilt' ? { ...ch, whyWrong: { detailed: 'Prüfe die Einheit: Kilogramm geteilt durch Meter pro Sekunde zum Quadrat ist keine Kraft. Und wird die Trägheitskraft bei stärkerem Bremsen oder Anfahren größer oder kleiner?', short: 'Prüfe die Einheit.' } } : ch,
    ),
  }
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Trägheitskraft $${FT_TEX}$?`,
    sym: FT_TEX,
    si: FT,
    kind: u,
    wrongs: [...fs.shown, ...massSlip(o.unit, FT)],
    free: true,
    hint: 'Masse in Kilogramm.',
    detailed: T`$${FT_TEX} = m\,a = ${kgTex(m)} \cdot ${given(a, 'm/s^2')} = ${fq(FT, u)}$. ${cap(holderOf(vh, o, brake).nom)} hält ihr mit einer gleich großen Kraft das Gleichgewicht.`,
    cards: [C.traegheit],
  })
  const steps = [st1, formula, vs.step]
  if (!usable(steps, c.focus, INERT_RULES.kraft)) return null
  const hold = o.unit === 'g' ? `Auf dem Sitz liegt ${o.n.ind} mit ${massTex(mv, o.unit)}` : `Darin sitzt ${o.n.ind} mit ${massTex(mv, o.unit)}`
  return {
    task: {
      ref,
      instruction: brake ? 'Trägheitskraft beim Bremsen' : 'Trägheitskraft beim Anfahren',
      note: T`${cap(vh.the.nom)} ${brake ? vh.brems : vh.an}; der Betrag der Beschleunigung ist $a = ${given(a, 'm/s^2')}$. ${hold}. Wie groß ist die Trägheitskraft $${FT_TEX}$ auf ${o.n.acc}, ${vh.in} betrachtet?`,
      steps,
      cards: [C.traegheit],
      answerLabel: FT_TEX,
      resultLatex: T`${FT_TEX} = ${fq(FT, u)}`,
      resultForces: crateResult(spec, signed, CRATE_PERSON_CAPTION),
    },
    form: `tr:1:kraft:${brake ? 'brems' : 'an'}`,
    substance: subOf(vh.id, oi),
  }
}

const CRATE_PERSON_CAPTION = T`Von außen betrachtet wirkt waagerecht nur die Kraft $F$ (Lehne, Gurt, Bügel oder Haltestange); sie beschleunigt den Körper mit dem Fahrzeug. Im Fahrzeug betrachtet ruht er, denn die Trägheitskraft $${FT_TEX}$ hält $F$ das Gleichgewicht. Verschiebe die Beschleunigung und schalte die Sicht um.`
function crateResult(spec: AccelSpec, a: number, caption: string, max = 0): ForceFigure {
  const lim = Math.max(Math.abs(a) * 1.4, max, 2)
  const top = Math.ceil(lim)
  return accelResult({ spec, a, min: -top, max: top, caption })
}

function beschlTask(c: Ctx, ref: TaskRef, brake: boolean): PhysCalc | null {
  const vh = c.rng.pick(VEHICLES)
  const oi = c.rng.int(0, vh.who.length - 1)
  const o = vh.who[oi]
  if (o.unit !== 'kg' && c.focus !== 'phys-kb-masse-nicht-kg' && c.rng.chance(0.5)) return null
  const mv = c.rng.pick(o.masses)
  const m = occMass(o, mv)
  const a0 = c.rng.pick(vh.accels)
  const gf = givenForce(m * a0, m * a0 >= 100 ? 3 : 2)
  const F = gf.F
  const a = F / m
  const signed = brake ? -a : a
  const holder = `${cap(holderOf(vh, o, brake).nom)} ${brake ? 'hält' : 'schiebt'}`
  const spec: AccelSpec = { scene: 'fahrgast', m, travel: 'stand', body: o.n.nom, thing: o.unit === 'g' }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: 'Welche Formel gilt für den Betrag der Beschleunigung?',
    right: { tex: T`a = \frac{F}{m}`, f: () => a },
    alts: [
      { rule: 'phys-kb-mal-geteilt', tex: T`a = F\,m`, f: () => F * m },
      { rule: 'phys-kb-kehrwert', tex: T`a = \frac{m}{F}`, f: () => m / F },
      { rule: 'phys-kb-g-eingemischt', tex: T`a = \frac{F}{m\,g}`, f: () => F / (m * G) },
    ],
    hint: T`Die Kraft $F$ ist die einzige waagerechte Kraft auf ${o.n.acc}: $F = m\,a$.`,
    detailed: T`Von außen betrachtet beschleunigt nur die Kraft $F$ ${o.n.acc} mit dem Fahrzeug: $F = m\,a$, also $a = \frac{F}{m}$. ${cap(vh.in)} betrachtet hält $F$ der Trägheitskraft $m\,a$ das Gleichgewicht; das gibt dieselbe Gleichung.`,
    cards: [C.traegheit],
    forces: accelFigure({ spec, a: 0, stage: 'given' }),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist der Betrag der Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: [...fs.shown, ...massSlip(o.unit, a, true)],
    free: true,
    hint: 'Masse in Kilogramm.',
    detailed: T`$a = \frac{F}{m} = \frac{${gf.tex}}{${kgTex(m)}} = ${fq(a, 'm/s^2')}$, ${brake ? 'gegen die Fahrtrichtung' : 'in Fahrtrichtung'}.`,
    cards: [C.traegheit],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, INERT_RULES.beschl)) return null
  const lay = o.unit === 'g' ? `${cap(vh.in)} liegt ${o.n.ind} mit ${massTex(mv, o.unit)} auf einem Sitz.` : `${cap(vh.in)} sitzt ${o.n.ind} mit ${massTex(mv, o.unit)}.`
  return {
    task: {
      ref,
      instruction: brake ? 'Trägheit: Beschleunigung beim Bremsen' : 'Trägheit: Beschleunigung beim Anfahren',
      note: T`${lay} ${cap(vh.the.nom)} ${brake ? vh.brems : vh.an}. ${holder} ${o.n.acc} dabei mit der waagerechten Kraft $F = ${gf.tex}$ ${brake ? 'zurück' : 'nach vorn'}. Wie groß ist der Betrag der Beschleunigung ${brake ? 'beim Bremsen' : 'beim Anfahren'}?`,
      steps,
      cards: [C.traegheit],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(a, 'm/s^2')}`,
      resultForces: crateResult(spec, signed, CRATE_PERSON_CAPTION),
    },
    form: `tr:1:beschl:${brake ? 'brems' : 'an'}`,
    substance: subOf(vh.id, oi),
  }
}

// Lote in Fahrzeugen: Gegenstand an einem Faden, Masse (für die Fadenkraft), Beträge der Beschleunigung
// Faden, Kabel, Riemen oder Schnur in Sätzen
type Cord = { readonly nom: string; readonly dat: string; readonly gen: string; readonly slanted: string; readonly indDat: string; readonly in: string }
const cord = (art: 'der' | 'die' | 'das', w: string, gen: string): Cord =>
  art === 'die'
    ? { nom: `die ${w}`, dat: `der ${w}`, gen: `der ${gen}`, slanted: `die schräge ${w}`, indDat: `einer ${w}`, in: `in der ${w}` }
    : { nom: `${art} ${w}`, dat: `dem ${w}`, gen: `des ${gen}`, slanted: `${art} schräge ${w}`, indDat: `einem ${w}`, in: `im ${w}` }
// Lote in Fahrzeugen: Gegenstand an einem Faden (at = wo er hängt), Masse, Beträge der Beschleunigung; Anfahren und Bremsen je als
// Hauptsatz und als Nebensatz („während … anfährt“)
type Pend = {
  readonly id: string
  readonly vehicle: Noun
  readonly in: string
  readonly thing: Noun
  readonly cord: Cord
  readonly at: string
  readonly an: readonly [string, string]
  readonly brems: readonly [string, string]
  readonly unit: MassUnit
  readonly masses: readonly number[]
  readonly accels: readonly number[]
  readonly kmh?: boolean
}
const FADEN = cord('der', 'Faden', 'Fadens')
const PENDS: readonly Pend[] = [
  { id: 'tram', vehicle: die('Straßenbahn'), in: 'in der Straßenbahn', thing: die('Lampe'), cord: cord('das', 'Kabel', 'Kabels'), at: 'von der Decke', an: ['fährt an', 'anfährt'], brems: ['bremst', 'bremst'], unit: 'kg', masses: [1.2, 1.8, 2.5], accels: [1.0, 1.3, 1.6] },
  { id: 'auto', vehicle: das('Auto'), in: 'im Auto', thing: der('Duftbaum'), cord: FADEN, at: 'am Rückspiegel', an: ['beschleunigt', 'beschleunigt'], brems: ['bremst', 'bremst'], unit: 'g', masses: [12, 18, 25], accels: [2.0, 3.0, 4.0], kmh: true },
  { id: 'zug', vehicle: der('Zug'), in: 'im Zug', thing: die('Kugel'), cord: FADEN, at: 'von der Decke des Abteils', an: ['fährt an', 'anfährt'], brems: ['bremst', 'bremst'], unit: 'g', masses: [50, 100, 200], accels: [0.5, 0.8, 1.0] },
  { id: 'bus', vehicle: der('Bus'), in: 'im Bus', thing: der('Haltegriff'), cord: cord('der', 'Riemen', 'Riemens'), at: 'von der Haltestange', an: ['fährt an', 'anfährt'], brems: ['bremst', 'bremst'], unit: 'g', masses: [300, 400, 500], accels: [1.2, 1.6, 2.0] },
  { id: 'lieferwagen', vehicle: der('Lieferwagen'), in: 'im Lieferwagen', thing: der('Werkzeugbeutel'), cord: cord('die', 'Schnur', 'Schnur'), at: 'an einem Haken im Laderaum', an: ['beschleunigt', 'beschleunigt'], brems: ['bremst', 'bremst'], unit: 'kg', masses: [2.0, 3.0, 4.0], accels: [1.5, 2.5, 3.5], kmh: true },
  { id: 'flugzeug', vehicle: das('Flugzeug'), in: 'im Flugzeug', thing: das('Lot'), cord: FADEN, at: 'an der Gepäckablage', an: ['beschleunigt auf der Startbahn', 'auf der Startbahn beschleunigt'], brems: ['bremst nach der Landung', 'nach der Landung bremst'], unit: 'g', masses: [80, 150, 250], accels: [2.0, 2.5, 3.0], kmh: true },
  { id: 'labor', vehicle: der('Experimentierwagen'), in: 'auf dem Experimentierwagen', thing: die('Kugel'), cord: FADEN, at: 'an einem Galgen', an: ['wird gezogen', 'gezogen wird'], brems: ['wird gebremst', 'gebremst wird'], unit: 'g', masses: [20, 50, 100], accels: [0.6, 1.2, 1.8] },
]
const PHI = T`\varphi`
const atanD = (x: number) => Math.atan(x) / RAD
// Satz: Wo hängt was mit welcher Masse woran?
const hangText = (pd: Pend, mv: number) => `${cap(pd.in)} hängt ${pd.thing.ind} mit ${massTex(mv, pd.unit)} an ${pd.cord.indDat} ${pd.at}.`
const LOT_CAPTION = (cd: Cord) =>
  T`Verschiebe die Beschleunigung: Je stärker das Fahrzeug beschleunigt oder bremst, desto weiter steht ${cd.nom} schräg, immer gegen die Beschleunigung. Von außen ziehen nur die Kraft ${cd.in} und die Gewichtskraft, ihre Summe beschleunigt den Körper mit. Im Fahrzeug betrachtet kommt die Trägheitskraft $${FT_TEX}$ dazu, dann heben sich alle Kräfte auf. Die Masse ändert den Winkel nicht.`

function lotTask(c: Ctx, ref: TaskRef, ask: 'winkel' | 'beschl', brake: boolean): PhysCalc | null {
  const pd = c.rng.pick(PENDS)
  const cd = pd.cord
  const mi = c.rng.int(0, pd.masses.length - 1)
  const mv = pd.masses[mi]
  const spec: AccelSpec = { scene: 'lot', m: mv * UNIT_KG[pd.unit], travel: 'stand', body: pd.thing.nom }
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const steps: GuidedStep[] = []
  let a: number
  let phi: number
  let resultTex: string
  if (ask === 'winkel') {
    a = c.rng.pick(pd.accels)
    phi = atanD(a / G)
    const back = 'Nach hinten, gegen die Fahrtrichtung.'
    const fwd = 'Nach vorn, in Fahrtrichtung.'
    steps.push(
      textStep(c, {
        id: 'richtung',
        title: 'Richtung des Ausschlags',
        question: `Wohin schlägt ${pd.thing.nom} aus, ${pd.in} betrachtet?`,
        right: brake ? fwd : back,
        wrong: [
          { rule: 'phys-af-traegheit-richtung', content: brake ? back : fwd },
          { rule: 'phys-af-a-vergessen', content: `Gar nicht: ${cap(cd.nom)} hängt immer senkrecht.` },
        ],
        hint: 'Im Fahrzeug betrachtet wirkt die Trägheitskraft entgegen der Beschleunigung.',
        detailed: `${cap(pd.vehicle.nom)} wird ${brake ? 'langsamer' : 'schneller'}, die Beschleunigung zeigt ${brake ? 'nach hinten' : 'nach vorn'}. Die Trägheitskraft zeigt entgegengesetzt, ${brake ? 'nach vorn' : 'nach hinten'}; dorthin schlägt ${pd.thing.nom} aus. Von außen gesehen ${brake ? `bewegt sich ${pd.thing.nom} zunächst weiter, bis ${cd.slanted} ${pd.thing.acc} mit abbremst` : `bleibt ${pd.thing.nom} zunächst zurück, bis ${cd.slanted} ${pd.thing.acc} mitzieht`}.`,
        cards: [C.lot],
        forces: fig,
        formula: false,
      }),
    )
    const fs = formulaStep(c, {
      id: 'formel',
      title: 'Formel',
      question: T`Welche Formel gilt für den Winkel $${PHI}$ ${cd.gen} gegen die Senkrechte?`,
      right: { tex: T`\tan ${PHI} = \frac{a}{g}`, f: () => phi },
      alts: [
        { rule: 'phys-af-sin-statt-tan', tex: T`\sin ${PHI} = \frac{a}{g}`, f: () => Math.asin(a / G) / RAD },
        { rule: 'phys-af-tan-kehrwert', tex: T`\tan ${PHI} = \frac{g}{a}`, f: () => atanD(G / a) },
        { rule: 'phys-zer-sin-cos', tex: T`\cos ${PHI} = \frac{a}{g}`, f: () => Math.acos(a / G) / RAD },
      ],
      hint: `Zeichne die Kräfte auf ${pd.thing.acc} im Fahrzeug: Gewichtskraft, Trägheitskraft und die Kraft ${cd.in} heben sich auf.`,
      detailed: T`Im Fahrzeug betrachtet ruht der Körper: die Kraft ${cd.in}, die Gewichtskraft $m\,g$ und die Trägheitskraft $m\,a$ heben sich auf. ${cap(cd.nom)} zeigt darum in Richtung der Summe aus $m\,g$ (senkrecht) und $m\,a$ (waagerecht): $\tan ${PHI} = \frac{m\,a}{m\,g} = \frac{a}{g}$.`,
      cards: [C.lot],
    })
    steps.push(fs.step)
    const vs = valueStep(c, {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: T`Setze ein: Wie groß ist der Winkel $${PHI}$?`,
      sym: PHI,
      si: phi,
      kind: 'angle',
      wrongs: [...fs.shown, { rule: 'phys-zer-bogenmass', value: Math.atan(a / G) }],
      free: true,
      hint: 'Taschenrechner auf Grad (DEG).',
      detailed: T`$${PHI} = \arctan \frac{${given(a, 'm/s^2')}}{9{,}81\,\mathrm{m/s^2}} = ${angleTex(phi)}$. Die Masse spielt keine Rolle.`,
      cards: [C.lot],
    })
    steps.push(vs.step)
    resultTex = T`${PHI} = ${angleTex(phi)}`
  } else {
    // Winkel ganzzahlig, die Beschleunigung daraus etwa im üblichen Bereich des Fahrzeugs
    phi = Math.round(atanD((c.rng.pick(pd.accels) * (0.8 + 0.4 * c.rng.next())) / G))
    if (phi < 2) return null
    a = G * Math.tan(phi * RAD)
    const fs = formulaStep(c, {
      id: 'formel',
      title: 'Formel',
      question: 'Welche Formel gilt für den Betrag der Beschleunigung?',
      right: { tex: T`a = g\,\tan ${PHI}`, f: () => a },
      alts: [
        { rule: 'phys-af-sin-statt-tan', tex: T`a = g\,\sin ${PHI}`, f: () => G * Math.sin(phi * RAD) },
        { rule: 'phys-af-tan-kehrwert', tex: T`a = \frac{g}{\tan ${PHI}}`, f: () => G / Math.tan(phi * RAD) },
        { rule: 'phys-zer-sin-cos', tex: T`a = g\,\cos ${PHI}`, f: () => G * Math.cos(phi * RAD) },
      ],
      hint: `Im Fahrzeug betrachtet heben sich die Kraft ${cd.in}, die Gewichtskraft und die Trägheitskraft auf.`,
      detailed: T`Im Fahrzeug betrachtet zeigt ${cd.nom} in Richtung der Summe aus Gewichtskraft $m\,g$ und Trägheitskraft $m\,a$: $\tan ${PHI} = \frac{a}{g}$, also $a = g\,\tan ${PHI}$.`,
      cards: [C.lot],
      forces: fig,
    })
    steps.push(fs.step)
    const vs = valueStep(c, {
      id: 'einsetzen',
      title: 'Einsetzen',
      question: 'Setze ein: Wie groß ist der Betrag der Beschleunigung?',
      sym: 'a',
      si: a,
      kind: 'm/s^2',
      wrongs: [...fs.shown, { rule: 'phys-zer-bogenmass', value: G * Math.tan(phi) }],
      free: true,
      hint: 'Taschenrechner auf Grad (DEG).',
      detailed: T`$a = 9{,}81\,\mathrm{m/s^2} \cdot \tan ${phi}^\circ = ${fq(a, 'm/s^2')}$, ${brake ? 'gegen die Fahrtrichtung' : 'in Fahrtrichtung'}.`,
      cards: [C.lot],
    })
    steps.push(vs.step)
    resultTex = T`a = ${fq(a, 'm/s^2')}`
  }
  if (!usable(steps, c.focus, INERT_RULES.lot)) return null
  const [main, sub] = brake ? pd.brems : pd.an
  const note =
    ask === 'winkel'
      ? T`${hangText(pd, mv)} ${cap(pd.vehicle.nom)} ${main}, die Beschleunigung bleibt dabei gleich; ihr Betrag ist $a = ${given(a, 'm/s^2')}$. ${G_TEXT} Um welchen Winkel $${PHI}$ gegen die Senkrechte steht ${cd.nom} schräg?`
      : T`${hangText(pd, mv)} Während ${pd.vehicle.nom} ${sub} und die Beschleunigung dabei gleich bleibt, steht ${cd.nom} um $${PHI} = ${phi}^\circ$ gegen die Senkrechte schräg, ${brake ? 'nach vorn' : 'nach hinten'}. ${G_TEXT} Wie groß ist der Betrag der Beschleunigung?`
  return {
    task: {
      ref,
      instruction: ask === 'winkel' ? 'Trägheit: Ausschlag eines Lots' : 'Trägheit: Beschleunigung aus dem Lot',
      note,
      steps,
      cards: [C.lot],
      answerLabel: ask === 'winkel' ? PHI : 'a',
      resultLatex: resultTex,
      resultForces: accelResult({ spec, a: brake ? -a : a, min: -5, max: 5, caption: LOT_CAPTION(cd) }),
    },
    form: `tr:2:lot:${ask}:${brake ? 'brems' : 'an'}`,
    substance: subOf(pd.id, ask === 'winkel' ? pd.accels.indexOf(a) : 10 + phi),
  }
}

// Ladung auf Fahrzeugen: Gegenstand, Ort, Reibungszahlen [Haften, Gleiten], Massen in kg
type Cargo = { readonly id: string; readonly vehicle: Noun; readonly gen: string; readonly floor: string; readonly items: readonly Noun[]; readonly place: string; readonly mus: readonly (readonly [number, number])[]; readonly masses: readonly number[]; readonly speeds: readonly number[] }
const CARGOS: readonly Cargo[] = [
  { id: 'lkw', vehicle: der('Lkw'), gen: 'eines Lkw', floor: 'der Ladefläche', items: [die('Holzkiste'), die('Palette mit Fliesen')], place: 'auf der Ladefläche', mus: [[0.45, 0.35], [0.5, 0.4], [0.4, 0.3]], masses: [120, 250, 400], speeds: [50, 60, 70, 80] },
  { id: 'pickup', vehicle: der('Pick-up'), gen: 'eines Pick-ups', floor: 'der Ladefläche', items: [die('Werkzeugkiste'), der('Kühlschrank')], place: 'auf der Ladefläche', mus: [[0.5, 0.4], [0.55, 0.45]], masses: [40, 65, 90], speeds: [50, 70, 90] },
  { id: 'transporter', vehicle: der('Transporter'), gen: 'eines Transporters', floor: 'dem Boden des Laderaums', items: [die('Kommode'), die('Waschmaschine')], place: 'im Laderaum', mus: [[0.4, 0.3], [0.35, 0.28]], masses: [25, 70, 85], speeds: [50, 60, 80] },
  { id: 'anhaenger', vehicle: der('Anhänger'), gen: 'eines Anhängers', floor: 'der Ladefläche', items: [der('Strohballen'), der('Holzstapel')], place: 'auf der Ladefläche', mus: [[0.6, 0.5], [0.55, 0.45]], masses: [200, 300, 450], speeds: [40, 50, 60] },
  { id: 'gabelstapler', vehicle: der('Gabelstapler'), gen: 'eines Gabelstaplers', floor: 'den Gabeln', items: [die('Gitterbox')], place: 'auf den Gabeln', mus: [[0.3, 0.22], [0.35, 0.25]], masses: [150, 300, 500], speeds: [10, 15, 20] },
  { id: 'kombi', vehicle: der('Kombi'), gen: 'eines Kombis', floor: 'dem Boden des Kofferraums', items: [die('Getränkekiste'), der('Koffer')], place: 'im Kofferraum', mus: [[0.5, 0.4], [0.6, 0.45]], masses: [12, 18, 23], speeds: [50, 80, 100] },
]
const CRATE_CAPTION = T`Verschiebe die Beschleunigung: Bis $m\,a = ${MU_H}\,m\,g$ haftet die Ladung, die Haftreibung beschleunigt sie mit dem Fahrzeug; darüber rutscht sie. Auf dem Fahrzeug betrachtet hält die Haftreibung der Trägheitskraft $${FT_TEX}$ das Gleichgewicht, solange sie reicht.`

function ladungTask(c: Ctx, ref: TaskRef, ask: 'amax' | 'rutscht' | 'haftet', brake: boolean): PhysCalc | null {
  const cg = c.rng.pick(CARGOS)
  const ii = c.rng.int(0, cg.items.length - 1)
  const it = cg.items[ii]
  const [muH, muG] = c.rng.pick(cg.mus)
  const m = c.rng.pick(cg.masses)
  const FG = m * G
  const amax = muH * G
  const friction = T`Zwischen ${it.dat} und ${cg.floor} ist die Haftreibungszahl $${MU_H} = ${plainLatex(muH)}$, die Gleitreibungszahl $${MU_G} = ${plainLatex(muG)}$.`
  const where = T`${cap(it.nom)} mit ${massTex(m, 'kg')} steht ${cg.place} ${cg.gen}.`
  const spec: AccelSpec = { scene: 'kiste', m, travel: 'stand', muH, muG, body: it.nom }
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const how = brake ? 'bremst' : 'fährt an'
  if (ask === 'amax') {
    const st1 = textStep(c, {
      id: 'ansatz',
      title: 'Ansatz',
      question: T`${cap(cg.place)} betrachtet: Wann bleibt ${it.nom} gerade noch liegen?`,
      right: T`m\,a = ${MU_H}\,m\,g`,
      wrong: [
        { rule: 'phys-rol-gleit-statt-haft', content: T`m\,a = ${MU_G}\,m\,g` },
        { rule: 'phys-rb-mu-vergessen', content: T`m\,a = m\,g` },
      ],
      hint: 'Die Trägheitskraft darf höchstens so groß werden wie die größte Haftreibung.',
      detailed: T`Auf dem Fahrzeug betrachtet ruht ${it.nom}, solange die Haftreibung die Trägheitskraft $m\,a$ ausgleicht. Die Haftreibung kann höchstens $${MU_H}\,m\,g$; an der Grenze ist $m\,a = ${MU_H}\,m\,g$.`,
      cards: [C.traegheit],
      forces: fig,
    })
    const vs = valueStep(c, {
      id: 'einsetzen',
      title: 'Größte Beschleunigung',
      question: 'Wie groß ist die größte Beschleunigung, bei der die Ladung noch nicht rutscht?',
      sym: T`a_\mathrm{max}`,
      si: amax,
      kind: 'm/s^2',
      wrongs: [
        { rule: 'phys-rol-gleit-statt-haft', value: muG * G },
        { rule: 'phys-rb-masse-nicht-geteilt', value: muH * FG },
        { rule: 'phys-rb-mu-vergessen', value: G },
      ],
      free: true,
      hint: 'Teile durch die Masse; sie kürzt sich heraus.',
      detailed: T`$a_\mathrm{max} = ${MU_H}\,g = ${plainLatex(muH)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(amax, 'm/s^2')}$. Die Masse kürzt sich: Leichte und schwere Ladung rutscht bei derselben Beschleunigung.`,
      cards: [C.traegheit],
    })
    const steps = [st1, vs.step]
    if (!usable(steps, c.focus, INERT_RULES.ladung)) return null
    return {
      task: {
        ref,
        instruction: brake ? 'Trägheit: Ladung beim Bremsen' : 'Trägheit: Ladung beim Anfahren',
        note: T`${where} ${friction} ${G_TEXT} Wie stark darf ${cg.vehicle.nom} höchstens ${brake ? 'bremsen' : 'beschleunigen'}, ohne dass ${it.nom} rutscht?`,
        steps,
        cards: [C.traegheit],
        answerLabel: T`a_\mathrm{max}`,
        resultLatex: T`a_\mathrm{max} = ${fq(amax, 'm/s^2')}`,
        resultForces: crateResult(spec, brake ? -amax : amax, CRATE_CAPTION, amax * 1.5),
      },
      form: `tr:2:ladung:amax:${brake ? 'brems' : 'an'}`,
      substance: subOf(cg.id, ii),
    }
  }
  // gegebene Beschleunigung: deutlich über bzw. unter der Grenze (haftet: über μ_G g, damit „größer als die Gleitreibung“ als falscher Schluss passt)
  const moves = ask === 'rutscht'
  const raw = moves ? amax * (1.15 + 0.4 * c.rng.next()) : muG * G * 1.08 + (amax * 0.88 - muG * G * 1.08) * c.rng.next()
  const a = nice(raw, 2)
  if (moves ? a < 1.12 * amax : a <= 1.06 * muG * G || a >= 0.9 * amax) return null
  const FT = m * a
  const max = muH * FG
  const gleit = muG * FG
  const u = forceKind(max)
  const st1 = valueStep(c, {
    id: 'traegheit',
    title: 'Trägheitskraft',
    question: T`${cap(cg.place)} betrachtet: Wie groß ist die Trägheitskraft $${FT_TEX}$ auf ${it.acc}?`,
    sym: FT_TEX,
    si: FT,
    kind: forceKind(FT),
    wrongs: [
      { rule: 'phys-af-traegheit-gewicht', value: FG },
      { rule: 'phys-kb-mal-geteilt', value: m / a },
    ],
    hint: T`$${FT_TEX} = m\,a$, entgegen der Beschleunigung.`,
    detailed: T`$${FT_TEX} = m\,a = ${kgTex(m)} \cdot ${given(a, 'm/s^2')} = ${fq(FT, forceKind(FT))}$, ${brake ? 'nach vorn' : 'nach hinten'}.`,
    cards: [C.traegheit],
    forces: fig,
  })
  const st2 = valueStep(c, {
    id: 'haftmax',
    title: 'Größte Haftreibung',
    question: T`Wie groß ist die größte Haftreibungskraft $${FRH_MAX_TEX}$?`,
    sym: FRH_MAX_TEX,
    si: max,
    kind: u,
    wrongs: [
      { rule: 'phys-rol-gleit-statt-haft', value: gleit },
      { rule: 'phys-rb-mu-vergessen', value: FG },
    ],
    hint: T`$${FRH_MAX_TEX} = ${MU_H}\,${FN_TEX}$ mit $${FN_TEX} = m\,g$.`,
    detailed: T`$${FRH_MAX_TEX} = ${MU_H}\,m\,g = ${plainLatex(muH)} \cdot ${kgTex(m)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(max, u)}$.`,
    cards: [C.traegheit],
  })
  const ftT = T`${FT_TEX} = ${fq(FT, forceKind(FT))}`
  const maxT = T`${FRH_MAX_TEX} = ${fq(max, u)}`
  const unlimited = { rule: 'phys-rol-haft-unbegrenzt', content: 'Nein: Die Haftreibung wird so groß wie nötig und hält jede Ladung fest.' }
  const always = { rule: 'phys-rb-bewegt-immer', content: `Ja: Bei jeder Beschleunigung rutscht ${it.nom} ein wenig.` }
  const weightWrong = { rule: 'phys-rb-mu-vergessen', content: T`Nein: $${ftT}$ ist kleiner als die Gewichtskraft $m\,g = ${fq(FG, forceKind(FG))}$.` }
  const st3 = textStep(c, {
    id: 'entscheidung',
    title: 'Rutscht die Ladung?',
    question: `Rutscht ${it.nom}?`,
    right: moves ? T`Ja: $${ftT}$ ist größer als $${maxT}$.` : T`Nein: $${ftT}$ ist kleiner als $${maxT}$.`,
    wrong: moves ? [unlimited, weightWrong, always] : [always, { rule: 'phys-rol-gleit-statt-haft', content: T`Ja: $${ftT}$ ist größer als $${MU_G}\,m\,g = ${fq(gleit, u)}$.` }, unlimited],
    hint: 'Vergleiche die Trägheitskraft mit der größten Haftreibung.',
    detailed: moves
      ? T`Die Haftreibung kann höchstens $${maxT}$ aufbringen, die Trägheitskraft ist mit $${ftT}$ größer: ${cap(it.nom)} rutscht.`
      : T`Die Haftreibung kann bis zu $${maxT}$ aufbringen, die Trägheitskraft ist mit $${ftT}$ kleiner: ${cap(it.nom)} bleibt liegen. Dass sie größer als die Gleitreibung ist, zählt nicht; die gilt erst beim Rutschen.`,
    cards: [C.traegheit],
    formula: false,
  })
  const value = moves ? gleit : FT
  const sym = moves ? FRG_TEX : FRH_TEX
  const fk = forceKind(value)
  const st4 = valueStep(c, {
    id: 'reibung',
    title: moves ? 'Gleitreibung' : 'Haftreibung',
    question: T`Wie groß ist die Reibungskraft auf ${it.acc}?`,
    sym,
    si: value,
    kind: fk,
    wrongs: moves
      ? [
          { rule: 'phys-rol-haft-gleich-last', value: FT },
          { rule: 'phys-rol-haft-gleit', value: max },
        ]
      : [
          { rule: 'phys-rol-haft-maximal', value: max },
          { rule: 'phys-rol-gleit-statt-haft', value: gleit },
        ],
    free: true,
    hint: moves ? T`Rutscht die Ladung, ist die Reibung $${MU_G}\,m\,g$.` : 'Haftet die Ladung, ist die Haftreibung so groß wie nötig, um sie mitzubeschleunigen.',
    detailed: moves
      ? T`${cap(it.nom)} rutscht: $${FRG_TEX} = ${MU_G}\,m\,g = ${plainLatex(muG)} \cdot ${kgTex(m)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(value, fk)}$.`
      : T`${cap(it.nom)} haftet und wird mit dem Fahrzeug beschleunigt: $${FRH_TEX} = m\,a = ${fq(value, fk)}$, so groß wie die Trägheitskraft. Der Höchstwert $${maxT}$ wird nicht erreicht.`,
    cards: [C.traegheit],
  })
  const steps = [st1.step, st2.step, st3, st4.step]
  if (!usable(steps, c.focus, INERT_RULES.ladung)) return null
  return {
    task: {
      ref,
      instruction: 'Trägheit: Rutscht die Ladung?',
      note: T`${where} ${friction} ${cap(cg.vehicle.nom)} ${how}; der Betrag der Beschleunigung ist $a = ${given(a, 'm/s^2')}$. ${G_TEXT} Rutscht ${it.nom}? Wie groß ist die Reibungskraft auf ${it.acc}?`,
      steps,
      cards: [C.traegheit],
      answerLabel: sym,
      resultLatex: T`${sym} = ${fq(value, fk)}`,
      resultForces: crateResult(spec, brake ? -a : a, CRATE_CAPTION, amax * 1.5),
    },
    form: `tr:2:ladung:${ask}:${brake ? 'brems' : 'an'}`,
    substance: subOf(cg.id, ii),
  }
}

// Stufe 3: kürzester Bremsweg, ohne dass die lose Ladung rutscht (Geschwindigkeit in km/h)
function bremswegTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const cg = c.rng.pick(CARGOS)
  const ii = c.rng.int(0, cg.items.length - 1)
  const it = cg.items[ii]
  const [muH, muG] = c.rng.pick(cg.mus)
  const m = c.rng.pick(cg.masses)
  const vk = c.rng.pick(cg.speeds)
  const v = vk / 3.6
  const s = (v * v) / (2 * muH * G)
  const spec: AccelSpec = { scene: 'kiste', m, travel: 'stand', muH, muG, body: it.nom }
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`${cap(cg.place)} betrachtet: Welche Bedingung gilt beim stärksten Bremsen, bei dem ${it.nom} gerade noch liegen bleibt?`,
    right: T`m\,a = ${MU_H}\,m\,g`,
    wrong: [
      { rule: 'phys-rol-gleit-statt-haft', content: T`m\,a = ${MU_G}\,m\,g` },
      { rule: 'phys-rb-mu-vergessen', content: T`m\,a = m\,g` },
    ],
    hint: 'Die Trägheitskraft darf höchstens so groß werden wie die größte Haftreibung.',
    detailed: T`Beim Bremsen zeigt die Trägheitskraft $m\,a$ nach vorn. Die Ladung bleibt liegen, solange die Haftreibung sie ausgleicht, höchstens $${MU_H}\,m\,g$. Am stärksten darf man darum mit $m\,a = ${MU_H}\,m\,g$ bremsen.`,
    cards: [C.traegheit],
    forces: fig,
  })
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein: Wie lang ist der kürzeste Bremsweg $s_\mathrm{min}$ aus der Geschwindigkeit $v$?`,
    right: { tex: T`s_\mathrm{min} = \frac{v^2}{2\,${MU_H}\,g}`, f: () => s },
    alts: [
      { rule: 'phys-bew-halb-vergessen', tex: T`s_\mathrm{min} = \frac{v^2}{${MU_H}\,g}`, f: () => (v * v) / (muH * G) },
      { rule: 'phys-bew-quadrat-vergessen', tex: T`s_\mathrm{min} = \frac{v}{2\,${MU_H}\,g}`, f: () => v / (2 * muH * G) },
      { rule: 'phys-rb-masse-nicht-geteilt', tex: T`s_\mathrm{min} = \frac{v^2}{2\,${MU_H}\,m\,g}`, f: () => (v * v) / (2 * muH * m * G) },
    ],
    hint: T`Aus dem Ansatz folgt $a = ${MU_H}\,g$; gleichmäßig bis zum Stillstand ist $v^2 = 2\,a\,s$.`,
    detailed: T`Aus $m\,a = ${MU_H}\,m\,g$ folgt $a = ${MU_H}\,g$, die Masse kürzt sich. Bis zum Stillstand gilt $v^2 = 2\,a\,s$, also $s_\mathrm{min} = \frac{v^2}{2\,${MU_H}\,g}$.`,
    cards: [C.traegheit],
  })
  const st3 = grenzStep(
    c,
    {
      question: 'Prüfe die allgemeine Lösung: Was folgt, wenn die Ladung doppelt so schwer wäre?',
      right: 'Der Bremsweg bliebe gleich: Die Masse kürzt sich heraus.',
      wrong: ['Der Bremsweg würde doppelt so lang: Mehr Masse ist träger.', 'Der Bremsweg würde halb so lang: Mehr Masse drückt fester auf.', 'Der Bremsweg würde viermal so lang, weil die Masse quadratisch eingeht.'],
      detailed: 'In der allgemeinen Lösung steht keine Masse. Eine schwerere Ladung hat zwar die größere Trägheitskraft, aber genauso viel mehr Haftreibung.',
    },
    C.traegheit,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie lang ist der kürzeste Bremsweg?',
    sym: T`s_\mathrm{min}`,
    si: s,
    kind: 'm',
    wrongs: [...fs.shown, { rule: 'phys-bew-nicht-umgerechnet', value: (vk * vk) / (2 * muH * G) }],
    free: true,
    hint: T`Geschwindigkeit erst in $\mathrm{m/s}$ umrechnen.`,
    detailed: T`$v = ${given(vk, 'km/h')} = ${numLatex(v)}\,\mathrm{m/s}$, $s_\mathrm{min} = \frac{(${numLatex(v)}\,\mathrm{m/s})^2}{2 \cdot ${plainLatex(muH)} \cdot 9{,}81\,\mathrm{m/s^2}} = ${fq(s, 'm')}$.`,
    cards: [C.traegheit],
  })
  const steps = [st1, fs.step, st3, vs.step]
  if (!usable(steps, c.focus, INERT_RULES.bremsweg)) return null
  const where = T`${cap(it.nom)} mit ${massTex(m, 'kg')} steht ungesichert ${cg.place} ${cg.gen}.`
  return {
    task: {
      ref,
      instruction: 'Trägheit: Bremsweg mit loser Ladung',
      note: T`${where} Zwischen ${it.dat} und ${cg.floor} ist die Haftreibungszahl $${MU_H} = ${plainLatex(muH)}$, die Gleitreibungszahl $${MU_G} = ${plainLatex(muG)}$. ${cap(cg.vehicle.nom)} fährt mit $v = ${given(vk, 'km/h')}$ und soll gleichmäßig bis zum Stillstand bremsen, ohne dass ${it.nom} rutscht. ${G_TEXT} Wie lang ist der Bremsweg mindestens?`,
      steps,
      cards: [C.traegheit],
      answerLabel: T`s_\mathrm{min}`,
      resultLatex: T`s_\mathrm{min} = ${fq(s, 'm')}`,
      resultForces: crateResult(spec, -muH * G, CRATE_CAPTION, muH * G * 1.5),
    },
    form: 'tr:3:bremsweg',
    substance: subOf(cg.id, ii),
  }
}

// Stufe 3: Fadenkraft eines Lots im gleichmäßig anfahrenden oder bremsenden Fahrzeug (a aus v und t)
function lotseilTask(c: Ctx, ref: TaskRef, brake: boolean): PhysCalc | null {
  const pd = c.rng.pick(PENDS)
  const cd = pd.cord
  const mv = c.rng.pick(pd.masses)
  const m = mv * UNIT_KG[pd.unit]
  const a0 = c.rng.pick(pd.accels)
  const t = c.rng.pick([2.0, 3.0, 4.0, 5.0, 6.0, 8.0])
  const kmh = pd.kmh === true && c.rng.chance(0.6)
  // Geschwindigkeit glatt in km/h bzw. m/s, die Beschleunigung daraus
  const vk = kmh ? Math.round(a0 * t * 3.6) : 0
  const v = kmh ? vk / 3.6 : nice(a0 * t, 2)
  const a = v / t
  if (a < 0.3 || v < 1) return null
  const FS = m * Math.hypot(G, a)
  const u = forceKind(FS)
  const spec: AccelSpec = { scene: 'lot', m, travel: 'stand', body: pd.thing.nom }
  const fig = accelFigure({ spec, a: 0, stage: 'given' })
  const vTex = kmh ? given(vk, 'km/h') : given(v, 'm/s')
  const st1 = valueStep(c, {
    id: 'beschleunigung',
    title: 'Beschleunigung',
    question: 'Wie groß ist der Betrag der Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: [{ rule: 'phys-bew-mal-statt-geteilt', value: v * t }, ...(kmh ? [{ rule: 'phys-bew-nicht-umgerechnet', value: vk / t }] : [])],
    hint: T`Gleichmäßig: $\Delta v = a\,t$.`,
    detailed: T`$a = \frac{\Delta v}{t} = \frac{${kmh ? T`${numLatex(v)}\,\mathrm{m/s}` : given(v, 'm/s')}}{${given(t, 's')}} = ${fq(a, 'm/s^2')}$.`,
    cards: [C.lot],
    forces: fig,
  })
  const st2 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Im Fahrzeug betrachtet heben sich die Kraft $${FS_TEX}$ ${cd.in}, die Gewichtskraft und die Trägheitskraft auf. Welche Gleichungen gelten waagerecht und senkrecht ($${PHI}$ = Winkel ${cd.gen} gegen die Senkrechte)?`,
    right: T`${FS_TEX}\sin ${PHI} = m\,a, \quad ${FS_TEX}\cos ${PHI} = m\,g`,
    wrong: [
      { rule: 'phys-zer-sin-cos', content: T`${FS_TEX}\cos ${PHI} = m\,a, \quad ${FS_TEX}\sin ${PHI} = m\,g` },
      { rule: 'phys-zer-betraege-addiert', content: T`${FS_TEX} = m\,g + m\,a` },
    ],
    hint: T`Zerlege $${FS_TEX}$ in einen waagerechten und einen senkrechten Teil; der Winkel liegt an der Senkrechten.`,
    detailed: T`${cap(cd.nom)} steht um $${PHI}$ gegen die Senkrechte schräg. Der senkrechte Teil $${FS_TEX}\cos ${PHI}$ trägt die Gewichtskraft, der waagerechte Teil $${FS_TEX}\sin ${PHI}$ hält der Trägheitskraft $m\,a$ das Gleichgewicht.`,
    cards: [C.lot],
  })
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein nach der Kraft $${FS_TEX}$ ${cd.in} auf.`,
    right: { tex: T`${FS_TEX} = m\,\sqrt{g^2 + a^2}`, f: () => FS },
    alts: [
      { rule: 'phys-zer-betraege-addiert', tex: T`${FS_TEX} = m\,(g + a)`, f: () => m * (G + a) },
      { rule: 'phys-af-a-vergessen', tex: T`${FS_TEX} = m\,g`, f: () => m * G },
    ],
    hint: T`Quadriere beide Gleichungen und addiere; $\sin^2 + \cos^2 = 1$.`,
    detailed: T`Quadriert und addiert: $${FS_TEX}^2 (\sin^2 ${PHI} + \cos^2 ${PHI}) = m^2 (a^2 + g^2)$, also $${FS_TEX} = m\,\sqrt{g^2 + a^2}$. Die beiden Teile stehen senkrecht aufeinander; darum addieren sie sich wie Katheten.`,
    cards: [C.lot],
  })
  const st4 = grenzStep(
    c,
    {
      question: 'Prüfe die allgemeine Lösung: Was folgt, wenn das Fahrzeug gleichförmig fährt?',
      right: T`Dann ist $${FS_TEX} = m\,g$: ${cap(cd.nom)} trägt nur das Gewicht.`,
      wrong: [T`Dann ist $${FS_TEX} = 0$: ${cap(cd.nom)} hinge ganz entspannt.`, T`Dann ist $${FS_TEX} = m\,a$: Es zählt nur die Fahrt.`, `Dann stünde ${cd.nom} waagerecht in Fahrtrichtung.`],
      detailed: T`Gleichförmig heißt $a = 0$: $m\,\sqrt{g^2 + 0} = m\,g$, und $\tan ${PHI} = 0$, ${cd.nom} hängt senkrecht. Das passt zum Trägheitsprinzip: Im gleichförmig fahrenden Fahrzeug ist alles wie in Ruhe.`,
    },
    C.lot,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Kraft $${FS_TEX}$ ${cd.in}?`,
    sym: FS_TEX,
    si: FS,
    kind: u,
    wrongs: [...fs.shown, ...massSlip(pd.unit, FS)],
    free: true,
    hint: 'Masse in Kilogramm, die Beschleunigung aus dem ersten Schritt.',
    detailed: T`$${FS_TEX} = ${kgTex(m)} \cdot \sqrt{(9{,}81\,\mathrm{m/s^2})^2 + (${numLatex(a)}\,\mathrm{m/s^2})^2} = ${fq(FS, u)}$, etwas mehr als die Gewichtskraft $${fq(m * G, forceKind(m * G))}$.`,
    cards: [C.lot],
  })
  const steps = [st1.step, st2, fs.step, st4, vs.step]
  if (!usable(steps, c.focus, INERT_RULES.lotseil)) return null
  const motion = brake
    ? T`fährt mit $v = ${vTex}$ und bremst in $t = ${given(t, 's')}$ gleichmäßig bis zum Stillstand`
    : T`fährt aus dem Stand an und hat nach $t = ${given(t, 's')}$ gleichmäßig die Geschwindigkeit $v = ${vTex}$ erreicht`
  return {
    task: {
      ref,
      instruction: 'Trägheit: Kraft im Faden eines Lots',
      note: T`${hangText(pd, mv)} ${cap(pd.vehicle.nom)} ${motion}. ${G_TEXT} Wie groß ist die Kraft $${FS_TEX}$ ${cd.in}?`,
      steps,
      cards: [C.lot],
      answerLabel: FS_TEX,
      resultLatex: T`${FS_TEX} = ${fq(FS, u)}`,
      resultForces: accelResult({ spec, a: brake ? -a : a, min: -5, max: 5, caption: LOT_CAPTION(cd) }),
    },
    form: `tr:3:lotseil:${brake ? 'brems' : 'an'}`,
    substance: subOf(pd.id, pd.masses.indexOf(mv)),
  }
}

function inertTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = INERT_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => INERT_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as InertVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as InertVariant
  const brake = rng.chance(0.5)
  switch (variant) {
    case 'kraft':
      return attempt(() => kraftTask(c, ref, brake))
    case 'beschl':
      return attempt(() => beschlTask(c, ref, brake))
    case 'lot': {
      const onlyAngle = ['phys-af-traegheit-richtung', 'phys-af-a-vergessen']
      const ask = focus && onlyAngle.includes(focus) ? 'winkel' : rng.pick(['winkel', 'beschl'] as const)
      return attempt(() => lotTask(c, ref, ask, brake))
    }
    case 'ladung': {
      const onlyAmax = ['phys-rb-masse-nicht-geteilt']
      const onlyMoves = ['phys-rol-haft-unbegrenzt', 'phys-rol-haft-gleich-last', 'phys-rol-haft-gleit']
      const onlyRest = ['phys-rol-haft-maximal']
      const onlyDecide = ['phys-af-traegheit-gewicht', 'phys-kb-mal-geteilt', 'phys-rb-bewegt-immer']
      const ask =
        focus && onlyAmax.includes(focus)
          ? 'amax'
          : focus && onlyMoves.includes(focus)
            ? 'rutscht'
            : focus && onlyRest.includes(focus)
              ? 'haftet'
              : focus && onlyDecide.includes(focus)
                ? rng.pick(['rutscht', 'haftet'] as const)
                : rng.pick(['amax', 'rutscht', 'haftet'] as const)
      return attempt(() => ladungTask(c, ref, ask, brake))
    }
    case 'bremsweg':
      return attempt(() => bremswegTask(c, ref))
    case 'lotseil':
      return attempt(() => lotseilTask(c, ref, brake))
  }
}

// ================================================================ Rechenarten

export const AUFZUG_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'aufzug',
    part: AUFZUG_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([LIFT_LEVEL_RULES[1], LIFT_LEVEL_RULES[2], LIFT_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => liftTask(level, rng, ref, focus),
    example: (level, rng, sub) => liftTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'traegheit',
    part: AUFZUG_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([INERT_LEVEL_RULES[1], INERT_LEVEL_RULES[2], INERT_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => inertTask(level, rng, ref, focus),
    example: (level, rng, sub) => inertTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
