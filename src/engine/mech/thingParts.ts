import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { type Joint, type JointKind, correctArrows } from './freeBody.ts'
import { type PairGeo, type PairLink, type PairPlan, type PairScene, type Disc, geoLeiter, geoWalzen, pairSceneFigure, pairSceneOf, pairSeparatedFigure, partStep as pairPartStep, wholeStep as pairWholeStep } from './freeBodyPair.ts'
import { type PartsScene, type Side, partsFigure, partsSceneFigure, partsSceneOf, partsStep, solveParts, wholeStep as partsWholeStep } from './freeBodyParts.ts'
import { type Cand, type Noun, P, capital, choice, jointOf, mirrorTheta, nameLoads, pickWrongs, zumN } from './freeBodyTasks.ts'
import { type Direction, type PLoad, type Pt, axisDir } from './planar.ts'
import type { PlanarFigure } from './planarFigure.ts'
import type { ThingFigure, ThingItem } from './thingFigure.ts'
import { CARD_MODELL, MODELL_BLOCK, MODELL_R, mirrorItem, mirrorJoint, mirrorLoad, modelKey, supportWord } from './thingTasks.ts'

// Tätigkeit „Freischneiden“, Baustein „Vom echten Ding zum Modell“, Stufen 4 und 5 (M11 Schritt 2d-2a, docs/PLAN-M11.md): echte
// Dinge aus mehreren Teilen. Zu den Lagern kommen die Verbindungen zwischen den Teilen: ein Gelenk (Bolzen zwischen zwei Teilen),
// ein Seil zwischen zwei Teilen oder eine glatte Berührung.
// Stufe 4 (zwei Teile, ein Gelenk; Modell eine Szene aus freeBodyParts.ts): Brücke über zwei Felder mit Gelenk, Klappbrücke,
// Rahmen einer Halle, Satteldach. Stufe 5 (Modell eine Szene aus freeBodyPair.ts): Stehleiter mit Seil, zwei Rohre in einer Kiste.
// Schritte: „Welches Modell passt?“ (vier Modelle; falsch: ein Lager verwechselt, das Gelenk als feste Ecke, das Seil vergessen,
// eine Last verschoben oder vergessen; nie gleichwertig), dann freischneiden wie in den Stufen 4 und 5 der Tätigkeit: das Ganze,
// dann Teil für Teil. Erst die Gestalt (Zufall), dann wahlweise gespiegelt, dann Namen: Lager von links nach rechts A, B, C.

export const MODELL_PARTS_RULES: readonly string[] = ['tm-frei-modell-starr', 'tm-frei-modell-verbindung']
export const CARD_MODELL_TEILE = 'tm-modell-teile'
const R = { ...MODELL_R, starr: 'tm-frei-modell-starr', verbindung: 'tm-frei-modell-verbindung' } as const

export const PARTS_THING_IDS = ['gelenkbruecke', 'klappbruecke', 'halle', 'dach', 'stehleiter', 'rohre'] as const
export type PartsThingId = (typeof PARTS_THING_IDS)[number]
export const PARTS_THINGS_AT: Readonly<Record<4 | 5, readonly PartsThingId[]>> = {
  4: ['gelenkbruecke', 'klappbruecke', 'halle', 'dach'],
  5: ['stehleiter', 'rohre'],
}

type Seg = readonly [Pt, Pt]

// Verwechslung an einer Stelle: falsches Lager (gleicher Punkt), wahlweise zugleich an anderen Stellen (Nummer der Stelle, Lager),
// und der typische Fehler
type MWrong = { readonly joint: Joint; readonly rule: string; readonly also?: readonly (readonly [number, Joint])[] }
// Stelle am echten Ding: richtiges Lager mit seinem Teil, die Stelle in Worten (Nominativ mit Artikel), warum dieses Lager
type MSpot = { readonly joint: Joint; readonly part: number; readonly real: string; readonly why: string; readonly wrongs: readonly MWrong[] }
// Last am Ding mit ihrem Teil; elsewhere: falsche Stellen (immer mit anderer Wirkungslinie), label: Name im Bild (null: ohne)
type MLoad = { readonly load: PLoad; readonly part: number; readonly what: string; readonly elsewhere: readonly Pt[]; readonly label: Pt | null; readonly code: string }
// Verbindung zwischen den Teilen mit ihrer Erklärung (ganzer Satz mit Namen)
type MLink = { readonly link: PairLink; readonly text: string }
// falsches Modell der Verbindungen: Gelenk als feste Ecke, Seil vergessen
type ConnWrong = { readonly conn: 'starr' | 'ohne-seil'; readonly rule: string }

type RawM = {
  readonly id: PartsThingId
  readonly tag: string
  readonly noun: Noun
  // „zu den Rohren“, wenn zumN(noun) nicht passt (Mehrzahl)
  readonly to?: string
  // parts: Modell aus freeBodyParts.ts (zwei Teile, ein Gelenk); pair: aus freeBodyPair.ts (Plan leiter bzw. walzen)
  readonly kind: 'parts' | 'pair'
  readonly plan: string
  readonly segs: readonly (readonly Seg[])[]
  readonly discs: readonly (Disc | null)[]
  readonly spots: readonly MSpot[]
  readonly links: readonly MLink[]
  readonly loads: readonly MLoad[]
  readonly items: readonly ThingItem[]
  readonly connWrongs: readonly ConnWrong[]
  // beim Spiegeln tauschen die Teile (Teil 0 bleibt der linke); Rohre: Teil 0 bleibt das untere
  readonly swap: boolean
  // Beschreibung; n(i): Name der Stelle i als Formel, l(k): Name der Last k
  readonly say: (n: (i: number) => string, l: (k: number) => string) => string
}

const T = String.raw
const DOWN = axisDir(270)
const UP = axisDir(90)
const force = (at: Pt, magnitude: number, dir = DOWN, name = 'F'): PLoad => ({ kind: 'force', name, at, magnitude, dir })
const J = (kind: JointKind, at: Pt, dir: Direction, into: number, inner: boolean, extra: Partial<Joint> = {}) => jointOf(kind, at, dir, into, inner, extra)
const noun = (word: string, genus: 'm' | 'f' | 'n', genitive: string): Noun => ({ word, genus, genitive })
const r2 = (x: number) => Math.round(x * 100) / 100
const deg = (x: number, y: number) => ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360
const lerp = (a: Pt, b: Pt, t: number) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)
const range = (x1: number, x2: number, step = 0.5) => {
  const out: number[] = []
  for (let x = x1; x <= x2 + 1e-9; x += step) out.push(r2(x))
  return out
}
const listText = (xs: readonly string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} und ${xs.at(-1)}` : (xs[0] ?? ''))

// eine andere Stelle auf demselben waagrechten Teil (lo bis hi), um d zur Mitte hin verschoben; passt keine Richtung, das fernere Ende
// (mindestens 0,5 m entfernt), sonst keine (dann gibt es für diese Last kein Modell mit verschobener Last)
function shiftOn(x: number, lo: number, hi: number, d: number): Pt[] {
  const up = x + d <= hi + 1e-9
  const down = x - d >= lo - 1e-9
  if (up && (!down || x - lo < hi - x)) return [P(r2(x + d), 0)]
  if (down) return [P(r2(x - d), 0)]
  const end = hi - x > x - lo ? hi : lo
  return Math.abs(end - x) >= 0.5 - 1e-9 ? [P(r2(end), 0)] : []
}

// andere Stellen auf einem schrägen Stab der Länge len (Anteil vom Anfang) für ein falsches Modell: mindestens 0,5 m von den Enden (Lager,
// Ecke, Gelenk) und 0,2 vom Anteil s entfernt
const otherShares = (s: number, len: number) => range(0.15, 0.85, 0.05).filter((u) => Math.abs(u - s) >= 0.2 - 1e-9 && u * len >= 0.5 - 1e-9 && (1 - u) * len >= 0.5 - 1e-9)

// Namen der Lasten im Text: „($F_1$, $F_2$)“
const names = (ks: readonly number[], l: (k: number) => string) => `(${ks.map((k) => `$${l(k)}$`).sort().join(', ')})`

// ---------------------------------------------------------------- Stufe 4: zwei Teile, ein Gelenk

const BOLZEN_WHY = 'Der Bolzen hält das Teil an dieser Stelle in jeder Richtung fest; um ihn kann es sich ein wenig drehen.'
const ROLLEN_WHY = 'Auf den Rollen kann die Brücke längs rollen, etwa wenn sie sich in der Sonne ausdehnt. Sie halten sie nur senkrecht zur Rollbahn.'
const gelenkText = (what: string) => `In $G$ ${what}: Dort können sich die beiden Teile gegeneinander drehen. Im Modell: ein Gelenk, es überträgt zwei Kräfte und kein Moment.`

// Brücke über zwei Felder: an einem Ufer Lagerbock mit Bolzen, auf einem Pfeiler im Fluss und am anderen Ufer Rollen; im zweiten
// Feld sind die beiden Teile der Fahrbahn mit einem Bolzen verbunden (Gelenkträger)
function gelenkbruecke(rng: Rng): RawM {
  const b = rng.pick([6, 7, 8])
  const g = b + rng.pick([2, 2.5])
  const L = g + rng.pick([6, 7, 8])
  const A = P(0, 0)
  const B = P(b, 0)
  const G = P(g, 0)
  const C = P(L, 0)
  const bank = -0.6
  const pierTop = -0.45
  // Autos: je Teil eines (im Feld, 2,5 m von den Ufern, 3,5 m von Pfeiler und Gelenk: Deren Namen stehen seitlich über dem Ring, sonst
  // stießen sie an das Auto), manchmal dazu eine Person, 2,5 m von den Autos, 1,5 m von Pfeiler und Gelenk und 1 m von den Ufern
  const fields: readonly (readonly [number, number, number])[] = [
    [2.5, b - 3.5, 0],
    [g + 3.5, L - 2.5, 1],
  ]
  const cars = fields.map(([lo, hi, part]) => ({ x: rng.pick(range(lo, hi)), part }))
  const part = (x: number) => (x < g ? 0 : 1)
  const span = (p: number) => (p === 0 ? ([1.5, b - 1.5] as const) : ([g + 1.5, L - 1.5] as const))
  const loads: MLoad[] = cars.map((c) => ({ load: force(P(c.x, 0), 3), part: c.part, what: 'das Auto, in seiner Mitte', elsewhere: shiftOn(c.x, ...span(c.part), 2), label: P(c.x, 1.9), code: `F${c.part}@${c.x}` }))
  const spots = range(1, L - 1).filter((x) => [0, L].every((s) => Math.abs(x - s) >= 1 - 1e-9) && [b, g].every((s) => Math.abs(x - s) >= 1.5 - 1e-9) && cars.every((c) => Math.abs(c.x - x) >= 2.5 - 1e-9))
  const walker = spots.length > 0 && rng.chance(0.4) ? rng.pick(spots) : null
  if (walker !== null) {
    const p = part(walker)
    const [lo, hi] = p === 0 ? [1, b - 1] : [g + 1, L - 1]
    loads.push({ load: force(P(walker, 0), 1), part: p, what: 'die Person, dort, wo sie steht', elsewhere: shiftOn(walker, lo, hi, 1.5), label: P(walker + 0.5, 1.6), code: `P${p}@${walker}` })
  }
  const items: ThingItem[] = [
    { kind: 'ground', x1: -2.5, x2: 0.9, y: bank, rough: true },
    { kind: 'ground', x1: L - 0.9, x2: L + 2.5, y: bank, rough: true },
    { kind: 'water', x1: 0.9, x2: L - 0.9, y: bank - 0.9 },
    { kind: 'post', x: b, y1: bank - 1.5, y2: pierTop, w: 0.9 },
    { kind: 'board', a: A, b: G, thick: 0.35 },
    { kind: 'board', a: G, b: C, thick: 0.35 },
    { kind: 'pin', at: A, base: 'down', to: bank },
    { kind: 'rollers', at: B, to: pierTop },
    { kind: 'rollers', at: C, to: bank },
    { kind: 'pin', at: G, base: 'none' },
    ...cars.map((c): ThingItem => ({ kind: 'car', at: P(c.x, 0.18), w: 3.2 })),
    ...(walker !== null ? [{ kind: 'person', at: P(walker, 0.18), h: 1.7 } as const] : []),
  ]
  return {
    id: 'gelenkbruecke',
    tag: `b${b}g${g}l${L}`,
    noun: noun('Brücke', 'f', 'Brücke'),
    kind: 'parts',
    plan: 'gelenkbruecke',
    segs: [[[A, G]], [[G, C]]],
    discs: [null, null],
    spots: [
      {
        joint: J('fest', A, UP, 0, false),
        part: 0,
        real: 'der Lagerbock mit dem Bolzen am Ufer',
        why: BOLZEN_WHY,
        wrongs: [
          { joint: J('einspannung', A, UP, 0, false, { wall: 'left' }), rule: R.eingespannt },
          { joint: J('los', A, UP, 0, false), rule: R.bolzen },
        ],
      },
      {
        joint: J('los', B, UP, 180, true),
        part: 0,
        real: 'das Rollenlager auf dem Pfeiler',
        why: ROLLEN_WHY,
        wrongs: [
          { joint: J('fest', B, UP, 180, true), rule: R.gleiten },
          { joint: J('los', B, axisDir(0), 180, true), rule: R.richtung },
        ],
      },
      {
        joint: J('los', C, UP, 180, false),
        part: 1,
        real: 'das Rollenlager am anderen Ufer',
        why: ROLLEN_WHY,
        wrongs: [
          { joint: J('fest', C, UP, 180, false), rule: R.gleiten },
          { joint: J('los', C, axisDir(180), 180, false), rule: R.richtung },
        ],
      },
    ],
    links: [{ link: { kind: 'gelenk', at: G, name: 'G' }, text: gelenkText('sind die beiden Teile der Fahrbahn mit einem Bolzen verbunden') }],
    loads,
    items,
    connWrongs: [{ conn: 'starr', rule: R.starr }],
    swap: true,
    say: (n, l) => {
      const carText = `Auf ihr stehen zwei Autos ${names([0, 1], l)}${walker !== null ? ` und eine Person ${names([2], l)}` : ''}.`
      return `Eine Brücke führt über zwei Felder. Sie liegt an einem Ufer auf einem Lagerbock mit Bolzen (${n(0)}), auf einem Pfeiler im Fluss auf Rollen (${n(1)}) und am anderen Ufer auf Rollen (${n(2)}). In einem Feld sind ihre beiden Teile mit einem Bolzen verbunden ($G$). ${carText}`
    },
  }
}

// Klappbrücke über einen Kanal: Ein festes Stück ist in die Ufermauer einbetoniert, an seinem Ende hängt im Gelenk die Klappe;
// am anderen Ufer liegt sie lose auf Rollen
function klappbruecke(rng: Rng): RawM {
  const g = rng.pick([3, 3.5, 4])
  const L = g + rng.pick([4, 5, 6])
  const A = P(0, 0)
  const G = P(g, 0)
  const B = P(L, 0)
  const bank = -0.6
  const loads: MLoad[] = []
  const items: ThingItem[] = [
    { kind: 'wall', x: 0, y1: -2.2, y2: 1.4, side: 'left', rough: true },
    { kind: 'water', x1: 0, x2: L - 0.9, y: -1.5 },
    { kind: 'ground', x1: L - 0.9, x2: L + 2.2, y: bank, rough: true },
    { kind: 'board', a: A, b: G, thick: 0.4 },
    { kind: 'board', a: G, b: B, thick: 0.25 },
    { kind: 'pin', at: G, base: 'none' },
    { kind: 'rollers', at: B, to: bank },
  ]
  // auf der Klappe ein Auto oder eine Person, wahlweise eine zweite Person; auf dem festen Stück wahlweise eine Person
  const onFlap = range(g + 1.5, L - 1)
  const car = L - g >= 5 && rng.chance(0.4)
  const x1 = car ? rng.pick(range(g + 2, L - 2)) : rng.pick(onFlap)
  const person = (x: number, part: number) => {
    const [lo, hi] = part === 0 ? [1.5, g - 1.5] : [g + 1.5, L - 1]
    loads.push({ load: force(P(x, 0), 1), part, what: 'die Person, dort, wo sie steht', elsewhere: shiftOn(x, lo, hi, 1.5), label: P(x + 0.45, 1.6), code: `P${part}@${x}` })
    items.push({ kind: 'person', at: P(x, 0.13), h: 1.7 })
  }
  if (car) {
    loads.push({ load: force(P(x1, 0), 3), part: 1, what: 'das Auto, in seiner Mitte', elsewhere: shiftOn(x1, g + 1.5, L - 1, 1.5), label: P(x1, 1.9), code: `A1@${x1}` })
    items.push({ kind: 'car', at: P(x1, 0.13), w: 3.2 })
  } else person(x1, 1)
  const second = onFlap.filter((x) => Math.abs(x - x1) >= (car ? 2.5 : 2) - 1e-9)
  if (second.length > 0 && rng.chance(0.4)) person(rng.pick(second), 1)
  if (rng.chance(0.6)) person(rng.pick(range(1.5, g - 1.5)), 0)
  return {
    id: 'klappbruecke',
    tag: `g${g}l${L}`,
    noun: noun('Klappbrücke', 'f', 'Klappbrücke'),
    kind: 'parts',
    plan: 'klappbruecke',
    segs: [[[A, G]], [[G, B]]],
    discs: [null, null],
    spots: [
      {
        joint: J('einspannung', A, UP, 0, false, { wall: 'left' }),
        part: 0,
        real: 'die Stelle, an der das feste Stück in der Ufermauer steckt',
        why: 'Das feste Stück ist in die Ufermauer einbetoniert: Dort kann es sich weder verschieben noch drehen, sonst klappte es herunter.',
        wrongs: [
          { joint: J('fest', A, UP, 0, false, { wall: 'left' }), rule: R.moment },
          { joint: J('los', A, UP, 0, false), rule: R.moment },
        ],
      },
      {
        joint: J('los', B, UP, 180, false),
        part: 1,
        real: 'das Rollenlager am anderen Ufer, auf dem die Klappe lose aufliegt',
        why: 'Auf den Rollen kann die Klappe längs rollen und beim Hochklappen abheben. Sie halten sie nur senkrecht zur Rollbahn.',
        wrongs: [
          { joint: J('fest', B, UP, 180, false), rule: R.gleiten },
          { joint: J('einspannung', B, UP, 180, false, { wall: 'right' }), rule: R.eingespannt },
          { joint: J('los', B, axisDir(180), 180, false), rule: R.richtung },
        ],
      },
    ],
    links: [{ link: { kind: 'gelenk', at: G, name: 'G' }, text: gelenkText('hängt die Klappe an einem Bolzen am festen Stück, um ihn lässt sie sich hochklappen') }],
    loads,
    items,
    connWrongs: [{ conn: 'starr', rule: R.starr }],
    swap: true,
    say: (n, l) => {
      const flap = loads.flatMap((x, k) => (x.part === 1 ? [k] : []))
      const fixed = loads.flatMap((x, k) => (x.part === 0 ? [k] : []))
      const onIt = car ? (flap.length > 1 ? `Auf der Klappe stehen ein Auto und eine Person ${names(flap, l)}.` : `Auf der Klappe steht ein Auto ${names(flap, l)}.`) : flap.length > 1 ? `Auf der Klappe stehen zwei Personen ${names(flap, l)}.` : `Auf der Klappe steht eine Person ${names(flap, l)}.`
      return `Eine Klappbrücke über einen Kanal: Ein festes Stück ragt aus der Ufermauer, in die es einbetoniert ist (${n(0)}). An seinem Ende hängt die Klappe an einem Bolzen ($G$), um den sie sich hochklappen lässt; am anderen Ufer liegt sie lose auf Rollen (${n(1)}). ${onIt}${fixed.length > 0 ? ` Auf dem festen Stück steht eine Person ${names(fixed, l)}.` : ''}`
    },
  }
}

// Rahmen einer Halle mit Satteldach: zwei Stützen auf je einem Lagerbock mit Bolzen, oben im First mit einem Bolzen verbunden
// (Dreigelenkrahmen). Lasten: Wind gegen eine Stütze, Lasten am Haken unter dem Dach
function halle(rng: Rng): RawM {
  const h = rng.pick([3, 4])
  const c = rng.pick([3, 4, 5])
  const r = rng.pick([1, 1.5])
  const A = P(0, 0)
  const B = P(2 * c, 0)
  const E0 = P(0, h)
  const E1 = P(2 * c, h)
  const G = P(c, h + r)
  const ground = -0.4
  const loads: MLoad[] = []
  const items: ThingItem[] = [
    { kind: 'ground', x1: -1.8, x2: 2 * c + 1.8, y: ground, rough: true },
    { kind: 'board', a: A, b: E0, thick: 0.3 },
    { kind: 'board', a: E0, b: G, thick: 0.3 },
    { kind: 'board', a: G, b: E1, thick: 0.3 },
    { kind: 'board', a: E1, b: B, thick: 0.3 },
    { kind: 'pin', at: A, base: 'down', to: ground },
    { kind: 'pin', at: B, base: 'down', to: ground },
    { kind: 'pin', at: G, base: 'none' },
  ]
  const len = Math.hypot(c, r)
  // Stellen auf einem Dachträger: Anteil vom Traufpunkt aus, mindestens 0,5 m von der Ecke und 1,5 m vom First
  const ts = [0.2, 0.3, 0.4, 0.5, 0.6].filter((t) => t * len >= 0.5 && (1 - t) * len >= 1.5)
  const hook = (part: number, t: number) => {
    const [e, f] = part === 0 ? [E0, G] : [E1, G]
    const at = lerp(e, f, t)
    const other = otherShares(t, len)
    loads.push({ load: force(at, rng.pick([2, 3])), part, what: 'die Last am Haken, dort, wo der Haken am Dach hängt', elsewhere: [lerp(e, f, rng.pick(other))], label: P(at.x + (G.x > at.x ? 0.75 : -0.75), at.y - 1.7), code: `H${part}@${t}` })
    items.push({ kind: 'hook', at, drop: 1.1, w: 0.6, h: 0.45 })
  }
  // Wind gegen die Stütze eines Teils (von außen nach innen), 1,5 m über dem Lager, 0,5 m unter der Ecke
  const windPart = rng.pick([0, 1])
  const wind = rng.chance(0.75)
  const ys = range(1.5, h - 0.5)
  if (wind) {
    const y = rng.pick(ys)
    const x = windPart === 0 ? 0 : 2 * c
    const toward = windPart === 0 ? 'right' : 'left'
    const other = ys.filter((u) => Math.abs(u - y) >= 1 - 1e-9)
    loads.push({ load: force(P(x, y), 2, axisDir(windPart === 0 ? 0 : 180)), part: windPart, what: 'den Wind, der gegen die Stütze drückt', elsewhere: other.length > 0 ? [P(x, rng.pick(other))] : [], label: P(x + (windPart === 0 ? -1.1 : 1.1), y + 0.75), code: `W${windPart}@${y}` })
    items.push({ kind: 'wind', at: P(windPart === 0 ? -0.15 : 2 * c + 0.15, y), toward })
  }
  // Haken: am anderen Teil sicher, am Wind-Teil wahlweise (ohne Wind an beiden)
  hook(1 - windPart, rng.pick(ts))
  if (!wind || rng.chance(0.4)) hook(windPart, rng.pick(ts))
  return {
    id: 'halle',
    tag: `h${h}c${c}r${r * 10}`,
    noun: noun('Rahmen', 'm', 'Rahmens'),
    kind: 'parts',
    plan: 'halle',
    segs: [
      [
        [A, E0],
        [E0, G],
      ],
      [
        [G, E1],
        [E1, B],
      ],
    ],
    discs: [null, null],
    spots: [0, 1].map((k): MSpot => {
      const at = k === 0 ? A : B
      return {
        joint: J('fest', at, UP, 90, false),
        part: k,
        real: 'der Fuß einer Stütze auf ihrem Lagerbock',
        why: 'Die Stütze steht mit einem Bolzen auf dem Lagerbock: Er hält sie in jeder Richtung fest, drehen kann sie sich um ihn ein wenig.',
        wrongs: [
          { joint: J('einspannung', at, UP, 90, false, { wall: 'down' }), rule: R.eingespannt },
          { joint: J('los', at, UP, 90, false), rule: R.bolzen },
        ],
      }
    }),
    links: [{ link: { kind: 'gelenk', at: G, name: 'G' }, text: gelenkText('sind die beiden Hälften des Rahmens im First mit einem Bolzen verbunden') }],
    loads,
    items,
    connWrongs: [{ conn: 'starr', rule: R.starr }],
    swap: true,
    say: (n, l) => {
      const w = loads.flatMap((x, k) => (x.code.startsWith('W') ? [k] : []))
      const hs = loads.flatMap((x, k) => (x.code.startsWith('H') ? [k] : []))
      const windText = w.length > 0 ? ` Wind drückt gegen eine Stütze ${names(w, l)}.` : ''
      const hookText = hs.length > 1 ? ` Unter dem Dach hängen zwei Lasten an Haken ${names(hs, l)}.` : ` Unter dem Dach hängt eine Last an einem Haken ${names(hs, l)}.`
      return `Der Rahmen einer Halle: Zwei Stützen stehen unten auf je einem Lagerbock mit Bolzen (${[n(0), n(1)].sort().join(', ')}); oben im First sind die beiden Hälften mit einem Bolzen verbunden ($G$).${windText}${hookText} Das Gewicht des Rahmens wird vernachlässigt.`
    },
  }
}

// Satteldach aus zwei Sparren: unten mit einer Kerbe auf der Mauer, mit einem Bolzen gesichert; oben im First mit einem Bolzen
// verbunden (Dreigelenkbogen). Lasten: ein Dachdecker auf einem Sparren, eine Last am Haken im Dachboden oder ein zweiter Dachdecker
function dach(rng: Rng): RawM {
  const c = rng.pick([3, 4, 5])
  const t = rng.pick([2.5, 3, 3.5])
  const A = P(0, 0)
  const B = P(2 * c, 0)
  const G = P(c, t)
  const wallTop = -0.15
  const ground = -2.6
  const len = Math.hypot(c, t)
  const ss = [0.3, 0.4, 0.5, 0.6].filter((s) => s * len >= 1.25 && (1 - s) * len >= 1.5)
  const loads: MLoad[] = []
  const items: ThingItem[] = [
    { kind: 'ground', x1: -1.6, x2: 2 * c + 1.6, y: ground, rough: true },
    { kind: 'concrete', at: P(0, wallTop), w: 0.5, h: wallTop - ground },
    { kind: 'concrete', at: P(2 * c, wallTop), w: 0.5, h: wallTop - ground },
    { kind: 'board', a: A, b: G, thick: 0.22 },
    { kind: 'board', a: G, b: B, thick: 0.22 },
    { kind: 'pin', at: A, base: 'down', to: wallTop },
    { kind: 'pin', at: B, base: 'down', to: wallTop },
    { kind: 'pin', at: G, base: 'none' },
  ]
  const foot = (part: number) => (part === 0 ? A : B)
  const place = (part: number, s: number, what: 'person' | 'hook') => {
    const at = lerp(foot(part), G, s)
    const other = otherShares(s, len)
    const side = part === 0 ? -1 : 1
    if (what === 'person') {
      loads.push({ load: force(at, 1), part, what: 'den Dachdecker, dort, wo er auf dem Sparren steht', elsewhere: [lerp(foot(part), G, rng.pick(other))], label: P(at.x + side * 0.7, at.y + 1.3), code: `P${part}@${s}` })
      items.push({ kind: 'person', at, h: 1.7 })
    } else {
      loads.push({ load: force(at, 1.5), part, what: 'die Last am Haken, dort, wo der Haken am Sparren hängt', elsewhere: [lerp(foot(part), G, rng.pick(other))], label: P(at.x - side * 0.75, at.y - 1.5), code: `H${part}@${s}` })
      items.push({ kind: 'hook', at, drop: 0.9, w: 0.55, h: 0.45 })
    }
  }
  const first = rng.pick([0, 1])
  place(first, rng.pick(ss), 'person')
  place(1 - first, rng.pick(ss), rng.chance(0.65) ? 'hook' : 'person')
  return {
    id: 'dach',
    tag: `c${c}t${t * 10}`,
    noun: noun('Dach', 'n', 'Dachs'),
    kind: 'parts',
    plan: 'dach',
    segs: [[[A, G]], [[G, B]]],
    discs: [null, null],
    spots: [0, 1].map((k): MSpot => {
      const at = foot(k)
      const into = k === 0 ? deg(c, t) : deg(-c, t)
      return {
        joint: J('fest', at, UP, into, false),
        part: k,
        real: 'der Fuß eines Sparrens auf der Mauer',
        why: 'Der Sparren sitzt mit einer Kerbe auf der Mauer und ist dort mit einem Bolzen gesichert: Wegrutschen kann er nicht, nur sich ein wenig drehen.',
        wrongs: [
          { joint: J('los', at, UP, into, false), rule: R.bolzen },
          { joint: J('einspannung', at, UP, into, false, { wall: 'down' }), rule: R.eingespannt },
        ],
      }
    }),
    links: [{ link: { kind: 'gelenk', at: G, name: 'G' }, text: gelenkText('stoßen die beiden Sparren im First aneinander und sind mit einem Bolzen verbunden') }],
    loads,
    items,
    connWrongs: [{ conn: 'starr', rule: R.starr }],
    swap: true,
    say: (n, l) => {
      const ps = loads.flatMap((x, k) => (x.code.startsWith('P') ? [k] : []))
      const hs = loads.flatMap((x, k) => (x.code.startsWith('H') ? [k] : []))
      const who = ps.length > 1 ? `Auf jedem Sparren steht ein Dachdecker ${names(ps, l)}.` : `Auf einem Sparren steht ein Dachdecker ${names(ps, l)}, am anderen hängt im Dachboden eine Last an einem Haken ${names(hs, l)}.`
      return `Ein Satteldach aus zwei Sparren: Unten sitzen sie mit einer Kerbe auf den Mauern und sind dort mit einem Bolzen gesichert (${[n(0), n(1)].sort().join(', ')}); oben im First sind sie mit einem Bolzen verbunden ($G$). ${who} Das Gewicht der Sparren wird vernachlässigt.`
    },
  }
}

// ---------------------------------------------------------------- Stufe 5: Stehleiter und Rohre

// Stehleiter (Gestalt aus freeBodyPair.ts): Füße auf glattem Boden, oben ein Gelenk, ein Seil zwischen den Schenkeln; eine Person
// auf einem Schenkel, wahlweise ein Eimer an einer Sprosse
function stehleiter(rng: Rng): RawM | null {
  const geo = geoLeiter(rng)
  if (!geo) return null
  const [[foot0, top]] = geo.segs[0]
  const foot1 = geo.segs[1][0][1]
  const h = top.y
  const rope = geo.links.find((l) => l.kind === 'seil')!
  const c = rope.a.y
  const onLeg = (k: number, y: number) => lerp(k === 0 ? foot0 : foot1, top, y / h)
  const heights = range(0.5, h - 1).filter((y) => Math.abs(y - c) >= 0.5 - 1e-9)
  const loads: MLoad[] = geo.placed.map((p, i) => {
    const y = p.load.kind === 'force' ? p.load.at.y : 0
    const at = onLeg(p.part, y)
    const taken = geo.placed.filter((q) => q !== p && q.part === p.part).map((q) => (q.load.kind === 'force' ? q.load.at.y : 0))
    const other = heights.filter((u) => Math.abs(u - y) >= 1 - 1e-9 && taken.every((v) => Math.abs(u - v) >= 0.5 - 1e-9))
    const side = p.part === 0 ? -1 : 1
    const person = i === 0
    return {
      load: p.load,
      part: p.part,
      what: person ? 'die Person, dort, wo sie auf der Leiter steht' : 'den Eimer, an der Sprosse, an der er hängt',
      elsewhere: other.length > 0 ? [onLeg(p.part, rng.pick(other))] : [],
      label: person ? P(at.x + side * 0.75, at.y + 1.1) : P(at.x + side * 0.7, at.y - 0.75),
      code: p.code,
    }
  })
  const items: ThingItem[] = [
    { kind: 'ground', x1: -0.9, x2: foot1.x + 0.9, y: 0, rough: false },
    { kind: 'ladder', a: foot0, b: top },
    { kind: 'ladder', a: foot1, b: top },
    { kind: 'rope', a: rope.a, b: rope.b },
    { kind: 'pin', at: top, base: 'none' },
    ...loads.map((l, i): ThingItem => {
      const at = l.load.kind === 'force' ? l.load.at : top
      return i === 0 ? { kind: 'person', at, h: 1.7 } : { kind: 'hook', at, drop: 0.35, w: 0.32, h: 0.32 }
    }),
  ]
  const footSpot = (k: number): MSpot => {
    const j = geo.joints[k].joint
    const other = geo.joints[1 - k].joint
    return {
      joint: j,
      part: geo.joints[k].part,
      real: 'ein Fuß auf dem glatten Boden',
      why: 'Der Boden ist glatt: Der Fuß kann auf ihm rutschen, der Boden drückt nur senkrecht nach oben.',
      wrongs: [
        { joint: J('fest', j.at, UP, j.into, false), rule: R.gleiten, also: [[1 - k, J('fest', other.at, UP, other.into, false)]] },
        { joint: J('einspannung', j.at, UP, j.into, false, { wall: 'down' }), rule: R.eingespannt },
      ],
    }
  }
  return {
    id: 'stehleiter',
    tag: geo.tag,
    noun: noun('Stehleiter', 'f', 'Stehleiter'),
    kind: 'pair',
    plan: 'leiter',
    segs: geo.segs,
    discs: geo.discs,
    spots: [footSpot(0), footSpot(1)],
    links: geo.links.map((link) =>
      link.kind === 'gelenk'
        ? { link, text: 'In $G$ sind die beiden Schenkel oben mit einem Gelenk verbunden: Um es lässt sich die Leiter zusammenklappen. Im Modell: ein Gelenk, es überträgt zwei Kräfte und kein Moment.' }
        : { link, text: 'Von $C$ nach $D$ ist ein Seil gespannt: Es hält die Schenkel zusammen und kann nur ziehen. Im Modell: ein Seil zwischen den beiden Teilen, es zieht beide zueinander.' },
    ),
    loads,
    items,
    connWrongs: [
      { conn: 'starr', rule: R.starr },
      { conn: 'ohne-seil', rule: R.verbindung },
    ],
    swap: true,
    say: (n, l) => {
      const bucket = loads.length > 1 ? ` An einer Sprosse hängt ein Eimer ${names([1], l)}.` : ''
      return `Eine Stehleiter: Ihre beiden Schenkel sind oben mit einem Gelenk verbunden ($G$) und stehen auf glattem Boden (${[n(0), n(1)].sort().join(', ')}). Ein Seil von $C$ nach $D$ hält sie zusammen. Auf einem Schenkel steht eine Person ${names([0], l)}.${bucket} Das Gewicht der Leiter wird vernachlässigt.`
    },
  }
}

// Zwei Rohre in einer Kiste (Gestalt aus freeBodyPair.ts, Wände senkrecht): das untere auf dem Boden und an einer Seitenwand, das
// obere auf dem unteren und an der anderen Seitenwand. Im Modell glatte Walzen
function rohre(rng: Rng): RawM | null {
  const geo = geoWalzen(rng, { low: 'wand', high: 'wand' })
  if (!geo) return null
  const [lower, upper] = geo.discs as readonly [Disc, Disc]
  const byName = (n: string) => geo.joints.find((j) => j.joint.name === n)!
  const a = byName('A')
  const b = byName('B')
  const d = byName('D')
  const xL = b.joint.at.x
  const xR = d.joint.at.x
  const top = Math.max(upper.c.y + upper.r, 2 * lower.r) + 0.35
  const loads: MLoad[] = geo.placed.map((p) => {
    const disc = p.part === 0 ? lower : upper
    // eine Stelle neben dem Mittelpunkt, zur Mitte der Kiste hin
    const s = disc.c.x < (xL + xR) / 2 ? 1 : -1
    return { load: p.load, part: p.part, what: p.part === 0 ? 'das Gewicht des unteren Rohrs, in seinem Mittelpunkt' : 'das Gewicht des oberen Rohrs, in seinem Mittelpunkt', elsewhere: [P(r2(disc.c.x + s * 0.6 * disc.r), disc.c.y)], label: null, code: p.code }
  })
  const items: ThingItem[] = [
    { kind: 'ground', x1: xL, x2: xR, y: 0, rough: false },
    { kind: 'wall', x: xL, y1: 0, y2: top, side: 'left', rough: false },
    { kind: 'wall', x: xR, y1: 0, y2: top, side: 'right', rough: false },
    { kind: 'pipe', c: lower.c, r: lower.r },
    { kind: 'pipe', c: upper.c, r: upper.r },
  ]
  const kontakt = (j: Joint, surface: 'flat' | 'wall', theta: number) => J('kontakt', j.at, axisDir(theta), j.into, false, { surface, name: j.name })
  return {
    id: 'rohre',
    tag: geo.tag,
    noun: noun('Rohre', 'n', 'Rohre'),
    to: 'zu den Rohren',
    kind: 'pair',
    plan: 'walzen',
    segs: geo.segs,
    discs: geo.discs,
    spots: [
      {
        joint: a.joint,
        part: 0,
        real: 'der Boden der Kiste unter dem unteren Rohr',
        why: 'Der Boden ist glatt: Er drückt nur senkrecht zu seiner Fläche, also senkrecht nach oben durch den Mittelpunkt des Rohrs.',
        wrongs: [{ joint: kontakt(a.joint, 'wall', 0), rule: R.richtung }],
      },
      {
        joint: b.joint,
        part: 0,
        real: 'eine Seitenwand der Kiste am unteren Rohr',
        why: 'Die Wand ist glatt: Sie drückt nur senkrecht zu ihrer Fläche, also waagrecht durch den Mittelpunkt des Rohrs.',
        wrongs: [{ joint: kontakt(b.joint, 'flat', 90), rule: R.richtung }],
      },
      {
        joint: d.joint,
        part: 1,
        real: 'die andere Seitenwand am oberen Rohr',
        why: 'Die Wand ist glatt: Sie drückt nur senkrecht zu ihrer Fläche, also waagrecht durch den Mittelpunkt des Rohrs.',
        wrongs: [{ joint: kontakt(d.joint, 'flat', 90), rule: R.richtung }],
      },
    ],
    links: geo.links.map((link) => ({
      link,
      text: 'In $C$ liegt das obere Rohr auf dem unteren: Beide sind glatt, sie drücken sich nur senkrecht zur Berührfläche, also längs der Linie durch beide Mittelpunkte. Im Modell: eine Berührung zwischen zwei glatten Walzen.',
    })),
    loads,
    items,
    connWrongs: [],
    swap: false,
    say: (n) =>
      `Zwei Rohre liegen in einer Kiste: das untere (Gewicht $G_1$) auf dem Boden (${n(0)}) und an einer Seitenwand (${n(1)}), das obere (Gewicht $G_2$) auf dem unteren ($C$) und an der anderen Seitenwand (${n(2)}). Boden und Wände der Kiste sind glatt.`,
  }
}

const BUILDERS: Readonly<Record<PartsThingId, (rng: Rng) => RawM | null>> = { gelenkbruecke, klappbruecke, halle, dach, stehleiter, rohre }

// ---------------------------------------------------------------- Spiegeln und Namen

const mp = (p: Pt) => P(-p.x, p.y)

function mirrorLink(l: PairLink, swap: boolean): PairLink {
  if (l.kind === 'gelenk') return { ...l, at: mp(l.at) }
  if (l.kind === 'seil') return swap ? { ...l, a: mp(l.b), b: mp(l.a) } : { ...l, a: mp(l.a), b: mp(l.b) }
  return { ...l, at: mp(l.at), theta: mirrorTheta(l.theta) }
}

function mirrorM(r: RawM): RawM {
  const part = (k: number) => (r.swap ? 1 - k : k)
  const order = <X>(xs: readonly X[]) => (r.swap ? [...xs].reverse() : [...xs])
  return {
    ...r,
    segs: order(r.segs.map((segs) => segs.map(([a, b]) => [mp(a), mp(b)] as const))),
    discs: order(r.discs.map((d) => (d ? { c: mp(d.c), r: d.r } : null))),
    spots: r.spots.map((s) => ({
      ...s,
      joint: mirrorJoint(s.joint),
      part: part(s.part),
      wrongs: s.wrongs.map((w) => ({ ...w, joint: mirrorJoint(w.joint), ...(w.also ? { also: w.also.map(([k, j]) => [k, mirrorJoint(j)] as const) } : {}) })),
    })),
    links: r.links.map((l) => ({ ...l, link: mirrorLink(l.link, r.swap) })),
    loads: r.loads.map((l) => ({ ...l, load: mirrorLoad(l.load), part: part(l.part), elsewhere: l.elsewhere.map(mp), label: l.label ? mp(l.label) : null })),
    items: r.items.map(mirrorItem),
  }
}

// Das Ding mit Namen: Stellen ohne Namen von links nach rechts (bei gleichem x von unten nach oben) A, B, C; Lasten wie nameLoads
export type PartsThing = RawM & { readonly form: string }

function named(r: RawM): RawM {
  const order = r.spots.map((s, i) => ({ s, i })).sort((p, q) => p.s.joint.at.x - q.s.joint.at.x || p.s.joint.at.y - q.s.joint.at.y)
  const preset = r.spots.every((s) => s.joint.name !== '')
  const nameOf = (i: number) => (preset ? r.spots[i].joint.name : 'ABCD'[order.findIndex((o) => o.i === i)])
  const spots = r.spots.map((s, i) => ({
    ...s,
    joint: { ...s.joint, name: nameOf(i) },
    wrongs: s.wrongs.map((w) => ({ ...w, joint: { ...w.joint, name: nameOf(i) }, ...(w.also ? { also: w.also.map(([k, j]) => [k, { ...j, name: nameOf(k) }] as const) } : {}) })),
  }))
  const renamed = nameLoads(r.loads.map((l) => l.load))
  return { ...r, spots, loads: r.loads.map((l, k) => ({ ...l, load: renamed[k] })) }
}

// ---------------------------------------------------------------- Modelle als Antworten

// Ein Modell des Dings: Lager mit ihrem Teil (nach Namen sortiert), Verbindungen, wahlweise das Gelenk als feste Ecke, Lasten
export type MVariant = {
  readonly joints: readonly { readonly joint: Joint; readonly part: number }[]
  readonly links: readonly PairLink[]
  readonly rigid: { readonly at: Pt; readonly name: string } | null
  readonly loads: readonly { readonly load: PLoad; readonly part: number }[]
}
// falsches Modell unter den Antworten (alle Kandidaten, auch die nicht gewählten; für Tests)
export type MCandidate = MVariant & { readonly rule: string; readonly key: string; readonly content: string }

type MModel = { readonly kind: 'parts'; readonly scene: PartsScene } | { readonly kind: 'pair'; readonly scene: PairScene }

const sortJoints = (js: readonly { readonly joint: Joint; readonly part: number }[]) => [...js].sort((p, q) => p.joint.name.localeCompare(q.joint.name))

const linkKey = (l: PairLink) => (l.kind === 'seil' ? `seil:${l.names.join('')}` : `${l.kind}:${l.name}`)
const variantKey = (v: MVariant) => `${modelKey(v.joints.map((j) => j.joint), v.loads.map((l) => l.load))}|${v.links.map(linkKey).sort().join(',')}|${v.rigid ? `starr:${v.rigid.name}` : ''}`

const linkWord = (l: PairLink) => (l.kind === 'gelenk' ? `Gelenk in $${l.name}$` : l.kind === 'seil' ? `Seil von $${l.names[0]}$ nach $${l.names[1]}$` : `Berührung in $${l.name}$`)

// Breite und Höhe des Dings im Modell (für die Lage der Lasten in Worten)
function extent(t: RawM): { readonly x1: number; readonly x2: number; readonly y1: number; readonly y2: number } {
  const xs = [...t.segs.flat().flatMap(([a, b]) => [a.x, b.x]), ...t.discs.flatMap((d) => (d ? [d.c.x - d.r, d.c.x + d.r] : []))]
  const ys = [...t.segs.flat().flatMap(([a, b]) => [a.y, b.y]), ...t.discs.flatMap((d) => (d ? [d.c.y - d.r, d.c.y + d.r] : []))]
  return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) }
}

// Lage einer Last in Worten (für Vorlesehilfen): senkrecht nach dem Anteil der Breite, waagrecht nach dem Anteil der Höhe
function placeWord(l: PLoad, t: RawM): string {
  if (l.kind !== 'force') return `$${l.name}$ verteilt`
  const e = extent(t)
  const share = (v: number, a: number, b: number) => Math.round((b - a > 1e-9 ? (v - a) / (b - a) : 0.5) * 100)
  if (Math.abs(Math.sin((l.dir.theta * Math.PI) / 180)) < 1e-9) return `$${l.name}$ waagrecht bei ${share(l.at.y, e.y1, e.y2)} % der Höhe von unten`
  return `$${l.name}$ bei ${share(l.at.x, e.x1, e.x2)} % der Breite von links`
}

function variantWords(t: RawM, v: MVariant): string {
  const js = sortJoints(v.joints).map((j) => `${supportWord(j.joint)} in $${j.joint.name}$`)
  const ls = [...v.links.map(linkWord), ...(v.rigid ? [`feste Ecke in $${v.rigid.name}$`] : [])]
  return `Modell: ${[...js, ...ls].join('; ')}; Lasten ${v.loads.map((l) => placeWord(l.load, t)).join(', ')}`
}

// Bild eines Modells als Antwort (groß, ohne Maßketten): aus der Szene mit anderen Lagern, Verbindungen und Lasten
function variantFigure(model: MModel, v: MVariant): PlanarFigure {
  const joints = sortJoints(v.joints)
  const base = { joints: joints.map((j) => j.joint), jointPart: joints.map((j) => j.part), loads: v.loads.map((l) => l.load), loadPart: v.loads.map((l) => l.part) }
  if (model.kind === 'parts') {
    const fig = partsSceneFigure({ ...model.scene, ...base, jointPart: base.jointPart as Side[], loadPart: base.loadPart as Side[] })
    return { ...fig, ...(v.rigid ? { hinges: [] } : {}), compact: true, large: true }
  }
  const fig = pairSceneFigure({ ...model.scene, ...base, links: v.links })
  return { ...fig, ...(v.rigid ? { points: [...fig.points, { at: v.rigid.at, name: v.rigid.name }] } : {}), compact: true, large: true }
}

const rightVariant = (t: RawM): MVariant => ({
  joints: sortJoints(t.spots.map((s) => ({ joint: s.joint, part: s.part }))),
  links: t.links.map((l) => l.link),
  rigid: null,
  loads: t.loads.map((l) => ({ load: l.load, part: l.part })),
})

// alle falschen Modelle: ein Lager verwechselt (wahlweise mehrere zugleich), die Verbindungen falsch, eine Last verschoben oder
// vergessen; doppelte und gleiche wie das richtige fallen weg
function candidates(t: RawM): { readonly support: MCandidate[]; readonly conn: MCandidate[]; readonly loads: MCandidate[] } {
  const right = rightVariant(t)
  const seen = new Set([variantKey(right)])
  const make = (v: MVariant, rule: string): MCandidate[] => {
    const key = variantKey(v)
    if (seen.has(key)) return []
    seen.add(key)
    return [{ ...v, joints: sortJoints(v.joints), rule, key, content: variantWords(t, v) }]
  }
  const support = t.spots.flatMap((s, i) =>
    s.wrongs.flatMap((w) => {
      const swapped = t.spots.map((x, k) => ({ joint: k === i ? w.joint : (w.also?.find(([m]) => m === k)?.[1] ?? x.joint), part: x.part }))
      return make({ ...right, joints: swapped }, w.rule)
    }),
  )
  const conn = t.connWrongs.flatMap((c) => {
    if (c.conn === 'starr') {
      const hinge = right.links.find((l) => l.kind === 'gelenk')
      if (!hinge || hinge.kind !== 'gelenk') return []
      return make({ ...right, links: right.links.filter((l) => l !== hinge), rigid: { at: hinge.at, name: hinge.name } }, c.rule)
    }
    return make({ ...right, links: right.links.filter((l) => l.kind !== 'seil') }, c.rule)
  })
  const loads = t.loads.flatMap((l, k) => [
    ...l.elsewhere.flatMap((p) => make({ ...right, loads: right.loads.map((x, m) => (m === k && x.load.kind === 'force' ? { ...x, load: { ...x.load, at: p } } : x)) }, R.last)),
    ...make({ ...right, loads: right.loads.filter((_, m) => m !== k) }, R.fehlt),
  ])
  return { support, conn, loads }
}

const supportList = (t: RawM) => sortJoints(t.spots.map((s) => ({ joint: s.joint, part: s.part }))).map((j) => `${supportWord(j.joint)} in $${j.joint.name}$`)

function modelStep(rng: Rng, t: RawM, model: MModel): { readonly step: GuidedStep; readonly all: readonly MCandidate[] } {
  const { support, conn, loads } = candidates(t)
  const toCand = (c: MCandidate): Cand => ({ content: c.content, figure: variantFigure(model, c), rule: c.rule, key: c.key })
  const wrongs = pickWrongs(rng, [...support, ...conn, ...loads].map(toCand), (conn.length > 0 ? conn : support).map(toCand))
  const right = rightVariant(t)
  const choices: Choice[] = rng.shuffle([choice('richtig', variantWords(t, right), true, variantFigure(model, right)), ...wrongs.map((w, k) => choice(`falsch-${k}`, w.content, false, w.figure, w.rule))])
  const spotsText = [...t.spots]
    .sort((p, q) => p.joint.name.localeCompare(q.joint.name))
    .map((s) => `In $${s.joint.name}$ ist ${s.real}: ${s.why} Im Modell: ${supportWord(s.joint)}.`)
    .join(' ')
  const linksText = t.links.map((l) => l.text).join(' ')
  const walzen = t.kind === 'pair' && t.plan === 'walzen' ? ' Im Modell ist jedes Rohr eine glatte Walze.' : ''
  const loadsText = t.loads.map((l) => `$${l.load.name}$ für ${l.what}`).join(', ')
  const short = [...supportList(t), ...right.links.map(linkWord)]
  return {
    step: {
      id: 'modell',
      title: 'Modell',
      question: `Welches Modell passt ${t.to ?? zumN(t.noun)}?`,
      choices,
      pictureColumns: 1,
      hint: 'Geh die Stellen einzeln durch: Was kann das Ding dort tun, gleiten, sich drehen oder gar nichts? Dann die Verbindungen zwischen den Teilen: Gelenk, Seil oder Berührung? Zum Schluss die Lasten: Wo greift welche an?',
      explanation: { detailed: `${spotsText} ${linksText}${walzen} Die Lasten: ${loadsText}.`, short: listText(short) },
      // kurz und in zwei Zeilen, damit „Bisher“ auch am Handy lesbar bleibt
      established: [
        T`\text{Lager: }${right.joints.map((j) => T`\text{${j.joint.name}: ${j.joint.kind === 'kontakt' ? 'glatt' : j.joint.kind === 'los' ? 'Loslager' : supportWord(j.joint)}}`).join(T`,\ `)}`,
        T`\text{Verbindung: }${right.links.map((l) => T`\text{${l.kind === 'seil' ? `Seil ${l.names.join('')}` : l.kind === 'gelenk' ? `${l.name}: Gelenk` : `${l.name}: Berührung`}}`).join(T`,\ `)}`,
      ],
      cards: [CARD_MODELL, CARD_MODELL_TEILE],
    },
    all: [...support, ...conn, ...loads],
  }
}

// ---------------------------------------------------------------- Bild des Dings

function thingFigure(t: RawM): ThingFigure {
  const linkSpots = t.links.flatMap((l) =>
    l.link.kind === 'seil'
      ? [
          { at: l.link.a, name: l.link.names[0] },
          { at: l.link.b, name: l.link.names[1] },
        ]
      : [{ at: l.link.at, name: l.link.name }],
  )
  return {
    kind: 'thing',
    items: t.items,
    spots: [...t.spots.map((s) => ({ at: s.joint.at, name: s.joint.name })), ...linkSpots],
    labels: t.loads.filter((l) => l.label !== null).map((l) => ({ at: l.label!, tex: l.load.name })),
  }
}

// ---------------------------------------------------------------- Aufgabe

export type PartsThingTask = GuidedTaskBase & {
  readonly statics: ThingFigure
  readonly resultStatics: PlanarFigure
  readonly thing: PartsThing
  readonly model: MModel
  // das richtige Modell und alle falschen Kandidaten (Tests rechnen sie nach)
  readonly right: MVariant
  readonly candidates: readonly MCandidate[]
  readonly blocks: readonly string[]
  readonly form: string
}

// Rollen tragen nur: Ihre Kraft drückt (die Brücke hebt dort sonst ab)
function rollersPush(t: RawM, scene: PartsScene): boolean {
  const sol = solveParts(
    scene.joints.map((joint, i) => ({ joint, part: scene.jointPart[i] })),
    scene.hinge,
    scene.loads.map((load, i) => ({ load, part: scene.loadPart[i] })),
  )
  if (!sol) return false
  const rollers = t.items.flatMap((it) => (it.kind === 'rollers' ? [it.at] : []))
  return scene.joints.every((j) => {
    if (j.kind !== 'los' || !rollers.some((p) => Math.abs(p.x - j.at.x) < 1e-9 && Math.abs(p.y - j.at.y) < 1e-9)) return true
    const label = correctArrows(j)[0].label
    const i = sol.unknowns.findIndex((u) => u.name === label)
    return i >= 0 && sol.values[i] > 0.1
  })
}

function makeThing(rng: Rng, id: PartsThingId, level: number): { readonly thing: PartsThing; readonly model: MModel } | null {
  const raw = BUILDERS[id](rng)
  if (!raw) return null
  const flip = rng.chance(0.5)
  const t = named(flip ? mirrorM(raw) : raw)
  const formOf = (tail: string) => `tm-frei|${level}|modell|${id}|${raw.tag}|${flip ? 's' : 'n'}|${raw.loads.map((l) => l.code).join(',')}|${tail}`
  if (t.kind === 'parts') {
    const hinge = t.links[0].link
    if (hinge.kind !== 'gelenk') return null
    const scene = partsSceneOf(
      rng,
      {
        plan: t.plan,
        parts: [t.segs[0], t.segs[1]],
        hinge: hinge.at,
        joints: t.spots.map((s) => ({ joint: s.joint, part: s.part as Side })),
        loads: t.loads.map((l) => ({ load: l.load, part: l.part as Side })),
      },
      (_, positive, asked) => formOf(`${positive}${asked}`),
    )
    if (!scene || !rollersPush(t, scene)) return null
    return { thing: { ...t, form: scene.form }, model: { kind: 'parts', scene } }
  }
  const geo: PairGeo = {
    plan: t.plan as PairPlan,
    segs: t.segs,
    discs: t.discs,
    joints: t.spots.map((s) => ({ joint: s.joint, part: s.part })),
    links: t.links.map((l) => l.link),
    placed: t.loads.map((l) => ({ load: l.load, part: l.part, code: l.code })),
    tag: t.tag,
  }
  const scene = pairSceneOf(rng, geo, (_, positive) => formOf(`${positive}`))
  if (!scene) return null
  return { thing: { ...t, form: scene.form }, model: { kind: 'pair', scene } }
}

function assemble(ref: TaskRef, t: PartsThing, model: MModel, rng: Rng): PartsThingTask {
  const { step, all } = modelStep(rng, t, model)
  const steps: GuidedStep[] =
    model.kind === 'parts' ? [step, partsWholeStep(rng, model.scene), partsStep(rng, model.scene)] : [step, pairWholeStep(rng, model.scene), pairPartStep(rng, model.scene, 0), pairPartStep(rng, model.scene, 1)]
  const n = (i: number) => `$${t.spots[i].joint.name}$`
  const right = rightVariant(t)
  return {
    ref,
    instruction: 'Mach aus dem echten Ding ein Modell und schneide es frei: erst als Ganzes, dann Teil für Teil',
    note: t.say(n, (k) => t.loads[k].load.name),
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: 'Modell und Freikörperbilder der Teile',
    resultText: `${capital(listText([...supportList(t), ...right.links.map(linkWord)]))}.`,
    statics: thingFigure(t),
    resultStatics: model.kind === 'parts' ? partsFigure(model.scene, { release: true }) : pairSeparatedFigure(model.scene, true),
    thing: t,
    model,
    right,
    candidates: all,
    blocks: [MODELL_BLOCK],
    form: t.form,
  }
}

const cache = new Map<string, PartsThingTask>()

export const isPartsThingRef = (ref: TaskRef) => ref.level >= 4 && seedBlock(ref.seed)?.block === MODELL_BLOCK

export function buildPartsThingTask(ref: TaskRef): PartsThingTask {
  const level = (ref.level >= 5 ? 5 : 4) as 4 | 5
  const k = `${ref.level}:${ref.seed}`
  const hit = cache.get(k)
  if (hit) return hit
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  for (let g = 0; g < 80; g++) {
    const rng = createRng(`tm-modell:${level}:${s}:${g}`)
    const made = makeThing(rng, rng.pick(PARTS_THINGS_AT[level]), level)
    if (!made) continue
    const task = assemble(ref, made.thing, made.model, rng)
    if (task.steps.some((st) => st.choices.length < 4)) continue
    if (cache.size > 200) cache.clear()
    cache.set(k, task)
    return task
  }
  throw new Error(`Keine Aufgabe „Vom echten Ding zum Modell“ mit mehreren Teilen für ${k}`)
}
