import { useState } from 'react'
import { GAP_PLAY, type Gap, type GapShape, fillOf, gapVerdict } from '../../engine/kon/soldering.ts'
import { EDGE, PART, SOLDER } from './bendStyle.ts'
import { K, round } from './shapes.tsx'

// Lötspalt (M15 Schritt 6), stark vergrößert: Bolzen in einer Bohrung (Lot von oben) oder zwei Bleche im Lot (es steigt von unten). Wie weit
// das Lot kommt, sagt engine/kon/soldering.ts (nur die Richtung stimmt, keine Maße).

// Weite des Spalts vorn (wo das Lot liegt) und hinten
const WIDTH: Readonly<Record<Gap, readonly [front: number, back: number]>> = { eng: [0, 0], passend: [5, 5], breit: [17, 17], schief: [4, 21] }
const FILLED: Readonly<Record<Gap, number>> = { eng: 0, passend: 1, breit: 0.14, schief: 0.38 }

function Bolt({ gap, filled }: { gap: Gap; filled: boolean }) {
  const [front, back] = WIDTH[gap]
  const [top, bottom] = [40, 112]
  const at = (part: number) => front + (back - front) * part
  const depth = FILLED[gap]
  const end = top + (bottom - top) * depth
  return (
    <>
      {[-1, 1].map((s) => {
        const x = (w: number) => round(70 + s * (22 + w))
        return (
          <g key={s}>
            <path d={`M${70 + s * 62} ${top}H${x(front)}L${x(back)} ${bottom}H${70 + s * 62}Z`} {...PART} />
            {filled && depth > 0 && <path d={`M${x(0)} ${top}H${x(front)}L${x(at(depth))} ${round(end)}H${x(0)}Z`} {...SOLDER} data-lot />}
            {/* Ring aus Lot vor dem Löten; ohne Spalt bleibt es außen liegen */}
            {!filled && <circle cx={round(70 + s * 27)} cy={top - 5} r={5} {...SOLDER} />}
            {filled && depth === 0 && <path d={`M${x(0)} ${top}v-11Q${x(3)} ${top - 3} ${x(15)} ${top}Z`} {...SOLDER} data-lot />}
          </g>
        )
      })}
      <rect x={48} y={6} width={44} height={106} fill={K.table} {...EDGE} />
    </>
  )
}

// zwei stehende Bleche; low und high: Weite unten und oben, fill: Anteil der Höhe voll Lot
function Plates({ low, high, fill, bath = true }: { low: number; high: number; fill: number; bath?: boolean }) {
  const [top, bottom, level] = [10, 108, 96]
  const [l, h] = [low / 2, high / 2]
  const at = (y: number) => l + ((h - l) * (bottom - y)) / (bottom - top)
  const reach = level - (level - top) * fill
  return (
    <>
      {bath && <path d={`M14 ${level}H126V122H14Z`} fill={K.solder} />}
      {fill > 0 && low > 0 && <path d={`M${round(70 - at(bottom))} ${bottom}L${round(70 - at(reach))} ${round(reach)}H${round(70 + at(reach))}L${round(70 + at(bottom))} ${bottom}Z`} fill={K.solder} data-lot />}
      <path d={`M${round(70 - l)} ${bottom}L${round(70 - h)} ${top}H${round(48 - h)}L${round(48 - l)} ${bottom}Z`} {...PART} />
      <path d={`M${round(70 + l)} ${bottom}L${round(70 + h)} ${top}H${round(92 + h)}L${round(92 + l)} ${bottom}Z`} {...PART} />
      {bath && <path d="M10 84V124H130V84" fill="none" stroke={K.line} strokeWidth={2.4} />}
    </>
  )
}

export function GapView({ shape, gap, filled, label }: { shape: GapShape; gap: Gap; filled: boolean; label: string }) {
  return (
    <svg viewBox="0 0 140 128" className="mx-auto block h-auto w-full max-w-44" role="img" aria-label={label} data-testid="kon-gap" data-gap={gap}>
      {shape === 'bolzen' ? <Bolt gap={gap} filled={filled} /> : <Plates low={WIDTH[gap][0]} high={WIDTH[gap][1]} fill={filled ? FILLED[gap] : 0} />}
    </svg>
  )
}

const VERDICTS: Readonly<Record<'eng' | 'voll' | 'breit', { readonly title: string; readonly why: string }>> = {
  eng: { title: 'Kein Platz für das Lot', why: 'Die Bleche liegen aufeinander. Nicht einmal das Flussmittel kommt dazwischen.' },
  voll: { title: 'Der Spalt ist ganz voll', why: 'Ein enger Spalt saugt das Lot von selbst bis oben, sogar gegen die Schwerkraft.' },
  breit: { title: 'Das Lot bleibt stecken', why: 'Je breiter der Spalt, desto schwächer saugt er. Oben bleibt er leer.' },
}

export function GapPlay({ label }: { label: string }) {
  const [step, setStep] = useState<number>(GAP_PLAY.start)
  const verdict = gapVerdict(step)
  const width = round(step * 1.7)
  return (
    <div className="space-y-3" data-testid="gap-play" data-width={step} data-verdict={verdict}>
      <p className="px-1 text-lg font-semibold">Wie breit darf ein Lötspalt sein?</p>
      <div className="gap-4 space-y-3 sm:grid sm:grid-cols-2 sm:items-center sm:space-y-0">
        <svg viewBox="0 0 140 128" className="mx-auto block h-auto w-full max-w-56" role="img" aria-label={label}>
          <Plates low={width} high={width} fill={verdict === 'eng' ? 0 : fillOf(step)} />
        </svg>
        <div className="space-y-3">
          <label className="relative z-10 block text-sm text-zinc-700">
            <span className="flex justify-between gap-2">
              <span>eng</span>
              <span>Breite des Spalts</span>
              <span>breit</span>
            </span>
            <input type="range" min={GAP_PLAY.min} max={GAP_PLAY.max} step={1} value={step} aria-label="Breite des Spalts" aria-valuetext={VERDICTS[verdict].title} data-testid="gap-width" onChange={(e) => setStep(Number(e.target.value))} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
          </label>
          <div className={`min-h-24 rounded-xl border-l-4 px-3 py-2 ${verdict === 'voll' ? 'border-green-700 bg-green-50' : 'border-red-700 bg-red-50'}`} aria-live="polite" data-testid="gap-verdict">
            <p className="font-semibold text-pretty">{VERDICTS[verdict].title}</p>
            <p className="text-sm text-pretty text-zinc-700">{VERDICTS[verdict].why}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
