import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { type Rational, ONE, rat } from '../rational.ts'
import { type Analysis, type Unit, analyze, chainValue } from './chain.ts'
import { edgePairs, edgeTrace } from './edges.ts'
import { type Interval, ptAt, ptEq, samplesInAt, sameSet, setAt } from './interval.ts'
import { type ParamName, isPar, paramEnv, scAt } from './param.ts'

// Gegenprobe für Funktionen mit Parameter (M13 Schritt 5a-2b): Für viele feste Werte des Parameters (klein, groß, 1) rechnet
// die Engine dieselbe Funktion ohne Parameter durch (nur mit Brüchen, wie in Schritt 5a-1) und vergleicht genau mit den
// Ergebnissen mit Parameter: Definitions- und Wertebereich, Stücke mit Richtung, Grenzwerte an allen Rändern, dazu
// f^{-1}(f(x)) = x. Nur Aufgaben, die das für alle diese Werte bestehen, kommen vor; so hängt der Aufbau der Aufgabe (Lücke,
// Reihenfolge der Grenzen, Richtung) nicht vom Wert des Parameters ab.

export const PARAM_CHECKS: readonly Rational[] = [rat(1, 7), rat(1, 3), rat(1, 2), ONE, rat(3, 2), rat(2), rat(3), rat(7, 2), rat(5), rat(10), rat(40)]

// Parameter der Verkettung (höchstens einer)
export function paramOfUnits(units: readonly Unit[]): ParamName | null {
  for (const u of units) {
    const vals = u.kind === 'lin' ? [u.a, u.b] : u.kind === 'recip' ? [u.c] : []
    for (const v of vals) if (isPar(v)) return v.name
  }
  return null
}

// Bausteine für einen festen Wert des Parameters; null, wenn ein Faktor dort 0 wird
export function unitsAt(units: readonly Unit[], pv: Rational): Unit[] | null {
  const out: Unit[] = []
  for (const u of units) {
    if (u.kind === 'lin') {
      const a = scAt(u.a, pv)
      const b = scAt(u.b, pv)
      if (!a || !b || (a.n === 0n)) return null
      out.push({ ...u, a, b })
    } else if (u.kind === 'recip') {
      const c = scAt(u.c, pv)
      if (!c || c.n === 0n) return null
      out.push({ ...u, c })
    } else out.push(u)
  }
  return out
}

const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))

// Stimmen die Ergebnisse mit Parameter für alle Prüfwerte genau mit der Rechnung ohne Parameter überein?
export function paramConsistent(units: readonly Unit[], given: Interval | undefined, a: Analysis, inverseX: Expr): boolean {
  const pairs = edgePairs(a)
  for (const pv of PARAM_CHECKS) {
    const nu = unitsAt(units, pv)
    if (!nu) return false
    const na = analyze(nu, given)
    if (!na || !na.injective) return false
    const D = setAt(a.domain, pv)
    const W = setAt(a.range, pv)
    if (!D || !W || !sameSet(D, na.domain) || !sameSet(W, na.range)) return false
    if (na.pieces.length !== a.pieces.length || na.pieces.some((p, i) => p.dir !== a.pieces[i].dir)) return false
    // Grenzwerte an den Rändern: von innen nach außen ohne Parameter gerechnet
    const npairs = edgePairs(na)
    if ((pairs === null) !== (npairs === null)) return false
    if (pairs && npairs) {
      if (pairs.length !== npairs.length) return false
      for (const [i, pair] of pairs.entries()) {
        for (const [j, e] of pair.edges.entries()) {
          const x = ptAt(e.x.pt, pv)
          const limit = ptAt(e.limit.pt, pv)
          const trace = x ? edgeTrace(nu, { pt: x, side: e.x.side }) : null
          if (!x || !limit || !trace || !ptEq(trace.at(-1)!.pt, limit) || !ptEq(npairs[i].edges[j].x.pt, x) || !ptEq(npairs[i].edges[j].limit.pt, limit)) return false
        }
      }
    }
    // Umkehrfunktion mit diesem Wert: f(f^{-1}(y)) = y für Werte y aus der Wertemenge (von dort aus rechnet es sich
    // genau; umgekehrt gingen bei großem Parameter Stellen verloren, deren Werte sich nur in der 16. Stelle unterscheiden)
    const p = Number(pv.n) / Number(pv.d)
    for (const y of samplesInAt(na.range, p, 3)) {
      const x = evaluate(inverseX, { x: y, ...paramEnv(p) })
      if (!Number.isFinite(x) || !close(chainValue(nu, x, p), y)) return false
    }
  }
  return true
}
