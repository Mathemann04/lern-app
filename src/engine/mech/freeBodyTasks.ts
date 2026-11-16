import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { mechErrorRule } from './errorRules.ts'
import { type FArrow, type Joint, type JointKind, type Variant, correctArrows, figLoad, figReaction, figSupport, forceName, jointKey, validModel, valence, wrongVariants } from './freeBody.ts'
import { type Direction, type PLoad, type Pt, angledDir, axisDir, unit } from './planar.ts'
import type { PlanarFigure, PlanarLoad, PlanarSupport } from './planarFigure.ts'

// Tätigkeit „Freischneiden“ (M11 Schritt 2a, docs/PLAN-M11.md): Bausteine Lager; Seile, Rollen und Federn; glatte Berührung.
// Stufe 1: ein Lager oder ein Kontakt: Welche Kräfte überträgt er auf das Teil (vier Bilder), welche Wertigkeit hat er?
// Stufe 2: ein Teil mit zwei Lagern und Lasten: erst der besondere Anschluss, dann das richtige Freikörperbild unter vier.
// Die falschen Bilder kommen aus den typischen Fehlern (freeBody.ts). Das Modell ist immer gültig: statisch bestimmt, ein Seil
// zieht, eine glatte Berührung drückt (validModel rechnet nach). Erst die Gestalt, dann die Lasten; Namen der Lager von links
// nach rechts A, B, der Punkt am Seil über die Rolle C. Bilder ohne Maßketten (es wird nichts gerechnet).

export const FREI_BLOCK_IDS = ['lagerarten', 'seilefedern', 'kontakt'] as const
export type FreiBlock = (typeof FREI_BLOCK_IDS)[number]
export const isFreiBlock = (id: string): id is FreiBlock => (FREI_BLOCK_IDS as readonly string[]).includes(id)

type CaseKind = 'fest' | 'los' | 'losschraeg' | 'einspannung' | 'pendel' | 'seil' | 'feder' | 'rolle' | 'auflage' | 'schraeg' | 'wand' | 'kante'

const CASES: Readonly<Record<FreiBlock, readonly CaseKind[]>> = {
  lagerarten: ['fest', 'los', 'losschraeg', 'einspannung', 'pendel'],
  seilefedern: ['seil', 'feder', 'rolle'],
  kontakt: ['auflage', 'schraeg', 'wand', 'kante'],
}

type Shape = 'balken' | 'winkel' | 'mast' | 'schraeg'

// Gestalt ohne Lasten: Teile, Lager (ohne Namen), der besondere Anschluss (Index in joints, bei rolle -1) und das Seil über
// die Rolle
type Geo = {
  readonly shape: Shape
  readonly members: readonly (readonly [Pt, Pt])[]
  readonly joints: readonly Joint[]
  readonly special: number
  readonly rope: Joint | null
  readonly tag: string
}

export type FreiScene = {
  readonly shape: Shape
  readonly members: readonly (readonly [Pt, Pt])[]
  // alle Lager (mit Namen), dazu das Seil über die Rolle als besonderer Anschluss
  readonly joints: readonly Joint[]
  readonly special: Joint
  readonly loads: readonly PLoad[]
  readonly caseKind: CaseKind
  readonly form: string
}

const T = String.raw
const P = (x: number, y: number): Pt => ({ x: Math.round(x * 1e6) / 1e6, y: Math.round(y * 1e6) / 1e6 })
const add = (p: Pt, theta: number, len: number): Pt => {
  const u = unit(theta)
  return P(p.x + u.x * len, p.y + u.y * len)
}

function jointOf(kind: JointKind, at: Pt, dir: Direction, into: number, inner: boolean, extra: Partial<Joint> = {}): Joint {
  return { kind, name: '', at, dir, tilt: 0, into, inner, ...extra }
}

// schräge Richtung: Winkel zur Waagrechten (h) oder Senkrechten (v), sx/sy die Vorzeichen der Anteile
function slanted(rng: Rng, sx: 1 | -1, sy: 1 | -1): { dir: Direction; tag: string } {
  const ref = rng.chance(0.5) ? 'h' : 'v'
  const deg = rng.pick([30, 45, 60])
  return { dir: angledDir(ref, deg, sx, sy), tag: `${ref}${deg}${sx > 0 ? 'r' : 'l'}` }
}

// Pendelstütze bzw. Feder nach unten, Seil bzw. Feder nach oben: senkrecht oder schräg
// (nach oben immer nach außen: über dem Teil stehen die Lasten)
function strut(rng: Rng, sy: 1 | -1, outward: 1 | -1, vertical: number): { dir: Direction; tag: string } {
  if (rng.chance(vertical)) return { dir: axisDir(sy > 0 ? 90 : 270), tag: sy > 0 ? 'auf' : 'ab' }
  const s = slanted(rng, sy > 0 || rng.chance(0.6) ? outward : outward > 0 ? -1 : 1, sy)
  return { dir: s.dir, tag: `${sy > 0 ? 'auf' : 'ab'}${s.tag}` }
}

// Der besondere Anschluss am Punkt at (ins Teil hinein: into)
function specialJoint(rng: Rng, kind: CaseKind, at: Pt, into: number, inner: boolean, outward: 1 | -1): { joint: Joint; tag: string } {
  switch (kind) {
    case 'fest':
      return { joint: jointOf('fest', at, axisDir(90), into, inner), tag: 'fest' }
    case 'los':
      return { joint: jointOf('los', at, axisDir(90), into, inner), tag: 'los' }
    case 'losschraeg': {
      const deg = rng.pick([30, 45, 60])
      const lean = rng.chance(0.5) ? 1 : -1
      return { joint: jointOf('los', at, angledDir('v', deg, lean, 1), into, inner, { tilt: deg }), tag: `los${deg}${lean > 0 ? 'r' : 'l'}` }
    }
    case 'pendel': {
      const s = strut(rng, -1, outward, 0.3)
      return { joint: jointOf('pendel', at, s.dir, into, inner, { anchor: add(at, s.dir.theta, 1.4) }), tag: `pendel${s.tag}` }
    }
    case 'seil': {
      const s = strut(rng, 1, outward, 0.2)
      return { joint: jointOf('seil', at, s.dir, into, inner, { anchor: add(at, s.dir.theta, 1.6) }), tag: `seil${s.tag}` }
    }
    case 'feder': {
      const up = rng.chance(0.4)
      const s = strut(rng, up ? 1 : -1, outward, 0.4)
      return { joint: jointOf('feder', at, s.dir, into, inner, { anchor: add(at, s.dir.theta, 1.4) }), tag: `feder${s.tag}` }
    }
    case 'auflage':
      return { joint: jointOf('kontakt', at, axisDir(90), into, inner, { surface: 'flat' }), tag: 'auflage' }
    case 'schraeg': {
      // Die glatte Fläche steigt vom Teil weg an, sonst schnitte sie das Teil: Die Kraft zeigt schräg ins Teil hinein
      const deg = rng.pick([30, 45, 60])
      const lean = unit(into).x < 0 ? -1 : 1
      return { joint: jointOf('kontakt', at, angledDir('v', deg, lean, 1), into, inner, { surface: 'slope', tilt: deg }), tag: `schraeg${deg}${lean > 0 ? 'r' : 'l'}` }
    }
    default:
      throw new Error(`Kein Anschluss ${kind}`)
  }
}

// ---------------------------------------------------------------- Gestalten

function geoBalken(rng: Rng, kind: CaseKind): Geo {
  const L = rng.pick([4, 5, 6])
  const members = [[P(0, 0), P(L, 0)]] as const
  if (kind === 'einspannung') {
    const j = jointOf('einspannung', P(L, 0), axisDir(0), 180, false, { wall: 'right' })
    return { shape: 'balken', members, joints: [j], special: 0, rope: null, tag: 'einspannung' }
  }
  if (kind === 'rolle') {
    const c = rng.pick([1.5, 2, 2.5, 3].filter((x) => x <= L - 1.5))
    const up = strut(rng, 1, rng.chance(0.5) ? 1 : -1, 0)
    const rope = jointOf('rolle', P(c, 0), up.dir, 0, true, { anchor: add(P(c, 0), up.dir.theta, 2.2) })
    const second = rng.chance(0.75) ? 'los' : 'pendel'
    const b = second === 'los' ? jointOf('los', P(L, 0), axisDir(90), 180, false) : jointOf('pendel', P(L, 0), axisDir(270), 180, false, { anchor: P(L, -1.4) })
    return { shape: 'balken', members, joints: [jointOf('fest', P(0, 0), axisDir(90), 0, false), b], special: -1, rope, tag: `rolle${up.tag}${second}` }
  }
  // inneres Lager mit Kragarm nur, wo es üblich ist
  const innerOk = kind === 'fest' || kind === 'los' || kind === 'pendel' || kind === 'auflage'
  const inner = innerOk && rng.chance(0.4)
  const x = inner ? L - rng.pick([1, 1.5]) : L
  const sp = specialJoint(rng, kind, P(x, 0), 180, inner, 1)
  const partner =
    kind === 'fest'
      ? rng.chance(0.6)
        ? jointOf('los', P(0, 0), axisDir(90), 0, false)
        : jointOf('pendel', P(0, 0), axisDir(270), 0, false, { anchor: P(0, -1.4) })
      : jointOf('fest', P(0, 0), axisDir(90), 0, false)
  return { shape: 'balken', members, joints: [partner, sp.joint], special: 1, rope: null, tag: `${sp.tag}${inner ? 'innen' : ''}${kind === 'fest' ? partner.kind : ''}` }
}

function geoMast(rng: Rng): Geo {
  const h = rng.pick([3, 4])
  const j = jointOf('einspannung', P(0, 0), axisDir(90), 90, false, { wall: 'down' })
  return { shape: 'mast', members: [[P(0, 0), P(0, h)]], joints: [j], special: 0, rope: null, tag: 'einspannungmast' }
}

// Winkel: Stiel von (0, 0) nach oben, Arm nach rechts; Lager am Fuß des Stiels und am Ende des Arms
function geoWinkel(rng: Rng, kind: CaseKind): Geo {
  const h = rng.pick([2, 3])
  const L = rng.pick([3, 4, 5])
  const members = [
    [P(0, 0), P(0, h)],
    [P(0, h), P(L, h)],
  ] as const
  if (kind === 'einspannung') {
    const j = jointOf('einspannung', P(0, 0), axisDir(90), 90, false, { wall: 'down' })
    return { shape: 'winkel', members, joints: [j], special: 0, rope: null, tag: 'einspannung' }
  }
  if (kind === 'rolle') {
    const c = rng.pick([1, 1.5, 2].filter((x) => x <= L - 1))
    const up = strut(rng, 1, 1, 0)
    const rope = jointOf('rolle', P(c, h), up.dir, 0, true, { anchor: add(P(c, h), up.dir.theta, 2.2) })
    return { shape: 'winkel', members, joints: [jointOf('fest', P(0, 0), axisDir(90), 90, false), jointOf('los', P(L, h), axisDir(90), 180, false)], special: -1, rope, tag: `rolle${up.tag}` }
  }
  const sp = specialJoint(rng, kind, P(L, h), 180, false, 1)
  const partner = kind === 'fest' ? jointOf('los', P(0, 0), axisDir(90), 90, false) : jointOf('fest', P(0, 0), axisDir(90), 90, false)
  return { shape: 'winkel', members, joints: [partner, sp.joint], special: 1, rope: null, tag: sp.tag }
}

// schräger Balken von A (Festlager am Boden) nach oben rechts: an eine glatte Wand gelehnt oder auf eine Kante gelegt
function geoSchraeg(rng: Rng, kind: 'wand' | 'kante'): Geo {
  const beta = rng.pick([30, 45, 60])
  const L = rng.pick([4, 5])
  const e = add(P(0, 0), beta, L)
  const members = [[P(0, 0), e]] as const
  const a = jointOf('fest', P(0, 0), axisDir(90), beta, false)
  if (kind === 'wand') {
    const b = jointOf('kontakt', e, axisDir(180), beta + 180, false, { surface: 'wall' })
    return { shape: 'schraeg', members, joints: [a, b], special: 1, rope: null, tag: `wand${beta}` }
  }
  const t = rng.pick([0.75, 0.8])
  const b = jointOf('kante', add(P(0, 0), beta, L * t), angledDir('v', beta, -1, 1), beta + 180, true)
  return { shape: 'schraeg', members, joints: [a, b], special: 1, rope: null, tag: `kante${beta}t${t * 100}` }
}

function geometry(rng: Rng, kind: CaseKind, level: number): Geo {
  if (kind === 'wand' || kind === 'kante') return geoSchraeg(rng, kind)
  if (kind === 'einspannung' && rng.chance(0.35)) return level >= 2 && rng.chance(0.5) ? geoWinkel(rng, kind) : geoMast(rng)
  if (level >= 2 && kind !== 'auflage' && kind !== 'schraeg' && rng.chance(0.35)) return geoWinkel(rng, kind)
  return geoBalken(rng, kind)
}

// ---------------------------------------------------------------- Lasten

type Built = { readonly loads: PLoad[]; readonly codes: string[] }

// Stellen auf dem waagrechten Teil von x1 bis x2 in der Höhe y, nicht an Lagern und nicht unter einem Seil nach oben
function spots(x1: number, x2: number, busy: readonly number[], gap = 0.5): number[] {
  const out: number[] = []
  for (let x = x1; x <= x2 + 1e-9; x += 0.5) if (busy.every((b) => Math.abs(b - x) >= gap - 1e-9)) out.push(Math.round(x * 10) / 10)
  return out
}

function buildLoads(rng: Rng, geo: Geo, count: number): Built | null {
  const loads: PLoad[] = []
  const codes: string[] = []
  const busyPts: Pt[] = geo.joints.map((j) => j.at)
  if (geo.rope) busyPts.push(geo.rope.at)
  // waagrechtes Teil (Balken oder Arm des Winkels) und senkrechtes Teil (Mast oder Stiel)
  const horiz = geo.members.find(([a, b]) => a.y === b.y && a.x !== b.x)
  const vert = geo.members.find(([a, b]) => a.x === b.x && a.y !== b.y)
  const slope = geo.shape === 'schraeg' ? geo.members[0] : null
  const used: number[] = []
  for (let i = 0; i < count; i++) {
    const options: string[] = []
    if (horiz) options.push('F', 'Fs', 'M', 'q')
    if (vert) options.push('H', 'M')
    if (vert && !horiz) options.push('Fs')
    if (slope) options.push('G', 'F', 'F', 'M')
    let kind = rng.pick(options)
    if (kind === 'q' && codes.some((c) => c.startsWith('q'))) kind = 'F'
    if (kind === 'G' && codes.includes('G')) kind = 'F'
    if (horiz && (kind === 'F' || kind === 'Fs' || kind === 'M' || kind === 'q') && !(kind === 'M' && vert && rng.chance(0.4))) {
      const y = horiz[0].y
      const x1 = Math.min(horiz[0].x, horiz[1].x)
      const x2 = Math.max(horiz[0].x, horiz[1].x)
      const busy = [...busyPts.filter((p) => Math.abs(p.y - y) < 1e-9).map((p) => p.x), ...used]
      // nichts zu nah am Seil über die Rolle (es läuft schräg nach oben) und an der Ecke des Winkels
      const ropeX = geo.rope ? geo.rope.at.x : null
      const clear = (a: number, b: number) => ropeX === null || b <= ropeX - 1.25 || a >= ropeX + 1.25
      if (kind === 'q') {
        const len = rng.pick([1.5, 2, 2.5, 3])
        const starts = spots(x1, x2 - len, []).filter((s) => busy.every((b) => b <= s - 0.25 || b >= s + len + 0.25) && clear(s, s + len))
        if (starts.length === 0) return null
        const s = rng.pick(starts)
        const shape = rng.pick(['rect', 'rect', 'rise', 'fall'] as const)
        loads.push({ kind: 'line', name: 'q_0', x1: s, x2: s + len, y, q0: rng.pick([1, 2]), shape })
        codes.push(`q${shape}`)
        for (let x = s; x <= s + len + 1e-9; x += 0.5) used.push(x)
        continue
      }
      const corner = vert ? [vert[0].x] : []
      const free = spots(x1, x2, [...busy, ...corner], kind === 'Fs' ? 1 : 0.75).filter((x) => clear(x, x))
      if (free.length === 0) return null
      const x = rng.pick(free)
      used.push(x)
      // Lage auf dem Teil (Drittel), damit die Form sagt, wo die Last sitzt
      const third = `@${Math.round((3 * (x - x1)) / (x2 - x1))}`
      if (kind === 'M') {
        const ccw = rng.chance(0.5)
        loads.push({ kind: 'moment', name: 'M_0', at: P(x, y), m: ccw ? 2 : -2 })
        codes.push(`${ccw ? 'M+' : 'M-'}${third}`)
      } else if (kind === 'Fs') {
        const s = slanted(rng, rng.chance(0.5) ? 1 : -1, -1)
        loads.push({ kind: 'force', name: 'F', at: P(x, y), magnitude: rng.pick([2, 3, 4]), dir: s.dir })
        codes.push(`Fs${s.tag}${third}`)
      } else {
        loads.push({ kind: 'force', name: 'F', at: P(x, y), magnitude: rng.pick([2, 3, 4]), dir: axisDir(270) })
        codes.push(`F${third}`)
      }
      continue
    }
    if (vert && (kind === 'H' || kind === 'M' || kind === 'Fs')) {
      const x = vert[0].x
      const top = Math.max(vert[0].y, vert[1].y)
      // am Mast oben, am Stiel des Winkels auf halber Höhe (oben ist die Ecke)
      const y = horiz ? top / 2 : rng.pick([top, top - 1])
      if (used.includes(1000 + y)) return null
      used.push(1000 + y)
      if (kind === 'M') {
        const ccw = rng.chance(0.5)
        loads.push({ kind: 'moment', name: 'M_0', at: P(x, y), m: ccw ? 2 : -2 })
        codes.push(ccw ? 'M+' : 'M-')
      } else if (kind === 'Fs') {
        const s = slanted(rng, rng.chance(0.5) ? 1 : -1, -1)
        loads.push({ kind: 'force', name: 'F', at: P(x, y), magnitude: rng.pick([2, 3]), dir: s.dir })
        codes.push(`Fs${s.tag}`)
      } else {
        const right = rng.chance(0.5)
        loads.push({ kind: 'force', name: 'F', at: P(x, y), magnitude: rng.pick([1, 2, 3]), dir: axisDir(right ? 0 : 180) })
        codes.push(right ? 'Hr' : 'Hl')
      }
      continue
    }
    if (slope) {
      const [a, e] = slope
      const at = (t: number) => P(a.x + (e.x - a.x) * t, a.y + (e.y - a.y) * t)
      const contact = geo.joints.find((j) => j.kind === 'kante')
      const tc = contact ? Math.hypot(contact.at.x - a.x, contact.at.y - a.y) / Math.hypot(e.x - a.x, e.y - a.y) : 1
      const ts = [0.25, 0.5, 0.75, 1].filter((t) => Math.abs(t - tc) > 0.18 && !used.includes(t))
      if (kind === 'G') {
        if (used.includes(0.5) || Math.abs(0.5 - tc) < 0.18) return null
        used.push(0.5)
        loads.push({ kind: 'force', name: 'G', at: at(0.5), magnitude: rng.pick([2, 3, 4]), dir: axisDir(270) })
        codes.push('G')
        continue
      }
      const free = ts.filter((t) => t !== 0.5 || kind === 'M').filter((t) => t < 1 || !geo.joints.some((j) => j.kind === 'kontakt'))
      if (free.length === 0) return null
      const t = rng.pick(free)
      used.push(t)
      if (kind === 'M') {
        const ccw = rng.chance(0.5)
        loads.push({ kind: 'moment', name: 'M_0', at: at(t), m: ccw ? 1 : -1 })
        codes.push(ccw ? `M+${t * 100}` : `M-${t * 100}`)
      } else {
        loads.push({ kind: 'force', name: 'F', at: at(t), magnitude: rng.pick([1, 2, 3]), dir: axisDir(270) })
        codes.push(`F${t * 100}`)
      }
    }
  }
  if (geo.rope) loads.push({ kind: 'rope', name: 'G', at: geo.rope.at, magnitude: rng.pick([2, 3, 4]), dir: geo.rope.dir, pulley: geo.rope.anchor ?? geo.rope.at })
  return { loads, codes }
}

// Namen: eine Kraft F, mehrere F_1, F_2, … von links nach rechts (bei gleichem x von unten nach oben); mehrere Momente
// ebenso M_1, M_2 (nach dem Spiegeln)
function nameLoads(loads: readonly PLoad[]): PLoad[] {
  const byPlace = (p: PLoad, q: PLoad) => (p.kind !== 'line' && q.kind !== 'line' ? p.at.x - q.at.x || p.at.y - q.at.y : 0)
  const forces = loads.filter((l) => l.kind === 'force' && l.name === 'F').sort(byPlace)
  const moments = loads.filter((l) => l.kind === 'moment').sort(byPlace)
  return loads.map((l) => {
    if (l.kind === 'force' && l.name === 'F' && forces.length > 1) return { ...l, name: `F_${forces.indexOf(l) + 1}` }
    if (l.kind === 'moment' && moments.length > 1) return { ...l, name: `M_${moments.indexOf(l) + 1}` }
    return l
  })
}

// ---------------------------------------------------------------- Spiegeln und Namen

const mirrorTheta = (t: number) => (((180 - t) % 360) + 360) % 360
const mirrorDir = (d: Direction): Direction => ({ theta: mirrorTheta(d.theta), given: d.given })

function mirrorGeo(geo: Geo, built: Built): { geo: Geo; built: Built } {
  const xs = geo.members.flatMap(([a, b]) => [a.x, b.x])
  const X = Math.max(...xs)
  const m = (p: Pt) => P(X - p.x, p.y)
  const mj = (j: Joint): Joint => ({
    ...j,
    at: m(j.at),
    dir: mirrorDir(j.dir),
    into: mirrorTheta(j.into),
    ...(j.anchor ? { anchor: m(j.anchor) } : {}),
    ...(j.wall ? { wall: j.wall === 'left' ? 'right' : j.wall === 'right' ? 'left' : 'down' } : {}),
  })
  const loads: PLoad[] = built.loads.map((l) => {
    if (l.kind === 'force') return { ...l, at: m(l.at), dir: mirrorDir(l.dir) }
    if (l.kind === 'moment') return { ...l, at: m(l.at), m: -l.m }
    if (l.kind === 'line') return { ...l, x1: X - l.x2, x2: X - l.x1, shape: l.shape === 'rise' ? 'fall' : l.shape === 'fall' ? 'rise' : 'rect' }
    return { ...l, at: m(l.at), dir: mirrorDir(l.dir), pulley: m(l.pulley) }
  })
  return {
    geo: { ...geo, members: geo.members.map(([a, b]) => [m(a), m(b)] as const), joints: geo.joints.map(mj), rope: geo.rope ? mj(geo.rope) : null },
    built: { loads, codes: built.codes },
  }
}

// ---------------------------------------------------------------- Szene

export function makeScene(rng: Rng, block: FreiBlock, level: number): FreiScene | null {
  const kind = rng.pick(CASES[block])
  const geo0 = geometry(rng, kind, level)
  const count = level === 1 ? (rng.chance(0.6) ? 1 : 2) : rng.pick([1, 2, 2, 2, 3])
  for (let tries = 0; tries < 25; tries++) {
    const built0 = buildLoads(rng, geo0, count)
    if (!built0) continue
    const flip = rng.chance(0.5)
    const { geo, built } = flip ? mirrorGeo(geo0, built0) : { geo: geo0, built: built0 }
    // Namen von links nach rechts (bei gleichem x von unten nach oben)
    const order = geo.joints.map((j, i) => ({ j, i })).sort((p, q) => p.j.at.x - q.j.at.x || p.j.at.y - q.j.at.y)
    const names = ['A', 'B']
    const joints = geo.joints.map((j, i) => ({ ...j, name: names[order.findIndex((o) => o.i === i)] }))
    const rope = geo.rope ? { ...geo.rope, name: 'C' } : null
    const loads = nameLoads(built.loads)
    if (!validModel(geo.members, joints, loads)) continue
    const special = rope ?? joints[geo.special]
    joints.sort((p, q) => p.name.localeCompare(q.name))
    const form = `tm-frei|${level}|${block}|${geo.tag}|${geo.shape}|${flip ? 's' : 'n'}|${[...built.codes].sort().join(',')}`
    return { shape: geo.shape, members: geo.members, joints, special, loads, caseKind: kind, form }
  }
  return null
}

// ---------------------------------------------------------------- Bilder der Szene

const pointsOf = (scene: FreiScene) => [...scene.joints, ...(scene.special.kind === 'rolle' ? [scene.special] : [])].map((j) => ({ at: j.at, name: j.name }))

// Aufgabe: Tragwerk mit Lagern und Lasten, ohne Maßketten
export function sceneFigure(scene: FreiScene): PlanarFigure {
  return {
    kind: 'planar',
    members: scene.members.map(([a, b]) => ({ a, b })),
    supports: scene.joints.map(figSupport).filter((s): s is PlanarSupport => s !== null),
    loads: scene.loads.map((l) => figLoad(l, false)),
    points: pointsOf(scene),
    dimsX: [],
    dimsY: [],
  }
}

// Freikörperbild des ganzen Teils; change: ein Anschluss anders freigeschnitten; drop: eine Last fehlt; keepAll: Lager stehen
// noch da
type Change = { readonly joint: Joint; readonly variant: Variant }

export function freeBodyFigure(scene: FreiScene, opts: { change?: Change; drop?: number; keepAll?: boolean; compact?: boolean; release?: boolean } = {}): PlanarFigure {
  const arrowsOf = (j: Joint) => (opts.change && opts.change.joint === j ? opts.change.variant.arrows : correctArrows(j))
  const kept = (j: Joint) => opts.keepAll === true || (opts.change?.joint === j && opts.change.variant.keep === true)
  const loads: PlanarLoad[] = []
  scene.loads.forEach((l, i) => {
    if (i === opts.drop) return
    if (l.kind === 'rope') {
      // das Seil über die Rolle ist durchgeschnitten: G als Last in Seilrichtung (oder wie im falschen Bild)
      const rope = scene.special
      if (kept(rope)) loads.push(figLoad(l, false))
      for (const a of arrowsOf(rope)) if (a.kind === 'force') loads.push({ kind: 'force', at: a.at, theta: a.theta, label: a.label, angle: a.given ? { ref: a.given.ref, deg: a.given.deg } : null })
      return
    }
    loads.push(figLoad(l, true))
  })
  const supports = scene.joints.filter(kept).map(figSupport).filter((s): s is PlanarSupport => s !== null)
  return {
    kind: 'planar',
    members: scene.members.map(([a, b]) => ({ a, b })),
    supports,
    loads,
    points: pointsOf(scene),
    dimsX: [],
    dimsY: [],
    reactions: scene.joints.flatMap((j) => arrowsOf(j).map(figReaction)),
    ...(opts.compact ? { compact: true } : {}),
    ...(opts.release ? { release: scene.joints.map(figSupport).filter((s): s is PlanarSupport => s !== null) } : {}),
  }
}

// Ausschnitt am Anschluss: ein Stück des Teils mit den Pfeilen (keep: das Lager steht noch da)
export function detailFigure(j: Joint, arrows: readonly FArrow[], keep: boolean): PlanarFigure {
  const u = unit(j.into)
  const len = j.inner ? 1 : 1.6
  const a = j.inner ? P(j.at.x - u.x * len, j.at.y - u.y * len) : j.at
  const b = P(j.at.x + u.x * len, j.at.y + u.y * len)
  const rope = j.kind === 'rolle'
  const support = keep && !rope ? figSupport(j) : null
  return {
    kind: 'planar',
    members: [{ a, b }],
    supports: support ? [support] : [],
    loads: rope
      ? [
          ...(keep ? [{ kind: 'rope' as const, at: j.at, pulley: j.anchor ?? j.at, theta: j.dir.theta, label: 'G', angle: j.dir.given ? { ref: j.dir.given.ref, deg: j.dir.given.deg } : null }] : []),
          ...arrows.flatMap((x): PlanarLoad[] => (x.kind === 'force' ? [{ kind: 'force', at: x.at, theta: x.theta, label: x.label, angle: x.given ? { ref: x.given.ref, deg: x.given.deg } : null }] : [])),
        ]
      : [],
    points: [{ at: j.at, name: j.name }],
    dimsX: [],
    dimsY: [],
    reactions: rope ? [] : arrows.map(figReaction),
    compact: true,
  }
}

// ---------------------------------------------------------------- Texte

// Bezeichnung des Anschlusses mit Artikel (Nominativ) und Ort
function whatOf(j: Joint, scene: FreiScene): string {
  const at = `in $${j.name}$`
  switch (scene.special === j ? scene.caseKind : j.kind) {
    case 'fest':
      return `das Festlager ${at}`
    case 'los':
      return j.tilt > 0 ? `das schräge Loslager ${at}` : `das Loslager ${at}`
    case 'losschraeg':
      return `das schräge Loslager ${at}`
    case 'einspannung':
      return `die Einspannung ${at}`
    case 'pendel':
      return `die Pendelstütze ${at}`
    case 'seil':
      return `das Seil ${at}`
    case 'feder':
      return `die Feder ${at}`
    case 'rolle':
      return `das Seil ${at}`
    case 'auflage':
      return `die glatte Auflage ${at}`
    case 'schraeg':
      return `die glatte schräge Fläche ${at}`
    case 'wand':
      return `die glatte Wand ${at}`
    case 'kontakt':
      return `die glatte Fläche ${at}`
    case 'kante':
    default:
      return `die Kante ${at}`
  }
}

const partName = (scene: FreiScene) => (scene.shape === 'winkel' ? 'Winkel' : scene.shape === 'mast' ? 'Mast' : 'Balken')

// Was der Anschluss überträgt, kurz (Text mit Formeln)
export function arrowsPhrase(j: Joint): string {
  const f = forceName(j)
  switch (j.kind) {
    case 'fest':
      return T`$F_{${j.name}x}$ und $F_{${j.name}y}$`
    case 'einspannung':
      return T`$F_{${j.name}x}$, $F_{${j.name}y}$ und $M_${j.name}$`
    case 'los':
      return `$${f}$ senkrecht zur Gleitfläche`
    case 'pendel':
      return `$${f}$ längs der Pendelstütze`
    case 'seil':
      return `$${f}$ längs des Seils (Zug)`
    case 'feder':
      return `$${f}$ längs der Feder`
    case 'kontakt':
      return `$${f}$ senkrecht zur Fläche (Druck)`
    case 'kante':
      return `$${f}$ senkrecht zum Balken (Druck)`
    case 'rolle':
      return `$${f}$ in Seilrichtung, zur Rolle hin`
  }
}

// Warum die richtige Antwort stimmt
function ruleText(j: Joint, scene: FreiScene): string {
  const n = j.name
  const f = forceName(j)
  const part = partName(scene)
  switch (j.kind) {
    case 'fest':
      return T`Das Festlager verhindert jedes Verschieben, aber nicht das Drehen. Es überträgt eine Kraft in beliebiger Richtung, im Freikörperbild als zwei Kräfte $F_{${n}x}$ und $F_{${n}y}$ in Achsrichtung, aber kein Moment (Wertigkeit 2).`
    case 'einspannung':
      return T`Die Einspannung verhindert das Verschieben und das Drehen. Sie überträgt zwei Kräfte $F_{${n}x}$, $F_{${n}y}$ und das Einspannmoment $M_${n}$ (Wertigkeit 3).`
    case 'los':
      return j.tilt > 0
        ? `Das Loslager verhindert nur das Verschieben senkrecht zu seiner Gleitfläche. Die Fläche ist um $${j.tilt}^\\circ$ gegen die Waagrechte geneigt, also ist die Kraft $${f}$ um $${j.tilt}^\\circ$ gegen die Senkrechte gekippt (Wertigkeit 1). Ihre Richtung auf der Wirkungslinie darf man frei annehmen.`
        : `Das Loslager verhindert nur das Verschieben senkrecht zu seiner Gleitfläche. Es überträgt eine Kraft $${f}$ senkrecht dazu, kein Moment und nichts längs der Fläche (Wertigkeit 1). Ihre Richtung darf man frei annehmen.`
    case 'pendel':
      return `Eine Pendelstütze ist ein Stab mit zwei Gelenken. Sie überträgt nur eine Kraft $${f}$ längs der Verbindungslinie ihrer Gelenke, Zug oder Druck (Wertigkeit 1). Man setzt sie als Zug an: $${f}$ zeigt vom ${part} weg.`
    case 'seil':
      return `Ein Seil kann nur ziehen. Es überträgt eine Kraft $${f}$ längs des Seils, vom ${part} weg zur Aufhängung hin (Wertigkeit 1).`
    case 'feder':
      return `Eine Feder überträgt eine Kraft $${f}$ längs ihrer Achse, Zug oder Druck (Wertigkeit 1). Man setzt sie wie eine Pendelstütze als Zug an.`
    case 'rolle':
      return `Die feste Rolle lenkt das Seil nur um. Schneidest du das Seil in $${n}$ durch, zieht es dort mit $${f}$ am ${part}, aber in Richtung des Seils zur Rolle hin, nicht senkrecht nach unten.`
    case 'kontakt':
      return j.surface === 'wall'
        ? `Die glatte Wand drückt senkrecht zu ihrer Fläche gegen den ${part}, also waagrecht. Wie schräg der ${part} steht, spielt keine Rolle: Liegt eine Ecke an einer Fläche an, steht die Kraft senkrecht zur Fläche. Und sie kann nur drücken (Wertigkeit 1).`
        : j.surface === 'slope'
          ? `An einer glatten Fläche gibt es keine Reibung: Die Kraft $${f}$ steht senkrecht zur Fläche, also um $${j.tilt}^\\circ$ gegen die Senkrechte gekippt. Sie kann nur drücken, der ${part} könnte abheben (Wertigkeit 1).`
          : `An einer glatten Fläche gibt es keine Reibung: Die Kraft $${f}$ steht senkrecht zur Fläche, und sie kann nur drücken, der ${part} könnte abheben (Wertigkeit 1).`
    case 'kante':
      return `Liegt der ${part} auf einer Kante, steht die Kraft $${f}$ senkrecht zum ${part}: Jetzt ist der ${part} die Berührfläche. Sie drückt von der Kante gegen den ${part} (Wertigkeit 1).`
  }
}

const HINT: Readonly<Record<FreiBlock, string>> = {
  lagerarten: 'Überlege, welche Bewegungen das Lager verhindert: In diese Richtungen überträgt es Kräfte, und ein Moment nur, wenn es das Drehen verhindert.',
  seilefedern: 'Ein Seil kann nur ziehen, und zwar in seiner eigenen Richtung. Eine Feder überträgt eine Kraft längs ihrer Achse.',
  kontakt: 'An einer glatten Fläche gibt es keine Reibung: nur eine Kraft senkrecht zur Berührfläche, und sie drückt.',
}

// Pfeile in Worten (für Vorlesehilfen und den Lösungsweg)
function dirWord(theta: number): string {
  const t = ((Math.round(theta) % 360) + 360) % 360
  if (t === 0) return 'nach rechts'
  if (t === 90) return 'nach oben'
  if (t === 180) return 'nach links'
  if (t === 270) return 'nach unten'
  const u = unit(t)
  return `schräg nach ${u.y > 0 ? 'oben' : 'unten'} ${u.x > 0 ? 'rechts' : 'links'}`
}

function describe(arrows: readonly FArrow[], keep: boolean): string {
  const parts = arrows.map((a) => (a.kind === 'moment' ? `$${a.label}$` : `$${a.label}$ ${dirWord(a.theta)}`))
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}` : parts[0]
  return keep ? `${list}, das Lager ist noch eingezeichnet` : list
}

// ---------------------------------------------------------------- Schritte

const choice = (id: string, content: string, correct: boolean, figure: PlanarFigure, rule?: string): Choice =>
  rule ? { id, content, correct, statics: figure, errorRuleId: rule, whyWrong: mechErrorRule(rule).why } : { id, content, correct, statics: figure }

type Cand = { readonly content: string; readonly figure: PlanarFigure; readonly rule: string; readonly key: string }

// drei falsche Bilder: erst verschiedene Fehler (first zuerst), dann die übrigen
function pickWrongs(rng: Rng, cands: readonly Cand[], first: readonly Cand[] = []): Cand[] {
  const out: Cand[] = []
  const rules = new Set<string>()
  const keys = new Set<string>()
  const take = (c: Cand) => {
    out.push(c)
    rules.add(c.rule)
    keys.add(c.key)
  }
  const pool = rng.shuffle(cands)
  if (first.length > 0) take(rng.pick(first))
  for (const c of pool) if (out.length < 3 && !rules.has(c.rule) && !keys.has(c.key)) take(c)
  for (const c of pool) if (out.length < 3 && !keys.has(c.key)) take(c)
  return out
}

const CARD_FREI = 'tm-freischneiden'
const CARD_WERT = 'tm-wertigkeit'
const CARD_GLATT = 'tm-glatt'
const CARD_ROLLE = 'tm-rolle'

const cardsOf = (j: Joint) => (j.kind === 'kontakt' || j.kind === 'kante' ? [CARD_GLATT] : j.kind === 'rolle' ? [CARD_ROLLE] : [CARD_WERT])

function detailStep(rng: Rng, scene: FreiScene, block: FreiBlock, level: number): GuidedStep {
  const j = scene.special
  const right = correctArrows(j)
  const cands: Cand[] = wrongVariants(j).map((v) => ({ content: describe(v.arrows, v.keep ?? false), figure: detailFigure(j, v.arrows, v.keep ?? false), rule: v.rule, key: jointKey(j, v.arrows, v.keep ?? false) }))
  const wrongs = pickWrongs(rng, cands)
  const what = whatOf(j, scene)
  const choices = rng.shuffle([choice('richtig', describe(right, false), true, detailFigure(j, right, false)), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  const rope = j.kind === 'rolle'
  return {
    id: 'kraefte',
    title: `Freischneiden in $${j.name}$`,
    question: rope ? `Welche Kraft übt ${what} auf den ${partName(scene)} aus?` : `Welche Kräfte überträgt ${what} auf den ${partName(scene)}?`,
    choices,
    hint: HINT[block],
    explanation: { detailed: ruleText(j, scene), short: `${capital(what)}: ${arrowsPhrase(j)}.` },
    established: [T`\text{${j.name}: }${right.map((a) => a.label).join(',\\ ')}`],
    cards: level === 1 ? cardsOf(j) : [...cardsOf(j), CARD_FREI],
  }
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// Falsche Wertigkeit: ein eigener Fehler, dessen Text erklärt, wie man zählt, ohne die Zahl zu verraten
const VALENCE_RULE = 'tm-frei-wertigkeit'
const VALENCE_WORD = ['', 'einwertig', 'zweiwertig', 'dreiwertig']

function valenceStep(rng: Rng, scene: FreiScene): GuidedStep {
  const j = scene.special
  const v = valence(j.kind)
  const what = whatOf(j, scene)
  const choices: Choice[] = rng.shuffle(
    [1, 2, 3].map((k) =>
      k === v
        ? { id: 'richtig', content: `${k} (${VALENCE_WORD[k]})`, correct: true }
        : { id: `falsch-${k}`, content: `${k} (${VALENCE_WORD[k]})`, correct: false, errorRuleId: VALENCE_RULE, whyWrong: mechErrorRule(VALENCE_RULE).why },
    ),
  )
  const count = v === 1 ? 'eine Größe' : v === 2 ? 'zwei Größen' : 'drei Größen'
  return {
    id: 'wertigkeit',
    title: 'Wertigkeit',
    question: `Welche Wertigkeit hat ${what}?`,
    choices,
    hint: 'Die Wertigkeit ist die Zahl der Größen, die das Lager überträgt: Kräfte und Momente zusammen.',
    explanation: { detailed: `${capital(what)} überträgt ${count}: ${arrowsPhrase(j)}. Die Wertigkeit ist ${v}.`, short: `Wertigkeit ${v}` },
    established: [T`\text{Wertigkeit } ${v}`],
    cards: [CARD_WERT],
  }
}

function sceneKey(scene: FreiScene, change?: Change, drop?: number, keepAll = false): string {
  const joints = [...scene.joints, ...(scene.special.kind === 'rolle' ? [scene.special] : [])].map((j) =>
    change && change.joint === j ? jointKey(j, change.variant.arrows, change.variant.keep ?? false) : jointKey(j, correctArrows(j), false),
  )
  return `${joints.join(';')}|${drop ?? '-'}|${keepAll ? 'K' : ''}`
}

// Was ein ganzes Freikörperbild zeigt, für alle Antworten gleich neutral beschrieben (Vorlesehilfen): Pfeile je Punkt,
// Lasten, Lager noch da
function describeWhole(scene: FreiScene, opts: { change?: Change; drop?: number; keepAll?: boolean }): string {
  const all = [...scene.joints, ...(scene.special.kind === 'rolle' ? [scene.special] : [])]
  const at = all.map((j) => {
    const v = opts.change && opts.change.joint === j ? opts.change.variant : null
    return `in $${j.name}$ ${describe(v ? v.arrows : correctArrows(j), v?.keep ?? false)}`
  })
  const loads = scene.loads.filter((l, i) => i !== opts.drop && l.kind !== 'rope').map((l) => `$${l.name}$`)
  const kept = opts.keepAll ? ', die Lager sind noch eingezeichnet' : ''
  return `Freikörperbild: ${at.join('; ')}; Lasten ${loads.length > 0 ? loads.join(', ') : 'keine'}${kept}`
}

function wholeStep(rng: Rng, scene: FreiScene): GuidedStep {
  const all = [...scene.joints, ...(scene.special.kind === 'rolle' ? [scene.special] : [])]
  const variantCands = (j: Joint): Cand[] =>
    wrongVariants(j)
      .filter((v) => !v.keep)
      .map((v) => ({ content: describeWhole(scene, { change: { joint: j, variant: v } }), figure: freeBodyFigure(scene, { change: { joint: j, variant: v }, compact: true }), rule: v.rule, key: sceneKey(scene, { joint: j, variant: v }) }))
  const special = variantCands(scene.special)
  const others: Cand[] = all.filter((j) => j !== scene.special).flatMap(variantCands)
  scene.loads.forEach((l, i) => {
    if (l.kind === 'rope') return
    others.push({ content: describeWhole(scene, { drop: i }), figure: freeBodyFigure(scene, { drop: i, compact: true }), rule: 'tm-frei-vergessen', key: sceneKey(scene, undefined, i) })
  })
  others.push({ content: describeWhole(scene, { keepAll: true }), figure: freeBodyFigure(scene, { keepAll: true, compact: true }), rule: 'tm-frei-lager-bleibt', key: sceneKey(scene, undefined, undefined, true) })
  const wrongs = pickWrongs(rng, [...special, ...others], special)
  const part = partName(scene)
  const list = all.map((j) => `${arrowsPhrase(j)} in $${j.name}$`)
  const listText = list.length > 1 ? `${list.slice(0, -1).join(', ')} und ${list.at(-1)}` : list[0]
  const unknowns = scene.joints.reduce((s, j) => s + valence(j.kind), 0)
  const choices = rng.shuffle([choice('richtig', describeWhole(scene, {}), true, freeBodyFigure(scene, { compact: true })), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  return {
    id: 'bild',
    title: 'Freikörperbild',
    question: `Welches Freikörperbild des ganzen ${part}s ist richtig?`,
    choices,
    // ganze Freikörperbilder untereinander, am Handy wären sie nebeneinander zu klein
    pictureColumns: 1,
    hint: 'Prüfe jedes Lager einzeln: Ist es entfernt und durch genau seine Kräfte ersetzt? Und sind alle Lasten noch da?',
    explanation: {
      detailed: `Im Freikörperbild ist der ${part} von allen Lagern gelöst. An ihrer Stelle stehen ihre Kräfte: ${listText}. Die Lasten bleiben, wie sie sind. Zusammen ${unknowns === 3 ? 'drei' : unknowns} Unbekannte, so viele wie Gleichgewichtsbedingungen.`,
      short: `${listText}, alle Lasten`,
    },
    established: [T`${all.flatMap((j) => correctArrows(j).filter((a) => j.kind !== 'rolle' || a.kind === 'force').map((a) => a.label)).join(',\\ ')}`],
    cards: [CARD_FREI],
  }
}

// ---------------------------------------------------------------- Aufgabe

export type FreiTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly scene: FreiScene
  readonly blocks: readonly FreiBlock[]
  readonly form: string
}

// Lager in Worten (Hinweis unter der Aufgabe), ohne Artikel: „Festlager in $A$, Pendelstütze in $B$.“
function noteOf(scene: FreiScene): string {
  const parts = scene.joints.map((j) => whatOf(j, scene).replace(/^(das|die|der) /, ''))
  const rope = scene.special.kind === 'rolle' ? [`in $${scene.special.name}$ ein Seil über eine feste Rolle mit dem Gewicht $G$`] : []
  const all = [...parts, ...rope]
  const glatt = scene.joints.some((j) => j.kind === 'kontakt' || j.kind === 'kante') ? ' Die Flächen sind glatt (ohne Reibung).' : ''
  return `${capital(all.join(', '))}.${glatt}`
}

function assemble(ref: TaskRef, block: FreiBlock, scene: FreiScene, rng: Rng): FreiTask {
  const j = scene.special
  const steps: GuidedStep[] = [detailStep(rng, scene, block, ref.level)]
  if (ref.level === 1 && j.kind !== 'rolle') steps.push(valenceStep(rng, scene))
  if (ref.level >= 2) steps.push(wholeStep(rng, scene))
  const all = [...scene.joints, ...(j.kind === 'rolle' ? [j] : [])]
  const list = all.map((x) => `${arrowsPhrase(x)} in $${x.name}$`)
  return {
    ref,
    instruction: ref.level === 1 ? `Schneide den ${partName(scene)} in $${j.name}$ frei` : `Schneide den ${partName(scene)} frei`,
    note: noteOf(scene),
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: ref.level === 1 ? (j.kind === 'rolle' ? `Kraft des Seils in $${j.name}$` : `Kräfte in $${j.name}$`) : 'Freikörperbild',
    resultText: ref.level === 1 ? `${arrowsPhrase(j)}${j.kind === 'rolle' ? '' : `, Wertigkeit ${valence(j.kind)}`}` : list.join(', '),
    statics: sceneFigure(scene),
    resultStatics: freeBodyFigure(scene, { release: true }),
    scene,
    blocks: [block],
    form: scene.form,
  }
}

const cache = new Map<string, FreiTask>()

export function freiTaskBlock(ref: TaskRef): FreiBlock {
  const sb = seedBlock(ref.seed)
  return sb && isFreiBlock(sb.block) ? sb.block : FREI_BLOCK_IDS[ref.seed % FREI_BLOCK_IDS.length]
}

export function buildFreiTask(ref: TaskRef): FreiTask {
  const k = `${ref.level}:${ref.seed}`
  const hit = cache.get(k)
  if (hit) return hit
  const block = freiTaskBlock(ref)
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  for (let g = 0; g < 60; g++) {
    const rng = createRng(`tm-frei:${ref.level}:${block}:${s}:${g}`)
    const scene = makeScene(rng, block, ref.level)
    if (!scene) continue
    const task = assemble(ref, block, scene, rng)
    if (task.steps.some((st) => st.choices.length < 3)) continue
    if (cache.size > 200) cache.clear()
    cache.set(k, task)
    return task
  }
  throw new Error(`Keine Aufgabe zum Freischneiden für ${k}`)
}

export const freiTaskBlocks = (ref: TaskRef): readonly FreiBlock[] => [freiTaskBlock(ref)]

