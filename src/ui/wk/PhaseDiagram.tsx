import { useId, useMemo, useState } from 'react'
import type { PhaseFigure } from '../../engine/wk/figures.ts'
import {
  type Diagram,
  type DiagramType,
  type Field,
  LINE_NAMES,
  LINE_NAMES_DATIVE,
  type LineKind,
  type PointState,
  type Pt,
  cAt,
  defaultPoint,
  diagramOf,
  fieldOrder,
  fieldOutline,
  isCurveLine,
  labelSpots,
  lineMarks,
  linePoints,
  phaseSystemById,
  sampleCurve,
  stateAt,
  systemName,
  tRange,
} from '../../engine/wk/phaseDiagram.ts'
import { RichText } from '../RichText.tsx'
import { type SpotTap, SpotMark, type TapShape, TapLayer } from '../guided/SpotTap.tsx'
import { FULL_FRAME, type Frame, framePx, framePy, lineStyle, temperatureTicks } from './phaseGeometry.ts'

// Zustandsdiagramm eines Zweistoffsystems (M5 Schritt 2a): Felder, Linien, Punkt und Konode rechnet die Engine
// (engine/wk/phaseDiagram.ts), hier wird nur gezeichnet, als SVG in den Farben der App (hell und dunkel). Zum Anfassen mit
// Schiebereglern statt Ziehen (Plan: am Handy sicherer), ohne Bewegung, also auch bei „Bewegung reduzieren“ gleich.
// Linien in Farben: Liquidus blau, Solidus violett, Solvus gestrichelt, Waagrechten dunkel; ohne Beschriftung alle gleich.

const W = 340
const H = 230

const TYPE_SHORT: Readonly<Record<DiagramType, string>> = {
  immiscible: 'unmischbar',
  lens: 'Linse',
  eutectic: 'eutektisch',
  eutecticSolubility: 'Randlöslichkeit',
  peritectic: 'peritektisch',
}

// Zahl mit Dezimalkomma für Formeln, eine Nachkommastelle
const de = (x: number) => (Math.round(x * 10) / 10).toFixed(1).replace('.', '{,}')

// tap: nummerierte Felder zum Antippen (Schritt 2c-1, nur bei Bildern mit „nummern“) bzw. nummerierte Linien zum Beschriften
// (Schritt 2c-2, „linien“)
export function PhaseDiagramView({ figure, tap }: { figure: PhaseFigure; tap?: SpotTap }) {
  const [systemId, setSystemId] = useState(figure.systems[0])
  const d = diagramOf(phaseSystemById(systemId)!)
  const [point, setPoint] = useState<Pt | null>(() => figure.point ?? (figure.interactive ? defaultPoint(d) : null))
  function choose(id: string) {
    setSystemId(id)
    setPoint(defaultPoint(diagramOf(phaseSystemById(id)!)))
  }
  return (
    <div className="space-y-3" data-testid="phase-figure" data-system={systemId}>
      {figure.systems.length > 1 && <TypePicker systems={figure.systems} current={systemId} onChoose={choose} />}
      <PhaseSvg
        d={d}
        labeled={figure.labeled}
        colored={figure.colored}
        numbered={figure.numbered}
        lineNumbers={figure.lineNumbers}
        tap={figure.numbered || figure.lineNumbers ? tap : undefined}
        point={point}
        tie={figure.tie || figure.interactive}
        guides={figure.interactive}
        highlight={figure.highlight}
        vertical={figure.vertical ?? undefined}
        label={figure.description}
      />
      {figure.colored && <LineLegend d={d} />}
      {figure.interactive && point && <PhaseControls d={d} point={point} onChange={setPoint} />}
    </div>
  )
}

function TypePicker({ systems, current, onChoose }: { systems: readonly string[]; current: string; onChoose: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Typ des Zustandsdiagramms">
      {systems.map((id) => {
        const s = phaseSystemById(id)!
        return (
          <button
            key={id}
            type="button"
            aria-pressed={id === current}
            onClick={() => onChoose(id)}
            className={`min-h-11 rounded-xl border-2 px-3 py-1 text-left text-sm leading-tight ${id === current ? 'border-accent-600 bg-accent-50' : 'border-zinc-300 bg-surface'}`}
          >
            <span className="block font-medium">{TYPE_SHORT[s.type]}</span>
            <span className="block text-zinc-600">{s.source ? systemName(s) : 'erfunden'}</span>
          </button>
        )
      })}
    </div>
  )
}

const LIQUID = new Set(['S', 'SA', 'SB'])

// Füllung: Schmelze hell in der Farbe des Gebiets, Schmelze mit Kristallen etwas kräftiger, eine feste Phase weiß, zwei
// feste Phasen grau
function fieldFill(f: Field): string {
  const liquids = f.phases.filter((p) => LIQUID.has(p.id)).length
  if (liquids === f.phases.length) return 'fill-accent-50'
  if (liquids > 0) return 'fill-accent-100'
  return f.phases.length === 1 ? 'fill-surface' : 'fill-zinc-100'
}

type LayerProps = {
  d: Diagram
  frame: Frame
  labeled: boolean
  colored: boolean
  numbered: boolean
  point: Pt | null
  tie: boolean
  guides: boolean
  highlight: string | null
  // Senkrechte der Legierung (Abkühlkurve daneben, Schritt 2c-1)
  vertical?: number
  // nummerierte Linien zum Beschriften (Schritt 2c-2; Nummern nach lineMarks)
  lineNumbers?: boolean
  // nummerierte Felder bzw. Linien zum Antippen (Schritt 2c-1)
  tap?: SpotTap
  // Zahlen und Namen unter der Achse der Zusammensetzung (ohne: Festigkeit darunter, Schritt 3b-2)
  axisLabels?: boolean
}

function PhaseSvg(props: Omit<LayerProps, 'frame'> & { label: string }) {
  const { d, point, labeled } = props
  const s = d.system
  const state = point ? stateAt(d, point.c, point.t) : null
  // ohne Beschriftung nennt auch die Vorlesehilfe das Feld nicht (sonst verriete sie die Antwort einer Ablesefrage)
  const where = !labeled ? '' : state ? `, im Feld ${state.field.name}` : ', auf einer Linie'
  const ariaLabel = point ? `${props.label} Punkt: ${point.c} % ${s.b} bei ${point.t} °C${where}.` : props.label
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="mx-auto block h-auto w-full max-w-md" data-field={state?.field.id ?? ''}>
      <PhaseLayer {...props} frame={FULL_FRAME} />
    </svg>
  )
}

// Inhalt des Diagramms (Felder, Achsen, Linien, Punkt, Konode, Namen bzw. Nummern) im Ausschnitt frame, als Gruppe in einem SVG
export function PhaseLayer({ d, frame, labeled, colored, numbered, lineNumbers, point, tie, guides, highlight, vertical, tap, axisLabels = true }: LayerProps) {
  const s = d.system
  const clip = useId()
  const { x0: X0, x1: X1, y0: Y0, y1: Y1 } = frame
  const px = framePx(frame)
  const py = framePy(frame, s)
  const path = (pts: readonly Pt[]) => `${pts.map((p, i) => `${i ? 'L' : 'M'}${px(p.c).toFixed(1)} ${py(p.t).toFixed(1)}`).join(' ')} Z`
  const spots = useMemo(() => (labeled || numbered ? labelSpots(d) : {}), [d, labeled, numbered])
  const order = numbered ? fieldOrder(d) : []
  // Linien: Streifen entlang der Linie (zum Antippen und für die Farbe darunter), Nummer auf der Linie
  const marks = lineNumbers ? (lineMarks(d) ?? []) : []
  const strip = (pts: readonly Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${px(p.c).toFixed(1)} ${py(p.t).toFixed(1)}`).join(' ')
  const shapes: TapShape[] = numbered
    ? order.map((id, i) => ({ spot: String(i + 1), d: path(fieldOutline(d.fields.find((f) => f.id === id)!)) }))
    : marks.map((m, i) => ({ spot: String(i + 1), d: strip(linePoints(d.lines.find((l) => l.id === m.line)!)), strip: 16 }))
  const state = point ? stateAt(d, point.c, point.t) : null
  const ends = tie && state?.phases.length === 2 ? state.phases : null
  const compact = X1 - X0 < 240
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        {d.fields.map((f) => (
          <path key={f.id} d={path(fieldOutline(f))} className={labeled ? fieldFill(f) : 'fill-surface'} data-area={f.id} />
        ))}
        {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      </g>
      <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} fill="none" stroke="var(--vec-axis)" strokeWidth={1.2} />
      {/* Achse der Zusammensetzung: Striche je 10 %, Zahlen je 20 %, an den Enden die reinen Stoffe */}
      {Array.from({ length: 11 }, (_, i) => i * 10).map((c) => (
        <line key={`x${c}`} x1={px(c)} x2={px(c)} y1={Y1} y2={Y1 + (c % 20 === 0 ? 6 : 4)} stroke="var(--vec-axis)" strokeWidth={1.2} />
      ))}
      {axisLabels && (
        <>
          {[20, 40, 60, 80].map((c) => (
            <text key={`xl${c}`} x={px(c)} y={Y1 + 18} fontSize={11} textAnchor="middle" className="fill-zinc-600">
              {c}
            </text>
          ))}
          {[
            [0, s.a],
            [100, s.b],
          ].map(([c, symbol]) => (
            <text key={`end${c}`} x={px(Number(c))} y={Y1 + 18} fontSize={12} fontWeight={700} textAnchor="middle" className="fill-zinc-800">
              {symbol}
            </text>
          ))}
          <text x={(X0 + X1) / 2} y={Y1 + 34} fontSize={11.5} textAnchor="middle" className="fill-zinc-700">
            {compact ? `${s.b} in Gew.-%` : `Anteil ${s.b} in Gew.-%`}
          </text>
        </>
      )}
      {/* Temperaturachse */}
      {temperatureTicks(s).map((t) => (
        <g key={`y${t}`}>
          <line x1={X0 - 5} x2={X0} y1={py(t)} y2={py(t)} stroke="var(--vec-axis)" strokeWidth={1.2} />
          <text x={X0 - 8} y={py(t) + 4} fontSize={11} textAnchor="end" className="fill-zinc-600">
            {t}
          </text>
        </g>
      ))}
      <text x={4} y={11} fontSize={11.5} className="fill-zinc-700">
        T in °C
      </text>
      {/* Senkrechte der Legierung (Abkühlkurve daneben) */}
      {vertical !== undefined && (
        <line x1={px(vertical)} x2={px(vertical)} y1={Y0} y2={Y1} stroke="var(--vec-b)" strokeWidth={1.6} strokeDasharray="4 3" data-vertical={vertical} />
      )}
      {/* Linien */}
      {/* die hervorgehobene Linie zuletzt, dick in der Farbe des Punkts */}
      {[...d.lines.filter((l) => l.id !== highlight), ...d.lines.filter((l) => l.id === highlight)].map((l) => {
        const marked = l.id === highlight
        const style = marked ? { stroke: 'var(--vec-b)' } : lineStyle(l.kind, colored)
        const common = {
          stroke: style.stroke,
          className: style.className,
          strokeWidth: marked ? 4.4 : 2.2,
          strokeDasharray: style.dash,
          fill: 'none',
          'data-line': l.kind,
          'data-highlight': marked ? 'true' : undefined,
        }
        if (isCurveLine(l)) {
          const [lo, hi] = tRange(l.curve)
          const pts = sampleCurve(l.curve, hi, lo, 40)
          return <polyline key={l.id} points={pts.map((p) => `${px(p.c).toFixed(1)},${py(p.t).toFixed(1)}`).join(' ')} strokeLinejoin="round" {...common} />
        }
        return <line key={l.id} x1={px(l.c1)} x2={px(l.c2)} y1={py(l.t)} y2={py(l.t)} {...common} />
      })}
      {/* besondere Punkte: Schmelztemperaturen, eutektischer und peritektischer Punkt */}
      {d.points.map((p) => (
        <g key={p.id}>
          <circle cx={px(p.c)} cy={py(p.t)} r={3} className="fill-zinc-700" />
          {labeled && (p.id === 'E' || p.id === 'P') && (
            <text x={px(p.c)} y={py(p.t) + 14} fontSize={11.5} fontWeight={700} textAnchor="middle" stroke="var(--surface)" strokeWidth={3} paintOrder="stroke" className="fill-zinc-800">
              {p.id}
            </text>
          )}
        </g>
      ))}
      {/* Hilfslinien und Konode, darüber die Namen der Felder (mit Rand in der Farbe des Grunds), zuletzt der Punkt */}
      {point && guides && (
        <g stroke="var(--vec-b)" strokeWidth={1} strokeDasharray="3 3" opacity={0.55}>
          <line x1={px(point.c)} x2={px(point.c)} y1={Y0} y2={Y1} />
          {!ends && <line x1={X0} x2={X1} y1={py(point.t)} y2={py(point.t)} />}
        </g>
      )}
      {point && ends && (
        <g data-testid="phase-tie">
          {guides &&
            ends.map((e) => <line key={`drop${e.phase.id}`} x1={px(e.c)} x2={px(e.c)} y1={py(point.t)} y2={Y1} stroke="var(--vec-b)" strokeWidth={1.2} strokeDasharray="2 3" />)}
          <line x1={px(ends[0].c)} x2={px(ends[1].c)} y1={py(point.t)} y2={py(point.t)} stroke="var(--vec-b)" strokeWidth={2.6} />
          {ends.map((e) => (
            <circle key={`end${e.phase.id}`} cx={px(e.c)} cy={py(point.t)} r={3.6} fill="var(--surface)" stroke="var(--vec-b)" strokeWidth={2} data-end={e.c} />
          ))}
        </g>
      )}
      {/* Namen der Felder */}
      {labeled &&
        d.fields.map((f) => {
          const spot = spots[f.id]
          if (!spot) return null
          return (
            <text
              key={`n${f.id}`}
              x={px(spot.c)}
              y={py(spot.t) + frame.names * 0.36}
              fontSize={frame.names}
              fontWeight={600}
              textAnchor="middle"
              stroke="var(--surface)"
              strokeWidth={3}
              strokeLinejoin="round"
              paintOrder="stroke"
              className="fill-zinc-800"
              data-label={f.id}
            >
              {f.display.map((p, i) => (
                <tspan key={p.id}>
                  {i > 0 ? ' + ' : ''}
                  {p.symbol}
                  {p.index && (
                    <tspan baselineShift="sub" fontSize={frame.names * 0.72}>
                      {p.index}
                    </tspan>
                  )}
                </tspan>
              ))}
            </text>
          )
        })}
      {/* Nummern der Felder (Schritt 2c-1): Antippen über die ganze Fläche des Felds oder die Nummer */}
      {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
      {order.map((id, i) => {
        const spot = spots[id]
        return spot ? <SpotMark key={`m${id}`} x={px(spot.c)} y={py(spot.t)} spot={String(i + 1)} tap={tap} /> : null
      })}
      {/* Nummern der Linien (Schritt 2c-2): auf der Linie, selbst zum Antippen */}
      {marks.map((m, i) => (
        <SpotMark key={`l${m.line}`} x={px(m.c)} y={py(m.t)} spot={String(i + 1)} tap={tap} hit={12} />
      ))}
      {point && <circle cx={px(point.c)} cy={py(point.t)} r={4.6} fill="var(--vec-b)" stroke="var(--surface)" strokeWidth={1.5} data-point={`${point.c}@${point.t}`} />}
    </g>
  )
}

const LEGEND_ORDER: readonly LineKind[] = ['liquidus', 'solidus', 'solvus', 'eutectic', 'peritectic', 'melting']

function LineLegend({ d }: { d: Diagram }) {
  const kinds = LEGEND_ORDER.filter((k) => d.lines.some((l) => l.kind === k))
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-zinc-600" aria-label="Linien">
      {kinds.map((k) => {
        const style = lineStyle(k, true)
        return (
          <li key={k} className="flex items-center gap-1.5">
            <svg width="24" height="8" aria-hidden className="shrink-0">
              <line x1="1" x2="23" y1="4" y2="4" stroke={style.stroke} className={style.className} strokeWidth={2.4} strokeDasharray={style.dash} />
            </svg>
            {LINE_NAMES[k]}
          </li>
        )
      })}
    </ul>
  )
}

function PhaseControls({ d, point, onChange }: { d: Diagram; point: Pt; onChange: (p: Pt) => void }) {
  const s = d.system
  return (
    <div className="space-y-1" data-testid="phase-controls">
      <Slider
        name="Legierung"
        min={0}
        max={100}
        step={1}
        value={point.c}
        latex={String.raw`c_0 = ${point.c}\,\%`}
        text={`${point.c} Prozent ${s.b}`}
        onChange={(c) => onChange({ c, t: point.t })}
      />
      <Slider
        name="Temperatur"
        min={s.tMin}
        max={s.tMax}
        step={5}
        value={point.t}
        latex={String.raw`T = ${point.t}\,^\circ\mathrm{C}`}
        text={`${point.t} Grad Celsius`}
        onChange={(t) => onChange({ c: point.c, t })}
      />
      <Readout d={d} point={point} state={stateAt(d, point.c, point.t)} />
    </div>
  )
}

function Slider(props: { name: string; min: number; max: number; step: number; value: number; latex: string; text: string; onChange: (v: number) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <span className="w-28 shrink-0 whitespace-nowrap" data-testid={`phase-value-${props.name}`}>
        <RichText text={`$${props.latex}$`} inline />
      </span>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        aria-label={props.name}
        aria-valuetext={props.text}
        className="h-11 w-full cursor-pointer accent-[var(--color-accent-600)]"
      />
    </label>
  )
}

// Was der Punkt zeigt: Feld, Konode (Zusammensetzungen der Phasen) und Anteile nach dem Hebelgesetz
function Readout({ d, point, state }: { d: Diagram; point: Pt; state: PointState | null }) {
  const s = d.system
  const lines: string[] = []
  if (point.c <= 0 || point.c >= 100) {
    const [symbol, t] = point.c <= 0 ? [s.a, s.tA] : [s.b, s.tB]
    lines.push(String.raw`Reines ${symbol}: Es schmilzt und erstarrt bei $${t}\,^\circ\mathrm{C}$, die Abkühlkurve hat dort einen Haltepunkt.`)
  } else if (!state) {
    const horizontal = d.lines.find((l) => !isCurveLine(l) && Math.abs(l.t - point.t) < 1e-6 && point.c >= l.c1 && point.c <= l.c2)
    const curve = d.lines.find((l) => {
      if (!isCurveLine(l)) return false
      const [lo, hi] = tRange(l.curve)
      return point.t >= lo && point.t <= hi && Math.abs(cAt(l.curve, point.t) - point.c) < 0.05
    })
    if (horizontal) lines.push(`Der Punkt liegt genau auf der ${LINE_NAMES_DATIVE[horizontal.kind]}. Dort sind drei Phasen im Gleichgewicht; das Hebelgesetz gilt nur knapp darüber oder darunter.`)
    else lines.push(`Der Punkt liegt genau auf der ${curve ? LINE_NAMES_DATIVE[curve.kind] : 'Grenze eines Felds'}. Verschiebe ihn ein wenig.`)
  } else {
    const f = state.field
    lines.push(`Feld: $${f.latex}$ (${f.name})`)
    if (state.phases.length === 2) {
      const [l, r] = state.phases
      lines.push(String.raw`Konode: $c_{${l.phase.latex}} = ${de(l.c)}\,\%$ und $c_{${r.phase.latex}} = ${de(r.c)}\,\%$ ${s.b}`)
      lines.push(String.raw`Anteile (Hebelgesetz): $w_{${l.phase.latex}} = ${de(100 * l.w)}\,\%$ und $w_{${r.phase.latex}} = ${de(100 * r.w)}\,\%$`)
      // Bei echten Systemen sind nur die Eckwerte echt (Regeln §3)
      if (s.source) lines.push('Werte aus dem vereinfachten Bild abgelesen, nicht aus einer Tabelle.')
    } else lines.push('Eine Phase: Sie hat die Zusammensetzung der Legierung.')
  }
  return (
    <div className="space-y-1 rounded-xl bg-surface px-3 py-2 text-sm text-zinc-700" data-testid="phase-readout" aria-live="polite">
      {lines.map((text) => (
        <RichText key={text} text={text} className="block" inline />
      ))}
    </div>
  )
}
