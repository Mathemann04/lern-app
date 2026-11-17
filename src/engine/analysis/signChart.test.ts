import { describe, expect, it } from 'vitest'
import { createRng } from '../random/rng.ts'
import { rat } from '../rational.ts'
import { inSet, setLatex } from './interval.ts'
import { type Rel, inequalityLatex, intersectSets, poly, polyMul, polyValue, setLinesFigure, solveSign, unionSets, boundaryPoints } from './signChart.ts'

// Ungleichungen exakt lösen (M13 Schritt 5a-3): Jede Lösungsmenge wird an vielen Kommazahlen gegen das Vorzeichen von
// Zähler und Nenner geprüft, Schnitt und Vereinigung gegen „in beiden“ bzw. „in einer“.

const polyText = (p: readonly { n: bigint; d: bigint }[]) => p.map((c) => `${c.n}/${c.d}`).join(', ')
const holds = (rel: Rel, v: number) => (rel === 'gt' ? v > 0 : rel === 'ge' ? v >= 0 : rel === 'lt' ? v < 0 : rel === 'le' ? v <= 0 : v !== 0)
const XS = Array.from({ length: 401 }, (_, k) => -10 + k * 0.05).concat(Array.from({ length: 21 }, (_, k) => k - 10))

describe('Vorzeichenschema (solveSign)', () => {
  it('Polynome bis Grad 2 und Brüche aus zwei linearen Polynomen: Lösung = Vorzeichen an jeder Stelle', () => {
    const rng = createRng('signChart')
    let checked = 0
    for (let k = 0; k < 400; k++) {
      const p = rng.int(-4, 4)
      const q = rng.int(-4, 4)
      const a = [1, -1, 2, -2][rng.int(0, 3)]
      // Zähler: a(x − p)(x − q) oder linear a(x − p); Nenner: 1 oder (x − r)
      const N = rng.chance(0.5) ? polyMul(poly(-p, 1), poly(-q, a)) : poly(-a * p, a)
      const r = rng.int(-4, 4)
      const D = rng.chance(0.4) && r !== p && r !== q ? poly(-r, 1) : poly(1)
      const rel = (['gt', 'ge', 'lt', 'le', 'ne'] as const)[rng.int(0, 4)]
      const set = solveSign(N, D, rel)
      expect(set).not.toBeNull()
      for (const x of XS) {
        const d = polyValue(D, x)
        const want = d !== 0 && holds(rel, polyValue(N, x) / d)
        if (inSet(set!, x) !== want) expect.fail(`${polyText(N)} / ${polyText(D)} ${rel} 0 bei ${x}: ${setLatex(set!)}`)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(100000)
  })

  it('irrationale Nullstellen: keine Lösung (die Aufgaben vermeiden sie)', () => {
    expect(solveSign(poly(-2, 0, 1), poly(1), 'gt')).toBeNull()
  })
})

describe('Mengen und Schreibweise', () => {
  it('Schnitt und Vereinigung stimmen an jeder Stelle', () => {
    const rng = createRng('sets')
    for (let k = 0; k < 200; k++) {
      const a = solveSign(polyMul(poly(-rng.int(-5, 5), 1), poly(-rng.int(-5, 5), 1)), poly(1), (['gt', 'ge', 'lt', 'le'] as const)[rng.int(0, 3)])!
      const b = solveSign(poly(rng.int(-5, 5), [1, -1][rng.int(0, 1)]), poly(1), (['gt', 'ge', 'ne'] as const)[rng.int(0, 2)])!
      const cut = intersectSets(a, b)
      const both = unionSets(a, b)
      for (const x of XS) {
        expect(inSet(cut, x)).toBe(inSet(a, x) && inSet(b, x))
        expect(inSet(both, x)).toBe(inSet(a, x) || inSet(b, x))
      }
    }
  })

  it('Lösungsmengen als Ungleichung', () => {
    const ge = (c: number) => solveSign(poly(-c, 1), poly(1), 'ge')!
    expect(inequalityLatex(ge(3))).toBe('x \\ge 3')
    expect(inequalityLatex(solveSign(poly(5, -1), poly(1), 'gt')!)).toBe('x < 5')
    expect(inequalityLatex(solveSign(poly(-4, 0, 1), poly(1), 'ge')!)).toBe('x \\le -2 \\text{ oder } x \\ge 2')
    expect(inequalityLatex(solveSign(poly(9, 0, -1), poly(1), 'gt')!)).toBe('-3 < x < 3')
    expect(inequalityLatex(solveSign(polyMul(poly(-1, 1), poly(2, 1)), poly(1), 'ne')!)).toBe('x \\ne -2 \\text{ und } x \\ne 1')
    expect(inequalityLatex(solveSign(poly(-1, 1), poly(2, 1), 'ge')!)).toBe('x < -2 \\text{ oder } x \\ge 1')
    expect(inequalityLatex(solveSign(poly(-1, 1), poly(2, 1), 'le')!)).toBe('-2 < x \\le 1')
    expect(inequalityLatex(solveSign(poly(rat(1), rat(-1, 3)), poly(1), 'gt')!)).toBe('x < 3')
  })

  it('Bild „Zahlengerade“: Stücke und Punkte wie die Menge', () => {
    const a = solveSign(poly(2, 1), poly(1), 'ge')!
    const b = solveSign(poly(5, -1), poly(1), 'gt')!
    const D = intersectSets(a, b)
    const fig = setLinesFigure(boundaryPoints([a, b, D]), [
      { label: 'x + 2 \\ge 0', set: a },
      { label: '5 - x > 0', set: b },
      { label: 'D_f', set: D, result: true },
    ])!
    expect(fig.points).toEqual(['-2', '5'])
    expect(fig.rows[0]).toMatchObject({ segments: [false, true, true], points: [true, null] })
    expect(fig.rows[1]).toMatchObject({ segments: [true, true, false], points: [null, false] })
    expect(fig.rows[2]).toMatchObject({ segments: [false, true, false], points: [true, false], result: true })
    // Lücke: Punkt leer, beide Seiten markiert
    const gap = solveSign(poly(-1, 1), poly(1), 'ne')!
    expect(setLinesFigure(boundaryPoints([gap]), [{ label: 'x \\ne 1', set: gap }])!.rows[0]).toMatchObject({ segments: [true, true], points: [false] })
  })
})
