import type { ReactNode } from 'react'
import type { SpotSide } from '../../engine/kon/designSpots.ts'
import type { PrincipleSpotId, PrincipleTile } from '../../engine/kon/principleSpots.ts'
import type { SpotTap } from '../guided/SpotTap.tsx'
import { EDGE, PART, SOLDER } from './bendStyle.ts'
import { K } from './shapes.tsx'
import { SpotTile, SpotTiles } from './SpotTiles.tsx'

// Stellen zu den Grundsätzen (M15 Schritt 7), je eine ungünstige und eine günstige Ausführung; zu jeder Stelle in engine/kon/principleSpots.ts
// gehört ein Bild, das Bild wertet nicht. Zeichenfläche 120 × 96. Blaue Linie: bearbeitete Fläche, gelb: Klebstoff.

const WORKED = { stroke: K.a, strokeWidth: 3.6, strokeLinecap: 'butt' as const, fill: 'none' }
const HOLE = { fill: K.air, stroke: K.line, strokeWidth: 1.4 }
const DASH = { fill: 'none', stroke: K.line, strokeWidth: 1.1, strokeDasharray: '4 3' }
const Note = ({ x, y, children }: { x: number; y: number; children: ReactNode }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={9.5} className="fill-zinc-700">
    {children}
  </text>
)

const Plate = ({ slot }: { slot: boolean }) => (
  <>
    <rect x={8} y={26} width={104} height={44} rx={5} {...PART} />
    <circle cx={34} cy={48} r={8} {...HOLE} />
    {slot ? <rect x={72} y={40} width={30} height={16} rx={8} {...HOLE} /> : <circle cx={87} cy={48} r={8} {...HOLE} />}
    <path d="M34 32V64M22 48H46M87 32V64M66 48H108" stroke={K.line} strokeWidth={0.7} strokeDasharray="5 2 1 2" />
  </>
)
const Shaft = ({ all }: { all: boolean }) => (
  <>
    <rect x={6} y={38} width={108} height={20} {...PART} />
    {[16, 84].map((x) => (
      <g key={x}>
        <rect x={x} y={18} width={20} height={20} fill={K.table} {...EDGE} />
        <circle cx={x + 10} cy={28} r={5.5} fill={K.air} {...EDGE} />
        <rect x={x} y={58} width={20} height={20} fill={K.table} {...EDGE} />
        <circle cx={x + 10} cy={68} r={5.5} fill={K.air} {...EDGE} />
      </g>
    ))}
    <path d={all ? 'M6 38H114M6 58H114' : 'M16 38H36M16 58H36M84 38H104M84 58H104'} {...WORKED} />
    <Note x={60} y={92}>
      blau: geschliffen
    </Note>
  </>
)
const SCREWS = [
  [27, 28],
  [93, 28],
  [27, 68],
  [93, 68],
] as const
const Lid = ({ sizes }: { sizes: readonly number[] }) => (
  <>
    <rect x={8} y={10} width={104} height={76} rx={8} {...PART} />
    <rect x={44} y={34} width={32} height={28} rx={3} fill={K.table} {...EDGE} />
    {SCREWS.map(([x, y], i) => (
      <g key={i}>
        <circle cx={x} cy={y} r={sizes[i]} {...HOLE} />
        <path d={`M${x - sizes[i] * 0.6} ${y}H${x + sizes[i] * 0.6}M${x} ${y - sizes[i] * 0.6}V${y + sizes[i] * 0.6}`} stroke={K.line} strokeWidth={1.5} />
      </g>
    ))}
  </>
)
const Device = ({ glued }: { glued: boolean }) => (
  <>
    <path d="M10 30H26V74H94V30H110V88H10Z" {...PART} />
    <rect x={34} y={44} width={52} height={26} rx={3} fill={K.model} {...EDGE} />
    <rect x={86} y={52} width={4} height={10} fill={K.line} />
    <Note x={60} y={61}>
      Akku
    </Note>
    {glued ? (
      <>
        <rect x={10} y={22} width={16} height={8} {...SOLDER} />
        <rect x={94} y={22} width={16} height={8} {...SOLDER} />
        <rect x={10} y={10} width={100} height={12} {...PART} />
        <Note x={60} y={36}>
          gelb: Kleber
        </Note>
      </>
    ) : (
      <>
        <rect x={10} y={18} width={100} height={12} {...PART} />
        {[18, 102].map((x) => (
          <path key={x} d={`M${x - 6} 11H${x + 6}V18H${x + 2.5}V46H${x - 2.5}V18H${x - 6}Z`} fill={K.air} {...EDGE} />
        ))}
      </>
    )}
  </>
)
const Cap = ({ same }: { same: boolean }) => (
  <>
    <path d="M12 82V36Q12 12 36 12H84Q108 12 108 36V82H92V40Q92 28 80 28H40Q28 28 28 40V82Z" fill={K.model} {...EDGE} />
    <path d="M28 82V40Q28 28 40 28H80Q92 28 92 40V82H78V48Q78 42 72 42H48Q42 42 42 48V82Z" fill={same ? K.model : K.core} {...EDGE} />
    <Note x={60} y={23}>
      PP
    </Note>
    <Note x={60} y={39}>
      {same ? 'PP' : 'PC'}
    </Note>
  </>
)
const Bearing = ({ bush }: { bush: boolean }) => (
  <>
    <path d="M22 8H98V88H22Z" {...PART} />
    <rect x={22} y={bush ? 27 : 33} width={76} height={bush ? 42 : 30} fill={bush ? K.core : K.air} {...EDGE} />
    <rect x={4} y={34} width={112} height={28} fill={K.table} {...EDGE} />
    <path d="M2 48H118" stroke={K.line} strokeWidth={0.8} strokeDasharray="9 3 2 3" />
  </>
)
const CHIPS = [
  [84, 76],
  [95, 84],
  [103, 74],
  [90, 90],
  [108, 88],
] as const
const Bracket = ({ block }: { block: boolean }) => (
  <>
    {block ? (
      <>
        <rect x={14} y={8} width={62} height={74} {...DASH} />
        <path d="M14 8H26V70H76V82H14Z" {...PART} />
        {CHIPS.map(([x, y], i) => (
          <path key={i} d={`M${x - 5} ${y}q3 -7 6 -1t5 -1`} fill="none" stroke={K.line} strokeWidth={1.6} strokeLinecap="round" />
        ))}
      </>
    ) : (
      <>
        <path d="M14 8H22V66Q22 74 30 74H76V82H26Q14 82 14 70Z" {...PART} />
        <rect x={98} y={6} width={8} height={84} {...DASH} />
      </>
    )}
  </>
)
const Shell = ({ sign }: { sign: boolean }) => (
  <>
    <path d="M8 24Q8 14 18 14H102Q112 14 112 24V72Q112 82 102 82H18Q8 82 8 72Z" fill={K.model} {...EDGE} />
    <path d="M18 26Q18 22 22 22H98Q102 22 102 26V70Q102 74 98 74H22Q18 74 18 70Z" fill="none" stroke={K.line} strokeWidth={0.9} />
    {sign && (
      <g fill="none" stroke={K.line} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M46 58L58 36M54.5 37.5L58 36L58.8 40M62 36L74 58M74.6 53.8L74 58L70 56.6M70 62H50M53 59L50 62L53 65" />
        <text x={60} y={56} textAnchor="middle" fontSize={10} stroke="none" className="fill-zinc-800">
          PP
        </text>
      </g>
    )}
    <Note x={60} y={93}>
      Deckel aus Kunststoff
    </Note>
  </>
)
const Base = ({ ledges }: { ledges: boolean }) => (
  <>
    <rect x={4} y={62} width={112} height={26} fill={K.table} {...EDGE} />
    <path d={ledges ? 'M10 20H110V62H92V52H28V62H10Z' : 'M10 20H110V62H10Z'} {...PART} />
    <path d={ledges ? 'M10 62H28M92 62H110' : 'M10 62H110'} {...WORKED} />
    <Note x={60} y={79}>
      blau: bearbeitet
    </Note>
  </>
)

const DRAWN: Readonly<Record<PrincipleSpotId, Readonly<Record<SpotSide, ReactNode>>>> = {
  langloch: { schlecht: <Plate slot={false} />, gut: <Plate slot /> },
  sitz: { schlecht: <Shaft all />, gut: <Shaft all={false} /> },
  schrauben: { schlecht: <Lid sizes={[13, 7, 9.5, 5]} />, gut: <Lid sizes={[9, 9, 9, 9]} /> },
  kleben: { schlecht: <Device glued />, gut: <Device glued={false} /> },
  sorten: { schlecht: <Cap same={false} />, gut: <Cap same /> },
  ring: { schlecht: <Bearing bush={false} />, gut: <Bearing bush /> },
  klotz: { schlecht: <Bracket block />, gut: <Bracket block={false} /> },
  zeichen: { schlecht: <Shell sign={false} />, gut: <Shell sign /> },
  auflage: { schlecht: <Base ledges={false} />, gut: <Base ledges /> },
}

export const PrincipleSpotView = ({ tile, label }: { tile: PrincipleTile; label: string }) => (
  <SpotTile label={label} testId="principle-spot">
    {DRAWN[tile.spot.id][tile.side]}
  </SpotTile>
)
export const PrincipleSpotsView = ({ tiles, label, tap }: { tiles: readonly PrincipleTile[]; label: string; tap?: SpotTap }) => (
  <SpotTiles tiles={tiles.map((t) => ({ id: t.spot.id, drawing: DRAWN[t.spot.id][t.side] }))} label={label} tap={tap} testId="principle-spots" />
)
