import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type ForceFigure, G } from '../forces.ts'
import { numLatex, plainLatex, ratOf, sig3 } from '../gravity.ts'
import { unitTex } from '../motion.ts'
import { FH_TEX, FS_TEX, type PlaySpec, chainFigure, fgTex, frTex, fsTex, tableFigure, twoFigure } from '../pulley.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { type Wrong, cap, textChoices } from './gleichfoermig.ts'
import { type PhysCalc, type PhysGenerator, physChoices } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3b-2), Baustein „Seile und Rollen“ (Id „rollen“; docs/PHYSIK.md, „Kräfte“: Körper auf dem Tisch
// über eine Rolle mit hängendem Körper, auch mit Reibung; zwei hängende Körper über einer Rolle; Kette von Körpern an einem Seil).
// Zwei Rechenarten, beide auch frei:
// - „koerper-rolle“: Grundlagen Körper auf dem glatten Tisch (Beschleunigung, Seilkraft) und zwei Körper über einer Rolle
//   (Beschleunigung). Vertiefung Tisch mit Reibung, Seilkraft bei zwei Körpern (Ansatz für einen Körper), Zeit oder Geschwindigkeit
//   nach einer Fallhöhe. Klausurniveau je Körper ein Ansatz, allgemein lösen, Grenzfall prüfen, einsetzen (Seilkraft auf dem Tisch,
//   Seilkraft bei zwei Körpern, nötige Masse für eine Beschleunigung) und „Läuft er los?“ mit Haft- und Gleitreibung.
// - „seilkette“: Grundlagen Beschleunigung einer Kette und Seilkraft (Masse hinter dem Seil). Vertiefung mit Reibung und die
//   Seilkraft als Anteil der Zugkraft. Klausurniveau größte Zugkraft und größte Beschleunigung, wenn ein Seil nur eine Kraft aushält.
// Bild „Körper über eine Rolle“ (phys/pulley.ts): in den Schritten nur das Gegebene, beim Ergebnis alle Kräfte und „Abspielen“.

const T = String.raw
export const ROLLEN_PART = 'rollen'
export const ROLLEN_CARDS = {
  tisch: 'phys-koerper-rolle',
  zwei: 'phys-zwei-koerper-rolle',
  haften: 'phys-rolle-haften',
  kette: 'phys-seilkette',
} as const
const C = ROLLEN_CARDS

const F_S = FS_TEX
const F_R = frTex(null)
const F_HMAX = T`F_\mathrm{H,max}`
const G_TEXT = T`Rechne mit $g = 9{,}81\,\mathrm{m/s^2}$.`

// ---------------------------------------------------------------- Zahlen und Antworten

type Kind = 'N' | 'kN' | 'm/s^2' | 's' | 'm/s' | 'kg' | 'g' | 't'
const FACTOR: Readonly<Record<Kind, number>> = { N: 1, kN: 1000, 'm/s^2': 1, s: 1, 'm/s': 1, kg: 1, g: 0.001, t: 1000 }
const OPTIONS: Readonly<Record<Kind, readonly string[]>> = {
  N: ['N', 'kN', 'kg'],
  kN: ['kN', 'N', 'kg'],
  'm/s^2': ['m/s^2', 'm/s', 'N'],
  s: ['s', 'min', 'm/s'],
  'm/s': ['m/s', 'km/h', 'm/s^2'],
  kg: ['kg', 'g', 'N'],
  g: ['g', 'kg', 'N'],
  t: ['t', 'kg', 'kN'],
}
const forceKind = (newton: number): Kind => (newton >= 1e4 ? 'kN' : 'N')
// Wert in SI, angezeigt in der Einheit k mit drei gültigen Ziffern
const fq = (si: number, k: Kind) => T`${numLatex(si / FACTOR[k])}\,${unitTex(k)}`
// gegebene Zahl, wie sie im Text steht
const given = (x: number, u: string) => T`${plainLatex(x)}\,${unitTex(u)}`
const two = (x: number) => Number(x.toPrecision(2))

type Ctx = { readonly rng: Rng; readonly focus: string | undefined }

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

// Gleichungen untereinander (Ansatz je Körper)
const lines = (...rows: readonly string[]) => T`\begin{aligned} ${rows.map((r) => r.replace('=', '&=')).join(T` \\ `)} \end{aligned}`
const aligned = (...rows: readonly string[]) => lines(...rows)

// ---------------------------------------------------------------- Namen

type Noun = { readonly nom: string; readonly acc: string; readonly dat: string; readonly ind: string; readonly indDat: string; readonly pronDat: string }
const der = (w: string): Noun => ({ nom: `der ${w}`, acc: `den ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, indDat: `einem ${w}`, pronDat: 'ihm' })
const die = (w: string): Noun => ({ nom: `die ${w}`, acc: `die ${w}`, dat: `der ${w}`, ind: `eine ${w}`, indDat: `einer ${w}`, pronDat: 'ihr' })
const das = (w: string): Noun => ({ nom: `das ${w}`, acc: `das ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, indDat: `einem ${w}`, pronDat: 'ihm' })

// ================================================================ Rechenart „koerper-rolle“

// ---------------------------------------------------------------- Situationen: Körper auf dem Tisch

type TableSit = {
  readonly id: string
  // Varianten: [Körper 1 auf der Unterlage, Körper 2 hängt]
  readonly names: readonly (readonly [Noun, Noun])[]
  readonly surface: Noun
  readonly rope: 'Faden' | 'Seil'
  readonly unit: 'g' | 'kg'
  readonly m1: readonly number[]
  readonly m2: readonly number[]
  // Gleit- bzw. Rollreibungszahlen (fehlt: nur glatt), Haftreibungszahlen (für „Läuft er los?“)
  readonly mu?: readonly number[]
  readonly muH?: readonly number[]
  readonly rolls?: boolean
  // Höhen in m, um die Körper 2 bis zum Boden sinkt
  readonly drops: readonly number[]
  readonly scene: (a: Noun, b: Noun, m1: string, m2: string) => string
}

const TABLES: readonly TableSit[] = [
  {
    id: 'labor',
    names: [
      [der('Holzklotz'), das('Gewichtsstück')],
      [der('Messingklotz'), das('Wägestück')],
      [der('Quader'), das('Gewichtsstück')],
    ],
    surface: der('Tisch'),
    rope: 'Faden',
    unit: 'g',
    m1: [200, 250, 300, 400, 500, 600],
    m2: [50, 80, 100, 120, 150, 200, 250],
    mu: [0.2, 0.25, 0.3],
    muH: [0.4, 0.45, 0.5, 0.6],
    drops: [0.4, 0.5, 0.6, 0.75],
    scene: (a, b, m1, m2) => `Auf einem Labortisch liegt ${a.ind} (${m1}). Ein Faden läuft von ${a.pronDat} waagerecht über eine Rolle an der Tischkante; an seinem Ende hängt ${b.ind} (${m2}).`,
  },
  {
    id: 'wagen',
    names: [
      [der('Experimentierwagen'), das('Wägestück')],
      [der('Messwagen'), das('Gewichtsstück')],
    ],
    surface: die('Fahrbahn'),
    rope: 'Faden',
    unit: 'g',
    m1: [400, 500, 600, 750, 800, 1000],
    m2: [20, 30, 40, 50, 60, 80, 100],
    mu: [0.005, 0.01, 0.02],
    rolls: true,
    drops: [0.4, 0.5, 0.6],
    scene: (a, b, m1, m2) => `Auf einer waagerechten Fahrbahn steht ${a.ind} (${m1}). Ein Faden führt von ${a.pronDat} über eine Rolle am Ende der Fahrbahn zu ${b.indDat} (${m2}), das frei hängt.`,
  },
  {
    id: 'gleiter',
    names: [
      [der('Gleiter'), das('Wägestück')],
      [der('Luftkissengleiter'), das('Gewichtsstück')],
    ],
    surface: die('Luftkissenbahn'),
    rope: 'Faden',
    unit: 'g',
    m1: [150, 180, 200, 250, 300],
    m2: [5, 10, 15, 20, 25, 30],
    drops: [0.3, 0.4, 0.5],
    scene: (a, b, m1, m2) => `Auf einer waagerechten Luftkissenbahn schwebt ${a.ind} (${m1}). Ein Faden läuft von ${a.pronDat} über eine leichte Rolle am Ende der Bahn; an ihm hängt ${b.ind} (${m2}).`,
  },
  {
    id: 'werkbank',
    names: [
      [die('Kiste'), der('Eimer')],
      [die('Holzkiste'), der('Sandsack')],
      [die('Werkzeugkiste'), der('Eimer')],
    ],
    surface: die('Werkbank'),
    rope: 'Seil',
    unit: 'kg',
    m1: [6, 8, 10, 12, 15],
    m2: [3, 4, 5, 6, 8],
    mu: [0.25, 0.3, 0.35],
    muH: [0.5, 0.55, 0.6, 0.7],
    drops: [0.6, 0.8, 1],
    scene: (a, b, m1, m2) => `Auf einer Werkbank steht ${a.ind} (${m1}). Ein Seil läuft von ${a.pronDat} waagerecht über eine Rolle an der Kante der Werkbank zu ${b.indDat} (${m2}), der frei hängt.`,
  },
  {
    id: 'gletscher',
    names: [
      [die('Bergsteigerin'), der('Seilpartner')],
      [der('Bergsteiger'), die('Seilpartnerin')],
    ],
    surface: das('Eis'),
    rope: 'Seil',
    unit: 'kg',
    m1: [60, 65, 70, 75, 80],
    m2: [65, 70, 75, 80, 85, 90],
    mu: [0.05, 0.08, 0.1, 0.12],
    drops: [1, 1.5, 2, 3],
    scene: (a, b, m1, m2) =>
      `${cap(a.ind)} (${m1} mit Ausrüstung) liegt auf einem flachen, vereisten Gletscher. ${cap(b.nom)} (${m2}) ist in eine Spalte gestürzt und hängt frei am Seil; das Seil läuft über die Kante der Spalte, die du wie eine Rolle behandeln kannst.`,
  },
  {
    id: 'lore',
    names: [
      [die('Lore'), das('Gegengewicht')],
      [der('Förderwagen'), das('Gegengewicht')],
    ],
    surface: das('Gleis'),
    rope: 'Seil',
    unit: 'kg',
    m1: [200, 250, 300, 400, 500],
    m2: [40, 50, 60, 80, 100],
    mu: [0.005, 0.01, 0.02],
    rolls: true,
    drops: [2, 3, 4, 5],
    scene: (a, b, m1, m2) => `Auf einem waagerechten Gleis steht ${a.ind} (${m1}). Ein Zugseil läuft von ${a.pronDat} über eine Rolle am Rand eines Schachts zu ${b.indDat} (${m2}), das in den Schacht hängt.`,
  },
  {
    id: 'maschine',
    names: [
      [das('Werkstück'), das('Gegengewicht')],
      [der('Schlitten'), das('Gegengewicht')],
    ],
    surface: der('Maschinentisch'),
    rope: 'Seil',
    unit: 'kg',
    m1: [4, 5, 6, 8, 10],
    m2: [1, 1.5, 2, 2.5, 3],
    mu: [0.08, 0.1, 0.12, 0.15],
    muH: [0.2, 0.25, 0.3, 0.35],
    drops: [0.3, 0.4, 0.5],
    scene: (a, b, m1, m2) => `Auf dem geschmierten Tisch einer Maschine liegt ${a.ind} (${m1}). Ein dünnes Seil führt von ${a.pronDat} über eine Rolle an der Tischkante zu ${b.indDat} (${m2}), das frei hängt.`,
  },
  {
    id: 'geruest',
    names: [
      [der('Steinblock'), der('Korb')],
      [der('Holzbalken'), der('Kübel')],
    ],
    surface: der('Gerüstboden'),
    rope: 'Seil',
    unit: 'kg',
    m1: [30, 40, 50, 60],
    m2: [15, 20, 25, 30, 35],
    mu: [0.4, 0.45, 0.5],
    muH: [0.6, 0.7, 0.8],
    drops: [2, 3, 4],
    scene: (a, b, m1, m2) => `Auf dem waagerechten Boden eines Gerüsts liegt ${a.ind} (${m1}). Ein Seil läuft von ${a.pronDat} über eine Rolle an der Kante des Gerüsts zu ${b.indDat} mit Ziegeln (${m2}), der frei hängt.`,
  },
]

type TableSetup = {
  readonly sit: TableSit
  readonly ni: number
  readonly a: Noun
  readonly b: Noun
  readonly m1: number
  readonly m2: number
  readonly mu: number
  readonly scene: string
  readonly h: number
}

function setupTable(c: Ctx, sit: TableSit, rough: boolean): TableSetup | null {
  if (rough && !sit.mu) return null
  const ni = c.rng.int(0, sit.names.length - 1)
  const [a, b] = sit.names[ni]
  const m1u = c.rng.pick(sit.m1)
  const m2u = c.rng.pick(sit.m2)
  const f = sit.unit === 'g' ? 0.001 : 1
  const m1 = m1u * f
  const m2 = m2u * f
  const mu = rough ? c.rng.pick(sit.mu!) : 0
  // es muss deutlich beschleunigen
  if ((m2 - mu * m1) * G < 0.25 * (m1 + m2)) return null
  const scene = sit.scene(a, b, T`$m_1 = ${given(m1u, sit.unit)}$`, T`$m_2 = ${given(m2u, sit.unit)}$`)
  return { sit, ni, a, b, m1, m2, mu, scene, h: c.rng.pick(sit.drops) }
}

const ropeOf = (sit: TableSit) => (sit.rope === 'Faden' ? 'Faden' : 'Seil')
function frictionText(s: TableSetup): string {
  const rope = ropeOf(s.sit)
  if (s.mu === 0) return `Reibung und die Massen von ${rope} und Rolle kannst du vernachlässigen.`
  if (s.sit.rolls) return T`${cap(s.a.nom)} rollt mit der Rollreibungszahl $\mu = ${plainLatex(s.mu)}$; die Massen von ${rope} und Rolle kannst du vernachlässigen.`
  return T`Zwischen ${s.a.dat} und ${s.sit.surface.dat} wirkt Gleitreibung mit $\mu = ${plainLatex(s.mu)}$; die Massen von ${rope} und Rolle kannst du vernachlässigen.`
}

// Seilkraft und Beschleunigung auf dem Tisch (Gleitreibung mu)
const tableA = (m1: number, m2: number, mu: number) => ((m2 - mu * m1) * G) / (m1 + m2)
const tableFS = (m1: number, m2: number, mu: number) => (m1 * m2 * (1 + mu) * G) / (m1 + m2)

function tablePlay(s: TableSetup, a: number): PlaySpec {
  const t = Math.sqrt((2 * s.h) / a)
  return {
    a,
    duration: t,
    words: `Abspielen: ${cap(s.b.nom)} sinkt in ${numText(t)} s um ${numText(s.h)} m, ${s.a.nom} rückt ebenso weit zur Rolle.`,
    caption: T`Beide Körper hängen am selben ${ropeOf(s.sit)}: Sie legen denselben Weg zurück und haben dieselbe Beschleunigung $a = ${numLatex(a)}\,\mathrm{m/s^2}$. Die Seilkraft ist kleiner als $${fgTex(2)}$, sonst würde ${s.b.nom} nicht schneller.`,
  }
}
const numText = (x: number) => numLatex(x).replace('{,}', ',')

const givenTable = (s: TableSetup) => tableFigure({ m1: s.m1, m2: s.m2, FS: tableFS(s.m1, s.m2, s.mu), FR: s.mu * s.m1 * G, stage: 'given', body: `${s.a.nom} und ${s.b.nom}` })
const doneTable = (s: TableSetup) => {
  const a = tableA(s.m1, s.m2, s.mu)
  return tableFigure({ m1: s.m1, m2: s.m2, FS: tableFS(s.m1, s.m2, s.mu), FR: s.mu * s.m1 * G, stage: 'done', body: `${s.a.nom} und ${s.b.nom}`, play: tablePlay(s, a) })
}

// Masse in Gramm angegeben, aber als Kilogramm eingesetzt (Kraft 1000-mal zu groß)
const gramSlip = (sit: { unit: string }, value: number): Wrong[] => (sit.unit === 'g' ? [{ rule: 'phys-kb-masse-nicht-kg', value: value * 1000 }] : [])

// Formeln der Beschleunigung auf dem glatten Tisch
const TABLE_A_ALTS: readonly AltFx[] = [
  { rule: 'phys-rol-a-g', tex: 'a = g', f: () => G },
  { rule: 'phys-rol-nur-eine-masse', tex: T`a = \frac{m_2}{m_1}\,g`, f: (q) => (q.m2 / q.m1) * G },
  { rule: 'phys-rol-massen-vertauscht', tex: T`a = \frac{m_1}{m_1 + m_2}\,g`, f: (q) => (q.m1 / (q.m1 + q.m2)) * G },
]
const TABLE_A_RIGHT: Fx = { tex: T`a = \frac{m_2}{m_1 + m_2}\,g`, f: (q) => (q.m2 / (q.m1 + q.m2)) * G }
const TABLE_A_DETAILED = T`Für Körper 1 gilt $m_1\,a = ${F_S}$, für Körper 2 $m_2\,a = m_2\,g - ${F_S}$. Addiert fällt die Seilkraft weg: $(m_1 + m_2)\,a = m_2\,g$. Die Gewichtskraft des hängenden Körpers beschleunigt **beide** Massen.`

// Formeln der Beschleunigung bei zwei hängenden Körpern
const TWO_A_RIGHT: Fx = { tex: T`a = \frac{m_2 - m_1}{m_1 + m_2}\,g`, f: (q) => ((q.m2 - q.m1) / (q.m1 + q.m2)) * G }
const TWO_A_ALTS: readonly AltFx[] = [
  { rule: 'phys-rol-a-g', tex: 'a = g', f: () => G },
  { rule: 'phys-rol-gegengewicht-vergessen', tex: T`a = \frac{m_2}{m_1 + m_2}\,g`, f: (q) => (q.m2 / (q.m1 + q.m2)) * G },
  { rule: 'phys-rol-nur-eine-masse', tex: T`a = \frac{m_2 - m_1}{m_2}\,g`, f: (q) => ((q.m2 - q.m1) / q.m2) * G },
]
const TWO_A_DETAILED = T`Körper 2 sinkt, Körper 1 steigt: $m_2\,a = m_2\,g - ${F_S}$ und $m_1\,a = ${F_S} - m_1\,g$. Addiert: $(m_1 + m_2)\,a = (m_2 - m_1)\,g$. Antreibend wirkt nur der Unterschied der Gewichtskräfte, beschleunigt werden beide Massen.`

// ---------------------------------------------------------------- Situationen: zwei Körper über einer Rolle

type TwoSit = {
  readonly id: string
  // Varianten: [leichterer Körper 1 (steigt), schwererer Körper 2 (sinkt)]
  readonly names: readonly (readonly [Noun, Noun])[]
  readonly unit: 'g' | 'kg'
  readonly m1: readonly number[]
  readonly m2: readonly number[]
  readonly drops: readonly number[]
  readonly scene: (a: Noun, b: Noun, m1: string, m2: string) => string
}

const TWOS: readonly TwoSit[] = [
  {
    id: 'fallmaschine',
    names: [
      [das('Wägestück'), das('Wägestück')],
      [das('Gewichtsstück'), das('Gewichtsstück')],
    ],
    unit: 'g',
    m1: [100, 120, 150, 180, 200],
    m2: [150, 200, 220, 250, 300],
    drops: [0.5, 0.8, 1],
    scene: (a, _b, m1, m2) => `An einer Fallmaschine läuft ein Faden über eine leichte Rolle. An seinen Enden hängen zwei Körper: ${a.ind} mit ${m1} und ${a.ind} mit ${m2}.`,
  },
  {
    id: 'aufzug',
    names: [[das('Gegengewicht'), die('Kabine')]],
    unit: 'kg',
    m1: [300, 350, 400, 450, 500],
    m2: [450, 500, 600, 700, 800],
    drops: [2, 3, 4, 5],
    scene: (a, b, m1, m2) => `Bei einem Test eines Lastenaufzugs hängen die beladene Kabine (${m2}) und ihr Gegengewicht (${m1}) an einem Seil über einer Rolle im Dach. Der Antrieb ist abgekoppelt, die Bremse gelöst; ${b.nom} beginnt zu sinken, ${a.nom} steigt.`,
  },
  {
    id: 'brunnen',
    names: [[das('Gegengewicht'), der('Eimer')]],
    unit: 'kg',
    m1: [5, 6, 8, 10],
    m2: [10, 12, 15, 18],
    drops: [2, 3, 5, 8],
    scene: (a, b, m1, m2) => `An einem Brunnen läuft ein Seil über eine Rolle. An einem Ende hängt ${b.ind} voll Wasser (${m2}), am anderen ${a.ind} (${m1}). Man lässt beide los; ${b.nom} sinkt.`,
  },
  {
    id: 'buehne',
    names: [[das('Gegengewicht'), die('Kulisse')]],
    unit: 'kg',
    m1: [40, 50, 60, 70],
    m2: [55, 65, 75, 90],
    drops: [2, 3, 4],
    scene: (a, b, m1, m2) => `Über der Bühne eines Theaters hängt ${b.ind} (${m2}) an einem Seil, das über eine Rolle zu ${a.indDat} (${m1}) läuft. Das Gegengewicht ist zu leicht eingestellt; man löst die Sperre, und ${b.nom} beginnt zu sinken.`,
  },
  {
    id: 'lager',
    names: [
      [der('Sack'), die('Kiste')],
      [der('Karton'), die('Kiste')],
    ],
    unit: 'kg',
    m1: [15, 20, 25, 30],
    m2: [30, 35, 40, 50, 60],
    drops: [2, 3, 4],
    scene: (a, b, m1, m2) => `Unter der Decke einer Lagerhalle hängt eine Rolle. Über sie läuft ein Seil; an einem Ende hängt ${a.ind} (${m1}), am anderen ${b.ind} (${m2}).`,
  },
  {
    id: 'geruest-eimer',
    names: [[der('Eimer'), der('Kübel')]],
    unit: 'kg',
    m1: [3, 4, 5, 6],
    m2: [8, 10, 12, 15],
    drops: [3, 4, 6],
    scene: (a, b, m1, m2) => `Oben an einem Gerüst hängt eine Rolle, über die ein Seil läuft: an einem Ende ${a.ind} mit Werkzeug (${m1}), am anderen ${b.ind} mit Schutt (${m2}). Man lässt beide los.`,
  },
]

type TwoSetup = { readonly sit: TwoSit; readonly ni: number; readonly a: Noun; readonly b: Noun; readonly m1: number; readonly m2: number; readonly scene: string; readonly h: number }

function setupTwo(c: Ctx, sit: TwoSit): TwoSetup | null {
  const ni = c.rng.int(0, sit.names.length - 1)
  const [a, b] = sit.names[ni]
  const m1u = c.rng.pick(sit.m1)
  const m2u = c.rng.pick(sit.m2)
  const r = m1u / m2u
  if (r < 0.35 || r > 0.9) return null
  const f = sit.unit === 'g' ? 0.001 : 1
  const scene = sit.scene(a, b, T`$m_1 = ${given(m1u, sit.unit)}$`, T`$m_2 = ${given(m2u, sit.unit)}$`)
  return { sit, ni, a, b, m1: m1u * f, m2: m2u * f, scene, h: c.rng.pick(sit.drops) }
}

const TWO_NOTE = 'Die Massen von Seil und Rolle und die Reibung kannst du vernachlässigen.'
const twoA = (m1: number, m2: number) => ((m2 - m1) * G) / (m1 + m2)
const twoFS = (m1: number, m2: number) => (2 * m1 * m2 * G) / (m1 + m2)
// Name des Körpers in Sätzen: bei gleichen Wörtern „der leichtere“ und „der schwerere“
const lighter = (s: TwoSetup) => (s.a.nom === s.b.nom ? `das leichtere ${s.a.nom.split(' ')[1]}` : s.a.nom)
const heavier = (s: TwoSetup) => (s.a.nom === s.b.nom ? `das schwerere ${s.b.nom.split(' ')[1]}` : s.b.nom)

function twoPlay(s: TwoSetup): PlaySpec {
  const a = twoA(s.m1, s.m2)
  const t = Math.sqrt((2 * s.h) / a)
  return {
    a,
    duration: t,
    words: `Abspielen: ${cap(heavier(s))} sinkt in ${numText(t)} s um ${numText(s.h)} m, ${lighter(s)} steigt ebenso weit.`,
    caption: T`Am selben Seil haben beide Körper dieselbe Beschleunigung $a = ${numLatex(a)}\,\mathrm{m/s^2}$ und dieselbe Seilkraft: Sie ist größer als $${fgTex(1)}$ (Körper 1 wird nach oben schneller) und kleiner als $${fgTex(2)}$ (Körper 2 nach unten).`,
  }
}
const givenTwo = (s: TwoSetup) => twoFigure({ m1: s.m1, m2: s.m2, FS: twoFS(s.m1, s.m2), stage: 'given', body: `${lighter(s)} und ${heavier(s)}` })
const doneTwo = (s: TwoSetup) => twoFigure({ m1: s.m1, m2: s.m2, FS: twoFS(s.m1, s.m2), stage: 'done', body: `${lighter(s)} und ${heavier(s)}`, play: twoPlay(s) })

// ---------------------------------------------------------------- Varianten und ihre Fehler

type RolleVariant = 'tisch-a' | 'tisch-seil' | 'zwei-a' | 'reibung-a' | 'zwei-seil' | 'bewegung' | 'tisch-ansatz' | 'zwei-ansatz' | 'masse' | 'anlaufen'
const ROLLE_VARIANTS: Readonly<Record<1 | 2 | 3, readonly RolleVariant[]>> = {
  1: ['tisch-a', 'tisch-seil', 'zwei-a'],
  2: ['reibung-a', 'zwei-seil', 'bewegung'],
  3: ['tisch-ansatz', 'zwei-ansatz', 'masse', 'anlaufen'],
}
const ROLLE_RULES: Readonly<Record<RolleVariant, readonly string[]>> = {
  'tisch-a': ['phys-rol-a-g', 'phys-rol-nur-eine-masse', 'phys-rol-massen-vertauscht'],
  'tisch-seil': ['phys-kb-masse-nicht-kg', 'phys-rol-a-g', 'phys-rol-nur-eine-masse', 'phys-rol-massen-vertauscht', 'phys-rol-seil-gewicht', 'phys-rol-seil-gesamtmasse', 'phys-rol-seil-vorzeichen'],
  'zwei-a': ['phys-rol-a-g', 'phys-rol-gegengewicht-vergessen', 'phys-rol-nur-eine-masse'],
  'reibung-a': ['phys-kb-masse-nicht-kg', 'phys-rol-reibung-masse', 'phys-rol-reibung-gesamt', 'phys-grav-masse-gewicht', 'phys-rol-reibung-plus', 'phys-rol-reibung-vergessen', 'phys-rol-nur-eine-masse'],
  'zwei-seil': ['phys-kb-masse-nicht-kg', 'phys-rol-a-g', 'phys-rol-gegengewicht-vergessen', 'phys-rol-nur-eine-masse', 'phys-rol-seil-gewicht', 'phys-rol-seil-vorzeichen', 'phys-rol-seil-ohne-g'],
  bewegung: ['phys-rol-a-g', 'phys-rol-nur-eine-masse', 'phys-bew-halb-vergessen', 'phys-bew-wurzel-vergessen'],
  'tisch-ansatz': ['phys-kb-masse-nicht-kg', 'phys-rol-seil-gewicht', 'phys-rol-reibung-plus', 'phys-rol-seil-vorzeichen', 'phys-rol-reibung-vergessen', 'phys-kb-grenzfall'],
  'zwei-ansatz': ['phys-kb-masse-nicht-kg', 'phys-rol-seil-gewicht', 'phys-rol-seil-vorzeichen', 'phys-rol-seil-ohne-g', 'phys-rol-a-g', 'phys-kb-grenzfall'],
  masse: ['phys-rol-seil-gewicht', 'phys-rol-reibung-plus', 'phys-rol-seil-vorzeichen', 'phys-rol-seil-gesamtmasse', 'phys-kb-grenzfall'],
  anlaufen: ['phys-kb-masse-nicht-kg', 'phys-rol-reibung-gesamt', 'phys-rol-haft-unbegrenzt', 'phys-rol-reibung-masse', 'phys-grav-masse-gewicht', 'phys-rol-gleit-statt-haft', 'phys-rol-anlaufen-immer', 'phys-rol-anlaufen-massen', 'phys-rol-haft-gleit', 'phys-rol-haft-maximal', 'phys-rol-haft-gleich-last'],
}
export const ROLLE_LEVEL_RULES = levelRules(ROLLE_VARIANTS, ROLLE_RULES)

// ---------------------------------------------------------------- Grundlagen

function tableATask(c: Ctx, ref: TaskRef, sit: TableSit): PhysCalc | null {
  const s = setupTable(c, sit, false)
  if (!s) return null
  const q: Q = { m1: s.m1, m2: s.m2 }
  const a = TABLE_A_RIGHT.f(q)
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: 'Welche Formel gilt für die Beschleunigung der beiden Körper?',
    right: TABLE_A_RIGHT,
    alts: TABLE_A_ALTS,
    q,
    hint: 'Beide Körper hängen am selben Seil und werden gleich schnell. Welche Kraft treibt sie an, und welche Massen muss sie beschleunigen?',
    detailed: TABLE_A_DETAILED,
    cards: [C.tisch],
    forces: givenTable(s),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: fs.shown,
    free: true,
    hint: T`$a = \frac{m_2}{m_1 + m_2}\,g$; die Einheiten der Massen kürzen sich.`,
    detailed: T`$a = \frac{m_2}{m_1 + m_2}\,g = ${fq(a, 'm/s^2')}$.`,
    cards: [C.tisch],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, ROLLE_RULES['tisch-a'])) return null
  return {
    task: {
      ref,
      instruction: 'Körper über eine Rolle',
      note: `${s.scene} ${frictionText(s)} Man lässt ${s.a.acc} los. ${G_TEXT} Wie groß ist die Beschleunigung der beiden Körper?`,
      steps,
      cards: [C.tisch],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(a, 'm/s^2')}`,
      resultForces: doneTable(s),
    },
    form: 'rol:1:tisch-a',
    substance: `${sit.id}-${s.ni}`,
  }
}

function tableRopeTask(c: Ctx, ref: TaskRef, sit: TableSit): PhysCalc | null {
  const s = setupTable(c, sit, false)
  if (!s) return null
  const q0: Q = { m1: s.m1, m2: s.m2 }
  const a = TABLE_A_RIGHT.f(q0)
  const aWrongs = TABLE_A_ALTS.map((x) => ({ rule: x.rule, value: x.f(q0) }))
  const st1 = valueStep(c, {
    id: 'beschleunigung',
    title: 'Beschleunigung',
    question: 'Wie groß ist die Beschleunigung der beiden Körper?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: aWrongs,
    hint: 'Die Gewichtskraft des hängenden Körpers beschleunigt beide Massen zusammen.',
    detailed: T`${TABLE_A_DETAILED} Also $a = \frac{m_2}{m_1 + m_2}\,g = ${fq(a, 'm/s^2')}$.`,
    cards: [C.tisch],
    forces: givenTable(s),
  })
  const q: Q = { m1: s.m1, m2: s.m2, a }
  const fs = formulaStep(c, {
    id: 'seilformel',
    title: 'Seilkraft',
    question: T`Welche Gleichung liefert die Seilkraft $${F_S}$?`,
    right: { tex: T`${F_S} = m_1\,a`, f: (v) => v.m1 * v.a },
    alts: [
      { rule: 'phys-rol-seil-gewicht', tex: T`${F_S} = m_2\,g`, f: (v) => v.m2 * G },
      { rule: 'phys-rol-seil-gesamtmasse', tex: T`${F_S} = (m_1 + m_2)\,a`, f: (v) => (v.m1 + v.m2) * v.a },
      { rule: 'phys-rol-seil-vorzeichen', tex: T`${F_S} = m_2\,(g + a)`, f: (v) => v.m2 * (G + v.a) },
    ],
    q,
    hint: T`Schneide den Körper auf dem Tisch frei: Waagerecht zieht an ihm nur das Seil.`,
    detailed: T`Am Körper auf dem Tisch wirkt waagerecht nur die Seilkraft, sie beschleunigt ihn allein: $${F_S} = m_1\,a$. Dasselbe folgt aus Körper 2: $${F_S} = m_2\,(g - a)$.`,
    cards: [C.tisch],
  })
  const FS = s.m1 * a
  const u = forceKind(FS)
  const st3 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Seilkraft $${F_S}$?`,
    sym: F_S,
    si: FS,
    kind: u,
    wrongs: [...fs.shown, ...st1.kept.map((w) => ({ rule: w.rule, value: s.m1 * w.value })), ...gramSlip(sit, FS)],
    free: true,
    hint: 'Masse in Kilogramm: $1\\,\\mathrm{kg} \\cdot 1\\,\\mathrm{m/s^2} = 1\\,\\mathrm{N}$.',
    detailed: T`$${F_S} = m_1\,a = ${given(s.m1, 'kg')} \cdot ${fq(a, 'm/s^2')} = ${fq(FS, u)}$; zum Vergleich $${fgTex(2)} = m_2\,g = ${fq(s.m2 * G, forceKind(s.m2 * G))}$.`,
    cards: [C.tisch],
  })
  const steps = [st1.step, fs.step, st3.step]
  if (!usable(steps, c.focus, ROLLE_RULES['tisch-seil'])) return null
  return {
    task: {
      ref,
      instruction: 'Körper über eine Rolle',
      note: `${s.scene} ${frictionText(s)} Man lässt ${s.a.acc} los. ${G_TEXT} Wie groß ist die Seilkraft $${F_S}$, während sich die Körper bewegen?`,
      steps,
      cards: [C.tisch],
      answerLabel: F_S,
      resultLatex: T`${F_S} = ${fq(FS, u)}`,
      resultForces: doneTable(s),
    },
    form: 'rol:1:tisch-seil',
    substance: `${sit.id}-${s.ni}`,
  }
}

function twoATask(c: Ctx, ref: TaskRef, sit: TwoSit): PhysCalc | null {
  const s = setupTwo(c, sit)
  if (!s) return null
  const q: Q = { m1: s.m1, m2: s.m2 }
  const a = TWO_A_RIGHT.f(q)
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für die Beschleunigung? (Körper 2 ist der schwerere.)`,
    right: TWO_A_RIGHT,
    alts: TWO_A_ALTS,
    q,
    hint: 'Die beiden Gewichtskräfte ziehen an verschiedenen Seiten der Rolle: Was bleibt als antreibende Kraft übrig, und welche Massen werden beschleunigt?',
    detailed: TWO_A_DETAILED,
    cards: [C.zwei],
    forces: givenTwo(s),
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: fs.shown,
    free: true,
    hint: T`$a = \frac{m_2 - m_1}{m_1 + m_2}\,g$; die Einheiten der Massen kürzen sich.`,
    detailed: T`$a = \frac{m_2 - m_1}{m_1 + m_2}\,g = ${fq(a, 'm/s^2')}$.`,
    cards: [C.zwei],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, ROLLE_RULES['zwei-a'])) return null
  return {
    task: {
      ref,
      instruction: 'Zwei Körper über einer Rolle',
      note: `${s.scene} ${TWO_NOTE} ${G_TEXT} Wie groß ist die Beschleunigung der beiden Körper?`,
      steps,
      cards: [C.zwei],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(a, 'm/s^2')}`,
      resultForces: doneTwo(s),
    },
    form: 'rol:1:zwei-a',
    substance: `${sit.id}-${s.ni}`,
  }
}

// ---------------------------------------------------------------- Vertiefung

function frictionATask(c: Ctx, ref: TaskRef, sit: TableSit): PhysCalc | null {
  const s = setupTable(c, sit, true)
  if (!s) return null
  const FR = s.mu * s.m1 * G
  const ru = forceKind(FR)
  const word = sit.rolls ? 'Rollreibungskraft' : 'Reibungskraft'
  const st1 = valueStep(c, {
    id: 'reibung',
    title: word,
    question: T`Wie groß ist die ${word} $${F_R}$ auf ${s.a.acc}?`,
    sym: F_R,
    si: FR,
    kind: ru,
    wrongs: [
      { rule: 'phys-rol-reibung-masse', value: s.mu * s.m2 * G },
      { rule: 'phys-rol-reibung-gesamt', value: s.mu * (s.m1 + s.m2) * G },
      { rule: 'phys-grav-masse-gewicht', value: s.mu * s.m1 },
      ...gramSlip(sit, FR),
    ],
    hint: T`$${F_R} = \mu\,F_\mathrm{N}$; die Normalkraft trägt nur den Körper, der aufliegt.`,
    detailed: T`${cap(s.a.nom)} drückt mit der eigenen Gewichtskraft auf die Unterlage, also $F_\mathrm{N} = m_1\,g$ und $${F_R} = \mu\,m_1\,g = ${fq(FR, ru)}$. Der hängende Körper drückt auf nichts.`,
    cards: [C.tisch],
    forces: givenTable(s),
  })
  const q: Q = { m1: s.m1, m2: s.m2, FR }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Beschleunigung',
    question: 'Welche Formel gilt jetzt für die Beschleunigung?',
    right: { tex: T`a = \frac{m_2\,g - ${F_R}}{m_1 + m_2}`, f: (v) => (v.m2 * G - v.FR) / (v.m1 + v.m2) },
    alts: [
      { rule: 'phys-rol-reibung-plus', tex: T`a = \frac{m_2\,g + ${F_R}}{m_1 + m_2}`, f: (v) => (v.m2 * G + v.FR) / (v.m1 + v.m2) },
      { rule: 'phys-rol-reibung-vergessen', tex: T`a = \frac{m_2\,g}{m_1 + m_2}`, f: (v) => (v.m2 * G) / (v.m1 + v.m2) },
      { rule: 'phys-rol-nur-eine-masse', tex: T`a = \frac{m_2\,g - ${F_R}}{m_1}`, f: (v) => (v.m2 * G - v.FR) / v.m1 },
    ],
    q,
    hint: 'Die Reibung wirkt gegen die Bewegung, also gegen die Kraft, die antreibt. Beschleunigt werden wieder beide Massen.',
    detailed: T`Für Körper 1: $m_1\,a = ${F_S} - ${F_R}$, für Körper 2: $m_2\,a = m_2\,g - ${F_S}$. Addiert: $(m_1 + m_2)\,a = m_2\,g - ${F_R}$.`,
    cards: [C.tisch],
  })
  const a = (s.m2 * G - FR) / (s.m1 + s.m2)
  const st3 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: [...fs.shown, ...st1.kept.map((w) => ({ rule: w.rule, value: (s.m2 * G - w.value) / (s.m1 + s.m2) }))],
    free: true,
    hint: 'Massen in Kilogramm, Kräfte in Newton.',
    detailed: T`$a = \frac{m_2\,g - ${F_R}}{m_1 + m_2} = \frac{${given(s.m2, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} - ${fq(FR, 'N')}}{${given(s.m1 + s.m2, 'kg')}} = ${fq(a, 'm/s^2')}$.`,
    cards: [C.tisch],
  })
  const steps = [st1.step, fs.step, st3.step]
  if (!usable(steps, c.focus, ROLLE_RULES['reibung-a'])) return null
  return {
    task: {
      ref,
      instruction: 'Körper über eine Rolle mit Reibung',
      note: `${s.scene} ${frictionText(s)} Man lässt ${s.a.acc} los. ${G_TEXT} Wie groß ist die Beschleunigung der beiden Körper?`,
      steps,
      cards: [C.tisch],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(a, 'm/s^2')}`,
      resultForces: doneTable(s),
    },
    form: `rol:2:reibung-a:${sit.rolls ? 'roll' : 'gleit'}`,
    substance: `${sit.id}-${s.ni}`,
  }
}

function twoRopeTask(c: Ctx, ref: TaskRef, sit: TwoSit, via: 1 | 2): PhysCalc | null {
  const s = setupTwo(c, sit)
  if (!s) return null
  const q0: Q = { m1: s.m1, m2: s.m2 }
  const a = TWO_A_RIGHT.f(q0)
  const st1 = valueStep(c, {
    id: 'beschleunigung',
    title: 'Beschleunigung',
    question: 'Wie groß ist die Beschleunigung der beiden Körper?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: TWO_A_ALTS.map((x) => ({ rule: x.rule, value: x.f(q0) })),
    hint: 'Antreibend wirkt der Unterschied der beiden Gewichtskräfte; beschleunigt werden beide Massen.',
    detailed: T`${TWO_A_DETAILED} Also $a = \frac{m_2 - m_1}{m_1 + m_2}\,g = ${fq(a, 'm/s^2')}$.`,
    cards: [C.zwei],
    forces: givenTwo(s),
  })
  const m = via === 1 ? 'm_1' : 'm_2'
  const mass = via === 1 ? s.m1 : s.m2
  const who = via === 1 ? `Körper 1 (${lighter(s)}, steigt)` : `Körper 2 (${heavier(s)}, sinkt)`
  const right = via === 1 ? T`${F_S} - m_1\,g = m_1\,a` : T`m_2\,g - ${F_S} = m_2\,a`
  const step2 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: `Schneide ${who} frei. Welche Gleichung gilt nach dem 2. Axiom (Achse in seiner Bewegungsrichtung)?`,
    right,
    wrong:
      via === 1
        ? [
            { rule: 'phys-rol-seil-gewicht', content: T`${F_S} - m_1\,g = 0` },
            { rule: 'phys-rol-seil-vorzeichen', content: T`m_1\,g - ${F_S} = m_1\,a` },
            { rule: 'phys-rol-seil-ohne-g', content: T`${F_S} = m_1\,a` },
          ]
        : [
            { rule: 'phys-rol-seil-gewicht', content: T`m_2\,g - ${F_S} = 0` },
            { rule: 'phys-rol-seil-vorzeichen', content: T`${F_S} - m_2\,g = m_2\,a` },
            { rule: 'phys-rol-seil-ohne-g', content: T`${F_S} = m_2\,a` },
          ],
    hint: `Am Körper ziehen das Seil nach oben und die Gewichtskraft nach unten. Er wird schneller, also ist die Summe nicht $0$.`,
    detailed:
      via === 1
        ? T`Körper 1 wird nach oben schneller: Die Kraft nach oben ist größer als die nach unten, $${F_S} - m_1\,g = m_1\,a$.`
        : T`Körper 2 wird nach unten schneller: Die Kraft nach unten ist größer als die nach oben, $m_2\,g - ${F_S} = m_2\,a$.`,
    cards: [C.zwei],
  })
  const FS = via === 1 ? s.m1 * (G + a) : s.m2 * (G - a)
  const u = forceKind(FS)
  const st3 = valueStep(c, {
    id: 'einsetzen',
    title: 'Seilkraft',
    question: T`Setze ein: Wie groß ist die Seilkraft $${F_S}$?`,
    sym: F_S,
    si: FS,
    kind: u,
    wrongs: [
      { rule: 'phys-rol-seil-gewicht', value: mass * G },
      { rule: 'phys-rol-seil-vorzeichen', value: via === 1 ? s.m1 * (G - a) : s.m2 * (G + a) },
      { rule: 'phys-rol-seil-ohne-g', value: mass * a },
      ...st1.kept.map((w) => ({ rule: w.rule, value: via === 1 ? s.m1 * (G + w.value) : s.m2 * (G - w.value) })),
      ...gramSlip(sit, FS),
    ],
    free: true,
    hint: via === 1 ? T`$${F_S} = m_1\,(g + a)$, Masse in Kilogramm.` : T`$${F_S} = m_2\,(g - a)$, Masse in Kilogramm.`,
    detailed: T`$${F_S} = ${m}\,(g ${via === 1 ? '+' : '-'} a) = ${given(mass, 'kg')} \cdot (9{,}81 ${via === 1 ? '+' : '-'} ${numLatex(a)})\,\mathrm{m/s^2} = ${fq(FS, u)}$. Sie liegt zwischen den beiden Gewichtskräften.`,
    cards: [C.zwei],
  })
  const steps = [st1.step, step2, st3.step]
  if (!usable(steps, c.focus, ROLLE_RULES['zwei-seil'])) return null
  return {
    task: {
      ref,
      instruction: 'Zwei Körper über einer Rolle',
      note: `${s.scene} ${TWO_NOTE} ${G_TEXT} Wie groß ist die Seilkraft $${F_S}$, während sich die Körper bewegen?`,
      steps,
      cards: [C.zwei],
      answerLabel: F_S,
      resultLatex: T`${F_S} = ${fq(FS, u)}`,
      resultForces: doneTwo(s),
    },
    form: `rol:2:zwei-seil:${via}`,
    substance: `${sit.id}-${s.ni}`,
  }
}

function motionTask(c: Ctx, ref: TaskRef, kind: 'tisch' | 'zwei', ask: 't' | 'v'): PhysCalc | null {
  let a: number
  let aWrongs: Wrong[]
  let scene: string
  let rest: string
  let h: number
  let fig: ForceFigure
  let done: ForceFigure
  let aDetailed: string
  let sub: string
  let card: string
  let lower: string
  if (kind === 'tisch') {
    const sit = c.rng.pick(TABLES)
    const rough = sit.mu !== undefined && c.rng.chance(0.5)
    const s = setupTable(c, sit, rough)
    if (!s) return null
    a = tableA(s.m1, s.m2, s.mu)
    const FR = s.mu * s.m1 * G
    aWrongs = [
      { rule: 'phys-rol-a-g', value: G },
      { rule: 'phys-rol-nur-eine-masse', value: (s.m2 * G - FR) / s.m1 },
    ]
    scene = s.scene
    rest = `${frictionText(s)} Zu Beginn ruhen beide; ${s.b.nom} hängt $h = ${given(s.h, 'm')}$ über dem Boden.`
    h = s.h
    fig = givenTable(s)
    done = doneTable(s)
    aDetailed = rough ? T`$a = \frac{m_2\,g - \mu\,m_1\,g}{m_1 + m_2} = ${fq(a, 'm/s^2')}$.` : T`$a = \frac{m_2}{m_1 + m_2}\,g = ${fq(a, 'm/s^2')}$.`
    sub = `${sit.id}-${s.ni}`
    card = C.tisch
    lower = s.b.nom
  } else {
    const sit = c.rng.pick(TWOS)
    const s = setupTwo(c, sit)
    if (!s) return null
    a = twoA(s.m1, s.m2)
    aWrongs = [
      { rule: 'phys-rol-a-g', value: G },
      { rule: 'phys-rol-nur-eine-masse', value: ((s.m2 - s.m1) / s.m2) * G },
    ]
    scene = s.scene
    rest = `${TWO_NOTE} Zu Beginn ruhen beide; ${heavier(s)} hängt $h = ${given(s.h, 'm')}$ über dem Boden.`
    h = s.h
    fig = givenTwo(s)
    done = doneTwo(s)
    aDetailed = T`$a = \frac{m_2 - m_1}{m_1 + m_2}\,g = ${fq(a, 'm/s^2')}$.`
    sub = `${sit.id}-${s.ni}`
    card = C.zwei
    lower = heavier(s)
  }
  const st1 = valueStep(c, {
    id: 'beschleunigung',
    title: 'Beschleunigung',
    question: 'Wie groß ist die Beschleunigung der beiden Körper?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: aWrongs,
    hint: 'Erst die Beschleunigung: Die antreibende Kraft beschleunigt beide Massen. Fällt der hängende Körper frei?',
    detailed: aDetailed,
    cards: [card],
    forces: fig,
  })
  const q: Q = { a, h }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Bewegung',
    question: ask === 't' ? 'Mit welcher Formel bekommst du die Zeit bis zum Aufsetzen?' : 'Mit welcher Formel bekommst du die Geschwindigkeit beim Aufsetzen?',
    right: ask === 't' ? { tex: T`t = \sqrt{\frac{2\,h}{a}}`, f: (v) => Math.sqrt((2 * v.h) / v.a) } : { tex: T`v = \sqrt{2\,a\,h}`, f: (v) => Math.sqrt(2 * v.a * v.h) },
    alts:
      ask === 't'
        ? [
            { rule: 'phys-rol-a-g', tex: T`t = \sqrt{\frac{2\,h}{g}}`, f: (v) => Math.sqrt((2 * v.h) / G) },
            { rule: 'phys-bew-halb-vergessen', tex: T`t = \sqrt{\frac{h}{a}}`, f: (v) => Math.sqrt(v.h / v.a) },
            { rule: 'phys-bew-wurzel-vergessen', tex: T`t = \frac{2\,h}{a}`, f: (v) => (2 * v.h) / v.a },
          ]
        : [
            { rule: 'phys-rol-a-g', tex: T`v = \sqrt{2\,g\,h}`, f: (v) => Math.sqrt(2 * G * v.h) },
            { rule: 'phys-bew-halb-vergessen', tex: T`v = \sqrt{a\,h}`, f: (v) => Math.sqrt(v.a * v.h) },
            { rule: 'phys-bew-wurzel-vergessen', tex: T`v = 2\,a\,h`, f: (v) => 2 * v.a * v.h },
          ],
    q,
    hint: T`Die Körper starten aus der Ruhe und werden gleichmäßig schneller: $h = \frac{1}{2}\,a\,t^2$ und $v^2 = 2\,a\,h$.`,
    detailed: ask === 't' ? T`Aus $h = \frac{1}{2}\,a\,t^2$ folgt $t = \sqrt{\frac{2\,h}{a}}$, mit der Beschleunigung der Körper, nicht mit $g$.` : T`Aus $v^2 = 2\,a\,h$ (Start aus der Ruhe) folgt $v = \sqrt{2\,a\,h}$, mit der Beschleunigung der Körper, nicht mit $g$.`,
    cards: [card],
  })
  const value = ask === 't' ? Math.sqrt((2 * h) / a) : Math.sqrt(2 * a * h)
  const carried = st1.kept.map((w) => ({ rule: w.rule, value: ask === 't' ? Math.sqrt((2 * h) / w.value) : Math.sqrt(2 * w.value * h) }))
  const st3 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: ask === 't' ? 'Setze ein: Nach welcher Zeit setzt der hängende Körper auf?' : 'Setze ein: Wie schnell ist der hängende Körper beim Aufsetzen?',
    sym: ask,
    si: value,
    kind: ask === 't' ? 's' : 'm/s',
    wrongs: [...fs.shown, ...carried],
    free: true,
    hint: 'Setze die Beschleunigung aus dem ersten Schritt ein.',
    detailed: ask === 't' ? T`$t = \sqrt{\frac{2 \cdot ${given(h, 'm')}}{${fq(a, 'm/s^2')}}} = ${fq(value, 's')}$.` : T`$v = \sqrt{2 \cdot ${fq(a, 'm/s^2')} \cdot ${given(h, 'm')}} = ${fq(value, 'm/s')}$.`,
    cards: [card],
  })
  const steps = [st1.step, fs.step, st3.step]
  if (!usable(steps, c.focus, ROLLE_RULES.bewegung)) return null
  const question = ask === 't' ? `Nach welcher Zeit setzt ${lower} auf dem Boden auf?` : `Wie schnell ist ${lower} beim Aufsetzen auf dem Boden?`
  return {
    task: {
      ref,
      instruction: kind === 'tisch' ? 'Körper über eine Rolle: Bewegung' : 'Zwei Körper über einer Rolle: Bewegung',
      note: `${scene} ${rest} ${G_TEXT} ${question}`,
      steps,
      cards: [card],
      answerLabel: ask,
      resultLatex: T`${ask} = ${fq(value, ask === 't' ? 's' : 'm/s')}`,
      resultForces: done,
    },
    form: `rol:2:bewegung:${kind}:${ask}`,
    substance: sub,
  }
}

// ---------------------------------------------------------------- Klausurniveau

type Grenz = { readonly question: string; readonly right: string; readonly wrong: readonly string[]; readonly detailed: string }

function grenzStep(c: Ctx, g: Grenz, card: string): GuidedStep {
  return textStep(c, {
    id: 'grenzfall',
    title: 'Grenzfall prüfen',
    question: g.question,
    right: g.right,
    wrong: g.wrong.map((w) => ({ rule: 'phys-kb-grenzfall', content: w })),
    hint: 'Sieh nach, wo die Größe in der allgemeinen Lösung steht: im Zähler, im Nenner oder als Summand.',
    detailed: g.detailed,
    cards: [card],
    formula: false,
  })
}

// Ansatz je Körper auf dem Tisch (Achse jeweils in Bewegungsrichtung); mu = 0: glatt
function tableAnsatz(c: Ctx, rough: boolean, fig: ForceFigure): GuidedStep {
  const fr = rough ? T` - \mu\,m_1\,g` : ''
  const right = aligned(T`m_1\,a = ${F_S}${fr}`, T`m_2\,a = m_2\,g - ${F_S}`)
  const wrong = [
    { rule: 'phys-rol-seil-gewicht', content: aligned(T`m_1\,a = ${F_S}${fr}`, T`0 = m_2\,g - ${F_S}`) },
    { rule: 'phys-rol-seil-vorzeichen', content: aligned(T`m_1\,a = ${F_S}${fr}`, T`m_2\,a = ${F_S} - m_2\,g`) },
    rough
      ? { rule: 'phys-rol-reibung-plus', content: aligned(T`m_1\,a = ${F_S} + \mu\,m_1\,g`, T`m_2\,a = m_2\,g - ${F_S}`) }
      : { rule: 'phys-rol-seil-gesamtmasse', content: aligned(T`(m_1 + m_2)\,a = ${F_S}`, T`m_2\,a = m_2\,g - ${F_S}`) },
  ]
  return textStep(c, {
    id: 'ansatz',
    title: 'Ansatz je Körper',
    question: 'Schneide beide Körper frei und stelle für jeden das 2. Axiom auf, die Achse jeweils in seiner Bewegungsrichtung. Welches Paar stimmt?',
    right,
    wrong,
    hint: rough ? 'Am Körper auf dem Tisch zieht das Seil zur Rolle, die Reibung bremst. Am hängenden Körper zieht das Seil nach oben, die Gewichtskraft nach unten; er wird schneller.' : 'Am Körper auf dem Tisch zieht waagerecht nur das Seil. Am hängenden Körper zieht das Seil nach oben, die Gewichtskraft nach unten; er wird schneller.',
    detailed: T`Beide Körper hängen am selben Seil: gleiche Seilkraft $${F_S}$, gleiche Beschleunigung $a$. Körper 1: $m_1\,a = ${F_S}${fr}$. Körper 2 wird nach unten schneller, also $m_2\,a = m_2\,g - ${F_S}$.`,
    cards: [C.tisch],
    forces: fig,
  })
}

function tableExamTask(c: Ctx, ref: TaskRef, sit: TableSit): PhysCalc | null {
  const s = setupTable(c, sit, true)
  if (!s) return null
  const st1 = tableAnsatz(c, true, givenTable(s))
  const q: Q = { m1: s.m1, m2: s.m2, mu: s.mu }
  const gc = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse erst allgemein, ohne Zahlen: Wie groß ist die Seilkraft $${F_S}$?`,
    right: { tex: T`${F_S} = \frac{m_1\,m_2\,(1 + \mu)}{m_1 + m_2}\,g`, f: (v) => tableFS(v.m1, v.m2, v.mu) },
    alts: [
      { rule: 'phys-rol-reibung-plus', tex: T`${F_S} = \frac{m_1\,m_2\,(1 - \mu)}{m_1 + m_2}\,g`, f: (v) => (v.m1 * v.m2 * (1 - v.mu) * G) / (v.m1 + v.m2) },
      { rule: 'phys-rol-seil-gewicht', tex: T`${F_S} = m_2\,g`, f: (v) => v.m2 * G },
      { rule: 'phys-rol-reibung-vergessen', tex: T`${F_S} = \frac{m_1\,m_2}{m_1 + m_2}\,g`, f: (v) => (v.m1 * v.m2 * G) / (v.m1 + v.m2) },
    ],
    q,
    hint: T`Addiere beide Gleichungen: $${F_S}$ fällt weg, es bleibt $a$. Setze $a$ dann in die Gleichung für Körper 2 ein.`,
    detailed: T`Addiert: $(m_1 + m_2)\,a = m_2\,g - \mu\,m_1\,g$. Aus Körper 2: $${F_S} = m_2\,(g - a) = m_2\,g\,\frac{m_1 + m_2 - m_2 + \mu\,m_1}{m_1 + m_2} = \frac{m_1\,m_2\,(1 + \mu)}{m_1 + m_2}\,g$.`,
    cards: [C.tisch],
  })
  const st3 = grenzStep(
    c,
    {
      question: T`Prüfe die allgemeine Lösung an einem Grenzfall: Was folgt aus ihr, wenn $m_1$ immer kleiner wird?`,
      right: T`$${F_S}$ geht gegen $0$: Der hängende Körper fällt dann fast frei, das Seil hält kaum noch etwas.`,
      wrong: [T`$${F_S}$ nähert sich $m_2\,g$: Das Seil trägt dann den hängenden Körper allein.`, T`$${F_S}$ wird sehr groß, weil der leichte Körper auf dem Tisch stark beschleunigt wird.`],
      detailed: T`$m_1$ steht im Zähler und im Nenner. Wird $m_1$ klein, bleibt im Nenner fast nur $m_2$, und $${F_S} \approx m_1\,(1 + \mu)\,g$ geht gegen $0$. Ohne Körper auf dem Tisch hängt am Seil nichts, was zurückhält: Körper 2 fällt frei.`,
    },
    C.tisch,
  )
  const FS = tableFS(s.m1, s.m2, s.mu)
  const u = forceKind(FS)
  const st4 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Seilkraft $${F_S}$?`,
    sym: F_S,
    si: FS,
    kind: u,
    wrongs: [...gc.shown, ...gramSlip(sit, FS)],
    free: true,
    hint: 'Massen in Kilogramm; die Reibungszahl hat keine Einheit.',
    detailed: T`$${F_S} = \frac{${given(s.m1, 'kg')} \cdot ${given(s.m2, 'kg')} \cdot ${plainLatex(1 + s.mu)}}{${given(s.m1 + s.m2, 'kg')}} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(FS, u)}$.`,
    cards: [C.tisch],
  })
  const steps = [st1, gc.step, st3, st4.step]
  if (!usable(steps, c.focus, ROLLE_RULES['tisch-ansatz'])) return null
  return {
    task: {
      ref,
      instruction: 'Körper über eine Rolle: allgemein lösen',
      note: `${s.scene} ${frictionText(s)} Man lässt ${s.a.acc} los. ${G_TEXT} Löse erst allgemein: Wie groß ist die Seilkraft $${F_S}$?`,
      steps,
      cards: [C.tisch],
      answerLabel: F_S,
      resultLatex: T`${F_S} = ${fq(FS, u)}`,
      resultForces: doneTable(s),
    },
    form: 'rol:3:tisch-ansatz',
    substance: `${sit.id}-${s.ni}`,
  }
}

function twoExamTask(c: Ctx, ref: TaskRef, sit: TwoSit, limit: 'gleich' | 'gross'): PhysCalc | null {
  const s = setupTwo(c, sit)
  if (!s) return null
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz je Körper',
    question: 'Schneide beide Körper frei und stelle für jeden das 2. Axiom auf, die Achse jeweils in seiner Bewegungsrichtung (Körper 1 steigt, Körper 2 sinkt). Welches Paar stimmt?',
    right: aligned(T`m_1\,a = ${F_S} - m_1\,g`, T`m_2\,a = m_2\,g - ${F_S}`),
    wrong: [
      { rule: 'phys-rol-seil-gewicht', content: aligned(T`m_1\,a = ${F_S} - m_1\,g`, T`0 = m_2\,g - ${F_S}`) },
      { rule: 'phys-rol-seil-vorzeichen', content: aligned(T`m_1\,a = m_1\,g - ${F_S}`, T`m_2\,a = m_2\,g - ${F_S}`) },
      { rule: 'phys-rol-seil-ohne-g', content: aligned(T`m_1\,a = ${F_S}`, T`m_2\,a = m_2\,g - ${F_S}`) },
    ],
    hint: 'An jedem Körper ziehen das Seil nach oben und die Gewichtskraft nach unten; beide werden schneller, jeder in seine Richtung.',
    detailed: T`Gleiche Seilkraft, gleiche Beschleunigung. Körper 1 wird nach oben schneller: $m_1\,a = ${F_S} - m_1\,g$. Körper 2 nach unten: $m_2\,a = m_2\,g - ${F_S}$.`,
    cards: [C.zwei],
    forces: givenTwo(s),
  })
  const q: Q = { m1: s.m1, m2: s.m2 }
  const gc = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse erst allgemein, ohne Zahlen: Wie groß ist die Seilkraft $${F_S}$?`,
    right: { tex: T`${F_S} = \frac{2\,m_1\,m_2}{m_1 + m_2}\,g`, f: (v) => twoFS(v.m1, v.m2) },
    alts: [
      { rule: 'phys-rol-seil-gewicht', tex: T`${F_S} = m_2\,g`, f: (v) => v.m2 * G },
      // aus dem Ansatz ohne Gewichtskraft am steigenden Körper (m_1 a = F_S)
      { rule: 'phys-rol-seil-ohne-g', tex: T`${F_S} = \frac{m_1\,m_2}{m_1 + m_2}\,g`, f: (v) => (v.m1 * v.m2 * G) / (v.m1 + v.m2) },
      { rule: 'phys-rol-a-g', tex: T`${F_S} = 2\,m_1\,g`, f: (v) => 2 * v.m1 * G },
    ],
    q,
    hint: T`Addiere beide Gleichungen, dann fällt $${F_S}$ weg; setze $a$ in eine der beiden ein.`,
    detailed: T`Addiert: $a = \frac{m_2 - m_1}{m_1 + m_2}\,g$. Aus Körper 1: $${F_S} = m_1\,(g + a) = m_1\,g\,\frac{m_1 + m_2 + m_2 - m_1}{m_1 + m_2} = \frac{2\,m_1\,m_2}{m_1 + m_2}\,g$.`,
    cards: [C.zwei],
  })
  const st3 = grenzStep(
    c,
    limit === 'gleich'
      ? {
          question: T`Prüfe die allgemeine Lösung an einem Grenzfall: Was folgt aus ihr für zwei gleich schwere Körper ($m_1 = m_2 = m$)?`,
          right: T`$${F_S} = m\,g$: Beide hängen im Gleichgewicht, das Seil trägt jeden Körper genau.`,
          wrong: [T`$${F_S} = 2\,m\,g$, weil das Seil beide Körper zugleich trägt.`, T`$${F_S} = 0$, weil sich die beiden Gewichtskräfte gegenseitig aufheben.`],
          detailed: T`Mit $m_1 = m_2 = m$ wird $${F_S} = \frac{2\,m^2}{2\,m}\,g = m\,g$ und $a = 0$. Jedes Seilende hält seinen Körper; die Rolle trägt beide zusammen, das Seil aber hat überall nur die Kraft $m\,g$.`,
        }
      : {
          question: T`Prüfe die allgemeine Lösung an einem Grenzfall: Was folgt aus ihr, wenn $m_2$ sehr viel größer ist als $m_1$?`,
          right: T`$${F_S}$ nähert sich $2\,m_1\,g$: Körper 1 wird dann fast mit $g$ nach oben beschleunigt.`,
          wrong: [T`$${F_S}$ nähert sich $m_2\,g$: Das Seil muss den schweren Körper tragen.`, T`$${F_S}$ wird beliebig groß, weil $m_2$ im Zähler steht.`],
          detailed: T`Für $m_2 \gg m_1$ ist $m_1 + m_2 \approx m_2$, also $${F_S} \approx 2\,m_1\,g$. Körper 2 fällt dann fast frei ($a \to g$), und Körper 1 braucht $${F_S} = m_1\,(g + a) \approx 2\,m_1\,g$.`,
        },
    C.zwei,
  )
  const FS = twoFS(s.m1, s.m2)
  const u = forceKind(FS)
  const st4 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Seilkraft $${F_S}$?`,
    sym: F_S,
    si: FS,
    kind: u,
    wrongs: [...gc.shown, ...gramSlip(sit, FS)],
    free: true,
    hint: 'Massen in Kilogramm.',
    detailed: T`$${F_S} = \frac{2 \cdot ${given(s.m1, 'kg')} \cdot ${given(s.m2, 'kg')}}{${given(s.m1 + s.m2, 'kg')}} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(FS, u)}$.`,
    cards: [C.zwei],
  })
  const steps = [st1, gc.step, st3, st4.step]
  if (!usable(steps, c.focus, ROLLE_RULES['zwei-ansatz'])) return null
  return {
    task: {
      ref,
      instruction: 'Zwei Körper über einer Rolle: allgemein lösen',
      note: `${s.scene} ${TWO_NOTE} ${G_TEXT} Löse erst allgemein: Wie groß ist die Seilkraft $${F_S}$?`,
      steps,
      cards: [C.zwei],
      answerLabel: F_S,
      resultLatex: T`${F_S} = ${fq(FS, u)}`,
      resultForces: doneTwo(s),
    },
    form: `rol:3:zwei-ansatz:${limit}`,
    substance: `${sit.id}-${s.ni}`,
  }
}

const A_TARGETS = [0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3]

function massTask(c: Ctx, ref: TaskRef, sit: TableSit): PhysCalc | null {
  const rough = sit.mu !== undefined && c.rng.chance(0.6)
  const s = setupTable(c, sit, rough)
  if (!s) return null
  const a = c.rng.pick(A_TARGETS)
  const m2 = (s.m1 * (a + s.mu * G)) / (G - a)
  // die nötige Masse soll zur Situation passen (etwa wie die angebotenen Massen)
  const f = sit.unit === 'g' ? 0.001 : 1
  if (m2 < 0.4 * Math.min(...sit.m2) * f || m2 > 1.6 * Math.max(...sit.m2) * f) return null
  const scene = s.scene.replace(/ \(\$m_2 = [^$]*\$\)/, '')
  if (scene === s.scene) return null
  // m_2 ist gesucht: Körper 2 ohne Gewichtskraft und in neutraler Größe (sonst verriete das Bild das Verhältnis der Massen)
  const fig = tableFigure({ m1: s.m1, m2: s.m1, FS: 0, FR: 0, unknownM2: true, stage: 'given', body: `${s.a.nom} und ${s.b.nom}` })
  const st1 = tableAnsatz(c, rough, fig)
  const q: Q = { m1: s.m1, mu: s.mu, a }
  const mu = rough ? T` + \mu\,g` : ''
  const muBad = rough ? T` - \mu\,g` : ''
  const gc = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: 'Löse erst allgemein, ohne Zahlen: Welche Masse $m_2$ muss hängen?',
    right: { tex: rough ? T`m_2 = \frac{m_1\,(a${mu})}{g - a}` : T`m_2 = \frac{m_1\,a}{g - a}`, f: (v) => (v.m1 * (v.a + v.mu * G)) / (G - v.a) },
    alts: [
      { rule: 'phys-rol-seil-gewicht', tex: rough ? T`m_2 = \frac{m_1\,(a${mu})}{g}` : T`m_2 = \frac{m_1\,a}{g}`, f: (v) => (v.m1 * (v.a + v.mu * G)) / G },
      { rule: 'phys-rol-seil-vorzeichen', tex: rough ? T`m_2 = \frac{m_1\,(a${mu})}{g + a}` : T`m_2 = \frac{m_1\,a}{g + a}`, f: (v) => (v.m1 * (v.a + v.mu * G)) / (G + v.a) },
      ...(rough ? [{ rule: 'phys-rol-reibung-plus', tex: T`m_2 = \frac{m_1\,(a${muBad})}{g - a}`, f: (v: Q) => (v.m1 * (v.a - v.mu * G)) / (G - v.a) }] : []),
    ],
    q,
    hint: T`Addiere beide Gleichungen, damit $${F_S}$ wegfällt, und stelle nach $m_2$ um: Alles mit $m_2$ auf eine Seite.`,
    detailed: rough
      ? T`Addiert: $(m_1 + m_2)\,a = m_2\,g - \mu\,m_1\,g$, also $m_2\,(g - a) = m_1\,(a + \mu\,g)$ und $m_2 = \frac{m_1\,(a + \mu\,g)}{g - a}$.`
      : T`Addiert: $(m_1 + m_2)\,a = m_2\,g$, also $m_2\,(g - a) = m_1\,a$ und $m_2 = \frac{m_1\,a}{g - a}$.`,
    cards: [C.tisch],
  })
  const st3 = grenzStep(
    c,
    {
      question: T`Prüfe die allgemeine Lösung an einem Grenzfall: Was folgt aus ihr, wenn die gewünschte Beschleunigung $a$ sich $g$ nähert?`,
      right: T`$m_2$ wird beliebig groß: Schneller als im freien Fall kann der hängende Körper ${'die beiden'} nie beschleunigen.`,
      wrong: [T`$m_2$ nähert sich $m_1$, weil dann beide Körper gleich schwer sein müssen.`, T`$m_2$ geht gegen $0$, weil die Erde den Körper dann allein beschleunigt.`],
      detailed: T`Im Nenner steht $g - a$. Geht $a$ gegen $g$, geht der Nenner gegen $0$ und $m_2$ gegen unendlich. Selbst ein riesiger hängender Körper beschleunigt das System nur fast mit $g$, nie schneller.`,
    },
    C.tisch,
  )
  const unit: Kind = sit.unit
  const st4 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Welche Masse $m_2$ muss hängen?',
    sym: 'm_2',
    si: m2,
    kind: unit,
    wrongs: gc.shown,
    free: true,
    hint: 'Die Einheit von $g$ und $a$ kürzt sich; $m_2$ bekommt die Einheit von $m_1$.',
    detailed: rough
      ? T`$m_2 = \frac{${given(s.m1, 'kg')} \cdot (${given(a, 'm/s^2')} + ${plainLatex(s.mu)} \cdot 9{,}81\,\mathrm{m/s^2})}{9{,}81\,\mathrm{m/s^2} - ${given(a, 'm/s^2')}} = ${fq(m2, unit)}$.`
      : T`$m_2 = \frac{${given(s.m1, 'kg')} \cdot ${given(a, 'm/s^2')}}{9{,}81\,\mathrm{m/s^2} - ${given(a, 'm/s^2')}} = ${fq(m2, unit)}$.`,
    cards: [C.tisch],
  })
  const steps = [st1, gc.step, st3, st4.step]
  if (!usable(steps, c.focus, ROLLE_RULES.masse)) return null
  const done = tableFigure({ m1: s.m1, m2, FS: tableFS(s.m1, m2, s.mu), FR: s.mu * s.m1 * G, stage: 'done', body: `${s.a.nom} und ${s.b.nom}`, play: tablePlay(s, a) })
  return {
    task: {
      ref,
      instruction: 'Körper über eine Rolle: Masse gesucht',
      note: `${scene} ${frictionText(s)} ${G_TEXT} Löse erst allgemein: Welche Masse $m_2$ muss ${s.b.nom} haben, damit sich die beiden Körper aus der Ruhe mit $a = ${given(a, 'm/s^2')}$ in Bewegung setzen?`,
      steps,
      cards: [C.tisch],
      answerLabel: 'm_2',
      resultLatex: T`m_2 = ${fq(m2, unit)}`,
      resultForces: done,
    },
    form: `rol:3:masse:${rough ? 'reibung' : 'glatt'}`,
    substance: `${sit.id}-${s.ni}`,
  }
}

// Läuft der Körper los? Haftreibung mit mu_H prüfen; dann die Reibungskraft (Gleiten: mu_G m_1 g, Haften: so groß wie m_2 g)
function startTask(c: Ctx, ref: TaskRef, sit: TableSit, moves: boolean): PhysCalc | null {
  if (!sit.muH || !sit.mu || sit.rolls) return null
  const ni = c.rng.int(0, sit.names.length - 1)
  const [a, b] = sit.names[ni]
  const f = sit.unit === 'g' ? 0.001 : 1
  const m1u = c.rng.pick(sit.m1)
  const m2u = c.rng.pick(sit.m2)
  const m1 = m1u * f
  const m2 = m2u * f
  const muH = c.rng.pick(sit.muH)
  const muG = Number((muH * c.rng.pick([0.6, 0.7, 0.75, 0.8])).toFixed(2))
  const ratio = m2 / (muH * m1)
  // deutlich darüber bzw. darunter, sonst ist die Entscheidung Zufall der Rundung; beim Haften zieht m_2 g mehr als die Gleitreibung
  // (sonst gäbe es keine falsche Antwort mit μ_G, die „Ja“ sagt)
  if (moves ? ratio < 1.12 : ratio > 0.88 || m2 < 1.05 * muG * m1) return null
  if (moves && (m2 - muG * m1) * G < 0.25 * (m1 + m2)) return null
  const scene = sit.scene(a, b, T`$m_1 = ${given(m1u, sit.unit)}$`, T`$m_2 = ${given(m2u, sit.unit)}$`)
  const rope = ropeOf(sit)
  const fric = T`Zwischen ${a.dat} und ${sit.surface.dat} ist die Haftreibungszahl $\mu_\mathrm{H} = ${plainLatex(muH)}$, die Gleitreibungszahl $\mu_\mathrm{G} = ${plainLatex(muG)}$; die Massen von ${rope} und Rolle kannst du vernachlässigen.`
  const FHmax = muH * m1 * G
  const hu = forceKind(FHmax)
  const fig = tableFigure({ m1, m2, FS: m2 * G, FR: 0, stage: 'given', body: `${a.nom} und ${b.nom}` })
  const st1 = valueStep(c, {
    id: 'grenze',
    title: 'Größte Haftreibung',
    question: T`Wie groß ist die größte Haftreibungskraft $${F_HMAX}$, die ${a.acc} festhalten kann?`,
    sym: F_HMAX,
    si: FHmax,
    kind: hu,
    wrongs: [
      { rule: 'phys-rol-reibung-masse', value: muH * m2 * G },
      { rule: 'phys-rol-gleit-statt-haft', value: muG * m1 * G },
      { rule: 'phys-grav-masse-gewicht', value: muH * m1 },
      ...gramSlip(sit, FHmax),
    ],
    hint: T`$${F_HMAX} = \mu_\mathrm{H}\,F_\mathrm{N}$ mit der Normalkraft auf den Körper, der aufliegt.`,
    detailed: T`$${F_HMAX} = \mu_\mathrm{H}\,m_1\,g = ${plainLatex(muH)} \cdot ${given(m1, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(FHmax, hu)}$.`,
    cards: [C.haften],
    forces: fig,
  })
  const pull = T`m_2\,g = ${fq(m2 * G, forceKind(m2 * G))}`
  const heavierHanging = m2 > m1
  const st2 = textStep(c, {
    id: 'entscheidung',
    title: 'Rutscht es los?',
    question: `Setzt sich ${a.nom} in Bewegung, wenn man loslässt?`,
    right: moves ? T`Ja: $${pull}$ ist größer als $${F_HMAX}$, die Haftreibung reicht nicht.` : T`Nein: $${pull}$ ist kleiner als $${F_HMAX}$, die Haftreibung hält dagegen.`,
    // falsche Antworten mit beiden Schlüssen, immer zwei „Ja“ und zwei „Nein“: So lässt sich die Entscheidung nicht erraten
    wrong: moves
      ? [
          { rule: 'phys-rol-anlaufen-immer', content: `Ja: Ein hängender Körper zieht ${a.acc} immer mit, wie groß die Haftreibung auch ist.` },
          { rule: 'phys-rol-reibung-gesamt', content: T`Nein: Die Haftreibung wirkt an beiden Körpern und hält zusammen stärker als $m_2\,g$.` },
          heavierHanging || c.focus === 'phys-rol-haft-unbegrenzt'
            ? { rule: 'phys-rol-haft-unbegrenzt', content: 'Nein: Die Haftreibung wird so groß wie nötig und hält den Körper immer fest.' }
            : { rule: 'phys-rol-anlaufen-massen', content: `Nein, weil der hängende Körper leichter ist als ${a.nom}.` },
        ]
      : [
          { rule: 'phys-rol-anlaufen-immer', content: 'Ja: Ein hängender Körper zieht immer, sobald man loslässt.' },
          { rule: 'phys-rol-gleit-statt-haft', content: T`Ja: $m_2\,g$ ist größer als $\mu_\mathrm{G}\,m_1\,g$, also rutscht ${a.nom} los.` },
          (c.focus === 'phys-rol-haft-unbegrenzt' || c.rng.chance(0.5)) && c.focus !== 'phys-rol-anlaufen-massen'
            ? { rule: 'phys-rol-haft-unbegrenzt', content: 'Nein: Die Haftreibung hält jeden Körper fest, wie stark man auch zieht.' }
            : { rule: 'phys-rol-anlaufen-massen', content: `Nein, weil der hängende Körper leichter ist als ${a.nom}.` },
        ],
    hint: T`Vergleiche die Kraft, die zieht ($m_2\,g$), mit der größten Haftreibungskraft. Massen allein entscheiden nichts.`,
    detailed: moves
      ? T`Solange ${a.nom} ruht, zieht das Seil mit $${pull}$. Das ist mehr als $${F_HMAX} = ${fq(FHmax, hu)}$: Die Haftreibung kann so viel nicht aufbringen, ${a.nom} rutscht los.`
      : T`Solange ${a.nom} ruht, zieht das Seil mit $${pull}$. Die Haftreibung kann bis zu $${F_HMAX} = ${fq(FHmax, hu)}$ aufbringen, also hält sie ${a.acc} fest.`,
    cards: [C.haften],
    formula: false,
  })
  const FR = moves ? muG * m1 * G : m2 * G
  const ru = forceKind(FR)
  const sym = moves ? F_R : FH_TEX
  const st3 = valueStep(c, {
    id: 'reibung',
    title: moves ? 'Gleitreibung' : 'Haftreibung',
    question: moves ? T`Wie groß ist die Reibungskraft $${F_R}$ auf ${a.acc} beim Rutschen?` : T`Wie groß ist die Haftreibungskraft $${FH_TEX}$, die ${a.acc} festhält?`,
    sym,
    si: FR,
    kind: ru,
    wrongs: moves
      ? [
          { rule: 'phys-rol-haft-gleit', value: FHmax },
          { rule: 'phys-rol-reibung-masse', value: muG * m2 * G },
          { rule: 'phys-rol-haft-gleich-last', value: m2 * G },
          ...gramSlip(sit, FR),
        ]
      : [
          { rule: 'phys-rol-haft-maximal', value: FHmax },
          { rule: 'phys-rol-gleit-statt-haft', value: muG * m1 * G },
          { rule: 'phys-rol-reibung-masse', value: muH * m2 * G },
          ...gramSlip(sit, FR),
        ],
    free: true,
    hint: moves ? T`Beim Rutschen gilt die Gleitreibung: $${F_R} = \mu_\mathrm{G}\,F_\mathrm{N}$.` : T`Die Haftreibung ist nur so groß, wie sie sein muss: Sie hält der ziehenden Kraft genau das Gleichgewicht.`,
    detailed: moves
      ? T`${cap(a.nom)} rutscht, also wirkt Gleitreibung: $${F_R} = \mu_\mathrm{G}\,m_1\,g = ${plainLatex(muG)} \cdot ${given(m1, 'kg')} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(FR, ru)}$.`
      : T`Alles ruht, also ist die Summe der Kräfte $0$: Das Seil zieht mit $m_2\,g$, die Haftreibung hält genau dagegen, $${FH_TEX} = m_2\,g = ${fq(FR, ru)}$. Der Höchstwert $${F_HMAX} = ${fq(FHmax, hu)}$ wird nicht erreicht.`,
    cards: [C.haften],
  })
  const steps = [st1.step, st2, st3.step]
  if (!usable(steps, c.focus, ROLLE_RULES.anlaufen)) return null
  const body = `${a.nom} und ${b.nom}`
  const aMove = ((m2 - muG * m1) * G) / (m1 + m2)
  const h = c.rng.pick(sit.drops)
  const result = moves
    ? tableFigure({
        m1,
        m2,
        FS: (m1 * m2 * (1 + muG) * G) / (m1 + m2),
        FR,
        stage: 'done',
        body,
        play: tablePlay({ sit, ni, a, b, m1, m2, mu: muG, scene, h }, aMove),
      })
    : tableFigure({ m1, m2, FS: m2 * G, FR, sticking: true, stage: 'done', body })
  return {
    task: {
      ref,
      instruction: 'Körper über eine Rolle: Haften oder Gleiten',
      note: `${scene} ${fric} Zunächst hält man ${a.acc} fest. ${G_TEXT} Setzt sich ${a.nom} in Bewegung, wenn man loslässt? Wie groß ist dann die Reibungskraft auf ${a.acc}?`,
      steps,
      cards: [C.haften],
      answerLabel: moves ? F_R : FH_TEX,
      resultLatex: T`${sym} = ${fq(FR, ru)}`,
      resultForces: result,
      ...(moves ? {} : { resultNote: T`${cap(a.nom)} bleibt liegen: Die Haftreibung hält dem Seil genau das Gleichgewicht, das Seil trägt den hängenden Körper ($${F_S} = m_2\,g$).` }),
    },
    form: `rol:3:anlaufen:${moves ? 'los' : 'haftet'}`,
    substance: `${sit.id}-${ni}`,
  }
}

function rolleTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = ROLLE_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => ROLLE_RULES[v].includes(focus)) : all
  const variant = (sub && all.includes(sub as RolleVariant) ? sub : rng.pick(fitting.length > 0 ? fitting : all)) as RolleVariant
  const rough = TABLES.filter((t) => t.mu !== undefined && !t.rolls)
  switch (variant) {
    case 'tisch-a':
      return attempt(() => tableATask(c, ref, rng.pick(TABLES)))
    case 'tisch-seil':
      return attempt(() => tableRopeTask(c, ref, rng.pick(TABLES)))
    case 'zwei-a':
      return attempt(() => twoATask(c, ref, rng.pick(TWOS)))
    case 'reibung-a':
      return attempt(() => frictionATask(c, ref, rng.pick(TABLES.filter((t) => t.mu !== undefined))))
    case 'zwei-seil':
      return attempt(() => twoRopeTask(c, ref, rng.pick(TWOS), rng.pick([1, 2] as const)))
    case 'bewegung':
      return attempt(() => motionTask(c, ref, rng.chance(0.6) ? 'tisch' : 'zwei', rng.pick(['t', 'v'] as const)))
    case 'tisch-ansatz':
      return attempt(() => tableExamTask(c, ref, rng.pick(rough)))
    case 'zwei-ansatz':
      return attempt(() => twoExamTask(c, ref, rng.pick(TWOS), rng.pick(['gleich', 'gross'] as const)))
    case 'masse':
      return attempt(() => massTask(c, ref, rng.pick(TABLES.filter((t) => !t.rolls && t.id !== 'gletscher'))))
    case 'anlaufen': {
      // der Fall einmal vorher, sonst gewönne der leichtere (Rutschen) bei den Wiederholungen; Fehler nur eines Falls wählen ihn
      const moves = focus && ['phys-rol-haft-gleit', 'phys-rol-haft-gleich-last', 'phys-rol-reibung-gesamt'].includes(focus) ? true : focus === 'phys-rol-haft-maximal' ? false : rng.chance(0.5)
      return attempt(() => startTask(c, ref, rng.pick(rough.filter((t) => t.muH !== undefined)), moves))
    }
  }
}

// ================================================================ Rechenart „seilkette“

type ChainSit = {
  readonly id: string
  // Name der Körper in der Mehrzahl und Einzahl (für die Sätze)
  readonly plural: string
  readonly unit: 'g' | 'kg' | 't'
  readonly masses: readonly number[]
  readonly counts: readonly (2 | 3)[]
  // Gleit- bzw. Rollreibungszahlen (fehlt: nur glatt)
  readonly mu?: readonly number[]
  readonly rolls?: boolean
  // Beschleunigungen, um eine passende Zugkraft zu wählen
  readonly aims: readonly number[]
  // Weg in m beim Abspielen
  readonly run: number
  // verbunden mit Fäden statt Seilen
  readonly thread?: boolean
  // Satz statt „Reibung … vernachlässigen“ (ohne Reibungszahl)
  readonly smooth?: string
  // Varianten der Körper im Satz (Mehrzahl)
  readonly names: readonly string[]
  // Satz: {n} Anzahl, {M} Massen, {F} Zugkraft, {x} Name der Körper
  readonly scene: (n: string, masses: string, F: string, x: string) => string
}

const CHAINS: readonly ChainSit[] = [
  {
    id: 'schlitten',
    plural: 'Schlitten',
    unit: 'kg',
    masses: [8, 10, 12, 15, 20],
    counts: [2, 3],
    mu: [0.05, 0.08, 0.1],
    aims: [0.3, 0.5, 0.8, 1],
    run: 3,
    names: ['beladene Schlitten', 'Holzschlitten mit Gepäck', 'Lastschlitten'],
    scene: (n, M, F, x) => `Ein Kind zieht ${n} ${x}, die mit kurzen Seilen hintereinander gebunden sind, mit der Kraft ${F} waagerecht über ebenen Schnee. Die Massen der Schlitten sind von vorn nach hinten ${M}.`,
  },
  {
    id: 'baumstaemme',
    plural: 'Baumstämme',
    unit: 'kg',
    masses: [150, 200, 250, 300],
    counts: [2, 3],
    mu: [0.3, 0.35, 0.4],
    aims: [0.2, 0.3, 0.4, 0.5],
    run: 2,
    names: ['Baumstämme', 'Fichtenstämme', 'Buchenstämme'],
    scene: (n, M, F, x) => `Ein Rückepferd zieht ${n} ${x}, die mit Stahlseilen hintereinander hängen, mit der Kraft ${F} über einen ebenen Waldweg. Die Massen der Stämme sind von vorn nach hinten ${M}.`,
  },
  {
    id: 'labor',
    plural: 'Experimentierwagen',
    unit: 'g',
    masses: [100, 150, 200, 250, 300, 400],
    counts: [2, 3],
    mu: [0.005, 0.01, 0.02],
    rolls: true,
    aims: [0.4, 0.6, 0.8, 1, 1.2],
    run: 0.5,
    thread: true,
    names: ['Experimentierwagen', 'Messwagen'],
    scene: (n, M, F, x) => `Auf einer waagerechten Fahrbahn stehen ${n} ${x}, mit Fäden verbunden. Man zieht den vordersten mit einem Kraftmesser waagerecht mit ${F}. Die Massen der Wagen sind von vorn nach hinten ${M}.`,
  },
  {
    id: 'kisten',
    plural: 'Kisten',
    unit: 'kg',
    masses: [20, 25, 30, 40, 50],
    counts: [2, 3],
    mu: [0.02, 0.03, 0.04],
    rolls: true,
    aims: [0.4, 0.6, 0.8, 1],
    run: 2,
    names: ['Kisten auf Rollbrettern', 'Pakete auf Rollwagen'],
    scene: (n, M, F, x) => `Ein Lagerarbeiter zieht ${n} ${x}, die mit Seilen verbunden sind, mit der Kraft ${F} über den Hallenboden. Die Massen sind von vorn nach hinten ${M}.`,
  },
  {
    id: 'schneemobil',
    plural: 'Rodelschlitten',
    unit: 'kg',
    masses: [25, 30, 35, 40, 45],
    counts: [2, 3],
    mu: [0.05, 0.08, 0.1],
    aims: [0.5, 0.8, 1, 1.5],
    run: 5,
    names: ['Rodelschlitten', 'Holzrodel'],
    scene: (n, M, F, x) => `Ein Schneemobil zieht ${n} ${x} mit je einem Kind an Seilen über eine ebene Schneefläche; am vordersten Schlitten zieht es mit ${F}. Die Massen der Schlitten mit Kind sind von vorn nach hinten ${M}.`,
  },
  {
    id: 'kaehne',
    plural: 'Lastkähne',
    unit: 't',
    masses: [150, 200, 250, 300, 400],
    counts: [2, 3],
    aims: [0.05, 0.08, 0.1, 0.12],
    run: 10,
    smooth: 'Den Widerstand des Wassers (beim Anfahren noch klein) und die Massen der Seile kannst du vernachlässigen.',
    names: ['Lastkähne', 'Frachtkähne'],
    scene: (n, M, F, x) => `Ein Schlepper fährt aus dem Stand an und zieht ${n} ${x}, die mit Schleppseilen hintereinander hängen; am vordersten Kahn zieht er mit ${F}. Die Massen der Kähne sind von vorn nach hinten ${M}.`,
  },
]

const COUNT_WORD: Readonly<Record<2 | 3, string>> = { 2: 'zwei', 3: 'drei' }
// Verbindung zwischen den Körpern: Seil oder (im Labor) Faden
type Link = { readonly one: string; readonly many: string; readonly every: string; readonly which: string; readonly it: string; readonly the: string; readonly The: string }
const linkOf = (sit: { readonly thread?: boolean }): Link =>
  sit.thread ? { one: 'Faden', many: 'Fäden', every: 'Jeder', which: 'Welcher', it: 'Er', the: 'der', The: 'Der' } : { one: 'Seil', many: 'Seile', every: 'Jedes', which: 'Welches', it: 'Es', the: 'das', The: 'Das' }
const UNIT_KG: Readonly<Record<'g' | 'kg' | 't', number>> = { g: 0.001, kg: 1, t: 1000 }

type ChainSetup = {
  readonly sit: ChainSit
  // Nummer der Variante des Namens
  readonly vi: number
  readonly n: 2 | 3
  readonly masses: readonly number[]
  readonly mu: number
  readonly F: number
  readonly Fkind: Kind
  readonly a: number
  readonly massText: string
}

const massList = (sit: ChainSit, us: readonly number[]) => {
  const parts = us.map((x, i) => T`$m_${i + 1} = ${given(x, sit.unit)}$`)
  return parts.length === 2 ? `${parts[0]} und ${parts[1]}` : `${parts[0]}, ${parts[1]} und ${parts[2]}`
}

function setupChain(c: Ctx, sit: ChainSit, rough: boolean, n?: 2 | 3): ChainSetup | null {
  if (rough && !sit.mu) return null
  const count = n ?? c.rng.pick(sit.counts)
  const us = Array.from({ length: count }, () => c.rng.pick(sit.masses))
  const masses = us.map((x) => x * UNIT_KG[sit.unit])
  const total = masses.reduce((s, m) => s + m, 0)
  const mu = rough ? c.rng.pick(sit.mu!) : 0
  const aim = c.rng.pick(sit.aims)
  const Fraw = two(total * (aim + mu * G))
  const Fkind = forceKind(Fraw)
  const F = Fkind === 'kN' ? two(Fraw / 1000) * 1000 : Fraw
  const a = F / total - mu * G
  if (!(a > 0.1)) return null
  return { sit, vi: c.rng.int(0, sit.names.length - 1), n: count, masses, mu, F, Fkind, a, massText: massList(sit, us) }
}

const chainFText = (s: ChainSetup) => T`$F = ${given(s.F / FACTOR[s.Fkind], s.Fkind)}$`
function chainFriction(s: ChainSetup): string {
  const many = linkOf(s.sit).many
  if (s.mu === 0) return s.sit.smooth ?? `Reibung und die Massen der ${many} kannst du vernachlässigen.`
  return s.sit.rolls
    ? T`Für alle gilt dieselbe Rollreibungszahl $\mu = ${plainLatex(s.mu)}$; die Massen der ${many} kannst du vernachlässigen.`
    : T`Für alle gilt dieselbe Gleitreibungszahl $\mu = ${plainLatex(s.mu)}$; die Massen der ${many} kannst du vernachlässigen.`
}
const chainScene = (s: ChainSetup) => s.sit.scene(COUNT_WORD[s.n], s.massText, chainFText(s), s.sit.names[s.vi])
// Zugkraft gesucht: „mit einer Kraft $F$“
const openScene = (s: ChainSetup) => s.sit.scene(COUNT_WORD[s.n], s.massText, 'einer Kraft $F$', s.sit.names[s.vi]).replace('mit der Kraft einer Kraft', 'mit einer Kraft')

const sumTex = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `m_${from + i}`).join(' + ')
const sumOf = (ms: readonly number[], from: number, to: number) => ms.slice(from - 1, to).reduce((s, m) => s + m, 0)
const paren = (from: number, to: number) => (to > from ? `(${sumTex(from, to)})` : sumTex(from, to))
// Massen hinter dem Seil k (zwischen Körper k und k + 1) bzw. davor
const behind = (s: ChainSetup, k: number) => sumOf(s.masses, k + 1, s.n)
const before = (s: ChainSetup, k: number) => sumOf(s.masses, 1, k)
const totalOf = (s: ChainSetup) => sumOf(s.masses, 1, s.n)

// Seilkräfte von vorn nach hinten (auch für das Bild in den Schritten: gleiche Abstände wie beim Ergebnis)
const chainRopes = (s: ChainSetup) => Array.from({ length: s.n - 1 }, (_, i) => behind(s, i + 1) * (s.a + s.mu * G))

function chainDone(s: ChainSetup): ForceFigure {
  const ropes = chainRopes(s)
  const t = Math.sqrt((2 * s.sit.run) / s.a)
  return chainFigure({
    masses: s.masses,
    F: s.F,
    ropes,
    frictions: s.masses.map((m) => s.mu * m * G),
    stage: 'done',
    body: `die ${s.sit.plural}`,
    play: {
      a: s.a,
      duration: t,
      words: `Abspielen: Die ${s.sit.plural} fahren gemeinsam an und legen in ${numText(t)} s ${numText(s.sit.run)} m zurück.`,
      caption: T`Alle Körper haben dieselbe Beschleunigung $a = ${numLatex(s.a)}\,\mathrm{m/s^2}$. ${linkOf(s.sit).every} ${linkOf(s.sit).one} zieht nur die Körper hinter sich: Die Kraft darin ist vorn am größten und nimmt nach hinten ab.`,
    },
  })
}
const chainGiven = (s: ChainSetup) => chainFigure({ masses: s.masses, F: s.F, ropes: chainRopes(s), frictions: s.masses.map((m) => s.mu * m * G), stage: 'given', body: `die ${s.sit.plural}` })

// Einheitenfehler der Kette: Massen in g oder t nicht umgerechnet, Kraft in kN nicht umgerechnet (für Größen ∝ F/m)
function chainSlips(s: ChainSetup, value: number, kind: 'a' | 'force'): Wrong[] {
  const out: Wrong[] = []
  if (kind === 'a') {
    if (s.sit.unit === 'g') out.push({ rule: 'phys-kb-masse-nicht-kg', value: value / 1000 })
    if (s.sit.unit === 't') out.push({ rule: 'phys-kb-masse-nicht-kg', value: value * 1000 })
    if (s.Fkind === 'kN') out.push({ rule: 'phys-vorsatz-nicht-umgerechnet', value: value / 1000 })
  } else if (s.sit.unit === 'g') out.push({ rule: 'phys-kb-masse-nicht-kg', value: value * 1000 })
  else if (s.sit.unit === 't') out.push({ rule: 'phys-kb-masse-nicht-kg', value: value / 1000 })
  return out
}

type KetteVariant = 'kette-a' | 'kette-seil' | 'kette-reibung' | 'kette-anteil' | 'zugkraft' | 'kette-amax'
const KETTE_VARIANTS: Readonly<Record<1 | 2 | 3, readonly KetteVariant[]>> = {
  1: ['kette-a', 'kette-seil'],
  2: ['kette-reibung', 'kette-anteil'],
  3: ['zugkraft', 'kette-amax'],
}
const KETTE_RULES: Readonly<Record<KetteVariant, readonly string[]>> = {
  'kette-a': ['phys-rol-nur-eine-masse', 'phys-kb-kehrwert', 'phys-kb-masse-nicht-kg', 'phys-vorsatz-nicht-umgerechnet'],
  'kette-seil': ['phys-kb-kehrwert', 'phys-kb-masse-nicht-kg', 'phys-vorsatz-nicht-umgerechnet', 'phys-rol-nur-eine-masse', 'phys-rol-teilmasse-davor', 'phys-rol-nur-naechster', 'phys-rol-teilmasse-dazu', 'phys-rol-ganze-kraft'],
  'kette-reibung': ['phys-kb-masse-nicht-kg', 'phys-rol-teilmasse-dazu', 'phys-rol-nur-naechster', 'phys-rol-ganze-kraft', 'phys-rol-reibung-plus', 'phys-rol-reibung-masse', 'phys-rol-nur-eine-masse', 'phys-rol-reibung-vergessen', 'phys-rol-teilmasse-davor'],
  'kette-anteil': ['phys-rol-teilmasse-davor', 'phys-rol-ganze-kraft', 'phys-rol-nur-naechster', 'phys-rol-anteil-umgedreht'],
  zugkraft: ['phys-rol-kette-hinten', 'phys-rol-ganze-kraft', 'phys-rol-reibung-plus', 'phys-rol-teilmasse-davor', 'phys-rol-anteil-umgedreht', 'phys-kb-grenzfall'],
  'kette-amax': ['phys-rol-reibung-plus', 'phys-rol-teilmasse-davor', 'phys-rol-ganze-kraft', 'phys-rol-reibung-vergessen', 'phys-kb-grenzfall'],
}
export const KETTE_LEVEL_RULES = levelRules(KETTE_VARIANTS, KETTE_RULES)

const ropeName = (sit: ChainSit, k: number) => `${linkOf(sit).one} ${k}`
const ropeWhere = (sit: ChainSit, k: number) => `${ropeName(sit, k)} zwischen Körper ${k} und Körper ${k + 1}`

function chainATask(c: Ctx, ref: TaskRef, sit: ChainSit): PhysCalc | null {
  const s = setupChain(c, sit, false)
  if (!s) return null
  const M = sumTex(1, s.n)
  const q: Q = { F: s.F, m: totalOf(s), m1: s.masses[0], mn: s.masses[s.n - 1] }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: 'Welche Formel gilt für die Beschleunigung der Kette?',
    right: { tex: T`a = \frac{F}{${M}}`, f: (v) => v.F / v.m },
    alts: [
      { rule: 'phys-rol-nur-eine-masse', tex: T`a = \frac{F}{m_1}`, f: (v) => v.F / v.m1 },
      { rule: 'phys-rol-nur-eine-masse', tex: T`a = \frac{F}{m_${s.n}}`, f: (v) => v.F / v.mn },
      { rule: 'phys-kb-kehrwert', tex: T`a = \frac{${M}}{F}`, f: (v) => v.m / v.F },
    ],
    q,
    hint: 'Alle Körper werden gleich schnell, die Kraft $F$ beschleunigt sie zusammen. Die Seilkräfte wirken innen und heben sich paarweise auf.',
    detailed: T`Betrachte die ganze Kette als einen Körper: Waagerecht wirkt von außen nur $F$, die Seilkräfte sind innere Kräfte (je zwei gleich groß, entgegengesetzt). Also $(${M})\,a = F$.`,
    cards: [C.kette],
    forces: chainGiven(s),
  })
  const st2 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: s.a,
    kind: 'm/s^2',
    wrongs: [...fs.shown, ...chainSlips(s, s.a, 'a')],
    free: true,
    hint: 'Kraft in Newton, Massen in Kilogramm.',
    detailed: T`$a = \frac{F}{${M}} = \frac{${fq(s.F, 'N')}}{${given(totalOf(s), 'kg')}} = ${fq(s.a, 'm/s^2')}$.`,
    cards: [C.kette],
  })
  const steps = [fs.step, st2.step]
  if (!usable(steps, c.focus, KETTE_RULES['kette-a'])) return null
  return {
    task: {
      ref,
      instruction: 'Kette von Körpern',
      note: `${chainScene(s)} ${chainFriction(s)} Wie groß ist die Beschleunigung der Kette?`,
      steps,
      cards: [C.kette],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(s.a, 'm/s^2')}`,
      resultForces: chainDone(s),
    },
    form: `rol-kette:1:kette-a:${s.n}`,
    substance: `${sit.id}-${s.vi}`,
  }
}

// Seilkraft im Seil k: Formel mit der Masse dahinter; falsch die davor, nur der nächste, mit dem Körper davor, die ganze Kraft
function ropeFormulaAlts(s: ChainSetup, k: number, rough: boolean): { right: Fx; alts: AltFx[] } {
  const acc = rough ? T`(a + \mu\,g)` : 'a'
  const eff = (v: Q) => v.a + (rough ? v.mu * G : 0)
  const Fk = fsTex(k)
  const alts: AltFx[] = [
    { rule: 'phys-rol-teilmasse-davor', tex: T`${Fk} = ${paren(1, k)}\,${acc}`, f: (v) => before(s, k) * eff(v) },
    { rule: 'phys-rol-ganze-kraft', tex: T`${Fk} = F`, f: () => s.F },
  ]
  if (k + 1 < s.n) alts.push({ rule: 'phys-rol-nur-naechster', tex: T`${Fk} = m_${k + 1}\,${acc}`, f: (v) => s.masses[k] * eff(v) })
  if (k > 1) alts.push({ rule: 'phys-rol-teilmasse-dazu', tex: T`${Fk} = ${paren(k, s.n)}\,${acc}`, f: (v) => sumOf(s.masses, k, s.n) * eff(v) })
  if (rough) alts.push({ rule: 'phys-rol-reibung-vergessen', tex: T`${Fk} = ${paren(k + 1, s.n)}\,a`, f: (v) => behind(s, k) * v.a })
  return { right: { tex: T`${Fk} = ${paren(k + 1, s.n)}\,${acc}`, f: (v) => behind(s, k) * eff(v) }, alts }
}

function chainRopeTask(c: Ctx, ref: TaskRef, sit: ChainSit): PhysCalc | null {
  const s = setupChain(c, sit, false)
  if (!s) return null
  const k = c.rng.int(1, s.n - 1)
  const M = sumTex(1, s.n)
  const st1 = valueStep(c, {
    id: 'beschleunigung',
    title: 'Beschleunigung',
    question: 'Wie groß ist die Beschleunigung der Kette?',
    sym: 'a',
    si: s.a,
    kind: 'm/s^2',
    wrongs: [{ rule: 'phys-rol-nur-eine-masse', value: s.F / s.masses[0] }, { rule: 'phys-rol-nur-eine-masse', value: s.F / s.masses[s.n - 1] }, { rule: 'phys-kb-kehrwert', value: totalOf(s) / s.F }, ...chainSlips(s, s.a, 'a')],
    hint: 'Die Zugkraft beschleunigt alle Körper zusammen.',
    detailed: T`$a = \frac{F}{${M}} = ${fq(s.a, 'm/s^2')}$.`,
    cards: [C.kette],
    forces: chainGiven(s),
  })
  const Fk = fsTex(k)
  const fa = ropeFormulaAlts(s, k, false)
  const fs = formulaStep(c, {
    id: 'seilformel',
    title: 'Masse hinter dem Seil',
    question: T`Welche Gleichung liefert die Kraft $${Fk}$ im ${ropeWhere(sit, k)}?`,
    right: fa.right,
    alts: fa.alts,
    q: { a: s.a },
    hint: 'Schneide das Seil durch und betrachte alles, was dahinter hängt: Nur diese Körper muss das Seil beschleunigen.',
    detailed: T`Das ${ropeName(sit, k)} zieht alle Körper hinter sich, und an ihnen zieht sonst nichts waagerecht. Also $${fa.right.tex}$.`,
    cards: [C.kette],
  })
  const FS = fa.right.f({ a: s.a })
  const u = forceKind(FS)
  const st3 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${Fk}$?`,
    sym: Fk,
    si: FS,
    kind: u,
    wrongs: [...fs.shown, ...st1.kept.map((w) => ({ rule: w.rule, value: behind(s, k) * w.value })), ...chainSlips(s, FS, 'force')],
    free: true,
    hint: 'Masse in Kilogramm, Beschleunigung aus dem ersten Schritt.',
    detailed: T`$${Fk} = ${given(behind(s, k), 'kg')} \cdot ${fq(s.a, 'm/s^2')} = ${fq(FS, u)}$.`,
    cards: [C.kette],
  })
  const steps = [st1.step, fs.step, st3.step]
  if (!usable(steps, c.focus, KETTE_RULES['kette-seil'])) return null
  return {
    task: {
      ref,
      instruction: 'Kette von Körpern: Seilkraft',
      note: `${chainScene(s)} ${chainFriction(s)} Die Körper sind von vorn nach hinten nummeriert. Wie groß ist die Kraft $${Fk}$ im ${ropeWhere(sit, k)}?`,
      steps,
      cards: [C.kette],
      answerLabel: Fk,
      resultLatex: T`${Fk} = ${fq(FS, u)}`,
      resultForces: chainDone(s),
    },
    form: `rol-kette:1:kette-seil:${s.n}-${k}`,
    substance: `${sit.id}-${s.vi}`,
  }
}

function chainFrictionTask(c: Ctx, ref: TaskRef, sit: ChainSit): PhysCalc | null {
  const s = setupChain(c, sit, true)
  if (!s) return null
  const k = c.rng.int(1, s.n - 1)
  const M = sumTex(1, s.n)
  const total = totalOf(s)
  const q0: Q = { F: s.F, m: total, mu: s.mu, m1: s.masses[0] }
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Beschleunigung',
    question: 'Welche Formel gilt für die Beschleunigung der Kette?',
    right: { tex: T`a = \frac{F - \mu\,(${M})\,g}{${M}}`, f: (v) => (v.F - v.mu * v.m * G) / v.m },
    alts: [
      { rule: 'phys-rol-reibung-plus', tex: T`a = \frac{F + \mu\,(${M})\,g}{${M}}`, f: (v) => (v.F + v.mu * v.m * G) / v.m },
      { rule: 'phys-rol-reibung-masse', tex: T`a = \frac{F - \mu\,m_1\,g}{${M}}`, f: (v) => (v.F - v.mu * v.m1 * G) / v.m },
      { rule: 'phys-rol-nur-eine-masse', tex: T`a = \frac{F - \mu\,(${M})\,g}{m_1}`, f: (v) => (v.F - v.mu * v.m * G) / v.m1 },
    ],
    q: q0,
    hint: 'Jeder Körper wird gebremst, mit $\\mu$ mal seiner Gewichtskraft. Beschleunigt wird die ganze Kette.',
    detailed: T`Von außen wirken waagerecht $F$ und die Reibung an jedem Körper, zusammen $\mu\,(${M})\,g$. Also $(${M})\,a = F - \mu\,(${M})\,g$.`,
    cards: [C.kette],
    forces: chainGiven(s),
  })
  const st2 = valueStep(c, {
    id: 'beschleunigung',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die Beschleunigung?',
    sym: 'a',
    si: s.a,
    kind: 'm/s^2',
    wrongs: [...fs.shown, ...chainSlips(s, s.F / total, 'a').map((w) => ({ ...w, value: w.value - s.mu * G }))],
    hint: 'Kraft in Newton, Massen in Kilogramm.',
    detailed: T`$a = \frac{${fq(s.F, 'N')}}{${given(total, 'kg')}} - ${plainLatex(s.mu)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(s.a, 'm/s^2')}$.`,
    cards: [C.kette],
  })
  const Fk = fsTex(k)
  const fa = ropeFormulaAlts(s, k, true)
  const q1: Q = { a: s.a, mu: s.mu }
  const st3 = formulaStep(c, {
    id: 'seilformel',
    title: 'Seilkraft',
    question: T`Welche Gleichung liefert die Kraft $${Fk}$ im ${ropeWhere(sit, k)}?`,
    right: fa.right,
    alts: fa.alts,
    q: q1,
    hint: 'Schneide das Seil durch: Es muss die Körper dahinter beschleunigen **und** ihre Reibung überwinden.',
    detailed: T`Für die Körper hinter dem ${ropeName(sit, k)}: $${Fk} - \mu\,${paren(k + 1, s.n)}\,g = ${paren(k + 1, s.n)}\,a$, also $${fa.right.tex}$.`,
    cards: [C.kette],
  })
  const FS = fa.right.f(q1)
  const u = forceKind(FS)
  const st4 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${Fk}$?`,
    sym: Fk,
    si: FS,
    kind: u,
    wrongs: [...st3.shown, ...st2.kept.map((w) => ({ rule: w.rule, value: behind(s, k) * (w.value + s.mu * G) })), ...chainSlips(s, FS, 'force')],
    free: true,
    hint: 'Masse hinter dem Seil in Kilogramm.',
    detailed: T`$${Fk} = ${given(behind(s, k), 'kg')} \cdot (${fq(s.a, 'm/s^2')} + ${plainLatex(s.mu)} \cdot 9{,}81\,\mathrm{m/s^2}) = ${fq(FS, u)}$. Das ist derselbe Anteil von $F$ wie die Masse dahinter an der ganzen Masse.`,
    cards: [C.kette],
  })
  const steps = [fs.step, st2.step, st3.step, st4.step]
  if (!usable(steps, c.focus, KETTE_RULES['kette-reibung'])) return null
  return {
    task: {
      ref,
      instruction: 'Kette von Körpern mit Reibung',
      note: `${chainScene(s)} ${chainFriction(s)} ${G_TEXT} Die Körper sind von vorn nach hinten nummeriert. Wie groß ist die Kraft $${Fk}$ im ${ropeWhere(sit, k)}?`,
      steps,
      cards: [C.kette],
      answerLabel: Fk,
      resultLatex: T`${Fk} = ${fq(FS, u)}`,
      resultForces: chainDone(s),
    },
    form: `rol-kette:2:kette-reibung:${s.n}-${k}`,
    substance: `${sit.id}-${s.vi}`,
  }
}

function chainShareTask(c: Ctx, ref: TaskRef, sit: ChainSit): PhysCalc | null {
  const rough = sit.mu !== undefined && c.rng.chance(0.5)
  const s = setupChain(c, sit, rough, 3)
  if (!s) return null
  const k = c.rng.int(1, 2)
  const M = sumTex(1, 3)
  const Fk = fsTex(k)
  const total = totalOf(s)
  const behindTex = sumTex(k + 1, 3)
  const alts: AltFx[] = [
    { rule: 'phys-rol-teilmasse-davor', tex: T`${Fk} = \frac{${sumTex(1, k)}}{${M}}\,F`, f: () => (before(s, k) / total) * s.F },
    { rule: 'phys-rol-ganze-kraft', tex: T`${Fk} = F`, f: () => s.F },
    { rule: 'phys-rol-anteil-umgedreht', tex: T`${Fk} = \frac{${M}}{${behindTex}}\,F`, f: () => (total / behind(s, k)) * s.F },
  ]
  if (k === 1) alts.push({ rule: 'phys-rol-nur-naechster', tex: T`${Fk} = \frac{m_2}{${M}}\,F`, f: () => (s.masses[1] / total) * s.F })
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Anteil der Zugkraft',
    question: T`Welche Formel liefert $${Fk}$ im ${ropeWhere(sit, k)} direkt aus $F$?`,
    right: { tex: T`${Fk} = \frac{${behindTex}}{${M}}\,F`, f: () => (behind(s, k) / total) * s.F },
    alts,
    q: {},
    hint: rough ? 'Alle Körper haben dieselbe Beschleunigung und dieselbe Reibungszahl: Jedes Seil trägt den Anteil der Masse, die hinter ihm hängt.' : 'Alle Körper haben dieselbe Beschleunigung: Jedes Seil trägt den Anteil der Masse, die hinter ihm hängt.',
    detailed: rough
      ? T`Mit $a = \frac{F}{${M}} - \mu\,g$ wird $${Fk} = (${behindTex})\,(a + \mu\,g) = \frac{${behindTex}}{${M}}\,F$: Die Reibungszahl fällt heraus.`
      : T`Mit $a = \frac{F}{${M}}$ wird $${Fk} = (${behindTex})\,a = \frac{${behindTex}}{${M}}\,F$.`,
    cards: [C.kette],
    forces: chainGiven(s),
  })
  const FS = (behind(s, k) / total) * s.F
  const u = forceKind(FS)
  const st2 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $${Fk}$?`,
    sym: Fk,
    si: FS,
    kind: u,
    wrongs: fs.shown,
    free: true,
    hint: 'Die Einheiten der Massen kürzen sich; die Kraft behält ihre Einheit.',
    detailed: T`$${Fk} = \frac{${given(behind(s, k) / UNIT_KG[sit.unit], sit.unit)}}{${given(total / UNIT_KG[sit.unit], sit.unit)}} \cdot ${fq(s.F, s.Fkind)} = ${fq(FS, u)}$.`,
    cards: [C.kette],
  })
  const steps = [fs.step, st2.step]
  if (!usable(steps, c.focus, KETTE_RULES['kette-anteil'])) return null
  return {
    task: {
      ref,
      instruction: 'Kette von Körpern: Anteil der Zugkraft',
      note: `${chainScene(s)} ${chainFriction(s)} Die Körper sind von vorn nach hinten nummeriert. Wie groß ist die Kraft $${Fk}$ im ${ropeWhere(sit, k)}?`,
      steps,
      cards: [C.kette],
      answerLabel: Fk,
      resultLatex: T`${Fk} = ${fq(FS, u)}`,
      resultForces: chainDone(s),
    },
    form: `rol-kette:2:kette-anteil:${k}:${rough ? 'reibung' : 'glatt'}`,
    substance: `${sit.id}-${s.vi}`,
  }
}

// Ansatz für die Körper hinter Seil 1 (mit Reibung)
function behindAnsatz(c: Ctx, s: ChainSetup, fig: ForceFigure): GuidedStep {
  const mh = paren(2, s.n)
  const F1 = fsTex(1)
  const one = linkOf(s.sit).one
  return textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: `Schneide ${one} 1 durch und stelle das 2. Axiom für alle Körper dahinter auf (Achse in Fahrtrichtung). Welche Gleichung stimmt?`,
    right: T`${F1} - \mu\,${mh}\,g = ${mh}\,a`,
    wrong: [
      { rule: 'phys-rol-reibung-plus', content: T`${F1} + \mu\,${mh}\,g = ${mh}\,a` },
      { rule: 'phys-rol-teilmasse-davor', content: T`${F1} - \mu\,m_1\,g = m_1\,a` },
      { rule: 'phys-rol-ganze-kraft', content: T`F - \mu\,${mh}\,g = ${mh}\,a` },
    ],
    hint: `Hinter dem Schnitt zieht nur ${one} 1 nach vorn; die Reibung aller Körper dahinter bremst.`,
    detailed: T`Auf die Körper hinter ${one} 1 wirken waagerecht nur die Seilkraft $${F1}$ (nach vorn) und ihre Reibung $\mu\,${mh}\,g$ (nach hinten): $${F1} - \mu\,${mh}\,g = ${mh}\,a$.`,
    cards: [C.kette],
    forces: fig,
  })
}

const MAX_TEX = T`F_\mathrm{S,max}`

function pullTask(c: Ctx, ref: TaskRef, sit: ChainSit): PhysCalc | null {
  const s0 = setupChain(c, sit, true)
  if (!s0) return null
  const total = totalOf(s0)
  const mh = behind(s0, 1)
  // Höchstkraft des Seils: etwas über der Seilkraft bei einer passenden Beschleunigung, zwei Ziffern
  const Fmax = two(mh * (c.rng.pick(sit.aims) * 1.5 + s0.mu * G))
  const mk = forceKind(Fmax)
  const FmaxShown = mk === 'kN' ? two(Fmax / 1000) * 1000 : Fmax
  const F = (total / mh) * FmaxShown
  const s: ChainSetup = { ...s0, F, Fkind: forceKind(F), a: F / total - s0.mu * G }
  if (!(s.a > 0.1)) return null
  const M = sumTex(1, s.n)
  const mhTex = sumTex(2, s.n)
  const L = linkOf(sit)
  const st1 = textStep(c, {
    id: 'seil',
    title: 'Welches Seil?',
    question: `${L.which} ${L.one} reißt zuerst, wenn die Zugkraft immer größer wird?`,
    right: `${L.one} 1, direkt hinter dem vordersten Körper: ${L.it} muss alle Körper dahinter ziehen.`,
    wrong: [
      { rule: 'phys-rol-kette-hinten', content: `${L.one} 2, ${L.the} hintere: Bei ihm kommen alle Kräfte an.` },
      { rule: 'phys-rol-ganze-kraft', content: `Beide zugleich: In jedem ${L.one} wirkt dieselbe Kraft.` },
    ],
    hint: `${L.every} ${L.one} zieht nur die Körper hinter sich. Hinter welchem hängt die meiste Masse?`,
    detailed: T`Die Kraft in der Verbindung ist die Masse dahinter mal $(a + \mu\,g)$. Hinter ${L.one} 1 hängen Körper 2 und 3, hinter ${L.one} 2 nur Körper 3: ${L.one} 1 trägt mehr.`,
    cards: [C.kette],
    formula: false,
    forces: chainGiven(s),
  })
  // Rückfragen statt der allgemeinen Erklärungen dieser Fehler: Die nennten die Antwort des Schritts
  const asked: Readonly<Record<string, { detailed: string; short: string }>> = {
    'phys-rol-kette-hinten': { detailed: `Wie viele Körper muss ${L.one} 2 ziehen, und wie viele ${L.one} 1?`, short: 'Wie viele Körper zieht jedes?' },
    'phys-rol-ganze-kraft': { detailed: `Muss jedes ${L.one} gleich viele Körper beschleunigen?`, short: 'Ziehen alle gleich viele Körper?' },
  }
  const seilStep: GuidedStep = { ...st1, choices: st1.choices.map((ch) => (ch.errorRuleId && asked[ch.errorRuleId] ? { ...ch, whyWrong: asked[ch.errorRuleId] } : ch)) }
  const st2 = behindAnsatz(c, s, chainGiven(s))
  const q: Q = {}
  const gc = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein: Wie groß darf $F$ höchstens sein, wenn ${L.one} 1 nur $${MAX_TEX}$ aushält?`,
    right: { tex: T`F = \frac{${M}}{${mhTex}}\,${MAX_TEX}`, f: () => (total / mh) * FmaxShown },
    alts: [
      { rule: 'phys-rol-teilmasse-davor', tex: T`F = \frac{${M}}{m_1}\,${MAX_TEX}`, f: () => (total / s.masses[0]) * FmaxShown },
      { rule: 'phys-rol-anteil-umgedreht', tex: T`F = \frac{${mhTex}}{${M}}\,${MAX_TEX}`, f: () => (mh / total) * FmaxShown },
      { rule: 'phys-rol-ganze-kraft', tex: T`F = ${MAX_TEX}`, f: () => FmaxShown },
      { rule: 'phys-rol-reibung-plus', tex: T`F = \frac{${M}}{${mhTex}}\,${MAX_TEX} + 2\,\mu\,m_1\,g`, f: () => (total / mh) * FmaxShown + 2 * s.mu * s.masses[0] * G },
    ],
    q,
    hint: T`Aus dem Ansatz: $a + \mu\,g = \frac{${MAX_TEX}}{${mhTex}}$. Für die ganze Kette gilt $F = (${M})\,(a + \mu\,g)$.`,
    detailed: T`Für die ganze Kette: $F - \mu\,(${M})\,g = (${M})\,a$, also $F = (${M})\,(a + \mu\,g)$. Aus dem Ansatz: $a + \mu\,g = \frac{${MAX_TEX}}{${mhTex}}$. Zusammen $F = \frac{${M}}{${mhTex}}\,${MAX_TEX}$.`,
    cards: [C.kette],
  })
  const st4 = grenzStep(
    c,
    {
      question: T`Prüfe die allgemeine Lösung: Was folgt aus ihr, wenn die Reibungszahl $\mu$ größer wird?`,
      right: T`Nichts: $\mu$ kommt in ihr nicht vor. Die Reibung verteilt sich wie die Massen auf die Körper.`,
      wrong: [T`$F$ darf größer werden, weil die Reibung einen Teil der Zugkraft aufnimmt.`, T`$F$ muss kleiner werden, weil das Seil zusätzlich die Reibung tragen muss.`],
      detailed: T`In $F = \frac{${M}}{${mhTex}}\,${MAX_TEX}$ steht kein $\mu$. Mehr Reibung bremst jeden Körper im selben Verhältnis zu seiner Masse; ${L.one} 1 trägt immer denselben Anteil der Zugkraft. Schneller wird die Kette dabei allerdings nicht.`,
    },
    C.kette,
  )
  const u = forceKind(F)
  const st5 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß darf die Zugkraft $F$ höchstens sein?',
    sym: 'F',
    si: F,
    kind: u,
    wrongs: gc.shown,
    free: true,
    hint: 'Die Einheiten der Massen kürzen sich.',
    detailed: T`$F = \frac{${given(total / UNIT_KG[sit.unit], sit.unit)}}{${given(mh / UNIT_KG[sit.unit], sit.unit)}} \cdot ${fq(FmaxShown, mk)} = ${fq(F, u)}$.`,
    cards: [C.kette],
  })
  // bei zwei Körpern gibt es nur ein Seil: ohne die Frage, welches zuerst reißt
  const steps = s.n === 3 ? [seilStep, st2, gc.step, st4, st5.step] : [st2, gc.step, st4, st5.step]
  if (!usable(steps, c.focus, KETTE_RULES.zugkraft)) return null
  const scene = openScene(s)
  return {
    task: {
      ref,
      instruction: 'Kette von Körpern: größte Zugkraft',
      note: `${scene} ${chainFriction(s)} ${s.n === 3 ? `${L.every} ${L.one}` : `${L.The} ${L.one}`} hält höchstens $${MAX_TEX} = ${given(FmaxShown / FACTOR[mk], mk)}$. ${G_TEXT} Wie groß darf die Zugkraft $F$ höchstens sein?`,
      steps,
      cards: [C.kette],
      answerLabel: 'F',
      resultLatex: T`F = ${fq(F, u)}`,
      resultForces: chainDone(s),
    },
    form: `rol-kette:3:zugkraft:${s.n}`,
    substance: `${sit.id}-${s.vi}`,
  }
}

function maxAccelTask(c: Ctx, ref: TaskRef, sit: ChainSit): PhysCalc | null {
  const s0 = setupChain(c, sit, true)
  if (!s0) return null
  const mh = behind(s0, 1)
  const Fmax = two(mh * (c.rng.pick(sit.aims) * 1.4 + s0.mu * G))
  const mk = forceKind(Fmax)
  const FmaxShown = mk === 'kN' ? two(Fmax / 1000) * 1000 : Fmax
  const a = FmaxShown / mh - s0.mu * G
  if (!(a > 0.1)) return null
  const total = totalOf(s0)
  const s: ChainSetup = { ...s0, a, F: total * (a + s0.mu * G), Fkind: forceKind(total * (a + s0.mu * G)) }
  const mhTex = sumTex(2, s.n)
  const mhPar = paren(2, s.n)
  const one = linkOf(sit).one
  const st1 = behindAnsatz(c, s, chainGiven(s))
  const q: Q = { Fmax: FmaxShown, mh, mu: s.mu, m1: s.masses[0], m: total }
  const gc = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein: Wie groß darf die Beschleunigung höchstens sein, wenn ${one} 1 nur $${MAX_TEX}$ aushält?`,
    right: { tex: T`a = \frac{${MAX_TEX}}{${mhTex}} - \mu\,g`, f: (v) => v.Fmax / v.mh - v.mu * G },
    alts: [
      { rule: 'phys-rol-reibung-plus', tex: T`a = \frac{${MAX_TEX}}{${mhTex}} + \mu\,g`, f: (v) => v.Fmax / v.mh + v.mu * G },
      { rule: 'phys-rol-teilmasse-davor', tex: T`a = \frac{${MAX_TEX}}{m_1} - \mu\,g`, f: (v) => v.Fmax / v.m1 - v.mu * G },
      { rule: 'phys-rol-ganze-kraft', tex: T`a = \frac{${MAX_TEX}}{${paren(1, s.n)}} - \mu\,g`, f: (v) => v.Fmax / v.m - v.mu * G },
      { rule: 'phys-rol-reibung-vergessen', tex: T`a = \frac{${MAX_TEX}}{${mhTex}}`, f: (v) => v.Fmax / v.mh },
    ],
    q,
    hint: T`Setze im Ansatz $${fsTex(1)} = ${MAX_TEX}$ und stelle nach $a$ um.`,
    detailed: T`Aus $${MAX_TEX} - \mu\,${mhPar}\,g = ${mhPar}\,a$ folgt $a = \frac{${MAX_TEX}}{${mhTex}} - \mu\,g$.`,
    cards: [C.kette],
  })
  const st3 = grenzStep(
    c,
    {
      question: T`Prüfe die allgemeine Lösung: Was folgt aus ihr, wenn $\mu\,g$ größer wäre als $\frac{${MAX_TEX}}{${mhTex}}$?`,
      right: T`Dann gäbe es kein $a > 0$: Schon gleichförmiges Ziehen würde ${one} 1 zerreißen.`,
      wrong: [T`Dann dürfte man beliebig stark beschleunigen, weil die Reibung das Seil entlastet.`, T`Dann würde die Kette rückwärts beschleunigen, obwohl man vorn zieht.`],
      detailed: T`$a$ wird dann negativ. Schon um die Körper hinter ${one} 1 gleichförmig zu ziehen ($a = 0$), braucht es $\mu\,${mhPar}\,g$; ist das mehr als $${MAX_TEX}$, reißt es, bevor sich etwas bewegt.`,
    },
    C.kette,
  )
  const st4 = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß darf die Beschleunigung höchstens sein?',
    sym: 'a',
    si: a,
    kind: 'm/s^2',
    wrongs: gc.shown,
    free: true,
    hint: 'Kraft in Newton, Masse in Kilogramm.',
    detailed: T`$a = \frac{${fq(FmaxShown, 'N')}}{${given(mh, 'kg')}} - ${plainLatex(s.mu)} \cdot 9{,}81\,\mathrm{m/s^2} = ${fq(a, 'm/s^2')}$.`,
    cards: [C.kette],
  })
  const steps = [st1, gc.step, st3, st4.step]
  if (!usable(steps, c.focus, KETTE_RULES['kette-amax'])) return null
  const scene = openScene(s)
  return {
    task: {
      ref,
      instruction: 'Kette von Körpern: größte Beschleunigung',
      note: `${scene} ${chainFriction(s)} ${ropeWhere(sit, 1)} hält höchstens $${MAX_TEX} = ${given(FmaxShown / FACTOR[mk], mk)}$. ${G_TEXT} Mit welcher Beschleunigung darf die Kette höchstens anfahren?`,
      steps,
      cards: [C.kette],
      answerLabel: 'a',
      resultLatex: T`a = ${fq(a, 'm/s^2')}`,
      resultForces: chainDone(s),
    },
    form: `rol-kette:3:kette-amax:${s.n}`,
    substance: `${sit.id}-${s.vi}`,
  }
}

function ketteTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = KETTE_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => KETTE_RULES[v].includes(focus)) : all
  const variant = (sub && all.includes(sub as KetteVariant) ? sub : rng.pick(fitting.length > 0 ? fitting : all)) as KetteVariant
  const rough = CHAINS.filter((s) => s.mu !== undefined)
  switch (variant) {
    case 'kette-a':
      return attempt(() => chainATask(c, ref, rng.pick(CHAINS)))
    case 'kette-seil':
      return attempt(() => chainRopeTask(c, ref, rng.pick(CHAINS)))
    case 'kette-reibung':
      return attempt(() => chainFrictionTask(c, ref, rng.pick(rough)))
    case 'kette-anteil':
      return attempt(() => chainShareTask(c, ref, rng.pick(CHAINS)))
    case 'zugkraft':
      return attempt(() => pullTask(c, ref, rng.pick(rough)))
    case 'kette-amax':
      return attempt(() => maxAccelTask(c, ref, rng.pick(rough)))
  }
}

// ================================================================ Rechenarten

export const ROLLEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'koerper-rolle',
    part: ROLLEN_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([ROLLE_LEVEL_RULES[1], ROLLE_LEVEL_RULES[2], ROLLE_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => rolleTask(level, rng, ref, focus),
    example: (level, rng, sub) => rolleTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'seilkette',
    part: ROLLEN_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([KETTE_LEVEL_RULES[1], KETTE_LEVEL_RULES[2], KETTE_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => ketteTask(level, rng, ref, focus),
    example: (level, rng, sub) => ketteTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
