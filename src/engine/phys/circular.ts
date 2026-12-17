import { type CircleSpec, type ForceArrow, type ForceCircle, type ForceFigure, type Pt, type SceneProp, G, add, bodiesOf, dir, norm360, placeLabels, placeMotion, viewOf } from './forces.ts'
import { MU_H_TEX } from './friction.ts'
import { numLatex } from './gravity.ts'
import type { Frame } from './inertia.ts'
import { FRH_MAX_TEX } from './slope.ts'

// Bild „Kreisbewegung“ (Physik, M10 Schritt 3d-2) als reine Daten, von oben gesehen: ein Körper läuft gleichförmig auf einem Kreis
// um die Mitte M (Szenen in forces.ts: Kugel an einer Schnur, Fahrzeug auf einer kreisförmigen Fahrbahn, Körper auf einer
// Drehscheibe). Von außen (ruhendes System) wirkt waagerecht nur die Kraft zur Mitte (Seilkraft bzw. Haftreibung), sie ist die
// Zentripetalkraft m v²/r; mitbewegt ruht der Körper, dort kommt die Zentrifugalkraft m v²/r nach außen dazu (Trägheitskraft,
// gestrichelt), dann heben sich beide auf. Der Regler (ForceFigure.circle) verschiebt die Geschwindigkeit, circleAt rechnet das Bild
// und circleReadout die Anzeige neu; „Abspielen“ lässt den Körper einmal herumlaufen (spinState), reicht die Kraft nicht, verlässt er
// den Kreis tangential. Koordinaten wie in forces.ts (y nach oben, Winkel in Grad, Bewegung gegen den Uhrzeigersinn).

const T = String.raw

export const FZ_TEX = T`F_\mathrm{Z}`
export const FZP_TEX = T`F_\mathrm{zp}`
export const AR_TEX = 'a_r'
export const FS_MAX_TEX = T`F_\mathrm{S,max}`

// Radius des Kreises im Bild, Länge der Bezugskraft, kleinste Länge einer Kraft, Weg beim Verlassen des Kreises
export const CIRCLE_R = 78
const K = 40
export const MIN_CIRCLE_ARROW = 14
export const LEAVE = 110
// Maßlinie des Radius (Richtung von M aus)
const SPAN_ANGLE = 205

// ---------------------------------------------------------------- Kräfte zu einer Geschwindigkeit

export type CircleState = 'ruht' | 'kreist' | 'rutscht' | 'reisst'
export type CircleForces = {
  // nötige Kraft zur Mitte m v²/r (N), Zentripetalbeschleunigung v²/r, Umlaufzeit 2π r / v (s)
  readonly need: number
  readonly a: number
  readonly T: number
  // größte Kraft zur Mitte (N; Infinity ohne Grenze)
  readonly limit: number
  readonly state: CircleState
}

// größte Kraft zur Mitte: größte Haftreibung μ_H m g bzw. Reißkraft der Schnur
export const limitOf = (spec: CircleSpec) => (spec.muH !== undefined ? spec.muH * spec.m * G : (spec.Fmax ?? Infinity))
// größte Geschwindigkeit, bei der die Kraft noch reicht: m v²/r = Grenze
export const vLimitOf = (spec: CircleSpec) => Math.sqrt((limitOf(spec) * spec.r) / spec.m)

export function circleForces(spec: CircleSpec, v: number): CircleForces {
  const a = (v * v) / spec.r
  const need = spec.m * a
  const limit = limitOf(spec)
  const state: CircleState = v < 1e-9 ? 'ruht' : need <= limit * (1 + 1e-9) ? 'kreist' : spec.scene === 'seil' ? 'reisst' : 'rutscht'
  return { need, a, T: v < 1e-9 ? Infinity : (2 * Math.PI * spec.r) / v, limit, state }
}

// Bezugskraft der Längen (fest für ein Bild): die nötige Kraft der Aufgabe bzw. die größte Kraft, wenn sie größer ist
export function circleRef(circle: ForceCircle): number {
  const f = circleForces(circle.spec, circle.v)
  return Math.max(f.need, Number.isFinite(f.limit) ? f.limit : 0) || 1
}
// größte Geschwindigkeit des Reglers: ohne Grenze das 1,4-Fache der Aufgabe (die Kraft wird knapp doppelt so groß), sonst etwas über
// der Grenze, mindestens 15 % über der Aufgabe
// (auf Hundertstel aufgerundet: Der Regler im Browser nimmt keine Zahl mit 15 Nachkommastellen)
export function circleMax(spec: CircleSpec, v: number): number {
  const lim = vLimitOf(spec)
  const max = Number.isFinite(lim) ? Math.max(1.3 * lim, 1.15 * v) : 1.4 * v
  return Math.ceil(max * 100) / 100
}

// ---------------------------------------------------------------- Bild

// Lage auf dem Kreis (theta in Grad) bzw. nach dem Verlassen: Weg leave in Bildpunkten, ab der Tangente; bend = Radius der Bahn danach in
// Bildpunkten (rutscht ein Körper, krümmt die Gleitreibung die Bahn noch schwach), ohne Angabe geradeaus (gerissene Schnur)
export type CirclePos = { readonly theta: number; readonly leave: number; readonly bend?: number }
export type CircleFigureSpec = {
  readonly spec: CircleSpec
  // Geschwindigkeit in m/s
  readonly v: number
  // 'given': Bahn, Körper, Radius und v (in den Schritten); 'done': dazu die Kräfte
  readonly stage: 'given' | 'done'
  readonly frame?: Frame
  // Bezugskraft der Längen (sonst die Kraft dieser Geschwindigkeit)
  readonly ref?: number
  // Lage: Winkel auf dem Kreis (0 = rechts) und Weg längs der Tangente nach dem Verlassen
  readonly pos?: CirclePos
}

const M: Pt = { x: 0, y: 0 }
const TRACK: Pt[] = Array.from({ length: 73 }, (_, i) => add(M, dir(i * 5), CIRCLE_R))

// Lage des Körpers und Richtung seiner Bewegung (Grad); nach dem Verlassen auf einem Bogen mit dem Radius bend, der den Kreis an der
// Stelle theta von innen berührt (also außerhalb des Kreises verläuft), bzw. geradeaus längs der Tangente
const bendAngle = (pos: CirclePos) => (pos.bend !== undefined && pos.leave > 0 ? pos.leave / pos.bend : 0)
export function bodyAt(pos: CirclePos): Pt {
  const e = dir(pos.theta)
  const t = dir(pos.theta + 90)
  if (pos.bend === undefined || pos.leave === 0) return add(add(M, e, CIRCLE_R), t, pos.leave)
  const phi = bendAngle(pos)
  return add(add(add(M, e, CIRCLE_R - pos.bend), e, pos.bend * Math.cos(phi)), t, pos.bend * Math.sin(phi))
}
export const headingAt = (pos: CirclePos) => pos.theta + 90 + (bendAngle(pos) * 180) / Math.PI

// Pfeil der Bewegung mit dem Namen knapp hinter der Spitze
function motion(from: Pt, angle: number, tex: string, length = 28): SceneProp {
  const tip = add(from, dir(angle), length)
  return { kind: 'motion', from, angle: norm360(angle), length, tex, label: add(tip, dir(angle), 9) }
}

export function circleFigure(o: CircleFigureSpec): ForceFigure {
  const spec = o.spec
  const pos = o.pos ?? { theta: 0, leave: 0 }
  const th = pos.theta
  const f = circleForces(spec, o.v)
  const done = o.stage === 'done'
  const innen = done && o.frame === 'innen'
  const C = bodyAt(pos)
  const head = headingAt(pos)
  const props: SceneProp[] = []
  if (spec.scene === 'kurve') props.push({ kind: 'disk', center: M, r: CIRCLE_R + 20, inner: CIRCLE_R - 20 })
  if (spec.scene === 'scheibe') props.push({ kind: 'disk', center: M, r: CIRCLE_R + 26 })
  props.push({ kind: 'path', points: TRACK }, { kind: 'span', from: M, to: add(M, dir(SPAN_ANGLE), CIRCLE_R), tex: 'r', shift: 0 }, { kind: 'sphere', center: M, r: 3, main: false })
  // die Schnur fehlt, sobald sie gerissen ist
  const broken = spec.scene === 'seil' && ((done && f.state === 'reisst') || pos.leave > 0)
  if (spec.scene === 'seil' && !broken) props.push({ kind: 'rope', points: [M, C] })
  if (spec.scene === 'seil') props.push({ kind: 'ball', center: C, r: 9, main: true })
  else if (spec.scene === 'kurve') props.push({ kind: 'box', center: C, w: 34, h: 18, angle: norm360(head), main: true })
  else props.push({ kind: 'box', center: C, w: 20, h: 20, angle: norm360(head - 90), main: true })
  const raw: Omit<ForceArrow, 'label'>[] = []
  if (done && pos.leave === 0 && f.state !== 'ruht') {
    const ref = o.ref ?? (Math.max(f.need, Number.isFinite(f.limit) ? f.limit : 0) || 1)
    const size = (F: number) => (F > 1e-9 ? Math.max(MIN_CIRCLE_ARROW, (K * F) / ref) : 0)
    if (f.state === 'kreist') raw.push({ id: 'f', tex: spec.forceTex, from: C, angle: norm360(th + 180), length: size(f.need), tone: 'r' })
    // reicht die Haftreibung nicht, zeigt das Bild ihren größten Wert (zu kurz für die Kreisbahn)
    if (f.state === 'rutscht') raw.push({ id: 'f', tex: FRH_MAX_TEX, from: C, angle: norm360(th + 180), length: size(f.limit), tone: 'r' })
    if (innen) raw.push({ id: 'fz', tex: FZ_TEX, from: C, angle: norm360(th), length: size(f.need), tone: 'c', inertial: true })
  }
  const motions: SceneProp[] = []
  // mitbewegt ruht der Körper: kein Pfeil für v
  if (o.v > 1e-9 && !(innen && pos.leave === 0)) motions.push(motion(add(C, dir(head - 90), spec.scene === 'kurve' ? 22 : 18), head, 'v'))
  // a_r innen neben der Kraft zur Mitte, auf der Seite, in die sich der Körper bewegt
  if (done && !innen && f.state === 'kreist' && pos.leave === 0) motions.push(motion(add(add(C, dir(th + 90), 20), dir(th + 180), 8), th + 180, AR_TEX, 26))
  const arrows = placeLabels(raw, bodiesOf(props))
  const all = placeMotion([...props, ...motions], arrows)
  return { props: all, arrows, view: viewOf(all, arrows), body: spec.body }
}

// ---------------------------------------------------------------- Regler, Sicht und Abspielen

// Bild zu einer Geschwindigkeit, Sicht und Lage (Regler und Abspielen)
export function circleAt(circle: ForceCircle, v: number, frame: Frame, pos: CirclePos = { theta: 0, leave: 0 }): ForceFigure {
  return circleFigure({ spec: circle.spec, v, stage: 'done', frame, ref: circleRef(circle), pos })
}

// Geschwindigkeiten, an denen der Ausschnitt gemessen wird
function speeds(circle: ForceCircle): number[] {
  const out = new Set([0, circle.v, circle.max])
  for (let i = 1; i < 6; i++) out.add((circle.max * i) / 6)
  const lim = vLimitOf(circle.spec)
  if (Number.isFinite(lim) && lim < circle.max) out.add(lim)
  return [...out]
}

// fester Ausschnitt über alle Geschwindigkeiten, beide Sichten, einen ganzen Umlauf und das Verlassen des Kreises
export function circleView(circle: ForceCircle): ForceFigure['view'] {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  const take = (fig: ForceFigure) => {
    const v = viewOf(fig.props, fig.arrows, 12)
    x0 = Math.min(x0, v.x)
    y0 = Math.min(y0, v.y)
    x1 = Math.max(x1, v.x + v.w)
    y1 = Math.max(y1, v.y + v.h)
  }
  for (const v of speeds(circle)) {
    take(circleAt(circle, v, 'innen'))
    for (let k = 0; k < 8; k++) take(circleAt(circle, v, 'aussen', { theta: k * 45, leave: 0 }))
    if (circleForces(circle.spec, v).state !== 'kreist') for (const k of [0.5, 1]) take(circleAt(circle, v, 'aussen', spinState(circle, v, k)))
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

// Ergebnisbild mit Regler: Geschwindigkeit der Aufgabe, von außen, fester Ausschnitt
export function circleResult(circle: ForceCircle): ForceFigure {
  return { ...circleAt(circle, circle.v, 'aussen'), view: circleView(circle), circle }
}

export const circleFrameNames = { aussen: 'Von außen', innen: 'Mitbewegt' } as const

// Abspielen: ein Umlauf in SPIN_MS; reicht die Kraft nicht, verlässt der Körper den Kreis sofort (LEAVE_MS): Die gerissene Schnur lässt ihn
// geradeaus längs der Tangente laufen; rutscht er, beginnt die Bewegung tangential, und die Gleitreibung μ_G m g krümmt die Bahn noch
// schwach (Radius m v² / (μ_G m g), im Bild im Verhältnis zum Kreis; ohne Gleitreibungszahl geradeaus)
export const SPIN_MS = 4000
export const LEAVE_MS = 1400
export const spinDuration = (circle: ForceCircle, v: number) => (circleForces(circle.spec, v).state === 'kreist' ? SPIN_MS : LEAVE_MS)
export function leaveBend(spec: CircleSpec, v: number): number | undefined {
  if (spec.scene === 'seil' || spec.muG === undefined || !(spec.muG > 0)) return undefined
  return (CIRCLE_R * circleForces(spec, v).need) / (spec.muG * spec.m * G)
}
export function spinState(circle: ForceCircle, v: number, share: number): CirclePos {
  const k = Math.min(1, Math.max(0, share))
  const state = circleForces(circle.spec, v).state
  if (state === 'ruht') return { theta: 0, leave: 0 }
  if (state === 'kreist') return { theta: 360 * k, leave: 0 }
  const bend = leaveBend(circle.spec, v)
  return { theta: 0, leave: LEAVE * k, ...(bend !== undefined ? { bend } : {}) }
}

// ---------------------------------------------------------------- Anzeige

const forceTex = (spec: CircleSpec, newton: number) => (spec.kN ? T`${numLatex(newton / 1000)}\,\mathrm{kN}` : T`${numLatex(newton)}\,\mathrm{N}`)
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const spoken = (tex: string) => tex.replace(/\{,\}/g, ',').replace(/ \\cdot 10\^\{(-?\d+)\}/, ' mal 10 hoch $1').replace(/\\,\\mathrm\{([^}]+)\}/, ' $1').replace(/ kN$/, ' Kilonewton').replace(/ N$/, ' Newton')

// Anzeige unter dem Bild: Zeilen (LaTeX), Zustand und ein Satz für Vorlesehilfen; leaving: der Körper hat den Kreis verlassen
export function circleReadout(circle: ForceCircle, v: number, frame: Frame, leaving = false): { readonly lines: readonly string[]; readonly state: CircleState; readonly words: string } {
  const spec = circle.spec
  const f = circleForces(spec, v)
  const q = (x: number) => forceTex(spec, x)
  const body = capFirst(spec.body)
  const lines = [circle.kmh ? T`v = ${numLatex(v)}\,\mathrm{m/s} = ${numLatex(v * 3.6)}\,\mathrm{km/h}` : T`v = ${numLatex(v)}\,\mathrm{m/s}`]
  if (f.state === 'ruht') {
    lines.push(T`${FZP_TEX} = 0`)
    return { lines, state: f.state, words: `${body} ruht: Ohne Geschwindigkeit braucht es keine Kraft zur Mitte.` }
  }
  lines.push(circle.rpm ? T`n = \frac{v}{2\pi\,r} = ${numLatex((60 * v) / (2 * Math.PI * spec.r))}\,\mathrm{U/min}` : T`T = \frac{2\pi\,r}{v} = ${numLatex(f.T)}\,\mathrm{s}`)
  lines.push(T`${AR_TEX} = \frac{v^2}{r} = ${numLatex(f.a)}\,\mathrm{m/s^2}`, T`${FZP_TEX} = m\,\frac{v^2}{r} = ${q(f.need)}`)
  if (spec.muH !== undefined) lines.push(T`${FRH_MAX_TEX} = ${MU_H_TEX}\,m\,g = ${q(f.limit)}`)
  else if (spec.Fmax !== undefined) lines.push(T`${FS_MAX_TEX} = ${q(f.limit)}`)
  const innen = frame === 'innen' && !leaving
  if (innen) lines.push(T`${FZ_TEX} = m\,\frac{v^2}{r} = ${q(f.need)}\ \text{nach außen}`)
  const need = spoken(q(f.need))
  const most = spoken(q(f.limit))
  const words =
    f.state === 'kreist'
      ? innen
        ? `Mitbewegt ruht ${spec.body}: ${capFirst(spec.forceWords)} zur Mitte und die Zentrifugalkraft nach außen sind gleich groß, ${need}.`
        : `${body} bleibt auf dem Kreis: ${capFirst(spec.forceWords)} zeigt zur Mitte und ist genau so groß wie die nötige Zentripetalkraft, ${need}.`
      : f.state === 'reisst'
        ? `Nötig wären ${need}, ${spec.cord ?? 'die Schnur'} hält aber nur ${most} und reißt: ${body} bewegt sich tangential weiter, nicht nach außen.`
        : `Nötig wären ${need}, die Haftreibung schafft aber höchstens ${most}: ${body} rutscht weg. Die Bewegung beginnt tangential, nicht nach außen; die schwächere Gleitreibung krümmt die Bahn nur noch wenig.`
  return { lines, state: f.state, words }
}
