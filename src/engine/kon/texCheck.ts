import { expect } from 'vitest'

// Kleiner Rechner für gesetzte Formeln, nur für Tests (M15 Schritt 3a): Er prüft jede Gleichheit in Erklärungen und auf Karten unabhängig
// von der Engine. Einheiten (s, min, h) zählen nicht mit.

export const num = (tex: string) => Number(tex.replace(/\{,\}/g, '.').replace(/\\,/g, ''))

// Wert einer Formel aus Zahlen, +, −, ·, Brüchen und Klammern; null, wenn etwas anderes darin steht
export function valueOf(tex: string): number | null {
  const plain = tex.replace(/\\,\\text\{(?:s|min|h)\}/g, '').replace(/\{,\}/g, '.').replace(/\\,/g, '')
  const tokens = plain.match(/\d+(?:\.\d+)?|\\cdot|\\frac|[-+(){}]|\S/g) ?? []
  let at = 0
  let failed = false
  const take = (t: string) => {
    if (tokens[at++] !== t) failed = true
  }
  const inside = (open: string, close: string): number => {
    take(open)
    const x = sum()
    take(close)
    return x
  }
  function factor(): number {
    const t = tokens[at]
    if (t === '(') return inside('(', ')')
    at++
    if (t === '-') return -factor()
    if (t === '\\frac') {
      const top = inside('{', '}')
      return top / inside('{', '}')
    }
    if (t === undefined || !/^\d/.test(t)) failed = true
    return Number(t)
  }
  function product(): number {
    let x = factor()
    while (!failed && tokens[at] === '\\cdot') {
      at++
      x *= factor()
    }
    return x
  }
  function sum(): number {
    let x = product()
    while (!failed && (tokens[at] === '+' || tokens[at] === '-')) x += tokens[at++] === '+' ? product() : -product()
    return x
  }
  const x = sum()
  return failed || at < tokens.length ? null : x
}

const decimals = (tex: string) => /\{,\}(\d+)$/.exec(tex.replace(/\\,\\text\{(?:s|min|h)\}/g, '').trim())?.[1].length ?? 0

// alle Ketten „a = b ≈ c“ prüfen; Anzahl der geprüften Gleichheiten
export function checkEquations(latexes: readonly string[], context: string): number {
  let checked = 0
  for (const latex of latexes) {
    const parts = latex.split(/(=|\\approx)/)
    for (let i = 0; i + 2 < parts.length; i += 2) {
      const [a, b] = [valueOf(parts[i]), valueOf(parts[i + 2])]
      if (a === null || b === null) continue
      const slack = parts[i + 1] === '=' ? 1e-9 * Math.max(1, Math.abs(a)) : 0.5 * 10 ** -decimals(parts[i + 2]) + 1e-6
      expect(Math.abs(a - b), `${context}: ${parts.slice(i, i + 3).join('')}`).toBeLessThanOrEqual(slack)
      checked++
    }
  }
  return checked
}
export const formulasIn = (text: string) => [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1])
