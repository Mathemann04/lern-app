import type { ArrowChoice, ArrowGroup, ArrowOption, FreeTask, FreeVerdict } from '../check/freeTask.ts'
import { createRng } from '../random/rng.ts'
import {
  type ArrowJoint,
  type Line,
  NUMBER_WORDS,
  PAR,
  PERP,
  type Role,
  type UserForce,
  type UserJoint,
  forceLabels,
  groupOf,
  halfLineAt,
  judgeJoint,
  lineOf,
  linesFor,
  list,
  norm,
  nounOf,
  outOf,
  senseWord,
  touched,
  turnedNames,
  userOf,
} from './arrowFree.ts'
import { mechErrorRule } from './errorRules.ts'
import { type Joint, correctArrows, figLoad, figSupport, valence } from './freeBody.ts'
import { type PairTask, sideOf } from './freeBodyPair.ts'
import type { PartsTask } from './freeBodyParts.ts'
import { type ThreeTask, partLoads } from './freeBodyThree.ts'
import { P } from './freeBodyTasks.ts'
import { type PLoad, type Pt, unit } from './planar.ts'
import type { PlanarFigure, PlanarLoad, PlanarReaction, PlanarSupport } from './planarFigure.ts'

// Freischneiden frei an mehreren Teilen (M11 Schritt 2c-3, docs/PLAN-M11.md): „Pfeile setzen“ in den Stufen 4 und 5, an zwei
// Teilen mit Gelenk, an drei Teilen mit zwei Gelenken, an Walzen und an der Stehleiter. Das Bild zeigt die Teile schon getrennt
// (wie das Ergebnis des geführten Modus), die Lasten stehen schon darin (die Streckenlast über einem Gelenk schon geteilt).
// Unter dem Bild je Teil eine Reihe Gruppen: seine Lager (wie in den Stufen 1 bis 3, arrowFree.ts) und je Verbindung zu einem
// anderen Teil eine Gruppe für dieses Schnittufer (neue Kacheln): Gelenk (waagrecht, senkrecht, Moment), Berührung zweier
// Walzen (dazu ⊥ und ∥ Berührfläche), Seil zwischen zwei Teilen (dazu ∥ und ⊥ Seil). Prüfen erkennt am Gelenk ein Moment, eine
// fehlende Gelenkkraft und gleich gerichtete Gelenkkräfte an den beiden Teilen; an der Berührung zweier Walzen eine Kraft, die
// nicht durch die Mittelpunkte geht, und eine, die zieht; am Seil eine, die drückt; jede gleich gerichtet wie am anderen Teil.
// Fehlen die Kräfte einer Verbindung nur an einem Teil, während sonst alles gesetzt ist, ist das der typische Fehler „nur an
// einem Teil“; sonst heißt ein leeres Schnittufer wie in den Stufen 1 bis 3 „Bisher richtig, hier fehlt noch etwas“.

type Seg = readonly [Pt, Pt]
type Disc = { readonly c: Pt; readonly r: number }
type Plan = 'teile' | 'kette' | 'walzen' | 'leiter'
type LinkKind = 'gelenk' | 'kontakt' | 'seil'

// Verbindung zwischen zwei Teilen (parts), an jedem ihr Punkt und Name; kontakt: theta = Richtung der Kraft auf den zweiten Teil
// (vom ersten weg, durch beide Mittelpunkte); seil: vom ersten Ende zum zweiten
type Link = { readonly kind: LinkKind; readonly parts: readonly [number, number]; readonly at: readonly [Pt, Pt]; readonly names: readonly [string, string]; readonly theta: number }

// Was die Leiste und das Bild über eine Aufgabe wissen müssen, gleich für alle drei Arten von Aufgaben
type Model = {
  readonly level: number
  readonly seed: number
  readonly plan: Plan
  readonly segs: readonly (readonly Seg[])[]
  readonly discs: readonly (Disc | null)[]
  readonly joints: readonly { readonly joint: Joint; readonly part: number }[]
  readonly links: readonly Link[]
  // Lasten im Bild, schon zu ihrem Teil verschoben
  readonly loads: readonly PlanarLoad[]
  // Verschiebung des Teils k im Bild (m)
  readonly shift: (k: number) => number
  readonly width: number | null
  readonly span: boolean
  readonly resultText: string
}

// Namen der Teile: Überschrift der Gruppen, Ort („am linken Teil“), Gegenüber einer Verbindung („zum rechten Teil“)
const NAMES: Readonly<Record<Plan, { readonly nom: readonly string[]; readonly dat: readonly string[]; readonly to: readonly string[]; readonly both: string }>> = {
  teile: { nom: ['Linker Teil', 'Rechter Teil'], dat: ['am linken Teil', 'am rechten Teil'], to: ['zum linken Teil', 'zum rechten Teil'], both: 'an beiden Teilen' },
  kette: {
    nom: ['Linker Teil', 'Mittlerer Teil', 'Rechter Teil'],
    dat: ['am linken Teil', 'am mittleren Teil', 'am rechten Teil'],
    to: ['zum linken Teil', 'zum mittleren Teil', 'zum rechten Teil'],
    both: 'an beiden Teilen',
  },
  walzen: { nom: ['Untere Walze', 'Obere Walze'], dat: ['an der unteren Walze', 'an der oberen Walze'], to: ['mit der unteren Walze', 'mit der oberen Walze'], both: 'an beiden Walzen' },
  leiter: { nom: ['Linker Schenkel', 'Rechter Schenkel'], dat: ['am linken Schenkel', 'am rechten Schenkel'], to: ['zum linken Schenkel', 'zum rechten Schenkel'], both: 'an beiden Schenkeln' },
}

const deg = (x: number, y: number) => norm((Math.atan2(y, x) * 180) / Math.PI)
const sameAt = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9

// ---------------------------------------------------------------- Aufgaben in ein gemeinsames Bild

const shiftPt = (p: Pt, d: number): Pt => (d === 0 ? p : P(p.x + d, p.y))
function shiftJoint(j: Joint, d: number): Joint {
  if (d === 0) return j
  return { ...j, at: shiftPt(j.at, d), ...(j.anchor ? { anchor: shiftPt(j.anchor, d) } : {}), ...(j.face ? { face: [shiftPt(j.face[0], d), shiftPt(j.face[1], d)] as const } : {}) }
}
function shiftLoad(l: PLoad, d: number): PLoad {
  if (d === 0) return l
  if (l.kind === 'line') return { ...l, x1: l.x1 + d, x2: l.x2 + d }
  if (l.kind === 'rope') return { ...l, at: shiftPt(l.at, d), pulley: shiftPt(l.pulley, d) }
  return { ...l, at: shiftPt(l.at, d) }
}

// Was die Leiste über eine Aufgabe wissen muss: Nummer, Ergebnis in Worten und Szene (eine Aufgabe zum Freischneiden der Stufen 4 und
// 5 oder das Modell eines echten Dings aus mehreren Teilen, thingFree.ts)
type Base = Pick<PartsTask, 'ref' | 'resultText'>
export type PartsSource = (Base & Pick<PartsTask, 'partsScene'>) | (Base & Pick<ThreeTask, 'threeScene'>) | (Base & Pick<PairTask, 'pairScene'>)

function modelOf(task: PartsSource): Model {
  const base = { level: task.ref.level, seed: task.ref.seed, resultText: task.resultText ?? '' }
  if ('partsScene' in task) {
    const s = task.partsScene
    const d = (k: number) => (k === 1 ? s.gap : 0)
    return {
      ...base,
      plan: 'teile',
      segs: s.parts,
      discs: [null, null],
      joints: s.joints.map((joint, i) => ({ joint, part: s.jointPart[i] })),
      links: [{ kind: 'gelenk', parts: [0, 1], at: [s.hinge, s.hinge], names: ['G', 'G'], theta: 0 }],
      loads: s.loads.map((l, i) => figLoad(shiftLoad(l, d(s.loadPart[i])), true)),
      shift: d,
      width: null,
      span: false,
    }
  }
  if ('threeScene' in task) {
    const s = task.threeScene
    const d = (k: number) => k * s.gap
    return {
      ...base,
      plan: 'kette',
      segs: s.parts,
      discs: s.parts.map(() => null),
      joints: s.joints.map((joint, i) => ({ joint, part: s.jointPart[i] })),
      links: s.hinges.map((h, i) => ({ kind: 'gelenk', parts: [i, i + 1], at: [h, h], names: [s.hingeNames[i], s.hingeNames[i]], theta: 0 })),
      // je Teil seine Lasten, das Stück der Streckenlast über dem Gelenk dabei (freeBodyThree.ts)
      loads: s.parts.flatMap((_, k) => partLoads(s, k, d(k))),
      shift: d,
      width: s.width,
      span: s.span !== null,
    }
  }
  const s = task.pairScene
  const side = sideOf(s)
  const d = (k: number) => k * s.gap * side
  return {
    ...base,
    plan: s.plan,
    segs: s.segs,
    discs: s.discs,
    joints: s.joints.map((joint, i) => ({ joint, part: s.jointPart[i] })),
    links: s.links.map((l): Link => {
      if (l.kind === 'seil') return { kind: 'seil', parts: [0, 1], at: [l.a, l.b], names: l.names, theta: deg(l.b.x - l.a.x, l.b.y - l.a.y) }
      return { kind: l.kind, parts: [0, 1], at: [l.at, l.at], names: [l.name, l.name], theta: l.kind === 'kontakt' ? l.theta : 0 }
    }),
    loads: s.loads.map((l, i) => figLoad(shiftLoad(l, d(s.loadPart[i])), true)),
    shift: d,
    width: s.width,
    span: false,
  }
}

// Stäbe des Teils k im Bild und seine Mitte (Seite der Pfeile wie in den Stufen 1 bis 3, aber je Teil)
const segsAt = (m: Model, k: number): Seg[] => m.segs[k].map(([a, b]) => [shiftPt(a, m.shift(k)), shiftPt(b, m.shift(k))] as const)
function centerAt(m: Model, k: number): Pt {
  const pts = segsAt(m, k).flat()
  const disc = m.discs[k]
  if (disc) pts.push(P(disc.c.x + m.shift(k) - disc.r, disc.c.y - disc.r), P(disc.c.x + m.shift(k) + disc.r, disc.c.y + disc.r))
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  return P((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2)
}

// ---------------------------------------------------------------- Gruppen der Leiste

// Lager eines Teils (Gruppe wie in den Stufen 1 bis 3) oder ein Schnittufer einer Verbindung (end: 0 am ersten Teil, 1 am zweiten);
// at: Punkt im Bild; out: Richtung, auf deren Seite die Pfeile stehen (beim Lager zum Lager hin, an einer Verbindung weg vom Teil);
// right: einseitige Verbindung (Berührung, Seil): Richtung der richtigen Kraft auf diesen Teil
type JointSlot = { readonly type: 'joint'; readonly id: string; readonly part: number; readonly name: string; readonly aj: ArrowJoint; readonly at: Pt; readonly out: Pt }
type LinkSlot = {
  readonly type: 'link'
  readonly id: string
  readonly part: number
  readonly name: string
  readonly link: number
  readonly end: 0 | 1
  readonly kind: LinkKind
  readonly lines: readonly Line[]
  readonly at: Pt
  readonly out: Pt
  readonly right: number | null
}
type Slot = JointSlot | LinkSlot

const linesOf = (s: Slot) => (s.type === 'joint' ? s.aj.lines : s.lines)

// Name des Teils für die Linie senkrecht zum Teil an einer glatten Berührung („⊥ Balken“, „⊥ Schenkel“)
function partWord(m: Model, k: number, at: Pt): string {
  if (m.plan === 'leiter') return 'Schenkel'
  if (m.plan === 'walzen') return 'Teil'
  const seg = m.segs[k].find(([a, b]) => Math.abs((b.x - a.x) * (at.y - a.y) - (b.y - a.y) * (at.x - a.x)) < 1e-6)
  return seg && Math.abs(seg[0].y - seg[1].y) < 1e-9 ? 'Balken' : 'Stab'
}

// Linien eines Schnittufers: waagrecht, senkrecht, an einer Berührung dazu senkrecht und parallel zur Berührfläche, am Seil längs
// und quer (doppelte fallen weg); erster Pfeil am Gelenk nach oben bzw. rechts, an Berührung und Seil je Aufgabe zufällig
function linkLines(kind: LinkKind, theta: number, flip: (role: Role) => boolean): Line[] {
  const out: Line[] = []
  const add = (role: Role, t: number, words: readonly [string, string]) => {
    const line = lineOf(t)
    if (out.some((l) => l.line === line)) return
    out.push({ role, line, first: kind !== 'gelenk' && flip(role) ? line + 180 : line, word: words[0], speech: words[1] })
  }
  add('h', 0, ['waagrecht', 'waagrecht'])
  add('v', 90, ['senkrecht', 'senkrecht'])
  if (kind === 'kontakt') {
    add('eigen', theta, [`${PERP} Berührfläche`, 'senkrecht zur Berührfläche'])
    add('quer', theta + 90, [`${PAR} Berührfläche`, 'parallel zur Berührfläche'])
  } else if (kind === 'seil') {
    add('eigen', theta, [`${PAR} Seil`, 'längs des Seils'])
    add('quer', theta + 90, [`${PERP} Seil`, 'quer zum Seil'])
  }
  return out
}

// Seite eines Schnittufers: am Gelenk vom Teil weg (längs der Stäbe, die dort enden), an einer Walze vom Mittelpunkt weg, am Seil
// zum anderen Ende hin
function linkOut(m: Model, l: Link, end: 0 | 1): Pt {
  const k = l.parts[end]
  const at = l.at[end]
  if (l.kind === 'seil') return unit(end === 0 ? l.theta : l.theta + 180)
  const disc = m.discs[k]
  if (l.kind === 'kontakt' && disc) return unit(deg(at.x - disc.c.x, at.y - disc.c.y))
  let x = 0
  let y = 0
  for (const [a, b] of m.segs[k]) {
    const far = sameAt(a, at) ? b : sameAt(b, at) ? a : null
    if (!far) continue
    const len = Math.hypot(at.x - far.x, at.y - far.y)
    x += (at.x - far.x) / len
    y += (at.y - far.y) / len
  }
  const len = Math.hypot(x, y)
  return len > 1e-9 ? { x: x / len, y: y / len } : { x: 0, y: 1 }
}

function slotsOf(m: Model): Slot[] {
  const flip = (id: string) => (role: Role) => createRng(`tm-pfeile:${m.level}:${m.seed}:${id}:${role}`).chance(0.5)
  const out: Slot[] = []
  for (const { joint, part } of m.joints) {
    const j = shiftJoint(joint, m.shift(part))
    const aj: ArrowJoint = { joint: j, lines: linesFor(j, partWord(m, part, joint.at), flip(j.name)), ...(m.discs[part] ? { onDisc: true } : {}) }
    out.push({ type: 'joint', id: j.name, part, name: j.name, aj, at: j.at, out: outOf(j) })
  }
  m.links.forEach((l, link) => {
    for (const end of [0, 1] as const) {
      const part = l.parts[end]
      const id = `${l.names[end]}@${part}`
      const right = l.kind === 'gelenk' ? null : l.kind === 'kontakt' ? norm(end === 1 ? l.theta : l.theta + 180) : norm(end === 0 ? l.theta : l.theta + 180)
      out.push({ type: 'link', id, part, name: l.names[end], link, end, kind: l.kind, lines: linkLines(l.kind, l.theta, flip(id)), at: shiftPt(l.at[end], m.shift(part)), out: linkOut(m, l, end), right })
    }
  })
  // je Teil eine Reihe, darin nach Namen
  return out.sort((a, b) => a.part - b.part || a.name.localeCompare(b.name))
}

// Bezeichnung eines Lagers in der Überschrift der Gruppe; der glatte Boden unter Walzen und Leiter heißt so
const jointNoun = (m: Model, j: Joint) => ((m.plan === 'walzen' || m.plan === 'leiter') && j.kind === 'kontakt' && j.surface === 'flat' ? 'glatter Boden' : nounOf(j))

function linkTitle(m: Model, s: LinkSlot): string {
  const l = m.links[s.link]
  const other = NAMES[m.plan].to[l.parts[s.end === 0 ? 1 : 0]]
  const what = s.kind === 'gelenk' ? 'Gelenk' : s.kind === 'seil' ? 'Seil' : 'Berührung'
  return `$${s.name}$: ${what} ${other}`
}

function groupOfSlot(m: Model, s: Slot): ArrowGroup {
  const section = NAMES[m.plan].nom[s.part]
  if (s.type === 'joint') return { ...groupOf(s.aj), title: `$${s.name}$: ${jointNoun(m, s.aj.joint)}`, section }
  const dat = NAMES[m.plan].dat[s.part]
  const options: ArrowOption[] = s.lines.map((l) => ({
    id: `${s.id}:${l.role}`,
    word: l.word,
    speech: `${l.speech} in ${s.name} ${dat}`,
    senses: [l.first, norm(l.first + 180)] as const,
    senseWords: [senseWord(l.first), senseWord(l.first + 180)],
  }))
  options.push({ id: `${s.id}:m`, word: 'Moment', speech: `Moment in ${s.name} ${dat}`, senses: null, senseWords: ['gegen den Uhrzeigersinn', 'im Uhrzeigersinn'] })
  return { id: s.id, title: linkTitle(m, s), options, section }
}

// Ort einer Gruppe in Rückmeldungen: „$A$“, „$G$ am linken Teil“
const whereOf = (m: Model, s: Slot) => (s.type === 'joint' ? `$${s.name}$` : `$${s.name}$ ${NAMES[m.plan].dat[s.part]}`)

// ---------------------------------------------------------------- Bild

// Namen der gesetzten Pfeile an einem Schnittufer: im Gelenk $F_{Gx}$, $F_{Gy}$; an der Berührung $F_C$, am Seil $S$ (mit mehreren
// Kräften die achsparallelen mit x bzw. y, doppelte mit Strich)
function linkLabels(s: LinkSlot, forces: readonly UserForce[]): string[] {
  const n = s.name
  const multi = s.kind === 'gelenk' || forces.length > 1
  const base = s.kind === 'seil' ? 'S' : `F_${n}`
  const names = forces.map((f) => {
    if (multi && f.line.role === 'h') return s.kind === 'seil' ? 'S_x' : `F_{${n}x}`
    if (multi && f.line.role === 'v') return s.kind === 'seil' ? 'S_y' : `F_{${n}y}`
    return base
  })
  return names.map((name, i) => (names.slice(0, i).includes(name) ? `${name}'` : name))
}

function reactionsOf(m: Model, s: Slot, u: UserJoint): PlanarReaction[] {
  const labels = s.type === 'joint' ? forceLabels(s.aj.joint, u.forces) : linkLabels(s, u.forces)
  const segs = segsAt(m, s.part)
  const c = centerAt(m, s.part)
  const forces = u.forces.map((f, i): PlanarReaction => {
    // pull: der Pfeil beginnt am Punkt; push: er endet dort (die Seite bleibt beim Umdrehen dieselbe)
    const half = halfLineAt(s.at, s.out, c, segs, f.line.line)
    const kind = Math.round(half) === Math.round(norm(f.theta)) ? 'pull' : 'push'
    // waagrechte Gelenkkräfte stehen in der Lücke zwischen den Teilen: Name neben der Mitte (wie im geführten Modus)
    const beside = s.type === 'link' && s.kind === 'gelenk' && f.line.line === 0
    return { at: s.at, kind, theta: f.theta, label: labels[i], angle: null, ...(beside ? { beside: true } : {}) }
  })
  if (u.moment === 0) return forces
  return [...forces, { at: s.at, kind: 'm', theta: 0, label: `M_${s.name}`, angle: null, ...(u.moment === 2 ? { cw: true } : {}) }]
}

// alle Pfeile, die man setzen kann: Platz im Bild, damit es beim Antippen nicht springt
function reserveOf(m: Model, slots: readonly Slot[]): PlanarReaction[] {
  return slots.flatMap((s) => reactionsOf(m, s, { forces: linesOf(s).flatMap((line) => [{ line, theta: norm(line.line) }, { line, theta: norm(line.line + 180) }]), moment: 1 }))
}

function partsArrowFigure(m: Model, slots: readonly Slot[], choice: ArrowChoice): PlanarFigure {
  const users = slots.map((s) => ({ s, u: userOf(s.id, linesOf(s), choice) }))
  const joints = slots.filter((s): s is JointSlot => s.type === 'joint')
  const cut = new Set(users.filter((x) => x.s.type === 'joint' && touched(x.u)).map((x) => x.s.id))
  const sup = (ss: readonly JointSlot[]) => ss.map((s) => figSupport(s.aj.joint)).filter((x): x is PlanarSupport => x !== null)
  const discs = m.discs.flatMap((d, k) => (d ? [{ c: shiftPt(d.c, m.shift(k)), r: d.r }] : []))
  return {
    kind: 'planar',
    members: m.segs.flatMap((_, k) => segsAt(m, k).map(([a, b]) => ({ a, b }))),
    ...(discs.length > 0 ? { discs } : {}),
    supports: sup(joints.filter((s) => !cut.has(s.id))),
    loads: m.loads,
    points: slots.map((s) => ({ at: s.at, name: s.name })),
    dimsX: [],
    dimsY: [],
    reactions: users.flatMap((x) => reactionsOf(m, x.s, x.u)),
    ghosts: sup(joints.filter((s) => cut.has(s.id))),
    reserve: reserveOf(m, slots),
    ...(m.width !== null ? { width: m.width } : {}),
  }
}

// ---------------------------------------------------------------- Prüfen

// Urteil an einer Gruppe; sense: einseitige Verbindung auf der richtigen Linie, aber in der falschen Richtung (ob „gleich
// gerichtet“ oder „zieht bzw. drückt“, entscheidet das andere Schnittufer)
type SlotVerdict = { readonly kind: 'ok' } | { readonly kind: 'empty' } | { readonly kind: 'wrong'; readonly rule: string } | { readonly kind: 'sense' }

function judgeLinkEnd(s: LinkSlot, u: UserJoint): SlotVerdict {
  if (!touched(u)) return { kind: 'empty' }
  const wrong = (rule: string): SlotVerdict => ({ kind: 'wrong', rule })
  if (s.kind === 'gelenk') {
    if (u.moment > 0) return wrong('tm-frei-gelenk-moment')
    return u.forces.length < 2 ? wrong('tm-frei-vergessen') : { kind: 'ok' }
  }
  if (u.moment > 0) return wrong('tm-frei-moment')
  if (u.forces.length >= 2) return wrong('tm-frei-zwei')
  const f = u.forces[0]
  if (f.line.line !== lineOf(s.right!)) return wrong(s.kind === 'kontakt' ? 'tm-frei-walze' : 'tm-frei-richtung')
  return Math.round(norm(f.theta)) === Math.round(norm(s.right!)) ? { kind: 'ok' } : { kind: 'sense' }
}

type Result = { readonly s: Slot; readonly u: UserJoint; v: SlotVerdict }

// Urteile aller Gruppen, die beiden Schnittufer jeder Verbindung gegeneinander geprüft
function judgeSlots(slots: readonly Slot[], choice: ArrowChoice): Result[] {
  const results: Result[] = slots.map((s) => {
    const u = userOf(s.id, linesOf(s), choice)
    return { s, u, v: s.type === 'joint' ? judgeJoint(s.aj, u) : judgeLinkEnd(s, u) }
  })
  const links = new Set(slots.flatMap((s) => (s.type === 'link' ? [s.link] : [])))
  for (const i of links) {
    const ends = results.filter((r) => r.s.type === 'link' && r.s.link === i)
    const [a, b] = ends
    const kind = (a.s as LinkSlot).kind
    if (kind === 'gelenk') {
      if (a.v.kind !== 'ok' || b.v.kind !== 'ok') continue
      // gegengleich heißt: waagrecht und senkrecht je entgegengesetzt
      const sense = (u: UserJoint, role: Role) => Math.round(norm(u.forces.find((f) => f.line.role === role)!.theta))
      if (sense(a.u, 'h') === sense(b.u, 'h') || sense(a.u, 'v') === sense(b.u, 'v')) a.v = b.v = { kind: 'wrong', rule: 'tm-frei-gleich' }
      continue
    }
    // auf derselben Linie: falsche Richtung am einen Ufer und richtige am anderen heißt gleich gerichtet
    for (const [x, y] of [
      [a, b],
      [b, a],
    ] as const)
      if (x.v.kind === 'sense') x.v = { kind: 'wrong', rule: y.v.kind === 'ok' ? 'tm-frei-gleich' : kind === 'kontakt' ? 'tm-frei-eigene' : 'tm-frei-seil-druck' }
  }
  return results
}

const partnerOf = (results: readonly Result[], r: Result) =>
  r.s.type === 'link' ? results.find((x) => x.s.type === 'link' && r.s.type === 'link' && x.s.link === r.s.link && x.s.end !== r.s.end) : undefined

// richtige Namen eines Teils (Erklärung „kurz“)
function labelsOf(slots: readonly Slot[], k: number): string[] {
  return slots
    .filter((s) => s.part === k)
    .flatMap((s) => {
      if (s.type === 'joint') return correctArrows(s.aj.joint).map((a) => a.label)
      return s.kind === 'gelenk' ? [`F_{${s.name}x}`, `F_{${s.name}y}`] : [s.kind === 'seil' ? 'S' : `F_${s.name}`]
    })
}

const COUNT_WORDS: Readonly<Record<number, string>> = { 6: 'sechs', 9: 'neun' }

function correctText(m: Model, slots: readonly Slot[]): { detailed: string; short: string } {
  const unknowns = m.joints.reduce((sum, j) => sum + valence(j.joint.kind), 0) + m.links.reduce((sum, l) => sum + (l.kind === 'gelenk' ? 2 : 1), 0)
  const equations = 3 * m.segs.length
  const tail =
    m.plan === 'walzen'
      ? ' Alle Kräfte an einer Walze gehen durch ihren Mittelpunkt, auch die Kraft in $C$: Sie drückt die beiden Walzen gegengleich auseinander.'
      : m.plan === 'leiter'
        ? ' Gelenk und Seil wirken an beiden Schenkeln gegengleich; das Seil zieht beide zueinander, das Gelenk überträgt kein Moment. An welchem Schenkel die Gelenkkräfte in Achsrichtung zeigen, darfst du frei wählen.'
        : ` In jedem Gelenk wirken an beiden Teilen gleich große Kräfte, gegengleich, und kein Moment; an welchem Teil sie in Achsrichtung zeigen, darfst du frei wählen.${unknowns === equations ? ` Je Teil drei Gleichgewichtsbedingungen, zusammen ${COUNT_WORDS[equations] ?? equations} für ${COUNT_WORDS[unknowns] ?? unknowns} Unbekannte.` : ''}`
  const short = m.segs.map((_, k) => `${NAMES[m.plan].nom[k]}: ${labelsOf(slots, k).map((x) => `$${x}$`).join(', ')}`).join('; ')
  return { detailed: `${m.resultText}${tail}`, short }
}

function checkPartsChoice(m: Model, slots: readonly Slot[], choice: ArrowChoice): FreeVerdict {
  const results = judgeSlots(slots, choice)
  const where = (r: Result) => whereOf(m, r.s)
  const wrongs = results.filter((r) => r.v.kind === 'wrong')
  const empties = results.filter((r) => r.v.kind === 'empty')
  if (wrongs.length > 0) {
    const first = wrongs[0]
    const rule = mechErrorRule(first.v.kind === 'wrong' ? first.v.rule : '')
    // derselbe Fehler an beiden Schnittufern einer Verbindung (gleich gerichtete Gelenkkräfte): in einem Satz; heißen die Ufer
    // verschieden (Seil der Stehleiter: C und D), beide mit Namen
    const partner = partnerOf(results, first)
    const pair = partner !== undefined && partner.v.kind === 'wrong' && first.v.kind === 'wrong' && partner.v.rule === first.v.rule
    const at = !pair ? where(first) : partner.s.name === first.s.name ? `$${first.s.name}$ ${NAMES[m.plan].both}` : list([where(first), where(partner)])
    const others = wrongs.slice(1).filter((r) => !(pair && r === partner)).map(where)
    const many = rule.id === 'tm-frei-zwei' && first.u.forces.length > 2 ? ` Dort stehen sogar ${NUMBER_WORDS[first.u.forces.length] ?? first.u.forces.length} Kräfte.` : ''
    const message = `Er steckt in ${at}.${many}${others.length > 0 ? ` Auch in ${list(others)} stimmt es noch nicht.` : ''}${empties.length > 0 ? ` In ${list(empties.map(where))} fehlt noch etwas.` : ''}`
    return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why: rule.why }, message, marks: results.map((r) => [r.v.kind === 'wrong']) }
  }
  if (results.every((r) => r.v.kind === 'empty'))
    return { kind: 'unreadable', title: 'Noch keine Pfeile gesetzt.', message: 'Tippe unter dem Bild an, welche Kräfte und Momente an jedem Teil wirken.', marks: results.map(() => [true]) }
  if (empties.length > 0) {
    // sonst ist alles gesetzt, nur das Gegenstück einer Verbindung fehlt: Kräfte nur an einem Teil (typischer Fehler)
    if (empties.every((r) => r.s.type === 'link' && partnerOf(results, r)?.v.kind !== 'empty')) {
      const rule = mechErrorRule('tm-frei-ein-teil')
      return {
        kind: 'wrong',
        title: 'Nicht ganz.',
        error: { id: rule.id, name: rule.name, why: rule.why },
        message: `Er steckt in ${list(empties.map(where))}.`,
        marks: results.map((r) => [r.v.kind === 'empty']),
      }
    }
    return { kind: 'unfinished', title: 'Bisher richtig.', message: `In ${list(empties.map(where))} fehlt noch etwas.`, marks: results.map((r) => [r.v.kind === 'empty']) }
  }
  const turned = results.flatMap((r) => (r.s.type === 'joint' ? turnedNames(r.s.aj, r.u) : []))
  const turnedNote =
    turned.length === 0
      ? undefined
      : `${list(turned.map((n) => `$${n}$`))} hast du andersherum angenommen als üblich. Das ist erlaubt: Die Richtung einer Lagerkraft und den Drehsinn eines Moments darfst du frei annehmen. Ein negatives Ergebnis heißt dann nur, es wirkt andersherum.`
  return { kind: 'correct', title: 'Richtig!', ...(turnedNote ? { message: turnedNote } : {}), explanation: correctText(m, slots) }
}

// ---------------------------------------------------------------- Aufgabe

function promptOf(m: Model, slots: readonly Slot[]): string {
  switch (m.plan) {
    case 'teile':
      return 'Die beiden Teile sind schon im Gelenk getrennt. Setze an jedem Teil die Kräfte und Momente seiner Lager und im Gelenk. Die Lasten stehen schon im Bild.'
    case 'kette':
      return `Die drei Teile sind schon in den Gelenken getrennt. Setze an jedem Teil die Kräfte und Momente seiner Lager und in seinen Gelenken. Die Lasten stehen schon im Bild${m.span ? ', die Streckenlast über dem Gelenk schon geteilt' : ''}.`
    case 'walzen': {
      const rope = slots.some((s) => s.type === 'joint' && s.aj.joint.kind === 'seil')
      return `Die beiden Walzen liegen schon getrennt. Setze an jeder Walze die Kräfte und Momente überall, wo sie etwas berührt${rope ? ' oder hält' : ''}, auch in $C$ zwischen den Walzen. Die Gewichte stehen schon im Bild.`
    }
    case 'leiter':
      return 'Die beiden Schenkel sind schon getrennt. Setze an jedem Schenkel die Kräfte und Momente am Fuß, im Gelenk $G$ und am Seil. Die Lasten stehen schon im Bild.'
  }
}

const INSTRUCTION: Readonly<Record<Plan, string>> = {
  teile: 'Schneide jeden Teil frei',
  kette: 'Schneide jeden Teil frei',
  walzen: 'Schneide jede Walze frei',
  leiter: 'Schneide jeden Schenkel frei',
}

// Freier Modus der Stufen 4 und 5; „Lösungsweg aufdecken“ zeigt die Schritte des geführten Modus (das Ganze, dann Teil für Teil)
export function prepareArrowPartsTask(task: PartsSource): FreeTask {
  const m = modelOf(task)
  const slots = slotsOf(m)
  return {
    answerLabel: '',
    inputLabel: 'Pfeile',
    keyboard: { kind: 'vector' },
    check: () => ({ kind: 'unreadable', title: 'Setze die Pfeile über die Knöpfe unter dem Bild.' }),
    arrows: { groups: slots.map((s) => groupOfSlot(m, s)), prompt: promptOf(m, slots), figure: (choice) => partsArrowFigure(m, slots, choice) },
    checkArrows: (choice) => checkPartsChoice(m, slots, choice),
    instruction: INSTRUCTION[m.plan],
  }
}
