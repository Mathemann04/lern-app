import type { ReactNode } from 'react'
import type { SpotSide } from '../../engine/kon/designSpots.ts'
import type { PrintSpotId, PrintTile } from '../../engine/kon/printSpots.ts'
import type { SpotTap } from '../guided/SpotTap.tsx'
import { EDGE } from './bendStyle.ts'
import { SpotTile, SpotTiles } from './SpotTiles.tsx'
import { K } from './shapes.tsx'

// Stellen an 3D-Druck-Teilen (M15 Schritt 9), je eine ungünstige und eine günstige Ausführung; zu jeder Stelle in engine/kon/printSpots.ts gehört ein
// Bild, das Bild wertet nicht. Zeichenfläche 120 × 96, grauer Balken unten = Druckbett.

const PART = { fill: K.model, ...EDGE }
const METAL = { fill: K.metal, ...EDGE }
const Bed = () => <rect x={2} y={86} width={116} height={7} rx={1.5} fill={K.box} />
const Sag = ({ d }: { d: string }) => <path d={d} fill="none" stroke={K.model} strokeWidth={4} strokeLinecap="round" />
const SagEdge = ({ d }: { d: string }) => <path d={d} fill="none" stroke={K.line} strokeWidth={6} strokeLinecap="round" />
const Sagging = ({ d }: { d: string }) => (
  <>
    <SagEdge d={d} />
    <Sag d={d} />
  </>
)
const Tracks = ({ xs, w }: { xs: readonly number[]; w: number }) => (
  <>
    {xs.map((x) => (
      <rect key={x} x={x} y={10} width={w} height={76} rx={5} {...PART} strokeWidth={1.1} />
    ))}
  </>
)
const Screw = () => (
  <>
    <path d="M42 6H78V18H66V76H54V18H42Z" {...METAL} />
    <path d="M54 26l12 4M54 34l12 4M54 42l12 4M54 50l12 4M54 58l12 4M54 66l12 4" stroke={K.line} strokeWidth={1} />
  </>
)

const DRAWN: Readonly<Record<PrintSpotId, Readonly<Record<SpotSide, ReactNode>>>> = {
  tropfen: {
    schlecht: (
      <>
        <path d="M20 86V14H100V86ZM36 52a24 24 0 1 0 48 0a24 24 0 1 0 -48 0Z" fillRule="evenodd" {...PART} />
        <Sagging d="M47 34Q60 43 73 34" />
        <Sagging d="M51 30Q60 36 69 30" />
        <Bed />
      </>
    ),
    gut: (
      <>
        <path d="M20 86V8H100V86ZM43 35a24 24 0 1 0 34 0L60 18Z" fillRule="evenodd" {...PART} />
        <Bed />
      </>
    ),
  },
  fase: {
    schlecht: (
      <>
        <path d="M14 22H106V66Q106 86 86 86H34Q14 86 14 66Z" {...PART} />
        <Bed />
      </>
    ),
    gut: (
      <>
        <path d="M14 22H106V68L88 86H32L14 68Z" {...PART} />
        <Bed />
      </>
    ),
  },
  mutter: {
    schlecht: (
      <>
        <path d="M12 20H108V90H12Z" {...PART} />
        <path d="M52 20H68V26l-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3V80H52V74l3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3Z" fill={K.air} stroke={K.line} strokeWidth={0.9} />
        <Screw />
      </>
    ),
    gut: (
      <>
        <path d="M12 20H108V90H12Z" {...PART} />
        <path d="M50 20H70V80H50Z" fill={K.air} stroke={K.line} strokeWidth={0.9} />
        <path d="M38 52H82V70H38Z" {...METAL} />
        <Screw />
      </>
    ),
  },
  spalt: {
    schlecht: (
      <>
        <rect x={12} y={6} width={96} height={84} rx={6} {...METAL} />
        <circle cx={60} cy={48} r={27} {...PART} />
      </>
    ),
    gut: (
      <>
        <rect x={12} y={6} width={96} height={84} rx={6} {...METAL} />
        <circle cx={60} cy={48} r={32} fill={K.air} {...EDGE} />
        <circle cx={60} cy={48} r={24} {...PART} />
      </>
    ),
  },
  wand: {
    schlecht: <Tracks xs={[15, 33, 69, 87]} w={18} />,
    gut: <Tracks xs={[15, 33, 51, 69, 87]} w={18} />,
  },
  bruecke: {
    schlecht: (
      <>
        <path d="M10 86V16H110V86H96V44H24V86Z" {...PART} />
        <Sagging d="M26 47Q60 63 94 47" />
        <Sagging d="M30 43Q60 53 90 43" />
        <Bed />
      </>
    ),
    gut: (
      <>
        <path d="M10 86V10H110V86H96V60L60 24L24 60V86Z" {...PART} />
        <Bed />
      </>
    ),
  },
  rand: {
    schlecht: (
      <>
        <path d="M38 86V34H10V18H110V34H82V86Z" {...PART} />
        <Sagging d="M36 38Q22 40 12 48" />
        <Sagging d="M84 38Q98 40 108 48" />
        <Bed />
      </>
    ),
    gut: (
      <>
        <path d="M38 86V56L10 28V18H110V28L82 56V86Z" {...PART} />
        <Bed />
      </>
    ),
  },
  innen: {
    schlecht: <path d="M14 8H34V68H106V88H14Z" {...PART} />,
    gut: <path d="M14 8H34V46Q34 68 56 68H106V88H14Z" {...PART} />,
  },
  hohl: {
    schlecht: (
      <>
        <path d="M12 8H108V88H12ZM26 22V74H94V22Z" fillRule="evenodd" {...PART} />
        <path d="M26 22H94V74H26Z" fill={K.grain} fillOpacity={0.55} />
        {Array.from({ length: 28 }, (_, i) => (
          <circle key={i} cx={31 + (i % 7) * 9 + (Math.floor(i / 7) % 2) * 4} cy={30 + Math.floor(i / 7) * 12} r={2.6} fill={K.sand} stroke={K.line} strokeWidth={0.6} />
        ))}
      </>
    ),
    gut: (
      <>
        <path d="M12 8H48V22H26V74H48V88H12Z" {...PART} />
        <path d="M72 8H108V88H72V74H94V22H72Z" {...PART} />
      </>
    ),
  },
  schrift: {
    schlecht: (
      <>
        <rect x={6} y={8} width={108} height={64} rx={6} {...PART} />
        <path d="M24 60L38 20L52 60M29 46H47M72 20V60M72 20H88Q97 30 88 39H72M88 39Q100 50 88 60H72" fill="none" stroke={K.line} strokeWidth={1.4} strokeDasharray="8 3" />
        <rect x={52} y={80} width={9} height={11} fill={K.line} />
      </>
    ),
    gut: (
      <>
        <rect x={6} y={8} width={108} height={64} rx={6} {...PART} />
        <path d="M24 60L38 20L52 60M29 46H47M72 20V60M72 20H88Q97 30 88 39H72M88 39Q100 50 88 60H72" fill="none" stroke={K.line} strokeWidth={9} strokeLinejoin="round" />
        <rect x={52} y={80} width={9} height={11} fill={K.line} />
      </>
    ),
  },
  auflage: {
    schlecht: (
      <>
        <g transform="rotate(-5 66 86)">
          <rect x={54} y={8} width={12} height={78} {...PART} />
          <path d="M54 20h12M54 32h12M54 44h12M54 56h12M54 68h12" stroke={K.line} strokeWidth={0.7} />
        </g>
        <Bed />
      </>
    ),
    gut: (
      <>
        <rect x={16} y={72} width={88} height={14} {...PART} />
        <path d="M16 77h88M16 82h88" stroke={K.line} strokeWidth={0.7} />
        <Bed />
      </>
    ),
  },
}

export function PrintSpotView({ tile, label }: { tile: PrintTile; label: string }) {
  return (
    <SpotTile label={label} testId="print-spot">
      {DRAWN[tile.spot.id][tile.side]}
    </SpotTile>
  )
}
export function PrintSpotsView({ tiles, label, tap }: { tiles: readonly PrintTile[]; label: string; tap?: SpotTap }) {
  return <SpotTiles tiles={tiles.map((t) => ({ id: t.spot.id, drawing: DRAWN[t.spot.id][t.side] }))} label={label} tap={tap} testId="print-spots" />
}
