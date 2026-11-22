import { COOLING_PLOT, coolingCurve, curvePoints } from '../../engine/wk/coolingCurve.ts'
import type { CoolingFigure } from '../../engine/wk/figures.ts'
import { LINE_NAMES_DATIVE, diagramOf, phaseSystemById } from '../../engine/wk/phaseDiagram.ts'
import { RichText } from '../RichText.tsx'
import { SpotMark, type SpotTap, type TapShape, TapLayer } from '../guided/SpotTap.tsx'
import { PhaseLayer } from './PhaseDiagram.tsx'
import { type Frame, framePx, framePy, temperatureTicks } from './phaseGeometry.ts'

// Abkühlkurve neben dem Zustandsdiagramm (M5 Schritt 2c-1, Konstruktionsansicht): links das Diagramm mit der Senkrechten
// der Legierung, rechts die Kurve auf derselben Temperaturachse, gestrichelte Linien von jedem Knick und Haltepunkt zur
// Linie, an der er entsteht. Die Kurve rechnet engine/wk/coolingCurve.ts. Senkrechte, Verbindungen und Kurve in --vec-b
// (sie gehören zusammen). Mit Namen: Punkte an den Knicken und darunter die Liste der Knicke und Haltepunkte; mit Nummern
// (zum Antippen): je Abschnitt eine Nummer rechts oberhalb, wo die Kurve nie verläuft (sie fällt nach rechts unten).
// Ohne Bewegung, also bei „Bewegung reduzieren“ gleich.

const W = 360
const H = 234
const FRAME: Frame = { x0: 40, x1: 206, y0: 20, y1: 192, names: 11 }
// Achsen der Kurve; die Kurve selbst liegt in COOLING_PLOT.width ab CURVE_X
const AXIS_X = 228
const CURVE_X = AXIS_X + 6
const AXIS_END = CURVE_X + COOLING_PLOT.width + 4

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
  // Nummern: Mitte des Abschnitts, 14 nach rechts oben (senkrecht zum Abschnitt); bei einem Haltepunkt darunter (dort ist frei:
  // Die Kurve kommt von links oben und läuft rechts weiter nach unten), damit sie der Nummer davor nicht zu nahe kommt
  const marks = ends.map((e, i) => {
    if (curve.pieces[i].kind === 'halt') return { x: (e.x1 + e.x2) / 2, y: e.y1 + 15 }
    const [dx, dy] = [e.x2 - e.x1, e.y2 - e.y1]
    const len = Math.hypot(dx, dy) || 1
    const x = Math.min(W - 11, Math.max(AXIS_X + 11, (e.x1 + e.x2) / 2 + (dy / len) * 14))
    const y = Math.max(11, (e.y1 + e.y2) / 2 - (dx / len) * 14)
    return { x, y }
  })
  return (
    <div className="space-y-2" data-testid="cooling-figure" data-system={s.id} data-alloy={figure.c0}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md">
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
        {figure.numbered && marks.map((m, i) => <SpotMark key={i} x={m.x} y={m.y} spot={String(i + 1)} tap={tap} />)}
      </svg>
      {figure.labeled && !figure.numbered && (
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
