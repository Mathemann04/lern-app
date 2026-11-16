import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { toLatex } from '../expr/print.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Rational, rat, ratAdd, ratDiv, ratMul, ratSub } from '../rational.ts'
import { type Sc, ParamError, isPar, param, parOf, parSign, scAdd, scDiv, scEq, scExpr, scMul, scNeg, scSign, scSub, scValue } from './param.ts'

// Zahlen mit Parameter (M13 Schritt 5a-2b): Rechnen gegen Kommazahlen für viele Werte des Parameters, Vorzeichen für alle
// Werte > 0, Schreibweise (wieder eingelesen gleich), ohne Parameter genau wie die Brüche.

const P = [0.013, 0.31, 0.77, 1, 1.9, 2.37, 4.4, 9.5, 37, 410]
const close = (x: number, y: number) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x), Math.abs(y))

// (n0 + n1·a)/(d0 + d1·a) mit kleinen ganzen Zahlen, Nenner nie 0 für a > 0
const arbSc = fc
  .tuple(fc.integer({ min: -6, max: 6 }), fc.integer({ min: -6, max: 6 }), fc.integer({ min: 1, max: 5 }), fc.integer({ min: 0, max: 3 }))
  .map(([n0, n1, d0, d1]) => parOf('a', n0, n1, d0, d1))

function valueOf(e: ReturnType<typeof scExpr>, p: number) {
  const parsed = parseLatex(toLatex(e))
  if (!parsed.ok) throw new Error(`nicht lesbar: ${toLatex(e)}`)
  return evaluate(parsed.expr, { a: p })
}

describe('Zahlen mit Parameter', () => {
  it('Summe, Differenz, Produkt und Quotient stimmen für jeden Wert des Parameters (oder gehen nicht: ParamError)', () => {
    fc.assert(
      fc.property(arbSc, arbSc, (x, y) => {
        const ops: [string, () => Sc, (u: number, v: number) => number][] = [
          ['+', () => scAdd(x, y), (u, v) => u + v],
          ['-', () => scSub(x, y), (u, v) => u - v],
          ['·', () => scMul(x, y), (u, v) => u * v],
          [':', () => scDiv(x, y), (u, v) => u / v],
        ]
        for (const [, op, num] of ops) {
          let result: Sc
          try {
            result = op()
          } catch (e) {
            if (e instanceof ParamError || e instanceof RangeError) continue
            throw e
          }
          for (const p of P) {
            const expected = num(scValue(x, p), scValue(y, p))
            if (!Number.isFinite(expected) || Math.abs(expected) > 1e8) continue
            expect(close(scValue(result, p), expected)).toBe(true)
          }
        }
      }),
      { numRuns: 400 },
    )
  })

  it('mit einer Zahl ohne Parameter geht jede Rechnung (Bruch aus linearen Ausdrücken bleibt)', () => {
    fc.assert(
      fc.property(arbSc, fc.integer({ min: -9, max: 9 }), fc.integer({ min: 1, max: 4 }), (x, n, d) => {
        const r = rat(n, d)
        expect(() => scAdd(x, r)).not.toThrow()
        expect(() => scMul(x, r)).not.toThrow()
        if (!scEq(x, rat(0))) expect(() => scDiv(r, x)).not.toThrow()
      }),
      { numRuns: 300 },
    )
  })

  it('a · a geht nicht (ParamError), a · (1/a) ist 1', () => {
    const a = param('a')
    expect(() => scMul(a, a)).toThrow(ParamError)
    expect(scEq(scMul(a, scDiv(rat(1), a)), rat(1))).toBe(true)
    expect(isPar(scSub(scDiv(a, rat(2)), scDiv(a, rat(2))))).toBe(false)
  })

  it('Vorzeichen gilt für alle Werte > 0, sonst ist es unbestimmt', () => {
    fc.assert(
      fc.property(arbSc, (x) => {
        if (!isPar(x)) return
        const signs = new Set([0.0001, 0.01, 0.2, 0.5, 0.9, 1, 1.1, 2, 3.3, 5, 8, 20, 100, 1e4].map((p) => Math.sign(scValue(x, p))))
        const s = parSign(x)
        if (s === null) {
          // Vorzeichenwechsel bei einem Wert > 0 (Nullstelle von Zähler oder Nenner)
          const n0 = Number(x.n0.n) / Number(x.n0.d)
          const n1 = Number(x.n1.n) / Number(x.n1.d)
          const d0 = Number(x.d0.n) / Number(x.d0.d)
          const d1 = Number(x.d1.n) / Number(x.d1.d)
          const roots = [n1 !== 0 ? -n0 / n1 : -1, d1 !== 0 ? -d0 / d1 : -1]
          expect(roots.some((r) => r > 0), toLatex(scExpr(x))).toBe(true)
          expect(() => scSign(x)).toThrow(ParamError)
        } else {
          signs.delete(0)
          expect([...signs], toLatex(scExpr(x))).toEqual([s])
        }
      }),
      { numRuns: 400 },
    )
  })

  it('Schreibweise: eingelesen derselbe Wert; Beispiele wie auf dem Blatt', () => {
    fc.assert(
      fc.property(arbSc, (x) => {
        for (const p of [0.31, 2.37, 9.5]) expect(close(valueOf(scExpr(x), p), scValue(x, p)), toLatex(scExpr(x))).toBe(true)
      }),
      { numRuns: 300 },
    )
    const a = param('a')
    const shown = (x: Sc) => toLatex(scExpr(x))
    expect(shown(a)).toBe('a')
    expect(shown(scNeg(a))).toBe('-a')
    expect(shown(scDiv(a, rat(2)))).toBe('\\frac{a}{2}')
    expect(shown(scSub(rat(1), a))).toBe('1 - a')
    expect(shown(scSub(a, rat(1)))).toBe('a - 1')
    expect(shown(scDiv(rat(3), a))).toBe('\\frac{3}{a}')
    expect(shown(scDiv(scSub(scNeg(a), rat(2)), rat(3)))).toBe('-\\frac{a + 2}{3}')
    expect(shown(scAdd(scDiv(rat(3), a), rat(1)))).toBe('\\frac{a + 3}{a}')
    expect(shown(param('k', rat(-1)))).toBe('-k')
  })

  it('ohne Parameter genau wie die Brüche', () => {
    fc.assert(
      fc.property(fc.integer({ min: -20, max: 20 }), fc.integer({ min: 1, max: 9 }), fc.integer({ min: -20, max: 20 }), fc.integer({ min: 1, max: 9 }), (a, b, c, d) => {
        const x: Rational = rat(a, b)
        const y: Rational = rat(c, d)
        expect(scAdd(x, y)).toEqual(ratAdd(x, y))
        expect(scSub(x, y)).toEqual(ratSub(x, y))
        expect(scMul(x, y)).toEqual(ratMul(x, y))
        if (c !== 0) expect(scDiv(x, y)).toEqual(ratDiv(x, y))
      }),
      { numRuns: 200 },
    )
  })
})
