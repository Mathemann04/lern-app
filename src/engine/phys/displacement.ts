import type { DrawAngle, DrawArrow, DrawColor, DrawPoint, DrawSegment, VectorDrawing } from '../linalg/figures.ts'
import { type Rational, parseDecimal, ratToNumber, toDecimalString } from '../rational.ts'
import { measuredLatex, roundTo, valueOf } from './digits.ts'

// Verschiebungen nach Himmelsrichtungen (M10 Schritt 1b-3, docs/PHYSIK.md „Verschiebungen nacheinander“ und „Skalar oder
// Vektor?“): Osten = +x, Norden = +y. Eine Teilstrecke hat eine Länge und eine Richtung: Himmelsrichtung („nach Osten“),
// Nebenrichtung („nach Nordosten“) oder Winkel gegen eine Achse („in Richtung 30° östlich von Norden“). Komponenten werden
// addiert, der Betrag kommt aus dem Satz des Pythagoras, die Richtung als Winkel gegen die Ost-West-Linie
// („36,9° nördlich von Osten“, 0° < α < 90°, den Quadranten nennen die Himmelsrichtungen). Dazu das Bild „Pfeilkette“ als
// Vektor-Bild (linalg/figures.ts, gezeichnet von ui/draw/VectorFigure.tsx) und das Bild „Kreisbogen“ für Weg und
// Verschiebung auf einer Kreisbahn. Gerechnet wird mit Kommazahlen (Taschenrechner erlaubt, docs/PLAN-M10.md).

const T = String.raw

export type Compass = 'O' | 'N' | 'W' | 'S'
export type Diagonal = 'NO' | 'NW' | 'SW' | 'SO'

export const COMPASS_ANGLE: Readonly<Record<Compass, number>> = { O: 0, N: 90, W: 180, S: 270 }
export const COMPASS_NAME: Readonly<Record<Compass, string>> = { O: 'Osten', N: 'Norden', W: 'Westen', S: 'Süden' }
export const COMPASS_ADJ: Readonly<Record<Compass, string>> = { O: 'östlich', N: 'nördlich', W: 'westlich', S: 'südlich' }
export const OPPOSITE: Readonly<Record<Compass, Compass>> = { O: 'W', W: 'O', N: 'S', S: 'N' }
const DIAGONAL: Readonly<Record<Diagonal, { readonly angle: number; readonly name: string }>> = {
  NO: { angle: 45, name: 'Nordosten' },
  NW: { angle: 135, name: 'Nordwesten' },
  SW: { angle: 225, name: 'Südwesten' },
  SO: { angle: 315, name: 'Südosten' },
}

export type Heading =
  | { readonly kind: 'axis'; readonly to: Compass }
  | { readonly kind: 'diagonal'; readonly to: Diagonal }
  // „30° östlich von Norden“: von der Richtung from aus um deg zur Richtung toward gedreht (toward steht senkrecht auf from)
  | { readonly kind: 'angle'; readonly deg: number; readonly from: Compass; readonly toward: Compass }

const mod360 = (x: number) => ((x % 360) + 360) % 360

// Winkel gegen Osten, gegen den Uhrzeigersinn, in Grad (0 bis unter 360)
export function headingAngle(h: Heading): number {
  if (h.kind === 'axis') return COMPASS_ANGLE[h.to]
  if (h.kind === 'diagonal') return DIAGONAL[h.to].angle
  const base = COMPASS_ANGLE[h.from]
  const ccw = mod360(COMPASS_ANGLE[h.toward] - base) === 90
  return mod360(base + (ccw ? h.deg : -h.deg))
}

// Typischer Fehler: Winkel von der anderen Achse aus gemessen („30° östlich von Norden“ wie „30° nördlich von Osten“)
export function swappedAngle(h: Heading): number {
  if (h.kind !== 'angle') return headingAngle(h)
  return headingAngle({ kind: 'angle', deg: h.deg, from: h.toward, toward: h.from })
}

export function headingText(h: Heading): string {
  if (h.kind === 'axis') return `nach ${COMPASS_NAME[h.to]}`
  if (h.kind === 'diagonal') return `nach ${DIAGONAL[h.to].name}`
  return T`in Richtung $${h.deg}^\circ$ ${COMPASS_ADJ[h.toward]} von ${COMPASS_NAME[h.from]}`
}

export type Vec = readonly [number, number]

// sin und cos in Grad, bei Vielfachen von 90° genau (sonst stünde 6 · 10⁻¹⁷ statt 0 da)
const EXACT: Readonly<Record<number, Vec>> = { 0: [1, 0], 90: [0, 1], 180: [-1, 0], 270: [0, -1] }
export function unitAt(deg: number): Vec {
  const d = mod360(deg)
  if (EXACT[d]) return EXACT[d]
  const r = (d * Math.PI) / 180
  return [Math.cos(r), Math.sin(r)]
}

export const clean = (x: number) => (Math.abs(x) < 1e-9 ? 0 : x)
export const vecOf = (length: number, deg: number): Vec => {
  const [c, s] = unitAt(deg)
  return [clean(length * c), clean(length * s)]
}
export const add = (a: Vec, b: Vec): Vec => [clean(a[0] + b[0]), clean(a[1] + b[1])]
export const sub = (a: Vec, b: Vec): Vec => [clean(a[0] - b[0]), clean(a[1] - b[1])]
export const neg = (a: Vec): Vec => [clean(-a[0]), clean(-a[1])]
export const sum = (vs: readonly Vec[]): Vec => vs.reduce(add, [0, 0])
export const norm = (a: Vec) => Math.hypot(a[0], a[1])

// Richtung als Winkel gegen die Ost-West-Linie: α (0° < α < 90°), Bezug Osten oder Westen, Seite Norden oder Süden
export type Bearing = { readonly alpha: number; readonly ref: 'O' | 'W'; readonly side: 'N' | 'S' }

// null, wenn eine Komponente 0 ist (dann ist es genau eine Himmelsrichtung)
export function bearingOf(v: Vec): Bearing | null {
  if (Math.abs(v[0]) < 1e-9 || Math.abs(v[1]) < 1e-9) return null
  return { alpha: (Math.atan(Math.abs(v[1]) / Math.abs(v[0])) * 180) / Math.PI, ref: v[0] > 0 ? 'O' : 'W', side: v[1] > 0 ? 'N' : 'S' }
}

// Winkel gegen Osten, gegen den Uhrzeigersinn (0 bis unter 360)
export function bearingAngle(b: Bearing): number {
  if (b.ref === 'O') return b.side === 'N' ? b.alpha : 360 - b.alpha
  return b.side === 'N' ? 180 - b.alpha : 180 + b.alpha
}

// auf eine Nachkommastelle, wie angezeigt
export const roundAngle = (alpha: number) => Math.round(alpha * 10) / 10
export const angleLatex = (alpha: number) => T`${String(roundAngle(alpha)).replace('.', '{,}')}${Number.isInteger(roundAngle(alpha)) ? '{,}0' : ''}^\circ`
// ganze Grad ohne Nachkommastelle („270^\circ“), sonst wie angleLatex
export const degreeLatex = (d: number) => (Math.abs(d - Math.round(d)) < 1e-9 ? T`${Math.round(d)}^\circ` : angleLatex(d))
export const bearingTex = (b: Bearing) => T`$${angleLatex(b.alpha)}$ ${COMPASS_ADJ[b.side]} von ${COMPASS_NAME[b.ref]}`
// zum Vergleichen: so, wie die Richtung angezeigt wird
export const bearingKey = (b: Bearing) => `${roundAngle(b.alpha)}:${b.side}:${b.ref}`
export const sameDirection = (a: Bearing, b: Bearing) => Math.abs(mod360(bearingAngle(a) - bearingAngle(b) + 180) - 180) < 0.05

// Himmelsrichtung eines Vektors auf einer Achse (sonst null)
export function axisOf(v: Vec): Compass | null {
  if (Math.abs(v[1]) < 1e-9 && Math.abs(v[0]) > 1e-9) return v[0] > 0 ? 'O' : 'W'
  if (Math.abs(v[0]) < 1e-9 && Math.abs(v[1]) > 1e-9) return v[1] > 0 ? 'N' : 'S'
  return null
}

// ---------------------------------------------------------------- Zahlen

// Kommazahl als Bruch (für den freien Modus und die Toleranz)
export const toRat = (x: number): Rational => parseDecimal(x.toFixed(9))!

// genau eine Nachkommastelle? (Summen von Angaben in Zehnteln)
const isTenths = (x: number) => Math.abs(x * 10 - Math.round(x * 10)) < 1e-6

// Länge auf drei gültige Ziffern („5{,}00“, „12{,}4“, „377“), Vorzeichen davor; ohne Zehnerpotenz (Längen hier unter 10⁴)
export function lengthLatex(x: number): string {
  if (Math.abs(x) < 1e-9) return '0'
  const m = roundTo(toRat(Math.abs(x)), 3)
  const body = m.exp === 0 ? measuredLatex(m) : toDecimalString(valueOf(m))!.replace(',', '{,}')
  return x < 0 ? `-${body}` : body
}

// angezeigter Wert einer Länge (drei gültige Ziffern), für Vergleiche wie in der Anzeige
export const shownLength = (x: number) => (Math.abs(x) < 1e-9 ? 0 : Math.sign(x) * ratToNumber(valueOf(roundTo(toRat(Math.abs(x)), 3))))

// Komponente: Summen von Angaben in Zehnteln genau mit einer Nachkommastelle, sonst drei gültige Ziffern
export function componentLatex(x: number): string {
  if (Math.abs(x) < 1e-9) return '0'
  if (isTenths(x)) {
    const body = (Math.round(Math.abs(x) * 10) / 10).toFixed(1).replace('.', '{,}')
    return x < 0 ? `-${body}` : body
  }
  return lengthLatex(x)
}

// gegebener Wert mit einer Nachkommastelle („3{,}0“) bzw. ganz („850“)
export const givenLatex = (x: number, decimals = 1) => x.toFixed(decimals).replace('.', '{,}')

// Spaltenvektor mit Einheit: \vec s = (3,0 | −4,0) km
export const columnLatex = (name: string, v: Vec, unit: string) => T`${name} = \begin{pmatrix} ${componentLatex(v[0])} \\ ${componentLatex(v[1])} \end{pmatrix}\,${unit}`

// ---------------------------------------------------------------- Bild „Pfeilkette“

export type ChainLeg = {
  readonly v: Vec
  // Name am Pfeil (LaTeX), z. B. \vec s_1
  readonly name: string
  // Winkel der Angabe (Klausurniveau): Bogen am Fuß zwischen der Bezugsrichtung und dem Pfeil
  readonly angle?: { readonly from: Compass; readonly deg: number }
}

export type ChainSpec = {
  readonly legs: readonly ChainLeg[]
  // Einheit des Gitters in Worten für die Beschreibung, z. B. „km“
  readonly unitPlain: string
  // gesuchter Vektor: Summe vom Start zum Ende der Kette (summe), Rückweg vom Ende zum Start (rueckweg) oder fehlender
  // Pfeil vom Ende der Kette zum Ziel (fehlt; das Ziel ist gegeben)
  readonly kind: 'summe' | 'rueckweg' | 'fehlt'
  // nur bei fehlt: das Ziel vom Start aus
  readonly target?: Vec
  // Name des gesuchten Vektors (\vec s, \vec r, \vec s_2) und seiner Komponenten
  readonly asked: string
  readonly components: readonly [string, string]
}

// Namen der Komponenten zu einem Zeichen: s → s_x, s_y; s_2 → s_{2,x}, s_{2,y}
export function componentNames(sym: string): readonly [string, string] {
  const [base, index] = sym.split('_')
  return index ? [`${base}_{${index},x}`, `${base}_{${index},y}`] : [`${sym}_x`, `${sym}_y`]
}

// Was das Bild zeigt: nur die gegebenen Pfeile, dazu die Summe (bzw. den gesuchten Pfeil) mit Komponenten, dazu den
// Winkel der Richtung, alles (ganz fertig, mit Abspielen und der Kette in anderer Reihenfolge)
export type ChainStage = 'gegeben' | 'komponenten' | 'richtung' | 'fertig'

const LEG_COLORS: readonly DrawColor[] = ['a', 'b', 'c', 'a']

// Spitzen der Kette vom Start aus
export function chainPoints(legs: readonly Vec[]): Vec[] {
  const out: Vec[] = [[0, 0]]
  for (const v of legs) out.push(add(out[out.length - 1], v))
  return out
}

// gesuchter Vektor und sein Fuß
export function askedOf(spec: ChainSpec): { readonly from: Vec; readonly v: Vec } {
  const end = chainPoints(spec.legs.map((l) => l.v)).at(-1)!
  if (spec.kind === 'summe') return { from: [0, 0], v: end }
  if (spec.kind === 'rueckweg') return { from: end, v: neg(end) }
  return { from: end, v: sub(spec.target!, end) }
}

const scaleTo = (v: Vec, length: number): Vec => {
  const n = norm(v)
  return n === 0 ? v : [(v[0] / n) * length, (v[1] / n) * length]
}

export function chainDrawing(spec: ChainSpec, stage: ChainStage): VectorDrawing {
  const vs = spec.legs.map((l) => l.v)
  const pts = chainPoints(vs)
  const end = pts.at(-1)!
  const asked = askedOf(spec)
  const done = stage === 'fertig'
  const showAsked = stage !== 'gegeben'
  // Abspielen: im ersten und im letzten Bild nacheinander die Teilstrecken, dann der gesuchte Pfeil
  const phased = stage === 'gegeben' || done
  const arrows: DrawArrow[] = spec.legs.map((leg, i) => ({ from: pts[i], to: pts[i + 1], color: LEG_COLORS[i % LEG_COLORS.length], label: leg.name, ...(phased ? { phase: i + 1 } : {}) }))
  const segments: DrawSegment[] = []
  const angles: DrawAngle[] = []
  const points: DrawPoint[] = [{ at: [0, 0], label: T`\text{Start}` }]
  const n = spec.legs.length
  // Winkel der Angaben am Fuß der schrägen Pfeile, Bezugsrichtung gestrichelt
  spec.legs.forEach((leg, i) => {
    if (!leg.angle) return
    const ref = scaleTo(unitAt(COMPASS_ANGLE[leg.angle.from]), norm(leg.v) * 0.75)
    segments.push({ from: pts[i], to: add(pts[i], ref), color: 'muted', dashed: true })
    angles.push({ at: pts[i], u: ref, v: leg.v, color: 'muted', label: T`${leg.angle.deg}^\circ` })
  })
  if (spec.kind === 'fehlt') {
    // Ziel und der Pfeil vom Start zum Ziel sind gegeben (blass)
    arrows.push({ from: [0, 0], to: spec.target!, color: 'muted', label: T`\vec s`, ghost: true })
    points.push({ at: spec.target!, label: T`\text{Ziel}` })
  } else if (spec.kind === 'rueckweg' && showAsked) {
    arrows.push({ from: [0, 0], to: end, color: 'muted', label: T`\vec s`, ghost: true })
  }
  if (showAsked) {
    const tip = add(asked.from, asked.v)
    arrows.push({ from: asked.from, to: tip, color: 'r', label: spec.asked, ...(done ? { phase: n + 1 } : {}) })
    // Komponenten gestrichelt: erst entlang der Ost-West-Linie, dann nach Norden bzw. Süden
    const corner: Vec = [tip[0], asked.from[1]]
    if (Math.abs(asked.v[0]) > 1e-9) segments.push({ from: asked.from, to: corner, color: 'r', dashed: true, label: spec.components[0], labelAt: 0.5, ...(done ? { phase: n + 1 } : {}) })
    if (Math.abs(asked.v[1]) > 1e-9) segments.push({ from: corner, to: tip, color: 'r', dashed: true, label: spec.components[1], labelAt: 0.5, ...(done ? { phase: n + 1 } : {}) })
    if (stage === 'richtung' || done) {
      const b = bearingOf(asked.v)
      if (b) {
        const ref = scaleTo([b.ref === 'O' ? 1 : -1, 0], norm(asked.v))
        angles.push({ at: asked.from, u: ref, v: asked.v, color: 'r', label: angleLatex(b.alpha), ...(done ? { phase: n + 1 } : {}) })
      }
    }
  }
  if (spec.kind !== 'fehlt') points.push({ at: end, label: spec.kind === 'rueckweg' ? T`\text{Ende}` : T`\text{Ziel}`, ...(phased ? { phase: n } : {}) })
  // fertig: dieselben Teilstrecken in umgekehrter Reihenfolge, blass; sie enden am selben Punkt (die Reihenfolge ist egal)
  const reversed = [...vs].reverse()
  const ghostPts = chainPoints(reversed)
  const showReverse = done && n >= 2 && n <= 3 && spec.kind === 'summe'
  if (showReverse) reversed.forEach((_, i) => arrows.push({ from: ghostPts[i], to: ghostPts[i + 1], color: LEG_COLORS[(n - 1 - i) % LEG_COLORS.length], ghost: true, phase: n + 2 }))
  const names = spec.legs.map((l) => `$${l.name}$`)
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} und ${names.at(-1)}`
  const parts = [`Pfeilkette: ${list} hintereinander, Osten nach rechts, Norden nach oben, Gitter in ${spec.unitPlain}.`]
  if (spec.kind === 'fehlt') parts.push(T`Blass: $\vec s$ vom Start zum Ziel.`)
  if (showAsked) {
    const what = spec.kind === 'summe' ? 'vom Start zur Spitze des letzten Pfeils' : spec.kind === 'rueckweg' ? 'vom Ende zurück zum Start' : 'vom Ende der Kette zum Ziel'
    parts.push(`$${spec.asked}$ ${what}, gestrichelt seine Komponenten.`)
  }
  if (showReverse) parts.push('Blass gepunktet: dieselben Pfeile in umgekehrter Reihenfolge, sie enden am selben Ziel.')
  // gleicher Ausschnitt in allen Bildern der Aufgabe (das Bild springt nicht)
  const extent: Vec[] = [...pts, ...(spec.kind === 'summe' && n >= 2 && n <= 3 ? ghostPts : []), ...(spec.target ? [spec.target] : [])]
  return { dim: 2, arrows, points, segments, polygons: [], angles, caption: parts.join(' '), extent, compass: true }
}

// ---------------------------------------------------------------- Bild „Hin und zurück“ (eine Linie)

// Teilstrecken auf einer Achse: der Rückweg etwas versetzt gezeichnet, damit sich die Pfeile nicht überdecken
export function lineDrawing(legs: readonly Vec[], names: readonly string[], unitPlain: string, solved: boolean): VectorDrawing {
  const pts = chainPoints(legs)
  const end = pts.at(-1)!
  const along = legs.find((v) => norm(v) > 0)!
  const horizontal = Math.abs(along[0]) > 0
  const size = Math.max(1, ...pts.map((p) => Math.abs(horizontal ? p[0] : p[1])))
  const gap = Math.max(0.35, size * 0.06)
  const shift = (p: Vec, i: number): Vec => (horizontal ? [p[0], p[1] - i * gap] : [p[0] + i * gap, p[1]])
  const arrows: DrawArrow[] = legs.map((_, i) => ({ from: shift(pts[i], i), to: shift(pts[i + 1], i), color: LEG_COLORS[i % LEG_COLORS.length], label: names[i], phase: i + 1 }))
  const segments: DrawSegment[] = legs.slice(1).map((_, i) => ({ from: shift(pts[i + 1], i), to: shift(pts[i + 1], i + 1), color: 'muted', dashed: true }))
  const points: DrawPoint[] = [{ at: [0, 0], label: T`\text{Start}` }, { at: shift(end, legs.length - 1), label: norm(end) < 1e-9 ? T`\text{Ende} = \text{Start}` : T`\text{Ende}`, phase: legs.length }]
  // die Verschiebung in einer eigenen Zeile unter den Teilstrecken, gestrichelt mit Start und Ende verbunden
  const n = legs.length
  if (solved && norm(end) > 1e-9) {
    arrows.push({ from: shift([0, 0], n), to: shift(end, n), color: 'r', label: T`\vec s`, phase: n + 1 })
    segments.push({ from: [0, 0], to: shift([0, 0], n), color: 'r', dashed: true, phase: n + 1 }, { from: shift(end, n - 1), to: shift(end, n), color: 'r', dashed: true, phase: n + 1 })
  }
  const extent: Vec[] = [...pts, ...pts.map((p, i) => shift(p, Math.max(0, i - 1))), shift([0, 0], n), shift(end, n)]
  const caption = solved
    ? T`Die Teilstrecken nacheinander (der Rückweg etwas versetzt gezeichnet), Gitter in ${unitPlain}. Violett: die Verschiebung $\vec s$ vom Start zum Ende; der Weg zählt jede Teilstrecke voll.`
    : `Die Teilstrecken nacheinander (der Rückweg etwas versetzt gezeichnet), Gitter in ${unitPlain}.`
  return { dim: 2, arrows, points, segments, polygons: [], caption, extent, compass: true }
}

// ---------------------------------------------------------------- Bild „Kreisbogen“

// Stück einer Kreisbahn: Mittelpunkt im Ursprung, Start unten und gegen den Uhrzeigersinn (Uhrzeiger: Start oben, im
// Uhrzeigersinn) um den Anteil turns einer Runde. solved: mit der Verschiebung als Sehne vom Start zum Ende
export function arcDrawing(radius: number, turns: number, solved: boolean, unitPlain: string, clock = false): VectorDrawing {
  const at = (deg: number): Vec => (clock ? vecOf(radius, 90 - deg) : vecOf(radius, 270 + deg))
  const steps = 48
  const circle: DrawSegment[] = Array.from({ length: steps }, (_, k) => ({ from: at((360 * k) / steps), to: at((360 * (k + 1)) / steps), color: 'muted' as const, dashed: true }))
  // gelaufener Bogen: beim Abspielen Stück für Stück
  const total = 360 * turns
  const pieces = Math.max(6, Math.round(steps * turns))
  const travelled: DrawSegment[] = Array.from({ length: pieces }, (_, k) => ({ from: at((total * k) / pieces), to: at((total * (k + 1)) / pieces), color: 'a' as const, phase: 1 + (1.5 * k) / pieces }))
  const start = at(0)
  const end = at(total)
  const segments: DrawSegment[] = [...circle, ...travelled, { from: [0, 0], to: start, color: 'muted', label: 'r', labelAt: 0.5 }]
  const points: DrawPoint[] = [{ at: [0, 0], label: 'M' }, { at: start, label: T`\text{Start}` }]
  const closed = norm(sub(end, start)) < 1e-9
  if (!closed) points.push({ at: end, label: T`\text{Ende}`, phase: 2.5 })
  const arrows: DrawArrow[] = solved && !closed ? [{ from: start, to: end, color: 'r', label: T`\vec s`, phase: 3 }] : []
  const caption = solved
    ? closed
      ? T`Kreisbahn um M mit Radius r, Maße in ${unitPlain}; blau der gelaufene Weg. Das Ende liegt wieder am Start: Die Verschiebung ist $\vec 0$.`
      : T`Kreisbahn um M mit Radius r, Maße in ${unitPlain}; blau der gelaufene Weg (Bogen), violett die Verschiebung $\vec s$ (Sehne vom Start zum Ende).`
    : `Kreisbahn um M mit Radius r, Maße in ${unitPlain}; blau der gelaufene Weg.`
  const extent: Vec[] = [at(0), at(90), at(180), at(270)]
  return { dim: 2, arrows, points, segments, polygons: [], caption, extent, scene: true }
}
