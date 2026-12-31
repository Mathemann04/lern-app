import { type SVGProps, useEffect, useId, useRef, useState } from 'react'
import type { Rolling } from '../../engine/kon/formingKinds.ts'
import type { CrownId, FibreId } from '../../engine/kon/umFigures.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { EDGE, PART } from './bendStyle.ts'
import { K, round } from './shapes.tsx'

// Walzen (M15 Schritt 8): drei Walzarten als Schema, fest (nur die Bewegung des Werkstücks) und zum Ablaufenlassen (mit Drehsinn), Walzen unter
// Last von vorn, Faserverlauf im Gewinde.

const [W, H] = [300, 198]
const ROLL = { fill: K.box, stroke: K.line, strokeWidth: 1.4 }
const MOVE: SVGProps<SVGPathElement> = { stroke: K.b, strokeWidth: 2.6, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }
const SENSE: SVGProps<SVGPathElement> = { ...MOVE, stroke: K.air, strokeWidth: 2.4 }
const polar = (cx: number, cy: number, r: number, deg: number) => ({ x: round(cx + r * Math.cos((deg * Math.PI) / 180)), y: round(cy + r * Math.sin((deg * Math.PI) / 180)) })

// Drehpfeil: Bogen um die Mitte; way 1 = im Uhrzeigersinn (auf dem Bildschirm), −1 = dagegen
function Turn({ cx, cy, r, way, style }: { cx: number; cy: number; r: number; way: 1 | -1; style: SVGProps<SVGPathElement> }) {
  const [from, to] = way === 1 ? [-150, 60] : [-30, -240]
  const [a, b] = [polar(cx, cy, r, from), polar(cx, cy, r, to)]
  // Spitze: zwei Striche schräg zurück
  const back = to - way * 26
  const [p, q] = [polar(cx, cy, r - 5, back), polar(cx, cy, r + 5, back)]
  return <path d={`M${a.x} ${a.y}A${r} ${r} 0 1 ${way === 1 ? 1 : 0} ${b.x} ${b.y}M${p.x} ${p.y}L${b.x} ${b.y}L${q.x} ${q.y}`} {...style} />
}
// Walze von der Seite mit Speichen, damit man das Drehen sieht; turn in Grad
function Wheel({ cx, cy, r, turn, way }: { cx: number; cy: number; r: number; turn: number; way: 1 | -1 | null }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} {...ROLL} />
      {[0, 90, 180, 270].map((d) => {
        const [a, b] = [polar(cx, cy, r - 9, d + turn), polar(cx, cy, r - 2, d + turn)]
        return <path key={d} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={K.air} strokeWidth={2.4} strokeLinecap="round" />
      })}
      <circle cx={cx} cy={cy} r={4} fill={K.air} stroke={K.line} strokeWidth={1} />
      {way !== null && <Turn cx={cx} cy={cy} r={r * 0.52} way={way} style={SENSE} />}
    </g>
  )
}

// run: Weg des Werkstücks in Bildpunkten (0 = Anfang)
function Laengs({ run, sense }: { run: number; sense: boolean }) {
  const r = 44
  const [inHalf, outHalf] = [18, 9]
  const [up, down] = [85 - outHalf - r, 85 + outHalf + r]
  const bite = round(150 - Math.sqrt(r * r - (r + outHalf - inHalf) ** 2))
  // Querstriche wandern mit: hinter den Walzen doppelt so schnell, weil das Band halb so dick ist
  const marks = Array.from({ length: 16 }, (_, i) => i * 22 - 176 + run).map((s) => (s <= bite ? s : bite + 2 * (s - bite))).filter((x) => x > 16 && x < 284 && (x < bite || x > 152))
  const turn = ((2 * run) / r) * (180 / Math.PI)
  return (
    <g>
      <path d={`M14 ${85 - inHalf}H${bite}A${r} ${r} 0 0 0 150 ${85 - outHalf}H286V${85 + outHalf}H150A${r} ${r} 0 0 0 ${bite} ${85 + inHalf}H14Z`} {...PART} />
      <path d={marks.map((x) => `M${round(x)} ${x < bite ? 85 - inHalf : 85 - outHalf}V${x < bite ? 85 + inHalf : 85 + outHalf}`).join('')} stroke={K.line} strokeWidth={0.9} opacity={0.6} />
      <Wheel cx={150} cy={up} r={r} turn={-turn} way={sense ? -1 : null} />
      <Wheel cx={150} cy={down} r={r} turn={turn} way={sense ? 1 : null} />
      <path d="M36 85h40m-8 -6l8 6l-8 6M222 85h40m-8 -5l8 5l-8 5" {...MOVE} />
    </g>
  )
}
function Quer({ run, sense }: { run: number; sense: boolean }) {
  const [r, part] = [54, 26]
  const turn = (run / r) * (180 / Math.PI)
  const own = -(run / part) * (180 / Math.PI)
  const mark = polar(150, 85, part - 4, own - 90)
  return (
    <g>
      <Wheel cx={150 - r - part} cy={85} r={r} turn={turn} way={sense ? 1 : null} />
      <Wheel cx={150 + r + part} cy={85} r={r} turn={turn} way={sense ? 1 : null} />
      <circle cx={150} cy={85} r={part} {...PART} />
      <circle cx={mark.x} cy={mark.y} r={2.6} fill={K.line} />
      <Turn cx={150} cy={85} r={13} way={-1} style={MOVE} />
    </g>
  )
}
function Schraeg({ run, sense }: { run: number; sense: boolean }) {
  const part = 22
  // sichtbare Linien auf einem Zylinder, der sich dreht: Höhe r · sin, nur die vordere Hälfte
  const lines = (r: number, angle: number) => [0, 60, 120, 180, 240, 300].map((d) => ((d + angle) * Math.PI) / 180).filter((a) => Math.cos(a) > 0.1).map((a) => round(r * Math.sin(a)))
  const turn = (run / 26) * (180 / Math.PI)
  const dots = Array.from({ length: 9 }, (_, i) => ({ x: 18 + (((i * 34 + run * 0.7) % 306) + 306) % 306, a: ((i * 80 - (run / part) * (180 / Math.PI)) * Math.PI) / 180 })).filter((d) => d.x < 140 && Math.cos(d.a) > 0.1)
  return (
    <g>
      <rect x={14} y={85 - part} width={136} height={2 * part} {...PART} />
      {dots.map((d, i) => (
        <circle key={i} cx={round(d.x)} cy={round(85 + part * 0.9 * Math.sin(d.a))} r={2.2} fill={K.line} opacity={0.7} />
      ))}
      <rect x={150} y={85 - part} width={136} height={2 * part} fill={K.air} {...EDGE} />
      <path d={`M150 ${85 - part}h136v9h-122l-14 13zM150 ${85 + part}h136v-9h-122l-14 -13z`} {...PART} />
      <path d="M156 85l14 -10H294v20H170Z" fill={K.table} {...EDGE} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(142 ${85 + side * 45}) rotate(${side * 9})`}>
          <path d="M-58 -14L0 -23L58 -14V14L0 23L-58 14Z" {...ROLL} strokeLinejoin="round" />
          <path d={lines(1, turn).map((y) => `M-57 ${round(y * 14)}L0 ${round(y * 23)}L57 ${round(y * 14)}`).join('')} stroke={K.air} strokeWidth={1.2} fill="none" opacity={0.65} />
          {sense && <path d="M0 -12v24m-6 -7l6 7l6 -7" {...SENSE} />}
        </g>
      ))}
      <path d={`M40 ${85 + part + 6}c-15 -7 -15 -49 0 -56m-8 1l8 -1l-1 8`} {...MOVE} />
      <path d="M56 85h40m-8 -6l8 6l-8 6" {...MOVE} />
    </g>
  )
}
const Scene = ({ roll, run, sense }: { roll: Rolling; run: number; sense: boolean }) => (roll.id === 'laengs' ? <Laengs run={run} sense={sense} /> : roll.id === 'quer' ? <Quer run={run} sense={sense} /> : <Schraeg run={run} sense={sense} />)

export function RollView({ roll, label }: { roll: Rolling; label: string }) {
  return (
    <svg viewBox={`0 -14 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={label} data-testid="kon-roll">
      <Scene roll={roll} run={0} sense={false} />
    </svg>
  )
}

const [RUN_MS, WAY] = [3600, 132]
export function RollPlay({ roll, label }: { roll: Rolling; label: string }) {
  const [run, setRun] = useState(0)
  const [going, setGoing] = useState(false)
  const frame = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [],
  )
  function start() {
    if (going) return
    // ohne Bewegung: gleich das Ende, die Pfeile zeigen den Drehsinn
    if (reducedMotion()) return setRun(WAY)
    const began = performance.now()
    const tick = (time: number) => {
      const p = Math.min(1, Math.max(0, (time - began) / RUN_MS))
      setRun(p * WAY)
      setGoing(p < 1)
      frame.current = p < 1 ? requestAnimationFrame(tick) : null
    }
    setGoing(true)
    frame.current = requestAnimationFrame(tick)
  }
  return (
    <div className="space-y-3" data-testid="roll-play" data-roll={roll.id} data-state={going ? 'run' : run === WAY ? 'done' : 'idle'}>
      <svg viewBox={`0 -14 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={label}>
        <Scene roll={roll} run={run} sense />
      </svg>
      <button type="button" className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60" onClick={start} disabled={going}>
        Walzen laufen lassen
      </button>
      <div className="rounded-xl border-l-4 border-accent-600 bg-surface px-3 py-2">
        <p className="font-semibold">{roll.name}</p>
        <p className="text-sm text-pretty text-zinc-700">
          {roll.move}. {roll.sense === 'gegen' ? 'Die beiden Walzen drehen sich gegeneinander.' : 'Die beiden Walzen drehen sich im selben Sinn.'}
        </p>
      </div>
    </div>
  )
}

// Walzen und Band von vorn unter Last. bend: Durchbiegung der Walzen, crown: Balligkeit je Seite (beides stark übertrieben)
export function CrownView({ crown, label }: { crown: CrownId; label: string }) {
  const bend = 10
  const ball = crown === 'ballig' ? bend : 0
  const [left, right, r, gap] = [54, 266, 26, 11]
  // Kante der oberen Walze zum Band und nach außen; quadratische Kurve, Scheitel in der Mitte halb so weit wie der Stützpunkt
  const inner = 2 * (bend - ball)
  const outer = 2 * (bend + ball)
  const roll = (side: -1 | 1) => {
    const y = (v: number) => round(78 + side * v)
    return `M${left} ${y(gap)}Q160 ${y(gap + inner)} ${right} ${y(gap)}V${y(gap + 2 * r)}Q160 ${y(gap + 2 * r + outer)} ${left} ${y(gap + 2 * r)}Z`
  }
  return (
    <svg viewBox="0 -14 320 184" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-crown">
      {([-1, 1] as const).map((side) => (
        <g key={side}>
          <rect x={14} y={78 + side * (gap + r) - 8} width={292} height={16} {...ROLL} />
          <path d={roll(side)} {...ROLL} strokeLinejoin="round" />
        </g>
      ))}
      <path d={`M66 ${78 - gap - inner * 0.11}Q160 ${78 - gap - inner * 1.0} 254 ${78 - gap - inner * 0.11}V${78 + gap + inner * 0.11}Q160 ${78 + gap + inner * 1.0} 66 ${78 + gap + inner * 0.11}Z`} {...PART} />
      <path d={`M160 ${78 - 3}v-14m-5 6l5 -6l5 6M160 ${78 + 3}v14m-5 -6l5 6l5 -6`} {...MOVE} />
    </svg>
  )
}

// Gewinde im Schnitt: vier Zähne, darin die Fasern des Werkstoffs
const TEETH = { left: 24, right: 296, count: 4, tip: 24, root: 72 } as const
export function FibreView({ fibre, label }: { fibre: FibreId; label: string }) {
  const id = useId()
  const { left, right, count, tip, root } = TEETH
  const pitch = (right - left) / count
  const depth = root - tip
  // Umriss: Spitze und Grund leicht gerundet
  const wave = (y: number, share: number) => {
    const points: string[] = [`M0 ${round(y + depth * share)}H${left}`]
    for (let i = 0; i < count; i++) {
      const x = left + i * pitch
      points.push(`C${round(x + pitch * 0.2)} ${round(y + depth * share)} ${round(x + pitch * 0.32)} ${y} ${round(x + pitch / 2)} ${y}S${round(x + pitch * 0.8)} ${round(y + depth * share)} ${round(x + pitch)} ${round(y + depth * share)}`)
    }
    return `${points.join('')}H320`
  }
  const lines = Array.from({ length: 9 }, (_, i) => i + 1)
  return (
    <svg viewBox="0 0 320 156" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-fibre">
      <clipPath id={id}>
        <path d={`${wave(tip, 1)}V150H0Z`} />
      </clipPath>
      <path d={`${wave(tip, 1)}V150H0Z`} {...PART} />
      <g clipPath={`url(#${id})`} fill="none" stroke={K.graphite} strokeWidth={1.2} opacity={0.75}>
        {fibre === 'gewalzt'
          ? // unter dem Rand folgen die Linien dem Gewinde, im Grund dicht beieinander, nach innen werden sie flacher
            lines.map((i) => <path key={i} d={wave(tip + i * 12 + (i > 5 ? (i - 5) * 0.5 : 0), Math.max(0, 1 - i * 0.16))} />)
          : lines.concat([10, 11, 12]).map((i) => <path key={i} d={`M0 ${tip - 2 + i * 10}H320`} />)}
      </g>
      <path d={wave(tip, 1)} fill="none" stroke={K.line} strokeWidth={2} />
    </svg>
  )
}
