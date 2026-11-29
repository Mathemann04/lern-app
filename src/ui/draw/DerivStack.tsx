import { useEffect, useId, useRef, useState } from 'react'
import { type StackState, snapStack, stackAt } from '../../engine/analysis/derivStack.ts'
import { decimalLatex } from '../../engine/analysis/touchSweep.ts'
import type { DerivStack as Stack, GraphColor, Pt, StackGuide } from '../../engine/analysis/graph.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { niceStep, reducedMotion, tickText } from './graphAxes.ts'
import { sweepDuration, sweepMoment } from './sweepTimeline.ts'

// Bild „f, f′ und f″ untereinander“ (M13 Schritt 8b-4) unter dem Ergebnisbild der Kurvendiskussion (FunctionGraph.tsx, graph.stack):
// oben f, darunter f′ und f″ mit derselben x-Richtung. f′ und f″ blau über der Achse, orange darunter (zart getönt bis zur Achse).
// Gestrichelt von den Hoch-, Tief- und Sattelpunkten (violett) und den Wendepunkten (blaugrün) hinunter. Der Regler „Stelle x“
// schiebt eine senkrechte Linie durch alle Bilder: oben die kurze Tangente, in f′ und f″ der Wert an der Stelle, darunter ein Satz
// (analysis/derivStack.ts). „Stelle wandern lassen“ fährt alle Stellen ab und hält an jeder besonderen Stelle; bei „Bewegung
// reduzieren“ springt der Knopf zur nächsten besonderen Stelle. Die Oberfläche rechnet nichts selbst.

const COLORS: Record<GraphColor, string> = {
  a: 'var(--vec-a)',
  b: 'var(--vec-b)',
  r: 'var(--vec-r)',
  c: 'var(--vec-c)',
  muted: 'var(--vec-muted)',
  bad: 'var(--vec-bad)',
}
// Farbe der Kurve f (in beiden Designs dunkel bzw. hell wie Text)
const INK = 'var(--color-zinc-700)'
const W = 320
const HEIGHTS = { f: 130, d1: 90, d2: 90 } as const
const GAP = 12
// Platz für die Zahlen der x-Achse unter dem letzten Bild
const BOTTOM = 16
const signColor = (s: number) => (s > 0 ? COLORS.a : s < 0 ? COLORS.b : INK)
const GUIDE_COLOR: Record<StackGuide['kind'], string> = { extremum: COLORS.r, saddle: COLORS.r, inflection: COLORS.c }

export function DerivStack({ stack }: { stack: Stack }) {
  const clip = useId()
  const frame = useRef<number | null>(null)
  const dragging = useRef(false)
  // Stelle des Reglers, läuft gerade; null = noch nicht gezogen (Bild ohne senkrechte Linie)
  const [run, setRun] = useState<{ readonly of: Stack; readonly index: number; readonly playing: boolean } | null>(null)
  const cur = run && run.of === stack ? run : null
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])
  function stopFrame() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }

  function move(value: number, drag: boolean) {
    stopFrame()
    setRun({ of: stack, index: snapStack(stack, cur?.index ?? 0, value, drag), playing: false })
  }

  function play() {
    stopFrame()
    const hits = stack.specials.map((s) => s.index)
    if (reducedMotion()) {
      // ohne Bewegung: zur nächsten besonderen Stelle (nach der letzten wieder zur ersten)
      const next = hits.find((h) => h > (cur?.index ?? -1)) ?? hits[0] ?? 0
      setRun({ of: stack, index: next, playing: false })
      return
    }
    const total = sweepDuration(stack.frames.length, hits)
    const start = performance.now() + 150
    setRun({ of: stack, index: 0, playing: true })
    const tick = (now: number) => {
      const ms = now - start
      const m = sweepMoment(ms, stack.frames.length, hits)
      setRun((r) => (r && r.of === stack ? { of: stack, index: m.index, playing: !m.done && ms < total } : r))
      frame.current = m.done ? null : requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  // Lage der Bilder untereinander
  const tops: number[] = []
  let y = 0
  for (const p of stack.panels) {
    tops.push(y)
    y += HEIGHTS[p.kind] + GAP
  }
  const H = y - GAP + BOTTOM
  const sx = (x: number) => ((x - stack.x0) / (stack.x1 - stack.x0)) * W
  const sy = (k: number, v: number) => {
    const p = stack.panels[k]
    return tops[k] + HEIGHTS[p.kind] - ((v - p.y0) / (p.y1 - p.y0)) * HEIGHTS[p.kind]
  }
  const dx = niceStep(stack.x1 - stack.x0, 6)
  const xs: number[] = []
  for (let x = Math.ceil(stack.x0 / dx) * dx; x <= stack.x1; x += dx) xs.push(x)
  const yAxis = stack.x0 <= 0 && stack.x1 >= 0 ? sx(0) : null
  const path = (k: number, seg: readonly Pt[]) => seg.map(([x, v], i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(2)} ${sy(k, v).toFixed(2)}`).join('')
  // Fläche zwischen Kurve und Achse
  const area = (k: number, seg: readonly Pt[]) => `${path(k, seg)}L${sx(seg[seg.length - 1][0]).toFixed(2)} ${sy(k, 0).toFixed(2)}L${sx(seg[0][0]).toFixed(2)} ${sy(k, 0).toFixed(2)}Z`
  const state: StackState | null = cur ? stackAt(stack, cur.index) : null
  const markColor = state?.special ? GUIDE_COLOR[state.special.kind] : 'var(--color-zinc-500)'

  const labels = [
    ...stack.panels.map((p, k) => ({ key: `n${k}`, x: 6, y: tops[k] + 4, tex: p.name, color: INK, name: true })),
    ...stack.panels.flatMap((p, k) => p.points.filter((q) => q.label).map((q, i) => ({ key: `p${k}-${i}`, x: sx(q.at[0]) + 11, y: sy(k, q.at[1]) - 3, tex: q.label!, color: COLORS[q.color], name: false }))),
  ]
  const spoken = state ? decimalLatex(state.frame.x).replace('{,}', ',').replace('-', 'minus ') : ''

  return (
    <figure
      className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3"
      data-testid="deriv-stack"
      data-panels={stack.panels.map((p) => p.kind).join(' ')}
      data-state={cur ? (cur.playing ? 'run' : 'on') : 'idle'}
    >
      <div className="relative mx-auto w-full max-w-sm" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" aria-hidden>
          <defs>
            {stack.panels.map((p, k) => (
              <clipPath key={k} id={`${clip}-${k}`}>
                <rect x="0" y={tops[k]} width={W} height={HEIGHTS[p.kind]} />
              </clipPath>
            ))}
          </defs>
          {/* gestrichelte Linien von oben bis zum Bild guide.to (unter allem anderen) */}
          {stack.guides.map((g, i) => (
            <line
              key={`g${i}`}
              x1={sx(g.x)}
              x2={sx(g.x)}
              y1={0}
              y2={tops[g.to] + HEIGHTS[stack.panels[g.to].kind]}
              stroke={GUIDE_COLOR[g.kind]}
              strokeWidth="1.5"
              strokeDasharray="5 4"
              data-guide={g.kind}
              data-to={stack.panels[g.to].kind}
            />
          ))}
          {stack.panels.map((p, k) => {
            const h = HEIGHTS[p.kind]
            const dy = niceStep(p.y1 - p.y0, 3)
            const ys: number[] = []
            for (let v = Math.ceil(p.y0 / dy) * dy; v <= p.y1; v += dy) ys.push(v)
            const axis = sy(k, 0)
            return (
              <g key={p.kind} data-panel={p.kind}>
                <rect x="0" y={tops[k]} width={W} height={h} fill="none" stroke="var(--vec-grid)" strokeWidth="1" />
                <g clipPath={`url(#${clip}-${k})`}>
                  {xs.map((x) => (
                    <line key={`gx${x}`} x1={sx(x)} x2={sx(x)} y1={tops[k]} y2={tops[k] + h} stroke="var(--vec-grid)" strokeWidth="1" />
                  ))}
                  {ys.map((v) => (
                    <line key={`gy${v}`} x1={0} x2={W} y1={sy(k, v)} y2={sy(k, v)} stroke="var(--vec-grid)" strokeWidth="1" />
                  ))}
                  {p.y0 <= 0 && p.y1 >= 0 && <line x1={0} x2={W} y1={axis} y2={axis} stroke="var(--vec-axis)" strokeWidth="1.5" />}
                  {yAxis !== null && <line x1={yAxis} x2={yAxis} y1={tops[k]} y2={tops[k] + h} stroke="var(--vec-axis)" strokeWidth="1.5" />}
                  {stack.poles.map((x) => (
                    <line key={`pole${x}`} x1={sx(x)} x2={sx(x)} y1={tops[k]} y2={tops[k] + h} stroke={COLORS.muted} strokeWidth="1.5" strokeDasharray="6 4" data-pole={x} />
                  ))}
                  {p.pieces.map((piece, i) =>
                    piece.segments.map((seg, j) => (
                      <g key={`c${i}-${j}`}>
                        {piece.sign !== 0 && <path d={area(k, seg)} fill={signColor(piece.sign)} fillOpacity="0.13" stroke="none" />}
                        <path d={path(k, seg)} fill="none" stroke={signColor(piece.sign)} strokeWidth="2.5" strokeLinejoin="round" data-curve={p.kind} data-sign={piece.sign} />
                      </g>
                    )),
                  )}
                  {p.points.map((q, i) => (
                    <circle key={`p${i}`} cx={sx(q.at[0])} cy={sy(k, q.at[1])} r="4.5" fill={COLORS[q.color]} stroke="var(--surface)" strokeWidth="1.5" data-point={q.label ?? q.color} data-at={q.at[0]} />
                  ))}
                  {state && (
                    <g data-testid={`stack-mark-${p.kind}`}>
                      {k === 0 && (
                        <line
                          x1={sx(state.tangent[0][0])}
                          y1={sy(0, state.tangent[0][1])}
                          x2={sx(state.tangent[1][0])}
                          y2={sy(0, state.tangent[1][1])}
                          stroke={state.special ? markColor : signColor(Math.abs(state.frame.v[1]) < 1e-9 ? 0 : state.frame.v[1])}
                          strokeWidth="2.5"
                          data-mark="tangent"
                        />
                      )}
                      {Number.isFinite(state.frame.v[k]) && (
                        <circle
                          cx={sx(state.frame.x)}
                          cy={sy(k, state.frame.v[k])}
                          r="5"
                          fill={state.special ? markColor : k === 0 ? INK : signColor(state.frame.v[k])}
                          stroke="var(--surface)"
                          strokeWidth="1.5"
                          data-mark="value"
                        />
                      )}
                    </g>
                  )}
                </g>
                {/* Zahlen der y-Achse links (bei ln liegt die Achse am linken Rand: rechts daneben), nicht oben unter dem Namen des Bilds */}
                {ys.map((v) =>
                  Math.abs(v) < dy / 2 || sy(k, v) < tops[k] + 20 || sy(k, v) > tops[k] + h - 6 ? null : (
                    <text key={`ty${v}`} x={yAxis !== null && yAxis > 24 ? yAxis - 4 : (yAxis ?? 0) + 4} y={sy(k, v) + 3.5} fontSize="9" textAnchor={yAxis !== null && yAxis > 24 ? 'end' : 'start'} fill="var(--vec-axis)">
                      {tickText(v, dy)}
                    </text>
                  ),
                )}
              </g>
            )
          })}
          {state && (
            // senkrechte Linie durch alle Bilder
            <line x1={sx(state.frame.x)} x2={sx(state.frame.x)} y1={0} y2={H - BOTTOM} stroke={markColor} strokeWidth="1.5" data-testid="stack-line" data-x={state.frame.x} />
          )}
          {xs.map((x) =>
            Math.abs(x) < dx / 2 || sx(x) < 10 || sx(x) > W - 10 ? null : (
              <text key={`tx${x}`} x={sx(x)} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--vec-axis)">
                {tickText(x, dx)}
              </text>
            ),
          )}
        </svg>
        {labels.map((l) => (
          <span
            key={l.key}
            className={`pointer-events-none absolute whitespace-nowrap rounded bg-surface/80 px-0.5 leading-none ${l.name ? 'text-sm font-medium' : '-translate-x-1/2 -translate-y-full text-sm'}`}
            data-label={l.name ? 'panel' : 'point'}
            style={{ left: `${(Math.min(Math.max(l.x, l.name ? 0 : 24), W - 24) / W) * 100}%`, top: `${(Math.max(l.y - (l.name ? 0 : 4), 0) / H) * 100}%`, color: l.color }}
          >
            <Formula tex={l.tex} />
          </span>
        ))}
      </div>
      <figcaption className="space-y-2">
        {stack.specials.length > 0 && (
          <button
            type="button"
            onClick={play}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-zinc-300 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]"
          >
            <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
              <path d="M2 1.2v9.6L10.4 6z" fill="currentColor" />
            </svg>
            Stelle wandern lassen
          </button>
        )}
        {/* über dem Satz darunter: KaTeX ragt mit unsichtbaren Teilen nach oben und fing sonst die Finger ab (wie bei SweepControls) */}
        <label className="relative z-10 flex min-h-11 items-center gap-3">
          <span className="shrink-0 text-sm text-zinc-600">Stelle</span>
          <input
            type="range"
            min={0}
            max={stack.frames.length - 1}
            step={1}
            value={cur?.index ?? 0}
            onChange={(e) => move(Number(e.target.value), dragging.current)}
            onPointerDown={() => {
              dragging.current = true
            }}
            onPointerUp={() => {
              dragging.current = false
            }}
            onPointerCancel={() => {
              dragging.current = false
            }}
            onBlur={() => {
              dragging.current = false
            }}
            className="h-11 w-full accent-[var(--vec-c)]"
            aria-label="Stelle x"
            aria-valuetext={state ? `x gleich ${spoken}${state.special ? `, ${state.special.kind === 'inflection' ? 'Wendepunkt' : 'Hoch-, Tief- oder Sattelpunkt'}` : ''}` : undefined}
            data-testid="stack-slider"
          />
        </label>
        <div className="min-h-10 text-sm text-zinc-700" data-testid="stack-readout" data-special={state?.special ? state.special.name : 'none'}>
          <RichText text={state ? state.text : stack.intro} />
        </div>
        <RichText text={stack.caption} className="block text-sm text-zinc-600 text-pretty" inline />
      </figcaption>
    </figure>
  )
}
