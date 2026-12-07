import { useEffect, useRef, useState } from 'react'
import { type SecantFigure as SecantFigureData, secantAt, snapSecant } from '../../engine/phys/secant.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { FunctionGraph } from '../draw/FunctionGraph.tsx'
import { reducedMotion } from '../draw/graphAxes.ts'

// Bild „Sekante wird zur Tangente“ (Physik, M10 Schritt 4a-2): die gekrümmte Kurve der Aufgabe mit einem Regler. Sekante (mode
// 'secant'): P steht fest, Q folgt dem Regler; die Sekante PQ trägt ihr Steigungsdreieck, gestrichelt daneben die Tangente in P.
// „Q an P heranführen“ lässt Q langsamer werdend bis auf P laufen: Dann ist aus der Sekante die Tangente geworden. Tangente (mode
// 'tangent'): Der Berührpunkt B folgt dem Regler, wahlweise mit einer festen Sekante P₁P₂ zum Vergleich; „Tangente wandern lassen“
// zeigt, wie sich die Steigung ändert. Nur auf Knopfdruck; mit „Bewegung reduzieren“ springt der Regler sofort ans Ziel. Alle Werte
// rechnet die Engine (secantAt).

const RUN_MS = 2500
const STEPS = 1000

const plain = (x: number) => (Math.round(x * 100) / 100).toString().replace('.', ',')
// langsamer werdend: Q kriecht zum Schluss an P heran
const easeOut = (p: number) => 1 - (1 - p) ** 3

export function SecantFigure({ figure }: { figure: SecantFigureData }) {
  const [t, setT] = useState(figure.at)
  const [running, setRunning] = useState(false)
  // Ein neues Bild (andere Aufgabe) beginnt wieder beim Ergebnis der Aufgabe
  const [shownFor, setShownFor] = useState(figure)
  if (shownFor !== figure) {
    setShownFor(figure)
    setT(figure.at)
    setRunning(false)
  }
  const frame = useRef<number | null>(null)
  const span = figure.to - figure.from

  useEffect(() => {
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
    }
  }, [figure])

  function stop() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    setRunning(false)
  }
  function run() {
    stop()
    const [a, b] = figure.run
    if (reducedMotion()) {
      setT(b)
      return
    }
    const start = performance.now()
    setT(a)
    setRunning(true)
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / RUN_MS)
      setT(p < 1 ? a + easeOut(p) * (b - a) : b)
      if (p < 1) frame.current = requestAnimationFrame(tick)
      else {
        frame.current = null
        setRunning(false)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }

  const state = secantAt(figure, t)
  const unit = figure.curve.tUnit
  const sliderValue = span > 0 ? Math.round(((t - figure.from) / span) * STEPS) : 0
  const secant = figure.mode === 'secant'

  return (
    <figure
      className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3"
      data-testid="secant-figure"
      data-mode={figure.mode}
      data-kind={figure.curve.kind}
      data-t={t}
      data-touching={state.touching ? 'true' : 'false'}
      data-parallel={state.parallel ? 'true' : 'false'}
      data-running={running ? 'true' : 'false'}
    >
      <div className="mx-auto w-full max-w-sm">
        <FunctionGraph graph={state.graph} />
      </div>
      <div className="mx-auto w-full max-w-sm space-y-1 overflow-x-auto pb-1" data-testid="secant-readout" data-slope={state.slope} data-tangent={state.tangent}>
        {state.lines.map((line) => (
          <Formula key={line} tex={line} className="block" />
        ))}
      </div>
      <RichText text={state.words} className="text-sm text-zinc-700" />
      <button
        type="button"
        onClick={() => (running ? stop() : run())}
        className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700"
      >
        {running ? 'Anhalten' : secant ? 'Q an P heranführen' : 'Tangente wandern lassen'}
      </button>
      <label className="relative z-10 block text-sm text-zinc-600">
        {secant ? 'Punkt Q verschieben' : 'Berührpunkt verschieben'}
        <input
          type="range"
          min={0}
          max={STEPS}
          value={sliderValue}
          aria-valuetext={`${plain(t)} ${unit}`}
          data-testid="secant-slider"
          onChange={(e) => {
            stop()
            setT(snapSecant(figure, figure.from + (Number(e.target.value) / STEPS) * span))
          }}
          className="mt-1 block min-h-11 w-full accent-[var(--vec-a)]"
        />
      </label>
      <RichText text={figure.caption} className="text-sm text-zinc-700" />
    </figure>
  )
}
