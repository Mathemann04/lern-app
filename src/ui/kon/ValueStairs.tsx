import { useEffect, useRef, useState } from 'react'
import { hoursTex, percentTex, euroTex } from '../../engine/kon/format.ts'
import type { KonFigure } from '../../engine/kon/figures.ts'
import { CHAIN_VIEW, type ChainPartId, type ChainPoint, type ChainScale, type StationKind, STATION_NAME, type ValueChain, chainPoints, chainXY, endValue, hoursOf, leadTime, scaleOf, scaled, workShare } from '../../engine/kon/valueChain.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { RichText } from '../RichText.tsx'
import { Arrow } from './parts.tsx'
import { K, round } from './shapes.tsx'

// Wert über der Zeit (M15 Schritt 1b): die Treppe als Bild, mit Nummern, als Skizze und zum Zusammenschieben. Alles rechnet aus der
// Kette in engine/kon/valueChain.ts. Animation nur auf Knopfdruck, bei „Bewegung reduzieren“ springt sie ans Ziel.

const COLOR: Readonly<Record<StationKind, string>> = { arbeit: K.work, liegen: K.wait, transport: K.move }
const KINDS: readonly StationKind[] = ['arbeit', 'liegen', 'transport']
const V = CHAIN_VIEW
const lineOf = (points: readonly ChainPoint[], s: ChainScale) => `M${points.map((p) => { const { x, y } = chainXY(p, s); return `${round(x)} ${round(y)}` }).join('L')}`
const hours = (x: number) => `${(Math.round(x * 10) / 10).toString().replace('.', ',')} h`

function Axes({ named }: { named: boolean }) {
  return (
    <>
      <Arrow from={{ x: V.left, y: V.bottom }} to={{ x: V.left, y: 8 }} color="var(--color-zinc-500)" width={1.6} />
      <Arrow from={{ x: V.left, y: V.bottom }} to={{ x: V.right + 12, y: V.bottom }} color="var(--color-zinc-500)" width={1.6} />
      {named && (
        <g className="fill-zinc-700" fontSize={12.5} fontWeight={600}>
          <text x={V.left - 7} y={18} textAnchor="end">
            Wert
          </text>
          <text x={V.right + 12} y={V.bottom + 15} textAnchor="end">
            Zeit
          </text>
        </g>
      )}
    </>
  )
}

// Linie in Farben je Abschnitt, darunter eine helle Fläche
function ColorLine({ chain, scale }: { chain: ValueChain; scale: ChainScale }) {
  const points = chainPoints(chain)
  return (
    <g>
      {chain.stations.map((s, i) => {
        const [a, b] = [chainXY(points[i], scale), chainXY(points[i + 1], scale)]
        return (
          <g key={i} data-station={s.kind}>
            <path d={`M${round(a.x)} ${V.bottom}V${round(a.y)}L${round(b.x)} ${round(b.y)}V${V.bottom}Z`} fill={COLOR[s.kind]} fillOpacity={0.16} />
            <path d={`M${round(a.x)} ${round(a.y)}L${round(b.x)} ${round(b.y)}`} stroke={COLOR[s.kind]} strokeWidth={4} strokeLinecap="round" />
          </g>
        )
      })}
    </g>
  )
}

function LeadLine({ to, text }: { to: number; text?: string }) {
  const y = V.lead + 6
  const mid = (V.left + to) / 2
  return (
    <g>
      <path d={`M${V.left} ${V.bottom + 3}V${y + 7}M${round(to)} ${V.bottom + 3}V${y + 7}`} stroke="var(--color-zinc-400)" strokeWidth={1} strokeDasharray="3 3" />
      <Arrow from={{ x: mid, y }} to={{ x: V.left, y }} color="var(--color-zinc-700)" width={1.6} />
      <Arrow from={{ x: mid, y }} to={{ x: to, y }} color="var(--color-zinc-700)" width={1.6} />
      {text && (
        <text x={V.left} y={y + 19} fontSize={12.5} fontWeight={600} className="fill-zinc-800">
          {text}
        </text>
      )}
    </g>
  )
}

type ValueFigure = Extract<KonFigure, { kind: 'value' }>

export function ValueView({ figure, label, tap }: { figure: ValueFigure; label: string; tap?: SpotTap }) {
  const { chain, points, scale, marks, sketch } = figure
  const end = chainXY(points.at(-1)!, scale)
  if (sketch)
    return (
      <svg viewBox="0 0 340 178" className="mx-auto block h-auto w-full max-w-80" role="img" aria-label={label} data-testid="value-sketch">
        <Axes named />
        <path d={lineOf(points, scale)} stroke="var(--color-zinc-800)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" fill="none" />
      </svg>
    )
  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${V.width} ${V.height}`} className="mx-auto block h-auto w-full max-w-[26rem]" role="img" aria-label={label} data-testid="value-line">
        {marks && tap && <TapLayer shapes={marks.map((m, i) => tapShape(chain, m.part, String(i + 1)))} tap={tap} part="under" />}
        <Axes named={!marks} />
        {marks ? <path d={lineOf(points, scale)} stroke="var(--color-zinc-800)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" fill="none" /> : <ColorLine chain={chain} scale={scale} />}
        <LeadLine to={end.x} text={marks ? undefined : `Durchlaufzeit ${hours(leadTime(chain))}`} />
        {marks?.map((m) => m.to && (
          <g key={m.part}>
            <path d={`M${round(m.x)} ${round(m.y)}L${round(m.to.x)} ${round(m.to.y)}`} stroke="var(--color-zinc-600)" strokeWidth={1.3} />
            <circle cx={m.to.x} cy={m.to.y} r={2.6} fill="var(--color-zinc-700)" stroke="var(--surface)" strokeWidth={0.8} />
          </g>
        ))}
        {marks && tap && <TapLayer shapes={marks.map((m, i) => tapShape(chain, m.part, String(i + 1)))} tap={tap} part="over" />}
        {marks?.map((m, i) => <SpotMark key={m.part} x={m.x} y={m.y} spot={String(i + 1)} tap={tap} hit={13} />)}
      </svg>
      {!marks && <Legend chain={chain} />}
    </div>
  )
}

// Fläche zum Antippen: Achsen, Maßlinie und Linienstücke als Streifen, Anfang und Ende als kleiner Kreis
function tapShape(chain: ValueChain, part: ChainPartId, spot: string): TapShape {
  const s = scaleOf(chain)
  const at = chainPoints(chain).map((p) => chainXY(p, s))
  const pieces = (kinds: readonly StationKind[]) =>
    chain.stations.map((x, i) => (kinds.includes(x.kind) ? `M${round(at[i].x)} ${round(at[i].y)}L${round(at[i + 1].x)} ${round(at[i + 1].y)}` : '')).join('')
  const dot = (p: { x: number; y: number }) => `M${round(p.x - 7)} ${round(p.y)}a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z`
  const shapes: Readonly<Record<ChainPartId, TapShape>> = {
    wertachse: { spot, d: `M${V.left} 12V${round(at[0].y - 16)}`, strip: 16 },
    zeitachse: { spot, d: `M${V.left + 10} ${V.bottom}H${V.right + 8}`, strip: 14 },
    start: { spot, d: dot(at[0]) },
    arbeit: { spot, d: pieces(['arbeit']), strip: 14 },
    ruhe: { spot, d: pieces(['liegen', 'transport']), strip: 14 },
    durchlauf: { spot, d: `M${V.left + 6} ${V.lead + 6}H${round(at.at(-1)!.x - 6)}`, strip: 16 },
    ende: { spot, d: dot(at.at(-1)!) },
  }
  return shapes[part]
}

function Legend({ chain }: { chain: ValueChain }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm" data-testid="value-legend">
      {KINDS.filter((k) => hoursOf(chain, k) > 0).map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span aria-hidden className={`inline-block h-1 w-5 rounded-full ${k === 'arbeit' ? '-rotate-[30deg]' : ''}`} style={{ backgroundColor: COLOR[k] }} />
          <RichText text={`${STATION_NAME[k]} ${hoursTex(Math.round(hoursOf(chain, k) * 10) / 10)}`} />
        </li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------- Treppe zum Zusammenschieben

const RUN_MS = 2200
const [LEAST, GOAL] = [10, 20]
const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2)

export function StairsPlay({ chain, label }: { chain: ValueChain; label: string }) {
  // Prozent der ursprünglichen Dauer: Liegen und Transport, Bearbeiten
  const [idle, setIdle] = useState(100)
  const [work, setWork] = useState(100)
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
      setIdle(goal)
      return
    }
    const from = idle
    const start = performance.now()
    setRunning(true)
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / RUN_MS)
      setIdle(p < 1 ? Math.round(from + ease(p) * (goal - from)) : goal)
      if (p < 1) frame.current = requestAnimationFrame(tick)
      else stop()
    }
    frame.current = requestAnimationFrame(tick)
  }

  const now = scaled(chain, { arbeit: work / 100, liegen: idle / 100, transport: idle / 100 })
  const scale = scaleOf(chain)
  const [before, after] = [leadTime(chain), leadTime(now)]
  const end = chainXY(chainPoints(now).at(-1)!, scale)
  const old = chainXY(chainPoints(chain).at(-1)!, scale)
  const changed = idle !== 100 || work !== 100
  const pushed = idle <= GOAL
  return (
    <div className="space-y-3" data-testid="value-stairs" data-idle={idle} data-work={work} data-lead={round(after)} data-end={endValue(now)} data-running={running}>
      <svg viewBox={`0 0 ${V.width} ${V.height}`} className="mx-auto block h-auto w-full max-w-[26rem]" role="img" aria-label={label}>
        <Axes named />
        {/* Wert am Ende: dieselbe Höhe, egal, wie kurz die Treppe ist */}
        {changed && (
          <g data-testid="stairs-before">
            <path d={`M${round(end.x)} ${round(end.y)}H${round(old.x)}`} stroke="var(--color-zinc-400)" strokeWidth={1.2} strokeDasharray="2 4" />
            <path d={lineOf(chainPoints(chain), scale)} stroke="var(--color-zinc-400)" strokeWidth={1.8} strokeDasharray="5 4" strokeLinejoin="round" fill="none" />
          </g>
        )}
        <ColorLine chain={now} scale={scale} />
        <circle cx={end.x} cy={end.y} r={4.5} fill="var(--surface)" stroke={K.work} strokeWidth={2.4} />
        <LeadLine to={end.x} text={`Durchlaufzeit ${hours(after)}`} />
      </svg>
      <Legend chain={now} />
      <dl className="mx-auto grid max-w-md grid-cols-3 gap-2 text-center text-sm" data-testid="stairs-readout">
        <Readout name="Durchlaufzeit" text={hoursTex(Math.round(after * 10) / 10)} note={changed ? `vorher ${hoursTex(before)}` : 'ganze Länge'} />
        <Readout name="Davon Arbeit" text={percentTex(100 * workShare(now))} note={changed ? `vorher ${percentTex(100 * workShare(chain))}` : 'der Rest ist Pause'} />
        <Readout name="Wert am Ende" text={euroTex(endValue(now))} note={changed ? 'wie vorher' : 'fertiges Teil'} />
      </dl>
      <button type="button" onClick={() => (running ? stop() : slideTo(pushed ? 100 : GOAL))} className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700">
        {running ? 'Anhalten' : pushed ? 'Treppe auseinanderziehen' : 'Treppe zusammenschieben'}
      </button>
      <Slider name="Liegen und Transport" value={idle} min={LEAST} color={K.wait} id="stairs-idle" onChange={(x) => { stop(); setIdle(x) }} />
      <Slider name="Bearbeiten (schnellere Maschine)" value={work} min={50} color={K.work} id="stairs-work" onChange={(x) => { stop(); setWork(x) }} />
    </div>
  )
}

function Readout({ name, text, note }: { name: string; text: string; note: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-surface px-1.5 py-2">
      <dt className="text-xs text-zinc-600">{name}</dt>
      <dd className="font-semibold">
        <RichText text={text} />
      </dd>
      <dd className="text-xs text-zinc-600">
        <RichText text={note} />
      </dd>
    </div>
  )
}

function Slider({ name, value, min, color, id, onChange }: { name: string; value: number; min: number; color: string; id: string; onChange: (x: number) => void }) {
  return (
    <label className="relative z-10 block text-sm text-zinc-700">
      <span className="flex justify-between gap-2">
        {name}
        <RichText text={percentTex(value)} />
      </span>
      <input type="range" min={min} max={100} step={1} value={value} aria-valuetext={`${value} Prozent der bisherigen Dauer`} data-testid={id} onChange={(e) => onChange(Number(e.target.value))} className="block min-h-11 w-full" style={{ accentColor: color }} />
    </label>
  )
}
