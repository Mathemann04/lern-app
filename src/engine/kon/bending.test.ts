import { describe, expect, it } from 'vitest'
import { type Rational, rat, ratToNumber } from '../rational.ts'
import { type Profile, arcLength, bendLines, deduction, fibreLength, flatLength, holeStretch, innerLegs, maxThickness, minHole, minHoleCentre, minLeg, minRadius, minStep, partAngle, partRadius, profileOk, springFactor, straights, tableDeduction, tableFactor, toolAngle, toolRadius } from './bending.ts'

// Rechenkern Biegen (M15 Schritt 5) gegen eigene Beispiele (docs/konstruktion/, von Hand nachgerechnet) und gegen die Länge der neutralen Faser

const n = (r: Rational) => ratToNumber(r)
const R = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20]
const S = [0.5, 1, 1.5, 2, 3, 4, 5, 6]

describe('Kleinster Biegeradius', () => {
  it('quer c mal Dicke, längs eine halbe Dicke mehr; die Umkehrung gibt die Dicke zurück', () => {
    expect(n(minRadius(rat(8, 10), rat(3), 'quer'))).toBeCloseTo(2.4, 9)
    expect(n(minRadius(rat(8, 10), rat(3), 'laengs'))).toBeCloseTo(3.9, 9)
    for (const grain of ['quer', 'laengs'] as const) expect(n(maxThickness(rat(8, 10), minRadius(rat(8, 10), rat(3), grain), grain))).toBeCloseTo(3, 9)
  })
})

describe('Rückfederung', () => {
  it('eigene Beispiele: 0,96 bei r 20, s 2 und 0,97 bei r 12, s 2', () => {
    expect(n(toolRadius(rat(96, 100), rat(20), rat(2)))).toBeCloseTo(19.16, 9)
    expect(n(toolAngle(rat(96, 100), rat(90)))).toBeCloseTo(93.75, 9)
    expect(n(toolRadius(rat(97, 100), rat(12), rat(2)))).toBeCloseTo(11.61, 9)
    expect(n(toolAngle(rat(97, 100), rat(90)))).toBeCloseTo(92.78, 2)
  })

  it('das Werkzeug biegt immer weiter und enger als das fertige Teil, zurückgerechnet kommt dasselbe heraus', () => {
    for (let k = 85; k < 100; k++) {
      const f = rat(k, 100)
      for (const r of R) {
        expect(n(toolAngle(f, rat(90)))).toBeGreaterThan(90)
        expect(n(toolRadius(f, rat(r), rat(2)))).toBeLessThan(r)
        expect(n(partRadius(f, toolRadius(f, rat(r), rat(2)), rat(2)))).toBeCloseTo(r, 9)
        expect(n(partAngle(f, toolAngle(f, rat(90))))).toBeCloseTo(90, 9)
      }
    }
  })

  it('der Faktor sinkt mit Streckgrenze und r/s und steigt mit dem E-Modul', () => {
    const steel = { re: 300, e: 210000 }
    for (const r of [5, 10, 20]) {
      expect(springFactor(r, 2, { ...steel, re: 600 })).toBeLessThan(springFactor(r, 2, steel))
      expect(springFactor(2 * r, 2, steel)).toBeLessThan(springFactor(r, 2, steel))
      expect(springFactor(r, 1, steel)).toBeLessThan(springFactor(r, 2, steel))
      expect(springFactor(r, 2, { ...steel, e: 70000 })).toBeLessThan(springFactor(r, 2, steel))
    }
    // Handrechnung: x = 20 · 600 / (210000 · 2) = 0,028571; 1 − 0,085714 + 0,0000933 = 0,914379
    expect(springFactor(20, 2, { re: 600, e: 210000 })).toBeCloseTo(0.914379, 5)
    expect(tableFactor(20, 2, { re: 600, e: 210000 })).toEqual(rat(91, 100))
  })
})

describe('Zuschnitt', () => {
  it('Ausgleichswerte wie von Hand nachgerechnet', () => {
    const known: [number, number, number][] = [[4, 2, 4.46], [2, 2, 3.84], [10, 2, 6.72], [1, 1, 1.92], [6, 3, 6.69]]
    for (const [r, s, v] of known) expect(deduction(r, s), `r ${r}, s ${s}`).toBeCloseTo(v, 2)
    expect(tableDeduction(6, 3)).toEqual(rat(67, 10))
    // Übergang bei r/s = 5: die beiden Formeln für k treffen sich fast
    expect(Math.abs(deduction(10, 2) - deduction(10.02, 2))).toBeLessThan(0.02)
  })

  it('U- und Z-Profil: Außenmaße minus Ausgleichswerte', () => {
    expect(n(flatLength([40, 60, 40], 2, rat(67, 10)))).toBeCloseTo(126.6, 9)
    expect(n(flatLength([30, 40, 20], 2, rat(45, 10)))).toBeCloseTo(81, 9)
    const z: Profile = { s: 2, r: 4, legs: [30, 40, 20], turns: [1, -1] }
    expect(straights(z)).toEqual([24, 28, 14])
    expect(innerLegs(z)).toEqual([28, 36, 18])
    expect(fibreLength(z)).toBeCloseTo(81.08, 2)
  })

  it('stimmt für jedes Profil mit der Länge der neutralen Faser überein (bis auf das Runden von v)', () => {
    for (const r of R)
      for (const s of S) {
        if (r / s < 0.5 || r / s > 10) continue
        for (const legs of [[60, 80], [50, 70, 50], [40, 90, 60, 45]]) {
          const p: Profile = { s, r, legs, turns: legs.slice(1).map((_, i) => (i % 2 ? -1 : 1)) }
          if (!profileOk(p)) continue
          expect(Math.abs(n(flatLength(legs, p.turns.length, tableDeduction(r, s))) - fibreLength(p)), `r ${r}, s ${s}`).toBeLessThanOrEqual(0.05 * p.turns.length + 1e-9)
        }
      }
  })

  it('der Zuschnitt liegt zwischen Innen- und Außenmaßen, die Biegelinien liegen darauf', () => {
    const p: Profile = { s: 3, r: 6, legs: [40, 60, 40], turns: [1, 1] }
    const lines = bendLines(p)
    expect(lines).toHaveLength(2)
    expect(lines[0]).toBeCloseTo(31 + arcLength(6, 3) / 2, 9)
    expect(lines[0] + lines[1]).toBeCloseTo(fibreLength(p), 9)
    expect(fibreLength(p)).toBeLessThan(140)
  })
})

describe('Mindestmaße', () => {
  it('Beispiel s 3, r 6: Loch 10,5, Stufe 3,6, Schenkel 24, Lochmitte bei Ø 8 von außen 17,5', () => {
    expect(n(minHole(rat(6), rat(3)))).toBe(10.5)
    expect(n(minStep(rat(3)))).toBeCloseTo(3.6, 9)
    expect(n(minLeg(rat(6)))).toBe(24)
    expect(n(minHoleCentre(rat(6), rat(3), rat(8)))).toBe(17.5)
  })

  it('ein Loch bleibt genau dann rund, wenn der Abstand reicht', () => {
    for (const x of [0, 3, 6, 9, 10.4, 10.5, 12]) expect(holeStretch(x, 6, 3) === 0, String(x)).toBe(x >= 10.5)
  })
})
