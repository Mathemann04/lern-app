import { useEffect, useRef, useState } from 'react'
import { type DiagramFigure as DiagramFigureData, diagramAt } from '../../engine/phys/diagram.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { FunctionGraph } from '../draw/FunctionGraph.tsx'
import { reducedMotion } from '../draw/graphAxes.ts'

// Bild „Diagramm zum Verschieben“ (Physik, M10 Schritt 4a-1): das x-t-, v-t- oder a-t-Diagramm der Aufgabe mit einem Regler
// „Zeit verschieben“. Steigung (mode 'slope'): Der Punkt auf der Kurve trägt das Steigungsdreieck seines Abschnitts, die
// Anzeige rechnet Δy/Δt mit den Einheiten der Achsen. Fläche (mode 'area'): Die Fläche von fig.from bis zum Regler ist
// gefüllt, über der Zeitachse blau, darunter violett; die Anzeige nennt Fläche mit Vorzeichen, Weg und Ort bzw. Geschwindigkeit
// am Ende. „Fläche füllen“ lässt den Regler von vorn bis zum Ergebnis laufen, nur auf Knopfdruck; mit „Bewegung reduzieren“
// springt er sofort ans Ende. Alle Werte rechnet die Engine (diagramAt).

const FILL_MS = 2500
const STEPS = 1000

const plain = (x: number) => (Math.round(x * 100) / 100).toString().replace('.', ',')

export function DiagramFigure({ figure }: { figure: DiagramFigureData }) {
  const [t, setT] = useState(figure.at)
  const [filling, setFilling] = useState(false)
  // Ein neues Bild (andere Aufgabe) beginnt wieder beim Ergebnis der Aufgabe
  const [shownFor, setShownFor] = useState(figure)
  if (shownFor !== figure) {
    setShownFor(figure)
    setT(figure.at)
    setFilling(false)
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
    setFilling(false)
  }
  function fill() {
    stop()
    if (reducedMotion()) {
      setT(figure.at)
      return
    }
    const start = performance.now()
    setT(figure.from)
    setFilling(true)
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / FILL_MS)
      setT(figure.from + p * (figure.at - figure.from))
      if (p < 1) frame.current = requestAnimationFrame(tick)
      else {
        frame.current = null
        setFilling(false)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }

  const state = diagramAt(figure, t)
  const unit = figure.diagram.tUnit
  const sliderValue = span > 0 ? Math.round(((t - figure.from) / span) * STEPS) : 0

  return (
    <figure
      className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3"
      data-testid="diagram-figure"
      data-mode={figure.mode}
      data-kind={figure.diagram.kind}
      data-t={t}
      data-section={state.section}
      data-filling={filling ? 'true' : 'false'}
    >
      <div className="mx-auto w-full max-w-sm">
        <FunctionGraph graph={state.graph} />
      </div>
      <div className="mx-auto w-full max-w-sm space-y-1 overflow-x-auto pb-1" data-testid="diagram-readout" data-area={figure.mode === 'area' ? state.area : undefined} data-slope={figure.mode === 'slope' ? state.slope : undefined}>
        {state.lines.map((line) => (
          <Formula key={line} tex={line} className="block" />
        ))}
      </div>
      <RichText text={state.words} className="text-sm text-zinc-700" />
      {figure.mode === 'area' && (
        <button
          type="button"
          onClick={() => (filling ? stop() : fill())}
          className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700"
        >
          {filling ? 'Anhalten' : 'Fläche füllen'}
        </button>
      )}
      <label className="relative z-10 block text-sm text-zinc-600">
        Zeit verschieben
        <input
          type="range"
          min={0}
          max={STEPS}
          value={sliderValue}
          aria-valuetext={`${plain(t)} ${unit}`}
          data-testid="diagram-slider"
          onChange={(e) => {
            stop()
            setT(figure.from + (Number(e.target.value) / STEPS) * span)
          }}
          className="mt-1 block min-h-11 w-full accent-[var(--vec-a)]"
        />
      </label>
      <RichText text={figure.caption} className="text-sm text-zinc-700" />
    </figure>
  )
}
