import { type DefectId, type PhaseId, SHRINK_PHASES } from '../../engine/kon/castDefects.ts'
import type { GraphiteId } from '../../engine/kon/castMetals.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { Arrow } from './parts.tsx'
import { K, round } from './shapes.tsx'

// Bilder zu „Gusswerkstoffe und Gießbarkeit“ (M15 Schritt 1b): Gefüge, Gießspirale, Gussfehler, Schwindung. Alles selbst entworfen und
// ohne Zufall gezeichnet (gleiche Id, gleiches Bild).

// Zahlenfolge zwischen 0 und 1, fest je Startwert
function numbers(seed: number) {
  let s = (seed * 7919 + 104729) % 2147483647
  return () => {
    s = (s * 48271) % 2147483647
    return s / 2147483647
  }
}
type Dot = { x: number; y: number; r: number }
// Punkte im Kreis (Radius 74) ohne Überdeckung, mit Abstand gap
function scatter(next: () => number, count: number, size: () => number, gap: number): Dot[] {
  const out: Dot[] = []
  for (let k = 0; k < 900 && out.length < count; k++) {
    const [a, q] = [2 * Math.PI * next(), Math.sqrt(next()) * 72]
    const p = { x: 80 + q * Math.cos(a), y: 80 + q * Math.sin(a), r: size() }
    if (out.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > o.r + p.r + gap)) out.push(p)
  }
  return out
}

// ---------------------------------------------------------------- Gefüge unter dem Mikroskop

export function GraphiteView({ id, turn, label }: { id: GraphiteId; turn: number; label: string }) {
  const clip = `lupe-${id}-${turn}`
  const next = numbers(turn + 1 + 10 * ['lamellen', 'kugeln', 'knoten', 'ohne'].indexOf(id))
  return (
    <svg viewBox="0 0 160 160" className="mx-auto block h-auto w-full max-w-44" role="img" aria-label={label} data-testid="graphite">
      <clipPath id={clip}>
        <circle cx={80} cy={80} r={74} />
      </clipPath>
      <circle cx={80} cy={80} r={74} fill={K.ferrite} />
      <g clipPath={`url(#${clip})`}>{DRAW_GRAPHITE[id](next)}</g>
      <circle cx={80} cy={80} r={74} fill="none" stroke="var(--color-zinc-500)" strokeWidth={3} />
    </svg>
  )
}

const DRAW_GRAPHITE: Readonly<Record<GraphiteId, (next: () => number) => React.ReactNode>> = {
  // gebogene Blättchen mit spitzen Enden
  lamellen: (next) =>
    scatter(next, 34, () => 6, 4).map((p, i) => {
      const [a, len, bend] = [2 * Math.PI * next(), 14 + 10 * next(), (next() - 0.5) * 16]
      const [dx, dy] = [Math.cos(a), Math.sin(a)]
      const at = (along: number, side: number) => `${round(p.x + along * dx - side * dy)} ${round(p.y + along * dy + side * dx)}`
      return <path key={i} d={`M${at(-len, 0)}Q${at(0, bend + 2.6)} ${at(len, 0)}Q${at(0, bend - 2.6)} ${at(-len, 0)}Z`} fill={K.graphite} />
    }),
  kugeln: (next) => scatter(next, 19, () => 5.5 + 5 * next(), 9).map((p, i) => <circle key={i} cx={round(p.x)} cy={round(p.y)} r={round(p.r)} fill={K.graphite} />),
  // zerklüftete Knoten: Sterne mit unregelmäßigen Zacken
  knoten: (next) =>
    scatter(next, 12, () => 11 + 4 * next(), 6).map((p, i) => {
      const n = 18
      const points = Array.from({ length: n }, (_, k) => {
        const [a, q] = [(2 * Math.PI * k) / n, p.r * (k % 2 === 0 ? 0.85 + 0.35 * next() : 0.4 + 0.25 * next())]
        return `${round(p.x + q * Math.cos(a))} ${round(p.y + q * Math.sin(a))}`
      })
      return <path key={i} d={`M${points.join('L')}Z`} fill={K.graphite} strokeLinejoin="round" stroke={K.graphite} strokeWidth={1.2} />
    }),
  // Körner: verzerrtes Wabennetz
  ohne: (next) => {
    const [w, h] = [30, 26]
    const node = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => ({ x: (next() - 0.5) * 11, y: (next() - 0.5) * 9 })))
    const at = (c: number, r: number) => ({ x: (c - 0.5) * w * 0.9 + node[r][c].x, y: (r - 0.4) * h + (c % 2 === r % 2 ? -5 : 5) + node[r][c].y })
    const line = (a: { x: number; y: number }, b: { x: number; y: number }) => `M${round(a.x)} ${round(a.y)}L${round(b.x)} ${round(b.y)}`
    let d = ''
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      if (c < 7) d += line(at(c, r), at(c + 1, r))
      if (r < 7 && c % 2 !== r % 2) d += line(at(c, r), at(c, r + 1))
    }
    return <path d={d} stroke={K.graphite} strokeWidth={1.3} strokeOpacity={0.75} fill="none" strokeLinecap="round" />
  },
}

// ---------------------------------------------------------------- Gießspirale

// Rinne von innen nach außen, drei Umdrehungen; Punkte in gleichen Abständen
const SPIRAL = (() => {
  const raw = Array.from({ length: 1201 }, (_, i) => {
    const a = (i / 1200) * 6.6 * Math.PI
    const r = 11 + (50 * a) / (6.6 * Math.PI)
    return { x: 75 + r * Math.cos(a - Math.PI / 2), y: 72 + r * Math.sin(a - Math.PI / 2) }
  })
  const along = [0]
  for (let i = 1; i < raw.length; i++) along.push(along[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y))
  const total = along.at(-1)!
  let k = 0
  return Array.from({ length: 201 }, (_, i) => {
    while (k < raw.length - 1 && along[k] < (i / 200) * total) k++
    return raw[k]
  })
})()
const spiralTo = (percent: number) => `M${SPIRAL.slice(0, Math.round(2 * percent) + 1).map((p) => `${round(p.x)} ${round(p.y)}`).join('L')}`

export function SpiralView({ lengths, label }: { lengths: readonly number[]; label: string }) {
  const two = lengths.length > 1
  return (
    <svg viewBox={`0 0 ${two ? 316 : 150} 146`} className={`mx-auto block h-auto w-full ${two ? 'max-w-96' : 'max-w-48'}`} role="img" aria-label={label} data-testid="spiral" data-lengths={lengths.join(',')}>
      {lengths.map((percent, i) => (
        <g key={i} transform={`translate(${i * 166} 0)`}>
          {/* ohne Sandmuster: Die Form kann laut Aufgabe auch aus Metall sein */}
          <rect x={3} y={3} width={144} height={138} rx={8} className="fill-zinc-300" />
          <path d={spiralTo(100)} fill="none" stroke={K.box} strokeWidth={8.4} strokeLinecap="round" />
          <path d={spiralTo(100)} fill="none" stroke={K.air} strokeWidth={6} strokeLinecap="round" />
          <path d={spiralTo(percent)} fill="none" stroke={K.melt} strokeWidth={6} strokeLinecap="round" data-filled={percent} />
          <circle cx={SPIRAL[0].x} cy={SPIRAL[0].y} r={6.5} fill={K.melt} stroke={K.line} strokeWidth={1.2} />
        </g>
      ))}
    </svg>
  )
}

// ---------------------------------------------------------------- Gussfehler

const JAG = 'M52 50L62 44L66 50L76 42L82 49L93 46L96 55L106 58L99 64L102 72L90 70L84 78L76 71L66 76L64 67L53 66L58 58Z'
const metal = { fill: K.metal, stroke: K.line, strokeWidth: 1.2, strokeLinejoin: 'round' } as const

export function DefectView({ id, label }: { id: DefectId; label: string }) {
  return (
    <svg viewBox="0 0 160 110" className="mx-auto block h-auto w-full max-w-56" role="img" aria-label={label} data-testid="defect">
      {DRAW_DEFECT[id]}
    </svg>
  )
}

const DRAW_DEFECT: Readonly<Record<DefectId, React.ReactNode>> = {
  lunker: (
    <>
      <path d="M6 74V50H36Q42 50 42 42V20H118V42Q118 50 124 50H154V74H118V94H42V74Z" {...metal} />
      <path d={JAG} fill={K.air} stroke={K.line} strokeWidth={1.4} strokeLinejoin="round" />
    </>
  ),
  gas: (
    <>
      <rect x={14} y={18} width={132} height={76} rx={3} {...metal} />
      <g fill={K.air} stroke={K.line} strokeWidth={1.1}>
        {[[28, 30, 4.5], [44, 27, 3], [58, 33, 5], [75, 27, 4], [90, 32, 5.5], [106, 28, 3.4], [120, 33, 4.6], [135, 28, 3.2], [36, 44, 3.4], [68, 47, 3.8], [101, 46, 3.2], [128, 49, 3.8], [50, 60, 2.6], [84, 62, 3], [115, 66, 2.4], [31, 70, 2.2]].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
    </>
  ),
  kaltlauf: (
    <>
      <path d="M8 22H36V46H66Q74 47 75 55Q74 63 66 64H36V88H8Z" {...metal} />
      <path d="M152 22H124V46H97Q88 48 88 55Q88 62 97 64H124V88H152Z" {...metal} />
      <path d="M36 46H124M36 64H124" stroke="var(--color-zinc-500)" strokeWidth={1.2} strokeDasharray="3 3" />
    </>
  ),
  warmriss: (
    <>
      <path d="M6 44H86V14H150V96H86V66H6Z" {...metal} />
      <path d="M86 43L81 47L88 51L80 55L87 59L80 62L85 67L83 67L76 62L83 59L76 55L84 51L77 47L83 43Z" fill={K.line} stroke={K.line} strokeWidth={1.6} strokeLinejoin="round" />
    </>
  ),
  einschluss: (
    <>
      <rect x={14} y={18} width={132} height={76} rx={3} {...metal} />
      <g strokeLinejoin="round" strokeWidth={1.2} stroke={K.line}>
        <path d="M34 30L46 27L50 36L40 42L32 38Z" fill={K.core} />
        <path d="M66 26L78 30L74 39L63 36Z" fill={K.grain} />
        <path d="M96 30L112 26L118 35L107 43L98 39Z" fill={K.core} />
        <path d="M128 40L137 37L138 47L130 48Z" fill={K.grain} />
        <path d="M52 52L60 49L62 57L54 59Z" fill={K.grain} />
        <path d="M84 50L91 48L93 55L86 57Z" fill={K.core} />
      </g>
    </>
  ),
}

// ---------------------------------------------------------------- Schwindung in drei Phasen

// Platzbedarf von heiß (links) nach kalt (rechts); Höhen übertrieben, damit man die drei Stücke sieht
const SHRINK = [{ x: 44, y: 34 }, { x: 128, y: 56 }, { x: 152, y: 100 }, { x: 306, y: 132 }] as const
const PHASE_WORD: Readonly<Record<PhaseId, string>> = { fluessig: 'flüssig', erstarren: 'erstarrt', fest: 'fest' }
const PHASE_COLOR: Readonly<Record<PhaseId, string>> = { fluessig: K.melt, erstarren: K.wait, fest: K.box }

export function ShrinkView({ order, label, tap }: { order: readonly PhaseId[] | null; label: string; tap?: SpotTap }) {
  const phases = SHRINK_PHASES.map((p, i) => {
    const [a, b] = [SHRINK[i], SHRINK[i + 1]]
    return { id: p.id, a, b, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, spot: order ? String(order.indexOf(p.id) + 1) : '' }
  })
  const shapes: TapShape[] = phases.map((p) => ({ spot: p.spot, d: `M${p.a.x} ${p.a.y}L${p.b.x} ${p.b.y}`, strip: 18 }))
  return (
    <svg viewBox="0 0 330 184" className="mx-auto block h-auto w-full max-w-[26rem]" role="img" aria-label={label} data-testid="shrink">
      {tap && order && <TapLayer shapes={shapes} tap={tap} part="under" />}
      <Arrow from={{ x: 34, y: 152 }} to={{ x: 34, y: 10 }} color="var(--color-zinc-500)" width={1.6} />
      <Arrow from={{ x: 34, y: 152 }} to={{ x: 322, y: 152 }} color="var(--color-zinc-500)" width={1.6} />
      <g className="fill-zinc-700" fontSize={12.5} fontWeight={600}>
        <text x={42} y={17}>
          Platzbedarf
        </text>
        <text x={36} y={169}>
          heiß
        </text>
        <text x={320} y={169} textAnchor="end">
          kalt
        </text>
      </g>
      {[SHRINK[1].x, SHRINK[2].x].map((x) => (
        <path key={x} d={`M${x} 30V152`} stroke="var(--color-zinc-300)" strokeWidth={1.2} strokeDasharray="3 3" />
      ))}
      {phases.map((p) => (
        <path key={p.id} d={`M${p.a.x} ${p.a.y}L${p.b.x} ${p.b.y}`} stroke={order ? 'var(--color-zinc-800)' : PHASE_COLOR[p.id]} strokeWidth={4.5} strokeLinecap="round" data-phase={p.id} />
      ))}
      {!order && phases.map((p) => (
        <text key={p.id} x={p.id === 'erstarren' ? p.mid.x + 12 : p.mid.x} y={p.id === 'erstarren' ? p.mid.y - 6 : p.id === 'fluessig' ? p.mid.y + 24 : p.mid.y - 13} fontSize={12.5} fontWeight={600} textAnchor={p.id === 'erstarren' ? 'start' : 'middle'} className="fill-zinc-800">
          {PHASE_WORD[p.id]}
        </text>
      ))}
      {tap && order && <TapLayer shapes={shapes} tap={tap} part="over" />}
      {order && phases.map((p) => <SpotMark key={p.id} x={p.id === 'erstarren' ? p.mid.x + 20 : p.mid.x} y={p.mid.y + (p.id === 'erstarren' ? -8 : p.id === 'fluessig' ? 26 : -20)} spot={p.spot} tap={tap} hit={13} />)}
    </svg>
  )
}
