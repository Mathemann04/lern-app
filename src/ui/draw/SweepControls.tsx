import { useRef } from 'react'
import type { TouchSweep } from '../../engine/analysis/graph.ts'
import { type SweepState, decimalLatex } from '../../engine/analysis/touchSweep.ts'
import { RichText } from '../RichText.tsx'

// Regler und Sätze zu „Berührstelle ziehen“ (M13 Schritt 7d) unter dem Graphen (FunctionGraph.tsx, dort auch der Zustand).
// state null: Es wurde noch nicht gezogen, dann der Einstieg; found: gefundene Lösungen (null vor dem ersten Ziehen).

type Props = {
  readonly sweep: TouchSweep
  readonly index: number
  readonly state: SweepState | null
  readonly found: readonly boolean[] | null
  // drag: mit dem Finger oder der Maus gezogen (beim Einrasten anders als die Pfeiltasten, analysis/touchSweep.ts)
  readonly onMove: (index: number, drag: boolean) => void
}

export function SweepControls({ sweep, index, state, found, onMove }: Props) {
  const dragging = useRef(false)
  const release = () => {
    dragging.current = false
  }
  const [x] = sweep.frames[index]
  const spoken = decimalLatex(x).replace('{,}', ',').replace('-', 'minus ')
  const onHit = state !== null && state.hit >= 0
  const allFound = found !== null && found.length > 0 && found.every(Boolean)
  return (
    <div className="space-y-1" data-testid="sweep-controls">
      {/* über dem Satz darunter: KaTeX ragt mit unsichtbaren Teilen (Hoch- und Tiefstellungen) nach oben und fing sonst die Finger ab */}
      <label className="relative z-10 flex min-h-11 items-center gap-3">
        <span className="shrink-0 text-sm text-zinc-600">Berührstelle</span>
        <input
          type="range"
          min={0}
          max={sweep.frames.length - 1}
          step={1}
          value={index}
          onChange={(e) => onMove(Number(e.target.value), dragging.current)}
          onPointerDown={() => {
            dragging.current = true
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onBlur={release}
          className="h-11 w-full accent-[var(--vec-c)]"
          aria-label="Berührstelle x0"
          aria-valuetext={`x null gleich ${spoken}${onHit ? `, die Tangente geht durch ${sweep.pointName}` : ''}`}
          data-testid="sweep-slider"
        />
      </label>
      <div className="min-h-10 space-y-1 text-sm text-zinc-700" data-testid="sweep-readout" data-hit={onHit ? sweep.hits[state.hit].name : 'none'}>
        <RichText text={state ? state.text : sweep.intro} />
        {allFound && <RichText text={sweep.done} className="font-medium" />}
      </div>
    </div>
  )
}
