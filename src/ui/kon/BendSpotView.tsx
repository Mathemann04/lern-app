import type { ReactNode } from 'react'
import type { BendSpotId, BendTile } from '../../engine/kon/bendSpots.ts'
import { sheetOutline } from '../../engine/kon/bendShape.ts'
import type { SpotSide } from '../../engine/kon/designSpots.ts'
import type { SpotTap } from '../guided/SpotTap.tsx'
import { EDGE, SHEET } from './bendStyle.ts'
import { SpotTile, SpotTiles } from './SpotTiles.tsx'
import { K, pathOf } from './shapes.tsx'

// Stellen an Biegeteilen (M15 Schritt 5), je eine ungünstige und eine günstige Ausführung; zu jeder Stelle in engine/kon/bendSpots.ts gehört ein
// Bild, das Bild wertet nicht. Zeichenfläche 120 × 96. Orange gestrichelt: Biegekante im flachen Blech.

type Line = readonly (readonly [number, number])[]
const Sheet = ({ points, s = 11, r = 9 }: { points: Line; s?: number; r?: number | readonly number[] }) => <path d={pathOf(sheetOutline(points, s, r))} {...SHEET} />
const Fold = ({ d }: { d: string }) => <path d={d} fill="none" stroke={K.b} strokeWidth={2.2} strokeDasharray="6 4" />
// Winkel im Schnitt mit einem Loch im waagerechten Schenkel ab x
const Bored = ({ x }: { x: number }) => (
  <>
    <Sheet
      points={[
        [18, 8],
        [18, 78],
        [x, 78],
      ]}
    />
    <rect x={x + 18} y={72.5} width={94 - x} height={11} {...SHEET} />
    <path d={`M${x + 9} 63V92`} stroke={K.line} strokeWidth={0.9} strokeDasharray="7 3 2 3" />
  </>
)
const Over = ({ x }: { x: number }) => (
  <path
    d={pathOf(
      sheetOutline(
        [
          [x + 22, 80],
          [x, 80],
          [x + 19, 13],
        ],
        11,
        7,
      ),
    )}
    fill="none"
    stroke={K.b}
    strokeWidth={1.8}
    strokeDasharray="5 3"
  />
)
const Walls = () => <path d="M4 6H20V92H4ZM100 6H116V92H100Z" fill={K.box} {...EDGE} />

const DRAWN: Readonly<Record<BendSpotId, Readonly<Record<SpotSide, ReactNode>>>> = {
  loch: { schlecht: <Bored x={33} />, gut: <Bored x={74} /> },
  schenkel: {
    schlecht: (
      <Sheet
        points={[
          [14, 78],
          [100, 78],
          [100, 57],
        ]}
        r={11}
      />
    ),
    gut: (
      <Sheet
        points={[
          [14, 78],
          [100, 78],
          [100, 12],
        ]}
        r={11}
      />
    ),
  },
  absatz: {
    schlecht: (
      <>
        <path d="M8 52H38V8H82V52H112V90H8Z" {...SHEET} />
        <Fold d="M30 52H90" />
      </>
    ),
    gut: (
      <>
        <path d="M8 52H38V8H82V52H112V90H8Z" {...SHEET} />
        <Fold d="M30 34H90" />
      </>
    ),
  },
  kontur: {
    schlecht: (
      <>
        <path d="M8 90H112L78 8H42Z" {...SHEET} />
        <Fold d="M14 52H106" />
      </>
    ),
    gut: (
      <>
        <path d="M8 90H112L95 66V38L78 8H42L25 38V66Z" {...SHEET} />
        <Fold d="M16 52H104" />
      </>
    ),
  },
  ecke: {
    schlecht: (
      <>
        <path d="M8 90V44H44V8H112V90Z" {...SHEET} />
        <Fold d="M44 44V92M44 44H114" />
      </>
    ),
    gut: (
      <>
        <path d="M8 90V44H33A11 11 0 1 0 44 33V8H112V90Z" {...SHEET} />
        <Fold d="M44 57V92M57 44H114" />
      </>
    ),
  },
  spitz: {
    schlecht: (
      <>
        <path d="M10 14L112 74H10Z" {...SHEET} />
        <path d="M10 74H112V88H10Z" fill={K.table} {...EDGE} />
      </>
    ),
    gut: (
      <>
        <path d="M10 14L112 46V74H10Z" {...SHEET} />
        <path d="M10 74H112V88H10Z" fill={K.table} {...EDGE} />
      </>
    ),
  },
  stufe: {
    schlecht: (
      <Sheet
        s={18}
        r={2}
        points={[
          [6, 53],
          [54, 53],
          [66, 47],
          [114, 47],
        ]}
      />
    ),
    gut: (
      <Sheet
        s={18}
        r={3}
        points={[
          [6, 70],
          [46, 70],
          [70, 28],
          [114, 28],
        ]}
      />
    ),
  },
  // Schenkel links im Werkzeug ein Stück weiter gebogen (orange); schlecht: Der Nachbar trägt einen Rand nach innen
  ueberbiegen: {
    schlecht: (
      <>
        <Sheet
          points={[
            [34, 12],
            [34, 80],
            [84, 80],
            [84, 12],
            [56, 12],
            [56, 34],
          ]}
          r={[7, 7, 3, 3]}
        />
        <Over x={34} />
      </>
    ),
    gut: (
      <>
        <Sheet
          points={[
            [24, 12],
            [24, 80],
            [98, 80],
            [98, 12],
          ]}
          r={7}
        />
        <Over x={24} />
      </>
    ),
  },
  biegungen: {
    schlecht: (
      <>
        <circle cx={60} cy={52} r={17} fill={K.table} {...EDGE} />
        <Sheet
          s={7}
          r={2}
          points={[
            [4, 84],
            [22, 84],
            [22, 58],
            [36, 58],
            [36, 26],
            [84, 26],
            [84, 58],
            [98, 58],
            [98, 84],
            [116, 84],
          ]}
        />
      </>
    ),
    gut: (
      <>
        <circle cx={60} cy={52} r={17} fill={K.table} {...EDGE} />
        <Sheet
          s={7}
          r={14}
          points={[
            [39, 88],
            [39, 31],
            [81, 31],
            [81, 88],
          ]}
        />
      </>
    ),
  },
  radius: {
    schlecht: (
      <Sheet
        s={9}
        r={[2, 11, 26]}
        points={[
          [14, 40],
          [14, 84],
          [62, 84],
          [62, 14],
          [114, 14],
        ]}
      />
    ),
    gut: (
      <Sheet
        s={9}
        r={9}
        points={[
          [14, 40],
          [14, 84],
          [62, 84],
          [62, 14],
          [114, 14],
        ]}
      />
    ),
  },
  wulst: {
    schlecht: (
      <>
        <Walls />
        <path d="M24 8H96V52C96 57 100 57 100 62C100 67 96 67 96 72V90H24V72C24 67 20 67 20 62C20 57 24 57 24 52Z" {...SHEET} />
        <Fold d="M22 62H98" />
      </>
    ),
    gut: (
      <>
        <Walls />
        <path d="M24 8H96V46H86V52C86 57 90 57 90 62C90 67 86 67 86 72V78H96V90H24V78H34V72C34 67 30 67 30 62C30 57 34 57 34 52V46H24Z" {...SHEET} />
        <Fold d="M32 62H88" />
      </>
    ),
  },
  scharf: {
    schlecht: <path d="M22 8H46V62H112V86H46A24 24 0 0 1 22 62Z" {...SHEET} />,
    gut: (
      <Sheet
        s={24}
        r={22}
        points={[
          [34, 8],
          [34, 74],
          [112, 74],
        ]}
      />
    ),
  },
}

export function BendSpotView({ tile, label }: { tile: BendTile; label: string }) {
  return (
    <SpotTile label={label} testId="bend-spot">
      {DRAWN[tile.spot.id][tile.side]}
    </SpotTile>
  )
}

export function BendSpotsView({ tiles, label, tap }: { tiles: readonly BendTile[]; label: string; tap?: SpotTap }) {
  return <SpotTiles tiles={tiles.map((t) => ({ id: `${t.spot.id}-${t.side}`, drawing: DRAWN[t.spot.id][t.side] }))} label={label} tap={tap} testId="bend-spots" />
}
