import { asRational, type Expr } from '../expr/types.ts'
import { substitute } from '../expr/substitute.ts'
import { ONE, ZERO, isInteger, isZero, rat, ratAdd, ratDiv, ratMul, ratNeg, ratRoot, ratSign } from '../rational.ts'
import { type Coef, C0, cAdd, cDiv, cIsZero, cMul, cNeg, cRat } from './series.ts'

// Exakter Wert eines Terms ohne Variable (M13 Schritt 3a): Zahlen, π, Summen, Produkte, Brüche, ganze Potenzen,
// Wurzeln aus Quadratzahlen, besondere Werte (sin, cos, tan bei Vielfachen von π/2 und π/4 mit rationalem Wert,
// e^0 = 1, ln 1 = 0, arctan 0 = 0). null, wenn der Wert nicht so darstellbar ist (z. B. sin 1, √2) oder nicht
// definiert (Teilen durch 0).
//
// `fault` rechnet absichtlich mit einem typischen Fehler beim Einsetzen (für falsche Antworten):
// 'exp0' e^0 = 0, 'cos0' cos 0 = 0 und sin 0 = 1 (Werte vertauscht), 'ln1' ln 1 = 1.

export type ValueFault = 'exp0' | 'cos0' | 'ln1'

export function valueAt(e: Expr, at: Coef, fault?: ValueFault): Coef | null {
  // nur Stellen ohne π lassen sich als Zahl einsetzen
  if (at.p !== 0) return null
  return exactValue(substitute(e, 'x', { kind: 'num', value: at.r }), fault)
}

export function exactValue(e: Expr, fault?: ValueFault): Coef | null {
  const r = asRational(e)
  if (r) return cRat(r)
  switch (e.kind) {
    case 'const':
      return e.name === 'pi' ? cRat(ONE, 1) : null
    case 'var':
      return null
    case 'add': {
      let sum: Coef = C0
      for (const t of e.terms) {
        const v = exactValue(t, fault)
        if (!v) return null
        if (!cIsZero(sum) && !cIsZero(v) && sum.p !== v.p) return null
        sum = cAdd(sum, v)
      }
      return sum
    }
    case 'mul': {
      let prod: Coef = cRat(ONE)
      for (const f of e.factors) {
        const v = exactValue(f, fault)
        if (!v) return null
        prod = cMul(prod, v)
      }
      return prod
    }
    case 'neg': {
      const v = exactValue(e.arg, fault)
      return v && cNeg(v)
    }
    case 'div': {
      const n = exactValue(e.num, fault)
      const d = exactValue(e.den, fault)
      if (!n || !d || cIsZero(d)) return null
      return cDiv(n, d)
    }
    case 'pow': {
      if (e.base.kind === 'const' && e.base.name === 'e') {
        const v = exactValue(e.exp, fault)
        return v && cIsZero(v) ? (fault === 'exp0' ? C0 : cRat(ONE)) : null
      }
      const b = exactValue(e.base, fault)
      const k = exactValue(e.exp, fault)
      if (!b || !k || k.p !== 0) return null
      if (isInteger(k.r)) {
        const n = Number(k.r.n)
        if (n < 0 && cIsZero(b)) return null
        let out: Coef = cRat(ONE)
        for (let i = 0; i < Math.abs(n); i++) out = cMul(out, b)
        return n < 0 ? cDiv(cRat(ONE), out) : out
      }
      if (b.p !== 0 || ratSign(b.r) < 0) return null
      // rationale Hochzahl p/q: q-te Wurzel muss aufgehen
      const root = ratRoot(b.r, Number(k.r.d))
      if (!root) return null
      let out = ONE
      for (let i = 0n; i < (k.r.n < 0n ? -k.r.n : k.r.n); i++) out = ratMul(out, root)
      return cRat(k.r.n < 0n ? ratDiv(ONE, out) : out)
    }
    case 'root': {
      const v = exactValue(e.arg, fault)
      if (!v || v.p !== 0 || (e.index % 2 === 0 && ratSign(v.r) < 0)) return null
      const r2 = ratRoot(v.r, e.index)
      return r2 ? cRat(r2) : null
    }
    case 'fn': {
      const v = exactValue(e.arg, fault)
      if (!v) return null
      return specialValue(e.name, v, fault)
    }
    default:
      return null
  }
}

// Vielfaches von π als Bruch (sin, cos, tan); null, wenn das Argument kein rationales Vielfaches von π ist
function piMultiple(v: Coef) {
  if (cIsZero(v)) return ZERO
  return v.p === 1 ? v.r : null
}

// Wert von sin, cos, tan bei m·π mit m in Vierteln, nur wenn er rational ist
function trig(name: 'sin' | 'cos' | 'tan', m: ReturnType<typeof piMultiple>): Coef | null {
  if (!m) return null
  // m in Halben? sin und cos rational nur bei ganzen Vielfachen von π/2, tan bei Vielfachen von π/4
  const quarter = ratMul(m, rat(4))
  if (!isInteger(quarter)) return null
  const q = Number(((quarter.n % 8n) + 8n) % 8n)
  if (name === 'tan') {
    // tan bei kπ/4: 0, 1, Pol, −1, 0, 1, Pol, −1
    const t = [0, 1, null, -1, 0, 1, null, -1][q]
    return t === null ? null : cRat(rat(t))
  }
  if (q % 2 === 1) return null
  const half = q / 2
  const sinV = [0, 1, 0, -1][half]
  const cosV = [1, 0, -1, 0][half]
  return cRat(rat(name === 'sin' ? sinV : cosV))
}

function specialValue(name: string, v: Coef, fault?: ValueFault): Coef | null {
  switch (name) {
    case 'sin':
    case 'cos': {
      if (cIsZero(v) && fault === 'cos0') return cRat(name === 'sin' ? ONE : ZERO)
      return trig(name, piMultiple(v))
    }
    case 'tan':
      return trig('tan', piMultiple(v))
    case 'ln':
      if (v.p === 0 && ratSign(v.r) > 0 && ratAdd(v.r, rat(-1)).n === 0n) return fault === 'ln1' ? cRat(ONE) : C0
      return null
    case 'arctan':
      return cIsZero(v) ? C0 : v.p === 0 && (v.r.n === v.r.d || v.r.n === -v.r.d) ? cRat(rat(v.r.n === v.r.d ? 1 : -1, 4), 1) : null
    case 'arcsin':
    case 'sinh':
    case 'tanh':
    case 'arsinh':
    case 'artanh':
      return cIsZero(v) ? C0 : null
    case 'cosh':
      return cIsZero(v) ? cRat(ONE) : null
    default:
      return null
  }
}

// Ein Wert als Zahl, für Tests und Vergleiche
export const isExactZero = (c: Coef | null) => c !== null && isZero(c.r)
export const negOne = cRat(ratNeg(ONE))
