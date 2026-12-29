import { useEffect, useRef, useState } from 'react'
import { ratToNumber } from '../../engine/rational.ts'
import { type HoleVariant, type Metric, coneHeight, tapResult } from '../../engine/kon/thread.ts'
import { HOLE_PARTS, HOLE_PLAY, type HoleMode, PLAY_METRIC } from '../../engine/kon/turnFigures.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { K, round } from './shapes.tsx'

// Gewindegrundloch im Schnitt (M15 Schritt 3b): richtig oder mit einem Zeichenfehler, mit Nummern oder Maßen, und zum Anfassen. Wie in einer
// technischen Zeichnung: Kernloch mit dicker Linie, Gewinde mit dünner Linie außen, Gewindeende als dicke Querlinie. Alle Tiefen rechnet
// engine/kon/thread.ts; y = 0 ist die Oberseite der Wand, die Mitte liegt auf x = 0.

const DARK = { stroke: K.line, strokeWidth: 1.8, strokeLinejoin: 'round' as const }
const THIN = { stroke: K.line, strokeWidth: 0.9 }

type HoleShape = { readonly core: number; readonly end: number; readonly bottom: number; readonly r: number; readonly nominal: number }
// Loch mit Boden; end: Gewindeende
function Hole({ s, variant, showThread = true }: { s: HoleShape; variant: HoleVariant; showThread?: boolean }) {
  const { core, bottom, r, nominal } = s
  const outline = variant === 'flach' ? `M${-r} 0V${bottom}H${r}V0` : `M${-r} 0V${core}L0 ${bottom}L${r} ${core}V0`
  const end = variant === 'voll' || variant === 'kegel' ? core : variant === 'tiefer' ? bottom + (nominal - r) * 3 : s.end
  return (
    <g strokeLinecap="round">
      <path d={`${outline}Z`} fill="var(--surface)" />
      <path d={outline} fill="none" {...DARK} />
      {variant !== 'flach' && variant !== 'voll' && <path d={`M${-r} ${core}H${r}`} {...DARK} strokeWidth={1.4} />}
      {showThread && (
        <>
          <path d={`M${-nominal} 0V${end}M${nominal} 0V${end}`} {...THIN} strokeWidth={1.1} />
          {variant === 'kegel' ? (
            <path d={`M${-nominal} ${end}L0 ${bottom + (nominal - r)}L${nominal} ${end}`} fill="none" {...THIN} strokeWidth={1.1} />
          ) : (
            <path d={`M${-nominal} ${end}H${nominal}`} {...DARK} />
          )}
        </>
      )}
    </g>
  )
}

export function BlindHoleView({ metric, thread, wall, variant, mode, label, tap }: { metric: Metric; thread: number; wall: number; variant: HoleVariant; mode: HoleMode; label: string; tap?: SpotTap }) {
  const scale = 150 / wall
  const y = (mm: number) => round(mm * scale)
  // Durchmesser etwas breiter als im Maßstab, damit Gewinde und Kern gut zu unterscheiden sind; der Kegel folgt dem gezeichneten Kern
  const r = round((ratToNumber(metric.core) / 2) * scale)
  const nominal = round(Math.max((metric.m / 2) * scale, r + 4))
  const core = thread + metric.runout
  const total = core + ratToNumber(coneHeight(metric.core))
  const s: HoleShape = { core: y(core), end: y(thread), bottom: y(total), r, nominal }
  const half = mode === 'leer' ? 58 : 66
  const bands = { gewinde: [0, y(thread)], auslauf: [y(thread), y(core)], kegel: [y(core), y(total)], wand: [y(total), y(wall)] } as const
  // Nummern rechts untereinander mit genug Abstand
  const marks = HOLE_PARTS.map((p) => ({ id: p.id, target: (bands[p.id][0] + bands[p.id][1]) / 2, y: 0 }))
  marks.forEach((m, i) => (m.y = i === 0 ? m.target : Math.max(m.target, marks[i - 1].y + 25)))
  const over = marks.at(-1)!.y + 12 - 158
  if (over > 0) for (let i = marks.length - 1, limit = 146; i >= 0; i--, limit -= 25) marks[i].y = Math.min(marks[i].y, limit)
  const shapes: TapShape[] = mode === 'nummern' ? marks.map((m, i) => ({ spot: String(i + 1), d: `M${-nominal} ${bands[m.id][0]}H${nominal}V${bands[m.id][1]}H${-nominal}Z` })) : []
  return (
    <svg viewBox={mode === 'leer' ? '-62 -8 124 166' : mode === 'nummern' ? '-74 -8 182 170' : '-150 -8 326 170'} className={`mx-auto block h-auto w-full ${mode === 'leer' ? 'max-w-44' : mode === 'nummern' ? 'max-w-72' : 'max-w-md'}`} role="img" aria-label={label} data-testid="kon-hole" data-variant={variant}>
      <rect x={-half} y={0} width={2 * half} height={150} fill={K.table} {...DARK} strokeWidth={1.4} />
      <Hole s={s} variant={variant} />
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      <path d={`M0 -7V${round(s.bottom + 8)}`} stroke={K.line} strokeWidth={0.8} strokeDasharray="8 3 2 3" />
      {mode === 'nummern' && (
        <>
          {marks.map((m) => (
            <g key={m.id}>
              <path d={`M${m.id === 'gewinde' ? nominal : m.id === 'auslauf' ? r - 3 : 3} ${round(m.target)}L78 ${round(m.target)}L88 ${round(m.y)}`} stroke={K.line} strokeWidth={1} fill="none" />
              <circle cx={m.id === 'gewinde' ? nominal : m.id === 'auslauf' ? r - 3 : 3} cy={round(m.target)} r={2} fill={K.line} />
            </g>
          ))}
          {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
          {marks.map((m, i) => (
            <SpotMark key={m.id} x={92} y={round(m.y)} spot={String(i + 1)} tap={tap} hit={12.5} />
          ))}
        </>
      )}
      {mode === 'masse' && (
        <g fontSize={11.5} className="fill-zinc-800">
          <Span x={-80} from={0} to={y(thread)} text="Gewinde" left />
          <Span x={-80} from={y(thread)} to={y(core)} text="Auslauf" left />
          <Span x={80} from={0} to={y(core)} text="Kernlochtiefe" />
          <Span x={80} from={y(core)} to={y(total)} text="Kegel" />
          <Span x={80} from={y(total)} to={y(wall)} text="Restwand" />
        </g>
      )}
    </svg>
  )
}

// Maßlinie mit Namen; ein sehr kurzer Abschnitt bekommt nur Striche
function Span({ x, from, to, text, left = false }: { x: number; from: number; to: number; text: string; left?: boolean }) {
  const inner = 66
  const side = left ? -1 : 1
  return (
    <g>
      <path d={`M${side * inner} ${round(from)}H${x + side * 4}M${side * inner} ${round(to)}H${x + side * 4}M${x} ${round(from)}V${round(to)}`} stroke={K.line} strokeWidth={0.9} fill="none" />
      <text x={x + side * 5} y={round((from + to) / 2) + 4} textAnchor={left ? 'end' : 'start'}>
        {text}
      </text>
    </g>
  )
}

// ---------------------------------------------------------------- Zum Anfassen

const RUN_MS = 1500
const PX = 4
const { thread: THREAD, wall: WALL, min: MIN, max: MAX } = HOLE_PLAY
const mm = (x: number) => `${x.toString().replace('.', ',')} mm`

export function HolePlay({ start, label }: { start: number; label: string }) {
  const [core, setCore] = useState(start)
  // p: 0 vor dem Schneiden, 1 fertig
  const [run, setRun] = useState<{ p: number; going: boolean }>({ p: 0, going: false })
  const frame = useRef<number | null>(null)
  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }
  useEffect(() => stop, [])

  const metric = PLAY_METRIC
  const result = tapResult(core, THREAD, metric, WALL)
  const total = core + ratToNumber(coneHeight(metric.core))
  const done = run.p >= 1
  const verdict = result.breaks ? 'durch' : !done ? 'offen' : result.stop ? 'kurz' : 'gut'

  function change(value: number) {
    stop()
    setCore(value)
    setRun({ p: 0, going: false })
  }
  function cut() {
    if (run.going) return
    if (reducedMotion()) return setRun({ p: 1, going: false })
    const began = performance.now()
    const tick = (time: number) => {
      const p = Math.min(1, (time - began) / RUN_MS)
      setRun({ p, going: p < 1 })
      frame.current = p < 1 ? requestAnimationFrame(tick) : null
    }
    setRun({ p: 0, going: true })
    frame.current = requestAnimationFrame(tick)
  }

  const r = (ratToNumber(metric.core) / 2) * PX
  const nominal = (metric.m / 2) * PX + 2
  const tip = run.p * result.end
  const full = Math.max(0, tip - metric.runout)
  const s: HoleShape = { core: core * PX, end: full * PX, bottom: total * PX, r, nominal }
  return (
    <div className="space-y-3" data-testid="hole-play" data-core={core} data-verdict={verdict} data-running={run.going}>
      <p className="px-1 text-lg font-semibold">Reicht das Kernloch?</p>
      <div className="gap-4 space-y-3 sm:grid sm:grid-cols-2 sm:items-center sm:space-y-0">
        <svg viewBox="-92 -34 184 188" className="mx-auto block h-auto w-full max-w-72" role="img" aria-label={label}>
          <rect x={-88} y={0} width={176} height={WALL * PX} fill={K.table} {...DARK} strokeWidth={1.4} />
          {/* verlangtes Gewinde */}
          <path d={`M-88 ${THREAD * PX}H88`} stroke={K.b} strokeWidth={1.4} strokeDasharray="5 3" />
          <text x={-84} y={THREAD * PX - 4} fontSize={9.5} className="fill-zinc-800">
            Ziel {THREAD} mm
          </text>
          <Hole s={s} variant="gut" showThread={full > 0} />
          {result.breaks && <path d={`M${-r} ${WALL * PX}H${r}`} stroke="var(--color-red-600)" strokeWidth={4} />}
          <TapTool tip={tip * PX} lead={metric.runout * PX} r={r} nominal={nominal} shown={run.p > 0} />
        </svg>
        <div className="space-y-3">
          <label className="relative z-10 block text-sm text-zinc-700">
            <span className="flex justify-between gap-2">
              Tiefe des Kernlochs
              <span className="whitespace-nowrap tabular-nums">{core} mm</span>
            </span>
            <input type="range" min={MIN} max={MAX} step={1} value={core} aria-valuetext={`${core} Millimeter`} data-testid="hole-depth" onChange={(e) => change(Number(e.target.value))} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
          </label>
          <button type="button" className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60" onClick={cut} disabled={run.going || result.breaks}>
            Gewinde schneiden
          </button>
          <div className={`min-h-24 rounded-xl border-l-4 px-3 py-2 ${verdict === 'offen' ? 'border-zinc-400 bg-surface' : verdict === 'gut' ? 'border-green-700 bg-green-50' : 'border-red-700 bg-red-50'}`} aria-live="polite" data-testid="hole-verdict">
            <p className="font-semibold text-pretty">
              {verdict === 'durch' ? 'Zu tief: Die Bohrspitze bricht durch die Wand.' : verdict === 'kurz' ? `Zu flach: Es fehlen ${mm(result.missing)} volles Gewinde.` : verdict === 'gut' ? `Passt: ${THREAD} mm volles Gewinde.` : `Gewünscht sind ${THREAD} mm volles Gewinde.`}
            </p>
            <p className="text-sm text-pretty text-zinc-700">
              {verdict === 'durch' ? 'Unter dem Kernloch steht noch der Kegel des Bohrers.' : verdict === 'kurz' ? 'Der Gewindebohrer setzt unten auf. Sein angeschrägtes Ende schneidet noch kein volles Gewinde.' : verdict === 'gut' ? 'Das angeschrägte Ende hat unter dem Gewinde Platz.' : 'Stell die Tiefe ein und probier es aus.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// Gewindebohrer, vorn angeschrägt; tip: Lage der Spitze
function TapTool({ tip, lead, r, nominal, shown }: { tip: number; lead: number; r: number; nominal: number; shown: boolean }) {
  if (!shown) return null
  const from = tip - lead
  const turns = Array.from({ length: 40 }, (_, i) => tip - 4 - i * 5).filter((y) => y > -30)
  return (
    <g data-tool>
      <path d={`M${-nominal} -40V${round(from)}L${-r + 1} ${round(tip)}H${r - 1}L${nominal} ${round(from)}V-40Z`} fill={K.wait} stroke={K.line} strokeWidth={1.2} strokeLinejoin="round" />
      <g stroke={K.line} strokeWidth={0.8} opacity={0.75}>
        {turns.map((y, i) => {
          const w = y > from ? nominal - ((nominal - r + 1) * (y - from)) / lead : nominal
          return <path key={i} d={`M${round(-w)} ${round(y)}L${round(w)} ${round(y - 3)}`} />
        })}
      </g>
    </g>
  )
}
