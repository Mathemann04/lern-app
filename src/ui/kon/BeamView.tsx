import { useEffect, useRef, useState } from 'react'
import { type Beam, type BeamId, type Bow, HOT_AT, type Seam, type WeldSide, bowAt, stageAt, stageById } from '../../engine/kon/welding.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { EDGE, TEXT } from './bendStyle.ts'
import { K, round } from './shapes.tsx'

// Träger von der Seite mit Schweißnaht (M15 Schritt 6): gerade, gebogen oder wellig, und der Verzug als Ablauf. Die Krümmung ist stark
// übertrieben; ihren Verlauf rechnet engine/kon/welding.ts (bowAt).

const [W, HALF, SAG] = [240, 104, 17]
const HEIGHT: Readonly<Record<BeamId, number>> = { flach: 13, rohr: 22, kasten: 22, traeger: 26, schiene: 24 }
// Durchbiegung an der Stelle u (−1 bis 1); bend 1: Enden nach unten, −1: Enden nach oben
type Curve = (u: number) => number
const bent = (bend: number): Curve => (u) => bend * SAG * (u * u - 0.4)
const wavy: Curve = (u) => 8 * Math.sin(2.5 * Math.PI * u)
const curveOf = (bow: Bow): Curve => (bow === 'welle' ? wavy : bent(bow === 'ab' ? 1 : bow === 'auf' ? -1 : 0))

const US = Array.from({ length: 41 }, (_, i) => -1 + i / 20)
// Band zwischen zwei Abständen von der Mittellinie, auch nur ein Stück (from bis to)
function band(curve: Curve, top: number, bottom: number, from = -1, to = 1): string {
  const us = [from, ...US.filter((u) => u > from && u < to), to]
  const at = (u: number, d: number) => `${round(W / 2 + HALF * u)} ${round(curve(u) + d)}`
  return `M${us.map((u) => at(u, top)).join('L')}L${[...us].reverse().map((u) => at(u, bottom)).join('L')}Z`
}
const line = (curve: Curve, d: number) => `M${US.map((u) => `${round(W / 2 + HALF * u)} ${round(curve(u) + d)}`).join('L')}`

function Body({ beam, curve }: { beam: BeamId; curve: Curve }) {
  const h = HEIGHT[beam] / 2
  const thin = { stroke: K.line, strokeWidth: 0.9, fill: 'none' }
  return (
    <>
      <path d={band(curve, -h, h)} fill={K.metal} {...EDGE} />
      {beam === 'rohr' && <path d={line(curve, 0)} {...thin} strokeDasharray="9 3 2 3" />}
      {beam === 'kasten' && <path d={`${line(curve, -h + 3.5)}${line(curve, h - 3.5)}`} {...thin} />}
      {beam === 'traeger' && (
        <>
          <path d={band(curve, -h + 5, h - 5)} fill={K.table} {...EDGE} />
        </>
      )}
      {beam === 'schiene' && (
        <>
          <path d={band(curve, -h, -h + 9)} fill={K.box} {...EDGE} />
          <path d={line(curve, h - 5)} {...thin} />
        </>
      )}
    </>
  )
}
// Naht als schmales Band auf der Ober- oder Unterseite; heat: 1 rot glühend, 0 kalt
function SeamBand({ beam, curve, side, to = 1, heat = 0 }: { beam: BeamId; curve: Curve; side: WeldSide; to?: number; heat?: number }) {
  const h = HEIGHT[beam] / 2
  const [a, b] = side === 'oben' ? [-h - 6, -h + 0.5] : [h - 0.5, h + 6]
  const end = Math.max(-0.88, 0.92 * to)
  const ripples = US.filter((u) => u > -0.88 && u < end).map((u) => `M${round(W / 2 + HALF * u)} ${round(curve(u) + a)}V${round(curve(u) + b)}`)
  return (
    <g data-seam={side}>
      <path d={band(curve, a, b, -0.92, end)} fill={K.weld} stroke={K.line} strokeWidth={0.9} />
      {heat > 0 && <path d={band(curve, a, b, -0.92, end)} fill={K.melt} opacity={round(heat)} />}
      <path d={ripples.join('')} stroke={K.line} strokeWidth={0.7} opacity={0.6} />
    </g>
  )
}

export function BeamView({ beam, seam, bow, label }: { beam: Beam; seam: Seam; bow: Bow; label: string }) {
  const curve = curveOf(bow)
  return (
    <svg viewBox={`0 -34 ${W} 68`} className="mx-auto block h-auto w-full max-w-80" role="img" aria-label={label} data-testid="kon-beam" data-bow={bow} data-seam-side={seam}>
      <Body beam={beam.id} curve={curve} />
      {(seam === 'oben' || seam === 'beide') && <SeamBand beam={beam.id} curve={curve} side="oben" />}
      {(seam === 'unten' || seam === 'beide') && <SeamBand beam={beam.id} curve={curve} side="unten" />}
    </svg>
  )
}

const RUN_MS = 6000
const STEPS = 100
// bis hier wird die Naht gezogen
const DRAWN_AT = HOT_AT * 0.75

export function BeamPlay({ beam, side, label }: { beam: Beam; side: WeldSide; label: string }) {
  const [t, setT] = useState(0)
  const [going, setGoing] = useState(false)
  const frame = useRef<number | null>(null)
  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }
  useEffect(() => stop, [])

  function start() {
    if (going) return
    if (reducedMotion()) return setT(1)
    const began = performance.now()
    const tick = (time: number) => {
      const p = Math.min(1, (time - began) / RUN_MS)
      setT(p)
      setGoing(p < 1)
      frame.current = p < 1 ? requestAnimationFrame(tick) : null
    }
    setT(0)
    setGoing(true)
    frame.current = requestAnimationFrame(tick)
  }

  const out = bowAt(t)
  const curve = bent(side === 'oben' ? out : -out)
  const drawing = t > 0.02 && t < DRAWN_AT
  const heat = t <= HOT_AT ? 1 : Math.max(0, 1 - (t - HOT_AT) / 0.45)
  const stage = stageAt(t)
  const tip = -0.92 + 1.84 * Math.min(1, t / DRAWN_AT)
  const h = HEIGHT[beam.id] / 2
  const flip = side === 'oben' ? -1 : 1
  const text = drawing ? { title: 'Die Naht wird gezogen', why: 'Die Nahtseite wird heiß und dehnt sich aus. Der kalte Rest hält sie fest und staucht sie dabei.' } : { title: stageById(stage).text, why: stageById(stage).why }
  return (
    <div className="space-y-3" data-testid="beam-play" data-stage={stage} data-running={going}>
      <p className="px-1 text-lg font-semibold">Wohin verzieht sich das Teil?</p>
      <svg viewBox={`0 -56 ${W} 112`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={label}>
        <path d={`M8 0H${W - 8}`} stroke="var(--color-zinc-300)" strokeWidth={1} strokeDasharray="4 4" />
        <Body beam={beam.id} curve={curve} />
        {t > 0.02 && <SeamBand beam={beam.id} curve={curve} side={side} to={Math.min(1, t / DRAWN_AT) * 2 - 1} heat={heat} />}
        {drawing && (
          <path d={`M${round(W / 2 + HALF * tip)} ${round(curve(tip) + flip * (h + 7))}l-5 ${flip * 9}v${flip * 20}h10v${-flip * 20}Z`} fill={K.box} {...EDGE} data-testid="beam-torch" />
        )}
      </svg>
      {/* Länge beider Seiten, übertrieben: Der Unterschied biegt den Träger */}
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 px-1 text-sm text-zinc-700" data-testid="beam-lengths" data-longer={out > 0.05 ? 'naht' : out < -0.05 ? 'gegen' : 'gleich'}>
        <span>Nahtseite</span>
        <span className="h-3 rounded-full" style={{ width: `${round(80 + 16 * out)}%`, backgroundColor: heat > 0.3 && t > 0.02 ? K.melt : K.weld }} />
        <span>Gegenseite</span>
        <span className="h-3 rounded-full" style={{ width: '80%', backgroundColor: K.box }} />
      </div>
      <label className="relative z-10 block text-sm text-zinc-700">
        Zeit
        <input
          type="range"
          min={0}
          max={STEPS}
          step={1}
          value={Math.round(t * STEPS)}
          aria-valuetext={text.title}
          data-testid="beam-time"
          onChange={(e) => {
            stop()
            setGoing(false)
            setT(Number(e.target.value) / STEPS)
          }}
          className="block min-h-11 w-full"
          style={{ accentColor: 'var(--accent-600)' }}
        />
      </label>
      <button type="button" className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60" onClick={start} disabled={going}>
        Schweißen und abkühlen lassen
      </button>
      <div className="min-h-28 rounded-xl border-l-4 border-accent-600 bg-surface px-3 py-2 sm:min-h-24" aria-live="polite" data-testid="beam-stage">
        <p className="font-semibold text-pretty">{text.title}</p>
        <p className={`text-sm text-pretty ${TEXT.replace('fill-', 'text-')}`}>{text.why}</p>
      </div>
    </div>
  )
}
