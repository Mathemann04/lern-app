import type { GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { type MechAnswer, type MechFollow, UNIT_KN, UNIT_KNM } from './free.ts'
import { type Joint, physSupport } from './freeBody.ts'
import {
  CARD_GELENK,
  type Geo4,
  type PartsScene,
  type Placed,
  type Side,
  geoBogen,
  geoDrei,
  geoEinspannung,
  geoHaengt,
  geoMast,
  geoRahmen,
  mirror,
  partsFigure,
  partsSceneFigure,
  partsSceneOf,
  partsStep,
  placeLoad,
  solveParts,
} from './freeBodyParts.ts'
import { capital, nameLoads, weighted, whatOf } from './freeBodyTasks.ts'
import {
  CARD_GLEICHGEWICHT,
  CARD_MOMENT,
  CARD_RAHMEN,
  CARD_SCHRAEG,
  CARD_SCHRAEGES_LAGER,
  type Ctx,
  type Term,
  UNITS_NOTE,
  type Wrong,
  coefValue,
  eqTex,
  lineStep,
  loadTerms,
  magTex,
  options,
  roundedAnswer,
  solveTerms,
  termTex,
  termValue,
  unknownTerms,
  valueStep,
  wrongEquations,
} from './frameTasks.ts'
import { type PLine, type PLoad, type PSupport, type Pt, type Trig, type Unknown, axisDir, component, dec, kNd, kNmd, lineResultant, trigTex, trigValue, unknownsOf } from './planar.ts'
import type { PlanarFigure } from './planarFigure.ts'

// Tätigkeit „Lagerkräfte“, Baustein „Mehrteilig mit Gelenk“ (M11 Schritt 3b, docs/PLAN-M11.md), Stufe 4 mit echten Zahlen:
// Gelenkträger (auf drei Lagern, mit Einspannung, eingehängter Teil), Dreigelenkrahmen und -bogen, Gelenkrahmen (eingespannter
// Stiel, oben im Gelenk ein Riegel oder schräger Stab). Gestalten und Lage der Lasten kommen aus dem Freischneiden
// (freeBodyParts.ts, Schritt 2c-1), hier mit Beträgen wie auf den Übungsblättern. Kette: Bestimmtheit abzählen, im Gelenk
// trennen (Bild der getrennten Teile), die erste Gleichung mit nur einer Unbekannten wählen, dann der Reihe nach: am Teil
// ΣM um das Gelenk, am Ganzen ΣM um ein Lager (zwei Festlager auf verschiedener Höhe: beide zusammen als Gleichungssystem),
// die Kräftesummen am Ganzen, die Gelenkkräfte am Teil, an dem sie gegengleich wirken, und die Probe am ganzen Tragwerk (das
// Gelenk wie erstarrt). Die Reihenfolge sucht plan() selbst: immer die nächste Gleichung mit nur einer Unbekannten. Bekannte
// Werte setzt jede Gleichung gerundet ein, so wie man selbst weiterrechnet. Immer allein (wie die Bestimmtheit).

export const MEHRTEILIG_BLOCK = 'mehrteilig'
export const isMehrteiligRef = (ref: TaskRef): boolean => seedBlock(ref.seed)?.block === MEHRTEILIG_BLOCK

const T = String.raw
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9
// auf zwei Stellen runden, die Hälfte vom Null weg wie von Hand (2,665 → 2,67): Erst das Rauschen der Kommazahlen wegrunden
// (2,665 · 100 ist im Rechner 266,49999…)
export const round2 = (v: number): number => (Math.sign(v) * Math.round(Number((Math.abs(v) * 100).toPrecision(12)))) / 100 || 0
export const CARD_MEHRTEILIG = 'tm-mehrteilig'
export const CARD_BESTIMMT = 'tm-bestimmt'

// ---------------------------------------------------------------- Gestalten und Lasten

type Plan = { readonly weight: number; readonly make: (rng: Rng) => Geo4 }

function onLedge(rng: Rng): Geo4 {
  for (let i = 0; i < 40; i++) {
    const g = geoRahmen(rng)
    if (g.tag.endsWith('absatz')) return g
  }
  return geoRahmen(rng)
}

// wie beim Freischneiden, aber nur mit den Lagern der Lagerkraft-Aufgaben (ohne Feder und glatte Flächen)
const PLANS: readonly Plan[] = [
  { weight: 3, make: (rng) => geoDrei(rng, rng.pick(['los', 'los', 'los', 'pendel', 'losschraeg', 'seil'] as const)) },
  { weight: 2, make: (rng) => geoHaengt(rng, rng.pick(['los', 'los', 'pendel', 'seil'] as const)) },
  { weight: 2, make: (rng) => geoEinspannung(rng, rng.pick(['los', 'los', 'pendel', 'losschraeg', 'seil'] as const)) },
  { weight: 3, make: (rng) => geoRahmen(rng) },
  // Dreigelenkrahmen mit einem Festlager auf einem Absatz (Gleichungssystem, wie in der Klausur): öfter als in geoRahmen allein
  { weight: 1, make: (rng) => onLedge(rng) },
  { weight: 2, make: (rng) => geoBogen(rng) },
  { weight: 2, make: (rng) => geoMast(rng, rng.pick(['los', 'los', 'pendel', 'losschraeg', 'seil'] as const)) },
]

const FORCES = [2, 2.5, 3, 4, 5, 6, 8, 10, 12]
const MOMENTS = [2, 3, 4, 5, 6, 8]
const Q0 = [1, 1.5, 2, 3, 4]

// zwei oder drei Lasten, jeder Teil mindestens eine (Abstände wie beim Freischneiden); eine Dreieckslast nur 1,5 m lang (ihr
// Schwerpunkt liegt dann auf 0,5 m genau), sonst rechteckig: Alle Hebelarme in den Gleichungen sind genau
function placeAll(rng: Rng, g: Geo4): Placed[] | null {
  const count = rng.pick([2, 2, 3])
  const order: Side[] = rng.shuffle([0, 1] as Side[])
  if (count === 3) order.push(rng.chance(0.5) ? 0 : 1)
  const placed: Placed[] = []
  for (const part of order) {
    let one: Placed | null = null
    for (let i = 0; i < 6 && !one; i++) one = placeLoad(rng, g, part, placed)
    if (!one) return null
    const l = one.load
    if (l.kind === 'line' && l.shape !== 'rect' && !near(l.x2 - l.x1, 1.5)) one = { ...one, load: { ...l, shape: 'rect' }, code: one.code.replace(/^q(rise|fall)/, 'qrect') }
    placed.push(one)
  }
  return placed
}

function withMagnitude(l: PLoad, rng: Rng): PLoad {
  if (l.kind === 'force') return { ...l, magnitude: rng.pick(FORCES) }
  if (l.kind === 'moment') return { ...l, m: Math.sign(l.m) * rng.pick(MOMENTS) }
  // Dreieckslast (1,5 m) nur mit 2 oder 4 kN/m: Ihre Ersatzkraft ist dann genau (1,5 bzw. 3 kN)
  if (l.kind === 'line') return { ...l, q0: rng.pick(l.shape === 'rect' ? Q0 : [2, 4]) }
  return l
}

// Gestalt mit Lasten (ohne Beträge), gespiegelt oder nicht; form ohne Beträge
type Shape = { readonly geo: Geo4; readonly placed: readonly Placed[]; readonly form: string }

function makeShape(rng: Rng): Shape | null {
  const g0 = weighted(rng, PLANS).make(rng)
  for (let t = 0; t < 25; t++) {
    const placed0 = placeAll(rng, g0)
    if (!placed0) continue
    const flip = rng.chance(0.5)
    const { geo, placed } = flip ? mirror(g0, placed0) : { geo: g0, placed: placed0 }
    const form = `tm-lager|4|${MEHRTEILIG_BLOCK}|${g0.plan}|${g0.tag}|${flip ? 's' : 'n'}|${placed0
      .map((p) => `${p.part}${p.code}`)
      .sort()
      .join(',')}`
    return { geo, placed, form }
  }
  return null
}

// Szene mit Namen (Lager A, B, C von links, bei gleichem x von unten) und Beträgen; null, wenn sie nicht statisch bestimmt ist,
// beinahe beweglich, oder ein Seil drückt (partsSceneOf)
function sceneOf(shape: Shape, rng: Rng): PartsScene | null {
  const g = shape.geo
  const order = g.joints.map((j, i) => ({ j, i })).sort((p, q) => p.j.joint.at.x - q.j.joint.at.x || p.j.joint.at.y - q.j.joint.at.y)
  const joints = g.joints.map((j, i) => ({ joint: { ...j.joint, name: 'ABC'[order.findIndex((o) => o.i === i)] }, part: j.part }))
  const loads = nameLoads(shape.placed.map((p) => withMagnitude(p.load, rng)))
  return partsSceneOf(rng, { plan: g.plan, parts: g.parts, hinge: g.hinge, joints, loads: loads.map((load, i) => ({ load, part: shape.placed[i].part })) }, () => shape.form)
}

// ---------------------------------------------------------------- Unbekannte und Gleichungen

// Körper einer Gleichung: das ganze Tragwerk (Gelenk wie erstarrt, die Gelenkkräfte heben sich auf) oder ein getrennter Teil
export type Body = 'ganz' | Side
type Sup = { readonly joint: Joint; readonly part: Side; readonly us: readonly Unknown[] }

export type GelenkModel = {
  readonly scene: PartsScene
  readonly sups: readonly Sup[]
  // Gelenkkräfte: am Teil scene.positive in positiver Achsrichtung, am anderen gegengleich
  readonly gx: Unknown
  readonly gy: Unknown
  readonly exact: ReadonlyMap<string, number>
}

export const hingeSign = (scene: PartsScene, k: Side): 1 | -1 => (scene.positive === k ? 1 : -1)
export const otherSide = (k: Side): Side => (k === 0 ? 1 : 0)

export function modelOf(scene: PartsScene): GelenkModel | null {
  const sups: Sup[] = scene.joints.map((joint, i) => {
    const ps = physSupport(joint)
    if (!ps) throw new Error(`Kein Lager in ${joint.name}`)
    return { joint, part: scene.jointPart[i], us: unknownsOf({ shape: 'rahmen', members: [], supports: [ps], loads: [] }) }
  })
  const g: PSupport = { kind: 'fest', name: 'G', at: scene.hinge }
  const gx: Unknown = { kind: 'fx', name: 'F_{Gx}', at: scene.hinge, support: g }
  const gy: Unknown = { kind: 'fy', name: 'F_{Gy}', at: scene.hinge, support: g }
  const sol = solveParts(
    scene.joints.map((joint, i) => ({ joint, part: scene.jointPart[i] })),
    scene.hinge,
    scene.loads.map((load, i) => ({ load, part: scene.loadPart[i] })),
  )
  if (!sol) return null
  // solveParts nimmt die Gelenkkräfte positiv am linken Teil
  const flip = scene.positive === 0 ? 1 : -1
  const exact = new Map(sol.unknowns.map((u, i) => [u.name, (u.name === 'F_{Gx}' || u.name === 'F_{Gy}' ? flip : 1) * (Math.abs(sol.values[i]) < 1e-9 ? 0 : sol.values[i])]))
  for (const u of [...sups.flatMap((s) => s.us), gx, gy]) if (!exact.has(u.name)) throw new Error(`Kein Wert für ${u.name}`)
  return { scene, sups, gx, gy, exact }
}

// Unbekannte eines Körpers mit dem Vorzeichen, mit dem sie dort wirken (Gelenkkräfte am anderen Teil gegengleich)
export function unknownsAt(m: GelenkModel, body: Body): { readonly u: Unknown; readonly s: 1 | -1 }[] {
  const out: { u: Unknown; s: 1 | -1 }[] = []
  for (const sp of m.sups) if (body === 'ganz' || body === sp.part) for (const u of sp.us) out.push({ u, s: 1 })
  if (body !== 'ganz') {
    const s = hingeSign(m.scene, body)
    out.push({ u: m.gx, s }, { u: m.gy, s })
  }
  return out
}

const bodyLoads = (m: GelenkModel, body: Body): PLoad[] => m.scene.loads.filter((_, i) => body === 'ganz' || m.scene.loadPart[i] === body)

export type Point = { readonly name: string; readonly at: Pt }
export type MomentSpec = { readonly body: Body; readonly kind: 'M'; readonly about: Point }
export type SumSpec = { readonly body: Body; readonly kind: 'x' | 'y' }
export type EqSpec = MomentSpec | SumSpec

export const sameSpec = (a: EqSpec, b: EqSpec) => a.body === b.body && a.kind === b.kind && (a.kind !== 'M' || (b.kind === 'M' && a.about.name === b.about.name))

// Kommt die Unbekannte in der Gleichung vor?
export function contains(spec: EqSpec, u: Unknown): boolean {
  if (spec.kind === 'M') return unknownTerms(u, spec.about.at).length > 0
  if (u.kind === 'm') return false
  if (u.kind === 'fx') return spec.kind === 'x'
  if (u.kind === 'fy') return spec.kind === 'y'
  return component(u.dir, spec.kind).sign !== 0
}

export const openIn = (m: GelenkModel, spec: EqSpec, known: ReadonlySet<string> | ReadonlyMap<string, number>): Unknown[] =>
  unknownsAt(m, spec.body)
    .filter(({ u }) => !known.has(u.name) && contains(spec, u))
    .map(({ u }) => u)

export const where = (b: Body) => (b === 'ganz' ? 'am ganzen Tragwerk' : b === 0 ? 'am linken Teil' : 'am rechten Teil')
export const bodyTag = (b: Body) => (b === 'ganz' ? T`\text{ganz:}` : b === 0 ? T`\text{links:}` : T`\text{rechts:}`)
export const eqName = (spec: EqSpec) => (spec.kind === 'M' ? T`\sum M^{(${spec.about.name})} = 0` : T`\sum F_${spec.kind} = 0`)
export const eqLabel = (spec: EqSpec) => `$${eqName(spec)}$ ${where(spec.body)}`
export const listText = (xs: readonly string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} und ${xs.at(-1)}` : (xs[0] ?? ''))
// Minus am Anfang einer Zeile nach „links:“ usw. als Vorzeichen setzen (sonst setzt KaTeX es mit Abstand wie ein Rechenzeichen)
export const lead = (tex: string) => (tex.startsWith('-') ? `{-}${tex.slice(1).trimStart()}` : tex)

// ---------------------------------------------------------------- Reihenfolge der Gleichungen

export type Stage =
  | { readonly kind: 'one'; readonly spec: EqSpec; readonly target: Unknown }
  | { readonly kind: 'two'; readonly specs: readonly [MomentSpec, MomentSpec]; readonly targets: readonly [Unknown, Unknown] }
  | { readonly kind: 'gelenk'; readonly body: Side }

// Immer die nächste Gleichung mit nur einer Unbekannten: erst am Teil ΣM um das Gelenk, dann am Ganzen ΣM um ein Lager
// (Festlager und Einspannung zuerst; je eine), dann die Kräftesummen am Ganzen, zuletzt die Gelenkkräfte am Teil, an dem sie
// gegengleich wirken. Findet sich am Anfang keine, zwei Momentengleichungen mit denselben zwei Unbekannten (Festlager auf
// verschiedener Höhe). null, wenn es so nicht aufgeht
export function plan(m: GelenkModel): Stage[] | null {
  const known = new Set<string>()
  const stages: Stage[] = []
  const G: Point = { name: 'G', at: m.scene.hinge }
  const points: Point[] = [...m.sups].sort((a, b) => b.us.length - a.us.length || a.joint.name.localeCompare(b.joint.name)).map((s) => ({ name: s.joint.name, at: s.joint.at }))
  const total = m.sups.reduce((n, s) => n + s.us.length, 0) + 2
  let partM = false
  let wholeM = false
  const take = (spec: EqSpec, u: Unknown) => {
    stages.push({ kind: 'one', spec, target: u })
    known.add(u.name)
  }
  for (let guard = 0; guard < 12 && known.size < total; guard++) {
    if (!partM) {
      const spec = ([0, 1] as const).map((k): MomentSpec => ({ body: k, kind: 'M', about: G })).find((s) => openIn(m, s, known).length === 1)
      if (spec) {
        take(spec, openIn(m, spec, known)[0])
        partM = true
        continue
      }
    }
    if (!wholeM) {
      const spec = points.map((p): MomentSpec => ({ body: 'ganz', kind: 'M', about: p })).find((s) => openIn(m, s, known).length === 1)
      if (spec) {
        take(spec, openIn(m, spec, known)[0])
        wholeM = true
        continue
      }
    }
    const sum = (['y', 'x'] as const).map((a): SumSpec => ({ body: 'ganz', kind: a })).find((s) => openIn(m, s, known).length === 1)
    if (sum) {
      take(sum, openIn(m, sum, known)[0])
      continue
    }
    const supportsOpen = m.sups.some((s) => s.us.some((u) => !known.has(u.name)))
    if (!supportsOpen && !known.has(m.gx.name)) {
      stages.push({ kind: 'gelenk', body: m.scene.positive === 0 ? 1 : 0 })
      known.add(m.gx.name)
      known.add(m.gy.name)
      continue
    }
    if (stages.length === 0) {
      let two: Stage | null = null
      for (const p of points)
        for (const k of [0, 1] as const) {
          if (two) break
          const a: MomentSpec = { body: 'ganz', kind: 'M', about: p }
          const b: MomentSpec = { body: k, kind: 'M', about: G }
          const ua = openIn(m, a, known)
          const ub = openIn(m, b, known)
          if (ua.length === 2 && ub.length === 2 && ua.every((u) => ub.includes(u))) two = { kind: 'two', specs: [a, b], targets: [ua[0], ua[1]] }
        }
      if (two && two.kind === 'two') {
        stages.push(two)
        for (const u of two.targets) known.add(u.name)
        partM = true
        wholeM = true
        continue
      }
    }
    return null
  }
  return known.size === total ? stages : null
}

// ---------------------------------------------------------------- Gleichungen mit Zahlen

// Bekannte Größe als Last mit ihrem (gerundeten) Wert, so wie sie in die nächste Gleichung eingesetzt wird
function knownLoad(u: Unknown, s: 1 | -1, v: number): PLoad {
  if (u.kind === 'm') return { kind: 'moment', name: u.name, at: u.at, m: s * v }
  if (u.kind === 'fx') return { kind: 'force', name: u.name, at: u.at, magnitude: v, dir: axisDir(s > 0 ? 0 : 180) }
  if (u.kind === 'fy') return { kind: 'force', name: u.name, at: u.at, magnitude: v, dir: axisDir(s > 0 ? 90 : 270) }
  return { kind: 'force', name: u.name, at: u.at, magnitude: v, dir: u.dir }
}

// inserted: eingesetzte bekannte Größen (im Text genannt); deps: alle bekannten Größen mit Hebelarm, auch die mit dem Wert null (sie
// stehen nicht da, aber wer einen falschen Wert einsetzt, rechnet mit ihm weiter: Folgefehler)
export type MomentEq = { readonly eq: Term[]; readonly loads: PLoad[]; readonly inserted: Unknown[]; readonly deps: readonly { readonly u: Unknown; readonly s: 1 | -1 }[] }

// Momentengleichung: die offenen Unbekannten (Gelenkkräfte am anderen Teil mit Minus), dann die Lasten des Körpers, dann die
// eingesetzten bekannten Größen
export function momentEq(m: GelenkModel, spec: MomentSpec, known: ReadonlyMap<string, number>): MomentEq {
  const loads: PLoad[] = [...bodyLoads(m, spec.body)]
  const inserted: Unknown[] = []
  const deps: { u: Unknown; s: 1 | -1 }[] = []
  const unknown: Term[] = []
  for (const { u, s } of unknownsAt(m, spec.body)) {
    const v = known.get(u.name)
    if (v !== undefined) {
      if (loadTerms(knownLoad(u, s, 1), 0, spec.about.at).length === 0) continue
      deps.push({ u, s })
      if (!near(v, 0)) {
        loads.push(knownLoad(u, s, v))
        inserted.push(u)
      }
      continue
    }
    for (const t of unknownTerms(u, spec.about.at)) unknown.push(s < 0 && t.kind === 'unknown' ? { ...t, sign: (t.sign * -1) as 1 | -1 } : t)
  }
  return { eq: [...unknown, ...loads.flatMap((l, i) => loadTerms(l, i, spec.about.at))], loads, inserted, deps }
}

// Ableitung des Werts einer Gleichung nach einer eingesetzten Größe (für Folgefehler im freien Modus)
function insertedSlope(spec: MomentSpec, u: Unknown, s: 1 | -1, coef: number): number {
  const d = loadTerms(knownLoad(u, s, 1), 0, spec.about.at).reduce((acc, t) => acc + termValue(t), 0)
  return -d / coef
}

const unitOf = (u: Unknown) => (u.kind === 'm' ? kNmd : kNd)
const knownText = (us: readonly Unknown[], known: ReadonlyMap<string, number>) =>
  us.length === 0 ? '' : ` Setze ${listText(us.map((u) => T`$${u.name} = ${unitOf(u)(known.get(u.name)!)}$`))} ein.`

// ---------------------------------------------------------------- Schritte

export const sideWord = (k: Side) => (k === 0 ? 'linken' : 'rechten')
// Lager in Worten ohne Artikel: „Festlager in $A$“, „schräges Loslager in $C$“
const bare = (j: Joint) => whatOf(j).replace(/^das schräge /, 'schräges ').replace(/^(das|die|der) /, '')

// falsch abgezählt: Teile, Lagerreaktionen und Zwischenreaktionen mit ihrem Fehler (in keiner Reihenfolge; auch in der Klausuraufgabe
// „Mehrteiliges Tragwerk“, M11 Schritt 4a)
export type Count = { readonly n: number; readonly a: number; readonly z: number; readonly rule: string }
export function wrongCounts(m: GelenkModel): Count[] {
  const a = m.sups.reduce((n, s) => n + s.us.length, 0)
  return [
    { n: 2, a, z: 4, rule: 'tm-bestimmt-z-doppelt' },
    { n: 2, a, z: 3, rule: 'tm-bestimmt-gelenk-moment' },
    { n: 1, a, z: 0, rule: 'tm-bestimmt-gelenk-uebersehen' },
    { n: 2, a, z: 0, rule: 'tm-bestimmt-z-vergessen' },
    { n: 2, a: m.sups.length, z: 2, rule: 'tm-bestimmt-lager-gezaehlt' },
    ...(m.sups.some((s) => s.joint.kind === 'einspannung') ? [{ n: 2, a: a - 1, z: 2, rule: 'tm-bestimmt-einspannung' }] : []),
  ]
}
export const verdictOf = (f: number) => (f === 0 ? 'statisch bestimmt' : f < 0 ? `${-f}-fach statisch unbestimmt` : 'verschieblich')

// Erst prüfen: n, a, z abzählen
export function bestimmtStep(m: GelenkModel, rng: Rng): GuidedStep | null {
  const a = m.sups.reduce((n, s) => n + s.us.length, 0)
  if (a !== 4) throw new Error('Mehrteilig: nicht vier Lagerreaktionen')
  const fmt = (n: number, aa: number, z: number, word?: string) => {
    const f = 3 * n - aa - z
    return T`$n = ${n},\ a = ${aa},\ z = ${z}$: $f = ${n === 1 ? '3' : T`3\cdot ${n}`} - ${aa}${z > 0 ? ` - ${z}` : ''} = ${f}$, ${word ?? verdictOf(f)}`
  }
  const wrongs: Wrong[] = [
    ...wrongCounts(m).map((w) => ({ content: fmt(w.n, w.a, w.z), rule: w.rule })),
    { content: fmt(2, a, 2, 'statisch unbestimmt'), rule: 'tm-bestimmt-abzaehlen' },
  ]
  const choices = options(rng, fmt(2, a, 2), rng.shuffle(wrongs))
  if (!choices) return null
  const lager = listText(m.sups.map((s) => `${bare(s.joint)} (${s.us.length})`))
  return {
    id: 'abzaehlen',
    title: 'Erst prüfen',
    question: 'Lässt sich das Tragwerk mit dem Gleichgewicht allein berechnen? Zähle Teile $n$, Lagerreaktionen $a$ und Zwischenreaktionen $z$.',
    choices,
    hint: T`Jedes starre Teil zwischen den Gelenken hat drei Gleichgewichtsbedingungen. Zähle je Lager seine Reaktionen (Festlager 2, Loslager, Pendelstütze und Seil je 1, Einspannung 3) und je Gelenk zwei Kräfte: $f = 3n - a - z$.`,
    explanation: {
      detailed: T`Zwei Teile, im Gelenk $G$ verbunden: $n = 2$. Lagerreaktionen: ${capital(lager)}, zusammen $a = ${a}$. Das Gelenk überträgt zwei Kräfte und kein Moment: $z = 2$. Also $f = 3\cdot 2 - ${a} - 2 = 0$, sechs Gleichungen für sechs Unbekannte. Ein Ausnahmefall liegt nicht vor (die Lager halten beide Teile fest): Das Tragwerk ist statisch bestimmt.`,
      short: T`$f = 3\cdot 2 - ${a} - 2 = 0$: statisch bestimmt`,
    },
    established: T`f = 3\cdot 2 - ${a} - 2 = 0`,
    cards: [CARD_BESTIMMT],
  }
}

// Gleichungen, die als falsche Antwort taugen, mit ihrem Fehler (in keiner Reihenfolge)
function startCandidates(m: GelenkModel): EqSpec[] {
  const G: Point = { name: 'G', at: m.scene.hinge }
  const pts = m.sups.map((s) => ({ name: s.joint.name, at: s.joint.at, part: s.part }))
  return [
    { body: 'ganz', kind: 'M', about: G },
    { body: 0, kind: 'M', about: G },
    { body: 1, kind: 'M', about: G },
    ...pts.map((p): EqSpec => ({ body: 'ganz', kind: 'M', about: p })),
    ...pts.map((p): EqSpec => ({ body: p.part, kind: 'M', about: p })),
    { body: 'ganz', kind: 'y' },
    { body: 'ganz', kind: 'x' },
  ]
}

const dropText = (m: GelenkModel, spec: MomentSpec, target: Unknown): string => {
  const others = unknownsAt(m, spec.body)
    .map(({ u }) => u)
    .filter((u) => u !== target && !contains(spec, u))
  const gelenk = spec.body === 'ganz' ? 'Am ganzen Tragwerk heben sich die Gelenkkräfte auf. ' : `Am ${sideWord(spec.body)} Teil allein gilt: Das Gelenk überträgt kein Moment. `
  const list = listText(others.map((u) => `$${u.name}$`))
  return `${gelenk}Um $${spec.about.name}$ ${others.length === 1 ? 'hat' : 'haben'} ${list} keinen Hebelarm, übrig bleibt nur $${target.name}$.`
}

// Womit anfangen? Die Gleichung, die eine Unbekannte allein liefert
export function startStep(m: GelenkModel, spec: EqSpec, target: Unknown, rng: Rng): GuidedStep | null {
  if (spec.kind !== 'M') return null
  const none = new Set<string>()
  const special: Wrong[] = []
  const general: Wrong[] = []
  for (const c of startCandidates(m)) {
    if (sameSpec(c, spec)) continue
    const open = openIn(m, c, none)
    const has = open.some((u) => u.name === target.name)
    if (has && open.length === 1) continue
    const inBody = unknownsAt(m, c.body).some(({ u }) => u.name === target.name)
    if (c.kind === 'M' && c.body === 'ganz' && c.about.name === 'G') {
      if (has) special.push({ content: eqLabel(c), rule: 'tm-gelenk-am-ganzen' })
    } else if (has) general.push({ content: eqLabel(c), rule: 'tm-zwei-unbekannte' })
    else if (inBody && c.kind === 'M' && near(c.about.at.x, target.at.x) && near(c.about.at.y, target.at.y)) general.push({ content: eqLabel(c), rule: 'tm-faellt-heraus' })
    else if (inBody && c.kind !== 'M') general.push({ content: eqLabel(c), rule: 'tm-kommt-nicht-vor' })
  }
  const choices = options(rng, eqLabel(spec), [...special, ...rng.shuffle(general)])
  if (!choices) return null
  return {
    id: 'start',
    title: 'Womit anfangen?',
    question: T`Mit welcher Gleichung bekommst du $${target.name}$ in einem Schritt?`,
    choices,
    hint: 'Gesucht ist eine Gleichung, in der nur diese eine Unbekannte steht. Am getrennten Teil fallen um das Gelenk die Gelenkkräfte heraus, am ganzen Tragwerk um ein Lager dessen Kräfte.',
    explanation: { detailed: dropText(m, spec, target), short: `${eqLabel(spec)}: nur $${target.name}$ bleibt.` },
    established: T`${bodyTag(spec.body)}\ ${eqName(spec)}`,
    cards: [CARD_MEHRTEILIG, CARD_GELENK],
  }
}

// Keine Gleichung liefert eine Kraft allein: zwei Gleichungen mit denselben zwei Unbekannten
export function systemStartStep(m: GelenkModel, specs: readonly [MomentSpec, MomentSpec], targets: readonly [Unknown, Unknown], rng: Rng): GuidedStep | null {
  const G: Point = { name: 'G', at: m.scene.hinge }
  const pair = (a: EqSpec, b: EqSpec) => `${eqLabel(a)} und ${eqLabel(b)}`
  const [a, b] = specs
  const other = otherSide(b.body as Side)
  const wrongs: Wrong[] = [
    { content: pair(a, { body: 'ganz', kind: 'M', about: G }), rule: 'tm-gelenk-am-ganzen' },
    { content: pair({ body: other, kind: 'M', about: G }, b), rule: 'tm-gelenk-system' },
    { content: pair({ body: 'ganz', kind: 'x' }, { body: 'ganz', kind: 'y' }), rule: 'tm-gelenk-system' },
    { content: pair(a, { body: 'ganz', kind: 'y' }), rule: 'tm-gelenk-system' },
  ]
  const choices = options(rng, pair(a, b), [wrongs[0], ...rng.shuffle(wrongs.slice(1))])
  if (!choices) return null
  const names = targets.map((u) => `$${u.name}$`).join(' und ')
  return {
    id: 'start',
    title: 'Womit anfangen?',
    question: `Keine Gleichung liefert hier eine Kraft allein. Welche zwei Gleichungen enthalten nur ${names}?`,
    choices,
    hint: 'Such Momentenpunkte, durch die die übrigen Unbekannten gehen: am ganzen Tragwerk ein Festlager, am getrennten Teil das Gelenk.',
    explanation: {
      detailed: `Am ganzen Tragwerk fallen um $${a.about.name}$ dessen Kräfte heraus, am ${sideWord(b.body as Side)} Teil um $G$ die Gelenkkräfte. In beiden bleiben nur ${names}: zwei Gleichungen für zwei Unbekannte.`,
      short: pair(a, b),
    },
    established: [T`${bodyTag(a.body)}\ ${eqName(a)}`, T`${bodyTag(b.body)}\ ${eqName(b)}`],
    cards: [CARD_MEHRTEILIG, CARD_GELENK],
  }
}

// Kontext für die falschen Gleichungen aus frameTasks.ts: ein Tragwerk nur mit den Lasten dieser Gleichung (die eingesetzten
// Größen als Lasten), q = Punkt, von dem aus man den Hebelarm fälschlich misst
export function ctxOf(m: GelenkModel, spec: MomentSpec, me: MomentEq, target: Unknown, value: number): Ctx {
  return {
    frame: { shape: 'rahmen', members: [], supports: [target.support], loads: me.loads },
    sol: { unknowns: [target], values: [value], det: 1 },
    clamp: target.kind === 'm',
    p: spec.about,
    q: target.kind === 'm' ? { name: 'G', at: m.scene.hinge } : { name: target.support.name, at: target.at },
    target,
    targetValue: value,
    value: () => value,
    shown: () => round2(value),
  }
}

// falsch: am getrennten Teil eine Last des anderen Teils mitgerechnet
export function foreignWrong(m: GelenkModel, spec: MomentSpec, eq: readonly Term[], rng: Rng): Wrong | null {
  if (spec.body === 'ganz') return null
  const other = otherSide(spec.body)
  for (const i of rng.shuffle(m.scene.loads.map((_, k) => k).filter((k) => m.scene.loadPart[k] === other))) {
    const ts = loadTerms(m.scene.loads[i], -1, spec.about.at)
    if (ts.length === 0) continue
    const terms = [...eq, ...ts]
    return { content: `$${eqTex(terms)}$`, rule: 'tm-gelenk-fremde-last', value: solveTerms(terms) ?? undefined, terms }
  }
  return null
}

function equationCards(m: GelenkModel, loads: readonly PLoad[], target: Unknown | null): string[] {
  const cards = [CARD_MOMENT, CARD_MEHRTEILIG]
  if (m.scene.parts.flat().some(([a, b]) => !near(a.y, 0) || !near(b.y, 0))) cards.push(CARD_RAHMEN)
  if (target && target.kind === 'along' && target.dir.given) cards.push(CARD_SCHRAEGES_LAGER)
  if (loads.some((l) => l.kind === 'force' && l.dir.given !== null)) cards.push(CARD_SCHRAEG)
  return cards
}

function momentStep(
  m: GelenkModel,
  spec: MomentSpec,
  me: MomentEq,
  target: Unknown,
  known: ReadonlyMap<string, number>,
  wrongs: readonly Wrong[],
  correctValue: number | undefined,
  rng: Rng,
  id: string,
): GuidedStep | null {
  const correct = `$${eqTex(me.eq)}$`
  const choices = options(rng, correct, wrongs, correctValue)
  if (!choices) return null
  const P = spec.about.name
  const part = spec.body !== 'ganz'
  const notes: string[] = []
  if (me.loads.some((l) => l.kind === 'line')) notes.push('Die Streckenlast steht mit ihrer Ersatzkraft da.')
  if (me.inserted.length > 0) notes.push('Schon bekannte Kräfte stehen mit ihrem Wert da.')
  const extra = notes.length > 0 ? ` ${notes.join(' ')}` : ''
  return {
    id,
    title: 'Gleichung aufstellen',
    question: T`Welche Gleichung ist $\sum M^{(${P})} = 0$ ${where(spec.body)}?${knownText(me.inserted, known)} ${UNITS_NOTE}`,
    choices,
    hint: part
      ? T`Am getrennten Teil zählen nur seine eigenen Lasten und Lagerkräfte; die Gelenkkräfte gehen durch $G$. Jeder Anteil mal seinem Hebelarm zu $${P}$, gegen den Uhrzeigersinn positiv.`
      : T`Am ganzen Tragwerk zählen alle Lasten und Lagerkräfte, die Gelenkkräfte nicht (sie heben sich auf). Jeder Anteil mal seinem Hebelarm zu $${P}$, gegen den Uhrzeigersinn positiv.`,
    explanation: {
      detailed: T`${part ? `Nur was am ${sideWord(spec.body as Side)} Teil angreift; die Gelenkkräfte gehen durch $G$ und fallen heraus.` : 'Alles, was am Tragwerk angreift; die Gelenkkräfte heben sich am Ganzen auf.'} Senkrechte Anteile zählen mit ihrem waagrechten Abstand zu $${P}$, waagrechte mit dem Höhenunterschied; gegen den Uhrzeigersinn ist positiv.${extra}`,
      short: T`Um $${P}$ ${where(spec.body)}, jeder Anteil mal Hebelarm.`,
    },
    established: T`${bodyTag(spec.body)}\ ${lead(eqTex(me.eq))}`,
    cards: equationCards(m, me.loads, target),
  }
}

// Kräftesumme: Glied mit Vorzeichen der angenommenen Richtung, Betrag bzw. eingesetztem Wert und Winkelfunktion
type STerm = { readonly sign: 1 | -1; readonly mag: number; readonly trig: Trig | null; readonly known?: Unknown; readonly load?: number }
const sValue = (t: STerm) => t.sign * t.mag * trigValue(t.trig)

// Anteil einer Unbekannten in Richtung axis (null: keiner)
function compOf(u: Unknown, s: 1 | -1, axis: 'x' | 'y'): { readonly sign: 1 | -1; readonly trig: Trig | null } | null {
  if (u.kind === 'm') return null
  if (u.kind === 'fx') return axis === 'x' ? { sign: s, trig: null } : null
  if (u.kind === 'fy') return axis === 'y' ? { sign: s, trig: null } : null
  const c = component(u.dir, axis)
  return c.sign === 0 ? null : { sign: (c.sign * s) as 1 | -1, trig: c.trig }
}

// deps: alle bekannten Größen mit einem Anteil in dieser Richtung, auch die mit dem Wert null (für Folgefehler, wie bei MomentEq)
export type SumEq = {
  readonly target: { readonly u: Unknown; readonly sign: 1 | -1; readonly trig: Trig | null }
  readonly terms: STerm[]
  readonly deps: readonly { readonly u: Unknown; readonly sign: 1 | -1; readonly trig: Trig | null }[]
}

export function sumEq(m: GelenkModel, body: Body, axis: 'x' | 'y', target: Unknown, known: ReadonlyMap<string, number>): SumEq {
  let tgt: SumEq['target'] | null = null
  const terms: STerm[] = []
  const deps: { u: Unknown; sign: 1 | -1; trig: Trig | null }[] = []
  for (const { u, s } of unknownsAt(m, body)) {
    const c = compOf(u, s, axis)
    if (!c) continue
    if (u.name === target.name) {
      tgt = { u, sign: c.sign, trig: c.trig }
      continue
    }
    const v = known.get(u.name)
    if (v === undefined) throw new Error(`Summe mit zwei Unbekannten: ${u.name}`)
    deps.push({ u, sign: c.sign, trig: c.trig })
    if (!near(v, 0)) terms.push({ sign: c.sign, mag: v, trig: c.trig, known: u })
  }
  bodyLoads(m, body).forEach((l) => {
    const i = m.scene.loads.indexOf(l)
    if (l.kind === 'moment') return
    if (l.kind === 'line') {
      if (axis === 'y') terms.push({ sign: -1, mag: lineResultant(l).force, trig: null, load: i })
      return
    }
    const c = component(l.dir, axis)
    if (c.sign !== 0) terms.push({ sign: c.sign as 1 | -1, mag: l.magnitude, trig: c.trig, load: i })
  })
  if (!tgt) throw new Error(`${target.name} nicht in der Summe`)
  return { target: tgt, terms, deps }
}

const sumCoef = (e: SumEq) => e.target.sign * trigValue(e.target.trig)
export const solveSum = (e: SumEq, terms: readonly STerm[] = e.terms) => -terms.reduce((acc, t) => acc + sValue(t), 0) / sumCoef(e)
export const sumTex = (e: SumEq, terms: readonly STerm[] = e.terms) =>
  `${e.target.sign < 0 ? '{-}' : ''}${e.target.u.name}${trigTex(e.target.trig)}${terms.map((t) => `${t.sign < 0 ? ' - ' : ' + '}${magTex(t.mag)}${trigTex(t.trig)}`).join('')} = 0`

// falsche Werte einer Kräftesumme aus typischen Fehlern; special: zur Aufgabe passende zuerst
export function sumWrongs(e: SumEq, axis: 'x' | 'y', rng: Rng): { readonly special: Wrong[]; readonly general: Wrong[]; readonly extra: Wrong[] } {
  const special: Wrong[] = []
  const general: Wrong[] = []
  const w = (terms: readonly STerm[], rule: string): Wrong => ({ content: '', rule, value: solveSum(e, terms) })
  const ts = e.terms
  const swap = (t: STerm): STerm => (t.trig && t.trig.deg !== 45 ? { ...t, trig: { ...t.trig, fn: t.trig.fn === 'sin' ? 'cos' : 'sin' } } : t)
  for (const i of rng.shuffle(ts.map((_, k) => k))) {
    const t = ts[i]
    if (t.known && t.trig) {
      special.push(w(axis === 'y' ? ts.map((x, k) => (k === i ? { ...x, trig: null } : x)) : ts.filter((_, k) => k !== i), 'tm-lager-senkrecht'))
      break
    }
  }
  for (const i of rng.shuffle(ts.map((_, k) => k))) {
    if (ts[i].trig && ts[i].trig!.deg !== 45) {
      special.push(w(ts.map((x, k) => (k === i ? swap(x) : x)), 'tm-komponenten-vertauscht'))
      break
    }
  }
  const loadIdx = ts.map((_, k) => k).filter((k) => ts[k].load !== undefined)
  const drop = (i: number) => w(ts.filter((_, k) => k !== i), axis === 'x' && ts[i].trig ? 'tm-fx-vergessen' : 'tm-last-vergessen')
  const tilt = (i: number) => w(ts.map((x, k) => (k === i ? { ...x, trig: null } : x)), 'tm-nicht-zerlegt')
  for (const i of rng.shuffle(loadIdx)) {
    general.push(drop(i))
    break
  }
  if (axis === 'y')
    for (const i of rng.shuffle(loadIdx))
      if (ts[i].trig) {
        general.push(tilt(i))
        break
      }
  const knownIdx = ts.map((_, k) => k).filter((k) => ts[k].known !== undefined)
  for (const i of rng.shuffle(knownIdx)) {
    general.push(w(ts.map((x, k) => (k === i ? { ...x, sign: (x.sign * -1) as 1 | -1 } : x)), 'tm-fy-vorzeichen'))
    break
  }
  // eine schon bekannte Lagerkraft vergessen (am Dreigelenkbogen etwa der Horizontalschub des anderen Lagers)
  const forget = (i: number) => w(ts.filter((_, k) => k !== i), 'tm-last-vergessen')
  for (const i of rng.shuffle(knownIdx)) {
    general.push(forget(i))
    break
  }
  const v = solveSum(e)
  if (!near(v, 0)) general.push({ content: '', rule: 'tm-aufloesen', value: -v })
  // im freien Modus jede vergessene bzw. nicht zerlegte Last und jede vergessene Lagerkraft
  const extra = [...loadIdx.flatMap((i) => [drop(i), ...(axis === 'y' && ts[i].trig ? [tilt(i)] : [])]), ...knownIdx.map(forget)]
  return { special, general, extra }
}

// Folgefehler: Wert der Summe hängt linear von den eingesetzten Größen ab
const sumSlopes = (e: SumEq) => e.deps.map((d) => ({ u: d.u, slope: -(d.sign * trigValue(d.trig)) / sumCoef(e) }))

// Kräftesumme am Ganzen für eine Lagerkraft
function sumStep(e: SumEq, axis: 'x' | 'y', rng: Rng): { readonly step: GuidedStep; readonly wrongs: readonly Wrong[] } | null {
  const u = e.target.u
  const value = round2(solveSum(e))
  const fmt = (v: number) => `$${u.name} = ${kNd(v)}$`
  const { special, general, extra } = sumWrongs(e, axis, rng)
  const all = [...rng.shuffle(special).slice(0, 2), ...rng.shuffle(general), ...special.slice(2)].map((x) => ({ ...x, content: fmt(x.value!) }))
  const choices = options(rng, fmt(value), all, value)
  if (!choices) return null
  const tex = sumTex(e)
  const known = e.terms.filter((t) => t.known).map((t) => t.known!)
  const insert = known.length > 0 ? ` Setze ${listText(known.map((k) => `$${k.name}$`))} mit Vorzeichen ein.` : ''
  return {
    step: {
      id: `f${axis}`,
      title: axis === 'x' ? 'Waagrechte Kräfte' : 'Senkrechte Kräfte',
      question: T`Aus $\sum F_${axis} = 0$ am ganzen Tragwerk: Wie groß ist $${u.name}$?${insert}`,
      choices,
      hint:
        axis === 'x'
          ? 'Alle waagrechten Anteile am ganzen Tragwerk, nach rechts positiv; die Gelenkkräfte heben sich auf. Schräge Kräfte und schräge Lagerkräfte zählen mit ihrem waagrechten Anteil.'
          : 'Alle senkrechten Anteile am ganzen Tragwerk, nach oben positiv; die Gelenkkräfte heben sich auf. Eine Streckenlast zählt mit ihrer Ersatzkraft, schräge Kräfte mit ihrem senkrechten Anteil.',
      explanation: { detailed: T`$${tex}$, also $${u.name} = ${kNd(value)}$.`, short: T`$${u.name} = ${kNd(value)}$` },
      established: [T`\text{ganz:}\ ${tex}`, `${u.name} = ${kNd(value)}`],
      cards: [CARD_GLEICHGEWICHT, ...(e.terms.some((t) => t.trig) || e.target.trig ? [CARD_SCHRAEG] : [])],
    },
    wrongs: [...special, ...general, ...extra],
  }
}

// Gelenkkräfte am Teil, an dem sie gegengleich wirken: ΣF_x und ΣF_y
function hingeStep(
  m: GelenkModel,
  body: Side,
  known: ReadonlyMap<string, number>,
  rng: Rng,
): { readonly step: GuidedStep; readonly ex: SumEq; readonly ey: SumEq; readonly wx: readonly Wrong[]; readonly wy: readonly Wrong[] } | null {
  const ex = sumEq(m, body, 'x', m.gx, known)
  const ey = sumEq(m, body, 'y', m.gy, known)
  const gx = round2(solveSum(ex))
  const gy = round2(solveSum(ey))
  const fmt = (x: number, y: number) => T`$F_{Gx} = ${kNd(x)},\ F_{Gy} = ${kNd(y)}$`
  const wrongs: Wrong[] = [{ content: fmt(-gx, -gy), rule: 'tm-frei-gleich' }]
  const sx = sumWrongs(ex, 'x', rng)
  const sy = sumWrongs(ey, 'y', rng)
  const fromY = [...sy.special, ...sy.general].filter((w) => w.rule !== 'tm-aufloesen')
  const fromX = [...sx.special, ...sx.general].filter((w) => w.rule !== 'tm-aufloesen')
  for (const w of rng.shuffle(fromY).slice(0, 2)) wrongs.push({ content: fmt(gx, w.value!), rule: w.rule })
  for (const w of rng.shuffle(fromX).slice(0, 1)) wrongs.push({ content: fmt(w.value!, gy), rule: w.rule })
  // die Kräfte des anderen Teils mitgenommen: Am Ganzen heben sich alle auf, übrig bliebe null
  if (!near(gx, 0) || !near(gy, 0)) wrongs.push({ content: fmt(0, 0), rule: 'tm-gelenk-fremde-last' })
  const choices = options(rng, fmt(gx, gy), [wrongs[0], ...rng.shuffle(wrongs.slice(1))])
  if (!choices) return null
  const side = sideWord(body)
  return {
    step: {
      id: 'gelenk',
      title: 'Gelenkkräfte',
      question: T`Wie groß sind die Gelenkkräfte? Rechne am ${side} Teil, an dem $F_{Gx}$ und $F_{Gy}$ gegengleich wirken.`,
      choices,
      hint: T`Am ${side} Teil zeigen die Gelenkkräfte entgegen den positiven Achsen: In den Summen stehen sie mit Minus. Dazu nur die Lasten und Lagerkräfte dieses Teils.`,
      explanation: {
        detailed: T`Am ${side} Teil: $\sum F_x = 0\colon\ ${sumTex(ex)}$ und $\sum F_y = 0\colon\ ${sumTex(ey)}$. Also $F_{Gx} = ${kNd(gx)}$ und $F_{Gy} = ${kNd(gy)}$, beide am ${sideWord(m.scene.positive)} Teil in positiver Achsrichtung angenommen.`,
        short: fmt(gx, gy),
      },
      established: [T`\text{${side === 'linken' ? 'links' : 'rechts'}:}\ ${sumTex(ex)}`, T`\text{${side === 'linken' ? 'links' : 'rechts'}:}\ ${sumTex(ey)}`, T`F_{Gx} = ${kNd(gx)},\ F_{Gy} = ${kNd(gy)}`],
      cards: [CARD_MEHRTEILIG, CARD_GELENK, CARD_GLEICHGEWICHT],
    },
    ex,
    ey,
    // „gleich gerichtet“ zuerst: Bei gleichem Wert gewinnt im freien Modus der erste Fehler
    wx: [{ content: '', rule: 'tm-frei-gleich', value: -gx }, ...sx.special, ...sx.general, ...sx.extra],
    wy: [{ content: '', rule: 'tm-frei-gleich', value: -gy }, ...sy.special, ...sy.general, ...sy.extra],
  }
}

// Lösung zweier Gleichungen mit zwei Unbekannten (Cramer); null, wenn sie nicht eindeutig ist
export function solveTwo(eqs: readonly (readonly Term[])[], names: readonly [string, string]): [number, number] | null {
  const row = (eq: readonly Term[]) => {
    const c = names.map((n) => eq.reduce((acc, t) => acc + (t.kind === 'unknown' && t.name === n ? coefValue(t) : 0), 0))
    const r = -eq.reduce((acc, t) => acc + termValue(t), 0)
    return { a: c[0], b: c[1], r }
  }
  const [p, q] = eqs.map(row)
  const det = p.a * q.b - p.b * q.a
  if (Math.abs(det) < 1e-9) return null
  return [(p.r * q.b - p.b * q.r) / det, (p.a * q.r - p.r * q.a) / det]
}

// Probe mit einer neuen Momentengleichung und den gerundeten Ergebnissen, am Teil, an dem noch keine Momentengleichung gerechnet
// ist, um eines seiner Lager. Darin stehen seine Lagerkräfte und die Gelenkkräfte, und sie hängt von jeder benutzten Gleichung ab
// (sie ist die Momentengleichung am Ganzen minus die am anderen Teil, verschoben um die Kräftesummen). Am ganzen Tragwerk ginge das
// nicht: Dort sind schon drei Gleichungen gerechnet, jede weitere folgt aus ihnen und fände keinen Fehler am Teil; und am anderen
// Teil sind nach den Gelenkkräften alle drei Gleichungen erfüllt (Befund der unabhängigen Prüfung vom 02.12.2026). Lager, um das
// möglichst beide Gelenkkräfte einen Hebelarm haben
function probeStep(m: GelenkModel, used: readonly EqSpec[], shown: ReadonlyMap<string, number>, rng: Rng): GuidedStep | null {
  const partEq = used.find((s) => s.kind === 'M' && s.body !== 'ganz')
  if (!partEq || partEq.body === 'ganz') return null
  const k = otherSide(partEq.body)
  const own = unknownsAt(m, k)
  const score = (p: Pt) =>
    [m.gx, m.gy].filter((u) => !near(shown.get(u.name)!, 0) && unknownTerms(u, p).length > 0).length * 10 +
    own.filter(({ u }) => unknownTerms(u, p).length === 0).length
  const cand = m.sups.filter((s) => s.part === k).sort((a, b) => score(b.joint.at) - score(a.joint.at) || a.joint.name.localeCompare(b.joint.name))[0]
  if (!cand) return null
  const Q: Point = { name: cand.joint.name, at: cand.joint.at }
  const spec: MomentSpec = { body: k, kind: 'M', about: Q }
  if (used.some((s) => sameSpec(s, spec))) return null
  const wrongs: Wrong[] = used.map((s) => ({ content: eqLabel(s), rule: 'tm-probe-gleiche' }))
  const choices = options(rng, eqLabel(spec), rng.shuffle(wrongs))
  if (!choices) return null
  const terms: Term[] = []
  for (const { u, s } of own) {
    const v = shown.get(u.name)!
    if (!near(v, 0)) terms.push(...loadTerms(knownLoad(u, s, v), -1, Q.at))
  }
  bodyLoads(m, k).forEach((l, i) => terms.push(...loadTerms(l, i, Q.at)))
  const total = terms.reduce((acc, t) => acc + termValue(t), 0)
  const scale = terms.reduce((acc, t) => acc + Math.abs(termValue(t)), 0)
  if (Math.abs(total) > 0.02 * scale + 0.1) return null
  const parts = terms.length === 0 ? ['0'] : terms.map((t, i) => termTex(t, i === 0))
  const rounded = dec(total)
  const rhs = rounded === '0' ? ' = 0' : ` = ${rounded} \\approx 0`
  const rows: string[] = []
  // unter „Bisher“ zu zwei Gliedern je Zeile (vorn stehen noch Teil und Momentenpunkt; mit drei ragte die Zeile am Handy heraus)
  for (let i = 0; i < parts.length; i += 2) rows.push(parts.slice(i, i + 2).join(''))
  rows[rows.length - 1] += rhs
  const side = sideWord(k)
  return {
    id: 'probe',
    title: 'Probe',
    question: 'Prüfe deine Ergebnisse mit einer Gleichung, die du noch nicht benutzt hast. Welche?',
    choices,
    hint: 'Eine Gleichung, die du schon benutzt hast, geht mit deinen Ergebnissen immer auf und prüft nichts. Am ganzen Tragwerk hast du schon drei Gleichungen gerechnet; jede weitere dort folgt aus ihnen. Nimm den Teil, an dem du noch keine Momentengleichung gerechnet hast.',
    explanation: {
      detailed: T`Am ${side} Teil hast du noch keine Momentengleichung gerechnet; in ihr stehen seine Lagerkräfte und die Gelenkkräfte. Mit deinen gerundeten Ergebnissen um $${Q.name}$: $${parts.join('')}${rhs}$. Die Probe geht bis auf Rundung auf. Die Momente am ganzen Tragwerk prüften hier nur, was du am Ganzen gerechnet hast, nicht die Gleichung am Teil.`,
      short: `Neue Momentengleichung am ${side} Teil.`,
    },
    established: [T`${bodyTag(k)}\ \sum M^{(${Q.name})}\colon\ ${lead(rows[0])}`, ...rows.slice(1).map((r) => T`\qquad ${lead(r.trimStart())}`)],
    cards: [CARD_GLEICHGEWICHT, CARD_MEHRTEILIG],
  }
}

// ---------------------------------------------------------------- Aufgabe

export type MehrteiligTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly partsScene: PartsScene
  readonly model: GelenkModel
  // gezeigte (gerundete) Werte aller Unbekannten, wie sie im Lösungsweg stehen
  readonly shown: ReadonlyMap<string, number>
  // für die Klausuraufgabe (M11 Schritt 4a): Reihenfolge der Gleichungen und die falschen Momentengleichungen je Schritt momente-1, momente-2
  readonly stages: readonly Stage[]
  readonly equationWrongs: readonly (readonly Wrong[])[]
  readonly blocks: readonly string[]
  readonly form: string
  readonly answers: readonly MechAnswer[]
}

export const sortedUnique = (xs: Iterable<number>) => [...new Set([...xs].map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b)

// Bild der Aufgabe: Tragwerk mit Gelenk und Maßketten
function taskFigure(scene: PartsScene): PlanarFigure {
  const fig = partsSceneFigure(scene)
  const xs: number[] = []
  const ys: number[] = []
  const add = (p: Pt) => {
    xs.push(p.x)
    ys.push(p.y)
  }
  for (const [a, b] of scene.parts.flat()) {
    add(a)
    add(b)
  }
  for (const j of scene.joints) add(j.at)
  add(scene.hinge)
  for (const l of scene.loads) {
    if (l.kind === 'line') {
      xs.push(l.x1, l.x2)
      ys.push(l.y)
    } else add(l.at)
  }
  const tall = scene.parts.flat().some(([a, b]) => !near(a.y, 0) || !near(b.y, 0))
  return { ...fig, dimsX: sortedUnique(xs), dimsY: tall ? sortedUnique(ys) : [] }
}

function givenText(scene: PartsScene): string {
  const parts = scene.loads.map((l) => {
    if (l.kind === 'force') return T`$${l.name} = ${kNd(l.magnitude)}$`
    if (l.kind === 'moment') return T`$${l.name} = ${kNmd(Math.abs(l.m))}$`
    if (l.kind === 'line') return T`$${l.name} = ${dec(l.q0)}\,\mathrm{kN/m}$`
    return T`$${l.name} = ${kNd(l.magnitude)}$`
  })
  return `Gegeben: ${parts.join(', ')}. Maße in m, Winkel im Bild.`
}

export function supportsText(scene: PartsScene): string {
  const parts = scene.joints.map((j) => whatOf(j).replace(/^das schräge /, 'schräges ').replace(/^(das|die|der) /, ''))
  return `${capital(listText([...parts, 'Gelenk in $G$']))}.`
}

function attempt(ref: TaskRef, shape: Shape, rng: Rng): MehrteiligTask | null {
  const scene = sceneOf(shape, rng)
  if (!scene) return null
  const m = modelOf(scene)
  if (!m) return null
  // Zahlen gut ablesbar: nicht zu groß und nicht winzig; null nur bei waagrechten Kräften, wenn waagrecht gar nichts wirkt (dann
  // sind sie es ohne eigenen Schritt)
  const sideways =
    m.scene.loads.some((l) => l.kind === 'force' && component(l.dir, 'x').sign !== 0) || m.sups.some((s) => s.us.some((u) => u.kind === 'along' && component(u.dir, 'x').sign !== 0))
  for (const [name, v] of m.exact) {
    if (Math.abs(v) > 60) return null
    const free = !sideways && /x\}$/.test(name) && v === 0
    if (!free && Math.abs(v) < 0.3) return null
  }
  for (const s of m.sups) if (s.joint.kind === 'seil' && m.exact.get('S')! < 0.5) return null
  // keine schräge Lagerkraft, deren Wirkungslinie genau durch ein anderes Lager oder das Gelenk geht: Ihre beiden Anteile höben
  // sich dort auf, und die Gleichung sähe nach einer Unbekannten mehr aus, als sie hat
  const points = [...m.sups.map((s) => s.joint.at), m.scene.hinge]
  for (const s of m.sups)
    for (const u of s.us)
      for (const p of points) {
        const ts = unknownTerms(u, p)
        if (ts.length > 1 && Math.abs(ts.reduce((acc, t) => acc + coefValue(t), 0)) < 1e-6) return null
      }
  const stages = plan(m)
  if (!stages) return null

  const steps: GuidedStep[] = []
  const shown = new Map<string, number>()
  const answers: MechAnswer[] = []
  const index = new Map<string, number>()
  const used: EqSpec[] = []
  const equationWrongs: (readonly Wrong[])[] = []
  const answer = (u: Unknown, value: number, wrongs: readonly Wrong[], deps: readonly { readonly u: Unknown; readonly slope: number }[]) => {
    const terms = deps.flatMap((d) => {
      const i = index.get(d.u.name)
      return i === undefined || near(d.slope, 0) ? [] : [{ from: i, slope: d.slope }]
    })
    const follow: MechFollow | undefined = terms.length > 0 ? { kind: 'sum', terms } : undefined
    index.set(u.name, answers.length)
    answers.push(roundedAnswer(u.name, u.kind === 'm' ? UNIT_KNM : UNIT_KN, round2(value), m.exact.get(u.name)!, wrongs, follow ? { follow } : undefined))
    shown.set(u.name, round2(value))
  }
  // Zusatz unter „Bisher“ am letzten Schritt (Größe ohne eigenen Schritt, z. B. F_Ax = 0)
  const note = (line: string) => {
    const last = steps[steps.length - 1]
    const est = last.established === undefined ? [] : Array.isArray(last.established) ? last.established : [last.established as string]
    steps[steps.length - 1] = { ...last, established: [...est, line] }
  }

  const ab = bestimmtStep(m, rng)
  if (!ab) return null
  steps.push(ab)
  const teile = partsStep(rng, scene)
  if (teile.choices.length < 4) return null
  steps.push({ ...teile, title: 'Im Gelenk trennen' })
  const line = scene.loads.find((l): l is PLine => l.kind === 'line')
  if (line) {
    const ls = lineStep(line, rng)
    if (!ls) return null
    steps.push(ls)
  }
  const first = stages[0]
  const start = first.kind === 'one' ? startStep(m, first.spec, first.target, rng) : first.kind === 'two' ? systemStartStep(m, first.specs, first.targets, rng) : null
  if (!start) return null
  steps.push(start)

  let n = 0
  for (const st of stages) {
    if (st.kind === 'one' && st.spec.kind === 'M') {
      n++
      const spec = st.spec
      const u = st.target
      const me = momentEq(m, spec, shown)
      const value = solveTerms(me.eq)
      if (value === null) return null
      const c = ctxOf(m, spec, me, u, value)
      const fw = foreignWrong(m, spec, me.eq, rng)
      const base = wrongEquations(c, me.eq, rng)
      const wrongs = fw && rng.chance(0.7) ? [fw, ...base] : [...base, ...(fw ? [fw] : [])]
      const ms = momentStep(m, spec, me, u, shown, wrongs, value, rng, `momente-${n}`)
      if (!ms) return null
      steps.push(ms)
      equationWrongs.push(wrongs)
      // gezeigt gerundet wie von Hand (valueStep rundet selbst nur mit Math.round)
      const vs = valueStep({ ...c, targetValue: round2(value) }, me.eq, wrongs, rng)
      if (!vs) return null
      steps.push({ ...vs.step, id: `wert-${n}`, cards: [CARD_GLEICHGEWICHT, CARD_MEHRTEILIG] })
      const coef = me.eq.reduce((acc, t) => acc + coefValue(t), 0)
      const deps = me.deps.map((d) => ({ u: d.u, slope: insertedSlope(spec, d.u, d.s, coef) }))
      answer(u, value, vs.answer.wrongs.map((w) => ({ content: '', rule: w.rule, value: w.value, ...(w.why ? { why: w.why } : {}) })), deps)
      used.push(spec)
    } else if (st.kind === 'one') {
      const axis = st.spec.kind as 'x' | 'y'
      const e = sumEq(m, 'ganz', axis, st.target, shown)
      const value = solveSum(e)
      used.push(st.spec)
      if (e.terms.length === 0) {
        note(T`${st.target.name} = 0\ \text{(keine ${axis === 'x' ? 'waagrechte' : 'senkrechte'} Kraft)}`)
        answer(st.target, 0, [], sumSlopes(e))
        continue
      }
      const ss = sumStep(e, axis, rng)
      if (!ss) return null
      steps.push(ss.step)
      answer(st.target, value, ss.wrongs, sumSlopes(e))
    } else if (st.kind === 'two') {
      const mes = st.specs.map((spec) => momentEq(m, spec, shown))
      const names = [st.targets[0].name, st.targets[1].name] as const
      const sol = solveTwo(
        mes.map((x) => x.eq),
        names,
      )
      if (!sol) return null
      const wrongPairs: { readonly rule: string; readonly values: readonly [number, number] }[] = []
      for (let k = 0; k < 2; k++) {
        const spec = st.specs[k]
        const c = ctxOf(m, spec, mes[k], st.targets[1], sol[1])
        const ws = wrongEquations(c, mes[k].eq, rng)
        const ms = momentStep(m, spec, mes[k], st.targets[1], shown, ws, undefined, rng, `momente-${k + 1}`)
        if (!ms) return null
        steps.push(ms)
        equationWrongs.push(ws)
        // je Gleichung und Fehler die falsche Gleichung mit der richtigen anderen gelöst
        for (const w of ws) {
          if (!w.terms || wrongPairs.some((p) => p.rule === w.rule)) continue
          const s2 = solveTwo(
            mes.map((x, j) => (j === k ? w.terms! : x.eq)),
            names,
          )
          if (s2) wrongPairs.push({ rule: w.rule, values: s2 })
        }
      }
      const fmt = (a: number, b: number) => T`$${names[0]} = ${kNd(a)},\ ${names[1]} = ${kNd(b)}$`
      const [r0, r1] = [round2(sol[0]), round2(sol[1])]
      const wrongs: Wrong[] = [{ content: fmt(-r0, -r1), rule: 'tm-aufloesen' }, ...rng.shuffle(wrongPairs).map((p) => ({ content: fmt(p.values[0], p.values[1]), rule: p.rule }))]
      const choices = options(rng, fmt(r0, r1), wrongs)
      if (!choices) return null
      steps.push({
        id: 'system',
        title: 'Gleichungssystem lösen',
        question: T`Löse die beiden Gleichungen: Wie groß sind $${names[0]}$ und $${names[1]}$? Runde auf zwei Stellen nach dem Komma.`,
        choices,
        hint: 'Löse eine Gleichung nach einer Unbekannten auf und setze sie in die andere ein (oder nimm den Taschenrechner). Erst am Ende runden.',
        explanation: {
          detailed: T`Aus $${eqTex(mes[0].eq)}$ und $${eqTex(mes[1].eq)}$ folgt $${names[0]} = ${kNd(r0)}$ und $${names[1]} = ${kNd(r1)}$.`,
          short: fmt(r0, r1),
        },
        established: [`${names[0]} = ${kNd(r0)}`, `${names[1]} = ${kNd(r1)}`],
        cards: [CARD_GLEICHGEWICHT, CARD_MEHRTEILIG],
      })
      st.targets.forEach((u, k) =>
        answer(
          u,
          sol[k],
          [{ content: '', rule: 'tm-aufloesen', value: -sol[k] }, ...wrongPairs.map((p) => ({ content: '', rule: p.rule, value: p.values[k] }))],
          [],
        ),
      )
      used.push(...st.specs)
    } else {
      const hs = hingeStep(m, st.body, shown, rng)
      if (!hs) return null
      steps.push(hs.step)
      answer(m.gx, solveSum(hs.ex), hs.wx, sumSlopes(hs.ex))
      answer(m.gy, solveSum(hs.ey), hs.wy, sumSlopes(hs.ey))
      used.push({ body: st.body, kind: 'x' }, { body: st.body, kind: 'y' })
    }
  }
  const pr = probeStep(m, used, shown, rng)
  if (!pr) return null
  steps.push(pr)
  if (steps.some((s) => s.choices.length < 3)) return null

  const order = answers.map((a) => a.name)
  const resultText = order.map((name) => T`$${name} = ${name.startsWith('M_') ? kNmd(shown.get(name)!) : kNd(shown.get(name)!)}$`).join(', ')
  const negatives = [...m.exact.entries()].filter(([, v]) => v < 0 && Math.abs(v) >= 0.005).map(([k]) => k)
  const resultNote =
    negatives.length === 0
      ? undefined
      : negatives.includes('S') && m.sups.some((s) => s.joint.kind === 'pendel')
        ? 'Ein negatives Ergebnis heißt: Die Kraft zeigt andersherum als angenommen; ein negatives $S$ heißt Druck in der Pendelstütze.'
        : negatives.some((k) => k.startsWith('M_'))
          ? 'Ein negatives Ergebnis heißt: Die Kraft zeigt bzw. das Moment dreht andersherum als angenommen.'
          : 'Ein negatives Ergebnis heißt: Die Kraft zeigt andersherum als angenommen.'
  const rope = m.sups.some((s) => s.joint.kind === 'pendel' || s.joint.kind === 'seil')
  return {
    ref,
    instruction: 'Berechne die Lagerkräfte und die Gelenkkräfte',
    note: `${supportsText(scene)} ${givenText(scene)}`,
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: `Lager- und Gelenkkräfte (Lagerkräfte in positiver Achsrichtung angenommen${rope ? ', $S$ als Zug' : ''}; $F_{Gx}$ und $F_{Gy}$ am ${sideWord(scene.positive)} Teil in positiver Achsrichtung, am anderen gegengleich)`,
    resultText,
    resultNote,
    statics: taskFigure(scene),
    resultStatics: partsFigure(scene, { release: true }),
    partsScene: scene,
    model: m,
    shown,
    stages,
    equationWrongs,
    blocks: [MEHRTEILIG_BLOCK],
    form: shape.form,
    answers,
  }
}

const cache = new Map<string, MehrteiligTask>()

// Nummer mit dem Baustein „mehrteilig“ (nur Stufe 4); je Gestalt bis zu 30 Mal neue Beträge, dann eine neue Gestalt
export function buildMehrteiligTask(ref: TaskRef): MehrteiligTask {
  const k = `${ref.level}:${ref.seed}`
  const hit = cache.get(k)
  if (hit) return hit
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  const base = `tm-lager4:${MEHRTEILIG_BLOCK}:${s}`
  for (let g = 0; g < 80; g++) {
    const shape = makeShape(createRng(`${base}:geo:${g}`))
    if (!shape) continue
    const mag = createRng(`${base}:mag:${g}`)
    for (let i = 0; i < 30; i++) {
      const task = attempt(ref, shape, mag)
      if (task) {
        if (cache.size > 200) cache.clear()
        cache.set(k, task)
        return task
      }
    }
  }
  throw new Error(`Keine mehrteilige Aufgabe für ${k}`)
}
