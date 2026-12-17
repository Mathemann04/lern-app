import type { GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { type Joint, type JointKind, validModel } from './freeBody.ts'
import {
  BLOCK_OF,
  type Cand,
  type FreiScene,
  type Noun,
  P,
  type Shape,
  add,
  capital,
  caseOf,
  choice,
  detailFigure,
  detailStep,
  freeBodyFigure,
  jointOf,
  mirrorDir,
  mirrorTheta,
  nameLoads,
  pickWrongs,
  sceneFigure,
  wholeStep,
  zumN,
} from './freeBodyTasks.ts'
import { type Direction, type PLoad, type Pt, angledDir, axisDir } from './planar.ts'
import type { PlanarFigure } from './planarFigure.ts'
import type { ThingFigure, ThingItem } from './thingFigure.ts'

// Tätigkeit „Freischneiden“, Baustein „Vom echten Ding zum Modell“ (M11 Schritt 2d-1, docs/PLAN-M11.md). Ein echtes Ding
// (Leiter, Brücke, Tür, Balkon, Schranke, Kran, Regal) ist schlicht gezeichnet (thingFigure.ts); die Engine kennt dazu das
// richtige Modell (Teile, Lager, Lasten, gültig nach validModel) und je Stelle die typischen Verwechslungen.
// Stufe 1: eine Stelle („Welches Lager passt?“, vier Lager als Ausschnitte), dann ihre Kräfte (detailStep).
// Stufe 2: zwei Stellen und die Lasten („Welches Modell passt?“ unter vier), dann das Freikörperbild (wholeStep).
// Stufe 3: Dinge mit Kette, Seil oder Strebe bzw. drei Anschlüssen, sonst wie Stufe 2.
// Erst die Gestalt (Zufall), dann wahlweise gespiegelt, dann Namen: Lager von links nach rechts A, B, C, Lasten wie im Skript.

export const MODELL_BLOCK = 'modell'
export const isModellRef = (ref: TaskRef) => seedBlock(ref.seed)?.block === MODELL_BLOCK

const R = {
  reibung: 'tm-frei-modell-reibung',
  gleiten: 'tm-frei-modell-gleiten',
  bolzen: 'tm-frei-modell-bolzen',
  eingespannt: 'tm-frei-modell-eingespannt',
  moment: 'tm-frei-modell-moment',
  richtung: 'tm-frei-modell-richtung',
  kette: 'tm-frei-modell-kette',
  strebe: 'tm-frei-modell-strebe',
  unbestimmt: 'tm-frei-modell-unbestimmt',
  last: 'tm-frei-modell-last',
  fehlt: 'tm-frei-modell-fehlt',
} as const
export const MODELL_RULES: readonly string[] = Object.values(R)
// die Fehler der Stufen 1 bis 3, auch für die Dinge aus mehreren Teilen (thingParts.ts, Schritt 2d-2a)
export const MODELL_R = R
export const CARD_MODELL = 'tm-modell'

export const THING_IDS = ['leiter', 'bruecke', 'tuer', 'balkon', 'schranke', 'turmkran', 'leiterseil', 'zugbruecke', 'klappregal', 'konsole', 'wandkran'] as const
export type ThingId = (typeof THING_IDS)[number]

// Verwechslung an einer Stelle: falsches Lager (gleicher Punkt) und der typische Fehler
type Wrong = { readonly joint: Joint; readonly rule: string }
// Stelle am echten Ding: richtiges Lager, die Stelle in Worten (Nominativ mit Artikel), warum dieses Lager, Verwechslungen
type Spot = { readonly joint: Joint; readonly real: string; readonly why: string; readonly wrongs: readonly Wrong[] }
// Last am Ding: im Modell, in Worten (wo sie angreift), falsche Stellen im Modell, Name im Bild des Dings (null: ohne, etwa
// das Gewicht der Leiter selbst), Kürzel für die Form
type TLoad = { readonly load: PLoad; readonly what: string; readonly elsewhere: readonly Pt[]; readonly label: Pt | null; readonly code: string }

type Raw = {
  readonly id: ThingId
  readonly tag: string
  readonly noun: Noun
  readonly shape: Shape
  readonly members: readonly (readonly [Pt, Pt])[]
  readonly spots: readonly Spot[]
  readonly loads: readonly TLoad[]
  readonly items: readonly ThingItem[]
  // Beschreibung des Dings; at(i): „ in $A$“ bzw. leer für Stelle i, name(k): Name der Last k
  readonly say: (at: (i: number) => string, name: (k: number) => string) => string
}

const T = String.raw
const DOWN = axisDir(270)
const UP = axisDir(90)
const force = (name: string, at: Pt, magnitude: number): PLoad => ({ kind: 'force', name, at, magnitude, dir: DOWN })
const J = (kind: JointKind, at: Pt, dir: Direction, into: number, inner: boolean, extra: Partial<Joint> = {}) => jointOf(kind, at, dir, into, inner, extra)
const noun = (word: string, genus: 'm' | 'f' | 'n', genitive: string): Noun => ({ word, genus, genitive })
const tenth = (t: number) => Math.round(t * 100)

// ---------------------------------------------------------------- Dinge der Stufen 1 und 2

// Leiter auf rauem Boden an glatter Wand (Wand rechts)
function leiter(rng: Rng): Raw {
  const beta = rng.pick([60, 65, 70])
  const L = rng.pick([4, 5])
  const A = P(0, 0)
  const B = add(A, beta, L)
  const ja = J('fest', A, UP, beta, false)
  const jb = J('kontakt', B, axisDir(180), beta + 180, false, { surface: 'wall' })
  const loads: TLoad[] = [{ load: force('G', add(A, beta, L / 2), 2), what: 'das Gewicht der Leiter, in ihrer Mitte', elsewhere: [add(A, beta, 0.85 * L)], label: null, code: 'G' }]
  const items: ThingItem[] = [
    { kind: 'ground', x1: -1.4, x2: B.x + 0.6, y: 0, rough: true },
    { kind: 'wall', x: B.x, y1: 0, y2: B.y + 0.6, side: 'right', rough: false },
    { kind: 'ladder', a: A, b: B },
  ]
  const person = rng.chance(0.6)
  if (person) {
    const t = rng.pick([0.3, 0.4, 0.7, 0.8])
    const at = add(A, beta, t * L)
    loads.push({ load: force('F', at, 1.5), what: 'die Person, dort, wo sie auf der Leiter steht', elsewhere: [add(A, beta, (t < 0.5 ? t + 0.35 : t - 0.35) * L)], label: P(at.x - 0.5, at.y + 1.2), code: `F${tenth(t)}` })
    items.push({ kind: 'person', at, h: 1.7 })
  }
  return {
    id: 'leiter',
    tag: `b${beta}l${L}`,
    noun: noun('Leiter', 'f', 'Leiter'),
    shape: 'schraeg',
    members: [[A, B]],
    spots: [
      {
        joint: ja,
        real: 'der Fuß auf dem rauen Boden',
        why: 'Auf rauem Boden hält die Reibung den Fuß fest: Er kann weder wegrutschen noch einsinken, sich aber drehen.',
        wrongs: [
          { joint: J('kontakt', A, UP, beta, false, { surface: 'flat' }), rule: R.reibung },
          { joint: J('los', A, axisDir(0), beta, false), rule: R.reibung },
          { joint: J('einspannung', A, UP, beta, false, { wall: 'down' }), rule: R.eingespannt },
        ],
      },
      {
        joint: jb,
        real: 'das obere Ende an der glatten Wand',
        why: 'Die Wand ist glatt: Das obere Ende kann an ihr entlang gleiten. Die Wand drückt nur senkrecht zu ihrer Fläche gegen die Leiter.',
        wrongs: [
          { joint: J('fest', B, UP, beta + 180, false), rule: R.gleiten },
          { joint: J('kontakt', B, UP, beta + 180, false, { surface: 'flat' }), rule: R.richtung },
          { joint: J('einspannung', B, axisDir(180), beta + 180, false, { wall: 'right' }), rule: R.eingespannt },
        ],
      },
    ],
    loads,
    items,
    say: (at, name) => `Eine Leiter mit dem Gewicht $${name(0)}$ steht${at(0)} auf rauem Boden und lehnt${at(1)} an einer glatten Wand.${person ? ` Auf ihr steht eine Person ($${name(1)}$).` : ''}`,
  }
}

// Brücke links auf einem Lagerbock mit Bolzen, rechts auf Rollen, mit Autos und wahlweise ihrem Eigengewicht
function bruecke(rng: Rng): Raw {
  const L = rng.pick([8, 10, 12])
  const A = P(0, 0)
  const B = P(L, 0)
  const bank = -0.6
  const items: ThingItem[] = [
    { kind: 'ground', x1: -2.5, x2: 0.9, y: bank, rough: true },
    { kind: 'ground', x1: L - 0.9, x2: L + 2.5, y: bank, rough: true },
    { kind: 'water', x1: 0.9, x2: L - 0.9, y: bank - 0.9 },
    { kind: 'board', a: A, b: B, thick: 0.35 },
    { kind: 'pin', at: A, base: 'down', to: bank },
    { kind: 'rollers', at: B, to: bank },
  ]
  const loads: TLoad[] = []
  const n = rng.pick([1, 1, 2])
  const places = n === 1 ? [rng.pick([0.25, 0.4, 0.6, 0.75])] : rng.pick([[0.25, 0.6], [0.25, 0.75], [0.4, 0.75]])
  for (const t of places) {
    const at = P(t * L, 0)
    const other = t + (t < 0.5 ? 0.3 : -0.3)
    loads.push({ load: force('F', at, 3), what: 'das Auto, in seiner Mitte', elsewhere: [P(other * L, 0)], label: P(t * L, 1.9), code: `F${tenth(t)}` })
    items.push({ kind: 'car', at: P(t * L, 0.18), w: 3.2 })
  }
  const own = rng.chance(0.5)
  if (own) loads.push({ load: { kind: 'line', name: 'q_0', x1: 0, x2: L, y: 0, q0: 1, shape: 'rect' }, what: 'das Eigengewicht der Fahrbahn, gleichmäßig verteilt', elsewhere: [], label: null, code: 'q' })
  return {
    id: 'bruecke',
    tag: `l${L}`,
    noun: noun('Brücke', 'f', 'Brücke'),
    shape: 'balken',
    members: [[A, B]],
    spots: [
      {
        joint: J('fest', A, UP, 0, false),
        real: 'der Lagerbock mit dem Bolzen',
        why: 'Der Bolzen hält die Brücke an diesem Ende in jeder Richtung fest; um ihn kann sie sich ein wenig drehen.',
        wrongs: [
          { joint: J('einspannung', A, UP, 0, false, { wall: 'left' }), rule: R.eingespannt },
          { joint: J('los', A, UP, 0, false), rule: R.bolzen },
          { joint: J('los', A, axisDir(0), 0, false), rule: R.bolzen },
        ],
      },
      {
        joint: J('los', B, UP, 180, false),
        real: 'das Rollenlager',
        why: 'Auf den Rollen kann die Brücke längs rollen, etwa wenn sie sich in der Sonne ausdehnt. Sie halten sie nur senkrecht zur Rollbahn.',
        wrongs: [
          { joint: J('fest', B, UP, 180, false), rule: R.gleiten },
          { joint: J('einspannung', B, UP, 180, false, { wall: 'right' }), rule: R.eingespannt },
          { joint: J('los', B, axisDir(180), 180, false), rule: R.richtung },
        ],
      },
    ],
    loads,
    items,
    say: (at, name) => {
      const cars = n === 1 ? ` Auf ihr steht ein Auto ($${name(0)}$).` : ` Auf ihr stehen zwei Autos (${[name(0), name(1)]
              .sort()
              .map((x) => `$${x}$`)
              .join(', ')}).`
      return `Eine Brücke liegt${at(0)} auf einem Lagerbock mit Bolzen und${at(1)} auf Rollen.${cars}${own ? ` Die Fahrbahn wiegt $${name(n)}$ je Meter.` : ''}`
    },
  }
}

// Tür an zwei Scharnieren (links): Das untere trägt sie, im oberen kann sie nach oben gleiten
function tuer(rng: Rng): Raw {
  const b = rng.pick([0.8, 0.9, 1])
  const h = rng.pick([2, 2.1])
  const inset = rng.pick([0.2, 0.3])
  const A = P(0, inset)
  const B = P(0, h - inset)
  const c = [P(0, 0), P(b, 0), P(b, h), P(0, h)]
  const handle = P(b - 0.1, 1)
  const loads: TLoad[] = [{ load: force('G', P(b / 2, h / 2), 2), what: 'das Gewicht der Tür, in ihrer Mitte', elsewhere: [P(b, h / 2)], label: null, code: 'G' }]
  const items: ThingItem[] = [
    { kind: 'ground', x1: -0.6, x2: b + 0.7, y: -0.08, rough: false },
    { kind: 'post', x: -0.08, y1: -0.08, y2: h + 0.15, w: 0.16 },
    { kind: 'door', x1: 0, x2: b, y1: 0, y2: h, handleAt: handle },
    { kind: 'hinge', at: A },
    { kind: 'hinge', at: B },
  ]
  const kid = rng.chance(0.5)
  if (kid) {
    loads.push({ load: force('F', handle, 1), what: 'das Kind, an der Klinke', elsewhere: [P(0.15, 1)], label: P(b + 0.45, 0.6), code: 'F' })
    items.push({ kind: 'person', at: handle, h: 1.05, hang: true })
  }
  return {
    id: 'tuer',
    tag: `b${tenth(b)}h${tenth(h)}i${tenth(inset)}`,
    noun: noun('Tür', 'f', 'Tür'),
    shape: 'balken',
    members: [
      [c[0], c[1]],
      [c[1], c[2]],
      [c[2], c[3]],
      [c[3], c[0]],
    ],
    spots: [
      {
        joint: J('fest', A, UP, 90, true, { wall: 'left' }),
        real: 'das untere Scharnier',
        why: 'Die Tür hängt mit ihrem Gewicht im unteren Scharnier: Es hält sie nach unten und zur Seite, drehen kann sie sich darin.',
        wrongs: [
          { joint: J('einspannung', A, UP, 90, true, { wall: 'left' }), rule: R.eingespannt },
          { joint: J('los', A, axisDir(0), 90, true), rule: R.bolzen },
          { joint: J('los', A, UP, 90, true), rule: R.bolzen },
        ],
      },
      {
        joint: J('los', B, axisDir(0), 270, true),
        real: 'das obere Scharnier',
        why: 'Im oberen Scharnier kann die Tür nach oben gleiten, der Stift steckt nur lose darin. Es hält sie nur zur Seite.',
        wrongs: [
          { joint: J('fest', B, UP, 270, true, { wall: 'left' }), rule: R.unbestimmt },
          { joint: J('einspannung', B, UP, 270, true, { wall: 'left' }), rule: R.eingespannt },
          { joint: J('los', B, UP, 270, true), rule: R.richtung },
        ],
      },
    ],
    loads,
    items,
    say: (at, name) =>
      `Eine Tür mit dem Gewicht $${name(0)}$ hängt an zwei Scharnieren: Das untere${at(0)} trägt sie, im oberen${at(1)} kann sie nach oben gleiten.${kid ? ` Ein Kind hängt an der Klinke ($${name(1)}$).` : ''}`,
  }
}

// Balkon: Betonplatte, fest in der Hauswand (links) einbetoniert
function balkon(rng: Rng): Raw {
  const L = rng.pick([1.5, 2, 2.5])
  const A = P(0, 0)
  const E = P(L, 0)
  const t = rng.pick([0.4, 0.6, 0.8])
  const at = P(t * L, 0)
  const loads: TLoad[] = [{ load: force('F', at, 1.5), what: 'die Person, dort, wo sie steht', elsewhere: [P((t > 0.5 ? t - 0.35 : t + 0.35) * L, 0)], label: P(at.x + 0.45, 1.5), code: `F${tenth(t)}` }]
  const items: ThingItem[] = [
    { kind: 'wall', x: 0, y1: -1.6, y2: 2.6, side: 'left', rough: true },
    { kind: 'board', a: A, b: E, thick: 0.22 },
    { kind: 'person', at: P(at.x, 0.11), h: 1.7 },
  ]
  const box = rng.chance(0.5)
  if (box) {
    const bx = P(L - 0.2, 0)
    loads.push({ load: force('F', bx, 1), what: 'den Blumenkasten am Rand', elsewhere: [P(L * 0.15, 0)], label: P(bx.x, 0.75), code: 'K' })
    items.push({ kind: 'box', at: P(bx.x, 0.11), w: 0.3, h: 0.35 })
  }
  const own = rng.chance(0.5)
  if (own) loads.push({ load: { kind: 'line', name: 'q_0', x1: 0, x2: L, y: 0, q0: 1, shape: 'rect' }, what: 'das Eigengewicht der Platte, gleichmäßig verteilt', elsewhere: [], label: null, code: 'q' })
  const n = loads.length
  return {
    id: 'balkon',
    tag: `l${tenth(L)}`,
    noun: noun('Balkon', 'm', 'Balkons'),
    shape: 'balken',
    members: [[A, E]],
    spots: [
      {
        joint: J('einspannung', A, UP, 0, false, { wall: 'left' }),
        real: 'die Stelle, an der die Platte in der Hauswand steckt',
        why: 'Die Platte ist fest in die Wand einbetoniert: Dort kann sie sich weder verschieben noch drehen, sonst klappte der Balkon herunter.',
        wrongs: [
          { joint: J('fest', A, UP, 0, false, { wall: 'left' }), rule: R.moment },
          { joint: J('los', A, UP, 0, false), rule: R.moment },
          { joint: J('los', A, axisDir(0), 0, false), rule: R.moment },
        ],
      },
    ],
    loads,
    items,
    say: (at, name) =>
      `Ein Balkon ist${at(0)} fest in die Hauswand einbetoniert. Auf ihm steht eine Person ($${name(0)}$)${box ? `, am Rand ein Blumenkasten ($${name(1)}$)` : ''}.${own ? ` Die Platte wiegt $${name(n - 1)}$ je Meter.` : ''}`,
  }
}

// Schranke: Schlagbaum dreht sich um einen Bolzen auf dem Pfosten, liegt am langen Ende lose auf einer Gabel; Gegengewicht am
// kurzen Ende
function schranke(rng: Rng): Raw {
  const c = rng.pick([0.8, 1])
  const L = rng.pick([4, 5, 6])
  const tip = rng.chance(0.5)
  const yb = rng.pick([1, 1.2])
  const A = P(0, 0)
  const B = P(tip ? L : L - 0.5, 0)
  const ground = -yb
  const g2 = P(-c + 0.2, 0)
  const loads: TLoad[] = [
    { load: force('G_1', P((L - c) / 2, 0), 2), what: 'das Gewicht des Schlagbaums, in seiner Mitte', elsewhere: [P(L * 0.85, 0)], label: null, code: 'G1' },
    { load: force('G_2', g2, 1.5), what: 'das Gegengewicht am kurzen Ende', elsewhere: [P(0.6, 0)], label: P(g2.x, 0.75), code: 'G2' },
  ]
  const items: ThingItem[] = [
    { kind: 'ground', x1: -c - 0.8, x2: L + 0.8, y: ground, rough: true },
    { kind: 'post', x: 0, y1: ground, y2: -0.12, w: 0.3 },
    { kind: 'board', a: P(-c, 0), b: P(L, 0), thick: 0.14, stripes: true },
    { kind: 'pin', at: A, base: 'none' },
    { kind: 'fork', at: B, ground },
    { kind: 'weight', at: P(g2.x, 0.07), w: 0.35, h: 0.4 },
  ]
  return {
    id: 'schranke',
    tag: `c${tenth(c)}l${L}${tip ? 'e' : 'i'}y${tenth(yb)}`,
    noun: noun('Schlagbaum', 'm', 'Schlagbaums'),
    shape: 'balken',
    members: [[P(-c, 0), P(L, 0)]],
    spots: [
      {
        joint: J('fest', A, UP, 0, true),
        real: 'der Drehbolzen auf dem Pfosten',
        why: 'Um den Bolzen dreht sich der Schlagbaum; verschieben kann er sich dort in keine Richtung.',
        wrongs: [
          { joint: J('einspannung', A, UP, 0, true, { wall: 'down' }), rule: R.eingespannt },
          { joint: J('los', A, UP, 0, true), rule: R.bolzen },
          { joint: J('los', A, axisDir(0), 0, true), rule: R.bolzen },
        ],
      },
      {
        joint: J('los', B, UP, 180, !tip),
        real: 'die Gabel, auf der der Schlagbaum lose aufliegt',
        why: 'Der Schlagbaum liegt nur lose in der Gabel: Er kann darin längs gleiten und nach oben abheben. Sie hält ihn nur nach unten.',
        wrongs: [
          { joint: J('fest', B, UP, 180, !tip), rule: R.gleiten },
          { joint: J('einspannung', B, UP, 180, !tip, { wall: 'down' }), rule: R.eingespannt },
          { joint: J('los', B, axisDir(0), 180, !tip), rule: R.richtung },
        ],
      },
    ],
    loads,
    items,
    say: (at, name) =>
      `Der Schlagbaum einer Schranke (Gewicht $${name(0)}$) dreht sich${at(0)} um einen Bolzen auf dem Pfosten und liegt${at(1)} lose auf einer Gabel. Am kurzen Ende sitzt ein Gegengewicht ($${name(1)}$).`,
  }
}

// Turmkran: Turm im Fundament einbetoniert, Ausleger mit Laufkatze und Last, Gegengewicht am kurzen Ende
function turmkran(rng: Rng): Raw {
  const H = rng.pick([6, 8])
  const L = rng.pick([5, 6, 7])
  const c = rng.pick([2, 2.5])
  const A = P(0, 0)
  const t = rng.pick([0.4, 0.6, 0.8, 1])
  const hookAt = P(t * L, H)
  const w = P(-c + 0.3, H)
  const loads: TLoad[] = [
    { load: force('F', hookAt, 2), what: 'die Last, dort, wo die Laufkatze steht', elsewhere: [P((t < 0.7 ? t + 0.3 : t - 0.35) * L, H)], label: P(hookAt.x + 0.8, H - 2.2), code: `F${tenth(t)}` },
    { load: force('G', w, 2), what: 'das Gegengewicht am kurzen Ende', elsewhere: [P(-0.6, H)], label: P(w.x, H + 1.2), code: 'G' },
  ]
  const items: ThingItem[] = [
    { kind: 'ground', x1: -c - 1, x2: L + 1, y: 0, rough: true },
    { kind: 'concrete', at: A, w: 1.6, h: 0.8 },
    { kind: 'lattice', a: A, b: P(0, H), w: 0.6 },
    { kind: 'lattice', a: P(-c, H), b: P(L, H), w: 0.4 },
    { kind: 'hook', at: hookAt, drop: 1.6, w: 0.9, h: 0.7 },
    { kind: 'weight', at: P(w.x, H + 0.2), w: 0.6, h: 0.6 },
  ]
  return {
    id: 'turmkran',
    tag: `h${H}l${L}c${tenth(c)}`,
    noun: noun('Kran', 'm', 'Krans'),
    shape: 'mast',
    members: [
      [A, P(0, H)],
      [P(-c, H), P(L, H)],
    ],
    spots: [
      {
        joint: J('einspannung', A, UP, 90, false, { wall: 'down' }),
        real: 'der Fuß des Turms im Fundament',
        why: 'Der Turm ist im Fundament einbetoniert: Dort kann er sich weder verschieben noch drehen, sonst kippte der Kran um.',
        wrongs: [
          { joint: J('fest', A, UP, 90, false), rule: R.moment },
          { joint: J('los', A, UP, 90, false), rule: R.moment },
          { joint: J('los', A, axisDir(0), 90, false), rule: R.moment },
        ],
      },
    ],
    loads,
    items,
    say: (at, name) =>
      `Der Turm eines Krans ist${at(0)} im Fundament einbetoniert. Am Haken der Laufkatze hängt eine Last ($${name(0)}$), am kurzen Ende des Auslegers sitzt ein Gegengewicht ($${name(1)}$).`,
  }
}

// ---------------------------------------------------------------- Dinge der Stufe 3

// Leiter auf glattem Boden an glatter Wand, unten mit einem waagrechten Seil an der Wand gesichert
function leiterseil(rng: Rng): Raw {
  const beta = rng.pick([60, 65, 70])
  const L = rng.pick([4, 5])
  const tc = rng.pick([0.15, 0.25])
  const A = P(0, 0)
  const B = add(A, beta, L)
  const C = add(A, beta, tc * L)
  const anchor = P(B.x, C.y)
  const loads: TLoad[] = [{ load: force('G', add(A, beta, L / 2), 2), what: 'das Gewicht der Leiter, in ihrer Mitte', elsewhere: [add(A, beta, 0.85 * L)], label: null, code: 'G' }]
  const items: ThingItem[] = [
    { kind: 'ground', x1: -1.4, x2: B.x + 0.6, y: 0, rough: false },
    { kind: 'wall', x: B.x, y1: 0, y2: B.y + 0.6, side: 'right', rough: false },
    { kind: 'rope', a: C, b: anchor },
    { kind: 'ladder', a: A, b: B },
  ]
  const person = rng.chance(0.7)
  if (person) {
    const t = rng.pick([0.4, 0.6, 0.75])
    const at = add(A, beta, t * L)
    loads.push({ load: force('F', at, 1.5), what: 'die Person, dort, wo sie auf der Leiter steht', elsewhere: [add(A, beta, (t < 0.5 ? t + 0.35 : t - 0.3) * L)], label: P(at.x - 0.5, at.y + 1.2), code: `F${tenth(t)}` })
    items.push({ kind: 'person', at, h: 1.7 })
  }
  return {
    id: 'leiterseil',
    tag: `b${beta}l${L}c${tenth(tc)}`,
    noun: noun('Leiter', 'f', 'Leiter'),
    shape: 'schraeg',
    members: [[A, B]],
    spots: [
      {
        joint: J('kontakt', A, UP, beta, false, { surface: 'flat' }),
        real: 'der Fuß auf dem glatten Boden',
        why: 'Der Boden ist glatt: Der Fuß könnte wegrutschen, der Boden drückt nur senkrecht nach oben.',
        wrongs: [
          { joint: J('fest', A, UP, beta, false), rule: R.gleiten },
          { joint: J('einspannung', A, UP, beta, false, { wall: 'down' }), rule: R.eingespannt },
        ],
      },
      {
        joint: J('seil', C, axisDir(0), beta, true, { anchor }),
        real: 'das Seil',
        why: 'Das Seil hält den Fuß davon ab wegzurutschen. Es kann nur ziehen, längs seiner selbst.',
        wrongs: [{ joint: J('fest', C, UP, beta, true), rule: R.kette }],
      },
      {
        joint: J('kontakt', B, axisDir(180), beta + 180, false, { surface: 'wall' }),
        real: 'das obere Ende an der glatten Wand',
        why: 'Die Wand ist glatt: Das obere Ende kann an ihr entlang gleiten. Die Wand drückt nur senkrecht zu ihrer Fläche gegen die Leiter.',
        wrongs: [
          { joint: J('fest', B, UP, beta + 180, false), rule: R.gleiten },
          { joint: J('kontakt', B, UP, beta + 180, false, { surface: 'flat' }), rule: R.richtung },
        ],
      },
    ],
    loads,
    items,
    say: (at, name) =>
      `Eine Leiter mit dem Gewicht $${name(0)}$ steht${at(0)} auf glattem Boden und lehnt${at(2)} an einer glatten Wand. Ein waagrechtes Seil${at(1)} hält sie unten an der Wand fest.${person ? ` Auf ihr steht eine Person ($${name(1)}$).` : ''}`,
  }
}

// Zugbrücke: Klappe mit Achse am Turm (links), hängt waagrecht an einer Kette, die schräg zum Turm hinauf läuft
function zugbruecke(rng: Rng): Raw {
  const L = rng.pick([4, 5, 6])
  const deg = rng.pick([30, 45])
  const A = P(0, 0)
  const B = P(L, 0)
  const dir = angledDir('h', deg, -1, 1)
  const anchor = add(B, dir.theta, L / Math.cos((deg * Math.PI) / 180))
  const items: ThingItem[] = [
    { kind: 'tower', x: -0.9, y1: -1.6, y2: anchor.y + 1, w: 1.8 },
    { kind: 'water', x1: 0, x2: L + 0.6, y: -1.4 },
    { kind: 'ground', x1: L + 0.6, x2: L + 2.4, y: -0.4, rough: true },
    { kind: 'board', a: A, b: B, thick: 0.3 },
    { kind: 'pin', at: A, base: 'left', to: 0 },
    { kind: 'chain', a: B, b: anchor },
  ]
  const loads: TLoad[] = [{ load: force('G', P(L / 2, 0), 2), what: 'das Gewicht der Klappe, in ihrer Mitte', elsewhere: [P(0.85 * L, 0)], label: null, code: 'G' }]
  const person = rng.chance(0.6)
  if (person) {
    const t = rng.pick([0.3, 0.65, 0.8])
    const at = P(t * L, 0)
    loads.push({ load: force('F', at, 1.5), what: 'die Person, dort, wo sie steht', elsewhere: [P((t < 0.5 ? t + 0.35 : t - 0.35) * L, 0)], label: P(at.x + 0.5, 1.6), code: `F${tenth(t)}` })
    items.push({ kind: 'person', at: P(at.x, 0.15), h: 1.7 })
  }
  return {
    id: 'zugbruecke',
    tag: `l${L}w${deg}`,
    noun: noun('Zugbrücke', 'f', 'Zugbrücke'),
    shape: 'balken',
    members: [[A, B]],
    spots: [
      {
        joint: J('fest', A, UP, 0, false, { wall: 'left' }),
        real: 'die Achse am Turm',
        why: 'Um die Achse klappt die Brücke hoch und herunter; verschieben kann sie sich dort nicht.',
        wrongs: [
          { joint: J('einspannung', A, UP, 0, false, { wall: 'left' }), rule: R.eingespannt },
          { joint: J('los', A, UP, 0, false), rule: R.bolzen },
        ],
      },
      {
        joint: J('seil', B, dir, 180, false, { anchor }),
        real: 'die Kette',
        why: 'Die Kette hält die Klappe waagrecht. Sie kann nur ziehen, längs ihrer selbst.',
        wrongs: [
          { joint: J('fest', B, UP, 180, false), rule: R.kette },
          { joint: J('seil', B, UP, 180, false, { anchor: P(L, 2) }), rule: R.richtung },
        ],
      },
    ],
    loads,
    items,
    say: (at, name) =>
      `Die Klappe einer Zugbrücke (Gewicht $${name(0)}$) dreht sich${at(0)} um eine Achse am Turm. Sie hängt waagrecht an einer Kette${at(1)}, das andere Ufer berührt sie nicht.${person ? ` Auf ihr steht eine Person ($${name(1)}$).` : ''}`,
  }
}

// Klappregal: Brett mit Scharnier an der Wand (links), vorn an einer Kette schräg hinauf zur Wand; Bücher und eine Kiste
function klappregal(rng: Rng): Raw {
  const L = rng.pick([0.8, 1, 1.2])
  const deg = rng.pick([30, 45, 60])
  const A = P(0, 0)
  const B = P(L, 0)
  const dir = angledDir('h', deg, -1, 1)
  const anchor = add(B, dir.theta, L / Math.cos((deg * Math.PI) / 180))
  const loads: TLoad[] = []
  const items: ThingItem[] = [
    { kind: 'wall', x: 0, y1: -0.5, y2: anchor.y + 0.3, side: 'left', rough: true },
    { kind: 'board', a: A, b: B, thick: 0.04 },
    { kind: 'pin', at: A, base: 'left', to: 0 },
    { kind: 'chain', a: B, b: anchor },
  ]
  const books = rng.pick(['innen', 'aussen', 'keine'] as const)
  if (books !== 'keine') {
    const [x1, x2] = books === 'innen' ? [0.05, L * 0.5] : [L * 0.4, L - 0.05]
    loads.push({ load: { kind: 'line', name: 'q_0', x1, x2, y: 0, q0: 1, shape: 'rect' }, what: 'die Bücher, über die Strecke verteilt, auf der sie stehen', elsewhere: [], label: P((x1 + x2) / 2, 0.42), code: `q${books}` })
    items.push({ kind: 'books', x1, x2, y: 0.02 })
  }
  const tk = books === 'innen' ? rng.pick([0.7, 0.85]) : books === 'aussen' ? 0.2 : rng.pick([0.3, 0.6, 0.85])
  const kAt = P(tk * L, 0)
  loads.push({ load: force('F', kAt, 1), what: 'die Kiste, in ihrer Mitte', elsewhere: [P((tk > 0.5 ? tk - 0.4 : tk + 0.4) * L, 0)], label: P(kAt.x, 0.36), code: `F${tenth(tk)}` })
  items.push({ kind: 'box', at: P(kAt.x, 0.02), w: 0.18, h: 0.16 })
  const own = rng.chance(0.4)
  if (own) loads.push({ load: force('G', P(L / 2, 0), 0.5), what: 'das Gewicht des Bretts, in seiner Mitte', elsewhere: [P(0.9 * L, 0)], label: null, code: 'G' })
  return {
    id: 'klappregal',
    tag: `l${tenth(L)}w${deg}`,
    noun: noun('Brett', 'n', 'Bretts'),
    shape: 'balken',
    members: [[A, B]],
    spots: [
      {
        joint: J('fest', A, UP, 0, false, { wall: 'left' }),
        real: 'das Scharnier an der Wand',
        why: 'Um das Scharnier lässt sich das Brett hochklappen; verschieben kann es sich dort nicht.',
        wrongs: [
          { joint: J('einspannung', A, UP, 0, false, { wall: 'left' }), rule: R.eingespannt },
          { joint: J('los', A, UP, 0, false), rule: R.bolzen },
          { joint: J('los', A, axisDir(0), 0, false), rule: R.bolzen },
        ],
      },
      {
        joint: J('seil', B, dir, 180, false, { anchor }),
        real: 'die Kette',
        why: 'Die Kette hält das Brett waagrecht. Sie kann nur ziehen, längs ihrer selbst.',
        wrongs: [
          { joint: J('fest', B, UP, 180, false), rule: R.kette },
          { joint: J('seil', B, UP, 180, false, { anchor: P(L, 0.4) }), rule: R.richtung },
        ],
      },
    ],
    loads,
    items,
    say: (at, name) => {
      const parts = loads.map((l, k) => (l.load.kind === 'line' ? `Bücher ($${name(k)}$ je Meter)` : l.code === 'G' ? '' : `eine Kiste ($${name(k)}$)`)).filter((x) => x !== '')
      return `Ein Klappregal: Das Brett${own ? ` (Gewicht $${name(loads.length - 1)}$)` : ''} hängt${at(0)} an einem Scharnier an der Wand und vorn an einer Kette${at(1)}. Darauf ${parts.length > 1 ? 'stehen' : 'steht'} ${parts.join(' und ')}.`
    },
  }
}

// Strebe von der Stelle C unter dem Brett bzw. Ausleger schräg hinab zur Wand (links); sie wird gedrückt
function strutBelow(C: Pt, deg: 30 | 45 | 60): { readonly dir: Direction; readonly anchor: Pt } {
  const dir = angledDir('h', deg, -1, -1)
  return { dir, anchor: add(C, dir.theta, C.x / Math.cos((deg * Math.PI) / 180)) }
}

// Konsole: Regalbrett mit Bolzen an der Wand (links), von einer schrägen Strebe gestützt
function konsole(rng: Rng): Raw {
  const L = rng.pick([1, 1.2, 1.5])
  const deg = rng.pick([30, 45, 60] as const)
  const s = rng.pick([0.6, 0.8, 1])
  const A = P(0, 0)
  const E = P(L, 0)
  const C = P(s * L, 0)
  const st = strutBelow(C, deg)
  const loads: TLoad[] = []
  const items: ThingItem[] = [
    { kind: 'wall', x: 0, y1: st.anchor.y - 0.3, y2: 0.8, side: 'left', rough: true },
    { kind: 'board', a: A, b: E, thick: 0.05 },
    { kind: 'pin', at: A, base: 'left', to: 0 },
    { kind: 'strut', a: C, b: st.anchor },
  ]
  const books = rng.chance(0.6)
  if (books) {
    const [x1, x2] = rng.pick([
      [0.05, 0.5],
      [0.3, 0.95],
    ]).map((t) => Math.round(t * L * 100) / 100)
    loads.push({ load: { kind: 'line', name: 'q_0', x1, x2, y: 0, q0: 1, shape: 'rect' }, what: 'die Bücher, über die Strecke verteilt, auf der sie stehen', elsewhere: [], label: P((x1 + x2) / 2, 0.45), code: `q${tenth(x1 / L)}` })
    items.push({ kind: 'books', x1, x2, y: 0.025 })
  }
  const tk = books ? rng.pick([0.25, 0.9]) : rng.pick([0.4, 0.7, 0.95])
  const kAt = P(Math.round(tk * L * 100) / 100, 0)
  loads.push({ load: force('F', kAt, 1), what: 'die Kiste, in ihrer Mitte', elsewhere: [P(Math.round((tk > 0.5 ? tk - 0.45 : tk + 0.45) * L * 100) / 100, 0)], label: P(kAt.x, 0.38), code: `F${tenth(tk)}` })
  items.push({ kind: 'box', at: P(kAt.x, 0.025), w: 0.2, h: 0.18 })
  const inner = s < 1
  return {
    id: 'konsole',
    tag: `l${tenth(L)}w${deg}s${tenth(s)}`,
    noun: noun('Brett', 'n', 'Bretts'),
    shape: 'balken',
    members: [[A, E]],
    spots: [
      {
        joint: J('fest', A, UP, 0, false, { wall: 'left' }),
        real: 'der Bolzen an der Wand',
        why: 'Um den Bolzen könnte sich das Brett drehen, verschieben kann es sich dort nicht.',
        wrongs: [
          { joint: J('einspannung', A, UP, 0, false, { wall: 'left' }), rule: R.eingespannt },
          { joint: J('los', A, UP, 0, false), rule: R.bolzen },
        ],
      },
      {
        joint: J('pendel', C, st.dir, 180, inner, { anchor: st.anchor }),
        real: 'die Strebe',
        why: 'Die Strebe ist ein steifer Stab mit einem Gelenk an jedem Ende. Sie überträgt eine Kraft längs ihrer selbst; hier drückt sie das Brett nach oben.',
        wrongs: [
          { joint: J('seil', C, st.dir, 180, inner, { anchor: st.anchor }), rule: R.strebe },
          { joint: J('pendel', C, DOWN, 180, inner, { anchor: P(C.x, st.anchor.y) }), rule: R.richtung },
        ],
      },
    ],
    loads,
    items,
    say: (at, name) => {
      const parts = loads.map((l, k) => (l.load.kind === 'line' ? `Bücher ($${name(k)}$ je Meter)` : `eine Kiste ($${name(k)}$)`))
      return `Ein Regalbrett hängt${at(0)} an einem Bolzen an der Wand und wird von einer schrägen Strebe${at(1)} gestützt. Darauf ${parts.length > 1 ? 'stehen' : 'steht'} ${parts.join(' und ')}.`
    },
  }
}

// Wandkran: Ausleger mit Bolzen an der Wand (links), von einer Strebe gestützt oder an einer Zugstange (Seil) gehalten;
// Last am Haken der Laufkatze, dazu das Gewicht des Auslegers
function wandkran(rng: Rng): Raw {
  const L = rng.pick([3, 4, 5])
  const deg = rng.pick([30, 45] as const)
  const kind = rng.pick(['strebe', 'seil'] as const)
  const A = P(0, 0)
  const E = P(L, 0)
  const s = rng.pick([0.7, 1])
  const C = P(s * L, 0)
  const t = rng.pick([0.5, 0.75, 1])
  const hookAt = P(t * L, 0)
  const up = angledDir('h', deg, -1, 1)
  const st = kind === 'strebe' ? strutBelow(C, deg) : { dir: up, anchor: add(C, up.theta, C.x / Math.cos((deg * Math.PI) / 180)) }
  const loads: TLoad[] = [{ load: force('F', hookAt, 2), what: 'die Last, dort, wo die Laufkatze steht', elsewhere: [P((t > 0.6 ? t - 0.4 : t + 0.35) * L, 0)], label: P(hookAt.x + 0.6, -2.1), code: `F${tenth(t)}` }]
  const own = rng.chance(0.5)
  if (own) loads.push({ load: force('G', P(L / 2, 0), 0.8), what: 'das Gewicht des Auslegers, in seiner Mitte', elsewhere: [P(0.9 * L, 0)], label: null, code: 'G' })
  const lowest = Math.min(st.anchor.y, -2.6)
  const items: ThingItem[] = [
    { kind: 'wall', x: 0, y1: lowest - 0.3, y2: Math.max(st.anchor.y, 0) + 0.6, side: 'left', rough: true },
    { kind: 'board', a: A, b: E, thick: 0.18 },
    { kind: 'pin', at: A, base: 'left', to: 0 },
    kind === 'strebe' ? { kind: 'strut', a: C, b: st.anchor } : { kind: 'rope', a: C, b: st.anchor },
    { kind: 'hook', at: hookAt, drop: 1.6, w: 0.6, h: 0.5 },
  ]
  const inner = s < 1
  const strebe = kind === 'strebe'
  return {
    id: 'wandkran',
    tag: `${kind}l${L}w${deg}s${tenth(s)}`,
    noun: noun('Ausleger', 'm', 'Auslegers'),
    shape: 'balken',
    members: [[A, E]],
    spots: [
      {
        joint: J('fest', A, UP, 0, false, { wall: 'left' }),
        real: 'der Bolzen an der Wand',
        why: 'Um den Bolzen lässt sich der Ausleger schwenken; verschieben kann er sich dort nicht.',
        wrongs: [
          { joint: J('einspannung', A, UP, 0, false, { wall: 'left' }), rule: R.eingespannt },
          { joint: J('los', A, UP, 0, false), rule: R.bolzen },
          { joint: J('los', A, axisDir(0), 0, false), rule: R.bolzen },
        ],
      },
      strebe
        ? {
            joint: J('pendel', C, st.dir, 180, inner, { anchor: st.anchor }),
            real: 'die Strebe',
            why: 'Die Strebe ist ein steifer Stab mit einem Gelenk an jedem Ende. Sie überträgt eine Kraft längs ihrer selbst; hier drückt sie den Ausleger nach oben.',
            wrongs: [
              { joint: J('seil', C, st.dir, 180, inner, { anchor: st.anchor }), rule: R.strebe },
              { joint: J('pendel', C, DOWN, 180, inner, { anchor: P(C.x, st.anchor.y) }), rule: R.richtung },
            ],
          }
        : {
            joint: J('seil', C, st.dir, 180, inner, { anchor: st.anchor }),
            real: 'das Zugseil',
            why: 'Das Seil hält den Ausleger von oben. Es kann nur ziehen, längs seiner selbst.',
            wrongs: [
              { joint: J('fest', C, UP, 180, inner), rule: R.kette },
              { joint: J('seil', C, UP, 180, inner, { anchor: P(C.x, 1.5) }), rule: R.richtung },
            ],
          },
    ],
    loads,
    items,
    say: (at, name) =>
      `Der Ausleger eines Wandkrans${own ? ` (Gewicht $${name(1)}$)` : ''} hängt${at(0)} an einem Bolzen an der Wand und wird ${strebe ? `von einer schrägen Strebe${at(1)} gestützt` : `von einem schrägen Seil${at(1)} gehalten`}. Am Haken der Laufkatze hängt eine Last ($${name(0)}$).`,
  }
}

const BUILDERS: Readonly<Record<ThingId, (rng: Rng) => Raw>> = { leiter, bruecke, tuer, balkon, schranke, turmkran, leiterseil, zugbruecke, klappregal, konsole, wandkran }
export const THINGS_AT: Readonly<Record<1 | 2 | 3, readonly ThingId[]>> = {
  1: ['leiter', 'bruecke', 'tuer', 'balkon', 'schranke', 'turmkran'],
  2: ['leiter', 'bruecke', 'tuer', 'balkon', 'schranke', 'turmkran'],
  3: ['leiterseil', 'zugbruecke', 'klappregal', 'konsole', 'wandkran'],
}
// Stufe 1: jede Stelle gleich oft (Ding und Nummer der Stelle)
const SPOTS1: readonly (readonly [ThingId, number])[] = [
  ['leiter', 0],
  ['leiter', 1],
  ['bruecke', 0],
  ['bruecke', 1],
  ['tuer', 0],
  ['tuer', 1],
  ['balkon', 0],
  ['schranke', 0],
  ['schranke', 1],
  ['turmkran', 0],
]

// ---------------------------------------------------------------- Spiegeln und Namen

const mp = (p: Pt) => P(-p.x, p.y)
const swapSide = <S extends string>(s: S): S => (s === 'left' ? 'right' : s === 'right' ? 'left' : s) as S

export function mirrorJoint(j: Joint): Joint {
  return {
    ...j,
    at: mp(j.at),
    dir: mirrorDir(j.dir),
    into: mirrorTheta(j.into),
    ...(j.anchor ? { anchor: mp(j.anchor) } : {}),
    ...(j.wall ? { wall: swapSide(j.wall) } : {}),
    ...(j.face ? { face: [mp(j.face[0]), mp(j.face[1])] as const } : {}),
  }
}

export function mirrorLoad(l: PLoad): PLoad {
  if (l.kind === 'line') return { ...l, x1: -l.x2, x2: -l.x1, shape: l.shape === 'rise' ? 'fall' : l.shape === 'fall' ? 'rise' : 'rect' }
  if (l.kind === 'moment') return { ...l, at: mp(l.at), m: -l.m }
  return { ...l, at: mp(l.at), dir: mirrorDir(l.dir), ...(l.kind === 'rope' ? { pulley: mp(l.pulley) } : {}) } as PLoad
}

export function mirrorItem(it: ThingItem): ThingItem {
  switch (it.kind) {
    case 'ground':
    case 'water':
      return { ...it, x1: -it.x2, x2: -it.x1 }
    case 'books':
      return { ...it, x1: -it.x2, x2: -it.x1 }
    case 'pipe':
      return { ...it, c: mp(it.c) }
    case 'wind':
      return { ...it, at: mp(it.at), toward: it.toward === 'left' ? 'right' : 'left' }
    case 'wall':
      return { ...it, x: -it.x, side: swapSide(it.side) }
    case 'door':
      return { ...it, x1: -it.x2, x2: -it.x1, handleAt: mp(it.handleAt) }
    case 'post':
    case 'tower':
      return { ...it, x: -it.x }
    case 'pin':
      return { ...it, at: mp(it.at), base: swapSide(it.base), ...(it.to !== undefined && it.base !== 'down' ? { to: -it.to } : {}) }
    case 'concrete':
    case 'rollers':
    case 'hinge':
    case 'fork':
    case 'box':
    case 'weight':
    case 'person':
    case 'car':
    case 'hook':
      return { ...it, at: mp(it.at) }
    default:
      return { ...it, a: mp(it.a), b: mp(it.b) }
  }
}

function mirrorRaw(r: Raw): Raw {
  return {
    ...r,
    members: r.members.map(([a, b]) => [mp(a), mp(b)] as const),
    spots: r.spots.map((s) => ({ ...s, joint: mirrorJoint(s.joint), wrongs: s.wrongs.map((w) => ({ ...w, joint: mirrorJoint(w.joint) })) })),
    loads: r.loads.map((l) => ({ ...l, load: mirrorLoad(l.load), elsewhere: l.elsewhere.map(mp), label: l.label ? mp(l.label) : null })),
    items: r.items.map(mirrorItem),
  }
}

// Das Ding mit Namen: Stellen von links nach rechts (bei gleichem x von unten nach oben) A, B, C; Lasten wie nameLoads
export type Thing = {
  readonly id: ThingId
  readonly form: string
  readonly noun: Noun
  readonly shape: Shape
  readonly members: readonly (readonly [Pt, Pt])[]
  readonly spots: readonly Spot[]
  readonly loads: readonly TLoad[]
  readonly items: readonly ThingItem[]
  readonly say: Raw['say']
}

function named(r: Raw): Thing {
  const order = r.spots.map((s, i) => ({ s, i })).sort((p, q) => p.s.joint.at.x - q.s.joint.at.x || p.s.joint.at.y - q.s.joint.at.y)
  const nameOf = (i: number) => 'ABC'[order.findIndex((o) => o.i === i)]
  const spots = r.spots.map((s, i) => ({ ...s, joint: { ...s.joint, name: nameOf(i) }, wrongs: s.wrongs.map((w) => ({ ...w, joint: { ...w.joint, name: nameOf(i) } })) }))
  const renamed = nameLoads(r.loads.map((l) => l.load))
  const loads = r.loads.map((l, k) => ({ ...l, load: renamed[k] }))
  return { id: r.id, form: '', noun: r.noun, shape: r.shape, members: r.members, spots, loads, items: r.items, say: r.say }
}

// ---------------------------------------------------------------- Modelle, Bilder, Texte

// Modell aus Lagern und Lasten (eine Szene des Freischneidens)
function sceneOf(t: Thing, joints: readonly Joint[], loads: readonly PLoad[], special: Joint, form: string): FreiScene {
  const sorted = [...joints].sort((p, q) => p.name.localeCompare(q.name))
  return { shape: t.shape, members: t.members, joints: sorted, rope: null, special, loads, caseKind: caseOf(special), blocks: [BLOCK_OF[caseOf(special)]], form, noun: t.noun }
}

const line180 = (theta: number) => Math.round((((theta % 180) + 180) % 180) * 10) / 10
const pt = (p: Pt) => `${Math.round(p.x * 1000)},${Math.round(p.y * 1000)}`

// Schlüssel eines Lagers im Modell: Loslager und glatte Berührung mit derselben Wirkungslinie gelten als gleich (sie kommen nie
// zusammen unter den Antworten vor), Seil und Pendelstütze nicht (das ist ja der Fehler)
export function jointModelKey(j: Joint): string {
  if (j.kind === 'fest' || j.kind === 'einspannung') return `${j.kind}@${pt(j.at)}`
  if (j.kind === 'los' || j.kind === 'kontakt' || j.kind === 'kante') return `d@${pt(j.at)}:${line180(j.dir.theta)}`
  return `${j.kind}@${pt(j.at)}:${line180(j.dir.theta)}`
}

const loadKey = (l: PLoad) => (l.kind === 'line' ? `${l.name}:${l.x1},${l.x2}` : l.kind === 'moment' ? `${l.name}@${pt(l.at)}` : `${l.name}@${pt(l.at)}`)
export const modelKey = (joints: readonly Joint[], loads: readonly PLoad[]) => [...joints.map(jointModelKey).sort(), '|', ...loads.map(loadKey).sort()].join(';')

const lineWord = (theta: number) => {
  const t = line180(theta)
  return t === 0 ? 'waagrecht' : t === 90 ? 'senkrecht' : 'schräg'
}

// Lager im Modell in Worten (ohne Artikel), wie unter den Antworten
export function supportWord(j: Joint): string {
  switch (j.kind) {
    case 'fest':
      return 'Festlager'
    case 'einspannung':
      return 'Einspannung'
    case 'los':
      return `Loslager, Kraft ${lineWord(j.dir.theta)}`
    case 'kontakt':
      return j.surface === 'wall' ? 'glatte Wand, Kraft waagrecht' : j.surface === 'slope' ? 'glatte schräge Fläche' : 'glatte Auflage, Kraft senkrecht'
    case 'pendel':
      return `Pendelstütze, ${lineWord(j.dir.theta)}`
    case 'seil':
      return `Seil, ${lineWord(j.dir.theta)}`
    default:
      return 'Anschluss'
  }
}

// Lage einer Last im Modell in Worten (für Vorlesehilfen): Anteil der Breite des Tragwerks von links
function placeWord(l: PLoad, members: readonly (readonly [Pt, Pt])[]): string {
  if (l.kind === 'line') return `$${l.name}$ verteilt`
  if (l.kind === 'moment') return `$${l.name}$`
  const xs = members.flatMap(([a, b]) => [a.x, b.x])
  const x1 = Math.min(...xs)
  const x2 = Math.max(...xs)
  const f = x2 - x1 > 1e-9 ? (l.at.x - x1) / (x2 - x1) : 0.5
  return `$${l.name}$ bei ${Math.round(f * 100)} % der Breite von links`
}

function modelWords(joints: readonly Joint[], loads: readonly PLoad[], members: readonly (readonly [Pt, Pt])[]): string {
  const js = [...joints].sort((p, q) => p.name.localeCompare(q.name)).map((j) => `${supportWord(j)} in $${j.name}$`)
  return `Modell: ${js.join('; ')}; ${loads.length > 0 ? `Lasten ${loads.map((l) => placeWord(l, members)).join(', ')}` : 'keine Lasten'}`
}

// Modelle als Antworten größer (bis 200 px hoch): An der hohen, schmalen Tür drängten sich sonst die Namen
const modelFigure = (scene: FreiScene): PlanarFigure => ({ ...sceneFigure(scene), compact: true, large: true })

// Bild des Dings: alle Teile, die Stellen mit Namen (Stufe 1 nur die gefragte), die Namen der Lasten mit Bild
function thingFigure(t: Thing, shown: readonly number[]): ThingFigure {
  return {
    kind: 'thing',
    items: t.items,
    spots: shown.map((i) => ({ at: t.spots[i].joint.at, name: t.spots[i].joint.name })),
    labels: t.loads.filter((l) => l.label !== null).map((l) => ({ at: l.label!, tex: l.load.name })),
  }
}

// ---------------------------------------------------------------- Schritte

// Stufe 1: Welches Lager passt an der Stelle? (vier Ausschnitte mit dem Lager)
function spotStep(rng: Rng, t: Thing, i: number): GuidedStep {
  const s = t.spots[i]
  const j = s.joint
  const right = jointModelKey(j)
  const seen = new Set([right])
  const cands: Cand[] = []
  for (const w of s.wrongs) {
    const key = jointModelKey(w.joint)
    if (seen.has(key)) continue
    seen.add(key)
    cands.push({ content: supportWord(w.joint), figure: detailFigure(w.joint, [], true), rule: w.rule, key })
  }
  const wrongs = pickWrongs(rng, cands)
  const choices = rng.shuffle([choice('richtig', supportWord(j), true, detailFigure(j, [], true)), ...wrongs.map((w, k) => choice(`falsch-${k}`, w.content, false, w.figure, w.rule))])
  return {
    id: 'lagerwahl',
    title: `Modell für $${j.name}$`,
    question: `In $${j.name}$ ist ${s.real}. Welches Lager ist dafür das richtige Modell?`,
    choices,
    hint: 'Frag dich, was das Ding an dieser Stelle tun kann: gleiten oder rollen, sich drehen oder gar nichts. Was es nicht kann, verhindert das Lager mit einer Kraft oder einem Moment.',
    explanation: { detailed: `${s.why} Im Modell: ${supportWord(j)}.`, short: `${capital(s.real)}: ${supportWord(j)}.` },
    established: [T`\text{${j.name}: ${supportWord(j)}}`],
    cards: [CARD_MODELL],
  }
}

// Stufe 2 und 3: Welches Modell passt zum Ding? (vier Modelle; falsch: ein Lager verwechselt, eine Last verschoben oder vergessen)
function modelStep(rng: Rng, t: Thing, scene: FreiScene): GuidedStep {
  const joints = t.spots.map((s) => s.joint)
  const loads = t.loads.map((l) => l.load)
  const right = modelKey(joints, loads)
  const seen = new Set([right])
  const make = (js: readonly Joint[], ls: readonly PLoad[], rule: string): Cand[] => {
    const key = modelKey(js, ls)
    if (seen.has(key)) return []
    seen.add(key)
    return [{ content: modelWords(js, ls, t.members), figure: modelFigure(sceneOf(t, js, ls, scene.special, scene.form)), rule, key }]
  }
  const support = t.spots.flatMap((s, i) => s.wrongs.flatMap((w) => make(joints.map((j, k) => (k === i ? w.joint : j)), loads, w.rule)))
  const others: Cand[] = []
  t.loads.forEach((l, k) => {
    for (const p of l.elsewhere) {
      const moved = l.load.kind === 'force' ? { ...l.load, at: p } : l.load
      others.push(...make(joints, loads.map((x, m) => (m === k ? moved : x)), R.last))
    }
    others.push(...make(joints, loads.filter((_, m) => m !== k), R.fehlt))
  })
  const wrongs = pickWrongs(rng, [...support, ...others], support)
  const choices = rng.shuffle([choice('richtig', modelWords(joints, loads, t.members), true, modelFigure(scene)), ...wrongs.map((w, k) => choice(`falsch-${k}`, w.content, false, w.figure, w.rule))])
  const spotsText = t.spots.map((s) => `In $${s.joint.name}$ ist ${s.real}: ${s.why} Im Modell: ${supportWord(s.joint)}.`).join(' ')
  const loadsText = t.loads.map((l) => `$${l.load.name}$ für ${l.what}`).join(', ')
  return {
    id: 'modell',
    title: 'Modell',
    question: `Welches Modell passt ${zumN(t.noun)}?`,
    choices,
    pictureColumns: 1,
    hint: 'Geh die Stellen einzeln durch: Was kann das Ding dort tun, gleiten, sich drehen oder gar nichts? Dann die Lasten: Wo greift welche an?',
    explanation: { detailed: `${spotsText} Die Lasten: ${loadsText}.`, short: t.spots.map((s) => `${supportWord(s.joint)} in $${s.joint.name}$`).join(', ') },
    established: [T`\text{Modell: }${t.spots.map((s) => T`\text{${s.joint.name}: ${supportWord(s.joint)}}`).join(T`,\ `)}`],
    cards: [CARD_MODELL],
  }
}

// ---------------------------------------------------------------- Aufgabe

export type ThingTask = GuidedTaskBase & {
  readonly statics: ThingFigure
  readonly resultStatics: PlanarFigure
  readonly scene: FreiScene
  readonly thing: Thing
  // Stufe 1: Nummer der gefragten Stelle in thing.spots
  readonly asked: number | null
  readonly blocks: readonly string[]
  readonly form: string
}

// Gestalt, Spiegeln, Namen; null, wenn das Modell nicht gültig ist (dann neu ziehen)
function makeThing(rng: Rng, id: ThingId, level: number): Thing | null {
  const raw = BUILDERS[id](rng)
  const flip = rng.chance(0.5)
  const t = named(flip ? mirrorRaw(raw) : raw)
  if (!validModel(t.members, t.spots.map((s) => s.joint), t.loads.map((l) => l.load))) return null
  const form = `tm-frei|${level}|modell|${id}|${raw.tag}|${flip ? 's' : 'n'}|${raw.loads.map((l) => l.code).join(',')}`
  return { ...t, form }
}

function assemble(ref: TaskRef, t: Thing, asked: number | null, rng: Rng): ThingTask {
  const joints = t.spots.map((s) => s.joint)
  const loads = t.loads.map((l) => l.load)
  const special = asked === null ? joints[0] : joints[asked]
  const form = asked === null ? t.form : `${t.form}|${asked}`
  const scene = sceneOf(t, joints, loads, special, form)
  const steps: GuidedStep[] =
    asked === null ? [modelStep(rng, t, scene), wholeStep(rng, scene)] : [spotStep(rng, t, asked), detailStep(rng, scene, BLOCK_OF[caseOf(special)], 1)]
  const shown = asked === null ? t.spots.map((_, i) => i) : [asked]
  const at = (i: number) => (shown.includes(i) ? ` in $${t.spots[i].joint.name}$` : '')
  return {
    ref,
    instruction: asked === null ? `Mach aus dem echten Ding ein Modell und schneide es frei` : `Finde das Modell für die Stelle $${special.name}$`,
    note: t.say(at, (k) => t.loads[k].load.name),
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: asked === null ? 'Modell und Freikörperbild' : `Modell in $${special.name}$`,
    resultText: asked === null ? t.spots.map((s) => `${supportWord(s.joint)} in $${s.joint.name}$`).join(', ') : supportWord(special),
    statics: thingFigure(t, shown),
    resultStatics: freeBodyFigure(scene, { release: true }),
    scene,
    thing: t,
    asked,
    blocks: [MODELL_BLOCK],
    form,
  }
}

const cache = new Map<string, ThingTask>()

export function buildThingTask(ref: TaskRef): ThingTask {
  const level = Math.min(3, Math.max(1, ref.level)) as 1 | 2 | 3
  const k = `${ref.level}:${ref.seed}`
  const hit = cache.get(k)
  if (hit) return hit
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  for (let g = 0; g < 60; g++) {
    const rng = createRng(`tm-modell:${level}:${s}:${g}`)
    const [id, asked] = level === 1 ? rng.pick(SPOTS1) : [rng.pick(THINGS_AT[level]), null]
    const t = makeThing(rng, id, level)
    if (!t) continue
    const task = assemble(ref, t, asked, rng)
    if (task.steps.some((st) => st.choices.length < 4)) continue
    if (cache.size > 200) cache.clear()
    cache.set(k, task)
    return task
  }
  throw new Error(`Keine Aufgabe „Vom echten Ding zum Modell“ für ${k}`)
}
