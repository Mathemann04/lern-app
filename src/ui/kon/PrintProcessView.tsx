import { type ReactNode, useId } from 'react'
import type { AmCategory, AmId } from '../../engine/kon/additive.ts'
import { TEXT } from './bendStyle.ts'
import { Arrow } from './parts.tsx'
import { K, round, useSand } from './shapes.tsx'
import { useRun } from './useRun.ts'

// Prinzipbilder der sechs Kategorien des 3D-Drucks (M15 Schritt 9, engine/kon/additive.ts): selbst entworfen, im Schnitt, ohne
// Beschriftung. Ein Teil aus fünf Schichten wächst: done Schichten sind fertig, an der nächsten wird bei x (0 bis 1) gearbeitet.
// Gemeinsame Sprache: Teil blau (Kunststoff) oder grau (Metall), Harz grün, Strahl orange, Licht gelb.

const LINE = { stroke: K.line, strokeWidth: 1, strokeLinejoin: 'round' as const }
const LAYERS = 5
const LH = 8
const [L, R] = [64, 136]
const W = R - L
type State = { readonly done: number; readonly x: number }
type Fill = { readonly sand: string; readonly powder: string }

// feines Pulver aus Kunststoff
function usePowder() {
  const id = `powder-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const defs = (
    <defs>
      <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill={K.foam} />
        <circle cx="1.5" cy="1.5" r="0.8" fill={K.table} />
        <circle cx="4.5" cy="4.2" r="0.8" fill={K.table} />
      </pattern>
    </defs>
  )
  return { fill: `url(#${id})`, defs }
}

// Schichten nach oben gebaut (Düse, Druckkopf): fertige und die angefangene
const Up = ({ s, base, fill, round: r = 0 }: { s: State; base: number; fill: (i: number) => string; round?: number }) => (
  <g>
    {Array.from({ length: Math.min(LAYERS, s.done + 1) }, (_, i) => {
      const width = i < s.done ? W : round(W * s.x)
      return width > 0 ? <rect key={i} x={L} y={base - LH * (i + 1)} width={width} height={LH} rx={r} fill={fill(i)} {...LINE} strokeWidth={0.9} /> : null
    })}
  </g>
)
// Schichten im Bett: Die oberste liegt immer an der Oberfläche, das Teil sinkt
const Sunk = ({ s, top, fill }: { s: State; top: number; fill: string }) => (
  <g>
    {Array.from({ length: Math.min(LAYERS, s.done + 1) }, (_, i) => {
      const level = Math.min(LAYERS - 1, s.done) - i
      const width = i < s.done ? W : round(W * s.x)
      return width > 0 ? <rect key={i} x={L} y={top + LH * level} width={width} height={LH} fill={fill} {...LINE} strokeWidth={0.9} /> : null
    })}
  </g>
)
// Kasten mit Bett und Platte, die nach unten fährt
const Bed = ({ s, top, fill, powder }: { s: State; top: number; fill: string; powder: boolean }) => {
  const plate = top + LH * Math.min(LAYERS, s.done + 1) + 3
  return (
    <g>
      <rect x={38} y={top} width={124} height={plate - top + (powder ? 0 : 124 - plate)} fill={fill} fillOpacity={powder ? 1 : 0.45} />
      <rect x={powder ? 38 : L - 6} y={plate} width={powder ? 124 : W + 12} height={5} fill={K.box} />
      <path d={`M100 ${plate + 5}V${powder ? 134 : 128}`} stroke={K.box} strokeWidth={6} />
      <path d={`M36 ${top - 6}V128H${powder ? 90 : 164}${powder ? 'M110 128H164' : ''}V${top - 6}`} fill="none" stroke={K.line} strokeWidth={3} strokeLinejoin="round" />
    </g>
  )
}
const Beam = ({ x, y, color, wide = 2.4 }: { x: number; y: number; color: string; wide?: number }) => (
  <g>
    <rect x={86} y={3} width={28} height={13} rx={2} fill={K.box} />
    <path d={`M100 16L${round(x)} ${y}`} stroke={color} strokeWidth={wide} strokeLinecap="round" />
    <circle cx={round(x)} cy={y} r={4} fill={color} fillOpacity={0.55} />
  </g>
)
// Walze, die das Pulver glatt streicht
const Roller = ({ top }: { top: number }) => (
  <g>
    <path d={`M38 ${top}h26l-7 -5h-15z`} fill={K.table} />
    <circle cx={46} cy={top - 9} r={9} fill={K.metal} {...LINE} />
    <circle cx={46} cy={top - 9} r={2} fill={K.line} />
    <Arrow from={{ x: 38, y: top - 25 }} to={{ x: 60, y: top - 25 }} width={1.8} head={6} />
  </g>
)
const at = (s: State) => L + W * s.x
const Table = ({ y }: { y: number }) => <rect x={30} y={y} width={140} height={6} rx={1.5} fill={K.box} />

const DRAW: Readonly<Record<AmId, (s: State, fill: Fill) => ReactNode>> = {
  mex: (s) => {
    const base = 126
    const tip = base - LH * Math.min(LAYERS, s.done + 1) - (s.done >= LAYERS ? 8 : 0)
    const x = at(s)
    return (
      <>
        <circle cx={172} cy={24} r={18} fill={K.model} fillOpacity={0.55} {...LINE} />
        <circle cx={172} cy={24} r={11} fill="none" stroke={K.line} strokeWidth={0.8} />
        <circle cx={172} cy={24} r={4.5} fill={K.air} {...LINE} />
        <path d={`M172 6Q${round((x + 172) / 2)} -2 ${round(x)} ${tip - 38}V${tip - 8}`} fill="none" stroke={K.model} strokeWidth={3.2} strokeLinecap="round" />
        <Table y={base} />
        <Up s={s} base={base} fill={() => K.model} round={3.5} />
        <path d={`M${round(x - 9)} ${tip - 28}h18v14l-6.5 11h-5l-6.5 -11z`} fill={K.melt} {...LINE} />
        <path d={`M${round(x - 12)} ${tip - 40}h24v13h-24z`} fill={K.metal} {...LINE} />
      </>
    )
  },
  vpp: (s) => (
    <>
      <Bed s={s} top={56} fill={K.wax} powder={false} />
      <Sunk s={s} top={56} fill={K.wax} />
      {s.done < LAYERS && <Beam x={at(s)} y={58} color={K.solder} wide={3} />}
      {s.done >= LAYERS && <rect x={86} y={3} width={28} height={13} rx={2} fill={K.box} />}
    </>
  ),
  pbf: (s, fill) => (
    <>
      <Bed s={s} top={56} fill={fill.powder} powder />
      <Sunk s={s} top={56} fill={K.model} />
      <Roller top={56} />
      {s.done < LAYERS && <Beam x={at(s)} y={58} color={K.melt} />}
      {s.done >= LAYERS && <rect x={86} y={3} width={28} height={13} rx={2} fill={K.box} />}
    </>
  ),
  bjt: (s, fill) => {
    const x = at(s)
    return (
      <>
        <Bed s={s} top={56} fill={fill.sand} powder />
        <Sunk s={s} top={56} fill={K.core} />
        <Roller top={56} />
        <g transform={`translate(${round(x)} 0)`}>
          <rect x={-13} y={14} width={26} height={18} rx={2} fill={K.box} />
          <rect x={-9} y={17} width={18} height={9} fill={K.gas} />
          {s.done < LAYERS && [-7, 0, 7].map((dx, i) => <path key={dx} d={`M${dx} ${38 + ((i * 5) % 9)}c-3 4 -2 6 0 6s3 -2 0 -6z`} fill={K.gas} />)}
        </g>
      </>
    )
  },
  mjt: (s) => {
    const base = 122
    const x = at(s)
    const top = base - LH * Math.min(LAYERS, s.done + 1) - 34
    return (
      <>
        <Table y={base} />
        <Up s={s} base={base} fill={() => K.model} />
        {/* rechte Hälfte in einer zweiten Farbe */}
        {Array.from({ length: Math.min(LAYERS, s.done + 1) }, (_, i) => {
          const end = i < s.done ? R : x
          return end > 100 ? <rect key={i} x={100} y={base - LH * (i + 1)} width={round(end - 100)} height={LH} fill={K.solder} {...LINE} strokeWidth={0.9} /> : null
        })}
        <g transform={`translate(${round(x)} ${top})`}>
          <rect x={-15} y={-14} width={30} height={24} rx={2} fill={K.box} />
          <rect x={-12} y={-10} width={11} height={12} fill={K.model} />
          <rect x={1} y={-10} width={11} height={12} fill={K.solder} />
          {s.done < LAYERS && <path d="M-6 14c-3 4 -2 6 0 6s3 -2 0 -6z" fill={K.model} {...LINE} strokeWidth={0.6} />}
          {s.done < LAYERS && <path d="M6 19c-3 4 -2 6 0 6s3 -2 0 -6z" fill={K.solder} {...LINE} strokeWidth={0.6} />}
          {/* Lampe hinter dem Druckkopf */}
          <rect x={-31} y={-8} width={13} height={11} rx={2} fill={K.line} />
          {s.done < LAYERS && <path d="M-29 4h9l5 27h-19z" fill={K.solder} fillOpacity={0.4} />}
        </g>
      </>
    )
  },
  ded: (s) => {
    const base = 106
    const x = at(s)
    const y = base - LH * Math.min(LAYERS, s.done + 1) + 4
    return (
      <>
        <path d="M22 106H178V124H160V134H40V124H22Z" fill={K.metal} {...LINE} />
        <Up s={s} base={base} fill={() => K.metal} round={4} />
        {s.done < LAYERS && <path d={`M${round(x)} 18V${y}`} stroke={K.melt} strokeWidth={3.4} strokeLinecap="round" />}
        <path d={`M${round(x - 11)} 2h22v10l-6 9h-10l-6 -9z`} fill={K.box} />
        {/* Zufuhr von der Seite */}
        <g transform={`translate(${round(x)} ${y}) rotate(-38)`}>
          <path d="M16 -5h32v10H16l-6 -3v-4z" fill={K.box} />
          <path d="M52 0H3" stroke={K.gas} strokeWidth={2.6} strokeDasharray="4 2.5" />
        </g>
        {s.done < LAYERS && <ellipse cx={round(x)} cy={y} rx={7} ry={4.5} fill={K.melt} />}
      </>
    )
  },
}

function Principle({ id, state, label }: { id: AmId; state: State; label: string }) {
  const [sand, powder] = [useSand(), usePowder()]
  return (
    <svg viewBox="0 0 200 140" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="am-principle" data-layers={state.done}>
      {sand.defs}
      {powder.defs}
      {DRAW[id](state, { sand: sand.fill, powder: powder.fill })}
    </svg>
  )
}

export const AmPrincipleView = ({ category, label }: { category: AmCategory; label?: string }) => <Principle id={category.id} state={{ done: 3, x: 0.62 }} label={label ?? category.seen} />

export function AmRunView({ category, label }: { category: AmCategory; label: string }) {
  const { p, running, run } = useRun(6500, 0.72)
  const all = p * LAYERS
  const done = p >= 1 ? LAYERS : Math.floor(all)
  // jede zweite Schicht läuft zurück, gezeichnet wird trotzdem von links: Der Kopf fährt nur beim Auftragen
  const state: State = { done, x: p >= 1 ? 1 : round(all - done) }
  return (
    <div className="space-y-3" data-testid="am-run" data-done={p >= 1} data-running={running}>
      <Principle id={category.id} state={state} label={label} />
      <button type="button" className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60" onClick={run} disabled={running}>
        {running ? 'Druckt …' : p >= 1 ? 'Noch einmal drucken' : 'Drucken'}
      </button>
      <p className="px-1 text-sm text-pretty text-zinc-700">
        <span className="font-semibold">{category.name}:</span> {category.does}.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------- Vom Modell zum Teil

// kleiner Haken als Teil: Fuß, Säule und ein Arm mit Schräge
const HOOK = 'M20 74V66H34V34L22 22V14H52V66H64V74Z'
const WAY: readonly { readonly name: string; readonly draw: ReactNode }[] = [
  { name: 'Zeichnung', draw: <><path d={HOOK} fill={K.model} fillOpacity={0.35} {...LINE} strokeWidth={1.4} /><path d="M20 82H64M20 79v6M64 79v6" stroke={K.line} strokeWidth={0.9} /></> },
  { name: 'Dreiecksnetz', draw: <><path d={HOOK} fill={K.model} fillOpacity={0.35} {...LINE} /><path d="M20 74L34 66L42 74L52 66L64 74M34 66L52 50L34 34L52 14L22 22M34 34H52M34 50H52L34 34M34 66H52M34 34L36 14M22 14L34 34" fill="none" stroke={K.line} strokeWidth={0.8} /></> },
  { name: 'Schichten', draw: <><path d={HOOK} fill={K.model} fillOpacity={0.35} /><path d="M20 74H64M20 70H64M20 66H64M34 60H52M34 54H52M34 48H52M34 42H52M34 36H52M30 30H52M24 24H52M22 18H52M22 14H52" stroke={K.line} strokeWidth={1.2} /></> },
  { name: 'Druck', draw: <><rect x={8} y={74} width={68} height={5} fill={K.box} /><path d="M20 74V66H34V40H52V66H64V74Z" fill={K.model} {...LINE} /><path d="M38 14h10v10l-3.5 8h-3l-3.5 -8z" fill={K.melt} {...LINE} /><path d="M22 74V58M26 74V58" stroke={K.b} strokeWidth={1.8} /></> },
  { name: 'Entnahme', draw: <><rect x={8} y={80} width={68} height={5} fill={K.box} /><g transform="translate(0 -6)"><path d={HOOK} fill={K.model} {...LINE} /><path d="M23 66V26M27 66V30M31 66V34" stroke={K.b} strokeWidth={1.8} /></g></> },
  { name: 'Nacharbeit', draw: <><path d={HOOK} fill={K.model} {...LINE} /><path d="M58 12l3 7l7 3l-7 3l-3 7l-3 -7l-7 -3l7 -3z" transform="translate(12 24)" fill={K.solder} {...LINE} strokeWidth={0.8} /></> },
]
export function AmWayView({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 330 226" className="mx-auto block h-auto w-full max-w-lg" role="img" aria-label={label} data-testid="am-way">
      {WAY.map((w, i) => {
        const [x, y] = [6 + (i % 3) * 110, 4 + Math.floor(i / 3) * 112]
        return (
          <g key={w.name} transform={`translate(${x} ${y})`}>
            <rect width={98} height={104} rx={8} fill={K.air} stroke="var(--color-zinc-300)" />
            <g transform="translate(9 0) scale(0.94)">{w.draw}</g>
            <text x={49} y={99} fontSize={12} textAnchor="middle" className={TEXT}>
              {i + 1} {w.name}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
