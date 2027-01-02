import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { Pt } from '../../engine/mech/planar.ts'
import type { JointArrow, JointFigure, RodState, TrussFigure as Figure } from '../../engine/mech/trussFigure.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import type { ArrowTap } from './PlanarFigure.tsx'

// Bild eines Fachwerks (M11 Schritt 5a) und eines freigeschnittenen Knotens. Knoten sind Ringe mit römischen Zahlen, Stäbe
// tragen ihre Nummer in einem kleinen Kreis. Nach der Rechnung: Zug blaugrün, Druck orange, Nullstäbe gestrichelt, dazu die
// Stabkrafttabelle (Farbe ist nie die einzige Auskunft). Zum Antippen liegen unsichtbare breite Flächen über Stäben bzw.
// Knoten; dieselbe Auswahl gibt es als Knöpfe unter dem Bild. „So wackelt es“ und „Knoten für Knoten“ nur auf Knopfdruck.

const C = {
  rod: 'var(--color-zinc-800)',
  load: 'var(--color-zinc-900)',
  muted: 'var(--color-zinc-500)',
  hatch: 'var(--color-zinc-500)',
  surface: 'var(--color-surface)',
  reaction: 'var(--vec-a)',
  zug: 'var(--vec-c)',
  druck: 'var(--vec-b)',
  mark: 'var(--vec-r)',
  bad: 'var(--vec-bad)',
  good: 'var(--color-green-600)',
  miss: 'var(--color-amber-600)',
}
const HALO = '0 0 2px var(--color-surface), 0 0 2px var(--color-surface), 0 0 3px var(--color-surface)'
const ARROW = 36
const NODE_R = 4.5

type V = { readonly x: number; readonly y: number }
type Label = { readonly x: number; readonly y: number; readonly tex: string; readonly tone: 'load' | 'reaction' | 'node' | 'rod' | 'support' }

const r1 = (n: number) => Math.round(n * 10) / 10
const add = (a: V, b: V, k = 1): V => ({ x: a.x + b.x * k, y: a.y + b.y * k })
const unit = (x: number, y: number): V => {
  const L = Math.hypot(x, y)
  return { x: x / L, y: y / L }
}
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Mehrfach antippen („Alle Nullstäbe“): gewählte Stäbe und nach dem Prüfen das Urteil je Stab
export type RodVerdict = 'hit' | 'wrong' | 'missed'
export type RodPickState = { readonly selected: ReadonlySet<number>; readonly verdicts?: Readonly<Record<number, RodVerdict>>; readonly onToggle?: (rod: number) => void }

function Arrow({ from, to, color, width = 2.2 }: { from: V; to: V; color: string; width?: number }) {
  const u = unit(to.x - from.x, to.y - from.y)
  const head = 8
  const b = add(to, u, -head)
  const p = { x: -u.y * head * 0.42, y: u.x * head * 0.42 }
  return (
    <g>
      <line x1={r1(from.x)} y1={r1(from.y)} x2={r1(b.x + u.x)} y2={r1(b.y + u.y)} stroke={color} strokeWidth={width} />
      <path d={`M${r1(to.x)} ${r1(to.y)}L${r1(b.x + p.x)} ${r1(b.y + p.y)}L${r1(b.x - p.x)} ${r1(b.y - p.y)}Z`} fill={color} />
    </g>
  )
}

const OUT: Readonly<Record<string, V>> = { down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }

// Lager am Knoten c, Dreieck zeigt zum Knoten, Schraffur dahinter; Loslager mit Strich und Spalt
function supportShape(c: V, out: V, los: boolean): ReactNode {
  const side = { x: -out.y, y: out.x }
  const tip = add(c, out, NODE_R)
  const base = add(c, out, 17)
  const l = add(base, side, 9)
  const r = add(base, side, -9)
  const wall = add(base, out, los ? 5 : 0)
  const lines: ReactNode[] = []
  for (let k = -12; k <= 12; k += 5) {
    const q = add(wall, side, k)
    const e = add(add(q, out, 6), side, -4)
    lines.push(<line key={k} x1={r1(q.x)} y1={r1(q.y)} x2={r1(e.x)} y2={r1(e.y)} stroke={C.hatch} strokeWidth={1.2} />)
  }
  const w1 = add(wall, side, 14)
  const w2 = add(wall, side, -14)
  return (
    <g>
      <path d={`M${r1(tip.x)} ${r1(tip.y)}L${r1(l.x)} ${r1(l.y)}L${r1(r.x)} ${r1(r.y)}Z`} fill={C.surface} stroke={C.rod} strokeWidth={2} strokeLinejoin="round" />
      <line x1={r1(w1.x)} y1={r1(w1.y)} x2={r1(w2.x)} y2={r1(w2.y)} stroke={C.rod} strokeWidth={2} />
      {lines}
    </g>
  )
}

// schneiden sich die Strecken p–q und a–b?
function meets(p: V, q: V, a: V, b: V): boolean {
  const side = (u: V, v: V, w: V) => Math.sign((v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x))
  return side(p, q, a) * side(p, q, b) < 0 && side(a, b, p) * side(a, b, q) < 0
}

// Winkel zwischen zwei Richtungen
const angleTo = (a: V, b: V) => Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y)))
const freedom = (d: V, busy: readonly V[]) => Math.min(Math.PI, ...busy.map((b) => angleTo(d, b)))
const COMPASS: readonly V[] = Array.from({ length: 16 }, (_, k) => ({ x: Math.cos((k * Math.PI) / 8), y: Math.sin((k * Math.PI) / 8) }))

function LabelLayer({ labels, box }: { labels: readonly Label[]; box: { x: number; y: number; w: number; h: number } }) {
  const color = { load: C.load, reaction: C.reaction, node: 'var(--color-zinc-700)', rod: C.mark, support: 'var(--color-zinc-700)' }
  return (
    <>
      {labels.map((l, i) => (
        <span
          key={i}
          data-label={l.tone}
          className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap ${l.tone === 'node' ? 'text-[11px]' : l.tone === 'support' ? 'text-[12px]' : 'text-[13px]'}`}
          style={{ left: `${((l.x - box.x) / box.w) * 100}%`, top: `${((l.y - box.y) / box.h) * 100}%`, color: color[l.tone], textShadow: HALO }}
        >
          <Formula tex={l.tex} />
        </span>
      ))}
    </>
  )
}

const meters = (v: number) => `${(Math.round(v * 100) / 100).toString().replace('.', ',')} m`

const rodColor = (state: RodState | undefined) => (state === 'zug' ? C.zug : state === 'druck' ? C.druck : state === 'null' ? C.muted : state === 'mark' ? C.mark : C.rod)

const WOBBLE_MS = 2600
const wobbleAmp = (t: number) => (t >= 1 ? 1 : Math.sin(2 * Math.PI * 1.25 * t))
const STAGE_MS = 1300

const PLAY_BUTTON =
  'inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-zinc-300 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)]'

type Props = { figure: Figure; label?: string; tap?: ArrowTap; pick?: RodPickState }

export function TrussFigure({ figure, label, tap, pick }: Props) {
  const compact = figure.compact === true
  // „So wackelt es“: Zeit 0 bis 1, null = nicht gespielt; gehört zu diesem Bild
  const [shake, setShake] = useState<{ of: Figure; t: number } | null>(null)
  // „Knoten für Knoten“: schon gerechnete Stufen; ohne Ablauf ist alles farbig
  const [run, setRun] = useState<{ of: Figure; stage: number } | null>(null)
  const frame = useRef<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      if (timer.current !== null) clearTimeout(timer.current)
    },
    [],
  )
  const wobble = figure.wobble
  const shown = shake && shake.of === figure ? shake.t : null
  const solve = figure.solve
  const stage = run && run.of === figure ? run.stage : null

  function playWobble() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (reducedMotion()) {
      setShake({ of: figure, t: 1 })
      return
    }
    const start = performance.now() + 150
    setShake({ of: figure, t: 0 })
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / WOBBLE_MS))
      setShake({ of: figure, t })
      frame.current = t < 1 ? requestAnimationFrame(tick) : null
    }
    frame.current = requestAnimationFrame(tick)
  }
  function playSolve() {
    if (!solve) return
    if (timer.current !== null) clearTimeout(timer.current)
    if (reducedMotion()) {
      setRun(null)
      return
    }
    const at = (k: number) => {
      setRun(k > solve.length ? null : { of: figure, stage: k })
      if (k <= solve.length) timer.current = setTimeout(() => at(k + 1), k === 0 ? 500 : STAGE_MS)
    }
    at(0)
  }

  const minX = Math.min(...figure.nodes.map((n) => n.at.x))
  const maxX = Math.max(...figure.nodes.map((n) => n.at.x))
  const minY = Math.min(...figure.nodes.map((n) => n.at.y))
  const maxY = Math.max(...figure.nodes.map((n) => n.at.y))
  const s = Math.min((compact ? 130 : 262) / Math.max(maxX - minX, 0.1), (compact ? 96 : 200) / Math.max(maxY - minY, 0.1), compact ? 36 : 62)
  const X = (p: Pt): V => ({ x: (p.x - minX) * s, y: (maxY - p.y) * s })
  const at = figure.nodes.map((n) => X(n.at))

  const labels: Label[] = []
  const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  const fit = (p: V, pad: number, padY = pad) => {
    box.x1 = Math.min(box.x1, p.x - pad)
    box.y1 = Math.min(box.y1, p.y - padY)
    box.x2 = Math.max(box.x2, p.x + pad)
    box.y2 = Math.max(box.y2, p.y + padY)
  }
  at.forEach((p) => fit(p, 12))

  // Richtungen, die am Knoten schon belegt sind (Stäbe, Lager, Pfeile), für die freieste Stelle des Namens
  const busy: V[][] = at.map((p, i) =>
    figure.rods.flatMap((r) => (r.a === i || r.b === i ? [unit(at[r.a === i ? r.b : r.a].x - p.x, at[r.a === i ? r.b : r.a].y - p.y)] : [])),
  )
  for (const sup of figure.supports) busy[sup.node].push(OUT[sup.out])

  const arrows: ReactNode[] = []
  // Pfeil einer äußeren Kraft: zeigt auf den Knoten, wenn die Seite davor frei ist, sonst vom Knoten weg
  const force = (i: number, origin: V, taken: V[], d: V, tex: string, tone: 'load' | 'reaction', key: string) => {
    const back = { x: -d.x, y: -d.y }
    const len = compact ? 26 : ARROW
    // der Pfeil soll keinen Stab kreuzen; sind beide Seiten frei, zeigt er auf den Knoten
    const hits = (dir: V) => figure.rods.filter((r) => meets(add(origin, dir, 7), add(origin, dir, len + 8), at[r.a], at[r.b])).length
    const before = hits(back)
    const behind = hits(d)
    const push = before !== behind ? before < behind : freedom(back, taken) >= Math.min(freedom(d, taken), 0.6)
    const tail = push ? add(origin, back, len + 6) : add(origin, d, 6)
    const tip = push ? add(origin, back, 6) : add(origin, d, len + 6)
    taken.push(push ? back : d)
    const end = push ? tail : tip
    const vertical = Math.abs(d.y) > 0.7
    const text = vertical ? { x: end.x + 9 + tex.replace(/[\\{}_]/g, '').length * 2.5, y: end.y + (push === d.y > 0 ? 6 : -6) } : { x: end.x + (push === d.x > 0 ? 4 : -4), y: end.y - 11 }
    labels.push({ ...text, tex, tone })
    fit(text, 15, 9)
    fit(end, 5)
    arrows.push(
      <g key={`${key}${i}`} data-force={tone}>
        <Arrow from={tail} to={tip} color={tone === 'load' ? C.load : C.reaction} />
      </g>,
    )
  }
  figure.loads.forEach((l, i) => force(i, at[l.node], busy[l.node], unit(l.x, -l.y), l.label, 'load', 'l'))
  figure.rodLoads?.forEach((l, i) => force(i, X(l.at), [], unit(l.x, -l.y), l.label, 'load', 'q'))
  figure.reactions?.forEach((l, i) => force(i, at[l.node], busy[l.node], unit(l.x, -l.y), l.label, 'reaction', 'r'))

  figure.supports.forEach((sup) => {
    const out = OUT[sup.out]
    fit(add(at[sup.node], out, 24), 14)
    // Name neben dem Dreieck, auf der Seite, auf der weniger liegt
    const side = { x: -out.y, y: out.x }
    const minus = { x: -side.x, y: -side.y }
    const d = freedom(unit(side.x + out.x * 0.6, side.y + out.y * 0.6), busy[sup.node]) >= freedom(unit(minus.x + out.x * 0.6, minus.y + out.y * 0.6), busy[sup.node]) ? side : minus
    const p = add(add(at[sup.node], out, 13), d, 19)
    labels.push({ ...p, tex: `\\mathrm{${sup.name}}`, tone: 'support' })
    fit(p, 8)
  })
  figure.nodes.forEach((n, i) => {
    const best = COMPASS.reduce((a, b) => (freedom(b, busy[i]) > freedom(a, busy[i]) + 1e-6 ? b : a), COMPASS[12])
    const p = add(at[i], best, (compact ? 11 : 13) + n.name.length * Math.abs(best.x) * 2)
    labels.push({ ...p, tex: `\\mathrm{${n.name}}`, tone: 'node' })
    fit(p, 9)
  })
  if (wobble) figure.nodes.forEach((n, i) => [1, -1].forEach((k) => fit(X({ x: n.at.x + k * wobble.moves[i].x, y: n.at.y + k * wobble.moves[i].y }), 8)))

  // Maßketten unter und rechts neben dem Bild
  const dims: ReactNode[] = []
  const dimText = (x: number, y: number, text: string, anchor: 'middle' | 'start', key: string) => (
    <text key={key} x={r1(x)} y={r1(y)} textAnchor={anchor} fontSize={11.5} fill={C.muted}>
      {text}
    </text>
  )
  if (figure.dimsX.length > 1) {
    const y = box.y2 + 10
    const xs = figure.dimsX.map((x) => X({ x, y: 0 }).x)
    dims.push(<line key="x" x1={xs[0]} y1={y} x2={xs[xs.length - 1]} y2={y} stroke={C.muted} strokeWidth={1} />)
    xs.forEach((x, i) => dims.push(<line key={`xt${i}`} x1={x - 3} y1={y + 3} x2={x + 3} y2={y - 3} stroke={C.muted} strokeWidth={1.2} />))
    xs.slice(1).forEach((x, i) => dims.push(dimText((x + xs[i]) / 2, y + 13, meters(figure.dimsX[i + 1] - figure.dimsX[i]), 'middle', `xl${i}`)))
    fit({ x: (xs[0] + xs[xs.length - 1]) / 2, y: y + 14 }, 4)
  }
  if (figure.dimsY.length > 1) {
    const x = box.x2 + 10
    const ys = figure.dimsY.map((y) => X({ x: 0, y }).y)
    dims.push(<line key="y" x1={x} y1={ys[0]} x2={x} y2={ys[ys.length - 1]} stroke={C.muted} strokeWidth={1} />)
    ys.forEach((y, i) => dims.push(<line key={`yt${i}`} x1={x - 3} y1={y + 3} x2={x + 3} y2={y - 3} stroke={C.muted} strokeWidth={1.2} />))
    ys.slice(1).forEach((y, i) => dims.push(dimText(x + 6, (y + ys[i]) / 2 + 4, meters(figure.dimsY[i + 1] - figure.dimsY[i]), 'start', `yl${i}`)))
    fit({ x: x + 36, y: (ys[0] + ys[ys.length - 1]) / 2 }, 4)
  }

  const view = { x: box.x1, y: box.y1, w: box.x2 - box.x1, h: box.y2 - box.y1 }
  const ghosted = shown !== null
  const done = new Set(stage === null ? figure.rods.map((_, i) => i) : solve!.slice(0, stage).flatMap((x) => x.rods))
  const nowNode = stage !== null && stage > 0 ? solve![stage - 1] : null
  // Nummer am Stab: in der Mitte; kreuzt dort ein anderer Stab, ein Stück daneben
  const numberAt = (r: Figure['rods'][number]): V => {
    const mid = { x: (at[r.a].x + at[r.b].x) / 2, y: (at[r.a].y + at[r.b].y) / 2 }
    const crossed = figure.rods.some((q) => q !== r && q.a !== r.a && q.b !== r.b && q.a !== r.b && q.b !== r.a && Math.hypot((at[q.a].x + at[q.b].x) / 2 - mid.x, (at[q.a].y + at[q.b].y) / 2 - mid.y) < 12)
    return crossed ? add(at[r.a], { x: at[r.b].x - at[r.a].x, y: at[r.b].y - at[r.a].y }, 0.3) : mid
  }
  const pickColor = (i: number) => {
    const v = pick?.verdicts?.[i]
    return v === 'hit' ? C.good : v === 'wrong' ? C.bad : v === 'missed' ? C.miss : pick?.selected.has(i) ? C.mark : null
  }
  const moved = (i: number, k: number) => X({ x: figure.nodes[i].at.x + k * wobble!.moves[i].x, y: figure.nodes[i].at.y + k * wobble!.moves[i].y })
  const wobbleState = shown === null ? 'idle' : shown < 1 ? 'running' : 'done'

  const picture = (
    <figure
      aria-label={label ?? figure.title}
      data-testid={compact ? 'statics-choice' : 'statics'}
      data-truss=""
      {...(wobble ? { 'data-wobble': wobbleState } : {})}
      {...(solve ? { 'data-solve': stage === null ? 'done' : 'running', 'data-stage': stage ?? solve.length } : {})}
      className="relative mx-auto w-full"
      style={{ maxWidth: compact ? Math.min(230, view.w * 1.15) : Math.min(480, view.w * 1.3), aspectRatio: `${view.w} / ${view.h}` }}
    >
      <svg viewBox={`${r1(view.x)} ${r1(view.y)} ${r1(view.w)} ${r1(view.h)}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <g opacity={ghosted ? 0.3 : 1}>
          {figure.supports.map((sup) => (
            <g key={sup.node} data-support={sup.kind}>
              {supportShape(at[sup.node], OUT[sup.out], sup.kind === 'los')}
            </g>
          ))}
          {figure.rods.map((r, i) => {
            const state = r.state === 'mark' || done.has(i) ? r.state : undefined
            const chosen = pickColor(i)
            const color = chosen ?? rodColor(state)
            return (
              <line
                key={i}
                data-rod={r.name}
                data-state={state}
                x1={r1(at[r.a].x)}
                y1={r1(at[r.a].y)}
                x2={r1(at[r.b].x)}
                y2={r1(at[r.b].y)}
                stroke={color}
                strokeWidth={chosen || state === 'mark' ? 5 : state === 'null' ? 2.4 : compact ? 2.6 : 3.4}
                strokeDasharray={state === 'null' ? '5 4' : undefined}
                strokeLinecap="round"
              />
            )
          })}
        </g>
        {shown !== null && wobble && (
          <g data-wobble-shape="">
            {figure.rods.map((r, i) => {
              const a = moved(r.a, wobbleAmp(shown))
              const b = moved(r.b, wobbleAmp(shown))
              return <line key={i} x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.zug} strokeWidth={3.2} strokeLinecap="round" strokeDasharray={shown >= 1 ? '7 5' : undefined} />
            })}
          </g>
        )}
        {at.map((p, i) => {
          const hot = figure.focus === i || nowNode?.node === i || tap?.found === `n${i}`
          return <circle key={i} data-node={figure.nodes[i].name} cx={r1(p.x)} cy={r1(p.y)} r={hot ? 7 : compact ? 3.4 : NODE_R} fill={hot ? C.mark : C.surface} stroke={hot ? C.mark : C.rod} strokeWidth={2} />
        })}
        {!compact &&
          figure.rods.map((r, i) => {
            const p = numberAt(r)
            const color = pickColor(i) ?? (tap?.found === `r${i}` ? C.mark : null)
            return (
              <g key={i}>
                <circle cx={r1(p.x)} cy={r1(p.y)} r={8} fill={color ?? C.surface} stroke={color ?? (done.has(i) ? rodColor(r.state) : C.muted)} strokeWidth={1.2} />
                <text x={r1(p.x)} y={r1(p.y + 3.6)} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={color ? 'var(--color-on-accent)' : 'var(--color-zinc-800)'}>
                  {r.name}
                </text>
              </g>
            )
          })}
        {!ghosted && arrows}
        {dims}
        {pick?.onToggle && !pick.verdicts && (
          <g>
            {figure.rods.map((r, i) => (
              <line key={i} data-tap={`r${i}`} x1={at[r.a].x} y1={at[r.a].y} x2={at[r.b].x} y2={at[r.b].y} stroke="transparent" strokeWidth={22} className="cursor-pointer" onClick={() => pick.onToggle!(i)} />
            ))}
            {figure.rods.map((r, i) => (
              <circle key={`c${i}`} data-tap={`r${i}`} cx={numberAt(r).x} cy={numberAt(r).y} r={14} fill="transparent" className="cursor-pointer" onClick={() => pick.onToggle!(i)} />
            ))}
          </g>
        )}
        {tap && (
          <g>
            {figure.rods.map((r, i) => (tap.labels.has(`r${i}`) ? <line key={i} data-tap={`r${i}`} x1={at[r.a].x} y1={at[r.a].y} x2={at[r.b].x} y2={at[r.b].y} stroke="transparent" strokeWidth={24} className="cursor-pointer" onClick={() => tap.onTap(`r${i}`)} /> : null))}
            {at.map((p, i) => (tap.labels.has(`n${i}`) ? <circle key={`n${i}`} data-tap={`n${i}`} cx={p.x} cy={p.y} r={22} fill="transparent" className="cursor-pointer" onClick={() => tap.onTap(`n${i}`)} /> : null))}
          </g>
        )}
      </svg>
      <LabelLayer labels={ghosted ? [] : labels} box={view} />
    </figure>
  )
  if (compact) return picture
  const colored = figure.table !== undefined
  return (
    <div className="space-y-2">
      {picture}
      {colored && <Legend />}
      {(wobble || (solve && solve.length > 1)) && (
        <div className="flex flex-wrap items-center gap-3">
          {wobble && (
            <button type="button" onClick={playWobble} className={PLAY_BUTTON} data-testid="wobble-play">
              So wackelt es
            </button>
          )}
          {solve && solve.length > 1 && (
            <button type="button" onClick={playSolve} className={PLAY_BUTTON} data-testid="solve-play">
              Knoten für Knoten
            </button>
          )}
          {solve && (
            <p className="text-sm text-zinc-600" aria-live="polite" data-testid="solve-caption">
              {nowNode && (nowNode.node === null ? 'Nullstäbe ohne Rechnung' : `Knoten ${figure.nodes[nowNode.node].name}: ${nowNode.rods.length === 1 ? 'Stab' : 'Stäbe'} ${nowNode.rods.map((r) => figure.rods[r].name).join(' und ')}`)}
            </p>
          )}
        </div>
      )}
      {wobble && shown === 1 && <RichText text={wobble.note} className="text-sm text-zinc-700 text-pretty" />}
      {figure.table && <RodTable rows={figure.table} hidden={stage === null ? undefined : done} />}
    </div>
  )
}

function Legend() {
  const items = [
    { name: 'Zug (+)', color: C.zug, dash: undefined },
    { name: 'Druck (−)', color: C.druck, dash: undefined },
    { name: 'Nullstab', color: C.muted, dash: '5 4' },
  ]
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-zinc-700" aria-label="Farben">
      {items.map((i) => (
        <li key={i.name} className="flex items-center gap-1.5">
          <svg width="22" height="6" aria-hidden>
            <line x1="1" y1="3" x2="21" y2="3" stroke={i.color} strokeWidth="3.4" strokeDasharray={i.dash} />
          </svg>
          {i.name}
        </li>
      ))}
    </ul>
  )
}

// Stabkrafttabelle; während „Knoten für Knoten“ füllt sie sich (shown = schon gerechnete Stäbe)
const KIND_TEXT = { zug: 'Zug', druck: 'Druck', null: 'null' } as const
function RodTable({ rows, hidden }: { rows: NonNullable<Figure['table']>; hidden?: ReadonlySet<number> }) {
  return (
    <ul className="grid grid-cols-1 gap-x-4 min-[360px]:grid-cols-2" aria-label="Stabkrafttabelle" data-testid="rod-table">
      {rows.map((r, i) => {
        const open = !hidden || hidden.has(i)
        return (
          <li key={r.name} data-row={i + 1} data-kind={r.kind} className="flex items-baseline justify-between gap-1 border-b border-zinc-200 py-1">
            <span className="whitespace-nowrap">
              <Formula tex={open ? `${r.name} = ${r.tex}` : r.name} />
            </span>
            {open && <span className="shrink-0 text-xs text-zinc-600">{KIND_TEXT[r.kind]}</span>}
          </li>
        )
      })}
    </ul>
  )
}

// ---------------------------------------------------------------- Knoten freigeschnitten

export function JointStatics({ figure, label }: { figure: JointFigure; label?: string }) {
  const compact = figure.compact === true
  const len = compact ? 46 : 66
  const labels: Label[] = []
  const box = { x1: -18, y1: -18, x2: 18, y2: 18 }
  const fit = (p: V, padX: number, padY: number) => {
    box.x1 = Math.min(box.x1, p.x - padX)
    box.y1 = Math.min(box.y1, p.y - padY)
    box.x2 = Math.max(box.x2, p.x + padX)
    box.y2 = Math.max(box.y2, p.y + padY)
  }
  // Seiten, auf denen schon eine Stabkraft steht
  const taken: V[] = figure.arrows.filter((a) => a.kind === 'rod').map((a) => unit(a.x, -a.y))
  const shapes: ReactNode[] = []
  const busy: V[] = [...taken]
  figure.arrows.forEach((a: JointArrow, i) => {
    const d = unit(a.x, -a.y)
    const back = { x: -d.x, y: -d.y }
    // äußere Kräfte drücken auf den Knoten, wenn die Seite frei ist; sonst ziehen sie, notfalls neben dem Stab
    let push = a.push === true
    let shift: V = { x: 0, y: 0 }
    if (a.kind !== 'rod') {
      push = freedom(back, busy) > 0.35
      if (!push && freedom(d, busy) <= 0.35) shift = { x: d.y * 11, y: -d.x * 11 }
      busy.push(push ? back : d)
    }
    const away = a.kind === 'rod' ? d : push ? back : d
    const near = add(shift, away, 9)
    const far = add(shift, away, len)
    const color = a.kind === 'rod' ? C.mark : a.kind === 'load' ? C.load : C.reaction
    shapes.push(
      <g key={i} data-arrow={a.label} data-push={push ? '' : undefined}>
        <Arrow from={push ? far : near} to={push ? near : far} color={color} />
      </g>,
    )
    const wide = a.label.replace(/[\\{}_]/g, '').length * 3
    const text = Math.abs(away.y) > 0.9 ? { x: far.x + (shift.x < 0 ? -1 : 1) * (7 + wide), y: far.y + (away.y > 0 ? -4 : 4) } : Math.abs(away.y) < 0.1 ? { x: far.x - away.x * 6, y: far.y + (shift.y > 0 ? 12 : -12) } : add(far, away, 11)
    labels.push({ ...text, tex: a.label, tone: a.kind === 'rod' ? 'rod' : a.kind === 'load' ? 'load' : 'reaction' })
    fit(text, wide + 4, 10)
    fit(far, 6, 6)
    if (a.slope && !compact) {
      // Steigungsdreieck am Pfeil: waagrechte und senkrechte Kathete mit ihren Zahlen
      const p = add({ x: 0, y: 0 }, d, len * 0.34)
      const q = add({ x: 0, y: 0 }, d, len * 0.74)
      const c = Math.abs(d.y) > Math.abs(d.x) ? { x: q.x, y: p.y } : { x: q.x, y: p.y }
      shapes.push(
        <g key={`s${i}`} data-slope="">
          <path d={`M${r1(p.x)} ${r1(p.y)}L${r1(c.x)} ${r1(c.y)}L${r1(q.x)} ${r1(q.y)}`} fill="none" stroke={C.muted} strokeWidth={1} />
          <text x={r1((p.x + c.x) / 2)} y={r1(c.y + (d.y > 0 ? -3 : 10))} fontSize={9.5} textAnchor="middle" fill={C.muted}>
            {a.slope.h}
          </text>
          <text x={r1(c.x + (d.x > 0 ? 4 : -4))} y={r1((c.y + q.y) / 2 + 3)} fontSize={9.5} textAnchor={d.x > 0 ? 'start' : 'end'} fill={C.muted}>
            {a.slope.v}
          </text>
        </g>,
      )
      fit({ x: c.x + d.x * 10, y: c.y }, 6, 8)
    }
  })
  // Name des Knotens in der freiesten Richtung
  const best = COMPASS.reduce((a, b) => (freedom(b, busy) > freedom(a, busy) + 1e-6 ? b : a), COMPASS[12])
  const np = add({ x: 0, y: 0 }, best, 17)
  labels.push({ ...np, tex: `\\mathrm{${figure.name}}`, tone: 'node' })
  fit(np, 10, 9)
  const view = { x: box.x1, y: box.y1, w: box.x2 - box.x1, h: box.y2 - box.y1 }
  return (
    <figure
      aria-label={label ?? figure.title}
      data-testid={compact ? 'statics-choice' : 'statics'}
      data-joint={figure.name}
      className="relative mx-auto w-full"
      style={{ maxWidth: view.w * (compact ? 1.15 : 1.25), aspectRatio: `${view.w} / ${view.h}` }}
    >
      <svg viewBox={`${r1(view.x)} ${r1(view.y)} ${r1(view.w)} ${r1(view.h)}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {shapes}
        <circle r={6} fill={C.surface} stroke={C.rod} strokeWidth={2.2} />
      </svg>
      <LabelLayer labels={labels} box={view} />
    </figure>
  )
}
