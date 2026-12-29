import { type Seat, type Shaft, type Corner, type Side, cornersOf, lengthOf, thickest, thinnerSide } from '../../engine/kon/shaft.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { Arrow } from './parts.tsx'
import { K, round, useChips } from './shapes.tsx'

// Wellen (M15 Schritt 3b): Abschnitte mit Drehfutter und Meißel, Rundstahl mit Spänen, Welle mit Bund in drei Ausführungen, Welle mit
// geschliffenen Sitzen. Gerechnet in engine/kon/shaft.ts; die Mittellinie liegt auf y = 0.

const EDGE = { stroke: K.line, strokeWidth: 1.4, strokeLinejoin: 'round' as const }

type Placed = { readonly x: number; readonly w: number; readonly r: number }
function place(s: Shaft, width: number, height: number): { readonly parts: readonly Placed[]; readonly scale: number } {
  const scale = Math.min(width / lengthOf(s), height / thickest(s))
  let x = 0
  const parts = s.map((p) => {
    const at = { x, w: p.l * scale, r: (p.d / 2) * scale }
    x += at.w
    return at
  })
  return { parts, scale }
}
const Axis = ({ from, to }: { from: number; to: number }) => <path d={`M${round(from)} 0H${round(to)}`} stroke={K.line} strokeWidth={0.9} strokeDasharray="9 3 2 3" />

export function ShaftView({ shaft, clamp, numbers, stock, label, tap }: { shaft: Shaft; clamp: Side | null; numbers: boolean; stock: boolean; label: string; tap?: SpotTap }) {
  const chips = useChips()
  const { parts } = place(shaft, 230, 96)
  const last = parts.at(-1)!
  const end = last.x + last.w
  const r = Math.max(...parts.map((p) => p.r))
  // Drehfutter an einer Seite, Meißel an der anderen
  const room = clamp ? 34 : 8
  const top = r + (clamp ? 24 : 16)
  const shapes = parts.map((p, i): TapShape => ({ spot: String(i + 1), d: `M${round(p.x)} ${-round(r + 8)}h${round(p.w)}V${round(r + 8)}h${-round(p.w)}Z` }))
  const held = clamp === 'rechts' ? last : parts[0]
  const jaw = (up: 1 | -1) => <rect key={up} x={clamp === 'rechts' ? held.x + held.w - 12 : -4} y={up > 0 ? held.r : -held.r - 13} width={16} height={13} rx={1.5} fill={K.box} stroke={K.line} strokeWidth={1} />
  return (
    <svg viewBox={`${-room} ${round(-top)} ${round(end + 2 * room)} ${round(2 * top)}`} className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={label} data-testid="kon-shaft">
      {chips.defs}
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      {stock && <rect x={0} y={round(-r)} width={round(end)} height={round(2 * r)} fill={chips.fill} stroke={K.line} strokeWidth={1.2} strokeDasharray="5 3" />}
      {parts.map((p, i) => (
        <rect key={i} x={round(p.x)} y={round(-p.r)} width={round(p.w)} height={round(2 * p.r)} fill={K.metal} {...EDGE} />
      ))}
      <Axis from={-6} to={end + 6} />
      {clamp && (
        <g>
          <rect x={clamp === 'links' ? -26 : round(end + 4)} y={round(-r - 14)} width={22} height={round(2 * r + 28)} rx={2} fill={K.box} stroke={K.line} strokeWidth={1.2} />
          {jaw(1)}
          {jaw(-1)}
          <Tool x={clamp === 'links' ? end : 0} y={(clamp === 'links' ? last : parts[0]).r} side={clamp === 'links' ? 1 : -1} />
        </g>
      )}
      {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
      {numbers && parts.map((p, i) => <SpotMark key={i} x={round(p.x + p.w / 2)} y={0} spot={String(i + 1)} tap={tap} />)}
    </svg>
  )
}

// Drehmeißel vor der Ecke, Pfeil in Richtung seines Wegs; side 1: er kommt von rechts
function Tool({ x, y, side }: { x: number; y: number; side: 1 | -1 }) {
  const p = (dx: number, dy: number) => `${round(x + side * dx)} ${round(y + dy)}`
  return (
    <g>
      <path d={`M${p(3, 0)}L${p(15, 2)}L${p(15, 12)}L${p(6, 12)}Z`} fill={K.wait} stroke={K.line} strokeWidth={1.1} strokeLinejoin="round" />
      <Arrow from={{ x: x + side * 28, y: y + 19 }} to={{ x: x + side * 4, y: y + 19 }} width={1.8} head={6} color={K.wait} />
    </g>
  )
}

// Welle mit Bund dreimal: aus dem Vollen, dünne Welle mit eingesetztem Ring, dünne Welle mit einem Stück Rohr
type Cylinder = { readonly d: number; readonly l: number }
export function CollarView({ collar, rod, label }: { collar: Cylinder; rod: Cylinder; label: string }) {
  const chips = useChips()
  const scale = Math.min(150 / (collar.l + rod.l), 78 / collar.d)
  const [L, l, R, r] = [(collar.l + rod.l) * scale, collar.l * scale, (collar.d / 2) * scale, (rod.d / 2) * scale]
  const at = L * 0.3
  const names = ['Aus dem Vollen', 'Eingesetzter Ring', 'Ring aus Rohr']
  return (
    <div role="img" aria-label={label} className="mx-auto grid max-w-lg gap-3 sm:grid-cols-3" data-testid="kon-collar">
      {names.map((name, i) => (
        <div key={name} aria-hidden className="flex items-center gap-3 sm:flex-col">
          <svg viewBox={`-6 ${round(-R - 4)} ${round(L + 12)} ${round(2 * R + 8)}`} className="block h-auto w-1/2 sm:w-full">
            {i === 0 && chips.defs}
            <rect x={0} y={round(i === 0 ? -R : -r - 1.5)} width={round(L)} height={round(2 * (i === 0 ? R : r + 1.5))} fill={i === 0 ? chips.fill : 'none'} stroke={K.line} strokeWidth={1.1} strokeDasharray="5 3" />
            <rect x={0} y={round(-r)} width={round(L)} height={round(2 * r)} fill={K.metal} {...EDGE} />
            {i === 0 ? (
              <rect x={round(at)} y={round(-R)} width={round(l)} height={round(2 * R)} fill={K.metal} {...EDGE} />
            ) : (
              [1, -1].map((up) => {
                // eingesetzter Ring: sitzt etwas in der Welle; Rohr: liegt außen auf
                const inner = i === 1 ? r - 3 : r
                return <rect key={up} x={round(at)} y={round(up > 0 ? inner : -R)} width={round(l)} height={round(R - inner)} fill={i === 1 ? K.model : K.wax} {...EDGE} />
              })
            )}
            <Axis from={-5} to={L + 5} />
          </svg>
          <p className="text-sm leading-tight font-medium text-pretty sm:text-center">{name}</p>
        </div>
      ))}
    </div>
  )
}

// Welle mit geschliffenen Flächen (kräftige farbige Linie) und Gewinden; Nummern an Innenecken und Außenkanten der oberen Hälfte
export function SeatsView({ seats, corners, label, tap }: { seats: readonly Seat[]; corners: readonly Corner[]; label: string; tap?: SpotTap }) {
  const { parts } = place(seats, 280, 104)
  const last = parts.at(-1)!
  const end = last.x + last.w
  const r = Math.max(...parts.map((p) => p.r))
  const spots = corners.map((c, i) => {
    const thin = thinnerSide(seats, c.at)
    const x = parts[c.at + 1].x
    // Richtung zum dünneren Abschnitt
    const toThin = thin === c.at ? -1 : 1
    const y = c.kind === 'innen' ? -parts[thin].r : -Math.max(parts[c.at].r, parts[c.at + 1].r)
    const at = c.kind === 'innen' ? { x: x + toThin * 17, y: y - 17 } : { x: x - toThin * 10, y: y - 16 }
    return { spot: String(i + 1), corner: { x, y }, at }
  })
  const top = Math.max(r + 8, ...spots.map((s) => -s.at.y + 13))
  return (
    <svg viewBox={`-10 ${round(-top)} ${round(end + 20)} ${round(top + r + 8)}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-seats">
      {parts.map((p, i) => (
        <g key={i}>
          <rect x={round(p.x)} y={round(-p.r)} width={round(p.w)} height={round(2 * p.r)} fill={K.metal} {...EDGE} />
          {seats[i].thread && <ThreadLines x={p.x} w={p.w} r={p.r} />}
        </g>
      ))}
      <Axis from={-6} to={end + 6} />
      <g stroke={K.b} strokeWidth={3.6} strokeLinecap="round">
        {parts.flatMap((p, i) => (seats[i].ground ? [1, -1].map((up) => <path key={`${i}${up}`} d={`M${round(p.x + 2)} ${round(up * p.r)}H${round(p.x + p.w - 2)}`} data-ground={i} />) : []))}
        {cornersOf(seats)
          .filter((c) => c.kind === 'innen' && seats[c.at].face)
          .flatMap((c) => {
            const [low, high] = [parts[c.at].r, parts[c.at + 1].r].sort((a, b) => a - b)
            return [1, -1].map((up) => <path key={`f${c.at}${up}`} d={`M${round(parts[c.at + 1].x)} ${round(up * (low + 2))}V${round(up * (high - 2))}`} data-face={c.at} />)
          })}
      </g>
      {spots.map((s) => (
        <g key={s.spot}>
          <path d={`M${round(s.at.x)} ${round(s.at.y)}L${round(s.corner.x)} ${round(s.corner.y)}`} stroke={K.line} strokeWidth={1} />
          <circle cx={round(s.corner.x)} cy={round(s.corner.y)} r={2.4} fill={K.line} />
        </g>
      ))}
      {spots.map((s) => (
        <SpotMark key={s.spot} x={round(s.at.x)} y={round(s.at.y)} spot={s.spot} tap={tap} hit={14} />
      ))}
    </svg>
  )
}

// Außengewinde von der Seite: dünne Linien am Kerndurchmesser und schräge Gänge
export function ThreadLines({ x, w, r }: { x: number; w: number; r: number }) {
  const inner = r * 0.82
  const count = Math.max(3, Math.round(w / 6))
  const turns = Array.from({ length: count }, (_, i) => x + ((i + 0.5) * w) / count)
  return (
    <g stroke={K.line} strokeWidth={0.9}>
      <path d={`M${round(x)} ${round(-inner)}H${round(x + w)}M${round(x)} ${round(inner)}H${round(x + w)}`} />
      {turns.map((t) => (
        <path key={t} d={`M${round(t - 1.6)} ${round(-r)}L${round(t + 1.6)} ${round(r)}`} strokeWidth={0.7} opacity={0.7} />
      ))}
    </g>
  )
}
