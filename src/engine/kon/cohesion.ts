import type { MainId } from './din8580.ts'

// „Zusammenhalt“ als Bild (M15 Schritt 7): Teilchen vor und nach dem Verfahren, für jede Hauptgruppe. Ein Teilchen verschwindet nie; gezählt
// wird, wie viele im Werkstück zusammenhängen. Koordinaten in Rasterfeldern, gezeichnet in ui/kon/CohesionView.tsx.

// look: Farbe des Teilchens (a Werkstück, b zweites Teil, c Schicht, hart = Werkstoff verändert)
export type Look = 'a' | 'b' | 'c' | 'hart'
export type Grain = { readonly x: number; readonly y: number; readonly bound: boolean; readonly look: Look }
export type Scene = { readonly before: readonly Grain[]; readonly after: readonly Grain[] }

// Zeichenfläche in Feldern
export const COHESION_VIEW = { cols: 13, rows: 8 } as const

const grid = (x0: number, y0: number, cols: number, rows: number, look: Look = 'a'): Grain[] => Array.from({ length: cols * rows }, (_, i) => ({ x: x0 + (i % cols), y: y0 + Math.floor(i / cols), bound: true, look }))
const loose = (points: readonly (readonly [number, number])[], look: Look): Grain[] => points.map(([x, y]) => ({ x, y, bound: false, look }))

// 24 lose Teilchen, unregelmäßig verteilt (nie näher als ein Feld beieinander)
const CLOUD: readonly (readonly [number, number])[] = [
  [0.4, 0.5], [2.7, 0.2], [5.1, 0.8], [7.4, 0.3], [9.6, 0.7], [11.7, 0.2],
  [1.5, 2.1], [3.9, 1.9], [6.3, 2.3], [8.5, 2.0], [10.8, 2.2], [12.1, 1.7],
  [0.3, 3.8], [2.8, 3.7], [5.1, 4.0], [7.3, 3.8], [9.6, 4.1], [11.9, 3.9],
  [1.4, 5.7], [3.9, 5.6], [6.2, 5.8], [8.6, 5.6], [10.8, 5.9], [12.2, 6.8],
]

// vier Fassungen je Hauptgruppe (Spalten, Zeilen), damit nicht immer dasselbe Bild kommt
export const COHESION_SHAPES: readonly (readonly [cols: number, rows: number])[] = [[6, 4], [5, 4], [8, 3], [4, 5]]
const VIEW_X = (COHESION_VIEW.cols - 1) / 2
const VIEW_Y = (COHESION_VIEW.rows - 1) / 2
const centred = (cols: number, rows: number, look: Look = 'a') => grid(VIEW_X - (cols - 1) / 2, VIEW_Y - (rows - 1) / 2, cols, rows, look)

export function cohesionScene(id: MainId, shape = 0): Scene {
  const [cols, rows] = COHESION_SHAPES[shape]
  const block = centred(cols, rows)
  switch (id) {
    case 'urformen':
      return { before: loose(CLOUD.slice(0, cols * rows), 'a'), after: block }
    // flacher und länger, gleich viele Teilchen
    case 'umformen':
      return { before: block, after: centred((cols * rows) / 2, 2) }
    // eine Spalte am Rand geht als Späne ab, bei jeder zweiten Fassung links
    case 'trennen': {
      const left = shape % 2 === 1
      const edge = left ? block[0].x : block[cols - 1].x
      const out = left ? -1 : 1
      return { before: block, after: block.map((g) => (g.x === edge ? { x: edge + out * [1.6, 2.4, 1.5, 2.5, 1.8][g.y - block[0].y], y: VIEW_Y + (g.y - VIEW_Y) * 1.6, bound: false, look: 'a' } : g)) }
    }
    case 'fuegen': {
      const [a, b] = [Math.ceil(cols / 2), Math.floor(cols / 2)]
      const y = VIEW_Y - (rows - 1) / 2
      const x = VIEW_X - (cols - 1) / 2
      return { before: [...grid(x - 1.5, y, a, rows), ...grid(x + a + 1.5, y, b, rows, 'b')], after: [...grid(x, y, a, rows), ...grid(x + a, y, b, rows, 'b')] }
    }
    // eine Lage aus losen Teilchen setzt sich oben ab
    case 'beschichten': {
      const [x, y] = [VIEW_X - (cols - 1) / 2, VIEW_Y - (rows - 1) / 2 + 1]
      const body = grid(x, y, cols, rows - 1)
      const spread = 11.6 / cols
      return { before: [...body, ...loose(Array.from({ length: cols }, (_, i) => [0.6 + spread * i + (i % 2) * 0.4, i % 2 === 0 ? 0.2 : 1.1] as const), 'c')], after: [...body, ...grid(x, y - 1, cols, 1, 'c')] }
    }
    case 'stoff':
      return { before: block, after: block.map((g) => ({ ...g, look: 'hart' as const })) }
  }
}

// Wie viele Teilchen hängen im größten Stück zusammen? (Nachbarn im Abstand 1)
export function largestBody(grains: readonly Grain[]): number {
  const left = new Set(grains.filter((g) => g.bound))
  let best = 0
  for (const start of left) {
    left.delete(start)
    const body = [start]
    for (const g of body) {
      for (const other of left) {
        if (Math.abs(g.x - other.x) + Math.abs(g.y - other.y) < 1.01) {
          left.delete(other)
          body.push(other)
        }
      }
    }
    best = Math.max(best, body.length)
  }
  return best
}

// Teilchen zur Zeit t (0 = vorher, 1 = nachher)
export function sceneAt({ before, after }: Scene, t: number): Grain[] {
  return before.map((g, i) => {
    const to = after[i]
    return { x: g.x + (to.x - g.x) * t, y: g.y + (to.y - g.y) * t, bound: t < 0.5 ? g.bound : to.bound, look: t < 0.5 ? g.look : to.look }
  })
}
