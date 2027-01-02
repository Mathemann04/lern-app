import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedTaskBase } from '../guided/types.ts'
import type { Rng } from '../random/rng.ts'
import { rat } from '../rational.ts'
import { mechErrorRule } from './errorRules.ts'
import type { MechAnswer } from './free.ts'
import { type Truss, type TrussLoad, type TrussSolution, type TrussUnit, forceTex, ratForce, rodsAt } from './truss.ts'
import type { TrussFigure } from './trussFigure.ts'
import { ROMAN } from './trussShapes.ts'

// Gemeinsame Teile der drei Bausteine der Tätigkeit „Fachwerke“ (M11 Schritt 5a)

export const T = String.raw

export const CARD_FACHWERK = 'tm-fachwerk'
export const CARD_BEWEGLICH = 'tm-fachwerk-beweglich'
export const CARD_NULLSTAB = 'tm-nullstab'
export const CARD_KNOTEN = 'tm-knotenpunkt'
export const CARD_LAST = 'tm-fachwerk-last'

export type TrussTask = GuidedTaskBase & {
  readonly statics: TrussFigure
  readonly resultStatics: TrussFigure
  readonly truss: Truss
  readonly loads: readonly TrussLoad[]
  readonly solution: TrussSolution | null
  readonly unit: TrussUnit
  // für den freien Modus (nur Knotenpunktverfahren)
  readonly answers: readonly MechAnswer[]
  readonly freeInstruction?: string
  readonly blocks: readonly string[]
  readonly form: string
}

export type Cand = { readonly content: string; readonly rule: string; readonly why?: Explanation }

export const choice = (id: string, content: string, correct: boolean, rule?: string, why?: Explanation): Choice =>
  rule ? { id, content, correct, errorRuleId: rule, whyWrong: why ?? mechErrorRule(rule).why } : { id, content, correct }

// richtige Antwort und bis zu drei falsche mit verschiedenem Inhalt; null, wenn weniger als zwei falsche zusammenkommen
export function options(rng: Rng, right: string, cands: readonly Cand[], max = 3, min = 2): Choice[] | null {
  const seen = new Set([right])
  const wrongs: Cand[] = []
  for (const c of cands) {
    if (seen.has(c.content) || wrongs.length >= max) continue
    seen.add(c.content)
    wrongs.push(c)
  }
  if (wrongs.length < min) return null
  return rng.shuffle([choice('richtig', right, true), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.rule, w.why))])
}

export const list = (names: readonly string[]): string => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`)
export const nodeName = (n: number) => ROMAN[n]
export const rodNames = (rods: readonly number[]) => list([...rods].sort((a, b) => a - b).map((r) => `${r + 1}`))
export const stabTex = (rod: number) => `S_{${rod + 1}}`

// Lasten, wie sie im Bild heißen: in kN als F bzw. F_1 mit Wert in der Aufgabe, mit Buchstaben als Vielfaches von F
export function loadNames(loads: readonly TrussLoad[], unit: TrussUnit): string[] {
  return loads.map((l, i) => {
    if (unit === 'kN') return loads.length === 1 ? 'F' : `F_${i + 1}`
    return forceTex(ratForce(magnitude(l)), 'F')
  })
}
export const magnitude = (l: TrussLoad) => {
  const v = l.fx.n === 0n ? l.fy : l.fx
  return v.n < 0n ? rat(-v.n, v.d) : v
}
export const loadValues = (loads: readonly TrussLoad[], names: readonly string[]) => loads.map((l, i) => `$${names[i]} = ${forceTex(ratForce(magnitude(l)), 'kN')}$`)

// Lasten für die Form: Knoten und Richtung, ohne Beträge
export const loadKey = (loads: readonly TrussLoad[]) => loads.map((l) => `${l.node}${l.fy.n < 0n ? 'd' : l.fy.n > 0n ? 'u' : l.fx.n > 0n ? 'r' : 'l'}`).join(',')

// Richtung einer Last, die keinen Stab verdeckt: nach unten, nach oben, nach rechts oder links; bevorzugt nach unten
export function freeDirections(t: Truss, node: number): ('d' | 'u' | 'l' | 'r')[] {
  const dirs = rodsAt(t, node).map((r) => {
    const [a, b] = t.rods[r]
    const p = t.nodes[node]
    const q = t.nodes[a === node ? b : a]
    return { x: q.x - p.x, y: q.y - p.y }
  })
  const along = (x: number, y: number) => dirs.some((d) => d.x * y - d.y * x === 0 && d.x * x + d.y * y > 0)
  // Ein Pfeil darf auf den Knoten zeigen (dann ist die Seite davor frei) oder von ihm weg (Seite dahinter)
  const ok = (x: number, y: number) => !along(x, y) || !along(-x, -y)
  const out: ('d' | 'u' | 'l' | 'r')[] = []
  if (ok(0, -1)) out.push('d')
  if (ok(0, 1)) out.push('u')
  if (ok(1, 0)) out.push('r')
  if (ok(-1, 0)) out.push('l')
  return out
}

export const SHARED_NOTE = 'Alle Stabkräfte sind als Zug angesetzt: Plus heißt Zug, minus heißt Druck. Längen in m.'
