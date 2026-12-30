import type { ReactNode } from 'react'
import { sheetOutline } from '../../engine/kon/bendShape.ts'
import { type Letter, type Side2, type WeldCase, sideOf } from '../../engine/kon/weldCases.ts'
import { PART, SHEET, TEXT, WELD } from './bendStyle.ts'
import { K, pathOf } from './shapes.tsx'
import { Bead, Fillet } from './weldParts.tsx'

// Zwei Ausführungen desselben Schweißteils nebeneinander (M15 Schritt 6), zu jedem Fall in engine/kon/weldCases.ts. Zeichenfläche je
// Ausführung 140 × 112. Braun: Schweißnaht, orange gestrichelt: Rohteil, aus dem gefräst wird, blau: Vorrichtung.

const Dot = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r={5.5} {...WELD} />
type Line = readonly (readonly [number, number])[]
// Kanten, die man hinter dem Schnitt sieht
const Behind = ({ d }: { d: string }) => <path d={d} stroke={K.line} strokeWidth={1.2} fill="none" />
const Sheet = ({ points, s, r }: { points: Line; s: number; r: number }) => <path d={pathOf(sheetOutline(points, s, r))} {...SHEET} />
// Zapfen auf einer Platte
const Stud = ({ stepped }: { stepped: boolean }) => (
  <>
    <rect x={14} y={76} width={112} height={22} {...PART} />
    <path d={stepped ? 'M52 12H88V76H78V98H62V76H52Z' : 'M52 12H88V76H52Z'} {...PART} />
    <Fillet x={52} y={76} dx={-1} dy={-1} z={10} />
    <Fillet x={88} y={76} dx={1} dy={-1} z={10} />
  </>
)
// Konsole: links von der Seite, rechts von vorn; ribs: Lage der Rippen von vorn
const ConsoleFront = ({ ribs, seam }: { ribs: readonly number[]; seam: boolean }) => (
  <>
    <rect x={72} y={14} width={62} height={72} {...PART} />
    <rect x={72} y={86} width={62} height={9} {...PART} />
    {ribs.map((x) => (
      <rect key={x} x={x} y={32} width={6} height={54} {...PART} />
    ))}
    {seam ? <Bead x={72} y={84} length={62} w={5} /> : <path d="M72 80H134" stroke={K.line} strokeWidth={0.9} />}
    {ribs.flatMap((x) => [<Bead key={`${x}l`} x={x - 2} y={34} length={48} w={4} upright />, <Bead key={`${x}r`} x={x + 8} y={34} length={48} w={4} upright />])}
  </>
)

const DRAWN: Readonly<Record<string, Readonly<Record<Side2, ReactNode>>>> = {
  kasten: {
    eins: (
      <>
        <path d="M18 24H122V34H18ZM18 78H122V88H18ZM18 34H28V78H18ZM112 34H122V78H112Z" {...PART} />
        <Dot x={18} y={24} />
        <Dot x={122} y={24} />
        <Dot x={18} y={88} />
        <Dot x={122} y={88} />
      </>
    ),
    zwei: (
      <>
        <Sheet
          s={10}
          r={9}
          points={[
            [23, 54],
            [23, 29],
            [117, 29],
            [117, 54],
          ]}
        />
        <Sheet
          s={10}
          r={9}
          points={[
            [23, 58],
            [23, 83],
            [117, 83],
            [117, 58],
          ]}
        />
        <Dot x={20} y={56} />
        <Dot x={120} y={56} />
      </>
    ),
  },
  flansch: {
    eins: (
      <>
        <Behind d="M53 8H87M53 100H87" />
        <path d="M44 8H53V100H44ZM87 8H96V100H87Z" {...PART} />
        <path d="M12 82H44V100H12ZM96 82H128V100H96Z" {...PART} />
        <Fillet x={44} y={82} dx={-1} dy={-1} z={11} />
        <Fillet x={96} y={82} dx={1} dy={-1} z={11} />
      </>
    ),
    zwei: (
      <>
        <Behind d="M53 8H87M53 100H87" />
        <path d="M44 8H53V74L44 66ZM87 8H96V66L87 74Z" {...PART} />
        <path d="M12 82H44L53 78V100H12ZM128 82H96L87 78V100H128Z" {...PART} />
        <path d="M42 65L53 74V78L42 83ZM98 65L87 74V78L98 83Z" {...WELD} />
      </>
    ),
  },
  konsole: {
    eins: (
      <>
        <rect x={6} y={14} width={8} height={72} {...PART} />
        <rect x={6} y={86} width={56} height={9} {...PART} />
        <path d="M14 32V86H54Z" {...PART} />
        <Fillet x={14} y={86} dx={1} dy={-1} z={9} />
        <ConsoleFront ribs={[80, 120]} seam />
      </>
    ),
    zwei: (
      <>
        <path d="M14 32V76L25 87H54Z" {...PART} />
        <Sheet
          s={8}
          r={8}
          points={[
            [10, 14],
            [10, 91],
            [62, 91],
          ]}
        />
        <ConsoleFront ribs={[100]} seam={false} />
      </>
    ),
  },
  boden: {
    eins: (
      <>
        <Behind d="M38 8H102" />
        <path d="M30 8H38V98H30ZM102 8H110V98H102Z" {...PART} />
        <rect x={38} y={88} width={64} height={10} {...PART} />
        <Fillet x={38} y={88} dx={1} dy={-1} z={11} />
        <Fillet x={102} y={88} dx={-1} dy={-1} z={11} />
      </>
    ),
    zwei: (
      <>
        <Behind d="M38 8H102" />
        <path d="M30 8H38V88H30ZM102 8H110V88H102Z" {...PART} />
        <rect x={14} y={88} width={112} height={10} {...PART} />
        <Fillet x={30} y={88} dx={-1} dy={-1} z={11} />
        <Fillet x={110} y={88} dx={1} dy={-1} z={11} />
      </>
    ),
  },
  hebel: {
    eins: (
      <>
        <path d="M12 34H22V78H12ZM34 34H44V48H96V34H106V78H96V64H44V78H34ZM118 34H128V78H118Z" {...PART} />
        <Behind d="M22 34H34M22 78H34M106 34H118M106 78H118" />
        <path d="M8 29H132V83H8Z" fill="none" stroke={K.b} strokeWidth={2.2} strokeDasharray="6 4" />
      </>
    ),
    zwei: (
      <>
        <Behind d="M18 34H34M18 78H34M106 34H122M106 78H122" />
        <path d="M12 34H18V78H12ZM34 34H40V78H34ZM100 34H106V78H100ZM122 34H128V78H122Z" {...PART} />
        <rect x={40} y={52} width={60} height={7} {...PART} />
        <Fillet x={40} y={52} dx={1} dy={-1} z={8} />
        <Fillet x={40} y={59} dx={1} dy={1} z={8} />
        <Fillet x={100} y={52} dx={-1} dy={-1} z={8} />
        <Fillet x={100} y={59} dx={-1} dy={1} z={8} />
      </>
    ),
  },
  traeger: {
    eins: (
      <>
        <path d="M34 10H106V20H34ZM34 92H106V102H34ZM40 20H50V92H40ZM90 20H100V92H90Z" {...PART} />
        <Fillet x={40} y={20} dx={-1} dy={1} z={6} />
        <Fillet x={100} y={20} dx={1} dy={1} z={6} />
        <Fillet x={40} y={92} dx={-1} dy={-1} z={6} />
        <Fillet x={100} y={92} dx={1} dy={-1} z={6} />
      </>
    ),
    zwei: (
      <>
        <path d="M34 10H68V22H46V90H68V102H34ZM106 10H72V22H94V90H72V102H106Z" {...PART} />
        <path d="M65 9H75L72 22H68ZM65 103H75L72 90H68Z" {...WELD} />
      </>
    ),
  },
  stuetze: {
    eins: (
      <>
        <rect x={14} y={94} width={112} height={6} {...PART} />
        <rect x={56} y={8} width={28} height={86} {...PART} />
        <path d="M56 46V94H24ZM84 46V94H116Z" {...PART} />
        <rect x={67} y={46} width={6} height={48} {...PART} />
        <Bead x={30} y={92} length={25} w={4} />
        <Bead x={85} y={92} length={25} w={4} />
        <Bead x={57} y={50} length={42} w={4} upright />
        <Bead x={83} y={50} length={42} w={4} upright />
        <Bead x={65} y={50} length={42} w={3.4} upright />
        <Bead x={75} y={50} length={42} w={3.4} upright />
      </>
    ),
    zwei: (
      <>
        <rect x={14} y={78} width={112} height={22} {...PART} />
        <rect x={56} y={8} width={28} height={70} {...PART} />
        <Fillet x={56} y={78} dx={-1} dy={-1} z={10} />
        <Fillet x={84} y={78} dx={1} dy={-1} z={10} />
      </>
    ),
  },
  zapfen: {
    eins: <Stud stepped />,
    zwei: (
      <>
        <Stud stepped={false} />
        <path d="M10 26H52V42H24V64H10ZM130 26H88V42H116V64H130Z" fill={K.model} stroke={K.line} strokeWidth={1.4} strokeLinejoin="round" />
      </>
    ),
  },
}

export function WeldCaseView({ weldCase, swapped, label }: { weldCase: WeldCase; swapped: boolean; label: string }) {
  return (
    <svg viewBox="0 0 304 138" className="mx-auto block h-auto w-full max-w-lg" role="img" aria-label={label} data-testid="kon-weld-case" data-case={weldCase.id} data-swapped={swapped}>
      <path d="M152 6V132" stroke="var(--color-zinc-300)" strokeWidth={1} />
      {(['A', 'B'] as readonly Letter[]).map((letter, i) => (
        <g key={letter} transform={`translate(${6 + 152 * i} 22)`} data-side={letter}>
          <text x={2} y={-6} fontSize={14} fontWeight={700} className={TEXT}>
            {letter}
          </text>
          {DRAWN[weldCase.id][sideOf(letter, swapped)]}
        </g>
      ))}
    </svg>
  )
}
