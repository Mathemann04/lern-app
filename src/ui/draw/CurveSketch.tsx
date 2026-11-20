import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { GraphView, Pt } from '../../engine/analysis/graph.ts'
import { analyze, fnValue } from '../../engine/curve/rationalFn.ts'
import { END_SHARE, type SketchAsymptote, type SketchInput, type SketchMark, sketchFigure, traceCurve, zoomCaption, zoomViews } from '../../engine/curve/sketch.ts'
import type { SignScheme } from '../../engine/curve/signScheme.ts'
import { RichText } from '../RichText.tsx'
import { gridLines, niceStep, reducedMotion, tickText } from './graphAxes.ts'

// Bild „Graph entsteht mit“ (M13 Schritt 6a-3, Funktion untersuchen): oben das Koordinatensystem mit den Merkmalen, die bisher
// feststehen (Lücke grau gestrichelt, Pol violett gestrichelt, Nullstelle als Punkt, hebbare Lücke als Kringel auf ihrer Höhe),
// bei bekanntem Vorzeichenschema die Felder über (⊕) bzw. unter (⊖) der x-Achse getönt; darunter in zwei Zeilen wie im Schema
// die Stellen und N1, P2, H mit ⊕ und ⊖ dazwischen. Neue Merkmale haben einen Hof. Beim Ergebnis die ganze Kurve; „Nachzeichnen“
// zeichnet sie von links nach rechts (bei „Bewegung reduzieren“ steht sie gleich da), „Typischen Fehler zeigen“ blendet den Fehler
// rot ein. Ausschnitt und Kurve rechnet engine/curve/sketch.ts erst hier. Seit M13 Schritt 6b-1 die Asymptote für x → ±∞ violett
// gestrichelt wie die Pole, nach der Frage zur Annäherung die Enden der Kurve, als Fehler die Gerade nur aus den Leittermen. Seit
// Schritt 6b-2 der Schnittpunkt mit der y-Achse als Punkt (data-mark="y-intercept"). Seit Schritt 6b-3 „Herauszoomen“ beim Ergebnis
// mit Asymptote: Der Ausschnitt wird zweimal viermal so breit (Breite und Höhe auf der Logarithmus-Skala), die Kurve schmiegt sich
// an die Asymptote; das Schema darunter blendet dabei aus (die Stellen rücken zu eng zusammen), danach ein Satz mit dem Abstand am
// Rand. Bei „Bewegung reduzieren“ gleich der letzte Ausschnitt.

const W = 320
const PH = 200
const STRIP = 50
const H = PH + STRIP
const DRAW_MS = 2600
const ZOOM_STEP_MS = 1500
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)
// Ausschnitt zwischen zwei Ausschnitten: Mitte linear, Breite und Höhe geometrisch (wie FunctionGraph)
function between(u: GraphView, v: GraphView, p: number): GraphView {
  const mix = (a: number, b: number) => a + (b - a) * p
  const geo = (a: number, b: number) => a * Math.pow(b / a, p)
  const [cx, cy] = [mix((u.x0 + u.x1) / 2, (v.x0 + v.x1) / 2), mix((u.y0 + u.y1) / 2, (v.y0 + v.y1) / 2)]
  const [w, h] = [geo(u.x1 - u.x0, v.x1 - v.x0), geo(u.y1 - u.y0, v.y1 - v.y0)]
  return { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 }
}
const COLOR = { curve: 'var(--vec-a)', pole: 'var(--vec-r)', muted: 'var(--vec-muted)', plus: 'var(--vec-c)', minus: 'var(--vec-b)', bad: 'var(--vec-bad)' }

// Pol mit Ordnung 0: senkrechte Asymptote, Ordnung noch nicht gefragt
const markLabel = (m: SketchMark) => (m.kind === 'pole' ? `P${m.order > 0 ? m.order : ''}` : m.kind === 'zero' ? `N${m.order}` : m.kind === 'hole' ? 'H' : '')
const lineValue = (a: SketchAsymptote, x: number) => a.coefs.reduceRight((acc, c) => acc * x + c, 0)
const markColor = (m: SketchMark) => (m.kind === 'pole' ? COLOR.pole : m.kind === 'excluded' ? COLOR.muted : COLOR.curve)

// Felder zwischen den Stellen des Schemas: von, bis, Vorzeichen
function fields(s: SignScheme, x0: number, x1: number): { from: number; to: number; sign: 1 | -1 }[] {
  const cuts = [x0, ...s.points.map((p) => p.at), x1]
  return s.signs.map((sign, k) => ({ from: cuts[k], to: cuts[k + 1], sign }))
}
// Vorzeichen eines Schemas an der Stelle x (zwischen den Stellen)
function signAt(s: SignScheme, x: number): 1 | -1 {
  const k = s.points.filter((p) => p.at < x).length
  return s.signs[k]
}

function SignGlyph({ x, y, sign, color }: { x: number; y: number; sign: 1 | -1; color: string }) {
  return (
    <g data-sign={sign > 0 ? 'plus' : 'minus'}>
      <circle cx={x} cy={y} r="5.5" fill="none" stroke={color} strokeWidth="1.4" />
      <line x1={x - 3} x2={x + 3} y1={y} y2={y} stroke={color} strokeWidth="1.4" />
      {sign > 0 && <line x1={x} x2={x} y1={y - 3} y2={y + 3} stroke={color} strokeWidth="1.4" />}
    </g>
  )
}

export function CurveSketch({ input }: { input: SketchInput }) {
  const base = useMemo(() => sketchFigure(input.fn, input.asy === true), [input.fn, input.asy])
  const { stage, mistake } = input
  const [progress, setProgress] = useState(1)
  const [showMistake, setShowMistake] = useState(false)
  // Herauszoomen (Schritt 6b-3): nur beim Ergebnis mit Asymptote; zoom von 0 (Ausschnitt des Bilds) bis views.length − 1
  const views = useMemo(() => (stage.curve && stage.asymptote ? zoomViews(input.fn) : null), [input.fn, stage.curve, stage.asymptote])
  const [zoom, setZoom] = useState(0)
  const lastZoom = views ? views.length - 1 : 0
  const zoomView = views && zoom > 0 ? (zoom >= lastZoom ? views[lastZoom] : between(views[Math.floor(zoom)], views[Math.floor(zoom) + 1], ease(zoom - Math.floor(zoom)))) : null
  const red = useMemo(() => analyze(input.fn).reduced, [input.fn])
  const fig = useMemo(() => {
    if (!zoomView) return base
    return { view: zoomView, poles: base.poles, ...traceCurve((x) => fnValue(red, x), base.poles, zoomView) }
  }, [base, zoomView, red])
  const frame = useRef<number | null>(null)
  const clip = useId()
  const drawClip = useId()
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [],
  )

  function redraw() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    setShowMistake(false)
    setZoom(0)
    if (reducedMotion()) {
      setProgress(1)
      return
    }
    setProgress(0)
    const start = performance.now() + 150
    const tick = (now: number) => {
      const s = Math.min(1, Math.max(0, (now - start) / DRAW_MS))
      setProgress(s)
      frame.current = s < 1 ? requestAnimationFrame(tick) : null
    }
    frame.current = requestAnimationFrame(tick)
  }

  function zoomOut() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    setShowMistake(false)
    setProgress(1)
    // ganz herausgezoomt: zurück zum Ausschnitt
    if (zoom >= lastZoom) {
      setZoom(0)
      return
    }
    if (reducedMotion()) {
      setZoom(lastZoom)
      return
    }
    setZoom(0)
    const start = performance.now() + 150
    const tick = (now: number) => {
      const z = Math.min(lastZoom, Math.max(0, (now - start) / ZOOM_STEP_MS))
      setZoom(z)
      frame.current = z < lastZoom ? requestAnimationFrame(tick) : null
    }
    frame.current = requestAnimationFrame(tick)
  }

  const v = fig.view
  const [w, h] = [v.x1 - v.x0, v.y1 - v.y0]
  const sx = (x: number) => ((x - v.x0) / w) * W
  const sy = (y: number) => PH - ((y - v.y0) / h) * PH
  const [stepX, stepY] = [niceStep(w, 7), niceStep(h, 5)]
  const [ticksX, ticksY] = [gridLines(v.x0, v.x1, stepX), gridLines(v.y0, v.y1, stepY)]
  const path = (seg: readonly Pt[]) => seg.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(2)} ${sy(Math.max(-6 * h, Math.min(6 * h, y))).toFixed(2)}`).join('')
  const xAxis = sy(0)
  const yAxis = sx(0)
  const fresh = new Set(stage.fresh)
  const showPoleMistake = showMistake && mistake?.kind === 'pole-forgotten'
  const showHoleMistake = showMistake && mistake?.kind === 'hole-as-pole'
  const showLineMistake = showMistake && mistake?.kind === 'lead-only'
  // Asymptote als Strecke über den ganzen Ausschnitt (Grad höchstens 1)
  const line = (a: SketchAsymptote) => `M0 ${sy(lineValue(a, v.x0)).toFixed(2)}L${W} ${sy(lineValue(a, v.x1)).toFixed(2)}`
  // Enden der Kurve am linken und rechten Rand (nach der Frage zur Annäherung, vor dem Ergebnis)
  const ends =
    stage.approach && !stage.curve
      ? fig.curve.flatMap((seg) => {
          const left = seg.filter(([x]) => x <= v.x0 + END_SHARE * w)
          const right = seg.filter(([x]) => x >= v.x1 - END_SHARE * w)
          return [left, right].filter((part) => part.length > 1)
        })
      : []
  const allFields = stage.signs ? fields(stage.signs, v.x0, v.x1) : []
  const wrongFields = showPoleMistake ? allFields.filter((f) => signAt(mistake.wrong, (f.from + f.to) / 2) !== f.sign) : []
  // Hinweis, wenn ein Ast ganz außerhalb des Bildes liegt
  const hiddenNote =
    stage.curve && fig.hidden.length > 0
      ? ` Wo ein Pfeil steht, verläuft die Kurve ${fig.hidden.length === 1 ? (fig.hidden[0].side > 0 ? 'oberhalb' : 'unterhalb') : 'außerhalb'} des Bildes.`
      : ''
  const zoomedOut = views !== null && zoom >= lastZoom
  const caption = showMistake && mistake ? mistake.caption : zoomedOut ? zoomCaption(input.fn) : stage.caption + hiddenNote
  const drawing = progress < 1
  const describe = [
    stage.marks.some((m) => m.kind === 'pole') && 'Pole',
    stage.marks.some((m) => m.kind === 'hole') && 'hebbare Lücken',
    stage.marks.some((m) => m.kind === 'zero') && 'Nullstellen',
    stage.signs && 'Vorzeichenschema',
    stage.asymptote && 'Asymptote',
    stage.yAxis && 'Schnittpunkt mit der y-Achse',
  ].filter(Boolean)
  // Zahlen an der x-Achse, aber nicht dicht neben einer Stelle (die steht unten im Schema)
  const markXs = stage.marks.map((m) => sx(m.at))

  return (
    <figure
      className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3"
      data-testid="curve-sketch"
      data-curve-shown={stage.curve ? '1' : '0'}
      data-state={drawing ? 'run' : 'done'}
      data-zoom={zoom === 0 ? 'start' : zoomedOut ? 'out' : 'run'}
      aria-label={`${stage.curve ? 'Graph von f' : 'Bisher bekannt'}${describe.length > 0 ? ` mit ${describe.join(', ')}` : ''}`}
    >
      <div className="mx-auto w-full" style={{ maxWidth: 'min(420px, 62dvh)' }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden>
          <defs>
            <clipPath id={clip}>
              <rect x="0" y="0" width={W} height={PH} />
            </clipPath>
            <clipPath id={drawClip}>
              <rect x="0" y="0" width={W * progress} height={PH} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>
            {/* Felder des Vorzeichenschemas: ⊕ über der Achse, ⊖ darunter */}
            {allFields.map((f, i) => (
              <rect
                key={`f${i}`}
                x={sx(f.from)}
                width={sx(f.to) - sx(f.from)}
                y={f.sign > 0 ? 0 : xAxis}
                height={f.sign > 0 ? xAxis : PH - xAxis}
                fill={f.sign > 0 ? COLOR.plus : COLOR.minus}
                fillOpacity="0.16"
                data-field={f.sign > 0 ? 'plus' : 'minus'}
              />
            ))}
            {wrongFields.map((f, i) => (
              <rect
                key={`wf${i}`}
                x={sx(f.from)}
                width={sx(f.to) - sx(f.from)}
                y={f.sign > 0 ? xAxis : 0}
                height={f.sign > 0 ? PH - xAxis : xAxis}
                fill={COLOR.bad}
                fillOpacity="0.22"
                data-field="mistake"
              />
            ))}
            {ticksX.map((x) => (
              <line key={`gx${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={PH} stroke="var(--vec-grid)" strokeWidth="1" />
            ))}
            {ticksY.map((y) => (
              <line key={`gy${y}`} y1={sy(y)} y2={sy(y)} x1={0} x2={W} stroke="var(--vec-grid)" strokeWidth="1" />
            ))}
            <line x1={0} x2={W} y1={xAxis} y2={xAxis} stroke="var(--vec-axis)" strokeWidth="1.5" />
            {yAxis > 0 && yAxis < W && <line y1={0} y2={PH} x1={yAxis} x2={yAxis} stroke="var(--vec-axis)" strokeWidth="1.5" />}
            {/* Senkrechte an Lücken (Art offen) und Polen; neue mit Hof */}
            {stage.marks.map((m) =>
              m.kind === 'excluded' || m.kind === 'pole' ? (
                <g key={`v${m.at}`} data-mark={m.kind} data-at={m.at}>
                  {fresh.has(m.at) && <line x1={sx(m.at)} x2={sx(m.at)} y1={0} y2={PH} stroke={markColor(m)} strokeOpacity="0.18" strokeWidth="9" />}
                  <line x1={sx(m.at)} x2={sx(m.at)} y1={0} y2={PH} stroke={markColor(m)} strokeWidth={m.kind === 'pole' ? 1.8 : 1.3} strokeDasharray="6 4" />
                </g>
              ) : null,
            )}
            {showHoleMistake && <line x1={sx(mistake.at)} x2={sx(mistake.at)} y1={0} y2={PH} stroke={COLOR.bad} strokeWidth="2" strokeDasharray="6 4" data-mistake="pole" />}
            {/* Asymptote für x → ±∞, neu mit Hof; als Fehler die Gerade nur aus den Leittermen */}
            {stage.asymptote && (
              <g data-asymptote={stage.asymptote.coefs.join(';')}>
                {stage.freshAsy === 'line' && <path d={line(stage.asymptote)} stroke={COLOR.pole} strokeOpacity="0.18" strokeWidth="9" fill="none" />}
                <path d={line(stage.asymptote)} stroke={COLOR.pole} strokeWidth="1.8" strokeDasharray="6 4" fill="none" />
              </g>
            )}
            {showLineMistake && <path d={line(mistake.wrong)} stroke={COLOR.bad} strokeWidth="2" strokeDasharray="6 4" fill="none" data-mistake="asymptote" />}
            {ends.map((seg, i) => (
              <g key={`e${i}`}>
                {stage.freshAsy === 'ends' && <path d={path(seg)} fill="none" stroke={COLOR.curve} strokeOpacity="0.18" strokeWidth="9" strokeLinecap="round" />}
                <path d={path(seg)} fill="none" stroke={COLOR.curve} strokeWidth="2.5" strokeLinecap="round" data-curve="ends" />
              </g>
            ))}
            {stage.curve && (
              <g clipPath={`url(#${drawClip})`}>
                {fig.curve.map((seg, i) => (
                  <path key={`c${i}`} d={path(seg)} fill="none" stroke={COLOR.curve} strokeWidth="2.5" strokeLinejoin="round" data-curve="f" />
                ))}
              </g>
            )}
            {/* Äste ganz über bzw. unter dem Bild: Pfeil an den Rand */}
            {stage.curve &&
              fig.hidden.map((b) => {
                const x = sx((b.from + b.to) / 2)
                const y = b.side > 0 ? 6 : PH - 6
                const d = b.side > 0 ? 1 : -1
                return (
                  <path
                    key={`h${b.from}`}
                    d={`M${x - 6} ${y + 9 * d}L${x} ${y}L${x + 6} ${y + 9 * d}M${x} ${y}L${x} ${y + 18 * d}`}
                    fill="none"
                    stroke={COLOR.curve}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    data-hidden-branch={b.side > 0 ? 'up' : 'down'}
                  />
                )
              })}
            {/* Punkte: Nullstellen voll, hebbare Lücken als Kringel auf ihrer Höhe (ohne Höhe nur ein Strich an der Achse) */}
            {stage.marks.map((m) => {
              if (m.kind === 'zero')
                return (
                  <g key={`p${m.at}`} data-mark="zero" data-at={m.at}>
                    {fresh.has(m.at) && <circle cx={sx(m.at)} cy={xAxis} r="10" fill={COLOR.curve} fillOpacity="0.18" />}
                    <circle cx={sx(m.at)} cy={xAxis} r="4.5" fill={COLOR.curve} />
                  </g>
                )
              if (m.kind !== 'hole') return null
              if (m.value === null)
                return (
                  <g key={`p${m.at}`} data-mark="hole" data-at={m.at} data-value="open">
                    {fresh.has(m.at) && <circle cx={sx(m.at)} cy={xAxis} r="10" fill={COLOR.curve} fillOpacity="0.18" />}
                    <line x1={sx(m.at)} x2={sx(m.at)} y1={xAxis - 6} y2={xAxis + 6} stroke={COLOR.curve} strokeWidth="2" />
                  </g>
                )
              return (
                <g key={`p${m.at}`} data-mark="hole" data-at={m.at} data-value={m.value}>
                  {fresh.has(m.at) && <circle cx={sx(m.at)} cy={sy(m.value)} r="11" fill={COLOR.curve} fillOpacity="0.18" />}
                  <circle cx={sx(m.at)} cy={sy(m.value)} r="4.5" fill="var(--surface)" stroke={COLOR.curve} strokeWidth="2" />
                </g>
              )
            })}
            {/* Schnittpunkt mit der y-Achse (M13 Schritt 6b-2), nur wenn er im Ausschnitt liegt */}
            {stage.yAxis && stage.yAxis.value >= v.y0 && stage.yAxis.value <= v.y1 && (
              <g data-mark="y-intercept" data-value={stage.yAxis.value}>
                {stage.freshY && <circle cx={yAxis} cy={sy(stage.yAxis.value)} r="10" fill={COLOR.curve} fillOpacity="0.18" />}
                <circle cx={yAxis} cy={sy(stage.yAxis.value)} r="4.5" fill={COLOR.curve} />
              </g>
            )}
          </g>
          {ticksX.map((x) =>
            Math.abs(x) < stepX / 2 || sx(x) < 10 || sx(x) > W - 10 || markXs.some((mx) => Math.abs(mx - sx(x)) < 14) ? null : (
              <text key={`tx${x}`} x={sx(x)} y={Math.min(PH - 3, Math.max(11, xAxis + 13))} fontSize="10" textAnchor="middle" fill="var(--vec-axis)">
                {tickText(x, stepX)}
              </text>
            ),
          )}
          {ticksY.map((y) =>
            Math.abs(y) < stepY / 2 || sy(y) < 10 || sy(y) > PH - 10 ? null : (
              <text key={`ty${y}`} x={yAxis > 24 && yAxis < W ? yAxis - 4 : 3} y={sy(y) + 3.5} fontSize="10" textAnchor={yAxis > 24 && yAxis < W ? 'end' : 'start'} fill="var(--vec-axis)">
                {tickText(y, stepY)}
              </text>
            ),
          )}
          {/* Schema unter dem Bild: oben die Stellen, darunter N1, P2, H und dazwischen ⊕ bzw. ⊖ */}
          <g data-testid="sketch-scheme" opacity={zoom > 0 ? 0 : 1}>
            <line x1={0} x2={W} y1={PH + 22} y2={PH + 22} stroke="var(--vec-axis)" strokeWidth="1" />
            {stage.marks.map((m) => (
              <g key={`s${m.at}`} data-scheme-point={m.at}>
                <line x1={sx(m.at)} x2={sx(m.at)} y1={PH} y2={PH + STRIP} stroke="var(--vec-grid)" strokeWidth="1" />
                <text x={sx(m.at)} y={PH + 15} fontSize="11" textAnchor="middle" fill="currentColor" className="text-zinc-700" fontWeight={fresh.has(m.at) ? 700 : 400}>
                  {tickText(m.at, 1)}
                </text>
                <text
                  x={sx(m.at)}
                  y={PH + 40}
                  fontSize="10.5"
                  textAnchor="middle"
                  fontWeight={600}
                  fill={showPoleMistake && mistake.at === m.at ? COLOR.bad : markColor(m)}
                  textDecoration={showPoleMistake && mistake.at === m.at ? 'line-through' : undefined}
                  data-label={markLabel(m)}
                >
                  {markLabel(m)}
                </text>
              </g>
            ))}
            {allFields.map((f, i) => {
              const wrong = showPoleMistake && signAt(mistake.wrong, (f.from + f.to) / 2) !== f.sign
              const sign = wrong ? (-f.sign as 1 | -1) : f.sign
              return <SignGlyph key={`g${i}`} x={(sx(f.from) + sx(f.to)) / 2} y={PH + 36} sign={sign} color={wrong ? COLOR.bad : sign > 0 ? COLOR.plus : COLOR.minus} />
            })}
          </g>
        </svg>
      </div>
      <figcaption className="space-y-2">
        {(stage.curve || mistake) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {stage.curve && (
              <button
                type="button"
                onClick={redraw}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-zinc-300 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]"
              >
                <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                  <path d="M2 1.2v9.6L10.4 6z" fill="currentColor" />
                </svg>
                Nachzeichnen
              </button>
            )}
            {views && (
              <button
                type="button"
                onClick={zoomOut}
                aria-pressed={zoomedOut}
                data-testid="zoom-out"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-zinc-300 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]"
              >
                <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                  <path d={zoomedOut ? 'M2 2l3 3M10 2L7 5M2 10l3-3M10 10L7 7' : 'M5 5L2 2M7 5l3-3M5 7l-3 3M7 7l3 3M2 2h2.5M2 2v2.5M10 2H7.5M10 2v2.5M2 10h2.5M2 10V7.5M10 10H7.5M10 10V7.5'} stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                </svg>
                {zoomedOut ? 'Zurück zum Ausschnitt' : 'Herauszoomen'}
              </button>
            )}
            {mistake && (
              <button
                type="button"
                aria-pressed={showMistake}
                onClick={() => {
                  if (frame.current !== null) cancelAnimationFrame(frame.current)
                  frame.current = null
                  setProgress(1)
                  setZoom(0)
                  setShowMistake((s) => !s)
                }}
                data-rule={mistake.rule}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)] ${showMistake ? 'border-red-400 text-red-700' : 'border-zinc-300'}`}
              >
                {showMistake ? 'Fehler ausblenden' : 'Typischen Fehler zeigen'}
              </button>
            )}
          </div>
        )}
        <RichText text={caption} className="block text-sm text-zinc-600 text-pretty" inline />
      </figcaption>
    </figure>
  )
}
