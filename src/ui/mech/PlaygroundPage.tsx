import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { type Playground, type PlaygroundFrame, type PlaygroundId, PLAYGROUND_IDS, buildPlayground, goalReached, snapPosition } from '../../engine/mech/playground.ts'
import { AreaIcon } from '../AreaIcon.tsx'
import { BackLink } from '../BackLink.tsx'
import { courseById } from '../catalog.ts'
import { StaticsFigure } from '../draw/StaticsFigure.tsx'
import { beamXAt } from '../draw/staticsLayout.ts'
import { FitWidth } from '../FitWidth.tsx'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { courseHref, toolsHref } from '../routes.ts'

// Spielwiese „Last verschieben“ (M11 Schritt 1b-3, #/spielwiese/tm-lager, docs/PLAN-M11.md „Bilder zum Anfassen“): oben
// wählen, was sich verschieben lässt (sechs Spielwiesen), dann das Tragwerk (im Bild ziehen oder antippen), darunter die
// wirklichen Lagerkräfte maßstäblich (Pfeile mit dem Betrag, ohne Namen), der Regler mit „−“ und „+“, die Werte mit Namen
// und Vorzeichen (angesetzt wie in den Aufgaben) und die Gleichungen, zuletzt kleine Aufträge zum Abhaken. Alles rechnet
// die Engine im Voraus (engine/mech/playground.ts), die Seite wählt nur die Stellung.
// Nichts wird gespeichert: Stellung und Aufträge gelten, solange die Seite offen ist.

type Progress = { readonly pos: number; readonly visited: ReadonlySet<number>; readonly solved: ReadonlySet<string> }
type AllProgress = Partial<Record<PlaygroundId, Progress>>

const initial = (pg: Playground): Progress => ({ pos: pg.start, visited: new Set([pg.start]), solved: new Set() })

// so lange muss eine Stellung stehen bleiben, bis ein Auftrag „Schieb … so, dass …“ abgehakt wird
const SETTLE_MS = 450

// Aufträge abhaken: „visit“ sofort (über den Balken ziehen ist dort gewollt), „reach“ nur, wenn settled (die Stellung
// blieb einen Moment stehen); sonst hakte schnelles Ziehen über den ganzen Balken alles nebenbei ab
function check(pg: Playground, old: Progress, pos: number, visited: ReadonlySet<number>, settled: boolean): ReadonlySet<string> {
  let solved = old.solved
  for (const goal of pg.goals) {
    if (solved.has(goal.id) || (goal.kind === 'reach' && !settled)) continue
    if (goalReached(goal, pos, visited)) solved = new Set(solved).add(goal.id)
  }
  return solved
}

// neue Stellung: gezeigte Stellungen merken
function advance(prev: AllProgress, pg: Playground, pos: number): AllProgress {
  const old = prev[pg.id] ?? initial(pg)
  if (old.pos === pos) return prev
  const visited = new Set(old.visited).add(pos)
  return { ...prev, [pg.id]: { pos, visited, solved: check(pg, old, pos, visited, false) } }
}

// Stellung blieb stehen
function settle(prev: AllProgress, pg: Playground, pos: number): AllProgress {
  const old = prev[pg.id] ?? initial(pg)
  if (old.pos !== pos) return prev
  const solved = check(pg, old, pos, old.visited, true)
  return solved === old.solved ? prev : { ...prev, [pg.id]: { ...old, solved } }
}

export default function PlaygroundPage({ course, fromTools }: { course: string; fromTools: boolean }) {
  const found = courseById(course)!
  const info = found.course.playground!
  const playgrounds = useMemo(() => PLAYGROUND_IDS.map((id) => buildPlayground(id)), [])
  const [activeId, setActiveId] = useState<PlaygroundId>(PLAYGROUND_IDS[0])
  const [progress, setProgress] = useState<AllProgress>({})
  const pg = playgrounds.find((p) => p.id === activeId)!
  const state = progress[pg.id] ?? initial(pg)
  const frame = pg.frames[state.pos]
  const moveTo = (pos: number) => setProgress((prev) => advance(prev, pg, Math.max(0, Math.min(pg.frames.length - 1, pos))))
  const pos = state.pos
  useEffect(() => {
    const timer = setTimeout(() => setProgress((prev) => settle(prev, pg, pos)), SETTLE_MS)
    return () => clearTimeout(timer)
  }, [pg, pos])
  return (
    <main className="space-y-6">
      <div className="space-y-3">
        {fromTools ? <BackLink href={toolsHref(found.subject.id)} label={found.subject.title} /> : <BackLink href={courseHref(course)} label={found.course.title} />}
        <div className="flex items-center gap-4">
          <AreaIcon kind="playground" className="size-16 shrink-0" />
          <div className="min-w-0 space-y-1">
            <h1 className="text-3xl font-semibold tracking-tight hyphens-auto">{info.title}</h1>
            <p className="text-zinc-600 text-pretty">{info.description}</p>
          </div>
        </div>
      </div>

      <div role="group" aria-label="Was willst du verschieben?" className="grid grid-cols-3 gap-2">
        {playgrounds.map((p) => {
          const active = p.id === activeId
          const done = p.goals.every((g) => progress[p.id]?.solved.has(g.id))
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => setActiveId(p.id)}
              className={`min-h-11 rounded-xl border-2 px-2 py-1.5 text-sm leading-tight font-medium transition-colors ${
                active ? 'border-accent-600 bg-accent-50 text-accent-800' : 'border-zinc-200 text-zinc-700 hover:border-accent-600'
              }`}
            >
              {p.title}
              {done && <span className="sr-only"> (alle Aufträge geschafft)</span>}
              {done && (
                <span aria-hidden className="text-green-700">
                  {' '}
                  ✓
                </span>
              )}
            </button>
          )
        })}
      </div>

      <section aria-label={pg.title} className="space-y-4 rounded-2xl border border-zinc-200 p-4 sm:p-5">
        <RichText text={pg.intro} className="text-pretty" />
        <DragArea pg={pg} frame={frame} onMove={moveTo}>
          <StaticsFigure figure={frame.plan} label="Tragwerk zum Verschieben" />
        </DragArea>
        <div className="space-y-1">
          <StaticsFigure figure={frame.body} label="Wirkliche Lagerkräfte, maßstäblich" />
          <p className="text-center text-sm text-pretty text-zinc-600">Blau: die Lagerkräfte in ihrer wirklichen Richtung, so lang, wie sie stark sind</p>
        </div>
        <Controls pg={pg} frame={frame} pos={state.pos} onMove={moveTo} />
        <p className="text-sm text-pretty text-zinc-600">Angesetzt wie in den Aufgaben: Lagerkräfte nach rechts und nach oben, Momente gegen den Uhrzeigersinn. Ein Minus heißt: andersherum.</p>
        <ul className="space-y-1" data-testid="playground-values">
          {frame.values.map((v) => (
            <li key={v.name} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <Formula tex={v.tex} />
              {v.note && <span className="text-sm text-zinc-600">{v.note}</span>}
            </li>
          ))}
        </ul>
        <div className="space-y-2 rounded-xl bg-zinc-50 px-4 py-3" data-testid="playground-equations">
          <p className="text-sm text-zinc-600">So rechnet die App (Längen in m, Kräfte in kN, gegen den Uhrzeigersinn positiv):</p>
          {frame.equations.map((eq) => (
            <div key={eq.title} className="min-w-0">
              <RichText text={eq.title} className="text-sm text-zinc-600" />
              <FitWidth>
                <Formula tex={eq.tex} />
              </FitWidth>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="goals-title" className="space-y-3">
        <h2 id="goals-title" className="text-lg font-semibold">
          Probier das
        </h2>
        <ul className="space-y-2" aria-live="polite">
          {pg.goals.map((goal) => {
            const done = state.solved.has(goal.id)
            return (
              <li
                key={goal.id}
                data-testid="playground-goal"
                data-done={done ? 'true' : undefined}
                className={`space-y-2 rounded-xl border p-3 ${done ? 'border-green-300 bg-green-50' : 'border-zinc-200'}`}
              >
                <div className="flex gap-3">
                  <span
                    aria-hidden
                    className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 text-sm font-bold ${done ? 'border-green-600 text-green-700' : 'border-zinc-300'}`}
                  >
                    {done ? '✓' : ''}
                  </span>
                  <RichText text={goal.task} className="text-pretty" />
                </div>
                {done && (
                  <div className="space-y-1 pl-9">
                    <p className="font-medium text-green-800">Geschafft!</p>
                    <RichText text={goal.why} className="text-sm text-pretty text-zinc-700" />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}

// Tragwerk zum Anfassen: Antippen oder Ziehen (links und rechts) wählt die nächste Stellung. Senkrecht wischen scrollt
// weiter die Seite (touch-action: pan-y).
function DragArea({ pg, frame, onMove, children }: { pg: Playground; frame: PlaygroundFrame; onMove: (pos: number) => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const posAt = (clientX: number): number | null => {
    const figure = ref.current?.querySelector('[data-testid="statics"]')
    if (!figure) return null
    const rect = figure.getBoundingClientRect()
    if (rect.width <= 0) return null
    return snapPosition(pg, beamXAt(frame.plan, (clientX - rect.left) / rect.width))
  }
  return (
    <div
      ref={ref}
      data-testid="playground-drag"
      className="cursor-grab touch-pan-y select-none active:cursor-grabbing"
      onPointerDown={(e) => {
        if (e.button !== 0) return
        dragging.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
        const pos = posAt(e.clientX)
        if (pos !== null) onMove(pos)
      }}
      onPointerMove={(e) => {
        if (!dragging.current) return
        const pos = posAt(e.clientX)
        if (pos !== null) onMove(pos)
      }}
      onPointerUp={() => {
        dragging.current = false
      }}
      onPointerCancel={() => {
        dragging.current = false
      }}
    >
      {children}
      <p className="pt-1 text-center text-sm text-zinc-500">Im Bild ziehen oder antippen</p>
    </div>
  )
}

// Regler über alle Stellungen, daneben „−“ und „+“ für einen Schritt von 0,1 m; darunter die Stelle als Formel
function Controls({ pg, frame, pos, onMove }: { pg: Playground; frame: PlaygroundFrame; pos: number; onMove: (pos: number) => void }) {
  const step = 'grid size-11 shrink-0 place-items-center rounded-xl border-2 border-zinc-300 text-xl font-semibold disabled:text-zinc-500 disabled:opacity-50'
  return (
    <div className="space-y-1" data-testid="playground-slider">
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Ein Stück nach links" disabled={pos === 0} onClick={() => onMove(pos - 1)} className={step}>
          −
        </button>
        <input
          type="range"
          min={0}
          max={pg.frames.length - 1}
          step={1}
          value={pos}
          onChange={(e) => onMove(Number(e.target.value))}
          aria-label={pg.moverText}
          aria-valuetext={frame.atText}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-[var(--color-accent-600)]"
        />
        <button type="button" aria-label="Ein Stück nach rechts" disabled={pos === pg.frames.length - 1} onClick={() => onMove(pos + 1)} className={step}>
          +
        </button>
      </div>
      <div className="text-center" data-testid="playground-position">
        <RichText text={`${pg.mover} $${frame.atTex}$`} inline />
      </div>
    </div>
  )
}
