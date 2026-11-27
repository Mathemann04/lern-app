import { useId, useMemo } from 'react'
import type { Pt } from '../../engine/analysis/graph.ts'
import { type DiscSketch, discChoiceFigure } from '../../engine/curve/discSketch.ts'
import { gridLines, niceStep, tickText } from './graphAxes.ts'

// Skizze als Antwort bei der Kurvendiskussion mit e und ln (M13 Schritt 8b-2b, „Welche Skizze passt zu f?“): klein, ohne Knöpfe,
// wie die Skizzen der gebrochen-rationalen Funktionen (CurveChoice.tsx). Alle vier Skizzen einer Frage haben denselben Ausschnitt;
// unter dem Bild stehen die Zahlen der x-Achse, sonst keine. Asymptoten violett gestrichelt (die x-Achse auf der Seite, auf der die
// Kurve sich ihr nähert, die y-Achse bei ln, x = 1 bei x/ln x), Kurve blau, Kringel, wohin die Kurve bei 0⁺ läuft. marked (falsch
// gewählt): der Bereich, in dem die Skizze falsch ist, rot hinterlegt. Kurve und Ausschnitt rechnet engine/curve/discSketch.ts.

const W = 240
const PH = 150
const ROW = 18
const COLOR = { curve: 'var(--vec-a)', line: 'var(--vec-r)', bad: 'var(--vec-bad)' }

export function DiscChoice({ sketch, label, marked = false }: { sketch: DiscSketch; label: string; marked?: boolean }) {
  const fig = useMemo(() => discChoiceFigure(sketch), [sketch])
  const clip = useId()
  const v = fig.view
  const [w, h] = [v.x1 - v.x0, v.y1 - v.y0]
  const sx = (x: number) => ((x - v.x0) / w) * W
  const sy = (y: number) => PH - ((y - v.y0) / h) * PH
  const clamp = (y: number) => Math.max(-6 * h, Math.min(6 * h, y))
  const path = (seg: readonly Pt[]) => seg.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(2)} ${sy(clamp(y)).toFixed(2)}`).join('')
  const stepX = niceStep(w, 6)
  const [ticksX, ticksY] = [gridLines(v.x0, v.x1, stepX), gridLines(v.y0, v.y1, niceStep(h, 4))]
  // Zahlen der x-Achse unter dem Bild (ohne die am Rand, sie stießen an den Rahmen)
  const labels = ticksX.filter((x) => sx(x) > 8 && sx(x) < W - 8)
  const H = PH + 4 + ROW
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label} data-testid="curve-choice" data-variant={sketch.variant.kind}>
      <defs>
        <clipPath id={clip}>
          <rect x="0" y="0" width={W} height={PH} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        {marked &&
          fig.wrong.map((r, i) => (
            <rect key={`w${i}`} x={sx(r.from)} width={Math.max(4, sx(r.to) - sx(r.from))} y={0} height={PH} fill={COLOR.bad} fillOpacity="0.16" data-wrong-range />
          ))}
        {ticksX.map((x) => (
          <line key={`gx${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={PH} stroke="var(--vec-grid)" strokeWidth="1" />
        ))}
        {ticksY.map((y) => (
          <line key={`gy${y}`} y1={sy(y)} y2={sy(y)} x1={0} x2={W} stroke="var(--vec-grid)" strokeWidth="1" />
        ))}
        <line x1={0} x2={W} y1={sy(0)} y2={sy(0)} stroke="var(--vec-axis)" strokeWidth="1.4" />
        {sx(0) > 0 && sx(0) < W && <line y1={0} y2={PH} x1={sx(0)} x2={sx(0)} stroke="var(--vec-axis)" strokeWidth="1.4" />}
        {fig.lines.map((l, i) => (
          <line key={`a${i}`} x1={sx(l.from[0])} y1={sy(l.from[1])} x2={sx(l.to[0])} y2={sy(l.to[1])} stroke={COLOR.line} strokeWidth="1.6" strokeDasharray="5 4" data-asymptote />
        ))}
        {fig.curve.map((seg, i) => (
          <path key={`c${i}`} d={path(seg)} fill="none" stroke={COLOR.curve} strokeWidth="2.6" strokeLinejoin="round" data-curve />
        ))}
        {fig.holes.map(([x, y]) => (
          <circle key={`o${x}-${y}`} cx={sx(x)} cy={sy(y)} r="4" fill="var(--surface)" stroke={COLOR.curve} strokeWidth="2" data-hole={x} />
        ))}
      </g>
      <line x1={0} x2={W} y1={PH} y2={PH} stroke="var(--vec-grid)" strokeWidth="1" />
      {labels.map((x) => (
        <text key={`t${x}`} x={sx(x)} y={PH + ROW} fontSize="13" textAnchor="middle" fill="currentColor" className="text-zinc-700">
          {tickText(x, stepX)}
        </text>
      ))}
    </svg>
  )
}
