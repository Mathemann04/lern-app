import { useEffect, useRef, useState } from 'react'
import { SPRING_PLAY } from '../../engine/kon/bendFigures.ts'
import { bandOf, singleBend } from '../../engine/kon/bendShape.ts'
import { reducedMotion } from '../draw/graphAxes.ts'
import { EDGE, SHEET, TEXT } from './bendStyle.ts'
import { K, pathOf, round } from './shapes.tsx'

// Rückfederung (M15 Schritt 5): Blech im Werkzeug (gestrichelt, weiter und enger gebogen) und nach dem Loslassen, dazu zum Anfassen. Winkel und
// Radius folgen aus demselben Faktor k_R wie in der Rechnung (engine/kon/bending.ts).

const comma = (x: number, digits = 1) => x.toFixed(digits).replace('.', ',')

export function SpringView({ k, s, r, numbers, label }: { k: number; s: number; r: number; numbers: boolean; label: string }) {
  const factor = k / 100
  // gezeichnete Größe: Dicke 12 bis 18, Radius im Verhältnis, höchstens 46
  const th = Math.min(18, Math.max(12, s * 6))
  const R = Math.min(46, Math.max(14, (r / s) * th))
  const r1 = factor * (R + th / 2) - th / 2
  const part = singleBend(90, R, th, 74, 84)
  const tool = singleBend(90 / factor, r1, th, 74, 84 + (R - r1))
  const tip = tool.mid.at(-1)!
  const end = part.mid.at(-1)!
  return (
    <svg viewBox="-88 -162 220 186" className="mx-auto block h-auto w-full max-w-72" role="img" aria-label={label} data-testid="spring">
      <path d={pathOf(bandOf(part, th / 2, -th / 2))} {...SHEET} />
      <path d={pathOf(bandOf(tool, th / 2, -th / 2))} fill="none" stroke={K.b} strokeWidth={2} strokeDasharray="6 4" />
      <g fontSize={11.5}>
        {numbers ? (
          <>
            {[
              { n: 1, x: tip.x - 22, y: tip.y + 8 },
              { n: 2, x: end.x + 24, y: end.y + 14 },
            ].map(({ n, x, y }) => (
              <g key={n}>
                <circle cx={round(x)} cy={round(y)} r={9.5} className="fill-surface stroke-zinc-700" strokeWidth={1.4} />
                <text x={round(x)} y={round(y) + 4} fontWeight={700} textAnchor="middle" className="fill-zinc-900">
                  {n}
                </text>
              </g>
            ))}
          </>
        ) : (
          <>
            <text x={round(tip.x) - 12} y={round(tip.y) + 2} textAnchor="end" className={TEXT}>
              im Werkzeug
            </text>
            <text x={round(end.x) + 14} y={round(end.y) + 26} className={TEXT}>
              <tspan x={round(end.x) + 14}>nach dem</tspan>
              <tspan x={round(end.x) + 14} dy={13}>
                Loslassen
              </tspan>
            </text>
          </>
        )}
      </g>
    </svg>
  )
}

const [TH, LEG, INNER] = [11, 92, 20]
const RUN_MS = 1900
const { min, max, angleMin, angleMax, goal } = SPRING_PLAY

export function SpringPlay({ k: start, label }: { k: number; label: string }) {
  const [k, setK] = useState<number>(start)
  const [angle, setAngle] = useState<number>(goal)
  // p: 0 flach, 0,5 im Werkzeug gebogen, 1 losgelassen
  const [run, setRun] = useState<{ p: number; going: boolean }>({ p: 0, going: false })
  const frame = useRef<number | null>(null)
  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }
  useEffect(() => stop, [])

  const factor = k / 100
  const after = angle * factor
  const done = run.p >= 1
  const off = Math.round((after - goal) * 10) / 10
  const verdict = !done ? 'offen' : Math.abs(off) <= 0.5 ? 'gut' : off < 0 ? 'flach' : 'weit'

  function change(set: () => void) {
    stop()
    set()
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

  const bent = Math.min(1, run.p / 0.55)
  const released = Math.max(0, (run.p - 0.7) / 0.3)
  const now = Math.max(0.5, angle * bent * (1 - released * (1 - factor)))
  // Bogenlänge bleibt: Je flacher, desto weiter der Bogen
  const arc = ((INNER + TH / 2) * Math.PI) / 2
  const mid = arc / ((now * Math.PI) / 180)
  const sheet = singleBend(now, mid - TH / 2, TH, 78, LEG)
  const target = singleBend(goal, INNER, TH, 0, LEG)
  const [a, b] = [target.mid.at(-2)!, target.mid.at(-1)!]
  return (
    <div className="space-y-3" data-testid="spring-play" data-verdict={verdict} data-angle={angle} data-factor={k} data-running={run.going}>
      <p className="px-1 text-lg font-semibold">Triffst du 90°?</p>
      <div className="gap-4 space-y-3 sm:grid sm:grid-cols-2 sm:items-center sm:space-y-0">
        <svg viewBox="-88 -132 226 172" className="mx-auto block h-auto w-full max-w-72" role="img" aria-label={label}>
          {/* Spannbacken */}
          <path d={`M-84 ${-TH / 2}H-3L-44 -62H-84Z`} fill={K.box} {...EDGE} />
          <rect x={-84} y={TH / 2} width={82} height={26} fill={K.box} {...EDGE} />
          <path d={`M${round(a.x)} ${round(a.y)}V${round(b.y) - 8}`} stroke={K.c} strokeWidth={2} strokeDasharray="5 4" />
          <text x={round(b.x) + 6} y={round(b.y) - 2} fontSize={11.5} className={TEXT}>
            Ziel 90°
          </text>
          <path d={pathOf(bandOf(sheet, TH / 2, -TH / 2))} {...SHEET} data-testid="spring-sheet" />
          {run.p > 0 && (
            <text x={66} y={32} fontSize={13} fontWeight={600} className="fill-zinc-900">
              {comma(now)}°
            </text>
          )}
        </svg>
        <div className="space-y-3">
          <label className="relative z-10 block text-sm text-zinc-700">
            <span className="flex justify-between gap-2">
              Winkel im Werkzeug
              <span className="whitespace-nowrap tabular-nums">{comma(angle)}°</span>
            </span>
            <input type="range" min={angleMin} max={angleMax} step={0.5} value={angle} aria-valuetext={`${comma(angle)} Grad`} data-testid="spring-angle" onChange={(e) => change(() => setAngle(Number(e.target.value)))} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
          </label>
          <label className="relative z-10 block text-sm text-zinc-700">
            <span className="flex justify-between gap-2">
              Rückfederungsfaktor des Blechs
              <span className="whitespace-nowrap tabular-nums">{comma(factor, 2)}</span>
            </span>
            <input type="range" min={min} max={max} step={1} value={k} aria-valuetext={comma(factor, 2)} data-testid="spring-factor" onChange={(e) => change(() => setK(Number(e.target.value)))} className="block min-h-11 w-full" style={{ accentColor: 'var(--accent-600)' }} />
          </label>
          <button type="button" className="min-h-11 w-full rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700 disabled:opacity-60" onClick={bend} disabled={run.going}>
            Biegen und loslassen
          </button>
          <div className={`min-h-24 rounded-xl border-l-4 px-3 py-2 ${verdict === 'offen' ? 'border-zinc-400 bg-surface' : verdict === 'gut' ? 'border-green-700 bg-green-50' : 'border-red-700 bg-red-50'}`} aria-live="polite" data-testid="spring-verdict">
            <p className="font-semibold text-pretty">
              {verdict === 'offen' ? 'Der Schenkel soll am Ende senkrecht stehen.' : verdict === 'gut' ? 'Passt: Der Schenkel steht senkrecht.' : verdict === 'flach' ? `Zu flach: Es fehlen ${comma(-off)}°.` : `Zu weit: Der Winkel ist ${comma(off)}° zu groß.`}
            </p>
            <p className="text-sm text-pretty text-zinc-700">
              {verdict === 'offen' ? 'Stell den Winkel im Werkzeug ein und biege.' : `Nach dem Loslassen ging das Blech um ${comma(angle - after)}° zurück.${verdict === 'gut' ? ' Etwa so viel hast du vorher weiter gebogen.' : ''}`}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
