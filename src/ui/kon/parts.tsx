import { type Pt, type Workpiece, GATING, MOLD, coreOutline, halfOutline, riserFoot, riserX } from '../../engine/kon/sandCasting.ts'
import { K, pathOf, round, runnerPath } from './shapes.tsx'

// Bausteine der Bilder in Konstruktion (M15 Schritt 1a): Formkasten mit Sand, Modellhälften, Kern, Schmelze, Pfeile. Koordinaten der
// Form aus der Engine (engine/kon/sandCasting.ts): Teilungsebene y = 0, oben negativ. Farben und Umrisse in shapes.tsx.

// Rahmen eines Kastens: zwei Wände mit Griffen; top und bottom in Koordinaten der Form
export function Frame({ top, bottom, width = MOLD.width }: { top: number; bottom: number; width?: number }) {
  const w = MOLD.wall
  const mid = (top + bottom) / 2
  return (
    <g fill={K.box}>
      <rect x={-w} y={top} width={w} height={bottom - top} />
      <rect x={width} y={top} width={w} height={bottom - top} />
      <rect x={-w - 4} y={mid - 2.5} width={4.5} height={5} rx={1.2} />
      <rect x={width + w - 0.5} y={mid - 2.5} width={4.5} height={5} rx={1.2} />
    </g>
  )
}

// Modellhälfte; die Kernmarke etwas dunkler abgesetzt (sie gehört zum Modell)
export function ModelHalf({ w, side }: { w: Workpiece; side: 1 | -1 }) {
  return <path d={pathOf(halfOutline(w, side))} fill={K.model} stroke={K.line} strokeWidth={0.9} strokeLinejoin="round" />
}

export function Core({ w }: { w: Workpiece }) {
  return <path d={pathOf(coreOutline(w))} fill={K.core} stroke={K.line} strokeWidth={0.9} strokeLinejoin="round" />
}

// Stäbe, die Einguss (mit Lauf) und Speiser freihalten
export function Rods({ w, out = 0 }: { w: Workpiece; out?: number }) {
  const [x, r] = [riserX(w), GATING.riserHalf]
  const { sprueX: s, sprueTop: a, sprueBottom: b } = GATING
  return (
    <g fill={K.model} stroke={K.line} strokeWidth={0.9} strokeLinejoin="round">
      <path d={runnerPath(w)} />
      <path d={`M${s - a} ${-MOLD.cope - out}H${s + a}L${s + b} 0H${s - b}Z`} />
      <path d={`M${x - r - 1} ${-MOLD.cope - out}H${x + r + 1}L${x + r} ${riserFoot(w)}H${x - r}Z`} />
    </g>
  )
}

// Pfeil von a nach b
export function Arrow({ from, to, color = K.line, width = 2, head = 5 }: { from: Pt; to: Pt; color?: string; width?: number; head?: number }) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  const tip = (turn: number): Pt => ({ x: to.x - head * Math.cos(angle + turn), y: to.y - head * Math.sin(angle + turn) })
  const [l, r] = [tip(0.5), tip(-0.5)]
  const end = { x: to.x - head * 0.6 * Math.cos(angle), y: to.y - head * 0.6 * Math.sin(angle) }
  return (
    <g>
      <path d={`M${round(from.x)} ${round(from.y)}L${round(end.x)} ${round(end.y)}`} stroke={color} strokeWidth={width} strokeLinecap="round" fill="none" />
      <path d={`M${round(to.x)} ${round(to.y)}L${round(l.x)} ${round(l.y)}L${round(r.x)} ${round(r.y)}Z`} fill={color} />
    </g>
  )
}

// Pfanne, aus der Schmelze läuft: der Ausguss liegt bei (x, y), der Strahl fällt um drop nach unten
export function Ladle({ x, y, drop }: { x: number; y: number; drop: number }) {
  return (
    <g>
      <path d={`M${x - 1.5} ${y}Q${x + 0.6} ${y + 1} ${x + 0.6} ${y + 5}V${y + drop}`} stroke={K.melt} strokeWidth={3.4} strokeLinecap="round" fill="none" />
      <g transform={`translate(${x} ${y}) rotate(34) scale(0.86)`}>
        <path d="M-26 -1.5H1.5L-3 16a4 4 0 0 1 -3.8 3H-18a4 4 0 0 1 -3.8 -3Z" fill={K.box} />
        <path d="M-22.5 -1.5H-1l-1.2 5H-21.5Z" fill={K.melt} />
        <path d="M-26 1.5L-36 -4" stroke={K.box} strokeWidth={3} strokeLinecap="round" />
      </g>
    </g>
  )
}

// Rieselnder Sand unter einer Schütte bei (x, y), Kegel bis depth darunter
export function FallingSand({ x, y, depth, spread = 9 }: { x: number; y: number; depth: number; spread?: number }) {
  const dots = Array.from({ length: 16 }, (_, i) => {
    const t = (i + 1) / 16
    const swing = ((i * 7) % 5) / 2 - 1
    return { cx: x + swing * spread * t, cy: y + t * depth }
  })
  return (
    <g fill={K.grain}>
      {dots.map((d, i) => (
        <circle key={i} cx={round(d.cx)} cy={round(d.cy)} r={1.25} />
      ))}
    </g>
  )
}
