import { wrongAnswers } from '../derive/errorRules.ts'
import { typicality } from '../derive/typicality.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import type { Pt } from './graph.ts'

// Bild „Tangente und Steigung“ (M13 Schritt 4b-2) als reine Daten: oben der Graph von f mit einer Tangente, die entlang
// läuft, darunter der Graph von f', der dabei mitwächst (die Steigung der Tangente ist der Wert von f'). Mit einer eigenen
// Ableitung (freier Modus) oder einem typischen Fehler kommt deren Graph unten dazu: blaugrün gestrichelt, wo er passt, rot, wo er
// nicht zur Steigung passt. Zahlen hier nur zum Zeichnen; die Oberfläche ist ui/draw/TangentGraph.tsx.

export type TangentInput = {
  // oben die Funktion, unten ihre Ableitung (bei der zweiten Ableitung: oben f', unten f'')
  readonly f: Expr
  readonly d: Expr
  // Namen als LaTeX, oben und unten; ohne Angabe f und f'
  readonly names?: readonly [string, string]
}

export type PanelView = { readonly y0: number; readonly y1: number }
export type Panel = { readonly name: string; readonly view: PanelView; readonly segments: readonly (readonly Pt[])[] }
// Stelle der Tangente: x, Wert der Funktion, Steigung (= Wert der Ableitung)
export type TrackPoint = readonly [x: number, y: number, slope: number]
export type OverlayPiece = { readonly points: readonly Pt[]; readonly fits: boolean }

// Graph einer anderen Ableitung unten (eigene oder mit typischem Fehler)
export type Overlay = {
  readonly pieces: readonly OverlayPiece[]
  // je Stelle der Spur der Wert (null: dort nicht definiert) und ob er zur Steigung passt
  readonly values: readonly (number | null)[]
  readonly fits: readonly boolean[]
  // Anteil der Stellen im Bild, an denen der Graph sichtbar nicht passt
  readonly mismatch: number
  readonly caption: string
}

export type TangentFigure = {
  readonly x0: number
  readonly x1: number
  readonly top: Panel
  readonly bottom: Panel
  readonly track: readonly TrackPoint[]
  // Stelle der Tangente im ruhenden Bild (Nummer in track)
  readonly start: number
  readonly caption: string
  // eigene Ableitung (freier Modus)
  readonly user?: Overlay
}

const value = (e: Expr, x: number) => evaluate(e, { x })

// ---------------------------------------------------------------- Ausschnitt

// Stellen von −6 bis 6, an denen Funktion und Ableitung endlich und nicht riesig sind
const GRID_MIN = -6
const GRID_STEP = 0.005
const GRID_N = 2400
const HUGE = 1e6
// Breiten der Ausschnitte, größte zuerst; je Breite Mitten möglichst nah an 0
const WIDTHS = [4, 3, 2.4, 2, 1.6, 1.2, 1, 0.8, 0.6, 0.5, 0.4, 0.3, 0.2]
const MIN_COVERAGE = 0.92
const MAX_EXTREMA_F = 6
const MAX_EXTREMA_D = 8
// Höhe der mittleren Hälfte im Verhältnis zur ganzen Höhe: Kurven, die fast nur aus einem Ausreißer bestehen, sind unlesbar
const MAX_SPREAD = 40
// Der mittlere Wert liegt mindestens so weit vom Rand des Bildes (Anteil der Höhe)
const MEDIAN_MIN = 0.12

function quantile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))
  return sorted[i]
}

// Zahl der Hoch- und Tiefpunkte, kleine Zacken (unter tol) zählen nicht
function extrema(values: readonly number[], tol: number): number {
  let count = 0
  let dir = 0
  let ref = values[0]
  for (const v of values) {
    if (dir >= 0 && v < ref - tol) {
      if (dir > 0) count++
      dir = -1
      ref = v
    } else if (dir <= 0 && v > ref + tol) {
      if (dir < 0) count++
      dir = 1
      ref = v
    } else if ((dir > 0 && v > ref) || (dir < 0 && v < ref)) ref = v
  }
  return count
}

type Grid = { readonly xs: number[]; readonly fv: number[]; readonly dv: number[]; readonly good: boolean[]; readonly prefix: number[] }

function grid(f: Expr, d: Expr): Grid {
  const xs: number[] = []
  const fv: number[] = []
  const dv: number[] = []
  const good: boolean[] = []
  const prefix = [0]
  for (let i = 0; i <= GRID_N; i++) {
    const x = GRID_MIN + i * GRID_STEP
    const [a, b] = [value(f, x), value(d, x)]
    const ok = Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= HUGE && Math.abs(b) <= HUGE
    xs.push(x)
    fv.push(a)
    dv.push(b)
    good.push(ok)
    prefix.push(prefix[i] + (ok ? 1 : 0))
  }
  return { xs, fv, dv, good, prefix }
}

const indexOf = (x: number) => Math.round((x - GRID_MIN) / GRID_STEP)

function calm(g: Grid, i0: number, i1: number): boolean {
  const fs: number[] = []
  const ds: number[] = []
  for (let i = i0; i <= i1; i++) {
    if (!g.good[i]) continue
    fs.push(g.fv[i])
    ds.push(g.dv[i])
  }
  for (const [vals, max] of [
    [fs, MAX_EXTREMA_F],
    [ds, MAX_EXTREMA_D],
  ] as const) {
    const sorted = [...vals].sort((u, v) => u - v)
    const range = quantile(sorted, 0.97) - quantile(sorted, 0.03)
    if (extrema(vals, Math.max(range * 0.02, 1e-9)) > max) return false
    const middle = quantile(sorted, 0.75) - quantile(sorted, 0.25)
    if (range > 1e-9 && range > middle * MAX_SPREAD) return false
    // Die Hälfte der Kurve klebt am Rand des Bildes (z. B. e-Funktion über einen zu breiten Ausschnitt): zu flach
    const view = panelView(sorted)
    const median = (quantile(sorted, 0.5) - view.y0) / (view.y1 - view.y0)
    if (range > 1e-9 && (median < MEDIAN_MIN || median > 1 - MEDIAN_MIN)) return false
  }
  return true
}

// Ausschnitt [x0, x1]: so breit wie möglich, fast überall definiert, nicht zu unruhig, möglichst um 0
export function chooseWindow(f: Expr, d: Expr): readonly [number, number] | null {
  const g = grid(f, d)
  let best: { cov: number; at: readonly [number, number] } | null = null
  for (const w of WIDTHS) {
    const step = w / 4
    const centers: number[] = []
    for (let k = -Math.floor((6 - w / 2) / step); k * step <= 6 - w / 2 + 1e-9; k++) centers.push(k * step)
    centers.sort((u, v) => Math.abs(u) - Math.abs(v) || v - u)
    for (const c of centers) {
      const [i0, i1] = [indexOf(c - w / 2), indexOf(c + w / 2)]
      if (i0 < 0 || i1 > GRID_N) continue
      const cov = (g.prefix[i1 + 1] - g.prefix[i0]) / (i1 - i0 + 1)
      const at = [round(c - w / 2), round(c + w / 2)] as const
      if (!best || cov > best.cov + 1e-9) best = { cov, at }
      if (cov >= MIN_COVERAGE && calm(g, i0, i1)) return at
    }
  }
  return best && best.cov >= 0.5 ? best.at : null
}

// Höhe eines Bildteils: ohne die äußersten Werte (Pole, steile Enden), die Achse mit dabei, wenn sie nah ist
export function panelView(values: readonly number[]): PanelView {
  const sorted = values.filter(Number.isFinite).sort((u, v) => u - v)
  let lo = quantile(sorted, 0.03)
  let hi = quantile(sorted, 0.97)
  const span = hi - lo
  if (lo > 0 && lo <= Math.max(span, 1e-9) * 1.5) lo = 0
  if (hi < 0 && -hi <= Math.max(span, 1e-9) * 1.5) hi = 0
  // fast waagrecht: mit der Achse (bei 0 eine Einheit darüber und darunter)
  if (hi - lo < 1e-9) {
    if (lo > 0) lo = 0
    else if (hi < 0) hi = 0
    else {
      lo -= 1
      hi += 1
    }
  }
  const pad = (hi - lo) * 0.1
  return { y0: lo - pad, y1: hi + pad }
}

// ---------------------------------------------------------------- Kurven

const SAMPLES = 400

// Kurve aus Stützstellen: neues Stück, wo der Wert fehlt, weit über dem Bild liegt oder über einen Pol springt (großer
// Sprung, und in der Mitte dazwischen ist der Wert noch größer oder fehlt)
export function sampleTangentCurve(e: Expr, xs: readonly number[], view: PanelView): Pt[][] {
  const h = view.y1 - view.y0
  const limit = Math.max(Math.abs(view.y0), Math.abs(view.y1)) + 40 * h
  const segments: Pt[][] = []
  let current: Pt[] = []
  let prev: Pt | null = null
  for (const x of xs) {
    const y = value(e, x)
    if (!Number.isFinite(y) || Math.abs(y) > limit) {
      if (current.length > 1) segments.push(current)
      current = []
      prev = null
      continue
    }
    if (prev && Math.abs(y - prev[1]) > h / 2) {
      const mid = value(e, (prev[0] + x) / 2)
      if (!Number.isFinite(mid) || Math.abs(mid) > 1.5 * Math.max(Math.abs(y), Math.abs(prev[1])) || (Math.sign(y) !== Math.sign(prev[1]) && Math.abs(mid) > Math.min(Math.abs(y), Math.abs(prev[1])))) {
        if (current.length > 1) segments.push(current)
        current = []
      }
    }
    current.push([x, y])
    prev = [x, y]
  }
  if (current.length > 1) segments.push(current)
  return segments
}

const TRACK = 120

// ---------------------------------------------------------------- Bild

export type UserAnswer = { readonly expr: Expr; readonly wrong: boolean }

export function tangentFigure(input: TangentInput, user?: UserAnswer): TangentFigure | null {
  const window = chooseWindow(input.f, input.d)
  if (!window) return null
  const [x0, x1] = window
  const xs = Array.from({ length: SAMPLES + 1 }, (_, i) => x0 + ((x1 - x0) * i) / SAMPLES)
  const fs = xs.map((x) => value(input.f, x))
  const ds = xs.map((x) => value(input.d, x))
  const ok = (i: number) => Number.isFinite(fs[i]) && Number.isFinite(ds[i])
  const topView = panelView(fs.filter((_, i) => ok(i)))
  const bottomView = panelView(ds.filter((_, i) => ok(i)))
  const [top, bottom] = input.names ?? ['f', "f'"]
  const track: TrackPoint[] = []
  for (let k = 0; k <= TRACK; k++) {
    const x = round(x0 + ((x1 - x0) * k) / TRACK)
    const [y, s] = [value(input.f, x), value(input.d, x)]
    if (!Number.isFinite(y) || !Number.isFinite(s) || y < topView.y0 || y > topView.y1) continue
    track.push([x, y, s])
  }
  if (track.length < 10) return null
  const figure: TangentFigure = {
    x0,
    x1,
    top: { name: top, view: topView, segments: sampleTangentCurve(input.f, xs, topView) },
    bottom: { name: bottom, view: bottomView, segments: sampleTangentCurve(input.d, xs, bottomView) },
    track,
    start: startIndex(track, x0, x1, topView, bottomView),
    caption: `Oben $${top}$ (blau) mit der Tangente (violett), unten $${bottom}$ (violett). An jeder Stelle ist die Steigung der Tangente der Wert von $${bottom}$ dort. Lass die Tangente laufen oder schieb die Stelle mit dem Regler.`,
  }
  if (!user) return figure
  const overlay = overlayOf(figure, input.d, user.expr)
  const caption = !user.wrong
    ? `Blaugrün gestrichelt deine Ableitung: Sie liegt überall auf $${bottom}$ (violett), also auf der Steigung der Tangente.`
    : overlay.mismatch > 0
      ? `Blaugrün gestrichelt deine Ableitung, **rot, wo sie nicht passt**: Dort ist sie nicht die Steigung der Tangente (violett).`
      : `Blaugrün gestrichelt deine Ableitung. In diesem Ausschnitt fällt der Unterschied kaum auf, an anderen Stellen passt sie aber nicht zur Steigung der Tangente.`
  return { ...figure, user: { ...overlay, caption } }
}

// x auf Tausendstel gerundet (die Spur zeigt x mit höchstens drei Stellen nach dem Komma)
const round = (x: number) => Math.round(x * 1000) / 1000

// Ruhende Tangente: rechts der Mitte, wo Punkt und Wert gut im Bild liegen
function startIndex(track: readonly TrackPoint[], x0: number, x1: number, top: PanelView, bottom: PanelView): number {
  const inner = (v: number, view: PanelView) => v > view.y0 + (view.y1 - view.y0) * 0.1 && v < view.y1 - (view.y1 - view.y0) * 0.1
  const target = x0 + (x1 - x0) * 0.62
  let best = -1
  for (let i = 0; i < track.length; i++) {
    const [x, y, s] = track[i]
    if (!inner(y, top) || !inner(s, bottom)) continue
    if (best < 0 || Math.abs(x - target) < Math.abs(track[best][0] - target)) best = i
  }
  return best >= 0 ? best : Math.floor(track.length / 2)
}

// Graph einer anderen Ableitung u neben der richtigen d: Stücke, die passen (blaugrün gestrichelt) oder nicht (rot). Passt heißt:
// im Bild nicht von d zu unterscheiden (weniger als gut 1 % der Höhe daneben, außerhalb des Bildes auf derselben Seite)
export function overlayOf(figure: TangentFigure, d: Expr, u: Expr): Omit<Overlay, 'caption'> {
  const view = figure.bottom.view
  const h = view.y1 - view.y0
  const clamp = (v: number) => Math.min(view.y1 + 0.05 * h, Math.max(view.y0 - 0.05 * h, v))
  const fitsAt = (x: number, uv: number) => {
    const dv = value(d, x)
    if (!Number.isFinite(dv)) return true
    return Math.abs(clamp(uv) - clamp(dv)) <= 0.012 * h
  }
  const xs = Array.from({ length: SAMPLES + 1 }, (_, i) => figure.x0 + ((figure.x1 - figure.x0) * i) / SAMPLES)
  const pieces: OverlayPiece[] = []
  for (const segment of sampleTangentCurve(u, xs, view)) {
    let current: Pt[] = []
    let fits: boolean | null = null
    for (const p of segment) {
      const here = fitsAt(p[0], p[1])
      if (fits !== null && here !== fits) {
        // Übergang: der Punkt gehört zu beiden Stücken, damit keine Lücke entsteht
        current.push(p)
        if (current.length > 1) pieces.push({ points: current, fits })
        current = []
      }
      current.push(p)
      fits = here
    }
    if (current.length > 1 && fits !== null) pieces.push({ points: current, fits })
  }
  const values = figure.track.map(([x]) => {
    const v = value(u, x)
    return Number.isFinite(v) ? v : null
  })
  const fits = figure.track.map(([x], i) => values[i] === null || fitsAt(x, values[i]!))
  const visible = figure.track.filter(([, , s]) => s >= view.y0 && s <= view.y1).length
  const missed = figure.track.filter(([, , s], i) => s >= view.y0 && s <= view.y1 && !fits[i]).length
  return { pieces, values, fits, mismatch: visible > 0 ? missed / visible : 0 }
}

// ---------------------------------------------------------------- typischer Fehler

export type TangentMistake = { readonly errorRuleId: string; readonly name: string; readonly overlay: Overlay }

// Der typischste Fehler beim Ableiten von f, der im Bild deutlich zu sehen ist (auf mindestens 15 % der Stellen)
export function tangentMistake(input: TangentInput, figure: TangentFigure): TangentMistake | null {
  const answers = wrongAnswers(input.f)
    .map((answer, i) => ({ answer, i, w: typicality(answer) }))
    .sort((a, b) => b.w - a.w || a.i - b.i)
  const bottom = figure.bottom.name
  for (const { answer } of answers) {
    const overlay = overlayOf(figure, input.d, answer.result)
    if (overlay.mismatch < 0.15) continue
    const name = answer.errorRule.name
    return {
      errorRuleId: answer.errorRule.id,
      name,
      overlay: {
        ...overlay,
        caption: `Rot die Ableitung mit dem typischen Fehler „${name}“: Sie passt nicht zur Steigung der Tangente, also nicht zu $${bottom}$ (violett).`,
      },
    }
  }
  return null
}
