import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { givenNumber, valueLatex } from '../motion.ts'
import { textChoices } from './gleichfoermig.ts'

// Zeit aus einer quadratischen Gleichung (M10 Schritt 2a-3): beim Wurf von einer Höhe (z(t) = z₁) und beim Bremsen oder
// Beschleunigen bis zu einem Ort (s = v₀ t + ½ a t²). Gemeinsam: Gleichung a t² + b t + c = 0 mit Zahlen in SI-Einheiten,
// Lösungsformel, dann die sinnvolle Lösung. Typische Fehler beim Lösen: nur durch a statt durch 2a geteilt (beide Lösungen
// doppelt), Minus vor b vergessen (beide mit falschem Vorzeichen).

const T = String.raw

// Lösungen von a t² + b t + c = 0, größere zuerst; null ohne reelle Lösung
export function quadRoots(a: number, b: number, c: number): readonly [number, number] | null {
  const d = b * b - 4 * a * c
  if (!(d >= 0) || Math.abs(a) < 1e-12) return null
  const r1 = (-b + Math.sqrt(d)) / (2 * a)
  const r2 = (-b - Math.sqrt(d)) / (2 * a)
  return r1 >= r2 ? [r1, r2] : [r2, r1]
}

// Lösungen mit den typischen Fehlern beim Lösen (größere zuerst)
export const QUAD_SLIPS: readonly { readonly rule: string; readonly roots: (r: readonly [number, number]) => readonly [number, number] }[] = [
  { rule: 'phys-quad-nenner', roots: ([r1, r2]) => [2 * r1, 2 * r2] },
  { rule: 'phys-quad-minus-b', roots: ([r1, r2]) => [-r2, -r1] },
]

// Zahl in einer Gleichung: höchstens drei Nachkommastellen bzw. drei gültige Ziffern (4,905; 13,9; 0,25)
export function coefLatex(x: number): string {
  const abs = Math.abs(x)
  if (Math.abs(abs * 1000 - Math.round(abs * 1000)) < 1e-9 && abs < 1000) return givenNumber(abs, 3)
  return valueLatex(abs)
}

// Summe von Gliedern mit Vorzeichen: „25 + 8\,t - 4{,}905\,t^2“ (Glieder mit 0 fallen weg, das erste ohne Plus)
export function termsLatex(terms: readonly { readonly coef: number; readonly power: 0 | 1 | 2 }[], v = 't'): string {
  const parts = terms.filter((x) => Math.abs(x.coef) > 1e-12)
  if (parts.length === 0) return '0'
  return parts
    .map((x, i) => {
      const body = x.power === 0 ? coefLatex(x.coef) : `${coefLatex(x.coef)}\\,${v}${x.power === 2 ? '^2' : ''}`
      if (i === 0) return x.coef < 0 ? `-${body}` : body
      return x.coef < 0 ? ` - ${body}` : ` + ${body}`
    })
    .join('')
}

const pairLatex = (r: readonly [number, number], v: string) => T`$${v}_1 \approx ${valueLatex(r[0])}\,\mathrm{s}$ und $${v}_2 \approx ${valueLatex(r[1])}\,\mathrm{s}$`

// Schritt „Lösungen“: die Gleichung a t² + b t + c = 0 (gerechnet mit den genauen Zahlen) mit der Lösungsformel lösen
export function rootsStep(rng: Rng, opts: { readonly a: number; readonly b: number; readonly c: number; readonly v: string; readonly focus: string | undefined; readonly card: string }): { step: GuidedStep; roots: readonly [number, number] } | null {
  const { a, b, c, v, focus, card } = opts
  const roots = quadRoots(a, b, c)
  if (!roots) return null
  const right = pairLatex(roots, v)
  const wrong = QUAD_SLIPS.map((s) => ({ rule: s.rule, content: pairLatex(s.roots(roots), v) })).filter((w) => w.content !== right)
  const formula = T`${v}_{1,2} = \frac{-b \pm \sqrt{b^2 - 4\,a\,c}}{2\,a}`
  return {
    roots,
    step: {
      id: 'loesungen',
      title: 'Quadratische Gleichung lösen',
      question: T`Löse $${termsLatex([
        { coef: a, power: 2 },
        { coef: b, power: 1 },
        { coef: c, power: 0 },
      ], v)} = 0$ mit der Lösungsformel. Welche Lösungen hat sie?`,
      choices: textChoices(rng, right, wrong, focus),
      hint: T`Lies $a$, $b$ und $c$ mit ihren Vorzeichen ab und setze sie in $${formula}$ ein. Probe: Eine Lösung eingesetzt muss $0$ ergeben.`,
      explanation: {
        detailed: T`Mit $a = ${a < 0 ? '-' : ''}${coefLatex(a)}$, $b = ${b < 0 ? '-' : ''}${coefLatex(b)}$ und $c = ${c < 0 ? '-' : ''}${coefLatex(c)}$ in $${formula}$: ${right}.`,
        short: right,
      },
      established: T`${v}_1 \approx ${valueLatex(roots[0])}\,\mathrm{s},\ ${v}_2 \approx ${valueLatex(roots[1])}\,\mathrm{s}`,
      cards: [card],
    },
  }
}
