import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Pt } from '../../engine/analysis/graph.ts'
import { type Bar, type MirrorInput, mirrorFigure } from '../../engine/analysis/mirror.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { gridLines, niceStep, reducedMotion, tickText } from './graphAxes.ts'

// Bild „Spiegeln“ (M13 Schritt 5a-4, Tätigkeit „Funktionen“): quadratisches Koordinatensystem mit demselben Maßstab auf
// beiden Achsen, der Graph von f (blau), D_f als Balken an der x-Achse (blaugrün), W_f als Balken an der y-Achse (orange).
// Mit Umkehrfunktion klappt „Spiegeln“ eine Kopie des Graphen an der gestrichelten Winkelhalbierenden um: Jeder Punkt wandert
// senkrecht über die Gerade, (x, y) → (x + t(y − x), y + t(x − y)) mit t von 0 bis 1 (wie ein Blatt, das umgeklappt wird).
// Die Kopie wird violett zum Graphen von f^{-1}; die Balken klappen mit und tauschen dabei die Achse. P wandert zu P'.
// „Typischen Fehler zeigen“ blendet −f rot ein. Bei „Bewegung reduzieren“ springt das Bild gleich ans Ende.
// Die Engine (analysis/mirror.ts) rechnet Ausschnitt, Kurven, Balken und Asymptoten erst beim Zeigen.

const S = 300
const DURATION_MS = 2400
const COLOR = { f: 'var(--vec-a)', inv: 'var(--vec-r)', dom: 'var(--vec-c)', ran: 'var(--vec-b)', muted: 'var(--vec-muted)', bad: 'var(--vec-bad)' }

// Punkt nach dem Umklappen um den Anteil t (0: wie vorher, 1: an y = x gespiegelt)
const flip = ([x, y]: Pt, t: number): Pt => [x + t * (y - x), y + t * (x - y)]

export function MirrorGraph({ input }: { input: MirrorInput }) {
  const fig = useMemo(() => mirrorFigure(input), [input])
  const canMirror = !!fig.mirror
  const [t, setT] = useState(0)
  const [showMistake, setShowMistake] = useState(false)
  const frame = useRef<number | null>(null)
  const clip = useId()
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [],
  )

  function play() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (reducedMotion()) {
      setT(1)
      return
    }
    setT(0)
    const start = performance.now() + 150
    const tick = (now: number) => {
      const s = Math.min(1, Math.max(0, (now - start) / DURATION_MS))
      // wie eine Drehung um die Gerade: erst langsam, in der Mitte schnell, am Ende wieder langsam
      setT((1 - Math.cos(Math.PI * s)) / 2)
      frame.current = s < 1 ? requestAnimationFrame(tick) : null
    }
    frame.current = requestAnimationFrame(tick)
  }

  const v = fig.view
  const [w, h] = [v.x1 - v.x0, v.y1 - v.y0]
  const sx = (x: number) => ((x - v.x0) / w) * S
  const sy = (y: number) => S - ((y - v.y0) / h) * S
  const at = (p: Pt) => [sx(p[0]), sy(p[1])] as const
  const [stepX, stepY] = [niceStep(w, 6), niceStep(h, 6)]
  const [ticksX, ticksY] = [gridLines(v.x0, v.x1, stepX), gridLines(v.y0, v.y1, stepY)]
  const path = (seg: readonly Pt[], u: number) =>
    seg
      .map((p, i) => {
        const [X, Y] = at(flip(p, u))
        return `${i === 0 ? 'M' : 'L'}${X.toFixed(2)} ${Y.toFixed(2)}`
      })
      .join('')
  const done = t >= 1
  const moving = t > 0
  const point = fig.mirror?.point ?? null

  // Balken: an der x-Achse von (from, 0) bis (to, 0), an der y-Achse von (0, from) bis (0, to); beim Spiegeln klappen sie mit
  const barSegment = (b: Bar, onX: boolean): [Pt, Pt] => (onX ? [[b.from, 0], [b.to, 0]] : [[0, b.from], [0, b.to]])
  const bars = [
    ...fig.domainBars.map((b) => ({ bar: b, onX: true, color: COLOR.dom, kind: 'domain' })),
    ...fig.rangeBars.map((b) => ({ bar: b, onX: false, color: COLOR.ran, kind: 'range' })),
  ]

  // Namen der Balken: am längsten sichtbaren Teil, über der x-Achse bzw. rechts der y-Achse (die Zahlen an den Achsen stehen auf
  // der anderen Seite), an der x-Achse weiter rechts, an der y-Achse weiter oben (mittig lägen beide bei ℝ am Ursprung); am Rand
  // innen
  const barLabel = (list: readonly Bar[], onX: boolean, tex: string, color: string) => {
    if (list.length === 0) return null
    const widest = [...list].sort((a, b) => b.to - b.from - (a.to - a.from))[0]
    const mid = widest.from + (widest.to - widest.from) * (onX ? 0.78 : 0.7)
    const [X, Y] = onX ? at([mid, 0]) : at([0, mid])
    return onX ? { x: X, y: Y < 24 ? Y + 24 : Y - 7, tex, color } : { x: X > S - 44 ? X - 24 : X + 24, y: Y + 8, tex, color }
  }
  const labels = [
    ...(!moving ? [barLabel(fig.domainBars, true, 'D_f', COLOR.dom), barLabel(fig.rangeBars, false, 'W_f', COLOR.ran)] : []),
    ...(done ? [barLabel(fig.rangeBars, true, 'D_{f^{-1}}', COLOR.ran), barLabel(fig.domainBars, false, 'W_{f^{-1}}', COLOR.dom)] : []),
    { x: at(fig.label)[0], y: at(fig.label)[1] - 6, tex: 'f', color: COLOR.f },
    ...(done ? [{ x: at(flip(fig.label, 1))[0], y: at(flip(fig.label, 1))[1] - 6, tex: 'f^{-1}', color: COLOR.inv }] : []),
    ...(canMirror ? [{ x: S - 66, y: 44, tex: 'y = x', color: COLOR.muted }] : []),
    ...(point ? [{ x: at(point)[0], y: at(point)[1] - 8, tex: 'P', color: COLOR.f }] : []),
    ...(point && done ? [{ x: at(flip(point, 1))[0], y: at(flip(point, 1))[1] - 8, tex: "P'", color: COLOR.inv }] : []),
    ...(showMistake && fig.mirror ? [{ x: at([fig.label[0], -fig.label[1]])[0], y: at([fig.label[0], -fig.label[1]])[1] - 6, tex: '-f', color: COLOR.bad }] : []),
  ].filter((l): l is NonNullable<typeof l> => l !== null && l.x > -10 && l.x < S + 10 && l.y > 0 && l.y < S + 20)

  // rechter Winkel zwischen der Strecke P P' und der Winkelhalbierenden
  const rightAngle = (() => {
    if (!point || !done) return null
    const [P, M] = [at(point), at([(point[0] + point[1]) / 2, (point[0] + point[1]) / 2])]
    const len = Math.hypot(P[0] - M[0], P[1] - M[1])
    if (len < 12) return null
    const v = [((P[0] - M[0]) / len) * 7, ((P[1] - M[1]) / len) * 7]
    const u = [7 / Math.SQRT2, -7 / Math.SQRT2]
    return `M${M[0] + v[0]} ${M[1] + v[1]}L${M[0] + v[0] + u[0]} ${M[1] + v[1] + u[1]}L${M[0] + u[0]} ${M[1] + u[1]}`
  })()

  const caption = showMistake && fig.mistakeCaption ? fig.mistakeCaption : done && fig.mirroredCaption ? fig.mirroredCaption : fig.caption
  const xAxis = sy(0)
  const yAxis = sx(0)

  return (
    <figure className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3" data-testid="mirror-graph" data-mirrored={done ? '1' : '0'} aria-label={canMirror ? 'Graph von f und seine Spiegelung an y = x' : 'Graph von f mit Definitionsbereich und Wertemenge'}>
      <div className="relative mx-auto aspect-square w-full" style={{ maxWidth: 'min(300px, 36dvh)' }}>
        <svg viewBox={`0 0 ${S} ${S}`} className="h-full w-full" aria-hidden>
          <defs>
            <clipPath id={clip}>
              <rect x="0" y="0" width={S} height={S} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>
            {ticksX.map((x) => (
              <line key={`gx${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={S} stroke="var(--vec-grid)" strokeWidth="1" />
            ))}
            {ticksY.map((y) => (
              <line key={`gy${y}`} y1={sy(y)} y2={sy(y)} x1={0} x2={S} stroke="var(--vec-grid)" strokeWidth="1" />
            ))}
            <line x1={0} x2={S} y1={xAxis} y2={xAxis} stroke="var(--vec-axis)" strokeWidth="1.5" />
            <line y1={0} y2={S} x1={yAxis} x2={yAxis} stroke="var(--vec-axis)" strokeWidth="1.5" />
            {canMirror && <line x1={sx(v.x0)} y1={sy(v.x0)} x2={sx(v.x1)} y2={sy(v.x1)} stroke={COLOR.muted} strokeWidth="1.5" strokeDasharray="6 4" data-line="diagonal" />}
            {/* Asymptoten von f, beim Spiegeln klappt eine Kopie mit */}
            {fig.asymptotes.map((a, i) => {
              const ends: [Pt, Pt] = a.horizontal ? [[v.x0 - w, a.at], [v.x1 + w, a.at]] : [[a.at, v.y0 - h], [a.at, v.y1 + h]]
              return (
                <g key={`a${i}`}>
                  <line x1={at(ends[0])[0]} y1={at(ends[0])[1]} x2={at(ends[1])[0]} y2={at(ends[1])[1]} stroke={COLOR.muted} strokeWidth="1.2" strokeDasharray="4 4" data-line="asymptote" />
                  {moving && <line x1={at(flip(ends[0], t))[0]} y1={at(flip(ends[0], t))[1]} x2={at(flip(ends[1], t))[0]} y2={at(flip(ends[1], t))[1]} stroke={COLOR.inv} strokeOpacity="0.6" strokeWidth="1.2" strokeDasharray="4 4" />}
                </g>
              )
            })}
            {/* Balken (klappen beim Spiegeln mit) */}
            {bars.map(({ bar, onX, color, kind }, i) => {
              const [a, b] = barSegment(bar, onX).map((p) => at(flip(p, t)))
              return <line key={`b${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeOpacity="0.55" strokeWidth="7" data-bar={kind} />
            })}
            {showMistake && fig.mirror && fig.mirror.mistake.map((seg, i) => <path key={`m${i}`} d={path(seg, 0)} fill="none" stroke={COLOR.bad} strokeWidth="2.5" strokeLinejoin="round" data-curve="mistake" />)}
            {fig.curve.map((seg, i) => (
              <path key={`f${i}`} d={path(seg, 0)} fill="none" stroke={COLOR.f} strokeWidth="2.5" strokeLinejoin="round" data-curve="f" />
            ))}
            {moving && fig.curve.map((seg, i) => <path key={`i${i}`} d={path(seg, t)} fill="none" stroke={COLOR.inv} strokeWidth="2.5" strokeLinejoin="round" data-curve="inverse" />)}
            {/* Weg von P zu P' (senkrecht über die Winkelhalbierende) */}
            {point && moving && <line x1={at(point)[0]} y1={at(point)[1]} x2={at(flip(point, t))[0]} y2={at(flip(point, t))[1]} stroke={COLOR.muted} strokeWidth="1.5" strokeDasharray="3 3" />}
            {rightAngle && <path d={rightAngle} fill="none" stroke={COLOR.muted} strokeWidth="1.2" />}
            {/* Enden der Balken: voll = gehört dazu, leer = gehört nicht dazu */}
            {bars.flatMap(({ bar, onX, color }, i) =>
              (
                [
                  [bar.from, bar.fromEnd],
                  [bar.to, bar.toEnd],
                ] as const
              )
                .filter(([, end]) => end !== 'cut')
                .map(([v, end], j) => {
                  const [X, Y] = at(flip(onX ? [v, 0] : [0, v], t))
                  return <circle key={`be${i}-${j}`} cx={X} cy={Y} r="4.5" fill={end === 'in' ? color : 'var(--surface)'} stroke={color} strokeWidth="2" data-point={end === 'in' ? 'full' : 'hollow'} />
                }),
            )}
            {/* Enden der Kurve an einer Grenze von D_f, beim Spiegeln auch die Kopie */}
            {fig.ends.map((e, i) => (
              <g key={`e${i}`}>
                <circle cx={at(e.at)[0]} cy={at(e.at)[1]} r="4" fill={e.hollow ? 'var(--surface)' : COLOR.f} stroke={COLOR.f} strokeWidth="2" />
                {moving && <circle cx={at(flip(e.at, t))[0]} cy={at(flip(e.at, t))[1]} r="4" fill={e.hollow ? 'var(--surface)' : COLOR.inv} stroke={COLOR.inv} strokeWidth="2" />}
              </g>
            ))}
            {point && <circle cx={at(point)[0]} cy={at(point)[1]} r="4" fill={COLOR.f} />}
            {point && moving && <circle cx={at(flip(point, t))[0]} cy={at(flip(point, t))[1]} r="4" fill={COLOR.inv} />}
          </g>
          {ticksX.map((x) =>
            Math.abs(x) < stepX / 2 || sx(x) < 12 || sx(x) > S - 12 ? null : (
              <text key={`tx${x}`} x={sx(x)} y={Math.min(S - 3, Math.max(11, xAxis + 13))} fontSize="10" textAnchor="middle" fill="var(--vec-axis)">
                {tickText(x, stepX)}
              </text>
            ),
          )}
          {ticksY.map((y) =>
            Math.abs(y) < stepY / 2 || sy(y) < 10 || sy(y) > S - 10 ? null : (
              <text key={`ty${y}`} x={Math.max(3, yAxis - 4)} y={sy(y) + 3.5} fontSize="10" textAnchor={yAxis - 4 < 20 ? 'start' : 'end'} fill="var(--vec-axis)">
                {tickText(y, stepY)}
              </text>
            ),
          )}
        </svg>
        {labels.map((l, i) => (
          <span
            key={i}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-surface/80 px-0.5 text-sm leading-none"
            data-label
            style={{ left: `${(Math.min(Math.max(l.x, 18), S - 18) / S) * 100}%`, top: `${(Math.max(l.y, 16) / S) * 100}%`, color: l.color }}
          >
            <Formula tex={l.tex} />
          </span>
        ))}
      </div>
      <figcaption className="space-y-2">
        {canMirror && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <button
              type="button"
              onClick={play}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-zinc-300 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]"
            >
              <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                <path d="M2 1.2v9.6L10.4 6z" fill="currentColor" />
              </svg>
              Spiegeln
            </button>
            <button
              type="button"
              aria-pressed={showMistake}
              onClick={() => setShowMistake((v) => !v)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)] ${showMistake ? 'border-red-400 text-red-700' : 'border-zinc-300'}`}
            >
              {showMistake ? 'Fehler ausblenden' : 'Typischen Fehler zeigen'}
            </button>
          </div>
        )}
        <RichText text={caption} className="block text-sm text-zinc-600 text-pretty" inline />
      </figcaption>
    </figure>
  )
}
