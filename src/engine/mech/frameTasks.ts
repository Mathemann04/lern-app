import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { mechErrorRule } from './errorRules.ts'
import { nounOfShape, withCutStep } from './lagerFrei.ts'
import { type MechAnswer, type MechFollow, UNIT_DEG, UNIT_KN, UNIT_KNM, freeWrongs } from './free.ts'
import { type MistakeValue, type StaticsMistake, mistakeCaption, mistakeRng, pickMistake } from './mistake.ts'
import {
  type Direction,
  type Frame,
  type FrameShape,
  type FrameSolution,
  type PLine,
  type PLoad,
  type PSupport,
  type Pt,
  type Trig,
  type Unknown,
  angledDir,
  axisDir,
  component,
  dec,
  kNd,
  kNmd,
  lineResultant,
  md,
  momentOf,
  polarAngle,
  roundTo,
  solveFrame,
  trigTex,
  trigValue,
  unit,
} from './planar.ts'
import { type PlanarFigure, frameFigure } from './planarFigure.ts'

// Tätigkeit „Lagerkräfte“, Stufe 4 „Klausur“ (M11 Schritt 1b-1, docs/PLAN-M11.md): wie die Übungsblätter mit Balken,
// Winkeln und Rahmen, schrägem Loslager, Pendelstütze, Seil als Lager und Gewicht über eine Rolle, mit echten Zahlen und
// Winkeln (Taschenrechner erlaubt, Ergebnisse auf zwei Stellen gerundet). Kette: schätzen, Streckenlast ersetzen,
// Gleichung wählen, Momentengleichung aufstellen, ausrechnen, Kräftegleichungen, Betrag und Richtung der Kraft im Festlager
// bzw. in der Einspannung, Probe. Erst die Form (Tragwerk, Lager, Lage, Art und Richtung der Lasten), dann die Beträge.

export const MECH_BLOCK_IDS = ['einzelkraft', 'einzelmoment', 'streckenlast', 'einspannung', 'schraeglager', 'seil', 'rahmen'] as const
export type MechBlock = (typeof MECH_BLOCK_IDS)[number]
const isMechBlock = (id: string): id is MechBlock => (MECH_BLOCK_IDS as readonly string[]).includes(id)

// Eine Einspannung ist schon das einzige Lager: kein zweites (schräges) Lager dazu
export const compatibleBlocks = (a: MechBlock, b: MechBlock) => !((a === 'einspannung' && b === 'schraeglager') || (a === 'schraeglager' && b === 'einspannung'))

export type FrameTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly frame: Frame
  readonly solution: FrameSolution
  // gesuchte Größe der Momentengleichung, Momentenpunkt und Punkt der Probe
  readonly target: { readonly name: string; readonly value: number; readonly about: string; readonly probe: string }
  readonly names: readonly { readonly name: string; readonly at: Pt }[]
  // für die Klausuraufgabe „Lagerreaktionen“ (M11 Schritt 4a, mechExam/supportReactions.ts): alles über die Aufgabe, die
  // Momentengleichung des Lösungswegs und die falschen Gleichungen aus typischen Fehlern
  readonly ctx: Ctx
  readonly equation: readonly Term[]
  readonly equationWrongs: readonly Wrong[]
  readonly blocks: readonly MechBlock[]
  readonly form: string
  // freier Modus (Schritt 1b-2a): die gesuchten Größen zum Eintippen
  readonly answers: readonly MechAnswer[]
}

function mainOf(ref: TaskRef): { readonly main: MechBlock; readonly s: number } {
  const own = seedBlock(ref.seed)
  if (own && isMechBlock(own.block)) return { main: own.block, s: own.s }
  return { main: 'einzelkraft', s: ref.seed }
}

// Bausteine einer Aufgabe der Stufe 4: der Baustein der Nummer und meist ein bis zwei weitere, die zu ihm passen
export function frameTaskBlocks(ref: TaskRef): readonly MechBlock[] {
  const { main, s } = mainOf(ref)
  const rng = createRng(`tm-lager-extra:${ref.level}:${main}:${s}`)
  const count = rng.pick([0, 1, 1, 2, 2])
  const chosen: MechBlock[] = [main]
  for (const b of rng.shuffle(MECH_BLOCK_IDS.filter((x) => x !== main))) {
    if (chosen.length > count) break
    if (chosen.every((c) => compatibleBlocks(c, b))) chosen.push(b)
  }
  return chosen
}

// ---------------------------------------------------------------- Tragwerk erzeugen

const P = (x: number, y: number): Pt => ({ x, y })
const key = (p: Pt) => `${p.x}|${p.y}`
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9
function grid(from: number, to: number): number[] {
  const out: number[] = []
  for (let v = from; v <= to + 1e-9; v += 0.5) out.push(Math.round(v * 2) / 2)
  return out
}

type Layout = {
  readonly shape: FrameShape
  // Form im Text: b (Balken), w1 (Stiel unten, Arm oben), w2 (Arm unten, Stiel oben), r (Rahmen); Seite
  readonly variant: string
  readonly members: readonly (readonly [Pt, Pt])[]
  // Festlager bzw. Einspannung; zweites Lager bzw. freies Ende
  readonly main: Pt
  readonly wall?: 'left' | 'right' | 'down'
  readonly second: Pt
  readonly beams: readonly { readonly x1: number; readonly x2: number; readonly y: number }[]
  readonly posts: readonly { readonly x: number; readonly h: number }[]
}

function layoutBalken(geo: Rng, clamp: boolean): Layout {
  const L = geo.pick([4, 4.5, 5, 5.5, 6, 6.5, 7, 8])
  const members = [[P(0, 0), P(L, 0)] as const]
  const beams = [{ x1: 0, x2: L, y: 0 }]
  if (clamp) {
    const left = geo.chance(0.5)
    return { shape: 'balken', variant: left ? 'bl' : 'br', members, main: P(left ? 0 : L, 0), wall: left ? 'left' : 'right', second: P(left ? L : 0, 0), beams, posts: [] }
  }
  let xa = 0
  let xb = L
  if (geo.chance(0.35)) {
    const over = geo.pick([1, 1.5, 2])
    if (geo.chance(0.6)) xb = L - over
    else xa = over
  }
  const festLeft = geo.chance(0.6)
  return { shape: 'balken', variant: `b${xa}-${xb}`, members, main: P(festLeft ? xa : xb, 0), second: P(festLeft ? xb : xa, 0), beams, posts: [] }
}

function layoutWinkel(geo: Rng, clamp: boolean): Layout {
  const h = geo.pick([1.5, 2, 2.5, 3])
  if (clamp || geo.chance(0.5)) {
    // Stiel mit Lager unten, Arm oben; das zweite Lager bzw. das freie Ende am Ende des Arms
    const L = geo.pick([2.5, 3, 3.5, 4, 4.5, 5])
    const right = geo.chance(0.5)
    const x0 = right ? 0 : L
    const xe = right ? L : 0
    return {
      shape: 'winkel',
      variant: `w1${right ? 'r' : 'l'}`,
      members: [
        [P(x0, 0), P(x0, h)],
        [P(x0, h), P(xe, h)],
      ],
      main: P(x0, 0),
      wall: clamp ? 'down' : undefined,
      second: P(xe, h),
      beams: [{ x1: 0, x2: L, y: h }],
      posts: [{ x: x0, h }],
    }
  }
  // Arm unten auf zwei Lagern, Stiel nach oben an einem Ende
  const L = geo.pick([3, 3.5, 4, 4.5, 5, 5.5, 6])
  let xa = 0
  let xb = L
  if (geo.chance(0.3)) {
    const over = geo.pick([1, 1.5])
    if (geo.chance(0.5)) xb = L - over
    else xa = over
  }
  const xp = geo.chance(0.5) ? 0 : L
  const festLeft = geo.chance(0.6)
  return {
    shape: 'winkel',
    variant: `w2${xp === 0 ? 'l' : 'r'}${xa}-${xb}`,
    members: [
      [P(0, 0), P(L, 0)],
      [P(xp, 0), P(xp, h)],
    ],
    main: P(festLeft ? xa : xb, 0),
    second: P(festLeft ? xb : xa, 0),
    beams: [{ x1: 0, x2: L, y: 0 }],
    posts: [{ x: xp, h }],
  }
}

function layoutRahmen(geo: Rng): Layout {
  const L = geo.pick([3, 3.5, 4, 4.5, 5, 6])
  const h = geo.pick([2, 2.5, 3, 3.5, 4])
  const festLeft = geo.chance(0.6)
  return {
    shape: 'rahmen',
    variant: 'r',
    members: [
      [P(0, 0), P(0, h)],
      [P(0, h), P(L, h)],
      [P(L, h), P(L, 0)],
    ],
    main: P(festLeft ? 0 : L, 0),
    second: P(festLeft ? L : 0, 0),
    beams: [{ x1: 0, x2: L, y: h }],
    posts: [
      { x: 0, h },
      { x: L, h },
    ],
  }
}

// Punkte auf dem Tragwerk im Raster von 0,5 m
function pointsOf(l: Layout): { readonly beam: Pt[]; readonly post: Pt[] } {
  const beam = l.beams.flatMap((b) => grid(b.x1, b.x2).map((x) => P(x, b.y)))
  const post = l.posts.flatMap((p) => grid(0.5, p.h).map((y) => P(p.x, y)))
  const seen = new Set(beam.map(key))
  return { beam, post: post.filter((p) => !seen.has(key(p))) }
}

// Abstand eines Punkts von einer Strecke
function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy)
}

// Läuft die Strecke von p nach q (ab start Metern) durch ein Teil des Tragwerks oder an ihm entlang? Seile, Stützen und
// Rollen sollen frei im Bild stehen.
function clashes(members: readonly (readonly [Pt, Pt])[], p: Pt, q: Pt, start = 0.35): boolean {
  const len = Math.hypot(q.x - p.x, q.y - p.y)
  for (let i = 0; i <= 24; i++) {
    const d = start + ((len - start) * i) / 24
    const s = P(p.x + ((q.x - p.x) * d) / len, p.y + ((q.y - p.y) * d) / len)
    if (members.some(([a, b]) => distToSegment(s, a, b) < 0.12)) return true
  }
  return false
}

type SecondKind = 'los' | 'losSchraeg' | 'pendel' | 'seil'

// Zweites Lager am Punkt p: Richtung der Lagerkraft und anderes Ende (Pendelstütze, Seil)
function secondSupport(geo: Rng, kind: SecondKind, p: Pt, name: string, outward: 1 | -1): PSupport {
  if (kind === 'los') return { kind: 'los', name, at: p, dir: axisDir(90) }
  if (kind === 'losSchraeg') return { kind: 'los', name, at: p, dir: angledDir('v', geo.pick([30, 45, 60]), geo.chance(0.5) ? 1 : -1, 1) }
  const sx = geo.chance(0.5) ? 1 : -1
  if (kind === 'pendel') {
    const g = geo.pick(p.y > 0 ? [45, 60, 90] : [30, 45, 60, 90])
    const dir: Direction = g === 90 ? axisDir(270) : angledDir('h', g, sx, -1)
    const u = unit(dir.theta)
    const len = p.y > 0 ? p.y / Math.abs(u.y) : 1.3
    return { kind: 'pendel', name, at: p, dir, anchor: P(p.x + len * u.x, p.y + len * u.y) }
  }
  // Seil nach oben zu einer Decke, nach außen (über dem Tragwerk stehen die Lasten)
  const g = geo.pick([30, 45, 60, 90])
  const dir: Direction = g === 90 ? axisDir(90) : angledDir('h', g, outward, 1)
  const u = unit(dir.theta)
  return { kind: 'seil', name, at: p, dir, anchor: P(p.x + 1.5 * u.x, p.y + 1.5 * u.y) }
}

const FORCES = [2, 2.5, 3, 4, 5, 6, 7.5, 8, 10, 12, 15]

function genFrame(geo: Rng, mag: Rng, ing: ReadonlySet<MechBlock>, main: MechBlock): { readonly frame: Frame; readonly layout: Layout; readonly names: { name: string; at: Pt }[] } | null {
  const clamp = ing.has('einspannung')
  const shape: FrameShape = ing.has('rahmen') ? (clamp ? 'winkel' : geo.pick(['winkel', 'winkel', 'rahmen'] as const)) : 'balken'
  const layout = shape === 'balken' ? layoutBalken(geo, clamp) : shape === 'winkel' ? layoutWinkel(geo, clamp) : layoutRahmen(geo)
  // Namen nach der Lage: links A, rechts B (wie in Stufe 1 bis 3)
  const mainName = layout.main.x < layout.second.x ? 'A' : 'B'
  const secondName = mainName === 'A' ? 'B' : 'A'
  let second: SecondKind | null = null
  if (!clamp) {
    if (ing.has('schraeglager')) second = geo.chance(0.5) ? 'losSchraeg' : 'pendel'
    else if (ing.has('seil') && shape !== 'rahmen' && geo.chance(main === 'seil' ? 0.6 : 0.4)) second = 'seil'
    else second = 'los'
  }
  const supports: PSupport[] = clamp
    ? [{ kind: 'einspannung', name: mainName, at: layout.main, wall: layout.wall ?? 'down' }]
    : [{ kind: 'fest', name: mainName, at: layout.main }, secondSupport(geo, second!, layout.second, secondName, layout.second.x >= layout.main.x ? 1 : -1)]
  // Die Wirkungslinie des zweiten Lagers darf nicht durch das Festlager gehen (sonst beweglich), und sein Hebelarm soll
  // ablesbar sein
  if (!clamp) {
    const s = supports[1]
    if (s.kind !== 'fest' && s.kind !== 'einspannung') {
      const u = unit(s.dir.theta)
      const lever = Math.abs((s.at.x - layout.main.x) * u.y - (s.at.y - layout.main.y) * u.x)
      if (lever < 0.9) return null
      if ((s.kind === 'pendel' || s.kind === 'seil') && clashes(layout.members, s.at, s.anchor)) return null
    }
  }
  const ropeLoad = ing.has('seil') && second !== 'seil'
  const pts = pointsOf(layout)
  const taken = new Set<string>([key(layout.main)])
  if (!clamp) taken.add(key(layout.second))
  const free = (list: readonly Pt[]) => list.filter((p) => !taken.has(key(p)))
  const loads: PLoad[] = []
  const cx = (Math.min(...layout.members.flat().map((p) => p.x)) + Math.max(...layout.members.flat().map((p) => p.x))) / 2
  // Streckenlast auf einem waagrechten Teil
  // (Dreieck nur mit Längen in Vielfachen von 1,5 m und geradem q_0: Ersatzkraft und Angriffspunkt bleiben genaue
  // Kommazahlen, sonst stünden gerundete Zahlen in der Gleichung und das Ergebnis wiche in der letzten Stelle ab)
  if (ing.has('streckenlast')) {
    const b = geo.pick(layout.beams)
    const span = b.x2 - b.x1
    const triangle = span >= 1.5 && geo.chance(0.45)
    const len = geo.pick(triangle ? [1.5, 3, 4.5, 6].filter((l) => l <= span) : grid(1, span))
    const x1 = geo.pick(grid(b.x1, b.x2 - len))
    const lineShape = triangle ? (geo.chance(0.5) ? 'rise' : 'fall') : 'rect'
    loads.push({ kind: 'line', name: 'q_0', x1, x2: x1 + len, y: b.y, q0: triangle ? mag.pick([2, 4]) : mag.pick([1, 1.5, 2, 2.5, 3, 4]), shape: lineShape } satisfies PLine)
  }
  // Einzelmoment
  if (ing.has('einzelmoment')) {
    const spots = free([...pts.beam, ...pts.post])
    if (spots.length === 0) return null
    const p = geo.pick(spots)
    taken.add(key(p))
    loads.push({ kind: 'moment', name: 'M_0', at: p, m: mag.pick([4, 5, 6, 8, 10, 12, 15]) * (geo.chance(0.5) ? 1 : -1) })
  }
  // Gewicht über eine Rolle, das Seil zieht nach außen (am Balken schräg nach oben)
  if (ropeLoad) {
    const candidates = free(shape === 'balken' ? pts.beam : [...pts.post, ...pts.beam.filter((p) => p.y > 0)])
    if (candidates.length === 0) return null
    const p = geo.pick(candidates)
    taken.add(key(p))
    const sx = p.x >= cx ? 1 : -1
    const phi = geo.pick(p.y === 0 || pts.beam.some((b) => key(b) === key(p)) ? [30, 45, 60] : [0, 30, 45])
    const dir = phi === 0 ? axisDir(sx > 0 ? 0 : 180) : angledDir('h', phi, sx, 1)
    const u = unit(dir.theta)
    // beim Balken liegt die Rolle höher, damit das Gewicht über dem Balken frei hängt
    const reach = shape === 'balken' ? 2.4 : 1.6
    const pulley = P(p.x + reach * u.x, p.y + reach * u.y)
    // Seil, Rolle und Gewicht frei von den Teilen des Tragwerks
    if (clashes(layout.members, p, pulley) || clashes(layout.members, P(pulley.x + sx * 0.2, pulley.y), P(pulley.x + sx * 0.2, pulley.y - 0.9), 0)) return null
    loads.push({ kind: 'rope', name: 'G', at: p, magnitude: mag.pick([2, 3, 4, 5, 6, 8, 10]), dir, pulley })
  }
  // schräge Einzelkraft mit Winkel zur Waagrechten oder zur Senkrechten
  if (ing.has('einzelkraft')) {
    const spots = free([...pts.beam, ...pts.post])
    if (spots.length === 0) return null
    const p = geo.pick(spots)
    taken.add(key(p))
    const dir = angledDir(geo.chance(0.5) ? 'h' : 'v', geo.pick([30, 45, 60]), geo.chance(0.5) ? 1 : -1, geo.chance(0.85) ? -1 : 1)
    loads.push({ kind: 'force', name: '', at: p, magnitude: mag.pick(FORCES), dir })
  }
  // waagrechte Kraft am Stiel (Winkel und Rahmen)
  if (ing.has('rahmen')) {
    const spots = free(pts.post)
    if (spots.length === 0) return null
    const p = geo.pick(spots)
    taken.add(key(p))
    loads.push({ kind: 'force', name: '', at: p, magnitude: mag.pick([2, 3, 4, 5, 6, 8]), dir: axisDir(geo.chance(0.5) ? 0 : 180) })
  }
  // senkrechte Einzelkräfte als Handwerkszeug, zusammen zwei bis vier Lasten
  // mindestens eine Last mit senkrechtem Anteil, sonst gäbe es in ΣF_y nichts zu rechnen
  const want = geo.pick([2, 3, 3, 4])
  const upDown = loads.some((l) => l.kind === 'line' || ((l.kind === 'force' || l.kind === 'rope') && component(l.dir, 'y').sign !== 0))
  const vertical = Math.max(main === 'einzelkraft' || !upDown ? 1 : 0, want - loads.length)
  for (const p of geo.shuffle(free(pts.beam)).slice(0, vertical)) {
    taken.add(key(p))
    loads.push({ kind: 'force', name: '', at: p, magnitude: mag.pick(FORCES), dir: axisDir(geo.chance(0.15) ? 90 : 270) })
  }
  if (loads.length === 0) return null
  // Namen der Kräfte von links nach rechts (bei gleicher Stelle von unten nach oben)
  const at = (l: PLoad) => (l.kind === 'line' ? P(l.x1, l.y) : l.at)
  const order = [...loads].sort((p, q) => at(p).x - at(q).x || at(p).y - at(q).y)
  let no = 1
  const named = order.map((l) => (l.kind === 'force' ? { ...l, name: `F_${no++}` } : l))
  const names = [
    { name: mainName, at: layout.main },
    { name: secondName, at: layout.second },
  ].sort((a, b) => a.name.localeCompare(b.name))
  return { frame: { shape, members: layout.members, supports, loads: named }, layout, names }
}

// ---------------------------------------------------------------- Gleichungen als Liste von Gliedern

// Glied einer Momentengleichung: Unbekannte mit Hebelarm und Winkelfunktion (comp: Anteil einer schrägen Lagerkraft),
// Last als Hebelarm mal Betrag mal Winkelfunktion (bare: ohne Hebelarm, typischer Fehler), Einzelmoment
export type Term =
  | { readonly kind: 'unknown'; readonly sign: 1 | -1; readonly lever: number; readonly name: string; readonly trig: Trig | null; readonly moment?: boolean; readonly comp?: 'x' | 'y' }
  | { readonly kind: 'load'; readonly sign: 1 | -1; readonly lever: number; readonly mag: number; readonly trig: Trig | null; readonly src: number; readonly comp: 'x' | 'y'; readonly bare?: boolean }
  | { readonly kind: 'moment'; readonly value: number; readonly src: number }

const sgn = (v: number): 1 | -1 => (v < 0 ? -1 : 1)
export const termValue = (t: Term) => (t.kind === 'load' ? t.sign * (t.bare ? 1 : t.lever) * t.mag * trigValue(t.trig) : t.kind === 'moment' ? t.value : 0)
export const coefValue = (t: Term) => (t.kind === 'unknown' ? t.sign * (t.moment ? 1 : t.lever * trigValue(t.trig)) : 0)
export const magTex = (v: number) => (v < 0 ? `(${dec(v)})` : dec(v))

export function termTex(t: Term, first: boolean): string {
  let body: string
  let neg: boolean
  if (t.kind === 'unknown') {
    body = t.moment ? t.name : `${t.lever === 1 ? '' : `${dec(t.lever)}\\,`}${t.name}${trigTex(t.trig)}`
    neg = t.sign < 0
  } else if (t.kind === 'load') {
    body = t.bare ? `${magTex(t.mag)}${trigTex(t.trig)}` : `${dec(t.lever)}\\cdot ${magTex(t.mag)}${trigTex(t.trig)}`
    neg = t.sign < 0
  } else {
    body = dec(Math.abs(t.value))
    neg = t.value < 0
  }
  return neg ? (first ? `-${body}` : ` - ${body}`) : first ? body : ` + ${body}`
}

export const eqTex = (terms: readonly Term[]) => (terms.length === 0 ? '0 = 0' : `${terms.map((t, i) => termTex(t, i === 0)).join('')} = 0`)

// Wert der Unbekannten aus einer Gleichung (null, wenn sie fehlt)
export function solveTerms(terms: readonly Term[]): number | null {
  const c = terms.reduce((acc, t) => acc + coefValue(t), 0)
  if (Math.abs(c) < 1e-9) return null
  return -terms.reduce((acc, t) => acc + termValue(t), 0) / c
}

// Glieder einer Unbekannten um p (Anteile in x und y je mit eigenem Hebelarm)
export function unknownTerms(u: Unknown, p: Pt): Term[] {
  const dx = u.at.x - p.x
  const dy = u.at.y - p.y
  if (u.kind === 'm') return [{ kind: 'unknown', sign: 1, lever: 1, name: u.name, trig: null, moment: true }]
  if (u.kind === 'fx') return near(dy, 0) ? [] : [{ kind: 'unknown', sign: dy > 0 ? -1 : 1, lever: Math.abs(dy), name: u.name, trig: null }]
  if (u.kind === 'fy') return near(dx, 0) ? [] : [{ kind: 'unknown', sign: sgn(dx), lever: Math.abs(dx), name: u.name, trig: null }]
  const cy = component(u.dir, 'y')
  const cx = component(u.dir, 'x')
  const out: Term[] = []
  if (!near(dx, 0) && cy.sign !== 0) out.push({ kind: 'unknown', sign: sgn(dx * cy.sign), lever: Math.abs(dx), name: u.name, trig: cy.trig, comp: 'y' })
  if (!near(dy, 0) && cx.sign !== 0) out.push({ kind: 'unknown', sign: sgn(-dy * cx.sign), lever: Math.abs(dy), name: u.name, trig: cx.trig, comp: 'x' })
  return out
}

// Glieder einer Last um p; Streckenlast mit ihrer Ersatzkraft
export function loadTerms(l: PLoad, src: number, p: Pt): Term[] {
  if (l.kind === 'moment') return [{ kind: 'moment', value: l.m, src }]
  if (l.kind === 'line') {
    const r = lineResultant(l)
    const dx = r.at.x - p.x
    return near(dx, 0) ? [] : [{ kind: 'load', sign: sgn(-dx), lever: Math.abs(dx), mag: r.force, trig: null, src, comp: 'y' }]
  }
  const dx = l.at.x - p.x
  const dy = l.at.y - p.y
  const cy = component(l.dir, 'y')
  const cx = component(l.dir, 'x')
  const out: Term[] = []
  if (!near(dx, 0) && cy.sign !== 0) out.push({ kind: 'load', sign: sgn(dx * cy.sign), lever: Math.abs(dx), mag: l.magnitude, trig: cy.trig, src, comp: 'y' })
  if (!near(dy, 0) && cx.sign !== 0) out.push({ kind: 'load', sign: sgn(-dy * cx.sign), lever: Math.abs(dy), mag: l.magnitude, trig: cx.trig, src, comp: 'x' })
  return out
}

// ---------------------------------------------------------------- Bausteine der Schritte

const T = String.raw
export const choice = (id: string, content: string, correct: boolean, rule?: string, why?: Explanation): Choice =>
  rule ? { id, content, correct, errorRuleId: rule, whyWrong: why ?? mechErrorRule(rule).why } : { id, content, correct }

// how: was falsch gemacht wurde, als Nebensatz nach „Wer“ (Erklärung von „Typischen Fehler zeigen“, Schritt 1b-2b);
// load: Nummer der Last in frame.loads, bei der der Fehler passiert; terms: die falsche Gleichung als Glieder (Schritt 3b: ein
// Gleichungssystem mit ihr lösen)
export type Wrong = { readonly content: string; readonly rule: string; readonly why?: Explanation; readonly value?: number; readonly how?: string; readonly load?: number; readonly terms?: readonly Term[] }

// Zwei Werte sind als Antworten verschieden, wenn sie mindestens 2 % (und 0,02) auseinanderliegen
export const apart = (a: number, b: number) => Math.abs(a - b) >= Math.max(0.02 * Math.abs(b), 0.02)

// richtige Antwort und bis zu drei falsche, ohne doppelte; null, wenn weniger als drei Antworten zusammenkommen
export function options(rng: Rng, correct: string, wrongs: readonly Wrong[], correctValue?: number, max = 3): Choice[] | null {
  const seen = new Set([correct])
  const picked: Wrong[] = []
  for (const w of wrongs) {
    if (seen.has(w.content)) continue
    if (correctValue !== undefined && w.value !== undefined && !apart(w.value, correctValue)) continue
    seen.add(w.content)
    picked.push(w)
    if (picked.length === max) break
  }
  if (picked.length < 2) return null
  return rng.shuffle([choice('richtig', correct, true), ...picked.map((w, i) => choice(`falsch-${i}`, w.content, false, w.rule, w.why))])
}

export const CARD_GLEICHGEWICHT = 'tm-gleichgewicht'
export const CARD_MOMENT = 'tm-moment'
const CARD_LAGER = 'tm-lager'
export const CARD_SCHRAEG = 'tm-schraeg'
export const CARD_STRECKE = 'tm-streckenlast'
export const CARD_SCHRAEGES_LAGER = 'tm-schraeges-lager'
const CARD_ROLLE = 'tm-rolle'
export const CARD_RAHMEN = 'tm-rahmen'
export const CARD_BETRAG = 'tm-betrag-richtung'

export const UNITS_NOTE = 'Längen in m, Kräfte in kN, gegen den Uhrzeigersinn positiv.'

// Alles, was die Schritte über die Aufgabe wissen müssen
export type Ctx = {
  readonly frame: Frame
  readonly sol: FrameSolution
  readonly clamp: boolean
  // Momentenpunkt (Festlager bzw. Einspannung) und Punkt der Probe (zweites Lager bzw. freies Ende)
  readonly p: { readonly name: string; readonly at: Pt }
  readonly q: { readonly name: string; readonly at: Pt }
  readonly target: Unknown
  readonly targetValue: number
  readonly value: (name: string) => number
  // Werte, wie sie in den Schritten stehen: die gesuchte Größe gerundet, die Kräfte im Festlager bzw. in der Einspannung
  // aus den gezeigten Summen mit dem gerundeten Wert der gesuchten Größe (wie man selbst weiterrechnet)
  readonly shown: (name: string) => number
}

const inclined = (u: Unknown) => u.kind === 'along' && u.dir.given !== null
const pointOf = (l: PLoad): Pt => (l.kind === 'line' ? lineResultant(l).at : l.at)
const hasRope = (f: Frame) => f.loads.some((l) => l.kind === 'rope')
const hasSlanted = (f: Frame) => f.loads.some((l) => (l.kind === 'force' || l.kind === 'rope') && l.dir.given !== null)
const tall = (f: Frame) => f.shape !== 'balken'

// Momentengleichung um p für die gesuchte Größe: die anderen Unbekannten gehen durch p
function momentEquation(c: Ctx): Term[] {
  const terms: Term[] = []
  for (const u of c.sol.unknowns) {
    const ts = unknownTerms(u, c.p.at)
    if (u !== c.target && ts.length > 0) throw new Error('Momentenpunkt mit zwei Unbekannten')
    terms.push(...ts)
  }
  c.frame.loads.forEach((l, i) => terms.push(...loadTerms(l, i, c.p.at)))
  return terms
}

// Welche Gleichung liefert die gesuchte Größe direkt?
function whichStep(c: Ctx, rng: Rng): GuidedStep | null {
  const name = c.target.name
  const p = c.p.name
  const q = c.q.name
  const hasX = c.target.kind === 'along' && component(c.target.dir, 'x').sign !== 0
  const hasY = c.target.kind === 'along' && component(c.target.dir, 'y').sign !== 0
  const wrongs: Wrong[] = c.clamp
    ? [
        { content: T`$\sum F_y = 0$`, rule: 'tm-kommt-nicht-vor' },
        { content: T`$\sum M^{(${q})} = 0$`, rule: 'tm-zwei-unbekannte', why: { detailed: T`Um ${q} haben die Kräfte der Einspannung einen Hebelarm: In der Gleichung stünde $${name}$ zusammen mit $F_{${p}y}$${c.q.at.y !== c.p.at.y ? T` und $F_{${p}x}$` : ''}. Rechne um den Punkt, durch den die beiden Kräfte der Einspannung gehen.`, short: 'Um das freie Ende stehen mehrere Unbekannte da.' } },
        { content: T`$\sum F_x = 0$`, rule: 'tm-kommt-nicht-vor' },
      ]
    : [
        { content: T`$\sum F_y = 0$`, rule: hasY ? 'tm-zwei-unbekannte' : 'tm-kommt-nicht-vor' },
        { content: T`$\sum M^{(${q})} = 0$`, rule: 'tm-faellt-heraus' },
        { content: T`$\sum F_x = 0$`, rule: hasX ? 'tm-zwei-unbekannte' : 'tm-kommt-nicht-vor' },
      ]
  const choices = options(rng, T`$\sum M^{(${p})} = 0$`, wrongs)
  if (!choices) return null
  return {
    id: 'welche',
    title: 'Gleichung wählen',
    question: T`Mit welcher Gleichung bekommst du $${name}$ in einem Schritt?`,
    choices,
    hint: c.clamp ? T`Durch welchen Punkt gehen $F_{${p}x}$ und $F_{${p}y}$? Um diesen Punkt haben sie keinen Hebelarm.` : T`Durch welchen Punkt gehen die beiden anderen Unbekannten $F_{${p}x}$ und $F_{${p}y}$?`,
    explanation: {
      detailed: T`Durch ${p} gehen $F_{${p}x}$ und $F_{${p}y}$, ihre Hebelarme sind null. In $\sum M^{(${p})} = 0$ bleibt nur $${name}$ als Unbekannte.`,
      short: T`Um ${p} fallen die Kräfte ${c.clamp ? 'der Einspannung' : 'des Festlagers'} heraus.`,
    },
    established: T`\sum M^{(${p})} = 0`,
    cards: [CARD_GLEICHGEWICHT, c.clamp ? CARD_LAGER : CARD_MOMENT],
  }
}

// falsche Momentengleichungen aus typischen Fehlern: erst die zu dieser Aufgabe typischen, dann allgemeine
// Wie eine Last in der Erklärung heißt: „von $F_2$“ bzw. „der Streckenlast“, und als Satzgegenstand
function frameLoadWords(l: PLoad): { readonly of: string; readonly subject: string } {
  if (l.kind !== 'line') return { of: T`von $${l.name}$`, subject: T`$${l.name}$` }
  const word = l.shape === 'rect' ? 'Streckenlast' : 'Dreieckslast'
  return { of: `der ${word}`, subject: `die Ersatzkraft der ${word}` }
}

// falsche Gleichungen aus typischen Fehlern (mit how und load für „Typischen Fehler zeigen“; der Zufall bleibt derselbe)
export function wrongEquations(c: Ctx, eq: readonly Term[], rng: Rng): Wrong[] {
  const special: Wrong[] = []
  const general: Wrong[] = []
  const correct = eqTex(eq)
  const add = (list: Wrong[], terms: readonly Term[], rule: string, how?: string, load?: number) => {
    const tex = eqTex(terms)
    if (tex === correct) return
    list.push({ content: `$${tex}$`, rule, value: solveTerms(terms) ?? undefined, terms, ...(how ? { how } : {}), ...(load !== undefined ? { load } : {}) })
  }
  const replace = (i: number, ts: readonly Term[]) => [...eq.slice(0, i), ...ts, ...eq.slice(i + 1)]
  const idx = eq.map((_, i) => i)
  const loadIdx = idx.filter((i) => eq[i].kind !== 'unknown')
  const p = c.p.at
  const pn = c.p.name
  // Name eines Glieds: die Last bzw. Lagerkraft, bei zwei Gliedern derselben Kraft ihr Anteil („des senkrechten Anteils
  // von $F_2$“; bei der Lagerkraft fehlte das: Befund der unabhängigen Prüfung vom 16.11.2026)
  const componentWords = (comp: 'x' | 'y', of: string) => {
    const word = comp === 'y' ? 'senkrechten' : 'waagrechten'
    return { of: `des ${word} Anteils ${of}`, subject: `den ${word} Anteil ${of}` }
  }
  const part = (t: Term): { readonly of: string; readonly subject: string } => {
    if (t.kind === 'unknown') {
      const two = eq.filter((x) => x.kind === 'unknown' && x.name === t.name).length > 1
      return two && t.comp ? componentWords(t.comp, T`von $${t.name}$`) : { of: T`von $${t.name}$`, subject: T`$${t.name}$` }
    }
    const words = frameLoadWords(c.frame.loads[t.src])
    if (t.kind === 'load' && eq.filter((x) => x.kind === 'load' && x.src === t.src).length > 1) return componentWords(t.comp, words.of)
    return words
  }
  const srcOf = (t: Term) => (t.kind === 'unknown' ? undefined : t.src)
  // Kraft eines schrägen Lagers senkrecht angesetzt
  if (inclined(c.target) && c.target.kind === 'along') {
    const dx = c.target.at.x - p.x
    if (!near(dx, 0)) {
      const rest = eq.filter((t) => t.kind !== 'unknown')
      const up = component(c.target.dir, 'y').sign >= 0 ? 1 : -1
      // nur in der Momentengleichung (die übrigen Werte sind mit richtigen Kräftegleichungen weitergerechnet; wer überall
      // so rechnet, bekäme andere Werte, und die Probe ginge auf: Befund der unabhängigen Prüfung vom 16.11.2026)
      const kind = c.target.support.kind
      const inEq = T`in $\sum M^{(${pn})} = 0$`
      const how =
        kind === 'pendel'
          ? T`${inEq} die Kraft $${c.target.name}$ der Pendelstütze senkrecht ansetzt statt längs der Stütze`
          : kind === 'seil'
            ? T`${inEq} die Seilkraft $${c.target.name}$ senkrecht ansetzt statt längs des Seils`
            : T`${inEq} die Lagerkraft $${c.target.name}$ senkrecht ansetzt statt quer zur schrägen Gleitfläche`
      add(special, [{ kind: 'unknown', sign: sgn(dx * up), lever: Math.abs(dx), name: c.target.name, trig: null }, ...rest], 'tm-lager-senkrecht', how)
    }
  }
  // Winkelfunktionen vertauscht (nicht bei 45°, dort sind sin und cos gleich)
  for (const i of rng.shuffle(idx)) {
    const t = eq[i]
    if ((t.kind === 'load' || t.kind === 'unknown') && t.trig && t.trig.deg !== 45) {
      const w = part(t)
      const at = w.subject.startsWith('den ') ? `beim ${w.subject.slice(4)}` : `bei ${w.subject}`
      add(special, replace(i, [{ ...t, trig: { ...t.trig, fn: t.trig.fn === 'sin' ? 'cos' : 'sin' } }]), 'tm-komponenten-vertauscht', T`in $\sum M^{(${pn})} = 0$ ${at} Sinus und Kosinus vertauscht`, srcOf(t))
      break
    }
  }
  // waagrechter Anteil ohne Moment (nur, wo er einen Hebelarm hat)
  for (const i of rng.shuffle(loadIdx)) {
    const t = eq[i]
    if (t.kind === 'load' && t.comp === 'x') {
      add(special, replace(i, []), 'tm-waagrecht-ohne-moment', `das Moment des waagrechten Anteils ${frameLoadWords(c.frame.loads[t.src]).of} weglässt`, t.src)
      break
    }
  }
  // Hebelarm schräg: achsparallele Kraft an einem Punkt, der waagrecht und senkrecht vom Momentenpunkt entfernt ist
  for (const i of rng.shuffle(idx)) {
    const t = eq[i]
    if (t.kind === 'moment' || t.trig !== null) continue
    const at = t.kind === 'unknown' ? c.target.at : pointOf(c.frame.loads[t.src])
    const dx = at.x - p.x
    const dy = at.y - p.y
    if (near(dx, 0) || near(dy, 0) || (t.kind === 'unknown' && t.moment)) continue
    add(special, replace(i, [{ ...t, lever: roundTo(Math.hypot(dx, dy)) }]), 'tm-hebelarm-schraeg', `den Hebelarm ${part(t).of} schräg bis ${pn} misst statt senkrecht zur Wirkungslinie`, srcOf(t))
    break
  }
  // schräge Last nicht zerlegt: ganzer Betrag mit dem waagrechten Abstand
  for (const s of rng.shuffle([...new Set(loadIdx.map((i) => eq[i]).flatMap((t) => (t.kind === 'load' && t.trig ? [t.src] : [])))])) {
    const l = c.frame.loads[s]
    if (l.kind !== 'force') continue
    const dx = l.at.x - p.x
    if (near(dx, 0)) continue
    const sy = component(l.dir, 'y').sign
    const others = eq.filter((t) => !(t.kind === 'load' && t.src === s))
    const first = eq.findIndex((t) => t.kind === 'load' && t.src === s)
    const term: Term = { kind: 'load', sign: sgn(dx * (sy === 0 ? 1 : sy)), lever: Math.abs(dx), mag: l.magnitude, trig: null, src: s, comp: 'y' }
    add(special, [...others.slice(0, first), term, ...others.slice(first)], 'tm-nicht-zerlegt', T`in $\sum M^{(${pn})} = 0$ die schräge Kraft $${l.name}$ nicht zerlegt und mit ihrem ganzen Betrag ansetzt`, s)
    break
  }
  // Gewicht über die Rolle senkrecht am Tragwerk angesetzt
  const ropeIdx = c.frame.loads.findIndex((l) => l.kind === 'rope')
  if (ropeIdx >= 0) {
    const l = c.frame.loads[ropeIdx]
    const dx = l.kind === 'rope' ? l.at.x - p.x : 0
    if (l.kind === 'rope' && !near(dx, 0)) {
      const others = eq.filter((t) => !(t.kind === 'load' && t.src === ropeIdx))
      const first = Math.max(0, eq.findIndex((t) => t.kind === 'load' && t.src === ropeIdx))
      const term: Term = { kind: 'load', sign: sgn(-dx), lever: Math.abs(dx), mag: l.magnitude, trig: null, src: ropeIdx, comp: 'y' }
      add(special, [...others.slice(0, first), term, ...others.slice(first)], 'tm-seil-umlenkung', T`in $\sum M^{(${pn})} = 0$ das Gewicht $${l.name}$ senkrecht am Tragwerk ansetzt statt in Seilrichtung`, ropeIdx)
    }
  }
  // Einspannmoment vergessen
  if (c.clamp && loadIdx.length > 0) add(special, eq.filter((t) => !(t.kind === 'unknown' && t.moment)), 'tm-einspannung-ohne-moment')
  // Drehsinn: ein Glied mit falschem Vorzeichen (bevorzugt eines mit Plus)
  const plus = loadIdx.filter((i) => termValue(eq[i]) > 0)
  const flip = plus.length > 0 ? plus : loadIdx
  if (flip.length > 0) {
    const i = rng.pick(flip)
    const t = eq[i]
    const how = T`in $\sum M^{(${pn})} = 0$ den Drehsinn ${part(t).of} vertauscht`
    if (t.kind === 'load') add(general, replace(i, [{ ...t, sign: (t.sign * -1) as 1 | -1 }]), 'tm-drehsinn', how, t.src)
    else if (t.kind === 'moment') add(general, replace(i, [{ ...t, value: -t.value }]), 'tm-drehsinn', how, t.src)
  }
  // Hebelarm zum anderen Punkt
  for (const i of rng.shuffle(loadIdx)) {
    const t = eq[i]
    if (t.kind !== 'load' || t.comp !== 'y') continue
    const l = c.frame.loads[t.src]
    const x = l.kind === 'line' ? lineResultant(l).at.x : l.kind === 'moment' ? null : l.at.x
    if (x === null) continue
    const wrongLever = Math.abs(x - c.q.at.x)
    if (near(wrongLever, 0) || near(wrongLever, t.lever)) continue
    add(general, replace(i, [{ ...t, lever: wrongLever }]), 'tm-hebelarm', `den Hebelarm ${part(t).of} von ${c.q.name} aus misst statt von ${pn}`, t.src)
    break
  }
  // Kraft ohne Hebelarm
  for (const i of rng.shuffle(loadIdx)) {
    const t = eq[i]
    if (t.kind !== 'load' || near(t.lever, 1)) continue
    add(general, replace(i, [{ ...t, bare: true }]), 'tm-ohne-hebelarm', `${part(t).subject} ohne Hebelarm in die Momentensumme nimmt`, t.src)
    break
  }
  // Einzelmoment mit Abstand malgenommen
  for (const i of loadIdx) {
    const t = eq[i]
    if (t.kind !== 'moment') continue
    const l = c.frame.loads[t.src]
    if (l.kind !== 'moment') continue
    const d = Math.abs(l.at.x - p.x)
    if (near(d, 0) || near(d, 1)) continue
    add(general, replace(i, [{ kind: 'load', sign: sgn(t.value), lever: d, mag: Math.abs(t.value), trig: null, src: t.src, comp: 'y' }]), 'tm-moment-mal-abstand', T`das Einzelmoment $${l.name}$ mit seinem Abstand zu ${pn} malnimmt`, t.src)
  }
  // höchstens zwei typische dieser Aufgabe, dann allgemeine
  const s = rng.shuffle(special)
  return [...s.slice(0, 2), ...rng.shuffle([...general, ...s.slice(2)])]
}

function equationStep(c: Ctx, eq: readonly Term[], rng: Rng): { readonly step: GuidedStep; readonly wrongs: readonly Wrong[] } | null {
  const p = c.p.name
  const wrongs = wrongEquations(c, eq, rng)
  const correctValue = solveTerms(eq)!
  const choices = options(rng, `$${eqTex(eq)}$`, wrongs, correctValue)
  if (!choices) return null
  const notes: string[] = []
  if (c.frame.loads.some((l) => l.kind === 'line')) notes.push('Die Streckenlast steht mit ihrer Ersatzkraft da.')
  if (hasRope(c.frame)) notes.push('Das Seil über die Rolle zieht mit $G$ in Seilrichtung.')
  const cards = [CARD_MOMENT, CARD_GLEICHGEWICHT]
  if (tall(c.frame)) cards.push(CARD_RAHMEN)
  if (inclined(c.target)) cards.push(CARD_SCHRAEGES_LAGER)
  if (hasRope(c.frame)) cards.push(CARD_ROLLE)
  if (hasSlanted(c.frame)) cards.push(CARD_SCHRAEG)
  const extra = notes.length > 0 ? ` ${notes.join(' ')}` : ''
  return {
    step: {
      id: 'momente',
      title: 'Gleichung aufstellen',
      question: T`Welche Gleichung ist $\sum M^{(${p})} = 0$? ${UNITS_NOTE}`,
      choices,
      hint: T`Zerlege schräge Kräfte in ihre Anteile. Jeder senkrechte Anteil zählt mit seinem waagrechten Abstand zu ${p}, jeder waagrechte Anteil mit seinem Höhenunterschied zu ${p}; das Vorzeichen kommt aus dem Drehsinn um ${p}. Ein Einzelmoment zählt ohne Hebelarm.${extra}`,
      explanation: {
        detailed: T`Um ${p} hat jeder Anteil seinen eigenen Hebelarm, den senkrechten Abstand seiner Wirkungslinie: Senkrechte Anteile zählen mit dem waagrechten Abstand, waagrechte mit dem Höhenunterschied ($M^{(${p})} = (x - x_${p})\,F_y - (y - y_${p})\,F_x$). Gegen den Uhrzeigersinn ist positiv. Kräfte durch ${p} fallen heraus.${extra}`,
        short: T`Jeder Anteil mal seinem Hebelarm zu ${p}, Vorzeichen aus dem Drehsinn.`,
      },
      established: eqTex(eq),
      cards,
    },
    wrongs,
  }
}

const unitOf = (u: Unknown) => (u.kind === 'm' ? kNmd : kNd)

function signMeaning(u: Unknown, v: number): string {
  if (v >= 0) return ''
  if (u.kind === 'm') return ' Das Minus heißt: Das Moment dreht andersherum als angenommen, also im Uhrzeigersinn.'
  if (u.kind === 'along' && u.support.kind === 'pendel') return ' Das Minus heißt: Die Pendelstütze wird nicht gezogen, sondern gedrückt.'
  if (u.kind === 'along' && u.support.kind === 'los') return ' Das Minus heißt: Die Kraft zeigt andersherum als angenommen, das Lager hält das Tragwerk fest, statt es zu stützen.'
  return ' Das Minus heißt: Die Kraft zeigt andersherum als angenommen.'
}

// Ergebnis zum Eintippen im freien Modus (Schritt 1b-2a): gezeigt auf zwei Stellen gerundet (Winkel auf eine), der genaue
// Wert gilt auch; typische Fehler aus den falschen Werten des Schritts
export function roundedAnswer(name: string, unitTex: string, shown: number, exact: number, wrongs: readonly Wrong[], extra?: { readonly decimals?: number; readonly angle?: true; readonly follow?: MechFollow }): MechAnswer {
  const base = { name, unit: unitTex, value: shown, exact, decimals: extra?.decimals ?? 2, ...(extra?.angle ? { angle: true as const } : {}), ...(extra?.follow ? { follow: extra.follow } : {}) }
  return { ...base, wrongs: freeWrongs(base, wrongs.flatMap((w) => (w.value !== undefined ? [{ rule: w.rule, value: w.value, ...(w.why ? { why: w.why } : {}) }] : []))) }
}

export function valueStep(c: Ctx, eq: readonly Term[], wrongEqs: readonly Wrong[], rng: Rng): { readonly step: GuidedStep; readonly answer: MechAnswer } | null {
  const value = c.targetValue
  const name = c.target.name
  const unitTex = unitOf(c.target)
  const fmt = (v: number) => `$${name} = ${unitTex(v)}$`
  const wrongs: Wrong[] = [{ content: fmt(-value), rule: 'tm-aufloesen', value: -value }]
  const coef = eq.reduce((acc, t) => acc + coefValue(t), 0)
  if (!near(Math.abs(coef), 1)) wrongs.push({ content: fmt(value * coef), rule: 'tm-nicht-geteilt', value: value * coef })
  for (const w of rng.shuffle([...wrongEqs])) if (w.value !== undefined) wrongs.push({ content: fmt(w.value), rule: w.rule, value: w.value })
  const choices = options(rng, fmt(value), wrongs, value)
  if (!choices) return null
  const answer = roundedAnswer(name, c.target.kind === 'm' ? UNIT_KNM : UNIT_KN, roundTo(value), value, wrongs)
  const step: GuidedStep = {
    id: 'wert',
    title: 'Ausrechnen',
    question: T`Wie groß ist $${name}$? Runde auf zwei Stellen nach dem Komma.`,
    choices,
    hint: 'Fasse die Zahlen vor der Unbekannten zusammen, bring die bekannten Glieder auf die andere Seite und teile.',
    explanation: { detailed: T`Aus $${eqTex(eq)}$ folgt $${name} = ${unitTex(value)}$.${signMeaning(c.target, value)}`, short: T`$${name} = ${unitTex(value)}$` },
    established: `${name} = ${unitTex(value)}`,
    cards: [CARD_GLEICHGEWICHT],
  }
  return { step, answer }
}

// Glied einer Kräftesumme: Vorzeichen der angenommenen Richtung, Betrag bzw. eingesetzter Wert, Winkelfunktion
type FTerm = { readonly sign: 1 | -1; readonly mag: number; readonly trig: Trig | null; readonly src: number | 'lager' }
const fValue = (t: FTerm) => t.sign * t.mag * trigValue(t.trig)

function forceTerms(c: Ctx, axis: 'x' | 'y'): FTerm[] {
  const out: FTerm[] = []
  for (const u of c.sol.unknowns) {
    if (u.kind !== 'along') continue
    const k = component(u.dir, axis)
    if (k.sign !== 0) out.push({ sign: k.sign, mag: roundTo(c.value(u.name)), trig: k.trig, src: 'lager' })
  }
  c.frame.loads.forEach((l, i) => {
    if (l.kind === 'moment') return
    if (l.kind === 'line') {
      if (axis === 'y') out.push({ sign: -1, mag: lineResultant(l).force, trig: null, src: i })
      return
    }
    const k = component(l.dir, axis)
    if (k.sign !== 0) out.push({ sign: k.sign, mag: l.magnitude, trig: k.trig, src: i })
  })
  return out
}

const sumTex = (name: string, terms: readonly FTerm[]) => `${name}${terms.map((t) => `${t.sign < 0 ? ' - ' : ' + '}${magTex(t.mag)}${trigTex(t.trig)}`).join('')} = 0`
const solveSum = (terms: readonly FTerm[]) => -terms.reduce((acc, t) => acc + fValue(t), 0)

// Dieselbe Aufgabe mit einem eigenen (falschen) Wert der gesuchten Größe richtig weitergerechnet (Folgefehler in der
// Klausuraufgabe, M11 Schritt 4a): Die Kräfte im Festlager bzw. in der Einspannung kommen neu aus den Kräftegleichungen
export function withTarget(c: Ctx, own: number): Ctx {
  const sum = (name: string) => solveSum(forceTerms(next, name.endsWith('x}') ? 'x' : 'y'))
  const next: Ctx = {
    ...c,
    targetValue: own,
    value: (name) => (name === c.target.name ? own : sum(name)),
    shown: (name) => roundTo(name === c.target.name ? own : sum(name)),
  }
  return next
}

// Kraftsumme mit ihren typischen Fehlern: special die zu dieser Aufgabe typischen, wrongs die allgemeinen. Index 0 des freien
// Modus ist die gesuchte Größe (Lagerkraft des zweiten Lagers bzw. Einspannmoment): Mit einem falschen Wert dort richtig
// weitergerechnet ändert sich die Summe um dessen Anteil in dieser Richtung
export function forceSum(
  c: Ctx,
  axis: 'x' | 'y',
  rng: Rng,
): { readonly special: readonly Wrong[]; readonly wrongs: readonly Wrong[]; readonly answer: MechAnswer; readonly tex: string; readonly lager: FTerm | null; readonly cards: readonly string[] } {
  const name = `F_{${c.p.name}${axis}}`
  const terms = forceTerms(c, axis)
  const value = c.shown(name)
  const fmt = (v: number) => `$${name} = ${kNd(v)}$`
  const wrongs: Wrong[] = []
  const alt = (ts: readonly FTerm[], rule: string) => {
    const v = solveSum(ts)
    wrongs.push({ content: fmt(v), rule, value: v })
  }
  const lagerIdx = terms.findIndex((t) => t.src === 'lager')
  const lager = lagerIdx >= 0 ? terms[lagerIdx] : null
  const swap = (t: FTerm): FTerm => (t.trig && t.trig.deg !== 45 ? { ...t, trig: { ...t.trig, fn: t.trig.fn === 'sin' ? 'cos' : 'sin' } } : t)
  const special: Wrong[] = []
  if (lager?.trig) {
    // schräge Lagerkraft senkrecht angesetzt: in y mit ganzem Wert, in x gar nicht
    alt(axis === 'y' ? terms.map((t, i) => (i === lagerIdx ? { ...t, trig: null } : t)) : terms.filter((_, i) => i !== lagerIdx), 'tm-lager-senkrecht')
  }
  const ropeAt = c.frame.loads.findIndex((l) => l.kind === 'rope')
  if (ropeAt >= 0) {
    const rope = c.frame.loads[ropeAt]
    if (rope.kind === 'rope') {
      const rest = terms.filter((t) => t.src !== ropeAt)
      alt(axis === 'y' ? [...rest, { sign: -1, mag: rope.magnitude, trig: null, src: ropeAt }] : rest, 'tm-seil-umlenkung')
    }
  }
  for (const i of rng.shuffle(terms.map((_, k) => k))) {
    const t = terms[i]
    if (t.trig && t.trig.deg !== 45) {
      alt(terms.map((x, k) => (k === i ? swap(x) : x)), 'tm-komponenten-vertauscht')
      break
    }
  }
  special.push(...wrongs.splice(0))
  // allgemeine Fehler: Last vergessen bzw. waagrechten Anteil vergessen, schräge Last mit ganzem Betrag, Vorzeichen
  const loadIdx = terms.map((_, k) => k).filter((k) => terms[k].src !== 'lager')
  for (const i of rng.shuffle(loadIdx)) {
    alt(
      terms.filter((_, k) => k !== i),
      axis === 'x' && terms[i].trig ? 'tm-fx-vergessen' : 'tm-last-vergessen',
    )
    break
  }
  if (axis === 'y')
    for (const i of rng.shuffle(loadIdx)) {
      const t = terms[i]
      if (!t.trig) continue
      alt(
        terms.map((x, k) => (k === i ? { ...x, trig: null } : x)),
        'tm-nicht-zerlegt',
      )
      break
    }
  if (lager && !near(lager.mag, 0)) alt(terms.map((t, i) => (i === lagerIdx ? { ...t, sign: (t.sign * -1) as 1 | -1 } : t)), 'tm-fy-vorzeichen')
  if (!near(value, 0)) wrongs.push({ content: fmt(-value), rule: 'tm-aufloesen', value: -value })
  // im freien Modus jede vergessene bzw. nicht zerlegte Last (die Auswahl zeigt nur eine)
  const extra: Wrong[] = loadIdx.flatMap((i) => {
    const out: Wrong[] = [{ content: '', rule: axis === 'x' && terms[i].trig ? 'tm-fx-vergessen' : 'tm-last-vergessen', value: solveSum(terms.filter((_, k) => k !== i)) }]
    if (axis === 'y' && terms[i].trig) out.push({ content: '', rule: 'tm-nicht-zerlegt', value: solveSum(terms.map((x, k) => (k === i ? { ...x, trig: null } : x))) })
    return out
  })
  const follow: MechFollow | undefined = lager ? { kind: 'linear', from: 0, slope: -lager.sign * trigValue(lager.trig) } : undefined
  const answer = roundedAnswer(name, UNIT_KN, value, c.value(name), [...special, ...wrongs, ...extra], follow ? { follow } : undefined)
  const cards = [CARD_GLEICHGEWICHT, ...(lager?.trig ? [CARD_SCHRAEGES_LAGER] : []), ...(hasSlanted(c.frame) ? [CARD_SCHRAEG] : [])]
  return { special, wrongs, answer, tex: sumTex(name, terms), lager, cards }
}

function forceStep(c: Ctx, axis: 'x' | 'y', rng: Rng): { readonly step: GuidedStep; readonly answer: MechAnswer } | null {
  const name = `F_{${c.p.name}${axis}}`
  const { special, wrongs, answer, tex, lager, cards } = forceSum(c, axis, rng)
  const value = c.shown(name)
  const choices = options(rng, `$${name} = ${kNd(value)}$`, [...rng.shuffle(special).slice(0, 2), ...rng.shuffle(wrongs), ...special.slice(2)], value)
  if (!choices) return null
  const known = c.sol.unknowns.find((u) => u.kind === 'along')
  const insert = known && lager ? T` Setze $${known.name}$ mit Vorzeichen ein.` : ''
  const step: GuidedStep = {
    id: `f${axis}`,
    title: axis === 'x' ? 'Waagrechte Kräfte' : 'Senkrechte Kräfte',
    question: T`Aus $\sum F_${axis} = 0$: Wie groß ist $${name}$?${insert}`,
    choices,
    hint:
      axis === 'x'
        ? 'Alle waagrechten Anteile: nach rechts positiv. Eine schräge Kraft zählt mit ihrem waagrechten Anteil, eine schräge Lagerkraft auch.'
        : 'Alle senkrechten Anteile: nach oben positiv. Lasten nach unten negativ, eine Streckenlast mit ihrer Ersatzkraft, schräge Kräfte mit ihrem senkrechten Anteil.',
    explanation: { detailed: T`$${tex}$, also $${name} = ${kNd(value)}$.`, short: T`$${name} = ${kNd(value)}$` },
    established: [tex, `${name} = ${kNd(value)}`],
    cards,
  }
  return { step, answer }
}

// Betrag und Richtung der Kraft im Festlager bzw. in der Einspannung; im freien Modus zwei Kästchen (Betrag, Winkel), deren
// Folgewerte aus den eingetippten Anteilen (Index ix und iy) kommen
function betragStep(c: Ctx, rng: Rng, ix: number, iy: number): { readonly step: GuidedStep; readonly answers: readonly MechAnswer[] } | null {
  const p = c.p.name
  const fx = c.shown(`F_{${p}x}`)
  const fy = c.shown(`F_{${p}y}`)
  if (near(fx, 0) || near(fy, 0)) return null
  const mag = Math.hypot(fx, fy)
  const alpha = polarAngle(fx, fy)
  const ref = (Math.atan(Math.abs(fy) / Math.abs(fx)) * 180) / Math.PI
  const quadrant = fx > 0 ? (fy > 0 ? 1 : 4) : fy > 0 ? 2 : 3
  const inQuadrant = (r: number) => [r, 180 - r, 180 + r, 360 - r][quadrant - 1]
  const fmt = (m: number, a: number) => T`$F_${p} = ${kNd(m)},\ \alpha = ${dec(a, 1)}^\circ$`
  const correct = fmt(mag, alpha)
  const wrongs: Wrong[] = [
    { content: fmt(Math.abs(fx) + Math.abs(fy), alpha), rule: 'tm-betrag-summe' },
    ...(Math.abs(ref - 45) > 1 ? [{ content: fmt(mag, inQuadrant(90 - ref)), rule: 'tm-winkel-vertauscht' }] : []),
    { content: fmt(mag, quadrant === 1 ? alpha + 180 : ref), rule: 'tm-winkel-quadrant' },
  ]
  const choices = options(rng, correct, rng.shuffle(wrongs))
  if (!choices) return null
  const quad = ['rechts oben', 'links oben', 'links unten', 'rechts unten'][quadrant - 1]
  const rule = ['\\alpha = \\alpha\'', '\\alpha = 180^\\circ - \\alpha\'', '\\alpha = 180^\\circ + \\alpha\'', '\\alpha = 360^\\circ - \\alpha\''][quadrant - 1]
  const ex = c.value(`F_{${p}x}`)
  const ey = c.value(`F_{${p}y}`)
  const magAnswer = roundedAnswer(`F_${p}`, UNIT_KN, roundTo(mag), Math.hypot(ex, ey), [{ content: '', rule: 'tm-betrag-summe', value: Math.abs(fx) + Math.abs(fy) }], {
    follow: { kind: 'magnitude', x: ix, y: iy },
  })
  // Quadrant nicht beachtet: der spitze Winkel selbst, im ersten Quadranten die Gegenrichtung, und im zweiten das, was der
  // Taschenrechner mit arctan(F_y / F_x) liefert (−α′, auch als 360° − α′)
  const quadrantWrongs = quadrant === 1 ? [alpha + 180] : quadrant === 2 ? [ref, -ref, 360 - ref] : [ref]
  const angleAnswer = roundedAnswer(
    T`\alpha`,
    UNIT_DEG,
    roundTo(alpha, 1),
    polarAngle(ex, ey),
    [
      ...(Math.abs(ref - 45) > 1 ? [{ content: '', rule: 'tm-winkel-vertauscht', value: inQuadrant(90 - ref) }] : []),
      ...quadrantWrongs.map((v) => ({ content: '', rule: 'tm-winkel-quadrant', value: v })),
    ],
    { decimals: 1, angle: true, follow: { kind: 'angle', x: ix, y: iy } },
  )
  const step: GuidedStep = {
    id: 'betrag',
    title: 'Betrag und Richtung',
    question: T`Wie groß ist die Kraft $F_${p}$ ${c.clamp ? 'in der Einspannung' : 'im Festlager'}, und welchen Winkel $\alpha$ hat sie zur positiven $x$-Achse (gegen den Uhrzeigersinn)?`,
    choices,
    hint: T`Die Anteile stehen senkrecht aufeinander: Betrag mit dem Satz des Pythagoras. Den spitzen Winkel $\alpha'$ zur $x$-Achse gibt $\tan\alpha' = \frac{\lvert F_{${p}y}\rvert}{\lvert F_{${p}x}\rvert}$; den Quadranten sagen die Vorzeichen.`,
    explanation: {
      detailed: T`$F_${p} = \sqrt{F_{${p}x}^2 + F_{${p}y}^2} = \sqrt{${magTex(fx)}^2 + ${magTex(fy)}^2}\,\mathrm{kN} = ${kNd(mag)}$. Spitzer Winkel: $\tan\alpha' = \frac{${dec(Math.abs(fy))}}{${dec(Math.abs(fx))}}$, also $\alpha' = ${dec(ref, 1)}^\circ$. Die Kraft zeigt nach ${quad}, darum $${rule} = ${dec(alpha, 1)}^\circ$.`,
      short: T`$F_${p} = ${kNd(mag)}$, $\alpha = ${dec(alpha, 1)}^\circ$`,
    },
    established: [T`F_${p} = ${kNd(mag)}`, T`\alpha = ${dec(alpha, 1)}^\circ`],
    cards: [CARD_BETRAG],
  }
  return { step, answers: [magAnswer, angleAnswer] }
}

// Ersatzkraft einer Streckenlast (x vom linken Ende des Tragwerks)
export function lineStep(load: PLine, rng: Rng): GuidedStep | null {
  const res = lineResultant(load)
  const len = load.x2 - load.x1
  const fmt = (f: number, x: number) => T`$F_q = ${kNd(f)}$ bei $x = ${md(x)}$`
  const wrongs: Wrong[] = [{ content: fmt(load.q0, res.at.x), rule: 'tm-strecke-q0' }]
  if (load.shape === 'rect') {
    wrongs.push({ content: fmt(res.force, load.x1), rule: 'tm-strecke-ort' })
    wrongs.push({ content: fmt(res.force, load.x2), rule: 'tm-strecke-ort' })
  } else {
    const mid = (load.x1 + load.x2) / 2
    const third = load.shape === 'rise' ? load.x1 + len / 3 : load.x2 - len / 3
    wrongs.push({ content: fmt(load.q0 * len, res.at.x), rule: 'tm-dreieck-voll' })
    wrongs.push({ content: fmt(res.force, mid), rule: 'tm-dreieck-mitte' })
    wrongs.push({ content: fmt(res.force, third), rule: 'tm-dreieck-seite' })
  }
  const choices = options(rng, fmt(res.force, res.at.x), rng.shuffle(wrongs))
  if (!choices) return null
  const formula =
    load.shape === 'rect'
      ? T`F_q = q_0\,l = ${dec(load.q0)}\cdot ${dec(len)}\,\mathrm{kN} = ${kNd(res.force)}`
      : T`F_q = \tfrac{1}{2}\,q_0\,l = \tfrac{1}{2}\cdot ${dec(load.q0)}\cdot ${dec(len)}\,\mathrm{kN} = ${kNd(res.force)}`
  return {
    id: 'ersatz',
    title: 'Streckenlast ersetzen',
    question: T`Ersetze die Streckenlast durch eine Einzelkraft: Wie groß ist sie, und wo greift sie an? ($x$ vom linken Ende, $q_0 = ${dec(load.q0)}\,\mathrm{kN/m}$)`,
    choices,
    hint: load.shape === 'rect' ? 'Fläche unter der Last; Angriff in ihrer Mitte.' : 'Fläche des Dreiecks; Angriff ein Drittel der Länge vom hohen Ende.',
    explanation: {
      detailed: load.shape === 'rect' ? T`$${formula}$, Angriff in der Mitte der Last bei $x = ${md(res.at.x)}$.` : T`$${formula}$, Angriff ein Drittel der Länge vom hohen Ende bei $x = ${md(res.at.x)}$.`,
      short: T`$F_q = ${kNd(res.force)}$ bei $x = ${md(res.at.x)}$`,
    },
    established: [formula, `x_q = ${md(res.at.x)}`],
    cards: [CARD_STRECKE],
  }
}

// Erst schätzen (nicht bewertet)
function estimateStep(c: Ctx): GuidedStep | null {
  const t = c.target
  const v = c.targetValue
  const memo = { detailed: 'Gemerkt. Am Schluss siehst du, ob deine Schätzung stimmt.', short: 'Gemerkt.' }
  if (t.kind === 'm')
    return {
      id: 'schaetzen',
      title: 'Erst schätzen',
      question: T`Wie dreht das Einspannmoment $${t.name}$ wohl?`,
      choices: [choice('gegen', 'gegen den Uhrzeigersinn', true), choice('mit', 'im Uhrzeigersinn', true)],
      hint: 'Wohin würden die Lasten das Tragwerk um die Einspannung drehen? Das Einspannmoment hält dagegen.',
      explanation: memo,
      estimate: { truth: v > 0 ? 'gegen' : 'mit', label: v > 0 ? T`$${t.name}$ dreht gegen den Uhrzeigersinn.` : T`$${t.name}$ dreht im Uhrzeigersinn (negatives Ergebnis).` },
      cards: [CARD_LAGER],
    }
  if (t.kind !== 'along' || t.support.kind === 'seil') return null
  if (t.support.kind === 'pendel')
    return {
      id: 'schaetzen',
      title: 'Erst schätzen',
      question: 'Wird die Pendelstütze wohl gezogen oder gedrückt?',
      choices: [choice('zug', 'gezogen (Zug)', true), choice('druck', 'gedrückt (Druck)', true)],
      hint: 'Stell dir vor, die Stütze wäre weg: Würde sich das Tragwerk von ihrem Gelenk am Boden entfernen (dann hält sie es auf Zug) oder darauf zu?',
      explanation: memo,
      estimate: { truth: v > 0 ? 'zug' : 'druck', label: v > 0 ? 'Die Pendelstütze wird gezogen ($S > 0$).' : 'Die Pendelstütze wird gedrückt ($S < 0$).' },
      cards: [CARD_SCHRAEGES_LAGER],
    }
  if (t.dir.given === null)
    return {
      id: 'schaetzen',
      title: 'Erst schätzen',
      question: T`In welche Richtung zeigt $${t.name}$ wohl?`,
      choices: [choice('oben', 'nach oben', true), choice('unten', 'nach unten', true)],
      hint: 'Stell dir vor, das Loslager wäre weg: Wohin würde das Tragwerk um das Festlager kippen?',
      explanation: memo,
      estimate: { truth: v > 0 ? 'oben' : 'unten', label: v > 0 ? T`$${t.name}$ zeigt nach oben.` : T`$${t.name}$ zeigt nach unten (negatives Ergebnis).` },
      cards: [CARD_GLEICHGEWICHT],
    }
  return {
    id: 'schaetzen',
    title: 'Erst schätzen',
    question: T`Drückt das schräge Loslager wohl gegen das Tragwerk, oder muss es das Tragwerk festhalten?`,
    choices: [choice('drueckt', 'es drückt dagegen', true), choice('haelt', 'es hält fest (zieht)', true)],
    hint: 'Stell dir vor, das Loslager wäre weg: Würde sich das Tragwerk an dieser Stelle auf die Gleitfläche zu bewegen (dann drückt das Lager dagegen) oder davon weg?',
    explanation: memo,
    estimate: { truth: v > 0 ? 'drueckt' : 'haelt', label: v > 0 ? T`Das Loslager drückt ($${t.name} > 0$).` : T`Das Loslager hält das Tragwerk fest ($${t.name} < 0$).` },
    cards: [CARD_SCHRAEGES_LAGER],
  }
}

// Probe mit einer neuen Momentengleichung um den anderen Punkt, mit den gerundeten Ergebnissen
function probeStep(c: Ctx, rng: Rng): GuidedStep | null {
  const q = c.q.name
  const p = c.p.name
  const choices = options(rng, T`$\sum M^{(${q})} = 0$`, [
    { content: T`$\sum M^{(${p})} = 0$`, rule: 'tm-probe-gleiche' },
    { content: T`$\sum F_y = 0$`, rule: 'tm-probe-gleiche' },
    { content: T`$\sum F_x = 0$`, rule: 'tm-probe-gleiche' },
  ])
  if (!choices) return null
  const terms: Term[] = []
  c.sol.unknowns.forEach((u) => {
    const value = c.shown(u.name)
    for (const t of unknownTerms(u, c.q.at)) {
      if (t.kind !== 'unknown') continue
      if (t.moment) terms.push({ kind: 'moment', value, src: -1 })
      else terms.push({ kind: 'load', sign: t.sign, lever: t.lever, mag: value, trig: t.trig, src: -1, comp: 'y' })
    }
  })
  c.frame.loads.forEach((l, i) => terms.push(...loadTerms(l, i, c.q.at)))
  const total = terms.reduce((acc, t) => acc + termValue(t), 0)
  const scale = terms.reduce((acc, t) => acc + Math.abs(termValue(t)), 0)
  if (Math.abs(total) > 0.02 * scale + 0.1) throw new Error('Probe geht nicht auf')
  const parts = terms.length === 0 ? ['0'] : terms.map((t, i) => termTex(t, i === 0))
  const rounded = dec(total)
  const rhs = rounded === '0' ? ' = 0' : ` = ${rounded} \\approx 0`
  const tex = `${parts.join('')}${rhs}`
  // unter „Bisher“ in Zeilen zu drei Gliedern, damit die Probe auch am Handy lesbar bleibt
  const rows: string[] = []
  for (let i = 0; i < parts.length; i += 3) rows.push(parts.slice(i, i + 3).join(''))
  rows[rows.length - 1] += rhs
  return {
    id: 'probe',
    title: 'Probe',
    question: 'Mit welcher Gleichung prüfst du die Ergebnisse?',
    choices,
    hint: 'Eine Gleichung, die du schon benutzt hast, geht mit deinen Ergebnissen immer auf und prüft nichts. Nimm eine neue, zum Beispiel die Momente um einen anderen Punkt.',
    explanation: {
      detailed: T`Um ${q} hast du noch keine Gleichung gerechnet. Mit deinen gerundeten Ergebnissen: $${tex}$. Die Probe geht bis auf Rundung auf.`,
      short: 'Neue Momentengleichung um den anderen Punkt.',
    },
    established: [T`\sum M^{(${q})}\colon\ ${rows[0]}`, ...rows.slice(1).map((r) => T`\qquad ${r.trimStart()}`)],
    cards: [CARD_GLEICHGEWICHT],
  }
}

// ---------------------------------------------------------------- Typischen Fehler zeigen (Schritt 1b-2b, mistake.ts)

// Falsche Ersatzkräfte der Streckenlast: das Tragwerk mit einer Einzelkraft an ihrer Stelle, so wie sie jemand mit dem
// Fehler in alle Gleichungen einsetzt
function frameErsatz(f: Frame, i: number): { readonly rule: string; readonly how: string; readonly frame: Frame }[] {
  const line = f.loads[i]
  if (line.kind !== 'line') return []
  const res = lineResultant(line)
  const len = line.x2 - line.x1
  const as = (force: number, x: number): Frame => ({
    ...f,
    loads: f.loads.map((l, j): PLoad => (j === i ? { kind: 'force', name: 'F_q', at: { x, y: line.y }, magnitude: force, dir: axisDir(270) } : l)),
  })
  const out = [{ rule: 'tm-strecke-q0', how: T`$q_0$ als Ersatzkraft nimmt, ohne mit der Länge malzunehmen`, frame: as(line.q0, res.at.x) }]
  if (line.shape === 'rect') {
    out.push({ rule: 'tm-strecke-ort', how: 'die Ersatzkraft am linken Ende der Streckenlast ansetzt statt in ihrer Mitte', frame: as(res.force, line.x1) })
    out.push({ rule: 'tm-strecke-ort', how: 'die Ersatzkraft am rechten Ende der Streckenlast ansetzt statt in ihrer Mitte', frame: as(res.force, line.x2) })
  } else {
    // der häufigste Fehler bei der Dreieckslast doppelt (kommt öfter dran)
    const middle = { rule: 'tm-dreieck-mitte', how: 'die Ersatzkraft der Dreieckslast in ihrer Mitte ansetzt statt ein Drittel vom hohen Ende', frame: as(res.force, (line.x1 + line.x2) / 2) }
    out.push(middle, middle)
    const lowThird = line.shape === 'rise' ? line.x1 + len / 3 : line.x2 - len / 3
    out.push({ rule: 'tm-dreieck-seite', how: 'die Ersatzkraft der Dreieckslast ein Drittel vom niedrigen Ende ansetzt statt vom hohen', frame: as(res.force, lowThird) })
    out.push({ rule: 'tm-dreieck-voll', how: T`bei der Dreieckslast $q_0\,l$ als Ersatzkraft nimmt statt $\tfrac{1}{2}\,q_0\,l$`, frame: as(line.q0 * len, res.at.x) })
  }
  return out
}

// Moment einer Unbekannten mit dem Wert 1 um den Punkt q (gegen den Uhrzeigersinn positiv)
function armOf(u: Unknown, q: Pt): number {
  const dx = u.at.x - q.x
  const dy = u.at.y - q.y
  if (u.kind === 'fx') return -dy
  if (u.kind === 'fy') return dx
  if (u.kind === 'm') return 1
  const d = unit(u.dir.theta)
  return dx * d.y - dy * d.x
}

// Ein typischer Fehler mit seinem Ergebnis: aus der Momentengleichung (mit den Kräftegleichungen richtig weitergerechnet)
// oder eine falsche Ersatzkraft der Streckenlast
function frameMistake(ref: TaskRef, c: Ctx, wrongs: readonly Wrong[]): StaticsMistake | undefined {
  const value = c.targetValue
  const moment = wrongs.filter((w) => w.value !== undefined && w.how !== undefined && apart(w.value, value) && Math.abs(w.value) <= 200)
  const lineAt = c.frame.loads.findIndex((l) => l.kind === 'line')
  const ersatz =
    lineAt < 0
      ? []
      : frameErsatz(c.frame, lineAt).flatMap((m) => {
          const sol = solveFrame(m.frame)
          if (!sol) return []
          const v = sol.values[sol.unknowns.findIndex((u) => u.name === c.target.name)]
          return apart(v, value) ? [{ ...m, sol }] : []
        })
  const picked = pickMistake(mistakeRng(ref), moment, ersatz)
  if (!picked) return undefined
  const wrongOf = new Map<string, number>()
  if (picked.kind === 'ersatz') picked.item.sol.unknowns.forEach((u, i) => wrongOf.set(u.name, picked.item.sol.values[i]))
  else {
    // die Kräftegleichungen richtig weitergerechnet: Die Kraft im Festlager ändert sich um das Gegenteil des Anteils der
    // gesuchten Kraft; beim eingespannten Tragwerk hängen die Kräfte nicht vom Moment ab
    const w = picked.item.value!
    const shift = w - value
    const d = c.target.kind === 'along' ? unit(c.target.dir.theta) : { x: 0, y: 0 }
    for (const u of c.sol.unknowns) {
      const v = c.value(u.name)
      wrongOf.set(u.name, u === c.target ? w : u.kind === 'fx' ? v - shift * d.x : u.kind === 'fy' ? v - shift * d.y : v)
    }
  }
  const rank = (u: Unknown) => (u === c.target ? 0 : u.kind === 'fy' ? 1 : u.kind === 'fx' ? 2 : 3)
  const order = [...c.sol.unknowns].sort((a, b) => rank(a) - rank(b))
  const changed = order.filter((u) => u === c.target || Math.abs(wrongOf.get(u.name)! - c.value(u.name)) >= 0.005)
  const values: MistakeValue[] = changed.map((u) => ({
    name: u.name,
    wrong: wrongOf.get(u.name)!,
    right: c.value(u.name),
    wrongTex: unitOf(u)(wrongOf.get(u.name)!),
    // wie im Ergebnis darüber
    rightTex: unitOf(u)(c.shown(u.name)),
  }))
  // Probe um den anderen Punkt mit den Werten des Fehlers und den richtigen Lasten
  let rest = c.frame.loads.reduce((acc, l) => acc + momentOf(l, c.q.at), 0)
  for (const u of c.sol.unknowns) rest += wrongOf.get(u.name)! * armOf(u, c.q.at)
  const probe = picked.kind === 'moment' && Math.abs(rest) >= 0.005 ? { point: c.q.name, rest } : undefined
  const fy = changed.some((u) => u.kind === 'fy')
  const fx = changed.some((u) => u.kind === 'fx')
  const via = fy && fx ? T`$\sum F_y = 0$ und $\sum F_x = 0$` : fx ? T`$\sum F_x = 0$` : T`$\sum F_y = 0$`
  const load = picked.kind === 'ersatz' ? lineAt : picked.item.load
  const caption = mistakeCaption({ how: picked.item.how!, kind: picked.kind, values, via, probe: probe ? { point: probe.point, restTex: kNmd(Math.abs(rest)) } : null, withProbe: true })
  return { rule: picked.item.rule, kind: picked.kind, values, ...(load !== undefined ? { load } : {}), ...(probe ? { probe } : {}), caption }
}

// ---------------------------------------------------------------- Aufgabe

const SHAPE_WORD: Readonly<Record<FrameShape, string>> = { balken: 'Der Balken', winkel: 'Der Winkel', rahmen: 'Der Rahmen' }

function supportText(f: Frame, names: readonly { name: string }[]): string {
  const s = f.supports
  const who = SHAPE_WORD[f.shape]
  if (s[0].kind === 'einspannung') {
    const free = names.find((n) => n.name !== s[0].name)!.name
    return `${who} ist in ${s[0].name} eingespannt, ${free} ist das freie Ende.`
  }
  const a = s[0].name
  const b = s[1]
  if (b.kind === 'los') {
    if (b.dir.given === null) return `${who} ist in ${a} fest gelagert und liegt in ${b.name} auf einem Loslager.`
    return T`${who} ist in ${a} fest gelagert und liegt in ${b.name} auf einem Loslager, dessen Gleitfläche um $${b.dir.given.deg}^\circ$ gegen die Waagrechte geneigt ist.`
  }
  if (b.kind === 'pendel') return `${who} ist in ${a} fest gelagert und wird in ${b.name} von einer Pendelstütze gehalten.`
  if (b.kind === 'seil') return `${who} ist in ${a} fest gelagert und hängt in ${b.name} an einem Seil.`
  return `${who} ist in ${a} fest gelagert.`
}

function givenText(f: Frame): string {
  const parts: string[] = []
  for (const l of f.loads) {
    if (l.kind === 'force') parts.push(T`$${l.name} = ${kNd(l.magnitude)}$`)
    else if (l.kind === 'moment') parts.push(T`$M_0 = ${kNmd(Math.abs(l.m))}$`)
    else if (l.kind === 'line') parts.push(T`$q_0 = ${dec(l.q0)}\,\mathrm{kN/m}$`)
    else parts.push(T`$G = ${kNd(l.magnitude)}$ (über eine feste Rolle)`)
  }
  return `Gegeben: ${parts.join(', ')}. Maße in m, Winkel im Bild.`
}

const angleForm = (d: Direction) => (d.given ? `${d.given.ref}${d.given.deg}@${Math.round(d.theta)}` : `${Math.round(d.theta)}`)

function formOf(f: Frame, layout: Layout, blocks: readonly MechBlock[]): string {
  const sup = f.supports
    .map((s) => {
      if (s.kind === 'fest') return `F${s.at.x},${s.at.y}`
      if (s.kind === 'einspannung') return `E${s.at.x},${s.at.y}${s.wall}`
      return `${s.kind}${s.at.x},${s.at.y}:${angleForm(s.dir)}`
    })
    .join(';')
  const loads = f.loads
    .map((l) => {
      if (l.kind === 'line') return `${l.shape}${l.x1}-${l.x2}@${l.y}`
      if (l.kind === 'moment') return `M${l.at.x},${l.at.y}${l.m > 0 ? '+' : '-'}`
      return `${l.kind === 'rope' ? 'G' : 'F'}${l.at.x},${l.at.y}:${angleForm(l.dir)}`
    })
    .join(';')
  const size = Math.max(...f.members.flat().map((p) => p.x))
  const height = Math.max(...f.members.flat().map((p) => p.y))
  return `tm-lager|4|${[...blocks].sort().join('+')}|${layout.variant}|${size}x${height}|${sup}|${loads}`
}

function attempt(ref: TaskRef, blocks: readonly MechBlock[], geo: Rng, rng: Rng): FrameTask | null {
  const { main } = mainOf(ref)
  const gen = genFrame(geo, rng, new Set(blocks), main)
  if (!gen) return null
  const { frame, layout, names } = gen
  const sol = solveFrame(frame)
  if (!sol) return null
  const values = new Map(sol.unknowns.map((u, i) => [u.name, sol.values[i]]))
  const value = (name: string) => values.get(name) ?? 0
  if (sol.values.some((v) => Math.abs(v) > 60)) return null
  const clamp = frame.supports[0].kind === 'einspannung'
  const pName = frame.supports[0].name
  const p = { name: pName, at: frame.supports[0].at }
  const qn = names.find((n) => n.name !== pName)!
  const q = { name: qn.name, at: qn.at }
  const target = clamp ? sol.unknowns.find((u) => u.kind === 'm')! : sol.unknowns.find((u) => u.kind === 'along')!
  const targetValue = value(target.name)
  if (Math.abs(targetValue) < 0.5) return null
  if (target.kind === 'along' && target.support.kind === 'seil' && targetValue < 0.5) return null
  // Lagerkräfte im Festlager bzw. in der Einspannung: genau null (keine Last in dieser Richtung) oder gut ablesbar
  const fx = value(`F_{${pName}x}`)
  const fy = value(`F_{${pName}y}`)
  if (!near(fx, 0) && Math.abs(fx) < 0.3) return null
  if (Math.abs(fy) < 0.3) return null
  // Kette der gezeigten Werte (siehe Ctx.shown); die Kräftesummen setzen den gerundeten Wert der gesuchten Größe ein
  const shown = (name: string): number => {
    if (name === `F_{${pName}y}`) return roundTo(solveSum(forceTerms(c, 'y')))
    if (name === `F_{${pName}x}`) return roundTo(solveSum(forceTerms(c, 'x')))
    return roundTo(value(name))
  }
  const c: Ctx = { frame, sol, clamp, p, q, target, targetValue, value, shown }
  const steps: GuidedStep[] = []
  const est = estimateStep(c)
  if (est) steps.push(est)
  const line = frame.loads.find((l): l is PLine => l.kind === 'line')
  if (line) {
    const ls = lineStep(line, rng)
    if (!ls) return null
    steps.push(ls)
  }
  const w = whichStep(c, rng)
  if (!w) return null
  steps.push(w)
  const eq = momentEquation(c)
  const solved = solveTerms(eq)
  if (solved === null || Math.abs(solved - targetValue) > 1e-6 * Math.max(1, Math.abs(targetValue))) throw new Error('Momentengleichung passt nicht zur Lösung')
  const es = equationStep(c, eq, rng)
  if (!es) return null
  steps.push(es.step)
  const vs = valueStep(c, eq, es.wrongs, rng)
  if (!vs) return null
  steps.push(vs.step)
  // freier Modus: die gesuchte Größe, F_Ay, F_Ax, dann Betrag und Winkel (wie im Lösungsweg)
  const answers: MechAnswer[] = [vs.answer]
  const fyStep = forceStep(c, 'y', rng)
  if (!fyStep) return null
  steps.push(fyStep.step)
  answers.push(fyStep.answer)
  if (forceTerms(c, 'x').length === 0) {
    const last = steps[steps.length - 1]
    steps[steps.length - 1] = { ...last, established: [...(Array.isArray(last.established) ? last.established : []), T`F_{${pName}x} = 0\ \text{(keine waagrechte Kraft)}`] }
    answers.push(roundedAnswer(`F_{${pName}x}`, UNIT_KN, 0, 0, []))
  } else {
    const fxStep = forceStep(c, 'x', rng)
    if (!fxStep) return null
    steps.push(fxStep.step)
    answers.push(fxStep.answer)
  }
  const bs = betragStep(c, rng, 2, 1)
  if (!near(fx, 0) && !bs) return null
  if (bs) {
    steps.push(bs.step)
    answers.push(...bs.answers)
  }
  const pr = probeStep(c, rng)
  if (!pr) return null
  steps.push(pr)
  const cards = [...new Set(steps.flatMap((st) => st.cards))]
  const exact = sol.unknowns.map((u) => ({ u, v: value(u.name) }))
  const resultParts = [target, ...sol.unknowns.filter((u) => u !== target)].map((u) => T`$${u.name} = ${unitOf(u)(shown(u.name))}$`)
  if (bs) {
    const fxr = shown(`F_{${pName}x}`)
    const fyr = shown(`F_{${pName}y}`)
    resultParts.push(T`$F_${pName} = ${kNd(Math.hypot(fxr, fyr))}$ unter $\alpha = ${dec(polarAngle(fxr, fyr), 1)}^\circ$`)
  }
  const negatives = exact.filter((x) => x.v < 0 && Math.abs(x.v) >= 0.005)
  const resultNote =
    negatives.length === 0
      ? undefined
      : negatives.some((x) => x.u.kind === 'along' && x.u.support.kind === 'pendel')
        ? 'Ein negatives Ergebnis heißt: Die Kraft zeigt andersherum als angenommen; ein negatives $S$ heißt Druck in der Pendelstütze.'
        : negatives.some((x) => x.u.kind === 'm')
          ? 'Ein negatives Ergebnis heißt: Die Kraft zeigt bzw. das Moment dreht andersherum als angenommen.'
          : 'Ein negatives Ergebnis heißt: Die Kraft zeigt andersherum als angenommen.'
  const support = frame.supports[1]
  // angenommene Richtungen: Festlager und Einspannung in positiver Achsrichtung, schräges Loslager senkrecht zur
  // Gleitfläche, Pendelstütze und Seil als Zug
  const assumed =
    support?.kind === 'pendel' || support?.kind === 'seil'
      ? 'Festlager in positiver Achsrichtung, $S$ als Zug angenommen'
      : support?.kind === 'los' && support.dir.given
        ? T`Festlager in positiver Achsrichtung, $${support.name === 'A' ? 'F_A' : 'F_B'}$ senkrecht zur Gleitfläche angenommen`
        : 'in positiver Achsrichtung angenommen'
  const mistake = frameMistake(ref, c, es.wrongs)
  const resultStatics = frameFigure(frame, names, sol)
  return {
    ref,
    instruction: bs ? T`Berechne die Lagerkräfte und die Kraft in ${pName} nach Betrag und Richtung` : 'Berechne die Lagerkräfte',
    note: `${supportText(frame, names)} ${givenText(frame)}`,
    steps,
    cards,
    resultQuestion: `Lagerkräfte (${assumed})`,
    resultText: resultParts.join(', '),
    resultNote,
    statics: frameFigure(frame, names),
    resultStatics: mistake ? { ...resultStatics, mistake } : resultStatics,
    frame,
    solution: sol,
    target: { name: target.name, value: targetValue, about: pName, probe: q.name },
    names,
    ctx: c,
    equation: eq,
    equationWrongs: es.wrongs,
    blocks,
    form: formOf(frame, layout, blocks),
    answers,
  }
}

const cache = new Map<string, FrameTask>()

export function buildFrameTask(ref: TaskRef): FrameTask {
  const k = `${ref.level}:${ref.seed}`
  const hit = cache.get(k)
  if (hit) return hit
  const blocks = frameTaskBlocks(ref)
  const { main, s } = mainOf(ref)
  const base = `tm-lager4:${main}:${s}`
  // je Form bis zu 30 Mal neue Beträge, dann eine neue Form
  for (let g = 0; g < 80; g++) {
    const mag = createRng(`${base}:mag:${g}`)
    for (let i = 0; i < 30; i++) {
      const found = attempt(ref, blocks, createRng(`${base}:geo:${g}`), mag)
      if (found) {
        // beginnt mit dem Freischneiden (Schritt 2d-3, eigener Zufall)
        const task = withCutStep(found, nounOfShape(found.frame.shape))
        if (cache.size > 200) cache.clear()
        cache.set(k, task)
        return task
      }
    }
  }
  throw new Error(`Keine Aufgabe für ${k}`)
}
