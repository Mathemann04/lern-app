import { type AccelSpec, type AccelScene, type ForceAccel, type ForceArrow, type ForceFigure, type Pt, type SceneProp, G, add, bodiesOf, dir, placeLabels, placeMotion, viewOf } from './forces.ts'
import { MU_G_TEX, MU_H_TEX } from './friction.ts'
import { numLatex, plainLatex } from './gravity.ts'
import { FG_TEX, FN_TEX, FRG_TEX, FRH_MAX_TEX, FRH_TEX, FS_TEX } from './slope.ts'

// Bild „Aufzug und Trägheitskraft“ (Physik, M10 Schritt 3d-1) als reine Daten. Vier Szenen (AccelScene in forces.ts): eine Person
// auf einer Waage im Aufzug, die Kabine samt Ladung am Seil, eine Kugel an einem Faden in einem Wagen (Lot) und eine Kiste auf der
// Ladefläche eines Lkw. Von außen (ruhendes System) wirken nur echte Kräfte, ihre Summe ist m a; im beschleunigten System kommt die
// Trägheitskraft F_T = −m a dazu (gestrichelt), dann heben sich alle auf (d'Alembert). Der Regler (ForceFigure.accel) verschiebt die
// Beschleunigung, accelAt rechnet Bild und accelReadout die Anzeige neu; im Aufzug spielt „Fahrt abspielen“ eine ganze Fahrt ab
// (rideState: anfahren, gleichförmig, bremsen). Koordinaten wie in forces.ts (y nach oben, Winkel in Grad).

const T = String.raw

export const FT_TEX = T`F_\mathrm{T}`
export type Frame = 'aussen' | 'innen'

// Länge von F_G, kleinste Länge einer Kraft
const K = 60
export const MIN_ACCEL_ARROW = 14
// Kabine (Breite, Höhe), Weg der Fahrt im Bild, Person, Waage
const CW = 124
const CH = 120
export const TRAVEL = 90
const PX = -26
const PH = 82
const SCALE_H = 7
// Rollen oben im Schacht (Radius), Gegengewicht
const PR = 16
const CWT = { x: 104, w: 22, h: 50 }
// Wagen mit Lot
const LOT = 70
const BALL = 9

// ---------------------------------------------------------------- Kräfte zu einer Beschleunigung

export type AccelState = 'schwerer' | 'leichter' | 'normal' | 'schwerelos' | 'haftet' | 'rutscht' | 'senkrecht' | 'ausgelenkt' | 'mitbeschleunigt'
export type AccelForces = {
  readonly FG: number
  // Person: Normalkraft; Kabine: Seilkraft; Lot: Fadenkraft; Kiste: Normalkraft (alles in N)
  readonly F: number
  // Betrag der Trägheitskraft m |a|
  readonly FT: number
  // Kiste: Reibungskraft (zeigt in Richtung der Beschleunigung) und größte Haftreibung; Fahrgast: die Kraft F, die ihn mitbeschleunigt
  readonly friction: number
  readonly max: number
  // Lot: Ausschlag gegen die Senkrechte in Grad (Betrag, entgegen der Beschleunigung)
  readonly phi: number
  // Person: Anzeige der Waage in kg
  readonly reading: number
  // Kiste: Beschleunigung gegen die Ladefläche (Betrag, nach hinten bzw. gegen a), sonst 0
  readonly rel: number
  readonly state: AccelState
}

export function accelForces(spec: AccelSpec, a: number): AccelForces {
  const FG = spec.m * G
  const FT = spec.m * Math.abs(a)
  const still = Math.abs(a) < 1e-9
  const base = { FG, FT, friction: 0, max: 0, phi: 0, reading: 0, rel: 0 }
  switch (spec.scene) {
    case 'person':
    case 'kabine':
    case 'last': {
      const F = Math.max(0, spec.m * (G + a))
      const state: AccelState = F <= 1e-9 ? 'schwerelos' : still ? 'normal' : a > 0 ? 'schwerer' : 'leichter'
      return { ...base, F, reading: F / G, state }
    }
    case 'lot':
      return { ...base, F: spec.m * Math.hypot(G, a), phi: (Math.atan(Math.abs(a) / G) * 180) / Math.PI, state: still ? 'senkrecht' : 'ausgelenkt' }
    case 'fahrgast':
      return { ...base, F: FG, friction: FT, state: still ? 'normal' : 'mitbeschleunigt' }
    case 'kiste': {
      const max = spec.muH! * FG
      if (FT <= max * (1 + 1e-9)) return { ...base, F: FG, friction: FT, max, state: 'haftet' }
      return { ...base, F: FG, friction: spec.muG! * FG, max, rel: Math.abs(a) - spec.muG! * G, state: 'rutscht' }
    }
  }
}

// ---------------------------------------------------------------- Bild

export type AccelFigureSpec = {
  readonly spec: AccelSpec
  // Beschleunigung in m/s² (Aufzug nach oben positiv, Wagen und Lkw nach rechts positiv)
  readonly a: number
  // 'given': nur der Körper und F_G (in den Schritten); 'done': alle Kräfte, Pfeile für v und a
  readonly stage: 'given' | 'done'
  readonly frame?: Frame
  // Aufzug: hoher Schacht für die Fahrt, Unterkante der Kabine (0 bis TRAVEL)
  readonly tall?: boolean
  readonly yc?: number
}

type Built = { readonly props: SceneProp[]; readonly arrows: ForceArrow[] }
const sizeOf = (size: number, FG: number) => (size > 1e-9 ? Math.max(MIN_ACCEL_ARROW, (K * size) / FG) : 0)
const ftAngle = (a: number, vertical: boolean) => (vertical ? (a > 0 ? 270 : 90) : a > 0 ? 180 : 0)

// Pfeil der Bewegung mit dem Namen knapp hinter der Spitze
function motion(from: Pt, angle: number, tex: string, length = 30): SceneProp {
  const tip = add(from, dir(angle), length)
  return { kind: 'motion', from, angle, length, tex, label: add(tip, dir(angle), 9) }
}

function liftBuild(o: AccelFigureSpec): Built {
  const spec = o.spec
  const f = accelForces(spec, o.a)
  const tall = o.tall === true
  const yc = o.yc ?? 0
  // über der Kabine Platz für die Seilkraft (Kabine) bzw. nur für das Seil (Person)
  const pulleyY = CH + (tall ? TRAVEL : 0) + (spec.scene === 'kabine' ? 124 : 70)
  const top = pulleyY + 30
  const ycw = tall ? TRAVEL + 34 - yc : 34
  const P1 = { x: PR, y: pulleyY }
  const P2 = { x: CWT.x - PR, y: pulleyY }
  const props: SceneProp[] = [
    { kind: 'floor', y: 0, x0: -86, x1: 136 },
    { kind: 'ceiling', y: top, x0: -86, x1: 136 },
    { kind: 'wall', x: -74, y0: 0, y1: top, side: 'left' },
    { kind: 'wall', x: 124, y0: 0, y1: top, side: 'right' },
    // Seil von der Kabine über zwei Rollen zum Gegengewicht
    { kind: 'rope', points: [{ x: 0, y: yc + CH }, { x: 0, y: P1.y }, { x: PR, y: P1.y + PR }, { x: P2.x, y: P2.y + PR }, { x: CWT.x, y: P2.y }, { x: CWT.x, y: ycw + CWT.h }] },
    { kind: 'pulley', center: P1, r: PR, mount: { x: P1.x, y: top } },
    { kind: 'pulley', center: P2, r: PR, mount: { x: P2.x, y: top } },
    { kind: 'box', center: { x: CWT.x, y: ycw + CWT.h / 2 }, w: CWT.w, h: CWT.h, angle: 0, main: false, ...(spec.counterTex ? { tex: spec.counterTex } : {}) },
  ]
  const raw: Omit<ForceArrow, 'label'>[] = []
  const innen = o.frame === 'innen' && Math.abs(o.a) > 1e-9 && o.stage === 'done'
  if (spec.scene === 'person') {
    props.push({ kind: 'cabin', x0: -CW / 2, y0: yc, x1: CW / 2, y1: yc + CH })
    props.push({ kind: 'box', center: { x: PX, y: yc + SCALE_H / 2 }, w: 44, h: SCALE_H, angle: 0, main: false })
    props.push({ kind: 'person', foot: { x: PX, y: yc + SCALE_H }, h: PH, main: true })
    if (spec.cabinTex) props.push({ kind: 'text', at: { x: 36, y: yc + CH - 14 }, tex: spec.cabinTex })
    const com = { x: PX, y: yc + SCALE_H + 0.55 * PH }
    raw.push({ id: 'fg', tex: FG_TEX, from: com, angle: 270, length: K, tone: 'a' })
    if (o.stage === 'done') {
      if (f.F > 1e-9) raw.push({ id: 'fn', tex: FN_TEX, from: { x: PX + 22, y: yc + SCALE_H }, angle: 90, length: sizeOf(f.F, f.FG), tone: 'b' })
      if (innen) raw.push({ id: 'ft', tex: FT_TEX, from: { x: PX - 22, y: com.y }, angle: ftAngle(o.a, true), length: sizeOf(f.FT, f.FG), tone: 'c', inertial: true })
      props.push({ kind: 'text', at: { x: 32, y: yc + 16 }, tex: T`${numLatex(f.reading)}\,\mathrm{kg}` })
    }
  } else {
    const C = { x: 0, y: yc + CH / 2 }
    props.push({ kind: 'box', center: C, w: CW, h: CH, angle: 0, main: true, ...(spec.cabinTex ? { tex: spec.cabinTex } : {}) })
    props.push({ kind: 'box', center: { x: -24, y: yc + 20 }, w: 52, h: 40, angle: 0, main: false })
    raw.push({ id: 'fg', tex: FG_TEX, from: C, angle: 270, length: K, tone: 'a' })
    if (o.stage === 'done') {
      raw.push({ id: 'fs', tex: FS_TEX, from: { x: 0, y: yc + CH }, angle: 90, length: sizeOf(f.F, f.FG), tone: 'r' })
      if (innen) raw.push({ id: 'ft', tex: FT_TEX, from: { x: 30, y: C.y }, angle: ftAngle(o.a, true), length: sizeOf(f.FT, f.FG), tone: 'c', inertial: true })
    }
  }
  // Pfeile für v und a links neben dem Schacht, auf halber Höhe der Kabine
  const motions: SceneProp[] = []
  if (o.stage === 'done' || spec.travel !== 'stand') {
    const mid = yc + CH / 2
    if (spec.travel !== 'stand') motions.push(motion({ x: -94, y: spec.travel === 'auf' ? mid - 15 : mid + 15 }, spec.travel === 'auf' ? 90 : 270, 'v'))
    if (o.stage === 'done' && Math.abs(o.a) > 1e-9) motions.push(motion({ x: -116, y: o.a > 0 ? mid - 15 : mid + 15 }, o.a > 0 ? 90 : 270, 'a'))
  }
  const fixed: ForceArrow[] = props.flatMap((p): ForceArrow[] => (p.kind === 'text' ? [{ id: `name-${p.at.x}-${p.at.y}`, tex: p.tex, from: p.at, angle: 0, length: 0, tone: 'a', label: p.at }] : []))
  const arrows = placeLabels(raw, bodiesOf(props), fixed)
  return { props: [...props, ...motions], arrows }
}

// Lot im Wagen: Aufhängung, Kugel und Ausschlag (in den Schritten hängt sie senkrecht: der Ausschlag wäre die Antwort)
function lotBuild(o: AccelFigureSpec): Built {
  const spec = o.spec
  const f = accelForces(spec, o.a)
  const done = o.stage === 'done'
  const phi = done ? f.phi : 0
  const side = o.a > 0 ? -1 : 1
  const S = { x: 8, y: 128 }
  const u = { x: side * Math.sin((phi * Math.PI) / 180), y: -Math.cos((phi * Math.PI) / 180) }
  const B = add(S, u, LOT)
  const props: SceneProp[] = [
    { kind: 'floor', y: 0, x0: -150, x1: 150 },
    { kind: 'cabin', x0: -84, y0: 22, x1: 84, y1: S.y },
    { kind: 'wheel', center: { x: -56, y: 11 }, r: 11 },
    { kind: 'wheel', center: { x: 56, y: 11 }, r: 11 },
    { kind: 'rope', points: [S, add(S, u, LOT - BALL)] },
    { kind: 'ball', center: B, r: BALL, main: true },
  ]
  if (done && phi > 0.3) props.push({ kind: 'path', points: [S, add(S, { x: 0, y: -1 }, LOT + 14)] })
  const raw: Omit<ForceArrow, 'label'>[] = [{ id: 'fg', tex: FG_TEX, from: B, angle: 270, length: 56, tone: 'a' }]
  if (done) {
    const toS = (Math.atan2(S.y - B.y, S.x - B.x) * 180) / Math.PI
    raw.push({ id: 'fs', tex: FS_TEX, from: B, angle: toS, length: Math.max(MIN_ACCEL_ARROW, (56 * f.F) / f.FG), tone: 'r' })
    if (o.frame === 'innen' && Math.abs(o.a) > 1e-9) raw.push({ id: 'ft', tex: FT_TEX, from: B, angle: ftAngle(o.a, false), length: Math.max(MIN_ACCEL_ARROW, (56 * f.FT) / f.FG), tone: 'c', inertial: true })
  }
  const motions: SceneProp[] = [motion({ x: -40, y: 148 }, 0, 'v')]
  if (done && Math.abs(o.a) > 1e-9) motions.push(o.a > 0 ? motion({ x: -40, y: 170 }, 0, 'a') : motion({ x: -10, y: 170 }, 180, 'a'))
  const arrows = placeLabels(raw, bodiesOf(props))
  return { props: placeMotion([...props, ...motions], arrows), arrows }
}

// Kiste auf der Ladefläche eines Lkw (Fahrerhaus rechts, Fahrt nach rechts)
function crateBuild(o: AccelFigureSpec): Built {
  const spec = o.spec
  const f = accelForces(spec, o.a)
  const done = o.stage === 'done'
  const C = { x: -20, y: 36 + 18 }
  const props: SceneProp[] = [
    { kind: 'floor', y: 0, x0: -150, x1: 160 },
    { kind: 'wheel', center: { x: -70, y: 12 }, r: 12 },
    { kind: 'wheel', center: { x: 62, y: 12 }, r: 12 },
    { kind: 'box', center: { x: -10, y: 31 }, w: 200, h: 10, angle: 0, main: false },
    { kind: 'box', center: { x: 113, y: 56 }, w: 46, h: 60, angle: 0, main: false },
    { kind: 'box', center: C, w: 50, h: 36, angle: 0, main: true },
  ]
  const raw: Omit<ForceArrow, 'label'>[] = [{ id: 'fg', tex: FG_TEX, from: C, angle: 270, length: K, tone: 'a' }]
  if (done) {
    raw.push({ id: 'fn', tex: FN_TEX, from: { x: C.x + 15, y: 36 }, angle: 90, length: sizeOf(f.F, f.FG), tone: 'b' })
    if (f.friction > 1e-9) raw.push({ id: 'fr', tex: f.state === 'haftet' ? FRH_TEX : FRG_TEX, from: { x: C.x - 15, y: 36 }, angle: o.a > 0 ? 0 : 180, length: sizeOf(f.friction, f.FG), tone: 'r' })
    if (o.frame === 'innen' && Math.abs(o.a) > 1e-9) raw.push({ id: 'ft', tex: FT_TEX, from: C, angle: ftAngle(o.a, false), length: sizeOf(f.FT, f.FG), tone: 'c', inertial: true })
  }
  const motions: SceneProp[] = [motion({ x: -60, y: 104 }, 0, 'v')]
  if (done && Math.abs(o.a) > 1e-9) motions.push(o.a > 0 ? motion({ x: -60, y: 124 }, 0, 'a') : motion({ x: -30, y: 124 }, 180, 'a'))
  const arrows = placeLabels(raw, bodiesOf(props))
  return { props: placeMotion([...props, ...motions], arrows), arrows }
}

// Fahrgast (oder Gegenstand) im Wagen: Gewichtskraft, Normalkraft des Bodens und die Kraft F (Lehne, Gurt, Netz) in Richtung der
// Beschleunigung; im Wagen betrachtet die Trägheitskraft entgegen
function riderBuild(o: AccelFigureSpec): Built {
  const spec = o.spec
  const f = accelForces(spec, o.a)
  const done = o.stage === 'done'
  const floorY = 22
  const props: SceneProp[] = [
    { kind: 'floor', y: 0, x0: -150, x1: 150 },
    { kind: 'cabin', x0: -84, y0: floorY, x1: 84, y1: 128 },
    { kind: 'wheel', center: { x: -56, y: 11 }, r: 11 },
    { kind: 'wheel', center: { x: 56, y: 11 }, r: 11 },
    spec.thing ? { kind: 'box', center: { x: 0, y: floorY + 15 }, w: 40, h: 30, angle: 0, main: true } : { kind: 'person', foot: { x: 0, y: floorY }, h: PH, main: true },
  ]
  const com = spec.thing ? { x: 0, y: floorY + 15 } : { x: 0, y: floorY + 0.55 * PH }
  const raw: Omit<ForceArrow, 'label'>[] = [{ id: 'fg', tex: FG_TEX, from: com, angle: 270, length: K, tone: 'a' }]
  if (done) {
    raw.push({ id: 'fn', tex: FN_TEX, from: { x: 24, y: floorY }, angle: 90, length: sizeOf(f.F, f.FG), tone: 'b' })
    if (f.friction > 1e-9) raw.push({ id: 'f', tex: 'F', from: com, angle: o.a > 0 ? 0 : 180, length: sizeOf(f.friction, f.FG), tone: 'r' })
    if (o.frame === 'innen' && Math.abs(o.a) > 1e-9) raw.push({ id: 'ft', tex: FT_TEX, from: com, angle: ftAngle(o.a, false), length: sizeOf(f.FT, f.FG), tone: 'c', inertial: true })
  }
  const motions: SceneProp[] = [motion({ x: -40, y: 148 }, 0, 'v')]
  if (done && Math.abs(o.a) > 1e-9) motions.push(o.a > 0 ? motion({ x: -40, y: 170 }, 0, 'a') : motion({ x: -10, y: 170 }, 180, 'a'))
  const arrows = placeLabels(raw, bodiesOf(props))
  return { props: placeMotion([...props, ...motions], arrows), arrows }
}

// Last am Seil (Kran, Hubschrauber, Winde): Träger oben, Seil, Last; Seilkraft am oberen Rand der Last
function loadBuild(o: AccelFigureSpec): Built {
  const spec = o.spec
  const f = accelForces(spec, o.a)
  const done = o.stage === 'done'
  const C = { x: 0, y: 52 }
  const top = 200
  const props: SceneProp[] = [
    { kind: 'floor', y: 0, x0: -70, x1: 70 },
    { kind: 'ceiling', y: top, x0: -44, x1: 44 },
    { kind: 'rope', points: [{ x: 0, y: C.y + 22 }, { x: 0, y: top }] },
    { kind: 'box', center: C, w: 60, h: 44, angle: 0, main: true },
  ]
  const raw: Omit<ForceArrow, 'label'>[] = [{ id: 'fg', tex: FG_TEX, from: C, angle: 270, length: K, tone: 'a' }]
  if (done) {
    raw.push({ id: 'fs', tex: FS_TEX, from: { x: 0, y: C.y + 22 }, angle: 90, length: sizeOf(f.F, f.FG), tone: 'r' })
    if (o.frame === 'innen' && Math.abs(o.a) > 1e-9) raw.push({ id: 'ft', tex: FT_TEX, from: { x: 18, y: C.y }, angle: ftAngle(o.a, true), length: sizeOf(f.FT, f.FG), tone: 'c', inertial: true })
  }
  const motions: SceneProp[] = []
  if (spec.travel !== 'stand') motions.push(motion({ x: -58, y: spec.travel === 'auf' ? C.y - 15 : C.y + 15 }, spec.travel === 'auf' ? 90 : 270, 'v'))
  if (done && Math.abs(o.a) > 1e-9) motions.push(motion({ x: -80, y: o.a > 0 ? C.y - 15 : C.y + 15 }, o.a > 0 ? 90 : 270, 'a'))
  const arrows = placeLabels(raw, bodiesOf(props))
  return { props: [...props, ...motions], arrows }
}

function build(o: AccelFigureSpec): Built {
  switch (o.spec.scene) {
    case 'last':
      return loadBuild(o)
    case 'lot':
      return lotBuild(o)
    case 'kiste':
      return crateBuild(o)
    case 'fahrgast':
      return riderBuild(o)
    default:
      return liftBuild(o)
  }
}

export function accelFigure(o: AccelFigureSpec): ForceFigure {
  const { props, arrows } = build(o)
  return { props, arrows, view: viewOf(props, arrows), body: o.spec.body }
}

// ---------------------------------------------------------------- Regler, Sicht und Fahrt

const isLift = (scene: AccelScene) => scene === 'person' || scene === 'kabine'
// senkrecht beschleunigt (Aufzug, Last am Seil)
export const isVertical = (scene: AccelScene) => isLift(scene) || scene === 'last'
// Unterkante der Kabine am Anfang der Fahrt
export const startYc = (accel: ForceAccel) => (accel.ride !== undefined && accel.spec.travel === 'ab' ? TRAVEL : 0)

// Bild zu einer Beschleunigung, Sicht und Lage der Kabine (Regler und Fahrt)
export function accelAt(accel: ForceAccel, a: number, frame: Frame, yc = startYc(accel)): ForceFigure {
  return accelFigure({ spec: accel.spec, a, stage: 'done', frame, tall: accel.ride !== undefined, yc })
}

// fester Ausschnitt über alle Beschleunigungen, beide Sichten und die ganze Fahrt
export function accelView(accel: ForceAccel): ForceFigure['view'] {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  const as = new Set([accel.a, accel.min, accel.max, 0])
  for (let i = 1; i < 12; i++) as.add(accel.min + ((accel.max - accel.min) * i) / 12)
  const ycs = accel.ride !== undefined ? [0, TRAVEL / 2, TRAVEL] : [startYc(accel)]
  for (const a of as)
    for (const frame of ['aussen', 'innen'] as const)
      for (const yc of ycs) {
        const fig = accelAt(accel, a, frame, yc)
        const v = viewOf(fig.props, fig.arrows, 12)
        x0 = Math.min(x0, v.x)
        y0 = Math.min(y0, v.y)
        x1 = Math.max(x1, v.x + v.w)
        y1 = Math.max(y1, v.y + v.h)
      }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

// Ergebnisbild mit Regler: Beschleunigung der Aufgabe, von außen, fester Ausschnitt
export function accelResult(accel: ForceAccel): ForceFigure {
  return { ...accelAt(accel, accel.a, 'aussen'), view: accelView(accel), accel }
}

// Namen der beiden Sichten für die Knöpfe
export function frameNames(scene: AccelScene): { readonly aussen: string; readonly innen: string } {
  return { aussen: 'Von außen', innen: isLift(scene) ? 'Im Aufzug' : scene === 'last' ? 'Mitbewegt' : scene === 'lot' ? 'Im Wagen' : 'Im Fahrzeug' }
}

// Fahrt abspielen (Aufzug): anfahren 2 s, gleichförmig 1,6 s, bremsen 2 s (Zeit im Bild); der Weg im Bild ist TRAVEL
export const RIDE_MS = 5600
export type RidePhase = 'an' | 'fahrt' | 'brems' | 'steht'
export function rideState(accel: ForceAccel, share: number): { readonly a: number; readonly yc: number; readonly phase: RidePhase } {
  const ride = accel.ride ?? 0
  const up = accel.spec.travel !== 'ab'
  const t = Math.min(1, Math.max(0, share)) * 5.6
  const A = TRAVEL / 7.2
  let y: number
  let phase: RidePhase
  if (t <= 2) {
    y = 0.5 * A * t * t
    phase = 'an'
  } else if (t <= 3.6) {
    y = 2 * A + 2 * A * (t - 2)
    phase = 'fahrt'
  } else {
    const s = t - 3.6
    y = 5.2 * A + 2 * A * s - 0.5 * A * s * s
    phase = share >= 1 ? 'steht' : 'brems'
  }
  const sign = up ? 1 : -1
  const a = phase === 'an' ? sign * ride : phase === 'brems' ? -sign * ride : 0
  return { a, yc: up ? y : TRAVEL - y, phase }
}

// ---------------------------------------------------------------- Anzeige

const kN = (spec: AccelSpec) => spec.kN === true
const forceTex = (spec: AccelSpec, newton: number) => (kN(spec) ? T`${numLatex(newton / 1000)}\,\mathrm{kN}` : T`${numLatex(newton)}\,\mathrm{N}`)
const spoken = (tex: string) => tex.replace(/\{,\}/g, ',').replace(/\\,\\mathrm\{([^}]+)\}/, ' $1').replace('kN', 'Kilonewton').replace(/ N$/, ' Newton').replace('m/s^2', 'Meter pro Sekunde zum Quadrat')
const accelValue = (a: number) => T`${numLatex(Math.abs(a))}\,\mathrm{m/s^2}`
export const degTex = (d: number) => T`${plainLatex(d, 1)}^\circ`
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function accelLine(scene: AccelScene, a: number): string {
  if (Math.abs(a) < 1e-9) return 'a = 0'
  if (isVertical(scene)) return T`a = ${accelValue(a)}\ \text{nach ${a > 0 ? 'oben' : 'unten'}}`
  return T`a = ${accelValue(a)}\ \text{${a > 0 ? 'in Fahrtrichtung' : 'gegen die Fahrtrichtung'}}`
}

// Anzeige unter dem Bild: Zeilen (LaTeX), Zustand und ein Satz für Vorlesehilfen
export function accelReadout(accel: ForceAccel, a: number, frame: Frame): { readonly lines: readonly string[]; readonly state: AccelState; readonly words: string } {
  const spec = accel.spec
  const f = accelForces(spec, a)
  const q = (x: number) => forceTex(spec, x)
  const still = Math.abs(a) < 1e-9
  const innen = frame === 'innen' && !still
  const pm = a >= 0 ? '+' : '-'
  const lines = [accelLine(spec.scene, a)]
  const ft = T`${FT_TEX} = m\,a = ${q(f.FT)}`
  const body = capFirst(spec.body)
  switch (spec.scene) {
    case 'person':
    case 'kabine':
    case 'last': {
      const sym = spec.scene === 'person' ? FN_TEX : FS_TEX
      if (innen) lines.push(ft, T`${sym} = ${FG_TEX} ${pm} ${FT_TEX} = ${q(f.F)}`)
      else lines.push(still ? T`${sym} = m\,g = ${q(f.F)}` : f.F <= 1e-9 ? T`${sym} = 0` : T`${sym} = m\,(g ${pm} a) = ${q(f.F)}`)
      if (spec.scene === 'person') lines.push(T`\text{Anzeige: } \frac{${FN_TEX}}{g} = ${numLatex(f.reading)}\,\mathrm{kg}`)
      const kg = `${numLatex(f.reading).replace('{,}', ',')} Kilogramm`
      const words =
        spec.scene !== 'person'
          ? f.state === 'normal'
            ? `Das Seil trägt genau die Gewichtskraft, ${spoken(q(f.F))}.`
            : f.state === 'schwerer'
              ? `Das Seil zieht mit ${spoken(q(f.F))}, stärker als die Gewichtskraft: ${body} wird nach oben beschleunigt.`
              : f.state === 'schwerelos'
                ? `Das Seil ist schlaff: ${body} fällt frei.`
                : `Das Seil zieht mit ${spoken(q(f.F))}, schwächer als die Gewichtskraft: ${body} wird nach unten beschleunigt.`
          : f.state === 'normal'
            ? `Die Waage zeigt ${kg}, so viel wie in Ruhe.`
            : f.state === 'schwerer'
              ? `Die Waage zeigt ${kg}, mehr als in Ruhe: ${body} drückt stärker auf die Waage.`
              : f.state === 'schwerelos'
                ? `Die Waage zeigt 0: Kabine und ${spec.body} fallen gemeinsam frei, ${spec.body} drückt gar nicht mehr auf die Waage.`
                : `Die Waage zeigt ${kg}, weniger als in Ruhe: ${body} drückt schwächer auf die Waage.`
      return { lines, state: f.state, words }
    }
    case 'lot': {
      lines.push(T`\tan\varphi = \frac{a}{g} \quad \varphi = ${degTex(f.phi)}`, T`${FS_TEX} = m\sqrt{g^2 + a^2} = ${q(f.F)}`)
      if (innen) lines.push(ft)
      const words = still
        ? `Ohne Beschleunigung hängt ${spec.body} senkrecht.`
        : `${body} schlägt um ${plainLatex(f.phi, 1).replace('{,}', ',')} Grad nach ${a > 0 ? 'hinten' : 'vorn'} aus, gegen die Beschleunigung.`
      return { lines, state: f.state, words }
    }
    case 'fahrgast': {
      if (innen) lines.push(ft, T`F = ${FT_TEX} = ${q(f.friction)}`)
      else lines.push(still ? 'F = 0' : T`F = m\,a = ${q(f.friction)}`)
      lines.push(T`${FN_TEX} = m\,g = ${q(f.F)}`)
      const words = still ? `Ohne Beschleunigung braucht ${spec.body} keine Kraft längs der Fahrt.` : `${body} wird mit der Kraft ${spoken(q(f.friction))} mitbeschleunigt, ${a > 0 ? 'nach vorn' : 'nach hinten'}.`
      return { lines, state: f.state, words }
    }
    case 'kiste': {
      if (innen) lines.push(ft)
      lines.push(f.state === 'haftet' ? T`${FRH_TEX} = m\,a = ${q(f.friction)}` : T`${FRG_TEX} = ${MU_G_TEX}\,m\,g = ${q(f.friction)}`, T`${FRH_MAX_TEX} = ${MU_H_TEX}\,m\,g = ${q(f.max)}`)
      if (f.state === 'rutscht') lines.push(T`a_\mathrm{rel} = ${accelValue(f.rel)}\ \text{gegen die Ladefläche}`)
      const words = still
        ? `Ohne Beschleunigung wirkt keine Reibung; ${spec.body} ruht.`
        : f.state === 'haftet'
          ? `${body} haftet: Die Haftreibung beschleunigt ${spec.body} mit dem Fahrzeug.`
          : `${body} rutscht: Die Haftreibung reicht nicht, ${spec.body} ${a > 0 ? 'bleibt gegenüber der Ladefläche zurück' : 'rutscht auf der Ladefläche nach vorn'}.`
      return { lines, state: f.state, words }
    }
  }
}
