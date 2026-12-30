import { useState } from 'react'
import { type ToleranceChain, TOLERANCE_RANGE, milli, stepFor, toleranceCost } from '../../engine/kon/tolerances.ts'
import { RichText } from '../RichText.tsx'
import { K, round } from './shapes.tsx'

// Kosten über der Toleranz als Treppe (M15 Schritt 7), fest und mit Regler; Grenzen und Kosten aus engine/kon/tolerances.ts, von links (grob) nach
// rechts (fein), x-Achse in gleichen Verhältnissen.

const [W, H] = [328, 208]
const [X0, X1, Y0, TOP] = [30, 310, 160, 22]
const SPAN = Math.log(TOLERANCE_RANGE.coarse / TOLERANCE_RANGE.fine)
const xOf = (micro: number) => round(X0 + ((X1 - X0) * Math.log(TOLERANCE_RANGE.coarse / micro)) / SPAN)
const yOf = (cost: number) => round(Y0 - ((Y0 - TOP) * cost) / 5.6)
const plain = (micro: number) => milli(micro).replace('{,}', ',')

function Stairs({ chain, at }: { chain: ToleranceChain; at: number | null }) {
  const active = at === null ? null : stepFor(chain, at)
  return (
    <>
      {chain.steps.map((s, i) => {
        const from = i === 0 ? TOLERANCE_RANGE.coarse : chain.steps[i - 1].limit
        const [x, next] = [xOf(from), xOf(s.limit)]
        const [y, end] = [yOf(s.cost), yOf(s.cost * 1.12)]
        return (
          <g key={s.process} data-step={i} data-active={active === i}>
            <path d={`M${x} ${Y0}V${y}L${next} ${end}V${Y0}Z`} fill={active === i ? K.a : K.metal} fillOpacity={active === i ? 0.55 : 0.8} stroke={K.line} strokeWidth={1.2} strokeLinejoin="round" />
            <text x={(x + next) / 2} y={end - 5} textAnchor="middle" fontSize={11} className="fill-zinc-800">
              {s.process}
            </text>
            <path d={`M${next} ${Y0}v5`} stroke={K.line} strokeWidth={1} />
            <text x={next} y={Y0 + 16} textAnchor="middle" fontSize={10.5} className="fill-zinc-700">
              {plain(s.limit)}
            </text>
          </g>
        )
      })}
      <path d={`M${X0} ${TOP - 8}V${Y0}H${X1 + 6}`} fill="none" stroke={K.line} strokeWidth={1.4} />
      <text x={12} y={(Y0 + TOP) / 2} textAnchor="middle" fontSize={11} transform={`rotate(-90 12 ${(Y0 + TOP) / 2})`} className="fill-zinc-700">
        Kosten je Stück
      </text>
      <text x={X0} y={H - 10} fontSize={11} className="fill-zinc-700">
        grob
      </text>
      <text x={(X0 + X1) / 2} y={H - 10} textAnchor="middle" fontSize={11} className="fill-zinc-700">
        Toleranz in mm
      </text>
      <text x={X1} y={H - 10} textAnchor="end" fontSize={11} className="fill-zinc-700">
        fein
      </text>
      {at !== null && (
        <g data-testid="tolerance-mark">
          <path d={`M${xOf(at)} ${TOP - 6}V${Y0}`} stroke={K.b} strokeWidth={2} strokeDasharray="5 3" />
          <circle cx={xOf(at)} cy={yOf(toleranceCost(chain, at))} r={4.5} fill={K.b} stroke={K.air} strokeWidth={1.4} />
        </g>
      )}
    </>
  )
}

export const ToleranceView = ({ chain, mark, label }: { chain: ToleranceChain; mark: number | null; label: string }) => (
  <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="tolerance-stairs">
    <Stairs chain={chain} at={mark} />
  </svg>
)

const TICKS = 100
export function TolerancePlay({ chain, label }: { chain: ToleranceChain; label: string }) {
  const [tick, setTick] = useState(20)
  const micro = Math.max(TOLERANCE_RANGE.fine, Math.round(TOLERANCE_RANGE.coarse * Math.exp((-SPAN * tick) / TICKS)))
  const i = stepFor(chain, micro)
  const cost = toleranceCost(chain, micro)
  const factor = (Math.round(cost * 10) / 10).toFixed(1).replace('.', ',')
  const ops = chain.steps.slice(0, (i ?? chain.steps.length - 1) + 1).map((s) => s.process)
  return (
    <div data-testid="tolerance-play">
      <ToleranceView chain={chain} mark={micro} label={label} />
      <label className="mt-2 block text-sm text-zinc-700">
        Toleranz von grob bis fein
        <input type="range" min={0} max={TICKS} value={tick} onChange={(e) => setTick(Number(e.target.value))} aria-valuetext={`${plain(micro)} Millimeter`} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} data-testid="tolerance-slider" />
      </label>
      <div className="rounded-lg bg-surface px-3 py-2 text-sm text-zinc-800" data-testid="tolerance-text">
        <RichText text={i === null ? `Toleranz $${milli(micro)}$ mm: Das schafft hier kein Verfahren mehr.` : `Toleranz $${milli(micro)}$ mm: ${ops.join(', dann ')}. Kosten je Stück etwa das $${factor.replace(',', '{,}')}$-Fache vom einfachen ${chain.steps[0].process}.`} />
      </div>
    </div>
  )
}
