import type { GraphFigure, GraphLine, GraphPoint, GraphTick } from '../analysis/graph.ts'
import { type ForceArrow, type ForceFigure, type ForcePull, type Pt, type PullSpec, type SceneProp, G, add, arcLabel, bodiesOf, dir, placeLabels, placeMotion, viewOf } from './forces.ts'
import { numLatex, plainLatex } from './gravity.ts'
import { FG_TEX, FN_TEX, FRG_TEX, FRH_MAX_TEX, FRH_TEX, cosd, sind } from './slope.ts'

// Bild „Reibungskraft gegen Zugkraft“ (Physik, M10 Schritt 3c-2) als reine Daten. Oben das Freikörperbild: Körper (Kiste oder
// Wagen auf Rädern) auf waagerechter Unterlage, Gewichtskraft, Normalkraft, Reibung und die Kraft F unter dem Winkel β (gezogen
// am Seil rechts, gedrückt mit einer Stange links oben), alle im Verhältnis der Beträge. Darunter das Diagramm der Reibungskraft
// über der Kraft F: Bis zur größten Haftreibung ist die Reibung so groß wie der Teil der Kraft längs des Bodens, beim Losreißen
// springt sie auf die kleinere Gleitreibung. Der Regler (ForceFigure.pull) verschiebt F: Zu jeder Kraft rechnet pullFigure das
// Bild, pullChart das Diagramm mit dem Punkt und pullReadout die Werte neu. Das Diagramm gilt für eine Kraft, die aus der Ruhe
// langsam wächst. Koordinaten wie in forces.ts (y nach oben, Winkel in Grad).

const T = String.raw

export const F_TEX = 'F'
export const FRR_TEX = T`F_\mathrm{RR}`
export const FR_TEX = T`F_\mathrm{R}`
export const MU_H_TEX = T`\mu_\mathrm{H}`
export const MU_G_TEX = T`\mu_\mathrm{G}`
export const MU_R_TEX = T`\mu_\mathrm{R}`

// Körper, Länge von F_G, kleinste Länge echter Kräfte, Rad
const W = 64
const H = 40
const K = 64
export const MIN_PULL_ARROW = 16
const WHEEL = 8
const ROPE = 58

// ---------------------------------------------------------------- Kräfte zu einer Kraft F

export type PullState = 'ruht' | 'haftet' | 'gleitet' | 'steht' | 'rollt'
export type PullForces = {
  readonly FG: number
  readonly FN: number
  // Teile der Kraft längs des Bodens (vorwärts) und nach oben (beim Drücken negativ)
  readonly Fx: number
  readonly Fy: number
  // größte Haftreibung (beim Wagen: Rollreibung)
  readonly max: number
  readonly friction: number
  readonly kind: 'haft' | 'gleit' | 'roll' | null
  // Beschleunigung vorwärts in m/s²
  readonly a: number
  readonly state: PullState
}

export function pullForces(spec: PullSpec, F: number): PullForces {
  const FG = spec.m * G
  const Fx = F * cosd(spec.beta)
  const Fy = F * sind(spec.beta)
  const FN = FG - Fy
  const max = spec.muH * FN
  const base = { FG, FN, Fx, Fy, max }
  if (F <= 1e-12) return { ...base, friction: 0, kind: null, a: 0, state: 'ruht' }
  if (Fx <= max * (1 + 1e-9)) return { ...base, friction: Fx, kind: spec.roll ? 'roll' : 'haft', a: 0, state: spec.roll ? 'steht' : 'haftet' }
  const friction = spec.muG * FN
  return { ...base, friction, kind: spec.roll ? 'roll' : 'gleit', a: (Fx - friction) / spec.m, state: spec.roll ? 'rollt' : 'gleitet' }
}

// Kraft, bei der der Körper losrutscht: F cos β = μ_H (m g − F sin β)
export const breakForce = (spec: PullSpec) => (spec.muH * spec.m * G) / (cosd(spec.beta) + spec.muH * sind(spec.beta))

// ---------------------------------------------------------------- Bild

export type PullFigureSpec = {
  readonly spec: PullSpec
  // Kraft in N (0: keine Kraft, etwa beim Ausgleiten)
  readonly F: number
  readonly stage: 'given' | 'done'
  // in den Schritten: Die Kraft ist gegeben (Pfeil); sonst nur Seil oder Stange
  readonly pullGiven?: boolean
  // Name des Winkels β (ohne Angabe die Zahl in Grad)
  readonly angleTex?: string
  // beim Ergebnis ohne Regler: gleichförmig (v vorwärts, Gleit- bzw. Rollreibung) oder Bremsen ohne Kraft (v vorwärts, a zurück)
  readonly motion?: 'v' | 'brake'
  // beim Bremsen: Haftreibung (rollende Räder mit ABS) oder Gleitreibung
  readonly brake?: 'haft' | 'gleit'
}

const degTex = (d: number) => T`${plainLatex(Math.abs(d), 1)}^\circ`

// Angriffspunkt der Kraft: rechts in halber Höhe (gezogen) bzw. links oben (gedrückt)
function attachOf(spec: PullSpec, lift: number): Pt {
  return spec.push ? { x: -W / 2, y: lift + 0.78 * H } : { x: W / 2, y: lift + H / 2 }
}

type Built = { readonly props: SceneProp[]; readonly arrows: ForceArrow[] }

function build(o: PullFigureSpec): Built {
  const spec = o.spec
  const lift = spec.roll ? WHEEL + 2 : 0
  const C: Pt = { x: 0, y: lift + H / 2 }
  const props: SceneProp[] = [{ kind: 'floor', y: 0, x0: -150, x1: 150 }]
  if (spec.roll)
    for (const x of [-0.3 * W, 0.3 * W]) props.push({ kind: 'wheel', center: { x, y: WHEEL }, r: WHEEL })
  props.push({ kind: 'box', center: C, w: W, h: H, angle: 0, main: true })
  const P = attachOf(spec, lift)
  const beta = spec.beta
  // Seil (gezogen) bzw. Stange (gedrückt) und der Winkel gegen die Waagerechte
  const rodDir = spec.push ? 180 + beta : beta
  if (o.motion !== 'brake') {
    props.push(spec.push ? { kind: 'rod', from: add(P, dir(rodDir), ROPE), to: add(P, dir(rodDir), 4) } : { kind: 'rope', points: [P, add(P, dir(rodDir), ROPE)] })
    if (Math.abs(beta) > 0.5) {
      const guideDir = spec.push ? 180 : 0
      props.push({ kind: 'path', points: [P, add(P, dir(guideDir), 44)] })
      const [from, to] = spec.push ? [180 + beta, 180] : beta > 0 ? [0, beta] : [beta, 0]
      props.push({ kind: 'arc', center: P, r: 28, from, to, tex: o.angleTex ?? degTex(beta) })
    }
  }
  const forces = pullForces(spec, o.F)
  const scale = (size: number) => (size > 0 ? Math.max(MIN_PULL_ARROW, (K * size) / forces.FG) : 0)
  const raw: Omit<ForceArrow, 'label'>[] = [{ id: 'fg', tex: FG_TEX, from: C, angle: 270, length: K, tone: 'a' }]
  const pullArrow = (): Omit<ForceArrow, 'label'> => {
    const length = scale(o.F)
    // gedrückt: Der Pfeil endet knapp vor dem Körper (sein Name steht dann nicht im Körper)
    return spec.push ? { id: 'f', tex: F_TEX, from: add(P, dir(rodDir), length + 2), angle: beta, length, tone: 'c' } : { id: 'f', tex: F_TEX, from: P, angle: beta, length, tone: 'c' }
  }
  if (o.stage === 'given' && o.pullGiven && o.F > 0) raw.push(pullArrow())
  const motions: SceneProp[] = []
  if (o.stage === 'done') {
    let friction = forces.friction
    let kind = forces.kind
    let FN = forces.FN
    if (o.motion === 'brake') {
      FN = forces.FG
      kind = o.brake ?? 'gleit'
      friction = (kind === 'haft' ? spec.muH : spec.muG) * FN
    } else if (o.motion === 'v') {
      kind = spec.roll ? 'roll' : 'gleit'
      friction = spec.muG * FN
    }
    const bottom = (u: number): Pt => ({ x: u, y: 0 })
    raw.push({ id: 'fn', tex: FN_TEX, from: bottom(0.3 * W), angle: 90, length: scale(FN), tone: 'b' })
    if (friction > 0 && kind) raw.push({ id: 'fr', tex: kind === 'haft' ? FRH_TEX : kind === 'gleit' ? FRG_TEX : FRR_TEX, from: bottom(-0.3 * W), angle: 180, length: scale(friction), tone: 'r' })
    if (o.F > 0) raw.push(pullArrow())
    const above = (x: number, angle: number, tex: string): SceneProp => {
      const from = { x, y: lift + H + 22 }
      return { kind: 'motion', from, angle, length: 30, tex, label: add(add(from, dir(angle), 38), { x: 0, y: 2 }) }
    }
    // beim Bremsen von einem Punkt aus nach beiden Seiten: v vorwärts, a zurück
    if (o.motion === 'brake') motions.push(above(4, 0, 'v'), above(-4, 180, 'a'))
    else if (o.motion === 'v') motions.push(above(-0.2 * W, 0, 'v'))
    else if (forces.a > 1e-9) motions.push(above(-0.2 * W, 0, 'a'))
  }
  // Seil bzw. Stange und Name des Winkels als Hindernisse für die Kraftnamen (Pfeile ohne Namen bzw. Pfeil ohne Länge)
  const fixed: ForceArrow[] = []
  for (const p of props) {
    if (p.kind === 'rope') fixed.push({ id: 'seil', tex: '', from: p.points[0], angle: rodDir, length: ROPE, tone: 'a', label: { x: 1e4, y: 1e4 } })
    if (p.kind === 'rod') fixed.push({ id: 'stange', tex: '', from: p.to, angle: rodDir, length: ROPE - 4, tone: 'a', label: { x: 1e4, y: 1e4 } })
    if (p.kind === 'arc') {
      const at = arcLabel(p)
      fixed.push({ id: 'name-arc', tex: p.tex, from: at, angle: 0, length: 0, tone: 'a', label: at })
    }
  }
  const arrows = placeLabels(raw, bodiesOf(props), fixed)
  return { props: motions.length > 0 ? placeMotion([...props, ...motions], arrows) : props, arrows }
}

export function pullFigure(o: PullFigureSpec): ForceFigure {
  const { props, arrows } = build(o)
  return { props, arrows, view: viewOf(props, arrows), body: o.spec.body }
}

// ---------------------------------------------------------------- Regler für die Kraft

// Bild zur Kraft F (Regler)
export const pullAt = (pull: ForcePull, F: number): ForceFigure => {
  const { props, arrows } = build({ spec: pull.spec, F, stage: 'done' })
  return { props, arrows, view: viewOf(props, arrows), body: pull.spec.body }
}

// fester Ausschnitt für alle Kräfte des Reglers, damit das Bild beim Verschieben nicht springt
export function pullView(pull: ForcePull): ForceFigure['view'] {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  const forces = new Set([0, pull.F, pull.max, breakForce(pull.spec)])
  for (let i = 1; i < 16; i++) forces.add((pull.max * i) / 16)
  for (const F of forces) {
    const fig = pullAt(pull, F)
    const v = viewOf(fig.props, fig.arrows, 12)
    x0 = Math.min(x0, v.x)
    y0 = Math.min(y0, v.y)
    x1 = Math.max(x1, v.x + v.w)
    y1 = Math.max(y1, v.y + v.h)
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

// Ergebnisbild mit Regler: Kraft der Aufgabe, fester Ausschnitt
export function pullResult(pull: ForcePull): ForceFigure {
  const fig = pullAt(pull, pull.F)
  return { ...fig, view: pullView(pull), pull }
}

// ---------------------------------------------------------------- Diagramm

const factorOf = (spec: PullSpec) => (spec.kN ? 1000 : 1)
const unitOf = (spec: PullSpec) => (spec.kN ? 'kN' : 'N')

// Stufe des Gitters: 1, 2 oder 5 mal eine Zehnerpotenz, etwa fünf bis acht Linien
function niceStep(range: number): number {
  const raw = range / 6
  const p = 10 ** Math.floor(Math.log10(raw))
  const k = raw / p
  return (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * p
}
const tickTex = (x: number) => plainLatex(x, 3)
function ticksOf(max: number, step: number): GraphTick[] {
  const out: GraphTick[] = []
  for (let v = step; v <= max * (1 + 1e-9); v += step) out.push({ at: v, latex: tickTex(Number(v.toPrecision(10))) })
  return out
}

// Reibungskraft über der Kraft F (Werte in N bzw. kN), mit dem Punkt zur Kraft F des Reglers (null: ohne Punkt)
export function pullChart(pull: ForcePull, F: number | null): GraphFigure {
  const spec = pull.spec
  const k = factorOf(spec)
  const Fs = breakForce(spec)
  const top = pullForces(spec, Fs)
  const gleitAt = (f: number) => spec.muG * pullForces(spec, f).FN
  const xMax = pull.max / k
  const yTop = Math.max(top.Fx, gleitAt(Fs), gleitAt(pull.max)) / k
  // oben Platz für den Namen der Achse: Gitterlinien nur bis knapp über den höchsten Wert
  const yMax = yTop * 1.32
  const lines: GraphLine[] = [{ from: [0, 0], to: [Fs / k, top.Fx / k], color: 'r' }]
  const points: GraphPoint[] = [{ at: [Fs / k, top.Fx / k], color: 'r', label: spec.roll ? FRR_TEX : FRH_MAX_TEX }]
  if (!spec.roll) {
    lines.push({ from: [Fs / k, top.Fx / k], to: [Fs / k, gleitAt(Fs) / k], color: 'muted', dashed: true })
    points.push({ at: [Fs / k, gleitAt(Fs) / k], color: 'r', hollow: true })
  }
  lines.push({ from: [Fs / k, gleitAt(Fs) / k], to: [xMax, gleitAt(pull.max) / k], color: 'r' })
  if (F !== null) {
    const f = pullForces(spec, F)
    lines.push({ from: [F / k, 0], to: [F / k, f.friction / k], color: 'c', dashed: true })
    points.push({ at: [F / k, f.friction / k], color: 'c' })
  }
  // an der waagerechten Achse höchstens fünf Zahlen (bei vierstelligen Zahlen sonst zu eng am Handy), sonst sieben
  const thin = (base: number, max: number) => {
    const limit = tickTex(max).replace(/[{}]/g, '').length >= 4 ? 5 : 7
    return [1, 2, 5, 10, 20, 50].map((k) => k * base).find((d) => max / d <= limit + 1e-9) ?? base
  }
  const xStep = thin(pull.grid?.x ?? niceStep(xMax), xMax)
  const yStep = pull.grid?.y ?? niceStep(yMax)
  return {
    curves: [],
    lines,
    points,
    views: [{ x0: -xMax * 0.08, x1: xMax * 1.04, y0: -yMax * 0.1, y1: yMax }],
    caption: '',
    ticks: { x: ticksOf(xMax, xStep), y: ticksOf(yTop * 1.1, yStep) },
    axisNames: { x: T`F \text{ in } \mathrm{${unitOf(spec)}}`, y: T`${FR_TEX} \text{ in } \mathrm{${unitOf(spec)}}` },
  }
}

// ---------------------------------------------------------------- Anzeige

const forceTex = (spec: PullSpec, newton: number) => T`${numLatex(newton / factorOf(spec))}\,\mathrm{${unitOf(spec)}}`
const spokenForce = (spec: PullSpec, newton: number) => `${numLatex(newton / factorOf(spec)).replace('{,}', ',')} ${spec.kN ? 'Kilonewton' : 'Newton'}`

// Anzeige unter dem Bild: Zeilen (LaTeX), Zustand und ein Satz für Vorlesehilfen
export function pullReadout(pull: ForcePull, F: number): { readonly lines: readonly string[]; readonly state: PullState; readonly words: string } {
  const spec = pull.spec
  const f = pullForces(spec, F)
  const q = (x: number) => forceTex(spec, x)
  const slanted = Math.abs(spec.beta) > 0.5
  const first = slanted ? T`F = ${q(F)} \quad F_x = F\cos\beta = ${q(f.Fx)}` : T`F = ${q(F)}`
  const normal = slanted ? T`${FN_TEX} = m\,g ${spec.beta > 0 ? '-' : '+'} F\sin\beta = ${q(f.FN)}` : T`${FN_TEX} = m\,g = ${q(f.FN)}`
  const lines = [first, normal]
  const accel = T`a = ${numLatex(f.a)}\,\mathrm{m/s^2}`
  const near = f.max > 0 && Math.abs(f.Fx - f.max) <= 0.005 * f.max
  const body = spec.body.charAt(0).toUpperCase() + spec.body.slice(1)
  const at = `Kraft ${spokenForce(spec, F)}.`
  switch (f.state) {
    case 'ruht':
      return { lines: [...lines, T`${FR_TEX} = 0`], state: f.state, words: `Ohne Kraft wirkt keine Reibung; ${spec.body} ruht.` }
    case 'haftet':
      return {
        lines: [...lines, T`${FRH_TEX} = ${slanted ? 'F_x' : 'F'} = ${q(f.friction)}`, T`${FRH_MAX_TEX} = ${MU_H_TEX}\,${FN_TEX} = ${q(f.max)}`],
        state: f.state,
        words: near
          ? `${at} Die Haftreibung hat ihren Höchstwert erreicht; noch etwas mehr, und ${spec.body} rutscht los.`
          : `${at} ${body} haftet, die Haftreibung ist so groß wie ${slanted ? 'der Teil der Kraft längs des Bodens' : 'die Kraft'}.`,
      }
    case 'gleitet':
      return {
        lines: [...lines, T`${FRG_TEX} = ${MU_G_TEX}\,${FN_TEX} = ${q(f.friction)}`, accel],
        state: f.state,
        words: `${at} ${body} gleitet; die Gleitreibung ist kleiner als ${slanted ? 'der Teil der Kraft längs des Bodens' : 'die Kraft'}, darum wird ${spec.body} schneller.`,
      }
    case 'steht':
      return {
        lines: [...lines, T`${FRR_TEX} = ${slanted ? 'F_x' : 'F'} = ${q(f.friction)}`, T`${MU_R_TEX}\,${FN_TEX} = ${q(f.max)}`],
        state: f.state,
        words: `${at} Die Kraft reicht noch nicht, ${spec.body} steht.`,
      }
    case 'rollt':
      return {
        lines: [...lines, T`${FRR_TEX} = ${MU_R_TEX}\,${FN_TEX} = ${q(f.friction)}`, accel],
        state: f.state,
        words: `${at} ${body} rollt und wird schneller.`,
      }
  }
}
