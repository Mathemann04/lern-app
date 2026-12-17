import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { type FArrow, type Joint, type Variant, correctArrows, figLoad, figReaction, figSupport, jointKey, twoSided, wrongVariants } from './freeBody.ts'
import { CARD_GELENK, GAP_PX, PARTS_BLOCK, type PartsBlock } from './freeBodyParts.ts'
import { type ThreeTask, buildThreeTask, fillWrongs, listText } from './freeBodyThree.ts'
import { CARD_FREI, type Cand, FREI_BLOCK_IDS, P, add, arrowsPhrase, capital, choice, describe, isFreiBlock, jointOf, mirrorDir, mirrorTheta, nameLoads, pickWrongs } from './freeBodyTasks.ts'
import { type PLoad, type Pt, angledDir, axisDir, unit } from './planar.ts'
import { FIGURE_WIDTH, type PlanarFigure, type PlanarReaction, type PlanarSupport, figureScale, scalePoints } from './planarFigure.ts'

// Tätigkeit „Freischneiden“, Stufe 5 (M11 Schritt 2c-2b, docs/PLAN-M11.md): zwei Teile, die sich berühren oder durch ein Seil
// verbunden sind.
// Walzen aufeinander: zwei glatte Walzen, die untere liegt auf dem Boden und an einer Wand bzw. in einer Rinne mit schräger
// Fläche, die obere liegt auf ihr und an einer Wand, an einer schrägen Fläche oder hängt an einem Seil. An einer glatten
// Kreisfläche steht die Kraft senkrecht zur Berührfläche und geht darum durch den Mittelpunkt; zwischen den Walzen liegt sie auf
// der Verbindungslinie der Mittelpunkte und drückt beide auseinander (gegengleich).
// Stehleiter mit Seil: zwei Schenkel, oben im Gelenk G verbunden, unten auf glattem Boden, dazwischen ein Seil, das beide zueinander
// zieht. Alle Lasten senkrecht: Am Ganzen ist ΣF_x = 0 dann von selbst erfüllt (der glatte Boden hält waagrecht nichts).
// Drei Schritte: das Ganze (Berührung, Seil und Gelenk innen), dann Teil für Teil, der zweite Teil gegengleich zum ersten. Gültig
// nur, wenn jede Berührung drückt und jedes Seil zieht und die Lage nicht beinahe beweglich ist (solvePair rechnet nach).

export type PairPlan = 'walzen' | 'leiter'
type Seg = readonly [Pt, Pt]
export type Disc = { readonly c: Pt; readonly r: number }

// Verbindung zwischen Teil 0 und Teil 1: Gelenk; Seil von a (an Teil 0) nach b (an Teil 1); Berührung in at, theta = Richtung der
// Kraft auf Teil 1 (von Teil 0 weg, auf der Verbindungslinie der Mittelpunkte)
export type PairLink =
  | { readonly kind: 'gelenk'; readonly at: Pt; readonly name: string }
  | { readonly kind: 'seil'; readonly a: Pt; readonly b: Pt; readonly names: readonly [string, string] }
  | { readonly kind: 'kontakt'; readonly at: Pt; readonly name: string; readonly theta: number }

export type PairScene = {
  readonly plan: PairPlan
  // je Teil die Stäbe (Leiter) bzw. die Walze (Walzen); Teil 0: untere Walze bzw. linker Schenkel
  readonly segs: readonly (readonly Seg[])[]
  readonly discs: readonly (Disc | null)[]
  // Lager mit Namen, nach Namen sortiert; jointPart sagt den Teil
  readonly joints: readonly Joint[]
  readonly jointPart: readonly number[]
  readonly loads: readonly PLoad[]
  readonly loadPart: readonly number[]
  readonly links: readonly PairLink[]
  // Teil, an dem die Gelenkkräfte in positive Achsrichtung zeigen (nur mit Gelenk)
  readonly positive: number
  readonly blocks: readonly PartsBlock[]
  // Verschiebung des Teils 1 im Bild der getrennten Teile (m) und Breite des Maßstabs (px)
  readonly gap: number
  readonly width: number
  readonly form: string
}

// Anteil der Aufgaben der Stufe 5 mit Walzen oder Stehleiter (eigener Zufall je Nummer, die übrigen bleiben Ketten aus drei Teilen)
export const PAIR_SHARE = 0.35

const T = String.raw
const deg = (x: number, y: number) => ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360
const dist = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y)
const norm = (t: number) => ((Math.round(t * 1e6) / 1e6) % 360 + 360) % 360
const weight = (name: string, at: Pt, magnitude: number): PLoad => ({ kind: 'force', name, at, magnitude, dir: axisDir(270) })

// Abstand des Punkts p von der Strecke a–b
function segDist(p: Pt, a: Pt, b: Pt): number {
  const L2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
  const k = L2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L2)) : 0
  return dist(p, P(a.x + k * (b.x - a.x), a.y + k * (b.y - a.y)))
}

// ---------------------------------------------------------------- Gestalten

type Placed = { readonly load: PLoad; readonly part: number; readonly code: string }
// Gestalt mit Lasten (auch für echte Dinge, thingParts.ts, Schritt 2d-2a)
export type PairGeo = Geo
type Geo = {
  readonly plan: PairPlan
  readonly segs: readonly (readonly Seg[])[]
  readonly discs: readonly (Disc | null)[]
  readonly joints: readonly { readonly joint: Joint; readonly part: number }[]
  readonly links: readonly PairLink[]
  readonly placed: readonly Placed[]
  readonly tag: string
}

const RADII = [0.6, 0.8, 1] as const

// Zwei Walzen: die untere (Radius ra) auf dem Boden (A) und links an einer Wand bzw. einer schrägen Fläche (B), die obere
// (Radius rb) rechts darüber, Mittelpunkte unter dem Winkel phi; die obere rechts an einer Wand bzw. schrägen Fläche oder an einem
// Seil nach links oben (D). Null, wenn sich Flächen und Walzen ins Gehege kämen
// opts (echte Dinge, Schritt 2d-2a): feste Art der Flächen; ohne opts zieht der Zufall wie bisher
export function geoWalzen(rng: Rng, opts: { readonly low?: 'wand' | 'schraeg'; readonly high?: 'wand' | 'schraeg' | 'seil' } = {}): Geo | null {
  const ra = rng.pick(RADII)
  const rb = rng.chance(0.5) ? ra : rng.pick(RADII.filter((r) => r !== ra))
  const low = opts.low ?? rng.pick(['wand', 'wand', 'schraeg'] as const)
  const high = opts.high ?? rng.pick(['wand', 'schraeg', 'seil'] as const)
  // an einer schrägen Fläche rechts nur flach aufeinander: sonst schnitte die Fläche die untere Walze
  const phi = rng.pick(high === 'schraeg' ? [30, 35, 40] : [30, 40, 45, 50, 60])
  const L = P(0, ra)
  const U = add(L, phi, ra + rb)
  const C = add(L, phi, ra)
  // die obere Walze berührt den Boden nicht
  if (U.y - rb < 0.25) return null
  // seitlich an der unteren Walze
  let side: Joint
  let floorLeft: number
  let lowTag: string
  if (low === 'wand') {
    side = jointOf('kontakt', P(-ra, ra), axisDir(0), 0, false, { surface: 'wall', face: [P(-ra, 0), P(-ra, 2 * ra + 0.2)] })
    floorLeft = -ra
    lowTag = 'w'
  } else {
    const beta = rng.pick([45, 60])
    const dir = angledDir('v', beta, 1, 1)
    const B = add(L, dir.theta + 180, ra)
    // die Fläche steigt nach links an: am Boden ihr Fuß, oben ein Stück über B hinaus
    const down = unit(-beta)
    const foot = P(B.x + (down.x * B.y) / -down.y, 0)
    const top = add(B, 180 - beta, 0.7)
    side = jointOf('kontakt', B, dir, dir.theta, false, { surface: 'slope', tilt: beta, face: [top, foot] })
    floorLeft = foot.x
    lowTag = `s${beta}`
  }
  // an der oberen Walze
  let upper: Joint
  let floorRight: number
  let highTag: string
  if (high === 'wand') {
    const xR = U.x + rb
    if (xR - (L.x + ra) < 0.25) return null
    upper = jointOf('kontakt', P(xR, U.y), axisDir(180), 180, false, { surface: 'wall', face: [P(xR, 0), P(xR, U.y + rb + 0.2)] })
    floorRight = xR
    highTag = 'w'
  } else if (high === 'schraeg') {
    // Abstand der unteren Walze von der Fläche: (ra + rb) sin(alpha − phi) + rb, mindestens ra + 0,15
    const fits = [45, 60].filter((a) => (ra + rb) * Math.sin(((a - phi) * Math.PI) / 180) + rb >= ra + 0.15)
    if (fits.length === 0) return null
    const alpha = rng.pick(fits)
    const dir = angledDir('v', alpha, -1, 1)
    const D = add(U, dir.theta + 180, rb)
    // die Fläche steigt nach rechts an
    const down = unit(180 + alpha)
    const foot = P(D.x + (down.x * D.y) / -down.y, 0)
    const top = add(D, alpha, 0.7)
    // die untere Walze bleibt frei von der Fläche, ihr Fuß liegt rechts von der unteren Walze
    if (segDist(L, foot, top) < ra + 0.15 || foot.x < L.x + 0.3) return null
    upper = jointOf('kontakt', D, dir, dir.theta, false, { surface: 'slope', tilt: alpha, face: [foot, top] })
    floorRight = foot.x
    highTag = `s${alpha}`
  } else {
    const psi = rng.pick([30, 45])
    const dir = angledDir('v', psi, -1, 1)
    const anchor = add(U, dir.theta, 1.5)
    // das Seil läuft an der unteren Walze vorbei
    if (segDist(L, U, anchor) < ra + 0.15) return null
    upper = jointOf('seil', U, dir, dir.theta, false, { anchor })
    floorRight = Math.max(L.x + ra + 0.5, U.x)
    highTag = `seil${psi}`
  }
  const floor = jointOf('kontakt', P(L.x, 0), axisDir(90), 90, false, { surface: 'flat', face: [P(floorLeft, 0), P(floorRight, 0)] })
  const ga = rng.pick([2, 3, 4])
  const gb = rng.pick([2, 3, 4])
  return {
    plan: 'walzen',
    segs: [[], []],
    discs: [
      { c: L, r: ra },
      { c: U, r: rb },
    ],
    joints: [
      { joint: { ...floor, name: 'A' }, part: 0 },
      { joint: { ...side, name: 'B' }, part: 0 },
      { joint: { ...upper, name: 'D' }, part: 1 },
    ],
    links: [{ kind: 'kontakt', at: C, name: 'C', theta: phi }],
    placed: [
      { load: weight('G_1', L, ga), part: 0, code: 'G1' },
      { load: weight('G_2', U, gb), part: 1, code: 'G2' },
    ],
    tag: `${ra}-${rb}p${phi}${lowTag}${highTag}`,
  }
}

// Stehleiter: Füße auf glattem Boden (A links, B rechts), oben das Gelenk G, das Seil in der Höhe c zwischen den Schenkeln
// (C links, D rechts); eine oder zwei senkrechte Lasten auf den Schenkeln, weg von Füßen, Seil und Gelenk
export function geoLeiter(rng: Rng): Geo | null {
  const w = rng.pick([2, 2.5, 3])
  const h = rng.pick([3, 3.5, 4])
  const g = w / 2 + rng.pick([0, 0, 0.25, -0.25])
  const c = rng.pick([1, 1.25, 1.5])
  const top = P(g, h)
  const onLeg = (k: number, y: number) => (k === 0 ? P((g * y) / h, y) : P(w + ((g - w) * y) / h, y))
  const C = onLeg(0, c)
  const D = onLeg(1, c)
  const heights: number[] = []
  for (let y = 0.5; y <= h - 1 + 1e-9; y += 0.5) if (Math.abs(y - c) >= 0.5 - 1e-9) heights.push(y)
  const first = { part: rng.pick([0, 1]), y: rng.pick(heights) }
  const spots = [first]
  if (rng.chance(0.4)) {
    const part = rng.chance(0.7) ? 1 - first.part : first.part
    const ys = heights.filter((y) => part !== first.part || Math.abs(y - first.y) >= 1 - 1e-9)
    if (ys.length > 0) spots.push({ part, y: rng.pick(ys) })
  }
  const placed: Placed[] = spots.map((s) => ({ load: { kind: 'force', name: 'F', at: onLeg(s.part, s.y), magnitude: rng.pick([1, 2, 3]), dir: axisDir(270) }, part: s.part, code: `${s.part}F@${s.y}` }))
  const footA = jointOf('kontakt', P(0, 0), axisDir(90), deg(g, h), false, { surface: 'flat' })
  const footB = jointOf('kontakt', P(w, 0), axisDir(90), deg(g - w, h), false, { surface: 'flat' })
  return {
    plan: 'leiter',
    segs: [[[P(0, 0), top]], [[top, P(w, 0)]]],
    discs: [null, null],
    joints: [
      { joint: footA, part: 0 },
      { joint: footB, part: 1 },
    ],
    links: [
      { kind: 'gelenk', at: top, name: 'G' },
      { kind: 'seil', a: C, b: D, names: ['C', 'D'] },
    ],
    placed,
    tag: `${w}h${h}g${g}c${c}`,
  }
}

// ---------------------------------------------------------------- Gleichgewicht beider Teile

// Unbekannte mit ihrer Spalte in den sechs Gleichungen (je Teil ΣF_x, ΣF_y, ΣM um den Ursprung). Gelenkkräfte für die Rechnung
// positiv an Teil 0; die Seilkraft zieht beide Teile zueinander, die Berührkraft drückt beide auseinander (positiv: so wie im Bild)
export type PairUnknown = { readonly name: string; readonly col: readonly number[]; readonly oneSided: boolean }

function colAt(part: number, d: Pt, p: Pt): number[] {
  const c = new Array<number>(6).fill(0)
  c[3 * part] = d.x
  c[3 * part + 1] = d.y
  c[3 * part + 2] = p.x * d.y - p.y * d.x
  return c
}
const plus = (a: readonly number[], b: readonly number[]) => a.map((v, i) => v + b[i])
const neg = (p: Pt): Pt => ({ x: -p.x, y: -p.y })

export function pairUnknowns(joints: readonly { readonly joint: Joint; readonly part: number }[], links: readonly PairLink[]): PairUnknown[] {
  const out: PairUnknown[] = []
  for (const { joint, part } of joints)
    for (const a of correctArrows(joint)) {
      if (a.kind !== 'force') continue
      out.push({ name: a.label, col: colAt(part, unit(a.theta), joint.at), oneSided: !twoSided(joint.kind) })
    }
  for (const l of links) {
    if (l.kind === 'gelenk') {
      out.push({ name: `F_{${l.name}x}`, col: plus(colAt(0, P(1, 0), l.at), colAt(1, P(-1, 0), l.at)), oneSided: false })
      out.push({ name: `F_{${l.name}y}`, col: plus(colAt(0, P(0, 1), l.at), colAt(1, P(0, -1), l.at)), oneSided: false })
    } else if (l.kind === 'seil') {
      const d = unit(deg(l.b.x - l.a.x, l.b.y - l.a.y))
      out.push({ name: 'S', col: plus(colAt(0, d, l.a), colAt(1, neg(d), l.b)), oneSided: true })
    } else {
      const d = unit(l.theta)
      out.push({ name: `F_${l.name}`, col: plus(colAt(1, d, l.at), colAt(0, neg(d), l.at)), oneSided: true })
    }
  }
  return out
}

export type PairSolution = { readonly unknowns: readonly PairUnknown[]; readonly values: readonly number[]; readonly cond: number }

// Sechs Gleichungen für vier (Walzen: Kräfte durch die Mittelpunkte, die Momente sind von selbst erfüllt) bzw. fünf Unbekannte
// (Leiter: ΣF_x am Ganzen ist von selbst erfüllt): Gauß-Verfahren mit Zeilentausch; jede Unbekannte braucht eine Stufe, die
// übrigen Zeilen müssen aufgehen (sonst widersprüchlich: null). cond: Produkt der Stufen, nachdem die Momentenzeilen durch eine
// typische Länge geteilt und alle Spalten auf die Länge 1 gebracht sind (klein: beinahe beweglich)
export function solvePair(joints: readonly { readonly joint: Joint; readonly part: number }[], links: readonly PairLink[], loads: readonly { readonly load: PLoad; readonly part: number }[]): PairSolution | null {
  const unknowns = pairUnknowns(joints, links)
  const n = unknowns.length
  const pts = [...joints.map((j) => j.joint.at), ...links.flatMap((l) => (l.kind === 'seil' ? [l.a, l.b] : [l.at]))]
  const size = Math.max(1, ...pts.map((p) => Math.hypot(p.x, p.y)))
  const rhs = new Array<number>(6).fill(0)
  for (const { load, part } of loads) {
    if (load.kind !== 'force') throw new Error('nur Einzelkräfte')
    const u = unit(load.dir.theta)
    const fx = load.magnitude * u.x
    const fy = load.magnitude * u.y
    rhs[3 * part] -= fx
    rhs[3 * part + 1] -= fy
    rhs[3 * part + 2] -= load.at.x * fy - load.at.y * fx
  }
  const A = Array.from({ length: 6 }, (_, r) => [...unknowns.map((u) => u.col[r]), rhs[r]].map((v) => (r % 3 === 2 ? v / size : v)))
  const norms = unknowns.map((_, c) => Math.hypot(...A.map((row) => row[c])))
  const M = A.map((row) => row.map((v, c) => (c < n ? v / norms[c] : v)))
  let cond = 1
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < 6; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (Math.abs(M[p][c]) < 1e-9) return null
    ;[M[c], M[p]] = [M[p], M[c]]
    cond *= Math.abs(M[c][c])
    for (let r = 0; r < 6; r++) {
      if (r === c) continue
      const k = M[r][c] / M[c][c]
      for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]
    }
  }
  // die übrigen Zeilen: bis auf die Rundung der Koordinaten (sechs Stellen, P) null; ein echter Widerspruch wäre so groß wie die
  // Lasten (mindestens 1)
  for (let r = n; r < 6; r++) if (Math.abs(M[r][n]) > 1e-4) return null
  return { unknowns, values: unknowns.map((_, i) => M[i][n] / M[i][i] / norms[i]), cond }
}

// Mindestwert von cond: Gemessen an 4000 erzeugten Szenen (27.11.2026) liegen Walzen ab 0,19 und Stehleitern ab 0,053 (fünf
// Unbekannte, darum kleiner); beinahe bewegliche Lagen kamen nicht vor, die Grenze fängt nur Ausreißer
export const PAIR_COND_MIN = 0.02

function validPair(geo: Geo): boolean {
  const sol = solvePair(geo.joints, geo.links, geo.placed)
  if (!sol || sol.cond < PAIR_COND_MIN) return false
  return sol.unknowns.every((u, i) => !u.oneSided || sol.values[i] > 0.2)
}

// ---------------------------------------------------------------- Spiegeln und Szene

export function mirrorPair(geo: Geo): Geo {
  const m = (p: Pt) => P(-p.x, p.y)
  const mj = (j: Joint): Joint => ({
    ...j,
    at: m(j.at),
    dir: mirrorDir(j.dir),
    into: mirrorTheta(j.into),
    ...(j.anchor ? { anchor: m(j.anchor) } : {}),
    ...(j.face ? { face: [m(j.face[0]), m(j.face[1])] as const } : {}),
  })
  const ml = (l: PLoad): PLoad => (l.kind === 'force' ? { ...l, at: m(l.at), dir: mirrorDir(l.dir) } : l)
  // Leiter: Teil 0 bleibt der linke Schenkel (die Teile tauschen); Walzen: Teil 0 bleibt die untere Walze
  const swap = geo.plan === 'leiter'
  const part = (k: number) => (swap ? 1 - k : k)
  const order = <X>(xs: readonly X[]) => (swap ? [...xs].reverse() : [...xs])
  return {
    ...geo,
    segs: order(geo.segs.map((segs) => segs.map(([a, b]) => [m(a), m(b)] as const))),
    discs: order(geo.discs.map((d) => (d ? { c: m(d.c), r: d.r } : null))),
    joints: geo.joints.map((j) => ({ joint: mj(j.joint), part: part(j.part) })),
    links: geo.links.map((l): PairLink => {
      if (l.kind === 'gelenk') return { ...l, at: m(l.at) }
      if (l.kind === 'seil') return swap ? { ...l, a: m(l.b), b: m(l.a) } : { ...l, a: m(l.a), b: m(l.b) }
      return { ...l, at: m(l.at), theta: mirrorTheta(l.theta) }
    }),
    placed: geo.placed.map((p) => ({ ...p, load: ml(p.load), part: part(p.part) })),
  }
}

// Leiter: Namen nach dem Spiegeln von links nach rechts (Füße A, B; Seil C, D)
export function nameLeiter(geo: Geo): Geo {
  const feet = [...geo.joints].sort((p, q) => p.joint.at.x - q.joint.at.x)
  return { ...geo, joints: geo.joints.map((j) => ({ ...j, joint: { ...j.joint, name: 'AB'[feet.indexOf(j)] } })) }
}

// Teil 1 im Bild der getrennten Teile um gap nach rechts: so weit, dass die Lücke im Bild mindestens min Bildpunkte breit ist (der
// Maßstab bleibt wie beim Ganzen, das Bild wird um die Lücke breiter)
function gapFor(scene: Omit<PairScene, 'gap' | 'width' | 'form'>, min: number): { gap: number; width: number } {
  const whole = scalePoints(pairSceneFigureOf(scene))
  const xs = whole.map((p) => p.x)
  const ys = whole.map((p) => p.y)
  const s = figureScale(Math.max(1, Math.max(...xs) - Math.min(...xs)), Math.max(...ys) - Math.min(...ys))
  let gap = Math.ceil(min / s / 0.25 - 1e-9) * 0.25
  for (let i = 0; i < 20; i++) {
    const width = FIGURE_WIDTH + s * gap
    const fig = separatedOf({ ...scene, gap, width }, true)
    const pts = scalePoints(fig)
    const s2 = figureScale(Math.max(1, Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x))), Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y)), width)
    if (gap * s2 >= min - 1e-9) return { gap, width }
    gap += 0.25
  }
  return { gap, width: FIGURE_WIDTH + s * gap }
}

// Lücke im Bild der getrennten Teile: Gelenkkräfte brauchen wie in Stufe 4 GAP_PX, die schrägen Berührkräfte zweier Walzen mehr
const GAP_WALZEN = GAP_PX + 30

export function makePairScene(rng: Rng): PairScene | null {
  const plan: PairPlan = rng.chance(0.5) ? 'walzen' : 'leiter'
  for (let tries = 0; tries < 25; tries++) {
    const geo0 = plan === 'walzen' ? geoWalzen(rng) : geoLeiter(rng)
    if (!geo0) continue
    const flip = rng.chance(0.5)
    const geo1 = flip ? mirrorPair(geo0) : geo0
    const geo = plan === 'leiter' ? nameLeiter(geo1) : geo1
    // Lage der Lasten vor dem Spiegeln (dazu „s“ bzw. „n“)
    const scene = pairSceneOf(rng, geo, (blocks, positive) => `tm-frei|5|${blocks.join('+')}|${plan}|${geo0.tag}|${flip ? 's' : 'n'}|${geo0.placed.map((p) => p.code).sort().join(',')}|${positive}`)
    if (scene) return scene
  }
  return null
}

// Szene aus einer Gestalt mit Namen (auch für echte Dinge, thingParts.ts, Schritt 2d-2a); null, wenn sie nicht gültig ist. Zufall
// erst danach: Teil mit Gelenkkräften in Achsrichtung
export function pairSceneOf(rng: Rng, geo: Geo, formOf: (blocks: readonly PartsBlock[], positive: number) => string): PairScene | null {
  if (!validPair(geo)) return null
  const plan = geo.plan
  const named = nameLoads(geo.placed.map((p) => p.load))
  const sorted = geo.joints.map((j, i) => ({ ...j, i })).sort((p, q) => p.joint.name.localeCompare(q.joint.name))
  const own = new Set<string>(geo.joints.map((j) => (j.joint.kind === 'seil' ? 'seilefedern' : 'kontakt')))
  if (geo.links.some((l) => l.kind === 'seil')) own.add('seilefedern')
  const blocks: PartsBlock[] = [...FREI_BLOCK_IDS.filter((b) => own.has(b)), PARTS_BLOCK]
  const positive = geo.links.some((l) => l.kind === 'gelenk') ? (rng.chance(0.5) ? 0 : 1) : 0
  const base = {
    plan,
    segs: geo.segs,
    discs: geo.discs,
    joints: sorted.map((j) => j.joint),
    jointPart: sorted.map((j) => j.part),
    loads: named,
    loadPart: geo.placed.map((p) => p.part),
    links: geo.links,
    positive,
    blocks,
  }
  const { gap, width } = gapFor(base, plan === 'walzen' ? GAP_WALZEN : GAP_PX)
  return { ...base, gap, width, form: formOf(blocks, positive) }
}

// ---------------------------------------------------------------- Bilder

const shift = (p: Pt, d: number): Pt => (d === 0 ? p : P(p.x + d, p.y))
function shiftJoint(j: Joint, d: number): Joint {
  if (d === 0) return j
  return { ...j, at: shift(j.at, d), ...(j.anchor ? { anchor: shift(j.anchor, d) } : {}), ...(j.face ? { face: [shift(j.face[0], d), shift(j.face[1], d)] as const } : {}) }
}
const shiftLoad = (l: PLoad, d: number): PLoad => (d !== 0 && l.kind === 'force' ? { ...l, at: shift(l.at, d) } : l)
const supportsOf = (js: readonly Joint[]) => js.map(figSupport).filter((s): s is PlanarSupport => s !== null)
const membersOf = (scene: PairBase, k: number, d = 0) => scene.segs[k].map(([a, b]) => ({ a: shift(a, d), b: shift(b, d) }))
const discOf = (scene: PairBase, k: number, d = 0) => {
  const disc = scene.discs[k]
  return disc ? [{ c: shift(disc.c, d), r: disc.r }] : []
}
type PairBase = Omit<PairScene, 'gap' | 'width' | 'form'>

// Ein Lager anders freigeschnitten (falsches Bild)
type JointChange = { readonly joint: Joint; readonly variant: Variant }
const arrowsOf = (j: Joint, change?: JointChange): readonly FArrow[] => (change && change.joint === j ? change.variant.arrows : correctArrows(j))

// Wie eine Verbindung an einem Teil freigeschnitten ist: richtig; gleich gerichtet wie am anderen Teil (Gelenk auch nur x bzw. y);
// mit Moment (Gelenk); fehlt; umgekehrt (Seil drückt, Berührung zieht); schief bzw. quer (Berührkraft zweier Walzen senkrecht bzw.
// waagrecht statt durch die Mittelpunkte)
export type LinkMode = 'richtig' | 'gleich' | 'gleich-x' | 'gleich-y' | 'moment' | 'fehlt' | 'umgekehrt' | 'schief' | 'quer'

// Punkt einer Verbindung an Teil k
const linkAt = (l: PairLink, k: number): Pt => (l.kind === 'seil' ? (k === 0 ? l.a : l.b) : l.at)
const linkName = (l: PairLink, k: number): string => (l.kind === 'seil' ? l.names[k] : l.name)

export function linkArrows(scene: PairBase, l: PairLink, k: number, mode: LinkMode, d = 0): FArrow[] {
  if (mode === 'fehlt') return []
  const at = shift(linkAt(l, k), d)
  if (l.kind === 'gelenk') {
    const s = scene.positive === k ? 1 : -1
    const sx = mode === 'gleich' || mode === 'gleich-x' ? -s : s
    const sy = mode === 'gleich' || mode === 'gleich-y' ? -s : s
    const out: FArrow[] = [
      { kind: 'force', at, theta: sx > 0 ? 0 : 180, style: 'pull', label: `F_{${l.name}x}`, given: null },
      { kind: 'force', at, theta: sy > 0 ? 90 : 270, style: 'pull', label: `F_{${l.name}y}`, given: null },
    ]
    if (mode === 'moment') out.push({ kind: 'moment', at, label: `M_${l.name}` })
    return out
  }
  if (l.kind === 'seil') {
    const from = k === 0 ? l.a : l.b
    const to = k === 0 ? l.b : l.a
    const t = deg(to.x - from.x, to.y - from.y)
    const wrong = mode === 'gleich' || mode === 'umgekehrt'
    return [{ kind: 'force', at, theta: norm(wrong ? t + 180 : t), style: wrong ? 'push' : 'pull', label: 'S', given: null }]
  }
  // Berührung: in den Teil k hinein
  const into = k === 1 ? l.theta : l.theta + 180
  const u = unit(into)
  const label = `F_${l.name}`
  if (mode === 'gleich' || mode === 'umgekehrt') return [{ kind: 'force', at, theta: norm(into + 180), style: 'pull', label, given: null }]
  if (mode === 'schief') return [{ kind: 'force', at, theta: u.y > 0 ? 90 : 270, style: 'push', label, given: null }]
  if (mode === 'quer') return [{ kind: 'force', at, theta: u.x > 0 ? 0 : 180, style: 'push', label, given: null }]
  return [{ kind: 'force', at, theta: norm(into), style: 'push', label, given: null }]
}

// Pfeile einer Verbindung im Bild: Gelenkkräfte mit dem Namen neben der Mitte (wie in Stufe 4), Momente im Uhrzeigersinn, wenn die
// Gelenkkräfte an diesem Teil gegen die Achsen zeigen
function linkReactions(scene: PairBase, l: PairLink, k: number, arrows: readonly FArrow[]): PlanarReaction[] {
  return arrows.map((a) => {
    if (l.kind !== 'gelenk') return figReaction(a)
    if (a.kind === 'moment') return { at: a.at, kind: 'm', theta: 0, label: a.label, angle: null, ...(scene.positive !== k ? { cw: true } : {}) }
    return { at: a.at, kind: 'pull', theta: a.theta, label: a.label, angle: null, ...(a.theta % 180 === 0 ? { beside: true } : {}) }
  })
}

// Teile, an denen eine Verbindung sitzt, und ihre Punkte im Bild
const linkPoints = (scene: PairBase, k: number | null, d = 0) =>
  scene.links.flatMap((l) => {
    if (l.kind === 'seil') return [0, 1].filter((x) => k === null || x === k).map((x) => ({ at: shift(linkAt(l, x), d), name: linkName(l, x) }))
    return [{ at: shift(l.at, d), name: l.name }]
  })
const hingesOf = (scene: PairBase) => scene.links.flatMap((l) => (l.kind === 'gelenk' ? [l.at] : []))
const tiesOf = (scene: PairBase) => scene.links.flatMap((l) => (l.kind === 'seil' ? [{ a: l.a, b: l.b }] : []))

// Aufgabe: beide Teile mit Lagern, Lasten, Gelenk und Seil
function pairSceneFigureOf(scene: PairBase): PlanarFigure {
  return {
    kind: 'planar',
    members: [0, 1].flatMap((k) => membersOf(scene, k)),
    discs: [0, 1].flatMap((k) => discOf(scene, k)),
    supports: supportsOf(scene.joints),
    loads: scene.loads.map((l) => figLoad(l, false)),
    points: [...scene.joints.map((j) => ({ at: j.at, name: j.name })), ...linkPoints(scene, null)],
    dimsX: [],
    dimsY: [],
    hinges: hingesOf(scene),
    ties: tiesOf(scene),
  }
}
export const pairSceneFigure = (scene: PairScene): PlanarFigure => pairSceneFigureOf(scene)

// Innere Kräfte, die am Ganzen falsch eingezeichnet sind: die Berührkraft (an der oberen Walze), die Seilkraft an beiden Enden bzw.
// die Gelenkkräfte
export type InnerKind = 'kontakt' | 'seil' | 'gelenk'

function innerArrows(scene: PairBase, kind: InnerKind): FArrow[] {
  const l = scene.links.find((x) => x.kind === kind)
  if (!l) return []
  if (l.kind === 'gelenk')
    return [
      { kind: 'force', at: l.at, theta: 0, style: 'axis', label: `F_{${l.name}x}`, given: null },
      { kind: 'force', at: l.at, theta: 90, style: 'axis', label: `F_{${l.name}y}`, given: null },
    ]
  if (l.kind === 'seil') return [0, 1].flatMap((k) => linkArrows(scene, l, k, 'richtig'))
  return linkArrows(scene, l, 1, 'richtig')
}

type WholeOpts = { readonly change?: JointChange; readonly drop?: number; readonly keepAll?: boolean; readonly inner?: InnerKind; readonly compact?: boolean }

// Freikörperbild des Ganzen: Lager gelöst; Gelenk, Seil und Berührung zwischen den Teilen bleiben (innen)
export function pairWholeFigure(scene: PairBase, opts: WholeOpts = {}): PlanarFigure {
  const kept = (j: Joint) => opts.keepAll === true || (opts.change?.joint === j && opts.change.variant.keep === true)
  return {
    kind: 'planar',
    members: [0, 1].flatMap((k) => membersOf(scene, k)),
    discs: [0, 1].flatMap((k) => discOf(scene, k)),
    supports: supportsOf(scene.joints.filter(kept)),
    loads: scene.loads.flatMap((l, i) => (i === opts.drop ? [] : [figLoad(l, true)])),
    points: [...scene.joints.map((j) => ({ at: j.at, name: j.name })), ...linkPoints(scene, null)],
    dimsX: [],
    dimsY: [],
    hinges: hingesOf(scene),
    ties: tiesOf(scene),
    reactions: [...scene.joints.flatMap((j) => arrowsOf(j, opts.change).map(figReaction)), ...(opts.inner ? innerArrows(scene, opts.inner).map(figReaction) : [])],
    ...(opts.compact ? { compact: true, large: true } : {}),
  }
}

type PartOpts = {
  readonly change?: JointChange
  readonly drop?: number
  readonly keepAll?: boolean
  // eine Verbindung anders (Nummer in scene.links)
  readonly link?: { readonly index: number; readonly mode: LinkMode }
  readonly compact?: boolean
}

const modeAt = (opts: PartOpts, i: number): LinkMode => (opts.link && opts.link.index === i ? opts.link.mode : 'richtig')

// Freikörperbild eines Teils allein
export function pairPartFigure(scene: PairBase, k: number, opts: PartOpts = {}): PlanarFigure {
  const own = scene.joints.filter((_, i) => scene.jointPart[i] === k)
  const kept = (j: Joint) => opts.keepAll === true || (opts.change?.joint === j && opts.change.variant.keep === true)
  const reactions: PlanarReaction[] = own.flatMap((j) => arrowsOf(j, opts.change).map(figReaction))
  scene.links.forEach((l, i) => reactions.push(...linkReactions(scene, l, k, linkArrows(scene, l, k, modeAt(opts, i)))))
  return {
    kind: 'planar',
    members: membersOf(scene, k),
    discs: discOf(scene, k),
    supports: supportsOf(own.filter(kept)),
    loads: scene.loads.flatMap((l, i) => (scene.loadPart[i] === k && i !== opts.drop ? [figLoad(l, true)] : [])),
    points: [...own.map((j) => ({ at: j.at, name: j.name })), ...linkPoints(scene, k)],
    dimsX: [],
    dimsY: [],
    reactions,
    ...(opts.compact ? { compact: true, large: true } : {}),
  }
}

// Seite, auf die Teil 1 im Bild der getrennten Teile rückt: weg von Teil 0 (die obere Walze liegt nach dem Spiegeln links)
export function sideOf(scene: PairBase): 1 | -1 {
  const [d0, d1] = scene.discs
  return d0 && d1 && d1.c.x < d0.c.x ? -1 : 1
}

// Freikörperbild der getrennten Teile (Ergebnis): Teil 1 um gap zur Seite verschoben (sideOf), mit „Lager lösen“
function separatedOf(scene: PairBase & { readonly gap: number; readonly width: number }, release: boolean): PlanarFigure {
  const side = sideOf(scene)
  const d = (k: number) => k * scene.gap * side
  const moved = scene.joints.map((j, i) => shiftJoint(j, d(scene.jointPart[i])))
  const reactions: PlanarReaction[] = []
  scene.joints.forEach((j, i) => {
    for (const a of correctArrows(j)) reactions.push(figReaction({ ...a, at: shift(a.at, d(scene.jointPart[i])) }))
  })
  for (const k of [0, 1]) for (const l of scene.links) reactions.push(...linkReactions(scene, l, k, linkArrows(scene, l, k, 'richtig', d(k))))
  return {
    kind: 'planar',
    members: [0, 1].flatMap((k) => membersOf(scene, k, d(k))),
    discs: [0, 1].flatMap((k) => discOf(scene, k, d(k))),
    supports: [],
    loads: scene.loads.map((l, i) => figLoad(shiftLoad(l, d(scene.loadPart[i])), true)),
    points: [...moved.map((j) => ({ at: j.at, name: j.name })), ...[0, 1].flatMap((k) => linkPoints(scene, k, d(k)))],
    dimsX: [],
    dimsY: [],
    reactions,
    width: scene.width,
    ...(release ? { release: supportsOf(moved) } : {}),
  }
}
export const pairSeparatedFigure = (scene: PairScene, release: boolean): PlanarFigure => separatedOf(scene, release)

// ---------------------------------------------------------------- Falsche Pfeile an den Lagern

// An einer Walze: Die Kraft der Fläche zieht, hat zwei Anteile oder liegt längs der Fläche bzw. senkrecht statt senkrecht zur
// schrägen Fläche; das Seil wie sonst auch. Nie gleichwertig zur richtigen Kraft
function discVariants(j: Joint): Variant[] {
  if (j.kind !== 'kontakt') return wrongVariants(j)
  const t = j.dir.theta
  const n = `F_${j.name}`
  const f = (theta: number, style: 'push' | 'pull'): FArrow => ({ kind: 'force', at: j.at, theta: norm(theta), style, label: n, given: null })
  const out: Variant[] = [
    { arrows: [f(t + 180, 'pull')], rule: 'tm-frei-eigene' },
    {
      arrows: [
        { kind: 'force', at: j.at, theta: 0, style: 'axis', label: `F_{${j.name}x}`, given: null },
        { kind: 'force', at: j.at, theta: 90, style: 'axis', label: `F_{${j.name}y}`, given: null },
      ],
      rule: 'tm-frei-zwei',
    },
    { arrows: [f(t + 90, 'push')], rule: 'tm-frei-richtung' },
  ]
  if (j.surface === 'slope') out.push({ arrows: [f(90, 'push')], rule: 'tm-frei-richtung' })
  const seen = new Set([jointKey(j, correctArrows(j), false)])
  return out.filter((v) => {
    const key = jointKey(j, v.arrows, false)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const atDisc = (scene: PairBase, j: Joint) => scene.discs[scene.jointPart[scene.joints.indexOf(j)]] !== null
const variantsOf = (scene: PairBase, j: Joint) => (atDisc(scene, j) ? discVariants(j) : wrongVariants(j)).filter((v) => !v.keep)

// ---------------------------------------------------------------- Texte

const PART_NOM: Readonly<Record<PairPlan, readonly [string, string]>> = { walzen: ['untere Walze', 'obere Walze'], leiter: ['linker Schenkel', 'rechter Schenkel'] }
const PART_GEN: Readonly<Record<PairPlan, readonly [string, string]>> = { walzen: ['der unteren Walze', 'der oberen Walze'], leiter: ['des linken Schenkels', 'des rechten Schenkels'] }
const PART_SHORT: Readonly<Record<PairPlan, readonly [string, string]>> = { walzen: ['unten', 'oben'], leiter: ['links', 'rechts'] }

const loadWords = (scene: PairBase, k: number | null, drop?: number) => scene.loads.flatMap((l, i) => (i !== drop && (k === null || scene.loadPart[i] === k) ? [`$${l.name}$`] : [])).sort()

function linkWords(scene: PairBase, l: PairLink, k: number, mode: LinkMode): string {
  const arrows = linkArrows(scene, l, k, mode)
  const where = l.kind === 'seil' ? `in $${linkName(l, k)}$` : `in $${l.name}$`
  return arrows.length > 0 ? `${where} ${describe(arrows, false)}` : `${where} nichts`
}

function describeWhole(scene: PairBase, opts: WholeOpts): string {
  const at = scene.joints.map((j) => {
    const v = opts.change && opts.change.joint === j ? opts.change.variant : null
    return `in $${j.name}$ ${describe(v ? v.arrows : correctArrows(j), v?.keep ?? false)}`
  })
  const inner = scene.links.map((l) => {
    if (opts.inner === l.kind) {
      if (l.kind === 'seil') return `im Seil ${listText([0, 1].map((k) => linkWords(scene, l, k, 'richtig')))}`
      if (l.kind === 'gelenk') return `in $${l.name}$ ${describe(innerArrows(scene, 'gelenk'), false)}`
      return linkWords(scene, l, 1, 'richtig')
    }
    return l.kind === 'seil' ? 'im Seil nichts' : `in $${l.name}$ nichts`
  })
  const loads = loadWords(scene, null, opts.drop)
  const whole = scene.plan === 'walzen' ? 'Beide Walzen zusammen' : 'Ganze Leiter'
  return `${whole}: ${[...at, ...inner].join('; ')}; Lasten ${loads.length > 0 ? loads.join(', ') : 'keine'}${opts.keepAll ? ', die Lager sind noch eingezeichnet' : ''}`
}

function describePart(scene: PairBase, k: number, opts: PartOpts): string {
  const at = scene.joints.flatMap((j, i) => {
    if (scene.jointPart[i] !== k) return []
    const v = opts.change && opts.change.joint === j ? opts.change.variant : null
    return [`in $${j.name}$ ${describe(v ? v.arrows : correctArrows(j), v?.keep ?? false)}`]
  })
  const links = scene.links.map((l, i) => linkWords(scene, l, k, modeAt(opts, i)))
  const loads = loadWords(scene, k, opts.drop)
  return `${capital(PART_NOM[scene.plan][k])}: ${[...at, ...links].join('; ')}; Lasten ${loads.length > 0 ? loads.join(', ') : 'keine'}${opts.keepAll ? ', die Lager sind noch eingezeichnet' : ''}`
}

// Bedeutung eines Bilds für den Vergleich (falsche Bilder nie gleichwertig): je Lager die Wirkungslinien, je Verbindung die Art,
// fehlende Last, Lager noch da. Am ersten Teil ist die Richtung der Gelenkkräfte frei (jede Wahl ist richtig)
function partKey(scene: PairBase, k: number, opts: PartOpts): string {
  const joints = scene.joints.flatMap((j, i) =>
    scene.jointPart[i] !== k ? [] : [opts.change && opts.change.joint === j ? jointKey(j, opts.change.variant.arrows, opts.change.variant.keep ?? false) : jointKey(j, correctArrows(j), opts.keepAll === true)],
  )
  const links = scene.links.map((l, i) => `${linkName(l, k)}:${modeAt(opts, i)}`)
  return `${joints.join(';')}|${links.join(';')}|${opts.drop ?? '-'}|${opts.keepAll ? 'K' : ''}`
}

const wholeKey = (scene: PairBase, opts: WholeOpts): string =>
  `${scene.joints.map((j) => (opts.change && opts.change.joint === j ? jointKey(j, opts.change.variant.arrows, opts.change.variant.keep ?? false) : jointKey(j, correctArrows(j), opts.keepAll === true))).join(';')}|${opts.inner ?? 'zu'}|${opts.drop ?? '-'}|${opts.keepAll ? 'K' : ''}`

const jointPhrase = (j: Joint) => `${arrowsPhrase(j)} in $${j.name}$`

// ---------------------------------------------------------------- Schritte

export const CARD_WALZEN = 'tm-walzen'
export const CARD_LEITER = 'tm-stehleiter'
const CARD_GLATT = 'tm-glatt'
export const WALZE_RULE = 'tm-frei-walze'

// Fehler, die mit Walzen und Stehleiter dazukommen (frei seit Schritt 2c-3, arrowParts.ts)
export const PAIR_RULES: readonly string[] = [WALZE_RULE]

// Fehler zu einer falschen Verbindung
function linkRule(l: PairLink, mode: LinkMode): string {
  if (mode === 'fehlt') return 'tm-frei-ein-teil'
  if (mode === 'moment') return 'tm-frei-gelenk-moment'
  if (mode === 'gleich' || mode === 'gleich-x' || mode === 'gleich-y') return 'tm-frei-gleich'
  if (mode === 'umgekehrt') return l.kind === 'seil' ? 'tm-frei-seil-druck' : 'tm-frei-eigene'
  return WALZE_RULE
}

// mögliche Fehler an einer Verbindung am Teil k: am ersten Teil gibt es noch kein Gegenüber (gleich gerichtet erst am zweiten)
function linkModes(l: PairLink, k: number): LinkMode[] {
  if (l.kind === 'gelenk') return k === 0 ? ['moment', 'fehlt'] : ['moment', 'fehlt', 'gleich', 'gleich-x', 'gleich-y']
  if (l.kind === 'seil') return k === 0 ? ['umgekehrt', 'fehlt'] : ['gleich', 'fehlt']
  return k === 0 ? ['umgekehrt', 'fehlt', 'schief', 'quer'] : ['gleich', 'fehlt', 'schief', 'quer']
}

export function wholeStep(rng: Rng, scene: PairBase): GuidedStep {
  const make = (o: WholeOpts, rule: string): Cand => ({ content: describeWhole(scene, o), figure: pairWholeFigure(scene, { ...o, compact: true }), rule, key: wholeKey(scene, o) })
  const inners = scene.links.map((l) => make({ inner: l.kind }, 'tm-frei-innen'))
  const joints = scene.joints.flatMap((j) => variantsOf(scene, j).map((variant) => make({ change: { joint: j, variant } }, variant.rule)))
  const drops = scene.loads.map((_, i) => make({ drop: i }, 'tm-frei-vergessen'))
  const keep = make({ keepAll: true }, 'tm-frei-lager-bleibt')
  const wrongs = pickWrongs(rng, [...rng.shuffle(joints).slice(0, 4), ...drops, keep], inners)
  const choices: Choice[] = rng.shuffle([choice('richtig', describeWhole(scene, {}), true, pairWholeFigure(scene, { compact: true })), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  const list = listText(scene.joints.map(jointPhrase))
  const walzen = scene.plan === 'walzen'
  const rope = scene.joints.some((j) => j.kind === 'seil') ? ' Das Seil zieht in $D$ längs des Seils; es greift am Mittelpunkt der oberen Walze an.' : ''
  const detailed = walzen
    ? `An beiden Walzen zusammen werden nur die Verbindungen mit der Umgebung gelöst: ${list}. Jede Kraft einer glatten Fläche steht senkrecht zu ihr und geht darum durch den Mittelpunkt ihrer Walze.${rope} Die Berührung in $C$ ist innen: Dort drücken die Walzen gegeneinander, und am Ganzen heben sich diese beiden Kräfte auf. Dazu die Gewichte $G_1$ und $G_2$.`
    : T`An der ganzen Leiter werden nur die Füße gelöst: ${list}. Gelenk $G$ und Seil bleiben innen: Ihre Kräfte wirken zwischen den Schenkeln und heben sich am Ganzen auf. Der Boden ist glatt, und alle Lasten wirken senkrecht: Darum ist $\sum F_x = 0$ am Ganzen von selbst erfüllt. Für $S$ und die Gelenkkräfte trennt man im Gelenk und schneidet das Seil durch.`
  return {
    id: 'ganz',
    title: walzen ? 'Beide Walzen zusammen' : 'Ganze Leiter',
    question: walzen ? 'Welches Freikörperbild der beiden Walzen zusammen ist richtig?' : 'Welches Freikörperbild der ganzen Leiter ist richtig?',
    choices,
    pictureColumns: 1,
    hint: walzen
      ? 'Löse beide Walzen zusammen nur dort, wo sie die Umgebung berühren (Boden, Wände, Flächen, Seil). Wo sich die Walzen berühren, ist innen.'
      : 'Löse die Leiter nur dort, wo sie die Umgebung berührt: an den Füßen. Gelenk und Seil verbinden die Schenkel, sie sind innen.',
    explanation: { detailed, short: walzen ? `${list}; in $C$ nichts` : `${list}; in $G$ und im Seil nichts` },
    established: [T`\text{ganz: } ${scene.joints.flatMap((j) => correctArrows(j).map((a) => a.label)).join(',\\ ')}`],
    cards: walzen ? [CARD_FREI, CARD_WALZEN] : [CARD_FREI, CARD_GELENK, CARD_LEITER],
  }
}

export function partStep(rng: Rng, scene: PairBase, k: number): GuidedStep {
  const make = (o: PartOpts, rule: string): Cand => ({ content: describePart(scene, k, o), figure: pairPartFigure(scene, k, { ...o, compact: true }), rule, key: partKey(scene, k, o) })
  const linkCands = scene.links.flatMap((l, index) => linkModes(l, k).map((mode) => ({ cand: make({ link: { index, mode } }, linkRule(l, mode)), mode, kind: l.kind })))
  const own = scene.joints.filter((_, i) => scene.jointPart[i] === k)
  const joints = own.flatMap((j) => variantsOf(scene, j).map((variant) => make({ change: { joint: j, variant } }, variant.rule)))
  const drops = scene.loads.flatMap((_, i) => (scene.loadPart[i] === k ? [make({ drop: i }, 'tm-frei-vergessen')] : []))
  const keep = own.length > 0 ? [make({ keepAll: true }, 'tm-frei-lager-bleibt')] : []
  const walzen = scene.plan === 'walzen'
  const tilted = linkCands.filter((c) => c.mode === 'schief' || c.mode === 'quer').map((c) => c.cand)
  const same = linkCands.filter((c) => c.mode === 'gleich' || c.mode === 'gleich-x' || c.mode === 'gleich-y')
  // sicher dabei: am zweiten Teil eine gleich gerichtete Verbindung (bei der Leiter Gelenk oder Seil), bei Walzen die Berührkraft
  // nicht durch die Mittelpunkte
  const must: Cand[] = []
  if (k === 1) must.push(rng.pick(walzen ? same.map((c) => c.cand) : [rng.pick(same.filter((c) => c.kind === 'gelenk')).cand, ...same.filter((c) => c.kind === 'seil').map((c) => c.cand)]))
  if (walzen) must.push(rng.pick(tilted))
  else if (k === 0) must.push(rng.pick(linkCands).cand)
  const pool = [...linkCands.map((c) => c.cand), ...rng.shuffle(joints).slice(0, 3), ...drops, ...keep]
  const wrongs = fillWrongs(rng, must, pool)
  const choices: Choice[] = rng.shuffle([choice('richtig', describePart(scene, k, {}), true, pairPartFigure(scene, k, { compact: true })), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  const nom = PART_NOM[scene.plan]
  const given = scene.links.map((l) => (l.kind === 'seil' ? `in $${l.names[0]}$ die Seilkraft ${describe(linkArrows(scene, l, 0, 'richtig'), false)}` : `in $${l.name}$ ${l.kind === 'gelenk' ? 'die Kräfte' : 'die Kraft'} ${describe(linkArrows(scene, l, 0, 'richtig'), false)}`))
  const question =
    k === 0
      ? `Welches Freikörperbild ${PART_GEN[scene.plan][0]} ist richtig?`
      : `Auf ${walzen ? 'die untere Walze wirkt' : 'den linken Schenkel wirken'} ${listText(given)}. Welches Freikörperbild ${PART_GEN[scene.plan][1]} ist richtig?`
  const js = own.map(jointPhrase)
  const loads = loadWords(scene, k)
  // das Gelenk zuletzt: Sein Satz endet mit einem Einschub („…, aber kein Moment“)
  const ordered = [...scene.links].sort((a, b) => Number(a.kind === 'gelenk') - Number(b.kind === 'gelenk'))
  const linkText = ordered.map((l) => {
    const arrows = describe(linkArrows(scene, l, k, 'richtig'), false)
    if (l.kind === 'gelenk')
      return k === 0
        ? `in $${l.name}$ zwei Gelenkkräfte $F_{${l.name}x}$ und $F_{${l.name}y}$, ihre Richtung frei angenommen, aber kein Moment`
        : `in $${l.name}$ die Gelenkkräfte gegengleich zum linken Schenkel: ${arrows}`
    if (l.kind === 'seil') return `in $${l.names[k]}$ die Seilkraft ${arrows} (das Seil zieht ${k === 0 ? 'zum rechten' : 'zum linken'} Schenkel hin)`
    return `in $${l.name}$ die Kraft ${arrows} auf der Verbindungslinie der beiden Mittelpunkte (${k === 0 ? 'die obere Walze drückt auf die untere' : 'gegengleich zur Kraft auf die untere Walze, auch hier drückt sie'})`
  })
  const linkShort = ordered.map((l) => `${describe(linkArrows(scene, l, k, 'richtig'), false)} in $${linkName(l, k)}$`)
  const roped = own.some((j) => j.kind === 'seil') ? ', das Seil ebenso' : ''
  const detailed = walzen
    ? `Die ${nom[k]} bekommt ${listText([...js, ...linkText])}. Dazu ihr Gewicht ${loads.join(', ')}. Alle Kräfte gehen durch den Mittelpunkt: Jede Berührkraft steht senkrecht zur Berührfläche, und jede Senkrechte auf einem Kreis geht durch seinen Mittelpunkt; das Gewicht greift im Mittelpunkt an${roped}.`
    : `Der ${k === 0 ? 'linke' : 'rechte'} Schenkel bekommt ${listText([...js, ...linkText])}. Dazu seine Lasten: ${loads.length > 0 ? listText(loads) : 'keine'}.`
  const labels = [...own.flatMap((j) => correctArrows(j).map((a) => a.label)), ...scene.links.flatMap((l) => linkArrows(scene, l, k, 'richtig').map((a) => a.label))]
  return {
    id: `teil-${k}`,
    title: capital(nom[k]),
    question,
    ...(k === 1 ? { statics: pairPartFigure(scene, 0) } : {}),
    choices,
    pictureColumns: 1,
    hint:
      k === 0
        ? walzen
          ? 'An einer glatten Walze steht jede Berührkraft senkrecht zur Berührfläche: Sie geht durch den Mittelpunkt. Das gilt auch dort, wo die andere Walze drückt.'
          : 'Der Schenkel bekommt die Kraft am Fuß, die Seilkraft (ein Seil zieht) und im Gelenk zwei Kräfte, aber kein Moment.'
        : walzen
          ? 'Die untere Walze drückt in $C$ auf die obere, und die obere gegengleich auf die untere: gleicher Betrag, entgegengesetzte Richtung, auf derselben Linie durch beide Mittelpunkte.'
          : 'Im Gelenk und im Seil wirkt auf den rechten Schenkel gegengleich, was auf den linken wirkt. Ein Seil zieht an beiden Enden, jeweils zum anderen Schenkel hin.',
    explanation: { detailed, short: listText([...js, ...linkShort]) },
    established: [T`\text{${PART_SHORT[scene.plan][k]}: } ${labels.join(',\\ ')}`],
    cards: walzen ? [CARD_WALZEN, CARD_GLATT] : [CARD_GELENK, CARD_LEITER],
  }
}

// ---------------------------------------------------------------- Aufgabe

export type PairTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly pairScene: PairScene
  readonly blocks: readonly PartsBlock[]
  readonly form: string
}

function noteOf(scene: PairScene): string {
  if (scene.plan === 'leiter') return 'Stehleiter aus zwei Schenkeln, oben im Gelenk $G$ verbunden, dazwischen ein Seil von $C$ nach $D$. Der Boden ist glatt (ohne Reibung), das Gewicht der Leiter wird vernachlässigt.'
  const rope = scene.joints.some((j) => j.kind === 'seil') ? ' Die obere Walze hängt in $D$ an einem Seil.' : ''
  return `Zwei glatte Walzen mit den Gewichten $G_1$ und $G_2$. Boden, Wände und schräge Flächen sind glatt (ohne Reibung).${rope}`
}

// Ergebnis in Worten: je Teil seine Lagerkräfte und die Kräfte der Verbindungen (auch für „Vom echten Ding zum Modell“ frei,
// thingFree.ts)
export function pairResultText(scene: PairScene): string {
  const partResult = (k: number) => {
    const js = scene.joints.filter((_, i) => scene.jointPart[i] === k).map(jointPhrase)
    const ls = scene.links.map((l) => `${describe(linkArrows(scene, l, k, 'richtig'), false)} in $${linkName(l, k)}$`)
    return `${capital(PART_NOM[scene.plan][k])}: ${listText([...js, ...ls])}`
  }
  return `${[0, 1].map(partResult).join('. ')}.`
}

function assemble(ref: TaskRef, scene: PairScene, rng: Rng): PairTask {
  const steps = [wholeStep(rng, scene), partStep(rng, scene, 0), partStep(rng, scene, 1)]
  const walzen = scene.plan === 'walzen'
  return {
    ref,
    instruction: walzen ? 'Schneide die Walzen frei: erst beide zusammen, dann jede für sich' : 'Schneide die Stehleiter frei: erst als Ganzes, dann Schenkel für Schenkel',
    note: noteOf(scene),
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: walzen ? 'Freikörperbilder der beiden Walzen' : 'Freikörperbilder der beiden Schenkel',
    resultText: pairResultText(scene),
    statics: pairSceneFigure(scene),
    resultStatics: pairSeparatedFigure(scene, true),
    pairScene: scene,
    blocks: scene.blocks,
    form: scene.form,
  }
}

const cache = new Map<string, PairTask>()

// Nummer mit dem Baustein „gelenke“; eine Nummer mit einem Baustein der Anschlüsse („seilefedern.5-17“) baut eine Aufgabe, in der
// dieser Baustein vorkommt
export function buildPairTask(ref: TaskRef): PairTask {
  const key = `${ref.level}:${ref.seed}`
  const hit = cache.get(key)
  if (hit) return hit
  const sb = seedBlock(ref.seed)
  const wanted = sb && isFreiBlock(sb.block) ? sb.block : null
  const s = sb?.s ?? ref.seed
  for (let g = 0; g < 300; g++) {
    const rng = createRng(`tm-frei-paar:${ref.level}:${sb?.block ?? PARTS_BLOCK}:${s}:${g}`)
    const scene = makePairScene(rng)
    if (!scene || (wanted && !scene.blocks.includes(wanted))) continue
    const task = assemble(ref, scene, rng)
    if (task.steps.some((st) => st.choices.length < 4)) continue
    if (cache.size > 200) cache.clear()
    cache.set(key, task)
    return task
  }
  throw new Error(`Keine Aufgabe mit Walzen oder Stehleiter für ${key}`)
}

// Stufe 5: Walzen oder Stehleiter (Anteil PAIR_SHARE, eigener Zufall je Nummer), sonst drei Teile in einer Kette. Mit dem Baustein
// „Lager“ immer die Kette (Walzen und Leiter haben keine Lager dieses Bausteins)
export function isPairRef(ref: TaskRef): boolean {
  if (ref.level !== 5) return false
  if (seedBlock(ref.seed)?.block === 'lagerarten') return false
  return createRng(`tm-frei5-art:${ref.seed}`).chance(PAIR_SHARE)
}

export const buildFiveTask = (ref: TaskRef): ThreeTask | PairTask => (isPairRef(ref) ? buildPairTask(ref) : buildThreeTask(ref))
