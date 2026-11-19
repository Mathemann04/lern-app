import type { LadderFigure, LadderRow } from '../../engine/logs/ladder.ts'
import { smooth } from './buildTimeline.ts'

// Ablauf der „Hochzahlen-Leiter“ (M13 Schritt 5c-3c): reine Rechnung (ohne React), damit sie sich testen lässt.
// Aneinandersetzen (chain): erst strecken die Zahlen davor die Pfeile (ein Minus dreht sie um), dann rückt jeder Pfeil an das Ende
// des vorigen, zum Schluss wächst der Pfeil des Ganzen. Abzählen (count): Jeder Pfeil wächst Schritt für Schritt von der Stelle 0
// bis zu seiner Zahl, ein Pfeil nach dem anderen.

export const HOP_MS = 330
export const STRETCH_MS = 800
export const SLIDE_MS = 520
export const TOTAL_MS = 650
export const PAUSE_MS = 220

export type ArrowState = {
  readonly from: number
  readonly to: number
  // Name vor der Zeile: Logarithmus der Zahl (Anfang) oder das Glied der Aufgabe
  readonly full: boolean
  // Zahl an der Spitze (LaTeX), null während der Pfeil sich bewegt oder noch nicht da ist
  readonly tip: string | null
  readonly shown: boolean
}

export type LadderMoment = {
  readonly rows: readonly (readonly ArrowState[])[]
  // Pfeil des Ganzen je Leiter (nur beim Aneinandersetzen)
  readonly totals: readonly ({ readonly to: number; readonly tip: string | null } | null)[]
  readonly done: boolean
}

const hops = (r: LadderRow) => Math.max(1, Math.ceil(Math.abs(r.to) - 1e-9))
const hasStretch = (rows: readonly LadderRow[]) => rows.some((r) => r.stretched)

// Dauer des Ablaufs einer Leiter
function chainDuration(rows: readonly LadderRow[]): number {
  return (hasStretch(rows) ? STRETCH_MS + PAUSE_MS : 0) + (rows.length - 1) * (SLIDE_MS + PAUSE_MS) + TOTAL_MS
}
const countDuration = (rows: readonly LadderRow[]) => rows.reduce((s, r) => s + hops(r) * HOP_MS + PAUSE_MS, 0)

export function ladderDuration(figure: LadderFigure): number {
  return figure.ladders.reduce((s, l) => s + (l.mode === 'chain' ? chainDuration(l.rows) : countDuration(l.rows)), 0)
}

const full = (r: LadderRow): ArrowState => ({ from: r.from, to: r.to, full: true, tip: r.chainTip, shown: true })
const lerp = (a: number, b: number, p: number) => a + (b - a) * p

// Bild vor dem Knopf: beim Aneinandersetzen jeder Pfeil von der Stelle 0 zu seiner Zahl, beim Abzählen gleich alle Pfeile
export function ladderStart(figure: LadderFigure): LadderMoment {
  return {
    rows: figure.ladders.map((l) => l.rows.map((r) => (l.mode === 'chain' ? { from: 0, to: r.start, full: false, tip: r.startTip, shown: true } : full(r)))),
    totals: figure.ladders.map(() => null),
    done: false,
  }
}

function ladderEnd(figure: LadderFigure): LadderMoment {
  return {
    rows: figure.ladders.map((l) => l.rows.map(full)),
    totals: figure.ladders.map((l) => (l.total ? { to: l.total.to, tip: l.total.tip } : null)),
    done: true,
  }
}

function chainAt(rows: readonly LadderRow[], total: number, ms: number): { rows: ArrowState[]; total: { to: number; tip: string | null } | null } {
  let t = ms
  // strecken (alle zugleich)
  const stretched = rows.map((r) => ({ from: 0, to: r.length, full: true, tip: r.stretchTip, shown: true }))
  if (hasStretch(rows)) {
    if (t < STRETCH_MS) {
      const p = smooth(t / STRETCH_MS)
      return { rows: rows.map((r, i) => (r.stretched ? { from: 0, to: lerp(r.start, r.length, p), full: true, tip: null, shown: true } : stretched[i])), total: null }
    }
    t -= STRETCH_MS
    if (t < PAUSE_MS) return { rows: stretched, total: null }
    t -= PAUSE_MS
  }
  // aneinandersetzen, ein Pfeil nach dem anderen (der erste bleibt)
  const out: ArrowState[] = rows.map((r, i) => (i === 0 ? full(r) : stretched[i]))
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i]
    if (t < SLIDE_MS) {
      const p = smooth(t / SLIDE_MS)
      out[i] = { from: lerp(0, r.from, p), to: lerp(r.length, r.to, p), full: true, tip: null, shown: true }
      return { rows: out, total: null }
    }
    t -= SLIDE_MS
    out[i] = full(r)
    if (t < PAUSE_MS) return { rows: out, total: null }
    t -= PAUSE_MS
  }
  if (t < TOTAL_MS) return { rows: out, total: { to: total * smooth(t / TOTAL_MS), tip: null } }
  return { rows: out, total: { to: total, tip: null } }
}

function countAt(rows: readonly LadderRow[], ms: number): ArrowState[] {
  let t = ms
  const out: ArrowState[] = rows.map(() => ({ from: 0, to: 0, full: true, tip: null, shown: false }))
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    const n = hops(r)
    const length = Math.abs(r.to)
    const sign = r.to < 0 ? -1 : 1
    if (t < n * HOP_MS) {
      const k = Math.floor(t / HOP_MS)
      const step = Math.min(1, length - k)
      out[i] = { from: 0, to: sign * (k + step * smooth((t - k * HOP_MS) / HOP_MS)), full: true, tip: null, shown: true }
      return out
    }
    t -= n * HOP_MS
    out[i] = full(r)
    if (t < PAUSE_MS) return out
    t -= PAUSE_MS
  }
  return out
}

// Stand nach ms Millisekunden; Infinity = Ende. Die Leitern laufen nacheinander.
export function ladderMoment(figure: LadderFigure, ms: number): LadderMoment {
  if (ms >= ladderDuration(figure)) return ladderEnd(figure)
  const start = ladderStart(figure)
  const end = ladderEnd(figure)
  let t = ms
  const rows: (readonly ArrowState[])[] = []
  const totals: LadderMoment['totals'][number][] = []
  let running = true
  figure.ladders.forEach((l, i) => {
    const d = l.mode === 'chain' ? chainDuration(l.rows) : countDuration(l.rows)
    if (!running) {
      // noch nicht dran: beim Abzählen leer, beim Aneinandersetzen wie am Anfang
      rows.push(l.mode === 'count' ? l.rows.map(() => ({ from: 0, to: 0, full: true, tip: null, shown: false })) : start.rows[i])
      totals.push(null)
    } else if (t >= d) {
      rows.push(end.rows[i])
      totals.push(end.totals[i])
      t -= d
    } else {
      if (l.mode === 'chain') {
        const c = chainAt(l.rows, l.total?.to ?? 0, t)
        rows.push(c.rows)
        totals.push(c.total)
      } else {
        rows.push(countAt(l.rows, t))
        totals.push(null)
      }
      running = false
    }
  })
  return { rows, totals, done: false }
}
