import { useEffect, useRef, useState } from 'react'
import { COHESION_VIEW, type Grain, cohesionScene, largestBody, sceneAt } from '../../engine/kon/cohesion.ts'
import { COHESION, type MainId, MAIN_GROUPS, mainGroup } from '../../engine/kon/din8580.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { K, round } from './shapes.tsx'

// „Zusammenhalt“ als Teilchenbild (M15 Schritt 7): vorher und nachher nebeneinander, und dasselbe als Ablauf mit Regler. Orte und Bindung der
// Teilchen kommen aus engine/kon/cohesion.ts.

const U = 12
const [W, H] = [(COHESION_VIEW.cols + 1) * U, (COHESION_VIEW.rows + 1) * U]
const FILL = { a: K.model, b: K.core, c: K.solder, hart: K.melt } as const
const px = (v: number) => round((v + 1) * U)

// Verbindungen zwischen Nachbarn, darüber die Teilchen; verändert sich der Werkstoff, tragen sie zusätzlich einen Punkt (nicht nur Farbe)
function Grains({ grains }: { grains: readonly Grain[] }) {
  const held = grains.filter((g) => g.bound)
  const links = held.flatMap((g) => held.filter((o) => (Math.abs(o.x - g.x - 1) < 0.02 && Math.abs(o.y - g.y) < 0.02) || (Math.abs(o.y - g.y - 1) < 0.02 && Math.abs(o.x - g.x) < 0.02)).map((o) => `M${px(g.x)} ${px(g.y)}L${px(o.x)} ${px(o.y)}`))
  return (
    <>
      <path d={links.join('')} stroke={K.line} strokeWidth={2.2} />
      {grains.map((g, i) => (
        <g key={i}>
          <circle cx={px(g.x)} cy={px(g.y)} r={4.6} fill={FILL[g.look]} stroke={K.line} strokeWidth={0.9} />
          {g.look === 'hart' && <circle cx={px(g.x)} cy={px(g.y)} r={1.5} fill={K.line} />}
        </g>
      ))}
    </>
  )
}

export function CohesionView({ main, shape, label }: { main: MainId; shape: number; label: string }) {
  const scene = cohesionScene(main, shape)
  const gap = 26
  return (
    <svg viewBox={`0 0 ${2 * W + gap} ${H + 16}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-cohesion">
      {[scene.before, scene.after].map((grains, i) => (
        <g key={i} transform={`translate(${i * (W + gap)} 0)`}>
          <rect x={0.75} y={0.75} width={W - 1.5} height={H - 1.5} rx={8} fill={K.air} stroke="var(--color-zinc-300)" strokeWidth={1.2} />
          <Grains grains={grains} />
          <text x={W / 2} y={H + 13} textAnchor="middle" fontSize={11} className="fill-zinc-700">
            {i === 0 ? 'vorher' : 'nachher'}
          </text>
        </g>
      ))}
      <path d={`M${W + 5} ${H / 2}h14m-5 -4.5l5 4.5l-5 4.5`} fill="none" stroke={K.line} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const RUN_MS = 2600
const STEPS = 100
const ease = (t: number) => t * t * (3 - 2 * t)

export function CohesionPlay({ start, label }: { start: MainId; label: string }) {
  const [main, setMain] = useState(start)
  const [t, setT] = useState(0)
  const [going, setGoing] = useState(false)
  const frame = useRef<number | null>(null)
  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }
  useEffect(() => stop, [])

  function run() {
    if (going) return
    if (reducedMotion()) return setT(1)
    const began = performance.now()
    const tick = (time: number) => {
      const p = Math.min(1, (time - began) / RUN_MS)
      setT(p)
      setGoing(p < 1)
      frame.current = p < 1 ? requestAnimationFrame(tick) : null
    }
    setT(0)
    setGoing(true)
    frame.current = requestAnimationFrame(tick)
  }
  const jump = (to: number) => {
    stop()
    setGoing(false)
    setT(to)
  }

  const group = mainGroup(main)
  const scene = cohesionScene(main)
  const [before, after] = [largestBody(scene.before), largestBody(scene.after)]
  return (
    <div className="space-y-3" data-testid="cohesion-play" data-main={main} data-state={going ? 'run' : t === 1 ? 'done' : 'idle'}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Hauptgruppe">
        {MAIN_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={g.id === main}
            onClick={() => {
              jump(0)
              setMain(g.id)
            }}
            className={`min-h-11 rounded-xl border px-2 text-sm font-medium text-pretty ${g.id === main ? 'border-accent-700 bg-accent-700 text-on-accent' : 'border-zinc-300 bg-surface hover:border-accent-600'}`}
          >
            {g.no} {g.name}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-80" role="img" aria-label={label}>
        <rect x={0.75} y={0.75} width={W - 1.5} height={H - 1.5} rx={8} fill={K.air} stroke="var(--color-zinc-300)" strokeWidth={1.2} />
        <Grains grains={sceneAt(scene, ease(t))} />
      </svg>
      <label className="relative z-10 block text-sm text-zinc-700">
        Vorher bis nachher
        <input
          type="range"
          min={0}
          max={STEPS}
          step={1}
          value={Math.round(t * STEPS)}
          aria-valuetext={t < 0.02 ? 'vorher' : t > 0.98 ? 'nachher' : 'dazwischen'}
          data-testid="cohesion-time"
          onChange={(e) => jump(Number(e.target.value) / STEPS)}
          className="block min-h-11 w-full"
          style={{ accentColor: 'var(--accent-600)' }}
        />
      </label>
      <button type="button" className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60" onClick={run} disabled={going}>
        Ablaufen lassen
      </button>
      <div className="min-h-28 rounded-xl border-l-4 border-accent-600 bg-surface px-3 py-2 sm:min-h-24" aria-live="polite" data-testid="cohesion-text">
        <p className="font-semibold text-pretty">{group.does}.</p>
        <p className="text-sm text-zinc-700 text-pretty">
          {group.cohesion ? `Der Zusammenhalt ${COHESION[group.cohesion].name}: ` : 'Jedes Teilchen bleibt an seinem Platz: '}
          {`Im größten Stück hängen vorher ${before === 0 ? 'keine' : before} Teilchen zusammen, nachher ${after}.`}
        </p>
      </div>
    </div>
  )
}
