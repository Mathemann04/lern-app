import { type ReactNode, useEffect, useRef, useState } from 'react'
import { type Hole, type Plate, type PlateMove, type Pose, type Verdict, LAGEN, SHIFT_MAX, SHIFT_STEP, VERDICT_NAME, holesOf, judgeHoles, nextPose, poseText, shifted, verdictOf } from '../../engine/kon/assembly.ts'
import { PLAY_PRESETS, type PlayStart } from '../../engine/kon/assemblyFigures.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { type SpotTap, type TapShape, SpotMark, TapLayer } from '../guided/SpotTap.tsx'
import { Arrow } from './parts.tsx'
import { Body, Scene } from './plateParts.tsx'
import { CASE, K, holeR, useCoat } from './shapes.tsx'

// Platte vor ihren Gewinden (M15 Schritt 3a): einzeln, in mehreren Lagen, mit versetzter Bohrung und zum Anfassen. Lagen, Bohrungen und
// Urteile rechnet engine/kon/assembly.ts, gezeichnet wird mit den Bausteinen aus plateParts.tsx. Bewegung nur auf Knopfdruck, bei
// „Bewegung reduzieren“ springt die Platte in die nächste Lage.

export function PlateView({ plate, pose, turned, judged, label }: { plate: Plate; pose: Pose; turned: boolean; judged: boolean; label: string }) {
  const coat = useCoat()
  return (
    <svg viewBox={`${-CASE} ${-CASE} ${2 * CASE} ${2 * CASE}`} className="mx-auto block h-auto w-full max-w-52" role="img" aria-label={label} data-testid="kon-plate">
      {coat.defs}
      <Scene holes={holesOf(plate)} pose={pose} look={judged ? 'judged' : 'plain'} isRound={plate.pattern.round} mark={plate.mark} collar={plate.collar} threads={turned} coat={coat.fill} />
    </svg>
  )
}

const VERDICT_FILL: Readonly<Record<Verdict, string>> = { richtig: 'fill-green-800', falsch: 'fill-red-800', nicht: 'fill-zinc-600' }

export function PosesView({ plate, poses, judged, label, tap }: { plate: Plate; poses: readonly number[]; judged: boolean; label: string; tap?: SpotTap }) {
  const coat = useCoat()
  const columns = poses.length > 6 ? 4 : poses.length === 4 ? 2 : 3
  const [w, h] = [2 * CASE + 14, 2 * CASE + (judged ? 32 : 14)]
  const rows = Math.ceil(poses.length / columns)
  const at = (i: number) => ({ x: w * (i % columns) + w / 2, y: h * Math.floor(i / columns) + CASE + 7 })
  const holes = holesOf(plate)
  const shapes = poses.map((_, i): TapShape => {
    const { x, y } = at(i)
    return { spot: String(i + 1), d: `M${x - CASE - 5} ${y - CASE - 5}H${x + CASE + 5}V${y + CASE + 5}H${x - CASE - 5}Z` }
  })
  return (
    <svg viewBox={`0 0 ${w * columns} ${h * rows}`} className={`mx-auto block h-auto w-full ${columns === 4 ? 'max-w-xl' : columns === 3 ? 'max-w-md' : 'max-w-80'}`} role="img" aria-label={label} data-testid="kon-poses">
      {coat.defs}
      {tap && <TapLayer shapes={shapes} tap={tap} part="under" />}
      {poses.map((p, i) => {
        const { x, y } = at(i)
        const verdict = verdictOf(plate, LAGEN[p])
        return (
          <g key={p} transform={`translate(${x} ${y})`} data-pose={p}>
            <Scene holes={holes} pose={LAGEN[p]} look={judged ? 'judged' : 'plain'} isRound={plate.pattern.round} mark={plate.mark} collar={plate.collar} coat={coat.fill} />
            {judged && (
              <text y={CASE + 17} fontSize={columns === 4 ? 17 : 14.5} fontWeight={600} textAnchor="middle" className={VERDICT_FILL[verdict]}>
                {VERDICT_NAME[verdict]}
              </text>
            )}
          </g>
        )
      })}
      {tap && <TapLayer shapes={shapes} tap={tap} part="over" />}
      {!judged && poses.map((p, i) => {
        const { x, y } = at(i)
        return <SpotMark key={p} x={x - CASE + 4} y={y - CASE + 4} spot={String(i + 1)} tap={tap} />
      })}
    </svg>
  )
}

// Bohrbild, dessen Bohrungen versetzt sind: alte Stelle gestrichelt, Pfeil zur neuen
export function ShiftView({ before, after, label }: { before: readonly Hole[]; after: readonly Hole[]; label: string }) {
  return (
    <svg viewBox={`${-CASE} ${-CASE} ${2 * CASE} ${2 * CASE}`} className="mx-auto block h-auto w-full max-w-44" role="img" aria-label={label} data-testid="kon-shift">
      <Body round={false} mark="pfeil" collar={false} back={false} holes={after} colorOf={() => 'open'} coat={K.model} />
      {before.map((b, i) => {
        const a = after[i]
        const [dx, dy] = [a.x - b.x, a.y - b.y]
        const way = Math.hypot(dx, dy)
        if (way < 0.01) return null
        const [r, gap] = [holeR(b.d), holeR(a.d) + 1.5]
        return (
          <g key={i}>
            <circle cx={b.x} cy={-b.y} r={r} fill="none" stroke={K.line} strokeWidth={1.2} strokeDasharray="2.4 2" />
            {way > gap + r + 3 && <Arrow from={{ x: b.x + (dx * r) / way, y: -b.y - (dy * r) / way }} to={{ x: a.x - (dx * gap) / way, y: -a.y + (dy * gap) / way }} width={1.5} head={5} />}
          </g>
        )
      })}
    </svg>
  )
}

// ---------------------------------------------------------------- Platte zum Anfassen

const RUN_MS = 650
const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2)
const HOME: Pose = LAGEN[0]
const poseIndex = (p: Pose) => LAGEN.findIndex((l) => l.back === p.back && l.turn === p.turn)

export function PlatePlay({ start, label }: { start: PlayStart; label: string }) {
  const coat = useCoat()
  const [form, setForm] = useState<PlayStart>(start)
  const [pose, setPose] = useState<Pose>(HOME)
  const [run, setRun] = useState<{ move: PlateMove; p: number } | null>(null)
  const frame = useRef<number | null>(null)
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])

  const holes = shifted(form.base, form.left, form.down)
  const { verdicts, wrong } = judgeHoles(holes)
  const index = poseIndex(pose)
  const now = verdicts[index]
  const irregular = form.left > 0 || form.down > 0

  function go(move: PlateMove) {
    if (run) return
    const goal = nextPose(pose, move)
    if (reducedMotion()) {
      setPose(goal)
      return
    }
    const began = performance.now()
    const tick = (time: number) => {
      const p = Math.min(1, (time - began) / RUN_MS)
      if (p < 1) {
        setRun({ move, p: ease(p) })
        frame.current = requestAnimationFrame(tick)
      } else {
        frame.current = null
        setRun(null)
        setPose(goal)
      }
    }
    setRun({ move, p: 0 })
    frame.current = requestAnimationFrame(tick)
  }

  // Beim Wenden wird die Platte erst schmal, dann sieht man die andere Seite
  const flipped = run?.move === 'wenden' && run.p >= 0.5
  const shown = flipped ? nextPose(pose, 'wenden') : pose
  const squeeze = run?.move === 'wenden' ? Math.max(0.03, Math.abs(Math.cos(Math.PI * run.p))) : 1
  const extra = run?.move === 'drehen' ? 90 * run.p : 0
  const preset = PLAY_PRESETS.find((p) => p.base === form.base && p.left === form.left && p.down === form.down)?.id
  const button = 'min-h-11 flex-1 rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60'
  return (
    <div className="space-y-3" data-testid="plate-play" data-pose={index} data-verdict={now} data-wrong={wrong} data-running={run !== null}>
      <p className="px-1 text-lg font-semibold">Passt sie auch falsch?</p>
      <Choices label="Bohrbild">
        {PLAY_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={preset === p.id}
            onClick={() => setForm({ base: p.base, left: p.left, down: p.down })}
            className={`min-h-11 rounded-xl border px-3 py-1.5 text-sm font-medium text-pretty ${preset === p.id ? 'border-accent-700 bg-accent-700 text-on-accent' : 'border-zinc-300 bg-surface hover:border-accent-600'}`}
          >
            {p.name}
          </button>
        ))}
      </Choices>
      <div className="gap-4 space-y-3 sm:grid sm:grid-cols-2 sm:items-center sm:space-y-0">
        <div className="space-y-2">
          <svg viewBox={`${-CASE} ${-CASE} ${2 * CASE} ${2 * CASE}`} className="mx-auto block h-auto w-full max-w-60" role="img" aria-label={label}>
            {coat.defs}
            <Scene holes={holes} pose={shown} look={run ? 'plain' : 'judged'} mark="pfeil" squeeze={squeeze} extra={extra} coat={coat.fill} />
          </svg>
          <p className="min-h-12 px-1 text-center text-sm text-pretty text-zinc-700" aria-live="polite" data-testid="plate-pose">
            {run ? '…' : (
              <>
                <span className="font-semibold">{capital(poseText(pose))}:</span> {VERDICT_NAME[now]}
              </>
            )}
          </p>
          <div className="flex gap-2">
            <button type="button" className={button} onClick={() => go('drehen')} disabled={run !== null}>
              Drehen
            </button>
            <button type="button" className={button} onClick={() => go('wenden')} disabled={run !== null}>
              Wenden
            </button>
          </div>
        </div>
        <div className="space-y-2">
          <p className="px-1 text-sm text-zinc-600">Alle acht Lagen, zum Ansehen antippen</p>
          <div className="grid grid-cols-4 gap-1.5" data-testid="plate-grid">
            {LAGEN.map((l, i) => (
              <button
                key={i}
                type="button"
                aria-label={`${capital(poseText(l))}: ${VERDICT_NAME[verdicts[i]]}`}
                aria-pressed={i === index}
                disabled={run !== null}
                onClick={() => setPose(l)}
                data-verdict={verdicts[i]}
                className={`rounded-lg border-2 bg-surface p-0.5 ${i === index ? 'border-accent-700' : 'border-transparent hover:border-zinc-300'}`}
              >
                <svg viewBox={`${-CASE} ${-CASE} ${2 * CASE} ${2 * CASE}`} className="block h-auto w-full" aria-hidden>
                  <Scene holes={holes} pose={l} look="judged" mark="pfeil" coat={coat.fill} />
                </svg>
                <span aria-hidden className={`block py-0.5 text-[0.7rem] leading-tight font-semibold ${verdicts[i] === 'richtig' ? 'text-green-800' : verdicts[i] === 'falsch' ? 'text-red-800' : 'text-zinc-600'}`}>
                  {VERDICT_NAME[verdicts[i]]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className={`rounded-xl border-l-4 px-3 py-2 ${wrong > 0 ? 'border-red-700 bg-red-50' : 'border-green-700 bg-green-50'}`} aria-live="polite" data-testid="plate-verdict">
        <p className="font-semibold text-pretty">{wrong > 0 ? `Unsicher: ${wrong === 1 ? 'Eine falsche Lage passt' : `${NUMBER[wrong]} falsche Lagen passen`} auch.` : 'Sicher: Nur die richtige Lage passt.'}</p>
        <p className="text-sm text-pretty text-zinc-700">
          {irregular ? 'Der Preis: Auch das Gehäuse braucht dieses Bohrbild. An Geräte mit regelmäßigem Bohrbild passt die Platte nicht mehr.' : 'Der Vorteil: Dieselbe Platte passt an viele Geräte mit diesem Bohrbild.'}
        </p>
      </div>
      <Slider name="nach links" value={form.left} onChange={(left) => setForm({ ...form, left })} testId="plate-left" />
      <Slider name="nach unten" value={form.down} onChange={(down) => setForm({ ...form, down })} testId="plate-down" />
    </div>
  )
}

const NUMBER: Readonly<Record<number, string>> = { 2: 'Zwei', 3: 'Drei', 4: 'Vier', 5: 'Fünf', 6: 'Sechs', 7: 'Sieben' }
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function Choices({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {children}
    </div>
  )
}

function Slider({ name, value, onChange, testId }: { name: string; value: number; onChange: (value: number) => void; testId: string }) {
  return (
    <label className="relative z-10 block text-sm text-zinc-700">
      <span className="flex justify-between gap-2">
        Bohrung oben rechts {name}
        <span className="whitespace-nowrap tabular-nums">{value} mm</span>
      </span>
      <input type="range" min={0} max={SHIFT_MAX} step={SHIFT_STEP} value={value} aria-valuetext={`${value} Millimeter ${name}`} data-testid={testId} onChange={(e) => onChange(Number(e.target.value))} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
    </label>
  )
}
