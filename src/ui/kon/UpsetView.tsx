import { useState } from 'react'
import type { Block, UmFigure } from '../../engine/kon/umFigures.ts'
import { flowEnds } from '../../engine/kon/umFigures.ts'
import { strain } from '../../engine/kon/forming.ts'
import { phiNumber } from '../../engine/kon/format.ts'
import { UPSET_PLAY, barrel, idealRadius } from '../../engine/kon/umShapes.ts'
import { RichText } from '../RichText.tsx'
import { EDGE, PART, TEXT } from './bendStyle.ts'
import { K, round } from './shapes.tsx'

// Stauchen, Quader und Fließkurve (M15 Schritt 8): vorher und nachher im selben Maßstab, dazu Stauchen zum Anfassen mit gleichem Volumen, mit und
// ohne Reibung an den Platten.

const comma = (x: number) => String(x).replace('.', ',')

// Zylinder von vorn mit Deckfläche; end und middle: Halbmesser an den Enden und in der Mitte
function Cylinder({ cx, base, h, end, middle }: { cx: number; base: number; h: number; end: number; middle: number }) {
  const ry = round(end * 0.2)
  const [x0, x1, top] = [round(cx - end), round(cx + end), round(base - h)]
  // quadratische Kurve: Scheitel in der Mitte genau bei middle
  const out = round(2 * middle - end)
  return (
    <g>
      <path d={`M${x0} ${top}Q${round(cx - out)} ${round(base - h / 2)} ${x0} ${base}A${round(end)} ${ry} 0 0 0 ${x1} ${base}Q${round(cx + out)} ${round(base - h / 2)} ${x1} ${top}Z`} {...PART} />
      <ellipse cx={cx} cy={top} rx={round(end)} ry={ry} fill={K.table} {...EDGE} />
    </g>
  )
}
// Maßlinie senkrecht mit Text daneben
function Height({ x, y0, y1, text, side }: { x: number; y0: number; y1: number; text: string; side: 'left' | 'right' }) {
  return (
    <g>
      <path d={`M${x} ${y0}V${y1}M${x - 4} ${y0}h8M${x - 4} ${y1}h8`} stroke={K.a} strokeWidth={1.6} />
      <text x={side === 'left' ? x - 7 : x + 7} y={(y0 + y1) / 2 + 4} fontSize={12.5} textAnchor={side === 'left' ? 'end' : 'start'} className={TEXT}>
        {text}
      </text>
    </g>
  )
}
const Change = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y}h16m-6 -5l6 5l-6 5`} fill="none" stroke={K.line} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

export function UpsetView({ figure, label }: { figure: Extract<UmFigure, { kind: 'upset' }>; label: string }) {
  const { d0, h0, h1, d1 } = figure
  const scale = Math.min(112 / h0, 106 / d1)
  const [r0, r1] = [(d0 * scale) / 2, (d1 * scale) / 2]
  const base = 146
  return (
    <svg viewBox="0 0 376 186" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-upset">
      <Cylinder cx={112} base={base} h={h0 * scale} end={r0} middle={r0} />
      <Height x={round(112 - r0 - 12)} y0={round(base - h0 * scale)} y1={base} text={`${comma(h0)} mm`} side="left" />
      <text x={112} y={180} fontSize={12.5} textAnchor="middle" className={TEXT}>
        Ø {comma(d0)} mm
      </text>
      <Change x={round((112 + r0 + 262 - r1) / 2 - 8)} y={118} />
      <Cylinder cx={262} base={base} h={h1 * scale} end={r1} middle={r1} />
      <Height x={round(262 + r1 + 8)} y0={round(base - h1 * scale)} y1={base} text={`${comma(h1)} mm`} side="right" />
      <text x={262} y={180} fontSize={12.5} textAnchor="middle" className={TEXT}>
        Ø ? mm
      </text>
    </svg>
  )
}

const PX = 1.7
export function UpsetPlay({ label }: { label: string }) {
  const [h, setH] = useState<number>(UPSET_PLAY.h)
  const [friction, setFriction] = useState(false)
  const { end, middle } = barrel(h, friction)
  const phi = strain(UPSET_PLAY.h, h)
  const d = Math.round(20 * idealRadius(h)) / 10
  const grow = Math.round((idealRadius(h) / (UPSET_PLAY.d / 2)) ** 2 * 100) / 100
  const [cx, base] = [160, 138]
  const top = round(base - h * PX)
  return (
    <div className="space-y-3" data-testid="upset-play" data-height={h} data-diameter={d} data-friction={friction}>
      <svg viewBox="0 0 320 176" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label}>
        <path d={`M${cx - UPSET_PLAY.d * (PX / 2)} ${base}V${base - UPSET_PLAY.h * PX}h${UPSET_PLAY.d * PX}V${base}`} fill="none" stroke={K.b} strokeWidth={1.4} strokeDasharray="5 4" />
        <Cylinder cx={cx} base={base - 6} h={h * PX - 12} end={end * PX} middle={middle * PX} />
        <rect x={52} y={base} width={216} height={14} fill={K.box} {...EDGE} />
        <rect x={52} y={top - 14} width={216} height={14} fill={K.box} {...EDGE} />
        <path d={`M34 ${top - 12}v18m-5 -6l5 6l5 -6M34 ${base + 12}v-18m-5 6l5 -6l5 6`} fill="none" stroke={K.a} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <text x={cx} y={170} fontSize={12} textAnchor="middle" className={TEXT}>
          gestrichelt: vorher
        </text>
      </svg>
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        {[
          ['Höhe', `${h} mm`],
          [friction ? 'Fläche (Mittel)' : 'Fläche', `${comma(grow)}-fach`],
          ['Volumen', '100 %'],
        ].map(([name, text]) => (
          <div key={name} className="rounded-xl bg-surface px-1 py-1.5">
            <p className="text-zinc-600">{name}</p>
            <p className="font-semibold whitespace-nowrap tabular-nums">{text}</p>
          </div>
        ))}
      </div>
      <label className="relative z-10 block text-sm text-zinc-700">
        Höhe nach dem Stauchen
        <input type="range" min={UPSET_PLAY.min} max={UPSET_PLAY.h} step={5} value={h} aria-valuetext={`${h} Millimeter`} data-testid="upset-height" onChange={(e) => setH(Number(e.target.value))} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
      </label>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Reibung an den Platten">
        {[false, true].map((on) => (
          <button key={String(on)} type="button" aria-pressed={friction === on} onClick={() => setFriction(on)} className={`min-h-11 rounded-xl border px-2 text-sm font-medium ${friction === on ? 'border-accent-700 bg-accent-700 text-on-accent' : 'border-zinc-300 bg-surface hover:border-accent-600'}`}>
            {on ? 'Mit Reibung' : 'Ohne Reibung'}
          </button>
        ))}
      </div>
      <div className="min-h-28 rounded-xl border-l-4 border-accent-600 bg-surface px-3 py-2 sm:min-h-24" aria-live="polite" data-testid="upset-text">
        <div className="font-semibold">
          <RichText inline text={`Umformgrad der Höhe: $\\varphi_h = ${phiNumber(phi)}$`} />
        </div>
        <p className="text-sm text-pretty text-zinc-700">
          {h === UPSET_PLAY.h
            ? 'Schieb den Regler: Das Teil wird niedriger, und der Werkstoff weicht zur Seite aus.'
            : friction
              ? 'Die Reibung hält die Stirnflächen fest. Der Werkstoff weicht in der Mitte aus, es entsteht ein Bauch.'
              : `Die Fläche ist ${comma(grow)}-mal so groß geworden, die Höhe ebenso viel kleiner. Es ist nichts dazugekommen und nichts verloren gegangen.`}
        </p>
      </div>
    </div>
  )
}

// Quader schräg von oben: Länge nach rechts, Höhe nach oben, Breite nach hinten (halb so lang gezeichnet)
function Cuboid({ x, y, block, scale }: { x: number; y: number; block: Block; scale: number }) {
  const [h, b, l] = block.map((v) => v * scale)
  const [dx, dy] = [round(b * 0.42), round(b * 0.32)]
  const [r, t] = [round(x + l), round(y - h)]
  return (
    <g>
      <path d={`M${x} ${t}l${dx} ${-dy}H${round(r + dx)}L${r} ${t}Z`} fill={K.table} {...EDGE} />
      <path d={`M${r} ${y}l${dx} ${-dy}V${round(t - dy)}L${r} ${t}Z`} fill={K.box} fillOpacity={0.55} {...EDGE} />
      <rect x={x} y={t} width={round(l)} height={round(h)} {...PART} />
    </g>
  )
}
export function BlockView({ before, after, label }: { before: Block; after: Block; label: string }) {
  const scale = 190 / Math.max(before[2], after[2])
  const row = (block: Block, y: number, known: boolean) => {
    const [h, b, l] = block.map((v) => v * scale)
    const x = 66
    return (
      <g key={y}>
        <Cuboid x={x} y={y} block={block} scale={scale} />
        <Height x={x - 9} y0={round(y - h)} y1={y} text={`${comma(block[0])} mm`} side="left" />
        <text x={round(x + l + b * 0.21 + 9)} y={round(y - b * 0.16 + 12)} fontSize={12.5} className={TEXT}>
          {comma(block[1])} mm
        </text>
        <text x={round(x + l / 2)} y={y + 16} fontSize={12.5} textAnchor="middle" className={TEXT}>
          {known ? `${comma(block[2])} mm` : 'Länge ?'}
        </text>
      </g>
    )
  }
  const tall = before[0] * scale + before[1] * scale * 0.32
  const flat = after[0] * scale + after[1] * scale * 0.32
  const [y1, y2] = [round(tall + 8), round(tall + flat + 54)]
  return (
    <svg viewBox={`0 0 340 ${round(y2 + 24)}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-block">
      {row(before, y1, true)}
      {row(after, y2, false)}
    </svg>
  )
}

// Fließkurve: Fließspannung über dem Umformgrad (Beispielwerte)
export function FlowCurveView({ figure, label }: { figure: Extract<UmFigure, { kind: 'flowcurve' }>; label: string }) {
  const { metal, phi, mean } = figure
  const [k0, k1] = flowEnds(figure)
  const [X0, X1, Y0, Y1] = [52, 316, 168, 22]
  const endX = Math.min(1.1, Math.max(0.6, phi * 1.3))
  const most = (metal.k0 + metal.rise * Math.sqrt(endX)) * 1.12
  const px = (v: number) => round(X0 + ((X1 - X0) * v) / endX)
  const py = (k: number) => round(Y0 - ((Y0 - Y1) * k) / most)
  const curve = Array.from({ length: 41 }, (_, i) => (endX * i) / 40).map((v) => `${px(v)} ${py(metal.k0 + metal.rise * Math.sqrt(v))}`)
  const km = (k0 + k1) / 2
  return (
    <svg viewBox="0 0 330 206" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label} data-testid="kon-flow">
      <path d={`M${X0} ${Y1 - 8}V${Y0}H${X1 + 6}M${X0 - 4} ${Y1 - 2}l4 -7l4 7M${X1} ${Y0 - 4}l7 4l-7 4`} fill="none" stroke={K.line} strokeWidth={1.4} />
      <path d={`M${px(phi)} ${Y0}V${py(k1)}H${X0}`} fill="none" stroke={K.line} strokeWidth={1} strokeDasharray="4 3" />
      {mean && <rect x={X0} y={py(km)} width={round(px(phi) - X0)} height={round(Y0 - py(km))} fill={K.b} fillOpacity={0.18} />}
      {mean && <path d={`M${X0} ${py(km)}H${px(phi)}`} stroke={K.b} strokeWidth={2} />}
      <path d={`M${curve.join('L')}`} fill="none" stroke={K.a} strokeWidth={2.6} strokeLinejoin="round" />
      {[[0, k0], [phi, k1]].map(([v, k]) => (
        <circle key={v} cx={px(v)} cy={py(k)} r={3.8} fill={K.a} />
      ))}
      {[k0, k1, ...(mean ? [km] : [])].map((k) => (
        <text key={k} x={X0 - 6} y={py(k) + 4} fontSize={12} textAnchor="end" className={TEXT}>
          {comma(k)}
        </text>
      ))}
      <text x={X0 + 8} y={14} fontSize={12} className={TEXT}>
        Fließspannung in N/mm²
      </text>
      <text x={px(phi)} y={Y0 + 15} fontSize={12} textAnchor="middle" className={TEXT}>
        {comma(phi)}
      </text>
      <text x={X0} y={Y0 + 15} fontSize={12} textAnchor="middle" className={TEXT}>
        0
      </text>
      <text x={X1 + 8} y={Y0 + 32} fontSize={12} textAnchor="end" className={TEXT}>
        Umformgrad (Betrag)
      </text>
    </svg>
  )
}
