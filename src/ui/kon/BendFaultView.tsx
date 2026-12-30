import type { ReactNode } from 'react'
import type { BendFaultId } from '../../engine/kon/bendFaults.ts'
import { sheetOutline, singleBend, bandOf } from '../../engine/kon/bendShape.ts'
import { EDGE, SHEET } from './bendStyle.ts'
import { K, pathOf } from './shapes.tsx'

// Biegefehler (M15 Schritt 5, Daten in engine/kon/bendFaults.ts), je ein Bild ohne Namen. Zeichenfläche 160 × 120, Winkel im Schnitt mit der
// Innenseite rechts oben; gestrichelt: so sollte das Teil sein.

const S = 16
const shape = (angle: number, r: number, l1: number, l2: number) => pathOf(bandOf(singleBend(angle, r, S, l1, l2), S / 2, -S / 2))
const Goal = ({ d }: { d: string }) => <path d={d} fill="none" stroke={K.c} strokeWidth={1.8} strokeDasharray="5 3" />
// Winkel: waagerecht nach links, Bogen, nach oben
const At = ({ children }: { children: ReactNode }) => <g transform="translate(88 100)">{children}</g>
const L = shape(90, 14, 74, 60)
// Spalt von der Außenseite des Bogens (Mittelpunkt 0 / −22, außen 30) bis zur Mitte des Blechs, Winkel von der Waagerechten nach unten
const crack = (deg: number) => {
  const at = (R: number, a: number) => `${(R * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(-22 + R * Math.sin((a * Math.PI) / 180)).toFixed(1)}`
  return `M${at(30.5, deg - 5)}L${at(20, deg)}L${at(30.5, deg + 5)}`
}

const DRAW: Readonly<Record<BendFaultId, ReactNode>> = {
  riss: (
    <At>
      <path d={L} {...SHEET} />
      {/* Spalte von außen (rechts unten) in den Bogen */}
      <path d={[30, 48, 66].map(crack).join('')} fill="var(--surface)" stroke="var(--color-red-600)" strokeWidth={1.6} strokeLinejoin="round" />
    </At>
  ),
  winkel: (
    <At>
      <path d={shape(76, 19, 74, 58)} {...SHEET} />
      <Goal d={L} />
    </At>
  ),
  radius: (
    <g transform="translate(110 100)">
      <path
        d={pathOf(
          sheetOutline(
            [
              [-96, 0],
              [22, 0],
              [22, -92],
            ],
            S,
            44,
          ),
        )}
        {...SHEET}
      />
      <Goal
        d={pathOf(
          sheetOutline(
            [
              [-96, 0],
              [22, 0],
              [22, -92],
            ],
            S,
            14,
          ),
        )}
      />
    </g>
  ),
  abdruck: (
    <At>
      <path d={L} {...SHEET} />
      <path d="M-22 8l4 -5l4 5M-34 8l3 -4l3 4M-10 8l3 -4l3 4" fill="var(--surface)" {...EDGE} />
      <path d="M30 -30l-5 4l5 4M30 -43l-4 3l4 3" fill="var(--surface)" {...EDGE} />
    </At>
  ),
  laenge: (
    <At>
      <path d={shape(90, 14, 74, 72)} {...SHEET} />
      <Goal d={shape(90, 14, 74, 48)} />
    </At>
  ),
  // Blick von vorn auf den hochgebogenen Schenkel; unten die Biegekante
  wulst: (
    <g>
      <path d="M34 12H126V82C126 88 136 88 136 95C136 102 126 102 126 106H34C34 102 24 102 24 95C24 88 34 88 34 82Z" {...SHEET} />
      <path d="M34 82H126M34 106H126" stroke={K.line} strokeWidth={0.9} strokeDasharray="7 3 2 3" />
      <Goal d="M34 12H126V106H34Z" />
    </g>
  ),
  // Blick von oben auf den waagerechten Schenkel, links der hochgebogene
  loch: (
    <g>
      <rect x={18} y={16} width={124} height={88} {...SHEET} />
      <rect x={18} y={16} width={16} height={88} fill={K.box} {...EDGE} />
      <path d="M54 16V104" stroke={K.line} strokeWidth={0.9} strokeDasharray="7 3 2 3" />
      <ellipse cx={72} cy={60} rx={27} ry={15} fill="var(--surface)" {...EDGE} />
      <circle cx={79} cy={60} r={15.5} fill="none" stroke={K.c} strokeWidth={1.8} strokeDasharray="5 3" />
    </g>
  ),
}

export function BendFaultView({ id, label }: { id: BendFaultId; label: string }) {
  return (
    <svg viewBox="0 0 160 120" className="mx-auto block h-auto w-full max-w-56" role="img" aria-label={label} data-testid="bend-fault">
      {DRAW[id]}
    </svg>
  )
}
