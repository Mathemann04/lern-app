import type { GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import type { BeamFigure, StaticsFigure } from './figure.ts'
import { type FArrow, type Joint, type Variant, correctArrows, figReaction, jointKey, wrongVariants } from './freeBody.ts'
import { type Cand, CARD_FREI, type Noun, arrowsPhrase, choice, derN, desN, describe, pickWrongs } from './freeBodyTasks.ts'
import type { AngleRef, Direction, Pt } from './planar.ts'
import type { FigAngle, PlanarFigure, PlanarLoad, PlanarReaction, PlanarSupport } from './planarFigure.ts'

// Lagerkräfte ab Stufe 3 (M11 Schritt 2d-3, docs/PLAN-M11.md): Die Aufgabe beginnt mit dem Freischneiden. Erst das richtige
// Freikörperbild des ganzen Tragwerks unter vier wählen, dann rechnen. Die falschen Bilder kommen aus denselben typischen
// Fehlern wie in der Tätigkeit „Freischneiden“ (freeBody.ts): ein Lager falsch ersetzt, eine Last vergessen, die Lager stehen
// gelassen, das Seil über die Rolle senkrecht oder auf Druck. Grundlage sind das Bild der Aufgabe (Lager, Lasten, Namen der
// Punkte) und ihr Freikörperbild (Lagerkräfte mit Namen, Richtung und Winkel, in Stufe 5 mit Steigungsdreieck). Der Schritt hat
// einen eigenen Zufall: Die übrigen Schritte und alle alten Nummern bleiben, wie sie waren.

const T = String.raw
const EPS = 1e-6
const samePt = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < EPS && Math.abs(a.y - b.y) < EPS
const norm = (t: number) => ((Math.round(t * 1e6) / 1e6) % 360 + 360) % 360

// Steigungsdreieck einer Richtung (Stufe 5): waagrechte Seite h, senkrechte Seite v
type Slope = { readonly h: number; readonly v: number }

// Anschluss des Tragwerks für das Freischneiden: Lager oder Seil über eine Rolle (kind 'rolle'), dazu das Steigungsdreieck
// seiner Kraftrichtung (Stufe 5), sonst null
export type CutJoint = { readonly joint: Joint; readonly slope: Slope | null }

export type CutModel = {
  // Bild der Aufgabe als ebenes Tragwerk (Stufe 3 aus dem Balken umgerechnet)
  readonly figure: PlanarFigure
  // Lager, nach ihrem Namen geordnet
  readonly joints: readonly CutJoint[]
  // Seile über eine feste Rolle (Nummer der Last in figure.loads)
  readonly ropes: readonly { readonly index: number; readonly cut: CutJoint }[]
  readonly noun: Noun
}

export const NOUN_BALKEN: Noun = { word: 'Balken', genus: 'm', genitive: 'Balkens' }
const NOUNS: Readonly<Record<string, Noun>> = {
  balken: NOUN_BALKEN,
  winkel: { word: 'Winkel', genus: 'm', genitive: 'Winkels' },
  rahmen: { word: 'Rahmen', genus: 'm', genitive: 'Rahmens' },
}
export const nounOfShape = (shape: string): Noun => NOUNS[shape] ?? NOUN_BALKEN

// ---------------------------------------------------------------- Stufe 3: Balken als ebenes Tragwerk

const onAxis = (x: number): Pt => ({ x, y: 0 })

function thetaOf(fx: number, fy: number): number {
  if (Math.abs(fx) < EPS) return fy > 0 ? 90 : 270
  if (Math.abs(fy) < EPS) return fx > 0 ? 0 : 180
  return norm((Math.atan2(fy, fx) * 180) / Math.PI)
}

const slopeAngle = (s: Slope): FigAngle => ({ ref: 'h', deg: (Math.atan2(s.v, s.h) * 180) / Math.PI, slope: s })

// Balken der Stufen 1 bis 3 (figure.ts) als ebenes Bild: dieselben Lager, Lasten und Namen; die Kraft im Loslager drückt
// senkrecht von unten wie in der Tätigkeit „Freischneiden“
export function beamPlanar(fig: BeamFigure): PlanarFigure {
  const supports: PlanarSupport[] = fig.supports.map((s) =>
    s.kind === 'einspannung' ? { kind: 'einspannung', at: onAxis(s.x), wall: s.side } : s.kind === 'fest' ? { kind: 'fest', at: onAxis(s.x) } : { kind: 'los', at: onAxis(s.x), normal: 90 },
  )
  const loads: PlanarLoad[] = fig.loads.map((l) => {
    if (l.kind === 'force') return { kind: 'force', at: onAxis(l.x), theta: thetaOf(l.fx, l.fy), label: l.label, angle: l.slope ? slopeAngle(l.slope) : null }
    if (l.kind === 'moment') return { kind: 'moment', at: onAxis(l.x), ccw: l.ccw, label: l.label }
    return { kind: 'line', x1: l.x1, x2: l.x2, y: 0, q1: l.q1, q2: l.q2, label: l.label }
  })
  // Freikörperbild: Die Kraft im Loslager (ein Lager mit nur einer senkrechten Lagerkraft) drückt von unten
  const losAt = (x: number) => !(fig.reactions ?? []).some((r) => r.x === x && r.dir === 'x')
  const reactions: PlanarReaction[] | undefined = fig.reactions?.map((r) => {
    if (r.dir === 'x') return { at: onAxis(r.x), kind: 'x', theta: 0, label: r.label, angle: null }
    if (r.dir === 'm') return { at: onAxis(r.x), kind: 'm', theta: 0, label: r.label, angle: null }
    return losAt(r.x) ? { at: onAxis(r.x), kind: 'push', theta: 90, label: r.label, angle: null } : { at: onAxis(r.x), kind: 'y', theta: 90, label: r.label, angle: null }
  })
  return {
    kind: 'planar',
    members: [{ a: onAxis(fig.beam.x1), b: onAxis(fig.beam.x2) }],
    supports,
    loads,
    points: fig.points.map((p) => ({ at: onAxis(p.x), name: p.name })),
    dimsX: fig.dims,
    dimsY: [],
    ...(reactions ? { reactions } : {}),
  }
}

const planarOf = (fig: StaticsFigure): PlanarFigure => {
  if (fig.kind === 'planar') return fig
  if (fig.kind === 'thing' || fig.kind === 'truss' || fig.kind === 'joint') throw new Error('Kein Tragwerk')
  return beamPlanar(fig)
}

// ---------------------------------------------------------------- Anschlüsse aus den Bildern

const angleRef = (a: FigAngle | null): AngleRef | null => (a ? { ref: a.ref, deg: a.deg } : null)

function nameAt(fig: PlanarFigure, at: Pt): string {
  const p = fig.points.find((q) => samePt(q.at, at))
  if (!p) throw new Error(`Kein Name am Lager (${at.x}, ${at.y})`)
  return p.name
}

const joint = (kind: Joint['kind'], name: string, at: Pt, dir: Direction, extra: Partial<Joint> = {}): Joint => ({ kind, name, at, dir, tilt: 0, into: 0, inner: false, ...extra })

// Lager mit der Richtung seiner Kraft aus dem Freikörperbild der Aufgabe (Loslager drückt, Pendelstütze und Seil ziehen)
function jointsOf(fig: PlanarFigure, result: PlanarFigure): CutJoint[] {
  const reactions = result.reactions ?? []
  // nach dem Namen: In den Texten steht A vor B
  const sorted = [...fig.supports].sort((a, b) => nameAt(fig, a.at).localeCompare(nameAt(fig, b.at)))
  return sorted.map((s): CutJoint => {
    const name = nameAt(fig, s.at)
    if (s.kind === 'fest') return { joint: joint('fest', name, s.at, { theta: 90, given: null }), slope: null }
    if (s.kind === 'einspannung') return { joint: joint('einspannung', name, s.at, { theta: 90, given: null }, { wall: s.wall }), slope: null }
    const style = s.kind === 'los' ? 'push' : 'pull'
    const r = reactions.find((x) => samePt(x.at, s.at) && x.kind === style)
    if (!r) throw new Error(`Keine Lagerkraft in ${name}`)
    const dir: Direction = { theta: norm(r.theta), given: angleRef(r.angle) }
    const slope = r.angle?.slope ?? null
    if (s.kind === 'los') {
      // Neigung der Gleitfläche gegen die Waagrechte = Winkel der Kraft gegen die Senkrechte
      const tilt = Math.round(Math.abs((dir.theta % 180) - 90))
      return { joint: joint('los', name, s.at, dir, { tilt }), slope }
    }
    if (s.kind === 'pendel' || s.kind === 'seil') return { joint: joint(s.kind, name, s.at, dir, { anchor: s.anchor }), slope }
    throw new Error(`Lager ${s.kind} kommt bei den Lagerkräften nicht vor`)
  })
}

function ropesOf(fig: PlanarFigure): { index: number; cut: CutJoint }[] {
  const out: { index: number; cut: CutJoint }[] = []
  fig.loads.forEach((l, index) => {
    if (l.kind !== 'rope') return
    const dir: Direction = { theta: norm(l.theta), given: angleRef(l.angle) }
    out.push({ index, cut: { joint: joint('rolle', l.label, l.at, dir, { anchor: l.pulley }), slope: l.angle?.slope ?? null } })
  })
  return out
}

export function cutModel(statics: StaticsFigure, result: StaticsFigure, noun: Noun): CutModel {
  const figure = planarOf(statics)
  return { figure, joints: jointsOf(figure, planarOf(result)), ropes: ropesOf(figure), noun }
}

// ---------------------------------------------------------------- Bilder

// ein Anschluss anders freigeschnitten (typischer Fehler), eine Last vergessen, die Lager stehen noch da
export type CutChange = { readonly at: CutJoint; readonly variant: Variant }
export type CutOpts = { readonly change?: CutChange; readonly drop?: number; readonly keepAll?: boolean }

const arrowsOf = (c: CutJoint, opts: CutOpts): readonly FArrow[] => (opts.change?.at === c ? opts.change.variant.arrows : correctArrows(c.joint))

// Winkel am Pfeil: wie gegeben; mit Steigungsdreieck (Stufe 5) dasselbe Dreieck längs der eigenen Richtung, quer dazu gedreht
function angleOf(a: FArrow, c: CutJoint): FigAngle | null {
  if (a.kind !== 'force' || !a.given) return null
  if (!c.slope) return { ref: a.given.ref, deg: a.given.deg }
  const own = c.joint.dir.given
  return slopeAngle(own && own.ref === a.given.ref ? c.slope : { h: c.slope.v, v: c.slope.h })
}

const reactionOf = (a: FArrow, c: CutJoint): PlanarReaction => ({ ...figReaction(a), angle: angleOf(a, c) })

// Freikörperbild des ganzen Tragwerks als Antwort (ohne Maßketten)
export function cutFigure(m: CutModel, opts: CutOpts = {}): PlanarFigure {
  const loads: PlanarLoad[] = m.figure.loads.flatMap((l, i): PlanarLoad[] => {
    if (i === opts.drop) return []
    const rope = m.ropes.find((r) => r.index === i)
    if (!rope) return [l]
    // das Seil über die Rolle ist durchgeschnitten: G als Last in Seilrichtung (oder wie im falschen Bild)
    const arrows = arrowsOf(rope.cut, opts).flatMap((a): PlanarLoad[] => (a.kind === 'force' ? [{ kind: 'force', at: a.at, theta: a.theta, label: l.label, angle: angleOf(a, rope.cut) }] : []))
    return opts.keepAll ? [l, ...arrows] : arrows
  })
  return {
    kind: 'planar',
    members: m.figure.members,
    supports: opts.keepAll ? m.figure.supports : [],
    loads,
    points: m.figure.points,
    dimsX: [],
    dimsY: [],
    reactions: m.joints.flatMap((c) => arrowsOf(c, opts).map((a) => reactionOf(a, c))),
    compact: true,
  }
}

// ---------------------------------------------------------------- Schritt

const allOf = (m: CutModel): readonly CutJoint[] => [...m.joints, ...m.ropes.map((r) => r.cut)]

// Was ein Bild physikalisch zeigt: je Anschluss seine Kräfte (wie in der Tätigkeit „Freischneiden“), vergessene Last, Lager
function cutKey(m: CutModel, opts: CutOpts): string {
  const parts = allOf(m).map((c) => jointKey(c.joint, arrowsOf(c, opts), false))
  return `${parts.join(';')}|${opts.drop ?? '-'}|${opts.keepAll ? 'K' : ''}`
}

// für alle Antworten gleich neutral beschrieben (Vorlesehilfen): Pfeile je Punkt, Seil über die Rolle, Lasten, Lager noch da
export function describeCut(m: CutModel, opts: CutOpts): string {
  const at = m.joints.map((c) => `in $${c.joint.name}$ ${describe(arrowsOf(c, opts), false)}`)
  const ropes = m.ropes.map((r) => `am Seil über die Rolle ${describe(arrowsOf(r.cut, opts), false)}`)
  const loads = m.figure.loads.filter((l, i) => i !== opts.drop && l.kind !== 'rope').map((l) => `$${l.label}$`)
  const kept = opts.keepAll ? ', die Lager sind noch eingezeichnet' : ''
  return `Freikörperbild: ${[...at, ...ropes].join('; ')}; Lasten ${loads.length > 0 ? loads.join(', ') : 'keine'}${kept}`
}

// Lager, deren Freischneiden etwas Besonderes hat (nicht Festlager und waagrecht gelagertes Loslager): Ihre Fehler kommen zuerst
const marked = (c: CutJoint) => c.joint.kind !== 'fest' && !(c.joint.kind === 'los' && c.joint.tilt === 0)

const CARD_WERT = 'tm-wertigkeit'
const CARD_ROLLE = 'tm-rolle'

export function cutStep(rng: Rng, m: CutModel): GuidedStep {
  const all = allOf(m)
  const cand = (opts: CutOpts, rule: string): Cand => ({ content: describeCut(m, opts), figure: cutFigure(m, opts), rule, key: cutKey(m, opts) })
  const variants = (c: CutJoint): Cand[] =>
    wrongVariants(c.joint)
      .filter((v) => !v.keep)
      .map((v) => cand({ change: { at: c, variant: v } }, v.rule))
  const special = rng.pick(all.some(marked) ? all.filter(marked) : all)
  const others: Cand[] = all.filter((c) => c !== special).flatMap(variants)
  m.figure.loads.forEach((l, i) => {
    if (l.kind !== 'rope') others.push(cand({ drop: i }, 'tm-frei-vergessen'))
  })
  others.push(cand({ keepAll: true }, 'tm-frei-lager-bleibt'))
  const first = variants(special)
  const wrongs = pickWrongs(rng, [...first, ...others], first)
  const choices = rng.shuffle([choice('richtig', describeCut(m, {}), true, cutFigure(m)), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  const noun = m.noun
  const list = [...m.joints.map((c) => `${arrowsPhrase(c.joint)} in $${c.joint.name}$`)]
  const listText = list.length > 1 ? `${list.slice(0, -1).join(', ')} und ${list.at(-1)}` : list[0]
  const rope = m.ropes.length > 0 ? T` Das Seil über die Rolle ist durchgeschnitten: Dort zieht $G$ in Seilrichtung, zur Rolle hin.` : ''
  const unknowns = m.joints.flatMap((c) => correctArrows(c.joint).map((a) => a.label))
  return {
    id: 'frei',
    title: 'Freischneiden',
    question: `Erst freischneiden, dann rechnen: Welches Freikörperbild ${desN(noun)} ist richtig?`,
    choices,
    // ganze Freikörperbilder untereinander, am Handy wären sie nebeneinander zu klein
    pictureColumns: 1,
    hint: 'Prüfe jedes Lager einzeln: Ist es entfernt und durch genau seine Kräfte ersetzt? Und sind alle Lasten noch da?',
    explanation: {
      detailed: `Im Freikörperbild ist ${derN(noun)} von allen Lagern gelöst. An ihrer Stelle stehen ihre Kräfte: ${listText}.${rope} Die Lasten bleiben, wie sie sind. Zusammen ${unknowns.length === 3 ? 'drei' : unknowns.length} Unbekannte, so viele wie Gleichgewichtsbedingungen: Mit diesem Bild stellst du jetzt die Gleichungen auf.`,
      short: `${listText}, alle Lasten`,
    },
    established: [T`\text{Unbekannt: } ${unknowns.join(',\\ ')}`],
    cards: [CARD_FREI, CARD_WERT, ...(m.ropes.length > 0 ? [CARD_ROLLE] : [])],
  }
}

// Aufgabe mit dem Freischneiden vorweg; Zufall nur aus der Nummer, unabhängig von den übrigen Schritten
export function withCutStep<X extends GuidedTaskBase & { readonly statics: StaticsFigure; readonly resultStatics: StaticsFigure }>(task: X, noun: Noun): X {
  const step = cutStep(createRng(`tm-lager-frei:${task.ref.level}:${task.ref.seed}`), cutModel(task.statics, task.resultStatics, noun))
  return { ...task, steps: [step, ...task.steps], cards: [...new Set([...step.cards, ...task.cards])] }
}
