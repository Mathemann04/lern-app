import { ratToNumber } from '../rational.ts'
import type { Pt } from './planar.ts'
import { type Side, type Truss, type TrussLoad, type TrussSolution, type TrussUnit, forceTex, isZeroForce, reactionList, rodsAt, rodVector, signOf, slopeOf } from './truss.ts'
import { ROMAN } from './trussShapes.ts'

// Bilder der Fachwerke (M11 Schritt 5a) als reine Daten, gezeichnet von ui/draw/TrussFigure.tsx. Zwei Arten: das ganze Fachwerk
// (Knoten als Ringe mit römischen Zahlen, Stäbe mit arabischen Nummern, Lager, Lasten, Maßketten, nach der Rechnung Zug und
// Druck farbig) und ein freigeschnittener Knoten (alle Stabkräfte als Zug, vom Knoten weg).

export type RodState = 'zug' | 'druck' | 'null' | 'mark'

// Zeile der Stabkrafttabelle
export type RodRow = { readonly name: string; readonly tex: string; readonly kind: 'zug' | 'druck' | 'null' }

export type TrussFigure = {
  readonly kind: 'truss'
  readonly nodes: readonly { readonly at: Pt; readonly name: string }[]
  // name: Nummer des Stabs; state: Zug, Druck, Nullstab (gestrichelt) oder hervorgehoben (gesucht)
  readonly rods: readonly { readonly a: number; readonly b: number; readonly name: string; readonly state?: RodState }[]
  readonly supports: readonly { readonly kind: 'fest' | 'los'; readonly node: number; readonly out: Side; readonly name: string }[]
  // Richtung der Kraft (x nach rechts, y nach oben)
  readonly loads: readonly { readonly node: number; readonly x: number; readonly y: number; readonly label: string }[]
  // Last auf einem Stab zwischen seinen Knoten (Stufe 5: erst auf die Knoten aufteilen)
  readonly rodLoads?: readonly { readonly at: Pt; readonly x: number; readonly y: number; readonly label: string }[]
  // Lagerkräfte statt der Lager
  readonly reactions?: readonly { readonly node: number; readonly x: number; readonly y: number; readonly label: string }[]
  // Stellen der Maßketten in m (aufsteigend); leer: ohne
  readonly dimsX: readonly number[]
  readonly dimsY: readonly number[]
  // hervorgehobener Knoten
  readonly focus?: number
  // „So wackelt es“: Verschiebung je Knoten beim größten Ausschlag (m), dazu der Satz unter dem Bild
  readonly wobble?: { readonly moves: readonly Pt[]; readonly note: string }
  // „Knoten für Knoten“: Reihenfolge der Knoten mit den Stäben, die dort herauskommen
  readonly solve?: readonly { readonly node: number | null; readonly rods: readonly number[] }[]
  readonly table?: readonly RodRow[]
  // Bild als Antwort: ohne Maßketten, kleiner
  readonly compact?: boolean
  readonly title: string
}

export type JointArrow = {
  readonly label: string
  // Richtung der Kraft
  readonly x: number
  readonly y: number
  readonly kind: 'rod' | 'load' | 'reaction'
  // Steigungsdreieck an schrägen Stäben (ganzzahlig, ohne Vorzeichen)
  readonly slope?: { readonly h: number; readonly v: number }
  // Stabkraft, die auf den Knoten drückt (falsches Bild): Pfeil auf der Seite des Stabs, Spitze am Knoten
  readonly push?: boolean
}

// Freigeschnittener Knoten
export type JointFigure = {
  readonly kind: 'joint'
  readonly name: string
  readonly arrows: readonly JointArrow[]
  readonly compact?: boolean
  readonly title: string
}

const sorted = (vs: readonly number[]) => [...new Set(vs)].sort((a, b) => a - b)

export type FigureOptions = {
  readonly loadNames?: readonly string[]
  readonly state?: (rod: number) => RodState | undefined
  readonly focus?: number
  readonly compact?: boolean
  // Lager durch die Lagerkräfte ersetzen
  readonly reactions?: boolean
  readonly title?: string
}

export const loadName = (loads: readonly TrussLoad[], i: number) => (loads.length === 1 ? 'F' : `F_${i + 1}`)

export function trussFigure(t: Truss, loads: readonly TrussLoad[], opts: FigureOptions = {}): TrussFigure {
  return {
    kind: 'truss',
    nodes: t.nodes.map((at, i) => ({ at, name: ROMAN[i] })),
    rods: t.rods.map(([a, b], i) => {
      const state = opts.state?.(i)
      return { a, b, name: `${i + 1}`, ...(state ? { state } : {}) }
    }),
    supports: opts.reactions ? [] : t.supports,
    loads: loads.map((l, i) => ({ node: l.node, x: ratToNumber(l.fx), y: ratToNumber(l.fy), label: opts.loadNames?.[i] ?? loadName(loads, i) })),
    ...(opts.reactions ? { reactions: reactionList(t).map((r) => ({ node: r.node, x: r.axis === 'x' ? 1 : 0, y: r.axis === 'y' ? 1 : 0, label: r.name })) } : {}),
    dimsX: opts.compact ? [] : sorted(t.nodes.map((p) => p.x)),
    dimsY: opts.compact ? [] : sorted(t.nodes.map((p) => p.y)),
    ...(opts.focus !== undefined ? { focus: opts.focus } : {}),
    ...(opts.compact ? { compact: true } : {}),
    title: opts.title ?? 'Bild des Fachwerks',
  }
}

export const rodKind = (sol: TrussSolution, i: number): RodRow['kind'] => (isZeroForce(sol.rods[i]) ? 'null' : signOf(sol.rods[i]) > 0 ? 'zug' : 'druck')

export const rodTable = (sol: TrussSolution, unit: TrussUnit): RodRow[] => sol.rods.map((f, i) => ({ name: `S_{${i + 1}}`, tex: forceTex(f, unit), kind: rodKind(sol, i) }))

// Bild zum Ergebnis: Zug und Druck farbig, Nullstäbe gestrichelt, Stabkrafttabelle, „Knoten für Knoten“
export function solvedFigure(t: Truss, loads: readonly TrussLoad[], sol: TrussSolution, unit: TrussUnit, loadNames?: readonly string[], solve?: TrussFigure['solve']): TrussFigure {
  return {
    ...trussFigure(t, loads, { loadNames, state: (i) => rodKind(sol, i), title: 'Fachwerk mit Stabkräften' }),
    table: rodTable(sol, unit),
    ...(solve ? { solve } : {}),
  }
}

// Knoten freigeschnitten: Stabkräfte als Zug, Lagerkräfte in positiver Achsrichtung, Lasten
export function jointFigure(t: Truss, loads: readonly TrussLoad[], node: number, loadNames?: readonly string[], skip: ReadonlySet<number> = new Set()): JointFigure {
  const arrows: JointArrow[] = []
  for (const rod of rodsAt(t, node)) {
    if (skip.has(rod)) continue
    const v = rodVector(t, rod, node)
    const s = slopeOf(t, rod, node)
    arrows.push({ label: `S_{${rod + 1}}`, x: ratToNumber(v.dx), y: ratToNumber(v.dy), kind: 'rod', ...(s.h !== 0 && s.v !== 0 ? { slope: { h: Math.abs(s.h), v: Math.abs(s.v) } } : {}) })
  }
  for (const r of reactionList(t)) if (r.node === node) arrows.push({ label: r.name, x: r.axis === 'x' ? 1 : 0, y: r.axis === 'y' ? 1 : 0, kind: 'reaction' })
  loads.forEach((l, i) => {
    if (l.node === node) arrows.push({ label: loadNames?.[i] ?? loadName(loads, i), x: ratToNumber(l.fx), y: ratToNumber(l.fy), kind: 'load' })
  })
  return { kind: 'joint', name: ROMAN[node], arrows, title: `Knoten ${ROMAN[node]} freigeschnitten` }
}

// größter Ausschlag beim Wackeln: ein Achtel der größten Ausdehnung
export function wobbleMoves(t: Truss, mode: readonly Pt[]): Pt[] {
  const size = Math.max(...t.nodes.map((p) => p.x)) - Math.min(...t.nodes.map((p) => p.x))
  const tall = Math.max(...t.nodes.map((p) => p.y)) - Math.min(...t.nodes.map((p) => p.y))
  const max = Math.max(...mode.map((m) => Math.hypot(m.x, m.y)))
  const k = Math.max(size, tall) / 9 / max
  return mode.map((m) => ({ x: m.x * k, y: m.y * k }))
}
