import { useId } from 'react'
import { type DensityFigure, type LeverFigure, type TimelineFigure, type TreeFigure, type WkFigure as Figure, wkFigureById } from '../../engine/wk/figures.ts'
import { RichText } from '../RichText.tsx'
import type { SpotTap } from '../guided/SpotTap.tsx'
import { ClassesChartView, CompareChartView, FractureView, TrueStressView } from './CompareCharts.tsx'
import { CoolingCurveView } from './CoolingCurve.tsx'
import { ForceChartView } from './ForceChart.tsx'
import { MachineView } from './MachineView.tsx'
import { SpecimenView } from './SpecimenView.tsx'
import { PhaseDiagramView } from './PhaseDiagram.tsx'
import { PropertyBarsView } from './PropertyBars.tsx'
import { ConductorView, RodView, WallView } from './PropertySketches.tsx'
import { StrengthChartView } from './StrengthChart.tsx'
import { StructureView } from './StructureDisc.tsx'
import { TensileChartView } from './TensileChart.tsx'

// Bilder der Werkstoffkunde (M5 Schritt 1b): Baum der Werkstoffgruppen, Dichte-Skala, Zeitstrahl. Die Daten rechnet die
// Engine (engine/wk/figures.ts); hier wird nur gezeichnet, als SVG mit den Farben der App (hell und dunkel über die
// Tonleiter und die Variablen der Bilder). Ohne Bewegung, darum auch bei „Bewegung reduzieren“ gleich. Am Handy höchstens
// etwa ein Drittel der Bildschirmhöhe.

// Breite eines Textes in Einheiten des Bildes, geschätzt (je Zeichen; Großbuchstaben breiter)
function textWidth(text: string, size: number, bold = false): number {
  let units = 0
  for (const ch of text) units += /[A-ZÄÖÜ]/.test(ch) ? 0.66 : /[ijlt.,:;'’ ]/.test(ch) ? 0.3 : /[mw]/.test(ch) ? 0.8 : 0.53
  return units * size * (bold ? 1.04 : 1)
}

// tap: nummerierte Stellen zum Antippen (Schritt 2c-1), nur bei Bildern mit „nummern“
export function WkFigure({ id, tap }: { id: string; tap?: SpotTap }) {
  const figure = wkFigureById(id)
  if (!figure) return null
  return (
    <figure className="space-y-2 rounded-2xl bg-zinc-50 px-2 py-3 sm:px-3" data-testid="wk-figure" data-kind={figure.kind}>
      <WkDrawing figure={figure} tap={tap} />
      <figcaption className="px-1 text-sm text-zinc-600 text-pretty">
        <RichText text={figure.caption} inline />
      </figcaption>
    </figure>
  )
}

export function WkDrawing({ figure, tap }: { figure: Figure; tap?: SpotTap }) {
  if (figure.kind === 'tree') return <Tree figure={figure} />
  if (figure.kind === 'density') return <Density figure={figure} />
  // eigener Zustand (Schieberegler): bei einer neuen Id neu beginnen
  if (figure.kind === 'phase') return <PhaseDiagramView key={figure.id} figure={figure} tap={tap} />
  if (figure.kind === 'cooling') return <CoolingCurveView figure={figure} tap={tap} />
  if (figure.kind === 'lever') return <Lever figure={figure} />
  if (figure.kind === 'structure') return <StructureView figure={figure} />
  if (figure.kind === 'strength') return <StrengthChartView figure={figure} />
  if (figure.kind === 'tensile') return <TensileChartView figure={figure} tap={tap} />
  if (figure.kind === 'machine') return <MachineView figure={figure} tap={tap} />
  if (figure.kind === 'specimen') return <SpecimenView figure={figure} />
  if (figure.kind === 'force') return <ForceChartView key={figure.id} figure={figure} />
  // Umschalter der Ansicht: bei einer neuen Id neu beginnen
  if (figure.kind === 'compare') return <CompareChartView key={figure.id} figure={figure} />
  if (figure.kind === 'classes') return <ClassesChartView figure={figure} />
  if (figure.kind === 'fracture') return <FractureView figure={figure} />
  if (figure.kind === 'truestress') return <TrueStressView figure={figure} />
  if (figure.kind === 'property') return <PropertyBarsView figure={figure} />
  if (figure.kind === 'rod') return <RodView figure={figure} />
  if (figure.kind === 'conductor') return <ConductorView figure={figure} />
  if (figure.kind === 'wall') return <WallView figure={figure} />
  return <Timeline figure={figure} />
}

// ---------------------------------------------------------------- Baum

const TREE_W = 340
const ROW_H = 21
const INDENT = 16

function Tree({ figure }: { figure: TreeFigure }) {
  const rows = figure.rows
  const height = rows.length * ROW_H + 10
  const y = (i: number) => 5 + i * ROW_H + ROW_H / 2
  const x = (depth: number) => 8 + depth * INDENT
  const lastChild = (i: number) => rows.reduce((last, r, j) => (r.parent === i ? j : last), -1)
  return (
    <svg viewBox={`0 0 ${TREE_W} ${height}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md">
      {/* senkrechte Linien vom Knoten zu seinen Zweigen, dann je Zweig ein Stück waagrecht */}
      {rows.map((row, i) => {
        const last = lastChild(i)
        if (last < 0) return null
        const stem = x(row.depth) + 4
        return <line key={`v${i}`} x1={stem} x2={stem} y1={y(i) + 7} y2={y(last)} className="stroke-zinc-400" strokeWidth={1.2} />
      })}
      {rows.map((row, i) => {
        if (row.parent < 0) return null
        const stem = x(rows[row.parent].depth) + 4
        return (
          <line
            key={`h${i}`}
            x1={stem}
            x2={x(row.depth) - 3}
            y1={y(i)}
            y2={y(i)}
            className={row.marked ? 'stroke-accent-600' : 'stroke-zinc-400'}
            strokeWidth={row.marked ? 2 : 1.2}
          />
        )
      })}
      {/* hervorgehobener Weg: senkrechte Stücke bis zum markierten Zweig */}
      {rows.map((row, i) => {
        if (row.parent < 0 || !row.marked) return null
        const stem = x(rows[row.parent].depth) + 4
        return <line key={`m${i}`} x1={stem} x2={stem} y1={y(row.parent) + 7} y2={y(i)} className="stroke-accent-600" strokeWidth={2} />
      })}
      {rows.map((row, i) => (
        <TreeLabel key={row.id} row={row} x={x(row.depth)} y={y(i)} />
      ))}
    </svg>
  )
}

function TreeLabel({ row, x, y }: { row: TreeFigure['rows'][number]; x: number; y: number }) {
  const size = 12
  const bold = row.depth <= 1 || row.marked
  const right = TREE_W - 6
  if (row.hidden)
    return (
      <g data-row={row.id} data-hidden="true">
        <rect x={x - 3} y={y - 9} width={56} height={18} rx={5} fill="var(--surface)" stroke="var(--vec-b)" strokeWidth={1.5} strokeDasharray="4 3" />
        <text x={x + 25} y={y + 4} fontSize={size} fontWeight={700} textAnchor="middle" className="fill-zinc-800">
          ?
        </text>
      </g>
    )
  // Marken von rechts nach links; passen sie nicht neben den Namen, stehen sie zusammen in einer Marke, notfalls kleiner
  const labelEnd = x + textWidth(row.label, size, bold) + 10
  const separate = row.chips.reduce((sum, chip) => sum + textWidth(chip, 11, true) + 16, 0)
  const groups = row.chips.length > 1 && labelEnd + separate > right ? [row.chips.join(', ')] : row.chips
  const chipSize = groups.length === 1 && labelEnd + textWidth(groups[0], 11, true) + 12 > right ? 9.5 : 11
  const chips: { chip: string; left: number; w: number }[] = []
  for (const chip of [...groups].reverse()) {
    const w = textWidth(chip, chipSize, true) + 12
    chips.push({ chip, left: (chips.at(-1)?.left ?? right + 4) - 4 - w, w })
  }
  return (
    <g data-row={row.id} data-marked={row.marked ? 'true' : undefined}>
      {row.marked && <rect x={x - 4} y={y - 9} width={textWidth(row.label, size, true) + 8} height={18} rx={5} className="fill-accent-100" />}
      <text x={x} y={y + 4} fontSize={size} fontWeight={bold ? 600 : 400} className={row.marked ? 'fill-accent-800' : 'fill-zinc-800'}>
        {row.label}
      </text>
      {row.examples && (
        <text x={right} y={y + 4} fontSize={10.5} textAnchor="end" className="fill-zinc-500">
          {row.examples}
        </text>
      )}
      {chips.map(({ chip, left, w }) => (
        <g key={chip} data-chip={chip}>
          <rect x={left} y={y - 9} width={w} height={18} rx={9} fill="var(--surface)" stroke="var(--vec-b)" strokeWidth={1.5} />
          <text x={left + w / 2} y={y + 4} fontSize={chipSize} fontWeight={600} textAnchor="middle" className="fill-zinc-800">
            {chip}
          </text>
        </g>
      ))}
    </g>
  )
}

// ---------------------------------------------------------------- Dichte-Skala

const DENSITY_W = 340
const AXIS_Y = 76
const X0 = 18
const X1 = 322

type Label = { key: string; x: number; text: string; width: number; tier: number; kind: 'metal' | 'marked' | 'water' | 'iron' }

// Beschriftungen über der Achse in Stufen, damit sie sich nicht überdecken (die unterste, die frei ist)
function placeLabels(labels: Omit<Label, 'tier'>[]): Label[] {
  const ends: number[] = []
  return [...labels]
    .sort((a, b) => a.x - b.x)
    .map((label) => {
      const left = label.x - label.width / 2
      let tier = 0
      while (ends[tier] !== undefined && left < ends[tier] + 3) tier++
      ends[tier] = label.x + label.width / 2
      return { ...label, tier }
    })
}

function Density({ figure }: { figure: DensityFigure }) {
  const scale = (X1 - X0) / figure.max
  const px = (v: number) => X0 + v * scale
  const limitX = px(figure.limit)
  const height = figure.kg ? 118 : 102
  const labels = placeLabels([
    { key: 'wasser', x: px(figure.water), text: 'Wasser', width: textWidth('Wasser', 10.5), kind: 'water' },
    ...figure.dots.map((d) => {
      const text = d.marked ? `${d.symbol} ${d.text}` : d.symbol
      // Eisen bleibt immer grau: Es ist ein Eisenwerkstoff, kein Schwermetall
      return { key: d.symbol, x: px(d.value), text, width: textWidth(text, 11.5, d.marked), kind: d.group === 'eisen' ? ('iron' as const) : d.marked ? ('marked' as const) : ('metal' as const) }
    }),
  ])
  const tierY = (tier: number) => AXIS_Y - 10 - tier * 12
  const sampleHeavy = figure.sample ? figure.sample.value > figure.limit : null
  const ticks = Array.from({ length: figure.max + 1 }, (_, v) => v)
  const majors = ticks.filter((v) => v % 5 === 0)
  // Wert mit Einheit wie die Zahlen an der Achse; die Formel steht in der Unterschrift
  const sampleLabel = figure.sample ? `${figure.sample.text} g/cm³` : ''
  const sampleW = textWidth(sampleLabel, 11.5, true) + 14
  const sampleX = figure.sample ? Math.min(Math.max(px(figure.sample.value), sampleW / 2 + 2), DENSITY_W - sampleW / 2 - 2) : 0
  return (
    <svg viewBox={`0 0 ${DENSITY_W} ${height}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md" data-sample={figure.sample?.value ?? ''}>
      {/* Bereiche links und rechts der Grenze */}
      <rect x={X0} y={20} width={limitX - X0} height={AXIS_Y - 20} rx={4} className={sampleHeavy === false ? 'fill-accent-100' : 'fill-accent-50'} />
      <rect x={limitX} y={20} width={X1 - limitX} height={AXIS_Y - 20} rx={4} className={sampleHeavy === true ? 'fill-accent-100' : 'fill-zinc-100'} />
      <text x={(X0 + limitX) / 2} y={13} fontSize={11.5} fontWeight={600} textAnchor="middle" className={sampleHeavy === false ? 'fill-accent-800' : 'fill-zinc-700'}>
        Leichtmetalle
      </text>
      <text x={(limitX + X1) / 2} y={13} fontSize={11.5} fontWeight={600} textAnchor="middle" className={sampleHeavy === true ? 'fill-accent-800' : 'fill-zinc-700'}>
        Schwermetalle
      </text>
      <line x1={limitX} x2={limitX} y1={18} y2={AXIS_Y + 8} className="stroke-zinc-500" strokeWidth={1.5} strokeDasharray="4 3" data-limit={figure.limit} />
      {/* Achse mit Strichen je g/cm³ */}
      <line x1={X0} x2={X1} y1={AXIS_Y} y2={AXIS_Y} stroke="var(--vec-axis)" strokeWidth={2} strokeLinecap="round" />
      {ticks.map((v) => (
        <line key={v} x1={px(v)} x2={px(v)} y1={AXIS_Y} y2={AXIS_Y + (v % 5 === 0 ? 7 : 4)} stroke="var(--vec-axis)" strokeWidth={1.2} />
      ))}
      {majors.map((v) => (
        <text key={v} x={px(v)} y={AXIS_Y + 19} fontSize={11} fontWeight={v === figure.limit ? 600 : 400} textAnchor="middle" className="fill-zinc-700">
          {v === figure.limit ? `${v} g/cm³` : v}
        </text>
      ))}
      {figure.kg &&
        majors.map((v) => (
          <text key={`kg${v}`} x={px(v)} y={AXIS_Y + 35} fontSize={11} fontWeight={v === figure.limit ? 600 : 400} textAnchor="middle" className="fill-zinc-600" data-kg={v * 1000}>
            {v === figure.limit ? `${v * 1000} kg/m³` : v * 1000}
          </text>
        ))}
      {/* Wasser und Metalle auf der Achse, Namen darüber */}
      <circle cx={px(figure.water)} cy={AXIS_Y} r={3.5} fill="var(--surface)" stroke="var(--vec-axis)" strokeWidth={1.5} />
      {figure.dots.map((d) => (
        <circle
          key={d.symbol}
          cx={px(d.value)}
          cy={AXIS_Y}
          r={d.marked ? 5 : 4}
          data-dot={d.symbol}
          data-value={d.value}
          fill={d.marked && d.group !== 'eisen' ? 'var(--vec-b)' : undefined}
          className={d.group === 'eisen' ? 'fill-zinc-400' : d.marked ? undefined : 'fill-accent-600'}
        />
      ))}
      {/* Dichte aus der Aufgabe: Strich unter den Namen, damit sie lesbar bleiben */}
      {figure.sample && (
        <g data-testid="density-sample">
          <line x1={px(figure.sample.value)} x2={px(figure.sample.value)} y1={38} y2={AXIS_Y - 4} stroke="var(--vec-b)" strokeWidth={2} />
          <path d={`M${px(figure.sample.value) - 5} ${AXIS_Y - 9} L${px(figure.sample.value) + 5} ${AXIS_Y - 9} L${px(figure.sample.value)} ${AXIS_Y - 2} Z`} fill="var(--vec-b)" />
          <rect x={sampleX - sampleW / 2} y={22} width={sampleW} height={18} rx={9} fill="var(--surface)" stroke="var(--vec-b)" strokeWidth={1.5} />
          <text x={sampleX} y={35} fontSize={11.5} fontWeight={600} textAnchor="middle" className="fill-zinc-800">
            {sampleLabel}
          </text>
        </g>
      )}
      {labels.map((l) => (
        <g key={l.key}>
          {l.tier > 0 && <line x1={l.x} x2={l.x} y1={tierY(l.tier) + 3} y2={AXIS_Y - 6} className="stroke-zinc-400" strokeWidth={1} />}
          <text
            x={l.x}
            y={tierY(l.tier)}
            fontSize={l.kind === 'water' ? 10.5 : 11.5}
            fontWeight={l.kind === 'marked' ? 700 : l.kind === 'water' ? 400 : 600}
            textAnchor="middle"
            stroke="var(--surface)"
            strokeWidth={3}
            strokeLinejoin="round"
            paintOrder="stroke"
            className={l.kind === 'water' ? 'fill-zinc-500' : l.kind === 'iron' ? 'fill-zinc-600' : 'fill-zinc-800'}
          >
            {l.text}
          </text>
        </g>
      ))}
    </svg>
  )
}

// ---------------------------------------------------------------- Zeitstrahl

const TIME_W = 360
const T0 = 4
const T1 = 356
const BAR_H = 22
const ROW_Y = [20, 60] as const

// Zeile in zwei Hälften an einem Leerzeichen nahe der Mitte
function splitLine(text: string): [string, string] {
  const spaces = [...text.matchAll(/ /g)].map((m) => m.index!)
  const mid = text.length / 2
  const at = spaces.reduce((best, i) => (Math.abs(i - mid) < Math.abs(best - mid) ? i : best), spaces[0] ?? -1)
  return at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at + 1)]
}

function Timeline({ figure }: { figure: TimelineFigure }) {
  const gradient = useId()
  const tx = (v: number) => T0 + v * (T1 - T0)
  const eisen = figure.periods.find((p) => p.id === 'eisen')!
  const secondStart = Math.min(...figure.periods.filter((p) => p.row === 1).map((p) => p.from))
  const [lineA, lineB] = splitLine(figure.rows[1])
  return (
    <svg viewBox={`0 0 ${TIME_W} 122`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md" data-overlap={figure.overlap ? 'true' : undefined}>
      <defs>
        <linearGradient id={gradient} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopOpacity={0} style={{ stopColor: 'var(--accent-100)' }} />
          <stop offset="0.45" stopOpacity={1} style={{ stopColor: 'var(--accent-100)' }} />
        </linearGradient>
      </defs>
      {figure.overlap && (
        <rect x={tx(eisen.from) - 3} y={ROW_Y[0] - 4} width={tx(eisen.to) - tx(eisen.from) + 6} height={ROW_Y[1] + BAR_H - ROW_Y[0] + 8} rx={8} className="fill-accent-50" stroke="var(--vec-b)" strokeWidth={1.5} strokeDasharray="5 3" />
      )}
      <text x={T0} y={13} fontSize={10.5} className="fill-zinc-600">
        {figure.rows[0]}
      </text>
      <text x={tx(secondStart) - 6} y={ROW_Y[1] + 8} fontSize={10.5} textAnchor="end" className="fill-zinc-600">
        {lineA}
      </text>
      <text x={tx(secondStart) - 6} y={ROW_Y[1] + 20} fontSize={10.5} textAnchor="end" className="fill-zinc-600">
        {lineB}
      </text>
      {figure.periods.map((p) => {
        const left = tx(p.from) + 1
        const right = tx(p.to) - 1
        const top = ROW_Y[p.row]
        const first = p.from === 0
        const last = p.to === 1
        // die Neuzeit läuft als Pfeil bis heute weiter
        const shape = last
          ? `M${left + 6} ${top} H${right - 9} L${right} ${top + BAR_H / 2} L${right - 9} ${top + BAR_H} H${left + 6} Q${left} ${top + BAR_H} ${left} ${top + BAR_H - 6} V${top + 6} Q${left} ${top} ${left + 6} ${top} Z`
          : null
        const fillClass = p.row === 0 ? 'fill-accent-100' : 'fill-zinc-100'
        const strokeClass = p.row === 0 ? 'stroke-accent-600' : 'stroke-zinc-400'
        return (
          <g key={p.id} data-period={p.id} data-from={p.from} data-to={p.to} data-marked={p.marked ? 'true' : undefined}>
            {shape ? (
              <path d={shape} className={`${fillClass} ${p.marked ? '' : strokeClass}`} stroke={p.marked ? 'var(--vec-b)' : undefined} strokeWidth={p.marked ? 2 : 1.2} />
            ) : (
              <rect
                x={left}
                y={top}
                width={right - left}
                height={BAR_H}
                rx={6}
                // die Steinzeit reicht weit zurück: links ausgeblendet, ohne Rand
                fill={first ? `url(#${gradient})` : undefined}
                className={first ? undefined : `${fillClass} ${p.marked ? '' : strokeClass}`}
                stroke={p.marked ? 'var(--vec-b)' : undefined}
                strokeWidth={p.marked ? 2 : 1.2}
              />
            )}
            <text x={(left + right) / 2 + (first ? 5 : last ? -4 : 0)} y={top + 15} fontSize={11} fontWeight={600} textAnchor="middle" className={p.marked ? 'fill-accent-800' : 'fill-zinc-800'}>
              {p.label}
            </text>
          </g>
        )
      })}
      {/* Zeitpfeil */}
      <line x1={T0} x2={T1 - 6} y1={98} y2={98} stroke="var(--vec-axis)" strokeWidth={1.5} />
      <path d={`M${T1 - 8} 94 L${T1} 98 L${T1 - 8} 102 Z`} fill="var(--vec-axis)" />
      <text x={T0} y={113} fontSize={10.5} className="fill-zinc-600">
        früher
      </text>
      <text x={T1} y={113} fontSize={10.5} textAnchor="end" className="fill-zinc-600">
        später
      </text>
      {figure.overlap && (
        <text x={(tx(eisen.from) + tx(eisen.to)) / 2} y={113} fontSize={10.5} fontWeight={600} textAnchor="middle" fill="var(--vec-b)">
          überlappen
        </text>
      )}
    </svg>
  )
}

// ---------------------------------------------------------------- Hebel auf der Konode (Schritt 3a-1)

const LEVER_W = 340
const LX0 = 46
const LX1 = 294
const BAR_Y = 60
const SHARE_Y = 118
// Farben der beiden Enden; die Arme tragen mit „anteile“ die Farbe der Phase gegenüber (über Kreuz)
const LEFT_COLOR = 'var(--vec-a)'
const RIGHT_COLOR = 'var(--vec-c)'

// Klammer über einem Arm mit Namen in der Mitte
function ArmBracket({ x1, x2, label, color }: { x1: number; x2: number; label: string; color: string }) {
  const y = BAR_Y - 14
  const mid = (x1 + x2) / 2
  const half = textWidth(label, 12) / 2
  const cx = Math.min(Math.max(mid, half + 2), LEVER_W - half - 2)
  return (
    <g>
      <path d={`M${x1 + 1} ${y + 6} L${x1 + 1} ${y} L${x2 - 1} ${y} L${x2 - 1} ${y + 6}`} fill="none" stroke={color} strokeWidth={1.6} />
      <text x={cx} y={y - 5} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-zinc-800" stroke="var(--surface)" strokeWidth={3} paintOrder="stroke">
        {label}
      </text>
    </g>
  )
}

function Lever({ figure }: { figure: LeverFigure }) {
  const { left, right, c0, shares } = figure
  const px = (c: number) => LX0 + ((c - left.value) / (right.value - left.value)) * (LX1 - LX0)
  const x0 = px(c0)
  const height = shares ? 168 : 112
  const percent = (x: number) => `${String(x).replace('.', ',')} %`
  // Namen der Enden über dem Hebel, am Rand nach innen gerückt
  const endLabel = (text: string, x: number) => {
    const half = textWidth(text, 13, true) / 2
    return Math.min(Math.max(x, half + 2), LEVER_W - half - 2)
  }
  const armColor = (side: 'a' | 'b') => (shares ? (side === 'a' ? RIGHT_COLOR : LEFT_COLOR) : 'var(--vec-muted)')
  const armLabel = (side: 'a' | 'b') => (figure.arms ? `${side} = ${percent(side === 'a' ? figure.a : figure.b)}` : side)
  // Anteilsbalken: links der Anteil der linken Phase, rechts der der rechten
  const split = LX0 + (figure.wLeft / 100) * (LX1 - LX0)
  const shareLabel = (name: string, text: string, from: number, to: number) => {
    const label = `${name}: ${text} %`
    const half = textWidth(label, 12) / 2
    return { label, x: Math.min(Math.max((from + to) / 2, half + 2), LEVER_W - half - 2) }
  }
  const leftShare = shareLabel(left.symbol, figure.wLeftText, LX0, split)
  const rightShare = shareLabel(right.symbol, figure.wRightText, split, LX1)
  return (
    <svg
      viewBox={`0 0 ${LEVER_W} ${height}`}
      role="img"
      aria-label={figure.description}
      className="mx-auto block h-auto w-full max-w-md"
      data-testid="lever-figure"
      data-left={left.token}
      data-right={right.token}
      data-shares={shares ? 'true' : undefined}
    >
      {/* Namen der Enden */}
      <text x={endLabel(left.symbol, LX0)} y={14} fontSize={13} fontWeight={700} textAnchor="middle" fill={LEFT_COLOR}>
        {left.symbol}
      </text>
      <text x={endLabel(right.symbol, LX1)} y={14} fontSize={13} fontWeight={700} textAnchor="middle" fill={RIGHT_COLOR}>
        {right.symbol}
      </text>
      {/* Arme als Klammern über dem Hebel */}
      <ArmBracket x1={LX0} x2={x0} label={armLabel('a')} color={armColor('a')} />
      <ArmBracket x1={x0} x2={LX1} label={armLabel('b')} color={armColor('b')} />
      {/* Hebel (Konode) mit Enden und Drehpunkt */}
      <line x1={LX0} x2={LX1} y1={BAR_Y} y2={BAR_Y} stroke="var(--vec-b)" strokeWidth={4} strokeLinecap="round" />
      <circle cx={LX0} cy={BAR_Y} r={6} fill={LEFT_COLOR} data-end="left" data-value={left.value} />
      <circle cx={LX1} cy={BAR_Y} r={6} fill={RIGHT_COLOR} data-end="right" data-value={right.value} />
      <path d={`M${x0} ${BAR_Y + 3} L${x0 - 8} ${BAR_Y + 16} L${x0 + 8} ${BAR_Y + 16} Z`} className="fill-zinc-500" data-pivot={c0} />
      <text x={LX0} y={BAR_Y + 24} fontSize={11.5} textAnchor="middle" className="fill-zinc-700">
        {percent(left.value)}
      </text>
      <text x={LX1} y={BAR_Y + 24} fontSize={11.5} textAnchor="middle" className="fill-zinc-700">
        {percent(right.value)}
      </text>
      <text x={Math.min(Math.max(x0, 40), LEVER_W - 40)} y={BAR_Y + 40} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-zinc-800">
        {`c₀ = ${percent(c0)}`}
      </text>
      {shares && (
        <g data-testid="lever-shares">
          {/* über Kreuz: gestrichelt vom Arm zum Anteil der Phase gegenüber */}
          <line x1={(x0 + LX1) / 2} y1={BAR_Y - 12} x2={(LX0 + split) / 2} y2={SHARE_Y} stroke={LEFT_COLOR} strokeWidth={1.2} strokeDasharray="4 3" opacity={0.7} />
          <line x1={(LX0 + x0) / 2} y1={BAR_Y - 12} x2={(split + LX1) / 2} y2={SHARE_Y} stroke={RIGHT_COLOR} strokeWidth={1.2} strokeDasharray="4 3" opacity={0.7} />
          <rect x={LX0} y={SHARE_Y} width={split - LX0} height={18} fill={LEFT_COLOR} fillOpacity={0.25} stroke={LEFT_COLOR} strokeWidth={1.5} data-share="left" data-value={figure.wLeft} />
          <rect x={split} y={SHARE_Y} width={LX1 - split} height={18} fill={RIGHT_COLOR} fillOpacity={0.25} stroke={RIGHT_COLOR} strokeWidth={1.5} data-share="right" data-value={figure.wRight} />
          <text x={leftShare.x} y={SHARE_Y + 36} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-zinc-800">
            {leftShare.label}
          </text>
          <text x={rightShare.x} y={SHARE_Y + 36} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-zinc-800">
            {rightShare.label}
          </text>
        </g>
      )}
    </svg>
  )
}
