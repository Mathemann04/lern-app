import { type ReactNode, useEffect, useRef, useState } from 'react'
import { CORNER_FORMS, CORNER_NAME, type CornerForm, type Faces, RING_CHAMFER, cornerContour, isSharp, ringGap, wheelRunsFree } from '../../engine/kon/undercut.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { K, round, useSand } from './shapes.tsx'

// Wellenabsatz im Schnitt (M15 Schritt 3b): scharfe Ecke, Rundung, Freistich Form E und F, dazu zum Anfassen Schleifscheibe und Ring. Kontur,
// freier Lauf der Scheibe und Spalt am Ring rechnet engine/kon/undercut.ts; hier zeigt y nach unten, dort nach außen.

const DARK = { stroke: K.line, strokeWidth: 1.6, strokeLinejoin: 'round' as const }
const [LEFT, TOP, RIGHT, DOWN] = [72, 44, 34, 26]
const path = (points: readonly { readonly x: number; readonly y: number }[]) => `M${points.map((p) => `${round(p.x)} ${round(-p.y)}`).join('L')}`

function Shoulder({ form, faces }: { form: CornerForm; faces: Faces | null }) {
  const line = cornerContour(form, LEFT, TOP)
  // geschliffen ist, was auf y = 0 (Mantel) bzw. x = 0 (Schulter) liegt
  const seat = line.filter((p) => p.y === 0 && p.x < -0.01)
  const start = Math.max(...seat.map((p) => p.x), form === 'scharf' ? 0 : -LEFT)
  const wall = line.filter((p) => Math.abs(p.x) < 0.01 && p.y > -0.01)
  const foot = Math.min(...wall.map((p) => p.y))
  return (
    <g>
      <path d={`${path(line)}H${RIGHT}V${DOWN}H${-LEFT}Z`} fill={K.metal} />
      <path d={path(line)} fill="none" {...DARK} strokeWidth={2} />
      <path d={`M${RIGHT} ${-TOP}V${DOWN}H${-LEFT}V0`} fill="none" stroke={K.line} strokeWidth={0.9} strokeDasharray="4 3" />
      {faces && (
        <g stroke={K.b} strokeWidth={3.8} strokeLinecap="round">
          <path d={`M${-LEFT + 1} 0H${round(start - 1.5)}`} data-ground="mantel" />
          {faces === 'beide' && <path d={`M0 ${round(-foot - 1.5)}V${-TOP + 1}`} data-ground="schulter" />}
        </g>
      )}
    </g>
  )
}

// aufgeschobener Ring mit kleiner Fase; x: Lage seiner rechten Stirnseite
const Ring = ({ x }: { x: number }) => (
  <path d={`M${round(x - 26)} -1V${-TOP + 6}H${round(x)}V${-RING_CHAMFER - 1}L${round(x - RING_CHAMFER)} -1Z`} fill={K.model} {...DARK} strokeWidth={1.2} opacity={0.94} />
)

export function ShoulderView({ form, faces, ring, label }: { form: CornerForm; faces: Faces | null; ring: boolean; label: string }) {
  return (
    <svg viewBox={`${-LEFT - 2} ${-TOP - 4} ${LEFT + RIGHT + 4} ${TOP + DOWN + 6}`} className="mx-auto block h-auto w-full max-w-60" role="img" aria-label={label} data-testid="kon-shoulder" data-form={form}>
      <Shoulder form={form} faces={faces} />
      {ring && <Ring x={-ringGap(form)} />}
    </svg>
  )
}

export function ShouldersView({ label }: { label: string }) {
  return (
    <div role="img" aria-label={label} className="mx-auto grid max-w-md grid-cols-2 gap-3" data-testid="kon-shoulders">
      {(['E', 'F'] as const).map((f) => (
        <div key={f} aria-hidden>
          <svg viewBox={`${-LEFT - 2} ${-TOP - 4} ${LEFT + RIGHT + 4} ${TOP + DOWN + 6}`} className="block h-auto w-full">
            <Shoulder form={f} faces={f === 'E' ? 'mantel' : 'beide'} />
          </svg>
          <p className="mt-1 text-center text-sm leading-tight text-pretty">
            <span className="font-semibold">Form {f}</span>
            <br />
            {f === 'E' ? 'nur der Mantel' : 'Mantel und Schulter'}
          </p>
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- Zum Anfassen

const RUN_MS = 1500
const FACES: readonly { readonly id: Faces; readonly name: string }[] = [
  { id: 'mantel', name: 'Nur den Mantel' },
  { id: 'beide', name: 'Mantel und Schulter' },
]
type Stage = { readonly wheel: number; readonly ring: number; readonly going: boolean }
const FRESH: Stage = { wheel: 0, ring: 0, going: false }

export function ShoulderPlay({ start, label }: { start: { readonly form: CornerForm; readonly faces: Faces }; label: string }) {
  const sand = useSand()
  const [form, setForm] = useState(start.form)
  const [faces, setFaces] = useState(start.faces)
  const [stage, setStage] = useState<Stage>(FRESH)
  const frame = useRef<number | null>(null)
  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }
  useEffect(() => stop, [])

  function reset(change: () => void) {
    stop()
    change()
    setStage(FRESH)
  }
  function go(what: 'wheel' | 'ring') {
    if (stage.going) return
    // Der Ring wird auf den geschliffenen Sitz geschoben: Die Scheibe ist dann weg
    const base = what === 'ring' ? stage : { ...stage, ring: 0 }
    if (reducedMotion()) return setStage({ ...base, [what]: 1 })
    const began = performance.now()
    const tick = (time: number) => {
      const p = Math.min(1, (time - began) / RUN_MS)
      setStage({ ...base, [what]: p, going: p < 1 })
      frame.current = p < 1 ? requestAnimationFrame(tick) : null
    }
    setStage({ ...base, [what]: 0, going: true })
    frame.current = requestAnimationFrame(tick)
  }

  const free = wheelRunsFree(form, faces)
  const gap = ringGap(form)
  const [ground, fitted] = [stage.wheel >= 1, stage.ring >= 1]
  // Scheibe: fährt am Mantel entlang zur Ecke, hält bei „nur Mantel“ etwas Abstand zur Schulter
  const rest = faces === 'mantel' ? -1.5 : 0
  const wheelX = -34 + (rest + 34) * Math.min(1, stage.wheel)
  const ringX = -LEFT + 20 + (LEFT - 20 - gap) * stage.ring
  const showWheel = stage.ring === 0
  const rows: readonly { readonly name: string; readonly state: 'offen' | 'gut' | 'schlecht'; readonly text: string }[] = [
    {
      name: 'Scheibe läuft frei',
      state: !ground ? 'offen' : free ? 'gut' : 'schlecht',
      text: !ground ? 'Schleif zuerst.' : free ? (form === 'F' && faces === 'mantel' ? 'Ja. Die Rille in der Schulter wäre aber nicht nötig.' : 'Ja, sie fährt über das Ende der Fläche hinaus.') : form === 'E' ? 'Nein, unten an der Schulter bleibt ein Rest stehen.' : 'Nein, in der Ecke bleibt ein Rest stehen.',
    },
    {
      name: 'Ring liegt an',
      state: !fitted ? 'offen' : gap > 0 || !free ? 'schlecht' : 'gut',
      text: !fitted ? 'Schieb den Ring auf.' : gap > 0 ? 'Nein, die Rundung hält ihn auf Abstand.' : !free ? 'Nein, der Rest in der Ecke stört.' : 'Ja, er berührt die Schulter.',
    },
    { name: 'Kerbwirkung', state: isSharp(form) ? 'schlecht' : 'gut', text: isSharp(form) ? 'Hoch: In der scharfen Ecke häuft sich die Spannung.' : 'Klein: Der Übergang ist gerundet.' },
  ]
  const chip = (active: boolean) => `min-h-11 rounded-xl border px-3 py-1.5 text-sm font-medium text-pretty ${active ? 'border-accent-700 bg-accent-700 text-on-accent' : 'border-zinc-300 bg-surface hover:border-accent-600'}`
  const action = 'min-h-11 flex-1 rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60'
  return (
    <div className="space-y-3" data-testid="shoulder-play" data-form={form} data-faces={faces} data-free={ground ? free : 'offen'} data-gap={fitted ? gap : 'offen'} data-running={stage.going}>
      <p className="px-1 text-lg font-semibold">Welche Ecke braucht der Sitz?</p>
      <Group label="Form der Ecke">
        {CORNER_FORMS.map((f) => (
          <button key={f} type="button" aria-pressed={form === f} onClick={() => reset(() => setForm(f))} className={chip(form === f)}>
            {CORNER_NAME[f]}
          </button>
        ))}
      </Group>
      <div className="gap-4 space-y-3 sm:grid sm:grid-cols-2 sm:items-center sm:space-y-0">
        <div className="space-y-2">
          <svg viewBox={`${-LEFT - 2} ${-TOP - 12} ${LEFT + RIGHT + 4} ${TOP + DOWN + 14}`} className="mx-auto block h-auto w-full max-w-80" role="img" aria-label={label}>
            {sand.defs}
            <Shoulder form={form} faces={faces} />
            {ground && !free && <Leftover form={form} />}
            {showWheel && <path d={`M${round(wheelX - 30)} -1V${-TOP - 10}H${round(wheelX)}V-4Q${round(wheelX)} -1 ${round(wheelX - 3)} -1Z`} fill={sand.fill} {...DARK} strokeWidth={1.2} data-wheel />}
            {!showWheel && <Ring x={ringX} />}
            {fitted && gap > 0 && <path d={`M${round(-gap)} -12H0`} stroke="var(--color-red-600)" strokeWidth={3} />}
          </svg>
          <div role="group" aria-label="Geschliffen wird" className="grid grid-cols-2 gap-2">
            {FACES.map((f) => (
              <button key={f.id} type="button" aria-pressed={faces === f.id} onClick={() => reset(() => setFaces(f.id))} className={chip(faces === f.id)}>
                {f.name}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex gap-2">
            <button type="button" className={action} onClick={() => go('wheel')} disabled={stage.going}>
              Schleifen
            </button>
            <button type="button" className={action} onClick={() => go('ring')} disabled={stage.going || !ground}>
              Ring aufschieben
            </button>
          </div>
          <ul className="space-y-1.5" aria-live="polite" data-testid="shoulder-checks">
            {rows.map((r) => (
              <li key={r.name} data-check={r.name} data-state={r.state} className={`rounded-xl border-l-4 px-3 py-1.5 text-sm text-pretty ${r.state === 'offen' ? 'border-zinc-400 bg-surface' : r.state === 'gut' ? 'border-green-700 bg-green-50' : 'border-red-700 bg-red-50'}`}>
                <span className="font-semibold">{r.name}:</span> {r.text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

// Rest, den die Scheibe in der Ecke stehen lässt (vergrößert gezeichnet)
function Leftover({ form }: { form: CornerForm }) {
  const d = form === 'E' ? 'M0 -1L-3 -1Q-0.5 -4 -0.5 -9H0Z' : form === 'rund' ? 'M-10 0Q-1 -1 0 -10L-1.6 -12Q-3 -3 -12 -1.6Z' : 'M0 0H-8Q-1 -1 0 -8Z'
  return <path d={d} fill="var(--color-red-600)" data-leftover />
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {children}
    </div>
  )
}
