import { useEffect, useRef, useState } from 'react'
import type { ForceFigure } from '../../engine/wk/figures.ts'
import { type AxisScale, FORCE_PLOT, type PlotXy, forceLayout } from '../../engine/wk/specimen.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { RichText } from '../RichText.tsx'

// Kraft und Verlängerung verschiedener Proben aus demselben Werkstoff (M5 Schritt 4b-1, Bild „wk-kv:…“ in engine/wk/figures.ts):
// je Probe die Kurve F über ΔL bis zur Höchstkraft, Probe A in --vec-b, B in --vec-a, C in --vec-r. „Spannung und Dehnung“ rechnet
// um (σ = F/S₀, ε = ΔL/L₀): Die Kurven gleiten in 1,2 s aufeinander, dann liegt nur noch eine σ-ε-Kurve da (B gestrichelt, C gepunktet
// wie in der Liste darunter, damit man sieht, dass sie sich decken). „Kraft und Verlängerung“ zurück. Bei „Bewegung reduzieren“ ohne Gleiten. Lage aller
// Punkte rechnet forceLayout (engine/wk/specimen.ts).

const { width: W, height: H, x0: X0, x1: X1, y0: Y0, y1: Y1 } = FORCE_PLOT
const DURATION = 1200
const COLORS = ['var(--vec-b)', 'var(--vec-a)', 'var(--vec-r)']
const DASHES = [undefined, '7 4', '2.5 3.5']
const BUTTON = 'inline-flex min-h-11 items-center rounded-xl border-2 px-3 text-sm font-medium'

const de = (x: number) => String(Math.round(x * 1000) / 1000).replace('.', ',')
const steps = (a: AxisScale) => Array.from({ length: Math.round(a.max / a.step) + 1 }, (_, i) => Math.round(i * a.step * 1e6) / 1e6)
const mix = (a: PlotXy, b: PlotXy, t: number): PlotXy => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

function Axes({ x, y, xName, yName, opacity }: { x: AxisScale; y: AxisScale; xName: string; yName: string; opacity: number }) {
  if (opacity <= 0.01) return null
  const px = (v: number) => X0 + (v / x.max) * (X1 - X0)
  const py = (v: number) => Y1 - (v / y.max) * (Y1 - Y0)
  const xs = steps(x)
  const every = xs.length > 8 ? 2 : 1
  return (
    <g opacity={opacity} className="fill-zinc-600">
      {xs.map((t, i) => (
        <g key={`x${t}`}>
          <line x1={px(t)} x2={px(t)} y1={Y1} y2={Y1 + 4} stroke="var(--vec-axis)" strokeWidth={1.1} />
          {i % every === 0 && (
            <text x={px(t)} y={Y1 + 16} fontSize={10.5} textAnchor="middle">
              {de(t)}
            </text>
          )}
        </g>
      ))}
      {steps(y).map((t) => (
        <g key={`y${t}`}>
          <line x1={X0 - 4} x2={X0} y1={py(t)} y2={py(t)} stroke="var(--vec-axis)" strokeWidth={1.1} />
          <text x={X0 - 6} y={py(t) + 3.5} fontSize={10.5} textAnchor="end">
            {de(t)}
          </text>
        </g>
      ))}
      <text x={X0 + 8} y={12} fontSize={11.5} className="fill-zinc-700">
        {yName}
      </text>
      <text x={X1 + 8} y={Y1 + 32} fontSize={11.5} textAnchor="end" className="fill-zinc-700">
        {xName}
      </text>
    </g>
  )
}

export function ForceChartView({ figure }: { figure: ForceFigure }) {
  // 0: Kraft und Verlängerung, 1: Spannung und Dehnung
  const [t, setT] = useState(0)
  const [target, setTarget] = useState<0 | 1>(0)
  const frame = useRef<number | null>(null)
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])
  const layout = forceLayout(figure.spec, figure.probes, figure.mark)
  const go = (to: 0 | 1) => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    setTarget(to)
    if (reducedMotion()) {
      setT(to)
      return
    }
    const from = t
    const start = performance.now()
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION)
      setT(from + (to - from) * ease(p))
      frame.current = p < 1 ? requestAnimationFrame(step) : null
    }
    frame.current = requestAnimationFrame(step)
  }
  const done = t === target
  const view = done ? (target === 1 ? 'spannung' : 'kraft') : 'wechsel'
  const several = figure.probes.length > 1
  return (
    <div className="space-y-2" data-testid="force-figure" data-view={view} data-probes={figure.probes.length}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md">
        <line x1={X0} x2={X1 + 6} y1={Y1} y2={Y1} stroke="var(--vec-axis)" strokeWidth={1.2} />
        <line x1={X0} x2={X0} y1={Y1} y2={Y0 - 8} stroke="var(--vec-axis)" strokeWidth={1.2} />
        <path d={`M${X1 + 11} ${Y1} l-6 -3.5 v7 Z`} fill="var(--vec-axis)" />
        <path d={`M${X0} ${Y0 - 13} l-3.5 6 h7 Z`} fill="var(--vec-axis)" />
        <Axes x={layout.force.x} y={layout.force.y} xName="ΔL in mm" yName="F in kN" opacity={1 - 2 * t} />
        <Axes x={layout.strain.x} y={layout.strain.y} xName="ε in %" yName="σ in N/mm²" opacity={2 * t - 1} />
        {layout.curves.map((c, i) => {
          const pts = c.force.map((p, k) => mix(p, c.strain[k], t))
          const end = pts[pts.length - 1]
          const mark = c.mark ? mix(c.mark.force, c.mark.strain, t) : null
          return (
            <g key={figure.probes[i].name} data-probe={figure.probes[i].name}>
              <polyline
                points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                fill="none"
                stroke={COLORS[i]}
                strokeWidth={i === 0 ? 2.6 : 2.2}
                strokeDasharray={DASHES[i]}
                strokeLinejoin="round"
                data-curve={figure.probes[i].name}
              />
              {mark && <circle cx={mark.x} cy={mark.y} r={3.4} fill="var(--surface)" stroke={COLORS[i]} strokeWidth={2} data-mark={figure.probes[i].name} />}
              {(t < 0.5 || i === 0) && (
                <text x={end.x + 6} y={end.y - 6} fontSize={12} fontWeight={700} fill={COLORS[i]} textAnchor="start" data-name={figure.probes[i].name}>
                  {t < 0.5 ? figure.probes[i].name : figure.probes.map((p) => p.name).join(', ')}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <div className="flex flex-wrap gap-2 px-1" role="group" aria-label="Ansicht">
        <button type="button" aria-pressed={target === 0} onClick={() => go(0)} className={`${BUTTON} ${target === 0 ? 'border-accent-600 bg-raised' : 'border-zinc-300'}`} data-testid="force-view-force">
          Kraft und Verlängerung
        </button>
        <button type="button" aria-pressed={target === 1} onClick={() => go(1)} className={`${BUTTON} ${target === 1 ? 'border-accent-600 bg-raised' : 'border-zinc-300'}`} data-testid="force-view-strain">
          Spannung und Dehnung
        </button>
      </div>
      <ul className="space-y-0.5 px-1 text-sm text-zinc-700" aria-label="Proben">
        {figure.probes.map((p, i) => (
          <li key={p.name} className="flex items-baseline gap-2">
            <svg width="22" height="10" aria-hidden className="shrink-0">
              <line x1="1" x2="21" y1="5" y2="5" stroke={COLORS[i]} strokeWidth={2.4} strokeDasharray={DASHES[i]} />
            </svg>
            <span>
              <span className="font-semibold">Probe {p.name}:</span> <RichText text={p.label} inline />
            </span>
          </li>
        ))}
      </ul>
      {view === 'spannung' && (
        <p className="px-1 text-sm text-zinc-700 text-pretty" data-testid="force-same">
          {several
            ? 'Als Spannung und Dehnung liegen alle Proben auf derselben Kurve: Sie hängt nur vom Werkstoff ab, nicht von der Probe.'
            : 'Als Spannung und Dehnung ist es die σ-ε-Kurve des Werkstoffs; jede andere Probe aus ihm läge genau darauf.'}
        </p>
      )}
    </div>
  )
}
