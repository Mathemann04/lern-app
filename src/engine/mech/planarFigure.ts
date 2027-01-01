import type { StaticsMistake } from './mistake.ts'
import { type Frame, type FrameSolution, type PSupport, type Pt } from './planar.ts'

// Bild eines ebenen Tragwerks (M11 Schritt 1b-1): reine Daten, aus denen ui/draw/PlanarFigure.tsx zeichnet. Längen in m
// wie in der Aufgabe, Winkel in Grad gegen den Uhrzeigersinn ab der x-Achse. Im Freikörperbild (reactions) sind die Lager
// entfernt und durch die Lagerkräfte ersetzt (Festlager und Einspannung in positiver Achsrichtung, Loslager drückend,
// Pendelstütze und Seil ziehend); ein Seil über eine Rolle ist dort durchgeschnitten und zieht mit G in Seilrichtung.

// slope: statt eines Winkels ein Steigungsdreieck mit den Seiten h (waagrecht) und v (senkrecht), Stufe 5 (Schritt 1b-2c)
// name: Formelzeichen statt der Gradzahl (Ausnahmewinkel, Schritt 3c-3: \varphi)
export type FigAngle = { readonly ref: 'h' | 'v'; readonly deg: number; readonly slope?: { readonly h: number; readonly v: number }; readonly name?: string }

export type PlanarSupport =
  // toward (Schritt 2d-1): Richtung von der Befestigung zum Bolzen, ohne Angabe 90 (Boden darunter); 0 bzw. 180: an einer Wand
  // links bzw. rechts (Scharnier, Bolzen an der Wand)
  | { readonly kind: 'fest'; readonly at: Pt; readonly toward?: number }
  // normal: Richtung der Lagerkraft senkrecht zur Gleitfläche (90: waagrechter Boden); slope: Steigungsdreieck der
  // Gleitfläche (Stufe 5); angleName: Formelzeichen am Winkel der Gleitfläche statt der Gradzahl (Schritt 3c-3)
  | { readonly kind: 'los'; readonly at: Pt; readonly normal: number; readonly slope?: { readonly h: number; readonly v: number }; readonly angleName?: string }
  | { readonly kind: 'einspannung'; readonly at: Pt; readonly wall: 'left' | 'right' | 'down' }
  // anchor: Gelenk am Boden bzw. Aufhängung des Seils; angle: Winkel im Bild (null: senkrecht)
  | { readonly kind: 'pendel' | 'seil'; readonly at: Pt; readonly anchor: Pt; readonly angle: FigAngle | null }
  // Feder (Schritt 2a) vom Tragwerk zum anderen Ende am Boden oder an der Decke
  | { readonly kind: 'feder'; readonly at: Pt; readonly anchor: Pt; readonly angle: FigAngle | null }
  // glatte Berührung (Schritt 2a): normal = Richtung der Kraft auf das Tragwerk, senkrecht zur Fläche; tilt: Neigung der
  // Fläche gegen die Waagrechte (Winkel im Bild); corner: Kante eines Klotzes, auf der das Tragwerk liegt (dann steht die
  // Kraft senkrecht zum Tragwerk, normal sagt die Richtung); face (Schritt 2c-2b, Walzen): die ganze feste Fläche als Strecke
  // (Boden, Wand, schräge Fläche bis zum Boden) statt des kurzen Stücks am Punkt, der Winkel einer schrägen Fläche am Boden
  | { readonly kind: 'kontakt'; readonly at: Pt; readonly normal: number; readonly tilt?: FigAngle; readonly corner?: boolean; readonly face?: { readonly a: Pt; readonly b: Pt } }

export type PlanarLoad =
  | { readonly kind: 'force'; readonly at: Pt; readonly theta: number; readonly label: string; readonly angle: FigAngle | null }
  | { readonly kind: 'moment'; readonly at: Pt; readonly ccw: boolean; readonly label: string }
  | { readonly kind: 'line'; readonly x1: number; readonly x2: number; readonly y: number; readonly q1: number; readonly q2: number; readonly label: string }
  // Seil vom Tragwerk über eine feste Rolle, daran das Gewicht
  | { readonly kind: 'rope'; readonly at: Pt; readonly pulley: Pt; readonly theta: number; readonly label: string; readonly angle: FigAngle | null }

// Lagerkraft im Freikörperbild: x, y (positive Achsrichtung), m (gegen den Uhrzeigersinn), push (zeigt auf den Punkt zu,
// Loslager), pull (zeigt vom Punkt weg, Pendelstütze und Seil); theta: Richtung der Kraft; cw: Moment im Uhrzeigersinn
// (selbst gesetzte Pfeile, Schritt 2b-2); beside: Name neben der Mitte des Pfeils statt hinter seinem freien Ende (Gelenkkräfte
// zwischen getrennten Teilen, Schritt 2c-1: Dort stehen zwei waagrechte Pfeile in der Lücke zwischen den Teilen)
export type PlanarReaction = {
  readonly at: Pt
  readonly kind: 'x' | 'y' | 'm' | 'push' | 'pull'
  readonly theta: number
  readonly label: string
  readonly angle: FigAngle | null
  readonly cw?: boolean
  readonly beside?: boolean
}

export type PlanarFigure = {
  readonly kind: 'planar'
  readonly members: readonly { readonly a: Pt; readonly b: Pt }[]
  readonly supports: readonly PlanarSupport[]
  readonly loads: readonly PlanarLoad[]
  readonly points: readonly { readonly at: Pt; readonly name: string }[]
  // Stellen der waagrechten und der senkrechten Maßkette (aufsteigend); senkrecht nur, wenn das Tragwerk Höhe hat
  readonly dimsX: readonly number[]
  readonly dimsY: readonly number[]
  // Beschriftung der Abschnitte der Maßketten mit Buchstaben (Stufe 5: a, 2a, l/4); ohne Angabe in m
  readonly dimLabelsX?: readonly string[]
  readonly dimLabelsY?: readonly string[]
  readonly reactions?: readonly PlanarReaction[]
  // nur im Freikörperbild: typischer Fehler zum Einblenden (Schritt 1b-2b, mistake.ts)
  readonly mistake?: StaticsMistake
  // nur im Freikörperbild (Schritt 2a): die Lager, die „Lager lösen“ verschwinden lässt, während an ihrer Stelle die
  // Lagerkräfte wachsen
  readonly release?: readonly PlanarSupport[]
  // Bild als Antwort (Schritt 2a): ohne Maßketten und Achsenkreuz, Namen kleiner
  readonly compact?: boolean
  // Pfeile setzen (Schritt 2b-2): Lager und Seile über eine Rolle, an denen schon ein Pfeil steht, nur noch blass (das Teil
  // ist dort freigeschnitten, die Lage der Fläche bleibt zu sehen); reserve: alle Pfeile, die man setzen kann, nicht
  // gezeichnet, aber im Ausschnitt und bei den Namen der Punkte mitgezählt, damit das Bild beim Antippen nicht springt
  readonly ghosts?: readonly PlanarSupport[]
  readonly ghostLoads?: readonly PlanarLoad[]
  readonly reserve?: readonly PlanarReaction[]
  // Gelenke zwischen zwei Teilen (Schritt 2c-1): kleiner Kreis über den Stäben, wie der Bolzen eines Festlagers
  readonly hinges?: readonly Pt[]
  // Bild als Antwort, das größer sein darf als andere (Schritt 2c-1: Tragwerke aus zwei Teilen, auch getrennt nebeneinander);
  // sonst wären die Namen an den kleinen Teilen zu gedrängt
  readonly large?: boolean
  // Breite für den Maßstab in Bildpunkten statt 250 (Schritt 2c-2a: Drei getrennte Teile mit zwei Lücken behalten den Maßstab
  // des Tragwerks allein, das Bild wird breiter)
  readonly width?: number
  // Walzen (Schritt 2c-2b): Kreise mit Mittelpunkt und Radius in m, Teile wie die Stäbe (zählen für den Maßstab)
  readonly discs?: readonly { readonly c: Pt; readonly r: number }[]
  // Seile zwischen zwei Teilen (Schritt 2c-2b, Stehleiter): dünne Linie von a nach b, solange nicht geschnitten ist
  readonly ties?: readonly { readonly a: Pt; readonly b: Pt }[]
  // „So wackelt es“ (Schritt 3a, statische Bestimmtheit): wie sich ein bewegliches Tragwerk bewegen kann, zum Abspielen
  readonly wobble?: Wobble
  // Hilfslinien (Schritt 3a): gestrichelt und grau, z. B. die Wirkungslinien durch ihren gemeinsamen Punkt
  readonly guides?: readonly { readonly a: Pt; readonly b: Pt }[]
  // Stütze drehen (Schritt 3c-3): Lager in anderen Stellungen, nicht gezeichnet, aber im Maßstab, im Ausschnitt und bei den Namen
  // der Punkte mitgezählt, damit das Bild beim Drehen nicht springt
  readonly room?: readonly PlanarSupport[]
  // Name des Bilds für Vorlesehilfen, wenn es kein Freikörperbild ist (Schritt 3a)
  readonly title?: string
}

// Bewegung je Teil beim größten Ausschlag (Schritt 3a): Stäbe (Nummern in members) und Gelenke (Nummern in hinges) des Teils,
// Drehung um pole um turn (Bogenmaß, gegen den Uhrzeigersinn) oder, ohne Drehpunkt, Verschiebung um shift (in m)
export type WobblePart = {
  readonly members: readonly number[]
  readonly hinges: readonly number[]
  readonly pole: Pt | null
  readonly turn: number
  readonly shift: Pt
}
// Stäbe, deren Enden mit verschiedenen Teilen gehen (Pendelstütze, Seil, Pendelstab zwischen zwei Teilen): pa, pb Nummer des
// Teils in parts, null fest am Boden; rope: dünn wie ein Seil
export type WobbleBar = { readonly a: Pt; readonly pa: number | null; readonly b: Pt; readonly pb: number | null; readonly rope?: boolean }
export type Wobble = { readonly parts: readonly WobblePart[]; readonly bars: readonly WobbleBar[] }

// Lage des Punkts p eines Teils beim Ausschlag s (−1 bis 1): genau gedreht bzw. verschoben, damit die Teile starr bleiben
export function wobbleAt(part: WobblePart | null, p: Pt, s: number): Pt {
  if (!part) return p
  if (!part.pole) return { x: p.x + s * part.shift.x, y: p.y + s * part.shift.y }
  const t = s * part.turn
  const dx = p.x - part.pole.x
  const dy = p.y - part.pole.y
  return { x: part.pole.x + dx * Math.cos(t) - dy * Math.sin(t), y: part.pole.y + dx * Math.sin(t) + dy * Math.cos(t) }
}

// Punkte, nach denen sich der Maßstab richtet: Enden der Stäbe, Ränder der Walzen, andere Enden von Stützen, Seilen und Federn,
// Rollen (gleich in der Engine und in ui/draw/PlanarFigure.tsx)
export function scalePoints(fig: PlanarFigure): Pt[] {
  const pts: Pt[] = [...fig.members.flatMap((m) => [m.a, m.b])]
  for (const d of fig.discs ?? []) pts.push({ x: d.c.x - d.r, y: d.c.y - d.r }, { x: d.c.x + d.r, y: d.c.y + d.r })
  for (const s of [...fig.supports, ...(fig.release ?? []), ...(fig.ghosts ?? []), ...(fig.room ?? [])]) if (s.kind === 'pendel' || s.kind === 'seil' || s.kind === 'feder') pts.push(s.anchor)
  for (const l of [...fig.loads, ...(fig.ghostLoads ?? [])]) if (l.kind === 'rope') pts.push(l.pulley)
  return pts
}

// Maßstab des Bilds in Pixeln je Meter (ui/draw/PlanarFigure.tsx): höchstens 250 px breit (width, in Stufe 5 des
// Freischneidens breiter) und 150 px hoch, je Meter höchstens 70 px. Hier, damit die Engine die Lücke zwischen getrennten
// Teilen in Metern so wählen kann, dass sie im Bild breit genug ist
export const FIGURE_WIDTH = 250
export const figureScale = (spanX: number, spanY: number, width: number = FIGURE_WIDTH) => Math.min(width / Math.max(1, spanX), spanY > 0.01 ? 150 / spanY : Infinity, 70)

const sorted = (xs: Iterable<number>) => [...new Set([...xs].map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b)

function figSupport(s: PSupport): PlanarSupport {
  if (s.kind === 'fest') return { kind: 'fest', at: s.at }
  if (s.kind === 'einspannung') return { kind: 'einspannung', at: s.at, wall: s.wall }
  if (s.kind === 'los') return { kind: 'los', at: s.at, normal: s.dir.theta }
  return { kind: s.kind, at: s.at, anchor: s.anchor, angle: s.dir.given }
}

export function frameFigure(f: Frame, names: readonly { readonly name: string; readonly at: Pt }[], solution?: FrameSolution): PlanarFigure {
  const loads: PlanarLoad[] = f.loads.map((l) => {
    if (l.kind === 'force') return { kind: 'force', at: l.at, theta: l.dir.theta, label: l.name, angle: l.dir.given }
    if (l.kind === 'moment') return { kind: 'moment', at: l.at, ccw: l.m > 0, label: l.name }
    if (l.kind === 'line') return { kind: 'line', x1: l.x1, x2: l.x2, y: l.y, q1: l.shape === 'rise' ? 0 : l.q0, q2: l.shape === 'fall' ? 0 : l.q0, label: l.name }
    // im Freikörperbild ist das Seil durchgeschnitten: G zieht in Seilrichtung
    return solution
      ? { kind: 'force', at: l.at, theta: l.dir.theta, label: l.name, angle: l.dir.given }
      : { kind: 'rope', at: l.at, pulley: l.pulley, theta: l.dir.theta, label: l.name, angle: l.dir.given }
  })
  const xs: number[] = []
  const ys: number[] = []
  const add = (p: Pt) => {
    xs.push(p.x)
    ys.push(p.y)
  }
  for (const [a, b] of f.members) {
    add(a)
    add(b)
  }
  for (const s of f.supports) add(s.at)
  for (const n of names) add(n.at)
  for (const l of f.loads) {
    if (l.kind === 'line') {
      xs.push(l.x1, l.x2)
      ys.push(l.y)
    } else add(l.at)
  }
  const tall = f.members.some(([a, b]) => a.y !== 0 || b.y !== 0)
  const fig: PlanarFigure = {
    kind: 'planar',
    members: f.members.map(([a, b]) => ({ a, b })),
    supports: solution ? [] : f.supports.map(figSupport),
    loads,
    points: names.map((n) => ({ at: n.at, name: n.name })),
    dimsX: sorted(xs),
    dimsY: tall ? sorted(ys) : [],
  }
  if (!solution) return fig
  const reactions: PlanarReaction[] = solution.unknowns.map((u) => {
    if (u.kind === 'fx') return { at: u.at, kind: 'x', theta: 0, label: u.name, angle: null }
    if (u.kind === 'fy') return { at: u.at, kind: 'y', theta: 90, label: u.name, angle: null }
    if (u.kind === 'm') return { at: u.at, kind: 'm', theta: 0, label: u.name, angle: null }
    return { at: u.at, kind: u.support.kind === 'los' ? 'push' : 'pull', theta: u.dir.theta, label: u.name, angle: u.dir.given }
  })
  return { ...fig, reactions }
}
