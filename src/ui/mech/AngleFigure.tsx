import { useEffect, useMemo, useRef, useState } from 'react'
import { type AngleSweep, SWEEP_STEP, sweepAt, sweepCurve, sweepLimit } from '../../engine/mech/ausnahmeScene.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { StaticsFigure } from '../draw/StaticsFigure.tsx'
import { reducedMotion, tickText } from '../draw/graphAxes.ts'

// Bild „Stütze drehen“ (M11 Schritt 3c-3, Ausnahmewinkel): Der Regler dreht die Stütze (oder die Gleitfläche des Loslagers), das
// Tragwerk dreht mit, darunter läuft ein Punkt auf der Kurve der Stützkraft über dem Winkel. Bei φ₀ läuft sie aus dem Bild: Dort ist
// die Determinante null. „Zum Ausnahmewinkel drehen“ fährt dorthin; mit „Bewegung reduzieren“ sofort. Alle Werte rechnet die Engine
// (sweepAt, sweepCurve).

const RUN_MS = 2200
const W = 320
const H = 178
const LEFT = 34
const RIGHT = 12
const TOP = 28
const BOTTOM = 22

function ForceCurve({ sweep, deg, force }: { sweep: AngleSweep; deg: number; force: number | null }) {
  const { branches, limit, lo, hi } = useMemo(() => {
    const branches = sweepCurve(sweep)
    const limit = sweepLimit(sweep)
    const values = branches.flat().map(([, f]) => f)
    return { branches, limit, lo: values.some((v) => v < 0) ? -limit : 0, hi: values.some((v) => v > 0) ? limit : 0 }
  }, [sweep])
  const X = (d: number) => LEFT + ((W - LEFT - RIGHT) * d) / 90
  const Y = (f: number) => TOP + ((H - TOP - BOTTOM) * (hi - f)) / (hi - lo)
  const r = (v: number) => Math.round(v * 10) / 10
  const ys = [-limit, -limit / 2, 0, limit / 2, limit].filter((v) => v >= lo && v <= hi)
  const out = force !== null && Math.abs(force) > limit
  const at0 = X(sweep.angle.deg)
  return (
    <div className="relative mx-auto w-full max-w-[400px]" data-testid="angle-curve" role="img" aria-label="Stützkraft über dem Winkel: Beim Ausnahmewinkel läuft die Kurve aus dem Bild">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" aria-hidden>
        {ys.map((v) => (
          <g key={`y${v}`}>
            <line x1={LEFT} x2={W - RIGHT} y1={r(Y(v))} y2={r(Y(v))} stroke={v === 0 ? 'var(--vec-axis)' : 'var(--vec-grid)'} strokeWidth={v === 0 ? 1.2 : 1} />
            <text x={LEFT - 5} y={r(Y(v) + 3.5)} fontSize="10" textAnchor="end" fill="var(--vec-axis)">
              {tickText(v, Number.isInteger(v) ? 1 : 0.1)}
            </text>
          </g>
        ))}
        {[0, 30, 60, 90].map((d) => (
          <g key={`x${d}`}>
            <line x1={r(X(d))} x2={r(X(d))} y1={TOP} y2={H - BOTTOM} stroke="var(--vec-grid)" strokeWidth={1} />
            <text x={r(X(d))} y={H - 8} fontSize="10" textAnchor="middle" fill="var(--vec-axis)">
              {d}°
            </text>
          </g>
        ))}
        <line x1={r(at0)} x2={r(at0)} y1={TOP} y2={H - BOTTOM} stroke="var(--vec-bad)" strokeWidth={1.5} strokeDasharray="5 4" data-line="exception" />
        {branches.map((b, i) => (
          <polyline key={`b${i}`} points={b.map(([d, f]) => `${r(X(d))},${r(Y(f))}`).join(' ')} fill="none" stroke="var(--vec-a)" strokeWidth={2.4} strokeLinejoin="round" data-curve="" />
        ))}
        {force !== null && !out && <circle cx={r(X(deg))} cy={r(Y(force))} r={5} fill="var(--vec-a)" stroke="var(--color-surface)" strokeWidth={2} data-point="" />}
        {/* über den Rand hinaus: Pfeil am Rand statt Punkt */}
        {force !== null && out && (
          <path d={force > 0 ? `M ${r(X(deg))} ${TOP - 9} l 6 9 l -12 0 z` : `M ${r(X(deg))} ${H - BOTTOM + 9} l 6 -9 l -12 0 z`} fill="var(--vec-a)" data-point="out" />
        )}
      </svg>
      <span className="pointer-events-none absolute left-1 top-0 text-xs text-zinc-700">
        <Formula tex={`${sweep.name}\\ \\text{in}\\ ${sweep.unit}`} />
      </span>
      <span className="pointer-events-none absolute top-0 -translate-x-1/2 text-xs text-zinc-700" style={{ left: `${(Math.min(at0, W - 14) / W) * 100}%` }}>
        <Formula tex="\varphi_0" />
      </span>
    </div>
  )
}

export function AngleFigure({ sweep }: { sweep: AngleSweep }) {
  const [raw, setRaw] = useState(sweep.start)
  const [running, setRunning] = useState(false)
  // ein neues Bild (andere Aufgabe) beginnt wieder beim Winkel der Aufgabe
  const [shownFor, setShownFor] = useState(sweep)
  if (shownFor !== sweep) {
    setShownFor(sweep)
    setRaw(sweep.start)
    setRunning(false)
  }
  const frame = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
    },
    [sweep],
  )
  function stop() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    setRunning(false)
  }
  const goal = sweep.angle.deg
  function run() {
    stop()
    if (reducedMotion()) {
      setRaw(goal)
      return
    }
    // steht die Stütze schon dort, noch einmal vom Winkel der Aufgabe aus
    const from = Math.abs(raw - goal) < 1 ? sweep.start : raw
    const start = performance.now()
    setRaw(from)
    setRunning(true)
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / RUN_MS))
      setRaw(p < 1 ? from + (1 - (1 - p) ** 2) * (goal - from) : goal)
      if (p < 1) frame.current = requestAnimationFrame(tick)
      else {
        frame.current = null
        setRunning(false)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }
  const state = useMemo(() => sweepAt(sweep, raw), [sweep, raw])
  const strut = sweep.scene.rot.kind === 'pendel'
  return (
    <figure
      className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3"
      data-testid="angle-figure"
      data-deg={Math.round(state.deg * 10) / 10}
      data-hit={state.hit ? 'true' : 'false'}
      data-running={running ? 'true' : 'false'}
    >
      <StaticsFigure figure={state.figure} />
      <ForceCurve sweep={sweep} deg={state.deg} force={state.force} />
      <div className="text-center" data-testid="angle-readout">
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-1">
          {state.lines.map((line) => (
            <Formula key={line} tex={line} />
          ))}
        </div>
        <RichText text={state.words} className={`min-h-10 text-sm ${state.hit ? 'font-medium text-red-700' : 'text-zinc-700'}`} />
      </div>
      <button type="button" onClick={() => (running ? stop() : run())} className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700">
        {running ? 'Anhalten' : 'Zum Ausnahmewinkel drehen'}
      </button>
      <label className="relative z-10 block text-sm text-zinc-600">
        {strut ? 'Stütze drehen' : 'Gleitfläche neigen'}
        <input
          type="range"
          min={0}
          max={90}
          step={SWEEP_STEP}
          value={Math.round(state.deg / SWEEP_STEP) * SWEEP_STEP}
          aria-valuetext={`${(Math.round(state.deg * 10) / 10).toString().replace('.', ',')} Grad`}
          data-testid="angle-slider"
          onChange={(e) => {
            stop()
            setRaw(Number(e.target.value))
          }}
          className="mt-1 block min-h-11 w-full accent-[var(--vec-a)]"
        />
      </label>
    </figure>
  )
}
