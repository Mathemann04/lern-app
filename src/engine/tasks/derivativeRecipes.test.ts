import { describe, expect, it } from 'vitest'
import { createRng } from '../random/rng.ts'
import { DERIVATIVE_BLOCKS, BLOCK_CODES } from './blocks.ts'
import { BUILDER_IDS } from './derivativeKit.ts'
import { nextDerivativeSeed } from './derivativePick.ts'
import {
  CHAIN_FORBIDDEN,
  DERIVATIVE_PLAYABLE_COMBOS,
  DERIV_BLOCK_IDS,
  DERIV_RECIPES,
  derivEntries,
  derivativeMains,
  derivativePlan,
} from './derivativeRecipes.ts'
import { LEVELS, seedBlock } from './taskNumber.ts'

// Baupläne und Ziehen beim Ableiten mit Bausteinen (M13 Schritt 4a-1): reine Daten, schnell

describe('Baupläne', () => {
  it('haben eindeutige Ids und je einen Baukasten', () => {
    const ids = DERIV_RECIPES.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual([...BUILDER_IDS].sort())
  })

  it('kennen dieselben Bausteine wie die Liste der Tätigkeit, jeder mit fester Nummer', () => {
    expect(DERIVATIVE_BLOCKS.map((b) => b.id)).toEqual([...DERIV_BLOCK_IDS])
    for (const id of DERIV_BLOCK_IDS) expect(BLOCK_CODES[id], id).toBeGreaterThan(0)
    // jede Nummer gehört genau einem Baustein (auch über alle Tätigkeiten)
    const codes = Object.values(BLOCK_CODES)
    expect(new Set(codes).size).toBe(codes.length)
  })

  it('haben in jeder Stufe Aufgaben zu jedem Baustein', () => {
    for (const level of LEVELS) {
      for (const block of DERIV_BLOCK_IDS) {
        expect(derivEntries(level).some((e) => e.combo.includes(block)), `${block} in Stufe ${level}`).toBe(true)
        for (let s = 1; s <= 20; s++) expect(derivativePlan(block, level, s)?.combo, `${block}.${level}-${s}`).toContain(block)
      }
    }
  })

  it('verketten nie Funktionen, die sich gegenseitig aufheben (e^{ln …}, sin(arcsin …))', () => {
    for (const level of LEVELS) {
      for (const e of derivEntries(level)) {
        for (const [outer, inner] of e.recipe.links ?? []) {
          expect(CHAIN_FORBIDDEN.some(([a, b]) => a === e.fill[outer] && b === e.fill[inner]), `${e.recipe.id} ${e.fill.join(', ')}`).toBe(false)
        }
      }
    }
  })

  it('nennen dem Katalog genau die Mengen der Belegungen', () => {
    for (const level of LEVELS) {
      const fromEntries = new Set(derivEntries(level).map((e) => e.combo.join('+')))
      expect(new Set(DERIVATIVE_PLAYABLE_COMBOS[level])).toEqual(fromEntries)
      // jede Menge hat eine Funktion, außer x hoch x (logarithmisch ohne Funktion)
      for (const combo of DERIVATIVE_PLAYABLE_COMBOS[level]) {
        const ids = combo.split('+')
        expect(ids.some((id) => ['potenzen', 'exp', 'log', 'winkel', 'arkus', 'hyperbel'].includes(id)) || combo === 'logarithmisch', combo).toBe(true)
      }
    }
  })
})

describe('Ziehen mit Bausteinen', () => {
  it('zieht zu jeder spielbaren Menge nur Aufgaben mit angekreuzten Bausteinen', () => {
    for (const level of LEVELS) {
      const random = createRng(`ziehen:${level}`).next
      for (const combo of DERIVATIVE_PLAYABLE_COMBOS[level]) {
        const parts = new Set(combo.split('+'))
        expect(derivativeMains(level, parts).length, combo).toBeGreaterThan(0)
        for (let i = 0; i < 3; i++) {
          const seed = nextDerivativeSeed(level, parts, random)
          const own = seedBlock(seed)!
          expect(parts.has(own.block), `${combo}: ${own.block}`).toBe(true)
          const planned = derivativePlan(own.block as never, level, own.s)!
          expect(planned.combo.every((b) => parts.has(b)), `${combo}: ${planned.combo.join('+')}`).toBe(true)
        }
      }
    }
  })

  it('wählt ohne Auswahl jeden Baustein als Hauptbaustein, logarithmisch, implizit und die zweite Ableitung seltener', () => {
    const random = createRng('verteilung').next
    const counts = new Map<string, number>()
    for (let i = 0; i < 3000; i++) {
      const block = seedBlock(nextDerivativeSeed(3, undefined, random))!.block
      counts.set(block, (counts.get(block) ?? 0) + 1)
    }
    for (const id of DERIV_BLOCK_IDS) expect(counts.get(id) ?? 0, id).toBeGreaterThan(80)
    expect(counts.get('implizit')!).toBeLessThan(counts.get('kette')!)
  })

  it('findet auch bei enger Auswahl schnell eine Aufgabe', () => {
    const random = createRng('eng').next
    const narrow: Array<[1 | 2 | 3 | 4 | 5, string[]]> = [
      [1, ['arkus', 'zweite']],
      [4, ['potenzen', 'kette']],
      [5, ['exp', 'log', 'winkel', 'arkus', 'kette']],
      [2, ['log', 'potenzen', 'zweite']],
      [3, ['winkel', 'implizit', 'kette', 'produkt']],
    ]
    for (const [level, ids] of narrow) {
      const parts = new Set(ids)
      const mains = derivativeMains(level, parts)
      if (mains.length === 0) continue
      const started = performance.now()
      const own = seedBlock(nextDerivativeSeed(level, parts, random))!
      expect(performance.now() - started, ids.join('+')).toBeLessThan(500)
      expect(derivativePlan(own.block as never, level, own.s)!.combo.every((b) => parts.has(b)), ids.join('+')).toBe(true)
    }
  })
})
