import type { GraphColor, GraphFigure, GraphLine, GraphPoint } from '../analysis/graph.ts'
import { type ArrowTone, type ForceArrow, type ForceFigure, type ForcePlay, type Pt, type SceneProp, add, dir, labelHalf, playFrame, viewOf } from './forces.ts'

// Bild „Ersatzfeder“ (M10 Schritt 3b-3, Baustein „Federn“) als Freikörperbild (engine/phys/forces.ts, gezeichnet von
// ui/phys/ForceFigure.tsx) mit „Last anhängen“ (ForcePlay.load):
// - „stack“: Federn an der Decke (oder als Druckfedern auf dem Boden), Stufe für Stufe von der Halterung zur Last; eine Stufe ist
//   eine Feder oder mehrere nebeneinander (parallel) zwischen zwei Stangen; mehrere Stufen hängen hintereinander (in Reihe). Beim
//   Ergebnis steht rechts daneben die Ersatzfeder mit derselben Last: Sie dehnt sich genauso weit, beide Lasten enden auf derselben
//   Höhe (gestrichelte Linie = Lage ohne Last, Maßlinie x).
// - „pull“: Feder oder Gummiband waagerecht, an beiden Enden mit F gezogen (zwei Hände) bzw. an einer Wand festgemacht.
// - „meter“: Kraftmesser auf einem glatten Tisch zwischen zwei Rollen, an jedem Ende hängt über eine Rolle eine Last.
// - Kennlinie (GraphFigure für ui/draw/FunctionGraph.tsx): Kraft über Auslenkung bzw. Länge, Messpunkte und Geraden.
// In den Schritten zeigt das Bild nur das Gegebene (Federn entspannt, ihre Namen, die Last), beim Ergebnis die gedehnten Federn,
// alle Kräfte im Verhältnis der Beträge und „Last anhängen“. Wege im Bild sind geschönt (ein fester Weg für die ganze Auslenkung),
// die Anteile der Federn in Reihe stimmen. Koordinaten in Bildpunkten, y nach oben (wie forces.ts).

const T = String.raw
export const FF_TEX = T`F_\mathrm{F}`
export const ffTex = (k: number | string) => T`F_{\mathrm{F},${k}}`
export const FG_TEX = T`F_\mathrm{G}`
export const D_GES = T`D_\mathrm{ges}`

// längster und kürzester Pfeil
const LONG = 44
const SHORT = 18
// Breite einer Feder, Abstand paralleler Federn
const WIDTH = 12
const BOX = { w: 36, h: 26 }

type LabelAt = 'left' | 'right' | 'above' | 'below' | 'tip'
type Arrow = {
  readonly id: string
  readonly tex: string
  readonly size: number
  readonly tone: ArrowTone
  readonly from: Pt
  readonly angle: number
  readonly group: number
  readonly at: LabelAt
  readonly hidden?: boolean
}

// Name eines Pfeils: neben seiner Mitte oder hinter seiner Spitze
export function arrowLabel(a: Pick<Arrow, 'tex' | 'size' | 'from' | 'angle' | 'at'>): Pt {
  const half = labelHalf(a.tex)
  const u = dir(a.angle)
  if (a.at === 'tip') return add(add(a.from, u, a.size), u, Math.abs(u.x) * half.x + Math.abs(u.y) * half.y + 4)
  const mid = add(a.from, u, a.size / 2)
  if (a.at === 'left') return { x: mid.x - half.x - 6, y: mid.y }
  if (a.at === 'right') return { x: mid.x + half.x + 6, y: mid.y }
  if (a.at === 'above') return { x: mid.x, y: mid.y + half.y + 5 }
  return { x: mid.x, y: mid.y - half.y - 5 }
}

const lengthOf = (size: number, max: number) => Math.max(SHORT, (size / Math.max(max, 1e-12)) * LONG)

// Teil der Szene mit seiner Gruppe beim Anhängen der Last (Federn, Maßlinien und Linien: eine je Punkt)
type Part = { readonly prop: SceneProp; readonly group: number | readonly number[] }

export type LoadSpec = {
  readonly F: number
  // ganze Auslenkung in m und die Einheit der Anzeige
  readonly x: number
  readonly unit: 'cm' | 'mm'
  readonly words: string
  readonly caption: string
}

function finish(parts: readonly Part[], arrows: readonly Arrow[], body: string, play: (LoadSpec & { readonly dirs: readonly Pt[]; readonly travel: number }) | null): ForceFigure {
  const props = parts.map((p) => p.prop)
  const forceArrows: ForceArrow[] = arrows.map((a) => ({ id: a.id, tex: a.tex, from: a.from, angle: a.angle, length: a.size, tone: a.tone, label: arrowLabel(a), ...(a.hidden ? { hidden: true } : {}) }))
  const data: ForcePlay | undefined = play
    ? {
        dirs: play.dirs,
        groups: parts.map((p) => p.group),
        arrowGroups: Object.fromEntries(arrows.map((a) => [a.id, a.group])),
        travel: play.travel,
        a: 0,
        duration: 1,
        words: play.words,
        caption: play.caption,
        load: { F: play.F, x: play.x, unit: play.unit },
      }
    : undefined
  const start: ForceFigure = { props, arrows: forceArrows, view: viewOf(props, forceArrows), body, ...(data ? { play: data } : {}) }
  if (!data) return start
  // Ausschnitt um Anfang und Ende
  const end = playFrame(start, 1)
  const v0 = viewOf(props, [])
  const v1 = viewOf(end.props, end.arrows)
  const x = Math.min(v0.x, v1.x)
  const y = Math.min(v0.y, v1.y)
  return { ...start, view: { x, y, w: Math.max(v0.x + v0.w, v1.x + v1.w) - x, h: Math.max(v0.y + v0.h, v1.y + v1.h) - y } }
}

// Seite (1/−1 in forces.ts: links bzw. rechts der Richtung from → to), auf der ein Name links bzw. rechts im Bild steht
function sideFor(from: Pt, to: Pt, want: 'left' | 'right'): 1 | -1 {
  // links der Richtung zeigt die Normale (−dy, dx)
  const nx = -(to.y - from.y)
  const toLeft = nx < 0
  return (want === 'left') === toLeft ? 1 : -1
}

// ---------------------------------------------------------------- Federn an der Decke oder auf dem Boden

export type SpringItem = {
  // Name der Feder (LaTeX, etwa D_1); leer: ohne Namen (weitere gleiche Federn)
  readonly tex: string
  // Federkonstante in N/m
  readonly D: number
  // Name der Kraft dieser Feder auf die Last (sonst F_{F,k} nach ihrer Nummer)
  readonly force?: string
}
// eine Stufe: eine Feder oder mehrere parallel; xTex: Name ihrer eigenen Auslenkung (Federn in Reihe), sonst ohne Maßlinie
export type SpringStage = { readonly items: readonly SpringItem[]; readonly xTex?: string }

export type StackSpec = {
  // von der Halterung zur Last
  readonly stages: readonly SpringStage[]
  // Last in N
  readonly F: number
  // 'given': entspannt, nur die Gewichtskraft; 'done': gedehnt, alle Kräfte, Maßlinien, Ersatzfeder, Last anhängen
  readonly stage: 'given' | 'done'
  // Druckfedern auf dem Boden, Last obenauf
  readonly press?: boolean
  // Name der Ersatzfeder (beim Ergebnis rechts daneben)
  readonly equivalent?: string
  // Name in der Last (etwa m), Name der ganzen Auslenkung (sonst x)
  readonly loadTex?: string
  readonly xTex?: string
  // ohne Gewichtskraft in den Schritten (die Last ist gesucht)
  readonly hideWeight?: boolean
  // statt einer Last zieht bzw. drückt eine Kraft mit diesem Namen (etwa F) an einem kleinen Griff
  readonly pushTex?: string
  readonly body: string
  readonly load?: Omit<LoadSpec, 'F'>
}

// Lage paralleler Federn nebeneinander
const spread = (n: number): number[] => (n === 1 ? [0] : n === 2 ? [-17, 17] : n === 3 ? [-28, 0, 28] : Array.from({ length: n }, (_, i) => -13 * (n - 1) + 26 * i))

// Auslenkung je Stufe in m
export const stageStretch = (stage: SpringStage, F: number) => F / stage.items.reduce((s, it) => s + it.D, 0)
export const stackStretch = (stages: readonly SpringStage[], F: number) => stages.reduce((s, st) => s + stageStretch(st, F), 0)

// Länge einer entspannten Stufe und Weg der Last im Bild (hängend bzw. gedrückt)
const RELAXED = { hang: [64, 50, 42], press: [72, 56, 48] } as const
const TRAVEL = { hang: [40, 56, 60], press: [28, 36, 40] } as const

export function stackFigure(o: StackSpec): ForceFigure {
  const n = o.stages.length
  const press = o.press === true
  const sign = press ? 1 : -1
  const Lr = RELAXED[press ? 'press' : 'hang'][Math.min(n, 3) - 1]
  const travel = TRAVEL[press ? 'press' : 'hang'][Math.min(n, 3) - 1]
  const done = o.stage === 'done'
  const xs = o.stages.map((st) => stageStretch(st, o.F))
  const X = xs.reduce((s, v) => s + v, 0)
  // Anteil des Wegs der Last, um den das untere Ende jeder Stufe rückt
  const cum = xs.map((_, k) => xs.slice(0, k + 1).reduce((s, v) => s + v, 0) / X)
  const halfBar = Math.max(...o.stages.map((st) => Math.max(...spread(st.items.length).map(Math.abs)))) + 8
  const parts: Part[] = []
  const arrows: Arrow[] = []
  const xSpan = Math.max(halfBar, BOX.w / 2) + 40
  // Ersatzfeder rechts daneben, Maßlinie der ganzen Auslenkung rechts davon (sonst rechts der Anordnung)
  const xE = Math.max(halfBar, BOX.w / 2) + 84
  const withE = done && o.equivalent !== undefined
  const spanX = withE ? xE + 44 : xSpan
  const right = (withE ? spanX : xSpan) + 26
  const left = -Math.max(halfBar, BOX.w / 2) - (o.stages.some((st) => st.xTex) && done ? 70 : 34)
  parts.push({ prop: press ? { kind: 'floor', y: 0, x0: Math.round(left), x1: Math.round(right) } : { kind: 'ceiling', y: 0, x0: Math.round(left), x1: Math.round(right) }, group: 0 })

  let y = 0
  let top = 0
  o.stages.forEach((st, k) => {
    const bottom = k + 1
    const pos = spread(st.items.length)
    const many = st.items.length > 1
    // Stange über einer parallelen Stufe, die nicht an der Halterung beginnt (die Stufe davor endet in ihrer Mitte)
    if (many && k > 0 && o.stages[k - 1].items.length === 1) parts.push({ prop: { kind: 'rod', from: { x: pos[0] - 8, y }, to: { x: pos[pos.length - 1] + 8, y } }, group: top })
    st.items.forEach((it, i) => {
      const from = { x: pos[i], y }
      const to = { x: pos[i], y: y + sign * Lr }
      // Druckfedern: Name rechts (links läuft die Gewichtskraft mit ihrem Namen durch die obere Feder)
      const want = many ? (i === 0 ? 'left' : 'right') : press ? 'right' : 'left'
      const named = it.tex !== '' && (!many || i === 0 || i === st.items.length - 1)
      parts.push({ prop: { kind: 'spring', from, to, coils: Lr > 56 ? 7 : 6, width: WIDTH, ...(named ? { tex: it.tex, side: sideFor(from, to, want), at: press ? 0.5 : 0.3 } : {}) }, group: [top, bottom] })
    })
    // Maßlinie der eigenen Auslenkung (Federn in Reihe): von der Lage, die das Ende entspannt hätte, bis zum Ende
    if (done && st.xTex) {
      const end = { x: -halfBar - 40, y: y + sign * Lr }
      parts.push({ prop: { kind: 'path', points: [{ x: pos[0] - WIDTH / 2 - 3, y: end.y }, { x: end.x - 6, y: end.y }] }, group: [top, top] })
      parts.push({ prop: { kind: 'span', from: end, to: end, tex: st.xTex, shift: 0, side: sideFor(end, { x: end.x, y: end.y - 1 }, 'left') }, group: [top, bottom] })
    }
    y += sign * Lr
    if (many) parts.push({ prop: { kind: 'rod', from: { x: pos[0] - 8, y }, to: { x: pos[pos.length - 1] + 8, y } }, group: bottom })
    top = bottom
  })
  const last = o.stages[n - 1]
  const gap = last.items.length > 1 ? 3 : 0
  // Seite der Last, an der die Federn ziehen bzw. drücken (oben beim Hängen, unten beim Drücken)
  const yRef = y + sign * gap
  // Last (oder kleiner Griff, an dem eine Kraft zieht bzw. drückt)
  const box = o.pushTex ? { w: 24, h: 12 } : BOX
  const center = { x: 0, y: yRef + sign * (box.h / 2) }
  parts.push({ prop: { kind: 'box', center, w: box.w, h: box.h, angle: 0, main: true }, group: n })
  if (o.loadTex) parts.push({ prop: { kind: 'text', at: center, tex: o.loadTex }, group: n })

  const forces = last.items.map((it) => it.D * xs[n - 1])
  const max = Math.max(o.F, ...forces)
  const weight = (id: string, at: Pt): Arrow => {
    const size = lengthOf(o.F, max)
    // eine Kraft, die von oben auf Druckfedern drückt, zeigt von oben auf den Griff (sonst liefe sie durch die Feder)
    if (press && o.pushTex) return { id, tex: o.pushTex, size, tone: 'r', from: { x: at.x, y: at.y + box.h / 2 + size }, angle: 270, group: n, at: 'left' }
    return { id, tex: o.pushTex ?? FG_TEX, size, tone: o.pushTex ? 'r' : 'a', from: at, angle: 270, group: n, at: press ? 'left' : 'tip' }
  }
  // Kraft einer einzelnen Feder auf die Last: beim Hängen von oben an der Last nach oben; beim Drücken unter der Last nach oben,
  // neben der Gewichtskraft bzw., wenn von oben eine Kraft drückt, mit der Spitze an der Berührstelle (die Pfeile stehen sich gegenüber)
  const springForce = (id: string, tex: string, size: number, x0: number): Arrow => {
    if (press && o.pushTex) return { id, tex, size, tone: 'b', from: { x: x0, y: yRef - size }, angle: 90, group: n, at: 'left' }
    return { id, tex, size, tone: 'b', from: { x: x0 + (press ? 0.28 * box.w : 0), y: yRef }, angle: 90, group: n, at: 'right' }
  }
  if (done || !o.hideWeight) arrows.push(weight('g', center))
  if (done) {
    const pos = spread(last.items.length)
    if (last.items.length === 1) {
      const it = last.items[0]
      arrows.push(springForce('f1', it.force ?? FF_TEX, lengthOf(forces[0], max), 0))
    } else
      last.items.forEach((it, i) => {
        const outer = i === 0 || i === last.items.length - 1
        arrows.push({ id: `f${i + 1}`, tex: it.force ?? ffTex(i + 1), size: lengthOf(forces[i], max), tone: 'b', from: { x: pos[i], y: y }, angle: 90, group: n, at: i === 0 ? 'left' : 'right', ...(outer ? {} : { hidden: true }) })
      })
    // gestrichelt: Lage der Last ohne Dehnung; Maßlinie der ganzen Auslenkung
    parts.push({ prop: { kind: 'path', points: [{ x: -BOX.w / 2 - 8, y: yRef }, { x: spanX + 6, y: yRef }] }, group: 0 })
    parts.push({ prop: { kind: 'span', from: { x: spanX, y: yRef }, to: { x: spanX, y: yRef }, tex: o.xTex ?? 'x', shift: 0, side: sideFor({ x: 0, y: 0 }, { x: 0, y: -1 }, 'right') }, group: [0, n] })
    if (withE) {
      const from = { x: xE, y: 0 }
      const to = { x: xE, y: yRef }
      parts.push({ prop: { kind: 'spring', from, to, coils: 7, width: WIDTH, tex: o.equivalent!, side: sideFor(from, to, 'left'), at: press ? 0.5 : 0.3 }, group: [0, n] })
      const cE = { x: xE, y: yRef + sign * (box.h / 2) }
      parts.push({ prop: { kind: 'box', center: cE, w: box.w, h: box.h, angle: 0, main: true }, group: n })
      if (o.loadTex) parts.push({ prop: { kind: 'text', at: cE, tex: o.loadTex }, group: n })
      parts.push({ prop: { kind: 'text', at: { x: xE, y: press ? -18 : 18 }, tex: T`\text{Ersatzfeder}` }, group: 0 })
      arrows.push(weight('eg', cE))
      arrows.push(springForce('ef', FF_TEX, lengthOf(o.F, max), xE))
    }
  }
  const dirs: Pt[] = [{ x: 0, y: 0 }, ...cum.map((c) => ({ x: 0, y: -c }))]
  return finish(parts, arrows, o.body, done && o.load ? { ...o.load, F: o.F, dirs, travel } : null)
}

// ---------------------------------------------------------------- Feder waagerecht, an beiden Enden gezogen

export type PullSpec = {
  readonly tex: string
  readonly F: number
  // 'hands': an beiden Enden mit F gezogen; 'wall': links an einer Wand fest, rechts mit F gezogen
  readonly ends: 'hands' | 'wall'
  readonly stage: 'given' | 'done'
  readonly forceTex: string
  readonly body: string
  readonly load?: Omit<LoadSpec, 'F'>
}

export function pullFigure(o: PullSpec): ForceFigure {
  const L = 100
  const travel = 36
  const done = o.stage === 'done'
  const A = { x: -L / 2, y: 0 }
  const B = { x: L / 2, y: 0 }
  const parts: Part[] = []
  if (o.ends === 'wall') parts.push({ prop: { kind: 'wall', x: A.x, y0: -26, y1: 26, side: 'left' }, group: 0 })
  // das linke Ende bleibt im Bild stehen (wo die Feder im Raum ist, spielt keine Rolle), das rechte rückt um x
  parts.push({ prop: { kind: 'spring', from: A, to: B, coils: 8, width: WIDTH, tex: o.tex, side: sideAbove(A, B), at: 0.5 }, group: [0, 1] })
  const arrows: Arrow[] = [{ id: 'fr', tex: o.forceTex, size: LONG, tone: 'b', from: B, angle: 0, group: 1, at: 'above' }]
  if (o.ends === 'hands' || done) arrows.push({ id: 'fl', tex: o.forceTex, size: LONG, tone: o.ends === 'wall' ? 'c' : 'b', from: A, angle: 180, group: 0, at: 'above' })
  if (done) {
    const yS = -24
    parts.push({ prop: { kind: 'path', points: [{ x: B.x, y: -8 }, { x: B.x, y: yS - 6 }] }, group: 0 })
    parts.push({ prop: { kind: 'span', from: { x: B.x, y: yS }, to: { x: B.x, y: yS }, tex: 'x', shift: 0, side: -1 }, group: [0, 1] })
  }
  return finish(parts, arrows, o.body, done && o.load ? { ...o.load, F: o.F, dirs: [{ x: 0, y: 0 }, { x: 1, y: 0 }], travel } : null)
}

// Name über einer waagrechten Feder
function sideAbove(from: Pt, to: Pt): 1 | -1 {
  // links der Richtung zeigt die Normale (−dy, dx): für from → to nach rechts ist das oben
  const ny = to.x - from.x
  return ny > 0 ? 1 : -1
}

// ---------------------------------------------------------------- Kraftmesser zwischen zwei Rollen

export type MeterSpec = {
  readonly F: number
  readonly stage: 'given' | 'done'
  readonly loadTex: string
  readonly forceTex: string
  readonly body: string
  readonly load?: Omit<LoadSpec, 'F'>
}

export function meterFigure(o: MeterSpec): ForceFigure {
  const done = o.stage === 'done'
  const half = 34
  const edge = 92
  const r = 12
  const yr = 8
  const travel = 30
  const parts: Part[] = [{ prop: { kind: 'floor', y: 0, x0: -edge, x1: edge }, group: 0 }]
  const arrows: Arrow[] = []
  for (const s of [-1, 1] as const) {
    const P = { x: s * (edge + 14), y: yr - r }
    const end = { x: s * half, y: yr }
    const xr = P.x + s * r
    const top = -70
    const g = s < 0 ? 1 : 2
    const gb = s < 0 ? 3 : 4
    parts.push({ prop: { kind: 'pulley', center: P, r, mount: { x: s * edge, y: 0 } }, group: 0 })
    parts.push({ prop: { kind: 'rope', points: [end, { x: P.x, y: yr }] }, group: [g, 0] })
    parts.push({ prop: { kind: 'rope', points: [{ x: xr, y: P.y }, { x: xr, y: top }] }, group: [0, gb] })
    const c = { x: xr, y: top - 13 }
    parts.push({ prop: { kind: 'box', center: c, w: 26, h: 26, angle: 0, main: false }, group: gb })
    parts.push({ prop: { kind: 'text', at: c, tex: o.loadTex }, group: gb })
    if (done) arrows.push({ id: s < 0 ? 'sl' : 'sr', tex: o.forceTex, size: LONG, tone: 'b', from: end, angle: s < 0 ? 180 : 0, group: g, at: 'below' })
  }
  parts.push({ prop: { kind: 'spring', from: { x: -half, y: yr }, to: { x: half, y: yr }, coils: 7, width: WIDTH, tex: T`\text{Kraftmesser}`, side: sideAbove({ x: -1, y: 0 }, { x: 1, y: 0 }), at: 0.5 }, group: [1, 2] })
  return finish(parts, arrows, o.body, done && o.load ? { ...o.load, F: o.F, dirs: [{ x: 0, y: 0 }, { x: -0.5, y: 0 }, { x: 0.5, y: 0 }, { x: 0, y: -0.5 }, { x: 0, y: -0.5 }], travel } : null)
}

// ---------------------------------------------------------------- Kennlinie

export type KennLine = {
  // Federkonstante in N/m; start: Stelle (in der Einheit der Achse), an der die Kraft 0 ist (Länge ohne Last, sonst 0)
  readonly D: number
  readonly start?: number
  readonly label?: string
  readonly color: GraphColor
  readonly dashed?: boolean
}
export type KennPoint = { readonly x: number; readonly F: number; readonly label?: string; readonly color: GraphColor; readonly hollow?: boolean }
export type KennSpec = {
  readonly lines: readonly KennLine[]
  readonly points: readonly KennPoint[]
  // größte Werte im Bild (Einheit der Achse bzw. N), Einheit der waagrechten Achse und ihr Zeichen (x oder l)
  readonly xMax: number
  readonly FMax: number
  readonly unit: 'cm' | 'mm'
  readonly xSym: string
  readonly caption: string
}

const PER_M = { cm: 100, mm: 1000 } as const

// Kraft in N an der Stelle x (Einheit der Achse) auf einer Geraden der Kennlinie
export const kennForce = (l: KennLine, x: number, unit: 'cm' | 'mm') => (l.D * (x - (l.start ?? 0))) / PER_M[unit]

export function kennGraph(o: KennSpec): GraphFigure {
  const x1 = o.xMax * 1.06
  const y1 = o.FMax * 1.1
  const lines: GraphLine[] = o.lines.map((l) => {
    const a = l.start ?? 0
    // bis zum Rand des Bilds (rechts oder oben)
    const xEnd = Math.min(x1, a + (y1 * PER_M[o.unit]) / l.D)
    return { from: [a, 0], to: [xEnd, kennForce(l, xEnd, o.unit)], color: l.color, ...(l.dashed ? { dashed: true } : {}), ...(l.label ? { label: l.label } : {}) }
  })
  const points: GraphPoint[] = o.points.map((p) => ({ at: [p.x, p.F], color: p.color, ...(p.label ? { label: p.label } : {}), ...(p.hollow ? { hollow: true } : {}) }))
  return {
    curves: [],
    lines,
    points,
    views: [{ x0: -o.xMax * 0.08, x1, y0: -o.FMax * 0.1, y1 }],
    caption: o.caption,
    axisNames: { x: T`${o.xSym} \text{ in } \mathrm{${o.unit}}`, y: T`F \text{ in } \mathrm{N}` },
  }
}
