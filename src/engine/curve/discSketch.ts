import type { GraphView, Pt } from '../analysis/graph.ts'
import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep } from '../guided/types.ts'
import type { Rng } from '../random/rng.ts'
import { CURVE_CARD, curveErrorRule } from './curveErrorRules.ts'
import { type EdgeAt, type LimV, AT_LATEX, limLatex, limValueLatex } from './discEdges.ts'
import { type DCrit, type DFn, qeLatex, xLatex, xNum } from './discFns.ts'
import { VISIBLE_SHARE, blend } from './sketchChoice.ts'
import { evNumber, listText } from './tangentFns.ts'

// Skizze wählen bei der Kurvendiskussion mit e und ln (M13 Schritt 8b-2b, docs/PLAN-M13.md „Skizze wählen bei e und ln: so gebaut“):
// vier Skizzen im selben Ausschnitt, eine ist der Graph von f, drei zeigen je einen typischen Fehler. Jede falsche Skizze ist selbst
// ein stimmiger Graph mit denselben Nullstellen; nur ein Merkmal ist falsch, dazu kommt, was daraus folgt:
// - mirror: überall auf der falschen Seite der x-Achse (−f; Hoch- und Tiefpunkte vertauscht)
// - order: an einer Nullstelle berührt statt durchgeht (oder umgekehrt); dahinter (side) liegt die Kurve auf der anderen Seite der
//   x-Achse, auch am Rand. Nur in der Umgebung eps der Stelle anders gerechnet (Faktor s(t) bzw. 1/s(t) wie in sketchChoice.ts)
// - edge: an einem Rand gegen einen falschen Grenzwert aus den typischen Fehlern beim Randverhalten (discEdges.ts, faults). Bis zur
//   äußersten Stelle (Nullstelle, Hoch- oder Tiefpunkt, Lücke) und etwas dahinter (bis from) genau f, dann ohne Knick (gleicher Wert,
//   gleiche Steigung) ein Schwanz w mit dem falschen Grenzwert. Weil f hinter der äußersten Stelle direkt auf seinen Grenzwert zuläuft, muss die
//   Kurve dafür meist einmal umkehren: Ein Hoch- oder Tiefpunkt kommt dazu (so zeichnet man, wenn man die berechneten Punkte
//   verbindet und dann zum falschen Grenzwert läuft). Nur ohne neue Nullstelle (Grenzwert auf derselben Seite der x-Achse).
// Hier stehen die Daten; Kurve und Bild rechnet discChoiceFigure erst beim Zeigen.

type Rule = string
export type DiscSketchVariant =
  | { readonly kind: 'right' }
  | { readonly kind: 'mirror'; readonly rule: 'unt-disk-sketch-sign' }
  // at: Nullstelle, order: ihre richtige Ordnung, side: −1 links, 1 rechts davon auf der anderen Seite der x-Achse
  | { readonly kind: 'order'; readonly rule: 'unt-disk-sketch-order'; readonly at: number; readonly order: number; readonly side: 1 | -1; readonly eps: number }
  // end: −1 linker Rand (x → −∞ bzw. 0⁺), 1 rechter (x → ∞); value: falscher Grenzwert; ab from der Schwanz mit start = f(from),
  // slope = Steigung von f dort nach außen; scale: Form des Schwanzes (tail); to: bis dorthin biegt er ab (dicht gezeichnet)
  | {
      readonly kind: 'edge'
      readonly rule: Rule
      readonly end: 1 | -1
      readonly value: LimV
      readonly from: number
      readonly to: number
      readonly start: number
      readonly slope: number
      readonly scale: number
    }
export type DiscSketchWrong = Exclude<DiscSketchVariant, { kind: 'right' }>
// Skizze als Antwort: Funktion, gemeinsamer Ausschnitt aller vier Skizzen, Art der Skizze
export type DiscSketch = { readonly disc: DFn; readonly view: GraphView; readonly variant: DiscSketchVariant }
export const isDiscSketch = (s: object): s is DiscSketch => 'disc' in s

// Fehler der Skizzen (curveErrorRules.ts); die falschen Grenzwerte tragen die Fehler des Randverhaltens (unt-disk-lim-…)
export const DISC_SKETCH_RULES = ['unt-disk-sketch-sign', 'unt-disk-sketch-order'] as const

const sgn = (v: number): 1 | -1 => (v > 0 ? 1 : -1)
const inDomain = (fn: DFn, x: number) => (fn.domain === 'R' || x > 0) && !(fn.domain === 'pos1' && x === 1)

// Stellen, an denen etwas passiert: Nullstellen, Hoch-, Tief- und Sattelpunkte, Lücke bei 1
const featureXs = (fn: DFn): number[] => [...(fn.zeros ?? []).map((z) => xNum(z.x)), ...fn.crit.map((c) => xNum(c.x)), ...(fn.domain === 'pos1' ? [1] : [])]

// ---------------------------------------------------------------- Ausschnitt

// Gemeinsamer Ausschnitt: alle Stellen mit Rand (bei ln etwas Platz links der y-Achse für Kringel und Asymptote), die Höhe aus den
// Hoch- und Tiefpunkten und den Werten im Ausschnitt (ohne Ausreißer), symmetrisch, damit auch die gespiegelte Kurve hineinpasst
export function discSketchView(fn: DFn): GraphView {
  const xs = featureXs(fn)
  let x0: number
  let x1: number
  if (fn.domain === 'R') {
    x0 = Math.min(0, ...xs) - 2.5
    x1 = Math.max(0, ...xs) + 2.5
    if (x1 - x0 < 6) {
      const mid = (x0 + x1) / 2
      x0 = mid - 3
      x1 = mid + 3
    }
  } else {
    // bei x/ln x weiter nach rechts: Hinter dem Tiefpunkt steigt f so langsam, dass eine Umkehr sonst nicht zu sehen wäre
    x1 = Math.max(3, (fn.domain === 'pos1' ? 2.6 : 1.6) * Math.max(1, ...xs))
    x0 = -0.06 * x1
  }
  const ys = [0, ...fn.crit.map((c) => evNumber(c.y))]
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)]
  const span = Math.max(1, hi - lo)
  const values = Array.from({ length: 241 }, (_, i) => x0 + ((x1 - x0) * i) / 240)
    .filter((x) => inDomain(fn, x))
    .map((x) => fn.value(x))
    .filter((y) => Number.isFinite(y))
    .sort((a, b) => a - b)
  const q = (t: number) => values[Math.min(values.length - 1, Math.max(0, Math.round(t * (values.length - 1))))] ?? 0
  const clamp = (v: number) => Math.min(hi + span, Math.max(lo - span, v))
  const pad = Math.max(0.3, 0.2 * span)
  const wide = Math.max(Math.abs(Math.min(lo, clamp(q(0.1)))), Math.abs(Math.max(hi, clamp(q(0.9))))) + pad
  // flache Hoch- und Tiefpunkte (Höhe weit unter 1) sollen zu sehen sein: der höchste dann etwa auf halber Höhe (Fund der unabhängigen
  // Prüfung: bei (x − 1)e^{−2x} lag H nur gut 1 Pixel über der Achse)
  const top = Math.max(0, ...ys.map(Math.abs))
  const base = top > 0 ? Math.min(wide, top / 0.45) : wide
  // falsche endliche Grenzwerte (z. B. ∞/∞ als 1 gerechnet) sollen mit ihrer Asymptote ins Bild passen, wenn die Kurve dabei nicht zu
  // klein wird
  const wrongs = [fn.edges.left, fn.edges.right].flatMap((e) => e.faults.map((f) => Math.abs(f.value))).filter((v) => Number.isFinite(v) && v > 0 && v <= 5 * base)
  const Y = Math.max(base, ...wrongs.map((v) => v / 0.8))
  return { x0, x1, y0: -Y, y1: Y }
}

// Stützstellen im Ausschnitt (bei ln dicht an 0)
function viewXs(fn: DFn, view: GraphView, n = 400): number[] {
  const W = view.x1 - view.x0
  const xs = Array.from({ length: n + 1 }, (_, i) => view.x0 + (W * i) / n)
  if (fn.domain !== 'R') for (let k = 1; k <= 60; k++) xs.push(view.x1 * Math.pow(10, -k / 10))
  return xs.filter((x) => inDomain(fn, x)).sort((a, b) => a - b)
}

// ---------------------------------------------------------------- Rand

type EndGeo = {
  // äußerste Stelle, Rand (Bildrand bzw. 0), Richtung nach außen, Abstand, Rand bei 0⁺, Vorzeichen von f dazwischen
  readonly last: number
  readonly edge: number
  readonly dir: 1 | -1
  readonly span: number
  readonly atZero: boolean
  readonly sigma: 1 | -1
}
function endGeo(fn: DFn, view: GraphView, end: 1 | -1): EndGeo | null {
  const xs = featureXs(fn)
  if (xs.length === 0) return null
  const atZero = end < 0 && fn.domain !== 'R'
  const last = end > 0 ? Math.max(...xs) : Math.min(...xs)
  const edge = end > 0 ? view.x1 : atZero ? 0 : view.x0
  const span = Math.abs(edge - last)
  if (!(span > 0) || Math.sign(edge - last) !== end) return null
  const probe = fn.value(last + end * 0.5 * span)
  if (!Number.isFinite(probe) || probe === 0) return null
  return { last, edge, dir: end, span, atZero, sigma: sgn(probe) }
}

// Schwanz mit dem falschen Grenzwert ab from, d = Abstand nach außen; Wert und Steigung bei from wie f (kein Knick):
// - ±∞ an x → ±∞: start + slope·d + K·d² (K = scale, Vorzeichen des Grenzwerts)
// - ±∞ an 0⁺: start + slope·d + K·u(x) mit u = 1/x − 1/from − d/from² (u und u′ bei from 0, u → ∞ für x → 0⁺)
// - endlicher Wert V an x → ±∞: V + (A + (slope + λA)·d)·e^{−λd} mit A = start − V, λ = scale
// - endlicher Wert V an 0⁺ (Kringel): V + A·t^p·e^{q(1 − t)} mit t = x/from, p = scale, q = p − r, r = −slope·from/A; nie auf der
//   anderen Seite von V
function tail(fn: DFn, v: Extract<DiscSketchVariant, { kind: 'edge' }>, x: number): number {
  const atZero = v.end < 0 && fn.domain !== 'R'
  const d = (x - v.from) * v.end
  if (!Number.isFinite(v.value)) {
    const s = Math.sign(v.value)
    if (atZero) return v.start + v.slope * d + s * v.scale * (1 / x - 1 / v.from - d / v.from ** 2)
    return v.start + v.slope * d + s * v.scale * d * d
  }
  const A = v.start - v.value
  if (atZero) {
    const t = x / v.from
    const q = v.scale + (v.slope * v.from) / A
    return v.value + A * Math.pow(t, v.scale) * Math.exp(q * (1 - t))
  }
  return v.value + (A + (v.slope + v.scale * A) * d) * Math.exp(-v.scale * d)
}

// Wert der Skizze an der Stelle x (Kommazahlen); außerhalb von D_f und an der Lücke nicht endlich
export function discSketchValue(fn: DFn, v: DiscSketchVariant, x: number): number {
  if (!inDomain(fn, x)) return Number.NaN
  switch (v.kind) {
    case 'right':
      return fn.value(x)
    case 'mirror':
      return -fn.value(x)
    case 'order': {
      if (Math.abs(x - v.at) < 1e-12) return 0
      // auf der Seite, die bleibt, ist s · keep = 1; ungerade Ordnung um 1 erhöht (· s), gerade um 1 verringert (/ s)
      const s = blend((x - v.at) / v.eps)
      const keep = -v.side
      const f = fn.value(x)
      return v.order % 2 === 1 ? f * s * keep : (f / s) * keep
    }
    case 'edge':
      return (x - v.from) * v.end <= 0 ? fn.value(x) : tail(fn, v, x)
  }
}

// Eine neue Umkehr liegt mindestens so tief (Anteil der halben Höhe) und so weit zur Seite (Anteil der Breite) von der äußersten Stelle
const TURN_DEPTH = 0.08
const TURN_GAP = 0.04
// Wo der Schwanz beginnt (Anteile des Abstands von der äußersten Stelle zum Rand): nah dran, wenn f dort noch gut im Bild ist
const FROM_SHARES = [0.2, 0.13, 0.08, 0.05, 0.03, 0.3, 0.42, 0.55]

// Formen des Schwanzes zum Ausprobieren, von sanft nach scharf (die erste, die alle Bedingungen erfüllt, gilt)
function tailScales(value: LimV, start: number, slope: number, from: number, geo: EndGeo, Y: number): number[] {
  const grow = (k0: number, n: number, f = 1.5) => Array.from({ length: n }, (_, k) => k0 * Math.pow(f, k))
  const D = Math.abs(geo.edge - from)
  if (!Number.isFinite(value)) {
    const s = Math.sign(value)
    if (geo.atZero) {
      // bei x = from/4 schon 1,3-mal so hoch wie das halbe Bild (u(from/4) = 2,25/from)
      const need = (1.3 * Y - s * start - s * slope * 0.75 * from) / (2.25 / from)
      return grow(Math.max(need, 1e-6 * Y * from), 12)
    }
    // am Bildrand 1,3-mal so hoch wie das halbe Bild; kehrt die Kurve um, darf sie die x-Achse nicht erreichen
    const need = (1.3 * Y - s * start - s * slope * D) / (D * D)
    const noZero = s * slope < 0 ? (slope * slope) / (4 * Math.abs(start)) : 0
    return grow(Math.max(need, 1.3 * noZero, (1e-6 * Y) / (D * D)), 12)
  }
  const A = start - value
  if (geo.atZero) return grow(1, 14)
  // λ: mindestens so groß, dass die Kurve nicht über den Grenzwert hinausschießt (A + (slope + λA)·d behält das Vorzeichen von A)
  const lam0 = Math.max(0.5 / D, A !== 0 && -slope / A > 0 ? (-1.05 * slope) / A : 0)
  return grow(lam0, 16)
}

// Richtungswechsel einer Folge von Werten (Stellen, an denen die Kurve umkehrt), sehr kleine Schritte zählen nicht
function turnsOf(ys: readonly number[]): number[] {
  const out: number[] = []
  let dir = 0
  for (let i = 1; i < ys.length; i++) {
    const d = ys[i] - ys[i - 1]
    if (Math.abs(d) <= 1e-12 * Math.max(1, Math.abs(ys[i]))) continue
    const s = Math.sign(d)
    if (dir !== 0 && s !== dir) out.push(i - 1)
    dir = s
  }
  return out
}

// Richtung von f hinter der äußersten Stelle und des Schwanzes (beide in Richtung wachsender x)
function edgeDirs(fn: DFn, v: Extract<DiscSketchVariant, { kind: 'edge' }>): { readonly f: number; readonly w: number } {
  const f = Math.sign(fn.dValue(v.from))
  const toward = Number.isFinite(v.value) ? Math.sign(v.value - v.start) : Math.sign(v.value)
  return { f, w: v.end > 0 ? toward : -toward }
}

function edgeOk(fn: DFn, view: GraphView, geo: EndGeo, v: Extract<DiscSketchVariant, { kind: 'edge' }>): boolean {
  const Y = view.y1
  const g = (x: number) => discSketchValue(fn, v, x)
  const { last, edge, dir, span, atZero, sigma } = geo
  // zwischen der äußersten Stelle und dem Rand auf der Seite von f, ohne neue Nullstelle, auch weit draußen (bis zum 10⁴-Fachen der
  // Bildbreite bzw. bis 10⁻¹⁰ · from)
  const inner = Array.from({ length: 401 }, (_, i) => last + dir * span * (0.01 + (0.985 * i) / 400))
  if (atZero) for (let k = 1; k <= 40; k++) inner.push(0.015 * last * Math.pow(10, -k / 4))
  inner.sort((a, b) => a - b)
  const ys = inner.map(g)
  if (ys.some((y) => !Number.isFinite(y) || sigma * y <= 0)) return false
  const W = view.x1 - view.x0
  const far = atZero ? [] : Array.from({ length: 40 }, (_, k) => edge + dir * W * (Math.pow(10, (k + 1) / 10) - 1))
  if (far.some((x) => Number.isNaN(g(x)) || sigma * g(x) < 0)) return false
  // höchstens einmal umkehren, und nur so, wie die Beschreibung es sagt; die Umkehr liegt im Bild
  const turns = turnsOf(ys)
  const dirs = edgeDirs(fn, v)
  if (turns.length !== (dirs.f !== 0 && dirs.w !== 0 && dirs.f !== dirs.w ? 1 : 0)) return false
  if (turns.some((i) => Math.abs(ys[i]) > 0.92 * Y)) return false
  // die Umkehr ist im Bild zu sehen: weit genug weg von der äußersten Stelle (in der Höhe und zur Seite), danach geht es deutlich in
  // die andere Richtung (sonst sähe man statt Hoch- und Tiefpunkt nur eine flache Stelle; Fund der unabhängigen Prüfung)
  if (turns.length === 1) {
    const i = turns[0]
    const clip = (y: number) => Math.max(-Y, Math.min(Y, y))
    const atPole = fn.domain === 'pos1' && last === 1
    if (!atPole && (Math.abs(clip(ys[i]) - clip(fn.value(last))) < TURN_DEPTH * Y || Math.abs(inner[i] - last) < TURN_GAP * W)) return false
    const after = ys.filter((_, k) => (inner[k] - inner[i]) * dir > 0)
    if (!after.some((y) => Math.abs(clip(y) - clip(ys[i])) >= TURN_DEPTH * Y)) return false
  }
  if (Number.isFinite(v.value)) {
    // endlich: ganz im Bild, am Rand nah am Grenzwert
    if (ys.some((y, i) => Math.abs(y) > 0.92 * Y && (inner[i] - v.from) * dir > 0)) return false
    const near = atZero ? g(0.002 * v.from) : g(edge)
    if (Math.abs(near - v.value) > 0.08 * Y) return false
  } else if (Math.abs(atZero ? g(v.from / 4) : g(edge)) < Y) return false
  return differs(fn, view, v)
}

// deutlich anders als f: im Ausschnitt irgendwo um VISIBLE_SHARE der halben Höhe (Werte auf das Bild begrenzt)
function differs(fn: DFn, view: GraphView, v: DiscSketchVariant): boolean {
  const Y = view.y1
  const clip = (y: number) => Math.max(-Y, Math.min(Y, y))
  return viewXs(fn, view).some((x) => {
    const [a, b] = [discSketchValue(fn, v, x), fn.value(x)]
    return Number.isFinite(a) && Number.isFinite(b) && Math.abs(clip(a) - clip(b)) >= VISIBLE_SHARE * Y
  })
}

function edgeVariant(fn: DFn, view: GraphView, end: 1 | -1, value: LimV, rule: Rule): Extract<DiscSketchVariant, { kind: 'edge' }> | null {
  const geo = endGeo(fn, view, end)
  if (!geo) return null
  const Y = view.y1
  // auf der anderen Seite der x-Achse hieße das eine Nullstelle mehr
  if (value !== 0 && Math.sign(value) !== geo.sigma) return null
  if (Number.isFinite(value) && Math.abs(value) > 0.85 * Y) return null
  for (const a of FROM_SHARES) {
    const from = geo.last + geo.dir * a * geo.span
    const start = fn.value(from)
    const slope = geo.dir * fn.dValue(from)
    if (!(Math.abs(start) <= 0.8 * Y) || sgn(start) !== geo.sigma || !Number.isFinite(slope)) continue
    const to = from + geo.dir * 0.6 * (1 - a) * geo.span
    for (const scale of tailScales(value, start, slope, from, geo, Y)) {
      if (!(scale > 0) || !Number.isFinite(scale)) continue
      const v = { kind: 'edge', rule, end, value, from, to, start, slope, scale } as const
      if (edgeOk(fn, view, geo, v)) return v
    }
  }
  return null
}

// ---------------------------------------------------------------- falsche Skizzen

// Alle falschen Skizzen, die stimmig und deutlich anders sind
export function discSketchCandidates(fn: DFn, view: GraphView = discSketchView(fn)): DiscSketchWrong[] {
  const Y = view.y1
  const xs = viewXs(fn, view)
  const shows = (x: number) => {
    const y = Math.abs(fn.value(x))
    return y >= VISIBLE_SHARE * Y && y <= 0.95 * Y
  }
  const out: DiscSketchWrong[] = []
  if (xs.some(shows)) out.push({ kind: 'mirror', rule: 'unt-disk-sketch-sign' })
  // an der äußersten Nullstelle links bzw. rechts die falsche Ordnung: dahinter deutlich anders (eps groß genug, dass das Berühren rund
  // aussieht, aber weit weg von den Nachbarstellen)
  const zs = [...(fn.zeros ?? [])].sort((a, b) => xNum(a.x) - xNum(b.x))
  const marks = [...featureXs(fn), ...(fn.domain === 'R' ? [] : [0])]
  zs.forEach((z, k) => {
    const at = xNum(z.x)
    const gaps = marks.filter((b) => Math.abs(b - at) > 1e-9).map((b) => Math.abs(b - at))
    const eps = Math.min(0.45 * Math.min(...gaps, Infinity), 0.1 * (view.x1 - view.x0))
    for (const side of [-1, 1] as const) {
      if ((side < 0 && k > 0) || (side > 0 && k < zs.length - 1)) continue
      const v = { kind: 'order', rule: 'unt-disk-sketch-order', at, order: z.order, side, eps } as const
      if (differs(fn, view, v)) out.push(v)
    }
  })
  // an einem Rand gegen einen falschen Grenzwert (je Wert nur einmal, der erste Fehler zählt)
  for (const end of [-1, 1] as const) {
    const edge = end < 0 ? fn.edges.left : fn.edges.right
    const done = new Set<number>([edge.value])
    for (const fault of edge.faults) {
      if (done.has(fault.value)) continue
      const v = edgeVariant(fn, view, end, fault.value, fault.rule)
      if (!v) continue
      out.push(v)
      done.add(fault.value)
    }
  }
  return out
}

// Zwei Skizzen sind deutlich verschieden: im Ausschnitt irgendwo um VISIBLE_SHARE der halben Höhe auseinander (Werte auf das Bild begrenzt)
export function discSketchesApart(fn: DFn, view: GraphView): (a: DiscSketchVariant, b: DiscSketchVariant) => boolean {
  const Y = view.y1
  const xs = viewXs(fn, view, 600)
  const clip = (y: number) => Math.max(-Y, Math.min(Y, y))
  return (a, b) =>
    xs.some((x) => {
      const [u, w] = [discSketchValue(fn, a, x), discSketchValue(fn, b, x)]
      return Number.isFinite(u) && Number.isFinite(w) && Math.abs(clip(u) - clip(w)) >= VISIBLE_SHARE * Y
    })
}

// Drei falsche Skizzen: verschiedene Fehler zuerst (Reihenfolge zufällig), die gespiegelte Kurve erst danach (sie fällt schon am
// Vorzeichen auf), dann weitere; jede deutlich anders als die richtige und die schon gewählten
export function pickDiscSketchWrongs(rng: Rng, cands: readonly DiscSketchWrong[], fn: DFn, view: GraphView): DiscSketchWrong[] {
  const shuffled = rng.shuffle(cands)
  const first = shuffled.filter((v, i) => v.kind !== 'mirror' && shuffled.findIndex((u) => u.rule === v.rule) === i)
  const mirror = shuffled.filter((v) => v.kind === 'mirror')
  const rest = shuffled.filter((v) => !first.includes(v) && v.kind !== 'mirror')
  const apart = discSketchesApart(fn, view)
  const out: DiscSketchWrong[] = []
  const right: DiscSketchVariant = { kind: 'right' }
  for (const v of [...first, ...mirror, ...rest]) if (out.length < 3 && apart(right, v) && out.every((u) => apart(u, v))) out.push(v)
  return out
}

// ---------------------------------------------------------------- Merkmale einer Skizze

export type SketchEvent =
  | { readonly kind: 'zero'; readonly x: number; readonly latex: string; readonly touch: boolean }
  | { readonly kind: 'turn'; readonly x: number; readonly art: 'hoch' | 'tief' }
  // Lücke bei 1 (x/ln x): Richtung der Äste links und rechts
  | { readonly kind: 'pole'; readonly x: number; readonly left: 1 | -1; readonly right: 1 | -1 }
// Grenzwert an einem Rand; side: Seite der Annäherung bei endlichem Grenzwert (von oben 1, von unten −1), sonst das Vorzeichen
export type SketchEnd = { readonly at: EdgeAt; readonly value: LimV; readonly side: 1 | -1 }
export type DiscSketchFeatures = { readonly left: SketchEnd; readonly events: readonly SketchEvent[]; readonly right: SketchEnd }

const ORDER_KIND: Readonly<Record<SketchEvent['kind'], number>> = { zero: 0, pole: 0, turn: 1 }
const byX = (a: SketchEvent, b: SketchEvent) => a.x - b.x || ORDER_KIND[a.kind] - ORDER_KIND[b.kind]
const flipArt = (a: 'hoch' | 'tief'): 'hoch' | 'tief' => (a === 'hoch' ? 'tief' : 'hoch')
const negV = (v: LimV): LimV => (v === 0 ? 0 : -v)
const flipEnd = (e: SketchEnd): SketchEnd => ({ ...e, value: negV(e.value), side: e.side > 0 ? -1 : 1 })
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9

function rightFeatures(fn: DFn, view: GraphView): DiscSketchFeatures {
  const events: SketchEvent[] = [
    ...(fn.zeros ?? []).map((z): SketchEvent => ({ kind: 'zero', x: xNum(z.x), latex: xLatex(z.x), touch: z.order % 2 === 0 })),
    ...fn.crit.flatMap((c): SketchEvent[] => (c.art === 'sattel' ? [] : [{ kind: 'turn', x: xNum(c.x), art: c.art }])),
    ...(fn.edges.gap ? [{ kind: 'pole', x: 1, left: sgn(fn.edges.gap.left), right: sgn(fn.edges.gap.right) } as const] : []),
  ].sort(byX)
  const end = (e: 1 | -1): SketchEnd => {
    const d = e < 0 ? fn.edges.left : fn.edges.right
    return { at: d.at, value: d.value, side: Number.isFinite(d.value) ? (endGeo(fn, view, e)?.sigma ?? 1) : sgn(d.value) }
  }
  return { left: end(-1), events, right: end(1) }
}

export function discSketchFeatures(fn: DFn, view: GraphView, v: DiscSketchVariant): DiscSketchFeatures {
  const base = rightFeatures(fn, view)
  switch (v.kind) {
    case 'right':
      return base
    case 'mirror':
      return {
        left: flipEnd(base.left),
        right: flipEnd(base.right),
        events: base.events.map((e) => (e.kind === 'turn' ? { ...e, art: flipArt(e.art) } : e.kind === 'pole' ? { ...e, left: e.left > 0 ? -1 : 1, right: e.right > 0 ? -1 : 1 } : e)),
      }
    case 'order': {
      const beyond = (x: number) => (x - v.at) * v.side > 1e-9
      const events = base.events.flatMap((e): SketchEvent[] => {
        if (e.kind === 'zero' && near(e.x, v.at)) return [{ ...e, touch: !e.touch }]
        // an einer doppelten Nullstelle liegt ein Hoch- oder Tiefpunkt; geht die Kurve durch, fällt er weg
        if (e.kind === 'turn' && near(e.x, v.at)) return []
        if (e.kind === 'turn' && beyond(e.x)) return [{ ...e, art: flipArt(e.art) }]
        return [e]
      })
      // berührt sie statt durchzugehen, liegt dort ein Hoch- oder Tiefpunkt (Vorzeichen von f auf der Seite, die bleibt)
      if (v.order % 2 === 1) events.push({ kind: 'turn', x: v.at, art: fn.value(v.at - v.side * 2 * v.eps) > 0 ? 'tief' : 'hoch' })
      return { left: v.side < 0 ? flipEnd(base.left) : base.left, right: v.side > 0 ? flipEnd(base.right) : base.right, events: events.sort(byX) }
    }
    case 'edge': {
      const at = (v.end < 0 ? base.left : base.right).at
      const changed: SketchEnd = { at, value: v.value, side: Number.isFinite(v.value) ? sgn(v.start - v.value) : sgn(v.value) }
      const dirs = edgeDirs(fn, v)
      const events = [...base.events]
      if (dirs.f !== 0 && dirs.w !== 0 && dirs.f !== dirs.w) {
        // links: erst der Schwanz, dann f; rechts umgekehrt
        const [a, b] = v.end > 0 ? [dirs.f, dirs.w] : [dirs.w, dirs.f]
        events.push({ kind: 'turn', x: (v.from + v.to) / 2, art: a > b ? 'hoch' : 'tief' })
      }
      return { left: v.end < 0 ? changed : base.left, right: v.end > 0 ? changed : base.right, events: events.sort(byX) }
    }
  }
}

const UP = (s: number) => (s > 0 ? 'oben' : 'unten')
function endText(e: SketchEnd): string {
  const where = `für $x \\to ${AT_LATEX[e.at]}$`
  if (!Number.isFinite(e.value)) return `${where} nach ${UP(e.value)}${e.at === 'zero' ? ' an der $y$-Achse entlang' : ''}`
  if (e.at === 'zero') return `${where} zum Kringel bei $\\left(0 \\mid ${e.value}\\right)$ (von ${UP(e.side)})`
  return `${where} gegen ${e.value === 0 ? 'die $x$-Achse' : `$y = ${e.value}$`} (von ${UP(e.side)})`
}
function eventText(e: SketchEvent): string {
  if (e.kind === 'zero') return `bei $x = ${e.latex}$ ${e.touch ? 'berührt sie die $x$-Achse' : 'geht sie durch die $x$-Achse'}`
  if (e.kind === 'turn') return e.art === 'hoch' ? 'Hochpunkt' : 'Tiefpunkt'
  return `Pol bei $x = 1$: links nach ${UP(e.left)}, rechts nach ${UP(e.right)}`
}

// Beschreibung in Worten (für Vorlesehilfen und als Text der Antwort), von links nach rechts; ein Hoch- oder Tiefpunkt auf einer
// Nullstelle, die die Achse berührt, steckt in „berührt“
export function describeDiscSketch(f: DiscSketchFeatures): string {
  const touchAt = (x: number) => f.events.some((e) => e.kind === 'zero' && e.touch && near(e.x, x))
  const parts = [endText(f.left), ...f.events.filter((e) => !(e.kind === 'turn' && touchAt(e.x))).map(eventText), endText(f.right)]
  return `Skizze: ${parts.join('; ')}`
}

// ---------------------------------------------------------------- Bild einer Skizze

export type DiscChoiceFigure = {
  readonly view: GraphView
  // Stücke der Kurve (an der Lücke bei 1 getrennt), laufen am Rand über das Bild hinaus
  readonly curve: readonly (readonly Pt[])[]
  // Asymptoten der Skizze (gestrichelt) und Kringel, wohin die Kurve am Rand bei 0⁺ läuft
  readonly lines: readonly { readonly from: Pt; readonly to: Pt }[]
  readonly holes: readonly Pt[]
  // Bereich, in dem die Skizze falsch ist (rot, wenn sie gewählt wurde)
  readonly wrong: readonly { readonly from: number; readonly to: number }[]
}

export function discChoiceFigure(s: DiscSketch): DiscChoiceFigure {
  const { disc: fn, view, variant: v } = s
  const ft = discSketchFeatures(fn, view, v)
  const W = view.x1 - view.x0
  const Y = view.y1
  const xs = new Set<number>()
  for (let i = 0; i <= 600; i++) xs.add(view.x0 + (W * i) / 600)
  const dense = (p: number, d0: number, n: number) => {
    for (let k = 0; k <= n; k++) {
      const d = d0 * Math.pow(10, -k / 20)
      xs.add(p - d)
      xs.add(p + d)
    }
  }
  if (fn.domain !== 'R') for (let k = 0; k <= 180; k++) xs.add(0.3 * W * Math.pow(10, -k / 20))
  if (fn.domain === 'pos1') dense(1, 0.25 * W, 180)
  if (v.kind === 'order') dense(v.at, 0.06 * W, 60)
  if (v.kind === 'edge') {
    for (let i = 0; i <= 160; i++) xs.add(v.from + ((v.to - v.from) * i) / 160)
    if (v.end < 0 && fn.domain !== 'R') for (let k = 0; k <= 120; k++) xs.add(v.from * Math.pow(10, -k / 20))
  }
  const sorted = [...xs].filter((x) => x >= view.x0 && x <= view.x1 && inDomain(fn, x)).sort((a, b) => a - b)
  const curve: Pt[][] = []
  let current: Pt[] = []
  let prev: number | null = null
  for (const x of sorted) {
    const y = discSketchValue(fn, v, x)
    const crosses = fn.domain === 'pos1' && prev !== null && prev < 1 && x > 1
    const ok = Number.isFinite(y) && Math.abs(y) <= 6 * Y
    if (crosses || !ok) {
      if (current.length > 1) curve.push(current)
      current = []
    }
    if (ok) current.push([x, y])
    prev = x
  }
  if (current.length > 1) curve.push(current)
  const fx = featureXs(fn)
  const [lo, hi] = [Math.min(...fx), Math.max(...fx)]
  const lines: { from: Pt; to: Pt }[] = []
  const holes: Pt[] = []
  for (const [end, e] of [[-1, ft.left], [1, ft.right]] as const) {
    if (Number.isFinite(e.value)) {
      if (e.at === 'zero') holes.push([0, e.value])
      else lines.push(end < 0 ? { from: [view.x0, e.value], to: [lo, e.value] } : { from: [hi, e.value], to: [view.x1, e.value] })
    } else if (e.at === 'zero') lines.push({ from: [0, -Y], to: [0, Y] })
  }
  if (fn.domain === 'pos1') lines.push({ from: [1, -Y], to: [1, Y] })
  const left = fn.domain === 'R' ? view.x0 : 0
  const wrong =
    v.kind === 'right'
      ? []
      : v.kind === 'mirror'
        ? [{ from: view.x0, to: view.x1 }]
        : v.kind === 'order'
          ? [v.side < 0 ? { from: left, to: v.at } : { from: v.at, to: view.x1 }]
          : [v.end > 0 ? { from: v.from, to: view.x1 } : { from: left, to: v.from }]
  return { view, curve, lines, holes, wrong }
}

// ---------------------------------------------------------------- Schritt „Skizze“

const ART_WORD: Readonly<Record<'hoch' | 'tief' | 'sattel', string>> = { hoch: 'Hochpunkt', tief: 'Tiefpunkt', sattel: 'Sattelpunkt' }
const ART_LETTER: Readonly<Record<'hoch' | 'tief' | 'sattel', string>> = { hoch: 'H', tief: 'T', sattel: 'S' }
const critLatex = (c: DCrit) => `${ART_LETTER[c.art]}\\left(${xLatex(c.x)} \\mid ${qeLatex(c.y)}\\right)`
// Hoch-, Tief- und Sattelpunkte für den Auftrag: „den Hochpunkt $H(…)$ und den Tiefpunkt $T(…)$“
export const critFacts = (cs: readonly DCrit[]): string => (cs.length === 0 ? 'keine Hoch- und Tiefpunkte' : listText(cs.map((c) => `den ${ART_WORD[c.art]} $${critLatex(c)}$`)))

const approach = (e: SketchEnd) => (Number.isFinite(e.value) ? ` (von ${UP(e.side)})` : '')

// Merkmal für Merkmal, woran man die passende Skizze erkennt
function discSketchExplanation(fn: DFn, view: GraphView): Explanation {
  const base = rightFeatures(fn, view)
  const lines: string[] = []
  const zs = [...(fn.zeros ?? [])].sort((a, b) => xNum(a.x) - xNum(b.x))
  if (zs.length === 0) lines.push('Keine Nullstellen: Die Kurve schneidet die $x$-Achse nirgends.')
  for (const z of zs)
    lines.push(`Nullstelle bei $x = ${xLatex(z.x)}$ (${z.order === 1 ? 'einfach' : 'doppelt'}): ${z.order % 2 === 1 ? 'Die Kurve geht durch die $x$-Achse.' : 'Die Kurve berührt die $x$-Achse nur, dort liegt ein Hoch- oder Tiefpunkt.'}`)
  const ext = fn.crit.filter((c) => c.art !== 'sattel')
  if (ext.length > 0) lines.push(`${ext.length === 1 ? 'Der einzige Hoch- oder Tiefpunkt' : 'Hoch- und Tiefpunkte'}: ${listText(ext.map((c) => `$${critLatex(c)}$`))}. Sonst kehrt die Kurve nirgends um.`)
  for (const c of fn.crit.filter((k) => k.art === 'sattel')) lines.push(`Sattelpunkt bei $x = ${xLatex(c.x)}$: waagrechte Tangente, aber keine Umkehr.`)
  const e = fn.edges
  const extra = e.left.at === 'zero' ? (Number.isFinite(e.left.value) ? ' Der Punkt $(0 \\mid 0)$ gehört nicht dazu (Kringel).' : ' Die $y$-Achse ist senkrechte Asymptote.') : ''
  lines.push(`Ränder: $${limLatex(e.left.at, e.left.value)}$${approach(base.left)} und $${limLatex(e.right.at, e.right.value)}$${approach(base.right)}.${extra}`)
  if (e.gap) lines.push(`An der Lücke $x = 1$: $f(x) \\to ${limValueLatex(e.gap.left)}$ von links und $f(x) \\to ${limValueLatex(e.gap.right)}$ von rechts (senkrechte Asymptote).`)
  lines.push('Nur eine Skizze hat alle diese Merkmale. Hinter dem äußersten Hoch- oder Tiefpunkt kehrt die Kurve nicht mehr um: Sie läuft direkt auf ihren Grenzwert zu.')
  return { detailed: lines.join('\n'), short: 'Nullstellen (durch oder berühren), Hoch- und Tiefpunkte und die Grenzwerte an den Rändern vergleichen.' }
}

const HINT =
  'Geh die Merkmale durch: Wo sind Nullstellen, und geht die Kurve dort durch die $x$-Achse oder berührt sie sie? Wo sind Hoch- und Tiefpunkte? Wohin läuft $f$ an den Rändern von $D_f$? Hinter dem äußersten Hoch- oder Tiefpunkt kehrt die Kurve nicht mehr um.'

// Schritt „Welche Skizze passt zu f?“ mit vier Skizzen; null, wenn es keine drei deutlich verschiedenen falschen gibt
export function discSketchStep(rng: Rng, fn: DFn): GuidedStep | null {
  const view = discSketchView(fn)
  // die Hoch- und Tiefpunkte von f selbst müssen im Bild zu unterscheiden sein (sonst taugt f nicht für die Skizze)
  const clip = (y: number) => Math.max(-view.y1, Math.min(view.y1, y))
  const heights = fn.crit.filter((c) => c.art !== 'sattel').map((c) => clip(evNumber(c.y)))
  if (heights.some((y, i) => i > 0 && Math.abs(y - heights[i - 1]) < TURN_DEPTH * view.y1)) return null
  const wrongs = pickDiscSketchWrongs(rng, discSketchCandidates(fn, view), fn, view)
  if (wrongs.length < 3) return null
  const seen = new Set<string>()
  const choices: Choice[] = []
  const variants: DiscSketchVariant[] = [{ kind: 'right' }, ...wrongs]
  for (const [i, v] of variants.entries()) {
    const content = describeDiscSketch(discSketchFeatures(fn, view, v))
    if (seen.has(content)) return null
    seen.add(content)
    const curveSketch: DiscSketch = { disc: fn, view, variant: v }
    choices.push(v.kind === 'right' ? { id: 'richtig', content, correct: true, curveSketch } : { id: `falsch-${i}`, content, correct: false, errorRuleId: v.rule, whyWrong: curveErrorRule(v.rule).why, curveSketch })
  }
  const cards = [CURVE_CARD.diskSkizze, ...wrongs.map((v) => curveErrorRule(v.rule).card)]
  return {
    id: 'skizze',
    title: 'Skizze',
    question: 'Welche Skizze passt zu $f$?',
    choices: rng.shuffle(choices),
    hint: HINT,
    explanation: discSketchExplanation(fn, view),
    established: [],
    cards: [...new Set(cards)],
  }
}
