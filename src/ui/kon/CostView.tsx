import { useEffect, useRef, useState } from 'react'
import {
  type AssetSketch, type CostFigure, type CostPartId, type CostScale, type CostSketch, type MachineColumn, type TableRow,
  ASSET_VIEW, COST_VIEW, MACHINE_NAMES, TABLE_ROWS, assetEnds, costScale, costXY, countLabels, lineXY, sketchLines, tableCell,
} from '../../engine/kon/costFigures.ts'
import { type CostLine, canMake, crossoverNumber, yearlyCents } from '../../engine/kon/costs.ts'
import { centTex, countTex, euroTex, pieceTex } from '../../engine/kon/format.ts'
import { gridLines, niceStep, reducedMotion } from '../draw/graphAxes.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { RichText } from '../RichText.tsx'
import { Arrow } from './parts.tsx'
import { K, round } from './shapes.tsx'

// Bilder „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2): Tabelle der Maschinen, Kostengeraden (mit Zahlen, mit Nummern, als Skizze, zum
// Anfassen), Wertverlust, Kosten je Stück. Maße und Daten aus engine/kon/costFigures.ts. Bewegung nur auf Knopfdruck, bei „Bewegung
// reduzieren“ springt der Regler ans Ziel.

const COLORS = [K.a, K.b, K.c] as const
const V = COST_VIEW
const AXIS = 'var(--color-zinc-500)'
const plain = (x: number) => {
  const text = Math.round(x).toString()
  return text.length > 4 ? text.replace(/\B(?=(\d{3})+$)/g, '\u202f') : text
}
const seg = (a: { x: number; y: number }, b: { x: number; y: number }) => `M${round(a.x)} ${round(a.y)}L${round(b.x)} ${round(b.y)}`

// ---------------------------------------------------------------- Tabelle

function Cell({ row, column, rate }: { row: TableRow; column: MachineColumn; rate: number }) {
  const { value, unit } = tableCell(row, column, rate)
  const text = unit === 'euro' ? euroTex(value) : unit === 'cent' ? centTex(value) : unit === 'jahre' ? `$${value}$ Jahre` : countTex(value)
  return <RichText text={text} inline />
}

export function MachineTable({ figure, label }: { figure: Extract<CostFigure, { kind: 'machines' }>; label: string }) {
  const { rows, rate, columns } = figure
  return (
    <table className="mx-auto w-full max-w-lg text-sm" aria-label={label} data-testid="machine-table">
      <thead>
        <tr className="border-b border-zinc-300">
          {columns.length > 1 ? (
            <th scope="col" className="py-2 pr-1.5 text-left font-semibold">
              Maschine
            </th>
          ) : (
            <td />
          )}
          {columns.map((c, i) => (
            <th key={c.name} scope="col" className="px-1.5 py-2 text-right font-semibold whitespace-nowrap">
              {columns.length > 1 && <span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />}
              {columns.length > 1 ? c.name : 'Maschine'}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row} className="border-b border-zinc-200 last:border-0">
            <th scope="row" className="py-2 pr-1.5 text-left font-medium text-pretty text-zinc-700">
              {TABLE_ROWS[row]}
            </th>
            {columns.map((c) => (
              <td key={c.name} className="px-1.5 py-2 text-right whitespace-nowrap">
                <Cell row={row} column={c} rate={rate} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ---------------------------------------------------------------- Kostengeraden

function Axes({ up, right, named = true }: { up: string; right: string; named?: boolean }) {
  return (
    <>
      <Arrow from={{ x: V.left, y: V.bottom }} to={{ x: V.left, y: V.top - 18 }} color={AXIS} width={1.6} />
      <Arrow from={{ x: V.left, y: V.bottom }} to={{ x: V.right + 16, y: V.bottom }} color={AXIS} width={1.6} />
      {named && (
        <g className="fill-zinc-700" fontSize={11.5} fontWeight={600}>
          <text x={V.left - 48} y={V.top - 24}>
            {up}
          </text>
          <text x={V.right + 18} y={V.bottom + 28} textAnchor="end">
            {right}
          </text>
        </g>
      )}
    </>
  )
}

function Grid({ s }: { s: CostScale }) {
  const [dx, dy] = [niceStep(s.count, 4), niceStep(s.cost, 4)]
  const last = s.count - dx * 0.2
  return (
    <g fontSize={10.5} className="fill-zinc-600">
      {gridLines(dy, s.cost, dy).map((v) => {
        const { y } = costXY(0, v, s)
        return (
          <g key={v}>
            <path d={`M${V.left} ${round(y)}H${V.right}`} stroke="var(--color-zinc-200)" strokeWidth={1} />
            <text x={V.left - 5} y={round(y + 3.6)} textAnchor="end">
              {plain(v)}
            </text>
          </g>
        )
      })}
      {gridLines(dx, last, dx).map((v) => {
        const { x } = costXY(v, 0, s)
        return (
          <g key={v}>
            <path d={`M${round(x)} ${V.bottom}v4`} stroke={AXIS} strokeWidth={1.2} />
            <text x={round(x)} y={V.bottom + 14} textAnchor="middle">
              {plain(v)}
            </text>
          </g>
        )
      })}
    </g>
  )
}

// Gerade bis zur Kapazität kräftig, dahinter gestrichelt: So viel schafft die Maschine nicht
function Lines({ lines, s, size = 14, width = 2.6 }: { lines: readonly CostLine[]; s: CostScale; size?: number; width?: number }) {
  // Namen am rechten Ende, auseinandergeschoben, wenn sie sich überdeckten
  const ends = lines.map((l) => lineXY(l, s.count, s).y)
  const order = ends.map((_, i) => i).sort((a, b) => ends[a] - ends[b])
  const labels = [...ends]
  order.slice(1).forEach((i, k) => {
    labels[i] = Math.max(labels[i], labels[order[k]] + size)
  })
  return (
    <g>
      {lines.map((l, i) => {
        const full = l.capacity > 0 && l.capacity < s.count ? l.capacity : s.count
        return (
          <g key={i} data-line={MACHINE_NAMES[i]}>
            <path d={seg(lineXY(l, 0, s), lineXY(l, full, s))} stroke={COLORS[i]} strokeWidth={width} strokeLinecap="round" />
            {full < s.count && <path d={seg(lineXY(l, full, s), lineXY(l, s.count, s))} stroke={COLORS[i]} strokeWidth={1.8} strokeDasharray="3 5" strokeOpacity={0.75} />}
            <text x={V.right + 6} y={round(labels[i] + size / 3)} fontSize={size} fontWeight={700} className="fill-zinc-900">
              {MACHINE_NAMES[i]}
            </text>
          </g>
        )
      })}
    </g>
  )
}

// Senkrechte bei der geplanten Menge (oben) und den Kapazitäten (darunter, gepunktet in der Farbe der Maschine), Text am oberen Ende
function CountMarks({ lines, s, count }: { lines: readonly CostLine[]; s: CostScale; count: { readonly n: number; readonly text: string } | null }) {
  const limited = lines.map((l, i) => ({ count: l.capacity, text: `${MACHINE_NAMES[i]} bis ${plain(l.capacity)}`, color: COLORS[i] as string })).filter((m) => m.count > 0 && m.count < s.count)
  const marks = [...(count ? [{ count: count.n, text: count.text, color: 'var(--color-zinc-700)' }] : []), ...limited]
  return countLabels(marks, s).map((m, i) => {
    const y = 11 + 12.5 * m.row
    return (
      <g key={i}>
        <path d={`M${round(m.x)} ${V.bottom}V${y + 4}`} stroke={marks[i].color} strokeWidth={1.4} strokeDasharray={count && i === 0 ? undefined : '2 3'} />
        <text x={round((m.from + m.to) / 2)} y={y} fontSize={11} fontWeight={600} textAnchor="middle" className="fill-zinc-800">
          {m.text}
        </text>
      </g>
    )
  })
}

// Band unter der Achse: Welche Maschine ist bei welcher Menge die billigste?
function Winners({ lines, s }: { lines: readonly CostLine[]; s: CostScale }) {
  const limits = lines.slice(1).map((l, i) => crossoverNumber(lines[i], l))
  // Schneiden sich drei Geraden in der falschen Reihenfolge, ist die mittlere nie die billigste
  const middle = limits.length < 2 || limits[0] < limits[1]
  const used = middle ? lines.map((_, i) => i) : [0, 2]
  const cuts = middle ? limits : [crossoverNumber(lines[0], lines[2])]
  const edges = [0, ...cuts, s.count].map((n) => costXY(n, 0, s).x)
  return (
    <g data-testid="cost-winners">
      {used.map((i, k) => {
        const [from, to] = [edges[k] + (k > 0 ? 1.5 : 0), edges[k + 1] - (k < used.length - 1 ? 1.5 : 0)]
        return (
          <g key={i}>
            <rect x={round(from)} y={V.band + 8} width={round(to - from)} height={5} rx={2.5} fill={COLORS[i]} />
            <text x={round((from + to) / 2)} y={V.band + 27} fontSize={11.5} fontWeight={600} textAnchor="middle" className="fill-zinc-800">
              {to - from > 74 ? `${MACHINE_NAMES[i]} billiger` : MACHINE_NAMES[i]}
            </text>
          </g>
        )
      })}
    </g>
  )
}

type CostsFigure = Extract<CostFigure, { kind: 'costs' }>

export function CostsView({ figure, label, tap }: { figure: CostsFigure; label: string; tap?: SpotTap }) {
  const { lines, count, marks, sketch } = figure
  if (sketch) return <CostSketchView a={lines[0]} b={lines[1]} variant={sketch} label={label} />
  const s = costScale(lines, count)
  if (marks) {
    const shapes = marks.map((m, i) => tapShape(lines[0], lines[1], s, m.part, String(i + 1)))
    const limit = lineXY(lines[0], crossoverNumber(lines[0], lines[1]), s)
    return (
      <svg viewBox={`0 0 ${V.width} ${V.height}`} className="mx-auto block h-auto w-full max-w-[27rem]" role="img" aria-label={label} data-testid="cost-lines">
        {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
        <Axes up="" right="" named={false} />
        <path d={`M${round(limit.x)} ${round(limit.y)}V${V.band - 14}`} stroke="var(--color-zinc-500)" strokeWidth={1.3} strokeDasharray="4 4" />
        {lines.map((l, i) => (
          <path key={i} d={seg(lineXY(l, 0, s), lineXY(l, s.count, s))} stroke="var(--color-zinc-800)" strokeWidth={2.6} strokeLinecap="round" />
        ))}
        {/* Mengen links und rechts der Grenzstückzahl als Klammern unter der Achse */}
        {([[V.left, limit.x - 2], [limit.x + 2, V.right]] as const).map(([from, to]) => (
          <path key={from} d={`M${round(from + 1)} ${V.band - 8}V${V.band}H${round(to - 1)}V${V.band - 8}`} stroke="var(--color-zinc-500)" strokeWidth={1.5} fill="none" />
        ))}
        {marks.map((m) => m.to && (
          <g key={m.part}>
            <path d={seg(m, m.to)} stroke="var(--color-zinc-600)" strokeWidth={1.3} />
            <circle cx={round(m.to.x)} cy={round(m.to.y)} r={2.8} fill="var(--color-zinc-700)" stroke="var(--surface)" strokeWidth={0.8} />
          </g>
        ))}
        {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
        {marks.map((m, i) => (
          <SpotMark key={m.part} x={round(m.x)} y={round(m.y)} spot={String(i + 1)} tap={tap} hit={13} />
        ))}
      </svg>
    )
  }
  return (
    <svg viewBox={`0 0 ${V.width} ${V.height}`} className="mx-auto block h-auto w-full max-w-[27rem]" role="img" aria-label={label} data-testid="cost-lines">
      <Grid s={s} />
      <Axes up="€ im Jahr" right="Stück im Jahr" />
      <CountMarks lines={lines} s={s} count={count === null ? null : { n: count, text: `geplant ${plain(count)}` }} />
      <Limits lines={lines} s={s} avoid={[...(count === null ? [] : [count]), ...lines.map((l) => l.capacity).filter((c) => c > 0)]} />
      <Lines lines={lines} s={s} />
      {count !== null && <Dots lines={lines} count={count} s={s} />}
      <Winners lines={lines} s={s} />
    </svg>
  )
}

function Dots({ lines, count, s }: { lines: readonly CostLine[]; count: number; s: CostScale }) {
  return lines.map((l, i) => {
    const p = lineXY(l, count, s)
    return <circle key={i} cx={round(p.x)} cy={round(p.y)} r={4.6} fill={canMake(l, count) ? COLORS[i] : 'var(--surface)'} stroke={canMake(l, count) ? 'var(--surface)' : COLORS[i]} strokeWidth={2} />
  })
}

// Grenzstückzahlen: vom Schnittpunkt senkrecht zur Achse, bei zwei Maschinen mit Zahl; der Text steht rechts, links nur, wenn dort weniger
// Linien (geplante Menge, Kapazitäten) hindurchlaufen
const LIMIT_TEXT = 92
function Limits({ lines, s, avoid = [] }: { lines: readonly CostLine[]; s: CostScale; avoid?: readonly number[] }) {
  return lines.slice(1).map((l, i) => {
    const limit = crossoverNumber(lines[i], l)
    const p = lineXY(l, limit, s)
    const inside = (from: number, to: number) => avoid.filter((n) => costXY(n, 0, s).x > from && costXY(n, 0, s).x < to).length
    const left = inside(p.x - LIMIT_TEXT, p.x) < inside(p.x, p.x + LIMIT_TEXT)
    const x = round(left ? p.x - 6 : p.x + 6)
    return (
      <g key={i} data-limit={Math.round(limit)}>
        <path d={`M${round(p.x)} ${round(p.y)}V${V.bottom}`} stroke="var(--color-zinc-500)" strokeWidth={1.3} strokeDasharray="4 4" />
        <circle cx={round(p.x)} cy={round(p.y)} r={3.4} fill="var(--color-zinc-800)" stroke="var(--surface)" strokeWidth={1} />
        {lines.length === 2 && (
          <text x={x} y={V.bottom - 20} textAnchor={left ? 'end' : 'start'} fontSize={11.5} fontWeight={600} className="fill-zinc-800" stroke="var(--color-zinc-50)" strokeWidth={3} paintOrder="stroke">
            <tspan>Grenzstückzahl</tspan>
            <tspan x={x} dy={13}>
              {plain(limit)}
            </tspan>
          </text>
        )}
      </g>
    )
  })
}

// Fläche zum Antippen: Achsen, Geraden und Mengen als Streifen, Punkte als kleiner Kreis
function tapShape(a: CostLine, b: CostLine, s: CostScale, part: CostPartId, spot: string): TapShape {
  const limit = crossoverNumber(a, b)
  const at = lineXY(a, limit, s)
  const dot = (p: { x: number; y: number }) => `M${round(p.x - 9)} ${round(p.y)}a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z`
  const late = (l: CostLine): TapShape => ({ spot, d: seg(lineXY(l, limit * 1.2, s), lineXY(l, s.count, s)), strip: 15 })
  const shapes: Readonly<Record<CostPartId, TapShape>> = {
    kosten: { spot, d: `M${V.left} ${V.top - 14}V${round(lineXY(b, 0, s).y - 18)}`, strip: 16 },
    menge: { spot, d: `M${round(at.x + 22)} ${V.bottom}H${V.right + 12}`, strip: 14 },
    fixA: { spot, d: dot(lineXY(a, 0, s)) },
    fixB: { spot, d: dot(lineXY(b, 0, s)) },
    geradeA: late(a),
    geradeB: late(b),
    gleich: { spot, d: dot(at) },
    grenze: { spot, d: dot({ x: at.x, y: V.bottom }) },
    links: { spot, d: `M${V.left + 6} ${V.band}H${round(at.x - 10)}`, strip: 18 },
    rechts: { spot, d: `M${round(at.x + 10)} ${V.band}H${V.right - 6}`, strip: 18 },
  }
  return shapes[part]
}

// Skizze als Antwort: nur Achsen und zwei benannte Geraden, immer im selben Maß; am Handy nur etwa 150 px breit, deshalb große Schrift
const SKETCH_TEXT = 21
function CostSketchView({ a, b, variant, label }: { a: CostLine; b: CostLine; variant: CostSketch; label: string }) {
  const s = costScale([a, b], null)
  const [first, second] = sketchLines(a, b, variant)
  return (
    <svg viewBox={`40 26 300 ${V.bottom + 4}`} className="mx-auto block h-auto w-full max-w-80" role="img" aria-label={label} data-testid="cost-sketch">
      <Axes up="Kosten" right="Stückzahl" named={false} />
      <text x={V.left + 8} y={V.top - 6} fontSize={SKETCH_TEXT} fontWeight={600} className="fill-zinc-700">
        Kosten
      </text>
      <text x={V.right + 14} y={V.bottom + 24} textAnchor="end" fontSize={SKETCH_TEXT} fontWeight={600} className="fill-zinc-700">
        Stückzahl
      </text>
      <Lines lines={[{ ...first, capacity: 0 }, { ...second, capacity: 0 }]} s={s} size={SKETCH_TEXT + 2} width={4} />
    </svg>
  )
}

// ---------------------------------------------------------------- Zum Anfassen: Stückzahl schieben

const RUN_MS = 1600
const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2)

// Satz unter dem Bild: Wer ist bei n Stück billiger, und schafft er die Menge?
function verdict(a: CostLine, b: CostLine, n: number, limit: number): string {
  const diff = (yearlyCents(b, n) - yearlyCents(a, n)) / 100
  // am gerundeten Schnittpunkt bleibt ein Rest von Cent
  if (n === limit || Math.abs(diff) < 1) return 'Hier kosten beide Maschinen gleich viel.'
  const [cheap, other] = diff > 0 ? [a, b] : [b, a]
  const name = (l: CostLine) => (l === a ? 'A' : 'B')
  const base = `${name(cheap)} ist um ${euroTex(Math.abs(diff), 0)} im Jahr billiger`
  if (!canMake(cheap, n)) return canMake(other, n) ? `${base}, schafft so viele Stück aber nicht.` : `${base}, aber so viele Stück schafft keine von beiden.`
  return canMake(other, n) ? `${base}.` : `${base}. ${name(other)} würde so viele Stück auch nicht schaffen.`
}

export function CostPlay({ a, b, count, label }: { a: CostLine; b: CostLine; count: number | null; label: string }) {
  const s = costScale([a, b], count)
  const limit = crossoverNumber(a, b)
  const step = niceStep(s.count, 150)
  const max = Math.floor(s.count / step) * step
  const snap = (x: number) => Math.min(max, Math.max(step, Math.round(x / step) * step))
  const [n, setN] = useState(count ?? snap(limit * 0.5))
  const [running, setRunning] = useState(false)
  const frame = useRef<number | null>(null)
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])

  function stop() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    setRunning(false)
  }
  function slideTo(goal: number) {
    stop()
    if (reducedMotion()) {
      setN(goal)
      return
    }
    const from = n
    const start = performance.now()
    setRunning(true)
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / RUN_MS)
      setN(p < 1 ? Math.round(from + ease(p) * (goal - from)) : goal)
      if (p < 1) frame.current = requestAnimationFrame(tick)
      else stop()
    }
    frame.current = requestAnimationFrame(tick)
  }

  const lines = [a, b]
  const goal = Math.round(limit)
  const atLimit = n === goal
  return (
    <div className="space-y-3" data-testid="cost-play" data-count={n} data-running={running}>
      <svg viewBox={`0 0 ${V.width} ${V.height}`} className="mx-auto block h-auto w-full max-w-[27rem]" role="img" aria-label={label}>
        <Grid s={s} />
        <Axes up="€ im Jahr" right="Stück im Jahr" />
        <CountMarks lines={lines} s={s} count={{ n, text: `${plain(n)} Stück` }} />
        <Limits lines={lines} s={s} />
        <Lines lines={lines} s={s} />
        <Dots lines={lines} count={n} s={s} />
        <Winners lines={lines} s={s} />
      </svg>
      <p className="min-h-12 px-1 text-center font-medium text-pretty" aria-live="polite" data-testid="cost-verdict">
        <RichText inline text={verdict(a, b, n, goal)} />
      </p>
      <PieceBars lines={lines} count={n} max={Math.max(...lines.map((l) => yearlyCents(l, snap(limit * 0.35)) / snap(limit * 0.35)))} />
      <label className="relative z-10 block text-sm text-zinc-700">
        <span className="flex justify-between gap-2">
          Stückzahl im Jahr
          <RichText text={countTex(n)} inline />
        </span>
        <input type="range" min={step} max={max} step={step} value={n} aria-valuetext={`${plain(n)} Stück im Jahr`} data-testid="cost-count" onChange={(e) => { stop(); setN(Number(e.target.value)) }} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
      </label>
      <button type="button" onClick={() => (running ? stop() : slideTo(atLimit ? (count ?? snap(limit * 0.5)) : goal))} className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700">
        {running ? 'Anhalten' : atLimit ? (count !== null ? 'Zur geplanten Menge' : 'Zurück zur kleinen Menge') : 'Zur Grenzstückzahl'}
      </button>
    </div>
  )
}

// Kosten je Stück als liegende Balken: Anteil der Fixkosten kräftig, variable Kosten blass
function PieceBars({ lines, count, max }: { lines: readonly CostLine[]; count: number; max: number }) {
  return (
    <div className="space-y-1.5 px-1" data-testid="piece-bars">
      <p className="text-sm text-zinc-600">Kosten je Stück</p>
      {lines.map((l, i) => (
        <PieceBar key={i} name={MACHINE_NAMES[i]} line={l} count={count} max={max} color={COLORS[i]} />
      ))}
      <PieceLegend color="var(--color-zinc-500)" />
    </div>
  )
}

function PieceBar({ name, line, count, max, color }: { name: string; line: CostLine; count: number; max: number; color: string }) {
  const fixed = (100 * line.fixed) / count
  // ein sehr langer Balken bei winzigen Mengen wird abgeschnitten
  const share = (x: number) => `${round(Math.min(100, (100 * x) / max))}%`
  return (
    <div className="grid grid-cols-[auto_1fr_4.75rem] items-center gap-2 text-sm">
      <span className="min-w-4 font-semibold">{name}</span>
      <span className="flex h-4 gap-[2px] overflow-hidden" aria-hidden>
        <span className="rounded-l-[4px]" style={{ width: share(fixed), backgroundColor: color }} />
        <span className="rounded-r-[4px]" style={{ width: share(line.unit), backgroundColor: color, opacity: 0.38 }} />
      </span>
      <span className="text-right whitespace-nowrap">
        <RichText text={pieceTex((fixed + line.unit) / 100)} inline />
      </span>
    </div>
  )
}

function PieceLegend({ color }: { color: string }) {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-2.5 w-4 rounded-sm" style={{ backgroundColor: color }} />
        Anteil der Fixkosten
      </span>
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-2.5 w-4 rounded-sm" style={{ backgroundColor: color, opacity: 0.38 }} />
        variable Kosten
      </span>
    </p>
  )
}

export function PiecesView({ line, counts, label }: { line: CostLine; counts: readonly number[]; label: string }) {
  const max = yearlyCents(line, counts[0]) / counts[0]
  return (
    <div className="mx-auto max-w-md space-y-2 px-1" role="img" aria-label={label} data-testid="cost-pieces">
      {counts.map((n) => (
        <div key={n} className="space-y-0.5">
          <p className="text-sm text-zinc-700">
            <RichText text={`${countTex(n)} im Jahr`} inline />
          </p>
          <PieceBar name="" line={line} count={n} max={max} color={K.a} />
        </div>
      ))}
      <PieceLegend color={K.a} />
    </div>
  )
}

// ---------------------------------------------------------------- Wertverlust

const W = ASSET_VIEW

export function AssetView({ price, years, sketch, label }: { price: number; years: number; sketch: AssetSketch | null; label: string }) {
  const at = (year: number, share: number) => ({ x: W.left + (year / years) * (W.right - W.left), y: W.bottom - share * (W.bottom - W.top) })
  const [from, to] = assetEnds(sketch ?? 'richtig')
  const mean = at(0, 0.5).y
  const step = years > 8 ? 2 : 1
  if (sketch) {
    return (
      <svg viewBox="8 0 328 190" className="mx-auto block h-auto w-full max-w-80" role="img" aria-label={label} data-testid="asset-value">
        <Arrow from={{ x: W.left, y: W.bottom }} to={{ x: W.left, y: 10 }} color={AXIS} width={1.6} />
        <Arrow from={{ x: W.left, y: W.bottom }} to={{ x: W.right + 18, y: W.bottom }} color={AXIS} width={1.6} />
        <g className="fill-zinc-700" fontSize={SKETCH_TEXT} fontWeight={600}>
          <text x={W.left - 8} y={22} textAnchor="end">
            Wert
          </text>
          <text x={W.left - 8} y={W.bottom + 7} textAnchor="end">
            0
          </text>
          <text x={W.right + 18} y={W.bottom + 25} textAnchor="end">
            {years} Jahre
          </text>
        </g>
        <path d={`M${W.right} ${W.bottom - 5}v10`} stroke={AXIS} strokeWidth={1.6} />
        <path d={seg(at(0, from), at(years, to))} stroke={K.a} strokeWidth={4.5} strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg viewBox={`0 0 ${W.width} ${W.height}`} className="mx-auto block h-auto w-full max-w-[26rem]" role="img" aria-label={label} data-testid="asset-value">
      <path d={`${seg(at(0, 1), at(years, 0))}H${W.left}Z`} fill={K.a} fillOpacity={0.12} />
      <Arrow from={{ x: W.left, y: W.bottom }} to={{ x: W.left, y: 10 }} color={AXIS} width={1.6} />
      <Arrow from={{ x: W.left, y: W.bottom }} to={{ x: W.right + 18, y: W.bottom }} color={AXIS} width={1.6} />
      <g className="fill-zinc-700" fontSize={12} fontWeight={600}>
        <text x={W.left - 8} y={17} textAnchor="end">
          Wert
        </text>
        <text x={W.right + 18} y={W.bottom + 32} textAnchor="end">
          Jahre
        </text>
      </g>
      <g className="fill-zinc-600" fontSize={11}>
        <text x={W.left - 6} y={W.top + 4} textAnchor="end">
          {plain(price)} €
        </text>
        <text x={W.left - 6} y={mean + 4} textAnchor="end">
          {plain(price / 2)} €
        </text>
        <text x={W.left - 6} y={W.bottom + 4} textAnchor="end">
          0
        </text>
        {Array.from({ length: years + 1 }, (_, y) => y).filter((y) => y > 0 && (years - y) % step === 0).map((y) => (
          <text key={y} x={round(at(y, 0).x)} y={W.bottom + 15} textAnchor="middle">
            {y}
          </text>
        ))}
      </g>
      <path d={`M${W.left} ${mean}H${W.right}`} stroke={K.b} strokeWidth={2} strokeDasharray="6 4" />
      <text x={W.right} y={mean - 7} fontSize={12} fontWeight={600} textAnchor="end" className="fill-zinc-800">
        im Mittel die Hälfte
      </text>
      <path d={seg(at(0, 1), at(years, 0))} stroke={K.a} strokeWidth={3} strokeLinecap="round" />
      {Array.from({ length: years + 1 }, (_, y) => <circle key={y} cx={round(at(y, 0).x)} cy={round(at(0, 1 - y / years).y)} r={3} fill={K.a} stroke="var(--surface)" strokeWidth={1.2} />)}
    </svg>
  )
}
