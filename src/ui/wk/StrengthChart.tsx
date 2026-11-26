import type { StrengthFigure } from '../../engine/wk/figures.ts'
import { diagramOf, phaseSystemById } from '../../engine/wk/phaseDiagram.ts'
import { type StrengthCurve, strengthAt, strengthCurve, strengthScale } from '../../engine/wk/strength.ts'
import { PhaseLayer } from './PhaseDiagram.tsx'
import { type Frame, framePx, framePy } from './phaseGeometry.ts'

// Festigkeit R_m über der Zusammensetzung (M5 Schritt 3b-2): oben das Zustandsdiagramm, darunter auf derselben Achse der
// Zusammensetzung die Kurve aus engine/wk/strength.ts, schematisch ohne Zahlen. Die Bänder unter dem Diagramm sind die Felder
// an seinem unteren Rand (Grund wie das Bild: ein Mischkristall, grau: zwei feste Phasen; ohne Beschriftung nur ihre Grenzen gestrichelt).
// Gestrichelte Linien führen von den Grenzen der Felder und vom eutektischen Punkt hinunter; die Gerade im Feld mit zwei
// Phasen ist gestrichelt, die Kurve in --vec-b. Als Antwort („nur“) nur die Kurve, klein. Ohne Bewegung.

const W = 340
const DIAGRAM: Frame = { x0: 46, x1: 328, y0: 20, y1: 156, names: 11.5 }
const PLOT = { y0: 170, y1: 252 }
const H = PLOT.y1 + 40

// Antwort: nur die Kurve
const CW = 200
const CHOICE = { x0: 14, x1: 190, y0: 16, y1: 96 }
const CH = CHOICE.y1 + 22

type Box = { x0: number; x1: number; y0: number; y1: number }

function Plot({ curve, box, scale, labeled, chord, mark, strong }: { curve: StrengthCurve; box: Box; scale: { lo: number; hi: number }; labeled: boolean; chord: boolean; mark: number | null; strong: boolean }) {
  const px = (c: number) => box.x0 + (c / 100) * (box.x1 - box.x0)
  const py = (r: number) => box.y1 - ((r - scale.lo) / (scale.hi - scale.lo)) * (box.y1 - box.y0)
  const borders = curve.bands.map((b) => b.to).filter((x) => x < 100)
  return (
    <g>
      {curve.bands.map((b) => (
        <rect
          key={b.field.id}
          x={px(b.from)}
          y={box.y0}
          width={px(b.to) - px(b.from)}
          height={box.y1 - box.y0}
          className={labeled && !b.solution ? 'fill-zinc-100' : 'fill-surface'}
          data-band={b.solution ? 'mischkristall' : 'gemisch'}
        />
      ))}
      {!labeled &&
        borders.map((x) => <line key={`g${x}`} x1={px(x)} x2={px(x)} y1={box.y0} y2={box.y1} className="stroke-zinc-400" strokeWidth={1} strokeDasharray="3 3" />)}
      <rect x={box.x0} y={box.y0} width={box.x1 - box.x0} height={box.y1 - box.y0} fill="none" stroke="var(--vec-axis)" strokeWidth={1.2} />
      {chord && curve.chord && (
        <line
          x1={px(curve.chord[0].c)}
          x2={px(curve.chord[1].c)}
          y1={py(curve.chord[0].r)}
          y2={py(curve.chord[1].r)}
          stroke="var(--vec-axis)"
          strokeWidth={1.4}
          strokeDasharray="5 4"
          data-chord=""
        />
      )}
      {mark !== null && <line x1={px(mark)} x2={px(mark)} y1={box.y0} y2={box.y1} stroke="var(--vec-b)" strokeWidth={1.4} strokeDasharray="4 3" />}
      <polyline
        points={curve.points.map((p) => `${px(p.c).toFixed(1)},${py(p.r).toFixed(1)}`).join(' ')}
        fill="none"
        stroke="var(--vec-b)"
        strokeWidth={strong ? 3 : 2.6}
        strokeLinejoin="round"
        data-curve="strength"
      />
      {chord && curve.eutectic && <circle cx={px(curve.eutectic.c)} cy={py(curve.eutectic.r)} r={3.4} fill="var(--surface)" stroke="var(--vec-b)" strokeWidth={2} data-eutectic="" />}
      {mark !== null && <circle cx={px(mark)} cy={py(strengthAt(curve, mark))} r={3.6} fill="var(--vec-b)" data-mark={mark} />}
    </g>
  )
}

export function StrengthChartView({ figure, size = 'card' }: { figure: StrengthFigure; size?: 'card' | 'choice' }) {
  const s = phaseSystemById(figure.system)!
  const d = diagramOf(s)
  const curve = strengthCurve(d, figure.wrong ?? undefined)!
  const scale = strengthScale(d)
  if (figure.only) {
    const px = (c: number) => CHOICE.x0 + (c / 100) * (CHOICE.x1 - CHOICE.x0)
    return (
      <svg
        viewBox={`0 0 ${CW} ${CH}`}
        role="img"
        aria-label={figure.description}
        className={size === 'choice' ? 'mx-auto block h-auto w-full max-w-[12rem]' : 'mx-auto block h-auto w-full max-w-xs'}
        data-testid="strength-figure"
        data-system={s.id}
        data-wrong={figure.wrong ?? ''}
        data-peak={curve.peak.c}
      >
        <Plot curve={curve} box={CHOICE} scale={scale} labeled={figure.labeled} chord={false} mark={figure.c0} strong />
        <text x={2} y={11} fontSize={12} className="fill-zinc-700">
          R
          <tspan baselineShift="sub" fontSize={9}>
            m
          </tspan>
        </text>
        {Array.from({ length: 11 }, (_, i) => i * 10).map((c) => (
          <line key={c} x1={px(c)} x2={px(c)} y1={CHOICE.y1} y2={CHOICE.y1 + (c % 50 === 0 ? 5 : 3)} stroke="var(--vec-axis)" strokeWidth={1.1} />
        ))}
        {[
          [0, s.a],
          [100, s.b],
        ].map(([c, symbol]) => (
          <text key={`e${c}`} x={px(Number(c))} y={CHOICE.y1 + 17} fontSize={12.5} fontWeight={700} textAnchor="middle" className="fill-zinc-800">
            {symbol}
          </text>
        ))}
      </svg>
    )
  }
  const px = framePx(DIAGRAM)
  const pyT = framePy(DIAGRAM, s)
  const borders = curve.bands.map((b) => b.to).filter((x) => x < 100)
  const point = d.points.find((p) => p.id === 'E')
  const box = { x0: DIAGRAM.x0, x1: DIAGRAM.x1, ...PLOT }
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={figure.description}
      className="mx-auto block h-auto w-full max-w-md"
      data-testid="strength-figure"
      data-system={s.id}
      data-peak={curve.peak.c}
    >
      <PhaseLayer
        d={d}
        frame={DIAGRAM}
        labeled={figure.labeled}
        colored={figure.labeled}
        numbered={false}
        point={null}
        tie={false}
        guides={false}
        highlight={null}
        vertical={figure.c0 ?? undefined}
        axisLabels={false}
      />
      {/* Verbindungen: Grenzen der Felder unten im Diagramm und der eutektische Punkt hinunter zur Kurve */}
      <g className="stroke-zinc-400" strokeWidth={1} strokeDasharray="3 3">
        {borders.map((x) => (
          <line key={`b${x}`} x1={px(x)} x2={px(x)} y1={DIAGRAM.y1} y2={PLOT.y0} />
        ))}
        {point && <line x1={px(point.c)} x2={px(point.c)} y1={pyT(point.t) + 4} y2={PLOT.y0} data-link="E" />}
      </g>
      {figure.c0 !== null && <line x1={px(figure.c0)} x2={px(figure.c0)} y1={DIAGRAM.y1} y2={PLOT.y0} stroke="var(--vec-b)" strokeWidth={1.4} strokeDasharray="4 3" />}
      <Plot curve={curve} box={box} scale={scale} labeled={figure.labeled} chord mark={figure.c0} strong={false} />
      <text x={4} y={PLOT.y0 + 4} fontSize={11.5} className="fill-zinc-700">
        R
        <tspan baselineShift="sub" fontSize={8.5}>
          m
        </tspan>
      </text>
      {/* Achse der Zusammensetzung wie im Diagramm */}
      {Array.from({ length: 11 }, (_, i) => i * 10).map((c) => (
        <line key={`x${c}`} x1={px(c)} x2={px(c)} y1={PLOT.y1} y2={PLOT.y1 + (c % 20 === 0 ? 6 : 4)} stroke="var(--vec-axis)" strokeWidth={1.2} />
      ))}
      {[20, 40, 60, 80].map((c) => (
        <text key={`xl${c}`} x={px(c)} y={PLOT.y1 + 18} fontSize={11} textAnchor="middle" className="fill-zinc-600">
          {c}
        </text>
      ))}
      {[
        [0, s.a],
        [100, s.b],
      ].map(([c, symbol]) => (
        <text key={`end${c}`} x={px(Number(c))} y={PLOT.y1 + 18} fontSize={12} fontWeight={700} textAnchor="middle" className="fill-zinc-800">
          {symbol}
        </text>
      ))}
      <text x={(DIAGRAM.x0 + DIAGRAM.x1) / 2} y={PLOT.y1 + 34} fontSize={11.5} textAnchor="middle" className="fill-zinc-700">
        Anteil {s.b} in Gew.-%
      </text>
    </svg>
  )
}
