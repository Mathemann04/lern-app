import { useEffect, useMemo, useRef, useState } from 'react'
import { FEED_VIEW, type FeedingScene, type Rect, blockRects, cavities, depthOfBlock, isFed, liquidPath, riserRect, solidField, solidTime, spotOfBlock, spotOfRiser } from '../../engine/kon/feeding.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { K, round, useSand } from './shapes.tsx'

// Gussteil im Schnitt (M15 Schritt 1b): Abschnitte und Speiser aus engine/kon/feeding.ts, mit Nummern, mit Lunkern oder als Film, in dem
// das Teil von außen nach innen fest wird. Der flüssige Rest rechnet aus dem Abstand zum Sand (solidField).

const rectPath = (r: Rect) => `M${round(r.x)} ${round(r.y)}h${round(r.w)}v${round(r.h)}h${round(-r.w)}Z`
// zackiger Hohlraum, für 40 × 28 gezeichnet
const HOLE = 'M-20 -2L-13 -11L-7 -7L1 -14L6 -6L15 -9L20 1L13 4L16 11L5 8L-1 14L-6 7L-15 10Z'
const Hole = ({ r, scale = 1 }: { r: Rect; scale?: number }) => (
  <path d={HOLE} transform={`translate(${round(r.x + r.w / 2)} ${round(r.y + r.h / 2)}) scale(${round(scale * Math.min(1, r.h / 42))})`} fill={K.air} stroke={K.line} strokeWidth={1.4} strokeLinejoin="round" data-hole="" />
)
// eingefallene Oberseite des Speisers
const pipe = (r: Rect, depth: number) => {
  const h = depth * (r.w > 30 ? 62 : 26)
  return `M${round(r.x + 3)} ${r.y - 1}H${round(r.x + r.w - 3)}L${round(r.x + r.w / 2 + r.w * 0.16)} ${round(r.y + 0.45 * h)}L${round(r.x + r.w / 2)} ${round(r.y + h)}L${round(r.x + r.w / 2 - r.w * 0.16)} ${round(r.y + 0.5 * h)}Z`
}

function Body({ scene, sand, fill }: { scene: FeedingScene; sand: string; fill: string }) {
  const blocks = blockRects(scene.casting)
  const risers = scene.risers.map((r) => riserRect(scene.casting, r))
  const all = [...blocks, ...risers]
  return (
    <>
      <rect x={2} y={FEED_VIEW.top} width={FEED_VIEW.width - 4} height={FEED_VIEW.height - FEED_VIEW.top - 2} rx={6} fill={sand} />
      {/* erst alle Umrisse, dann die Flächen: Kanten im Inneren verschwinden */}
      <g stroke={K.line} strokeWidth={2.6} strokeLinejoin="round">
        {all.map((r, i) => <path key={i} d={rectPath(r)} fill={fill} />)}
      </g>
      {all.map((r, i) => <path key={i} d={rectPath({ ...r, w: r.w + (i < blocks.length - 1 ? 0.6 : 0), h: r.h + (i >= blocks.length ? 0.8 : 0) })} fill={fill} />)}
      <rect x={0} y={FEED_VIEW.top - 4} width={FEED_VIEW.width} height={3} fill="none" />
    </>
  )
}

export function CastingView({ scene, mode, label, tap }: { scene: FeedingScene; mode: 'plain' | 'numbers' | 'cavity'; label: string; tap?: SpotTap }) {
  const sand = useSand()
  const blocks = blockRects(scene.casting)
  const risers = scene.risers.map((r) => riserRect(scene.casting, r))
  const holes = mode === 'cavity' ? cavities(scene.casting, scene.risers) : []
  const shapes: TapShape[] = [...blocks.map((r, i) => ({ spot: spotOfBlock(i), d: rectPath(r) })), ...risers.map((r, k) => ({ spot: spotOfRiser(scene, k), d: rectPath(r) }))]
  return (
    <svg viewBox={`0 0 ${FEED_VIEW.width} ${FEED_VIEW.height}`} className="mx-auto block h-auto w-full max-w-[26rem]" role="img" aria-label={label} data-testid="casting" data-mode={mode}>
      {sand.defs}
      <Body scene={scene} sand={sand.fill} fill={K.metal} />
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      {mode === 'cavity' && risers.map((r, k) => <path key={k} d={pipe(r, 1)} fill={K.air} stroke={K.line} strokeWidth={1.2} strokeLinejoin="round" />)}
      {holes.map((i) => <Hole key={i} r={blocks[i]} />)}
      {mode !== 'numbers' && risers.length > 0 && <RiserNames risers={risers} />}
      {tap && mode === 'numbers' && <TapLayer shapes={shapes} tap={tap} part="over" />}
      {mode !== 'plain' && <BlockMarks blocks={blocks} tap={tap} />}
      {mode === 'numbers' && (
        <>
          {risers.map((r, k) => {
            const thin = r.w < 30
            const [x, y] = [r.x + (thin ? r.w + 15 : r.w / 2), FEED_VIEW.top + 18]
            return (
              <g key={k}>
                {thin && <path d={`M${x} ${y}H${r.x + r.w / 2}`} stroke="var(--color-zinc-700)" strokeWidth={1.4} />}
                <SpotMark x={x} y={y} spot={spotOfRiser(scene, k)} tap={tap} hit={13} />
              </g>
            )
          })}
        </>
      )}
    </svg>
  )
}

// Nummern der Abschnitte unter dem Teil; auch neben dem Lunker und im Film, weil Fragen und Ergebnis von „Stelle 1“ sprechen
function BlockMarks({ blocks, tap }: { blocks: readonly Rect[]; tap?: SpotTap }) {
  return blocks.map((r, i) => {
    const x = r.x + r.w / 2
    return (
      <g key={i}>
        <path d={`M${x} ${FEED_VIEW.ground + 16}V${FEED_VIEW.ground - 7}`} stroke="var(--color-zinc-700)" strokeWidth={1.4} />
        <circle cx={x} cy={FEED_VIEW.ground - 7} r={2.6} fill="var(--color-zinc-700)" stroke="var(--surface)" strokeWidth={0.8} />
        <SpotMark x={x} y={FEED_VIEW.ground + 21} spot={spotOfBlock(i)} tap={tap} hit={13} />
      </g>
    )
  })
}

function RiserNames({ risers }: { risers: readonly Rect[] }) {
  return (
    <g fontSize={12} fontWeight={600} className="fill-zinc-800" textAnchor="middle">
      {risers.map((r, k) => (
        <text key={k} x={r.x + r.w / 2} y={13}>
          Speiser
        </text>
      ))}
    </g>
  )
}

// ---------------------------------------------------------------- Film: So wird das Teil fest

const RUN_MS = 4200

export function SolidifyView({ scene, label }: { scene: FeedingScene; label: string }) {
  const sand = useSand()
  const [t, setT] = useState(0)
  const [running, setRunning] = useState(false)
  const frame = useRef<number | null>(null)
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])
  const field = useMemo(() => solidField(scene), [scene])
  const blocks = blockRects(scene.casting)
  const risers = scene.risers.map((r) => riserRect(scene.casting, r))
  const done = useMemo(() => scene.casting.blocks.map((_, i) => solidTime(field, depthOfBlock(scene, field, i))), [scene, field])
  const holes = cavities(scene.casting, scene.risers)

  function stop() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    setRunning(false)
  }
  function run() {
    stop()
    if (reducedMotion()) {
      setT(1)
      return
    }
    const start = performance.now()
    setT(0)
    setRunning(true)
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / RUN_MS)
      setT(p)
      if (p < 1) frame.current = requestAnimationFrame(tick)
      else stop()
    }
    frame.current = requestAnimationFrame(tick)
  }

  const solid = done.filter((x) => t >= x).length
  return (
    <div className="space-y-3" data-testid="solidify" data-t={round(t)} data-solid={solid} data-running={running}>
      <svg viewBox={`0 0 ${FEED_VIEW.width} ${FEED_VIEW.height}`} className="mx-auto block h-auto w-full max-w-[26rem]" role="img" aria-label={label}>
        {sand.defs}
        <Body scene={scene} sand={sand.fill} fill={K.metal} />
        <path d={liquidPath(field, t)} fill={K.melt} data-liquid="" />
        {risers.map((r, k) => t > 0.15 && <path key={k} d={pipe(r, Math.min(1, (t - 0.15) / 0.7))} fill={K.air} stroke={K.line} strokeWidth={1.2} strokeLinejoin="round" />)}
        {holes.map((i) => t >= 0.75 * done[i] && <Hole key={i} r={blocks[i]} scale={Math.min(1, 0.3 + (0.7 * (t / done[i] - 0.75)) / 0.25)} />)}
        <BlockMarks blocks={blocks} />
        {risers.length > 0 && <RiserNames risers={risers} />}
      </svg>
      <p className="min-h-12 px-1 text-center font-medium text-pretty sm:min-h-6" aria-live="polite" data-testid="solidify-text">
        {solidifyWords(scene, holes, done, t)}
      </p>
      <button type="button" onClick={() => (running ? stop() : run())} className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700">
        {running ? 'Anhalten' : 'Erstarren lassen'}
      </button>
      <label className="relative z-10 block text-sm text-zinc-700">
        Zeit seit dem Gießen
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(100 * t)}
          aria-valuetext={`${Math.round(100 * t)} Prozent der Zeit bis alles fest ist`}
          data-testid="solidify-slider"
          onChange={(e) => {
            stop()
            setT(Number(e.target.value) / 100)
          }}
          className="block min-h-11 w-full accent-accent-700"
        />
      </label>
    </div>
  )
}

function solidifyWords(scene: FeedingScene, holes: readonly number[], done: readonly number[], t: number): string {
  const n = done.length
  const solid = done.filter((x) => t >= x).length
  if (t >= 1) return holes.length > 0 ? 'Alles ist fest. In der dicken Stelle bleibt ein Lunker.' : 'Alles ist fest. Der Hohlraum sitzt im Speiser, das Teil ist dicht.'
  if (holes.some((i) => t >= done[i])) return 'In der dicken Stelle ist ein Lunker entstanden.'
  // ab hier zeichnet das Bild den Hohlraum
  if (holes.some((i) => t >= 0.75 * done[i])) return 'In der dicken Stelle öffnet sich ein Hohlraum, denn es fließt nichts mehr nach.'
  // abgeschnitten: ein Nachbar ist fest, die Stelle selbst noch nicht
  if (holes.some((i) => t < done[i] && [i - 1, i + 1].some((j) => j >= 0 && j < n && t >= done[j]))) return 'Eine dicke Stelle ist noch flüssig, aber ihre dünne Seite ist schon fest.'
  if (solid === 0) return t < 0.02 ? 'Die Form ist voll, alles ist flüssig.' : 'Vom Sand her wird das Metall fest.'
  if (solid < n) return 'Dünne Stellen sind schon fest, dicke noch nicht.'
  return scene.risers.length > 0 && scene.casting.blocks.some((_, i) => isFed(scene.casting, i, scene.risers)) ? 'Das Teil ist fest, nur im Speiser ist noch Schmelze.' : 'Gleich ist alles fest.'
}
