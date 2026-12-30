import type { ReactNode } from 'react'
import type { SurfacePart } from '../../engine/kon/tolerances.ts'
import { EDGE, PART } from './bendStyle.ts'
import { K } from './shapes.tsx'

// Bauteile mit nummerierten Flächen (M15 Schritt 7, „Welche Fläche braucht was?“); zu jeder Fläche in engine/kon/tolerances.ts gehört eine Marke:
// Punkt auf der Fläche, Linie, Nummer. Das Bild wertet nicht.

type Spot = readonly [x: number, y: number, labelX: number, labelY: number]
const AIR = { fill: K.air, ...EDGE }
const Axis = ({ d }: { d: string }) => <path d={d} stroke={K.line} strokeWidth={0.9} strokeDasharray="9 3 2 3" fill="none" />

const DRAWN: Readonly<Record<string, { readonly drawing: ReactNode; readonly spots: Readonly<Record<string, Spot>> }>> = {
  lagerbock: {
    drawing: (
      <>
        <path d="M80 140L112 68A40 40 0 0 1 188 68L220 140Z" {...PART} />
        <rect x={143} y={110} width={14} height={30} fill={K.table} {...EDGE} />
        <path d="M30 140H38V134H62V140H238V134H262V140H270V162H30Z" {...PART} />
        <path d="M44 134V162H56V134M244 134V162H256V134" {...AIR} />
        <circle cx={150} cy={70} r={24} {...AIR} />
        <Axis d="M118 70H182M150 38V102" />
      </>
    ),
    spots: { bohrung: [172, 60, 218, 34], fuss: [150, 162, 150, 180], loch: [256, 152, 286, 124], wand: [97, 102, 60, 78], auflage: [40, 134, 22, 108], rippe: [157, 126, 246, 92] },
  },
  deckel: {
    drawing: (
      <>
        <path d="M40 60H112V34H188V60H192V40H200V60H206V40H214V60H220V40H228V60H260V84H220V110H204V84H172V56H128V84H96V110H80V84H40Z" {...PART} />
        <path d="M54 60V84H64V60M236 60V84H246V60" {...AIR} />
        <Axis d="M150 22V124" />
      </>
    ),
    spots: { rand: [80, 99, 46, 128], dicht: [230, 84, 262, 116], loch: [54, 72, 18, 46], aussen: [112, 48, 76, 20], kuehl: [210, 40, 226, 10], lager: [172, 72, 176, 138] },
  },
  scheibe: {
    drawing: (
      <>
        <path d="M98 22H108L114 44H122L128 22H136L142 44H150L156 22H164L170 44H178L184 22H202V62H160V116H192V148H108V116H140V62H98Z" {...PART} />
        <path d="M172 116V148H180V116" {...AIR} />
        <Axis d="M74 162H226" />
      </>
    ),
    spots: { bohrung: [128, 148, 84, 172], rille: [117, 38, 62, 18], nabe: [192, 136, 246, 146], steg: [160, 90, 224, 78], innen: [116, 62, 70, 88], gewinde: [176, 122, 246, 112] },
  },
  hebel: {
    drawing: (
      <>
        <path d="M95 58L212 66A24 24 0 1 1 212 94L95 102A34 34 0 1 1 95 58Z" {...PART} />
        <circle cx={70} cy={80} r={17} {...AIR} />
        <circle cx={230} cy={80} r={9} {...AIR} />
        <circle cx={182} cy={80} r={3.6} {...AIR} />
        <Axis d="M26 80H266M70 36V124M230 48V112" />
      </>
    ),
    spots: { lager: [77, 95, 96, 146], seite: [54, 60, 32, 20], schaft: [140, 72, 140, 26], griff: [182, 83.6, 182, 134], kante: [254, 76, 284, 50], bolzen: [226, 72, 214, 24] },
  },
  zylinder: {
    drawing: (
      <>
        <path d="M66 20H234V36H210V54H232V60H210V70H232V76H210V86H232V92H210V156H90V92H68V86H90V76H68V70H90V60H68V54H90V36H66Z" {...PART} />
        <rect x={110} y={20} width={80} height={136} {...AIR} />
        <path d="M74 20V36H84V20M216 20V36H226V20M190 122H210M190 134H210" {...AIR} />
        <Axis d="M150 8V168" />
      </>
    ),
    spots: { lauf: [110, 104, 134, 104], flansch: [98, 20, 116, -2], rippen: [232, 73, 272, 76], loch: [226, 28, 268, 10], mantel: [90, 132, 48, 142], anschluss: [204, 128, 262, 138] },
  },
}

export function SurfaceView({ part, shown, label }: { part: SurfacePart; shown: readonly number[]; label: string }) {
  const { drawing, spots } = DRAWN[part.id]
  return (
    <svg viewBox="0 -16 300 208" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="part-surfaces" data-part={part.id}>
      {drawing}
      {shown.map((s, i) => {
        const [x, y, lx, ly] = spots[part.surfaces[s].id]
        return (
          <g key={s} data-surface={part.surfaces[s].id}>
            <path d={`M${x} ${y}L${lx} ${ly}`} stroke={K.a} strokeWidth={1.6} />
            <circle cx={x} cy={y} r={3.2} fill={K.a} />
            <circle cx={lx} cy={ly} r={11} className="fill-surface" stroke={K.a} strokeWidth={1.8} />
            <text x={lx} y={ly + 4.4} textAnchor="middle" fontSize={12.5} fontWeight={600} className="fill-zinc-900">
              {i + 1}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
