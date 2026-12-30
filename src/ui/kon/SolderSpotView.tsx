import type { ReactNode } from 'react'
import { sheetOutline } from '../../engine/kon/bendShape.ts'
import type { SpotSide } from '../../engine/kon/designSpots.ts'
import type { SolderSpotId, SolderTile } from '../../engine/kon/solderSpots.ts'
import type { SpotTap } from '../guided/SpotTap.tsx'
import { PART, SHEET, SOLDER } from './bendStyle.ts'
import { K, pathOf } from './shapes.tsx'
import { SpotTile, SpotTiles } from './SpotTiles.tsx'

// Lötstellen (M15 Schritt 6), je eine ungünstige und eine günstige Ausführung; zu jeder Stelle in engine/kon/solderSpots.ts gehört ein Bild,
// das Bild wertet nicht. Zeichenfläche 120 × 96, Spalte stark vergrößert. Gelb: Lot.

const Axis = ({ y = 48 }: { y?: number }) => <path d={`M3 ${y}H117`} stroke={K.line} strokeWidth={0.9} strokeDasharray="9 3 2 3" />
// ein Block mit Bohrung und einem Bolzen darin; half: halbe Weite der Bohrung
const Pin = ({ half }: { half: number }) => (
  <>
    <path d={`M8 36H${60 - half}V90H8ZM112 36H${60 + half}V90H112Z`} {...PART} />
    <rect x={47} y={6} width={26} height={76} fill={K.table} stroke={K.line} strokeWidth={1.4} />
  </>
)
const Blind = ({ vent }: { vent: boolean }) => (
  <>
    <path d={vent ? 'M8 34H43V74H57V92H8ZM112 34H77V74H63V92H112Z' : 'M8 34H43V74H77V34H112V92H8Z'} {...PART} />
    <rect x={46} y={6} width={28} height={60} fill={K.table} stroke={K.line} strokeWidth={1.4} />
  </>
)
const Sleeve = ({ groove }: { groove: boolean }) => (
  <>
    <rect x={4} y={37} width={112} height={22} fill={K.table} stroke={K.line} strokeWidth={1.4} />
    <path d={groove ? 'M22 14H98V34H72V23H48V34H22Z' : 'M22 14H98V34H22Z'} {...PART} />
    <path d={groove ? 'M22 82H98V62H72V73H48V62H22Z' : 'M22 82H98V62H22Z'} {...PART} />
    <Axis />
  </>
)
const Lap = ({ from, to }: { from: number; to: number }) => (
  <>
    <rect x={from} y={46} width={to - from} height={4} {...SOLDER} />
    <rect x={6} y={34} width={to - 6} height={12} {...PART} />
    <rect x={from} y={50} width={114 - from} height={12} {...PART} />
  </>
)
const Arrows = () => (
  <g stroke={K.b} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M56 11H34M40 5L34 11L40 17" />
    <path d="M70 11H92M86 5L92 11L86 17" />
  </g>
)

const DRAWN: Readonly<Record<SolderSpotId, Readonly<Record<SpotSide, ReactNode>>>> = {
  stoss: {
    schlecht: (
      <>
        <rect x={58} y={42} width={4} height={12} {...SOLDER} />
        <rect x={6} y={42} width={52} height={12} {...PART} />
        <rect x={62} y={42} width={52} height={12} {...PART} />
      </>
    ),
    gut: <Lap from={42} to={78} />,
  },
  rohr: {
    schlecht: (
      <>
        {[22, 66].map((y) => (
          <g key={y}>
            <rect x={58} y={y} width={4} height={8} {...SOLDER} />
            <rect x={6} y={y} width={52} height={8} {...PART} />
            <rect x={62} y={y} width={52} height={8} {...PART} />
          </g>
        ))}
        <Axis />
      </>
    ),
    gut: (
      <>
        <rect x={58} y={26.5} width={34} height={4} {...SOLDER} />
        <rect x={58} y={65.5} width={34} height={4} {...SOLDER} />
        <path d="M6 30H40L52 18.5H92V26.5H56L44 38H6ZM6 66H40L52 77.5H92V69.5H56L44 58H6Z" {...PART} />
        <path d="M58 30.5H114V38.5H58ZM58 57.5H114V65.5H58Z" {...PART} />
        <Axis />
      </>
    ),
  },
  boden: {
    schlecht: (
      <>
        <rect x={28} y={66} width={4} height={8} {...SOLDER} />
        <rect x={88} y={66} width={4} height={8} {...SOLDER} />
        <path d="M20 6H28V90H20ZM92 6H100V90H92Z" {...PART} />
        <rect x={32} y={66} width={56} height={8} {...PART} />
      </>
    ),
    gut: (
      <>
        <rect x={28} y={40} width={4} height={26} {...SOLDER} />
        <rect x={88} y={40} width={4} height={26} {...SOLDER} />
        <path d="M20 6H28V90H20ZM92 6H100V90H92Z" {...PART} />
        <path
          d={pathOf(
            sheetOutline(
              [
                [36, 40],
                [36, 74],
                [84, 74],
                [84, 40],
              ],
              8,
              5,
            ),
          )}
          {...SHEET}
        />
      </>
    ),
  },
  weit: { schlecht: <Pin half={26} />, gut: <Pin half={16} /> },
  schief: {
    schlecht: (
      <>
        <path d="M6 58L84 30V41L6 69Z" {...PART} />
        <rect x={42} y={60} width={72} height={11} {...PART} />
      </>
    ),
    gut: (
      <>
        <rect x={6} y={42} width={78} height={11} {...PART} />
        <rect x={42} y={57} width={72} height={11} {...PART} />
      </>
    ),
  },
  luft: { schlecht: <Blind vent={false} />, gut: <Blind vent /> },
  nut: { schlecht: <Sleeve groove />, gut: <Sleeve groove={false} /> },
  lage: {
    schlecht: (
      <>
        <rect x={4} y={41} width={112} height={18} fill={K.table} stroke={K.line} strokeWidth={1.4} />
        <rect x={40} y={24} width={46} height={14} {...PART} />
        <rect x={40} y={62} width={46} height={14} {...PART} />
        <Axis y={50} />
        <Arrows />
      </>
    ),
    gut: (
      <>
        <path d="M4 28H40V41H116V59H40V72H4Z" fill={K.table} stroke={K.line} strokeWidth={1.4} />
        <rect x={40} y={24} width={46} height={14} {...PART} />
        <rect x={40} y={62} width={46} height={14} {...PART} />
        <Axis y={50} />
      </>
    ),
  },
  lang: { schlecht: <Lap from={18} to={102} />, gut: <Lap from={48} to={72} /> },
}

export const SolderSpotView = ({ tile, label }: { tile: SolderTile; label: string }) => (
  <SpotTile label={label} testId="kon-solder-spot">
    {DRAWN[tile.spot.id][tile.side]}
  </SpotTile>
)
export const SolderSpotsView = ({ tiles, label, tap }: { tiles: readonly SolderTile[]; label: string; tap?: SpotTap }) => (
  <SpotTiles tiles={tiles.map((t) => ({ id: t.spot.id, drawing: DRAWN[t.spot.id][t.side] }))} label={label} tap={tap} testId="kon-solder-spots" />
)
