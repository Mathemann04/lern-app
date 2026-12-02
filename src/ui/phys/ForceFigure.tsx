import { useEffect, useRef, useState } from 'react'
import type { ArrowTone, ForceArrow, ForceFigure as ForceFigureData, Pt, SceneProp } from '../../engine/phys/forces.ts'
import { arcLabel, dir, loadValues, onBox, playFrame, playValues, spanGeometry, springLabel, springPoints, tipOf } from '../../engine/phys/forces.ts'
import { pullAt, pullChart, pullReadout } from '../../engine/phys/friction.ts'
import { degLatex, tiltFigure, tiltReadout } from '../../engine/phys/slope.ts'
import { type Frame, RIDE_MS, accelAt, accelReadout, frameNames, rideState, startYc } from '../../engine/phys/inertia.ts'
import { type CirclePos, circleAt, circleForces, circleFrameNames, circleReadout, spinDuration, spinState } from '../../engine/phys/circular.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { FunctionGraph } from '../draw/FunctionGraph.tsx'
import { reducedMotion } from '../draw/graphAxes.ts'

const T = String.raw

// Freikörperbild (Physik, M10 Schritt 3a-1): Szene mit Unterlage, Körper, Seilen und Rollen, die Kräfte als Pfeile. Zum Antippen
// (onToggle): ungewählte Pfeile gestrichelt und grau, gewählte kräftig in ihrer Farbe; nach dem Prüfen (verdicts) die richtigen
// in ihrer Farbe, vergessene gestrichelt in ihrer Farbe, zu Unrecht gewählte rot, richtig weggelassene blass. Ohne onToggle ein
// fertiges Bild (Ergebnis, Lernkarte). Die Engine rechnet Lage und Länge (engine/phys/forces.ts); y zeigt dort nach oben.

export type ForceVerdict = 'hit' | 'wrong' | 'missed' | 'skipped'

type Props = {
  figure: ForceFigureData
  // gewählte Pfeile (Ids); ohne Angabe: alle gezeigten Pfeile sind gewählt (fertiges Bild)
  selected?: readonly string[]
  verdicts?: Readonly<Record<string, ForceVerdict>>
  onToggle?: (id: string) => void
  label?: string
  // seit Schritt 3c-1: größte Höhe in Bildpunkten und größte Vergrößerung (schiefe Ebene mit Regler: der Ausschnitt umfasst alle
  // Winkel, das Bild darf darum größer gezeichnet werden)
  maxHeight?: number
  maxScale?: number
}

const HALO = '0 0 2px var(--color-surface), 0 0 2px var(--color-surface), 0 0 3px var(--color-surface)'
const C = {
  line: 'var(--color-zinc-600)',
  hatch: 'var(--color-zinc-400)',
  off: 'var(--color-zinc-400)',
  offText: 'var(--color-zinc-500)',
  bad: 'var(--vec-bad)',
  surface: 'var(--color-surface)',
}
const TONE: Readonly<Record<ArrowTone, string>> = { a: 'var(--vec-a)', b: 'var(--vec-b)', c: 'var(--vec-c)', r: 'var(--vec-r)' }
const r1 = (n: number) => Math.round(n * 10) / 10

export function ForceFigure(props: Props) {
  // seit Schritt 3d-2: Kreisbewegung mit Regler für die Geschwindigkeit, Sicht von außen oder mitbewegt, „Abspielen“
  if (props.figure.circle && !props.onToggle) return <CirclingForceFigure figure={props.figure} label={props.label} />
  // seit Schritt 3d-1: Aufzug und Trägheitskraft mit Regler für die Beschleunigung, Sicht von außen oder im beschleunigten System
  if (props.figure.accel && !props.onToggle) return <AcceleratingForceFigure figure={props.figure} label={props.label} />
  // seit Schritt 3c-2: Reibung mit Regler für die Zugkraft und dem Diagramm „Reibungskraft gegen Zugkraft“, nur als fertiges Bild
  if (props.figure.pull && !props.onToggle) return <PullingForceFigure figure={props.figure} label={props.label} />
  // seit Schritt 3c-1: schiefe Ebene mit Regler für die Neigung, nur als fertiges Bild
  if (props.figure.tilt && !props.onToggle) return <TiltingForceFigure figure={props.figure} label={props.label} />
  // seit Schritt 3b-2: Bild zum Abspielen (Seile und Rollen), nur als fertiges Bild
  if (props.figure.play && !props.onToggle) return <PlayingForceFigure figure={props.figure} label={props.label} />
  return <StaticForceFigure {...props} />
}

// Zahl mit Dezimalkomma für die Anzeige beim Abspielen: zwei Nachkommastellen, ab 100 eine
const shownNumber = (x: number) => (Math.abs(x) >= 100 ? x.toFixed(1) : x.toFixed(2)).replace('.', '{,}')
const DURATION_MS = 3000

// „Körper über eine Rolle“ (Schritt 3b-2): das Freikörperbild am Anfang, „Abspielen“ lässt die Körper gleichmäßig beschleunigt
// loslaufen (die Pfeile wandern mit); darunter Zeit, Geschwindigkeit und Weg, ein Regler „Zeit verschieben“. Mit „Bewegung
// reduzieren“ springt das Bild ans Ende.
function PlayingForceFigure({ figure, label }: { figure: ForceFigureData; label?: string }) {
  const play = figure.play!
  // Last anhängen (Schritt 3b-3): am Anfang das fertige Bild (gedehnt), „Last anhängen“ spielt es von vorn ab
  const initial = play.load ? 1 : 0
  const [share, setShare] = useState(initial)
  const [playing, setPlaying] = useState(false)
  const frame = useRef<number | null>(null)
  // neues Bild: wieder am Anfang, ohne Abspielen
  const [shownFigure, setShownFigure] = useState(figure)
  if (shownFigure !== figure) {
    setShownFigure(figure)
    setShare(initial)
    setPlaying(false)
  }
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [],
  )
  function stop() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    setPlaying(false)
  }
  function start() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (reducedMotion()) {
      setShare(1)
      setPlaying(false)
      return
    }
    // Zeitanteil k läuft gleichmäßig; der Weg wächst mit k² (playFrame)
    const from = share >= 1 - 1e-9 ? 0 : share
    const begin = performance.now() - from * DURATION_MS
    setShare(from)
    setPlaying(true)
    const tick = (now: number) => {
      const k = Math.min(1, (now - begin) / DURATION_MS)
      setShare(k)
      if (k < 1) frame.current = requestAnimationFrame(tick)
      else {
        frame.current = null
        setPlaying(false)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }
  const now = playFrame(figure, share)
  const values = playValues(play, share)
  const state = playing ? 'run' : share >= 1 - 1e-9 ? 'done' : share <= 1e-9 ? 'start' : 'pause'
  // seit Schritt 3b-3 (Federn): „Last anhängen“ zeigt Kraft und Auslenkung statt Zeit, Geschwindigkeit und Weg
  const loaded = play.load ? loadValues(play, share) : null
  const xFactor = play.load?.unit === 'mm' ? 1000 : 100
  const readout = loaded
    ? T`F = ${shownNumber(loaded.F)}\,\mathrm{N} \quad x = ${shownNumber(loaded.x * xFactor)}\,\mathrm{${play.load!.unit}}`
    : T`t = ${shownNumber(values.t)}\,\mathrm{s} \quad v = ${shownNumber(values.v)}\,\mathrm{m/s} \quad s = ${shownNumber(values.s)}\,\mathrm{m}`
  return (
    <div className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3" data-testid="force-play" data-state={state} aria-label={play.words}>
      {/* beim Anhängen einer Last erst Pfeile, die lang genug für ihren Namen sind */}
      <StaticForceFigure figure={{ ...now, play: undefined, ...(loaded ? { arrows: now.arrows.filter((a) => a.length >= 12) } : {}) }} label={label} />
      <p className="text-center text-sm text-zinc-700" data-testid="play-readout" data-time={values.t.toFixed(3)} {...(loaded ? { 'data-force': loaded.F.toFixed(3) } : {})}>
        <Formula tex={readout} />
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={() => (playing ? stop() : start())} className="min-h-11 flex-1 rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700">
          {playing ? 'Pause' : loaded ? 'Last anhängen' : 'Abspielen'}
        </button>
        <button
          type="button"
          onClick={() => {
            stop()
            setShare(0)
          }}
          className="min-h-11 rounded-xl border border-zinc-300 px-3 font-medium text-zinc-800 hover:bg-zinc-100"
        >
          Auf Anfang
        </button>
      </div>
      <label className="block text-sm text-zinc-600">
        {loaded ? 'Last verschieben' : 'Zeit verschieben'}
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round(share * 1000)}
          aria-valuetext={loaded ? `F gleich ${shownNumber(loaded.F).replace('{,}', ',')} N` : `${shownNumber(values.t).replace('{,}', ',')} s`}
          data-testid="play-slider"
          onChange={(e) => {
            stop()
            setShare(Number(e.target.value) / 1000)
          }}
          className="mt-1 block min-h-11 w-full accent-[var(--vec-a)]"
        />
      </label>
      <RichText text={play.caption} className="text-sm text-zinc-700" />
    </div>
  )
}

const SLIDE_MS = 1400

// „Schiefe Ebene“ (Schritt 3c-1): Regler „Neigung verändern“ (ohne Raster, Bereich aus der Engine); zu jedem Winkel rechnet die
// Engine das Bild und die Anzeige neu (tiltFigure, tiltReadout), der Ausschnitt bleibt fest. Rutscht der Körper (glatt oder über
// dem Grenzwinkel), lässt „Loslassen“ ihn die Ebene hinabgleiten; mit „Bewegung reduzieren“ steht er gleich unten. „Zurück auf …“
// stellt den Winkel der Aufgabe wieder her.
function TiltingForceFigure({ figure, label }: { figure: ForceFigureData; label?: string }) {
  const tilt = figure.tilt!
  const [beta, setBeta] = useState(tilt.alpha)
  const [share, setShare] = useState(0)
  const [playing, setPlaying] = useState(false)
  const frame = useRef<number | null>(null)
  const [shownFigure, setShownFigure] = useState(figure)
  if (shownFigure !== figure) {
    setShownFigure(figure)
    setBeta(tilt.alpha)
    setShare(0)
    setPlaying(false)
  }
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [],
  )
  function stop() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    setPlaying(false)
  }
  function release() {
    stop()
    if (reducedMotion()) {
      setShare(1)
      return
    }
    const begin = performance.now()
    setShare(0)
    setPlaying(true)
    const tick = (now: number) => {
      const k = Math.min(1, (now - begin) / SLIDE_MS)
      setShare(k)
      if (k < 1) frame.current = requestAnimationFrame(tick)
      else {
        frame.current = null
        setPlaying(false)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }
  function setAngle(value: number) {
    stop()
    setShare(0)
    setBeta(value)
  }
  const fig = tiltFigure(tilt, beta)
  const now = playFrame(fig, share)
  const readout = tiltReadout(tilt, beta)
  const slides = fig.play !== undefined
  const canRelease = tilt.spec.mode === 'glatt' || tilt.spec.mode === 'reibung'
  const at = Math.round(beta * 10) / 10
  return (
    <div className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3" data-testid="force-tilt" data-state={readout.state} data-angle={at} data-slid={share >= 1 - 1e-9 ? 'true' : 'false'} aria-label={readout.words}>
      <StaticForceFigure figure={{ ...now, view: figure.view, play: undefined, tilt: undefined }} label={label} maxHeight={340} maxScale={1.8} />
      <div className="space-y-1 text-center text-sm text-zinc-700" data-testid="tilt-readout">
        {readout.lines.map((line, i) => (
          <p key={i}>
            <Formula tex={line} />
          </p>
        ))}
      </div>
      <label className="block text-sm text-zinc-600">
        Neigung verändern
        <input
          type="range"
          min={tilt.min}
          max={tilt.max}
          step="any"
          value={beta}
          aria-valuetext={`${String(at).replace('.', ',')} Grad`}
          data-testid="tilt-slider"
          onChange={(e) => setAngle(Number(e.target.value))}
          className="mt-1 block min-h-11 w-full accent-[var(--vec-a)]"
        />
      </label>
      <div className="flex gap-2">
        {canRelease && (
          <button
            type="button"
            disabled={!slides || playing}
            onClick={release}
            className="min-h-11 flex-1 rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-600"
          >
            {slides ? 'Loslassen' : 'Haftet'}
          </button>
        )}
        <button type="button" onClick={() => setAngle(tilt.alpha)} className="min-h-11 flex-1 rounded-xl border border-zinc-300 px-3 font-medium text-zinc-800 hover:bg-zinc-100">
          Zurück auf <Formula tex={degLatex(tilt.alpha)} />
        </button>
      </div>
      <RichText text={tilt.caption} className="text-sm text-zinc-700" />
    </div>
  )
}

const RAMP_MS = 3500

// „Reibungskraft gegen Zugkraft“ (Schritt 3c-2): Regler „Kraft verändern“ (ohne Raster, von 0 bis zur größten Kraft der Engine); zu
// jeder Kraft rechnet die Engine das Freikörperbild, das Diagramm mit dem Punkt und die Anzeige neu (pullAt, pullChart, pullReadout),
// der Ausschnitt bleibt fest. „Kraft langsam steigern“ lässt die Kraft von 0 an wachsen: Der Punkt läuft die schräge Linie hinauf und
// springt beim Losreißen auf die Gleitreibung; mit „Bewegung reduzieren“ steht der Regler gleich am Ende. „Zurück auf …“ stellt die
// Kraft der Aufgabe wieder her.
function PullingForceFigure({ figure, label }: { figure: ForceFigureData; label?: string }) {
  const pull = figure.pull!
  const [force, setForce] = useState(pull.F)
  const [playing, setPlaying] = useState(false)
  const frame = useRef<number | null>(null)
  const [shownFigure, setShownFigure] = useState(figure)
  if (shownFigure !== figure) {
    setShownFigure(figure)
    setForce(pull.F)
    setPlaying(false)
  }
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [],
  )
  function stop() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    setPlaying(false)
  }
  function ramp() {
    stop()
    if (reducedMotion()) {
      setForce(pull.max)
      return
    }
    const begin = performance.now()
    setForce(0)
    setPlaying(true)
    const tick = (now: number) => {
      const k = Math.min(1, (now - begin) / RAMP_MS)
      setForce(k * pull.max)
      if (k < 1) frame.current = requestAnimationFrame(tick)
      else {
        frame.current = null
        setPlaying(false)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }
  function setValue(value: number) {
    stop()
    setForce(value)
  }
  const now = pullAt(pull, force)
  const readout = pullReadout(pull, force)
  const k = pull.spec.kN ? 1000 : 1
  const unit = pull.spec.kN ? 'kN' : 'N'
  const shown = (newton: number) => {
    const v = newton / k
    return (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)).replace('.', '{,}')
  }
  return (
    <div className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3" data-testid="force-pull" data-state={readout.state} data-force={force.toFixed(3)} aria-label={readout.words}>
      <StaticForceFigure figure={{ ...now, view: figure.view, pull: undefined }} label={label} maxHeight={240} maxScale={1.6} />
      <div className="space-y-1 text-center text-sm text-zinc-700" data-testid="pull-readout">
        {readout.lines.map((line, i) => (
          <p key={i}>
            <Formula tex={line} />
          </p>
        ))}
      </div>
      <div data-testid="pull-chart">
        <FunctionGraph graph={pullChart(pull, force)} />
      </div>
      <label className="block text-sm text-zinc-600">
        Kraft verändern
        <input
          type="range"
          min={0}
          max={pull.max}
          step="any"
          value={force}
          aria-valuetext={`F gleich ${shown(force).replace('{,}', ',')} ${pull.spec.kN ? 'Kilonewton' : 'Newton'}`}
          data-testid="pull-slider"
          onChange={(e) => setValue(Number(e.target.value))}
          className="mt-1 block min-h-11 w-full accent-[var(--vec-c)]"
        />
      </label>
      <div className="flex gap-2">
        <button type="button" disabled={playing} onClick={ramp} className="min-h-11 flex-1 rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-600">
          Kraft langsam steigern
        </button>
        <button type="button" onClick={() => setValue(pull.F)} className="min-h-11 flex-1 rounded-xl border border-zinc-300 px-3 font-medium text-zinc-800 hover:bg-zinc-100">
          Zurück auf <Formula tex={T`F = ${shown(pull.F)}\,\mathrm{${unit}}`} />
        </button>
      </div>
      <RichText text={pull.caption} className="text-sm text-zinc-700" />
    </div>
  )
}

// „Aufzug und Trägheitskraft“ (Schritt 3d-1): Regler „Beschleunigung verändern“ (ohne Raster), zwei Knöpfe für die Sicht (von außen:
// nur echte Kräfte; im Aufzug bzw. Wagen: dazu die Trägheitskraft gestrichelt), im Aufzug „Fahrt abspielen“ (anfahren, gleichförmig,
// bremsen; die Kabine fährt im Schacht, Kräfte und Anzeige der Waage folgen), mit „Bewegung reduzieren“ gleich am Ende. Zu jeder
// Beschleunigung rechnet die Engine Bild und Anzeige neu (accelAt, accelReadout), der Ausschnitt bleibt fest.
function AcceleratingForceFigure({ figure, label }: { figure: ForceFigureData; label?: string }) {
  const accel = figure.accel!
  const [a, setA] = useState(accel.a)
  const [frame, setFrame] = useState<Frame>('aussen')
  const [yc, setYc] = useState(startYc(accel))
  const [phase, setPhase] = useState<string | null>(null)
  const frameRef = useRef<number | null>(null)
  const [shownFigure, setShownFigure] = useState(figure)
  if (shownFigure !== figure) {
    setShownFigure(figure)
    setA(accel.a)
    setFrame('aussen')
    setYc(startYc(accel))
    setPhase(null)
  }
  useEffect(
    () => () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    },
    [],
  )
  function stop() {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
    setPhase(null)
  }
  function show(share: number) {
    const st = rideState(accel, share)
    setA(st.a)
    setYc(st.yc)
    return st
  }
  function ride() {
    stop()
    if (reducedMotion()) {
      show(1)
      return
    }
    const begin = performance.now()
    setPhase(show(0).phase)
    const tick = (now: number) => {
      const k = Math.min(1, (now - begin) / RIDE_MS)
      const st = show(k)
      if (k < 1) {
        setPhase(st.phase)
        frameRef.current = requestAnimationFrame(tick)
      } else {
        frameRef.current = null
        setPhase(null)
      }
    }
    frameRef.current = requestAnimationFrame(tick)
  }
  function setValue(value: number) {
    stop()
    setA(value)
  }
  function reset() {
    stop()
    setA(accel.a)
    setYc(startYc(accel))
  }
  const now = accelAt(accel, a, frame, yc)
  const readout = accelReadout(accel, a, frame)
  const names = frameNames(accel.spec.scene)
  const shown = (x: number) => Math.abs(x).toFixed(2).replace('.', '{,}')
  const minus = (x: number) => (x < -1e-9 ? '-' : '')
  const phaseText: Readonly<Record<string, string>> = { an: 'Der Aufzug fährt an.', fahrt: 'Der Aufzug fährt gleichmäßig.', brems: 'Der Aufzug bremst.', steht: 'Der Aufzug steht.' }
  const toggle = (f: Frame, text: string) => (
    <button
      type="button"
      aria-pressed={frame === f}
      data-frame-button={f}
      onClick={() => setFrame(f)}
      className={'min-h-11 flex-1 rounded-xl border px-3 font-medium ' + (frame === f ? 'border-accent-600 bg-accent-600 text-on-accent' : 'border-zinc-300 text-zinc-800 hover:bg-zinc-100')}
    >
      {text}
    </button>
  )
  return (
    <div className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3" data-testid="force-accel" data-state={readout.state} data-frame={frame} data-accel={a.toFixed(3)} data-riding={phase ?? 'none'} aria-label={readout.words}>
      <div className="flex gap-2" role="group" aria-label="Sicht">
        {toggle('aussen', names.aussen)}
        {toggle('innen', names.innen)}
      </div>
      <StaticForceFigure figure={{ ...now, view: figure.view, accel: undefined }} label={label} maxHeight={330} maxScale={1.6} />
      <div className="space-y-1 text-center text-sm text-zinc-700" data-testid="accel-readout">
        {phase && <p data-testid="ride-phase">{phaseText[phase]}</p>}
        {readout.lines.map((line, i) => (
          <p key={i}>
            <Formula tex={line} />
          </p>
        ))}
      </div>
      <label className="block text-sm text-zinc-600">
        Beschleunigung verändern
        <input
          type="range"
          min={accel.min}
          max={accel.max}
          step="any"
          value={a}
          disabled={phase !== null}
          aria-valuetext={'a gleich ' + (minus(a) ? 'minus ' : '') + shown(a).replace('{,}', ',') + ' Meter pro Sekunde zum Quadrat'}
          data-testid="accel-slider"
          onChange={(e) => setValue(Number(e.target.value))}
          className="mt-1 block min-h-11 w-full accent-[var(--vec-c)]"
        />
      </label>
      <div className="flex gap-2">
        {accel.ride !== undefined && (
          <button type="button" disabled={phase !== null} onClick={ride} className="min-h-11 flex-1 rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-600">
            Fahrt abspielen
          </button>
        )}
        <button type="button" onClick={reset} className="min-h-11 flex-1 rounded-xl border border-zinc-300 px-3 font-medium text-zinc-800 hover:bg-zinc-100">
          Zurück auf <Formula tex={'a = ' + minus(accel.a) + shown(accel.a) + '\\,\\mathrm{m/s^2}'} />
        </button>
      </div>
      <RichText text={accel.caption} className="text-sm text-zinc-700" />
    </div>
  )
}

// „Kreisbewegung“ (Schritt 3d-2): Regler „Geschwindigkeit verändern“ (ohne Raster), zwei Knöpfe für die Sicht (von außen: nur die
// Kraft zur Mitte; mitbewegt: dazu die Zentrifugalkraft gestrichelt), „Abspielen“ (ein Umlauf; reicht die Kraft nicht, verlässt der
// Körper den Kreis tangential), mit „Bewegung reduzieren“ gleich am Ende. Zu jeder Geschwindigkeit rechnet die Engine Bild und
// Anzeige neu (circleAt, circleReadout), der Ausschnitt bleibt fest.
const ORIGIN: CirclePos = { theta: 0, leave: 0 }
function CirclingForceFigure({ figure, label }: { figure: ForceFigureData; label?: string }) {
  const circle = figure.circle!
  const [v, setV] = useState(circle.v)
  const [frame, setFrame] = useState<Frame>('aussen')
  const [pos, setPos] = useState<CirclePos>(ORIGIN)
  const [spinning, setSpinning] = useState(false)
  const frameRef = useRef<number | null>(null)
  const [shownFigure, setShownFigure] = useState(figure)
  if (shownFigure !== figure) {
    setShownFigure(figure)
    setV(circle.v)
    setFrame('aussen')
    setPos(ORIGIN)
    setSpinning(false)
  }
  useEffect(
    () => () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    },
    [],
  )
  function stop() {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
    setSpinning(false)
  }
  function spin() {
    stop()
    setFrame('aussen')
    const kreist = circleForces(circle.spec, v).state === 'kreist'
    if (reducedMotion()) {
      setPos(kreist ? ORIGIN : spinState(circle, v, 1))
      return
    }
    const duration = spinDuration(circle, v)
    // Beginn mit dem ersten Bild der Animation (kein performance.now beim Klick)
    let begin: number | null = null
    setPos(spinState(circle, v, 0))
    setSpinning(true)
    const tick = (now: number) => {
      begin ??= now
      const k = Math.min(1, (now - begin) / duration)
      setPos(spinState(circle, v, k))
      if (k < 1) frameRef.current = requestAnimationFrame(tick)
      else {
        frameRef.current = null
        setSpinning(false)
        if (kreist) setPos(ORIGIN)
      }
    }
    frameRef.current = requestAnimationFrame(tick)
  }
  function setValue(value: number) {
    stop()
    setPos(ORIGIN)
    setV(value)
  }
  function reset() {
    stop()
    setPos(ORIGIN)
    setV(circle.v)
  }
  function pick(f: Frame) {
    stop()
    setPos(ORIGIN)
    setFrame(f)
  }
  const leaving = pos.leave > 0
  const now = circleAt(circle, v, leaving ? 'aussen' : frame, pos)
  const readout = circleReadout(circle, v, frame, leaving)
  const shown = (x: number) => x.toFixed(2).replace('.', '{,}')
  const toggle = (f: Frame, text: string) => (
    <button
      type="button"
      aria-pressed={frame === f}
      data-frame-button={f}
      onClick={() => pick(f)}
      className={'min-h-11 flex-1 rounded-xl border px-3 font-medium ' + (frame === f ? 'border-accent-600 bg-accent-600 text-on-accent' : 'border-zinc-300 text-zinc-800 hover:bg-zinc-100')}
    >
      {text}
    </button>
  )
  return (
    <div
      className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3"
      data-testid="force-circle"
      data-state={readout.state}
      data-frame={frame}
      data-speed={v.toFixed(3)}
      data-spinning={spinning ? (leaving ? 'weg' : 'kreist') : 'none'}
      data-left={leaving ? 'true' : 'false'}
      aria-label={readout.words}
    >
      <div className="flex gap-2" role="group" aria-label="Sicht">
        {toggle('aussen', circleFrameNames.aussen)}
        {toggle('innen', circleFrameNames.innen)}
      </div>
      <StaticForceFigure figure={{ ...now, view: figure.view, circle: undefined }} label={label} maxHeight={330} maxScale={1.6} />
      <div className="space-y-1 text-center text-sm text-zinc-700" data-testid="circle-readout">
        {readout.lines.map((line, i) => (
          <p key={i}>
            <Formula tex={line} />
          </p>
        ))}
      </div>
      <label className="block text-sm text-zinc-600">
        Geschwindigkeit verändern
        <input
          type="range"
          min={0}
          max={circle.max}
          step="any"
          value={v}
          disabled={spinning}
          aria-valuetext={'v gleich ' + shown(v).replace('{,}', ',') + ' Meter pro Sekunde'}
          data-testid="circle-slider"
          onChange={(e) => setValue(Number(e.target.value))}
          className="mt-1 block min-h-11 w-full accent-[var(--vec-c)]"
        />
      </label>
      <div className="flex gap-2">
        <button type="button" disabled={spinning || v < 1e-6} onClick={spin} className="min-h-11 flex-1 rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-600">
          Abspielen
        </button>
        <button type="button" onClick={reset} className="min-h-11 flex-1 rounded-xl border border-zinc-300 px-3 font-medium text-zinc-800 hover:bg-zinc-100">
          Zurück auf <Formula tex={'v = ' + shown(circle.v) + '\\,\\mathrm{m/s}'} />
        </button>
      </div>
      <p className="text-center text-sm text-zinc-700" data-testid="circle-words">
        {readout.words}
      </p>
      <RichText text={circle.caption} className="text-sm text-zinc-700" />
    </div>
  )
}

function StaticForceFigure({ figure, selected, verdicts, onToggle, label, maxHeight = 290, maxScale = 1.45 }: Props) {
  const { view } = figure
  // Bildkoordinaten: y nach unten
  const P = (p: Pt) => ({ x: r1(p.x), y: r1(-p.y) })
  const pts = (ps: readonly Pt[]) => ps.map((p) => `${P(p).x},${P(p).y}`).join(' ')
  const pct = (p: Pt) => ({ left: `${((p.x - view.x) / view.w) * 100}%`, top: `${((view.y + view.h - p.y) / view.h) * 100}%` })
  const arrows = figure.shown ? figure.arrows.filter((a) => figure.shown!.includes(a.id)) : figure.arrows
  const chosen = (id: string) => (selected ? selected.includes(id) : true)
  const style = (a: ForceArrow) => {
    const v = verdicts?.[a.id]
    if (v === 'hit') return { color: TONE[a.tone], width: 3, dash: undefined, text: TONE[a.tone], opacity: 1 }
    if (v === 'missed') return { color: TONE[a.tone], width: 2.6, dash: '6 4', text: TONE[a.tone], opacity: 1 }
    if (v === 'wrong') return { color: C.bad, width: 3, dash: undefined, text: C.bad, opacity: 1 }
    if (v === 'skipped') return { color: C.off, width: 1.6, dash: '5 4', text: C.offText, opacity: 0.35 }
    // seit Schritt 3c-1: Komponente einer Kraft (schiefe Ebene) dünn und gestrichelt in ihrer Farbe
    // seit Schritt 3d-1: Trägheitskraft im beschleunigten System gestrichelt in ihrer Farbe
    if (a.inertial) return { color: TONE[a.tone], width: 2.6, dash: '6 3', text: TONE[a.tone], opacity: 1 }
    if (a.component) return { color: TONE[a.tone], width: 2, dash: '5 3', text: TONE[a.tone], opacity: 1 }
    return chosen(a.id) ? { color: TONE[a.tone], width: 3, dash: undefined, text: TONE[a.tone], opacity: 1 } : { color: C.off, width: 1.8, dash: '5 4', text: C.offText, opacity: 1 }
  }
  const interactive = onToggle !== undefined && verdicts === undefined
  const maxWidth = Math.min(430, view.w * maxScale, (maxHeight * view.w) / view.h)
  const textLabels: { at: Pt; tex: string; color: string; size: string; key: string }[] = []
  // Schlüssel nach der Nummer des Teils: beim Abspielen wandern die Namen, ohne neu gesetzt zu werden
  figure.props.forEach((p, i) => {
    if (p.kind === 'wedge') textLabels.push({ at: wedgeLabel(p), tex: p.tex, color: 'var(--color-zinc-700)', size: 'text-[0.8rem]', key: 'wedge' })
    if (p.kind === 'motion') textLabels.push({ at: p.label, tex: p.tex, color: 'var(--color-zinc-700)', size: 'text-[0.85rem]', key: `m-${i}` })
    if (p.kind === 'box' && p.tex) textLabels.push({ at: p.center, tex: p.tex, color: 'var(--color-zinc-600)', size: 'text-[0.7rem]', key: `b-${i}` })
    // seit Schritt 3a-3: Name im Himmelskörper (unter dem Mittelpunkt), Namen der Maßlinien, Beschriftungen
    if (p.kind === 'sphere' && p.tex) textLabels.push({ at: { x: p.center.x, y: p.center.y - p.r * 0.45 }, tex: p.tex, color: 'var(--color-zinc-700)', size: 'text-[0.75rem]', key: `s-${i}` })
    // eine Maßlinie, die beim Anhängen einer Last erst wächst, ohne Namen, solange sie zu kurz ist
    if (p.kind === 'span' && spanLength(p) >= MIN_SPAN) textLabels.push({ at: spanGeometry(p).label, tex: p.tex, color: 'var(--color-zinc-700)', size: 'text-[0.85rem]', key: `span-${i}` })
    // seit Schritt 3b-3: Name einer Feder neben ihr
    if (p.kind === 'spring' && p.tex) textLabels.push({ at: springLabel(p)!, tex: p.tex, color: 'var(--color-zinc-700)', size: 'text-[0.8rem]', key: `f-${i}` })
    if (p.kind === 'text') textLabels.push({ at: p.at, tex: p.tex, color: 'var(--color-zinc-700)', size: 'text-[0.8rem]', key: `t-${i}` })
    // seit Schritt 3c-2: Name eines Winkelbogens (Winkel der Zugkraft)
    if (p.kind === 'arc') textLabels.push({ at: arcLabel(p), tex: p.tex, color: 'var(--color-zinc-700)', size: 'text-[0.8rem]', key: `arc-${i}` })
  })
  return (
    <figure
      className="relative mx-auto w-full select-none"
      style={{ maxWidth }}
      role="img"
      aria-label={label ?? `Freikörperbild: ${figure.body}`}
      data-testid="force-figure"
      data-state={verdicts ? 'checked' : interactive ? 'pick' : 'done'}
    >
      <svg viewBox={`${r1(view.x)} ${r1(-(view.y + view.h))} ${r1(view.w)} ${r1(view.h)}`} className="block h-auto w-full overflow-visible" aria-hidden>
        {figure.props.map((p, i) => (
          <PropShape key={i} prop={p} P={P} pts={pts} />
        ))}
        {arrows.map((a) => {
          const s = style(a)
          const tip = tipOf(a)
          const u = dir(a.angle)
          const head = Math.min(10, a.length * 0.45)
          const base = { x: tip.x - u.x * head, y: tip.y - u.y * head }
          const side = dir(a.angle + 90)
          const wing = head * 0.48
          return (
            <g key={a.id} data-arrow={a.id} data-state={chosen(a.id) ? 'on' : 'off'} data-verdict={verdicts?.[a.id]} data-angle={a.angle} opacity={s.opacity}>
              <line x1={P(a.from).x} y1={P(a.from).y} x2={P(base).x} y2={P(base).y} stroke={s.color} strokeWidth={s.width} strokeDasharray={s.dash} strokeLinecap="round" />
              <polygon points={pts([tip, { x: base.x + side.x * wing, y: base.y + side.y * wing }, { x: base.x - side.x * wing, y: base.y - side.y * wing }])} fill={s.color} />
            </g>
          )
        })}
        {interactive &&
          arrows.map((a) => {
            const start = { x: a.from.x + dir(a.angle).x * a.length * 0.25, y: a.from.y + dir(a.angle).y * a.length * 0.25 }
            return (
              <line
                key={`tap-${a.id}`}
                data-tap={a.id}
                x1={P(start).x}
                y1={P(start).y}
                x2={P(tipOf(a)).x}
                y2={P(tipOf(a)).y}
                stroke="transparent"
                strokeWidth={22}
                strokeLinecap="round"
                pointerEvents="stroke"
                className="cursor-pointer"
                onClick={() => onToggle?.(a.id)}
              />
            )
          })}
      </svg>
      {textLabels.map((l) => (
        <span key={l.key} className={`pointer-events-none absolute whitespace-nowrap leading-none ${l.size}`} style={{ ...pct(l.at), transform: 'translate(-50%,-50%)', color: l.color, textShadow: HALO }}>
          <Formula tex={l.tex} />
        </span>
      ))}
      {arrows.map((a) => {
        const s = style(a)
        if (a.hidden) return null
        return (
          <span
            key={`l-${a.id}`}
            data-label={a.id}
            className="pointer-events-none absolute text-[0.9rem] whitespace-nowrap leading-none"
            style={{ ...pct(a.label), transform: 'translate(-50%,-50%)', color: s.text, textShadow: HALO, opacity: s.opacity }}
          >
            <Formula tex={a.tex} />
          </span>
        )
      })}
    </figure>
  )
}

// Maßlinien kürzer als MIN_SPAN Bildpunkte (beim Anhängen einer Last am Anfang) zeigt das Bild nicht
const MIN_SPAN = 12
const spanLength = (p: Extract<SceneProp, { kind: 'span' }>) => Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y)

function wedgeLabel(p: Extract<SceneProp, { kind: 'wedge' }>): Pt {
  const mid = ((p.from + p.to) / 2) * (Math.PI / 180)
  return { x: p.corner.x + Math.cos(mid) * 52, y: p.corner.y + Math.sin(mid) * 52 }
}

type ShapeProps = { prop: SceneProp; P: (p: Pt) => Pt; pts: (ps: readonly Pt[]) => string }

function PropShape({ prop: p, P, pts }: ShapeProps) {
  switch (p.kind) {
    case 'floor': {
      const hatch = []
      for (let x = p.x0 + 6; x <= p.x1; x += 9) hatch.push(<line key={x} x1={P({ x, y: p.y }).x} y1={P({ x, y: p.y }).y} x2={P({ x: x - 7, y: p.y - 7 }).x} y2={P({ x: x - 7, y: p.y - 7 }).y} stroke={C.hatch} strokeWidth={1} />)
      return (
        <g data-prop="floor">
          {hatch}
          <line x1={P({ x: p.x0, y: p.y }).x} y1={P({ x: p.x0, y: p.y }).y} x2={P({ x: p.x1, y: p.y }).x} y2={P({ x: p.x1, y: p.y }).y} stroke={C.line} strokeWidth={2} />
        </g>
      )
    }
    case 'ceiling': {
      const hatch = []
      for (let x = p.x0; x <= p.x1 - 6; x += 9) hatch.push(<line key={x} x1={P({ x, y: p.y }).x} y1={P({ x, y: p.y }).y} x2={P({ x: x + 7, y: p.y + 7 }).x} y2={P({ x: x + 7, y: p.y + 7 }).y} stroke={C.hatch} strokeWidth={1} />)
      return (
        <g data-prop="ceiling">
          {hatch}
          <line x1={P({ x: p.x0, y: p.y }).x} y1={P({ x: p.x0, y: p.y }).y} x2={P({ x: p.x1, y: p.y }).x} y2={P({ x: p.x1, y: p.y }).y} stroke={C.line} strokeWidth={2} />
        </g>
      )
    }
    case 'wall': {
      const hatch = []
      const k = p.side === 'left' ? -1 : 1
      for (let y = p.y0 + 6; y <= p.y1; y += 9) hatch.push(<line key={y} x1={P({ x: p.x, y }).x} y1={P({ x: p.x, y }).y} x2={P({ x: p.x + 7 * k, y: y - 7 }).x} y2={P({ x: p.x + 7 * k, y: y - 7 }).y} stroke={C.hatch} strokeWidth={1} />)
      return (
        <g data-prop="wall">
          {hatch}
          <line x1={P({ x: p.x, y: p.y0 }).x} y1={P({ x: p.x, y: p.y0 }).y} x2={P({ x: p.x, y: p.y1 }).x} y2={P({ x: p.x, y: p.y1 }).y} stroke={C.line} strokeWidth={2} />
        </g>
      )
    }
    case 'wedge': {
      const r = 36
      const a = P({ x: p.corner.x + r * Math.cos((p.from * Math.PI) / 180), y: p.corner.y + r * Math.sin((p.from * Math.PI) / 180) })
      const b = P({ x: p.corner.x + r * Math.cos((p.to * Math.PI) / 180), y: p.corner.y + r * Math.sin((p.to * Math.PI) / 180) })
      return (
        <g data-prop="wedge">
          <polygon points={pts(p.points)} fill="var(--color-zinc-100)" stroke="var(--color-zinc-500)" strokeWidth={1.5} strokeLinejoin="round" />
          <path d={`M ${a.x} ${a.y} A ${r} ${r} 0 0 0 ${b.x} ${b.y}`} fill="none" stroke="var(--color-zinc-600)" strokeWidth={1.2} />
        </g>
      )
    }
    case 'box': {
      const hw = p.w / 2
      const hh = p.h / 2
      const corners = [onBox(p.center, p.angle, -hw, -hh), onBox(p.center, p.angle, hw, -hh), onBox(p.center, p.angle, hw, hh), onBox(p.center, p.angle, -hw, hh)]
      return (
        <polygon
          data-prop={p.main ? 'body' : 'box'}
          points={pts(corners)}
          fill={p.main ? 'var(--color-amber-100)' : 'var(--color-zinc-100)'}
          stroke={p.main ? 'var(--color-amber-700)' : 'var(--color-zinc-400)'}
          strokeWidth={p.main ? 1.8 : 1.2}
          strokeLinejoin="round"
        />
      )
    }
    case 'ball':
      return <circle data-prop={p.main ? 'body' : 'ball'} cx={P(p.center).x} cy={P(p.center).y} r={p.r} fill={p.main ? 'var(--color-amber-100)' : 'var(--color-zinc-100)'} stroke={p.main ? 'var(--color-amber-700)' : 'var(--color-zinc-400)'} strokeWidth={1.8} />
    case 'rope':
      return <polyline data-prop="rope" points={pts(p.points)} fill="none" stroke="var(--color-zinc-700)" strokeWidth={1.5} strokeLinejoin="round" />
    case 'path':
      return <polyline data-prop="path" points={pts(p.points)} fill="none" stroke="var(--color-zinc-400)" strokeWidth={1.2} strokeDasharray="4 4" />
    case 'pulley':
      return (
        <g data-prop="pulley">
          <line x1={P(p.center).x} y1={P(p.center).y} x2={P(p.mount).x} y2={P(p.mount).y} stroke="var(--color-zinc-500)" strokeWidth={2.5} />
          <circle cx={P(p.center).x} cy={P(p.center).y} r={p.r} fill={C.surface} stroke={C.line} strokeWidth={1.6} />
          <circle cx={P(p.center).x} cy={P(p.center).y} r={2} fill={C.line} />
        </g>
      )
    case 'wheel':
      return (
        <g data-prop="wheel">
          <circle cx={P(p.center).x} cy={P(p.center).y} r={p.r} fill="var(--color-zinc-600)" />
          <circle cx={P(p.center).x} cy={P(p.center).y} r={p.r * 0.4} fill={C.surface} />
        </g>
      )
    case 'cabin':
      return (
        <g data-prop="cabin">
          <rect x={P({ x: p.x0, y: p.y1 }).x} y={P({ x: p.x0, y: p.y1 }).y} width={r1(p.x1 - p.x0)} height={r1(p.y1 - p.y0)} fill="none" stroke="var(--color-zinc-500)" strokeWidth={1.8} />
          <line x1={P({ x: p.x0, y: p.y0 }).x} y1={P({ x: p.x0, y: p.y0 }).y} x2={P({ x: p.x1, y: p.y0 }).x} y2={P({ x: p.x1, y: p.y0 }).y} stroke={C.line} strokeWidth={3} />
        </g>
      )
    case 'rod':
      return <line data-prop="rod" x1={P(p.from).x} y1={P(p.from).y} x2={P(p.to).x} y2={P(p.to).y} stroke="var(--color-zinc-500)" strokeWidth={6} strokeLinecap="round" />
    case 'sphere':
      return (
        <g data-prop={p.main ? 'body' : 'sphere'}>
          <circle cx={P(p.center).x} cy={P(p.center).y} r={p.r} fill={p.main ? 'var(--color-amber-100)' : 'var(--color-zinc-100)'} stroke={p.main ? 'var(--color-amber-700)' : 'var(--color-zinc-500)'} strokeWidth={1.8} />
          <circle cx={P(p.center).x} cy={P(p.center).y} r={2.2} fill={C.line} />
        </g>
      )
    case 'span': {
      if (spanLength(p) < MIN_SPAN) return null
      const g = spanGeometry(p)
      const u = { x: g.b.x - g.a.x, y: g.b.y - g.a.y }
      const l = Math.hypot(u.x, u.y) || 1
      const e = { x: u.x / l, y: u.y / l }
      const n = { x: -e.y, y: e.x }
      // Spitze an einem Ende: offenes Dreieck nach außen
      const head = (tip: Pt, k: 1 | -1) => pts([{ x: tip.x - k * e.x * 7 + n.x * 3.2, y: tip.y - k * e.y * 7 + n.y * 3.2 }, tip, { x: tip.x - k * e.x * 7 - n.x * 3.2, y: tip.y - k * e.y * 7 - n.y * 3.2 }])
      const shifted = Math.abs(p.shift) > 0.5
      return (
        <g data-prop="span" data-span={p.tex}>
          {shifted && (
            <>
              <line x1={P(p.from).x} y1={P(p.from).y} x2={P(g.a).x} y2={P(g.a).y} stroke="var(--color-zinc-400)" strokeWidth={1} strokeDasharray="3 3" />
              <line x1={P(p.to).x} y1={P(p.to).y} x2={P(g.b).x} y2={P(g.b).y} stroke="var(--color-zinc-400)" strokeWidth={1} strokeDasharray="3 3" />
            </>
          )}
          <line x1={P(g.a).x} y1={P(g.a).y} x2={P(g.b).x} y2={P(g.b).y} stroke="var(--color-zinc-600)" strokeWidth={1.2} />
          <polygon points={head(g.b, 1)} fill="var(--color-zinc-600)" />
          <polygon points={head(g.a, -1)} fill="var(--color-zinc-600)" />
        </g>
      )
    }
    case 'text':
      return null
    case 'arc': {
      const a = P({ x: p.center.x + p.r * Math.cos((p.from * Math.PI) / 180), y: p.center.y + p.r * Math.sin((p.from * Math.PI) / 180) })
      const b = P({ x: p.center.x + p.r * Math.cos((p.to * Math.PI) / 180), y: p.center.y + p.r * Math.sin((p.to * Math.PI) / 180) })
      return <path data-prop="arc" d={`M ${a.x} ${a.y} A ${p.r} ${p.r} 0 0 0 ${b.x} ${b.y}`} fill="none" stroke="var(--color-zinc-600)" strokeWidth={1.2} />
    }
    case 'spring':
      return <polyline data-prop="spring" data-spring={p.tex ?? ''} points={pts(springPoints(p))} fill="none" stroke="var(--color-zinc-600)" strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
    case 'person': {
      // Strichfigur: Kopf, Rumpf, Arme, Beine; Füße bei foot
      const h = p.h
      const f = p.foot
      const at = (dx: number, dy: number) => P({ x: f.x + dx * h, y: f.y + dy * h })
      const hip = at(0, 0.46)
      const neck = at(0, 0.8)
      const head = at(0, 0.9)
      const stroke = p.main ? 'var(--color-amber-700)' : 'var(--color-zinc-400)'
      const width = p.main ? 2.6 : 1.8
      const seg = (a: { x: number; y: number }, b: { x: number; y: number }, k: string) => <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={stroke} strokeWidth={width} strokeLinecap="round" />
      return (
        <g data-prop={p.main ? 'body' : 'person'} data-person="true">
          {seg(at(-0.1, 0), hip, 'l1')}
          {seg(at(0.1, 0), hip, 'l2')}
          {seg(hip, neck, 'r')}
          {seg(at(-0.16, 0.5), at(0, 0.74), 'a1')}
          {seg(at(0.16, 0.5), at(0, 0.74), 'a2')}
          <circle cx={head.x} cy={head.y} r={r1(0.1 * h)} fill={p.main ? 'var(--color-amber-100)' : 'var(--color-zinc-100)'} stroke={stroke} strokeWidth={p.main ? 2.2 : 1.6} />
        </g>
      )
    }
    case 'disk': {
      // seit Schritt 3d-2: Drehscheibe bzw. kreisförmige Fahrbahn (Ring) von oben
      const c = P(p.center)
      const ring = p.inner !== undefined ? `M ${r1(c.x - p.inner)} ${c.y} a ${p.inner} ${p.inner} 0 1 0 ${2 * p.inner} 0 a ${p.inner} ${p.inner} 0 1 0 ${-2 * p.inner} 0 Z` : ''
      return <path data-prop="disk" d={`M ${r1(c.x - p.r)} ${c.y} a ${p.r} ${p.r} 0 1 0 ${2 * p.r} 0 a ${p.r} ${p.r} 0 1 0 ${-2 * p.r} 0 Z ${ring}`} fillRule="evenodd" fill="var(--color-zinc-100)" stroke="var(--color-zinc-400)" strokeWidth={1.4} />
    }
    case 'motion': {
      const tip = { x: p.from.x + dir(p.angle).x * p.length, y: p.from.y + dir(p.angle).y * p.length }
      const back = (k: number) => ({ x: tip.x + dir(p.angle + 180 + k).x * 7, y: tip.y + dir(p.angle + 180 + k).y * 7 })
      return (
        <g data-prop="motion" data-motion={p.tex} data-angle={p.angle}>
          <line x1={P(p.from).x} y1={P(p.from).y} x2={P(tip).x} y2={P(tip).y} stroke="var(--color-zinc-600)" strokeWidth={1.4} />
          <polyline points={pts([back(-28), tip, back(28)])} fill="none" stroke="var(--color-zinc-600)" strokeWidth={1.4} strokeLinejoin="round" />
        </g>
      )
    }
  }
}
