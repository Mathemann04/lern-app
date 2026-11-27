import { useId, useMemo } from 'react'
import type { Pt } from '../../engine/analysis/graph.ts'
import { type DiscSketch, isDiscSketch } from '../../engine/curve/discSketch.ts'
import { type SketchChoice, choiceFigure } from '../../engine/curve/sketchChoice.ts'
import { DiscChoice } from './DiscChoice.tsx'
import { gridLines, niceStep, tickText } from './graphAxes.ts'

// Skizze als Antwort (M13 Schritt 6b-3, „Welche Skizze passt zu f?“): klein, ohne Knöpfe. Alle vier Skizzen einer Frage haben
// denselben Ausschnitt; unter dem Bild stehen nur die Stellen (Pole, Nullstellen, hebbare Lücken), sonst keine Zahlen. Pole und
// Asymptote violett gestrichelt, Kurve blau, hebbare Lücken als Kringel. marked (falsch gewählt): der Bereich, in dem die Skizze
// falsch ist, rot hinterlegt. Kurve und Ausschnitt rechnet engine/curve/sketchChoice.ts. Skizzen bei e und ln (seit 8b-2b) zeichnet
// DiscChoice.tsx.

const W = 240
const PH = 150
const ROW = 15
const COLOR = { curve: 'var(--vec-a)', line: 'var(--vec-r)', bad: 'var(--vec-bad)' }

export function CurveChoice({ choice, label, marked = false }: { choice: SketchChoice | DiscSketch; label: string; marked?: boolean }) {
  if (isDiscSketch(choice)) return <DiscChoice sketch={choice} label={label} marked={marked} />
  return <RationalChoice choice={choice} label={label} marked={marked} />
}

function RationalChoice({ choice, label, marked }: { choice: SketchChoice; label: string; marked: boolean }) {
  const fig = useMemo(() => choiceFigure(choice), [choice])
  const clip = useId()
  const v = fig.view
  const [w, h] = [v.x1 - v.x0, v.y1 - v.y0]
  const sx = (x: number) => ((x - v.x0) / w) * W
  const sy = (y: number) => PH - ((y - v.y0) / h) * PH
  const clamp = (y: number) => Math.max(-6 * h, Math.min(6 * h, y))
  const path = (seg: readonly Pt[]) => seg.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(2)} ${sy(clamp(y)).toFixed(2)}`).join('')
  const [ticksX, ticksY] = [gridLines(v.x0, v.x1, niceStep(w, 6)), gridLines(v.y0, v.y1, niceStep(h, 4))]
  const lineValue = (x: number) => fig.asymptote.reduceRight((acc, c) => acc * x + c, 0)
  const xAxis = sy(0)
  const yAxis = sx(0)
  // Stellen unter dem Bild (gleich in allen vier Skizzen der Frage)
  const points = [...new Set([...choice.fn.den.lins.map((l) => l.root), ...choice.fn.num.lins.map((l) => l.root)])].sort((a, b) => a - b)
  // nah beieinander: eine Zeile tiefer
  const rows: number[] = []
  points.forEach((a, k) => {
    const near = (row: number) => points.slice(0, k).some((b, j) => rows[j] === row && Math.abs(sx(a) - sx(b)) < 20)
    let row = 0
    while (near(row)) row++
    rows.push(row)
  })
  const H = PH + 8 + ROW * (Math.max(0, ...rows) + 1)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label} data-testid="curve-choice" data-variant={choice.variant.kind}>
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
        <line x1={0} x2={W} y1={xAxis} y2={xAxis} stroke="var(--vec-axis)" strokeWidth="1.4" />
        {yAxis > 0 && yAxis < W && <line y1={0} y2={PH} x1={yAxis} x2={yAxis} stroke="var(--vec-axis)" strokeWidth="1.4" />}
        {fig.poles.map((p) => (
          <line key={`p${p}`} x1={sx(p)} x2={sx(p)} y1={0} y2={PH} stroke={COLOR.line} strokeWidth="1.6" strokeDasharray="5 4" data-pole={p} />
        ))}
        <path d={`M0 ${sy(lineValue(v.x0)).toFixed(2)}L${W} ${sy(lineValue(v.x1)).toFixed(2)}`} stroke={COLOR.line} strokeWidth="1.6" strokeDasharray="5 4" fill="none" data-asymptote />
        {fig.curve.map((seg, i) => (
          <path key={`c${i}`} d={path(seg)} fill="none" stroke={COLOR.curve} strokeWidth="2.6" strokeLinejoin="round" data-curve />
        ))}
        {fig.hidden.map((b) => {
          const x = sx((b.from + b.to) / 2)
          const y = b.side > 0 ? 5 : PH - 5
          const d = b.side > 0 ? 1 : -1
          return <path key={`h${b.from}`} d={`M${x - 5} ${y + 8 * d}L${x} ${y}L${x + 5} ${y + 8 * d}M${x} ${y}L${x} ${y + 15 * d}`} fill="none" stroke={COLOR.curve} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        })}
        {fig.holes.map((o) => (
          <circle key={`o${o.at}`} cx={sx(o.at)} cy={sy(o.value)} r="4" fill="var(--surface)" stroke={COLOR.curve} strokeWidth="2" data-hole={o.at} />
        ))}
      </g>
      <line x1={0} x2={W} y1={PH} y2={PH} stroke="var(--vec-grid)" strokeWidth="1" />
      {points.map((a, k) => (
        <text key={`t${a}`} x={sx(a)} y={PH + 4 + ROW * (rows[k] + 1)} fontSize="13" textAnchor="middle" fill="currentColor" className="text-zinc-700">
          {tickText(a, 1)}
        </text>
      ))}
    </svg>
  )
}
