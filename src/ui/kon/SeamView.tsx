import { useState } from 'react'
import { SEAM_PLAY } from '../../engine/kon/weldFigures.ts'
import type { Weld } from '../../engine/kon/welding.ts'
import { PART, TEXT, WELD } from './bendStyle.ts'
import { K, round } from './shapes.tsx'
import { Bead } from './weldParts.tsx'

// Kehlnaht mit Nahtdicke a und Länge L (M15 Schritt 6): im Schnitt und von vorn, mehrere Nähte im selben Maßstab, und zum Anfassen bei
// gleicher Tragfläche. Der Querschnitt ist ein rechtwinkliges Dreieck mit der Höhe a, seine Schenkel sind a · √2 lang.

const comma = (x: number, digits = 1) => String(Math.round(x * 10 ** digits) / 10 ** digits).replace('.', ',')
// Tausender mit schmalem Abstand wie in den Formeln
const grouped = (x: number) => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, x >= 10000 ? '\u202f' : '')

export function FilletView({ weld, label }: { weld: Weld | null; label: string }) {
  const [x, y, z] = [48, 104, 56]
  const mid = { x: x + z / 2, y: y - z / 2 }
  return (
    <svg viewBox="0 0 300 150" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-fillet">
      <rect x={26} y={12} width={22} height={92} {...PART} />
      <rect x={8} y={104} width={116} height={22} {...PART} />
      <path d={`M${x} ${y}h${z}L${x} ${y - z}Z`} {...WELD} />
      <path d={`M${x} ${y}L${mid.x} ${mid.y}`} stroke={K.a} strokeWidth={2.6} />
      <circle cx={x} cy={y} r={2.6} fill={K.a} />
      <circle cx={mid.x} cy={mid.y} r={2.6} fill={K.a} />
      <text x={mid.x + 7} y={mid.y - 6} fontSize={14} fontWeight={600} className={TEXT}>
        a{weld ? ` = ${comma(weld.a)} mm` : ''}
      </text>
      <text x={66} y={144} fontSize={12} textAnchor="middle" className={TEXT}>
        im Schnitt
      </text>
      <rect x={172} y={12} width={112} height={84} {...PART} />
      <rect x={164} y={104} width={128} height={22} {...PART} />
      <Bead x={172} y={99} length={112} w={15} />
      <path d="M172 78H284M178 74L172 78L178 82M278 74L284 78L278 82" stroke={K.a} strokeWidth={1.8} fill="none" />
      <text x={228} y={70} fontSize={14} fontWeight={600} textAnchor="middle" className={TEXT}>
        L{weld ? ` = ${comma(weld.l, 2)} mm` : ''}
      </text>
      <text x={228} y={144} fontSize={12} textAnchor="middle" className={TEXT}>
        von vorn
      </text>
    </svg>
  )
}

export function SeamsView({ welds, label }: { welds: readonly Weld[]; label: string }) {
  const thickest = Math.max(...welds.map((w) => w.a))
  const longest = Math.max(...welds.map((w) => w.l))
  const [perA, perL] = [32 / thickest, 196 / longest]
  const row = 58
  return (
    <svg viewBox={`0 0 320 ${row * welds.length + 4}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-seams">
      {welds.map((w, i) => {
        const base = row * i + 50
        const z = round(w.a * Math.SQRT2 * perA)
        const strip = round(w.a * perA * 0.62)
        return (
          <g key={i}>
            <circle cx={14} cy={base - 22} r={9.5} className="fill-surface stroke-zinc-700" strokeWidth={1.4} />
            <text x={14} y={base - 18} fontSize={12} fontWeight={700} textAnchor="middle" className="fill-zinc-900">
              {i + 1}
            </text>
            <path d={`M46 ${base}h${z}L46 ${base - z}Z`} {...WELD} data-area={round((w.a * perA) ** 2)} />
            <text x={112} y={base - strip - 7} fontSize={12.5} className={TEXT}>
              {comma(w.a)} mm dick, {comma(w.l, 2)} mm lang
            </text>
            <Bead x={112} y={base - strip / 2} length={round(w.l * perL)} w={strip} />
          </g>
        )
      })}
    </svg>
  )
}

const { area, min, max, start } = SEAM_PLAY

export function SeamPlay({ label }: { label: string }) {
  const [a, setA] = useState<number>(start)
  const l = area / a
  const volume = area * a
  const most = area * max
  const perA = 4.4
  const z = round(a * Math.SQRT2 * perA)
  const factor = a / start
  return (
    <div className="space-y-3" data-testid="seam-play" data-thickness={a} data-length={round(l)} data-volume={volume}>
      <p className="px-1 text-lg font-semibold">Gleiche Tragfläche, wie viel Schweißgut?</p>
      <svg viewBox="0 0 320 112" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label}>
        <rect x={8} y={8} width={14} height={76} {...PART} />
        <rect x={8} y={84} width={90} height={12} {...PART} />
        <path d={`M22 84h${z}L22 ${84 - z}Z`} {...WELD} data-testid="seam-section" />
        <rect x={116} y={8} width={196} height={76} {...PART} />
        <rect x={110} y={84} width={206} height={12} {...PART} />
        <Bead x={116} y={84 - (a * 3) / 2} length={round((l / (area / min)) * 194)} w={a * 3} />
        <text x={116} y={109} fontSize={12} className={TEXT}>
          {comma(l, 0)} mm lang
        </text>
        <text x={8} y={109} fontSize={12} className={TEXT}>
          {comma(a)} mm dick
        </text>
      </svg>
      <div className="grid grid-cols-[auto_1fr_5.5rem] items-center gap-x-3 gap-y-1.5 px-1 text-sm text-zinc-700">
        <span>Tragfläche</span>
        <span className="h-3 w-3/5 rounded-full" style={{ backgroundColor: K.a }} />
        <span className="text-right whitespace-nowrap tabular-nums">{grouped(area)} mm²</span>
        <span>Schweißgut</span>
        <span className="h-3 rounded-full" style={{ width: `${round((100 * volume) / most)}%`, backgroundColor: K.weld }} data-testid="seam-volume" />
        <span className="text-right whitespace-nowrap tabular-nums">{grouped(volume)} mm³</span>
      </div>
      <label className="relative z-10 block text-sm text-zinc-700">
        <span className="flex justify-between gap-2">
          Nahtdicke
          <span className="whitespace-nowrap tabular-nums">{comma(a)} mm</span>
        </span>
        <input type="range" min={min} max={max} step={0.5} value={a} aria-valuetext={`${comma(a)} Millimeter`} data-testid="seam-thickness" onChange={(e) => setA(Number(e.target.value))} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
      </label>
      <div className="min-h-24 rounded-xl border-l-4 border-accent-600 bg-surface px-3 py-2" aria-live="polite" data-testid="seam-verdict">
        <p className="font-semibold tabular-nums">
          {comma(a)} mm dick und {comma(l, 0)} mm lang
        </p>
        <p className="text-sm text-pretty text-zinc-700">
          {factor === 1 ? 'Schieb den Regler: Die Länge ändert sich mit, damit die Naht gleich viel trägt.' : factor < 1 ? `Dünner und länger: Das spart ${comma(100 * (1 - factor), 0)} % Schweißgut gegenüber ${start} mm Dicke.` : `Dicker und kürzer: Das braucht ${comma(100 * (factor - 1), 0)} % mehr Schweißgut als ${start} mm Dicke.`}
        </p>
      </div>
    </div>
  )
}
