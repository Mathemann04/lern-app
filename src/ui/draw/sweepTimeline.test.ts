import { describe, expect, it } from 'vitest'
import { SWEEP_HOLD_MS, SWEEP_MOVE_MS, sweepDuration, sweepMoment } from './sweepTimeline.ts'

// Ablauf von „Berührstelle wandern lassen“ (M13 Schritt 7d)

describe('sweepMoment', () => {
  const frames = 201
  const hits = [60, 140]

  it('läuft gleichmäßig von der ersten bis zur letzten Stelle und hält an jeder Lösung', () => {
    expect(sweepMoment(0, frames, hits)).toEqual({ index: 0, holding: false, done: false })
    const total = sweepDuration(frames, hits)
    expect(total).toBe(SWEEP_MOVE_MS + 2 * SWEEP_HOLD_MS)
    let prev = 0
    const held = new Map<number, number>()
    for (let ms = 0; ms <= total + 100; ms += 10) {
      const m = sweepMoment(ms, frames, hits)
      expect(m.index).toBeGreaterThanOrEqual(prev)
      expect(m.index).toBeLessThanOrEqual(frames - 1)
      prev = m.index
      if (m.holding) {
        expect(hits).toContain(m.index)
        held.set(m.index, (held.get(m.index) ?? 0) + 10)
      }
    }
    for (const h of hits) expect(held.get(h)).toBeGreaterThanOrEqual(SWEEP_HOLD_MS - 20)
    expect(sweepMoment(total, frames, hits)).toEqual({ index: frames - 1, holding: false, done: true })
    expect(sweepMoment(total - 50, frames, hits).done).toBe(false)
  })

  it('kommt jeder Stelle nahe (keine großen Sprünge bei 60 Bildern pro Sekunde)', () => {
    let prev = 0
    for (let ms = 0; ms <= sweepDuration(frames, hits); ms += 1000 / 60) {
      const m = sweepMoment(ms, frames, hits)
      expect(m.index - prev).toBeLessThanOrEqual(2)
      prev = m.index
    }
  })

  it('Lösungen in beliebiger Reihenfolge und am Rand', () => {
    expect(sweepMoment(SWEEP_MOVE_MS * 0.3 + 10, frames, [140, 60]).index).toBe(60)
    expect(sweepMoment(10, frames, [0]).holding).toBe(true)
    expect(sweepMoment(SWEEP_MOVE_MS + 10, frames, [200])).toEqual({ index: 200, holding: true, done: false })
  })
})
