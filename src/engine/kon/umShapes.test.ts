import { describe, expect, it } from 'vitest'
import { STRUCTS } from './texture.ts'
import { VARIANTS } from './umFigures.ts'
import { type Cell, LATTICE, SHEET, UPSET_PLAY, annealedCells, barrel, hatch, idealRadius, lattice, misalignment, polyArea, rolledCells, sheetSize, structCells } from './umShapes.ts'

// Formen der Bilder zum Umformen (M15 Schritt 8): Körner füllen die Fläche, das Bild zeigt den Zustand, den es zeigen soll, und beim Stauchen und
// Walzen bleibt der Werkstoff gleich viel.

const [W, H] = [300, 120]
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0)
const span = (cell: Cell, axis: 'x' | 'y') => Math.max(...cell.poly.map((p) => p[axis])) - Math.min(...cell.poly.map((p) => p[axis]))
const mean = (list: readonly number[]) => sum(list) / list.length

describe('Körner', () => {
  it('füllen das Rechteck ohne Lücke, mit Strichen im Korn', () => {
    for (const s of STRUCTS) {
      for (let v = 0; v < VARIANTS; v++) {
        const cells = structCells(s.id, v, W, H)
        expect(sum(cells.map((c) => polyArea(c.poly))), s.id).toBeCloseTo(W * H, 3)
        for (const c of cells) for (const [a, b] of hatch(c, 7)) for (const p of [a, b]) expect(p.x > -1e-6 && p.x < W + 1e-6 && p.y > -1e-6 && p.y < H + 1e-6, s.id).toBe(true)
        expect(cells.filter((c) => hatch(c, 7).length === 0).length, s.id).toBeLessThan(cells.length / 10 + 1)
      }
    }
  })

  it('zeigen Einkristall, regellose, gleich liegende und gestreckte Körner', () => {
    for (let v = 0; v < VARIANTS; v++) {
      expect(structCells('einkristall', v, W, H)).toHaveLength(1)
      const spreadOf = (id: 'regellos' | 'gitter' | 'gestreckt') => {
        const angles = structCells(id, v, W, H).map((c) => c.angle)
        return Math.max(...angles) - Math.min(...angles)
      }
      expect(spreadOf('regellos')).toBeGreaterThan(150)
      expect(spreadOf('gestreckt')).toBeGreaterThan(150)
      expect(spreadOf('gitter')).toBeLessThan(15)
      const shape = (id: 'regellos' | 'gitter' | 'gestreckt') => mean(structCells(id, v, W, H).map((c) => span(c, 'x') / span(c, 'y')))
      expect(shape('regellos')).toBeLessThan(1.4)
      expect(shape('gitter')).toBeLessThan(1.4)
      expect(shape('gestreckt')).toBeGreaterThan(3)
    }
  })

  it('beim Walzen bleibt die Fläche, Körner strecken und richten sich aus; Glühen macht sie rund, aber nicht regellos', () => {
    for (const t of [0, 0.3, 0.7, 1]) {
      const { w, h } = sheetSize(t)
      expect(w * h).toBeCloseTo(SHEET.w * SHEET.h, 6)
      for (const cells of [rolledCells(t), annealedCells(t)]) expect(sum(cells.map((c) => polyArea(c.poly)))).toBeCloseTo(w * h, 4)
    }
    expect(misalignment(rolledCells(0))).toBeGreaterThan(40)
    expect(misalignment(rolledCells(1))).toBeLessThan(8)
    const annealed = annealedCells(1)
    expect(misalignment(annealed)).toBeGreaterThan(misalignment(rolledCells(1)))
    expect(misalignment(annealed)).toBeLessThan(20)
    expect(mean(annealed.map((c) => span(c, 'x') / span(c, 'y')))).toBeLessThan(1.6)
  })
})

describe('Stauchen und Gitter', () => {
  it('das Volumen bleibt, mit Reibung wird die Mitte dicker als die Enden', () => {
    const start = (UPSET_PLAY.d / 2) ** 2 * UPSET_PLAY.h
    for (let h = UPSET_PLAY.min; h < UPSET_PLAY.h; h += 5) {
      expect(idealRadius(h) ** 2 * h).toBeCloseTo(start, 6)
      const { end, middle } = barrel(h, true)
      expect(end).toBeLessThan(idealRadius(h))
      expect(middle).toBeGreaterThan(idealRadius(h))
      // Volumen in dünnen Scheiben nachgerechnet
      const slices = Array.from({ length: 2000 }, (_, i) => (end + (middle - end) * (1 - (-1 + (i + 0.5) / 1000) ** 2)) ** 2)
      expect(mean(slices) * h).toBeCloseTo(start, 0)
    }
    expect(barrel(UPSET_PLAY.h, true).middle).toBeCloseTo(UPSET_PLAY.d / 2, 6)
  })

  it('jede Versetzung liegt im Gitter, die Atome behalten Abstand', () => {
    for (const density of ['wenig', 'viel'] as const) {
      const { atoms, faults } = lattice(density)
      expect(atoms).toHaveLength((LATTICE.cols + 2) * LATTICE.rows)
      for (const f of faults) expect(f.x > 0 && f.x < LATTICE.cols - 1 && f.y > 0 && f.y < LATTICE.rows - 1).toBe(true)
      for (let row = 0; row < LATTICE.rows; row++) {
        const xs = atoms.filter((a) => a.y === row).map((a) => a.x)
        for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1], `${density} Reihe ${row}`).toBeGreaterThan(0.45)
      }
    }
  })
})
