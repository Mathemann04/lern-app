import { useEffect, useId, useRef, useState } from 'react'
import { type GraphBuild, type GraphColor, type GraphFigure, type GraphLine, type GraphView, type Pt, type TouchSweep, buildSegments } from '../../engine/analysis/graph.ts'
import { foundAfter, snapSweep, sweepAt } from '../../engine/analysis/touchSweep.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { buildDuration, buildMoment } from './buildTimeline.ts'
import { DerivStack } from './DerivStack.tsx'
import { niceStep, reducedMotion, tickText } from './graphAxes.ts'
import { SweepControls } from './SweepControls.tsx'
import { sweepDuration, sweepMoment } from './sweepTimeline.ts'

// Graphen (M13 Schritt 3b): Achsen, Gitter, Kurven aus den Stützstellen der Engine, Linien, Punkte (hohl = Lücke) und
// Namen als KaTeX darüber. Mehrere Ausschnitte (views): „Hineinzoomen“ fährt sie nacheinander an, die Ausschnitte gehen
// dabei stetig ineinander über (Breite und Höhe auf der Logarithmus-Skala). Teile mit phase k erscheinen ab Ausschnitt k.
// Bei „Bewegung reduzieren“ springt das Bild gleich zum letzten Ausschnitt. „Typischen Fehler zeigen“ blendet rote
// Teile ein (graph.mistake).
// „Kurve aufbauen“ (graph.build, M13 Schritt 5b-3): Die Maße verschwinden, der Ausschnitt wächst auf die Höhe des Aufbaus,
// dann entsteht die Kurve Stufe für Stufe aus cos x bzw. sin x (die Kurven rechnet die Engine, buildSegments), blass
// gestrichelt das Ziel. Bei jeder Stufe hält das Bild mit ihren Hilfslinien, darunter wächst die Liste der Stufen. Zum
// Schluss sind Ausschnitt und Maße wieder wie vorher, die Liste bleibt. Bei „Bewegung reduzieren“ gleich die ganze Liste.
// „Berührstelle ziehen“ (graph.sweep, M13 Schritt 7d): Bis zum ersten Ziehen das fertige Bild. Danach die Tangente an der Stelle
// des Reglers (blaugrün, auf einer Lösung violett) mit dem Abstand zum Punkt; die Tangenten der Lösungen (Teile mit hit) erscheinen
// erst, wenn der Regler auf ihnen stand. „Berührstelle wandern lassen“ fährt alle Stellen ab und hält an jeder Lösung; bei
// „Bewegung reduzieren“ gleich alle gefunden.

const COLORS: Record<GraphColor, string> = {
  a: 'var(--vec-a)',
  b: 'var(--vec-b)',
  r: 'var(--vec-r)',
  c: 'var(--vec-c)',
  muted: 'var(--vec-muted)',
  bad: 'var(--vec-bad)',
}
const W = 320
const H = 220
const STEP_MS = 1300
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)

// Ausschnitt zwischen zwei Ausschnitten: Mitte linear, Breite und Höhe geometrisch
function between(u: GraphView, v: GraphView, p: number): GraphView {
  const mix = (a: number, b: number) => a + (b - a) * p
  const geo = (a: number, b: number) => a * Math.pow(b / a, p)
  const [cx, cy] = [mix((u.x0 + u.x1) / 2, (v.x0 + v.x1) / 2), mix((u.y0 + u.y1) / 2, (v.y0 + v.y1) / 2)]
  const [w, h] = [geo(u.x1 - u.x0, v.x1 - v.x0), geo(u.y1 - u.y0, v.y1 - v.y0)]
  return { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 }
}

function viewAt(views: readonly GraphView[], t: number): GraphView {
  if (views.length === 1 || t <= 0) return views[0]
  const last = views.length - 1
  if (t >= last) return views[last]
  const i = Math.floor(t)
  return between(views[i], views[i + 1], ease(t - i))
}

export function FunctionGraph({ graph }: { graph: GraphFigure }) {
  const last = graph.views.length - 1
  const [t, setT] = useState(0)
  const [showMistake, setShowMistake] = useState(false)
  const build = graph.build
  // Kurve aufbauen: zu welchem Aufbau, vergangene Zeit, solange es läuft, und höchste erreichte Stufe
  const [buildRun, setBuildRun] = useState<{ readonly of: GraphBuild; readonly ms: number | null; readonly reached: number } | null>(null)
  const frame = useRef<number | null>(null)
  const clip = useId()
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])
  // der Stand gehört zu einem Aufbau: Zeigt das Bild einen anderen Graphen (z. B. ein anderes Beispiel der Lernkarte), beginnt
  // es wieder von vorn
  const run = buildRun && buildRun.of === build ? buildRun : null
  const buildMs = run?.ms ?? null
  const reached = run?.reached ?? -1
  // Berührstelle ziehen: Stelle des Reglers, gefundene Lösungen, läuft gerade; null = noch nicht gezogen (fertiges Bild)
  const sweep = graph.sweep
  const [sweepRun, setSweepRun] = useState<{ readonly of: TouchSweep; readonly index: number; readonly found: readonly boolean[]; readonly playing: boolean } | null>(null)
  const swept = sweep && sweepRun && sweepRun.of === sweep ? sweepRun : null

  function stopFrame() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }

  // drag: mit dem Finger oder der Maus gezogen (nicht mit den Pfeiltasten)
  function moveSweep(value: number, drag: boolean) {
    if (!sweep) return
    stopFrame()
    const index = snapSweep(sweep, swept?.index ?? sweep.start, value, drag)
    setSweepRun({ of: sweep, index, found: foundAfter(sweep, swept?.found ?? [], index), playing: false })
  }

  function playSweep() {
    if (!sweep) return
    stopFrame()
    const hits = sweep.hits.map((h) => h.index)
    if (reducedMotion()) {
      setSweepRun({ of: sweep, index: Math.max(...hits), found: hits.map(() => true), playing: false })
      return
    }
    const total = sweepDuration(sweep.frames.length, hits)
    const start = performance.now() + 150
    setSweepRun({ of: sweep, index: 0, found: hits.map(() => false), playing: true })
    const tick = (now: number) => {
      const ms = now - start
      const m = sweepMoment(ms, sweep.frames.length, hits)
      // gefunden ist jede Lösung, an der die Berührstelle schon war (sie hält dort an); am Ende bleibt sie auf der letzten Lösung stehen
      const index = m.done ? Math.max(...hits) : m.index
      setSweepRun((r) => (r && r.of === sweep ? { of: sweep, index, found: hits.map((h, i) => r.found[i] || h <= m.index), playing: !m.done && ms < total } : r))
      frame.current = m.done ? null : requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  function playBuild() {
    if (!build) return
    stopFrame()
    const last = build.stages.length - 1
    setShowMistake(false)
    if (reducedMotion()) {
      setBuildRun({ of: build, ms: null, reached: last })
      return
    }
    const total = buildDuration(build.stages.length)
    const start = performance.now()
    setBuildRun({ of: build, ms: 0, reached: 0 })
    const tick = (now: number) => {
      const ms = now - start
      const done = ms >= total
      setBuildRun((r) => (r && r.of === build ? { of: build, ms: done ? null : ms, reached: done ? last : Math.max(r.reached, buildMoment(ms, build.stages.length).stage) } : r))
      frame.current = done ? null : requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  function toggleMistake() {
    // der Fehler gehört zum fertigen Bild: ein laufender Aufbau springt ans Ende
    if (buildMs !== null && build) {
      stopFrame()
      setBuildRun({ of: build, ms: null, reached: build.stages.length - 1 })
    }
    setShowMistake((v) => !v)
  }

  function play() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (reducedMotion()) {
      setT(last)
      return
    }
    setT(0)
    const start = performance.now() + 200
    const tick = (now: number) => {
      const s = Math.max(0, (now - start) / STEP_MS)
      setT(Math.min(last, s))
      frame.current = s < last ? requestAnimationFrame(tick) : null
    }
    frame.current = requestAnimationFrame(tick)
  }

  const moment = build && buildMs !== null ? buildMoment(buildMs, build.stages.length) : null
  const view = moment && build ? between(graph.views[0], build.view, moment.zoom) : viewAt(graph.views, t)
  const ticks = moment && build ? build.ticks : graph.ticks
  const sx = (x: number) => ((x - view.x0) / (view.x1 - view.x0)) * W
  const sy = (y: number) => H - ((y - view.y0) / (view.y1 - view.y0)) * H
  const shown = (phase?: number) => (phase ?? 0) <= t + 1e-6
  // beim Aufbau nur die Hilfslinien der Stufe, bei der das Bild gerade hält
  const stageMarks = moment && build && moment.holding ? build.stages[moment.stage] : null
  // beim Ziehen der Berührstelle die Lösungen erst, wenn gefunden
  const shownHit = (hit?: number) => hit === undefined || !swept || swept.found[hit] === true
  const lines = moment ? (stageMarks?.lines ?? []) : [...graph.lines.filter((l) => shown(l.phase) && shownHit(l.hit)), ...(showMistake && graph.mistake ? graph.mistake.lines : [])]
  const points = moment ? (stageMarks?.points ?? []) : [...graph.points.filter((p) => shown(p.phase) && shownHit(p.hit)), ...(showMistake && graph.mistake ? graph.mistake.points : [])]
  const sweepState = sweep && swept ? sweepAt(sweep, swept.index, view) : null
  const sweepColor = sweepState && sweepState.hit >= 0 ? COLORS.r : COLORS.c
  const buildCurve = moment && build ? buildSegments(build, moment.t) : null
  const mistakeCurves = !moment && showMistake ? (graph.mistake?.curves ?? []) : []

  // feste Gitterlinien (Graph ablesen, M13 Schritt 5b-1) oder Abstand 1, 2, 5 mal 10^k
  const grid = (() => {
    if (ticks) {
      const xs = ticks.x.map((t) => t.at)
      const ys = ticks.y.map((t) => t.at)
      return { xs, ys, dx: xs.length > 1 ? xs[1] - xs[0] : 1, dy: ys.length > 1 ? ys[1] - ys[0] : 1 }
    }
    const xs: number[] = []
    const ys: number[] = []
    const dx = niceStep(view.x1 - view.x0, 6)
    const dy = niceStep(view.y1 - view.y0, 5)
    for (let x = Math.ceil(view.x0 / dx) * dx; x <= view.x1; x += dx) xs.push(x)
    for (let y = Math.ceil(view.y0 / dy) * dy; y <= view.y1; y += dy) ys.push(y)
    return { xs, ys, dx, dy }
  })()

  const path = (seg: readonly Pt[]) => seg.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(2)} ${sy(y).toFixed(2)}`).join('')
  // Name einer Linie: die erste bei 58 %, die zweite bei 80 % der Breite (sonst lägen sie übereinander), wenn sie dort im Bild ist
  const lineLabel = (l: GraphLine, i: number) => {
    if (!l.label) return null
    if (l.labelAt) return { x: sx(l.labelAt[0]), y: sy(l.labelAt[1]), tex: l.label, color: COLORS[l.color] }
    const [x0, y0] = l.from
    const [x1, y1] = l.to
    const x = l.from[0] === l.to[0] ? x0 : view.x0 + (view.x1 - view.x0) * (0.58 + 0.22 * (i % 2))
    const y = l.from[0] === l.to[0] ? (y0 + y1) / 2 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
    if (y < view.y0 || y > view.y1) return null
    return { x: sx(x), y: sy(y), tex: l.label, color: COLORS[l.color] }
  }
  const labels = [
    ...(moment ? [] : graph.curves).flatMap((c) => {
      if (!c.label) return []
      // Punkt der Kurve bei etwa 92 % der Breite
      const target = view.x0 + (view.x1 - view.x0) * 0.92
      let best: Pt | null = null
      for (const s of c.segments) for (const p of s) if (p[1] >= view.y0 && p[1] <= view.y1 && (!best || Math.abs(p[0] - target) < Math.abs(best[0] - target))) best = p
      return best ? [{ x: sx(best[0]), y: sy(best[1]), tex: c.label, color: COLORS[c.color] }] : []
    }),
    ...lines
      .filter((l) => l.label)
      .map(lineLabel)
      .filter((l): l is NonNullable<typeof l> => l !== null),
    // Name eines Punkts rechts oberhalb (M13 Schritt 7b: Berührpunkte B, der Punkt P bzw. Q, H, T und S)
    ...points.filter((p) => p.label).map((p) => ({ x: sx(p.at[0]) + 11, y: sy(p.at[1]) - 3, tex: p.label!, color: COLORS[p.color] })),
  ]
  const xAxis = view.y0 <= 0 && view.y1 >= 0 ? sy(0) : null
  const yAxis = view.x0 <= 0 && view.x1 >= 0 ? sx(0) : null
  // Zahlen an festen Teilstrichen: unter der x-Achse (mittig), links der y-Achse (rechtsbündig; ganz links: rechts davon)
  const tickLabels = ticks
    ? [
        ...(xAxis === null
          ? []
          : ticks.x.filter((t) => t.latex && sx(t.at) > 10 && sx(t.at) < W - 10).map((t) => ({ key: `x${t.at}`, x: sx(t.at), y: Math.min(H - 14, xAxis + 4), tex: t.latex!, transform: 'translate(-50%, 0)' }))),
        ...(yAxis === null
          ? []
          : ticks.y
              .filter((t) => t.latex && sy(t.at) > 8 && sy(t.at) < H - 8)
              .map((t) => ({ key: `y${t.at}`, x: yAxis < 34 ? yAxis + 4 : yAxis - 4, y: sy(t.at), tex: t.latex!, transform: yAxis < 34 ? 'translate(0, -50%)' : 'translate(-100%, -50%)' }))),
      ]
    : []
  const caption = showMistake && graph.mistake ? graph.mistake.caption : t >= last && graph.zoomedCaption ? graph.zoomedCaption : graph.caption

  const figure = (
    <figure
      className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3"
      data-testid="function-graph"
      data-view={Math.round(t)}
      {...(build ? { 'data-build': moment ? 'run' : reached >= 0 ? 'done' : 'idle', 'data-stage': moment ? moment.stage : reached } : {})}
      {...(sweep ? { 'data-sweep': swept ? (swept.playing ? 'run' : 'on') : 'idle', 'data-found': swept ? swept.found.filter(Boolean).length : 0 } : {})}
    >
      <div className="relative mx-auto w-full max-w-sm" style={{ maxHeight: 'min(260px, 32dvh)', aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" aria-hidden>
          <defs>
            <clipPath id={clip}>
              <rect x="0" y="0" width={W} height={H} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>
            {grid.xs.map((x) => (
              <line key={`gx${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={H} stroke="var(--vec-grid)" strokeWidth="1" />
            ))}
            {grid.ys.map((y) => (
              <line key={`gy${y}`} y1={sy(y)} y2={sy(y)} x1={0} x2={W} stroke="var(--vec-grid)" strokeWidth="1" />
            ))}
            {xAxis !== null && <line x1={0} x2={W} y1={xAxis} y2={xAxis} stroke="var(--vec-axis)" strokeWidth="1.5" />}
            {yAxis !== null && <line y1={0} y2={H} x1={yAxis} x2={yAxis} stroke="var(--vec-axis)" strokeWidth="1.5" />}
            {graph.areas?.map((a, i) => (
              <polygon key={`f${i}`} points={a.points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')} fill={COLORS[a.color]} fillOpacity="0.22" stroke="none" data-area={a.color} />
            ))}
            {mistakeCurves.map((c, i) => c.segments.map((seg, j) => <path key={`m${i}-${j}`} d={path(seg)} fill="none" stroke={COLORS[c.color]} strokeWidth="2.5" strokeLinejoin="round" data-curve="mistake" />))}
            {/* beim Aufbau ist die fertige Kurve das blasse Ziel */}
            {graph.curves.map((c, i) =>
              c.segments.map((seg, j) =>
                buildCurve ? (
                  <path key={`c${i}-${j}`} d={path(seg)} fill="none" stroke={COLORS.muted} strokeOpacity="0.7" strokeWidth="2" strokeDasharray="5 4" data-curve="target" />
                ) : (
                  <path key={`c${i}-${j}`} d={path(seg)} fill="none" stroke={COLORS[c.color]} strokeWidth="2.5" strokeLinejoin="round" data-curve={i} />
                ),
              ),
            )}
            {buildCurve?.map((seg, j) => <path key={`b${j}`} d={path(seg)} fill="none" stroke={COLORS.a} strokeWidth="2.5" strokeLinejoin="round" data-curve="build" />)}
            {lines.map((l, i) => (
              <line
                key={`l${i}`}
                x1={sx(l.from[0])}
                y1={sy(l.from[1])}
                x2={sx(l.to[0])}
                y2={sy(l.to[1])}
                stroke={COLORS[l.color]}
                strokeWidth={l.bar ? 7 : 2}
                strokeOpacity={l.bar ? 0.6 : undefined}
                strokeDasharray={l.dashed ? '6 4' : undefined}
                data-line={l.color}
                data-bar={l.bar ? 'true' : undefined}
              />
            ))}
            {sweepState && (
              <g data-testid="sweep-marks">
                {sweepState.gap && (
                  <line
                    x1={sx(sweepState.gap[0][0])}
                    y1={sy(sweepState.gap[0][1])}
                    x2={sx(sweepState.gap[1][0])}
                    y2={sy(sweepState.gap[1][1])}
                    stroke={COLORS.b}
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    data-sweep="gap"
                  />
                )}
                <line
                  x1={sx(sweepState.tangent[0][0])}
                  y1={sy(sweepState.tangent[0][1])}
                  x2={sx(sweepState.tangent[1][0])}
                  y2={sy(sweepState.tangent[1][1])}
                  stroke={sweepColor}
                  strokeWidth="2.5"
                  data-sweep="tangent"
                  data-hit={sweepState.hit >= 0 ? 'true' : 'false'}
                />
                <circle cx={sx(sweepState.touch[0])} cy={sy(sweepState.touch[1])} r="5" fill={sweepColor} stroke="var(--surface)" strokeWidth="1.5" data-sweep="touch" />
              </g>
            )}
            {points.map((p, i) => (
              <circle key={`p${i}`} cx={sx(p.at[0])} cy={sy(p.at[1])} r="4.5" fill={p.hollow ? 'var(--surface)' : COLORS[p.color]} stroke={COLORS[p.color]} strokeWidth="2" data-point={p.hollow ? 'hollow' : 'full'} data-bar={p.bar ? 'true' : undefined} />
            ))}
          </g>
          {xAxis !== null &&
            !ticks &&
            grid.xs.map((x) =>
              Math.abs(x) < grid.dx / 2 || sx(x) < 16 || sx(x) > W - 16 ? null : (
                <text key={`tx${x}`} x={sx(x)} y={Math.min(H - 3, xAxis + 13)} fontSize="10" textAnchor="middle" fill="var(--vec-axis)">
                  {tickText(x, grid.dx)}
                </text>
              ),
            )}
          {yAxis !== null &&
            !ticks &&
            grid.ys.map((y) =>
              Math.abs(y) < grid.dy / 2 || sy(y) < 8 || sy(y) > H - 8 ? null : (
                <text key={`ty${y}`} x={Math.max(3, yAxis - 4)} y={sy(y) + 3.5} fontSize="10" textAnchor={yAxis - 4 < 20 ? 'start' : 'end'} fill="var(--vec-axis)">
                  {tickText(y, grid.dy)}
                </text>
              ),
            )}
        </svg>
        {tickLabels.map((l) => (
          <span
            key={l.key}
            // Brüche (\tfrac) größer, damit Zähler und Nenner lesbar bleiben
            className={`pointer-events-none absolute whitespace-nowrap rounded bg-surface/80 px-px leading-none ${l.tex.includes('frac') ? 'text-[16px]' : 'text-[13px]'}`}
            data-tick={l.key}
            style={{ left: `${(l.x / W) * 100}%`, top: `${(l.y / H) * 100}%`, transform: l.transform, color: 'var(--vec-axis)' }}
          >
            <Formula tex={l.tex} />
          </span>
        ))}
        {/* Namen der Achsen (seit M10 Schritt 3b-3): rechts über der x-Achse, oben rechts neben der y-Achse */}
        {graph.axisNames && xAxis !== null && (
          <span className="pointer-events-none absolute -translate-x-full -translate-y-full whitespace-nowrap rounded bg-surface/80 px-0.5 text-[13px] leading-none" data-axis="x" style={{ left: `${((W - 3) / W) * 100}%`, top: `${((xAxis - 3) / H) * 100}%`, color: 'var(--vec-axis)' }}>
            <Formula tex={graph.axisNames.x} />
          </span>
        )}
        {graph.axisNames && yAxis !== null && (
          <span className="pointer-events-none absolute whitespace-nowrap rounded bg-surface/80 px-0.5 text-[13px] leading-none" data-axis="y" style={{ left: `${((yAxis + 5) / W) * 100}%`, top: '2%', color: 'var(--vec-axis)' }}>
            <Formula tex={graph.axisNames.y} />
          </span>
        )}
        {labels.map((l, i) => (
          <span
            key={i}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-surface/80 px-0.5 text-sm leading-none"
            data-label
            style={{ left: `${(Math.min(Math.max(l.x, 24), W - 24) / W) * 100}%`, top: `${(Math.max(l.y - 4, 16) / H) * 100}%`, color: l.color }}
          >
            <Formula tex={l.tex} />
          </span>
        ))}
      </div>
      <figcaption className="space-y-2">
        {(last > 0 || graph.mistake || build || sweep) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {build && (
              <button
                type="button"
                onClick={playBuild}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-zinc-300 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]"
              >
                <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                  <path d="M2 1.2v9.6L10.4 6z" fill="currentColor" />
                </svg>
                Kurve aufbauen
              </button>
            )}
            {last > 0 && (
              <button
                type="button"
                onClick={play}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-zinc-300 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]"
              >
                <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                  <path d="M2 1.2v9.6L10.4 6z" fill="currentColor" />
                </svg>
                {graph.playLabel ?? 'Abspielen'}
              </button>
            )}
            {sweep && (
              <button
                type="button"
                onClick={playSweep}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-zinc-300 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]"
              >
                <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                  <path d="M2 1.2v9.6L10.4 6z" fill="currentColor" />
                </svg>
                Berührstelle wandern lassen
              </button>
            )}
            {graph.mistake && (
              <button
                type="button"
                aria-pressed={showMistake}
                onClick={toggleMistake}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)] ${showMistake ? 'border-red-400 text-red-700' : 'border-zinc-300'}`}
              >
                {showMistake ? 'Fehler ausblenden' : 'Typischen Fehler zeigen'}
              </button>
            )}
          </div>
        )}
        {build && reached >= 0 && (
          // die Stufen, so weit der Aufbau gekommen ist; die gerade entstehende hervorgehoben
          <ol className="space-y-1 text-sm text-zinc-700" data-testid="build-steps" aria-live="polite">
            {build.stages.slice(0, reached + 1).map((s, i) => (
              <li key={s.id} data-stage={s.id} className={`rounded-lg px-2 py-1 ${moment && moment.stage === i ? 'bg-accent-100 text-zinc-900' : ''}`}>
                <RichText text={`**${i === 0 ? s.title : `${i}. ${s.title}`}** ${s.text}`} inline />
              </li>
            ))}
          </ol>
        )}
        {sweep && <SweepControls sweep={sweep} index={swept?.index ?? sweep.start} state={sweepState} found={swept?.found ?? null} onMove={moveSweep} />}
        {!moment && <RichText text={caption} className="block text-sm text-zinc-600 text-pretty" inline />}
      </figcaption>
    </figure>
  )
  // f, f′ und f″ untereinander (M13 Schritt 8b-4) als eigenes Bild darunter
  return graph.stack ? (
    <>
      {figure}
      <DerivStack stack={graph.stack} />
    </>
  ) : (
    figure
  )
}
