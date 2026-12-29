import type { ReactNode } from 'react'
import type { SpotSide } from '../../engine/kon/designSpots.ts'
import type { TurnSpotId, TurnTile } from '../../engine/kon/turnSpots.ts'
import type { SpotTap } from '../guided/SpotTap.tsx'
import { ThreadLines } from './ShaftView.tsx'
import { SpotTile, SpotTiles } from './SpotTiles.tsx'
import { K, useChips } from './shapes.tsx'

// Stellen an Dreh- und Schleifteilen (M15 Schritt 3b), je eine ungünstige und eine günstige Ausführung; zu jeder Stelle in
// engine/kon/turnSpots.ts gehört ein Bild, das Bild wertet nicht. Zeichenfläche 120 × 96, geschliffene Flächen orange.

const EDGE = { stroke: K.line, strokeWidth: 1.4, strokeLinejoin: 'round' as const }
const STEEL = { fill: K.metal, ...EDGE }
const Axis = () => <path d="M2 48H118" stroke={K.line} strokeWidth={0.9} strokeDasharray="9 3 2 3" />
// Abschnitte [x, Breite, Halbmesser] um die Mittellinie
const Bars = ({ parts }: { parts: readonly (readonly [x: number, w: number, r: number])[] }) => (
  <>
    {parts.map(([x, w, r]) => (
      <rect key={x} x={x} y={48 - r} width={w} height={2 * r} {...STEEL} />
    ))}
    <Axis />
  </>
)
const Ground = ({ x, w, r }: { x: number; w: number; r: number }) => <path d={`M${x} ${48 - r}h${w}M${x} ${48 + r}h${w}`} stroke={K.b} strokeWidth={3.8} strokeLinecap="round" />

// Teil im Drehfutter: Backen links, rim: Breite des gespannten Rands
const Chuck = ({ rim }: { rim: number }) => (
  <>
    <rect x={4} y={10} width={16} height={76} rx={2} fill={K.box} {...EDGE} />
    <path d={`M${22} 26H${22 + rim}V14H104V82H${22 + rim}V70H22Z`} {...STEEL} />
    <path d={`M20 12H${22 + rim}V26H20ZM20 84H${22 + rim}V70H20Z`} fill={K.box} {...EDGE} />
    <Axis />
  </>
)

// Welle mit großem Bund: ganz aus dickem Rundstahl oder mit Ring auf dünner Welle
function Collar({ whole }: { whole: boolean }) {
  const chips = useChips()
  return (
    <>
      {whole && chips.defs}
      <rect x={6} y={whole ? 10 : 36} width={108} height={whole ? 76 : 24} fill={whole ? chips.fill : 'none'} stroke={K.line} strokeWidth={1.2} strokeDasharray="5 3" />
      <rect x={6} y={38} width={108} height={20} {...STEEL} />
      {whole ? <rect x={36} y={10} width={18} height={76} {...STEEL} /> : [10, 55].map((y) => <rect key={y} x={36} y={y} width={18} height={31} fill={K.model} {...EDGE} />)}
      <Axis />
    </>
  )
}

const DRAWN: Readonly<Record<TurnSpotId, Readonly<Record<SpotSide, ReactNode>>>> = {
  gefaelle: {
    schlecht: <Bars parts={[[10, 32, 34], [42, 36, 13], [78, 32, 24]]} />,
    gut: <Bars parts={[[10, 32, 34], [42, 34, 24], [76, 34, 13]]} />,
  },
  spannen: { schlecht: <Chuck rim={8} />, gut: <Chuck rim={30} /> },
  absatz: { schlecht: <Collar whole />, gut: <Collar whole={false} /> },
  fase: {
    schlecht: (
      <>
        <path d="M4 14H78A26 26 0 0 1 104 40V56A26 26 0 0 1 78 82H4Z" {...STEEL} />
        <Axis />
      </>
    ),
    gut: (
      <>
        <path d="M4 14H84L104 34V62L84 82H4Z" {...STEEL} />
        <path d="M84 14V82" stroke={K.line} strokeWidth={1.1} />
        <Axis />
      </>
    ),
  },
  innenradius: {
    schlecht: <path d="M6 58H66V8H114V92H6Z" {...STEEL} />,
    gut: <path d="M6 58H52A14 14 0 0 0 66 44V8H114V92H6Z" {...STEEL} />,
  },
  konus: {
    schlecht: (
      <>
        <path d="M8 34L76 20V6H108V90H76V76L8 62Z" {...STEEL} />
        <path d="M76 20V76" stroke={K.line} strokeWidth={1.1} />
        <Axis />
      </>
    ),
    gut: (
      <>
        <path d="M8 36L62 22V32H78V6H108V90H78V64H62V74L8 60Z" {...STEEL} />
        <path d="M62 32V64M78 32V64" stroke={K.line} strokeWidth={1.1} />
        <Axis />
      </>
    ),
  },
  gewindeende: {
    schlecht: (
      <>
        <path d="M8 26H76V6H108V90H76V70H8Z" {...STEEL} />
        <g transform="translate(0 48)">
          <ThreadLines x={8} w={68} r={22} />
        </g>
        <path d="M76 26V70" stroke={K.line} strokeWidth={1.4} />
        <Axis />
      </>
    ),
    gut: (
      <>
        <path d="M8 26H60V33H76V6H108V90H76V63H60V70H8Z" {...STEEL} />
        <g transform="translate(0 48)">
          <ThreadLines x={8} w={52} r={22} />
        </g>
        <path d="M60 33V63M76 33V63" stroke={K.line} strokeWidth={1.2} />
        <Axis />
      </>
    ),
  },
  gleich: {
    schlecht: (
      <>
        <path d="M6 22H24V33H30V22H50V33H70V22H88V33H100V22H114V74H100V63H88V74H70V63H50V74H30V63H24V74H6Z" {...STEEL} />
        <Axis />
      </>
    ),
    gut: (
      <>
        <path d="M6 22H24V33H36V22H54V33H66V22H84V33H96V22H114V74H96V63H84V74H66V63H54V74H36V63H24V74H6Z" {...STEEL} />
        <Axis />
      </>
    ),
  },
  vorstehen: {
    schlecht: (
      <>
        <Bars parts={[[6, 108, 24]]} />
        <Ground x={42} w={36} r={24} />
      </>
    ),
    gut: (
      <>
        <Bars parts={[[6, 34, 24], [40, 40, 31], [80, 34, 24]]} />
        <Ground x={42} w={36} r={31} />
      </>
    ),
  },
  zugang: {
    schlecht: (
      <>
        <Bars parts={[[8, 28, 42], [36, 30, 20], [66, 28, 42], [94, 20, 14]]} />
        <Ground x={39} w={24} r={20} />
      </>
    ),
    gut: (
      <>
        <Bars parts={[[8, 28, 42], [36, 52, 20], [88, 26, 14]]} />
        <Ground x={39} w={46} r={20} />
      </>
    ),
  },
  freistich: {
    schlecht: (
      <>
        <path d="M6 56H74V8H114V92H6Z" {...STEEL} />
        <path d="M8 56H71M74 53V10" stroke={K.b} strokeWidth={3.8} strokeLinecap="round" />
      </>
    ),
    gut: (
      <>
        <path d="M6 56H52L62 61H72A8 8 0 0 0 79 53L74 34V8H114V92H6Z" {...STEEL} />
        <path d="M8 56H50M74 32V10" stroke={K.b} strokeWidth={3.8} strokeLinecap="round" />
      </>
    ),
  },
}

export const TurnSpotView = ({ tile, label }: { tile: TurnTile; label: string }) => (
  <SpotTile label={label} testId="kon-turnspot">
    {DRAWN[tile.spot.id][tile.side]}
  </SpotTile>
)
export const TurnSpotsView = ({ tiles, label, tap }: { tiles: readonly TurnTile[]; label: string; tap?: SpotTap }) => (
  <SpotTiles tiles={tiles.map((t) => ({ id: t.spot.id, drawing: DRAWN[t.spot.id][t.side] }))} label={label} tap={tap} testId="kon-turnspots" />
)
