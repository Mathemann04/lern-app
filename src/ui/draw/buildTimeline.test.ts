import { describe, expect, it } from 'vitest'
import { BUILD_HOLD_MS, BUILD_MORPH_MS, BUILD_ZOOM_MS, buildDuration, buildMoment } from './buildTimeline.ts'

// Ablauf von „Kurve aufbauen“: stetig, jede Stufe wird erreicht und gehalten, am Ende fertig im Ausschnitt des Ergebnisses
describe('Kurve aufbauen: Ablauf', () => {
  for (const stages of [2, 3, 5]) {
    it(`${stages} Stufen`, () => {
      const total = buildDuration(stages)
      expect(buildMoment(0, stages)).toMatchObject({ zoom: 0, t: 0, stage: 0, done: false })
      expect(buildMoment(total + 1, stages)).toMatchObject({ zoom: 0, t: stages - 1, stage: stages - 1, done: true })
      expect(buildMoment(total - 1, stages).done).toBe(false)
      // stetig: kleine Zeitschritte ändern t und den Ausschnitt nur wenig, t wächst nie zurück
      let prev = buildMoment(0, stages)
      const held = new Set<number>()
      for (let ms = 5; ms <= total + 10; ms += 5) {
        const m = buildMoment(ms, stages)
        expect(Math.abs(m.t - prev.t)).toBeLessThan(0.02)
        expect(Math.abs(m.zoom - prev.zoom)).toBeLessThan(0.03)
        expect(m.t).toBeGreaterThanOrEqual(prev.t)
        expect(m.stage).toBeGreaterThanOrEqual(prev.stage)
        if (m.holding) {
          expect(m.t).toBe(m.stage)
          expect(m.zoom).toBe(1)
          held.add(m.stage)
        }
        prev = m
      }
      expect([...held].sort()).toEqual(Array.from({ length: stages }, (_, i) => i))
      expect(total).toBe(2 * BUILD_ZOOM_MS + BUILD_HOLD_MS + (stages - 1) * (BUILD_MORPH_MS + BUILD_HOLD_MS))
    })
  }
})
