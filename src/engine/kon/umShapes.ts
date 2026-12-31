import { createRng } from '../random/rng.ts'
import type { StructId } from './texture.ts'

// Formen für die Bilder zum Umformen (M15 Schritt 8), schematisch gerechnet: Körner als Voronoi-Flächen in einem Rechteck, Striche für die Lage
// des Kristallgitters, gestauchter Zylinder mit und ohne Reibung (gleiches Volumen), Kristallgitter mit Versetzungen.

export type P2 = { readonly x: number; readonly y: number }
// angle: Lage des Gitters in Grad, −90 bis 90; 0 = in Walzrichtung (waagerecht)
export type Cell = { readonly poly: readonly P2[]; readonly angle: number }

export const polyArea = (poly: readonly P2[]) => Math.abs(poly.reduce((sum, p, i) => sum + p.x * poly[(i + 1) % poly.length].y - poly[(i + 1) % poly.length].x * p.y, 0)) / 2

// Teil des konvexen Vielecks mit side ≤ 0
function clip(poly: readonly P2[], side: (p: P2) => number): P2[] {
  const out: P2[] = []
  for (let i = 0; i < poly.length; i++) {
    const [p, q] = [poly[i], poly[(i + 1) % poly.length]]
    const [sp, sq] = [side(p), side(q)]
    if (sp <= 0) out.push(p)
    if ((sp < 0 && sq > 0) || (sp > 0 && sq < 0)) {
      const k = sp / (sp - sq)
      out.push({ x: p.x + k * (q.x - p.x), y: p.y + k * (q.y - p.y) })
    }
  }
  return out
}
const box = (w: number, h: number): P2[] => [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }]

// Körner im Rechteck w × h: Keime auf einem Raster mit Versatz und Zufall, jedes Korn ist die Fläche, die seinem Keim am nächsten liegt
function voronoi(w: number, h: number, cols: number, rows: number, key: string): P2[][] {
  const rng = createRng(`kon-korn:${key}`)
  const seeds: P2[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shift = r % 2 === 0 ? 0.25 : 0.75
      seeds.push({ x: ((c + shift + 0.55 * (rng.next() - 0.5)) * w) / cols, y: ((r + 0.5 + 0.5 * (rng.next() - 0.5)) * h) / rows })
    }
  }
  return seeds.map((a) => {
    let poly = box(w, h)
    for (const b of seeds) if (b !== a) poly = clip(poly, (p) => (b.x - a.x) * p.x + (b.y - a.y) * p.y - (b.x ** 2 + b.y ** 2 - a.x ** 2 - a.y ** 2) / 2)
    return poly
  })
}
// Richtungen gleichmäßig über den Halbkreis verteilt, in zufälliger Reihenfolge
function scattered(count: number, key: string): number[] {
  const rng = createRng(`kon-lage:${key}`)
  return rng.shuffle(Array.from({ length: count }, (_, i) => -90 + (180 * (i + rng.next())) / count))
}

const STRETCH = 4.6
const LEAN = [24, -31, 38] as const
export function structCells(id: StructId, variant: number, w: number, h: number): Cell[] {
  const key = `${id}:${variant}`
  const lean = LEAN[variant % LEAN.length]
  if (id === 'einkristall') return [{ poly: box(w, h), angle: lean }]
  if (id === 'gestreckt') {
    // im gestauchten Rechteck runde Körner, danach in Walzrichtung gestreckt
    const cells = voronoi(w / STRETCH, h, Math.round(w / STRETCH / 17), Math.round(h / 17), key)
    const angles = scattered(cells.length, key)
    return cells.map((poly, i) => ({ poly: poly.map((p) => ({ x: p.x * STRETCH, y: p.y })), angle: angles[i] }))
  }
  const cells = voronoi(w, h, Math.round(w / 32), Math.round(h / 32), key)
  const angles = scattered(cells.length, key)
  return cells.map((poly, i) => ({ poly, angle: id === 'regellos' ? angles[i] : lean + angles[i] / 15 }))
}

// Striche im Korn: parallele Linien im Abstand gap in Richtung angle, am Rand abgeschnitten
export function hatch({ poly, angle }: Cell, gap: number): (readonly [P2, P2])[] {
  const a = (angle * Math.PI) / 180
  const [dir, normal] = [{ x: Math.cos(a), y: Math.sin(a) }, { x: -Math.sin(a), y: Math.cos(a) }]
  const along = (p: P2) => p.x * dir.x + p.y * dir.y
  const across = (p: P2) => p.x * normal.x + p.y * normal.y
  const list = poly.map(across)
  const out: (readonly [P2, P2])[] = []
  for (let k = Math.ceil(Math.min(...list) / gap + 0.2); k * gap < Math.max(...list) - 0.2 * gap; k++) {
    const hits: number[] = []
    for (let i = 0; i < poly.length; i++) {
      const [p, q] = [poly[i], poly[(i + 1) % poly.length]]
      const [sp, sq] = [across(p) - k * gap, across(q) - k * gap]
      if (sp < 0 !== sq < 0) hits.push(along(p) + (sp / (sp - sq)) * (along(q) - along(p)))
    }
    if (hits.length < 2) continue
    const [from, to] = [Math.min(...hits), Math.max(...hits)]
    if (to - from > 3) out.push([from + 1, to - 1].map((t) => ({ x: t * dir.x + k * gap * normal.x, y: t * dir.y + k * gap * normal.y })) as unknown as readonly [P2, P2])
  }
  return out
}

// ---------------------------------------------------------------- Blech walzen zum Anfassen

export const SHEET = { w: 100, h: 96, thinnest: 0.34 } as const
// t: 0 = gegossen, 1 = fertig gewalzt. Fläche des Schnitts bleibt (Volumen bei gleicher Breite).
export const sheetSize = (t: number) => {
  const thick = SHEET.thinnest ** t
  return { w: SHEET.w / thick, h: SHEET.h * thick }
}
const START = voronoi(SHEET.w, SHEET.h, 5, 5, 'spiel')
const START_ANGLES = scattered(START.length, 'spiel')
// Körner strecken sich mit dem Blech, ihre Gitter drehen sich nach und nach in Walzrichtung (vereinfacht)
export function rolledCells(t: number): Cell[] {
  const thick = SHEET.thinnest ** t
  return START.map((poly, i) => ({ poly: poly.map((p) => ({ x: p.x / thick, y: p.y * thick })), angle: START_ANGLES[i] * (1 - 0.88 * t) }))
}
// nach dem Glühen: neue rundliche Körner, ihre Gitter liegen noch ähnlich
export function annealedCells(t: number): Cell[] {
  const { w, h } = sheetSize(t)
  const cells = voronoi(w, h, Math.max(5, Math.round(w / 20)), Math.max(2, Math.round(h / 19)), 'geglueht')
  const angles = scattered(cells.length, 'geglueht')
  return cells.map((poly, i) => ({ poly, angle: angles[i] * (1 - 0.72 * t) }))
}
// mittlere Abweichung von der Walzrichtung in Grad: regellos 45, völlig ausgerichtet 0
export const misalignment = (cells: readonly Cell[]) => cells.reduce((sum, c) => sum + Math.abs(c.angle), 0) / cells.length

// ---------------------------------------------------------------- Stauchen zum Anfassen

export const UPSET_PLAY = { d: 40, h: 60, min: 20 } as const
export const idealRadius = (h: number) => (UPSET_PLAY.d / 2) * Math.sqrt(UPSET_PLAY.h / h)
// Halbmesser an der Platte (end) und in der Mitte (middle); mit Reibung bleibt die Stirnfläche zurück, und die Mitte wölbt sich vor, so dass das
// Volumen gleich bleibt. Umriss r(u) = end + bulge · (1 − u²) mit u von −1 (unten) bis 1 (oben).
export function barrel(h: number, friction: boolean): { readonly end: number; readonly middle: number } {
  const ideal = idealRadius(h)
  if (!friction) return { end: ideal, middle: ideal }
  const end = UPSET_PLAY.d / 2 + 0.7 * (ideal - UPSET_PLAY.d / 2)
  // Mittelwert von r² über die Höhe: end² + 4/3 · end · bulge + 8/15 · bulge²
  const [a, b, c] = [8 / 15, (4 / 3) * end, end ** 2 - ideal ** 2]
  return { end, middle: end + (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a) }
}

// ---------------------------------------------------------------- Kristallgitter mit Versetzungen

export const LATTICE = { cols: 19, rows: 9 } as const
export type Fault = { readonly x: number; readonly y: number; readonly up: boolean }
const FAULTS: Readonly<Record<'wenig' | 'viel', readonly Fault[]>> = {
  wenig: [{ x: 5.5, y: 3.5, up: true }, { x: 13.5, y: 5.5, up: false }],
  viel: [
    { x: 2.5, y: 2.5, up: true }, { x: 4.5, y: 6.5, up: false }, { x: 6.5, y: 4.5, up: true }, { x: 8.5, y: 1.5, up: false }, { x: 9.5, y: 6.5, up: true },
    { x: 11.5, y: 3.5, up: false }, { x: 13.5, y: 5.5, up: true }, { x: 15.5, y: 2.5, up: true }, { x: 16.5, y: 6.5, up: false },
  ],
}
// Atome mit Verschiebung waagerecht: Rund um jede Versetzung fehlt oder steckt eine halbe Atomreihe (Stufenversetzung)
export function lattice(density: 'wenig' | 'viel'): { readonly atoms: readonly P2[]; readonly faults: readonly Fault[] } {
  const faults = FAULTS[density]
  const atoms: P2[] = []
  for (let row = 0; row < LATTICE.rows; row++) {
    // eine Spalte mehr auf jeder Seite, damit der Rand gefüllt ist
    for (let col = -1; col <= LATTICE.cols; col++) {
      const shift = faults.reduce((sum, f) => sum + ((f.up ? 1 : -1) * Math.atan2(f.y - row, col - f.x)) / (2 * Math.PI), 0)
      atoms.push({ x: col + shift, y: row })
    }
  }
  return { atoms, faults }
}
