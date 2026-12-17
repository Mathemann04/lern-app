import { useState } from 'react'
import { CLASSES_PLOT, CURVES_PLOT, FRACTURE_NAMES, type FractureKind, MATERIAL_CLASS_NAMES, classesLayout, compareLayout, fractureRadius, trueLayout } from '../../engine/wk/compare.ts'
import type { ClassesFigure, CompareFigure, FractureFigure, TrueStressFigure } from '../../engine/wk/figures.ts'
import type { AxisScale } from '../../engine/wk/specimen.ts'
import type { Xy } from '../../engine/wk/tensile.ts'
import { RichText } from '../RichText.tsx'

// Bilder „Werkstoffe vergleichen“ (M5 Schritt 4b-2, Ids „wk-vg“, „wk-wkl“, „wk-bruch“, „wk-ws“ in engine/wk/figures.ts). Lage aller
// Teile rechnet engine/wk/compare.ts; hier wird nur gezeichnet, hell und dunkel über die Variablen der Bilder.
// - Zwei Kurven A (--vec-b) und B (--vec-a, gestrichelt): Umschalter „Ganze Kurven“ / „Anfang“ und „Fläche zeigen“ (Fläche unter
//   den Kurven getönt); Knöpfe mit aria-pressed, ohne Bewegung.
// - Drei Werkstoffklassen schematisch, ohne Zahlen an den Achsen; Nummern oder Namen am Bruch (×).
// - Spröd- und Verformungsbruch: Probe von der Seite, daneben die Bruchfläche von oben mit dem Querschnitt vorher gestrichelt.
// - Nenn- und wahre Spannung: Nennspannung durchgezogen (--vec-b), wahre Spannung gestrichelt (--vec-r).

const BUTTON = 'inline-flex min-h-11 items-center rounded-xl border-2 px-3 text-sm font-medium'
const COLORS = ['var(--vec-b)', 'var(--vec-a)', 'var(--vec-r)']
const DASHES = [undefined, '7 4', '2.5 3.5']

const de = (x: number) => String(Math.round(x * 1000) / 1000).replace('.', ',')
const steps = (a: AxisScale) => Array.from({ length: Math.round(a.max / a.step) + 1 }, (_, i) => Math.round(i * a.step * 1e6) / 1e6)
const pts = (list: readonly Xy[]) => list.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')

function Cross({ at, color }: { at: Xy; color: string }) {
  const r = 4
  return <path d={`M${at.x - r} ${at.y - r} L${at.x + r} ${at.y + r} M${at.x - r} ${at.y + r} L${at.x + r} ${at.y - r}`} stroke={color} strokeWidth={2.2} strokeLinecap="round" data-break="" />
}

// Achsen mit Pfeilen; mit Skalen auch Striche und Zahlen
function Axes({ plot, x, y, xName, yName }: { plot: { x0: number; x1: number; y0: number; y1: number }; x?: AxisScale; y?: AxisScale; xName: string; yName: string }) {
  const { x0, x1, y0, y1 } = plot
  const px = (v: number) => x0 + (v / x!.max) * (x1 - x0)
  const py = (v: number) => y1 - (v / y!.max) * (y1 - y0)
  const xs = x ? steps(x) : []
  const every = xs.length > 8 ? 2 : 1
  return (
    <g>
      <line x1={x0} x2={x1 + 6} y1={y1} y2={y1} stroke="var(--vec-axis)" strokeWidth={1.2} />
      <line x1={x0} x2={x0} y1={y1} y2={y0 - 8} stroke="var(--vec-axis)" strokeWidth={1.2} />
      <path d={`M${x1 + 11} ${y1} l-6 -3.5 v7 Z`} fill="var(--vec-axis)" />
      <path d={`M${x0} ${y0 - 13} l-3.5 6 h7 Z`} fill="var(--vec-axis)" />
      <g className="fill-zinc-600">
        {xs.map((t, i) => (
          <g key={`x${t}`}>
            <line x1={px(t)} x2={px(t)} y1={y1} y2={y1 + 4} stroke="var(--vec-axis)" strokeWidth={1.1} />
            {i % every === 0 && (
              <text x={px(t)} y={y1 + 16} fontSize={10.5} textAnchor="middle">
                {de(t)}
              </text>
            )}
          </g>
        ))}
        {y &&
          steps(y).map((t) => (
            <g key={`y${t}`}>
              <line x1={x0 - 4} x2={x0} y1={py(t)} y2={py(t)} stroke="var(--vec-axis)" strokeWidth={1.1} />
              <text x={x0 - 6} y={py(t) + 3.5} fontSize={10.5} textAnchor="end">
                {de(t)}
              </text>
            </g>
          ))}
      </g>
      <text x={x0 + 8} y={12} fontSize={11.5} className="fill-zinc-700">
        {yName}
      </text>
      <text x={x1 + 8} y={y1 + (x ? 32 : 18)} fontSize={11.5} textAnchor="end" className="fill-zinc-700">
        {xName}
      </text>
    </g>
  )
}

// ---------------------------------------------------------------- Zwei Kurven A und B

const valueLine = (f: CompareFigure, i: number) => {
  const s = f.specs[i]
  const y = s.yield.kind === 'ausgepraegt' ? String.raw`R_{eH} = ${s.yield.ReH}\,\mathrm{N/mm^2}$, $R_{eL} = ${s.yield.ReL}` : String.raw`R_{p0{,}2} = ${s.yield.Rp}`
  return String.raw`$${y}\,\mathrm{N/mm^2}$, $R_m = ${s.Rm}\,\mathrm{N/mm^2}$, $A = ${de(s.A).replace(',', '{,}')}\,\%$, $E = ${s.E}\,\mathrm{GPa}$`
}

export function CompareChartView({ figure }: { figure: CompareFigure }) {
  const [view, setView] = useState(figure.view)
  const [area, setArea] = useState(figure.area)
  const layout = compareLayout(figure.specs, view)
  const { width: W, height: H } = CURVES_PLOT
  const showArea = area && view === 'ganz'
  return (
    <div className="space-y-2" data-testid="compare-figure" data-view={view} data-area={showArea ? '' : undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md">
        <Axes plot={CURVES_PLOT} x={layout.x} y={layout.y} xName="ε in %" yName="σ in N/mm²" />
        {showArea && layout.curves.map((c, i) => <polygon key={`f${c.name}`} points={pts(c.area)} fill={COLORS[i]} fillOpacity={0.16} stroke="none" data-area={c.name} />)}
        {layout.curves.map((c, i) => (
          <g key={c.name} data-curve={c.name}>
            <polyline points={pts(c.points)} fill="none" stroke={COLORS[i]} strokeWidth={i === 0 ? 2.6 : 2.3} strokeDasharray={DASHES[i]} strokeLinejoin="round" />
            {c.end && <Cross at={c.end} color={COLORS[i]} />}
            <text x={c.label.x} y={c.label.y} fontSize={13} fontWeight={700} fill={COLORS[i]} stroke="var(--surface)" strokeWidth={3.5} paintOrder="stroke" textAnchor="middle" data-name={c.name}>
              {c.name}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex flex-wrap gap-2 px-1" role="group" aria-label="Ansicht">
        <button type="button" aria-pressed={view === 'ganz'} onClick={() => setView('ganz')} className={`${BUTTON} ${view === 'ganz' ? 'border-accent-600 bg-raised' : 'border-zinc-300'}`} data-testid="compare-view-whole">
          Ganze Kurven
        </button>
        <button type="button" aria-pressed={view === 'anfang'} onClick={() => setView('anfang')} className={`${BUTTON} ${view === 'anfang' ? 'border-accent-600 bg-raised' : 'border-zinc-300'}`} data-testid="compare-view-start">
          Anfang
        </button>
        {view === 'ganz' && (
          <button type="button" aria-pressed={area} onClick={() => setArea(!area)} className={`${BUTTON} ${area ? 'border-accent-600 bg-raised' : 'border-zinc-300'}`} data-testid="compare-area">
            Fläche zeigen
          </button>
        )}
      </div>
      <ul className="space-y-0.5 px-1 text-sm text-zinc-700" aria-label="Werkstoffe">
        {figure.specs.map((_, i) => (
          <li key={i} className="flex items-baseline gap-2">
            <svg width="22" height="10" aria-hidden className="shrink-0">
              <line x1="1" x2="21" y1="5" y2="5" stroke={COLORS[i]} strokeWidth={2.4} strokeDasharray={DASHES[i]} />
            </svg>
            <span>
              <span className="font-semibold">Werkstoff {String.fromCharCode(65 + i)}</span>
              {figure.values && (
                <>
                  : <RichText text={valueLine(figure, i)} inline />
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------------------------------------------------------------- Drei Werkstoffklassen

export function ClassesChartView({ figure }: { figure: ClassesFigure }) {
  const layout = classesLayout(figure.order, figure.variant)
  const { width: W, height: H } = CLASSES_PLOT
  return (
    <div data-testid="classes-figure" data-order={figure.order.join('.')}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md">
        <Axes plot={CLASSES_PLOT} xName="ε" yName="σ" />
        {layout.curves.map((c, i) => (
          <g key={c.cls} data-curve={i + 1} data-class={c.cls}>
            <polyline points={pts(c.points)} fill="none" stroke={COLORS[i]} strokeWidth={2.6} strokeDasharray={DASHES[i]} strokeLinejoin="round" />
            <Cross at={c.end} color={COLORS[i]} />
            {figure.labeled ? (
              <text x={c.label.x - 6} y={c.label.y + 4} fontSize={12} fontWeight={700} fill={COLORS[i]} stroke="var(--surface)" strokeWidth={3.5} paintOrder="stroke" textAnchor={c.cls === 'kunststoff' ? 'end' : 'start'} data-label={c.cls}>
                {MATERIAL_CLASS_NAMES[c.cls]}
              </text>
            ) : (
              <g data-mark={i + 1}>
                <circle cx={c.label.x} cy={c.label.y} r={10} className="fill-surface" stroke={COLORS[i]} strokeWidth={1.8} />
                <text x={c.label.x} y={c.label.y + 4.2} fontSize={12} fontWeight={700} textAnchor="middle" className="fill-zinc-800">
                  {i + 1}
                </text>
              </g>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------- Spröd- und Verformungsbruch

const SIDE = { height: 168, top: 12, gap: 8, r0: 17 } as const
const COL_W = 170

// Bruchkante: spröde fast gerade, verformt zerklüftet (feste Zacken, damit das Bild immer gleich aussieht)
function edge(kind: FractureKind, r: number, cx: number, y: number, dir: 1 | -1): string {
  const n = 7
  const out: string[] = []
  for (let i = 0; i <= n; i++) {
    const x = cx - r + (2 * r * i) / n
    const jag = kind === 'sproede' ? 0 : [0, 2.6, -1.8, 3.2, -2.4, 2, -1.4, 0][i]
    out.push(`L${x.toFixed(1)} ${(y + dir * jag).toFixed(1)}`)
  }
  return out.join(' ')
}

function Fracture({ kind, x, labeled }: { kind: FractureKind; x: number; labeled: boolean }) {
  const cx = x + 46
  const mid = SIDE.top + SIDE.height / 2
  const half = SIDE.height / 2 - SIDE.gap / 2
  const k = SIDE.r0
  // Umriss einer Hälfte: von der Einspannseite (t = 1) zur Bruchfläche (t = 0)
  const outline = (sign: 1 | -1) => {
    const yAt = (t: number) => mid - sign * (SIDE.gap / 2 + half * t)
    const left: string[] = []
    const right: string[] = []
    for (let i = 0; i <= 20; i++) {
      const t = 1 - i / 20
      const r = k * fractureRadius(kind, t)
      left.push(`${i === 0 ? 'M' : 'L'}${(cx - r).toFixed(1)} ${yAt(t).toFixed(1)}`)
      right.unshift(`L${(cx + r).toFixed(1)} ${yAt(t).toFixed(1)}`)
    }
    const r0 = k * fractureRadius(kind, 0)
    return `${left.join(' ')} ${edge(kind, r0, cx, yAt(0), sign === 1 ? -1 : 1)} ${right.join(' ')} Z`
  }
  const rMin = k * fractureRadius(kind, 0)
  const top = { x: x + 122, y: mid - 8 }
  return (
    <g data-fracture={kind}>
      <path d={outline(1)} className="fill-zinc-200 stroke-zinc-600" strokeWidth={1.4} strokeLinejoin="round" />
      <path d={outline(-1)} className="fill-zinc-200 stroke-zinc-600" strokeWidth={1.4} strokeLinejoin="round" />
      {/* Bruchfläche von oben: Querschnitt vorher gestrichelt */}
      <circle cx={top.x} cy={top.y} r={k * 1.25} fill="none" className="stroke-zinc-500" strokeWidth={1.2} strokeDasharray="4 3" />
      <circle cx={top.x} cy={top.y} r={rMin * 1.25} className="fill-zinc-300 stroke-zinc-700" strokeWidth={1.3} data-surface={kind} />
      {kind === 'verformt' &&
        [
          [-4, -3],
          [3, -5],
          [5, 2],
          [-2, 5],
          [-6, 1],
          [1, 0],
          [6, -2],
        ].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={top.x + dx * (rMin / 11)} cy={top.y + dy * (rMin / 11)} r={1.3} className="fill-zinc-600" />)}
      <text x={top.x} y={top.y + k * 1.25 + 15} fontSize={10.5} textAnchor="middle" className="fill-zinc-600">
        von oben
      </text>
      {labeled && (
        <text x={x + COL_W / 2} y={SIDE.top + SIDE.height + 18} fontSize={12} fontWeight={700} textAnchor="middle" className="fill-zinc-800" data-label={kind}>
          {FRACTURE_NAMES[kind]}
        </text>
      )}
    </g>
  )
}

export function FractureView({ figure }: { figure: FractureFigure }) {
  const W = COL_W * figure.shown.length
  const H = SIDE.top + SIDE.height + (figure.labeled ? 28 : 8)
  return (
    <div data-testid="fracture-figure" data-shown={figure.shown.join('.')}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figure.description} className={`mx-auto block h-auto w-full ${figure.shown.length > 1 ? 'max-w-md' : 'max-w-56'}`}>
        {figure.shown.map((k, i) => (
          <Fracture key={k} kind={k} x={i * COL_W} labeled={figure.labeled} />
        ))}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------- Nenn- und wahre Spannung

export function TrueStressView({ figure }: { figure: TrueStressFigure }) {
  const layout = trueLayout(figure.spec, figure.z, figure.mark)
  const { width: W, height: H } = CURVES_PLOT
  return (
    <div className="space-y-2" data-testid="true-figure" data-mark={figure.mark === null ? undefined : String(figure.mark)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md">
        <Axes plot={CURVES_PLOT} x={layout.x} y={layout.y} xName="ε in %" yName="σ in N/mm²" />
        <polyline points={pts(layout.nominal)} fill="none" stroke={COLORS[0]} strokeWidth={2.6} strokeLinejoin="round" data-curve="nominal" />
        <polyline points={pts(layout.true)} fill="none" stroke={COLORS[2]} strokeWidth={2.4} strokeDasharray="7 4" strokeLinejoin="round" data-curve="true" />
        <Cross at={layout.nominal[layout.nominal.length - 1]} color={COLORS[0]} />
        <Cross at={layout.true[layout.true.length - 1]} color={COLORS[2]} />
        {layout.mark && (
          <g data-point="">
            <line x1={layout.mark.nominal.x} x2={layout.mark.true.x} y1={layout.mark.nominal.y} y2={layout.mark.true.y} className="stroke-zinc-500" strokeWidth={1.2} strokeDasharray="3 3" />
            <circle cx={layout.mark.nominal.x} cy={layout.mark.nominal.y} r={3.6} fill="var(--surface)" stroke={COLORS[0]} strokeWidth={2} />
            <circle cx={layout.mark.true.x} cy={layout.mark.true.y} r={3.6} fill="var(--surface)" stroke={COLORS[2]} strokeWidth={2} />
          </g>
        )}
      </svg>
      <ul className="space-y-0.5 px-1 text-sm text-zinc-700" aria-label="Kurven">
        <li className="flex items-baseline gap-2">
          <svg width="22" height="10" aria-hidden className="shrink-0">
            <line x1="1" x2="21" y1="5" y2="5" stroke={COLORS[0]} strokeWidth={2.4} />
          </svg>
          <span>
            Nennspannung <RichText text={String.raw`$\sigma = \frac{F}{S_0}$`} inline />
          </span>
        </li>
        <li className="flex items-baseline gap-2">
          <svg width="22" height="10" aria-hidden className="shrink-0">
            <line x1="1" x2="21" y1="5" y2="5" stroke={COLORS[2]} strokeWidth={2.4} strokeDasharray="7 4" />
          </svg>
          <span>
            Wahre Spannung <RichText text={String.raw`$\sigma_w = \frac{F}{S}$`} inline /> mit dem Querschnitt im Augenblick
          </span>
        </li>
      </ul>
    </div>
  )
}
