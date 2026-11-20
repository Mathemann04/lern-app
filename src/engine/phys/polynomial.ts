import { coefLatex } from './generators/quadratic.ts'

// Bewegungsfunktionen als Polynome in t (M10 Schritt 2b-3, docs/PHYSIK.md „Ortsfunktion als Polynom“ und „Geschwindigkeit als
// Funktion“): Beiwerte als Liste, Index = Hochzahl ([2, 4, -3, 0.5] ist 0,5 t³ − 3 t² + 4 t + 2). Ableiten, Integrieren mit
// Startwert, Werte, Schreibweise; dazu die typischen Fehler beim Ableiten und Integrieren als falsch umgeformte Polynome.

const T = String.raw

export type Poly = readonly number[]

// Wert zur Zeit t
export const polyAt = (p: Poly, t: number) => p.reduce((sum, c, k) => sum + c * t ** k, 0)

// Ableitung: c tⁿ → n c tⁿ⁻¹
export const derivePoly = (p: Poly): number[] => (p.length <= 1 ? [0] : p.slice(1).map((c, k) => c * (k + 1)))

// Stammfunktion mit Startwert c0 (Wert bei t = 0): c tⁿ → c/(n + 1) tⁿ⁺¹
export const integratePoly = (p: Poly, c0: number): number[] => [c0, ...p.map((c, k) => c / (k + 1))]

// Grad (höchste Hochzahl mit Beiwert ≠ 0), für das Nullpolynom 0
export function degreeOf(p: Poly): number {
  for (let k = p.length - 1; k > 0; k--) if (Math.abs(p[k]) > 1e-12) return k
  return 0
}

// ---------------------------------------------------------------- typische Fehler

// Ableiten: die Hochzahl nicht als Faktor davorgeschrieben (c tⁿ → c tⁿ⁻¹)
export const deriveNoFactor = (p: Poly): number[] => (p.length <= 1 ? [0] : p.slice(1))
// Ableiten: Faktor davor, aber die Hochzahl nicht verringert (c tⁿ → n c tⁿ); der Startwert fällt weg
export const deriveKeepPower = (p: Poly): number[] => p.map((c, k) => c * k)
// Ableiten: der Startwert bleibt stehen (die Konstante wird nicht zu 0)
export const deriveKeepConst = (p: Poly): number[] => {
  const d = derivePoly(p)
  return [d[0] + (p[0] ?? 0), ...d.slice(1)]
}
// Integrieren: Hochzahl erhöht, aber nicht durch die neue Hochzahl geteilt (c tⁿ → c tⁿ⁺¹)
export const integrateNoDivide = (p: Poly, c0: number): number[] => [c0, ...p]

// Hat das Polynom nur Beiwerte mit höchstens drei Nachkommastellen (sonst ist es als falsche Antwort unschön)?
export const nicePoly = (p: Poly) => p.every((c) => Math.abs(c * 1000 - Math.round(c * 1000)) < 1e-6)

// ---------------------------------------------------------------- Schreibweise

// „0{,}5\,t^3 - 3\,t^2 + 4\,t + 2“ (höchste Hochzahl zuerst, Glieder mit 0 fallen weg, Beiwert 1 ohne Zahl)
export function polyLatex(p: Poly, v = 't'): string {
  const parts: string[] = []
  for (let k = p.length - 1; k >= 0; k--) {
    const c = p[k]
    if (Math.abs(c) < 1e-12) continue
    const abs = Math.abs(c)
    const power = k === 0 ? '' : k === 1 ? v : `${v}^${k}`
    const body = k === 0 ? coefLatex(abs) : Math.abs(abs - 1) < 1e-12 ? power : T`${coefLatex(abs)}\,${power}`
    parts.push(parts.length === 0 ? (c < 0 ? `-${body}` : body) : c < 0 ? ` - ${body}` : ` + ${body}`)
  }
  return parts.length === 0 ? '0' : parts.join('')
}

// Funktion mit Namen: „x(t) = …“
export const fnLatex = (name: string, p: Poly, v = 't') => T`${name}(${v}) = ${polyLatex(p, v)}`

// Einsetzen ausgeschrieben: „0{,}5 \cdot 3^3 - 3 \cdot 3^2 + 4 \cdot 3 + 2“ (Zahl t mit Komma, ohne Einheit)
export function substLatex(p: Poly, t: number): string {
  const tt = coefLatex(t)
  // Kommazahlen in der Potenz mit Klammer: (1,5)³
  const base = Number.isInteger(t) ? tt : `(${tt})`
  const parts: string[] = []
  for (let k = p.length - 1; k >= 0; k--) {
    const c = p[k]
    if (Math.abs(c) < 1e-12) continue
    const abs = Math.abs(c)
    const power = k === 0 ? '' : k === 1 ? tt : `${base}^${k}`
    const body = k === 0 ? coefLatex(abs) : Math.abs(abs - 1) < 1e-12 ? power : T`${coefLatex(abs)} \cdot ${power}`
    parts.push(parts.length === 0 ? (c < 0 ? `-${body}` : body) : c < 0 ? ` - ${body}` : ` + ${body}`)
  }
  return parts.length === 0 ? '0' : parts.join('')
}
