import { useEffect, useRef, useState } from 'react'
import type { MachineFigure } from '../../engine/wk/figures.ts'
import { BREAK_AT, MACHINE_NAMES, MACHINE_PARTS, MACHINE_VIEW, MARK_RADIUS, type MachinePart, NECK_AT, type Poly, SCREEN_SPEC, machineLayout } from '../../engine/wk/machine.ts'
import { tensileCurve, tensilePoint } from '../../engine/wk/tensile.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { SpotMark, type SpotTap, type TapShape, TapLayer } from '../guided/SpotTap.tsx'
import { RichText } from '../RichText.tsx'

// Zugprüfmaschine (M5 Schritt 4a-2c, engine/wk/machine.ts): schematisch von vorn, jedes Teil aus den Umrissen der Engine. Mit
// Nummern zum Beschriften und Antippen (die Fläche des Teils und die Nummer lassen sich antippen; nach dem Prüfen grün oder rot),
// mit Namen als Liste darunter, mit einem hervorgehobenen Teil oder mit „Abspielen“: Die Fahrtraverse fährt, die Probe dehnt sich,
// schnürt ein und bricht, der Bildschirm zeichnet die σ-ε-Kurve. Bei „Bewegung reduzieren“ springt „Abspielen“ gleich ans Ende.

const DURATION = 5000
const VIEW_TOP = 10
const VIEW_HEIGHT = 282
const FULL_SCREEN = tensileCurve(SCREEN_SPEC)
const SCREEN = { x0: 270, x1: 342, y0: 46, y1: 88 }
const EPS_MAX = tensilePoint(SCREEN_SPEC, 'bruch')!.eps * 1.08
const SIGMA_MAX = Math.max(...FULL_SCREEN.map((c) => c.sigma)) * 1.12

const pathOf = (polys: readonly Poly[]) => polys.map((p) => `M${p.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}Z`).join(' ')

type PartState = 'idle' | 'active' | 'wrong' | 'found' | 'highlight'

// Farben eines Teils: sonst grau in seinem Ton, hervorgehoben, gewählt, falsch oder richtig wie die Nummern (SpotTap.tsx)
const STATE_CLASS: Readonly<Record<Exclude<PartState, 'idle'>, string>> = {
  highlight: 'fill-accent-200 stroke-accent-700',
  active: 'fill-accent-100 stroke-accent-700',
  wrong: 'fill-red-100 stroke-red-700',
  found: 'fill-green-100 stroke-green-700',
}
const BASE_CLASS: Readonly<Record<MachinePart, string>> = {
  rahmen: 'fill-zinc-200 stroke-zinc-600',
  fahrtraverse: 'fill-zinc-300 stroke-zinc-700',
  kraftmesszelle: 'fill-zinc-100 stroke-zinc-700',
  spannzeug: 'fill-zinc-400 stroke-zinc-700',
  probe: 'fill-surface stroke-zinc-800',
  extensometer: 'fill-zinc-500 stroke-zinc-800',
  'untere-traverse': 'fill-zinc-300 stroke-zinc-700',
  motor: 'fill-zinc-100 stroke-zinc-700',
  steuerung: 'fill-zinc-200 stroke-zinc-600',
  software: 'fill-zinc-600 stroke-zinc-800',
  handbedienung: 'fill-zinc-100 stroke-zinc-700',
  schutztuer: 'fill-zinc-100 stroke-zinc-500',
}
// Zeichenreihenfolge: Probe hinter dem Spannzeug, Motor im Sockel des Rahmens, Traversen vor den Säulen
const DRAW_ORDER: readonly MachinePart[] = ['schutztuer', 'rahmen', 'motor', 'steuerung', 'software', 'handbedienung', 'untere-traverse', 'fahrtraverse', 'probe', 'spannzeug', 'kraftmesszelle', 'extensometer']

function phaseText(p: number): string {
  if (p <= 0) return 'Probe eingespannt, Extensometer angesetzt.'
  if (p < NECK_AT) return 'Die Fahrtraverse fährt nach oben. Die Kraftmesszelle misst die Kraft, das Extensometer die Verlängerung.'
  if (p < BREAK_AT) return 'Nach der Zugfestigkeit schnürt sich die Probe ein, die Kraft sinkt.'
  return 'Die Probe ist gebrochen. Die Software wertet die Kurve aus.'
}

export function MachineView({ figure, tap }: { figure: MachineFigure; tap?: SpotTap }) {
  const [progress, setProgress] = useState(0)
  const frame = useRef<number | null>(null)
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])
  const play = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (reducedMotion()) {
      setProgress(1)
      return
    }
    const start = performance.now()
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION)
      setProgress(p)
      frame.current = p < 1 ? requestAnimationFrame(step) : null
    }
    setProgress(0)
    frame.current = requestAnimationFrame(step)
  }
  const layout = machineLayout(figure.animated ? progress : 0)
  const spotOf = new Map(figure.numbered.map((part, i) => [part, String(i + 1)] as const))
  const stateOf = (part: MachinePart): PartState => {
    if (figure.highlight === part) return 'highlight'
    const spot = spotOf.get(part)
    if (!tap || !spot) return 'idle'
    if (tap.found.has(spot)) return 'found'
    if (tap.wrong.has(spot)) return 'wrong'
    return tap.active === spot ? 'active' : 'idle'
  }
  const classOf = (part: MachinePart) => {
    const state = stateOf(part)
    return state === 'idle' ? BASE_CLASS[part] : STATE_CLASS[state]
  }
  const geo = layout.parts
  const curve = figure.animated ? layout.screen : FULL_SCREEN
  const sx = (eps: number) => SCREEN.x0 + ((SCREEN.x1 - SCREEN.x0) * eps) / EPS_MAX
  const sy = (sigma: number) => SCREEN.y1 - ((SCREEN.y1 - SCREEN.y0) * sigma) / SIGMA_MAX
  const shapes: TapShape[] = MACHINE_PARTS.filter((p) => spotOf.has(p)).map((p) => ({ spot: spotOf.get(p)!, d: pathOf(geo[p].polys) }))
  const lift = layout.lift
  const motorCenter = geo.motor.polys[0].reduce((s, q) => ({ x: s.x + q.x / 12, y: s.y + q.y / 12 }), { x: 0, y: 0 })
  return (
    <div className="space-y-2" data-testid="machine-figure" data-highlight={figure.highlight ?? undefined} data-broken={layout.broken ? '' : undefined}>
      <svg viewBox={`0 ${VIEW_TOP} ${MACHINE_VIEW.width} ${VIEW_HEIGHT}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md">
        {DRAW_ORDER.map((part) => (
          <g key={part} data-part={part} data-state={stateOf(part)}>
            {part === 'motor' ? (
              <circle cx={motorCenter.x} cy={motorCenter.y} r={11} className={classOf(part)} strokeWidth={1.3} />
            ) : (
              <path d={pathOf(geo[part].polys)} className={classOf(part)} strokeWidth={part === 'probe' ? 1.1 : 1.3} strokeLinejoin="round" fillOpacity={part === 'schutztuer' ? 0.75 : undefined} />
            )}
            {part === 'rahmen' &&
              [50, 196].map((x) =>
                Array.from({ length: 21 }, (_, i) => <line key={`${x}-${i}`} x1={x + 1} x2={x + 9} y1={40 + 10 * i} y2={36 + 10 * i} className="stroke-zinc-400" strokeWidth={0.8} />),
              )}
            {part === 'motor' && (
              <text x={motorCenter.x} y={motorCenter.y + 4} fontSize={11} fontWeight={700} textAnchor="middle" className="fill-zinc-700" aria-hidden>
                M
              </text>
            )}
            {part === 'steuerung' &&
              [0, 1, 2].map((i) => <circle key={i} cx={264 + 12 * i} cy={214} r={3} fill={['var(--vec-c)', 'var(--vec-a)', 'var(--vec-r)'][i]} />)}
            {part === 'steuerung' && [0, 1, 2, 3].map((i) => <line key={i} x1={262} x2={290} y1={228 + 6 * i} y2={228 + 6 * i} className="stroke-zinc-400" strokeWidth={1} />)}
            {part === 'software' && (
              <>
                <rect x={258} y={40} width={86} height={52} rx={2} className="fill-zinc-50" />
                <polyline points={`${SCREEN.x0},${SCREEN.y0} ${SCREEN.x0},${SCREEN.y1} ${SCREEN.x1},${SCREEN.y1}`} fill="none" stroke="var(--vec-axis)" strokeWidth={0.9} />
                {curve.length > 1 && <polyline points={curve.map((c) => `${sx(c.eps).toFixed(1)},${sy(c.sigma).toFixed(1)}`).join(' ')} fill="none" stroke="var(--vec-b)" strokeWidth={1.4} data-screen={curve.length} />}
              </>
            )}
            {part === 'handbedienung' && (
              <>
                <path d="M331 146 L337 154 L325 154 Z M331 176 L337 168 L325 168 Z" className="fill-zinc-600" />
                <path d="M331 184 C331 200 310 212 298 226" fill="none" className="stroke-zinc-400" strokeWidth={1.2} />
              </>
            )}
            {part === 'kraftmesszelle' && <path d={`M120 ${96 - lift} l3 -4 l3 8 l3 -8 l3 8 l3 -8 l3 8 l2 -4`} fill="none" className="stroke-zinc-500" strokeWidth={1} />}
            {part === 'spannzeug' &&
              [104 - lift, 196].map((y0) =>
                [0, 1, 2, 3].map((i) => <line key={`${y0}-${i}`} x1={121} x2={135} y1={y0 + 8 + 5 * i} y2={y0 + 8 + 5 * i} className="stroke-zinc-600" strokeWidth={0.8} />),
              )}
            {part === 'schutztuer' && <line x1={12} x2={12} y1={150} y2={172} className="stroke-zinc-600" strokeWidth={2.4} strokeLinecap="round" />}
          </g>
        ))}
        <path d="M286 114 C270 120 264 140 264 202" fill="none" className="stroke-zinc-400" strokeWidth={1.2} aria-hidden />
        {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
        {figure.numbered.map((part) => {
          const { mark, anchor } = geo[part]
          const d = Math.hypot(anchor.x - mark.x, anchor.y - mark.y)
          return (
            <g key={part} data-mark={part}>
              {d > MARK_RADIUS && (
                <line
                  x1={mark.x + ((anchor.x - mark.x) * MARK_RADIUS) / d}
                  y1={mark.y + ((anchor.y - mark.y) * MARK_RADIUS) / d}
                  x2={anchor.x}
                  y2={anchor.y}
                  className="stroke-zinc-700"
                  strokeWidth={1.2}
                />
              )}
              <SpotMark x={mark.x} y={mark.y} spot={spotOf.get(part)!} tap={tap} hit={tap ? 12 : undefined} />
            </g>
          )
        })}
      </svg>
      {figure.labeled && (
        <ol className="grid grid-cols-2 gap-x-3 gap-y-0.5 px-1 text-sm text-zinc-700" aria-label="Teile" data-testid="machine-names">
          {figure.numbered.map((part, i) => (
            <li key={part}>
              <span className="font-semibold">{i + 1}</span> {MACHINE_NAMES[part]}
            </li>
          ))}
        </ol>
      )}
      {figure.animated && (
        <div className="flex flex-wrap items-center gap-3 px-1">
          <button type="button" onClick={play} className="min-h-11 rounded-xl bg-accent-700 px-4 font-semibold text-on-accent" data-testid="machine-play">
            {progress >= 1 ? 'Noch einmal' : 'Abspielen'}
          </button>
          <p className="flex-1 text-sm text-zinc-700 text-pretty" aria-live="polite" data-testid="machine-phase">
            <RichText text={phaseText(progress)} inline />
          </p>
        </div>
      )}
    </div>
  )
}
