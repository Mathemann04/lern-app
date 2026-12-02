import type { Explanation } from '../../explain/texts.ts'
import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { AR_TEX, FS_MAX_TEX, FZP_TEX, FZ_TEX, circleFigure, circleMax, circleResult } from '../circular.ts'
import { type CircleScene, type CircleSpec, type ForceFigure, G } from '../forces.ts'
import { MU_G_TEX, MU_H_TEX } from '../friction.ts'
import { numLatex, plainLatex, ratOf, sig3 } from '../gravity.ts'
import { unitTex } from '../motion.ts'
import { physNumeric, unitChoices } from '../quantity.ts'
import { FRH_MAX_TEX, FRH_TEX, FS_TEX } from '../slope.ts'
import { type Wrong, cap, textChoices } from './gleichfoermig.ts'
import { type PhysCalc, type PhysGenerator, physChoices } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3d-2), Baustein „Kreisbewegung“ (Id „kreis“; docs/PHYSIK.md, „Kräfte“: Zentripetal- und
// Zentrifugalkraft, Körper auf einer Drehscheibe; „Kinematik“: Bahngeschwindigkeit, Umlaufzeit). Zuerst mit Bahngeschwindigkeit,
// Radius, Umlaufzeit und Drehzahl; Winkelgeschwindigkeit ω kommt mit den Drehbewegungen (Schritt 7). Zwei Rechenarten, beide frei:
// - „zentripetal“: Grundlagen Richtung und Betrag der Zentripetalbeschleunigung, welche Kraft den Körper auf dem Kreis hält und wie groß
//   sie ist. Vertiefung Bahngeschwindigkeit aus Umlaufzeit oder Drehzahl (auch mit Durchmesser), größte Geschwindigkeit an einer Schnur,
//   Faktorfragen. Klausurniveau kürzeste Umlaufzeit, bevor die Schnur reißt (Ansatz, allgemein, Grenzfall, einsetzen), Kraft auf eine
//   Person im Karussell mitbewegt betrachtet (Zentrifugalkraft als Trägheitskraft, keine Gegenkraft).
// - „kurve“ (Haftreibung liefert die Kraft zur Mitte): Grundlagen Zentrifugalkraft auf einen Fahrgast, Haftreibung in der Kurve.
//   Vertiefung größte Geschwindigkeit, kleinster Radius, nötige Haftreibungszahl. Klausurniveau Körper auf der Drehscheibe (größte
//   Drehzahl oder größter Abstand), Kurve bei Nässe oder Schnee (Ansatz, allgemein, Grenzfall, einsetzen).
// Bild „Kreisbewegung“ (phys/circular.ts): in den Schritten Bahn, Körper, Radius und v; beim Ergebnis die Kräfte mit Regler für die
// Geschwindigkeit, Sicht von außen oder mitbewegt, „Abspielen“ (reicht die Kraft nicht, verlässt der Körper den Kreis tangential).

const T = String.raw
export const KREIS_PART = 'kreis'
export const KREIS_CARDS = {
  zentripetal: 'phys-zentripetalkraft',
  umlauf: 'phys-kreis-umlauf',
  zentrifugal: 'phys-zentrifugalkraft',
  kurve: 'phys-kurvenfahrt',
} as const
const C = KREIS_CARDS

const G_TEXT = T`Rechne mit $g = 9{,}81\,\mathrm{m/s^2}$.`
const MU_H = MU_H_TEX
const MU_G = MU_G_TEX
const MU_MIN = T`\mu_\mathrm{H,min}`
const MU_1 = T`\mu_{\mathrm{H},1}`
const MU_2 = T`\mu_{\mathrm{H},2}`
const RATIO = T`\frac{F_\mathrm{neu}}{F_\mathrm{alt}}`
const ANSATZ_HINT = 'Die Kraft zur Mitte muss genau die Zentripetalkraft liefern.'

// ---------------------------------------------------------------- Zahlen und Antworten

type Unit = 'N' | 'kN' | 'm/s^2' | 's' | 'm' | 'm/s' | 'km/h' | 'U/min'
type Kind = Unit | 'factor'
// Wert in SI geteilt durch FACTOR = angezeigter Wert (Drehzahl in SI als Umdrehungen je Sekunde)
const FACTOR: Readonly<Record<Unit, number>> = { N: 1, kN: 1000, 'm/s^2': 1, s: 1, m: 1, 'm/s': 1, 'km/h': 1 / 3.6, 'U/min': 1 / 60 }
const OPTIONS: Readonly<Record<Unit, readonly string[]>> = {
  N: ['N', 'kN', 'kg'],
  kN: ['kN', 'N', 'kg'],
  'm/s^2': ['m/s^2', 'm/s', 'N'],
  s: ['s', 'min', 'm/s'],
  m: ['m', 'cm', 'km', 'm/s'],
  'm/s': ['m/s', 'km/h', 'm/s^2'],
  'km/h': ['km/h', 'm/s', 'm/s^2'],
  'U/min': ['U/min', 'U/s', 'm/s'],
}
const forceKind = (newton: number): Unit => (newton >= 1e4 ? 'kN' : 'N')
const shownOf = (si: number, k: Kind) => (k === 'factor' ? sig3(si) : sig3(si / FACTOR[k]))
// Faktor und Reibungszahl ohne Nullen am Ende („0,25“, „4“), unter 0,1 mit drei gültigen Ziffern
const factorTex = (x: number) => (Math.abs(x) < 0.1 ? numLatex(x) : plainLatex(sig3(x), 3))
const valueTex = (si: number, k: Kind) => (k === 'factor' ? factorTex(si) : T`${numLatex(si / FACTOR[k])}\,${unitTex(k)}`)
// gegebene Zahl, wie sie im Text steht
const given = (x: number, u: string) => T`${plainLatex(x)}\,${unitTex(u)}`
const fq = (si: number, k: Kind) => valueTex(si, k)
const nice = (x: number, digits = 2) => Number(x.toPrecision(digits))

type Ctx = { readonly rng: Rng; readonly focus: string | undefined }

type ValueSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly sym: string
  // Wert in SI (Faktor und Reibungszahl ohne Einheit), angezeigt in kind
  readonly si: number
  readonly kind: Kind
  readonly wrongs: readonly Wrong[]
  readonly hint: string
  readonly detailed: string
  readonly cards: readonly string[]
  readonly forces?: ForceFigure
  readonly free?: boolean
}

// Schritt mit einer Zahl (wie in „Aufzug“): falsche Werte positiv, mindestens 6 % neben der Lösung und 3 % auseinander, der geübte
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
  const ratShown = (si: number) => ratOf(o.kind === 'factor' ? si : si / FACTOR[o.kind])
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
    : o.kind === 'factor'
      ? physNumeric(ratOf(o.si), wrongValues, '')
      : physNumeric(ratShown(o.si), wrongValues, unitTex(o.kind), { units: unitChoices(o.kind, OPTIONS[o.kind], o.kind === 'U/min' ? 'eine Drehzahl' : undefined) })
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

// Auswahl aus Gleichungen oder Sätzen ohne Wert (Ansatz, Richtung, Grenzfall): jede falsche steht da. why: eigene Rückfrage statt des
// allgemeinen Fehlertexts, wo dieser die Antwort des Schritts nennen würde (etwa „zur Mitte“ in den Richtungsfragen)
type TextWrong = { readonly rule: string; readonly content: string; readonly why?: Explanation }
function textStep(c: Ctx, o: { id: string; title: string; question: string; right: string; wrong: readonly TextWrong[]; hint: string; detailed: string; cards: readonly string[]; forces?: ForceFigure; formula?: boolean }): GuidedStep {
  const wrap = (s: string) => (o.formula === false ? s : `$${s}$`)
  const own = new Map(o.wrong.flatMap((w) => (w.why ? [[wrap(w.content), w.why] as const] : [])))
  const choices = textChoices(c.rng, wrap(o.right), o.wrong.map((w) => ({ rule: w.rule, content: wrap(w.content) })), c.focus).map((ch) => (own.has(ch.content) ? { ...ch, whyWrong: own.get(ch.content)! } : ch))
  return {
    id: o.id,
    title: o.title,
    question: o.question,
    choices,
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
    hint: 'Sieh nach, wo die Größe in der allgemeinen Lösung steht: im Zähler, im Nenner, unter einer Wurzel oder gar nicht.',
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

type Noun = { readonly nom: string; readonly acc: string; readonly dat: string; readonly gen: string; readonly ind: string; readonly pron: string }
const der = (w: string, g = `${w}s`): Noun => ({ nom: `der ${w}`, acc: `den ${w}`, dat: `dem ${w}`, gen: `des ${g}`, ind: `ein ${w}`, pron: 'er' })
const die = (w: string): Noun => ({ nom: `die ${w}`, acc: `die ${w}`, dat: `der ${w}`, gen: `der ${w}`, ind: `eine ${w}`, pron: 'sie' })
const das = (w: string, g = `${w}s`): Noun => ({ nom: `das ${w}`, acc: `das ${w}`, dat: `dem ${w}`, gen: `des ${g}`, ind: `ein ${w}`, pron: 'es' })

type MassUnit = 'g' | 'kg' | 't'
const UNIT_KG: Readonly<Record<MassUnit, number>> = { g: 0.001, kg: 1, t: 1000 }
// Masse in g oder t nicht umgerechnet: Werte, die linear in m sind, um den Faktor 1000 daneben (inverse: m im Nenner)
const massSlip = (unit: MassUnit, value: number, inverse = false): Wrong[] => {
  if (unit === 'kg') return []
  const up = unit === 'g' ? !inverse : inverse
  return [{ rule: 'phys-kb-masse-nicht-kg', value: up ? value * 1000 : value / 1000 }]
}
// Masse in g oder t unter einer Wurzel im Nenner (v = √(F r / m), T = 2π √(m r / F)): um √1000 daneben
const rootMassSlip = (unit: MassUnit, value: number, inNumerator: boolean): Wrong[] => {
  if (unit === 'kg') return []
  const k = Math.sqrt(1000)
  const up = unit === 'g' ? inNumerator : !inNumerator
  return [{ rule: 'phys-kb-masse-nicht-kg', value: up ? value * k : value / k }]
}
const massTex = (mv: number, unit: string) => T`$m = ${given(mv, unit)}$`
const radiusTex = (r: number) => T`dem Radius $r = ${given(r, 'm')}$`
const speedText = (v: number) => T`Die Bahngeschwindigkeit ist $v = ${given(v, 'm/s')}$.`

// Was einen Körper auf dem Kreis hält: Zeichen, in Worten („die Kraft des Drahts“, immer weiblich) und kurz als Antwort
type Holder = { readonly tex: string; readonly words: string; readonly short: string }
const DRAHT: Holder = { tex: FS_TEX, words: 'die Kraft des Drahts', short: 'Die Kraft des Drahts' }
const HAFT: Holder = { tex: FRH_TEX, words: 'die Haftreibung', short: 'Die Haftreibung' }

// Körper auf einer Kreisbahn mit gegebener Geschwindigkeit: Masse (in unit), Radien in m, Geschwindigkeiten in m/s; lay: Satz mit
// Masse und Kreis („dem Radius $r = …$“ bzw. „dem Durchmesser $d = …$“); diameter: der Umlauf darf den Durchmesser nennen; rotor: die
// Drehzahl gehört zu diesem Ding (sonst nennt der Umlauf die Umlaufzeit); cord: was reißen kann
type Orbit = {
  readonly id: string
  readonly scene: CircleScene
  readonly body: Noun
  readonly unit: MassUnit
  readonly masses: readonly number[]
  readonly radii: readonly number[]
  readonly speeds: readonly number[]
  readonly holder: Holder
  readonly lay: (m: string, circle: string) => string
  readonly diameter?: boolean
  readonly rotor?: Noun
  readonly cord?: Noun
  // nur ein Bogen, keine ganze Runde (Gleisbogen): keine Umlaufzeit
  readonly arc?: boolean
}
const ORBITS: readonly Orbit[] = [
  {
    id: 'hammer',
    scene: 'seil',
    body: der('Hammer'),
    unit: 'kg',
    masses: [4, 6, 7.26],
    radii: [1.6, 1.8, 2.0],
    speeds: [20, 23, 26, 28],
    holder: DRAHT,
    lay: (m, c) => `Ein Hammerwerfer dreht den Hammer mit ${m} vor dem Abwurf auf einem Kreis mit ${c}.`,
    cord: der('Draht'),
  },
  {
    id: 'schnur',
    scene: 'seil',
    body: die('Kugel'),
    unit: 'g',
    masses: [100, 200, 250, 400],
    radii: [0.4, 0.5, 0.6, 0.8],
    speeds: [1.5, 2, 2.5, 3],
    holder: { tex: FS_TEX, words: 'die Kraft der Schnur', short: 'Die Kraft der Schnur' },
    lay: (m, c) => `Auf einem glatten Tisch kreist eine Kugel mit ${m} an einer Schnur um einen Stift, auf einem Kreis mit ${c}.`,
    cord: die('Schnur'),
  },
  {
    id: 'leine',
    scene: 'seil',
    body: das('Modell'),
    unit: 'kg',
    masses: [0.6, 0.9, 1.2],
    radii: [12, 15, 18],
    speeds: [15, 20, 25],
    holder: { tex: FS_TEX, words: 'die Kraft der Leine', short: 'Die Kraft der Leine' },
    lay: (m, c) => `Ein Fesselflugmodell mit ${m} fliegt an einer Leine um die Pilotin, auf einem Kreis mit ${c}.`,
    diameter: true,
    cord: die('Leine'),
  },
  {
    id: 'schleuder',
    scene: 'seil',
    body: der('Stein'),
    unit: 'g',
    masses: [40, 60, 80],
    radii: [0.6, 0.8, 1.0],
    speeds: [8, 10, 12],
    holder: { tex: FS_TEX, words: 'die Kraft der Schleuder', short: 'Die Kraft der Schleuder' },
    lay: (m, c) => `Ein Kind lässt einen Stein mit ${m} in einer Schleuder auf einem Kreis mit ${c} kreisen.`,
    cord: die('Schleuder'),
  },
  {
    id: 'kreisel',
    scene: 'kurve',
    body: das('Auto'),
    unit: 'kg',
    masses: [1150, 1300, 1450, 1600],
    radii: [12, 15, 20, 25],
    speeds: [5, 6, 7, 8],
    holder: HAFT,
    lay: (m, c) => `Ein Auto mit ${m} fährt durch einen Kreisverkehr, auf einem Kreis mit ${c}.`,
    diameter: true,
  },
  {
    id: 'rad',
    scene: 'kurve',
    body: die('Radfahrerin'),
    unit: 'kg',
    masses: [68, 75, 82],
    radii: [8, 10, 12, 15],
    speeds: [4, 5, 6, 7],
    holder: HAFT,
    lay: (m, c) => `Eine Radfahrerin fährt um einen Platz, auf einem Kreis mit ${c}. Mit Rad hat sie die Masse ${m}.`,
  },
  {
    id: 'zug',
    scene: 'kurve',
    body: der('Zug', 'Zuges'),
    unit: 't',
    masses: [300, 400, 500],
    radii: [600, 800, 1000],
    speeds: [20, 25, 30, 35],
    holder: { tex: 'F', words: 'die Kraft der Schienen', short: 'Die Kraft der Schienen' },
    lay: (m, c) => `Ein Zug mit ${m} fährt durch einen Gleisbogen mit ${c}.`,
    arc: true,
  },
  {
    id: 'karussell',
    scene: 'scheibe',
    body: das('Kind', 'Kindes'),
    unit: 'kg',
    masses: [22, 28, 35],
    radii: [1.5, 2.0, 2.5],
    speeds: [1.5, 2, 2.5, 3],
    holder: { tex: 'F', words: 'die Kraft des Sitzes', short: 'Die Kraft des Sitzes' },
    lay: (m, c) => `Ein Kind mit ${m} fährt Karussell, auf einem Kreis mit ${c}.`,
    rotor: das('Karussell'),
  },
  {
    // Achse senkrecht wie bei allen Situationen: Gewichts- und Normalkraft stehen senkrecht zum Bild
    id: 'salat',
    scene: 'scheibe',
    body: das('Salatblatt'),
    unit: 'g',
    masses: [2, 3, 5],
    radii: [0.1, 0.11, 0.12],
    speeds: [3, 4, 5],
    holder: { tex: 'F', words: 'die Kraft der Korbwand', short: 'Die Kraft der Korbwand' },
    lay: (m, c) => `In einer Salatschleuder liegt ein Salatblatt mit ${m} an der Wand des Korbs, auf einem Kreis mit ${c}.`,
    diameter: true,
    rotor: der('Korb', 'Korbs'),
  },
  {
    id: 'zentrifuge',
    scene: 'scheibe',
    body: das('Röhrchen'),
    unit: 'g',
    masses: [10, 15, 20],
    radii: [0.08, 0.1, 0.12],
    speeds: [20, 30, 40],
    holder: { tex: 'F', words: 'die Kraft der Halterung', short: 'Die Kraft der Halterung' },
    lay: (m, c) => `In einer Laborzentrifuge kreist ein Röhrchen mit ${m} auf einem Kreis mit ${c}.`,
    diameter: true,
    rotor: die('Zentrifuge'),
  },
]

type OrbitSetup = { readonly o: Orbit; readonly mi: number; readonly mv: number; readonly m: number; readonly r: number; readonly v: number }
function orbitSetup(c: Ctx, pool: readonly Orbit[] = ORBITS): OrbitSetup {
  const o = c.rng.pick(pool)
  const mi = c.rng.int(0, o.masses.length - 1)
  const mv = o.masses[mi]
  return { o, mi, mv, m: mv * UNIT_KG[o.unit], r: c.rng.pick(o.radii), v: c.rng.pick(o.speeds) }
}
const orbitSpec = (s: OrbitSetup, extra: Partial<CircleSpec> = {}): CircleSpec => ({
  scene: s.o.scene,
  m: s.m,
  r: s.r,
  forceTex: s.o.holder.tex,
  forceWords: s.o.holder.words,
  body: s.o.body.nom,
  ...(s.o.cord ? { cord: s.o.cord.nom } : {}),
  ...extra,
})
const subOf = (id: string, i: number) => `${id}-${i}`

// Bildunterschrift: Regler, Abspielen, mitbewegt; Grenze (Schnur reißt, Haftreibung reicht nicht); Gewichts- und Normalkraft
function captionOf(spec: CircleSpec, n: Noun, intro = '', cord?: Noun): string {
  const limit =
    spec.Fmax !== undefined
      ? T` Wird mehr als $${FS_MAX_TEX}$ nötig, reißt ${cord?.nom ?? 'die Schnur'}, und ${n.nom} bewegt sich tangential weiter, nicht nach außen.`
      : spec.muH !== undefined
        ? T` Bis $${FRH_MAX_TEX} = ${MU_H}\,m\,g$ haftet ${n.nom}, darüber rutscht ${n.pron} weg: Die Bewegung beginnt tangential, nicht nach außen, und die schwächere Gleitreibung krümmt die Bahn nur noch wenig.`
        : ''
  const flat = spec.scene === 'seil' ? '' : ' Gewichtskraft und Normalkraft stehen senkrecht zum Bild und heben sich auf.'
  return T`${intro}Von oben gesehen. Verschiebe die Geschwindigkeit: Die nötige Kraft zur Mitte wächst mit $v^2$. „Abspielen“ lässt ${n.acc} einmal herumlaufen. Mitbewegt ruht ${n.nom}; dann kommt die Zentrifugalkraft $${FZ_TEX}$ nach außen dazu und hebt ${spec.forceWords} auf.${limit}${flat}`
}
function result(spec: CircleSpec, v: number, n: Noun, opts: { kmh?: boolean; rpm?: boolean; intro?: string; cord?: Noun } = {}): ForceFigure {
  return circleResult({ spec, v, max: circleMax(spec, v), caption: captionOf(spec, n, opts.intro, opts.cord), ...(opts.kmh ? { kmh: true } : {}), ...(opts.rpm ? { rpm: true } : {}) })
}

// Eigene Rückfragen: Die allgemeinen Fehlertexte nennen „zur Mitte“ bzw. „nach außen“, also die Antwort der Richtungs- und Ansatzfragen
const ask = (detailed: string, short: string): Explanation => ({ detailed, short })
const WHY_DIR_OUT = ask('Welcher andere Körper sollte ihn nach außen ziehen? Und was täte er nach dem 1. Axiom, wenn gar keine Kraft wirkte?', 'Wer sollte nach außen ziehen?')
const WHY_DIR_ALONG = ask('Ändert sich das Tempo längs der Bahn? Was ändert sich dann überhaupt an der Geschwindigkeit?', 'Ändert sich das Tempo?')
const WHY_DIR_NONE = ask('Ist die Geschwindigkeit nur ein Tempo, oder hat sie auch eine Richtung? Bleibt diese Richtung auf dem Kreis gleich?', 'Bleibt die Richtung gleich?')
const WHY_HOLD_OUT = ask('Welcher andere Körper sollte diese Kraft ausüben? Von außen betrachtet zählen nur Kräfte, die andere Körper ausüben.', 'Wer übt sie aus?')
const WHY_HOLD_DOWN = ask('In welche Richtung zeigt diese Kraft? Liegt diese Richtung in der Ebene, in der der Kreis liegt?', 'Liegt sie in der Kreisebene?')
const WHY_HOLD_ALONG = ask('Ändert sich das Tempo längs der Bahn? Was würde eine Kraft in Bewegungsrichtung bewirken?', 'Ändert sich das Tempo?')
const WHY_HOLD_NONE = ask('Was täte der Körper nach dem 1. Axiom ganz ohne Kraft: auf dem Kreis bleiben oder geradeaus weiterlaufen?', 'Was täte er ohne Kraft?')
const WHY_FZ_IN = ask('Wohin wird man in einer Kurve gedrückt, zur Innenseite oder zur Außenseite? Zeigt eine Trägheitskraft mit der Beschleunigung oder gegen sie?', 'Wohin wird man gedrückt?')
const WHY_FZ_ALONG = ask('Ändert sich in der Kurve das Tempo? Gegen welche Beschleunigung zeigt eine Trägheitskraft?', 'Ändert sich das Tempo?')
const WHY_BOTH_OUT = ask('Von außen betrachtet: Gehört die Zentrifugalkraft in diese Sicht? Welcher andere Körper sollte sie ausüben?', 'Gehört sie in die Sicht von außen?')
const WHY_BOTH_IN = ask('Bewegt sich der Körper, mitbewegt betrachtet? Darf dann noch eine Beschleunigung in der Gleichung stehen?', 'Bewegt er sich mitbewegt?')
const WHY_REACTION = ask('Auf welchen Körper wirkt die Gegenkraft zu $F$ nach dem 3. Axiom, und auf welchen die Zentrifugalkraft?', 'Auf welche Körper wirken sie?')

// Richtung der Beschleunigung (Grundlagen)
function directionStep(c: Ctx, n: Noun, fig: ForceFigure): GuidedStep {
  return textStep(c, {
    id: 'richtung',
    title: 'Richtung der Beschleunigung',
    question: `In welche Richtung zeigt die Beschleunigung ${n.gen}?`,
    right: 'Zur Mitte des Kreises.',
    wrong: [
      { rule: 'phys-kr-nach-aussen', content: 'Nach außen, von der Mitte weg.', why: WHY_DIR_OUT },
      { rule: 'phys-kr-tangential', content: 'In Bewegungsrichtung, längs der Bahn.', why: WHY_DIR_ALONG },
      { rule: 'phys-kr-unbeschleunigt', content: 'Nirgendwohin: Das Tempo bleibt gleich.', why: WHY_DIR_NONE },
    ],
    hint: 'Auch wenn das Tempo gleich bleibt, ändert sich die Richtung der Geschwindigkeit ständig.',
    detailed: 'Die Geschwindigkeit zeigt immer längs der Bahn, ihre Richtung dreht sich dabei ständig zur Mitte hin. Diese Änderung ist die Zentripetalbeschleunigung: Sie zeigt zur Mitte des Kreises.',
    cards: [C.zentripetal],
    forces: fig,
    formula: false,
  })
}

// Welche Kraft hält den Körper auf dem Kreis? (Grundlagen)
function holderStep(c: Ctx, n: Noun, h: Holder, fig: ForceFigure, card: string, normal = 'Die Gewichtskraft, nach unten.'): GuidedStep {
  return textStep(c, {
    id: 'kraft',
    title: 'Kraft zur Mitte',
    question: `Welche Kraft hält ${n.acc} auf der Kreisbahn?`,
    right: `${h.short}, zur Mitte hin.`,
    wrong: [
      { rule: 'phys-kr-nach-aussen', content: 'Die Zentrifugalkraft, nach außen.', why: WHY_HOLD_OUT },
      { rule: 'phys-kr-gewicht', content: normal, why: WHY_HOLD_DOWN },
      { rule: 'phys-kr-tangential', content: 'Eine Kraft in Bewegungsrichtung.', why: WHY_HOLD_ALONG },
      { rule: 'phys-kr-unbeschleunigt', content: 'Keine, das Tempo ist ja gleich.', why: WHY_HOLD_NONE },
    ],
    hint: 'Von außen betrachtet: Welcher andere Körper zieht oder drückt ihn zur Mitte?',
    detailed: `Ohne Kraft liefe ${n.nom} geradeaus weiter. ${cap(h.words)} zieht bzw. drückt ${n.pron === 'er' ? 'ihn' : n.pron} ständig zur Mitte; sie ist hier die Zentripetalkraft. Die Zentrifugalkraft gibt es nur mitbewegt betrachtet, als Trägheitskraft.`,
    cards: [card],
    forces: fig,
    formula: false,
  })
}

// Formel für die Zentripetalkraft (bzw. die Kraft, die sie liefert) mit drei typischen Fehlern
function forceFormula(c: Ctx, o: { sym: string; m: number; v: number; r: number; question: string; card: string; detailed: string; gravity?: boolean }): { step: GuidedStep; shown: Wrong[] } {
  const { m, v, r } = o
  return formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: o.question,
    right: { tex: T`${o.sym} = m\,\frac{v^2}{r}`, f: () => (m * v * v) / r },
    alts: [
      { rule: 'phys-kr-v-statt-v2', tex: T`${o.sym} = m\,\frac{v}{r}`, f: () => (m * v) / r },
      { rule: 'phys-kr-mal-r', tex: T`${o.sym} = m\,v^2\,r`, f: () => m * v * v * r },
      o.gravity ? { rule: 'phys-kr-gewicht', tex: T`${o.sym} = m\,g`, f: () => m * G } : { rule: 'phys-kr-kehrwert', tex: T`${o.sym} = m\,\frac{r}{v^2}`, f: () => (m * r) / (v * v) },
    ],
    hint: T`Prüfe die Einheit: $\mathrm{kg} \cdot \frac{\mathrm{m^2/s^2}}{\mathrm{m}} = \mathrm{N}$.`,
    detailed: o.detailed,
    cards: [o.card],
  })
}

// ================================================================ Rechenart „zentripetal“

type ZpVariant = 'beschleunigung' | 'kraft' | 'umlauf' | 'seilmax' | 'faktor' | 'reissen' | 'mitbewegt'
const ZP_VARIANTS: Readonly<Record<1 | 2 | 3, readonly ZpVariant[]>> = {
  1: ['beschleunigung', 'kraft'],
  2: ['umlauf', 'seilmax', 'faktor'],
  3: ['reissen', 'mitbewegt'],
}
const DIR_RULES = ['phys-kr-nach-aussen', 'phys-kr-tangential', 'phys-kr-unbeschleunigt']
const ZP_RULES: Readonly<Record<ZpVariant, readonly string[]>> = {
  beschleunigung: [...DIR_RULES, 'phys-kr-v-statt-v2', 'phys-kr-mal-r', 'phys-kr-kehrwert'],
  kraft: [...DIR_RULES, 'phys-kr-gewicht', 'phys-kr-v-statt-v2', 'phys-kr-mal-r', 'phys-kb-masse-nicht-kg'],
  umlauf: ['phys-kr-2pi-vergessen', 'phys-kr-kehrwert', 'phys-kr-durchmesser', 'phys-kr-drehzahl-minuten', 'phys-kr-v-statt-v2', 'phys-kr-mal-r', 'phys-kb-masse-nicht-kg'],
  seilmax: ['phys-bew-wurzel-vergessen', 'phys-kr-mal-r', 'phys-kr-kehrwert', 'phys-kb-masse-nicht-kg'],
  faktor: ['phys-bew-faktor-linear', 'phys-bew-faktor-kehrwert', 'phys-bew-faktor-quadrat'],
  reissen: ['phys-kr-2pi-vergessen', 'phys-kr-beide-systeme', 'phys-kr-v-statt-v2', 'phys-bew-wurzel-vergessen', 'phys-kr-kehrwert', 'phys-kb-grenzfall', 'phys-kb-masse-nicht-kg'],
  mitbewegt: ['phys-kr-beide-systeme', 'phys-kr-gegenkraft', 'phys-kr-2pi-vergessen', 'phys-kr-drehzahl-minuten', 'phys-kr-v-statt-v2'],
}
export const ZP_LEVEL_RULES = levelRules(ZP_VARIANTS, ZP_RULES)

function beschleunigungTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const s = orbitSetup(c)
  const { o, r, v } = s
  const a = (v * v) / r
  const spec = orbitSpec(s)
  const fig = circleFigure({ spec, v, stage: 'given' })
  const st1 = directionStep(c, o.body, fig)
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für den Betrag der Zentripetalbeschleunigung $${AR_TEX}$?`,
    right: { tex: T`${AR_TEX} = \frac{v^2}{r}`, f: () => a },
    alts: [
      { rule: 'phys-kr-v-statt-v2', tex: T`${AR_TEX} = \frac{v}{r}`, f: () => v / r },
      { rule: 'phys-kr-mal-r', tex: T`${AR_TEX} = v^2\,r`, f: () => v * v * r },
      { rule: 'phys-kr-kehrwert', tex: T`${AR_TEX} = \frac{r}{v^2}`, f: () => r / (v * v) },
    ],
    hint: T`Prüfe die Einheit: Es muss $\mathrm{m/s^2}$ herauskommen.`,
    detailed: T`Die Zentripetalbeschleunigung wächst mit dem Quadrat der Geschwindigkeit und wird bei größerem Radius kleiner: $${AR_TEX} = \frac{v^2}{r}$. Einheit: $\frac{\mathrm{m^2/s^2}}{\mathrm{m}} = \mathrm{m/s^2}$.`,
    cards: [C.zentripetal],
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Zentripetalbeschleunigung $${AR_TEX}$?`,
    sym: AR_TEX,
    si: a,
    kind: 'm/s^2',
    wrongs: fs.shown,
    free: true,
    hint: 'Erst die Geschwindigkeit quadrieren, dann durch den Radius teilen.',
    detailed: T`$${AR_TEX} = \frac{v^2}{r} = \frac{(${given(v, 'm/s')})^2}{${given(r, 'm')}} = ${fq(a, 'm/s^2')}$, zur Mitte des Kreises.`,
    cards: [C.zentripetal],
  })
  const steps = [st1, fs.step, vs.step]
  if (!usable(steps, c.focus, ZP_RULES.beschleunigung)) return null
  return {
    task: {
      ref,
      instruction: 'Kreisbewegung: Zentripetalbeschleunigung',
      note: T`${o.lay(massTex(s.mv, o.unit), radiusTex(r))} ${speedText(v)} Wie groß ist die Zentripetalbeschleunigung $${AR_TEX}$?`,
      steps,
      cards: [C.zentripetal],
      answerLabel: AR_TEX,
      resultLatex: T`${AR_TEX} = ${fq(a, 'm/s^2')}`,
      resultForces: result(spec, v, o.body),
    },
    form: 'kr:1:beschleunigung',
    substance: subOf(o.id, s.mi),
  }
}

function kraftTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const s = orbitSetup(c)
  const { o, m, r, v } = s
  const F = (m * v * v) / r
  const u = forceKind(F)
  const spec = orbitSpec(s, u === 'kN' ? { kN: true } : {})
  const fig = circleFigure({ spec, v, stage: 'given' })
  const st1 = holderStep(c, o.body, o.holder, fig, C.zentripetal)
  const fs = forceFormula(c, {
    sym: FZP_TEX,
    m,
    v,
    r,
    question: T`Welche Formel gilt für die nötige Kraft zur Mitte, die Zentripetalkraft $${FZP_TEX}$?`,
    card: C.zentripetal,
    detailed: T`Nach dem 2. Axiom ist die Kraft zur Mitte Masse mal Zentripetalbeschleunigung: $${FZP_TEX} = m\,${AR_TEX} = m\,\frac{v^2}{r}$.`,
    gravity: true,
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Zentripetalkraft $${FZP_TEX}$?`,
    sym: FZP_TEX,
    si: F,
    kind: u,
    wrongs: [...fs.shown, ...massSlip(o.unit, F)],
    free: true,
    hint: 'Masse in Kilogramm.',
    detailed: T`$${FZP_TEX} = m\,\frac{v^2}{r} = ${given(s.m, 'kg')} \cdot \frac{(${given(v, 'm/s')})^2}{${given(r, 'm')}} = ${fq(F, u)}$. Diese Kraft liefert ${o.holder.words}.`,
    cards: [C.zentripetal],
  })
  const steps = [st1, fs.step, vs.step]
  if (!usable(steps, c.focus, ZP_RULES.kraft)) return null
  return {
    task: {
      ref,
      instruction: 'Kreisbewegung: Zentripetalkraft',
      note: T`${o.lay(massTex(s.mv, o.unit), radiusTex(r))} ${speedText(v)} Wie groß ist die Kraft zur Mitte, die Zentripetalkraft $${FZP_TEX}$?`,
      steps,
      cards: [C.zentripetal],
      answerLabel: FZP_TEX,
      resultLatex: T`${FZP_TEX} = ${fq(F, u)}`,
      resultForces: result(spec, v, o.body),
    },
    form: 'kr:1:kraft',
    substance: subOf(o.id, s.mi),
  }
}

// Stufe 2: Bahngeschwindigkeit aus der Umlaufzeit (bzw. der Drehzahl), dann Zentripetalbeschleunigung oder -kraft
function umlaufTask(c: Ctx, ref: TaskRef, ask: 'a' | 'f', wantDiameter: boolean): PhysCalc | null {
  const s = orbitSetup(c)
  const { o, m, r } = s
  if ((wantDiameter && !o.diameter) || o.arc) return null
  const dia = wantDiameter || (o.diameter === true && c.rng.chance(0.4))
  const rpm = o.rotor !== undefined
  // Umlaufzeit bzw. Drehzahl auf zwei gültige Ziffern aus einer glaubhaften Geschwindigkeit
  const Tp = nice((2 * Math.PI * r) / s.v)
  const nMin = nice((60 * s.v) / (2 * Math.PI * r))
  const n = nMin / 60
  const v = rpm ? 2 * Math.PI * r * n : (2 * Math.PI * r) / Tp
  const ownV: Wrong[] = rpm
    ? [
        { rule: 'phys-kr-2pi-vergessen', value: r * n },
        { rule: 'phys-kr-drehzahl-minuten', value: 2 * Math.PI * r * nMin },
      ]
    : [
        { rule: 'phys-kr-2pi-vergessen', value: r / Tp },
        { rule: 'phys-kr-kehrwert', value: Tp / (2 * Math.PI * r) },
      ]
  if (dia) ownV.push({ rule: 'phys-kr-durchmesser', value: 2 * v })
  const spec = orbitSpec(s)
  const fig = circleFigure({ spec, v, stage: 'given' })
  const circleWords = dia ? T`dem Durchmesser $d = ${given(2 * r, 'm')}$` : radiusTex(r)
  const rLine = dia ? T`$r = \frac{d}{2} = ${given(r, 'm')}$, ` : ''
  const nSI = numLatex(n)
  const vStep = valueStep(c, {
    id: 'geschwindigkeit',
    title: 'Bahngeschwindigkeit',
    question: 'Wie groß ist die Bahngeschwindigkeit $v$?',
    sym: 'v',
    si: v,
    kind: 'm/s',
    wrongs: ownV,
    hint: dia ? T`Ein Umlauf ist ein ganzer Umfang, $2\pi\,r$; der Radius ist der halbe Durchmesser.` : T`Ein Umlauf ist ein ganzer Umfang, $2\pi\,r$.`,
    detailed: rpm
      ? T`${rLine}$n = ${given(nMin, 'U/min')} = ${nSI}\,\mathrm{\tfrac{1}{s}}$. In jeder Umdrehung legt ${o.body.nom} einen Umfang $2\pi\,r$ zurück: $v = 2\pi\,r\,n = ${fq(v, 'm/s')}$.`
      : T`${rLine}In einer Umlaufzeit legt ${o.body.nom} einen Umfang $2\pi\,r$ zurück: $v = \frac{2\pi\,r}{T} = ${fq(v, 'm/s')}$.`,
    cards: [C.umlauf],
    forces: fig,
  })
  // Fehler der Geschwindigkeit weitergerechnet (mit dem Durchmesser als Radius auch dort)
  const carry = (fn: (vv: number, rr: number) => number): Wrong[] => vStep.kept.map((w) => ({ rule: w.rule, value: fn(w.value, w.rule === 'phys-kr-durchmesser' ? 2 * r : r) }))
  const F = (m * v * v) / r
  const a = (v * v) / r
  const fu = forceKind(F)
  const last =
    ask === 'a'
      ? valueStep(c, {
          id: 'ergebnis',
          title: 'Zentripetalbeschleunigung',
          question: T`Wie groß ist die Zentripetalbeschleunigung $${AR_TEX}$?`,
          sym: AR_TEX,
          si: a,
          kind: 'm/s^2',
          wrongs: [
            { rule: 'phys-kr-v-statt-v2', value: v / r },
            { rule: 'phys-kr-mal-r', value: v * v * r },
            ...carry((vv, rr) => (vv * vv) / rr),
          ],
          free: true,
          hint: T`$${AR_TEX} = \frac{v^2}{r}$ mit der Geschwindigkeit von eben.`,
          detailed: T`$${AR_TEX} = \frac{v^2}{r} = \frac{(${numLatex(v)}\,\mathrm{m/s})^2}{${given(r, 'm')}} = ${fq(a, 'm/s^2')}$.`,
          cards: [C.zentripetal],
        })
      : valueStep(c, {
          id: 'ergebnis',
          title: 'Zentripetalkraft',
          question: T`Wie groß ist die Zentripetalkraft $${FZP_TEX}$?`,
          sym: FZP_TEX,
          si: F,
          kind: fu,
          wrongs: [
            { rule: 'phys-kr-v-statt-v2', value: (m * v) / r },
            { rule: 'phys-kr-mal-r', value: m * v * v * r },
            ...carry((vv, rr) => (m * vv * vv) / rr),
            ...massSlip(o.unit, F),
          ],
          free: true,
          hint: T`$${FZP_TEX} = m\,\frac{v^2}{r}$ mit der Geschwindigkeit von eben, Masse in Kilogramm.`,
          detailed: T`$${FZP_TEX} = m\,\frac{v^2}{r} = ${given(m, 'kg')} \cdot \frac{(${numLatex(v)}\,\mathrm{m/s})^2}{${given(r, 'm')}} = ${fq(F, fu)}$.`,
          cards: [C.zentripetal],
        })
  const steps = [vStep.step, last.step]
  if (!usable(steps, c.focus, ZP_RULES.umlauf)) return null
  const turn = rpm ? T`${cap(o.rotor!.nom)} dreht sich mit $n = ${given(nMin, 'U/min')}$.` : T`Für eine Runde braucht ${o.body.nom} die Umlaufzeit $T = ${given(Tp, 's')}$.`
  const sym = ask === 'a' ? AR_TEX : FZP_TEX
  const fSpec = ask === 'f' && fu === 'kN' ? { ...spec, kN: true } : spec
  return {
    task: {
      ref,
      instruction: ask === 'a' ? 'Kreisbewegung: Beschleunigung aus dem Umlauf' : 'Kreisbewegung: Kraft aus dem Umlauf',
      note: T`${o.lay(massTex(s.mv, o.unit), circleWords)} ${turn} Wie groß ist ${ask === 'a' ? T`die Zentripetalbeschleunigung $${AR_TEX}$` : T`die Zentripetalkraft $${FZP_TEX}$`}?`,
      steps,
      cards: [C.umlauf],
      answerLabel: sym,
      resultLatex: T`${sym} = ${ask === 'a' ? fq(a, 'm/s^2') : fq(F, fu)}`,
      resultForces: result(fSpec, v, o.body, { rpm }),
    },
    form: `kr:2:umlauf:${rpm ? 'n' : 'T'}:${ask}${dia ? ':d' : ''}`,
    substance: subOf(o.id, s.mi),
  }
}

const SEIL = ORBITS.filter((o) => o.cord !== undefined)
// Reißkraft: etwas über der Kraft bei einer glaubhaften Geschwindigkeit, auf zwei gültige Ziffern
const fmaxOf = (c: Ctx, s: OrbitSetup) => nice(((s.m * s.v * s.v) / s.r) * c.rng.pick([1.2, 1.3, 1.45]))

// Stufe 2: größte Geschwindigkeit, bevor die Schnur reißt
function seilmaxTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const s = orbitSetup(c, SEIL)
  const { o, m, r } = s
  const Fmax = fmaxOf(c, s)
  const vmax = Math.sqrt((Fmax * r) / m)
  const spec = orbitSpec(s, { Fmax })
  const fig = circleFigure({ spec, v: vmax, stage: 'given' })
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für die größte Bahngeschwindigkeit $v_\mathrm{max}$?`,
    right: { tex: T`v_\mathrm{max} = \sqrt{\frac{${FS_MAX_TEX}\,r}{m}}`, f: () => vmax },
    alts: [
      { rule: 'phys-bew-wurzel-vergessen', tex: T`v_\mathrm{max} = \frac{${FS_MAX_TEX}\,r}{m}`, f: () => (Fmax * r) / m },
      { rule: 'phys-kr-mal-r', tex: T`v_\mathrm{max} = \sqrt{\frac{${FS_MAX_TEX}}{m\,r}}`, f: () => Math.sqrt(Fmax / (m * r)) },
      { rule: 'phys-kr-kehrwert', tex: T`v_\mathrm{max} = \sqrt{\frac{m\,r}{${FS_MAX_TEX}}}`, f: () => Math.sqrt((m * r) / Fmax) },
    ],
    hint: T`Die Schnur hält, solange die nötige Kraft zur Mitte höchstens $${FS_MAX_TEX}$ ist. Setze beide gleich und stelle nach $v$ um.`,
    detailed: T`Bei der größten Geschwindigkeit liefert ${o.cord!.nom} gerade $${FS_MAX_TEX} = m\,\frac{v^2}{r}$. Nach $v$ umgestellt: $v_\mathrm{max} = \sqrt{\frac{${FS_MAX_TEX}\,r}{m}}$.`,
    cards: [C.umlauf],
    forces: fig,
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist die größte Bahngeschwindigkeit?',
    sym: T`v_\mathrm{max}`,
    si: vmax,
    kind: 'm/s',
    wrongs: [...fs.shown, ...rootMassSlip(o.unit, vmax, false)],
    free: true,
    hint: 'Masse in Kilogramm, am Ende die Wurzel ziehen.',
    detailed: T`$v_\mathrm{max} = \sqrt{\frac{${given(Fmax, 'N')} \cdot ${given(r, 'm')}}{${given(m, 'kg')}}} = ${fq(vmax, 'm/s')}$.`,
    cards: [C.umlauf],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, ZP_RULES.seilmax)) return null
  return {
    task: {
      ref,
      instruction: 'Kreisbewegung: größte Geschwindigkeit an der Schnur',
      note: T`${o.lay(massTex(s.mv, o.unit), radiusTex(r))} ${cap(o.cord!.nom)} reißt bei der Kraft $${FS_MAX_TEX} = ${given(Fmax, 'N')}$. Wie groß darf die Bahngeschwindigkeit $v$ höchstens sein?`,
      steps,
      cards: [C.umlauf],
      answerLabel: T`v_\mathrm{max}`,
      resultLatex: T`v_\mathrm{max} = ${fq(vmax, 'm/s')}`,
      resultForces: result(spec, vmax, o.body, { cord: o.cord }),
    },
    form: 'kr:2:seilmax',
    substance: subOf(o.id, s.mi),
  }
}

// Stufe 2: Faktorfragen (Geschwindigkeit, Radius bei gleicher Geschwindigkeit, Radius bei gleicher Umlaufzeit)
type FaktorCase = 'v' | 'r' | 'rT'
const SPEED_FACTORS: readonly (readonly [number, string])[] = [
  [2, 'doppelt'],
  [3, 'dreimal'],
  [1.5, T`$1{,}5$-mal`],
  [0.5, 'halb'],
]
const RADIUS_FACTORS: readonly (readonly [number, string])[] = [
  [2, 'doppelt'],
  [3, 'dreimal'],
  [0.5, 'halb'],
]
function faktorTask(c: Ctx, ref: TaskRef, kase: FaktorCase): PhysCalc | null {
  const s = orbitSetup(c)
  const { o, r, v } = s
  // ein Gleisbogen hat keine Umlaufzeit
  if (kase === 'rT' && o.arc) return null
  const list = kase === 'v' ? SPEED_FACTORS : RADIUS_FACTORS
  const ki = c.rng.int(0, list.length - 1)
  const [k, kw] = list[ki]
  const spec = orbitSpec(s)
  const fig = circleFigure({ spec, v, stage: 'given' })
  const FZ = FZP_TEX
  const dep =
    kase === 'v'
      ? {
          right: T`$${FZ} \sim v^2$: Die Geschwindigkeit steht im Quadrat.`,
          wrong: [
            { rule: 'phys-bew-faktor-linear', content: T`$${FZ} \sim v$: wie die Geschwindigkeit selbst.` },
            { rule: 'phys-bew-faktor-kehrwert', content: T`$${FZ} \sim \frac{1}{v^2}$: Schneller braucht weniger.` },
          ],
          detailed: T`In $${FZ} = m\,\frac{v^2}{r}$ steht $v$ im Quadrat im Zähler: Der Faktor wirkt quadriert.`,
          value: k * k,
          wrongs: [
            { rule: 'phys-bew-faktor-linear', value: k },
            { rule: 'phys-bew-faktor-kehrwert', value: 1 / (k * k) },
          ],
          change: T`die Bahngeschwindigkeit ${kw} so groß ist und der Radius gleich bleibt`,
        }
      : kase === 'r'
        ? {
            right: T`$${FZ} \sim \frac{1}{r}$: Der Radius steht im Nenner.`,
            wrong: [
              { rule: 'phys-bew-faktor-kehrwert', content: T`$${FZ} \sim r$: Größerer Kreis, mehr Kraft.` },
              { rule: 'phys-bew-faktor-quadrat', content: T`$${FZ} \sim \frac{1}{r^2}$: wie bei der Gravitation.` },
            ],
            detailed: T`In $${FZ} = m\,\frac{v^2}{r}$ steht $r$ einfach im Nenner: Bei gleicher Geschwindigkeit wirkt der Faktor umgekehrt.`,
            value: 1 / k,
            wrongs: [
              { rule: 'phys-bew-faktor-kehrwert', value: k },
              { rule: 'phys-bew-faktor-quadrat', value: 1 / (k * k) },
            ],
            change: T`der Radius ${kw} so groß ist und die Bahngeschwindigkeit gleich bleibt`,
          }
        : {
            right: T`$${FZ} = m\,\frac{4\pi^2\,r}{T^2} \sim r$ bei gleichem $T$.`,
            wrong: [
              { rule: 'phys-bew-faktor-kehrwert', content: T`$${FZ} \sim \frac{1}{r}$, wie bei gleichem $v$.` },
              { rule: 'phys-bew-faktor-quadrat', content: T`$${FZ} \sim r^2$, weil $v$ mit $r$ wächst.` },
            ],
            detailed: T`Bei gleicher Umlaufzeit ist $v = \frac{2\pi\,r}{T}$ proportional zu $r$. Eingesetzt: $${FZ} = m\,\frac{4\pi^2\,r}{T^2}$, also proportional zu $r$.`,
            value: k,
            wrongs: [
              { rule: 'phys-bew-faktor-kehrwert', value: 1 / k },
              { rule: 'phys-bew-faktor-quadrat', value: k * k },
            ],
            change: T`der Radius ${kw} so groß ist und die Umlaufzeit gleich bleibt`,
          }
  const st1 = textStep(c, {
    id: 'abhaengig',
    title: 'Wie hängt es ab?',
    question: kase === 'v' ? T`Wie hängt $${FZ}$ bei gleichem Radius von der Geschwindigkeit ab?` : kase === 'r' ? T`Wie hängt $${FZ}$ bei gleicher Geschwindigkeit vom Radius ab?` : T`Wie hängt $${FZ}$ bei gleicher Umlaufzeit $T$ vom Radius ab?`,
    right: dep.right,
    wrong: dep.wrong,
    hint: T`Schreibe $${FZ}$ mit den Größen auf, die gleich bleiben, und lies die Hochzahl ab.`,
    detailed: dep.detailed,
    cards: [C.umlauf],
    forces: fig,
    formula: false,
  })
  const vs = valueStep(c, {
    id: 'faktor',
    title: 'Faktor',
    question: 'Wie viel mal so groß ist die nötige Kraft zur Mitte dann?',
    sym: RATIO,
    si: dep.value,
    kind: 'factor',
    wrongs: dep.wrongs,
    free: true,
    hint: 'Den Faktor mit der Hochzahl der Größe in der Formel nehmen.',
    detailed: T`${dep.detailed} Also $${RATIO} = ${factorTex(dep.value)}$.`,
    cards: [C.umlauf],
  })
  const steps = [st1, vs.step]
  if (!usable(steps, c.focus, ZP_RULES.faktor)) return null
  return {
    task: {
      ref,
      instruction: 'Kreisbewegung: Faktorfrage',
      note: T`${o.lay(massTex(s.mv, o.unit), radiusTex(r))} ${speedText(v)} Wie viel mal so groß ist die nötige Kraft zur Mitte, wenn ${dep.change}?`,
      steps,
      cards: [C.umlauf],
      answerLabel: RATIO,
      resultLatex: T`${RATIO} = ${factorTex(dep.value)}`,
      resultForces: result(spec, v, o.body),
    },
    form: `kr:2:faktor:${kase}`,
    substance: subOf(o.id, ki),
  }
}

// Stufe 3: kürzeste Umlaufzeit, bevor die Schnur reißt (Ansatz, allgemein, Grenzfall, einsetzen)
function reissenTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const s = orbitSetup(c, SEIL)
  const { o, m, r } = s
  const Fmax = fmaxOf(c, s)
  const Tmin = 2 * Math.PI * Math.sqrt((m * r) / Fmax)
  const vmax = (2 * Math.PI * r) / Tmin
  const spec = orbitSpec(s, { Fmax })
  const fig = circleFigure({ spec, v: vmax, stage: 'given' })
  const tail = T`,\quad v = \frac{2\pi\,r}{T}`
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Von außen betrachtet: Welche Gleichungen gelten bei der kürzesten Umlaufzeit, bei der ${o.cord!.nom} gerade noch hält?`,
    right: T`${FS_MAX_TEX} = m\,\frac{v^2}{r}${tail}`,
    wrong: [
      { rule: 'phys-kr-2pi-vergessen', content: T`${FS_MAX_TEX} = m\,\frac{v^2}{r},\quad v = \frac{r}{T}` },
      { rule: 'phys-kr-beide-systeme', content: T`${FS_MAX_TEX} - ${FZ_TEX} = m\,\frac{v^2}{r}${tail}`, why: WHY_BOTH_OUT },
      { rule: 'phys-kr-v-statt-v2', content: T`${FS_MAX_TEX} = m\,\frac{v}{r}${tail}` },
    ],
    hint: ANSATZ_HINT,
    detailed: T`Von außen wirkt zur Mitte nur ${o.holder.words}. Bei der kürzesten Umlaufzeit ist sie gerade $${FS_MAX_TEX}$ und liefert die ganze Zentripetalkraft. In einer Runde legt ${o.body.nom} den Umfang $2\pi\,r$ zurück.`,
    cards: [C.umlauf],
    forces: fig,
  })
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein: Wie groß ist die kürzeste Umlaufzeit $T_\mathrm{min}$?`,
    right: { tex: T`T_\mathrm{min} = 2\pi\,\sqrt{\frac{m\,r}{${FS_MAX_TEX}}}`, f: () => Tmin },
    alts: [
      { rule: 'phys-kr-2pi-vergessen', tex: T`T_\mathrm{min} = \sqrt{\frac{m\,r}{${FS_MAX_TEX}}}`, f: () => Math.sqrt((m * r) / Fmax) },
      { rule: 'phys-bew-wurzel-vergessen', tex: T`T_\mathrm{min} = 2\pi\,\frac{m\,r}{${FS_MAX_TEX}}`, f: () => (2 * Math.PI * m * r) / Fmax },
      { rule: 'phys-kr-kehrwert', tex: T`T_\mathrm{min} = 2\pi\,\sqrt{\frac{${FS_MAX_TEX}}{m\,r}}`, f: () => 2 * Math.PI * Math.sqrt(Fmax / (m * r)) },
    ],
    hint: T`Setze $v = \frac{2\pi\,r}{T}$ ein: $${FS_MAX_TEX} = m\,\frac{4\pi^2\,r}{T^2}$, dann nach $T$ umstellen.`,
    detailed: T`Eingesetzt: $${FS_MAX_TEX} = m\,\frac{4\pi^2\,r^2}{T^2\,r} = m\,\frac{4\pi^2\,r}{T^2}$. Nach $T^2$ umgestellt und die Wurzel gezogen: $T_\mathrm{min} = 2\pi\,\sqrt{\frac{m\,r}{${FS_MAX_TEX}}}$.`,
    cards: [C.umlauf],
  })
  const st3 = grenzStep(
    c,
    {
      question: 'Prüfe die allgemeine Lösung: Was folgt, wenn die Masse viermal so groß ist und Radius und Reißkraft gleich bleiben?',
      right: 'Die kürzeste Umlaufzeit wird doppelt so lang: Die Masse steht unter der Wurzel.',
      wrong: ['Die kürzeste Umlaufzeit wird viermal so lang: Die Masse steht im Zähler.', 'Die kürzeste Umlaufzeit bleibt gleich: Die Masse kürzt sich heraus.', 'Die kürzeste Umlaufzeit wird halb so lang: Mehr Masse kreist schneller.'],
      detailed: T`Die Masse steht im Zähler unter der Wurzel: Viermal so viel Masse gibt $\sqrt{4} = 2$-mal so lange Runden. Das passt: Ein schwererer Körper braucht bei gleicher Geschwindigkeit mehr Kraft, also muss er langsamer kreisen.`,
    },
    C.umlauf,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie lange dauert eine Runde mindestens?',
    sym: T`T_\mathrm{min}`,
    si: Tmin,
    kind: 's',
    wrongs: [...fs.shown, ...rootMassSlip(o.unit, Tmin, true)],
    free: true,
    hint: 'Masse in Kilogramm.',
    detailed: T`$T_\mathrm{min} = 2\pi\,\sqrt{\frac{${given(m, 'kg')} \cdot ${given(r, 'm')}}{${given(Fmax, 'N')}}} = ${fq(Tmin, 's')}$.`,
    cards: [C.umlauf],
  })
  const steps = [st1, fs.step, st3, vs.step]
  if (!usable(steps, c.focus, ZP_RULES.reissen)) return null
  return {
    task: {
      ref,
      instruction: 'Kreisbewegung: kürzeste Umlaufzeit',
      note: T`${o.lay(massTex(s.mv, o.unit), radiusTex(r))} ${cap(o.cord!.nom)} reißt bei der Kraft $${FS_MAX_TEX} = ${given(Fmax, 'N')}$. Wie lange muss eine Runde mindestens dauern, damit ${o.cord!.nom} nicht reißt?`,
      steps,
      cards: [C.umlauf],
      answerLabel: T`T_\mathrm{min}`,
      resultLatex: T`T_\mathrm{min} = ${fq(Tmin, 's')}`,
      resultForces: result(spec, vmax, o.body, { cord: o.cord }),
    },
    form: 'kr:3:reissen',
    substance: subOf(o.id, s.mi),
  }
}

// Stufe 3: Person im Karussell, mitbewegt betrachtet (Drehzahl in U/min)
type Ride = {
  readonly id: string
  readonly who: Noun
  readonly masses: readonly number[]
  readonly radii: readonly number[]
  readonly rpm: readonly number[]
  readonly holder: Noun
  readonly lay: (m: string, r: string, n: string) => string
}
const RIDES: readonly Ride[] = [
  {
    id: 'karussell',
    who: das('Kind', 'Kindes'),
    masses: [22, 28, 35],
    radii: [1.5, 2, 2.5],
    rpm: [8, 10, 12, 15],
    holder: der('Haltegriff'),
    lay: (m, r, n) => `Ein Kind mit ${m} hält sich auf einem Karussell an einem Haltegriff fest, im Abstand ${r} von der Achse. Das Karussell dreht sich mit ${n}.`,
  },
  {
    id: 'rotor',
    who: die('Besucherin'),
    masses: [55, 62, 70],
    radii: [2.0, 2.3, 2.5],
    rpm: [25, 28, 30, 33],
    holder: die('Wand'),
    lay: (m, r, n) => `In einem Rotor auf dem Jahrmarkt steht eine Besucherin mit ${m} an der Wand einer Trommel, im Abstand ${r} von der Achse. Die Trommel dreht sich mit ${n}.`,
  },
  {
    id: 'zentrifuge',
    who: die('Astronautin'),
    masses: [58, 65, 72],
    radii: [7, 8, 9],
    rpm: [18, 22, 26],
    holder: die('Rückenlehne'),
    lay: (m, r, n) => `Eine Astronautin mit ${m} trainiert in einer Zentrifuge, ihr Sitz ist ${r} von der Achse entfernt. Die Zentrifuge dreht sich mit ${n}.`,
  },
]

function mitbewegtTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const rd = c.rng.pick(RIDES)
  const mi = c.rng.int(0, rd.masses.length - 1)
  const m = rd.masses[mi]
  const r = c.rng.pick(rd.radii)
  const nMin = c.rng.pick(rd.rpm)
  const n = nMin / 60
  const v = 2 * Math.PI * r * n
  const F = (m * v * v) / r
  const u = forceKind(F)
  const spec: CircleSpec = { scene: 'scheibe', m, r, forceTex: 'F', forceWords: `die Kraft ${rd.holder.gen}`, body: rd.who.nom, ...(u === 'kN' ? { kN: true } : {}) }
  const fig = circleFigure({ spec, v, stage: 'given' })
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz mitbewegt',
    question: T`Mitbewegt ruht ${rd.who.nom}. Was gilt dort für die Kraft $F$ ${rd.holder.gen}?`,
    right: T`$F = ${FZ_TEX}$: Die Zentrifugalkraft nach außen hält $F$ das Gleichgewicht.`,
    wrong: [
      { rule: 'phys-kr-beide-systeme', content: T`$F = ${FZ_TEX} + m\,${AR_TEX}$: $F$ muss zusätzlich zur Mitte beschleunigen.`, why: WHY_BOTH_IN },
      { rule: 'phys-kr-gegenkraft', content: T`$F = ${FZ_TEX}$ nach dem 3. Axiom: $${FZ_TEX}$ ist die Gegenkraft zu $F$.`, why: WHY_REACTION },
    ],
    hint: 'Mitbewegt ist der Körper in Ruhe; die Trägheitskraft gehört dort dazu, eine Beschleunigung gibt es nicht.',
    detailed: T`Mitbewegt betrachtet ruht ${rd.who.nom}: Die Summe der Kräfte ist $0$. Nach innen wirkt $F$, nach außen die Zentrifugalkraft $${FZ_TEX} = m\,\frac{v^2}{r}$ als Trägheitskraft. Sie ist keine Gegenkraft nach dem 3. Axiom: Die Gegenkraft zu $F$ wirkt auf ${rd.holder.acc}, nicht auf ${rd.who.acc}.`,
    cards: [C.zentrifugal],
    forces: fig,
    formula: false,
  })
  const vStep = valueStep(c, {
    id: 'geschwindigkeit',
    title: 'Bahngeschwindigkeit',
    question: 'Wie groß ist die Bahngeschwindigkeit $v$?',
    sym: 'v',
    si: v,
    kind: 'm/s',
    wrongs: [
      { rule: 'phys-kr-2pi-vergessen', value: r * n },
      { rule: 'phys-kr-drehzahl-minuten', value: 2 * Math.PI * r * nMin },
    ],
    hint: T`Drehzahl erst in Umdrehungen pro Sekunde, dann $v = 2\pi\,r\,n$.`,
    detailed: T`$n = ${given(nMin, 'U/min')} = ${numLatex(n)}\,\mathrm{\tfrac{1}{s}}$, in jeder Umdrehung ein Umfang $2\pi\,r$: $v = 2\pi\,r\,n = ${fq(v, 'm/s')}$.`,
    cards: [C.umlauf],
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Kraft',
    question: T`Wie groß ist die Kraft $F$ ${rd.holder.gen}?`,
    sym: 'F',
    si: F,
    kind: u,
    wrongs: [{ rule: 'phys-kr-beide-systeme', value: 2 * F }, { rule: 'phys-kr-v-statt-v2', value: (m * v) / r }, ...vStep.kept.map((w) => ({ rule: w.rule, value: (m * w.value * w.value) / r }))],
    free: true,
    hint: T`$F = ${FZ_TEX} = m\,\frac{v^2}{r}$ mit der Geschwindigkeit von eben.`,
    detailed: T`$F = ${FZ_TEX} = m\,\frac{v^2}{r} = ${given(m, 'kg')} \cdot \frac{(${numLatex(v)}\,\mathrm{m/s})^2}{${given(r, 'm')}} = ${fq(F, u)}$, etwa das $${plainLatex(sig3(F / (m * G)), 2)}$-Fache der Gewichtskraft.`,
    cards: [C.zentrifugal],
  })
  const steps = [st1, vStep.step, vs.step]
  if (!usable(steps, c.focus, ZP_RULES.mitbewegt)) return null
  return {
    task: {
      ref,
      instruction: 'Kreisbewegung mitbewegt: Zentrifugalkraft',
      note: T`${rd.lay(massTex(m, 'kg'), T`$r = ${given(r, 'm')}$`, T`$n = ${given(nMin, 'U/min')}$`)} Wie groß ist die Kraft $F$, mit der ${rd.holder.nom} ${rd.who.acc} hält?`,
      steps,
      cards: [C.zentrifugal],
      answerLabel: 'F',
      resultLatex: T`F = ${fq(F, u)}`,
      resultForces: result(spec, v, rd.who, { rpm: true }),
    },
    form: 'kr:3:mitbewegt',
    substance: subOf(rd.id, mi),
  }
}

function zpTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = ZP_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => ZP_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as ZpVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as ZpVariant
  switch (variant) {
    case 'beschleunigung':
      return attempt(() => beschleunigungTask(c, ref))
    case 'kraft':
      return attempt(() => kraftTask(c, ref))
    case 'umlauf': {
      const ask = focus === 'phys-kb-masse-nicht-kg' ? 'f' : rng.pick(['a', 'f'] as const)
      return attempt(() => umlaufTask(c, ref, ask, focus === 'phys-kr-durchmesser'))
    }
    case 'seilmax':
      return attempt(() => seilmaxTask(c, ref))
    case 'faktor': {
      const kase: FaktorCase = focus === 'phys-bew-faktor-linear' ? 'v' : focus === 'phys-bew-faktor-quadrat' ? rng.pick(['r', 'rT'] as const) : rng.pick(['v', 'r', 'rT'] as const)
      return attempt(() => faktorTask(c, ref, kase))
    }
    case 'reissen':
      return attempt(() => reissenTask(c, ref))
    case 'mitbewegt':
      return attempt(() => mitbewegtTask(c, ref))
  }
}

// ================================================================ Rechenart „kurve“ (Haftreibung liefert die Kraft zur Mitte)

type KvVariant = 'fahrgast' | 'haftkraft' | 'vmax' | 'radius' | 'mu' | 'scheibe' | 'nass'
const KV_VARIANTS: Readonly<Record<1 | 2 | 3, readonly KvVariant[]>> = {
  1: ['fahrgast', 'haftkraft'],
  2: ['vmax', 'radius', 'mu'],
  3: ['scheibe', 'nass'],
}
const KV_RULES: Readonly<Record<KvVariant, readonly string[]>> = {
  fahrgast: ['phys-kr-zentrifugal-innen', 'phys-kr-tangential', 'phys-kr-v-statt-v2', 'phys-kr-mal-r', 'phys-kr-kehrwert'],
  haftkraft: ['phys-kr-nach-aussen', 'phys-kr-gewicht', 'phys-kr-tangential', 'phys-kr-unbeschleunigt', 'phys-kr-v-statt-v2', 'phys-kr-mal-r', 'phys-kr-kehrwert', 'phys-kb-masse-nicht-kg'],
  vmax: ['phys-rol-gleit-statt-haft', 'phys-rb-mu-vergessen', 'phys-kr-beide-systeme', 'phys-bew-wurzel-vergessen', 'phys-kr-masse-nicht-gekuerzt', 'phys-kr-mal-r'],
  radius: ['phys-kr-v-statt-v2', 'phys-kr-wie-bremsweg', 'phys-kr-kehrwert', 'phys-bew-nicht-umgerechnet'],
  mu: ['phys-kr-v-statt-v2', 'phys-kr-kehrwert', 'phys-kr-mal-r', 'phys-bew-nicht-umgerechnet'],
  scheibe: ['phys-kr-2pi-vergessen', 'phys-rol-gleit-statt-haft', 'phys-kr-beide-systeme', 'phys-bew-wurzel-vergessen', 'phys-kr-kehrwert', 'phys-kr-v-statt-v2', 'phys-kb-grenzfall', 'phys-kr-drehzahl-minuten'],
  nass: ['phys-rb-mu-vergessen', 'phys-bew-wurzel-vergessen', 'phys-kr-masse-nicht-gekuerzt', 'phys-bew-faktor-linear', 'phys-bew-faktor-kehrwert', 'phys-bew-faktor-quadrat', 'phys-kb-grenzfall'],
}
export const KV_LEVEL_RULES = levelRules(KV_VARIANTS, KV_RULES)

type Road = { readonly id: string; readonly on: string; readonly muH: number; readonly muG: number }
const TROCKEN: Road = { id: 'trocken', on: 'auf trockenem Asphalt', muH: 0.8, muG: 0.6 }
const NASS: Road = { id: 'nass', on: 'auf nasser Fahrbahn', muH: 0.5, muG: 0.35 }
const SCHNEE: Road = { id: 'schnee', on: 'auf festgefahrenem Schnee', muH: 0.25, muG: 0.15 }
const EIS: Road = { id: 'eis', on: 'auf Glatteis', muH: 0.1, muG: 0.05 }
const KART: Road = { id: 'kart', on: 'auf der Kartbahn', muH: 1.1, muG: 0.9 }
type Occupant = { readonly n: Noun; readonly masses: readonly number[] }
// Fahrzeuge in Kurven: Masse, Radien in m, Geschwindigkeiten in km/h (Vertiefung, Klausurniveau) und m/s (Grundlagen), Fahrbahnen
// (die erste ist die griffigste), Insassen für die Zentrifugalkraft
type Vehicle = {
  readonly id: string
  readonly the: Noun
  readonly in: string
  readonly unit: MassUnit
  readonly masses: readonly number[]
  readonly radii: readonly number[]
  readonly kmh: readonly number[]
  readonly ms: readonly number[]
  readonly roads: readonly Road[]
  readonly riders: readonly Occupant[]
}
const VEHICLES: readonly Vehicle[] = [
  {
    id: 'auto',
    the: das('Auto'),
    in: 'im Auto',
    unit: 'kg',
    masses: [1150, 1300, 1450, 1600],
    radii: [30, 45, 60, 80],
    kmh: [40, 50, 60, 70],
    ms: [8, 10, 12, 14],
    roads: [TROCKEN, NASS, SCHNEE, EIS],
    riders: [
      { n: die('Beifahrerin'), masses: [55, 62, 70] },
      { n: der('Fahrer'), masses: [72, 80, 88] },
    ],
  },
  {
    id: 'lieferwagen',
    the: der('Lieferwagen'),
    in: 'im Lieferwagen',
    unit: 'kg',
    masses: [2400, 2800, 3200],
    radii: [25, 40, 60],
    kmh: [30, 40, 50],
    ms: [7, 9, 11],
    roads: [TROCKEN, NASS, SCHNEE],
    riders: [{ n: die('Fahrerin'), masses: [58, 64, 71] }],
  },
  {
    id: 'bus',
    the: der('Bus', 'Busses'),
    in: 'im Bus',
    unit: 't',
    masses: [12, 15, 18],
    radii: [30, 40, 50],
    kmh: [25, 30, 40],
    ms: [6, 8, 10],
    roads: [TROCKEN, NASS],
    riders: [
      { n: der('Fahrgast', 'Fahrgasts'), masses: [65, 75, 85] },
      { n: die('Fahrgästin'), masses: [52, 60, 68] },
    ],
  },
  {
    id: 'rad',
    the: die('Radfahrerin'),
    in: 'auf dem Rad',
    unit: 'kg',
    masses: [70, 78, 86],
    radii: [6, 8, 10, 12],
    kmh: [15, 18, 20, 25],
    ms: [4, 5, 6],
    roads: [TROCKEN, NASS],
    riders: [],
  },
  {
    id: 'kart',
    the: das('Kart'),
    in: 'im Kart',
    unit: 'kg',
    masses: [160, 180, 200],
    radii: [10, 12, 15],
    kmh: [30, 35, 40],
    ms: [7, 8, 9],
    roads: [KART],
    riders: [],
  },
  {
    id: 'lkw',
    the: der('Lkw', 'Lkw'),
    in: 'im Lkw',
    unit: 't',
    masses: [18, 26, 34],
    radii: [40, 60, 80],
    kmh: [30, 40, 50],
    ms: [7, 9, 11],
    roads: [TROCKEN, NASS, SCHNEE],
    riders: [{ n: der('Fahrer'), masses: [75, 85, 95] }],
  },
]
const vehicleSpec = (vh: Vehicle, m: number, r: number, extra: Partial<CircleSpec> = {}): CircleSpec => ({ scene: 'kurve', m, r, forceTex: FRH_TEX, forceWords: 'die Haftreibung', body: vh.the.nom, ...extra })
const curveText = (r: number) => T`durch eine Kurve mit dem Radius $r = ${given(r, 'm')}$`

// Stufe 1: Zentrifugalkraft auf einen Fahrgast, im Fahrzeug betrachtet
function fahrgastTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const vh = c.rng.pick(VEHICLES.filter((x) => x.riders.length > 0))
  const ri = c.rng.int(0, vh.riders.length - 1)
  const rider = vh.riders[ri]
  const m = c.rng.pick(rider.masses)
  const v = c.rng.pick(vh.ms)
  const r = c.rng.pick(vh.radii)
  // glaubhaft: höchstens etwa 0,7 g quer
  if ((v * v) / r > 7) return null
  const F = (m * v * v) / r
  const spec: CircleSpec = { scene: 'kurve', m, r, forceTex: 'F', forceWords: 'die Kraft von Sitz und Tür', body: rider.n.nom }
  const fig = circleFigure({ spec, v, stage: 'given' })
  const st1 = textStep(c, {
    id: 'richtung',
    title: 'Richtung der Zentrifugalkraft',
    question: `${cap(vh.in)} betrachtet: In welche Richtung zeigt die Zentrifugalkraft auf ${rider.n.acc}?`,
    right: 'Nach außen, von der Kurvenmitte weg.',
    wrong: [
      { rule: 'phys-kr-zentrifugal-innen', content: 'Nach innen, zur Kurvenmitte hin.', why: WHY_FZ_IN },
      { rule: 'phys-kr-tangential', content: 'Nach vorn, in Fahrtrichtung.', why: WHY_FZ_ALONG },
    ],
    hint: 'Die Zentrifugalkraft ist eine Trägheitskraft: Sie zeigt gegen die Zentripetalbeschleunigung.',
    detailed: `Die Zentripetalbeschleunigung zeigt zur Kurvenmitte. Die Trägheitskraft zeigt entgegen, also nach außen: Darum wird man in der Kurve gegen die äußere Tür gedrückt.`,
    cards: [C.zentrifugal],
    forces: fig,
    formula: false,
  })
  const fs = forceFormula(c, {
    sym: FZ_TEX,
    m,
    v,
    r,
    question: T`Welche Formel gilt für den Betrag der Zentrifugalkraft $${FZ_TEX}$?`,
    card: C.zentrifugal,
    detailed: T`Die Zentrifugalkraft ist so groß wie die Zentripetalkraft, nur nach außen gerichtet: $${FZ_TEX} = m\,\frac{v^2}{r}$.`,
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Zentrifugalkraft $${FZ_TEX}$?`,
    sym: FZ_TEX,
    si: F,
    kind: 'N',
    wrongs: fs.shown,
    free: true,
    hint: 'Erst die Geschwindigkeit quadrieren, dann durch den Radius teilen.',
    detailed: T`$${FZ_TEX} = m\,\frac{v^2}{r} = ${given(m, 'kg')} \cdot \frac{(${given(v, 'm/s')})^2}{${given(r, 'm')}} = ${fq(F, 'N')}$. Sitz und Tür halten der Zentrifugalkraft auf ${rider.n.acc} mit einer gleich großen Kraft das Gleichgewicht.`,
    cards: [C.zentrifugal],
  })
  const steps = [st1, fs.step, vs.step]
  if (!usable(steps, c.focus, KV_RULES.fahrgast)) return null
  return {
    task: {
      ref,
      instruction: 'Kurve: Zentrifugalkraft auf einen Fahrgast',
      note: T`${cap(vh.the.ind)} fährt mit $v = ${given(v, 'm/s')}$ ${curveText(r)}. ${cap(vh.in)} sitzt ${rider.n.ind} mit ${massTex(m, 'kg')}. Wie groß ist die Zentrifugalkraft $${FZ_TEX}$ auf ${rider.n.acc}, ${vh.in} betrachtet?`,
      steps,
      cards: [C.zentrifugal],
      answerLabel: FZ_TEX,
      resultLatex: T`${FZ_TEX} = ${fq(F, 'N')}`,
      resultForces: result(spec, v, rider.n, { intro: `Das Bild zeigt ${vh.the.acc}, die Kräfte wirken auf ${rider.n.acc}. ` }),
    },
    form: 'kr-k:1:fahrgast',
    substance: `${vh.id}-${ri}-${rider.masses.indexOf(m)}`,
  }
}

// Stufe 1: Haftreibung, die das Fahrzeug auf der Kurve hält
function haftkraftTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const vh = c.rng.pick(VEHICLES)
  const mi = c.rng.int(0, vh.masses.length - 1)
  const mv = vh.masses[mi]
  const m = mv * UNIT_KG[vh.unit]
  const v = c.rng.pick(vh.ms)
  const r = c.rng.pick(vh.radii)
  if ((v * v) / r > 0.85 * vh.roads[0].muH * G) return null
  const F = (m * v * v) / r
  const u = forceKind(F)
  const spec = vehicleSpec(vh, m, r, u === 'kN' ? { kN: true } : {})
  const fig = circleFigure({ spec, v, stage: 'given' })
  const st1 = holderStep(c, vh.the, HAFT, fig, C.zentripetal, 'Die Normalkraft der Straße.')
  const fs = forceFormula(c, {
    sym: FRH_TEX,
    m,
    v,
    r,
    question: T`Welche Formel gilt für die Haftreibungskraft $${FRH_TEX}$, die ${vh.the.acc} auf der Kurve hält?`,
    card: C.kurve,
    detailed: T`Die Haftreibung ist die einzige waagerechte Kraft zur Mitte. Sie liefert die ganze Zentripetalkraft: $${FRH_TEX} = m\,\frac{v^2}{r}$.`,
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die Haftreibungskraft $${FRH_TEX}$?`,
    sym: FRH_TEX,
    si: F,
    kind: u,
    wrongs: [...fs.shown, ...massSlip(vh.unit, F)],
    free: true,
    hint: 'Masse in Kilogramm.',
    detailed: T`$${FRH_TEX} = m\,\frac{v^2}{r} = ${given(m, 'kg')} \cdot \frac{(${given(v, 'm/s')})^2}{${given(r, 'm')}} = ${fq(F, u)}$, zur Kurvenmitte.`,
    cards: [C.kurve],
  })
  const steps = [st1, fs.step, vs.step]
  if (!usable(steps, c.focus, KV_RULES.haftkraft)) return null
  return {
    task: {
      ref,
      instruction: 'Kurve: Haftreibung als Kraft zur Mitte',
      note: T`${cap(vh.the.ind)} mit ${massTex(mv, vh.unit)} fährt mit $v = ${given(v, 'm/s')}$ ${curveText(r)}. Wie groß ist die Haftreibungskraft $${FRH_TEX}$ zwischen Reifen und Straße, die ${vh.the.acc} auf der Kurve hält?`,
      steps,
      cards: [C.zentripetal, C.kurve],
      answerLabel: FRH_TEX,
      resultLatex: T`${FRH_TEX} = ${fq(F, u)}`,
      resultForces: result(spec, v, vh.the),
    },
    form: 'kr-k:1:haftkraft',
    substance: subOf(vh.id, mi),
  }
}

// Haftreibungszahl und Gleitreibungszahl im Text
const muText = (road: Road, withG = true) => (withG ? T`Die Haftreibungszahl ist $${MU_H} = ${plainLatex(road.muH)}$, die Gleitreibungszahl $${MU_G} = ${plainLatex(road.muG)}$.` : T`Die Haftreibungszahl ist $${MU_H} = ${plainLatex(road.muH)}$.`)

// Stufe 2: größte Geschwindigkeit in einer Kurve
function vmaxTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const vh = c.rng.pick(VEHICLES)
  const road = c.rng.pick(vh.roads)
  const mi = c.rng.int(0, vh.masses.length - 1)
  const mv = vh.masses[mi]
  const m = mv * UNIT_KG[vh.unit]
  const r = c.rng.pick(vh.radii)
  const v = Math.sqrt(road.muH * G * r)
  if (v * 3.6 < 10 || v * 3.6 > 160) return null
  const spec = vehicleSpec(vh, m, r, { muH: road.muH, muG: road.muG, ...(m * road.muH * G >= 1e4 ? { kN: true } : {}) })
  const fig = circleFigure({ spec, v, stage: 'given' })
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Welche Bedingung gilt bei der größten Geschwindigkeit, bei der ${vh.the.nom} gerade nicht rutscht?`,
    right: T`m\,\frac{v^2}{r} = ${MU_H}\,m\,g`,
    wrong: [
      { rule: 'phys-rol-gleit-statt-haft', content: T`m\,\frac{v^2}{r} = ${MU_G}\,m\,g` },
      { rule: 'phys-rb-mu-vergessen', content: T`m\,\frac{v^2}{r} = m\,g` },
      { rule: 'phys-kr-beide-systeme', content: T`m\,\frac{v^2}{r} + ${FZ_TEX} = ${MU_H}\,m\,g`, why: WHY_BOTH_OUT },
    ],
    hint: 'Die nötige Kraft zur Mitte darf höchstens so groß werden wie die größte Haftreibung.',
    detailed: T`Die Räder rollen, die Reifen haften auf der Straße: Zur Mitte kann die Haftreibung höchstens $${MU_H}\,m\,g$ liefern. Bei der größten Geschwindigkeit braucht es genau so viel.`,
    cards: [C.kurve],
    forces: fig,
  })
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein: Wie groß ist die größte Geschwindigkeit $v_\mathrm{max}$?`,
    right: { tex: T`v_\mathrm{max} = \sqrt{${MU_H}\,g\,r}`, f: () => v },
    alts: [
      { rule: 'phys-bew-wurzel-vergessen', tex: T`v_\mathrm{max} = ${MU_H}\,g\,r`, f: () => road.muH * G * r },
      { rule: 'phys-rol-gleit-statt-haft', tex: T`v_\mathrm{max} = \sqrt{${MU_G}\,g\,r}`, f: () => Math.sqrt(road.muG * G * r) },
      { rule: 'phys-kr-masse-nicht-gekuerzt', tex: T`v_\mathrm{max} = \sqrt{${MU_H}\,m\,g\,r}`, f: () => Math.sqrt(road.muH * m * G * r) },
      { rule: 'phys-kr-mal-r', tex: T`v_\mathrm{max} = \sqrt{\frac{${MU_H}\,g}{r}}`, f: () => Math.sqrt((road.muH * G) / r) },
    ],
    hint: T`Teile durch $m$, multipliziere mit $r$ und ziehe die Wurzel.`,
    detailed: T`Die Masse kürzt sich: $\frac{v^2}{r} = ${MU_H}\,g$, also $v_\mathrm{max} = \sqrt{${MU_H}\,g\,r}$.`,
    cards: [C.kurve],
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist die größte Geschwindigkeit in $\mathrm{km/h}$?`,
    sym: T`v_\mathrm{max}`,
    si: v,
    kind: 'km/h',
    wrongs: fs.shown,
    free: true,
    hint: T`Erst in $\mathrm{m/s}$ ausrechnen, dann mal 3,6.`,
    detailed: T`$v_\mathrm{max} = \sqrt{${plainLatex(road.muH)} \cdot 9{,}81\,\mathrm{m/s^2} \cdot ${given(r, 'm')}} = ${fq(v, 'm/s')} = ${fq(v, 'km/h')}$.`,
    cards: [C.kurve],
  })
  const steps = [st1, fs.step, vs.step]
  if (!usable(steps, c.focus, KV_RULES.vmax)) return null
  return {
    task: {
      ref,
      instruction: 'Kurve: größte Geschwindigkeit',
      note: T`${cap(vh.the.ind)} mit ${massTex(mv, vh.unit)} fährt ${road.on} ${curveText(r)}. ${muText(road)} ${G_TEXT} Mit wie viel $\mathrm{km/h}$ darf ${vh.the.nom} höchstens fahren, ohne zu rutschen?`,
      steps,
      cards: [C.kurve],
      answerLabel: T`v_\mathrm{max}`,
      resultLatex: T`v_\mathrm{max} = ${fq(v, 'km/h')}`,
      resultForces: result(spec, v, vh.the, { kmh: true }),
    },
    form: 'kr-k:2:vmax',
    substance: subOf(vh.id, vh.roads.indexOf(road)),
  }
}

// Stufe 2: kleinster Radius bei gegebener Geschwindigkeit (km/h)
function radiusTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const vh = c.rng.pick(VEHICLES)
  const road = c.rng.pick(vh.roads)
  const mi = c.rng.int(0, vh.masses.length - 1)
  const mv = vh.masses[mi]
  const m = mv * UNIT_KG[vh.unit]
  const ki = c.rng.int(0, vh.kmh.length - 1)
  const vk = vh.kmh[ki]
  const v = vk / 3.6
  const r = (v * v) / (road.muH * G)
  if (r < 8 || r > 500) return null
  const spec = vehicleSpec(vh, m, r, { muH: road.muH, muG: road.muG, ...(m * road.muH * G >= 1e4 ? { kN: true } : {}) })
  const fig = circleFigure({ spec, v, stage: 'given' })
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für den kleinsten Radius $r_\mathrm{min}$?`,
    right: { tex: T`r_\mathrm{min} = \frac{v^2}{${MU_H}\,g}`, f: () => r },
    alts: [
      { rule: 'phys-kr-v-statt-v2', tex: T`r_\mathrm{min} = \frac{v}{${MU_H}\,g}`, f: () => v / (road.muH * G) },
      { rule: 'phys-kr-wie-bremsweg', tex: T`r_\mathrm{min} = \frac{v^2}{2\,${MU_H}\,g}`, f: () => (v * v) / (2 * road.muH * G) },
      { rule: 'phys-kr-kehrwert', tex: T`r_\mathrm{min} = \frac{${MU_H}\,g}{v^2}`, f: () => (road.muH * G) / (v * v) },
    ],
    hint: T`Ansatz $m\,\frac{v^2}{r} = ${MU_H}\,m\,g$, dann nach $r$ umstellen.`,
    detailed: T`In einer engeren Kurve braucht es mehr Kraft zur Mitte. Der kleinste Radius gehört zur größten Haftreibung: $m\,\frac{v^2}{r_\mathrm{min}} = ${MU_H}\,m\,g$, also $r_\mathrm{min} = \frac{v^2}{${MU_H}\,g}$.`,
    cards: [C.kurve],
    forces: fig,
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß ist der kleinste Radius?',
    sym: T`r_\mathrm{min}`,
    si: r,
    kind: 'm',
    wrongs: [...fs.shown, { rule: 'phys-bew-nicht-umgerechnet', value: (vk * vk) / (road.muH * G) }],
    free: true,
    hint: T`Geschwindigkeit erst in $\mathrm{m/s}$ umrechnen.`,
    detailed: T`$v = ${given(vk, 'km/h')} = ${numLatex(v)}\,\mathrm{m/s}$, $r_\mathrm{min} = \frac{(${numLatex(v)}\,\mathrm{m/s})^2}{${plainLatex(road.muH)} \cdot 9{,}81\,\mathrm{m/s^2}} = ${fq(r, 'm')}$.`,
    cards: [C.kurve],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, KV_RULES.radius)) return null
  return {
    task: {
      ref,
      instruction: 'Kurve: kleinster Radius',
      note: T`${cap(vh.the.ind)} mit ${massTex(mv, vh.unit)} fährt mit $v = ${given(vk, 'km/h')}$ ${road.on}. ${muText(road, false)} ${G_TEXT} Welchen Radius muss eine Kurve mindestens haben, damit ${vh.the.nom} darin nicht rutscht?`,
      steps,
      cards: [C.kurve],
      answerLabel: T`r_\mathrm{min}`,
      resultLatex: T`r_\mathrm{min} = ${fq(r, 'm')}`,
      resultForces: result(spec, v, vh.the, { kmh: true }),
    },
    form: 'kr-k:2:radius',
    substance: subOf(vh.id, ki),
  }
}

// Stufe 2: nötige Haftreibungszahl
function muTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const vh = c.rng.pick(VEHICLES)
  const mi = c.rng.int(0, vh.masses.length - 1)
  const mv = vh.masses[mi]
  const m = mv * UNIT_KG[vh.unit]
  const ki = c.rng.int(0, vh.kmh.length - 1)
  const vk = vh.kmh[ki]
  const v = vk / 3.6
  const r = c.rng.pick(vh.radii)
  const mu = (v * v) / (G * r)
  if (mu < 0.12 || mu > 1.0) return null
  const spec = vehicleSpec(vh, m, r, { muH: mu, ...(m * mu * G >= 1e4 ? { kN: true } : {}) })
  const fig = circleFigure({ spec, v, stage: 'given' })
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Formel',
    question: T`Welche Formel gilt für die kleinste nötige Haftreibungszahl $${MU_MIN}$?`,
    right: { tex: T`${MU_MIN} = \frac{v^2}{g\,r}`, f: () => mu },
    alts: [
      { rule: 'phys-kr-v-statt-v2', tex: T`${MU_MIN} = \frac{v}{g\,r}`, f: () => v / (G * r) },
      { rule: 'phys-kr-kehrwert', tex: T`${MU_MIN} = \frac{g\,r}{v^2}`, f: () => (G * r) / (v * v) },
      { rule: 'phys-kr-mal-r', tex: T`${MU_MIN} = \frac{v^2\,r}{g}`, f: () => (v * v * r) / G },
    ],
    hint: T`Ansatz $m\,\frac{v^2}{r} = ${MU_H}\,m\,g$, dann nach $${MU_H}$ umstellen.`,
    detailed: T`Die Haftreibung muss die ganze Zentripetalkraft liefern: $${MU_H}\,m\,g \ge m\,\frac{v^2}{r}$. Die Masse kürzt sich, also $${MU_MIN} = \frac{v^2}{g\,r}$.`,
    cards: [C.kurve],
    forces: fig,
  })
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: 'Setze ein: Wie groß muss die Haftreibungszahl mindestens sein?',
    sym: MU_MIN,
    si: mu,
    kind: 'factor',
    wrongs: [...fs.shown, { rule: 'phys-bew-nicht-umgerechnet', value: (vk * vk) / (G * r) }],
    free: true,
    hint: T`Geschwindigkeit erst in $\mathrm{m/s}$ umrechnen; eine Reibungszahl hat keine Einheit.`,
    detailed: T`$v = ${given(vk, 'km/h')} = ${numLatex(v)}\,\mathrm{m/s}$, $${MU_MIN} = \frac{(${numLatex(v)}\,\mathrm{m/s})^2}{9{,}81\,\mathrm{m/s^2} \cdot ${given(r, 'm')}} = ${factorTex(mu)}$.`,
    cards: [C.kurve],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, KV_RULES.mu)) return null
  return {
    task: {
      ref,
      instruction: 'Kurve: nötige Haftreibungszahl',
      note: T`${cap(vh.the.ind)} mit ${massTex(mv, vh.unit)} fährt mit $v = ${given(vk, 'km/h')}$ ${curveText(r)}. ${G_TEXT} Wie groß muss die Haftreibungszahl zwischen Reifen und Straße mindestens sein, damit ${vh.the.nom} nicht rutscht?`,
      steps,
      cards: [C.kurve],
      answerLabel: MU_MIN,
      resultLatex: T`${MU_MIN} = ${factorTex(mu)}`,
      resultForces: result(spec, v, vh.the, { kmh: true }),
    },
    form: 'kr-k:2:mu',
    substance: subOf(vh.id, ki),
  }
}

// Stufe 3: Körper auf einer Drehscheibe (größte Drehzahl bzw. größter Abstand)
type Disk = {
  readonly id: string
  readonly thing: Noun
  readonly plate: Noun
  readonly on: string
  readonly mus: readonly (readonly [number, number])[]
  readonly radii: readonly number[]
  readonly rpm: readonly number[]
  readonly unit: MassUnit
  readonly masses: readonly number[]
  // größter Abstand von der Achse auf der Scheibe in m
  readonly edge: number
}
const DISKS: readonly Disk[] = [
  { id: 'muenze', thing: die('Münze'), plate: die('Drehscheibe'), on: 'auf einer Drehscheibe mit einstellbarer Drehzahl im Praktikum', mus: [[0.4, 0.3], [0.5, 0.4], [0.35, 0.25]], radii: [0.1, 0.15, 0.2, 0.25], rpm: [40, 50, 60, 70], unit: 'g', masses: [5, 7.5], edge: 0.3 },
  { id: 'schwamm', thing: der('Schwamm'), plate: die('Töpferscheibe'), on: 'auf einer Töpferscheibe', mus: [[0.5, 0.4], [0.6, 0.45]], radii: [0.08, 0.1, 0.12], rpm: [80, 100, 120], unit: 'g', masses: [10, 15, 20], edge: 0.15 },
  { id: 'kiste', thing: die('Kiste'), plate: die('Plattform'), on: 'auf der Plattform eines Kinderkarussells', mus: [[0.4, 0.3], [0.5, 0.35]], radii: [1.0, 1.5, 2.0], rpm: [12, 15, 18], unit: 'kg', masses: [2, 5, 8], edge: 2.5 },
  { id: 'werkstueck', thing: das('Werkstück', 'Werkstücks'), plate: der('Rundtisch'), on: 'auf dem Rundtisch einer Werkzeugmaschine', mus: [[0.15, 0.1], [0.2, 0.15]], radii: [0.2, 0.3, 0.4], rpm: [20, 25, 30], unit: 'kg', masses: [3, 6, 12], edge: 0.5 },
]

function scheibeTask(c: Ctx, ref: TaskRef, ask: 'n' | 'r'): PhysCalc | null {
  const dk = c.rng.pick(DISKS)
  const [muH, muG] = c.rng.pick(dk.mus)
  const mi = c.rng.int(0, dk.masses.length - 1)
  const mv = dk.masses[mi]
  const m = mv * UNIT_KG[dk.unit]
  let r: number
  let n: number
  let nMin: number
  if (ask === 'n') {
    r = c.rng.pick(dk.radii)
    n = Math.sqrt((muH * G) / r) / (2 * Math.PI)
    nMin = n * 60
  } else {
    nMin = c.rng.pick(dk.rpm)
    n = nMin / 60
    r = (muH * G) / (2 * Math.PI * n) ** 2
    if (r > dk.edge || r < 0.02) return null
  }
  const v = 2 * Math.PI * r * n
  const spec: CircleSpec = { scene: 'scheibe', m, r, forceTex: FRH_TEX, forceWords: 'die Haftreibung', body: dk.thing.nom, muH, muG }
  const fig = circleFigure({ spec, v, stage: 'given' })
  const vEq = T`,\quad v = 2\pi\,r\,n`
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Von außen betrachtet: Welche Gleichungen gelten, wenn ${dk.thing.nom} gerade noch nicht rutscht?`,
    right: T`${MU_H}\,m\,g = m\,\frac{v^2}{r}${vEq}`,
    wrong: [
      { rule: 'phys-kr-2pi-vergessen', content: T`${MU_H}\,m\,g = m\,\frac{v^2}{r},\quad v = r\,n` },
      { rule: 'phys-rol-gleit-statt-haft', content: T`${MU_G}\,m\,g = m\,\frac{v^2}{r}${vEq}` },
      { rule: 'phys-kr-beide-systeme', content: T`${MU_H}\,m\,g - ${FZ_TEX} = m\,\frac{v^2}{r}${vEq}`, why: WHY_BOTH_OUT },
    ],
    hint: ANSATZ_HINT,
    detailed: T`Von außen wirkt waagerecht nur die Haftreibung zur Mitte; ${dk.thing.nom} dreht sich mit und rutscht nicht, darum gilt die Haftreibungszahl. Gerade noch ohne Rutschen liefert sie ihren größten Wert $${MU_H}\,m\,g$ als Zentripetalkraft. In jeder Umdrehung legt ${dk.thing.nom} den Umfang $2\pi\,r$ zurück.`,
    cards: [C.kurve],
    forces: fig,
  })
  const fs =
    ask === 'n'
      ? formulaStep(c, {
          id: 'allgemein',
          title: 'Allgemein lösen',
          question: T`Löse allgemein: Wie groß ist die größte Drehzahl $n_\mathrm{max}$?`,
          right: { tex: T`n_\mathrm{max} = \frac{1}{2\pi}\,\sqrt{\frac{${MU_H}\,g}{r}}`, f: () => n },
          alts: [
            { rule: 'phys-kr-2pi-vergessen', tex: T`n_\mathrm{max} = \sqrt{\frac{${MU_H}\,g}{r}}`, f: () => Math.sqrt((muH * G) / r) },
            { rule: 'phys-bew-wurzel-vergessen', tex: T`n_\mathrm{max} = \frac{1}{2\pi}\cdot\frac{${MU_H}\,g}{r}`, f: () => (muH * G) / r / (2 * Math.PI) },
            { rule: 'phys-kr-kehrwert', tex: T`n_\mathrm{max} = \frac{1}{2\pi}\,\sqrt{\frac{r}{${MU_H}\,g}}`, f: () => Math.sqrt(r / (muH * G)) / (2 * Math.PI) },
          ],
          hint: T`Setze $v = 2\pi\,r\,n$ ein: $${MU_H}\,g = 4\pi^2\,n^2\,r$, dann nach $n$ umstellen.`,
          detailed: T`Die Masse kürzt sich, mit $v = 2\pi\,r\,n$ wird $\frac{v^2}{r} = 4\pi^2\,n^2\,r$. Aus $${MU_H}\,g = 4\pi^2\,n^2\,r$ folgt $n_\mathrm{max} = \frac{1}{2\pi}\,\sqrt{\frac{${MU_H}\,g}{r}}$.`,
          cards: [C.kurve],
        })
      : formulaStep(c, {
          id: 'allgemein',
          title: 'Allgemein lösen',
          question: T`Löse allgemein: Wie groß ist der größte Abstand $r_\mathrm{max}$ von der Achse?`,
          right: { tex: T`r_\mathrm{max} = \frac{${MU_H}\,g}{(2\pi\,n)^2}`, f: () => r },
          alts: [
            { rule: 'phys-kr-2pi-vergessen', tex: T`r_\mathrm{max} = \frac{${MU_H}\,g}{n^2}`, f: () => (muH * G) / (n * n) },
            { rule: 'phys-kr-v-statt-v2', tex: T`r_\mathrm{max} = \frac{${MU_H}\,g}{2\pi\,n}`, f: () => (muH * G) / (2 * Math.PI * n) },
            { rule: 'phys-kr-kehrwert', tex: T`r_\mathrm{max} = \frac{(2\pi\,n)^2}{${MU_H}\,g}`, f: () => (2 * Math.PI * n) ** 2 / (muH * G) },
          ],
          hint: T`Setze $v = 2\pi\,r\,n$ ein: $${MU_H}\,g = 4\pi^2\,n^2\,r$, dann nach $r$ umstellen.`,
          detailed: T`Die Masse kürzt sich, mit $v = 2\pi\,r\,n$ wird $\frac{v^2}{r} = (2\pi\,n)^2\,r$. Aus $${MU_H}\,g = (2\pi\,n)^2\,r$ folgt $r_\mathrm{max} = \frac{${MU_H}\,g}{(2\pi\,n)^2}$: Weiter außen braucht es mehr Kraft.`,
          cards: [C.kurve],
        })
  const st3 = grenzStep(
    c,
    ask === 'n'
      ? {
          question: 'Prüfe die allgemeine Lösung: Was folgt für einen doppelt so schweren Körper aus demselben Stoff an derselben Stelle?',
          right: 'Er rutscht bei derselben Drehzahl: Die Masse kürzt sich heraus.',
          wrong: ['Er rutscht erst bei höherer Drehzahl: Er drückt fester auf.', 'Er rutscht schon bei kleinerer Drehzahl: Er ist träger.', 'Er rutscht bei halber Drehzahl: Die Masse zählt doppelt.'],
          detailed: 'In der allgemeinen Lösung steht keine Masse: Mehr Masse braucht zwar mehr Kraft zur Mitte, drückt aber genauso viel fester auf die Scheibe und bekommt so mehr Haftreibung.',
        }
      : {
          question: 'Prüfe die allgemeine Lösung: Was folgt, wenn sich die Scheibe doppelt so schnell dreht?',
          right: T`$r_\mathrm{max}$ wird ein Viertel so groß: $n$ steht im Quadrat im Nenner.`,
          wrong: [T`$r_\mathrm{max}$ wird halb so groß: $n$ steht im Nenner.`, T`$r_\mathrm{max}$ wird doppelt so groß: Schneller trägt weiter.`, T`$r_\mathrm{max}$ bleibt gleich: Die Drehzahl kürzt sich heraus.`],
          detailed: T`Die Drehzahl steht quadriert im Nenner: Doppelte Drehzahl gibt ein Viertel des Abstands. Das passt: Weiter innen ist der Kreis kleiner und die nötige Kraft geringer.`,
        },
    C.kurve,
  )
  const vs =
    ask === 'n'
      ? valueStep(c, {
          id: 'einsetzen',
          title: 'Einsetzen',
          question: T`Setze ein: Wie groß ist die größte Drehzahl in $\mathrm{U/min}$?`,
          sym: T`n_\mathrm{max}`,
          si: n,
          kind: 'U/min',
          wrongs: [...fs.shown, { rule: 'phys-kr-drehzahl-minuten', value: n / 60 }],
          free: true,
          hint: T`Das Ergebnis kommt in Umdrehungen pro Sekunde heraus; mal 60 gibt Umdrehungen pro Minute.`,
          detailed: T`$n_\mathrm{max} = \frac{1}{2\pi}\,\sqrt{\frac{${plainLatex(muH)} \cdot 9{,}81\,\mathrm{m/s^2}}{${given(r, 'm')}}} = ${numLatex(n)}\,\mathrm{\tfrac{1}{s}} = ${fq(n, 'U/min')}$.`,
          cards: [C.kurve],
        })
      : valueStep(c, {
          id: 'einsetzen',
          title: 'Einsetzen',
          question: 'Setze ein: Wie groß ist der größte Abstand von der Achse?',
          sym: T`r_\mathrm{max}`,
          si: r,
          kind: 'm',
          wrongs: [...fs.shown, { rule: 'phys-kr-drehzahl-minuten', value: r / 3600 }],
          free: true,
          hint: T`Drehzahl erst in Umdrehungen pro Sekunde umrechnen.`,
          detailed: T`$n = ${given(nMin, 'U/min')} = ${numLatex(n)}\,\mathrm{\tfrac{1}{s}}$, $r_\mathrm{max} = \frac{${plainLatex(muH)} \cdot 9{,}81\,\mathrm{m/s^2}}{(2\pi \cdot ${numLatex(n)}\,\mathrm{\tfrac{1}{s}})^2} = ${fq(r, 'm')}$.`,
          cards: [C.kurve],
        })
  const steps = [st1, fs.step, st3, vs.step]
  if (!usable(steps, c.focus, KV_RULES.scheibe)) return null
  const where = ask === 'n' ? T`$r = ${given(r, 'm')}$ von der Achse entfernt` : 'nicht genau in der Mitte'
  const question =
    ask === 'n'
      ? T`${cap(dk.plate.nom)} dreht sich immer schneller. Bei welcher Drehzahl, in Umdrehungen pro Minute, beginnt ${dk.thing.nom} zu rutschen?`
      : T`${cap(dk.plate.nom)} dreht sich mit $n = ${given(nMin, 'U/min')}$. Wie weit darf ${dk.thing.nom} höchstens von der Achse entfernt liegen, ohne zu rutschen?`
  return {
    task: {
      ref,
      instruction: ask === 'n' ? 'Drehscheibe: größte Drehzahl' : 'Drehscheibe: größter Abstand',
      note: T`${cap(dk.thing.ind)} mit ${massTex(mv, dk.unit)} liegt ${dk.on}, ${where}. Die Haftreibungszahl ist $${MU_H} = ${plainLatex(muH)}$, die Gleitreibungszahl $${MU_G} = ${plainLatex(muG)}$. ${G_TEXT} ${question}`,
      steps,
      cards: [C.kurve],
      answerLabel: ask === 'n' ? T`n_\mathrm{max}` : T`r_\mathrm{max}`,
      resultLatex: ask === 'n' ? T`n_\mathrm{max} = ${fq(n, 'U/min')}` : T`r_\mathrm{max} = ${fq(r, 'm')}`,
      resultForces: result(spec, v, dk.thing, { rpm: true }),
    },
    form: `kr-k:3:scheibe:${ask}`,
    substance: subOf(dk.id, mi),
  }
}

// Stufe 3: dieselbe Kurve auf glatterer Fahrbahn (Verhältnis der Geschwindigkeiten)
function nassTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const vh = c.rng.pick(VEHICLES.filter((x) => x.roads.length >= 2))
  const i1 = c.rng.int(0, vh.roads.length - 2)
  const i2 = c.rng.int(i1 + 1, vh.roads.length - 1)
  const r1 = vh.roads[i1]
  const r2 = vh.roads[i2]
  const mi = c.rng.int(0, vh.masses.length - 1)
  const mv = vh.masses[mi]
  const m = mv * UNIT_KG[vh.unit]
  const rr = c.rng.pick(vh.radii)
  const v1k = Math.round(Math.sqrt(r1.muH * G * rr) * 3.6)
  // Radius, der genau zur gerundeten Geschwindigkeit passt (für das Bild)
  const r = (v1k / 3.6) ** 2 / (r1.muH * G)
  const ratio = r2.muH / r1.muH
  const v2k = v1k * Math.sqrt(ratio)
  const v2 = v2k / 3.6
  if (v2k < 8) return null
  const spec = vehicleSpec(vh, m, r, { muH: r2.muH, muG: r2.muG, ...(m * r2.muH * G >= 1e4 ? { kN: true } : {}) })
  const fig = circleFigure({ spec, v: v2, stage: 'given' })
  const st1 = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: 'Wovon hängt die größte Geschwindigkeit in einer Kurve ab?',
    right: T`v_\mathrm{max} = \sqrt{${MU_H}\,g\,r}`,
    wrong: [
      { rule: 'phys-rb-mu-vergessen', content: T`v_\mathrm{max} = \sqrt{g\,r}` },
      { rule: 'phys-bew-wurzel-vergessen', content: T`v_\mathrm{max} = ${MU_H}\,g\,r` },
      { rule: 'phys-kr-masse-nicht-gekuerzt', content: T`v_\mathrm{max} = \sqrt{${MU_H}\,m\,g\,r}` },
    ],
    hint: T`Ansatz $m\,\frac{v^2}{r} = ${MU_H}\,m\,g$, nach $v$ umstellen.`,
    detailed: T`Bei der größten Geschwindigkeit liefert die Haftreibung gerade $${MU_H}\,m\,g$ als Zentripetalkraft: $m\,\frac{v^2}{r} = ${MU_H}\,m\,g$. Die Masse kürzt sich, $v_\mathrm{max} = \sqrt{${MU_H}\,g\,r}$.`,
    cards: [C.kurve],
    forces: fig,
  })
  const v1 = v1k / 3.6
  const fs = formulaStep(c, {
    id: 'allgemein',
    title: 'Allgemein lösen',
    question: T`Löse allgemein: Wie groß ist $v_2$ in derselben Kurve, aus $v_1$ und den beiden Haftreibungszahlen?`,
    right: { tex: T`v_2 = v_1\,\sqrt{\frac{${MU_2}}{${MU_1}}}`, f: () => v2 },
    alts: [
      { rule: 'phys-bew-faktor-linear', tex: T`v_2 = v_1\,\frac{${MU_2}}{${MU_1}}`, f: () => v1 * ratio },
      { rule: 'phys-bew-faktor-kehrwert', tex: T`v_2 = v_1\,\sqrt{\frac{${MU_1}}{${MU_2}}}`, f: () => v1 / Math.sqrt(ratio) },
      { rule: 'phys-bew-faktor-quadrat', tex: T`v_2 = v_1\,\left(\frac{${MU_2}}{${MU_1}}\right)^2`, f: () => v1 * ratio * ratio },
    ],
    hint: T`Teile $v_2 = \sqrt{${MU_2}\,g\,r}$ durch $v_1 = \sqrt{${MU_1}\,g\,r}$: $g$ und $r$ kürzen sich.`,
    detailed: T`Im Verhältnis kürzen sich $g$ und $r$: $\frac{v_2}{v_1} = \sqrt{\frac{${MU_2}}{${MU_1}}}$, also $v_2 = v_1\,\sqrt{\frac{${MU_2}}{${MU_1}}}$.`,
    cards: [C.kurve],
  })
  const st3 = grenzStep(
    c,
    {
      question: 'Prüfe die allgemeine Lösung: Was folgt, wenn die Haftreibungszahl nur ein Viertel so groß ist?',
      right: T`Man darf halb so schnell fahren: $v$ hängt von der Wurzel aus $${MU_H}$ ab.`,
      wrong: [T`Man darf ein Viertel so schnell fahren: $v$ ist proportional zu $${MU_H}$.`, T`Man darf ein Sechzehntel so schnell fahren: $${MU_H}$ steht im Quadrat.`, T`Man darf gleich schnell fahren: Die Reibungszahl kürzt sich heraus.`],
      detailed: T`Unter der Wurzel wird aus einem Viertel die Hälfte: $\sqrt{\frac{1}{4}} = \frac{1}{2}$. Auf Glatteis muss man darum nicht nur etwas, sondern deutlich langsamer fahren.`,
    },
    C.kurve,
  )
  const vs = valueStep(c, {
    id: 'einsetzen',
    title: 'Einsetzen',
    question: T`Setze ein: Wie groß ist $v_2$ in $\mathrm{km/h}$?`,
    sym: 'v_2',
    si: v2,
    kind: 'km/h',
    wrongs: fs.shown,
    free: true,
    hint: T`Hier kann man in $\mathrm{km/h}$ bleiben: Im Verhältnis kürzt sich die Einheit.`,
    detailed: T`$v_2 = ${given(v1k, 'km/h')} \cdot \sqrt{\frac{${plainLatex(r2.muH)}}{${plainLatex(r1.muH)}}} = ${fq(v2, 'km/h')}$.`,
    cards: [C.kurve],
  })
  const steps = [st1, fs.step, st3, vs.step]
  if (!usable(steps, c.focus, KV_RULES.nass)) return null
  return {
    task: {
      ref,
      instruction: 'Kurve: dieselbe Kurve auf glatterer Fahrbahn',
      note: T`${cap(vh.the.ind)} mit ${massTex(mv, vh.unit)} kommt ${r1.on} ($${MU_1} = ${plainLatex(r1.muH)}$) mit höchstens $v_1 = ${given(v1k, 'km/h')}$ durch eine Kurve, ohne zu rutschen. Mit wie viel $\mathrm{km/h}$ darf ${vh.the.pron} ${r2.on} ($${MU_2} = ${plainLatex(r2.muH)}$) höchstens durch dieselbe Kurve fahren?`,
      steps,
      cards: [C.kurve],
      answerLabel: 'v_2',
      resultLatex: T`v_2 = ${fq(v2, 'km/h')}`,
      resultForces: result(spec, v2, vh.the, { kmh: true }),
    },
    form: `kr-k:3:nass:${r1.id}-${r2.id}`,
    substance: subOf(vh.id, mi),
  }
}

function kvTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = KV_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => KV_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as KvVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as KvVariant
  switch (variant) {
    case 'fahrgast':
      return attempt(() => fahrgastTask(c, ref))
    case 'haftkraft':
      return attempt(() => haftkraftTask(c, ref))
    case 'vmax':
      return attempt(() => vmaxTask(c, ref))
    case 'radius':
      return attempt(() => radiusTask(c, ref))
    case 'mu':
      return attempt(() => muTask(c, ref))
    case 'scheibe': {
      const onlyN = ['phys-bew-wurzel-vergessen']
      const onlyR = ['phys-kr-v-statt-v2']
      const ask = focus && onlyN.includes(focus) ? 'n' : focus && onlyR.includes(focus) ? 'r' : rng.pick(['n', 'r'] as const)
      return attempt(() => scheibeTask(c, ref, ask))
    }
    case 'nass':
      return attempt(() => nassTask(c, ref))
  }
}

// ================================================================ Rechenarten

export const KREIS_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'zentripetal',
    part: KREIS_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([ZP_LEVEL_RULES[1], ZP_LEVEL_RULES[2], ZP_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => zpTask(level, rng, ref, focus),
    example: (level, rng, sub) => zpTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'kurve',
    part: KREIS_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([KV_LEVEL_RULES[1], KV_LEVEL_RULES[2], KV_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => kvTask(level, rng, ref, focus),
    example: (level, rng, sub) => kvTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
