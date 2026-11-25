import { COOLING_PLOT, coolingCurve, curvePoints, pieceMarks } from '../../engine/wk/coolingCurve.ts'
import type { CoolingFigure } from '../../engine/wk/figures.ts'
import { LINE_NAMES_DATIVE, diagramOf, phaseSystemById } from '../../engine/wk/phaseDiagram.ts'
import { RichText } from '../RichText.tsx'
import { SpotMark, type SpotTap, type TapShape, TapLayer } from '../guided/SpotTap.tsx'
import { PhaseLayer } from './PhaseDiagram.tsx'
import { StructureDisc } from './StructureDisc.tsx'
import { type Frame, framePx, framePy, temperatureTicks } from './phaseGeometry.ts'

// Abkühlkurve neben dem Zustandsdiagramm (M5 Schritt 2c-1, Konstruktionsansicht): links das Diagramm mit der Senkrechten
// der Legierung, rechts die Kurve auf derselben Temperaturachse, gestrichelte Linien von jedem Knick und Haltepunkt zur
// Linie, an der er entsteht. Die Kurve rechnet engine/wk/coolingCurve.ts. Senkrechte, Verbindungen und Kurve in --vec-b
// (sie gehören zusammen). Mit Namen: Punkte an den Knicken und darunter die Liste der Knicke und Haltepunkte; mit Nummern
// (zum Antippen): je Abschnitt eine Nummer rechts oberhalb, wo die Kurve nie verläuft (sie fällt nach rechts unten).
// Ohne Bewegung, also bei „Bewegung reduzieren“ gleich. Mit Gefügekreisen (Schritt 3b-1, figure.stages): kleine Nummern an der
// Kurve wie beim Antippen, darunter eine Reihe Kreise mit denselben Nummern und die Liste „Gefüge“ statt der Knicke.

const W = 360
const H = 234
const FRAME: Frame = { x0: 40, x1: 206, y0: 20, y1: 192, names: 11 }
// Achsen der Kurve; die Kurve selbst liegt in COOLING_PLOT.width ab CURVE_X
const AXIS_X = 228
const CURVE_X = AXIS_X + 6
const AXIS_END = CURVE_X + COOLING_PLOT.width + 4

// Reihe der Gefügekreise unter dem Bild
const STAGE_GAP = 8
const STAGE_MAX_R = 40

function StageBadge({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g data-stage-mark={n}>
      <circle cx={x} cy={y} r={7.5} fill="var(--surface)" stroke="var(--vec-b)" strokeWidth={1.6} />
      <text x={x} y={y} fontSize={10.5} fontWeight={700} textAnchor="middle" dominantBaseline="central" fill="var(--vec-b)">
        {n}
      </text>
    </g>
  )
}

const EVENT_NAMES = { knick: 'Knick', halt: 'Haltepunkt', schwach: 'Schwacher Knick' } as const
const deText = (t: number) => String(t).replace('.', ',')

export function CoolingCurveView({ figure, tap }: { figure: CoolingFigure; tap?: SpotTap }) {
  const s = phaseSystemById(figure.system)!
  const d = diagramOf(s)
  const curve = coolingCurve(d, figure.c0)
  const px = framePx(FRAME)
  const py = framePy(FRAME, s)
  const tx = (time: number) => CURVE_X + (time / curve.duration) * COOLING_PLOT.width
  const points = curvePoints(curve)
  // Knicke und Haltepunkte: Ende jedes Abschnitts in einem Feld außer dem letzten
  const events = curve.pieces.flatMap((p, i) => (p.kind === 'field' && i < curve.pieces.length - 1 ? [{ x: tx(p.to), y: py(p.tLo) }] : []))
  const ends = curve.pieces.map((p) => {
    const [a, b] = p.kind === 'field' ? [p.tHi, p.tLo] : [p.t, p.t]
    return { x1: tx(p.from), y1: py(a), x2: tx(p.to), y2: py(b) }
  })
  const shapes: TapShape[] = ends.map((e, i) => ({ spot: String(i + 1), d: `M${e.x1.toFixed(1)} ${e.y1.toFixed(1)} L${e.x2.toFixed(1)} ${e.y2.toFixed(1)}`, strip: 22 }))
  // Nummern: Lage aus der Engine (dieselbe Rechnung prüft, dass sie weit genug auseinanderliegen)
  const marks = pieceMarks(curve).map((m) => ({ x: CURVE_X + m.x, y: FRAME.y0 + m.y }))
  const stages = figure.stages
  const n = stages?.length ?? 0
  const stageR = Math.min(STAGE_MAX_R, (W - 8 - (n - 1) * STAGE_GAP) / (2 * Math.max(1, n)))
  const stageX = (i: number) => (W - (n * 2 * stageR + (n - 1) * STAGE_GAP)) / 2 + stageR + i * (2 * stageR + STAGE_GAP)
  const stageY = H + stageR + 2
  const height = stages ? H + 2 * stageR + 6 : H
  return (
    <div className="space-y-2" data-testid="cooling-figure" data-system={s.id} data-alloy={figure.c0} data-stages={n || undefined}>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md">
        <PhaseLayer
          d={d}
          frame={FRAME}
          labeled={figure.labeled}
          colored={figure.labeled}
          numbered={false}
          point={null}
          tie={false}
          guides={false}
          highlight={null}
          vertical={figure.c0}
        />
        {/* Achsen der Kurve: dieselbe Temperatur wie links (Striche ohne Zahlen), Zeit ohne Einheit */}
        <line x1={AXIS_X} x2={AXIS_X} y1={FRAME.y0 - 6} y2={FRAME.y1} stroke="var(--vec-axis)" strokeWidth={1.2} />
        <line x1={AXIS_X} x2={AXIS_END} y1={FRAME.y1} y2={FRAME.y1} stroke="var(--vec-axis)" strokeWidth={1.2} />
        <path d={`M${AXIS_END + 5} ${FRAME.y1} l-6 -3.5 v7 Z`} fill="var(--vec-axis)" />
        <path d={`M${AXIS_X} ${FRAME.y0 - 11} l-3.5 6 h7 Z`} fill="var(--vec-axis)" />
        {temperatureTicks(s).map((t) => (
          <line key={t} x1={AXIS_X - 4} x2={AXIS_X} y1={py(t)} y2={py(t)} stroke="var(--vec-axis)" strokeWidth={1.2} />
        ))}
        <text x={AXIS_X + 8} y={11} fontSize={11.5} className="fill-zinc-700">
          T
        </text>
        <text x={(AXIS_X + AXIS_END) / 2} y={FRAME.y1 + 18} fontSize={11.5} textAnchor="middle" className="fill-zinc-700">
          Zeit t
        </text>
        {/* Verbindungen von der Senkrechten zu den Knicken und Haltepunkten */}
        <g stroke="var(--vec-b)" strokeWidth={1} strokeDasharray="3 3" opacity={0.6}>
          {events.map((e) => (
            <line key={`c${e.y}`} x1={px(figure.c0)} x2={e.x} y1={e.y} y2={e.y} />
          ))}
        </g>
        {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
        <polyline
          points={points.map((p) => `${tx(p.time).toFixed(1)},${py(p.t).toFixed(1)}`).join(' ')}
          fill="none"
          stroke="var(--vec-b)"
          strokeWidth={2.6}
          strokeLinejoin="round"
          data-curve="cooling"
        />
        {figure.labeled &&
          !figure.numbered &&
          events.map((e) => <circle key={`p${e.y}`} cx={e.x} cy={e.y} r={3.2} fill="var(--surface)" stroke="var(--vec-b)" strokeWidth={2} data-event="" />)}
        {tap && figure.numbered && <TapLayer shapes={shapes} tap={tap} part="over" />}
        {figure.numbered && marks.map((m, i) => <SpotMark key={i} x={m.x} y={m.y} spot={String(i + 1)} tap={tap} hit={12} />)}
        {stages && marks.map((m, i) => <StageBadge key={i} x={m.x} y={m.y} n={i + 1} />)}
        {stages?.map((st, i) => (
          <g key={`s${i}`} data-stage={i + 1}>
            <StructureDisc structure={st.structure} layout={figure.layout} cx={stageX(i)} cy={stageY} r={stageR} />
            <StageBadge x={stageX(i) - stageR * 0.74} y={stageY - stageR * 0.74} n={i + 1} />
          </g>
        ))}
      </svg>
      {stages && (
        <ol className="space-y-0.5 px-1 text-sm text-zinc-700" aria-label="Gefüge">
          {stages.map((st, i) => (
            <li key={i}>
              <span className="font-semibold">{i + 1}</span> {st.halt ? 'Haltepunkt: ' : ''}
              {st.text}
            </li>
          ))}
        </ol>
      )}
      {figure.labeled && !figure.numbered && !stages && (
        <ol className="space-y-0.5 px-1 text-sm text-zinc-700" aria-label="Knicke und Haltepunkte">
          {curve.events.map((e) => (
            <li key={e.t}>
              <RichText
                text={`${EVENT_NAMES[e.kind]} bei ${e.kind === 'halt' ? '' : 'etwa '}$${deText(e.kind === 'halt' ? e.t : Math.round(e.t / 5) * 5)}\\,^\\circ\\mathrm{C}$ ${e.kind === 'halt' ? 'auf der' : 'an der'} ${LINE_NAMES_DATIVE[e.line]}`}
                inline
              />
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
