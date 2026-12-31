import { useState } from 'react'
import { PLASTICS, type Plastic, type TierId, layerCount, printTime, toolLimit } from '../../engine/kon/additive.ts'
import { type AmFigure, CURVES, type CurveId } from '../../engine/kon/amFigures.ts'
import { rat, ratToNumber } from '../../engine/rational.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { TEXT } from './bendStyle.ts'
import { Arrow } from './parts.tsx'
import { K, round } from './shapes.tsx'

// Kunststoffe, Schichten und Kosten beim 3D-Druck (M15 Schritt 9, Ids in engine/kon/amFigures.ts): Dreieck der Kunststoffe, Stapel
// aus Schichten, Treppe an einer Schräge (auch zum Schieben), Kosten je Stück und Kosten mit Werkzeug.

const de = (x: number, digits = 2) => String(Math.round(x * 10 ** digits) / 10 ** digits).replace('.', ',')
const thousands = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const LINE = { stroke: K.line, strokeWidth: 1, strokeLinejoin: 'round' as const }

// ---------------------------------------------------------------- Dreieck der Kunststoffe

const [CX, TOP, BASE, HALF] = [140, 14, 200, 118]
const ROWS: Readonly<Record<TierId, readonly [number, number]>> = { hoch: [TOP, 98], technisch: [98, 150], einfach: [150, BASE] }
const TIER_ROWS: readonly TierId[] = ['hoch', 'technisch', 'einfach']
const TIER_TEXT: Readonly<Record<TierId, readonly [string, string]>> = { hoch: ['Hochleistungs-', 'kunststoffe'], technisch: ['technische', 'Kunststoffe'], einfach: ['Standard-', 'kunststoffe'] }
const SHADE: Readonly<Record<TierId, number>> = { hoch: 0.62, technisch: 0.4, einfach: 0.2 }
const halfAt = (y: number) => (HALF * (y - TOP)) / (BASE - TOP)
function cell(p: Plastic) {
  const [a, b] = ROWS[p.tier]
  const side = p.structure === 'kristallin' ? -1 : 1
  const y = p.tier === 'hoch' ? 78 : (a + b) / 2
  return {
    d: `M${CX} ${a}L${round(CX + side * halfAt(a))} ${a}L${round(CX + side * halfAt(b))} ${b}H${CX}Z`,
    x: round(CX + side * (p.tier === 'hoch' ? 19 : halfAt(y) / 2)),
    y,
  }
}
export function PyramidView({ mode, label, tap }: { mode: 'names' | 'fields' | 'axes'; label: string; tap?: SpotTap }) {
  const shapes: TapShape[] = mode === 'fields' ? PLASTICS.map((p, i) => ({ spot: String(i + 1), d: cell(p).d })) : []
  return (
    <svg viewBox="0 0 340 232" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="am-pyramid" data-mode={mode}>
      {PLASTICS.map((p) => (
        <path key={p.id} d={cell(p).d} fill={K.model} fillOpacity={SHADE[p.tier]} {...LINE} strokeWidth={1.4} />
      ))}
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      {tap && PLASTICS.map((p) => <path key={p.id} d={cell(p).d} fill="none" {...LINE} strokeWidth={1.4} />)}
      {PLASTICS.map((p, i) =>
        mode === 'fields' ? (
          <SpotMark key={p.id} x={cell(p).x} y={cell(p).y} spot={String(i + 1)} tap={tap} />
        ) : (
          <text key={p.id} x={cell(p).x} y={cell(p).y + 5} fontSize={p.tier === 'hoch' ? 12 : 15} fontWeight={700} textAnchor="middle" className="fill-zinc-900">
            {p.name}
          </text>
        ),
      )}
      {TIER_ROWS.map((t, i) => {
        const [a, b] = ROWS[t]
        const y = t === 'hoch' ? 58 : (a + b) / 2
        const x = round(CX + halfAt(y) + 16)
        return mode === 'axes' ? (
          <SpotMark key={t} x={x + 8} y={y} spot={String(i + 1)} tap={tap} hit={22} />
        ) : (
          <text key={t} x={x} y={y - 2} fontSize={12.5} className={TEXT}>
            {TIER_TEXT[t][0]}
            <tspan x={x} dy={14}>
              {TIER_TEXT[t][1]}
            </tspan>
          </text>
        )
      })}
      {(['teilkristallin', 'amorph'] as const).map((name, i) => {
        const x = CX + (i ? 58 : -58)
        return mode === 'axes' ? (
          <SpotMark key={name} x={x} y={BASE + 17} spot={String(i + 4)} tap={tap} hit={22} />
        ) : (
          <text key={name} x={x} y={BASE + 20} fontSize={12.5} textAnchor="middle" className={TEXT}>
            {name}
          </text>
        )
      })}
      <Arrow from={{ x: 26, y: 112 }} to={{ x: 26, y: 48 }} width={2} head={8} />
      <text x={8} y={36} fontSize={12.5} className={TEXT}>
        teurer
      </text>
      {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
    </svg>
  )
}

// ---------------------------------------------------------------- Stapel aus Schichten

export function StackView({ height, layer, label }: { height: number; layer: number; label: string }) {
  const [x, base, w, h] = [54, 142, 84, 110]
  const top = base - h
  const [cx, cy, r] = [254, 78, 56]
  return (
    <svg viewBox="0 0 340 164" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="am-stack">
      <rect x={26} y={base} width={132} height={7} rx={1.5} fill={K.box} />
      <rect x={x} y={top} width={w} height={h} fill={K.model} {...LINE} strokeWidth={1.4} />
      <path d={Array.from({ length: 21 }, (_, i) => `M${x} ${round(top + ((i + 1) * h) / 22)}h${w}`).join('')} stroke={K.line} strokeWidth={0.5} opacity={0.6} />
      <path d={`M${x - 8} ${top}h-12M${x - 8} ${base}h-12M${x - 14} ${top}V${base}M${x - 17} ${top + 7}l3 -7l3 7M${x - 17} ${base - 7}l3 7l3 -7`} fill="none" stroke={K.line} strokeWidth={1.1} />
      <text x={x - 24} y={(top + base) / 2 + 4} fontSize={13} textAnchor="middle" className={TEXT} transform={`rotate(-90 ${x - 24} ${(top + base) / 2})`}>
        {de(height)} mm
      </text>
      {/* Lupe */}
      <circle cx={x + w - 10} cy={62} r={9} fill="none" stroke={K.b} strokeWidth={2} />
      <path d={`M${x + w - 7} 53.5L${cx - 14} ${cy - r + 1}M${x + w - 7} 70.5L${cx - 14} ${cy + r - 1}`} stroke={K.b} strokeWidth={1.2} />
      <circle cx={cx} cy={cy} r={r} fill={K.air} stroke={K.b} strokeWidth={2} />
      {[-2, -1, 0, 1].map((i) => {
        const y = cy + 21 * i
        const half = Math.sqrt(r * r - Math.max(Math.abs(y - cy), Math.abs(y + 21 - cy)) ** 2) - 3
        return <rect key={i} x={round(cx - half)} y={y} width={round(half - 12)} height={21} rx={8} fill={K.model} {...LINE} />
      })}
      <path d={`M${cx - 9} ${cy}h9M${cx - 9} ${cy + 21}h9M${cx - 4} ${cy - 9}v9M${cx - 4} ${cy + 30}v-9M${cx - 7} ${cy - 6}l3 6l3 -6M${cx - 7} ${cy + 27}l3 -6l3 6`} fill="none" stroke={K.line} strokeWidth={1.1} />
      <text x={cx + 2} y={cy + 15} fontSize={12} className={TEXT}>
        {de(layer)} mm
      </text>
    </svg>
  )
}

// ---------------------------------------------------------------- Treppe an der Schräge

// eine Schräge 3 mm lang und 1,7 mm hoch, aus Schichten der Dicke h; 46 Punkte je Millimeter
const SCALE = 46
const [SW, SH] = [140, 80]
function Stairs({ h, x, base }: { h: number; x: number; base: number }) {
  const step = h * SCALE
  const n = Math.ceil(SH / step - 0.05)
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const left = ((i * step + step / 2) / SH) * SW
        return left < SW - 12 ? <rect key={i} x={round(x + left)} y={round(base - step * (i + 1))} width={round(SW - left)} height={round(step)} rx={Math.min(4, step / 2.5)} fill={K.model} {...LINE} strokeWidth={0.8} /> : null
      })}
      <path d={`M${x} ${base}L${x + SW} ${base - SH}`} stroke={K.b} strokeWidth={1.8} strokeDasharray="6 4" />
      <rect x={x - 4} y={base} width={SW + 8} height={5} fill={K.box} />
    </g>
  )
}
export function SlopeView({ layers, label }: { layers: readonly number[]; label: string }) {
  const width = layers.length === 1 ? 200 : 340
  return (
    <svg viewBox={`0 0 ${width} 142`} className={`mx-auto block h-auto w-full ${layers.length === 1 ? 'max-w-72' : 'max-w-md'}`} role="img" aria-label={label} data-testid="am-slope">
      {layers.map((h, i) => {
        const x = layers.length === 1 ? 30 : 16 + 168 * i
        return (
          <g key={i}>
            <Stairs h={h} x={x} base={110} />
            <text x={x + SW / 2} y={134} fontSize={13} textAnchor="middle" className={TEXT}>
              Schicht {de(h)} mm
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// Beispiel zum Schieben: 30 mm hohes Teil, mit 0,2 mm dauert es 60 min
const SLOPE_PLAY = { height: 30, base: 0.2, minutes: 60, layers: [0.1, 0.15, 0.2, 0.25, 0.3] } as const
export function SlopePlay({ label }: { label: string }) {
  const [at, setAt] = useState(2)
  const h = SLOPE_PLAY.layers[at]
  const count = ratToNumber(layerCount(SLOPE_PLAY.height, h))
  const time = ratToNumber(printTime(SLOPE_PLAY.minutes, SLOPE_PLAY.base, h))
  const text = h < SLOPE_PLAY.base ? 'Feiner: Die Stufen werden kleiner, aber die Düse muss öfter über das Teil fahren.' : h > SLOPE_PLAY.base ? 'Gröber: Der Druck ist schneller fertig, dafür sieht man die Stufen deutlich.' : 'Schieb den Regler und vergleiche Stufen, Anzahl und Zeit.'
  return (
    <div className="space-y-3" data-testid="slope-play" data-layer={h}>
      <svg viewBox="0 0 200 122" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={label}>
        <Stairs h={h} x={30} base={110} />
      </svg>
      <div className="grid grid-cols-3 gap-2 text-center text-sm" data-testid="slope-values">
        {[
          ['Stufe', `${de(h)} mm`],
          ['Schichten', String(count)],
          ['Druckzeit', `${de(time, 0)} min`],
        ].map(([name, value]) => (
          <div key={name} className="rounded-xl bg-surface px-1 py-1.5">
            <p className="text-zinc-600">{name}</p>
            <p className="font-semibold whitespace-nowrap tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <label className="relative z-10 block text-sm text-zinc-700">
        Schichtdicke
        <input type="range" min={0} max={SLOPE_PLAY.layers.length - 1} step={1} value={at} aria-valuetext={`${de(h)} Millimeter`} data-testid="slope-layer" onChange={(e) => setAt(Number(e.target.value))} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
      </label>
      <p className="min-h-16 rounded-xl border-l-4 border-accent-600 bg-surface px-3 py-2 text-sm text-pretty text-zinc-700" aria-live="polite" data-testid="slope-text">
        {text}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------- Kosten je Stück

const COLOR: Readonly<Record<CurveId, string>> = { d: K.a, z: K.c, s: K.b }
// Verlauf ohne Zahlen: Drucken fast gleich, Spritzgießen vom teuersten zum billigsten, Zerspanen dazwischen
const COST: Readonly<Record<CurveId, (x: number) => number>> = {
  d: (x) => 0.42 + 0.003 / (x + 0.03),
  z: (x) => 0.25 + 0.04 / (x + 0.06),
  s: (x) => 0.06 + 0.11 / (x + 0.06),
}
export function UnitCurvesView({ order, label, tap }: { order: readonly CurveId[] | null; label: string; tap?: SpotTap }) {
  const [x0, x1, y0, y1] = [40, order ? 286 : 236, 186, 26]
  const px = (x: number) => round(x0 + (x1 - x0) * x)
  const py = (y: number) => round(y0 - (y0 - y1) * y)
  const path = (c: CurveId) => {
    const points = Array.from({ length: 61 }, (_, i) => i / 60).map((x) => ({ x: x + 0.01, y: COST[c](x + 0.01) })).filter((p) => p.y <= 1)
    return `M${points.map((p) => `${px(p.x)} ${py(p.y)}`).join('L')}`
  }
  const list = order ?? (['d', 'z', 's'] as const)
  const shapes: TapShape[] = list.map((c, i) => ({ spot: String(i + 1), d: path(c), strip: 18 }))
  return (
    <svg viewBox="0 0 330 214" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="am-unit-curves">
      <path d={`M${x0} ${y1 - 6}V${y0}H${x1 + 30}M${x0 - 4} ${y1}l4 -8l4 8M${x1 + 24} ${y0 - 4}l8 4l-8 4`} fill="none" stroke={K.line} strokeWidth={1.4} />
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      {list.map((c) => (
        <path key={c} d={path(c)} fill="none" stroke={order ? K.line : COLOR[c]} strokeWidth={2.8} strokeLinejoin="round" />
      ))}
      {list.map((c, i) =>
        order ? (
          <SpotMark key={c} x={x1 + 14} y={py(COST[c](1))} spot={String(i + 1)} tap={tap} hit={11} />
        ) : (
          <text key={c} x={x1 + 8} y={py(COST[c](1)) + 4} fontSize={13} fontWeight={600} className="fill-zinc-900">
            {CURVES[c].name}
          </text>
        ),
      )}
      <text x={x0 + 8} y={y1 - 8} fontSize={12.5} className={TEXT}>
        Kosten je Stück
      </text>
      <text x={x1 + 30} y={y0 + 20} fontSize={12.5} textAnchor="end" className={TEXT}>
        Stückzahl
      </text>
      {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
    </svg>
  )
}

// ---------------------------------------------------------------- Mit und ohne Werkzeug

export function ToolCostsView({ figure, label }: { figure: Extract<AmFigure, { kind: 'toolcosts' }>; label: string }) {
  const { tool, moulded, print, solved } = figure
  const limit = ratToNumber(toolLimit(tool, rat(Math.round(print * 100), 100), moulded))
  const most = limit * 1.7
  const top = print * most
  const [x0, x1, y0, y1] = [62, 306, 176, 34]
  const px = (n: number) => round(x0 + ((x1 - x0) * n) / most)
  const py = (c: number) => round(y0 - ((y0 - y1) * c) / top)
  const [cross, cost] = [px(limit), py(print * limit)]
  return (
    <svg viewBox="0 0 330 222" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="am-tool-costs">
      <path d={`M${x0} ${y1 - 14}V${y0}H${x1 + 12}M${x0 - 4} ${y1 - 8}l4 -8l4 8M${x1 + 6} ${y0 - 4}l8 4l-8 4`} fill="none" stroke={K.line} strokeWidth={1.4} />
      {solved && <path d={`M${cross} ${cost}V${y0}`} stroke={K.line} strokeWidth={1.2} strokeDasharray="5 4" />}
      <path d={`M${x0} ${y0}L${x1} ${py(top)}`} stroke={K.a} strokeWidth={2.8} strokeLinecap="round" />
      <path d={`M${x0} ${py(tool)}L${x1} ${py(tool + moulded * most)}`} stroke={K.b} strokeWidth={2.8} strokeLinecap="round" />
      {solved && <circle cx={cross} cy={cost} r={4.5} fill={K.line} />}
      <text x={x0 - 6} y={py(tool) + 4} fontSize={12.5} textAnchor="end" className={TEXT}>
        {thousands(tool)} €
      </text>
      <text x={x0 + 8} y={y1 - 8} fontSize={12.5} className={TEXT}>
        Kosten zusammen
      </text>
      <text x={px(most * 0.8) - 10} y={py(top * 0.84)} fontSize={13} fontWeight={600} textAnchor="end" className="fill-zinc-900">
        3D-Druck
      </text>
      <text x={x1} y={py(tool + moulded * most) + 20} fontSize={13} fontWeight={600} textAnchor="end" className="fill-zinc-900" stroke="var(--color-zinc-50)" strokeWidth={3} paintOrder="stroke">
        Spritzgießen
      </text>
      <text x={x1 + 12} y={y0 + (solved ? 36 : 20)} fontSize={12.5} textAnchor="end" className={TEXT}>
        Stückzahl
      </text>
      {solved && (
        <text x={cross} y={y0 + 18} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-zinc-900">
          {thousands(limit)}
        </text>
      )}
    </svg>
  )
}
