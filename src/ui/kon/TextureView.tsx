import { useId, useState } from 'react'
import type { SampleSet, Struct } from '../../engine/kon/texture.ts'
import type { CupId, DensityId } from '../../engine/kon/umFigures.ts'
import { type Cell, LATTICE, SHEET, annealedCells, hatch, lattice, rolledCells, sheetSize, structCells } from '../../engine/kon/umShapes.ts'
import { EDGE, PART, TEXT } from './bendStyle.ts'
import { K, pathOf, round } from './shapes.tsx'

// Gefüge und Textur (M15 Schritt 8): Körner mit Strichmuster für die Lage des Kristallgitters, Blech walzen und glühen zum Anfassen, Zugproben in
// drei Richtungen, tiefgezogener Napf, Versetzungen. Formen aus engine/kon/umShapes.ts.

function Cells({ cells, gap }: { cells: readonly Cell[]; gap: number }) {
  return (
    <>
      <path d={cells.map((c) => pathOf(c.poly)).join('')} fill={K.ferrite} stroke={K.graphite} strokeWidth={1.7} strokeLinejoin="round" />
      <path d={cells.flatMap((c) => hatch(c, gap).map(([a, b]) => `M${round(a.x)} ${round(a.y)}L${round(b.x)} ${round(b.y)}`)).join('')} stroke={K.move} strokeWidth={1.1} fill="none" />
    </>
  )
}

export function StructView({ struct, variant, label }: { struct: Struct; variant: number; label: string }) {
  return (
    <svg viewBox="-2 -2 304 124" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-struct">
      <Cells cells={structCells(struct.id, variant, 300, 120)} gap={7} />
    </svg>
  )
}

const STEPS = 10
export function TexturePlay({ label }: { label: string }) {
  const [step, setStep] = useState(0)
  const [annealed, setAnnealed] = useState(false)
  const t = step / STEPS
  const { w, h } = sheetSize(t)
  const thick = Math.round((100 * h) / SHEET.h)
  const state = annealed ? 'geglueht' : step === 0 ? 'guss' : 'gewalzt'
  const words = {
    guss: ['Wie gegossen: Die Körner liegen regellos', 'Die Striche zeigen in alle Richtungen, die Unterschiede gleichen sich aus. Schieb den Regler, um zu walzen.'],
    gewalzt: step < 5 ? ['Die Körner strecken sich', 'Die Striche drehen sich nach und nach in Walzrichtung. Längs und quer beginnen sich zu unterscheiden.'] : ['Ausgerichtet: Das Blech hat eine Textur', 'Die Körner sind lang gestreckt, und die Striche zeigen fast alle in Walzrichtung. Jetzt zählt die Richtung.'],
    geglueht: ['Neue, rundliche Körner', 'Der Werkstoff ist wieder weich. Die Striche liegen aber noch ähnlich: Glühen schwächt die Textur, nimmt sie aber nicht immer ganz weg.'],
  }[state]
  return (
    <div className="space-y-3" data-testid="texture-play" data-state={state} data-step={step} data-thickness={thick}>
      <svg viewBox="0 0 320 136" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label}>
        <g transform={`translate(${round(160 - w / 2)} ${round(56 - h / 2)})`}>
          <Cells cells={annealed ? annealedCells(t) : rolledCells(t)} gap={5} />
        </g>
        <path d="M104 118h112m-7 -5l7 5l-7 5" fill="none" stroke={K.line} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        <text x={160} y={133} fontSize={12} textAnchor="middle" className={TEXT}>
          Walzrichtung
        </text>
      </svg>
      <label className="relative z-10 block text-sm text-zinc-700">
        <span className="flex justify-between gap-2">
          Walzen
          <span className="whitespace-nowrap tabular-nums">Dicke {thick} %</span>
        </span>
        <input
          type="range"
          min={0}
          max={STEPS}
          step={1}
          value={step}
          aria-valuetext={`Dicke ${thick} Prozent`}
          data-testid="texture-roll"
          onChange={(e) => {
            setStep(Number(e.target.value))
            setAnnealed(false)
          }}
          className="block min-h-11 w-full"
          style={{ accentColor: 'var(--accent-600)' }}
        />
      </label>
      <button type="button" className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60" disabled={step < 5 || annealed} onClick={() => setAnnealed(true)}>
        Rekristallisierend glühen
      </button>
      <div className="min-h-32 rounded-xl border-l-4 border-accent-600 bg-surface px-3 py-2 sm:min-h-24" aria-live="polite" data-testid="texture-text">
        <p className="font-semibold text-pretty">{words[0]}.</p>
        <p className="text-sm text-pretty text-zinc-700">{words[1]}</p>
      </div>
    </div>
  )
}

const WAYS = [
  { name: 'längs', angle: 0, x: 48, y: 98 },
  { name: 'schräg', angle: -45, x: 44, y: 48 },
  { name: 'quer', angle: -90, x: 104, y: 56 },
] as const
export function SamplesView({ values, label }: { values: SampleSet; label: string }) {
  const most = Math.max(...values)
  return (
    <svg viewBox="0 0 330 150" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-samples">
      <rect x={6} y={10} width={126} height={108} {...PART} />
      <path d={Array.from({ length: 12 }, (_, i) => `M8 ${17 + i * 8.6}h122`).join('')} stroke={K.line} strokeWidth={0.6} opacity={0.35} />
      {WAYS.map((s, i) => (
        <g key={s.name}>
          <path d="M-29 -7h13q3 3.5 6 3.5h20q3 0 6 -3.5h13v14h-13q-3 -3.5 -6 -3.5h-20q-3 0 -6 3.5h-13z" transform={`translate(${s.x} ${s.y}) rotate(${s.angle})`} fill={K.air} stroke={K.line} strokeWidth={1.3} strokeLinejoin="round" />
          <text x={184} y={37 + i * 40} fontSize={12.5} textAnchor="end" className={TEXT}>
            {s.name}
          </text>
          <rect x={190} y={22 + i * 40} width={round((92 * values[i]) / most)} height={22} rx={3} fill={K.a} />
          <text x={round(196 + (92 * values[i]) / most)} y={37 + i * 40} fontSize={13} fontWeight={600} className={TEXT}>
            {values[i]}
          </text>
        </g>
      ))}
      <path d="M30 130h74m-6 -4.5l6 4.5l-6 4.5" fill="none" stroke={K.line} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      <text x={68} y={146} fontSize={12} textAnchor="middle" className={TEXT}>
        Walzrichtung
      </text>
      <text x={258} y={146} fontSize={12} textAnchor="middle" className={TEXT}>
        Zugfestigkeit in N/mm²
      </text>
    </svg>
  )
}

export function CupView({ cup, label }: { cup: CupId; label: string }) {
  const [cx, top, base, rx, ry] = [160, 52, 142, 92, 26]
  const wave = cup === 'zipfel' ? 13 : 0
  // Rand ringsum, vier Zipfel, einer davon vorn
  const rim = (from: number, to: number) =>
    Array.from({ length: 61 }, (_, i) => from + ((to - from) * i) / 60).map((a) => `${round(cx + rx * Math.cos(a))} ${round(top + ry * Math.sin(a) - wave * Math.cos(4 * (a - Math.PI / 4)))}`)
  const [all, front] = [rim(0, 2 * Math.PI), rim(0, Math.PI)]
  return (
    <svg viewBox="0 0 320 178" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={label} data-testid="kon-cup">
      <path d={`M${all.join('L')}Z`} fill={K.box} {...EDGE} />
      <path d={`M${front.join('L')}V${base}A${rx} ${ry} 0 0 0 ${cx + rx} ${base}Z`} {...PART} />
    </svg>
  )
}

export function LatticeView({ density, label }: { density: DensityId; label: string }) {
  const id = useId()
  const { atoms, faults } = lattice(density)
  const U = 16
  const [w, h] = [LATTICE.cols * U, LATTICE.rows * U]
  const at = (v: number) => round((v + 0.5) * U)
  return (
    <svg viewBox={`-2 -2 ${w + 4} ${h + 4}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-lattice">
      <clipPath id={id}>
        <rect width={w} height={h} rx={8} />
      </clipPath>
      <rect width={w} height={h} rx={8} fill={K.air} stroke="var(--color-zinc-300)" strokeWidth={1.2} />
      <g clipPath={`url(#${id})`}>
        {atoms.map((a, i) => (
          <circle key={i} cx={at(a.x)} cy={at(a.y)} r={3.9} fill={K.metal} stroke={K.line} strokeWidth={0.8} />
        ))}
      </g>
      {faults.map((f, i) => (
        <path key={i} d={f.up ? `M${at(f.x)} ${at(f.y) + 5}v-13m-7 13h14` : `M${at(f.x)} ${at(f.y) - 5}v13m-7 -13h14`} stroke={K.b} strokeWidth={3} strokeLinecap="round" />
      ))}
    </svg>
  )
}
