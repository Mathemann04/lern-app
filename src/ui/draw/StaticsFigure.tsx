import { type ReactNode, useState } from 'react'
import type { BeamFigure, FigureLoad, FigureReaction, FigureSupport, StaticsFigure as Figure } from '../../engine/mech/figure.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { type Highlight, PlanarStatics } from './PlanarFigure.tsx'

// Tragwerk als Bild (M11, docs/PLAN-M11.md „Bilder“): Balken, Lager wie im Skript (Festlager direkt auf der Schraffur,
// Loslager mit Strich und Spalt, Einspannung als Wand), Lasten, Maßkette und Achsenkreuz mit Drehsinn. Im Freikörperbild
// (figure.reactions) stehen statt der Lager die Lagerkräfte in positiver Achsrichtung, blau. Namen als KaTeX über dem
// SVG (wie VectorFigure), Farben aus den Leitern der App, darum hell und dunkel lesbar.
// Hat das Freikörperbild einen typischen Fehler (figure.mistake, Schritt 1b-2b), blendet „Typischen Fehler zeigen“ ihn
// ein: Die Lagerkräfte, die mit dem Fehler anders herauskämen, und die Last, bei der er passiert, werden rot; darunter
// steht, was herauskäme. Das Bild selbst bleibt sonst gleich (nichts springt).

const W = 340
const H = 178
const BEAM_Y = 70
const TOP = BEAM_Y - 3.5
const BOTTOM = BEAM_Y + 3.5
const DIM_Y = 134

const C = {
  beam: 'var(--color-zinc-800)',
  load: 'var(--color-zinc-900)',
  // Streckenlast heller und dünner, damit Einzelkräfte darauf zu sehen bleiben
  line: 'var(--color-zinc-600)',
  hatch: 'var(--color-zinc-500)',
  muted: 'var(--color-zinc-500)',
  surface: 'var(--color-surface)',
  unknown: 'var(--vec-a)',
  // typischer Fehler (wie bei den Vektoren und Graphen)
  bad: 'var(--vec-bad)',
}

const r1 = (n: number) => Math.round(n * 10) / 10
const HALO = '0 0 2px var(--color-surface), 0 0 2px var(--color-surface), 0 0 3px var(--color-surface)'

type Label = { readonly x: number; readonly y: number; readonly tex: string; readonly anchor?: 'c' | 'l' | 'r'; readonly unknown?: boolean; readonly small?: boolean; readonly bad?: boolean }

function Arrow({ x1, y1, x2, y2, color, head = 8, width = 2.2 }: { x1: number; y1: number; x2: number; y2: number; color: string; head?: number; width?: number }) {
  const L = Math.hypot(x2 - x1, y2 - y1)
  const ux = (x2 - x1) / L
  const uy = (y2 - y1) / L
  const bx = x2 - ux * head
  const by = y2 - uy * head
  const px = -uy * head * 0.42
  const py = ux * head * 0.42
  return (
    <g>
      <line x1={r1(x1)} y1={r1(y1)} x2={r1(bx + ux)} y2={r1(by + uy)} stroke={color} strokeWidth={width} />
      <path d={`M${r1(x2)} ${r1(y2)}L${r1(bx + px)} ${r1(by + py)}L${r1(bx - px)} ${r1(by - py)}Z`} fill={color} />
    </g>
  )
}

// Drehpfeil (gegen den Uhrzeigersinn: ccw)
function Moment({ cx, cy, rad, ccw, color, width = 2.2 }: { cx: number; cy: number; rad: number; ccw: boolean; color: string; width?: number }) {
  const a0 = ccw ? -35 : 215
  const a1 = ccw ? 215 : -35
  const P = (a: number) => [cx + rad * Math.cos((a * Math.PI) / 180), cy - rad * Math.sin((a * Math.PI) / 180)]
  const [sx, sy] = P(a0)
  const [ex, ey] = P(a1)
  const a = (a1 * Math.PI) / 180
  const tx = ccw ? -Math.sin(a) : Math.sin(a)
  const ty = ccw ? -Math.cos(a) : Math.cos(a)
  const head = 7
  const tipx = ex + tx * 3
  const tipy = ey + ty * 3
  const bx = tipx - tx * head
  const by = tipy - ty * head
  const px = -ty * head * 0.42
  const py = tx * head * 0.42
  return (
    <g>
      <path d={`M${r1(sx)} ${r1(sy)}A${rad} ${rad} 0 1 ${ccw ? 0 : 1} ${r1(ex)} ${r1(ey)}`} fill="none" stroke={color} strokeWidth={width} />
      <path d={`M${r1(tipx)} ${r1(tipy)}L${r1(bx + px)} ${r1(by + py)}L${r1(bx - px)} ${r1(by - py)}Z`} fill={color} />
    </g>
  )
}

function Ground({ x1, x2, y, up = false }: { x1: number; x2: number; y: number; up?: boolean }) {
  const lines: ReactNode[] = []
  for (let x = x1 + 3; x <= x2; x += 5) lines.push(<line key={x} x1={x} y1={y} x2={x - 4.5} y2={up ? y - 6 : y + 6} stroke={C.hatch} strokeWidth={1.2} />)
  return (
    <g>
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={C.beam} strokeWidth={2} />
      {lines}
    </g>
  )
}

function Hinge({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={3.6} fill={C.surface} stroke={C.beam} strokeWidth={1.8} />
}

function Support({ s, X, span }: { s: FigureSupport; X: (x: number) => number; span: { left: number; right: number } }) {
  const x = X(s.x)
  const hy = BOTTOM + 3.6
  if (s.kind === 'fest')
    return (
      <g data-support="fest">
        <path d={`M${x} ${hy}L${x - 10} ${hy + 17}L${x + 10} ${hy + 17}Z`} fill={C.surface} stroke={C.beam} strokeWidth={1.8} strokeLinejoin="round" />
        <Ground x1={x - 15} x2={x + 15} y={hy + 17} />
        <Hinge x={x} y={hy} />
      </g>
    )
  if (s.kind === 'los')
    return (
      <g data-support="los">
        <path d={`M${x} ${hy}L${x - 10} ${hy + 15}L${x + 10} ${hy + 15}Z`} fill={C.surface} stroke={C.beam} strokeWidth={1.8} strokeLinejoin="round" />
        <line x1={x - 14} y1={hy + 15} x2={x + 14} y2={hy + 15} stroke={C.beam} strokeWidth={2} />
        <Ground x1={x - 16} x2={x + 16} y={hy + 21} />
        <Hinge x={x} y={hy} />
      </g>
    )
  if (s.kind !== 'einspannung') return null
  // Einspannung: Wand am Balkenende, Schraffur außen
  const side = s.side === 'left' ? -1 : 1
  const wx = s.side === 'left' ? span.left : span.right
  const lines: ReactNode[] = []
  for (let k = -21; k <= 24; k += 6) lines.push(<line key={k} x1={wx} y1={BEAM_Y + k} x2={wx + side * 7} y2={BEAM_Y + k + 7} stroke={C.hatch} strokeWidth={1.2} />)
  return (
    <g data-support="einspannung">
      <line x1={wx} y1={BEAM_Y - 24} x2={wx} y2={BEAM_Y + 24} stroke={C.beam} strokeWidth={2.2} />
      {lines}
    </g>
  )
}

// Als Funktion aufgerufen (nicht als Bauteil), damit die Beschriftungen gesammelt sind, bevor sie gezeichnet werden.
// bad: Bei dieser Last passiert der eingeblendete typische Fehler (rot)
function loadShape({ load, X, labels, bad = false }: { load: FigureLoad; X: (x: number) => number; labels: Label[]; bad?: boolean }): ReactNode {
  const color = bad ? C.bad : C.load
  const mark = bad ? 'true' : undefined
  if (load.kind === 'force') {
    const tipX = X(load.x)
    const tipY = TOP
    if (load.slope) {
      const len = 46
      const F = Math.hypot(load.fx, load.fy)
      const dx = load.fx / F
      const dy = -load.fy / F
      const tail = [tipX - dx * len, tipY - dy * len]
      // Steigungsdreieck am oberen Ende des Pfeils
      const k = 4.2
      const P = tail
      const Pp = [P[0] + dx * 5 * k, P[1] + dy * 5 * k]
      const Cc = [P[0], Pp[1]]
      labels.push({ x: (Cc[0] + Pp[0]) / 2, y: Cc[1] + 8, tex: String(load.slope.h), small: true })
      labels.push({ x: Cc[0] + (dx > 0 ? -7 : 7), y: (P[1] + Cc[1]) / 2, tex: String(load.slope.v), small: true })
      labels.push({ x: tail[0] + (dx > 0 ? -8 : 8), y: tail[1] - 6, tex: load.label, anchor: dx > 0 ? 'r' : 'l', bad })
      return (
        <g data-load="force" data-bad={mark}>
          <path d={`M${r1(P[0])} ${r1(P[1])}L${r1(Cc[0])} ${r1(Cc[1])}L${r1(Pp[0])} ${r1(Pp[1])}`} fill="none" stroke={C.muted} strokeWidth={1} />
          <Arrow x1={tail[0]} y1={tail[1]} x2={tipX} y2={tipY} color={color} />
        </g>
      )
    }
    labels.push({ x: tipX + 6, y: 24, tex: load.label, anchor: 'l', bad })
    // Kraft nach oben: Pfeil beginnt am Balken und zeigt nach oben
    return (
      <g data-load="force" data-up={load.fy > 0 ? 'true' : undefined} data-bad={mark}>
        {load.fy > 0 ? <Arrow x1={tipX} y1={tipY} x2={tipX} y2={20} color={color} /> : <Arrow x1={tipX} y1={20} x2={tipX} y2={tipY} color={color} />}
      </g>
    )
  }
  if (load.kind === 'moment') {
    const x = X(load.x)
    labels.push({ x: x + 17, y: BEAM_Y - 16, tex: load.label, anchor: 'l', bad })
    return (
      <g data-load="moment" data-bad={mark}>
        <Moment cx={x} cy={BEAM_Y} rad={14} ccw={load.ccw} color={color} />
      </g>
    )
  }
  const lineColor = bad ? C.bad : C.line
  const x1 = X(load.x1)
  const x2 = X(load.x2)
  const qmax = Math.max(load.q1, load.q2)
  const h = 34
  const topAt = (x: number) => {
    const t = (x - x1) / (x2 - x1)
    const q = load.q1 + (load.q2 - load.q1) * t
    return TOP - (h * q) / qmax
  }
  const n = Math.max(2, Math.round((x2 - x1) / 18))
  const arrows: ReactNode[] = []
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n
    const y = topAt(x)
    if (TOP - y < 7) continue
    arrows.push(<Arrow key={i} x1={x} y1={y} x2={x} y2={TOP} color={lineColor} head={5.5} width={1.2} />)
  }
  // Rechteck: Name über der Mitte; Dreieck: links neben dem hohen Ende (rechts davon stünde der Name einer Einzelkraft an
  // derselben Stelle, beide übereinander: Fehler vom 16.11.2026)
  if (load.q1 === load.q2) labels.push({ x: (x1 + x2) / 2, y: TOP - h - 9, tex: load.label, bad })
  else if (load.q1 > load.q2) labels.push({ x: x1 - 4, y: TOP - h - 9, tex: load.label, anchor: 'r', bad })
  else labels.push({ x: x2 - 4, y: TOP - h - 9, tex: load.label, anchor: 'r', bad })
  return (
    <g data-load="line" data-bad={mark}>
      <path d={`M${r1(x1)} ${r1(topAt(x1))}L${r1(x2)} ${r1(topAt(x2))}`} stroke={lineColor} strokeWidth={1.6} />
      <path d={`M${r1(x1)} ${r1(topAt(x1))}L${r1(x1)} ${TOP}M${r1(x2)} ${r1(topAt(x2))}L${r1(x2)} ${TOP}`} stroke={lineColor} strokeWidth={1} />
      {arrows}
    </g>
  )
}

// bad: Diese Lagerkraft käme mit dem eingeblendeten typischen Fehler anders heraus (rot)
function reaction({ re, X, span, labels, bad = false }: { re: FigureReaction; X: (x: number) => number; span: { left: number; right: number }; labels: Label[]; bad?: boolean }): ReactNode {
  const x = X(re.x)
  const nearRight = x > span.right - 40
  const color = bad ? C.bad : C.unknown
  const mark = bad ? 'true' : undefined
  if (re.dir === 'y') {
    labels.push({ x: nearRight ? x - 7 : x + 7, y: BOTTOM + 30, tex: re.label, anchor: nearRight ? 'r' : 'l', unknown: true, bad })
    return (
      <g data-reaction="y" data-bad={mark}>
        <Arrow x1={x} y1={BOTTOM + 40} x2={x} y2={BOTTOM + 1} color={color} />
      </g>
    )
  }
  if (re.dir === 'x') {
    // nach rechts: am rechten Ende vom Punkt weg, sonst auf den Punkt zu
    const atRight = Math.abs(x - span.right) < 1
    const [x1, x2] = atRight ? [x + 3, x + 34] : [x - 34, x - 3]
    // Name unter dem Pfeil (über dem Balken stehen die Lasten)
    labels.push({ x: (x1 + x2) / 2, y: BOTTOM + 13, tex: re.label, unknown: true, bad })
    return (
      <g data-reaction="x" data-bad={mark}>
        <Arrow x1={x1} y1={BEAM_Y} x2={x2} y2={BEAM_Y} color={color} />
      </g>
    )
  }
  labels.push({ x, y: BEAM_Y - 30, tex: re.label, anchor: nearRight ? 'r' : x < span.left + 40 ? 'l' : 'c', unknown: true, bad })
  return (
    <g data-reaction="m" data-bad={mark}>
      <Moment cx={x} cy={BEAM_Y} rad={17} ccw color={color} />
    </g>
  )
}

const meterText = (d: number) => `${(Math.round(d * 100) / 100).toString().replace('.', ',')} m`

type Props = { figure: Figure; label?: string }

// Balken (Stufen 1 bis 3) oder ebenes Tragwerk (ab Stufe 4, PlanarFigure.tsx); mit typischem Fehler darunter der Knopf
// „Typischen Fehler zeigen“ und, eingeblendet, die Erklärung
export function StaticsFigure({ figure, label }: Props) {
  // gilt nur für dieses Bild: Bei einer neuen Aufgabe ist der Fehler wieder ausgeblendet
  const [shownFor, setShownFor] = useState<Figure | null>(null)
  const mistake = figure.mistake
  const shown = mistake !== undefined && shownFor === figure
  const bad: Highlight = shown ? { names: new Set(mistake.values.map((v) => v.name)), load: mistake.load } : null
  const picture = figure.kind === 'planar' ? <PlanarStatics figure={figure} label={label} bad={bad} /> : <BeamStatics figure={figure} label={label} bad={bad} />
  if (!mistake) return picture
  return (
    <div className="space-y-2">
      {picture}
      <button
        type="button"
        aria-pressed={shown}
        onClick={() => setShownFor(shown ? null : figure)}
        className={`inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 font-medium shadow-[0_3px_0_var(--color-zinc-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-zinc-300)] ${shown ? 'border-red-400 text-red-700' : 'border-zinc-300'}`}
      >
        {shown ? 'Fehler ausblenden' : 'Typischen Fehler zeigen'}
      </button>
      {shown && (
        <div data-testid="mistake-caption">
          <RichText text={mistake.caption} className="text-sm text-zinc-700 text-pretty" />
        </div>
      )}
    </div>
  )
}

function BeamStatics({ figure, label, bad }: { figure: BeamFigure; label?: string; bad: Highlight }) {
  const span = figure.beam.x2 - figure.beam.x1
  const left = 52
  const right = W - 52
  const s = (right - left) / span
  const X = (x: number) => left + s * (x - figure.beam.x1)
  const labels: Label[] = []
  const shapes: ReactNode[] = []
  figure.loads.forEach((l, i) => shapes.push(<g key={`l${i}`}>{loadShape({ load: l, X, labels, bad: bad?.load === i })}</g>))
  const ends = { left, right }
  // Namen der Punkte unter dem Balken: ohne Lagerkräfte nach außen, mit ihnen auf die Seite ohne waagrechten Pfeil
  const withReactions = (figure.reactions ?? []).length > 0
  for (const p of figure.points) {
    const x = X(p.x)
    const atRight = Math.abs(x - right) < 1
    const toRight = withReactions ? !atRight : atRight
    const gap = withReactions ? 22 : 14
    labels.push({ x: toRight ? x + gap : x - gap, y: BEAM_Y + 13, tex: p.name, anchor: 'c' })
  }
  const reactions = (figure.reactions ?? []).map((re, i) => <g key={`r${i}`}>{reaction({ re, X, span: ends, labels, bad: bad?.names.has(re.label) ?? false })}</g>)
  const dims = figure.dims.map(X)
  return (
    // höchstens 440 px breit: Die Namen haben feste Schriftgröße und würden im großen Bild winzig
    <figure className="relative mx-auto w-full max-w-[440px]" data-testid="statics" data-mistake={bad ? 'on' : undefined} aria-label={label ?? 'Bild des Tragwerks'}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" aria-hidden>
        <line x1={left} y1={BEAM_Y} x2={right} y2={BEAM_Y} stroke={C.beam} strokeWidth={7} />
        {figure.supports.map((sup, i) => (
          <Support key={i} s={sup} X={X} span={ends} />
        ))}
        {shapes}
        {reactions}
        {/* Maßkette */}
        <line x1={dims[0]} y1={DIM_Y} x2={dims[dims.length - 1]} y2={DIM_Y} stroke={C.muted} strokeWidth={1} />
        {dims.map((x, i) => (
          <g key={i}>
            <line x1={x - 3} y1={DIM_Y + 3} x2={x + 3} y2={DIM_Y - 3} stroke={C.muted} strokeWidth={1} />
            <line x1={x} y1={DIM_Y - 8} x2={x} y2={DIM_Y + 4} stroke={C.muted} strokeWidth={0.8} strokeDasharray="2 2" />
          </g>
        ))}
        {dims.slice(1).map((x, i) => (
          <text key={i} x={(x + dims[i]) / 2} y={DIM_Y - 5} textAnchor="middle" fontSize={x - dims[i] < 30 ? 9 : 11} fill={C.muted}>
            {meterText(figure.dims[i + 1] - figure.dims[i])}
          </text>
        ))}
        {/* Achsenkreuz mit Drehsinn */}
        <g>
          <Arrow x1={10} y1={H - 10} x2={36} y2={H - 10} color={C.muted} head={6} width={1.3} />
          <Arrow x1={10} y1={H - 10} x2={10} y2={H - 36} color={C.muted} head={6} width={1.3} />
          <Moment cx={25} cy={H - 25} rad={6} ccw color={C.muted} width={1.2} />
          <text x={40} y={H - 6} fontSize={12} fontStyle="italic" fill={C.muted}>x</text>
          <text x={6} y={H - 40} fontSize={12} fontStyle="italic" fill={C.muted}>y</text>
        </g>
      </svg>
      {labels.map((l, i) => (
        <span
          key={i}
          className={`pointer-events-none absolute whitespace-nowrap leading-none ${l.small ? 'text-[0.7rem]' : 'text-[0.85rem]'}`}
          style={{
            // Lichthof in der Farbe des Grunds, damit Namen über Pfeilen lesbar bleiben
            textShadow: HALO,
            left: `${(l.x / W) * 100}%`,
            top: `${(l.y / H) * 100}%`,
            transform: l.anchor === 'l' ? 'translate(0,-50%)' : l.anchor === 'r' ? 'translate(-100%,-50%)' : 'translate(-50%,-50%)',
            color: l.bad ? C.bad : l.unknown ? C.unknown : l.small ? C.muted : C.load,
          }}
        >
          <Formula tex={l.tex} />
        </span>
      ))}
    </figure>
  )
}
