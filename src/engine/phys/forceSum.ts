import type { DrawAngle, DrawArrow, DrawColor, DrawPoint, DrawPolygon, DrawSegment, VectorDrawing } from '../linalg/figures.ts'

// Bild „Kräfteparallelogramm und Krafteck“ (Physik, M10 Schritt 3b-1): Kräfte als Pfeile an einem gemeinsamen Punkt, im
// Verhältnis ihrer Beträge. Als reine Daten für das Vektorbild (linalg/figures.ts, gezeichnet von ui/draw/VectorFigure.tsx,
// ohne Gitter: scene). Beim Ergebnis lässt „Abspielen“ die Kräfte aneinandergleiten (Krafteck) und die resultierende Kraft
// entstehen; im Gleichgewicht schließt sich das Krafteck. Vor dem Ergebnis zeigt das Bild nur Gegebenes: Unbekannte Kräfte
// stehen gar nicht oder gleich lang da (mit Hinweis „nicht maßstäblich“).
//
// Koordinaten in Einheiten des Bilds (der längste Pfeil ist LONG lang), y nach oben, Winkel in Grad gegen die x-Achse, gegen
// den Uhrzeigersinn.

export type V2 = readonly [number, number]

const T = String.raw
const RAD = Math.PI / 180
// Länge des längsten Pfeils im Bild
export const LONG = 4
export const dirOf = (deg: number): V2 => [Math.cos(deg * RAD), Math.sin(deg * RAD)]
const scaled = (deg: number, length: number): V2 => [Math.cos(deg * RAD) * length, Math.sin(deg * RAD) * length]
const plus = (a: V2, b: V2): V2 => [a[0] + b[0], a[1] + b[1]]
const minus = (a: V2, b: V2): V2 => [a[0] - b[0], a[1] - b[1]]
const times = (a: V2, k: number): V2 => [a[0] * k, a[1] * k]
const O: V2 = [0, 0]

export type SumForce = {
  // Name als LaTeX, z. B. F_1
  readonly name: string
  // Betrag (in der Einheit der Aufgabe) und Richtung (Grad gegen die x-Achse)
  readonly size: number
  readonly angle: number
  readonly color: DrawColor
  // Name des Winkels gegen die x-Achse (Bogen), z. B. \alpha; ohne: kein Bogen
  readonly angleName?: string
}

// Achsen durch den Angriffspunkt, gestrichelt, mit Namen am Ende (nach rechts und nach oben); reach: so weit reichen sie
function axes(reach: number, names: readonly [string, string]): DrawSegment[] {
  return [
    { from: [-reach, 0], to: [reach, 0], color: 'muted', dashed: true, label: names[0], labelAt: 1 },
    { from: [0, -reach], to: [0, reach], color: 'muted', dashed: true, label: names[1], labelAt: 1 },
  ]
}

// Bogen vom Strahl nach rechts bis zur Kraft, gegen den Uhrzeigersinn (auch über 180°)
function fromX(f: SumForce, k: number, color: DrawColor = 'muted'): DrawAngle {
  const length = f.size * k
  return { at: O, u: [length, 0], v: scaled(f.angle, length), color, label: f.angleName, ccw: true }
}

// ---------------------------------------------------------------- zwei Kräfte: Kräfteparallelogramm

export type PairMistake =
  // Beträge einfach addiert: ein Pfeil so lang wie F1 + F2 in Richtung der resultierenden Kraft
  | { readonly kind: 'sum'; readonly caption: string }
  // Minus im Kosinussatz: Das ist die Länge der anderen Diagonale (F1 − F2)
  | { readonly kind: 'diagonal'; readonly caption: string }

export type PairSpec = {
  readonly f1: SumForce
  readonly f2: SumForce
  // Winkel zwischen den Kräften als Bogen (Name, z. B. \varphi), bei 90° ein rechter Winkel
  readonly between?: string
  // resultierende Kraft (nur beim Ergebnis): Name und ob sie gegeben ist (dann auch vor dem Ergebnis da)
  readonly result: { readonly name: string; readonly given: boolean }
  // gegeben: F2 unbekannt (bei „Teilkraft gesucht“), also vorher nicht im Bild
  readonly unknown?: 'f2'
  readonly mistake?: PairMistake
}

export function pairDrawing(spec: PairSpec, stage: 'given' | 'done'): VectorDrawing {
  const v1 = scaled(spec.f1.angle, spec.f1.size)
  const v2 = scaled(spec.f2.angle, spec.f2.size)
  const sum = plus(v1, v2)
  const k = LONG / Math.max(spec.f1.size, spec.f2.size, Math.hypot(...sum), spec.mistake?.kind === 'sum' ? spec.f1.size + spec.f2.size : 0)
  const a1 = times(v1, k)
  const a2 = times(v2, k)
  const r = times(sum, k)
  const done = stage === 'done'
  const showF2 = done || spec.unknown !== 'f2'
  const arrows: DrawArrow[] = [{ from: O, to: a1, color: spec.f1.color, label: spec.f1.name }]
  if (showF2) arrows.push({ from: O, to: a2, color: spec.f2.color, label: spec.f2.name })
  const segments: DrawSegment[] = []
  const angles: DrawAngle[] = []
  if (spec.between && showF2) angles.push({ at: O, u: a1, v: a2, color: 'muted', label: Math.abs(Math.abs(spec.f2.angle - spec.f1.angle) - 90) < 1e-9 ? undefined : spec.between })
  if (done) {
    // Parallelogramm: die beiden Kräfte gleiten an die Spitze der anderen, dann die Diagonale
    arrows.push({ from: a1, to: r, color: spec.f2.color, slideFrom: O, phase: 1 }, { from: a2, to: r, color: spec.f1.color, slideFrom: O, phase: 1 })
    arrows.push({ from: O, to: r, color: 'r', label: spec.result.name, phase: 2 })
  } else if (spec.result.given) {
    arrows.push({ from: O, to: r, color: 'r', label: spec.result.name })
    // Richtung von F2 (senkrecht zu F1) gestrichelt, damit man sieht, wohin die gesuchte Kraft zeigt
    segments.push({ from: a1, to: r, color: 'muted', dashed: true })
  }
  const parts = [
    `Die Kräfte $${spec.f1.name}$${showF2 ? ` und $${spec.f2.name}$` : ''} am gemeinsamen Angriffspunkt, im Verhältnis ihrer Beträge.`,
    ...(!done && spec.result.given ? [`Violett: die resultierende Kraft $${spec.result.name}$, gestrichelt die Richtung der gesuchten Kraft.`] : []),
    ...(done ? [`Abspielen: Jede Kraft gleitet an die Spitze der anderen; die Diagonale des Parallelogramms ist die resultierende Kraft $${spec.result.name}$ (violett).`] : []),
  ]
  let mistake: VectorDrawing['mistake']
  if (done && spec.mistake) {
    if (spec.mistake.kind === 'sum') {
      const length = (spec.f1.size + spec.f2.size) * k
      const d = Math.hypot(...r)
      mistake = { arrows: [{ from: O, to: times(r, length / d), color: 'bad' }], segments: [], caption: spec.mistake.caption }
    } else {
      mistake = { arrows: [{ from: a2, to: a1, color: 'bad' }], segments: [], caption: spec.mistake.caption }
    }
  }
  return { dim: 2, scene: true, arrows, points: [{ at: O }], segments, polygons: [], angles, caption: parts.join(' '), extent: [O, a1, a2, r], ...(mistake ? { mistake } : {}) }
}

// ---------------------------------------------------------------- eine Kraft und ihre Komponenten

export type ComponentSpec = {
  readonly force: SumForce
  // Bezug des gegebenen Winkels: gegen die Waagerechte (h) oder gegen die Senkrechte (v), Name des Winkels
  readonly ref: 'h' | 'v'
  readonly angleName: string
  // Namen der Komponenten (waagerecht, senkrecht)
  readonly names: readonly [string, string]
  // Achsen: waagerecht (x) und senkrecht (y), wenn die Aufgabe so heißt
  readonly axisNames: readonly [string, string]
  // Worte für den Bezug des Winkels und die beiden Richtungen (sonst Waagerechte bzw. Senkrechte, waagerecht und senkrecht);
  // Treideln: Winkel mit dem Kanal, längs und quer (Blick von oben)
  readonly words?: { readonly ref: string; readonly x: string; readonly y: string }
}

export function componentDrawing(spec: ComponentSpec, stage: 'given' | 'done'): VectorDrawing {
  const f = scaled(spec.force.angle, LONG)
  const fx: V2 = [f[0], 0]
  const fy: V2 = [0, f[1]]
  const reach = LONG + 0.6
  const segments: DrawSegment[] = [
    { from: [-0.6, 0], to: [reach, 0], color: 'muted', dashed: true, label: spec.axisNames[0], labelAt: 1 },
    { from: [0, f[1] > 0 ? -0.6 : 0.6], to: [0, f[1] > 0 ? reach : -reach], color: 'muted', dashed: true, label: spec.axisNames[1], labelAt: 1 },
  ]
  const ref: V2 = spec.ref === 'h' ? [LONG, 0] : [0, Math.sign(f[1]) * LONG]
  const angles: DrawAngle[] = [{ at: O, u: ref, v: f, color: 'muted', label: spec.angleName }]
  const arrows: DrawArrow[] = [{ from: O, to: f, color: spec.force.color, label: spec.force.name }]
  const done = stage === 'done'
  if (done) {
    arrows.push({ from: O, to: fx, color: 'c', label: spec.names[0], phase: 1 }, { from: O, to: fy, color: 'c', label: spec.names[1], phase: 1 })
    segments.push({ from: fx, to: f, color: 'muted', dashed: true, phase: 1 }, { from: fy, to: f, color: 'muted', dashed: true, phase: 1 })
  }
  const words = spec.words ?? { ref: spec.ref === 'h' ? 'gegen die Waagerechte' : 'gegen die Senkrechte', x: 'waagerecht', y: 'senkrecht' }
  const caption = done
    ? `Abspielen: Die Kraft $${spec.force.name}$ zerfällt in ihre Komponenten $${spec.names[0]}$ (${words.x}) und $${spec.names[1]}$ (${words.y}); die Kraft ist die Diagonale des Rechtecks aus beiden.`
    : `Die Kraft $${spec.force.name}$ mit dem Winkel $${spec.angleName}$ ${words.ref}.`
  return { dim: 2, scene: true, arrows, points: [{ at: O }], segments, polygons: [], angles, caption, extent: [O, f, [reach, 0], [-0.6, 0]] }
}

// ---------------------------------------------------------------- mehrere Kräfte: Krafteck

export type PolygonSpec = {
  readonly forces: readonly SumForce[]
  // sum: resultierende Kraft vom Start zur Spitze der Kette; balance: die gesuchte Kraft schließt das Krafteck (Gleichgewicht)
  readonly mode: 'sum' | 'balance'
  readonly result: SumForce
  readonly axisNames: readonly [string, string]
  // typischer Fehler als roter Pfeil am Angriffspunkt (Betrag und Richtung in der Einheit der Aufgabe)
  readonly mistake?: { readonly size: number; readonly angle: number; readonly caption: string }
}

export function polygonDrawing(spec: PolygonSpec, stage: 'given' | 'done'): VectorDrawing {
  const vs = spec.forces.map((f) => scaled(f.angle, f.size))
  const chain: V2[] = [O]
  for (const v of vs) chain.push(plus(chain[chain.length - 1], v))
  const done = stage === 'done'
  // Maßstab: vor dem Ergebnis nur nach den gegebenen Kräften (sonst würden sie klein), danach auch nach dem Ergebnis
  const longest = Math.max(...spec.forces.map((f) => f.size), ...(done ? [spec.result.size, spec.mistake?.size ?? 0] : []))
  const k = LONG / longest
  const at = (p: V2) => times(p, k)
  const arrows: DrawArrow[] = spec.forces.map((f, i) => ({ from: O, to: at(vs[i]), color: f.color, label: f.name }))
  const angles: DrawAngle[] = []
  const n = spec.forces.length
  const res = at(scaled(spec.result.angle, spec.result.size))
  const star: V2[] = [O, ...vs.map(at), ...(done ? [res] : [])]
  const reach = Math.max(1.2, ...star.map((p) => Math.max(Math.abs(p[0]), Math.abs(p[1])))) + 0.5
  const extent: V2[] = [...star, [reach, 0], [-reach, 0], [0, reach], [0, -reach]]
  if (done) {
    // Krafteck rechts neben den Kräften: jede Kraft gleitet vom Angriffspunkt an die Spitze der vorigen
    const rel = chain.map(at)
    const P: V2 = [reach + 1 - Math.min(...rel.map((p) => p[0])), 0]
    const Q = (p: V2) => plus(P, p)
    for (let i = 0; i < n; i++) arrows.push({ from: Q(rel[i]), to: Q(rel[i + 1]), color: spec.forces[i].color, slideFrom: O, phase: i + 1 })
    if (spec.mode === 'sum') {
      // vom Anfang des Kraftecks zur letzten Spitze: die resultierende Kraft, dazu am Angriffspunkt
      arrows.push({ from: P, to: Q(rel[n]), color: 'r', phase: n + 1 }, { from: O, to: res, color: 'r', label: spec.result.name, phase: n + 1 })
    } else {
      // Gleichgewicht: die gesuchte Kraft schließt das Krafteck und greift am Angriffspunkt an
      arrows.push({ from: Q(rel[n]), to: P, color: 'r', phase: n + 1 }, { from: O, to: res, color: 'r', label: spec.result.name, phase: n + 1 })
    }
    if (spec.result.angleName) angles.push({ ...fromX(spec.result, k, 'r'), phase: n + 1 })
    extent.push(...rel.map(Q))
  }
  const names = spec.forces.map((f) => `$${f.name}$`)
  const list = `${names.slice(0, -1).join(', ')} und ${names.at(-1)}`
  const parts = [`Die Kräfte ${list} am gemeinsamen Angriffspunkt, im Verhältnis ihrer Beträge.`]
  if (done)
    parts.push(
      spec.mode === 'sum'
        ? `Abspielen: Rechts werden die Kräfte aneinandergelegt (Krafteck); vom Anfang zur letzten Spitze reicht die resultierende Kraft $${spec.result.name}$ (violett), die links am Angriffspunkt angreift.`
        : `Abspielen: Rechts werden die Kräfte aneinandergelegt; die gesuchte Kraft $${spec.result.name}$ (violett) führt zurück zum Anfang, das Krafteck schließt sich. Links greift sie am Angriffspunkt an.`,
    )
  let mistake: VectorDrawing['mistake']
  if (done && spec.mistake) {
    const tip = at(scaled(spec.mistake.angle, spec.mistake.size))
    mistake = { arrows: [{ from: O, to: tip, color: 'bad' }], segments: [], caption: spec.mistake.caption }
    extent.push(tip)
  }
  return { dim: 2, scene: true, arrows, points: [{ at: O }], segments: axes(reach, spec.axisNames), polygons: [], angles, caption: parts.join(' '), extent, ...(mistake ? { mistake } : {}) }
}

// ---------------------------------------------------------------- Last an zwei Seilen: Knoten und Krafteck

export type KnotSpec = {
  // Neigung der Seile gegen die Waagerechte: Seil 1 nach links oben, Seil 2 nach rechts oben
  readonly alpha: number
  readonly beta: number
  // Winkel im Bild gegen die Waagerechte (h) oder gegen die Senkrechte (v); Namen der beiden Winkel
  readonly ref: 'h' | 'v'
  readonly angleNames: readonly [string, string]
  readonly names: readonly [string, string]
  readonly weight: string
  // Beträge (Seil 1, Seil 2, Gewichtskraft); ohne: alle Pfeile gleich lang (vor dem Ergebnis, nicht maßstäblich)
  readonly sizes?: readonly [number, number, number]
  // typischer Fehler: falsche Seilkräfte; das Krafteck mit ihnen schließt sich nicht
  readonly mistake?: { readonly sizes: readonly [number, number]; readonly caption: string }
  // zwei Ketten von den Ecken der Last zu einem Haken darüber (Kran, Schild, Bild am Nagel): kein Knoten, die Kräfte greifen an der Last an
  readonly sling?: true
}

export function knotDrawing(spec: KnotSpec, stage: 'given' | 'done'): VectorDrawing {
  if (spec.sling) return slingDrawing(spec, stage)
  const u1 = dirOf(180 - spec.alpha)
  const u2 = dirOf(spec.beta)
  const down: V2 = [0, -1]
  const done = stage === 'done' && spec.sizes !== undefined
  const k = spec.sizes ? LONG / Math.max(...spec.sizes, ...(spec.mistake?.sizes ?? [])) : 0
  const [l1, l2, lg] = spec.sizes && done ? spec.sizes.map((s) => s * k) : [2.6, 2.6, 2.6]
  const rope = Math.max(l1, l2) + 1
  const arrows: DrawArrow[] = [
    { from: O, to: times(u1, l1), color: 'a', label: spec.names[0] },
    { from: O, to: times(u2, l2), color: 'b', label: spec.names[1] },
    { from: O, to: times(down, lg), color: 'c', label: spec.weight },
  ]
  // Seile bis zu den Befestigungen, darunter die Last
  const hang = lg + 0.4
  const segments: DrawSegment[] = [
    { from: O, to: times(u1, rope), color: 'muted' },
    { from: O, to: times(u2, rope), color: 'muted' },
    { from: O, to: [0, -hang], color: 'muted' },
  ]
  const polygons: DrawPolygon[] = [
    {
      points: [
        [-0.6, -hang],
        [0.6, -hang],
        [0.6, -hang - 0.8],
        [-0.6, -hang - 0.8],
      ],
      color: 'muted',
    },
  ]
  const points: DrawPoint[] = [{ at: O }, { at: times(u1, rope), color: 'muted' }, { at: times(u2, rope), color: 'muted' }]
  const angles: DrawAngle[] = []
  if (spec.ref === 'h') {
    segments.push({ from: [-rope * Math.cos(spec.alpha * RAD), 0], to: [rope * Math.cos(spec.beta * RAD), 0], color: 'muted', dashed: true })
    angles.push({ at: O, u: [-l1, 0], v: times(u1, l1), color: 'muted', label: spec.angleNames[0] }, { at: O, u: [l2, 0], v: times(u2, l2), color: 'muted', label: spec.angleNames[1] })
  } else {
    segments.push({ from: O, to: [0, rope * Math.max(Math.sin(spec.alpha * RAD), Math.sin(spec.beta * RAD))], color: 'muted', dashed: true })
    angles.push({ at: O, u: [0, l1], v: times(u1, l1), color: 'muted', label: spec.angleNames[0] }, { at: O, u: [0, l2], v: times(u2, l2), color: 'muted', label: spec.angleNames[1] })
  }
  const extent: V2[] = [O, times(u1, rope), times(u2, rope), [0, -hang - 0.8]]
  const parts: string[] = []
  let mistake: VectorDrawing['mistake']
  if (done) {
    // Krafteck: erst die Gewichtskraft nach unten, dann Seil 1, dann Seil 2 zurück zum Anfang. Bei flachen Seilen unter dem
    // Knoten (sonst würde das Bild sehr breit), bei steilen rechts daneben
    const flat = Math.max(spec.alpha, spec.beta) < 40
    const P: V2 = flat ? [(l1 * Math.cos(spec.alpha * RAD)) / 2, -hang - 1.8] : [rope * Math.cos(spec.beta * RAD) + 1 + l1 * Math.cos(spec.alpha * RAD), 0]
    const g = plus(P, times(down, lg))
    const c1 = plus(g, times(u1, l1))
    arrows.push(
      { from: P, to: g, color: 'c', slideFrom: O, phase: 1 },
      { from: g, to: c1, color: 'a', slideFrom: O, phase: 2 },
      { from: c1, to: plus(c1, times(u2, l2)), color: 'b', slideFrom: O, phase: 3 },
    )
    extent.push(P, g, c1)
    parts.push(`Kräfte am Knoten im Verhältnis ihrer Beträge. Abspielen: Die drei Kräfte werden ${flat ? 'darunter' : 'rechts'} aneinandergelegt; im Gleichgewicht schließt sich das Krafteck, ihre Summe ist $\\vec 0$.`)
    if (spec.mistake) {
      // falsches Krafteck auf der anderen Seite (erst Seil 2, dann Seil 1), damit es die richtigen Pfeile nicht verdeckt
      const m2 = plus(g, times(u2, spec.mistake.sizes[1] * k))
      const m1 = plus(m2, times(u1, spec.mistake.sizes[0] * k))
      mistake = {
        arrows: [
          { from: g, to: m2, color: 'bad' },
          { from: m2, to: m1, color: 'bad' },
        ],
        segments: [{ from: m1, to: P, color: 'bad', dashed: true }],
        caption: spec.mistake.caption,
      }
      extent.push(m2, m1)
    }
  } else {
    const ropes = spec.names[0] === spec.names[1] ? `die Seilkraft $${spec.names[0]}$ längs jedes Seils` : `die Seilkräfte $${spec.names[0]}$ und $${spec.names[1]}$ längs der Seile`
    parts.push(`Kräfte am Knoten: $${spec.weight}$ nach unten, ${ropes} (Pfeile nicht maßstäblich).`)
  }
  return { dim: 2, scene: true, arrows, points, segments, polygons, angles, caption: parts.join(' '), extent, ...(mistake ? { mistake } : {}) }
}

// Last an zwei gleich geneigten Ketten, die oben an einem Haken zusammenlaufen: Kette 1 von der linken Ecke nach rechts oben, Kette 2 von der
// rechten Ecke nach links oben; die Kettenkräfte greifen an den Ecken an, die Gewichtskraft in der Mitte. Krafteck rechts daneben.
function slingDrawing(spec: KnotSpec, stage: 'given' | 'done'): VectorDrawing {
  const alpha = spec.alpha
  const u1 = dirOf(alpha)
  const u2 = dirOf(180 - alpha)
  const down: V2 = [0, -1]
  const done = stage === 'done' && spec.sizes !== undefined
  const k = spec.sizes ? LONG / Math.max(...spec.sizes, ...(spec.mistake?.sizes ?? [])) : 0
  const [l1, l2, lg] = spec.sizes && done ? spec.sizes.map((s) => s * k) : [2.6, 2.6, 2.6]
  // halbe Breite zwischen den Ecken so, dass die Ketten länger sind als die Pfeile
  const a = (Math.max(l1, l2) + 0.6) * Math.cos(alpha * RAD)
  const H: V2 = [0, a * Math.tan(alpha * RAD)]
  const A1: V2 = [-a, 0]
  const A2: V2 = [a, 0]
  const C: V2 = [0, -0.5]
  const arrows: DrawArrow[] = [
    { from: A1, to: plus(A1, times(u1, l1)), color: 'a', label: spec.names[0] },
    { from: A2, to: plus(A2, times(u2, l2)), color: 'b', label: spec.names[1] },
    { from: C, to: plus(C, times(down, lg)), color: 'c', label: spec.weight },
  ]
  const segments: DrawSegment[] = [
    { from: A1, to: H, color: 'muted' },
    { from: A2, to: H, color: 'muted' },
    // Seil des Krans bzw. Nagel über dem Haken
    { from: H, to: plus(H, [0, 0.9]), color: 'muted' },
  ]
  const polygons: DrawPolygon[] = [
    {
      points: [
        [-a - 0.4, 0],
        [a + 0.4, 0],
        [a + 0.4, -1],
        [-a - 0.4, -1],
      ],
      color: 'muted',
    },
  ]
  const points: DrawPoint[] = [{ at: H, color: 'muted' }, { at: A1 }, { at: A2 }]
  const angles: DrawAngle[] = []
  if (spec.ref === 'v') {
    segments.push({ from: H, to: plus(H, [0, -H[1]]), color: 'muted', dashed: true })
    angles.push({ at: H, u: [0, -1.5], v: minus(A1, H), color: 'muted', label: spec.angleNames[0] }, { at: H, u: [0, -1.5], v: minus(A2, H), color: 'muted', label: spec.angleNames[1] })
  } else {
    angles.push({ at: A1, u: [1.5, 0], v: times(u1, 1.5), color: 'muted', label: spec.angleNames[0] }, { at: A2, u: [-1.5, 0], v: times(u2, 1.5), color: 'muted', label: spec.angleNames[1] })
  }
  const extent: V2[] = [A1, A2, plus(H, [0, 0.9]), [-a - 0.4, -1], plus(C, times(down, lg)), plus(A1, times(u1, l1)), plus(A2, times(u2, l2))]
  const parts: string[] = []
  let mistake: VectorDrawing['mistake']
  if (done) {
    const wide = Math.max(l1, ...(spec.mistake ? spec.mistake.sizes.map((m) => m * k) : [])) * Math.cos(alpha * RAD)
    const P: V2 = [a + 1.4 + wide, 0]
    const g = plus(P, times(down, lg))
    const c1 = plus(g, times(u1, l1))
    arrows.push(
      { from: P, to: g, color: 'c', slideFrom: C, phase: 1 },
      { from: g, to: c1, color: 'a', slideFrom: A1, phase: 2 },
      { from: c1, to: plus(c1, times(u2, l2)), color: 'b', slideFrom: A2, phase: 3 },
    )
    extent.push(P, g, c1)
    parts.push(`Kräfte an der Last im Verhältnis ihrer Beträge. Abspielen: Die drei Kräfte werden rechts aneinandergelegt; im Gleichgewicht schließt sich das Krafteck, ihre Summe ist $\\vec 0$.`)
    if (spec.mistake) {
      const m2 = plus(g, times(u2, spec.mistake.sizes[1] * k))
      const m1 = plus(m2, times(u1, spec.mistake.sizes[0] * k))
      mistake = {
        arrows: [
          { from: g, to: m2, color: 'bad' },
          { from: m2, to: m1, color: 'bad' },
        ],
        segments: [{ from: m1, to: P, color: 'bad', dashed: true }],
        caption: spec.mistake.caption,
      }
      extent.push(m2, m1)
    }
  } else {
    const ropes = spec.names[0] === spec.names[1] ? `an jeder Ecke die Kraft $${spec.names[0]}$ längs der Kette` : `die Kräfte $${spec.names[0]}$ und $${spec.names[1]}$ längs der Ketten`
    parts.push(`Kräfte an der Last: $${spec.weight}$ nach unten, ${ropes} zum Haken (Pfeile nicht maßstäblich).`)
  }
  return { dim: 2, scene: true, arrows, points, segments, polygons, angles, caption: parts.join(' '), extent, ...(mistake ? { mistake } : {}) }
}

// ---------------------------------------------------------------- durchhängendes Seil: Maße

export type SagSpec = {
  // tan: Abstand der Befestigungen d und Durchhang h; sin: Länge des Seils L und Durchhang h
  readonly geometry: 'tan' | 'sin'
  // wahrer Winkel gegen die Waagerechte
  readonly alpha: number
  readonly spanName: string
  readonly sagName: string
}

// Seil mit Last in der Mitte, Maßlinien für die Spannweite bzw. die Länge einer Hälfte und den Durchhang. Ein sehr flaches Seil
// wird steiler gezeichnet (sonst wäre der Durchhang nicht zu sehen), dann mit Hinweis.
export function sagDrawing(spec: SagSpec): VectorDrawing {
  const shown = Math.max(spec.alpha, 12)
  const half = 4
  const h = half * Math.tan(shown * RAD)
  const left: V2 = [-half, h]
  const right: V2 = [half, h]
  const segments: DrawSegment[] = [
    { from: O, to: left, color: 'a' },
    { from: O, to: right, color: 'a' },
    { from: left, to: right, color: 'muted', dashed: true },
    // Durchhang: senkrecht von der Verbindungslinie bis zum Knoten
    { from: [0, h], to: O, color: 'c', label: spec.sagName, labelAt: 0.5 },
  ]
  if (spec.geometry === 'tan') segments.push({ from: [-half, h + 0.7], to: [half, h + 0.7], color: 'c', label: spec.spanName, labelAt: 0.5 })
  else segments.push({ from: plus(left, [0.35, 0.55]), to: plus(O, [0.35, 0.55]), color: 'c', label: T`\tfrac{${spec.spanName}}{2}`, labelAt: 0.5 })
  const polygons: DrawPolygon[] = [
    {
      points: [
        [-0.5, -0.4],
        [0.5, -0.4],
        [0.5, -1.1],
        [-0.5, -1.1],
      ],
      color: 'muted',
    },
  ]
  const angles: DrawAngle[] = [{ at: left, u: [2.2, 0], v: minus(O, left), color: 'muted', label: T`\alpha` }]
  const steep = shown > spec.alpha + 1e-9
  const caption = `${spec.geometry === 'tan' ? `Spannweite $${spec.spanName}$ zwischen den Befestigungen` : `Jede Hälfte des Seils ist $\\frac{${spec.spanName}}{2}$ lang`}, Durchhang $${spec.sagName}$ in der Mitte; $\\alpha$ ist die Neigung des Seils gegen die Waagerechte.${steep ? ' Der Durchhang ist größer gezeichnet, als er ist.' : ''}`
  return { dim: 2, scene: true, arrows: [], points: [{ at: O }, { at: left, color: 'muted' }, { at: right, color: 'muted' }], segments, polygons, angles, caption, extent: [left, right, [0, -1.1], [0, h + 1.2]] }
}

// ---------------------------------------------------------------- zwei Schlepper: Kraft in zwei Richtungen zerlegen

export type TowSpec = {
  // Neigung der Seile gegen die Fahrtrichtung (nach rechts): Seil 1 nach links oben gedreht (α), Seil 2 nach rechts unten (β)
  readonly alpha: number
  readonly beta: number
  readonly names: readonly [string, string]
  readonly total: string
  // Beträge (Seil 1, Seil 2, gesamte Kraft); nur beim Ergebnis
  readonly sizes?: readonly [number, number, number]
}

export function towDrawing(spec: TowSpec, stage: 'given' | 'done'): VectorDrawing {
  const u1 = dirOf(spec.alpha)
  const u2 = dirOf(-spec.beta)
  const done = stage === 'done' && spec.sizes !== undefined
  const k = spec.sizes ? (LONG + 1.5) / Math.max(...spec.sizes) : 0
  const [l1, l2, lf] = done ? spec.sizes!.map((s) => s * k) : [3, 3, 3]
  const rope = Math.max(l1, l2) + 1.2
  // Rumpf links vom Bug (Angriffspunkt der Seile)
  const polygons: DrawPolygon[] = [
    {
      points: [
        [0, 0],
        [-0.9, 0.55],
        [-2.4, 0.55],
        [-2.4, -0.55],
        [-0.9, -0.55],
      ],
      color: 'muted',
    },
  ]
  const segments: DrawSegment[] = [
    { from: O, to: times(u1, rope), color: 'muted' },
    { from: O, to: times(u2, rope), color: 'muted' },
    { from: O, to: [rope, 0], color: 'muted', dashed: true },
  ]
  const angles: DrawAngle[] = [
    { at: O, u: [rope * 0.6, 0], v: times(u1, rope * 0.6), color: 'muted', label: T`\alpha` },
    { at: O, u: [rope * 0.6, 0], v: times(u2, rope * 0.6), color: 'muted', label: T`\beta` },
  ]
  const arrows: DrawArrow[] = [{ from: O, to: [lf, 0], color: 'r', label: spec.total }]
  const points: DrawPoint[] = [{ at: O }, { at: times(u1, rope), color: 'muted' }, { at: times(u2, rope), color: 'muted' }]
  const extent: V2[] = [O, times(u1, rope), times(u2, rope), [-2.4, 0], [rope, 0]]
  let caption = `Blick von oben: der Bug, die beiden Schleppseile und die gesamte Zugkraft $${spec.total}$ in Fahrtrichtung (violett).`
  if (done) {
    const a1 = times(u1, l1)
    const a2 = times(u2, l2)
    arrows.push(
      { from: O, to: a1, color: 'a', label: spec.names[0], phase: 2 },
      { from: O, to: a2, color: 'b', label: spec.names[1], phase: 2 },
      { from: a1, to: plus(a1, a2), color: 'b', slideFrom: O, phase: 3 },
    )
    // Parallelen zu den Seilen durch die Spitze der gesamten Kraft: Dort schneiden sie die Seile
    segments.push({ from: [lf, 0], to: a1, color: 'muted', dashed: true, phase: 1 }, { from: [lf, 0], to: a2, color: 'muted', dashed: true, phase: 1 })
    caption = `Blick von oben, Kräfte im Verhältnis ihrer Beträge. Abspielen: Parallelen zu den Seilen durch die Spitze von $${spec.total}$ schneiden die Seile; dort enden die Seilkräfte $${spec.names[0]}$ und $${spec.names[1]}$. Aneinandergelegt ergeben sie wieder $${spec.total}$.`
  }
  return { dim: 2, scene: true, arrows, points, segments, polygons, angles, caption, extent }
}
