import type { ReactNode } from 'react'
import type { SpotSide } from '../../engine/kon/designSpots.ts'
import type { JointId, JointTile } from '../../engine/kon/joints.ts'
import { EDGES, EDGE_SHARE, type Edge } from '../../engine/kon/joining.ts'
import type { SpotTap } from '../guided/SpotTap.tsx'
import { Arrow } from './parts.tsx'
import { K, round } from './shapes.tsx'
import { SpotTile, SpotTiles } from './SpotTiles.tsx'

// Fügestellen (M15 Schritt 3a), je eine ungünstige und eine montagegerechte Ausführung, dazu Stift und Bohrung mit und ohne Fase. Zu jeder
// Stelle in engine/kon/joints.ts gehört ein Bild; das Bild wertet nicht. Zeichenfläche 120 × 96.

const EDGE = { stroke: K.line, strokeWidth: 1.4, strokeLinejoin: 'round' as const }
const HOUSE = { fill: K.table, ...EDGE }
const PIN = { fill: K.metal, ...EDGE }
const LID = { fill: K.model, ...EDGE }
const ring = { fill: K.core, ...EDGE }

const down = (x: number, y: number, length = 16) => <Arrow from={{ x, y }} to={{ x, y: y + length }} width={1.8} head={6} />

// Gehäuse mit Bohrung im Schnitt: zwei Hälften links und rechts, je eine Liste von Punkten der inneren Wand
function Bore({ top, wall, left = 14, right = 106 }: { top: number; wall: readonly (readonly [half: number, y: number])[]; left?: number; right?: number }) {
  const side = (s: 1 | -1) => `M${s < 0 ? left : right} ${top}${wall.map(([half, y]) => `L${60 + s * half} ${y}`).join('')}H${s < 0 ? left : right}Z`
  return <path d={side(-1) + side(1)} {...HOUSE} />
}

// Schraube von der Seite: Kopf der Breite w auf der Höhe y, Schaft bis depth
const Screw = ({ x, y, w, depth }: { x: number; y: number; w: number; depth: number }) => (
  <g>
    <rect x={x - w * 0.3} y={y} width={w * 0.6} height={depth} {...PIN} />
    <path d={`M${x - w * 0.3} ${y + depth - 3}h${w * 0.6}M${x - w * 0.3} ${y + depth - 7}h${w * 0.6}M${x - w * 0.3} ${y + depth - 11}h${w * 0.6}`} stroke={K.line} strokeWidth={0.9} />
    <rect x={x - w / 2} y={y - w * 0.42} width={w} height={w * 0.42} rx={1.5} {...PIN} />
  </g>
)
// Sechskantkopf von oben
const Hex = ({ x, y, r }: { x: number; y: number; r: number }) => {
  const points = Array.from({ length: 6 }, (_, i) => `${round(x + r * Math.cos((i * Math.PI) / 3))} ${round(y + r * Math.sin((i * Math.PI) / 3))}`)
  return <path d={`M${points.join('L')}Z`} {...PIN} />
}

// Stift über seiner Bohrung, Fasen je nach Kante
function PinAndBore({ pin, bore }: { pin: boolean; bore: boolean }) {
  return (
    <>
      <Bore top={56} wall={bore ? [[19, 56], [12, 64], [12, 92]] : [[12, 56], [12, 92]]} />
      <path d={pin ? 'M49 6H71V36L65 46H55L49 36Z' : 'M49 6H71V46H49Z'} {...PIN} />
      {down(90, 18, 22)}
    </>
  )
}

const DRAWN: Readonly<Record<JointId, Readonly<Record<SpotSide, ReactNode>>>> = {
  fase: { schlecht: <PinAndBore pin={false} bore={false} />, gut: <PinAndBore pin bore /> },
  absatz: {
    schlecht: (
      <>
        <Bore top={46} wall={[[20, 46], [20, 66], [11.5, 66], [11.5, 92]]} />
        <path d="M41 6H79V45H70.5V65H49.5V45H41Z" {...PIN} />
        {down(96, 14)}
      </>
    ),
    gut: (
      <>
        <Bore top={46} wall={[[20, 46], [20, 66], [11.5, 66], [11.5, 92]]} />
        <path d="M41 2H79V36H70.5V78H49.5V36H41Z" {...PIN} />
        {down(96, 14)}
      </>
    ),
  },
  langloch: {
    schlecht: (
      <>
        <rect x={8} y={22} width={104} height={52} rx={6} {...LID} />
        {[34, 86].map((x) => <circle key={x} cx={x} cy={48} r={11} fill="var(--surface)" stroke={K.line} strokeWidth={1.4} />)}
        {[34, 86].map((x) => <circle key={x} cx={x} cy={48} r={9.4} {...PIN} />)}
      </>
    ),
    gut: (
      <>
        <rect x={8} y={22} width={104} height={52} rx={6} {...LID} />
        <circle cx={34} cy={48} r={11} fill="var(--surface)" stroke={K.line} strokeWidth={1.4} />
        <rect x={66} y={37} width={40} height={22} rx={11} fill="var(--surface)" stroke={K.line} strokeWidth={1.4} />
        {[34, 86].map((x) => <circle key={x} cx={x} cy={48} r={9.4} {...PIN} />)}
      </>
    ),
  },
  fuegeweg: {
    schlecht: (
      <>
        <Bore top={34} wall={[[12, 34], [12, 92]]} />
        <path d="M48.6 6H71.4V58L68 63H52L48.6 58Z" {...PIN} />
        {down(92, 6, 18)}
      </>
    ),
    gut: (
      <>
        <Bore top={34} wall={[[12, 34], [12, 48], [21, 52], [21, 92]]} />
        <path d="M48.6 6H71.4V58L68 63H52L48.6 58Z" {...PIN} />
        {down(92, 6, 18)}
      </>
    ),
  },
  schluessel: {
    schlecht: (
      <>
        <path d="M10 64H88V8H110V92H10Z" {...HOUSE} />
        <Screw x={75} y={64} w={24} depth={22} />
      </>
    ),
    gut: (
      <>
        <path d="M10 64H88V8H110V92H10Z" {...HOUSE} />
        <Screw x={38} y={64} w={24} depth={22} />
      </>
    ),
  },
  schrauben: {
    schlecht: (
      <>
        <rect x={8} y={56} width={104} height={36} {...HOUSE} />
        <rect x={8} y={42} width={104} height={14} {...LID} />
        <Screw x={24} y={42} w={13} depth={26} />
        <Screw x={56} y={42} w={21} depth={38} />
        <Screw x={93} y={42} w={30} depth={32} />
      </>
    ),
    gut: (
      <>
        <rect x={8} y={56} width={104} height={36} {...HOUSE} />
        <rect x={8} y={42} width={104} height={14} {...LID} />
        {[24, 60, 96].map((x) => <Screw key={x} x={x} y={42} w={21} depth={34} />)}
      </>
    ),
  },
  dichtring: {
    schlecht: (
      <>
        <path d="M34 8H104V32H78V21H64V32H34ZM34 88H104V64H78V75H64V64H34Z" {...HOUSE} />
        <rect x={6} y={33} width={108} height={30} {...PIN} />
        {[26.5, 69.5].map((y) => <circle key={y} cx={71} cy={y} r={5.6} {...ring} />)}
      </>
    ),
    gut: (
      <>
        <path d="M34 8H104V32H34ZM34 88H104V64H34Z" {...HOUSE} />
        <path d="M6 33H64V44H78V33H114V63H78V52H64V63H6Z" {...PIN} />
        {[38.2, 57.8].map((y) => <circle key={y} cx={71} cy={y} r={5.6} {...ring} />)}
      </>
    ),
  },
  anschlag: {
    schlecht: (
      <>
        <rect x={22} y={46} width={76} height={44} rx={3} {...HOUSE} />
        <path d="M60 14L38 45V91M60 14L82 45V91" stroke={K.wait} strokeWidth={5} strokeLinejoin="round" fill="none" />
        <Hook />
      </>
    ),
    gut: (
      <>
        <rect x={22} y={52} width={76} height={38} rx={3} {...HOUSE} />
        {[36, 84].map((x) => (
          <g key={x}>
            <rect x={x - 6} y={48} width={12} height={5} {...PIN} />
            <circle cx={x} cy={42} r={6} fill="none" stroke={K.line} strokeWidth={5.4} />
            <circle cx={x} cy={42} r={6} fill="none" stroke={K.metal} strokeWidth={2.8} />
          </g>
        ))}
        <path d="M60 14L36 37M60 14L84 37" stroke={K.line} strokeWidth={2.4} strokeDasharray="4 2" fill="none" />
        <Hook />
      </>
    ),
  },
  einpressen: {
    schlecht: (
      <>
        <rect x={14} y={4} width={92} height={88} rx={5} {...HOUSE} />
        <circle cx={60} cy={48} r={39} {...LID} />
        {[45, 135, 225, 315].map((a) => <Hex key={a} x={60 + 28.5 * Math.cos((a * Math.PI) / 180)} y={48 + 28.5 * Math.sin((a * Math.PI) / 180)} r={6.4} />)}
        <circle cx={60} cy={48} r={14} fill="var(--surface)" stroke={K.line} strokeWidth={1.4} />
      </>
    ),
    gut: (
      <>
        <rect x={14} y={4} width={92} height={88} rx={5} {...HOUSE} />
        <circle cx={60} cy={48} r={21} {...LID} />
        <circle cx={60} cy={48} r={14} fill="var(--surface)" stroke={K.line} strokeWidth={1.4} />
      </>
    ),
  },
}

function Hook() {
  return <path d="M60 0V6A6 6 0 1 1 53.5 13" stroke={K.line} strokeWidth={3.4} strokeLinecap="round" fill="none" />
}

export const JointView = ({ tile, label }: { tile: JointTile; label: string }) => (
  <SpotTile label={label} testId="kon-joint">
    {DRAWN[tile.joint.id][tile.side]}
  </SpotTile>
)
export const JointsView = ({ tiles, label, tap }: { tiles: readonly JointTile[]; label: string; tap?: SpotTap }) => (
  <SpotTiles tiles={tiles.map((t) => ({ id: t.joint.id, drawing: DRAWN[t.joint.id][t.side] }))} label={label} tap={tap} testId="kon-joints" />
)

// Fügezeit im Vergleich: Stift und Bohrung, darunter der Anteil als Balken
const EDGE_TITLE: Readonly<Record<Edge, string>> = { scharf: 'Scharfe Kanten', bohrung: 'Fase an der Bohrung', stift: 'Fase am Stift' }

export function ChamferView({ label }: { label: string }) {
  return (
    <div role="img" aria-label={label} className="mx-auto grid max-w-lg grid-cols-3 gap-2" data-testid="kon-chamfers">
      {EDGES.map((e) => (
        <div key={e} className="flex flex-col gap-1.5" aria-hidden>
          <svg viewBox="22 0 76 96" className="block h-auto w-full">
            <PinAndBore pin={e === 'stift'} bore={e === 'bohrung'} />
          </svg>
          <p className="min-h-10 text-center text-sm leading-tight font-medium text-pretty">{EDGE_TITLE[e]}</p>
          <div className="mt-auto h-3 rounded-full bg-zinc-200">
            <div className="h-3 rounded-full" style={{ width: `${EDGE_SHARE[e]}%`, backgroundColor: K.a }} />
          </div>
          <p className="text-center text-sm font-semibold">{EDGE_SHARE[e]} %</p>
        </div>
      ))}
    </div>
  )
}
