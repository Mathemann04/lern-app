import { type ReactNode, useEffect, useRef, useState } from 'react'
import { type FigAngle, type PlanarFigure, type PlanarLoad, type PlanarReaction, type PlanarSupport, type Wobble, figureScale, scalePoints, wobbleAt } from '../../engine/mech/planarFigure.ts'
import type { Pt } from '../../engine/mech/planar.ts'
import { Formula } from '../Formula.tsx'

// Was mit eingeblendetem typischem Fehler rot wird: Lagerkräfte (nach Namen) und eine Last (Nummer in figure.loads);
// gilt auch für den Balken in StaticsFigure.tsx
export type Highlight = { readonly names: ReadonlySet<string>; readonly load?: number } | null

// Pfeile zum Antippen (M11 Schritt 2b-1, „Welcher Pfeil ist falsch?“): Lagerkräfte und Lasten nach ihrem Namen; found ist der
// gefundene falsche Pfeil (rot). Die Flächen zum Antippen sind breiter als die Pfeile und schließen den Namen ein; für Tastatur
// und Vorlesehilfen gibt es dieselben Antworten als Knöpfe unter dem Bild
export type ArrowTap = {
  readonly labels: ReadonlySet<string>
  readonly onTap: (label: string) => void
  readonly found?: string | null
}

// Ebenes Tragwerk als Bild (M11 Schritt 1b-1, docs/PLAN-M11.md „Bilder“): Balken, Winkel und Rahmen, Lager wie im Skript
// (Festlager direkt auf der Schraffur, Loslager mit Strich und Spalt, auch schräg, Einspannung als Wand, Pendelstütze mit
// zwei Gelenken, Seil an einer Decke, Seil über eine feste Rolle mit Gewicht), Lasten mit Winkeln, Maßketten waagrecht und
// senkrecht, Achsenkreuz mit Drehsinn. Im Freikörperbild (figure.reactions) stehen statt der Lager die Lagerkräfte, blau.
// Der Ausschnitt (viewBox) wächst mit dem Inhalt; Namen als KaTeX darüber wie in StaticsFigure.tsx. Mit eingeblendetem
// typischem Fehler (bad, Schritt 1b-2b) sind die betroffenen Lagerkräfte und die Last, bei der er passiert, rot.

const C = {
  beam: 'var(--color-zinc-800)',
  load: 'var(--color-zinc-900)',
  line: 'var(--color-zinc-600)',
  hatch: 'var(--color-zinc-500)',
  muted: 'var(--color-zinc-500)',
  surface: 'var(--color-surface)',
  unknown: 'var(--vec-a)',
  bad: 'var(--vec-bad)',
}

const HALO = '0 0 2px var(--color-surface), 0 0 2px var(--color-surface), 0 0 3px var(--color-surface)'
const HALF = 3.6
const ARROW = 44
const r1 = (n: number) => Math.round(n * 10) / 10

type V = { readonly x: number; readonly y: number }
// group: verblasst bzw. erscheint mit „Lager lösen“
type Label = { x: number; y: number; readonly tex: string; readonly kind: 'load' | 'unknown' | 'small' | 'point'; readonly bad?: boolean; group?: 'release' | 'reaction' }

const add = (a: V, b: V, k = 1): V => ({ x: a.x + b.x * k, y: a.y + b.y * k })
// Richtung θ (Grad, gegen den Uhrzeigersinn) im Bild: y zeigt nach unten
const dirOf = (theta: number): V => {
  const t = (theta * Math.PI) / 180
  return { x: Math.round(Math.cos(t) * 1e9) / 1e9, y: -Math.round(Math.sin(t) * 1e9) / 1e9 }
}

// Umriss aller gezeichneten Teile, daraus der Ausschnitt
class Box {
  x1 = Infinity
  y1 = Infinity
  x2 = -Infinity
  y2 = -Infinity
  add(p: V, pad = 0) {
    this.x1 = Math.min(this.x1, p.x - pad)
    this.y1 = Math.min(this.y1, p.y - pad)
    this.x2 = Math.max(this.x2, p.x + pad)
    this.y2 = Math.max(this.y2, p.y + pad)
  }
}

function Arrow({ from, to, color, head = 8, width = 2.2 }: { from: V; to: V; color: string; head?: number; width?: number }) {
  const L = Math.hypot(to.x - from.x, to.y - from.y)
  const ux = (to.x - from.x) / L
  const uy = (to.y - from.y) / L
  const bx = to.x - ux * head
  const by = to.y - uy * head
  const px = -uy * head * 0.42
  const py = ux * head * 0.42
  return (
    <g>
      <line x1={r1(from.x)} y1={r1(from.y)} x2={r1(bx + ux)} y2={r1(by + uy)} stroke={color} strokeWidth={width} />
      <path d={`M${r1(to.x)} ${r1(to.y)}L${r1(bx + px)} ${r1(by + py)}L${r1(bx - px)} ${r1(by - py)}Z`} fill={color} />
    </g>
  )
}

// Drehpfeil um c (gegen den Uhrzeigersinn: ccw)
function MomentArc({ c, rad, ccw, color, width = 2.2 }: { c: V; rad: number; ccw: boolean; color: string; width?: number }) {
  const a0 = ccw ? -35 : 215
  const a1 = ccw ? 215 : -35
  const at = (a: number) => [c.x + rad * Math.cos((a * Math.PI) / 180), c.y - rad * Math.sin((a * Math.PI) / 180)]
  const [sx, sy] = at(a0)
  const [ex, ey] = at(a1)
  const a = (a1 * Math.PI) / 180
  const tx = ccw ? -Math.sin(a) : Math.sin(a)
  const ty = ccw ? -Math.cos(a) : Math.cos(a)
  const head = 7
  const tipx = ex + tx * 3
  const tipy = ey + ty * 3
  const bx = tipx - tx * head
  const by = tipy - ty * head
  const px = -ty * head * 0.42
  const py = tx * head * 0.42
  return (
    <g>
      <path d={`M${r1(sx)} ${r1(sy)}A${rad} ${rad} 0 1 ${ccw ? 0 : 1} ${r1(ex)} ${r1(ey)}`} fill="none" stroke={color} strokeWidth={width} />
      <path d={`M${r1(tipx)} ${r1(tipy)}L${r1(bx + px)} ${r1(by + py)}L${r1(bx - px)} ${r1(by - py)}Z`} fill={color} />
    </g>
  )
}

// Boden bzw. Decke mit Schraffur auf der Seite side (1: unten, -1: oben), waagrecht von x1 bis x2
function Ground({ x1, x2, y, side = 1 }: { x1: number; x2: number; y: number; side?: 1 | -1 }) {
  const lines: ReactNode[] = []
  for (let x = x1 + 3; x <= x2; x += 5) lines.push(<line key={x} x1={x} y1={y} x2={x - 4.5} y2={y + 6 * side} stroke={C.hatch} strokeWidth={1.2} />)
  return (
    <g>
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={C.beam} strokeWidth={2} />
      {lines}
    </g>
  )
}

// Schraffur längs der Strecke a–b auf der Seite out (Einheitsvektor im Bild), mit der Fläche selbst (Schritt 2c-2b: Boden, Wand
// oder schräge Fläche an Walzen)
function Hatch({ a, b, out }: { a: V; b: V; out: V }) {
  const L = Math.hypot(b.x - a.x, b.y - a.y)
  const t = { x: (b.x - a.x) / L, y: (b.y - a.y) / L }
  // schräg nach hinten wie bei Ground
  const back = t.x * out.y - t.y * out.x > 0 ? -1 : 1
  const lines: ReactNode[] = []
  for (let k = 3; k <= L; k += 5) {
    const q = add(a, t, k)
    const e = add(add(q, out, 6), t, back * 4.5)
    lines.push(<line key={k} x1={r1(q.x)} y1={r1(q.y)} x2={r1(e.x)} y2={r1(e.y)} stroke={C.hatch} strokeWidth={1.2} />)
  }
  return (
    <g>
      <line x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.beam} strokeWidth={2} strokeLinecap="round" />
      {lines}
    </g>
  )
}

const Hinge = ({ c }: { c: V }) => <circle cx={r1(c.x)} cy={r1(c.y)} r={HALF} fill={C.surface} stroke={C.beam} strokeWidth={1.8} />
// Gelenk zwischen zwei Teilen (Schritt 2c-1): etwas größer als der Bolzen eines Lagers, damit der Ring um den Stab sichtbar ist
const PartHinge = ({ c }: { c: V }) => <circle cx={r1(c.x)} cy={r1(c.y)} r={4.6} fill={C.surface} stroke={C.beam} strokeWidth={2} data-hinge="" />

// Hilfslinie (waagrecht bzw. senkrecht) am Scheitel at, spitz zur Richtung line
const helperOf = (line: V, angle: FigAngle): V => (angle.ref === 'h' ? { x: line.x >= 0 ? 1 : -1, y: 0 } : { x: 0, y: line.y >= 0 ? 1 : -1 })

// Winkel zwischen einer Hilfslinie (gestrichelt) und der Richtung line am Scheitel at; extend: die Linie selbst gestrichelt
// zeichnen (Verlängerung eines Kraftpfeils über sein Ende hinaus, damit der Winkel außerhalb des Tragwerks steht)
function angleMark(at: V, line: V, angle: FigAngle, box: Box, labels: Label[], extend = false, rad = 15, upright = false): ReactNode {
  if (angle.slope) return slopeMark(at, line, angle.slope, box, labels, extend, upright)
  const L = Math.hypot(line.x, line.y)
  const d = { x: line.x / L, y: line.y / L }
  const ref = helperOf(d, angle)
  const end = add(at, ref, rad + 13)
  const a = add(at, ref, rad)
  const b = add(at, d, rad)
  const ext = add(at, d, rad + 9)
  // kurzer Bogen: Drehsinn aus dem Kreuzprodukt
  const sweep = ref.x * d.y - ref.y * d.x > 0 ? 1 : 0
  const mid = { x: ref.x + d.x, y: ref.y + d.y }
  const ml = Math.hypot(mid.x, mid.y) || 1
  // ein Formelzeichen (Ausnahmewinkel, Schritt 3c-3) hinter dem Ende der Hilfslinie: Der Winkel ist manchmal so spitz, dass es im
  // Bogen auf der Stütze oder der Schraffur stünde
  labels.push(angle.name ? { ...add(at, ref, rad + 22), tex: angle.name, kind: 'small' } : { ...add(at, { x: mid.x / ml, y: mid.y / ml }, rad + 10), tex: `${angle.deg}^\\circ`, kind: 'small' })
  box.add(end)
  if (extend) box.add(ext)
  return (
    <g data-angle={angle.deg}>
      {extend && <line x1={r1(at.x)} y1={r1(at.y)} x2={r1(ext.x)} y2={r1(ext.y)} stroke={C.muted} strokeWidth={1} strokeDasharray="3 2" />}
      <line x1={r1(at.x)} y1={r1(at.y)} x2={r1(end.x)} y2={r1(end.y)} stroke={C.muted} strokeWidth={1} strokeDasharray="3 2" />
      <path d={`M${r1(a.x)} ${r1(a.y)}A${rad} ${rad} 0 0 ${sweep} ${r1(b.x)} ${r1(b.y)}`} fill="none" stroke={C.muted} strokeWidth={1} />
    </g>
  )
}

// Fläche zum Antippen eines Pfeils: Strecke (d), Ring um einen Drehpfeil, Rechteck einer Streckenlast, dazu der Name
type Hit = { readonly label: string; readonly d?: string; readonly ring?: { readonly c: V; readonly r: number }; readonly rect?: string; readonly text?: Label }

type Ctx = {
  readonly X: (p: Pt) => V
  readonly box: Box
  readonly labels: Label[]
  readonly center: V
  readonly right: number
  readonly members: readonly (readonly [V, V])[]
  // nur mit Antippen: hier sammeln sich die Flächen der Pfeile
  readonly hits?: Hit[]
  // Pfeile setzen (Schritt 2b-2): hier sammeln sich die Strecken aller möglichen Pfeile (Namen der Punkte weichen ihnen aus)
  readonly segs?: (readonly [V, V])[]
}

const seg = (a: V, b: V) => `M${r1(a.x)} ${r1(a.y)}L${r1(b.x)} ${r1(b.y)}`

// Name eintragen und, wenn angetippt werden kann, die Fläche dazu
function labelled(c: Ctx, label: Label, hit: Omit<Hit, 'text' | 'label'>) {
  c.labels.push(label)
  c.hits?.push({ ...hit, label: label.tex, text: label })
}

// Kreuzt der Pfeil vom Punkt p zum freien Ende einen Stab? Dann gehört er auf die andere Seite des Punkts.
function blocked(p: V, end: V, c: Ctx): boolean {
  const cross = (a: V, b: V, q: V) => (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x)
  // ein Stück vom Punkt weg beginnen, sonst „kreuzt“ der Pfeil den Stab, an dem er angreift
  const L = Math.hypot(end.x - p.x, end.y - p.y)
  const start = { x: p.x + ((end.x - p.x) * 6) / L, y: p.y + ((end.y - p.y) * 6) / L }
  return c.members.some(([a, b]) => {
    const d1 = cross(a, b, start)
    const d2 = cross(a, b, end)
    const d3 = cross(start, end, a)
    const d4 = cross(start, end, b)
    return d1 * d2 < 0 && d3 * d4 < 0
  })
}

// Läge der Pfeil vom Punkt p zum freien Ende auf einem Stab (in seiner Richtung, darüber gezeichnet)? Dann gehört er auf die
// andere Seite des Punkts: dieselbe Kraft, einmal drückend und einmal ziehend gezeichnet (Schritt 2b-1: waagrechter falscher
// Pfeil am Ende eines Balkens)
function along(p: V, end: V, c: Ctx): boolean {
  const mid = { x: (p.x + end.x) / 2, y: (p.y + end.y) / 2 }
  return c.members.some(([a, b]) => {
    const L2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
    const k = L2 > 0 ? Math.max(0, Math.min(1, ((mid.x - a.x) * (b.x - a.x) + (mid.y - a.y) * (b.y - a.y)) / L2)) : 0
    return Math.hypot(mid.x - (a.x + k * (b.x - a.x)), mid.y - (a.y + k * (b.y - a.y))) < 3
  })
}

// Lagerkraft schräg oder drückend/ziehend: drückend gezeichnet (Spitze am Punkt)? Läge sie auf einem Stab, die andere Seite
function pushes(re: PlanarReaction, p: V, c: Ctx): boolean {
  const u = dirOf(re.theta)
  const behind = along(p, add(p, u, -40), c)
  const ahead = along(p, add(p, u, 40), c)
  return re.kind === 'push' ? !(behind && !ahead) : ahead && !behind
}

function support(s: PlanarSupport, c: Ctx): ReactNode {
  const P = c.X(s.at)
  if (s.kind === 'fest' && s.toward !== undefined && s.toward !== 90) {
    // an einer Wand (Schritt 2d-1): dasselbe Symbol, gedreht wie ein Loslager, Spitze am Bolzen
    const n = dirOf(s.toward)
    const h = add(P, n, -HALF)
    const rot = 90 - s.toward
    const a = (rot * Math.PI) / 180
    const t = (x: number, y: number) => ({ x: h.x + x * Math.cos(a) - y * Math.sin(a), y: h.y + x * Math.sin(a) + y * Math.cos(a) })
    for (const q of [t(-16, 24), t(16, 24), t(-16, 0), t(16, 0)]) c.box.add(q)
    return (
      <g data-support="fest" data-toward={s.toward}>
        <g transform={`rotate(${r1(rot)} ${r1(h.x)} ${r1(h.y)})`}>
          <path d={`M${r1(h.x)} ${r1(h.y)}L${r1(h.x - 10)} ${r1(h.y + 17)}L${r1(h.x + 10)} ${r1(h.y + 17)}Z`} fill={C.surface} stroke={C.beam} strokeWidth={1.8} strokeLinejoin="round" />
          <Ground x1={h.x - 15} x2={h.x + 15} y={h.y + 17} />
        </g>
        <Hinge c={h} />
      </g>
    )
  }
  if (s.kind === 'fest') {
    const h = add(P, { x: 0, y: HALF })
    c.box.add({ x: h.x - 16, y: h.y + 24 })
    c.box.add({ x: h.x + 16, y: h.y })
    return (
      <g data-support="fest">
        <path d={`M${r1(h.x)} ${r1(h.y)}L${r1(h.x - 10)} ${r1(h.y + 17)}L${r1(h.x + 10)} ${r1(h.y + 17)}Z`} fill={C.surface} stroke={C.beam} strokeWidth={1.8} strokeLinejoin="round" />
        <Ground x1={h.x - 15} x2={h.x + 15} y={h.y + 17} />
        <Hinge c={h} />
      </g>
    )
  }
  if (s.kind === 'los') {
    const n = dirOf(s.normal)
    const h = add(P, n, -HALF)
    const rot = 90 - s.normal
    // Ecken des Symbols in Bildkoordinaten (für den Ausschnitt)
    const t = (x: number, y: number) => {
      const a = (rot * Math.PI) / 180
      return { x: h.x + x * Math.cos(a) - y * Math.sin(a), y: h.y + x * Math.sin(a) + y * Math.cos(a) }
    }
    for (const q of [t(-17, 28), t(17, 28), t(-17, 0), t(17, 0)]) c.box.add(q)
    const tilt = Math.round(Math.abs(s.normal - 90))
    // geneigte Gleitfläche länger, Winkel zur Waagrechten an ihrem unteren Ende (dort ist keine Schraffur)
    let mark: ReactNode = null
    // geneigt nur, wenn die Gleitfläche weder waagrecht noch senkrecht ist (an einer Wand, Schritt 2d-1: ohne Winkel)
    const slanted = tilt % 90 !== 0
    if (slanted) {
      const g1 = t(-34, 21)
      const g2 = t(34, 21)
      const [low, high] = g1.y > g2.y ? [g1, g2] : [g2, g1]
      c.box.add(g1)
      c.box.add(g2)
      mark = angleMark(low, { x: high.x - low.x, y: high.y - low.y }, { ref: 'h', deg: tilt, ...(s.slope ? { slope: s.slope } : {}), ...(s.angleName ? { name: s.angleName } : {}) }, c.box, c.labels, false, 11)
    }
    return (
      <g data-support="los" data-tilt={tilt}>
        <g transform={`rotate(${r1(rot)} ${r1(h.x)} ${r1(h.y)})`}>
          <path d={`M${r1(h.x)} ${r1(h.y)}L${r1(h.x - 10)} ${r1(h.y + 15)}L${r1(h.x + 10)} ${r1(h.y + 15)}Z`} fill={C.surface} stroke={C.beam} strokeWidth={1.8} strokeLinejoin="round" />
          <line x1={r1(h.x - 14)} y1={r1(h.y + 15)} x2={r1(h.x + 14)} y2={r1(h.y + 15)} stroke={C.beam} strokeWidth={2} />
          <Ground x1={h.x - 16} x2={h.x + 16} y={h.y + 21} />
          {slanted && <line x1={r1(h.x - 34)} y1={r1(h.y + 21)} x2={r1(h.x + 34)} y2={r1(h.y + 21)} stroke={C.beam} strokeWidth={2} />}
          <Hinge c={h} />
        </g>
        {mark}
      </g>
    )
  }
  if (s.kind === 'einspannung') {
    const lines: ReactNode[] = []
    if (s.wall === 'down') {
      const y = P.y + HALF
      for (let k = -21; k <= 24; k += 6) lines.push(<line key={k} x1={P.x + k} y1={y} x2={P.x + k - 7} y2={y + 7} stroke={C.hatch} strokeWidth={1.2} />)
      c.box.add({ x: P.x - 28, y: y + 8 })
      c.box.add({ x: P.x + 26, y })
      return (
        <g data-support="einspannung">
          <line x1={P.x - 24} y1={y} x2={P.x + 24} y2={y} stroke={C.beam} strokeWidth={2.2} />
          {lines}
        </g>
      )
    }
    const side = s.wall === 'left' ? -1 : 1
    const wx = P.x + side * HALF
    for (let k = -21; k <= 24; k += 6) lines.push(<line key={k} x1={wx} y1={P.y + k} x2={wx + side * 7} y2={P.y + k + 7} stroke={C.hatch} strokeWidth={1.2} />)
    c.box.add({ x: wx + side * 8, y: P.y - 25 })
    c.box.add({ x: wx, y: P.y + 32 })
    return (
      <g data-support="einspannung">
        <line x1={wx} y1={P.y - 24} x2={wx} y2={P.y + 24} stroke={C.beam} strokeWidth={2.2} />
        {lines}
      </g>
    )
  }
  if (s.kind === 'kontakt') return contact(s, P, c)
  const Q = c.X(s.anchor)
  const toQ = { x: Q.x - P.x, y: Q.y - P.y }
  const L = Math.hypot(toQ.x, toQ.y)
  const u = { x: toQ.x / L, y: toQ.y / L }
  if (s.kind === 'feder') {
    // Zickzack in der Mitte, gerade Stücke an beiden Enden; Boden bzw. Decke am anderen Ende
    const h1 = add(P, u, HALF)
    const n = { x: -u.y, y: u.x }
    const len = L - HALF
    const zig: string[] = [`M${r1(h1.x)} ${r1(h1.y)}`]
    const a = add(h1, u, len * 0.28)
    zig.push(`L${r1(a.x)} ${r1(a.y)}`)
    const teeth = 6
    for (let k = 1; k <= teeth; k++) {
      const q = add(add(h1, u, len * (0.28 + (0.44 * (k - 0.5)) / teeth)), n, k % 2 === 0 ? -5.5 : 5.5)
      zig.push(`L${r1(q.x)} ${r1(q.y)}`)
    }
    const b = add(h1, u, len * 0.72)
    zig.push(`L${r1(b.x)} ${r1(b.y)}L${r1(Q.x)} ${r1(Q.y)}`)
    const below = Q.y > P.y
    c.box.add({ x: Q.x - 18, y: Q.y + (below ? 8 : -8) })
    c.box.add({ x: Q.x + 18, y: Q.y })
    return (
      <g data-support="feder">
        <path d={zig.join('')} fill="none" stroke={C.beam} strokeWidth={1.6} strokeLinejoin="round" />
        <Ground x1={Q.x - 16} x2={Q.x + 16} y={Q.y} side={below ? 1 : -1} />
        <Hinge c={h1} />
        {s.angle && angleMark(Q, { x: -u.x, y: -u.y }, s.angle, c.box, c.labels, false, 15, true)}
      </g>
    )
  }
  if (s.kind === 'pendel') {
    const h1 = add(P, u, HALF)
    c.box.add({ x: Q.x - 14, y: Q.y + 20 })
    c.box.add({ x: Q.x + 14, y: Q.y })
    return (
      <g data-support="pendel">
        <line x1={r1(h1.x)} y1={r1(h1.y)} x2={r1(Q.x)} y2={r1(Q.y)} stroke={C.beam} strokeWidth={3} />
        <path d={`M${r1(Q.x)} ${r1(Q.y)}L${r1(Q.x - 8)} ${r1(Q.y + 12)}L${r1(Q.x + 8)} ${r1(Q.y + 12)}Z`} fill={C.surface} stroke={C.beam} strokeWidth={1.6} strokeLinejoin="round" />
        <Ground x1={Q.x - 13} x2={Q.x + 13} y={Q.y + 12} />
        <Hinge c={h1} />
        <Hinge c={Q} />
        {s.angle && angleMark(Q, { x: -u.x, y: -u.y }, s.angle, c.box, c.labels, false, 15, true)}
      </g>
    )
  }
  // Seil zu einer Decke
  const h1 = add(P, u, HALF)
  c.box.add({ x: Q.x - 18, y: Q.y - 8 })
  c.box.add({ x: Q.x + 18, y: Q.y })
  return (
    <g data-support="seil">
      <line x1={r1(h1.x)} y1={r1(h1.y)} x2={r1(Q.x)} y2={r1(Q.y)} stroke={C.beam} strokeWidth={1.6} />
      <Ground x1={Q.x - 16} x2={Q.x + 16} y={Q.y} side={-1} />
      {s.angle && angleMark(Q, { x: -u.x, y: -u.y }, s.angle, c.box, c.labels, false, 15, true)}
    </g>
  )
}

// Glatte Berührung (Schritt 2a): Fläche mit Schraffur auf der abgewandten Seite und „glatt“ dahinter; corner: Kante eines
// Klotzes unter dem Tragwerk (Klotz zur Seite, zu der das Tragwerk ansteigt)
function contact(s: Extract<PlanarSupport, { kind: 'kontakt' }>, P: V, c: Ctx): ReactNode {
  const n = dirOf(s.normal)
  const h = add(P, n, -HALF)
  if (s.face) {
    // ganze Fläche (Walzen, Schritt 2c-2b): knapp hinter dem Berührpunkt, damit sich Fläche und Kreis nicht überdecken;
    // Schraffur auf der abgewandten Seite, Winkel einer schrägen Fläche an ihrem unteren Ende, „glatt“ unter dem Boden
    const out = { x: -n.x, y: -n.y }
    const a = add(c.X(s.face.a), out, 2)
    const b = add(c.X(s.face.b), out, 2)
    for (const q of [a, b]) {
      c.box.add(q)
      c.box.add(add(q, out, 8))
    }
    const flat = Math.abs(n.x) < 1e-6 && n.y < 0
    if (flat) c.labels.push({ ...add({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, out, 15), tex: '\\text{glatt}', kind: 'small' })
    const [low, high] = a.y > b.y ? [a, b] : [b, a]
    return (
      <g data-support="kontakt" data-face="" data-tilt={s.tilt?.deg}>
        <Hatch a={a} b={b} out={out} />
        {s.tilt && angleMark(low, { x: high.x - low.x, y: high.y - low.y }, s.tilt, c.box, c.labels, false, 13)}
      </g>
    )
  }
  if (s.corner) {
    const side = n.x < 0 ? 1 : -1
    const w = 28
    const depth = 30
    c.box.add({ x: h.x + side * (w + 2), y: h.y + depth + 2 })
    c.box.add({ x: h.x - side * 2, y: h.y })
    const hatch: ReactNode[] = []
    for (let k = 6; k < w + depth; k += 6) {
      const x0 = h.x + side * Math.min(k, w)
      const y0 = h.y + Math.max(0, k - w)
      const x1 = h.x + side * Math.max(0, k - depth)
      const y1 = h.y + Math.min(k, depth)
      hatch.push(<line key={k} x1={r1(x0)} y1={r1(y0)} x2={r1(x1)} y2={r1(y1)} stroke={C.hatch} strokeWidth={1.1} />)
    }
    return (
      <g data-support="kante">
        {hatch}
        <path d={`M${r1(h.x + side * w)} ${r1(h.y)}L${r1(h.x)} ${r1(h.y)}L${r1(h.x)} ${r1(h.y + depth)}`} fill="none" stroke={C.beam} strokeWidth={2} strokeLinejoin="round" />
      </g>
    )
  }
  const t = { x: -n.y, y: n.x }
  if (s.tilt) {
    // schräge glatte Fläche als Keil: unten waagrecht, der Winkel an der unteren Ecke, weit weg vom Tragwerk
    const up = t.y < 0 ? t : { x: -t.x, y: -t.y }
    const low = add(h, up, -42)
    const high = add(h, up, 14)
    const corner = { x: high.x, y: low.y }
    const [g1, g2] = low.x < corner.x ? [low.x, corner.x] : [corner.x, low.x]
    c.box.add(low)
    c.box.add(high)
    c.box.add({ x: corner.x, y: corner.y + 8 })
    c.labels.push({ ...add(add(low, up, 30), n, -9), tex: '\\text{glatt}', kind: 'small' })
    return (
      <g data-support="kontakt" data-tilt={s.tilt.deg}>
        <line x1={r1(high.x)} y1={r1(high.y)} x2={r1(corner.x)} y2={r1(corner.y)} stroke={C.hatch} strokeWidth={1.2} />
        <Ground x1={g1} x2={g2} y={corner.y} />
        <line x1={r1(low.x)} y1={r1(low.y)} x2={r1(high.x)} y2={r1(high.y)} stroke={C.beam} strokeWidth={2.2} strokeLinecap="round" />
        {angleMark(low, { x: high.x - low.x, y: high.y - low.y }, s.tilt, c.box, c.labels, false, 13)}
      </g>
    )
  }
  const rot = 90 - s.normal
  const half = 22
  for (const k of [-1, 1]) {
    c.box.add(add(h, t, k * half))
    c.box.add(add(add(h, t, k * half), n, -8))
  }
  c.labels.push({ ...add(h, n, -15), tex: '\\text{glatt}', kind: 'small' })
  return (
    <g data-support="kontakt">
      <g transform={`rotate(${r1(rot)} ${r1(h.x)} ${r1(h.y)})`}>
        <Ground x1={h.x - half} x2={h.x + half} y={h.y} />
      </g>
    </g>
  )
}

// Steigungsdreieck (Stufe 5, Schritt 1b-2c) am Scheitel at längs der Richtung line: waagrechte Seite h, senkrechte Seite v,
// beide dünn, die Zahlen außen daneben; extend: die Richtung selbst gestrichelt (Verlängerung eines Kraftpfeils); upright:
// die senkrechte Seite beginnt am Scheitel (an Decke und Boden, sonst läge die waagrechte Seite auf der Schraffur)
function slopeMark(at: V, line: V, slope: { readonly h: number; readonly v: number }, box: Box, labels: Label[], extend: boolean, upright = false): ReactNode {
  const L = Math.hypot(line.x, line.y)
  const d = { x: line.x / L, y: line.y / L }
  const S = 24
  const c = add(at, d, S)
  const b = upright ? { x: at.x, y: c.y } : { x: c.x, y: at.y }
  // waagrechte Seite: von at nach b bzw. von b nach c; Zahl auf der Seite ohne Dreieck
  const hFrom = upright ? b : at
  const hTo = upright ? c : b
  const vFrom = upright ? at : b
  const vTo = upright ? b : c
  const other = upright ? at : c
  labels.push({ x: (hFrom.x + hTo.x) / 2, y: hFrom.y + (other.y < hFrom.y ? 8 : -8), tex: `${slope.h}`, kind: 'small' })
  const away = upright ? c : at
  labels.push({ x: vFrom.x + (away.x < vFrom.x ? 7 : -7), y: (vFrom.y + vTo.y) / 2, tex: `${slope.v}`, kind: 'small' })
  box.add(c)
  box.add(b)
  return (
    <g data-slope={`${slope.h}:${slope.v}`}>
      {extend && <line x1={r1(at.x)} y1={r1(at.y)} x2={r1(c.x)} y2={r1(c.y)} stroke={C.muted} strokeWidth={1} strokeDasharray="3 2" />}
      <line x1={r1(at.x)} y1={r1(at.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.muted} strokeWidth={1} />
      <line x1={r1(b.x)} y1={r1(b.y)} x2={r1(c.x)} y2={r1(c.y)} stroke={C.muted} strokeWidth={1} />
    </g>
  )
}

// Kraftpfeil an p mit Richtung theta: Kräfte nach unten enden am Tragwerk (drücken), nach oben beginnen sie dort (ziehen);
// waagrechte zeigen von außen auf das Tragwerk. Läge das freie Ende im Tragwerk, wird der Pfeil auf die andere Seite gelegt.
// Ein schräger Pfeil ist länger; sein Winkel steht an der gestrichelten Verlängerung über das freie Ende hinaus.
function forceArrow(p: V, theta: number, c: Ctx, color: string, labelTex: string, kind: Label['kind'], angle: FigAngle | null, bad = false): ReactNode {
  const u = dirOf(theta)
  const len = angle ? 52 : ARROW
  let push: boolean
  if (u.y > 1e-6) push = true
  else if (u.y < -1e-6) push = false
  else push = u.x > 0 ? p.x <= c.center.x : p.x >= c.center.x
  const endPush = add(p, u, -len)
  const endPull = add(p, u, len)
  const hidden = (end: V) => blocked(p, end, c) || along(p, end, c)
  if (hidden(push ? endPush : endPull) && !hidden(push ? endPull : endPush)) push = !push
  const tip = push ? add(p, u, -HALF) : add(p, u, len)
  const tail = push ? add(p, u, -len) : add(p, u, HALF)
  const far = push ? tail : tip
  const away = push ? { x: -u.x, y: -u.y } : u
  c.box.add(tip)
  c.box.add(tail)
  if (angle) {
    // Name seitlich, auf der Seite ohne Hilfslinie
    const ref = helperOf(away, angle)
    const n1 = { x: -away.y, y: away.x }
    const n = n1.x * ref.x + n1.y * ref.y <= 0 ? n1 : { x: away.y, y: -away.x }
    labelled(c, { ...add(add(far, away, 6), n, 12), tex: labelTex, kind, bad }, { d: seg(tail, tip) })
  } else labelled(c, { ...add(far, away, 12), tex: labelTex, kind, bad }, { d: seg(tail, tip) })
  return (
    <g>
      <Arrow from={tail} to={tip} color={color} />
      {angle && angleMark(far, away, angle, c.box, c.labels, true)}
    </g>
  )
}

// bad: Bei dieser Last passiert der eingeblendete typische Fehler (rot)
function load(l: PlanarLoad, c: Ctx, bad = false): ReactNode {
  const mark = bad ? 'true' : undefined
  if (l.kind === 'force')
    return (
      <g data-load="force" data-bad={mark}>
        {forceArrow(c.X(l.at), l.theta, c, bad ? C.bad : C.load, l.label, 'load', l.angle, bad)}
      </g>
    )
  if (l.kind === 'moment') {
    const p = c.X(l.at)
    c.box.add(p, 20)
    labelled(c, { x: p.x + 21, y: p.y - 17, tex: l.label, kind: 'load', bad }, { ring: { c: p, r: 14 } })
    return (
      <g data-load="moment" data-bad={mark}>
        <MomentArc c={p} rad={14} ccw={l.ccw} color={bad ? C.bad : C.load} />
      </g>
    )
  }
  if (l.kind === 'line') {
    const lineColor = bad ? C.bad : C.line
    const a = c.X({ x: l.x1, y: l.y })
    const b = c.X({ x: l.x2, y: l.y })
    const top = a.y - HALF
    const qmax = Math.max(l.q1, l.q2)
    const h = 30
    const topAt = (x: number) => top - (h * (l.q1 + ((l.q2 - l.q1) * (x - a.x)) / (b.x - a.x))) / qmax
    const n = Math.max(2, Math.round((b.x - a.x) / 18))
    const arrows: ReactNode[] = []
    for (let i = 0; i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n
      const y = topAt(x)
      if (top - y < 7) continue
      arrows.push(<Arrow key={i} from={{ x, y }} to={{ x, y: top }} color={lineColor} head={5.5} width={1.2} />)
    }
    c.box.add({ x: a.x, y: top - h - 18 })
    labelled(c, { x: l.q1 === l.q2 ? (a.x + b.x) / 2 : l.q1 > l.q2 ? a.x : b.x, y: top - h - 9, tex: l.label, kind: 'load', bad }, { rect: `M${r1(a.x)} ${r1(top - h)}H${r1(b.x)}V${r1(top)}H${r1(a.x)}Z` })
    return (
      <g data-load="line" data-bad={mark}>
        <path d={`M${r1(a.x)} ${r1(topAt(a.x))}L${r1(b.x)} ${r1(topAt(b.x))}`} stroke={lineColor} strokeWidth={1.6} />
        <path d={`M${r1(a.x)} ${r1(topAt(a.x))}L${r1(a.x)} ${r1(top)}M${r1(b.x)} ${r1(topAt(b.x))}L${r1(b.x)} ${r1(top)}`} stroke={lineColor} strokeWidth={1} />
        {arrows}
      </g>
    )
  }
  // Seil über eine feste Rolle, daran das Gewicht
  const p = c.X(l.at)
  const C0 = c.X(l.pulley)
  const rad = 9
  const d = { x: C0.x - p.x, y: C0.y - p.y }
  const L = Math.hypot(d.x, d.y)
  const u = { x: d.x / L, y: d.y / L }
  const n1 = { x: u.y, y: -u.x }
  const n = n1.y <= 0 ? n1 : { x: -u.y, y: u.x }
  const touch = add(C0, n, rad)
  const sx = u.x >= 0 ? 1 : -1
  const side = { x: C0.x + sx * rad, y: C0.y }
  const weightTop = side.y + 18
  const start = add(p, u, HALF)
  c.box.add({ x: side.x - 12, y: weightTop + 18 })
  c.box.add({ x: side.x + 12, y: C0.y - 28 })
  c.box.add({ x: C0.x - 18, y: C0.y - 28 })
  c.labels.push({ x: side.x + sx * 20, y: weightTop + 8, tex: l.label, kind: 'load' })
  return (
    <g data-load="rope">
      <line x1={r1(start.x)} y1={r1(start.y)} x2={r1(touch.x)} y2={r1(touch.y)} stroke={C.beam} strokeWidth={1.6} />
      <line x1={r1(C0.x)} y1={r1(C0.y)} x2={r1(C0.x)} y2={r1(C0.y - 22)} stroke={C.beam} strokeWidth={2} />
      <Ground x1={C0.x - 14} x2={C0.x + 14} y={C0.y - 22} side={-1} />
      <circle cx={r1(C0.x)} cy={r1(C0.y)} r={rad} fill={C.surface} stroke={C.beam} strokeWidth={1.8} />
      <circle cx={r1(C0.x)} cy={r1(C0.y)} r={1.8} fill={C.beam} />
      <line x1={r1(side.x)} y1={r1(side.y)} x2={r1(side.x)} y2={r1(weightTop)} stroke={C.beam} strokeWidth={1.6} />
      <rect x={r1(side.x - 9)} y={r1(weightTop)} width={18} height={16} rx={2} fill="var(--color-zinc-300)" stroke={C.beam} strokeWidth={1.6} />
      {l.angle && (l.angle.slope ? angleMark(add(start, u, 10), u, l.angle, c.box, c.labels, false, 15, true) : angleMark(start, u, l.angle, c.box, c.labels))}
    </g>
  )
}

// bad: Diese Lagerkraft käme mit dem eingeblendeten typischen Fehler anders heraus (rot)
function reaction(re: PlanarReaction, c: Ctx, bad = false): ReactNode {
  const p = c.X(re.at)
  const color = bad ? C.bad : C.unknown
  const mark = bad ? 'true' : undefined
  if (re.kind === 'm') {
    c.box.add(p, 22)
    labelled(c, { x: p.x + 20, y: p.y - 26, tex: re.label, kind: 'unknown', bad }, { ring: { c: p, r: 17 } })
    return (
      <g data-reaction="m" data-bad={mark} data-cw={re.cw ? 'true' : undefined}>
        <MomentArc c={p} rad={17} ccw={!re.cw} color={color} />
      </g>
    )
  }
  if (re.kind === 'x') {
    // nach rechts: am rechten Rand vom Punkt weg, sonst auf den Punkt zu
    const atRight = p.x >= c.right - 1
    const [a, b] = atRight ? [p.x + HALF, p.x + 38] : [p.x - 38, p.x - HALF]
    c.box.add({ x: a, y: p.y })
    c.box.add({ x: b, y: p.y })
    c.segs?.push([{ x: a, y: p.y }, { x: b, y: p.y }])
    labelled(c, { x: (a + b) / 2, y: p.y + 13, tex: re.label, kind: 'unknown', bad }, { d: seg({ x: a, y: p.y }, { x: b, y: p.y }) })
    return (
      <g data-reaction="x" data-bad={mark}>
        {casing({ x: a, y: p.y }, { x: b, y: p.y }, c)}
        <Arrow from={{ x: a, y: p.y }} to={{ x: b, y: p.y }} color={color} />
      </g>
    )
  }
  if (re.kind === 'y') {
    const from = { x: p.x, y: p.y + 42 }
    const to = { x: p.x, y: p.y + HALF }
    c.box.add(from)
    // Name auf die Seite, auf der kein Stab schräg nach unten läuft (Schritt 2a: schräge Balken), sonst nach außen
    const down = c.members.flatMap(([a, b]) => [a, b].filter((q) => Math.hypot(q.x - p.x, q.y - p.y) > 1).map((q) => ({ q, near: [a, b].some((e) => Math.hypot(e.x - p.x, e.y - p.y) < 1) })))
      .filter((m) => m.near && m.q.y > p.y + 8)
      .map((m) => m.q.x - p.x)
    const left = down.some((dx) => dx > 8) ? true : down.some((dx) => dx < -8) ? false : p.x > c.center.x
    labelled(c, { x: p.x + (left ? -13 : 13), y: p.y + 30, tex: re.label, kind: 'unknown', bad }, { d: seg(from, to) })
    return (
      <g data-reaction="y" data-bad={mark}>
        <Arrow from={from} to={to} color={color} />
      </g>
    )
  }
  const u = dirOf(re.theta)
  // auf einem Stab liegend: auf die andere Seite des Punkts (dieselbe Kraft)
  const push = pushes(re, p, c)
  const [from, to] = push ? [add(p, u, -40), add(p, u, -HALF)] : [add(p, u, HALF), add(p, u, 40)]
  const far = push ? from : to
  const away = push ? { x: -u.x, y: -u.y } : u
  c.box.add(from)
  c.box.add(to)
  c.segs?.push([from, to])
  // Name hinter dem freien Ende; liegt der Pfeil auf einem Stab, neben der Mitte des Pfeils (unten bzw. außen), sonst stünde
  // er auf dem Stab
  const n1 = { x: -away.y, y: away.x }
  const side = Math.abs(away.x) > 0.3 ? (n1.y >= 0 ? n1 : { x: -n1.x, y: -n1.y }) : { x: p.x >= c.center.x ? 1 : -1, y: 0 }
  // beside (Gelenkkräfte getrennter Teile, Schritt 2c-1): neben der Mitte, damit zwei Pfeile in der Lücke Platz haben; läge der
  // Name dort auf einem Stab (schräger Stab unter dem Pfeil), auf der anderen Seite
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
  let at = re.beside || along(from, to, c) ? add(mid, side, 13) : add(far, away, 12)
  if (re.beside && c.members.some(([a, b]) => segDist(at, a, b) < 10)) at = add(mid, side, -13)
  labelled(c, { ...at, tex: re.label, kind: 'unknown', bad }, { d: seg(from, to) })
  return (
    <g data-reaction={re.kind} data-bad={mark} data-theta={Math.round(re.theta)}>
      {casing(from, to, c)}
      <Arrow from={from} to={to} color={color} />
      {re.angle && angleMark(far, away, re.angle, c.box, c.labels, true)}
    </g>
  )
}

// Liegt ein Pfeil auf einem Stab (z. B. eine waagrechte Kraft an einem Lager mitten unter dem Balken, Schritt 2b-2), bekommt
// er einen Rand in der Grundfarbe: sonst ginge der Pfeil im dunklen Stab unter
function casing(from: V, to: V, c: Ctx): ReactNode {
  if (!along(from, to, c)) return null
  return <line x1={r1(from.x)} y1={r1(from.y)} x2={r1(to.x)} y2={r1(to.y)} stroke={C.surface} strokeWidth={6} strokeLinecap="round" />
}

// Richtungen, die an einem Punkt schon belegt sind: Stäbe, Lager, Pfeile, Lagerkräfte
function occupied(figure: PlanarFigure, at: Pt, q: V, X: (p: Pt) => V, c: Ctx): V[] {
  const out: V[] = []
  const unitTo = (p: V) => {
    const L = Math.hypot(p.x - q.x, p.y - q.y)
    return L < 1e-6 ? null : { x: (p.x - q.x) / L, y: (p.y - q.y) / L }
  }
  const same = (p: Pt) => Math.abs(p.x - at.x) < 1e-9 && Math.abs(p.y - at.y) < 1e-9
  for (const m of figure.members) {
    const a = X(m.a)
    const b = X(m.b)
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    const t = ((q.x - a.x) * (b.x - a.x) + (q.y - a.y) * (b.y - a.y)) / (len * len)
    const dist = Math.abs((q.x - a.x) * (b.y - a.y) - (q.y - a.y) * (b.x - a.x)) / len
    if (dist > 1 || t < -0.01 || t > 1.01) continue
    for (const e of [a, b]) {
      const d = unitTo(e)
      if (d) out.push(d)
    }
  }
  // Seil zwischen zwei Teilen (Schritt 2c-2b); Punkte am Rand einer Walze kommen gar nicht hierher (Namen innen)
  for (const t of figure.ties ?? [])
    for (const [p, q] of [
      [t.a, t.b],
      [t.b, t.a],
    ] as const) {
      const d = same(p) ? unitTo(X(q)) : null
      if (d) out.push(d)
    }
  for (const s of [...figure.supports, ...(figure.ghosts ?? [])]) {
    if (!same(s.at)) continue
    if (s.kind === 'fest' && s.toward !== undefined && s.toward !== 90) {
      const n = dirOf(s.toward)
      out.push({ x: -n.x, y: -n.y }, add({ x: -n.x, y: -n.y }, { x: -n.y, y: n.x }, 0.7), add({ x: -n.x, y: -n.y }, { x: n.y, y: -n.x }, 0.7))
    } else if (s.kind === 'fest') out.push({ x: 0, y: 1 }, { x: -0.6, y: 0.8 }, { x: 0.6, y: 0.8 })
    else if (s.kind === 'los') {
      const n = dirOf(s.normal)
      out.push({ x: -n.x, y: -n.y }, add({ x: -n.x, y: -n.y }, { x: -n.y, y: n.x }, 0.7), add({ x: -n.x, y: -n.y }, { x: n.y, y: -n.x }, 0.7))
    } else if (s.kind === 'einspannung') out.push(s.wall === 'left' ? { x: -1, y: 0 } : s.wall === 'right' ? { x: 1, y: 0 } : { x: 0, y: 1 })
    else if (s.kind === 'kontakt') {
      const n = dirOf(s.normal)
      out.push({ x: -n.x, y: -n.y }, add({ x: -n.x, y: -n.y }, { x: -n.y, y: n.x }, 0.8), add({ x: -n.x, y: -n.y }, { x: n.y, y: -n.x }, 0.8))
      if (s.corner) out.push({ x: 0, y: 1 })
    } else {
      const d = unitTo(X(s.anchor))
      if (d) out.push(d)
    }
  }
  for (const l of [...figure.loads, ...(figure.ghostLoads ?? [])]) {
    if (l.kind === 'line' || !same(l.at)) continue
    if (l.kind === 'moment') {
      out.push({ x: 0, y: -1 }, { x: 1, y: 0 })
      continue
    }
    const u = dirOf(l.theta)
    out.push(u, { x: -u.x, y: -u.y })
    if (l.kind === 'rope') {
      const d = unitTo(X(l.pulley))
      if (d) out.push(d)
    }
  }
  // Pfeile setzen (reserve, Schritt 2b-2): Die Namen stehen wie im Bild der Aufgabe und springen beim Antippen nicht; die
  // Pfeile stehen auf der Seite der Lager (dort ist schon belegt) oder außen am Ende eines Teils, Namen der Pfeile weichen aus
  for (const r of figure.reserve ? [] : (figure.reactions ?? [])) {
    if (!same(r.at)) continue
    if (r.kind === 'x') out.push(q.x >= c.right - 1 ? { x: 1, y: 0 } : { x: -1, y: 0 })
    else if (r.kind === 'y') out.push({ x: 0, y: 1 })
    else if (r.kind === 'm') out.push({ x: 0, y: -1 }, { x: 0.7, y: -0.7 })
    else {
      const u = dirOf(r.theta)
      out.push(pushes(r, q, c) ? { x: -u.x, y: -u.y } : u)
    }
  }
  return out.length > 0 ? out.map((d) => ({ x: d.x / Math.hypot(d.x, d.y), y: d.y / Math.hypot(d.x, d.y) })) : [{ x: 0, y: -1 }]
}

// Abstand eines Punkts von einer Strecke
function segDist(p: V, a: V, b: V): number {
  const L2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
  const k = L2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L2)) : 0
  return Math.hypot(p.x - (a.x + k * (b.x - a.x)), p.y - (a.y + k * (b.y - a.y)))
}

const meterText = (d: number) => `${(Math.round(d * 100) / 100).toString().replace('.', ',')} m`

// Länge mit Buchstaben (Stufe 5): a und l in der Schrift der Formeln (KaTeX), z. B. 2a, 3a/2, l/4; in einer kursiven
// Schrift ohne Serifen sähe l wie ein Schrägstrich aus
function LetterLength({ text }: { text: string }) {
  return (
    <>
      {[...text].map((ch, i) =>
        ch === 'a' || ch === 'l' ? (
          <tspan key={i} fontFamily="KaTeX_Math, 'Times New Roman', serif" fontStyle="italic" fontSize="1.15em">
            {ch}
          </tspan>
        ) : (
          ch
        ),
      )}
    </>
  )
}

// geschätzte Größe einer Beschriftung im Bild (KaTeX mit fester Schriftgröße)
function labelSize(l: Label): { w: number; h: number } {
  const visible = l.tex.replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}_^\\]/g, '').length
  const char = l.kind === 'small' ? 6 : 7.5
  return { w: Math.max(10, visible * char), h: l.kind === 'small' ? 11 : 14 }
}

// Beschriftungen, die sich überdecken, rücken auseinander (kleine Schritte um den Wunschplatz)
function spread(labels: Label[]) {
  const placed: Label[] = []
  const overlaps = (a: Label, b: Label) => {
    const sa = labelSize(a)
    const sb = labelSize(b)
    return Math.abs(a.x - b.x) < (sa.w + sb.w) / 2 + 1 && Math.abs(a.y - b.y) < (sa.h + sb.h) / 2
  }
  const tries: V[] = [{ x: 0, y: 0 }]
  for (let r = 1; r <= 5; r++) for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]]) tries.push({ x: dx * 7 * r, y: dy * 6 * r })
  for (const l of labels) {
    const x0 = l.x
    const y0 = l.y
    for (const t of tries) {
      l.x = x0 + t.x
      l.y = y0 + t.y
      if (!placed.some((p) => overlaps(p, l))) break
    }
    placed.push(l)
  }
}

// Flächen zum Antippen über dem Bild (unsichtbar): erst Ringe und Streckenlasten, darüber die Namen, ganz oben die Pfeile
// selbst (ein Name, der auf einem anderen Pfeil steht, nimmt diesem sonst das Antippen weg)
function TapAreas({ hits, onTap }: { hits: readonly Hit[]; onTap: (label: string) => void }) {
  const area = (h: Hit, part: 'ring' | 'rect' | 'd' | 'text', i: number) => {
    const common = { onClick: () => onTap(h.label), 'data-tap': h.label, style: { cursor: 'pointer' } } as const
    if (part === 'ring' && h.ring) return <circle key={`r${i}`} {...common} cx={r1(h.ring.c.x)} cy={r1(h.ring.c.y)} r={h.ring.r} fill="none" stroke="transparent" strokeWidth={22} pointerEvents="stroke" />
    if (part === 'rect' && h.rect) return <path key={`q${i}`} {...common} d={h.rect} fill="transparent" pointerEvents="fill" />
    if (part === 'd' && h.d) return <path key={`d${i}`} {...common} d={h.d} fill="none" stroke="transparent" strokeWidth={30} strokeLinecap="round" pointerEvents="stroke" />
    if (part === 'text' && h.text) return <circle key={`t${i}`} {...common} cx={r1(h.text.x)} cy={r1(h.text.y)} r={14} fill="transparent" pointerEvents="fill" />
    return null
  }
  return <g data-taps="">{(['ring', 'rect', 'text', 'd'] as const).flatMap((part) => hits.map((h, i) => area(h, part, i)))}</g>
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const ease = (v: number) => v * v * (3 - 2 * v)
// „Lager lösen“ (Schritt 2a): Die Lager verblassen, danach wachsen die Lagerkräfte an ihrer Stelle, zuletzt ihre Namen
const RELEASE_MS = 2200
const fadeOut = (t: number) => 1 - clamp01((t - 0.12) / 0.33)
const grow = (t: number) => ease(clamp01((t - 0.42) / 0.4))
const fadeIn = (t: number) => clamp01((t - 0.8) / 0.2)
// blasse Lager (Schritt 2b-2)
const GHOST = 0.3
// „So wackelt es“ (Schritt 3a): zweieinviertel Schwingungen, am Ende beim größten Ausschlag (dort bleibt die Lage gestrichelt
// stehen); das Tragwerk selbst ist währenddessen blass
const WOBBLE_MS = 2600
const wobbleAmp = (t: number) => (t >= 1 ? 1 : Math.sin(2 * Math.PI * 1.25 * t))
const MOVE = 'var(--vec-c)'

// das bewegte Tragwerk beim Ausschlag s: Stäbe und Gelenke je Teil, Stützen, Seile und Pendelstäbe mit ihren Enden
function wobbleShape(w: Wobble, members: PlanarFigure['members'], hinges: readonly Pt[], X: (p: Pt) => V, s: number, dashed: boolean): ReactNode {
  const dash = dashed ? '7 5' : undefined
  const at = (part: number | null, p: Pt) => X(wobbleAt(part === null ? null : w.parts[part], p, s))
  return (
    <g data-wobble-shape="" opacity={dashed ? 0.9 : 1}>
      {w.parts.flatMap((part, i) =>
        part.members.map((m) => {
          const a = at(i, members[m].a)
          const b = at(i, members[m].b)
          return <line key={`wm${m}`} x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={MOVE} strokeWidth={dashed ? 3.4 : 5} strokeLinecap="round" strokeDasharray={dash} />
        }),
      )}
      {w.bars.map((bar, k) => {
        const a = at(bar.pa, bar.a)
        const b = at(bar.pb, bar.b)
        return <line key={`wb${k}`} x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={MOVE} strokeWidth={bar.rope ? 1.6 : 2.6} strokeDasharray={dash} />
      })}
      {w.parts.flatMap((part, i) =>
        part.hinges.map((h) => {
          const c = at(i, hinges[h])
          return <circle key={`wh${h}`} cx={r1(c.x)} cy={r1(c.y)} r={4} fill={C.surface} stroke={MOVE} strokeWidth={2} />
        }),
      )}
    </g>
  )
}
// kleinste Breite breiter Bilder in Pixeln (darunter seitlich wischbar, Schritt 2c-3)
const WIDE_MIN = 460

export function PlanarStatics({ figure, label, bad: given = null, tap }: { figure: PlanarFigure; label?: string; bad?: Highlight; tap?: ArrowTap }) {
  // der gefundene falsche Pfeil ist rot wie ein eingeblendeter typischer Fehler
  const foundLoad = tap?.found ? figure.loads.findIndex((l) => l.label === tap.found) : -1
  const bad: Highlight = tap?.found ? { names: new Set([tap.found]), ...(foundLoad >= 0 ? { load: foundLoad } : {}) } : given
  const [t, setT] = useState(1)
  const frame = useRef<number | null>(null)
  // „So wackelt es“ (Schritt 3a): null in Ruhe, sonst Zeit von 0 bis 1; gehört zu seiner Bewegung (ein anderes Bild ruht)
  const [shake, setShake] = useState<{ readonly of: Wobble; readonly t: number } | null>(null)
  const shakeFrame = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      if (shakeFrame.current !== null) cancelAnimationFrame(shakeFrame.current)
    },
    [],
  )
  const release = figure.release && figure.release.length > 0 && !figure.compact ? figure.release : []
  const wobble = figure.wobble && !figure.compact ? figure.wobble : null
  const wob = wobble && shake?.of === wobble ? shake.t : null
  function playShake() {
    if (!wobble) return
    if (shakeFrame.current !== null) cancelAnimationFrame(shakeFrame.current)
    if (reducedMotion()) {
      setShake({ of: wobble, t: 1 })
      return
    }
    const start = performance.now() + 150
    setShake({ of: wobble, t: 0 })
    const tick = (now: number) => {
      const v = clamp01((now - start) / WOBBLE_MS)
      setShake({ of: wobble, t: v })
      shakeFrame.current = v < 1 ? requestAnimationFrame(tick) : null
    }
    shakeFrame.current = requestAnimationFrame(tick)
  }
  function play() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (reducedMotion()) {
      setT(1)
      return
    }
    const start = performance.now() + 250
    setT(0)
    const tick = (now: number) => {
      const v = clamp01((now - start) / RELEASE_MS)
      setT(v)
      frame.current = v < 1 ? requestAnimationFrame(tick) : null
    }
    frame.current = requestAnimationFrame(tick)
  }
  const compact = figure.compact === true
  // Maßstab: höchstens 250 px breit und 150 px hoch, je Meter höchstens 70 px (Punkte wie in der Engine, scalePoints)
  const pts: Pt[] = scalePoints({ ...figure, release })
  const ghosts = figure.ghosts ?? []
  const ghostLoads = figure.ghostLoads ?? []
  const discs = figure.discs ?? []
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxY = Math.max(...ys)
  const spanX = Math.max(1, Math.max(...xs) - minX)
  const spanY = Math.max(...ys) - Math.min(...ys)
  const s = figureScale(spanX, spanY, figure.width)
  const X = (p: Pt): V => ({ x: s * (p.x - minX), y: s * (maxY - p.y) })
  const box = new Box()
  const labels: Label[] = []
  const structX = [...figure.members.flatMap((m) => [m.a.x, m.b.x]), ...discs.flatMap((d) => [d.c.x - d.r, d.c.x + d.r])]
  const structY = [...figure.members.flatMap((m) => [m.a.y, m.b.y]), ...discs.flatMap((d) => [d.c.y - d.r, d.c.y + d.r])]
  const center = X({ x: (Math.min(...structX) + Math.max(...structX)) / 2, y: (Math.min(...structY) + Math.max(...structY)) / 2 })
  const right = X({ x: Math.max(...structX), y: 0 }).x
  const hits: Hit[] | undefined = tap ? [] : undefined
  const c: Ctx = { X, box, labels, center, right, members: figure.members.map((m) => [X(m.a), X(m.b)] as const), hits }
  for (const m of figure.members) {
    box.add(X(m.a), HALF)
    box.add(X(m.b), HALF)
  }
  for (const d of discs) box.add(X(d.c), d.r * s + 2)
  // „So wackelt es“: Platz für beide größten Ausschläge, damit das Bild beim Abspielen nicht springt; dazu die Hilfslinien
  if (wobble)
    for (const amp of [-1, 1])
      for (const part of wobble.parts) for (const m of part.members) for (const p of [figure.members[m].a, figure.members[m].b]) box.add(X(wobbleAt(part, p, amp)), HALF)
  for (const g of figure.guides ?? []) {
    box.add(X(g.a))
    box.add(X(g.b))
  }
  // Beschriftungen, die beim „Lager lösen“ mit ihrem Teil verblassen bzw. erscheinen
  const tagged = (group: 'release' | 'reaction', draw: () => ReactNode): ReactNode => {
    const from = labels.length
    const node = draw()
    for (let i = from; i < labels.length; i++) labels[i].group = group
    return node
  }
  const supports = figure.supports.map((sup, i) => <g key={`s${i}`}>{support(sup, c)}</g>)
  const released = release.map((sup, i) => (
    <g key={`f${i}`} opacity={r1(fadeOut(t) * 100) / 100} data-release-support="">
      {tagged('release', () => support(sup, c))}
    </g>
  ))
  // Pfeile setzen (Schritt 2b-2): freigeschnittene Lager und Seile über eine Rolle blass, die Lage der Fläche bleibt zu sehen;
  // ohne ihre Beschriftungen („glatt“, Winkel), die sonst auf den gesetzten Pfeilen stünden, aber mit deren Platz im Ausschnitt
  const ghostLabels: Label[] = []
  const gc: Ctx = { ...c, labels: ghostLabels, hits: undefined }
  const ghosted = [...ghosts.map((sup, i) => <g key={`gs${i}`}>{support(sup, gc)}</g>), ...ghostLoads.map((l, i) => <g key={`gl${i}`}>{load(l, gc)}</g>)]
  const loads = figure.loads.map((l, i) => <g key={`l${i}`}>{load(l, c, bad?.load === i)}</g>)
  const k = release.length > 0 ? grow(t) : 1
  const reactions = (figure.reactions ?? []).map((re, i) => {
    const p = X(re.at)
    const node = tagged('reaction', () => reaction(re, c, bad?.names.has(re.label) ?? false))
    if (k >= 1) return <g key={`r${i}`}>{node}</g>
    return (
      <g key={`r${i}`} transform={`translate(${r1(p.x)} ${r1(p.y)}) scale(${Math.max(0.001, Math.round(k * 1000) / 1000)}) translate(${r1(-p.x)} ${r1(-p.y)})`}>
        {node}
      </g>
    )
  })
  // Platz für alle Pfeile, die man setzen kann (Schritt 2b-2): nur im Ausschnitt mitgezählt, nicht gezeichnet
  const scratch: Label[] = [...ghostLabels]
  const reserveSegs: (readonly [V, V])[] = []
  if (figure.reserve) {
    const rc: Ctx = { ...c, labels: scratch, hits: undefined, segs: reserveSegs }
    for (const re of figure.reserve) reaction(re, rc)
  }
  // Stütze drehen (Schritt 3c-3): Platz für alle Stellungen, nichts davon gezeichnet
  for (const sup of figure.room ?? []) support(sup, { ...c, labels: scratch, hits: undefined })
  for (const l of scratch) {
    const { w, h } = labelSize(l)
    box.add({ x: l.x - w / 2, y: l.y - h / 2 })
    box.add({ x: l.x + w / 2, y: l.y + h / 2 })
  }
  // Namen der Punkte in die freieste Richtung (weg von Stäben, Lagern und Pfeilen), bei Gleichstand nach unten außen
  for (const p of figure.points) {
    const q = X(p.at)
    // Berührpunkt einer Walze (Schritt 2c-2b): Name innen neben den Punkt, Richtung Mittelpunkt; außen ist zwischen Kreis und
    // Fläche kein Platz, und die Pfeile dort stehen außen
    const disc = discs.find((d) => Math.abs(Math.hypot(p.at.x - d.c.x, p.at.y - d.c.y) - d.r) < 1e-6)
    if (disc) {
      const m = X(disc.c)
      const L = Math.hypot(m.x - q.x, m.y - q.y)
      labels.push({ x: q.x + ((m.x - q.x) * 12) / L, y: q.y + ((m.y - q.y) * 12) / L, tex: p.name, kind: 'point' })
      continue
    }
    const busy = occupied(figure.room ? { ...figure, supports: [...figure.supports, ...figure.room] } : figure, p.at, q, X, c)
    // außerhalb des Drehpfeils, wenn am Punkt ein Moment angreift (Schritt 2a: Ausschnitt mit Einspannung)
    const arc = (figure.reserve ?? figure.reactions ?? []).some((re) => re.kind === 'm' && Math.abs(re.at.x - p.at.x) < 1e-9 && Math.abs(re.at.y - p.at.y) < 1e-9)
    const rad = arc ? 25 : 16
    // Pfeile setzen: nicht auf einen Pfeil, den man setzen kann (gibt es keine solche Richtung, die beste wie ohne Pfeile)
    const clear = (d: V) => !reserveSegs.some(([a, b]) => segDist(add(q, d, rad), a, b) < 9)
    const pick = (only: boolean) => {
      let best: V | null = null
      let score = -Infinity
      for (let k = 0; k < 8; k++) {
        const d = dirOf(k * 45)
        if (only && !clear(d)) continue
        const free = Math.min(Math.PI, ...busy.map((b) => Math.acos(Math.max(-1, Math.min(1, b.x * d.x + b.y * d.y)))))
        const bonus = (d.y > 0.1 ? 0.15 : 0) + ((d.x >= 0) === (q.x >= center.x) && Math.abs(d.x) > 0.1 ? 0.1 : 0)
        if (free + bonus > score + 1e-9) {
          score = free + bonus
          best = d
        }
      }
      return best
    }
    const best = (reserveSegs.length > 0 ? pick(true) : null) ?? pick(false) ?? { x: 0, y: 1 }
    labels.push({ ...add(q, best, rad), tex: p.name, kind: 'point' })
  }
  spread(labels)
  for (const l of labels) {
    const { w, h } = labelSize(l)
    box.add({ x: l.x - w / 2, y: l.y - h / 2 })
    box.add({ x: l.x + w / 2, y: l.y + h / 2 })
  }
  // waagrechte Maßkette unter allem, senkrechte rechts neben allem (auch neben den Namen)
  const dimY = box.y2 + 14
  const dx = figure.dimsX.map((x) => X({ x, y: 0 }).x)
  const dimX = box.x2 + 10
  const dy = figure.dimsY.map((y) => X({ x: 0, y }).y)
  const dims: ReactNode[] = []
  if (dx.length > 1) {
    dims.push(<line key="hx" x1={r1(dx[0])} y1={r1(dimY)} x2={r1(dx[dx.length - 1])} y2={r1(dimY)} stroke={C.muted} strokeWidth={1} />)
    dx.forEach((x, i) => {
      dims.push(<line key={`tx${i}`} x1={r1(x - 3)} y1={r1(dimY + 3)} x2={r1(x + 3)} y2={r1(dimY - 3)} stroke={C.muted} strokeWidth={1} />)
      if (i > 0)
        dims.push(
          <text key={`vx${i}`} x={r1((x + dx[i - 1]) / 2)} y={r1(dimY - 5)} textAnchor="middle" fontSize={x - dx[i - 1] < 30 ? 9 : 11} fill={C.muted}>
            {figure.dimLabelsX ? <LetterLength text={figure.dimLabelsX[i - 1]} /> : meterText(figure.dimsX[i] - figure.dimsX[i - 1])}
          </text>,
        )
    })
    box.add({ x: dx[0], y: dimY + 4 })
  }
  if (dy.length > 1) {
    dims.push(<line key="hy" x1={r1(dimX)} y1={r1(dy[0])} x2={r1(dimX)} y2={r1(dy[dy.length - 1])} stroke={C.muted} strokeWidth={1} />)
    dy.forEach((y, i) => {
      dims.push(<line key={`ty${i}`} x1={r1(dimX - 3)} y1={r1(y + 3)} x2={r1(dimX + 3)} y2={r1(y - 3)} stroke={C.muted} strokeWidth={1} />)
      if (i > 0)
        dims.push(
          <text key={`vy${i}`} x={r1(dimX + 5)} y={r1((y + dy[i - 1]) / 2 + 4)} fontSize={11} fill={C.muted}>
            {figure.dimLabelsY ? <LetterLength text={figure.dimLabelsY[i - 1]} /> : meterText(figure.dimsY[i] - figure.dimsY[i - 1])}
          </text>,
        )
    })
    box.add({ x: dimX + 34, y: dy[0] })
  }
  // Achsenkreuz mit Drehsinn links unter der Maßkette (nicht im Bild als Antwort)
  const ax = { x: box.x1 + 6, y: dimY + 36 }
  if (!compact) {
    box.add({ x: ax.x - 8, y: ax.y + 6 })
    box.add({ x: ax.x + 36, y: ax.y - 32 })
  }
  const pad = 6
  const vb = { x: box.x1 - pad, y: box.y1 - pad, w: box.x2 - box.x1 + 2 * pad, h: box.y2 - box.y1 + 2 * pad }
  // nie größer als 1,35-fach (Bild als Antwort: 1,1-fach) und nie höher als 320 px (als Antwort 150 px): Ein schmales, hohes
  // Tragwerk würde sonst auf die ganze Breite aufgeblasen (Schritt 2a). Antworten mit zwei Teilen (Schritt 2c-1) bis 1,25-fach
  // und 200 px hoch: Sonst wären die Teile so klein, dass ihre Namen sich drängen
  const large = compact && figure.large === true
  const maxWidth = Math.round(Math.min(vb.w * (large ? 1.25 : compact ? 1.1 : 1.35), (vb.w * (large ? 200 : compact ? 150 : 320)) / vb.h))
  // breite Bilder (drei getrennte Teile, Schritt 2c-3): am Handy nicht schmaler als WIDE_MIN, sondern seitlich wischbar; die Namen
  // behalten ihre Größe, das Bild darunter schrumpfte sonst so stark, dass sie in den Lücken zwischen den Teilen aneinanderstießen
  const wide = !compact && (figure.width ?? 0) > 250
  const minWidth = wide ? Math.min(WIDE_MIN, maxWidth) : undefined
  const opacityOf = (l: Label) => (l.group === 'release' ? fadeOut(t) : l.group === 'reaction' && release.length > 0 ? fadeIn(t) : 1)
  const picture = (
    <figure
      className={`relative mx-auto w-full ${large ? 'max-w-[340px]' : compact ? 'max-w-[300px]' : (figure.width ?? 0) > 250 ? 'max-w-[600px]' : 'max-w-[440px]'}`}
      data-testid={compact ? 'statics-choice' : 'statics'}
      data-kind="planar"
      data-mistake={bad && !tap?.found ? 'on' : undefined}
      data-found={tap?.found ?? undefined}
      data-release={release.length > 0 ? (t >= 1 ? 'done' : 'running') : undefined}
      data-wobble={wobble ? (wob === null ? 'idle' : wob >= 1 ? 'done' : 'running') : undefined}
      aria-label={figure.title ?? label ?? 'Bild des Tragwerks'}
      style={{ maxWidth, ...(minWidth !== undefined ? { minWidth } : {}) }}
    >
      <svg viewBox={`${r1(vb.x)} ${r1(vb.y)} ${r1(vb.w)} ${r1(vb.h)}`} className="block h-auto w-full overflow-visible" aria-hidden>
        {(figure.guides ?? []).map((g, i) => {
          const a = X(g.a)
          const b = X(g.b)
          return <line key={`gd${i}`} x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.muted} strokeWidth={1.2} strokeDasharray="5 4" data-guide="" />
        })}
        {/* während „So wackelt es“ läuft, ist das Tragwerk in Ruhe blass */}
        <g opacity={wob !== null && wob < 1 ? 0.3 : undefined}>
          {figure.members.map((m, i) => {
            const a = X(m.a)
            const b = X(m.b)
            return <line key={`m${i}`} x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.beam} strokeWidth={7} strokeLinecap="square" />
          })}
          {discs.map((d, i) => {
            const m = X(d.c)
            return (
              <g key={`d${i}`} data-disc="">
                <circle cx={r1(m.x)} cy={r1(m.y)} r={r1(d.r * s)} fill={C.surface} stroke={C.beam} strokeWidth={2.4} />
                <circle cx={r1(m.x)} cy={r1(m.y)} r={2} fill={C.beam} />
              </g>
            )
          })}
          {(figure.ties ?? []).map((t, i) => {
            const a = X(t.a)
            const b = X(t.b)
            return <line key={`t${i}`} x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.beam} strokeWidth={1.6} data-tie="" />
          })}
          {(figure.hinges ?? []).map((h, i) => (
            <PartHinge key={`h${i}`} c={X(h)} />
          ))}
          {supports}
        </g>
        {wobble && wob !== null && wobbleShape(wobble, figure.members, figure.hinges ?? [], X, wobbleAmp(wob), wob >= 1)}
        {released}
        {ghosted.length > 0 && (
          <g opacity={GHOST} data-ghost="">
            {ghosted}
          </g>
        )}
        {loads}
        {reactions}
        {dims}
        {tap && hits && <TapAreas hits={hits.filter((h) => tap.labels.has(h.label))} onTap={tap.onTap} />}
        {!compact && (
          <g>
            <Arrow from={ax} to={{ x: ax.x + 26, y: ax.y }} color={C.muted} head={6} width={1.3} />
            <Arrow from={ax} to={{ x: ax.x, y: ax.y - 26 }} color={C.muted} head={6} width={1.3} />
            <MomentArc c={{ x: ax.x + 15, y: ax.y - 15 }} rad={6} ccw color={C.muted} width={1.2} />
            <text x={ax.x + 30} y={ax.y + 4} fontSize={12} fontStyle="italic" fill={C.muted}>
              x
            </text>
            <text x={ax.x - 4} y={ax.y - 30} fontSize={12} fontStyle="italic" fill={C.muted}>
              y
            </text>
          </g>
        )}
      </svg>
      {labels.map((l, i) => {
        const o = opacityOf(l)
        return (
          <span
            key={i}
            className={`pointer-events-none absolute whitespace-nowrap leading-none ${l.kind === 'small' ? 'text-[0.7rem]' : compact ? 'text-[0.78rem]' : 'text-[0.85rem]'}`}
            style={{
              textShadow: HALO,
              left: `${((l.x - vb.x) / vb.w) * 100}%`,
              top: `${((l.y - vb.y) / vb.h) * 100}%`,
              transform: 'translate(-50%,-50%)',
              color: l.bad ? C.bad : l.kind === 'unknown' ? C.unknown : l.kind === 'small' ? C.muted : C.load,
              ...(o < 1 ? { opacity: o } : {}),
            }}
          >
            <Formula tex={l.tex} />
          </span>
        )
      })}
    </figure>
  )
  const shown = wide ? (
    <div>
      <div className="overflow-x-auto overscroll-x-contain" data-testid="statics-scroll">
        {picture}
      </div>
      {/* schmaler als das Bild ist der Platz nur am Handy (unter sm) */}
      {minWidth !== undefined && minWidth > 360 && <p className="text-center text-xs text-zinc-600 sm:hidden">Das Bild lässt sich seitlich wischen.</p>}
    </div>
  ) : (
    picture
  )
  if (release.length === 0 && !wobble) return shown
  const buttonClass =
    'inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-zinc-300 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]'
  return (
    <div className="space-y-2">
      {shown}
      {release.length > 0 && (
        <button type="button" onClick={play} data-testid="release-play" className={buttonClass}>
          <span aria-hidden>▶</span> Lager lösen
        </button>
      )}
      {wobble && (
        <button type="button" onClick={playShake} data-testid="wobble-play" className={buttonClass}>
          <span aria-hidden>▶</span> So wackelt es
        </button>
      )}
      {wobble && wob !== null && wob >= 1 && <p className="text-sm text-zinc-600">Gestrichelt: so weit ausgelenkt (übertrieben groß gezeichnet).</p>}
    </div>
  )
}
