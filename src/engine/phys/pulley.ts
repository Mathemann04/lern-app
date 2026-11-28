import { type ArrowTone, type Body, type ForceArrow, type ForceFigure, type ForcePlay, type Pt, type SceneProp, add, bodiesOf, dir, labelHalf, placeLabels, placeMotion, playFrame, viewOf } from './forces.ts'

// Bild „Körper über eine Rolle“ (M10 Schritt 3b-2, Baustein „Seile und Rollen“): drei Szenen als Freikörperbild (engine/phys/forces.ts,
// gezeichnet von ui/phys/ForceFigure.tsx) mit „Abspielen“ (ForcePlay):
// - „tisch“: Körper 1 auf dem Tisch, Seil über eine Rolle an der Tischkante, Körper 2 hängt; Körper 1 rückt zur Rolle, Körper 2 sinkt.
// - „zwei“: zwei hängende Körper über einer Rolle an der Decke; der schwerere (Körper 2, rechts) sinkt, der leichtere steigt.
// - „kette“: zwei oder drei Körper hintereinander an Seilen, vorn zieht die Kraft F; alle rücken gleich weit nach rechts.
// In den Schritten zeigt das Bild nur das Gegebene (Gewichtskräfte bzw. die Zugkraft F), beim Ergebnis alle Kräfte im Verhältnis
// ihrer Beträge, die Pfeile für a und „Abspielen“. Koordinaten in Bildpunkten, y nach oben (wie forces.ts).

const T = String.raw
export const FS_TEX = T`F_\mathrm{S}`
export const fsTex = (k: number) => T`F_{\mathrm{S},${k}}`
export const fgTex = (k: number) => T`F_{\mathrm{G},${k}}`
export const frTex = (k: number | null) => (k === null ? T`F_\mathrm{R}` : T`F_{\mathrm{R},${k}}`)
export const FN_TEX = T`F_\mathrm{N}`
export const FH_TEX = T`F_\mathrm{H}`

// längster und kürzester Pfeil; in der Kette kürzer, sonst wird sie zu breit
const LONG = 60
const LONG_CHAIN = 40
const SHORT = 22
// Weg im Bild beim Abspielen
export const TRAVEL = 44
const ROPE_ARROW_GAP = 24
// Weg im Bild bei der Kette (kürzer, sonst wird sie am Handy zu klein)
const TRAVEL_CHAIN = 30

// size: Länge im Bild; side: Name fest neben der Mitte des Pfeils (links, rechts, darüber) statt an der Spitze; at: Name fest an
// dieser Stelle, hidden: Name nicht zeigen (das andere Ende desselben Seils trägt ihn)
type Force = {
  readonly id: string
  readonly tex: string
  readonly size: number
  readonly tone: ArrowTone
  readonly from: Pt
  readonly angle: number
  readonly group: number
  readonly side?: 'left' | 'right' | 'above'
  readonly at?: Pt
  readonly hidden?: boolean
}

// Name neben der Mitte eines Pfeils (Seilkräfte: an der Spitze stünde er an der Rolle bzw. am Namen der Gegenkraft)
function sideLabel(f: Force): Pt {
  if (f.at) return f.at
  const mid = add(f.from, dir(f.angle), f.size / 2)
  const half = labelHalf(f.tex)
  if (f.side === 'above') return { x: mid.x, y: mid.y + half.y + 5 }
  return { x: mid.x + (f.side === 'right' ? 1 : -1) * (half.x + 6), y: mid.y }
}

// Länge im Verhältnis der Beträge (alle Pfeile eines Bilds mit demselben Maßstab)
export const lengthOf = (size: number, max: number, long = LONG) => Math.max(SHORT, (size / max) * long)

// Körper als Rechteck: größere Masse, größerer Körper (Fläche wächst mit der Masse, gedämpft)
function boxSize(kg: number, heaviest: number, kind: 'tisch' | 'zwei' | 'kette'): { w: number; h: number } {
  const r = Math.sqrt(kg / heaviest)
  if (kind === 'zwei') return { w: Math.round(24 + 14 * r), h: Math.round(22 + 16 * r) }
  if (kind === 'kette') return { w: Math.round(28 + 12 * r), h: Math.round(24 + 12 * r) }
  return { w: Math.round(30 + 28 * r), h: Math.round(22 + 18 * r) }
}

// Ein Teil der Szene mit seiner Gruppe (für das Abspielen)
type Part = { readonly prop: SceneProp; readonly group: number | readonly number[] }

function finish(parts: readonly Part[], forces: readonly Force[], motions: readonly Part[], extra: readonly Body[], body: string, play: Omit<ForcePlay, 'groups' | 'arrowGroups'> | null): ForceFigure {
  const props = parts.map((p) => p.prop)
  const raw = (fs: readonly Force[]) => fs.map(({ id, tex, from, angle, size, tone }) => ({ id, tex, from, angle, length: size, tone }))
  const isFixed = (f: Force) => f.side !== undefined || f.at !== undefined
  const fixed: ForceArrow[] = forces.filter(isFixed).map((f) => ({ ...raw([f])[0], label: sideLabel(f), ...(f.hidden ? { hidden: true } : {}) }))
  const free = placeLabels(raw(forces.filter((f) => !isFixed(f))), [...bodiesOf(props), ...extra], fixed)
  const arrows: ForceArrow[] = forces.map((f) => [...fixed, ...free].find((a) => a.id === f.id)!)
  // Pfeile für a neben die Körper, wo sie nichts verdecken; danach gehören sie zum Körper
  const placed = placeMotion([...props, ...motions.map((m) => m.prop)], arrows)
  const all: Part[] = [...parts, ...motions.map((m, i) => ({ prop: placed[props.length + i], group: m.group }))]
  const allProps = all.map((p) => p.prop)
  const playData: ForcePlay | undefined = play
    ? { ...play, groups: all.map((p) => p.group), arrowGroups: Object.fromEntries(forces.map((f) => [f.id, f.group])) }
    : undefined
  const start: ForceFigure = { props: allProps, arrows, view: viewOf(allProps, arrows), body, ...(playData ? { play: playData } : {}) }
  if (!playData) return start
  const end = playFrame(start, 1)
  const v0 = start.view
  const v1 = viewOf(end.props, end.arrows)
  const x = Math.min(v0.x, v1.x)
  const y = Math.min(v0.y, v1.y)
  return { ...start, view: { x, y, w: Math.max(v0.x + v0.w, v1.x + v1.w) - x, h: Math.max(v0.y + v0.h, v1.y + v1.h) - y } }
}

// Längen aller Kräfte eines Bilds aus ihren Beträgen
function sized<F extends { size: number }>(forces: readonly F[], long = LONG): F[] {
  const max = Math.max(...forces.map((f) => f.size), 1e-9)
  return forces.map((f) => ({ ...f, size: lengthOf(f.size, max, long) }))
}

export type PlaySpec = {
  // Beschleunigung in m/s², Dauer in s; null: keine Bewegung (Körper haftet), dann ohne Abspielen
  readonly a: number
  readonly duration: number
  readonly words: string
  readonly caption: string
}

// ---------------------------------------------------------------- Tisch

export type TableSpec = {
  readonly m1: number
  readonly m2: number
  // Seilkraft, Reibungskraft (0 = glatt; beim Haften die Haftreibungskraft) in N
  readonly FS: number
  readonly FR: number
  // Haftreibung statt Gleitreibung (der Körper bleibt liegen)
  readonly sticking?: boolean
  // m_2 ist gesucht: Körper 2 in neutraler Größe, ohne Gewichtskraft
  readonly unknownM2?: boolean
  // 'given': nur die Gewichtskräfte (in den Schritten), 'done': alle Kräfte, Pfeile für a, Abspielen
  readonly stage: 'given' | 'done'
  readonly body: string
  readonly play?: PlaySpec
}

export function tableFigure(o: TableSpec): ForceFigure {
  const g = 9.81
  const heavy = Math.max(o.m1, o.m2)
  const b1 = boxSize(o.m1, heavy, 'tisch')
  const b2 = o.unknownM2 ? { w: 34, h: 30 } : boxSize(o.m2, heavy, 'tisch')
  const done = o.stage === 'done'
  const G1 = o.m1 * g
  const G2 = o.m2 * g
  // Beträge zuerst, Längen im gemeinsamen Maßstab (ist m_2 gesucht, nur die bekannten)
  const sizes = sized(
    o.unknownM2
      ? [{ id: 'g1', size: G1 }]
      : [
          { id: 'g1', size: G1 },
          { id: 'g2', size: G2 },
          { id: 'n1', size: G1 },
          { id: 's1', size: o.FS },
          { id: 's2', size: o.FS },
          { id: 'r1', size: Math.max(o.FR, 1e-9) },
        ],
  )
  const L = (id: string) => sizes.find((s) => s.id === id)?.size ?? LONG
  const r = 12
  const yr = b1.h / 2
  const P = { x: 14, y: yr - r }
  const moving = done && o.play !== undefined
  const travel = moving ? TRAVEL : 0
  // Abstand zur Rolle: Weg im Bild, Platz für den längsten Pfeil der Seilkraft und seinen Namen (fest, sonst verriete der Abstand
  // in den Schritten die Seilkraft)
  const xR1 = P.x - r - travel - LONG - 34
  const C1 = { x: xR1 - b1.w / 2, y: b1.h / 2 }
  const x2 = P.x + r
  const top2 = P.y - r - LONG - 16
  const C2 = { x: x2, y: top2 - b2.h / 2 }
  const parts: Part[] = [
    { prop: { kind: 'floor', y: 0, x0: Math.round(C1.x - b1.w / 2 - 44), x1: 0 }, group: 0 },
    { prop: { kind: 'pulley', center: P, r, mount: { x: 0, y: 0 } }, group: 0 },
    { prop: { kind: 'rope', points: [{ x: xR1, y: yr }, { x: P.x, y: yr }] }, group: [1, 0] },
    { prop: { kind: 'rope', points: [{ x: x2, y: P.y }, { x: x2, y: top2 }] }, group: [0, 2] },
    { prop: { kind: 'box', center: C1, w: b1.w, h: b1.h, angle: 0, main: true }, group: 1 },
    { prop: { kind: 'box', center: C2, w: b2.w, h: b2.h, angle: 0, main: true }, group: 2 },
    { prop: { kind: 'text', at: { x: C1.x, y: b1.h - 10 }, tex: 'm_1' }, group: 1 },
    { prop: { kind: 'text', at: { x: C2.x, y: top2 - 10 }, tex: 'm_2' }, group: 2 },
  ]
  const forces: Force[] = [
    { id: 'g1', tex: fgTex(1), size: L('g1'), tone: 'a', from: C1, angle: 270, group: 1 },
    ...(o.unknownM2 ? [] : [{ id: 'g2', tex: fgTex(2), size: L('g2'), tone: 'a' as const, from: C2, angle: 270, group: 2 }]),
  ]
  if (done) {
    forces.push(
      { id: 'n1', tex: FN_TEX, size: L('n1'), tone: 'c', from: { x: C1.x + 0.28 * b1.w, y: 0 }, angle: 90, group: 1 },
      { id: 's1', tex: FS_TEX, size: L('s1'), tone: 'b', from: { x: xR1, y: yr }, angle: 0, group: 1, side: 'above' },
      { id: 's2', tex: FS_TEX, size: L('s2'), tone: 'b', from: { x: x2, y: top2 }, angle: 90, group: 2, side: 'right' },
    )
    if (o.FR > 0) forces.push({ id: 'r1', tex: o.sticking ? FH_TEX : frTex(null), size: L('r1'), tone: 'r', from: { x: C1.x - 0.3 * b1.w, y: 0 }, angle: 180, group: 1 })
  }
  const motions: Part[] = moving
    ? [
        { prop: { kind: 'motion', from: { x: C1.x - 17, y: b1.h + 18 }, angle: 0, length: 34, tex: 'a', label: { x: C1.x + 25, y: b1.h + 18 } }, group: 1 },
        { prop: { kind: 'motion', from: { x: x2 + b2.w / 2 + 16, y: C2.y + 17 }, angle: 270, length: 34, tex: 'a', label: { x: x2 + b2.w / 2 + 16, y: C2.y - 26 } }, group: 2 },
      ]
    : []
  // Rolle und Tischplatte als Hindernisse für die Namen
  const extra: Body[] = [
    { center: P, w: 2 * r + 4, h: 2 * r + 4, angle: 0 },
    { center: { x: C1.x - 40, y: -8 }, w: 2 * (b1.w + 200), h: 16, angle: 0 },
  ]
  return finish(parts, forces, motions, extra, o.body, moving ? { dirs: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: -1 }], travel, a: o.play!.a, duration: o.play!.duration, words: o.play!.words, caption: o.play!.caption } : null)
}

// ---------------------------------------------------------------- Zwei Körper über einer Rolle

export type TwoSpec = {
  // m2 ist der schwerere (rechts, sinkt)
  readonly m1: number
  readonly m2: number
  readonly FS: number
  readonly stage: 'given' | 'done'
  readonly body: string
  readonly play?: PlaySpec
}

export function twoFigure(o: TwoSpec): ForceFigure {
  const g = 9.81
  const heavy = Math.max(o.m1, o.m2)
  const b1 = boxSize(o.m1, heavy, 'zwei')
  const b2 = boxSize(o.m2, heavy, 'zwei')
  const done = o.stage === 'done'
  const sizes = sized([
    { id: 'g1', size: o.m1 * g },
    { id: 'g2', size: o.m2 * g },
    { id: 's1', size: o.FS },
    { id: 's2', size: o.FS },
  ])
  const L = (id: string) => sizes.find((s) => s.id === id)!.size
  const r = 24
  const P = { x: 0, y: -30 }
  const moving = done && o.play !== undefined
  const travel = moving ? TRAVEL : 0
  const x1 = -r
  const x2 = r
  // Körper 1 steigt: am Ende noch Platz für den Pfeil der Seilkraft und seinen Namen unter der Rolle
  const top = P.y - r - LONG - 22 - travel
  const C1 = { x: x1, y: top - b1.h / 2 }
  const C2 = { x: x2, y: top - b2.h / 2 }
  const parts: Part[] = [
    { prop: { kind: 'ceiling', y: 0, x0: -56, x1: 56 }, group: 0 },
    { prop: { kind: 'pulley', center: P, r, mount: { x: 0, y: 0 } }, group: 0 },
    { prop: { kind: 'rope', points: [{ x: x1, y: P.y }, { x: x1, y: top }] }, group: [0, 1] },
    { prop: { kind: 'rope', points: [{ x: x2, y: P.y }, { x: x2, y: top }] }, group: [0, 2] },
    { prop: { kind: 'box', center: C1, w: b1.w, h: b1.h, angle: 0, main: true }, group: 1 },
    { prop: { kind: 'box', center: C2, w: b2.w, h: b2.h, angle: 0, main: true }, group: 2 },
    { prop: { kind: 'text', at: { x: x1, y: top - 10 }, tex: 'm_1' }, group: 1 },
    { prop: { kind: 'text', at: { x: x2, y: top - 10 }, tex: 'm_2' }, group: 2 },
  ]
  const forces: Force[] = [
    { id: 'g1', tex: fgTex(1), size: L('g1'), tone: 'a', from: C1, angle: 270, group: 1 },
    { id: 'g2', tex: fgTex(2), size: L('g2'), tone: 'a', from: C2, angle: 270, group: 2 },
  ]
  if (done)
    forces.push(
      { id: 's1', tex: FS_TEX, size: L('s1'), tone: 'b', from: { x: x1, y: top }, angle: 90, group: 1, side: 'left' },
      { id: 's2', tex: FS_TEX, size: L('s2'), tone: 'b', from: { x: x2, y: top }, angle: 90, group: 2, side: 'right' },
    )
  const motions: Part[] = moving
    ? [
        { prop: { kind: 'motion', from: { x: x1 - b1.w / 2 - 16, y: C1.y - 17 }, angle: 90, length: 34, tex: 'a', label: { x: x1 - b1.w / 2 - 16, y: C1.y + 26 } }, group: 1 },
        { prop: { kind: 'motion', from: { x: x2 + b2.w / 2 + 16, y: C2.y + 17 }, angle: 270, length: 34, tex: 'a', label: { x: x2 + b2.w / 2 + 16, y: C2.y - 26 } }, group: 2 },
      ]
    : []
  const extra: Body[] = [{ center: P, w: 2 * r + 4, h: 2 * r + 4, angle: 0 }]
  return finish(parts, forces, motions, extra, o.body, moving ? { dirs: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }], travel, a: o.play!.a, duration: o.play!.duration, words: o.play!.words, caption: o.play!.caption } : null)
}

// ---------------------------------------------------------------- Kette von Körpern

export type ChainSpec = {
  // Massen von vorn nach hinten (Körper 1 zieht die Kraft F)
  readonly masses: readonly number[]
  readonly F: number
  // Seilkräfte von vorn nach hinten (Seil k zwischen Körper k und k + 1), Reibungskräfte je Körper (leer = glatt)
  readonly ropes: readonly number[]
  readonly frictions: readonly number[]
  readonly stage: 'given' | 'done'
  readonly body: string
  readonly play?: PlaySpec
}

export function chainFigure(o: ChainSpec): ForceFigure {
  const n = o.masses.length
  const heavy = Math.max(...o.masses)
  const boxes = o.masses.map((m) => boxSize(m, heavy, 'kette'))
  const done = o.stage === 'done'
  const friction = done && o.frictions.some((f) => f > 0)
  const sizes = sized(
    [{ id: 'f', size: o.F }, ...o.ropes.map((s, k) => ({ id: `s${k + 1}`, size: s })), ...(friction ? o.frictions.map((f, i) => ({ id: `r${i + 1}`, size: f })) : [])],
    LONG_CHAIN,
  )
  const L = (id: string) => sizes.find((s) => s.id === id)!.size
  const yr = Math.min(...boxes.map((b) => b.h)) / 2
  const moving = done && o.play !== undefined
  const travel = moving ? TRAVEL_CHAIN : 0
  // von vorn (rechts, x = 0) nach hinten; zwischen zwei Körpern Platz für beide Pfeile der Seilkraft
  const rights: number[] = []
  let x = 0
  for (let i = 0; i < n; i++) {
    rights.push(x)
    x -= boxes[i].w
    // in den Schritten feste Lücken (sonst verrieten sie die Seilkräfte), beim Ergebnis Platz für beide Pfeile des Seils
    if (i < n - 1) x -= done ? 2 * L(`s${i + 1}`) + ROPE_ARROW_GAP : 2 * SHORT + ROPE_ARROW_GAP
  }
  const centers = boxes.map((b, i) => ({ x: rights[i] - b.w / 2, y: b.h / 2 }))
  const parts: Part[] = [
    { prop: { kind: 'floor', y: 0, x0: Math.round(x - 14), x1: Math.round(L('f') + 16 + travel) }, group: 0 },
    { prop: { kind: 'rope', points: [{ x: 0, y: yr }, { x: L('f') + 8, y: yr }] }, group: 1 },
    ...boxes.slice(0, -1).map((b, i): Part => ({ prop: { kind: 'rope', points: [{ x: rights[i] - b.w, y: yr }, { x: rights[i + 1], y: yr }] }, group: 1 })),
    ...boxes.map((b, i): Part => ({ prop: { kind: 'box', center: centers[i], w: b.w, h: b.h, angle: 0, main: true }, group: 1 })),
    ...boxes.map((b, i): Part => ({ prop: { kind: 'text', at: { x: centers[i].x, y: b.h - 10 }, tex: `m_${i + 1}` }, group: 1 })),
  ]
  const forces: Force[] = [{ id: 'f', tex: 'F', size: L('f'), tone: 'a', from: { x: 0, y: yr }, angle: 0, group: 1 }]
  if (done) {
    for (let k = 1; k < n; k++) {
      // ein Name für beide Enden des Seils, mittig über der Lücke
      const gapMid = { x: (rights[k - 1] - boxes[k - 1].w + rights[k]) / 2, y: yr + labelHalf(fsTex(k)).y + 6 }
      forces.push(
        { id: `s${k}h`, tex: fsTex(k), size: L(`s${k}`), tone: 'b', from: { x: rights[k - 1] - boxes[k - 1].w, y: yr }, angle: 180, group: 1, at: gapMid },
        { id: `s${k}v`, tex: fsTex(k), size: L(`s${k}`), tone: 'b', from: { x: rights[k], y: yr }, angle: 0, group: 1, at: gapMid, hidden: true },
      )
    }
    if (friction) for (let i = 0; i < n; i++) forces.push({ id: `r${i + 1}`, tex: frTex(i + 1), size: L(`r${i + 1}`), tone: 'r', from: { x: centers[i].x - 0.3 * boxes[i].w, y: 0 }, angle: 180, group: 1 })
  }
  const motions: Part[] = moving ? [{ prop: { kind: 'motion', from: { x: centers[0].x - 17, y: boxes[0].h + 20 }, angle: 0, length: 34, tex: 'a', label: { x: centers[0].x + 25, y: boxes[0].h + 20 } }, group: 1 }] : []
  const extra: Body[] = [{ center: { x: x / 2, y: -8 }, w: Math.abs(x) + 400, h: 16, angle: 0 }]
  return finish(parts, forces, motions, extra, o.body, moving ? { dirs: [{ x: 0, y: 0 }, { x: 1, y: 0 }], travel, a: o.play!.a, duration: o.play!.duration, words: o.play!.words, caption: o.play!.caption } : null)
}
