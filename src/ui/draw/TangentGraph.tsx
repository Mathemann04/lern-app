import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { type PanelView, type TangentFigure, type TangentInput, type TangentMistake, tangentFigure, tangentMistake } from '../../engine/analysis/tangent.ts'
import type { Pt } from '../../engine/analysis/graph.ts'
import type { Expr } from '../../engine/expr/types.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { gridLines, niceStep, reducedMotion, tickText } from './graphAxes.ts'

// Bild „Tangente und Steigung“ (M13 Schritt 4b-2): oben der Graph von f (blau) mit der Tangente (violett), unten der Graph
// von f' (violett, wie die Steigung der Tangente). „Tangente laufen lassen“ fährt die Tangente von links nach rechts, unten
// wächst f' mit; der Regler schiebt die Stelle von Hand (auch bei „Bewegung reduzieren“, dann springt „Tangente laufen lassen“
// gleich ans Ende). Mit user zeigt das Bild die eigene Ableitung (freier Modus): blaugrün gestrichelt, wo sie passt, rot, wo
// nicht. Ohne user blendet „Typischen Fehler zeigen“ die Ableitung mit dem typischsten Fehler ein (erst beim Drücken gerechnet,
// mit eigener Höhe unten).

const W = 320
const TOP = 170
const GAP = 16
const BOTTOM = 150
const H = TOP + GAP + BOTTOM
const DURATION_MS = 6000
const TANGENT_HALF = 72

// Zahl als LaTeX mit Dezimalkomma: ab 100 ganz, ab 10 eine Stelle, sonst zwei
function decimal(v: number): string {
  const a = Math.abs(v)
  const digits = a >= 100 ? 0 : a >= 10 ? 1 : 2
  let s = v.toFixed(digits)
  if (digits > 0) s = s.replace(/\.?0+$/, '')
  if (s === '-0') s = '0'
  return s.replace('.', '{,}')
}
const spoken = (v: number) => decimal(v).replace('{,}', ',').replace('-', 'minus ')
// Formel für RichText in geschweiften Klammern: KaTeX bricht sie dann nicht am ≈ oder = um. Als einfache Zeichenkette mit
// Leerzeichen nach dem $: Der Build machte aus `$${'{'}…` sonst ungültigen Code
const unbroken = (tex: string) => '$ {' + tex + '}$'

type Props = {
  input: TangentInput
  // eigene Ableitung (freier Modus); wrong: die Prüfung fand sie falsch
  user?: Expr
  wrong?: boolean
}

export function TangentGraph({ input, user, wrong = false }: Props) {
  const base = useMemo(() => tangentFigure(input, user ? { expr: user, wrong } : undefined), [input, user, wrong])
  const count = base?.track.length ?? 0
  const [index, setIndex] = useState(() => base?.start ?? 0)
  const [growing, setGrowing] = useState(false)
  const [showMistake, setShowMistake] = useState(false)
  // typischer Fehler: undefined = noch nicht gerechnet, null = keiner im Bild zu sehen
  const [mistake, setMistake] = useState<TangentMistake | null | undefined>(undefined)
  const frame = useRef<number | null>(null)
  const clipTop = useId()
  const clipBottom = useId()
  const clipGrow = useId()
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [],
  )
  // mit dem typischen Fehler: unten mit der Höhe für beide Graphen (Ausschnitt und Spur bleiben)
  const figure: TangentFigure | null = showMistake && mistake ? mistake.figure : base

  const paths = useMemo(() => {
    if (!figure) return null
    const sx = (x: number) => ((x - figure.x0) / (figure.x1 - figure.x0)) * W
    const syIn = (view: PanelView, top: number, height: number) => (y: number) => top + height - ((y - view.y0) / (view.y1 - view.y0)) * height
    const syTop = syIn(figure.top.view, 0, TOP)
    const syBottom = syIn(figure.bottom.view, TOP + GAP, BOTTOM)
    const path = (seg: readonly Pt[], sy: (y: number) => number) => seg.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(2)} ${sy(y).toFixed(2)}`).join('')
    return {
      sx,
      syTop,
      syBottom,
      top: figure.top.segments.map((s) => path(s, syTop)),
      bottom: figure.bottom.segments.map((s) => path(s, syBottom)),
      overlay: figure.overlay?.pieces.map((p) => ({ d: path(p.points, syBottom), fits: p.fits })) ?? [],
    }
  }, [figure])

  if (!base || !figure || !paths) return null
  const { sx, syTop, syBottom } = paths
  const at = Math.min(Math.max(0, index), count - 1)
  const [x, y, slope] = figure.track[at]
  const shownOverlay = figure.overlay
  const overlayPaths = paths.overlay
  const names = [figure.top.name, figure.bottom.name] as const

  function stop() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }
  function play() {
    stop()
    if (reducedMotion()) {
      setGrowing(false)
      setIndex(count - 1)
      return
    }
    setGrowing(true)
    setIndex(0)
    const start = performance.now() + 150
    const tick = (now: number) => {
      const p = Math.max(0, (now - start) / DURATION_MS)
      setIndex(Math.min(count - 1, Math.round(p * (count - 1))))
      if (p < 1) frame.current = requestAnimationFrame(tick)
      else {
        frame.current = null
        setGrowing(false)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }
  function toggleMistake() {
    if (mistake === undefined) setMistake(tangentMistake(input, base!))
    setShowMistake((v) => !v)
  }

  // Tangente als Strecke fester Länge auf dem Bildschirm, durch den Punkt mit der Steigung
  const px = sx(x)
  const py = syTop(y)
  const kx = W / (figure.x1 - figure.x0)
  const ky = TOP / (figure.top.view.y1 - figure.top.view.y0)
  const len = Math.hypot(kx, slope * ky)
  const [ux, uy] = [kx / len, (-slope * ky) / len]
  const inBottom = slope >= figure.bottom.view.y0 && slope <= figure.bottom.view.y1

  // Gitter je Bildteil
  const dx = niceStep(figure.x1 - figure.x0, 6)
  const xs = gridLines(figure.x0, figure.x1, dx)
  const panel = (view: PanelView, top: number, height: number, sy: (v: number) => number, clip: string, key: string) => {
    const dy = niceStep(view.y1 - view.y0, 4)
    const ys = gridLines(view.y0, view.y1, dy)
    const xAxis = view.y0 <= 0 && view.y1 >= 0 ? sy(0) : null
    const yAxis = figure.x0 <= 0 && figure.x1 >= 0 ? sx(0) : null
    // Zahlen an der Achse; liegt die Achse nicht im Bild, am Rand
    const xLabelY = xAxis !== null ? Math.min(top + height - 3, xAxis + 13) : top + height - 3
    const yLabelX = yAxis !== null ? Math.max(3, yAxis - 4) : 3
    const yAnchor = yAxis !== null && yAxis - 4 >= 20 ? 'end' : 'start'
    return (
      <g key={key}>
        <g clipPath={`url(#${clip})`}>
          {xs.map((v) => (
            <line key={`gx${v}`} x1={sx(v)} x2={sx(v)} y1={top} y2={top + height} stroke="var(--vec-grid)" strokeWidth="1" />
          ))}
          {ys.map((v) => (
            <line key={`gy${v}`} y1={sy(v)} y2={sy(v)} x1={0} x2={W} stroke="var(--vec-grid)" strokeWidth="1" />
          ))}
          {xAxis !== null && <line x1={0} x2={W} y1={xAxis} y2={xAxis} stroke="var(--vec-axis)" strokeWidth="1.5" />}
          {yAxis !== null && <line y1={top} y2={top + height} x1={yAxis} x2={yAxis} stroke="var(--vec-axis)" strokeWidth="1.5" />}
        </g>
        {xs.map((v) =>
          Math.abs(v) < dx / 2 || sx(v) < 16 || sx(v) > W - 16 ? null : (
            <text key={`tx${v}`} x={sx(v)} y={xLabelY} fontSize="10" textAnchor="middle" fill="var(--vec-axis)">
              {tickText(v, dx)}
            </text>
          ),
        )}
        {ys.map((v) =>
          Math.abs(v) < dy / 2 || sy(v) < top + 8 || sy(v) > top + height - 8 ? null : (
            <text key={`ty${v}`} x={yLabelX} y={sy(v) + 3.5} fontSize="10" textAnchor={yAnchor} fill="var(--vec-axis)">
              {tickText(v, dy)}
            </text>
          ),
        )}
      </g>
    )
  }

  // Namen an den Kurven bei etwa 90 % der Breite
  const nameAt = (segments: readonly (readonly Pt[])[], view: PanelView, sy: (v: number) => number) => {
    const target = figure.x0 + (figure.x1 - figure.x0) * 0.9
    let best: Pt | null = null
    for (const s of segments) for (const p of s) if (p[1] >= view.y0 && p[1] <= view.y1 && (!best || Math.abs(p[0] - target) < Math.abs(best[0] - target))) best = p
    return best ? { x: sx(best[0]), y: sy(best[1]) } : null
  }
  const labels = [
    { at: nameAt(figure.top.segments, figure.top.view, syTop), tex: names[0], color: 'var(--vec-a)', top: 0 },
    { at: nameAt(figure.bottom.segments, figure.bottom.view, syBottom), tex: names[1], color: 'var(--vec-r)', top: TOP + GAP },
  ]

  const overlayValue = shownOverlay?.values[at] ?? null
  const overlayFits = shownOverlay?.fits[at] ?? true
  const caption = figure.overlay ? figure.overlay.caption : showMistake && mistake === null ? `${figure.caption} Ein typischer Fehler wäre hier im Bild kaum zu sehen.` : figure.caption
  const readout = `Bei ${unbroken(`x = ${decimal(x)}`)} ist die Steigung der Tangente ${unbroken(`${names[1]}(${decimal(x)}) \\approx ${decimal(slope)}`)}.`

  return (
    <figure className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3" data-testid="tangent-graph" data-index={at} data-playing={growing ? 'true' : 'false'}>
      <div className="relative mx-auto w-full max-w-sm" style={{ maxHeight: 'min(380px, 46dvh)', aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" aria-hidden>
          <defs>
            <clipPath id={clipTop}>
              <rect x="0" y="0" width={W} height={TOP} />
            </clipPath>
            <clipPath id={clipBottom}>
              <rect x="0" y={TOP + GAP} width={W} height={BOTTOM} />
            </clipPath>
            {/* beim Abspielen wächst f' nur bis zur Stelle der Tangente */}
            <clipPath id={clipGrow}>
              <rect x="0" y={TOP + GAP} width={growing ? Math.max(0, px) : W} height={BOTTOM} />
            </clipPath>
          </defs>
          {panel(figure.top.view, 0, TOP, syTop, clipTop, 'top')}
          {panel(figure.bottom.view, TOP + GAP, BOTTOM, syBottom, clipBottom, 'bottom')}
          <line x1={px} x2={px} y1={0} y2={H} stroke="var(--vec-muted)" strokeWidth="1.2" strokeDasharray="4 4" data-testid="tangent-connector" />
          <g clipPath={`url(#${clipTop})`}>
            {paths.top.map((d, i) => (
              <path key={i} d={d} fill="none" stroke="var(--vec-a)" strokeWidth="2.5" strokeLinejoin="round" data-curve="f" />
            ))}
            <line
              x1={px - ux * TANGENT_HALF}
              y1={py - uy * TANGENT_HALF}
              x2={px + ux * TANGENT_HALF}
              y2={py + uy * TANGENT_HALF}
              stroke="var(--vec-r)"
              strokeWidth="2.5"
              strokeLinecap="round"
              data-testid="tangent-line"
            />
            <circle cx={px} cy={py} r="4.5" fill="var(--vec-r)" stroke="var(--surface)" strokeWidth="1.5" />
          </g>
          <g clipPath={`url(#${clipBottom})`}>
            <g clipPath={`url(#${clipGrow})`}>
              {paths.bottom.map((d, i) => (
                <path key={i} d={d} fill="none" stroke="var(--vec-r)" strokeWidth="2.5" strokeLinejoin="round" data-curve="d" />
              ))}
              {overlayPaths.map((p, i) => (
                <path
                  key={`o${i}`}
                  d={p.d}
                  fill="none"
                  stroke={p.fits ? 'var(--vec-c)' : 'var(--vec-bad)'}
                  strokeWidth={p.fits ? 2.5 : 3.5}
                  strokeDasharray={p.fits ? '5 4' : undefined}
                  strokeLinejoin="round"
                  data-fits={p.fits ? 'true' : 'false'}
                />
              ))}
            </g>
            {inBottom && <circle cx={px} cy={syBottom(slope)} r="4.5" fill="var(--vec-r)" stroke="var(--surface)" strokeWidth="1.5" data-testid="slope-point" />}
          </g>
        </svg>
        {labels.map((l, i) =>
          l.at ? (
            <span
              key={i}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-surface/80 px-0.5 text-sm leading-none"
              data-label
              style={{ left: `${(Math.min(Math.max(l.at.x, 24), W - 24) / W) * 100}%`, top: `${(Math.max(l.at.y - 4, l.top + 16) / H) * 100}%`, color: l.color }}
            >
              <Formula tex={l.tex} />
            </span>
          ) : null,
        )}
      </div>
      <figcaption className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button
            type="button"
            onClick={play}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-zinc-300 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]"
          >
            <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
              <path d="M2 1.2v9.6L10.4 6z" fill="currentColor" />
            </svg>
            Tangente laufen lassen
          </button>
          {!user && (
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
        {/* über dem Satz darunter: KaTeX ragt mit unsichtbaren Teilen nach oben und finge sonst die Finger ab (gefunden in M13 Schritt 7d) */}
        <label className="relative z-10 flex min-h-11 items-center gap-3">
          <span className="shrink-0 text-sm text-zinc-600">Stelle</span>
          <input
            type="range"
            min={0}
            max={count - 1}
            step={1}
            value={at}
            onChange={(e) => {
              stop()
              setGrowing(false)
              setIndex(Number(e.target.value))
            }}
            className="h-11 w-full accent-[var(--vec-r)]"
            aria-label="Stelle x"
            aria-valuetext={`x gleich ${spoken(x)}, Steigung etwa ${spoken(slope)}`}
            data-testid="tangent-slider"
          />
        </label>
        <div className="space-y-1 text-sm text-zinc-700" data-testid="tangent-readout">
          <RichText text={readout} />
          {shownOverlay && overlayValue !== null && (
            <p className={overlayFits ? 'text-zinc-700' : 'font-medium text-red-700'}>
              <RichText text={`${user ? 'Deine Ableitung' : 'Mit dem Fehler'} dort: ${unbroken(`\\approx ${decimal(overlayValue)}`)}${overlayFits ? ', passt.' : ', passt nicht.'}`} inline />
            </p>
          )}
        </div>
        <RichText text={caption} className="block text-sm text-zinc-600 text-pretty" inline />
      </figcaption>
    </figure>
  )
}
