import { expect } from 'vitest'

// Kleiner Rechner für gesetzte Formeln, nur für Tests (M15 Schritt 3a): Er prüft jede Gleichheit in Erklärungen und auf Karten unabhängig
// von der Engine. Einheiten (s, min, h, mm, N, N/mm², kJ, kg, Grad) zählen nicht mit, Prozent sind Hundertstel. Seit Schritt 8 auch ln, lg, e hoch,
// die Kreiszahl und Beträge.

export const num = (tex: string) => Number(tex.replace(/\{,\}/g, '.').replace(/\\,/g, ''))

const UNITS = /\\,\\text\{(?:s|min|h|mm|N|kN|kg|kJ|N\/mm)\}(?:\^[23])?|\^\\circ/g

// Wert einer Formel aus Zahlen, +, −, ·, Brüchen, Wurzeln, Hochzahlen, Logarithmen und Klammern; null, wenn etwas anderes darin steht
export function valueOf(tex: string): number | null {
  const plain = tex.replace(UNITS, '').replace(/\{,\}/g, '.').replace(/\\,/g, '')
  const tokens = plain.match(/\d+(?:\.\d+)?|\\cdot|\\frac|\\sqrt|\\ln|\\lg|\\pi|\\lvert|\\rvert|\\%|[-+(){}^e]|\S/g) ?? []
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
    if (tokens[at] === '-') {
      at++
      return -factor()
    }
    let x = plainFactor()
    while (!failed && (tokens[at] === '^' || tokens[at] === '\\%')) x = tokens[at++] === '^' ? x ** (tokens[at] === '{' ? inside('{', '}') : plainFactor()) : x / 100
    return x
  }
  function plainFactor(): number {
    const t = tokens[at]
    if (t === '(') return inside('(', ')')
    at++
    if (t === '\\sqrt') return Math.sqrt(inside('{', '}'))
    if (t === '\\ln') return Math.log(factor())
    if (t === '\\lg') return Math.log10(factor())
    if (t === '\\pi') return Math.PI
    if (t === 'e') return Math.E
    if (t === '\\lvert') {
      const x = sum()
      take('\\rvert')
      return Math.abs(x)
    }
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

// Stellen nach dem Komma; bei Prozent zwei mehr
function decimals(tex: string): number {
  const bare = tex.replace(UNITS, '').trim()
  const percent = /\\,\\%$/.test(bare)
  return (/\{,\}(\d+)$/.exec(bare.replace(/\\,\\%$/, ''))?.[1].length ?? 0) + (percent ? 2 : 0)
}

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
