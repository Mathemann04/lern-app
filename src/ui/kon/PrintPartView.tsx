import { type ReactNode, useState } from 'react'
import type { PartFigure } from '../../engine/kon/partFigures.ts'
import { type Limits, type Pose, type PrintPart, type TestBody, FAULT_NAMES, TEST, USUAL, checkPose, heightOf, mirrored, needsSupport, supportColumns, testBody, turned, undersides, widthOf } from '../../engine/kon/printShape.ts'
import type { Pt } from '../../engine/kon/sandCasting.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { TEXT } from './bendStyle.ts'
import { Arrow } from './parts.tsx'
import { K, pathOf, round } from './shapes.tsx'
import { useRun } from './useRun.ts'

// Teile auf dem Druckbett (M15 Schritt 9, Ids in engine/kon/partFigures.ts). Umriss, Unterseiten und Stützen rechnet engine/kon/printShape.ts;
// hier wird nur gezeichnet: Umriss vorn, die Tiefe schräg nach hinten rechts, Schichtlinien waagerecht. Blau: Teil, orange: Stützen, rot: Kraft.

const de = (x: number, digits = 1) => String(Math.round(x * 10 ** digits) / 10 ** digits).replace('.', ',')
const EDGE = { stroke: K.line, strokeWidth: 1.3, strokeLinejoin: 'round' as const }
const FORCE = 'var(--vec-bad)'
const POST = K.b
// heller Rand um Zahlen, die über Stützen stehen
const HALO = { stroke: 'var(--color-zinc-50)', strokeWidth: 4, paintOrder: 'stroke' as const, strokeLinejoin: 'round' as const }

// ---------------------------------------------------------------- Teil in Schrägsicht

// Schnitt einer waagerechten Linie mit dem Umriss: Paare von x-Werten
function spans(points: readonly Pt[], y: number): [number, number][] {
  const xs = points
    .flatMap((a, i) => {
      const b = points[(i + 1) % points.length]
      return a.y > y !== b.y > y ? [((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x] : []
    })
    .sort((a, b) => a - b)
  return Array.from({ length: Math.floor(xs.length / 2) }, (_, i) => [xs[2 * i], xs[2 * i + 1]])
}
const LAYER = 2.6
// ein Teil in mm; der Ursprung liegt vorn links unten auf dem Bett, y nach oben (im Bild negativ)
function Body({ part, pose, support }: { part: PrintPart; pose: Pose; support: boolean }) {
  const flat = pose === 'flach'
  const outline = flat ? part.outline : turned(part.outline, pose)
  const x0 = Math.min(...outline.map((p) => p.x))
  const base = outline.map((p) => ({ x: p.x - x0, y: p.y }))
  if (flat) {
    // Umriss liegt auf dem Bett: Tiefe des Umrisses schräg nach hinten, Höhe = Tiefe des Teils
    const h = part.depth
    const at = (p: Pt, z: number): Pt => ({ x: p.x + 0.5 * p.y, y: -0.42 * p.y - z })
    const walls = base.map((a, i) => ({ a, b: base[(i + 1) % base.length] })).filter(({ a, b }) => {
      const n = { x: b.y - a.y, y: -(b.x - a.x) }
      return n.y < 0 || (n.y === 0 && n.x > 0) ? true : 0.5 * n.x + -0.42 * n.y > 0 && n.x > 0
    }).sort((p, q) => Math.max(q.a.y, q.b.y) - Math.max(p.a.y, p.b.y))
    return (
      <g>
        {walls.map(({ a, b }, i) => (
          <g key={i}>
            <path d={pathOf([at(a, 0), at(b, 0), at(b, h), at(a, h)])} fill={K.model} {...EDGE} strokeWidth={0.7} />
            {Array.from({ length: Math.ceil(h / LAYER) - 1 }, (_, k) => {
              const [p, q] = [at(a, LAYER * (k + 1)), at(b, LAYER * (k + 1))]
              return <path key={k} d={`M${round(p.x)} ${round(p.y)}L${round(q.x)} ${round(q.y)}`} stroke={K.line} strokeWidth={0.3} />
            })}
          </g>
        ))}
        <path d={pathOf(base.map((p) => at(p, h)))} fill={K.model} {...EDGE} strokeWidth={0.7} />
        <path d={pathOf(base.map((p) => at(p, h)))} fill="var(--color-zinc-50)" fillOpacity={0.35} />
      </g>
    )
  }
  const D = part.depth
  const back = (p: Pt): Pt => ({ x: p.x + 0.42 * D, y: -p.y - 0.3 * D })
  const front = (p: Pt): Pt => ({ x: p.x, y: -p.y })
  const height = heightOf(outline)
  const sides = base.map((a, i) => ({ a, b: base[(i + 1) % base.length] })).filter(({ a, b }) => 0.42 * (b.y - a.y) + 0.3 * -(b.x - a.x) > 0.001)
  const posts = support ? supportColumns(base, USUAL, 3.2) : []
  return (
    <g>
      {sides.map(({ a, b }, i) => (
        <path key={i} d={pathOf([front(a), front(b), back(b), back(a)])} fill={K.model} {...EDGE} strokeWidth={0.7} />
      ))}
      {sides.map(({ a, b }, i) => (
        <path key={i} d={pathOf([front(a), front(b), back(b), back(a)])} fill={K.line} fillOpacity={b.x < a.x ? 0.06 : 0.22} />
      ))}
      {posts.map((c, i) => (
        <path key={i} d={`M${round(c.x)} ${round(-c.bottom)}V${round(-c.top)}`} stroke={POST} strokeWidth={1.1} />
      ))}
      <path d={pathOf(base.map(front))} fill={K.model} {...EDGE} strokeWidth={0.9} />
      <path
        d={Array.from({ length: Math.ceil(height / LAYER) - 1 }, (_, k) => spans(base, LAYER * (k + 1) + 0.013).map(([a, b]) => `M${round(a)} ${round(-LAYER * (k + 1))}H${round(b)}`).join('')).join('')}
        stroke={K.line}
        strokeWidth={0.35}
        opacity={0.75}
      />
    </g>
  )
}
// Angriffspunkt und Richtung der Kraft in dieser Lage
function forceOf(part: PrintPart, pose: Pose): { at: Pt; to: Pt } | null {
  if (!part.load) return null
  const { at, dir } = part.load
  const L = 15
  if (pose === 'flach') {
    const x0 = Math.min(...part.outline.map((p) => p.x))
    const p = { x: at.x - x0 + 0.5 * at.y, y: -0.42 * at.y - part.depth }
    const d = { x: dir.x + 0.5 * dir.y, y: -0.42 * dir.y }
    const n = Math.hypot(d.x, d.y)
    return { at: p, to: { x: p.x + (L * d.x) / n, y: p.y + (L * d.y) / n } }
  }
  const spin = (p: Pt): Pt => (pose === 0 ? p : pose === 1 ? { x: -p.y, y: p.x } : pose === 2 ? { x: -p.x, y: -p.y } : { x: p.y, y: -p.x })
  const list = part.outline.map(spin)
  const [x0, y0] = [Math.min(...list.map((p) => p.x)), Math.min(...list.map((p) => p.y))]
  const [p, d] = [spin(at), spin(dir)]
  const start = { x: p.x - x0, y: -(p.y - y0) }
  return { at: start, to: { x: start.x + L * d.x, y: start.y - L * d.y } }
}
// Kraft auf Druck (Pfeil zeigt auf die Fläche) oder Zug (Pfeil zeigt weg): Der Pfeil liegt immer außerhalb des Teils
function forceLine(part: PrintPart, pose: Pose): [Pt, Pt] | null {
  const f = forceOf(part, pose)
  if (!f || !part.load) return null
  // drückt die Kraft in das Teil hinein, endet der Pfeil an der Fläche
  const { at, dir } = part.load
  const probe = { x: at.x + 1.5 * dir.x, y: at.y + 1.5 * dir.y }
  const into = spans(part.outline, probe.y + 0.013).some(([a, b]) => probe.x > a && probe.x < b)
  const [a, b] = into ? [{ x: 2 * f.at.x - f.to.x, y: 2 * f.at.y - f.to.y }, f.at] : [f.at, f.to]
  // zieht sie nach unten aus dem Teil, stünde der Pfeil unter dem Bett: Dann rückt er so weit hoch, dass er am Bett endet
  const up = Math.max(0, a.y, b.y)
  return [{ x: a.x, y: a.y - up }, { x: b.x, y: b.y - up }]
}
function Force({ part, pose }: { part: PrintPart; pose: Pose }) {
  const line = forceLine(part, pose)
  if (!line) return null
  const [from, to] = line
  return (
    <g>
      <path d={`M${round(from.x)} ${round(from.y)}L${round(to.x)} ${round(to.y)}`} stroke="var(--color-zinc-50)" strokeWidth={5.5} strokeLinecap="round" />
      <Arrow from={from} to={to} color={FORCE} width={2.4} head={7} />
    </g>
  )
}
type Box = { left: number; right: number; top: number }
function boxOf(part: PrintPart, pose: Pose): Box {
  if (pose === 'flach') {
    const w = widthOf(part.outline)
    const h = heightOf(part.outline)
    return { left: 0, right: w + 0.5 * h, top: 0.42 * h + part.depth }
  }
  const o = turned(part.outline, pose)
  return { left: 0, right: widthOf(o) + 0.42 * part.depth, top: heightOf(o) + 0.3 * part.depth }
}
const Bed = ({ from, to }: { from: number; to: number }) => <path d={`M${round(from)} 0H${round(to)}l10 -9H${round(from + 10)}Z`} fill={K.box} fillOpacity={0.5} stroke={K.line} strokeWidth={0.8} strokeLinejoin="round" />
const BedFront = ({ from, to }: { from: number; to: number }) => <rect x={round(from)} y={0} width={round(to - from)} height={4} fill={K.box} stroke={K.line} strokeWidth={0.8} />

// ein Teil in einem Feld von 100 × 92, auf dem Bett mittig
const [FW, FH] = [100, 92]
function Scene({ part, pose, load, support }: { part: PrintPart; pose: Pose; load: boolean; support: boolean }) {
  const box = boxOf(part, pose)
  // Platz für den Pfeil lassen; alle Lagen eines Teils im selben Maßstab
  const longest = Math.max(widthOf(part.outline), heightOf(part.outline))
  const k = Math.min(1.25, 64 / (longest + 0.3 * part.depth))
  // mit Pfeil zählt auch der zum Umriss, sonst ragte er seitlich hinaus
  const line = load ? forceLine(part, pose) : null
  const left = Math.min(box.left, ...(line ? line.map((p) => p.x - 3) : []))
  const right = Math.max(box.right, ...(line ? line.map((p) => p.x + 3) : []))
  const shift = Math.max((FW / k - (box.right - box.left)) / 2, -left + 2 / k) - Math.max(0, (FW / k - (box.right - box.left)) / 2 + right - FW / k)
  return (
    <g transform={`translate(0 ${FH - 8}) scale(${round(k)})`}>
      <Bed from={4 / k} to={FW / k - 14} />
      <BedFront from={4 / k} to={FW / k - 14} />
      <g transform={`translate(${round(shift - 1)} 0)`}>
        <Body part={part} pose={pose} support={support} />
        {load && <Force part={part} pose={pose} />}
      </g>
    </g>
  )
}
export function BedPoseView({ part, pose, load, support, label }: { part: PrintPart; pose: Pose; load: boolean; support: boolean; label: string }) {
  return (
    <svg viewBox={`0 0 ${FW} ${FH}`} className="mx-auto block h-auto w-full max-w-52" role="img" aria-label={label} data-testid="bed-pose" data-pose={pose}>
      <Scene part={part} pose={pose} load={load} support={support} />
    </svg>
  )
}
export function BedPosesView({ part, poses, load, support, label, tap }: { part: PrintPart; poses: readonly Pose[]; load: boolean; support: boolean; label: string; tap?: SpotTap }) {
  const cols = poses.length === 4 ? 2 : 3
  const [w, h] = cols === 2 ? [150, 100] : [108, 100]
  const at = (i: number) => ({ x: (i % cols) * w, y: Math.floor(i / cols) * h })
  const shapes: TapShape[] = poses.map((_, i) => ({ spot: String(i + 1), d: `M${at(i).x + 3} ${at(i).y + 3}h${w - 6}v${h - 6}h${6 - w}Z` }))
  return (
    <svg viewBox={`0 0 ${cols * w} ${Math.ceil(poses.length / cols) * h}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="bed-poses">
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      {poses.map((pose, i) => (
        <g key={i} transform={`translate(${at(i).x + (w - FW) / 2 + (cols === 2 ? 6 : 3)} ${at(i).y + 5})`}>
          <Scene part={part} pose={pose} load={load} support={support} />
        </g>
      ))}
      <path d={cols === 2 ? `M${w} 6V${2 * h - 6}M6 ${h}H${2 * w - 6}` : `M${w} 6V${h - 6}M${2 * w} 6V${h - 6}`} stroke="var(--color-zinc-300)" strokeWidth={1} />
      {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
      {poses.map((_, i) => (
        <SpotMark key={i} x={at(i).x + 15} y={at(i).y + 16} spot={String(i + 1)} tap={tap} />
      ))}
    </svg>
  )
}

const LAYER_MM = 0.2
export function BedPlay({ part, label }: { part: PrintPart; label: string }) {
  const all: readonly Pose[] = [0, 1, 2, 3, 'flach']
  const [at, setAt] = useState(0)
  const pose = all[at]
  const c = checkPose(part, pose)
  const text =
    c.fault === 'nichts'
      ? part.load ? 'Gut: Unten hängt nichts über, und die Kraft wirkt entlang der Schichten.' : 'Gut: Unten hängt nichts über, es braucht keine Stützen.'
      : `${FAULT_NAMES[c.fault]}.`
  return (
    <div className="space-y-3" data-testid="bed-play" data-pose={pose} data-fault={c.fault}>
      <svg viewBox={`0 0 ${FW} ${FH}`} className="mx-auto block h-auto w-full max-w-64" role="img" aria-label={label}>
        <Scene part={part} pose={pose} load={part.load !== undefined} support />
      </svg>
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        {[
          ['Bauhöhe', `${de(c.height)} mm`],
          ['Schichten', de(c.height / LAYER_MM, 0)],
          ['Stützen', c.support > 0 ? 'nötig' : 'keine'],
        ].map(([name, value]) => (
          <div key={name} className="rounded-xl bg-surface px-1 py-1.5">
            <p className="text-zinc-600">{name}</p>
            <p className="font-semibold whitespace-nowrap tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setAt((at + 1) % all.length)} className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-semibold text-on-accent">
        Teil drehen
      </button>
      <p className="min-h-16 rounded-xl border-l-4 border-accent-600 bg-surface px-3 py-2 text-sm text-pretty text-zinc-700" aria-live="polite" data-testid="bed-verdict">
        {text}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------- Prüfkörper mit drei Unterseiten

export function TestBodyView({ body, mirror, limits, label, tap }: { body: TestBody; mirror: boolean; limits: Limits | null; label: string; tap?: SpotTap }) {
  // Das Bild wird gespiegelt gerechnet, damit Zahlen lesbar bleiben
  const points = mirror ? mirrored(testBody(body)) : testBody(body)
  const xs = points.map((p) => p.x)
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  const k = Math.min(4.7, 268 / (x1 - x0 + 6))
  const width = 320
  const X = (x: number) => round(width / 2 + k * (x - (x0 + x1) / 2))
  const Y = (y: number) => round(198 - k * y)
  const at = (p: Pt) => ({ x: X(p.x), y: Y(p.y) })
  const list = undersides(points)
  const slope = list.find((u) => u.kind === 'schraege')!
  const bridge = list.find((u) => u.kind === 'bruecke')!
  const lip = list.find((u) => u.kind === 'auskragung')!
  const out = mirror ? -1 : 1
  // unteres Ende der Schräge; von dort der Winkel gegen die Waagerechte
  const low = slope.from.y < slope.to.y ? slope.from : slope.to
  const r = 34
  const a = (body.angle * Math.PI) / 180
  const lowAt = at(low)
  const arc = { x: round(lowAt.x + out * r * Math.cos(a)), y: round(lowAt.y - r * Math.sin(a)) }
  const mid = (u: { from: Pt; to: Pt }) => at({ x: (u.from.x + u.to.x) / 2, y: (u.from.y + u.to.y) / 2 })
  const posts = limits ? supportColumns(points, limits, 14 / k) : []
  const marks = [
    { x: lowAt.x + out * 52, y: lowAt.y - (body.angle > 55 ? 8 : -20), of: slope },
    { x: mid(bridge).x, y: Y(TEST.rise) + 40, of: bridge },
    { x: out > 0 ? X(lip.from.x) - 14 : X(lip.to.x) + 14, y: Y(TEST.height - TEST.flange) + 22, of: lip },
  ]
  const band = (u: { from: Pt; to: Pt }) => {
    const [p, q] = [at(u.from), at(u.to)]
    return `M${p.x - 6} ${p.y - 5}L${q.x + 6} ${q.y - 5}V${q.y + 26}L${p.x - 6} ${p.y + 26}Z`
  }
  const shapes: TapShape[] = [slope, bridge, lip].map((u, i) => ({ spot: String(i + 1), d: band(u) }))
  const dim = (u: { from: Pt; to: Pt }, y: number) => `M${X(u.from.x)} ${y}H${X(u.to.x)}M${X(u.from.x)} ${y - 5}v10M${X(u.to.x)} ${y - 5}v10`
  const lipY = Y(TEST.height) - 12
  return (
    <svg viewBox={`0 0 ${width} 214`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="test-body" data-supports={limits ? list.filter((u) => needsSupport(u, limits)).map((u) => u.kind).join(' ') : ''}>
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      {posts.map((c, i) => (
        <path key={i} d={`M${X(c.x)} ${Y(c.bottom)}V${Y(c.top)}`} stroke={POST} strokeWidth={3.4} />
      ))}
      <path d={pathOf(points.map(at))} fill={K.model} {...EDGE} strokeWidth={1.6} />
      <rect x={16} y={198} width={width - 32} height={8} rx={2} fill={K.box} />
      {/* Winkel */}
      <path d={`M${lowAt.x} ${lowAt.y}h${out * 46}`} stroke={K.line} strokeWidth={1.1} strokeDasharray="5 3" />
      <path d={`M${lowAt.x + out * r} ${lowAt.y}A${r} ${r} 0 0 ${out > 0 ? 0 : 1} ${arc.x} ${arc.y}`} fill="none" stroke={K.line} strokeWidth={1.2} />
      <text x={lowAt.x + out * 12} y={lowAt.y + 17} fontSize={14} fontWeight={600} {...HALO} textAnchor={out > 0 ? 'start' : 'end'} className="fill-zinc-900">
        {de(body.angle)}°
      </text>
      {/* Brücke */}
      <path d={dim(bridge, Y(TEST.rise) + 11)} stroke={K.line} strokeWidth={1.1} />
      <text x={mid(bridge).x} y={Y(TEST.rise) + 25} fontSize={13} fontWeight={600} {...(limits ? HALO : {})} textAnchor="middle" className="fill-zinc-900">
        {de(body.bridge)} mm
      </text>
      {/* Auskragung */}
      <path d={`${dim(lip, lipY)}M${X(lip.from.x)} ${lipY + 5}V${Y(TEST.height)}M${X(lip.to.x)} ${lipY + 5}V${Y(TEST.height)}`} stroke={K.line} strokeWidth={1.1} />
      <text x={mid(lip).x} y={lipY - 8} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-zinc-900">
        {de(body.lip)} mm
      </text>
      {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
      {marks.map((m, i) => (
        <SpotMark key={i} x={round(m.x)} y={round(m.y)} spot={String(i + 1)} tap={tap} hit={14} />
      ))}
    </svg>
  )
}

// ---------------------------------------------------------------- Winkel einer Schräge

function Wedge({ angle, children }: { angle: number; children: (at: { o: Pt; tip: Pt; k: number }) => ReactNode }) {
  // Teil links als Block, die Schräge steigt von o nach rechts oben an
  const a = (angle * Math.PI) / 180
  const reach = Math.min(118, 104 / Math.tan(a))
  const o = { x: 112, y: 158 }
  const tip = { x: o.x + reach, y: o.y - reach * Math.tan(a) }
  return (
    <>
      <path d={pathOf([{ x: 56, y: 182 }, { x: o.x, y: 182 }, o, tip, { x: tip.x, y: tip.y - 16 }, { x: 56, y: tip.y - 16 }])} fill={K.model} {...EDGE} strokeWidth={1.5} />
      <rect x={20} y={182} width={280} height={8} rx={2} fill={K.box} />
      {children({ o, tip, k: reach })}
    </>
  )
}
export function InclineView({ figure, label }: { figure: Extract<PartFigure, { kind: 'incline' }>; label: string }) {
  const { height, width, solved } = figure
  const angle = (Math.atan2(height, width) * 180) / Math.PI
  const a = (angle * Math.PI) / 180
  return (
    <svg viewBox="0 0 320 196" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="incline">
      <Wedge angle={angle}>
        {({ o, tip }) => (
          <>
            <path d={`M${o.x} ${o.y}H${tip.x}V${tip.y}`} fill="none" stroke={K.line} strokeWidth={1.2} strokeDasharray="5 3" />
            <text x={(o.x + tip.x) / 2} y={o.y + 16} fontSize={13.5} fontWeight={600} textAnchor="middle" className="fill-zinc-900">
              {de(width)} mm
            </text>
            <text x={tip.x + 8} y={(o.y + tip.y) / 2 + 5} fontSize={13.5} fontWeight={600} className="fill-zinc-900">
              {de(height)} mm
            </text>
            {solved && (
              <>
                <path d={`M${o.x + 34} ${o.y}A34 34 0 0 0 ${round(o.x + 34 * Math.cos(a))} ${round(o.y - 34 * Math.sin(a))}`} fill="none" stroke={K.b} strokeWidth={2} />
                <text x={o.x - 8} y={o.y - 8} fontSize={14} fontWeight={700} textAnchor="end" className="fill-zinc-900">
                  {de(angle)}°
                </text>
              </>
            )}
          </>
        )}
      </Wedge>
    </svg>
  )
}
export function InclineAngleView({ angle: beta, solved, label }: { angle: number; solved: boolean; label: string }) {
  const a = ((90 - beta) * Math.PI) / 180
  const at = (o: Pt, r: number, t: number) => `${round(o.x + r * Math.cos(t))} ${round(o.y - r * Math.sin(t))}`
  return (
    <svg viewBox="0 0 320 196" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="incline-angle">
      <Wedge angle={90 - beta}>
        {({ o }) => (
          <>
            <path d={`M${o.x} ${o.y}V38`} stroke={K.line} strokeWidth={1.4} strokeDasharray="6 4" />
            <path d={`M${o.x} ${o.y - 74}A74 74 0 0 1 ${at(o, 74, a)}`} fill="none" stroke={K.line} strokeWidth={1.6} />
            <text x={o.x - 8} y={o.y - 78} fontSize={14} fontWeight={700} textAnchor="end" className="fill-zinc-900">
              {de(beta)}°
            </text>
            {solved && (
              <>
                <path d={`M${o.x} ${o.y}h64`} stroke={K.b} strokeWidth={1.4} strokeDasharray="6 4" />
                <path d={`M${o.x + 44} ${o.y}A44 44 0 0 0 ${at(o, 44, a)}`} fill="none" stroke={K.b} strokeWidth={2} />
                <text x={o.x + 14} y={o.y + 17} fontSize={14} fontWeight={700} className="fill-zinc-900">
                  {de(90 - beta)}° gegen das Bett
                </text>
              </>
            )}
          </>
        )}
      </Wedge>
    </svg>
  )
}

// ---------------------------------------------------------------- Überhang zum Ausprobieren

// 9 Schichten, jede um s über die darunter hinaus; flacher als die Grenze sacken die äußeren Stränge ab
const PLAY_ANGLES = [20, 30, 40, 45, 55, 65, 80] as const
export function OverhangPlay({ label }: { label: string }) {
  const [at, setAt] = useState(2)
  // erst nur die gezeichnete Schräge, gedruckt wird auf Knopfdruck
  const { p, running, run, reset } = useRun(2600, 0)
  const angle = PLAY_ANGLES[at]
  const [n, t, w] = [9, 9, 17]
  const step = Math.min(t / Math.tan((angle * Math.PI) / 180), 25)
  const layers = Math.round(p * n)
  // wie weit eine Schicht frei steht, gemessen an der Breite eines Strangs
  const sag = angle >= USUAL.angle ? 0 : (step / w) * 10
  const text = running
    ? 'Der Drucker legt Schicht auf Schicht …'
    : p < 1
      ? 'Wähle einen Winkel und überlege: Hält das? Dann drück auf „Drucken“.'
      : sag === 0
        ? `${angle}° gegen das Druckbett: Jeder Strang liegt zum größten Teil auf dem darunter.`
        : `${angle}° gegen das Druckbett: Die äußeren Stränge haben zu wenig unter sich und sacken ab.`
  return (
    <div className="space-y-3" data-testid="overhang-play" data-angle={angle} data-done={p >= 1} data-running={running} data-sag={sag > 0}>
      <svg viewBox="0 0 330 124" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label}>
        <rect x={14} y={108} width={302} height={7} rx={2} fill={K.box} />
        {Array.from({ length: layers }, (_, i) => {
          const y = 108 - t * (i + 1)
          const right = 62 + step * i
          return (
            <g key={i}>
              <rect x={26} y={y} width={round(Math.max(right - w, 26) - 26 + w)} height={t} rx={3} fill={K.model} {...EDGE} strokeWidth={0.8} />
              <rect x={round(right)} y={round(y + (i > 0 ? sag : 0))} width={w} height={t} rx={4.5} fill={K.model} {...EDGE} strokeWidth={0.8} />
            </g>
          )
        })}
        <path d={`M79 108L${round(79 + Math.min(230, 96 / Math.tan((angle * Math.PI) / 180)))} ${round(108 - Math.min(96, 230 * Math.tan((angle * Math.PI) / 180)))}`} stroke={K.b} strokeWidth={1.6} strokeDasharray="6 4" />
      </svg>
      <label className="relative z-10 block text-sm text-zinc-700">
        Winkel gegen das Druckbett: <span className="font-semibold tabular-nums">{angle}°</span>
        <input type="range" min={0} max={PLAY_ANGLES.length - 1} step={1} value={at} aria-valuetext={`${angle} Grad`} data-testid="overhang-angle" onChange={(e) => { setAt(Number(e.target.value)); reset() }} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
      </label>
      <button type="button" onClick={run} disabled={running} className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-semibold text-on-accent disabled:opacity-60">
        {running ? 'Druckt …' : p >= 1 ? 'Noch einmal drucken' : 'Drucken'}
      </button>
      <p className="min-h-16 rounded-xl border-l-4 border-accent-600 bg-surface px-3 py-2 text-sm text-pretty text-zinc-700" aria-live="polite" data-testid="overhang-verdict">
        {text}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------- Wand, Zapfen, Füllung

export function TracksView({ count, nozzle, label }: { count: number; nozzle: number; label: string }) {
  const w = Math.min(26, 240 / count)
  const x0 = 160 - (w * count) / 2
  return (
    <svg viewBox="0 0 320 128" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="tracks" data-count={count}>
      {Array.from({ length: count }, (_, i) => (
        <rect key={i} x={round(x0 + i * w)} y={14} width={round(w)} height={64} rx={round(w / 3)} fill={K.model} {...EDGE} strokeWidth={1.1} />
      ))}
      <path d={`M${round(x0)} 92H${round(x0 + w * count)}M${round(x0)} 86v12M${round(x0 + w * count)} 86v12`} stroke={K.line} strokeWidth={1.2} />
      <text x={160} y={114} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-zinc-900">
        {count} Bahnen zu {de(nozzle, 2)} mm = {de(count * nozzle, 2)} mm
      </text>
    </svg>
  )
}
export function PinView({ pin, gap, hole, label }: { pin: number; gap: number; hole: boolean; label: string }) {
  const r = 40
  // Spalt größer gezeichnet als in Wirklichkeit
  const g = 9 + 6 * gap
  const [cx, cy] = [112, 78]
  return (
    <svg viewBox="0 0 320 156" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="pin">
      <path d={`M36 10H188V146H36ZM${cx - r - g} ${cy}a${r + g} ${r + g} 0 1 0 ${2 * (r + g)} 0a${r + g} ${r + g} 0 1 0 ${-2 * (r + g)} 0Z`} fill={K.metal} fillRule="evenodd" {...EDGE} />
      <circle cx={cx} cy={cy} r={r} fill={K.model} {...EDGE} />
      <path d={`M${cx - r} ${cy}H${cx + r}M${cx - r} ${cy - 5}v10M${cx + r} ${cy - 5}v10`} stroke={K.line} strokeWidth={1.3} />
      <text x={cx} y={cy - 8} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-zinc-900">
        ⌀ {de(pin, 2)} mm
      </text>
      <path d={`M${cx + r + g / 2} ${cy + 1}L206 ${cy + 1}`} stroke={K.b} strokeWidth={1.6} />
      <path d={`M${cx + r} ${cy + 1}h${g}`} stroke={K.b} strokeWidth={4} />
      <text x={211} y={cy + 6} fontSize={14} fontWeight={600} className="fill-zinc-900">
        Spalt {de(gap, 2)} mm
      </text>
      {hole && (
        <>
          <path d={`M${cx - r - g} 134H${cx + r + g}M${cx - r - g} 129v10M${cx + r + g} 129v10M${cx + r + g} 134H206`} stroke={K.line} strokeWidth={1.3} />
          <text x={211} y={139} fontSize={14} fontWeight={600} className="fill-zinc-900">
            Loch ⌀ {de(pin + 2 * gap, 2)} mm
          </text>
        </>
      )}
    </svg>
  )
}
export function InfillView({ label }: { label: string }) {
  // Abstand so, dass zwei gekreuzte Linienscharen der Breite 2,6 den genannten Anteil der Fläche bedecken: 1 − (1 − b/a)²
  const tiles = [
    { gap: 34.7, name: '20 %' },
    { gap: 12.5, name: '50 %' },
    { gap: 7.35, name: '75 %' },
  ]
  return (
    <svg viewBox="0 0 320 124" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="infill">
      {tiles.map((t, i) => {
        const x = 12 + 104 * i
        const lines = Array.from({ length: Math.ceil(170 / t.gap) }, (_, k) => k * t.gap)
        return (
          <g key={t.name}>
            <clipPath id={`infill-${i}`}>
              <rect x={x + 5} y={13} width={78} height={78} />
            </clipPath>
            <g clipPath={`url(#infill-${i})`}>
              <path d={lines.map((k) => `M${round(x + k)} 8l-90 90M${round(x + 88 - k)} 8l90 90`).join('')} stroke={K.model} strokeWidth={2.6} />
            </g>
            <rect x={x + 3} y={11} width={82} height={82} rx={6} fill="none" stroke={K.model} strokeWidth={6} />
            <rect x={x} y={8} width={88} height={88} rx={8} fill="none" stroke={K.line} strokeWidth={1.1} />
            <text x={x + 44} y={115} fontSize={14} fontWeight={600} textAnchor="middle" className={TEXT}>
              {t.name}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
