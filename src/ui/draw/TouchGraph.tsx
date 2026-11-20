import { type PointerEvent, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Pt } from '../../engine/analysis/graph.ts'
import { type TouchInput, nearestIndex, snapIndex, touchDuration, touchFigure, touchHint, touchMoment } from '../../engine/curve/touchDrag.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { decimal, gridLines, niceStep, reducedMotion, spoken, tickText, unbroken } from './graphAxes.ts'

// Bild „Berührstelle ziehen“ (M13 Schritt 7d, Tangente durch einen Punkt außerhalb): Graph von f (blau), P (orange) und die
// Tangente an der Stelle u (violett) mit ihrem Berührpunkt B. B lässt sich im Bild ziehen (rastet an einer Berührstelle ein)
// oder mit dem Regler schieben; die Tangente dreht sich mit. Gestrichelt (orange) senkrecht über bzw. unter P: wie weit sie P
// verfehlt. Trifft sie P, wird sie blaugrün und bleibt als gefundene Tangente stehen. „Abfahren“ fährt u von links nach rechts
// und hält an jeder Berührstelle (bei „Bewegung reduzieren“ gleich alle gefunden). Die Spur rechnet engine/curve/touchDrag.ts.

const W = 320
const H = 240
const COLOR = { f: 'var(--vec-a)', p: 'var(--vec-b)', t: 'var(--vec-r)', hit: 'var(--vec-c)', muted: 'var(--vec-muted)', bad: 'var(--vec-bad)' }
const NUMBER_WORDS = ['null', 'eine', 'zwei', 'drei', 'vier']
const BUTTON = 'inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]'

// je Bild ein eigener Stand: ein anderes Bild (z. B. ein anderes Beispiel der Lernkarte) beginnt wieder von vorn
const keys = new WeakMap<TouchInput, number>()
let nextKey = 0

export function TouchGraph({ input }: { input: TouchInput }) {
  let key = keys.get(input)
  if (key === undefined) {
    key = ++nextKey
    keys.set(input, key)
  }
  return <TouchGraphOf key={key} input={input} />
}

function TouchGraphOf({ input }: { input: TouchInput }) {
  const fig = useMemo(() => touchFigure(input), [input])
  const { track, hits } = fig
  const last = track.length - 1
  const [index, setIndex] = useState(fig.start)
  const [found, setFound] = useState<readonly number[]>([])
  const [running, setRunning] = useState(false)
  const [showMistake, setShowMistake] = useState(false)
  const frame = useRef<number | null>(null)
  const dragging = useRef(false)
  const svg = useRef<SVGSVGElement>(null)
  const clip = useId()
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [],
  )

  const { view, p, tangents } = input
  const sx = (x: number) => ((x - view.x0) / (view.x1 - view.x0)) * W
  const sy = (y: number) => H - ((y - view.y0) / (view.y1 - view.y0)) * H
  const path = (seg: readonly Pt[]) => seg.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(2)} ${sy(y).toFixed(2)}`).join('')

  function stop() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    setRunning(false)
  }
  // an die Stelle i; ist sie eine Berührstelle, ist ihre Tangente gefunden
  function moveTo(i: number) {
    const at = Math.min(Math.max(0, i), last)
    setIndex(at)
    const hit = track[at].hit
    if (hit !== null) setFound((f) => (f.includes(hit) ? f : [...f, hit]))
  }
  function play() {
    stop()
    setShowMistake(false)
    if (reducedMotion()) {
      setFound(tangents.map((_, k) => k))
      setIndex(hits.length > 0 ? Math.max(...hits) : fig.start)
      return
    }
    setRunning(true)
    const t0 = performance.now()
    const total = touchDuration(fig)
    const tick = (now: number) => {
      const ms = now - t0
      moveTo(touchMoment(fig, ms))
      if (ms < total) frame.current = requestAnimationFrame(tick)
      else {
        frame.current = null
        setRunning(false)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }
  // Ziehen im Bild: die Lage des Fingers in x bestimmt u (Koordinaten des Bilds über die Matrix des SVG)
  function dragTo(e: PointerEvent<HTMLDivElement>) {
    const el = svg.current
    const m = el?.getScreenCTM()
    if (!el || !m) return
    const pt = el.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const x = pt.matrixTransform(m.inverse()).x
    const u = view.x0 + (Math.min(Math.max(x, 0), W) / W) * (view.x1 - view.x0)
    moveTo(snapIndex(fig, nearestIndex(fig, u)))
  }

  const at = Math.min(Math.max(0, index), last)
  const s = track[at]
  const hit = s.hit
  // Tangente an der Stelle u über die ganze Breite (das Bild schneidet ab)
  const tAt = (x: number) => s.y + s.m * (x - s.u)
  const tangentColor = hit !== null ? COLOR.hit : COLOR.t
  const missEnd = Math.min(Math.max(tAt(p.x), view.y0 - (view.y1 - view.y0)), view.y1 + (view.y1 - view.y0))

  // Gitter und Achsen wie bei den anderen Graphen
  const dx = niceStep(view.x1 - view.x0, 6)
  const dy = niceStep(view.y1 - view.y0, 5)
  const xs = gridLines(view.x0, view.x1, dx)
  const ys = gridLines(view.y0, view.y1, dy)
  const xAxis = view.y0 <= 0 && view.y1 >= 0 ? sy(0) : null
  const yAxis = view.x0 <= 0 && view.x1 >= 0 ? sx(0) : null

  // Namen als KaTeX über dem Bild
  const curveLabel = (() => {
    const c = input.curves[0]
    if (!c?.label) return null
    const target = view.x0 + (view.x1 - view.x0) * 0.92
    let best: Pt | null = null
    for (const seg of c.segments) for (const q of seg) if (q[1] >= view.y0 && q[1] <= view.y1 && (!best || Math.abs(q[0] - target) < Math.abs(best[0] - target))) best = q
    return best ? { x: sx(best[0]), y: sy(best[1]), tex: c.label, color: COLOR.f } : null
  })()
  const labels = [
    ...(curveLabel ? [curveLabel] : []),
    ...found.flatMap((k) => {
      const t = tangents[k]
      const out = [{ x: sx(t.u) + 10, y: sy(t.y) - 4, tex: t.pointName, color: COLOR.hit }]
      if (t.line?.labelAt) out.push({ x: sx(t.line.labelAt[0]), y: sy(t.line.labelAt[1]), tex: t.name, color: COLOR.hit })
      return out
    }),
    { x: sx(p.x) + 10, y: sy(p.y) - 4, tex: 'P', color: COLOR.p },
    // der bewegliche Punkt heißt B, außer an einer gefundenen Berührstelle oder wenn eine gefundene schon B heißt (nur eine Tangente)
    ...((hit !== null && found.includes(hit)) || found.some((k) => tangents[k].pointName === 'B') ? [] : [{ x: sx(s.u) + 10, y: sy(s.y) - 6, tex: 'B', color: COLOR.t }]),
  ]

  const n = tangents.length
  const countText =
    found.length === n
      ? n === 1
        ? 'Gefunden: die Tangente durch $P$.'
        : `Gefunden: ${n === 2 ? 'beide' : `alle ${NUMBER_WORDS[n] ?? n}`} Tangenten durch $P$.`
      : n === 1
        ? 'Gesucht: die Tangente durch $P$.'
        : `Gefunden: ${found.length} von ${n} Tangenten durch $P$.`
  const gap = Math.abs(s.miss)
  const readout =
    hit !== null
      ? `**Getroffen:** Die Tangente an der Stelle ${unbroken(`u = ${tangents[hit].u}`)} geht durch $P$: ${unbroken(tangents[hit].latex)}.`
      : `Tangente an der Stelle ${unbroken(`u \\approx ${decimal(s.u)}`)}: Bei ${unbroken(`x = ${p.x}`)} liegt sie ${decimal(gap) === '0' ? 'knapp' : unbroken(decimal(gap))} ${s.miss > 0 ? 'über' : 'unter'} $P$.`
  const caption = showMistake && input.mistake ? input.mistake.caption : found.length === n ? input.caption : touchHint()

  return (
    <figure
      className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3"
      data-testid="touch-graph"
      data-index={at}
      data-hits={hits.join(',')}
      // Lage der Berührstellen als Anteil der Breite (für Browser-Tests, die im Bild ziehen)
      data-hit-at={tangents.map((t) => ((t.u - view.x0) / (view.x1 - view.x0)).toFixed(4)).join(',')}
      data-found={found.length}
      data-state={running ? 'run' : 'idle'}
    >
      <div
        className="relative mx-auto w-full max-w-sm cursor-ew-resize select-none"
        style={{ maxHeight: 'min(300px, 40dvh)', aspectRatio: `${W} / ${H}`, touchAction: 'pan-y' }}
        onPointerDown={(e) => {
          stop()
          dragging.current = true
          e.currentTarget.setPointerCapture?.(e.pointerId)
          dragTo(e)
        }}
        onPointerMove={(e) => {
          if (dragging.current) dragTo(e)
        }}
        onPointerUp={() => {
          dragging.current = false
        }}
        onPointerCancel={() => {
          dragging.current = false
        }}
        data-testid="touch-surface"
      >
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="h-full w-full" aria-hidden>
          <defs>
            <clipPath id={clip}>
              <rect x="0" y="0" width={W} height={H} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>
            {xs.map((x) => (
              <line key={`gx${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={H} stroke="var(--vec-grid)" strokeWidth="1" />
            ))}
            {ys.map((y) => (
              <line key={`gy${y}`} y1={sy(y)} y2={sy(y)} x1={0} x2={W} stroke="var(--vec-grid)" strokeWidth="1" />
            ))}
            {xAxis !== null && <line x1={0} x2={W} y1={xAxis} y2={xAxis} stroke="var(--vec-axis)" strokeWidth="1.5" />}
            {yAxis !== null && <line y1={0} y2={H} x1={yAxis} x2={yAxis} stroke="var(--vec-axis)" strokeWidth="1.5" />}
            {input.poles.map((l, i) => (
              <line key={`pole${i}`} x1={sx(l.from[0])} y1={sy(l.from[1])} x2={sx(l.to[0])} y2={sy(l.to[1])} stroke={COLOR.muted} strokeWidth="2" strokeDasharray="6 4" data-line="pole" />
            ))}
            {input.curves.map((c, i) => c.segments.map((seg, j) => <path key={`c${i}-${j}`} d={path(seg)} fill="none" stroke={COLOR.f} strokeWidth="2.5" strokeLinejoin="round" data-curve="f" />))}
            {showMistake &&
              input.mistake?.lines.map((l, i) => (
                <line key={`m${i}`} x1={sx(l.from[0])} y1={sy(l.from[1])} x2={sx(l.to[0])} y2={sy(l.to[1])} stroke={COLOR.bad} strokeWidth="2" data-line="mistake" />
              ))}
            {found.map((k) => {
              const t = tangents[k]
              const [a, b] = t.line ? [t.line.from, t.line.to] : ([[view.x0, t.m * view.x0 + t.b], [view.x1, t.m * view.x1 + t.b]] as const)
              return <line key={`t${k}`} x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} stroke={COLOR.hit} strokeWidth="2" data-line="found" />
            })}
            {found.map((k) => (
              <circle key={`b${k}`} cx={sx(tangents[k].u)} cy={sy(tangents[k].y)} r="4.5" fill={COLOR.hit} data-point="found" />
            ))}
            {hit === null && <line x1={sx(p.x)} y1={sy(p.y)} x2={sx(p.x)} y2={sy(missEnd)} stroke={COLOR.p} strokeWidth="2" strokeDasharray="4 3" data-line="miss" />}
            <line x1={sx(view.x0)} y1={sy(tAt(view.x0))} x2={sx(view.x1)} y2={sy(tAt(view.x1))} stroke={tangentColor} strokeWidth="2.5" strokeLinecap="round" data-testid="touch-tangent" data-hit={hit !== null ? 'true' : 'false'} />
            <circle cx={sx(p.x)} cy={sy(p.y)} r="5" fill={COLOR.p} stroke="var(--surface)" strokeWidth="1.5" data-point="P" />
            <circle cx={sx(s.u)} cy={sy(s.y)} r="13" fill={tangentColor} fillOpacity="0.18" />
            <circle cx={sx(s.u)} cy={sy(s.y)} r="6" fill={tangentColor} stroke="var(--surface)" strokeWidth="2" data-testid="touch-point" />
          </g>
          {xAxis !== null &&
            xs.map((x) =>
              Math.abs(x) < dx / 2 || sx(x) < 16 || sx(x) > W - 16 ? null : (
                <text key={`tx${x}`} x={sx(x)} y={Math.min(H - 3, xAxis + 13)} fontSize="10" textAnchor="middle" fill="var(--vec-axis)">
                  {tickText(x, dx)}
                </text>
              ),
            )}
          {yAxis !== null &&
            ys.map((y) =>
              Math.abs(y) < dy / 2 || sy(y) < 8 || sy(y) > H - 8 ? null : (
                <text key={`ty${y}`} x={Math.max(3, yAxis - 4)} y={sy(y) + 3.5} fontSize="10" textAnchor={yAxis - 4 < 20 ? 'start' : 'end'} fill="var(--vec-axis)">
                  {tickText(y, dy)}
                </text>
              ),
            )}
        </svg>
        {labels
          .filter((l) => l.y >= 0 && l.y <= H + 4)
          .map((l, i) => (
            <span
              key={i}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-surface/80 px-0.5 text-sm leading-none"
              data-label
              style={{ left: `${(Math.min(Math.max(l.x, 24), W - 24) / W) * 100}%`, top: `${(Math.max(l.y, 16) / H) * 100}%`, color: l.color }}
            >
              <Formula tex={l.tex} />
            </span>
          ))}
      </div>
      <figcaption className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button type="button" onClick={play} className={`${BUTTON} border-zinc-300`}>
            <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
              <path d="M2 1.2v9.6L10.4 6z" fill="currentColor" />
            </svg>
            Abfahren
          </button>
          {input.mistake && (
            <button type="button" aria-pressed={showMistake} onClick={() => setShowMistake((v) => !v)} className={`${BUTTON} ${showMistake ? 'border-red-400 text-red-700' : 'border-zinc-300'}`}>
              {showMistake ? 'Fehler ausblenden' : 'Typischen Fehler zeigen'}
            </button>
          )}
        </div>
        <label className="flex min-h-11 items-center gap-3">
          <span className="shrink-0 text-sm text-zinc-600">
            Berührstelle <Formula tex="u" />
          </span>
          <input
            type="range"
            min={0}
            max={last}
            step={1}
            value={at}
            onChange={(e) => {
              stop()
              const v = Number(e.target.value)
              // mit dem Finger gezogen (Sprung über mehr als eine Stelle): einrasten; mit den Pfeiltasten Stelle für Stelle
              moveTo(Math.abs(v - at) > 1 ? snapIndex(fig, v) : v)
            }}
            className="h-11 w-full accent-[var(--vec-r)]"
            aria-label="Berührstelle u"
            aria-valuetext={`u gleich ${spoken(s.u)}, ${hit !== null ? 'Tangente geht durch P' : `Tangente ${s.miss > 0 ? 'über' : 'unter'} P`}`}
            data-testid="touch-slider"
          />
        </label>
        <p className="text-sm font-medium text-zinc-800" data-testid="touch-count" aria-live="polite">
          <RichText text={countText} inline />
        </p>
        <p className={`text-sm ${hit !== null ? 'text-zinc-800' : 'text-zinc-700'}`} data-testid="touch-readout">
          <RichText text={readout} inline />
        </p>
        <RichText text={caption} className="block text-sm text-zinc-600 text-pretty" inline />
      </figcaption>
    </figure>
  )
}
