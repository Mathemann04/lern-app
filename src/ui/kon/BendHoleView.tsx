import { useEffect, useRef, useState } from 'react'
import { HOLE_PLAY_BEND } from '../../engine/kon/bendFigures.ts'
import { sheetOutline } from '../../engine/kon/bendShape.ts'
import { holeStretch } from '../../engine/kon/bending.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { SpotMark } from '../guided/SpotTap.tsx'
import { SHEET, TEXT } from './bendStyle.ts'
import { K, pathOf, round } from './shapes.tsx'

// Loch neben der Biegekante (M15 Schritt 5): Winkel im Schnitt mit Abstand x, Teil mit drei Maßen und zum Anfassen. Ob das Loch rund bleibt,
// rechnet engine/kon/bending.ts (holeStretch, nur eine Richtung). Innenfläche des senkrechten Schenkels auf x = 0, Oberseite des Blechs auf y = 0.

const comma = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',')

// Maßlinie mit Pfeilen außen oder innen, waagerecht
function Dim({ from, to, y, text, below = false }: { from: number; to: number; y: number; text: string; below?: boolean }) {
  const tight = to - from < 20
  const tip = (x: number, dir: 1 | -1) => <path d={`M${round(x)} ${y}l${-7 * dir} -2.6v5.2Z`} fill={K.line} />
  return (
    <g>
      <path d={`M${round(from - (tight ? 12 : 0))} ${y}H${round(to + (tight ? 12 : 0))}`} stroke={K.line} strokeWidth={1} />
      {tip(from, tight ? 1 : -1)}
      {tip(to, tight ? -1 : 1)}
      <text x={round((from + to) / 2)} y={below ? y + 14 : y - 5} fontSize={12.5} textAnchor="middle" className={TEXT}>
        {text}
      </text>
    </g>
  )
}

export function BendHoleView({ s, r, d, x, dims, label }: { s: number; r: number; d: number; x: number; dims: boolean; label: string }) {
  const scale = Math.min(150 / (x + d + s + 6), 14)
  const [S, R, X, D] = [Math.max(7, s * scale), r * scale, x * scale, d * scale]
  const right = X + D + Math.max(20, 6 * scale)
  const top = -Math.max(74, R + 34)
  const outline = sheetOutline(
    [
      [-S / 2, top],
      [-S / 2, S / 2],
      [X, S / 2],
    ],
    S,
    // liegt das Loch schon im Bogen, wird nur der Bogen kleiner gezeichnet
    Math.min(R, X - 1),
  )
  const left = -S - 58
  return (
    <svg viewBox={`${round(left)} ${round(top - 6)} ${round(right - left + 12)} ${round(S - top + 60)}`} className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={label} data-testid="bend-hole">
      <path d={pathOf(outline)} {...SHEET} />
      <rect x={round(X + D)} y={0} width={round(right - X - D)} height={round(S)} {...SHEET} />
      <path d={`M${round(X + D / 2)} -14V${round(S + 10)}`} stroke={K.line} strokeWidth={0.9} strokeDasharray="7 3 2 3" />
      {/* Abstand x: Innenfläche des Schenkels bis Lochrand */}
      <path d={`M0 ${round(-R - 4)}V${round(-R - 26)}M${round(X)} -4V${round(-R - 26)}`} stroke={K.b} strokeWidth={0.9} />
      <Dim from={0} to={X} y={round(-R - 22)} text={dims ? comma(x) : 'x'} />
      <path d={`M${round(X)} ${round(S + 3)}v24M${round(X + D)} ${round(S + 3)}v24`} stroke={K.line} strokeWidth={0.7} />
      <Dim from={X} to={X + D} y={round(S + 22)} text={dims ? `⌀ ${comma(d)}` : 'd'} below />
      {/* Dicke und Innenradius */}
      <path d={`M${round(-S)} ${round(top + 18)}h-14M0 ${round(top + 18)}h14M${round(-S)} ${round(top + 18)}l-6 -2.4v4.8ZM0 ${round(top + 18)}l6 -2.4v4.8Z`} stroke={K.line} strokeWidth={0.9} fill={K.line} />
      <text x={round(-S - 17)} y={round(top + 22)} fontSize={12.5} textAnchor="end" className={TEXT}>
        {dims ? comma(s) : 's₀'}
      </text>
      <path d={`M${round(R * 0.29)} ${round(-R * 0.29)}L${round(-S - 12)} ${round(S + 12)}`} stroke={K.line} strokeWidth={0.8} />
      <text x={round(-S - 14)} y={round(S + 18)} fontSize={12.5} textAnchor="end" className={TEXT}>
        {dims ? `R ${comma(r)}` : 'rᵢ'}
      </text>
    </svg>
  )
}

// ---------------------------------------------------------------- Teil mit Stufe, Loch und Schenkel

export function BendPartView({ s, r, y, x, b, label }: { s: number; r: number; y: number; x: number; b: number; label: string }) {
  const scale = Math.min(9, 84 / Math.max(b, 10), 110 / (x + r + 8))
  const [S, R, X] = [Math.max(6, s * scale), r * scale, x * scale]
  const [Y, B] = [Math.max(3, y * scale), b * scale]
  const D = 18
  // Koordinaten: Innenfläche des rechten Schenkels auf x = 0, Oberseite des waagerechten Stücks auf y = 0
  const step = -(X + D + 24)
  const start = step - 60
  const slope = Math.max(8, S)
  const stepped = sheetOutline(
    [
      [start, S / 2 + Y],
      [step - slope, S / 2 + Y],
      [step, S / 2],
      [-X - D, S / 2],
    ],
    S,
    2,
  )
  const leg = sheetOutline(
    [
      [-X, S / 2],
      [S / 2, S / 2],
      [S / 2, S - B],
    ],
    S,
    Math.min(R, X - 1, B - S - 1),
  )
  const top = Math.min(S - B, -30)
  const bottom = S + Y
  return (
    <svg viewBox={`${round(start - 34)} ${round(top - 24)} ${round(S - start + 84)} ${round(bottom - top + 62)}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="bend-part">
      <path d={pathOf(stepped)} {...SHEET} />
      <path d={pathOf(leg)} {...SHEET} />
      {/* 2: Abstand des Lochs */}
      <path d={`M0 ${round(-R - 2)}V${round(-R - 16)}M${round(-X)} -3V${round(-R - 16)}`} stroke={K.b} strokeWidth={0.9} />
      <Dim from={-X} to={0} y={round(-R - 12)} text={comma(x)} />
      <SpotMark x={round(-X / 2 - (X < 40 ? 40 : 28))} y={round(-R - 17)} spot="2" />
      {/* 3: Schenkel, außen gemessen */}
      <path d={`M${round(S + 3)} ${round(S - B)}h20M${round(S + 3)} ${round(S)}h20M${round(S + 18)} ${round(S - B)}V${round(S)}`} stroke={K.line} strokeWidth={0.9} />
      <text x={round(S + 24)} y={round(S - B / 2) + 4} fontSize={12.5} className={TEXT}>
        {comma(b)}
      </text>
      <SpotMark x={round(S + 32)} y={round(S - B / 2 - 18)} spot="3" />
      {/* 1: Stufe, von Oberseite zu Oberseite */}
      <path d={`M${round(start - 20)} ${round(Y)}H${round(start - 3)}M${round(start - 20)} 0H${round(step - 6)}M${round(start - 14)} -12V0M${round(start - 14)} ${round(Y)}v12`} stroke={K.line} strokeWidth={0.8} />
      <path d={`M${round(start - 14)} 0l-2.4 -6h4.8ZM${round(start - 14)} ${round(Y)}l-2.4 6h4.8Z`} fill={K.line} />
      <text x={round(start - 14)} y={-16} fontSize={12.5} textAnchor="middle" className={TEXT}>
        {comma(y)}
      </text>
      <SpotMark x={round(start + 16)} y={-19} spot="1" />
    </svg>
  )
}

// ---------------------------------------------------------------- Loch zum Anfassen

const PX = 5.4
const RUN_MS = 1500

export function BendHolePlay({ x: start, label }: { x: number; label: string }) {
  const { s, r, d, min, max } = HOLE_PLAY_BEND
  const [x, setX] = useState<number>(start)
  // p: 0 flach, 1 gebogen
  const [run, setRun] = useState<{ p: number; going: boolean }>({ p: 0, going: false })
  const frame = useRef<number | null>(null)
  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }
  useEffect(() => stop, [])
  const stretch = holeStretch(x, r, s)
  const done = run.p >= 1
  const verdict = !done ? 'offen' : stretch === 0 ? 'rund' : 'oval'

  function change(value: number) {
    stop()
    setX(value)
    setRun({ p: 0, going: false })
  }
  function bend() {
    if (run.going) return
    if (reducedMotion()) return setRun({ p: 1, going: false })
    const began = performance.now()
    const tick = (time: number) => {
      const p = Math.min(1, (time - began) / RUN_MS)
      setRun({ p, going: p < 1 })
      frame.current = p < 1 ? requestAnimationFrame(tick) : null
    }
    setRun({ p: 0, going: true })
    frame.current = requestAnimationFrame(tick)
  }

  // Blick schräg von oben: waagerechter Schenkel als Fläche, der andere klappt hoch
  const W = 30 * PX
  const DEPTH = 92
  const angle = (run.p * Math.PI) / 2
  const up = 62
  const tip = { x: -Math.cos(angle) * up - 4 * run.p, y: -Math.sin(angle) * up }
  const hx = (r + x + d / 2) * PX * 0.92
  const rx = (d / 2) * PX * (1 + 0.55 * stretch * run.p)
  const shift = (d / 2) * PX * 0.55 * stretch * run.p
  const zone = r * PX
  const skew = 26
  const at = (px: number, depth: number) => `${round(px + (skew * depth) / DEPTH)} ${round(-depth * 0.62)}`
  return (
    <div className="space-y-3" data-testid="bend-hole-play" data-distance={x} data-verdict={verdict} data-running={run.going}>
      <p className="px-1 text-lg font-semibold">Bleibt das Loch rund?</p>
      <div className="gap-4 space-y-3 sm:grid sm:grid-cols-2 sm:items-center sm:space-y-0">
        <svg viewBox="-76 -132 272 146" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={label}>
          {/* waagerechter Schenkel */}
          <path d={`M${at(0, 0)}L${at(W, 0)}L${at(W, DEPTH)}L${at(0, DEPTH)}Z`} {...SHEET} />
          <path d={`M${at(0, 0)}L${at(zone, 0)}L${at(zone, DEPTH)}L${at(0, DEPTH)}Z`} fill={K.b} opacity={0.35} />
          <ellipse cx={round(hx - shift + (skew * 0.5))} cy={round(-DEPTH * 0.31)} rx={round(rx)} ry={round((d / 2) * PX * 0.72 * (1 - 0.12 * stretch * run.p))} fill="var(--surface)" stroke={verdict === 'oval' ? 'var(--color-red-600)' : K.line} strokeWidth={verdict === 'oval' ? 2.4 : 1.4} />
          {/* hochklappender Schenkel */}
          <path d={`M${at(0, 0)}L${at(0, DEPTH)}L${round(tip.x + skew)} ${round(tip.y - DEPTH * 0.62)}L${round(tip.x)} ${round(tip.y)}Z`} {...SHEET} fillOpacity={0.92} />
          <path d={`M${at(0, 0)}L${at(0, DEPTH)}`} stroke={K.b} strokeWidth={2} strokeDasharray="5 3" />
        </svg>
        <div className="space-y-3">
          <p className="text-sm text-zinc-700">
            Blech {s} mm dick, Innenradius {r} mm, Loch {d} mm. Orange: Hier wird gebogen.
          </p>
          <label className="relative z-10 block text-sm text-zinc-700">
            <span className="flex justify-between gap-2">
              Abstand des Lochrands
              <span className="whitespace-nowrap tabular-nums">{x} mm</span>
            </span>
            <input type="range" min={min} max={max} step={1} value={x} aria-valuetext={`${x} Millimeter`} data-testid="bend-hole-distance" onChange={(e) => change(Number(e.target.value))} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
          </label>
          <button type="button" className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60" onClick={bend} disabled={run.going}>
            Biegen
          </button>
          <div className={`min-h-24 rounded-xl border-l-4 px-3 py-2 ${verdict === 'offen' ? 'border-zinc-400 bg-surface' : verdict === 'rund' ? 'border-green-700 bg-green-50' : 'border-red-700 bg-red-50'}`} aria-live="polite" data-testid="bend-hole-verdict">
            <p className="font-semibold text-pretty">{verdict === 'offen' ? 'Gemessen wird von der Innenfläche des hochgebogenen Schenkels bis zum Lochrand.' : verdict === 'rund' ? 'Das Loch bleibt rund.' : 'Das Loch wird oval gezogen.'}</p>
            <p className="text-sm text-pretty text-zinc-700">
              {verdict === 'offen' ? 'Stell den Abstand ein und biege.' : verdict === 'rund' ? 'So weit weg verformt sich das Blech nicht mehr.' : `Neben dem Bogen wird das Blech mitgedehnt${stretch < 0.35 ? '. Es fehlt nur noch wenig Abstand' : ''}.`}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
