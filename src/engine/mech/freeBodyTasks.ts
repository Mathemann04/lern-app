import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { mechErrorRule } from './errorRules.ts'
import { type FArrow, type Joint, type JointKind, type Slip, type Variant, correctArrows, figLoad, figReaction, figSupport, forceName, jointKey, singleSlips, validModel, valence, wrongVariants } from './freeBody.ts'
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

export type CaseKind = 'fest' | 'los' | 'losschraeg' | 'einspannung' | 'pendel' | 'seil' | 'feder' | 'rolle' | 'auflage' | 'schraeg' | 'wand' | 'kante'

const CASES: Readonly<Record<FreiBlock, readonly CaseKind[]>> = {
  lagerarten: ['fest', 'los', 'losschraeg', 'einspannung', 'pendel'],
  seilefedern: ['seil', 'feder', 'rolle'],
  kontakt: ['auflage', 'schraeg', 'wand', 'kante'],
}

export type Shape = 'balken' | 'winkel' | 'mast' | 'schraeg'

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
  // alle Lager (mit Namen); das Seil über die Rolle ist kein Lager, sondern rope (mit Namen, sonst null)
  readonly joints: readonly Joint[]
  readonly rope: Joint | null
  // der besondere Anschluss (Stufen 1 und 2: der des Bausteins; Stufe 3: der mit dem falschen Pfeil)
  readonly special: Joint
  readonly loads: readonly PLoad[]
  readonly caseKind: CaseKind
  // Bausteine der Aufgabe (Stufe 3 auch zwei)
  readonly blocks: readonly FreiBlock[]
  // Stufe 3: der typische Fehler im Freikörperbild zum Prüfen (genau ein falscher Pfeil am besonderen Anschluss)
  readonly slip?: Slip
  readonly form: string
  // Name des Teils mit Geschlecht (Schritt 2d-1: echte Dinge wie „die Leiter“, „das Brett“); ohne Angabe nach der Gestalt
  readonly noun?: Noun
}

export type Noun = { readonly word: string; readonly genus: 'm' | 'f' | 'n'; readonly genitive: string }
const NOUN_OF: Readonly<Record<Shape, Noun>> = {
  balken: { word: 'Balken', genus: 'm', genitive: 'Balkens' },
  schraeg: { word: 'Balken', genus: 'm', genitive: 'Balkens' },
  winkel: { word: 'Winkel', genus: 'm', genitive: 'Winkels' },
  mast: { word: 'Mast', genus: 'm', genitive: 'Masts' },
}
export const partNoun = (scene: FreiScene): Noun => scene.noun ?? NOUN_OF[scene.shape]
// Artikel und Fall: der/den Balken, die Leiter, das Brett; vom, zum, am zusammengezogen
const fem = (n: Noun) => n.genus === 'f'
export const derN = (n: Noun) => `${fem(n) ? 'die' : n.genus === 'n' ? 'das' : 'der'} ${n.word}`
export const denN = (n: Noun) => `${fem(n) ? 'die' : n.genus === 'n' ? 'das' : 'den'} ${n.word}`
export const vomN = (n: Noun) => (fem(n) ? `von der ${n.word}` : `vom ${n.word}`)
export const zumN = (n: Noun) => (fem(n) ? `zur ${n.word}` : `zum ${n.word}`)
export const amN = (n: Noun) => (fem(n) ? `an der ${n.word}` : `am ${n.word}`)
// Genitiv, wahlweise mit Adjektiv: „des ganzen Balkens“, „der ganzen Leiter“
export const desN = (n: Noun, adj = '') => (fem(n) ? `der ${adj ? `${adj}en ` : ''}${n.word}` : `des ${adj ? `${adj}en ` : ''}${n.genitive}`)

// alle Anschlüsse: Lager und das Seil über die Rolle
export const allOf = (scene: FreiScene): readonly Joint[] => (scene.rope ? [...scene.joints, scene.rope] : scene.joints)

const T = String.raw
export const P = (x: number, y: number): Pt => ({ x: Math.round(x * 1e6) / 1e6, y: Math.round(y * 1e6) / 1e6 })
export const add = (p: Pt, theta: number, len: number): Pt => {
  const u = unit(theta)
  return P(p.x + u.x * len, p.y + u.y * len)
}

export function jointOf(kind: JointKind, at: Pt, dir: Direction, into: number, inner: boolean, extra: Partial<Joint> = {}): Joint {
  return { kind, name: '', at, dir, tilt: 0, into, inner, ...extra }
}

// schräge Richtung: Winkel zur Waagrechten (h) oder Senkrechten (v), sx/sy die Vorzeichen der Anteile
export function slanted(rng: Rng, sx: 1 | -1, sy: 1 | -1): { dir: Direction; tag: string } {
  const ref = rng.chance(0.5) ? 'h' : 'v'
  const deg = rng.pick([30, 45, 60])
  return { dir: angledDir(ref, deg, sx, sy), tag: `${ref}${deg}${sx > 0 ? 'r' : 'l'}` }
}

// Pendelstütze bzw. Feder nach unten, Seil bzw. Feder nach oben: senkrecht oder schräg
// (nach oben immer nach außen: über dem Teil stehen die Lasten)
export function strut(rng: Rng, sy: 1 | -1, outward: 1 | -1, vertical: number): { dir: Direction; tag: string } {
  if (rng.chance(vertical)) return { dir: axisDir(sy > 0 ? 90 : 270), tag: sy > 0 ? 'auf' : 'ab' }
  const s = slanted(rng, sy > 0 || rng.chance(0.6) ? outward : outward > 0 ? -1 : 1, sy)
  return { dir: s.dir, tag: `${sy > 0 ? 'auf' : 'ab'}${s.tag}` }
}

// Der besondere Anschluss am Punkt at (ins Teil hinein: into)
export function specialJoint(rng: Rng, kind: CaseKind, at: Pt, into: number, inner: boolean, outward: 1 | -1): { joint: Joint; tag: string } {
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

// Stufe 3 (Schritt 2b-1): first = Art der ersten Last (G beim schrägen Balken), busy = weitere belegte Stellen (Gewicht in der
// Mitte), ups = Stellen mit einem Seil nach oben mitten auf dem Teil (dort keine Last), wide = schräge Kräfte mit 1,5 m
// Abstand zu anderen Lasten (ihr Pfeil reicht seitlich über die Nachbarn); ohne Angaben wie in Schritt 2a
type LoadExtras = { readonly first?: string; readonly busy?: readonly Pt[]; readonly ups?: readonly number[]; readonly wide?: boolean }

function buildLoads(rng: Rng, geo: Geo, count: number, extras: LoadExtras = {}): Built | null {
  const loads: PLoad[] = []
  const codes: string[] = []
  const busyPts: Pt[] = geo.joints.map((j) => j.at)
  if (geo.rope) busyPts.push(geo.rope.at)
  if (extras.busy) busyPts.push(...extras.busy)
  // waagrechtes Teil (Balken oder Arm des Winkels) und senkrechtes Teil (Mast oder Stiel)
  const horiz = geo.members.find(([a, b]) => a.y === b.y && a.x !== b.x)
  const vert = geo.members.find(([a, b]) => a.x === b.x && a.y !== b.y)
  const slope = geo.shape === 'schraeg' ? geo.members[0] : null
  const used: number[] = []
  // Stellen schräger Kräfte (nur mit extras.wide beachtet)
  const slants: number[] = []
  const farFromSlants = (a: number, b: number) => !extras.wide || slants.every((x) => x <= a - 1.5 || x >= b + 1.5)
  for (let i = 0; i < count; i++) {
    const options: string[] = []
    if (horiz) options.push('F', 'Fs', 'M', 'q')
    if (vert) options.push('H', 'M')
    if (vert && !horiz) options.push('Fs')
    if (slope) options.push('G', 'F', 'F', 'M')
    let kind = i === 0 && extras.first ? extras.first : rng.pick(options)
    if (kind === 'q' && codes.some((c) => c.startsWith('q'))) kind = 'F'
    if (kind === 'G' && codes.includes('G')) kind = 'F'
    if (horiz && (kind === 'F' || kind === 'Fs' || kind === 'M' || kind === 'q') && !(kind === 'M' && vert && rng.chance(0.4))) {
      const y = horiz[0].y
      const x1 = Math.min(horiz[0].x, horiz[1].x)
      const x2 = Math.max(horiz[0].x, horiz[1].x)
      const busy = [...busyPts.filter((p) => Math.abs(p.y - y) < 1e-9).map((p) => p.x), ...used]
      // nichts zu nah am Seil über die Rolle (es läuft schräg nach oben) und an der Ecke des Winkels
      const ropeXs = [...(geo.rope ? [geo.rope.at.x] : []), ...(extras.ups ?? [])]
      const clear = (a: number, b: number) => ropeXs.every((ropeX) => b <= ropeX - 1.25 || a >= ropeX + 1.25)
      if (kind === 'q') {
        const len = rng.pick([1.5, 2, 2.5, 3])
        const starts = spots(x1, x2 - len, []).filter((s) => busy.every((b) => b <= s - 0.25 || b >= s + len + 0.25) && clear(s, s + len) && farFromSlants(s, s + len))
        if (starts.length === 0) return null
        const s = rng.pick(starts)
        const shape = rng.pick(['rect', 'rect', 'rise', 'fall'] as const)
        loads.push({ kind: 'line', name: 'q_0', x1: s, x2: s + len, y, q0: rng.pick([1, 2]), shape })
        codes.push(`q${shape}`)
        for (let x = s; x <= s + len + 1e-9; x += 0.5) used.push(x)
        continue
      }
      const corner = vert ? [vert[0].x] : []
      const free = spots(x1, x2, [...busy, ...corner], kind === 'Fs' ? (extras.wide ? 1.5 : 1) : 0.75).filter((x) => clear(x, x) && farFromSlants(x, x))
      if (free.length === 0) return null
      const x = rng.pick(free)
      used.push(x)
      if (kind === 'Fs') slants.push(x)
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
export function nameLoads(loads: readonly PLoad[]): PLoad[] {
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

export const mirrorTheta = (t: number) => (((180 - t) % 360) + 360) % 360
export const mirrorDir = (d: Direction): Direction => ({ theta: mirrorTheta(d.theta), given: d.given })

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

// Liegt eine schräge Kraft näher als 1,5 m an einer anderen Last auf derselben Höhe? Ihr Pfeil reicht seitlich über die
// Nachbarn und kreuzte sie im Bild (Stufe 3 hält den Abstand schon beim Setzen, `wide`)
export function crowded(loads: readonly PLoad[]): boolean {
  return loads.some(
    (l) =>
      l.kind === 'force' &&
      l.dir.given !== null &&
      loads.some((o) => {
        if (o === l || o.kind === 'rope') return false
        if (o.kind === 'line') return Math.abs(o.y - l.at.y) < 1e-9 && o.x1 < l.at.x + 1.5 - 1e-9 && o.x2 > l.at.x - 1.5 + 1e-9
        return Math.abs(o.at.y - l.at.y) < 1e-9 && Math.abs(o.at.x - l.at.x) < 1.5 - 1e-9
      }),
  )
}

export function makeScene(rng: Rng, block: FreiBlock, level: number): FreiScene | null {
  const kind = rng.pick(CASES[block])
  const geo0 = geometry(rng, kind, level)
  const count = level === 1 ? (rng.chance(0.6) ? 1 : 2) : rng.pick([1, 2, 2, 2, 3])
  for (let tries = 0; tries < 25; tries++) {
    const built0 = buildLoads(rng, geo0, count)
    if (!built0) continue
    // seit Schritt 2c-1 auch in den Stufen 1 und 2 (nur diese Nummern bekommen eine andere Aufgabe)
    if (crowded(built0.loads)) continue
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
    return { shape: geo.shape, members: geo.members, joints, rope, special, loads, caseKind: kind, blocks: [block], form }
  }
  return null
}

// ---------------------------------------------------------------- Stufe 3 (Schritt 2b-1): Anschlüsse kombiniert

// Baustein eines Anschlusses, wenn er ein besonderer ist (ein Festlager als Partner zählt nicht)
export const BLOCK_OF: Readonly<Record<CaseKind, FreiBlock>> = {
  fest: 'lagerarten',
  los: 'lagerarten',
  losschraeg: 'lagerarten',
  einspannung: 'lagerarten',
  pendel: 'lagerarten',
  seil: 'seilefedern',
  feder: 'seilefedern',
  rolle: 'seilefedern',
  auflage: 'kontakt',
  schraeg: 'kontakt',
  wand: 'kontakt',
  kante: 'kontakt',
}

// Gestalt der Stufe 3: Teile, Lager, besondere Anschlüsse (Nummern in joints, -1 = Seil über die Rolle), Gewicht des Teils
// (nur ohne Seil über die Rolle, dort heißt das Gewicht G), Zahl weiterer Lasten
type Geo3 = Geo & {
  readonly plan: string
  readonly specials: readonly number[]
  readonly weight: Pt | null
  readonly extra: readonly [number, number]
}

// Seil über eine feste Rolle am Punkt at, schräg nach oben zur Seite side (weg vom zweiten Lager)
function ropeAt(rng: Rng, at: Pt, side: 1 | -1): { joint: Joint; tag: string } {
  const up = strut(rng, 1, side, 0)
  return { joint: jointOf('rolle', at, up.dir, 0, true, { anchor: add(at, up.dir.theta, 2.2) }), tag: `rolle${up.tag}` }
}

// Festlager in A und ein besonderer Anschluss am anderen Ende (Balken oder Winkel), wahlweise dazu ein Seil über eine Rolle
function geo3Fest(rng: Rng, kind: CaseKind, withRope: boolean, winkel: boolean): Geo3 {
  if (winkel) {
    const h = rng.pick([2, 3])
    const L = rng.pick([3, 4, 5])
    const members = [
      [P(0, 0), P(0, h)],
      [P(0, h), P(L, h)],
    ] as const
    const sp = specialJoint(rng, kind, P(L, h), 180, false, 1)
    const a = jointOf('fest', P(0, 0), axisDir(90), 90, false)
    const r = withRope ? ropeAt(rng, P(rng.pick([1, 1.5, 2].filter((c) => c <= L - 1.5)), h), -1) : null
    return { plan: withRope ? 'x-rolle' : 'x', shape: 'winkel', members, joints: [a, sp.joint], special: 1, specials: r ? [1, -1] : [1], rope: r?.joint ?? null, tag: `${sp.tag}${r?.tag ?? ''}`, weight: null, extra: r ? [0, 1] : [2, 3] }
  }
  const L = rng.pick([4, 5, 6])
  const members = [[P(0, 0), P(L, 0)]] as const
  // inneres Lager mit Kragarm nur ohne Seil über die Rolle (sonst bliebe für das Seil kein Platz)
  const inner = !withRope && (kind === 'pendel' || kind === 'auflage') && rng.chance(0.35)
  const x = inner ? L - rng.pick([1, 1.5]) : L
  const sp = specialJoint(rng, kind, P(x, 0), 180, inner, 1)
  const a = jointOf('fest', P(0, 0), axisDir(90), 0, false)
  const r = withRope ? ropeAt(rng, P(rng.pick([1.5, 2, 2.5].filter((c) => c <= x - 1.5)), 0), -1) : null
  const weight = !r && rng.chance(0.5) ? P(L / 2, 0) : null
  return {
    plan: r ? 'x-rolle' : 'x',
    shape: 'balken',
    members,
    joints: [a, sp.joint],
    special: 1,
    specials: r ? [1, -1] : [1],
    rope: r?.joint ?? null,
    tag: `${sp.tag}${inner ? 'innen' : ''}${r?.tag ?? ''}`,
    weight,
    extra: r ? [0, 2] : weight ? [1, 2] : [2, 3],
  }
}

// Balken auf drei einwertigen Anschlüssen: links waagrecht, rechts schräg, dazwischen eine Pendelstütze oder ein Seil
function geo3Drei(rng: Rng, left: 'los' | 'auflage', right: 'losschraeg' | 'schraeg', mid: 'pendel' | 'seil'): Geo3 {
  const L = rng.pick([4, 5, 6])
  const members = [[P(0, 0), P(L, 0)]] as const
  const a = specialJoint(rng, left, P(0, 0), 0, false, -1)
  // in der Mitte des Balkens, schräg zum ferneren Ende hin (sonst läge das andere Ende der Stütze unter dem Lager am Rand)
  const xm = rng.pick(spots(2, L - 2, []))
  const m = specialJoint(rng, mid, P(xm, 0), 180, true, xm < L / 2 ? 1 : xm > L / 2 ? -1 : rng.chance(0.5) ? 1 : -1)
  const b = specialJoint(rng, right, P(L, 0), 180, false, 1)
  const weight = rng.chance(0.4) && Math.abs(xm - L / 2) > 0.9 ? P(L / 2, 0) : null
  return { plan: 'drei', shape: 'balken', members, joints: [a.joint, m.joint, b.joint], special: 1, specials: [0, 1, 2], rope: null, tag: `${a.tag}${m.tag}${xm}${b.tag}`, weight, extra: [1, 2] }
}

// schräger Balken mit Gewicht: Festlager am Boden, oben an einer glatten Wand oder auf einer Kante
function geo3Leiter(rng: Rng, kind: 'wand' | 'kante'): Geo3 {
  const g = geoSchraeg(rng, kind)
  return { ...g, plan: 'leiter', specials: [1], weight: null, extra: [0, 1] }
}

type Plan3 = { readonly weight: number; readonly make: (rng: Rng) => Geo3 }

// Gestalten je Hauptbaustein; jede enthält einen Anschluss dieses Bausteins, manche einen zweiten Baustein. Keine Einspannung:
// Ihre typischen Fehler fehlen etwas (Moment, Kraft), es gäbe keinen falschen Pfeil zum Antippen
const PLANS3: Readonly<Record<FreiBlock, readonly Plan3[]>> = {
  lagerarten: [
    { weight: 3, make: (rng) => geo3Fest(rng, rng.pick(['losschraeg', 'pendel'] as const), false, rng.chance(0.35)) },
    { weight: 3, make: (rng) => geo3Fest(rng, rng.pick(['losschraeg', 'pendel'] as const), true, rng.chance(0.3)) },
    { weight: 2, make: (rng) => geo3Drei(rng, 'los', 'losschraeg', 'pendel') },
    { weight: 1, make: (rng) => geo3Drei(rng, 'los', 'losschraeg', 'seil') },
    { weight: 1, make: (rng) => geo3Drei(rng, 'auflage', 'schraeg', 'pendel') },
  ],
  seilefedern: [
    { weight: 3, make: (rng) => geo3Fest(rng, 'seil', true, false) },
    { weight: 2, make: (rng) => geo3Fest(rng, 'feder', true, rng.chance(0.4)) },
    { weight: 1, make: (rng) => geo3Fest(rng, rng.pick(['seil', 'feder'] as const), false, false) },
    { weight: 2, make: (rng) => geo3Fest(rng, rng.pick(['losschraeg', 'pendel'] as const), true, rng.chance(0.3)) },
    { weight: 2, make: (rng) => geo3Drei(rng, 'auflage', 'schraeg', 'seil') },
    { weight: 1, make: (rng) => geo3Drei(rng, 'los', 'losschraeg', 'seil') },
    { weight: 1, make: (rng) => geo3Fest(rng, 'schraeg', true, false) },
  ],
  kontakt: [
    { weight: 3, make: (rng) => geo3Leiter(rng, rng.pick(['wand', 'kante'] as const)) },
    { weight: 2, make: (rng) => geo3Fest(rng, rng.pick(['schraeg', 'auflage'] as const), false, false) },
    { weight: 2, make: (rng) => geo3Drei(rng, 'auflage', 'schraeg', 'seil') },
    { weight: 1, make: (rng) => geo3Drei(rng, 'auflage', 'schraeg', 'pendel') },
    { weight: 2, make: (rng) => geo3Fest(rng, 'schraeg', true, false) },
  ],
}

export function weighted<X extends { readonly weight: number }>(rng: Rng, xs: readonly X[]): X {
  let r = rng.next() * xs.reduce((s, x) => s + x.weight, 0)
  for (const x of xs) {
    r -= x.weight
    if (r < 0) return x
  }
  return xs[xs.length - 1]
}

// Bausteine einer Szene der Stufe 3 in der Reihenfolge der Tätigkeit
function blocksOf(joints: readonly Joint[], specials: readonly number[]): FreiBlock[] {
  const set = new Set(specials.map((i) => (i < 0 ? BLOCK_OF.rolle : BLOCK_OF[caseOf(joints[i])])))
  return FREI_BLOCK_IDS.filter((b) => set.has(b))
}

// Läge der Pfeil an einem Punkt mitten auf einem Teil längs dieses Teils? Im Bild läge er auf dem Teil (nicht zu sehen und
// nicht anzutippen), darum ist er nie der falsche
function alongPart(members: readonly (readonly [Pt, Pt])[], j: Joint, a: FArrow): boolean {
  if (a.kind !== 'force' || !j.inner) return false
  return members.some(([p, q]) => {
    const len = Math.hypot(q.x - p.x, q.y - p.y)
    const cross = ((q.x - p.x) * (j.at.y - p.y) - (q.y - p.y) * (j.at.x - p.x)) / len
    if (Math.abs(cross) > 1e-6) return false
    const u = unit(a.theta)
    return Math.abs((u.x * (q.y - p.y) - u.y * (q.x - p.x)) / len) < 1e-6
  })
}

export function makeScene3(rng: Rng, main: FreiBlock): FreiScene | null {
  const geo0 = weighted(rng, PLANS3[main]).make(rng)
  const sceneBlocks = blocksOf(geo0.joints, geo0.specials)
  for (let tries = 0; tries < 25; tries++) {
    const count = rng.int(geo0.extra[0], geo0.extra[1])
    // Gewicht des Teils: beim schrägen Balken die erste Last, beim waagrechten in der Mitte (dort sonst keine Last)
    // keine Last unter einem Seil nach oben: weder am Punkt noch unter der Aufhängung bzw. der Rolle (dort hängt das Gewicht)
    const ups = [
      ...geo0.joints.filter((j) => j.inner && (j.kind === 'seil' || (j.kind === 'feder' && unit(j.dir.theta).y > 0))).flatMap((j) => [j.at.x, j.anchor?.x ?? j.at.x]),
      ...(geo0.rope?.anchor ? [geo0.rope.anchor.x] : []),
    ]
    const own: PLoad[] = geo0.weight ? [{ kind: 'force', name: 'G', at: geo0.weight, magnitude: rng.pick([2, 3, 4]), dir: axisDir(270) }] : []
    const built0 = buildLoads(rng, geo0, geo0.plan === 'leiter' ? count + 1 : count, { first: geo0.plan === 'leiter' ? 'G' : undefined, busy: geo0.weight ? [geo0.weight] : [], ups, wide: true })
    if (!built0) continue
    const withOwn: Built = { loads: [...own, ...built0.loads], codes: [...(own.length > 0 ? ['G'] : []), ...built0.codes] }
    const flip = rng.chance(0.5)
    const { geo, built } = flip ? mirrorGeo(geo0, withOwn) : { geo: geo0, built: withOwn }
    // Namen von links nach rechts (bei gleichem x von unten nach oben), das Seil über die Rolle bekommt den nächsten Buchstaben
    const order = geo.joints.map((j, i) => ({ j, i })).sort((p, q) => p.j.at.x - q.j.at.x || p.j.at.y - q.j.at.y)
    const names = ['A', 'B', 'C', 'D']
    const joints = geo.joints.map((j, i) => ({ ...j, name: names[order.findIndex((o) => o.i === i)] }))
    const rope = geo.rope ? { ...geo.rope, name: names[joints.length] } : null
    const loads = nameLoads(built.loads)
    if (!validModel(geo.members, joints, loads)) continue
    // der falsche Pfeil: meist an einem besonderen Anschluss, manchmal am Festlager (Moment); nie längs des Teils
    const at = (i: number) => (i < 0 ? rope! : joints[i])
    const slipsAt = (j: Joint, weight: number) =>
      singleSlips(j)
        .filter((slip) => !alongPart(geo.members, j, slip.arrow))
        .map((slip) => ({ j, slip, weight }))
    // am Festlager nur, wenn die Aufgabe dadurch höchstens zwei Bausteine hat
    const partners = sceneBlocks.length < 2 || sceneBlocks.includes('lagerarten') ? joints.filter((_, i) => !geo0.specials.includes(i)) : []
    const cands = [...geo0.specials.map(at).flatMap((j) => slipsAt(j, 3)), ...partners.flatMap((j) => slipsAt(j, 1))]
    if (cands.length === 0) continue
    const pick = weighted(rng, cands)
    const sorted = [...joints].sort((p, q) => p.name.localeCompare(q.name))
    const special = pick.j
    const caseKind = caseOf(special)
    // Ein Fehler am Festlager übt die Lager: Die Aufgabe gehört dann auch zum Baustein „Lager“
    const blocks = FREI_BLOCK_IDS.filter((b) => sceneBlocks.includes(b) || b === BLOCK_OF[caseKind])
    const form = `tm-frei|3|${blocks.join('+')}|${geo0.plan}|${geo.tag}|${geo.shape}|${flip ? 's' : 'n'}|${[...built.codes].sort().join(',')}|${caseKind}:${pick.slip.variant.rule}`
    return { shape: geo.shape, members: geo.members, joints: sorted, rope, special, loads, caseKind, blocks, slip: pick.slip, form }
  }
  return null
}

// ---------------------------------------------------------------- Bilder der Szene

const pointsOf = (scene: FreiScene) => allOf(scene).map((j) => ({ at: j.at, name: j.name }))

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
    if (l.kind === 'rope' && scene.rope) {
      // das Seil über die Rolle ist durchgeschnitten: G als Last in Seilrichtung (oder wie im falschen Bild)
      const rope = scene.rope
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

// Art des Anschlusses aus ihm selbst (Fläche, Neigung), wie die Fälle der Bausteine
export function caseOf(j: Joint): CaseKind {
  if (j.kind === 'los') return j.tilt > 0 ? 'losschraeg' : 'los'
  if (j.kind === 'kontakt') return j.surface === 'slope' ? 'schraeg' : j.surface === 'wall' ? 'wand' : 'auflage'
  return j.kind
}

// Bezeichnung des Anschlusses mit Artikel (Nominativ) und Ort
export function whatOf(j: Joint): string {
  const at = `in $${j.name}$`
  switch (caseOf(j)) {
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
    case 'kante':
    default:
      return `die Kante ${at}`
  }
}

export const partName = (scene: FreiScene) => partNoun(scene).word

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
export function ruleText(j: Joint, scene: FreiScene): string {
  const n = j.name
  const f = forceName(j)
  const n0 = partNoun(scene)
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
      return `Eine Pendelstütze ist ein Stab mit zwei Gelenken. Sie überträgt nur eine Kraft $${f}$ längs der Verbindungslinie ihrer Gelenke, Zug oder Druck (Wertigkeit 1). Man setzt sie als Zug an: $${f}$ zeigt ${vomN(n0)} weg.`
    case 'seil':
      return `Ein Seil kann nur ziehen. Es überträgt eine Kraft $${f}$ längs des Seils, ${vomN(n0)} weg zur Aufhängung hin (Wertigkeit 1).`
    case 'feder':
      return `Eine Feder überträgt eine Kraft $${f}$ längs ihrer Achse, Zug oder Druck (Wertigkeit 1). Man setzt sie wie eine Pendelstütze als Zug an.`
    case 'rolle':
      return `Die feste Rolle lenkt das Seil nur um. Schneidest du das Seil in $${n}$ durch, zieht es dort mit $${f}$ ${amN(n0)}, aber in Richtung des Seils zur Rolle hin, nicht senkrecht nach unten.`
    case 'kontakt':
      return j.surface === 'wall'
        ? `Die glatte Wand drückt senkrecht zu ihrer Fläche gegen ${denN(n0)}, also waagrecht. Wie schräg ${derN(n0)} steht, spielt keine Rolle: Liegt eine Ecke an einer Fläche an, steht die Kraft senkrecht zur Fläche. Und sie kann nur drücken (Wertigkeit 1).`
        : j.surface === 'slope'
          ? `An einer glatten Fläche gibt es keine Reibung: Die Kraft $${f}$ steht senkrecht zur Fläche, also um $${j.tilt}^\\circ$ gegen die Senkrechte gekippt. Sie kann nur drücken, ${derN(n0)} könnte abheben (Wertigkeit 1).`
          : `An einer glatten Fläche gibt es keine Reibung: Die Kraft $${f}$ steht senkrecht zur Fläche, und sie kann nur drücken, ${derN(n0)} könnte abheben (Wertigkeit 1).`
    case 'kante':
      return `Liegt ${derN(n0)} auf einer Kante, steht die Kraft $${f}$ senkrecht ${zumN(n0)}: Jetzt ist ${derN(n0)} die Berührfläche. Sie drückt von der Kante gegen ${denN(n0)} (Wertigkeit 1).`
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

export function describe(arrows: readonly FArrow[], keep: boolean): string {
  const parts = arrows.map((a) => (a.kind === 'moment' ? `$${a.label}$` : `$${a.label}$ ${dirWord(a.theta)}`))
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}` : parts[0]
  return keep ? `${list}, das Lager ist noch eingezeichnet` : list
}

// ---------------------------------------------------------------- Schritte

export const choice = (id: string, content: string, correct: boolean, figure: PlanarFigure, rule?: string): Choice =>
  rule ? { id, content, correct, statics: figure, errorRuleId: rule, whyWrong: mechErrorRule(rule).why } : { id, content, correct, statics: figure }

export type Cand = { readonly content: string; readonly figure: PlanarFigure; readonly rule: string; readonly key: string }

// drei falsche Bilder: erst verschiedene Fehler (first zuerst), dann die übrigen
export function pickWrongs(rng: Rng, cands: readonly Cand[], first: readonly Cand[] = []): Cand[] {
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

export const CARD_FREI = 'tm-freischneiden'
const CARD_WERT = 'tm-wertigkeit'
const CARD_GLATT = 'tm-glatt'
const CARD_ROLLE = 'tm-rolle'

export const cardsOf = (j: Joint) => (j.kind === 'kontakt' || j.kind === 'kante' ? [CARD_GLATT] : j.kind === 'rolle' ? [CARD_ROLLE] : [CARD_WERT])

// shown (Stufe 3): der Fehler, den das Freikörperbild davor gezeigt hat; er steht sicher unter den falschen Bildern
export function detailStep(rng: Rng, scene: FreiScene, block: FreiBlock, level: number, shown?: Variant): GuidedStep {
  const j = scene.special
  const right = correctArrows(j)
  const cands: Cand[] = wrongVariants(j).map((v) => ({ content: describe(v.arrows, v.keep ?? false), figure: detailFigure(j, v.arrows, v.keep ?? false), rule: v.rule, key: jointKey(j, v.arrows, v.keep ?? false) }))
  const wrongs = shown ? pickWrongs(rng, cands, cands.filter((c) => c.key === jointKey(j, shown.arrows, false))) : pickWrongs(rng, cands)
  const what = whatOf(j)
  const choices = rng.shuffle([choice('richtig', describe(right, false), true, detailFigure(j, right, false)), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  const rope = j.kind === 'rolle'
  return {
    id: 'kraefte',
    title: shown ? `Richtig freischneiden in $${j.name}$` : `Freischneiden in $${j.name}$`,
    question: rope ? `Welche Kraft übt ${what} auf ${denN(partNoun(scene))} aus?` : `Welche Kräfte überträgt ${what} auf ${denN(partNoun(scene))}?`,
    choices,
    hint: HINT[block],
    explanation: { detailed: ruleText(j, scene), short: `${capital(what)}: ${arrowsPhrase(j)}.` },
    established: [T`\text{${j.name}: }${right.map((a) => a.label).join(',\\ ')}`],
    cards: level === 1 ? cardsOf(j) : [...cardsOf(j), CARD_FREI],
  }
}

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// ---------------------------------------------------------------- Stufe 3: „Welcher Pfeil ist falsch?“ (Schritt 2b-1)

const CARD_PRUEFEN = 'tm-pruefen'

// Warum ein richtiger Pfeil stimmt (wer ihn für falsch hält): nur über diesen Pfeil, ohne den falschen zu verraten
function rightWhy(scene: FreiScene, label: string): Explanation {
  const part = partName(scene)
  const say = (detailed: string, short: string): Explanation => ({ detailed: `$${label}$ stimmt. ${detailed}`, short: `$${label}$ stimmt: ${short}` })
  for (const j of allOf(scene)) {
    const a = correctArrows(j).find((x) => x.label === label)
    if (!a) continue
    switch (j.kind) {
      case 'fest':
      case 'einspannung':
        if (a.kind === 'moment') return say(`Die Einspannung in $${j.name}$ verhindert auch das Drehen, darum überträgt sie ein Moment.`, 'Die Einspannung hält auch gegen Drehen.')
        return say(
          `${j.kind === 'fest' ? 'Ein Festlager' : 'Eine Einspannung'} verhindert das Verschieben in jede Richtung, also auch ${a.theta === 0 ? 'waagrecht, selbst wenn keine waagrechte Last angreift' : 'senkrecht'}. Darum gehört $${label}$ in $${j.name}$ ins Bild.`,
          `${j.kind === 'fest' ? 'Das Festlager' : 'Die Einspannung'} hält in jede Richtung.`,
        )
      case 'los':
        return say(`Ein Loslager überträgt eine Kraft senkrecht zu seiner Gleitfläche.${j.tilt > 0 ? ' Die Gleitfläche ist geneigt, also auch die Kraft.' : ''}`, 'senkrecht zur Gleitfläche.')
      case 'pendel':
        return say(`Eine Pendelstütze überträgt eine Kraft längs der Linie durch ihre beiden Gelenke. Man setzt sie als Zug an, vom ${part} weg; ob sie drückt, zeigt erst das Vorzeichen.`, 'längs der Stütze, als Zug angesetzt.')
      case 'seil':
        return say(`Ein Seil zieht, und zwar längs des Seils, vom ${part} weg zur Aufhängung.`, 'Ein Seil zieht, längs des Seils.')
      case 'feder':
        return say('Eine Feder überträgt eine Kraft längs ihrer Achse; man setzt sie wie eine Pendelstütze als Zug an.', 'längs der Feder, als Zug angesetzt.')
      case 'kontakt':
        return say(
          j.surface === 'wall'
            ? `Die glatte Wand drückt senkrecht zu ihrer Fläche gegen den ${part}, also waagrecht.`
            : j.surface === 'slope'
              ? `Die glatte schräge Fläche drückt senkrecht zu sich selbst gegen den ${part}.`
              : `Die glatte Auflage drückt senkrecht zu ihrer Fläche gegen den ${part}, also nach oben.`,
          'senkrecht zur Fläche, drückend.',
        )
      case 'kante':
        return say(`Auf einer Kante ist der ${part} selbst die Berührfläche: Die Kraft steht senkrecht zum ${part} und drückt gegen ihn.`, 'senkrecht zum Balken, drückend.')
      case 'rolle':
        return say(`Hinter der festen Rolle zieht das Seil mit $G$ am ${part}, in Richtung des Seils zur Rolle hin.`, 'in Seilrichtung zur Rolle hin.')
    }
  }
  if (label === 'G') return say(`Das ist das Gewicht des ${part}s. Es greift in der Mitte an und zeigt senkrecht nach unten.`, 'das Gewicht, senkrecht nach unten.')
  return say('Das ist eine gegebene Last. Lasten bleiben im Freikörperbild genau so, wie sie gegeben sind.', 'eine gegebene Last.')
}

// Freikörperbild mit genau einem falschen Pfeil am besonderen Anschluss; Antworten sind alle Pfeile des Bilds (zum Antippen im
// Bild oder als Knopf), in der Reihenfolge des Bilds: erst die Lagerkräfte von A an, dann die Lasten
function arrowStep(scene: FreiScene, slip: Slip): GuidedStep {
  const j = scene.special
  const figure = freeBodyFigure(scene, { change: { joint: j, variant: slip.variant } })
  const loadLabels = figure.loads.map((l) => l.label).sort((p, q) => p.localeCompare(q, 'de', { numeric: true }))
  const labels = [...(figure.reactions ?? []).map((r) => r.label), ...loadLabels]
  const wrong = slip.arrow.label
  const choices: Choice[] = labels.map((label, i) =>
    label === wrong
      ? { id: `pfeil-${i}`, content: `$${label}$`, correct: true, arrow: label }
      : { id: `pfeil-${i}`, content: `$${label}$`, correct: false, arrow: label, whyWrong: rightWhy(scene, label) },
  )
  const rule = mechErrorRule(slip.variant.rule)
  return {
    id: 'pfeil',
    title: 'Freikörperbild prüfen',
    question: 'Welcher Pfeil ist falsch?',
    choices,
    statics: figure,
    hint: 'Vergleiche mit dem Bild der Aufgabe, Anschluss für Anschluss: Was überträgt er auf das Teil, und in welche Richtung? Gegebene Kräfte und Momente bleiben, wie sie sind; ein durchgeschnittenes Seil zieht in seiner eigenen Richtung.',
    explanation: {
      detailed: `Falsch ist $${wrong}$ in $${j.name}$: ${rule.name}. ${ruleText(j, scene)}`,
      short: `Falsch: $${wrong}$ in $${j.name}$ (${rule.name}).`,
    },
    established: [T`\text{falsch: } ${wrong}\ \text{in } ${j.name}`],
    cards: [CARD_PRUEFEN, ...cardsOf(j)],
  }
}

// Falsche Wertigkeit: ein eigener Fehler, dessen Text erklärt, wie man zählt, ohne die Zahl zu verraten
const VALENCE_RULE = 'tm-frei-wertigkeit'
const VALENCE_WORD = ['', 'einwertig', 'zweiwertig', 'dreiwertig']

function valenceStep(rng: Rng, scene: FreiScene): GuidedStep {
  const j = scene.special
  const v = valence(j.kind)
  const what = whatOf(j)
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
  const joints = allOf(scene).map((j) =>
    change && change.joint === j ? jointKey(j, change.variant.arrows, change.variant.keep ?? false) : jointKey(j, correctArrows(j), false),
  )
  return `${joints.join(';')}|${drop ?? '-'}|${keepAll ? 'K' : ''}`
}

// Was ein ganzes Freikörperbild zeigt, für alle Antworten gleich neutral beschrieben (Vorlesehilfen): Pfeile je Punkt,
// Lasten, Lager noch da
function describeWhole(scene: FreiScene, opts: { change?: Change; drop?: number; keepAll?: boolean }): string {
  const all = allOf(scene)
  const at = all.map((j) => {
    const v = opts.change && opts.change.joint === j ? opts.change.variant : null
    return `in $${j.name}$ ${describe(v ? v.arrows : correctArrows(j), v?.keep ?? false)}`
  })
  const loads = scene.loads.filter((l, i) => i !== opts.drop && l.kind !== 'rope').map((l) => `$${l.name}$`)
  const kept = opts.keepAll ? ', die Lager sind noch eingezeichnet' : ''
  return `Freikörperbild: ${at.join('; ')}; Lasten ${loads.length > 0 ? loads.join(', ') : 'keine'}${kept}`
}

export function wholeStep(rng: Rng, scene: FreiScene): GuidedStep {
  const all = allOf(scene)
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
  const noun = partNoun(scene)
  const list = all.map((j) => `${arrowsPhrase(j)} in $${j.name}$`)
  const listText = list.length > 1 ? `${list.slice(0, -1).join(', ')} und ${list.at(-1)}` : list[0]
  const unknowns = scene.joints.reduce((s, j) => s + valence(j.kind), 0)
  const choices = rng.shuffle([choice('richtig', describeWhole(scene, {}), true, freeBodyFigure(scene, { compact: true })), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  return {
    id: 'bild',
    title: 'Freikörperbild',
    question: `Welches Freikörperbild ${desN(noun, 'ganz')} ist richtig?`,
    choices,
    // ganze Freikörperbilder untereinander, am Handy wären sie nebeneinander zu klein
    pictureColumns: 1,
    hint: 'Prüfe jedes Lager einzeln: Ist es entfernt und durch genau seine Kräfte ersetzt? Und sind alle Lasten noch da?',
    explanation: {
      detailed: `Im Freikörperbild ist ${derN(noun)} von allen Lagern gelöst. An ihrer Stelle stehen ihre Kräfte: ${listText}. Die Lasten bleiben, wie sie sind. Zusammen ${unknowns === 3 ? 'drei' : unknowns} Unbekannte, so viele wie Gleichgewichtsbedingungen.`,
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
  // ohne Artikel; „schräges Loslager“ dann stark gebeugt
  const parts = scene.joints.map((j) => whatOf(j).replace(/^das schräge /, 'schräges ').replace(/^(das|die|der) /, ''))
  const rope = scene.rope ? [`in $${scene.rope.name}$ ein Seil über eine feste Rolle mit dem Gewicht $G$`] : []
  const all = [...parts, ...rope]
  // Gewicht des Teils (eine Kraft G, nicht das Gewicht am Seil über die Rolle)
  const weight = scene.loads.some((l) => l.kind === 'force' && l.name === 'G') ? ` Der ${partName(scene)} hat das Gewicht $G$.` : ''
  const glatt = scene.joints.some((j) => j.kind === 'kontakt' || j.kind === 'kante') ? ' Die Flächen sind glatt (ohne Reibung).' : ''
  return `${capital(all.join(', '))}.${weight}${glatt}`
}

function assemble(ref: TaskRef, block: FreiBlock, scene: FreiScene, rng: Rng): FreiTask {
  const j = scene.special
  const steps: GuidedStep[] = []
  if (ref.level === 3 && scene.slip) {
    // erst den falschen Pfeil finden, dann den Anschluss richtig freischneiden (der gezeigte Fehler ist eine der Antworten)
    steps.push(arrowStep(scene, scene.slip), detailStep(rng, scene, BLOCK_OF[caseOf(j)], ref.level, scene.slip.variant))
  } else {
    steps.push(detailStep(rng, scene, block, ref.level))
    if (ref.level === 1 && j.kind !== 'rolle') steps.push(valenceStep(rng, scene))
    if (ref.level >= 2) steps.push(wholeStep(rng, scene))
  }
  const list = allOf(scene).map((x) => `${arrowsPhrase(x)} in $${x.name}$`)
  const part = partName(scene)
  return {
    ref,
    instruction: ref.level === 1 ? `Schneide den ${part} in $${j.name}$ frei` : ref.level === 3 ? `Prüfe das Freikörperbild des ${part}s` : `Schneide den ${part} frei`,
    note: noteOf(scene),
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: ref.level === 1 ? (j.kind === 'rolle' ? `Kraft des Seils in $${j.name}$` : `Kräfte in $${j.name}$`) : 'Freikörperbild',
    resultText: ref.level === 1 ? `${arrowsPhrase(j)}${j.kind === 'rolle' ? '' : `, Wertigkeit ${valence(j.kind)}`}` : list.join(', '),
    statics: sceneFigure(scene),
    resultStatics: freeBodyFigure(scene, { release: true }),
    scene,
    blocks: scene.blocks,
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
    const scene = ref.level === 3 ? makeScene3(rng, block) : makeScene(rng, block, ref.level)
    if (!scene) continue
    const task = assemble(ref, block, scene, rng)
    if (task.steps.some((st) => st.choices.length < (st.id === 'pfeil' ? 4 : 3))) continue
    if (cache.size > 200) cache.clear()
    cache.set(k, task)
    return task
  }
  throw new Error(`Keine Aufgabe zum Freischneiden für ${k}`)
}

// Bausteine einer Aufgabe: Stufen 1 und 2 genau der Baustein der Nummer, Stufe 3 auch ein zweiter (die Aufgabe muss gebaut werden)
export const freiTaskBlocks = (ref: TaskRef): readonly FreiBlock[] => (ref.level === 3 ? buildFreiTask(ref).blocks : [freiTaskBlock(ref)])
