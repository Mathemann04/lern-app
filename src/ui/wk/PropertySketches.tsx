import { useId } from 'react'
import type { BarClass } from '../../engine/wk/propertyBars.ts'
import type { ConductorFigure, RodFigure, WallFigure } from '../../engine/wk/propertySketches.ts'

// Skizzen zu den Rechnungen im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-2; Daten aus engine/wk/propertySketches.ts):
// Stab vor und nach dem Erwärmen, Leiter, Wand. Nur Zeichnen, als SVG mit den Farben der App (hell und dunkel). Ohne Bewegung.

const W = 360
const LABEL = 11.5

// Füllung des Werkstoffs wie im Bild „Kennwert-Balken“, hier heller für große Flächen
const BODY: Readonly<Record<BarClass, { className?: string; fill?: string; opacity?: number }>> = {
  metall: { className: 'fill-accent-200' },
  stahl: { className: 'fill-zinc-300' },
  kunststoff: { fill: 'var(--vec-c)', opacity: 0.35 },
  keramik: { fill: 'var(--vec-a)', opacity: 0.3 },
  glas: { fill: 'var(--vec-a)', opacity: 0.18 },
  holz: { fill: 'var(--vec-b)', opacity: 0.35 },
}

function Body({ cls, ...rest }: { cls: BarClass; x: number; y: number; width: number; height: number; rx?: number; strokeDasharray?: string }) {
  const style = BODY[cls]
  return <rect {...rest} className={`${style.className ?? ''} stroke-zinc-600`} fill={style.fill} fillOpacity={style.opacity} strokeWidth={1.2} />
}

// Schraffierte feste Wand (Lager links bzw. Wand vor dem Stab)
function Hatch({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  const id = useId()
  return (
    <g>
      <defs>
        <pattern id={id} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={6} className="stroke-zinc-500" strokeWidth={1.4} />
        </pattern>
      </defs>
      <rect x={x} y={y} width={width} height={height} fill={`url(#${id})`} className="stroke-zinc-600" strokeWidth={1} />
    </g>
  )
}

const arrowHead = (x: number, y: number, dir: 1 | -1) => `M${x} ${y} l${-6 * dir} -3 v6 Z`

// Zeichen mit tiefgestellter Null: „l₀ = 2,5 m“
function Sub0({ x, y, letter, text, anchor = 'middle' }: { x: number; y: number; letter: string; text: string; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <text x={x} y={y} fontSize={LABEL} fontWeight={600} textAnchor={anchor} className="fill-zinc-800">
      {letter}
      <tspan baselineShift="sub" fontSize={8.5}>
        0
      </tspan>
      {` = ${text}`}
    </text>
  )
}

// ---------------------------------------------------------------- Stab

const ROD_X0 = 30
const ROD_BASE = 170
const ROD_MAX_EXTRA = 44
const ROD_ROW = 42
const ROD_H = 12

export function RodView({ figure }: { figure: RodFigure }) {
  const largest = Math.max(...figure.rows.map((r) => Math.abs(r.dl)), figure.gap ?? 0)
  const k = largest > 0 ? ROD_MAX_EXTRA / largest : 0
  const xRef = ROD_X0 + ROD_BASE
  const top = 8
  const bottom = top + figure.rows.length * ROD_ROW
  const height = bottom + 34
  const wallX = figure.gap === null ? null : xRef + k * figure.gap
  return (
    <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md" data-testid="rod-figure" data-rows={figure.rows.length}>
      <Hatch x={ROD_X0 - 12} y={top} width={12} height={bottom - top} />
      {wallX !== null && <Hatch x={wallX} y={top} width={12} height={bottom - top} />}
      <line x1={xRef} x2={xRef} y1={top} y2={bottom + 4} className="stroke-zinc-500" strokeWidth={1} strokeDasharray="4 3" />
      {figure.rows.map((row, i) => {
        const y = top + i * ROD_ROW + 18
        const end = xRef + k * row.dl
        const grown = row.dl > 0
        const labelX = Math.max(end, xRef, wallX === null ? 0 : wallX + 12) + 8
        return (
          <g key={i} data-row={i} data-dl={row.dl}>
            <text x={ROD_X0 + 2} y={y - 5} fontSize={LABEL} fontWeight={600} className={row.temperature === null && !figure.values ? 'fill-accent-700' : 'fill-zinc-800'}>
              {row.temperatureText === '?' ? 'T = ?' : row.temperatureText}
            </text>
            <Body cls={figure.material.cls} x={ROD_X0} y={y} width={Math.min(end, xRef) - ROD_X0} height={ROD_H} />
            {/* gewachsenes Stück farbig, beim Abkühlen das fehlende Stück gestrichelt */}
            {grown && <rect x={xRef} y={y} width={end - xRef} height={ROD_H} fill="var(--vec-b)" className="stroke-zinc-600" strokeWidth={1.2} data-grown="" />}
            {row.dl < 0 && <rect x={end} y={y} width={xRef - end} height={ROD_H} fill="none" stroke="var(--vec-a)" strokeWidth={1.2} strokeDasharray="3 2" data-shrunk="" />}
            {row.dlText !== '' && (
              <text x={labelX} y={y + ROD_H - 2} fontSize={LABEL} fontWeight={600} className={row.dlText.endsWith('?') ? 'fill-accent-700' : 'fill-zinc-800'}>
                {row.dlText}
              </text>
            )}
            {i === 0 && wallX !== null && (
              <text x={wallX + 20} y={y + ROD_H - 2} fontSize={LABEL} className="fill-zinc-700">
                {`Spiel s = ${figure.gapText}`}
              </text>
            )}
          </g>
        )
      })}
      {/* Länge l₀ bei der ersten Temperatur */}
      <line x1={ROD_X0 + 5} x2={xRef - 5} y1={bottom + 8} y2={bottom + 8} className="stroke-zinc-700" strokeWidth={1.1} />
      <path d={`${arrowHead(ROD_X0, bottom + 8, -1)} ${arrowHead(xRef, bottom + 8, 1)}`} className="fill-zinc-700" />
      <Sub0 x={(ROD_X0 + xRef) / 2} y={bottom + 24} letter="l" text={figure.l0Text} />
    </svg>
  )
}

// ---------------------------------------------------------------- Leiter

const CABLE_X0 = 24
const CABLE_X1 = 250
const SECTION_X = 306

function Terminal({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={3.5} className="fill-zinc-50 stroke-zinc-700" strokeWidth={1.4} />
}

export function ConductorView({ figure }: { figure: ConductorFigure }) {
  const pair = figure.items.length === 2
  const known = figure.items.map((it) => it.area).filter((a): a is number => a !== null)
  const largest = Math.max(...known, 0)
  // Radius des Querschnitts maßstäblich (Fläche ∝ r²), der größte 20
  const radiusOf = (area: number | null) => (area === null || largest === 0 || !pair ? 16 : 20 * Math.sqrt(area / largest))
  const rowH = pair ? 70 : 84
  const height = figure.items.length * rowH + (pair ? 40 : 6)
  return (
    <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md" data-testid="conductor-figure" data-items={figure.items.length}>
      {figure.items.map((item, i) => {
        const top = i * rowH
        const cy = top + (pair ? 36 : 34)
        const r = radiusOf(item.area)
        const thick = Math.max(4, r * 0.9)
        return (
          <g key={i} data-item={item.material.id} data-area={item.area ?? ''}>
            <text x={CABLE_X0} y={top + 12} fontSize={LABEL} fontWeight={600} className="fill-zinc-800">
              {item.material.short}
            </text>
            <Body cls={item.material.cls} x={CABLE_X0} y={cy - thick / 2} width={CABLE_X1 - CABLE_X0} height={thick} rx={thick / 2} />
            <Terminal x={CABLE_X0} y={cy} />
            <Terminal x={CABLE_X1} y={cy} />
            <text x={SECTION_X} y={top + 12} fontSize={10.5} textAnchor="middle" className="fill-zinc-700">
              Querschnitt
            </text>
            {item.area === null ? (
              <circle cx={SECTION_X} cy={cy} r={r} fill="none" className="stroke-zinc-500" strokeWidth={1.2} strokeDasharray="3 2" />
            ) : (
              <circle cx={SECTION_X} cy={cy} r={r} className={`${BODY[item.material.cls].className ?? ''} stroke-zinc-700`} fill={BODY[item.material.cls].fill} fillOpacity={BODY[item.material.cls].opacity} strokeWidth={1.3} />
            )}
            {figure.byDiameter && (
              <g>
                <line x1={SECTION_X - r + 5} x2={SECTION_X + r - 5} y1={cy} y2={cy} className="stroke-zinc-700" strokeWidth={1.1} />
                <path d={`${arrowHead(SECTION_X - r, cy, -1)} ${arrowHead(SECTION_X + r, cy, 1)}`} className="fill-zinc-700" />
              </g>
            )}
            <text x={SECTION_X} y={cy + 22 + (pair ? 4 : 0)} fontSize={LABEL} fontWeight={600} textAnchor="middle" className={item.areaText.endsWith('?') ? 'fill-accent-700' : 'fill-zinc-800'}>
              {item.areaText}
            </text>
            {!pair && (
              <g>
                {/* Widerstand zwischen den Enden, Länge darunter */}
                <path d={`M${CABLE_X0} ${cy - 14} v-6 H${CABLE_X1} v6`} fill="none" className="stroke-zinc-500" strokeWidth={1} />
                <text x={(CABLE_X0 + CABLE_X1) / 2} y={cy - 24} fontSize={LABEL} fontWeight={600} textAnchor="middle" className={figure.resistanceText.endsWith('?') ? 'fill-accent-700' : 'fill-zinc-800'}>
                  {figure.resistanceText}
                </text>
                <line x1={CABLE_X0 + 5} x2={CABLE_X1 - 5} y1={cy + 22} y2={cy + 22} className="stroke-zinc-700" strokeWidth={1.1} />
                <path d={`${arrowHead(CABLE_X0, cy + 22, -1)} ${arrowHead(CABLE_X1, cy + 22, 1)}`} className="fill-zinc-700" />
                <text x={(CABLE_X0 + CABLE_X1) / 2} y={cy + 38} fontSize={LABEL} fontWeight={600} textAnchor="middle" className={figure.lengthText.endsWith('?') ? 'fill-accent-700' : 'fill-zinc-800'}>
                  {figure.lengthText}
                </text>
              </g>
            )}
          </g>
        )
      })}
      {pair && (
        <text x={(CABLE_X0 + CABLE_X1) / 2} y={height - 14} fontSize={LABEL} textAnchor="middle" className="fill-zinc-700">
          {`${figure.lengthText}, ${figure.resistanceText}`}
        </text>
      )}
    </svg>
  )
}

// ---------------------------------------------------------------- Wand

const WALL_MID = 180
const WALL_SINGLE = 44
const WALL_MAX = 80

function FlowArrows({ x0, x1, y, toRight }: { x0: number; x1: number; y: number; toRight: boolean }) {
  const [from, to] = toRight ? [x0, x1] : [x1, x0]
  const dir = toRight ? 1 : -1
  return (
    <g data-flow={toRight ? 'rechts' : 'links'}>
      <line x1={from} x2={to - 7 * dir} y1={y} y2={y} stroke="var(--vec-r)" strokeWidth={2.2} />
      <path d={arrowHead(to, y, dir)} fill="var(--vec-r)" />
    </g>
  )
}

export function WallView({ figure }: { figure: WallFigure }) {
  const pair = figure.items.length === 2
  const warmInside = figure.inside > figure.outside
  const known = figure.items.map((it) => it.thickness).filter((t): t is number => t !== null)
  const largest = Math.max(...known, 0)
  const widthOf = (t: number | null) => (!pair ? WALL_SINGLE : t === null ? WALL_SINGLE : Math.max(4, (WALL_MAX * t) / largest))
  const top = 24
  const rowH = pair ? 62 : 96
  const height = top + figure.items.length * rowH + 22
  const tint = (warm: boolean) => (warm ? 'var(--vec-b)' : 'var(--vec-a)')
  return (
    <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md" data-testid="wall-figure" data-items={figure.items.length}>
      {/* Seiten: warm orange, kalt blau getönt */}
      <rect x={8} y={top - 4} width={WALL_MID - 8} height={figure.items.length * rowH} fill={tint(warmInside)} fillOpacity={0.1} />
      <rect x={WALL_MID} y={top - 4} width={W - 8 - WALL_MID} height={figure.items.length * rowH} fill={tint(!warmInside)} fillOpacity={0.1} />
      <text x={14} y={14} fontSize={LABEL} fontWeight={600} className="fill-zinc-800" data-side="innen">
        {`innen ${String(figure.inside).replace('-', '−')} °C`}
      </text>
      <text x={W - 14} y={14} fontSize={LABEL} fontWeight={600} textAnchor="end" className="fill-zinc-800" data-side="aussen">
        {`außen ${String(figure.outside).replace('-', '−')} °C`}
      </text>
      {figure.items.map((item, i) => {
        const y0 = top + i * rowH
        const w = widthOf(item.thickness)
        const x0 = WALL_MID - w / 2
        const wallH = pair ? 34 : 56
        const mid = y0 + wallH / 2 + 4
        return (
          <g key={i} data-item={item.material.id} data-thickness={item.thickness ?? ''}>
            <Body cls={item.material.cls} x={x0} y={y0 + 4} width={w} height={wallH} strokeDasharray={item.thickness === null ? '3 2' : undefined} />
            <text x={x0 - 8} y={y0 + 16} fontSize={LABEL} fontWeight={600} textAnchor="end" className="fill-zinc-800">
              {item.material.short}
            </text>
            <FlowArrows x0={WALL_MID - 120} x1={WALL_MID - w / 2 - 4} y={mid} toRight={warmInside} />
            <FlowArrows x0={WALL_MID + w / 2 + 4} x1={WALL_MID + 120} y={mid} toRight={warmInside} />
            {/* Dicke Δx darunter */}
            <line x1={x0} x2={x0} y1={y0 + wallH + 6} y2={y0 + wallH + 16} className="stroke-zinc-500" strokeWidth={1} />
            <line x1={x0 + w} x2={x0 + w} y1={y0 + wallH + 6} y2={y0 + wallH + 16} className="stroke-zinc-500" strokeWidth={1} />
            <line x1={x0} x2={x0 + w} y1={y0 + wallH + 12} y2={y0 + wallH + 12} className="stroke-zinc-700" strokeWidth={1.1} />
            <text x={x0 + w + 8} y={y0 + wallH + 16} fontSize={LABEL} fontWeight={600} className={item.thicknessText.endsWith('?') ? 'fill-accent-700' : 'fill-zinc-800'}>
              {item.thicknessText}
            </text>
          </g>
        )
      })}
      {!pair && (
        <g>
          <text x={W - 14} y={top + 16} fontSize={LABEL} textAnchor="end" className="fill-zinc-700">
            {figure.areaText}
          </text>
          <text x={14} y={top + 82} fontSize={LABEL} fontWeight={600} className={figure.flowText === '?' ? 'fill-accent-700' : 'fill-zinc-800'} data-flow-text="">
            {`Wärmestrom Q/t = ${figure.flowText}`}
          </text>
        </g>
      )}
    </svg>
  )
}
