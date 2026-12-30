import type { ReactNode } from 'react'
import { sheetOutline } from '../../engine/kon/bendShape.ts'
import type { SpotSide } from '../../engine/kon/designSpots.ts'
import type { WeldSpotId, WeldTile } from '../../engine/kon/weldSpots.ts'
import type { SpotTap } from '../guided/SpotTap.tsx'
import { PART, SHEET, WELD } from './bendStyle.ts'
import { K, pathOf } from './shapes.tsx'
import { SpotTile, SpotTiles } from './SpotTiles.tsx'
import { Bead, Fillet } from './weldParts.tsx'

// Stellen am Schweißteil (M15 Schritt 6), je eine ungünstige und eine günstige Ausführung; zu jeder Stelle in engine/kon/weldSpots.ts gehört
// ein Bild, das Bild wertet nicht. Zeichenfläche 120 × 96. Braun: Schweißnaht; orange gestrichelt: Fläche, die gefräst wird, oder Rohteil.

const Mill = ({ d }: { d: string }) => <path d={d} fill="none" stroke={K.b} strokeWidth={2.2} strokeDasharray="6 4" />

const Corner = () => (
  <>
    <rect x={8} y={6} width={10} height={82} {...PART} />
    <rect x={18} y={78} width={94} height={10} {...PART} />
  </>
)
const Rib = ({ cut }: { cut: boolean }) => (
  <>
    <Corner />
    <path d={cut ? 'M18 20V56L40 78H92Z' : 'M18 20V78H92Z'} {...PART} />
    <Bead x={20} y={22} length={cut ? 33 : 54} w={5} upright />
    <Bead x={cut ? 42 : 20} y={76} length={cut ? 47 : 69} w={5} />
    <Fillet x={18} y={78} dx={1} dy={-1} z={11} />
  </>
)
const Wall = ({ below }: { below: number }) => (
  <>
    <rect x={8} y={8} width={104} height={80} {...PART} />
    <Bead x={8} y={48} length={104} />
    <Bead x={44} y={8} length={37} upright />
    <Bead x={below} y={51} length={37} upright />
  </>
)
const Ribs = ({ low }: { low: number }) => (
  <>
    <rect x={38} y={6} width={11} height={39} {...PART} />
    <rect x={low} y={50} width={11} height={40} {...PART} />
    <rect x={6} y={45} width={108} height={5} {...PART} />
    <Fillet x={38} y={45} dx={-1} dy={-1} z={8} />
    <Fillet x={49} y={45} dx={1} dy={-1} z={8} />
    <Fillet x={low} y={50} dx={-1} dy={1} z={8} />
    <Fillet x={low + 11} y={50} dx={1} dy={1} z={8} />
  </>
)
const Pair = () => (
  <>
    <rect x={6} y={78} width={108} height={12} {...PART} />
    <rect x={44} y={6} width={10} height={72} {...PART} />
    <rect x={66} y={6} width={10} height={72} {...PART} />
  </>
)
const Box = ({ open = false }: { open?: boolean }) => <path d={open ? 'M12 14H108V44H100V22H20V76H100V54H108V84H12Z' : 'M12 14H108V84H12ZM20 22V76H100V22Z'} fillRule="evenodd" {...PART} />
// Kanten, die man hinter dem Schnitt sieht
const Behind = ({ d }: { d: string }) => <path d={d} stroke={K.line} strokeWidth={1.2} fill="none" />
const Tubes = () => (
  <>
    <Behind d="M47 8H73M47 84H73" />
    <rect x={38} y={8} width={9} height={56} {...PART} />
    <rect x={73} y={8} width={9} height={56} {...PART} />
  </>
)
const Stud = ({ stepped }: { stepped: boolean }) => (
  <>
    <rect x={8} y={62} width={104} height={20} {...PART} />
    <path d={stepped ? 'M44 6H76V62H68V82H52V62H44Z' : 'M44 6H76V62H44Z'} {...PART} />
    <Fillet x={44} y={62} dx={-1} dy={-1} />
    <Fillet x={76} y={62} dx={1} dy={-1} />
  </>
)
const Strap = ({ children }: { children: ReactNode }) => (
  <>
    <rect x={6} y={8} width={70} height={80} {...PART} />
    <rect x={26} y={34} width={88} height={28} {...PART} />
    {children}
  </>
)
const Upright = ({ children }: { children: ReactNode }) => (
  <>
    <rect x={8} y={76} width={104} height={13} {...PART} />
    <rect x={53} y={6} width={14} height={70} {...PART} />
    {children}
  </>
)

const DRAWN: Readonly<Record<WeldSpotId, Readonly<Record<SpotSide, ReactNode>>>> = {
  rippe: { schlecht: <Rib cut={false} />, gut: <Rib cut /> },
  kreuzung: { schlecht: <Wall below={44} />, gut: <Wall below={80} /> },
  gegenueber: { schlecht: <Ribs low={38} />, gut: <Ribs low={74} /> },
  kante: {
    schlecht: (
      <>
        <rect x={12} y={6} width={11} height={71} {...PART} />
        <rect x={12} y={77} width={98} height={11} {...PART} />
        <Fillet x={23} y={77} dx={1} dy={-1} z={12} />
      </>
    ),
    gut: (
      <path
        d={pathOf(
          sheetOutline(
            [
              [17.5, 6],
              [17.5, 82.5],
              [110, 82.5],
            ],
            11,
            12,
          ),
        )}
        {...SHEET}
      />
    ),
  },
  zugang: {
    schlecht: (
      <>
        <Pair />
        <Fillet x={54} y={78} dx={1} dy={-1} z={6} />
        <Fillet x={66} y={78} dx={-1} dy={-1} z={6} />
      </>
    ),
    gut: (
      <>
        <Pair />
        <Fillet x={44} y={78} dx={-1} dy={-1} z={10} />
        <Fillet x={76} y={78} dx={1} dy={-1} z={10} />
      </>
    ),
  },
  flaeche: {
    schlecht: (
      <>
        <path d="M8 40H52L60 70V72H8Z" {...PART} />
        <path d="M112 40H68L60 70V72H112Z" {...PART} />
        <path d="M51 40H69L60 72Z" {...WELD} />
        <path d="M50 40Q60 33 70 40Z" {...WELD} />
        <Mill d="M4 45H116" />
      </>
    ),
    gut: (
      <>
        <path d="M8 52H24L31 72H8Z" {...PART} />
        <path d="M112 24H58V52H40L33 72H112Z" {...PART} />
        <path d="M23 52H41L32 72Z" {...WELD} />
        <path d="M22 52Q32 46 42 52Z" {...WELD} />
        <Mill d="M54 29H116" />
      </>
    ),
  },
  dicke: {
    schlecht: (
      <>
        <rect x={6} y={18} width={52} height={60} {...PART} />
        <rect x={62} y={42} width={52} height={12} {...PART} />
        <path d="M58 36L67 42V54L58 60Z" {...WELD} />
      </>
    ),
    gut: (
      <>
        <path d="M6 18H22L56 42V54L22 78H6Z" {...PART} />
        <rect x={62} y={42} width={52} height={12} {...PART} />
        <path d="M54 41Q59 37 64 41V55Q59 59 54 55Z" {...WELD} />
      </>
    ),
  },
  hohlraum: {
    schlecht: (
      <>
        <Box />
        <BoxWelds />
      </>
    ),
    gut: (
      <>
        <Box open />
        <BoxWelds />
      </>
    ),
  },
  absatz: {
    schlecht: <Stud stepped />,
    gut: (
      <>
        <Stud stepped={false} />
        <path d="M6 20H44V34H18V52H6ZM114 20H76V34H102V52H114Z" fill={K.model} stroke={K.line} strokeWidth={1.4} strokeLinejoin="round" />
      </>
    ),
  },
  halbzeug: {
    schlecht: (
      <>
        <Behind d="M47 8H73M47 84H73" />
        <path d="M38 8H47V84H14V64H38ZM82 8H73V84H106V64H82Z" {...PART} />
        <Mill d="M11 5H109V87H11Z" />
      </>
    ),
    gut: (
      <>
        <Tubes />
        <rect x={14} y={64} width={33} height={20} {...PART} />
        <rect x={73} y={64} width={33} height={20} {...PART} />
        <Fillet x={38} y={64} dx={-1} dy={-1} />
        <Fillet x={82} y={64} dx={1} dy={-1} />
      </>
    ),
  },
  naht: {
    schlecht: (
      <Strap>
        <Bead x={43} y={28.5} length={18} w={12} />
        <Bead x={43} y={67.5} length={18} w={12} />
      </Strap>
    ),
    gut: (
      <Strap>
        <Bead x={26} y={32} length={50} w={4.4} />
        <Bead x={26} y={64} length={50} w={4.4} />
      </Strap>
    ),
  },
  symmetrie: {
    schlecht: (
      <Upright>
        <Fillet x={53} y={76} dx={-1} dy={-1} z={24} />
      </Upright>
    ),
    gut: (
      <Upright>
        <Fillet x={53} y={76} dx={-1} dy={-1} z={12} />
        <Fillet x={67} y={76} dx={1} dy={-1} z={12} />
      </Upright>
    ),
  },
}
function BoxWelds() {
  return (
    <>
      {[
        [12, 14],
        [108, 14],
        [12, 84],
        [108, 84],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={5} {...WELD} />
      ))}
    </>
  )
}

export const WeldSpotView = ({ tile, label }: { tile: WeldTile; label: string }) => (
  <SpotTile label={label} testId="kon-weld-spot">
    {DRAWN[tile.spot.id][tile.side]}
  </SpotTile>
)
export const WeldSpotsView = ({ tiles, label, tap }: { tiles: readonly WeldTile[]; label: string; tap?: SpotTap }) => (
  <SpotTiles tiles={tiles.map((t) => ({ id: t.spot.id, drawing: DRAWN[t.spot.id][t.side] }))} label={label} tap={tap} testId="kon-weld-spots" />
)
