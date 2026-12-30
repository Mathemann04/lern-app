import { WELD } from './bendStyle.ts'
import { K, round } from './shapes.tsx'

// Schweißnaht in den Bildern (M15 Schritt 6): Kehlnaht im Schnitt (Dreieck in der Ecke), Naht von oben oder vorn (Raupe mit Schuppen)

// Ecke bei (x, y); dx, dy: Richtung der beiden Schenkel (±1)
export const Fillet = ({ x, y, dx, dy, z = 9 }: { x: number; y: number; dx: 1 | -1; dy: 1 | -1; z?: number }) => <path d={`M${x} ${y}h${dx * z}L${x} ${y + dy * z}Z`} {...WELD} />

// Naht als Raupe entlang einer Strecke
export function Bead({ x, y, length, w = 6, upright = false }: { x: number; y: number; length: number; w?: number; upright?: boolean }) {
  const n = Math.max(2, Math.round(length / 6))
  const step = length / n
  const arcs = Array.from({ length: n - 1 }, (_, i) => {
    const at = round((i + 1) * step)
    return upright ? `M${x - w / 2} ${round(y + at)}q${w / 2} ${round(step * 0.55)} ${w} 0` : `M${round(x + at)} ${y - w / 2}q${round(step * 0.55)} ${w / 2} 0 ${w}`
  }).join('')
  const box = upright ? { x: x - w / 2, y, width: w, height: length } : { x, y: y - w / 2, width: length, height: w }
  return (
    <g>
      <rect {...box} rx={Math.min(w, length) / 2.6} {...WELD} />
      <path d={arcs} stroke={K.line} strokeWidth={0.8} fill="none" opacity={0.7} />
    </g>
  )
}
