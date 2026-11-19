import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { type MotionFigure as MotionFigureData, accelerationAt, endOf, positionAt, startOf, velocityAt } from '../../engine/phys/motion.ts'
import { Formula } from '../Formula.tsx'
import { RichText } from '../RichText.tsx'
import { gridLines, niceStep, reducedMotion, tickText } from '../draw/graphAxes.ts'

// Bild „Bewegung abspielen“ (Physik, M10 Schritt 2a-1, Entwurf im Plan): oben der Körper auf der Strecke mit dem Pfeil für
// v, darunter die Anzeige von Zeit (oder Uhrzeit), Ort und Geschwindigkeit, dann das x-t- und das v-t-Diagramm. Beim
// Abspielen fährt der Körper die Strecke ab, und beide Kurven wachsen mit; die ganze Kurve steht blass gestrichelt dahinter,
// die Fläche unter v(t) füllt sich. Abspielen nur auf Knopfdruck; mit „Bewegung reduzieren“ springt das Bild ans Ende.
// Ohne Abspielen zeigt es das Ende (alles sichtbar), mit dem Regler „Zeit verschieben“ jede Stelle. Seit Schritt 2a-2 mit
// Beschleunigung (figure.aUnit): ein zweiter Pfeil für a unter dem Pfeil für v (beim Bremsen gegen die Bewegung), a in der
// Anzeige, die v-t-Kurve schräg. Seit Schritt 2a-3 auch senkrecht (figure.vertical): Achse z nach oben mit Pfeil, Boden und
// Turm, Marken links, Pfeile für v und a rechts neben dem Körper (nach oben bzw. unten).

const T = String.raw
const W = 320
const DURATION_MS = 4500
const STEPS = 400

// Zahl mit Dezimalkomma auf sinnvolle Stellen (Anzeige während des Abspielens)
function shown(x: number, step: number): string {
  const digits = Math.min(3, Math.max(0, -Math.floor(Math.log10(Math.max(step, 1e-9)))))
  const v = Math.abs(x) < 10 ** -digits / 2 ? 0 : x
  return v.toFixed(digits).replace('.', '{,}')
}

const clockOf = (minutes: number) => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  return `${Math.floor(m / 60)}{:}${String(m % 60).padStart(2, '0')}`
}

// Achse eines Diagramms: Bereich mit etwas Rand und Gitter
function axisRange(lo: number, hi: number): { lo: number; hi: number; step: number } {
  if (hi - lo < 1e-9) {
    const pad = Math.max(1, Math.abs(hi)) * 0.5
    lo -= pad
    hi += pad
  }
  const step = niceStep(hi - lo, 4)
  return { lo: Math.floor(lo / step + 1e-9) * step, hi: Math.ceil(hi / step - 1e-9) * step, step }
}

export function MotionFigure({ figure }: { figure: MotionFigureData }) {
  const t0 = startOf(figure.pieces)
  const t1 = endOf(figure.pieces)
  const [t, setT] = useState(t1)
  const [playing, setPlaying] = useState(false)
  const frame = useRef<number | null>(null)
  // neues Bild: wieder am Ende, ohne Abspielen
  const [shownFigure, setShownFigure] = useState(figure)
  if (shownFigure !== figure) {
    setShownFigure(figure)
    setT(t1)
    setPlaying(false)
  }
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])

  const geometry = useMemo(() => {
    const xs: number[] = []
    const vs: number[] = []
    for (let i = 0; i <= STEPS; i++) {
      const tt = t0 + ((t1 - t0) * i) / STEPS
      xs.push(positionAt(figure.pieces, tt))
      vs.push(velocityAt(figure.pieces, tt) * figure.vFactor)
    }
    for (const p of figure.pieces) vs.push(p.v0 * figure.vFactor)
    const marks = figure.marks.map((m) => m.at)
    const xr = axisRange(Math.min(...xs, ...marks), Math.max(...xs, ...marks))
    const vr = axisRange(Math.min(0, ...vs), Math.max(0, ...vs))
    const tr = { lo: t0, hi: t1, step: niceStep(t1 - t0, 5) }
    const aMax = Math.max(...figure.pieces.map((p) => Math.abs(p.a)), 1e-12)
    // Platz für die Pfeile auf der Seite, in die sie zeigen (auch a gegen die Bewegung)
    const back = vs.some((x) => x < -1e-9) || (figure.aUnit !== undefined && figure.pieces.some((p) => p.a < -1e-12))
    const ahead = vs.some((x) => x > 1e-9) || (figure.aUnit !== undefined && figure.pieces.some((p) => p.a > 1e-12))
    return { xr, vr, tr, vMax: Math.max(...vs.map(Math.abs), 1e-9), aMax, back, ahead }
  }, [figure, t0, t1])

  function stop() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    setPlaying(false)
  }
  function play() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (reducedMotion()) {
      setT(t1)
      setPlaying(false)
      return
    }
    const from = t >= t1 - 1e-9 ? t0 : t
    const start = performance.now() - ((from - t0) / (t1 - t0)) * DURATION_MS
    setT(from)
    setPlaying(true)
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION_MS)
      setT(t0 + p * (t1 - t0))
      if (p < 1) frame.current = requestAnimationFrame(tick)
      else {
        frame.current = null
        setPlaying(false)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }

  const { xr, vr, tr, vMax, aMax, back, ahead } = geometry
  const hasA = figure.aUnit !== undefined
  const accel = accelerationAt(figure.pieces, t)
  const aShown = accel * (figure.aFactor ?? 1)
  const x = positionAt(figure.pieces, t)
  const v = velocityAt(figure.pieces, t) * figure.vFactor
  const done = t >= t1 - 1e-9
  const state = playing ? 'run' : done ? 'done' : t <= t0 + 1e-9 ? 'start' : 'pause'

  // Strecke: Körper und Marken; Platz für den Pfeil auf der Seite, in die es geht
  const ARROW = 48
  const left = 22 + (back ? ARROW : 0)
  const right = 22 + (ahead ? ARROW : 0)
  const roadX = (xx: number) => left + ((xx - xr.lo) / (xr.hi - xr.lo)) * (W - left - right)
  const bodyX = roadX(x)
  const facing = v < -1e-9 ? -1 : 1
  const arrowLen = (Math.abs(v) / vMax) * ARROW
  // mit Beschleunigung: alles 10 nach unten, v-Pfeil höher, a-Pfeil darunter (Name neben der Spitze)
  const dy = hasA ? 10 : 0
  const vY = hasA ? 16 : 24
  const aY = 34
  const aDir = accel < -1e-12 ? -1 : 1
  const aLen = hasA && Math.abs(accel) > 1e-12 ? Math.max(14, (Math.abs(accel) / aMax) * ARROW) : 0
  // Diagramme
  const PL = 44
  const PR = 10
  const PH = 112
  const PT = 14
  const tx = (tt: number) => PL + ((tt - tr.lo) / (tr.hi - tr.lo)) * (W - PL - PR)
  const yOf = (r: { lo: number; hi: number }) => (val: number) => PT + ((r.hi - val) / (r.hi - r.lo)) * PH
  const yx = yOf(xr)
  const yv = yOf(vr)
  const curve = (f: (tt: number) => number, y: (val: number) => number, until: number) => {
    const pts: string[] = []
    for (let i = 0; i <= STEPS; i++) {
      const tt = t0 + ((t1 - t0) * i) / STEPS
      if (tt > until + 1e-12) break
      pts.push(`${tx(tt).toFixed(1)},${y(f(tt)).toFixed(1)}`)
    }
    pts.push(`${tx(until).toFixed(1)},${y(f(until)).toFixed(1)}`)
    return pts.join(' ')
  }
  // v-t: je Stück eine eigene Linie (Sprünge ohne senkrechte Striche)
  const vPieces = (until: number) =>
    figure.pieces
      .filter((p) => p.t0 < until + 1e-12)
      .map((p) => {
        const end = Math.min(p.t1, until)
        return { p, d: `M ${tx(p.t0).toFixed(1)} ${yv((p.v0 * figure.vFactor)).toFixed(1)} L ${tx(end).toFixed(1)} ${yv((p.v0 + p.a * (end - p.t0)) * figure.vFactor).toFixed(1)}` }
      })
  const area = (() => {
    const pts = [`${tx(t0).toFixed(1)},${yv(0).toFixed(1)}`]
    for (const p of figure.pieces) {
      if (p.t0 > t + 1e-12) break
      const end = Math.min(p.t1, t)
      pts.push(`${tx(p.t0).toFixed(1)},${yv(p.v0 * figure.vFactor).toFixed(1)}`, `${tx(end).toFixed(1)},${yv((p.v0 + p.a * (end - p.t0)) * figure.vFactor).toFixed(1)}`)
    }
    pts.push(`${tx(t).toFixed(1)},${yv(0).toFixed(1)}`)
    return pts.join(' ')
  })()
  const xAt = (tt: number) => positionAt(figure.pieces, tt)
  const vAt = (tt: number) => velocityAt(figure.pieces, tt) * figure.vFactor
  const panel = (label: string, r: { lo: number; hi: number; step: number }, y: (val: number) => number, testId: string, content: ReactNode) => (
    <svg viewBox={`0 0 ${W} ${PT + PH + 30}`} className="h-auto w-full" role="img" aria-label={label} data-testid={testId}>
      {gridLines(r.lo, r.hi, r.step).map((g) => (
        <g key={`g${g}`}>
          <line x1={PL} x2={W - PR} y1={y(g)} y2={y(g)} stroke="var(--vec-grid)" strokeWidth="1" />
          <text x={PL - 5} y={y(g) + 3.5} fontSize="10" textAnchor="end" fill="var(--vec-axis)">
            {tickText(g, r.step)}
          </text>
        </g>
      ))}
      {gridLines(tr.lo, tr.hi, tr.step).map((g) => (
        <g key={`t${g}`}>
          <line x1={tx(g)} x2={tx(g)} y1={PT} y2={PT + PH} stroke="var(--vec-grid)" strokeWidth="1" />
          <text x={tx(g)} y={PT + PH + 13} fontSize="10" textAnchor="middle" fill="var(--vec-axis)">
            {tickText(g, tr.step)}
          </text>
        </g>
      ))}
      {r.lo < 0 && r.hi > 0 && <line x1={PL} x2={W - PR} y1={y(0)} y2={y(0)} stroke="var(--vec-axis)" strokeWidth="1.5" />}
      <line x1={PL} x2={PL} y1={PT - 4} y2={PT + PH} stroke="var(--vec-axis)" strokeWidth="1.5" />
      <line x1={PL} x2={W - PR} y1={PT + PH} y2={PT + PH} stroke="var(--vec-axis)" strokeWidth="1.5" />
      <text x={W - PR} y={PT + PH + 26} fontSize="10" textAnchor="end" className="fill-zinc-600">
        t in {figure.tUnit}
      </text>
      <text x={PL + 4} y={PT - 4} fontSize="10" className="fill-zinc-600">
        {label}
      </text>
      {content}
    </svg>
  )
  const xName = figure.xName ?? 'x'
  const timeText = figure.clock !== undefined ? T`${clockOf(figure.clock + t)}\ \text{Uhr}` : T`t = ${shown(t, tr.step / 10)}\,\mathrm{${figure.tUnit}}`
  const xText = T`${xName} = ${shown(x, xr.step / 10)}\,\mathrm{${figure.xUnit}}`
  const vText = T`v = ${shown(v, vr.step / 10)}\,\mathrm{${figure.vUnit}}`
  const aText = T`a = ${shown(aShown, aMax * (figure.aFactor ?? 1) >= 1 ? 0.01 : 0.001)}\,\mathrm{${figure.aUnit ?? ''}}`
  const sliderValue = Math.round(((t - t0) / (t1 - t0)) * 1000)
  const ariaTime = figure.clock !== undefined ? `${clockOf(figure.clock + t).replace('{:}', ':')} Uhr` : `${shown(t, tr.step / 10).replace('{,}', ',')} ${figure.tUnit}`

  // seit Schritt 2a-3: senkrechte Strecke (Fall und Wurf), Achse z nach oben, Boden und Turm, Pfeile neben dem Körper
  const VT = 26
  const VB = 184
  const AX = 160
  const zY = (zz: number) => VB - ((zz - xr.lo) / (xr.hi - xr.lo)) * (VB - VT)
  const up = v > 1e-9
  const vArrow = (Math.abs(v) / vMax) * 40
  const aArrowV = hasA && Math.abs(accel) > 1e-12 ? Math.max(14, (Math.abs(accel) / aMax) * 40) : 0
  const ballY = zY(x)
  const LABEL_X = 88
  // senkrechter Pfeil neben dem Körper, mittig auf seiner Höhe (so ragt er am Boden und oben nicht aus dem Bild)
  const upright = (px: number, len: number, dirUp: boolean, color: string, width: number, name: string, head: number) => {
    const s = dirUp ? -1 : 1
    const tail = ballY - (s * len) / 2
    const tip = ballY + (s * len) / 2
    return (
      <>
        <line x1={px} x2={px} y1={tail} y2={tip - s * (head - 2)} stroke={color} strokeWidth={width} strokeLinecap="round" />
        <polygon points={`${px},${tip} ${px - head / 2},${tip - s * head} ${px + head / 2},${tip - s * head}`} fill={color} />
        <text x={px + 8} y={ballY + 4} fontSize="13" fontStyle="italic" fill={color} fontFamily="KaTeX_Math, serif">
          {name}
        </text>
      </>
    )
  }
  const verticalTrack = (
    <svg viewBox={`0 0 ${W} 210`} className="mx-auto h-auto w-full max-w-sm" role="img" aria-label={`Achse nach oben: ${figure.name} bei ${xName} = ${shown(x, xr.step / 10).replace('{,}', ',')} ${figure.xUnit}`} data-testid="motion-track" data-orientation="vertical">
      {figure.marks.map((m) => (
        <line key={`guide-${m.at}-${m.label}`} x1={LABEL_X + 4} x2={AX - 6} y1={zY(m.at)} y2={zY(m.at)} stroke="var(--vec-grid)" strokeWidth="1" strokeDasharray="2 3" />
      ))}
      {figure.platform !== undefined && (
        <rect x={AX - 42} y={zY(figure.platform)} width={32} height={Math.max(0, zY(figure.ground ?? xr.lo) - zY(figure.platform))} className="fill-zinc-200 stroke-zinc-400" strokeWidth="1" data-platform="true" />
      )}
      <line x1={AX} x2={AX} y1={VB + 6} y2={VT - 12} stroke="var(--vec-axis)" strokeWidth="1.5" strokeDasharray="3 3" />
      <polygon points={`${AX},${VT - 18} ${AX - 4},${VT - 10} ${AX + 4},${VT - 10}`} fill="var(--vec-axis)" />
      <text x={AX + 8} y={VT - 10} fontSize="13" fontStyle="italic" fill="var(--vec-axis)" fontFamily="KaTeX_Math, serif">
        {xName}
      </text>
      {figure.ground !== undefined && (
        <g data-ground="true">
          <line x1={AX - 66} x2={AX + 90} y1={zY(figure.ground)} y2={zY(figure.ground)} stroke="var(--vec-axis)" strokeWidth="2.5" />
          {Array.from({ length: 10 }, (_, i) => (
            <line key={i} x1={AX - 58 + i * 16} x2={AX - 66 + i * 16} y1={zY(figure.ground!) + 1} y2={zY(figure.ground!) + 8} stroke="var(--vec-axis)" strokeWidth="1" />
          ))}
        </g>
      )}
      {figure.marks.map((m) => (
        <g key={`${m.at}-${m.label}`} data-mark={m.label}>
          <line x1={AX - 5} x2={AX + 5} y1={zY(m.at)} y2={zY(m.at)} stroke="var(--vec-axis)" strokeWidth="1.5" />
          <text x={LABEL_X} y={zY(m.at) + 3.5} fontSize="10" textAnchor="end" className="fill-zinc-600">
            {m.label}
          </text>
        </g>
      ))}
      <circle cx={AX} cy={ballY} r={7} fill="var(--vec-a)" data-body={figure.body} />
      {vArrow > 2 && (
        <g data-arrow="v" data-pointing={up ? 'up' : 'down'}>
          {upright(AX + 22, Math.max(vArrow, 12), up, 'var(--vec-a)', 3, 'v', 9)}
        </g>
      )}
      {aArrowV > 0 && (
        <g data-arrow="a" data-pointing={accel > 0 ? 'up' : 'down'} data-direction={(accel > 0) === (Math.abs(v) > 1e-9 ? v > 0 : figure.pieces[0].v0 > 0) ? 'mit' : 'gegen'}>
          {upright(AX + 54, aArrowV, accel > 0, 'var(--vec-b)', 2.5, 'a', 8)}
        </g>
      )}
    </svg>
  )

  return (
    <figure className="space-y-2 rounded-2xl border border-zinc-200 bg-surface px-3 py-3" data-testid="motion-figure" data-state={state} aria-label={figure.words}>
      {figure.vertical ? verticalTrack : (
      <svg viewBox={`0 0 ${W} ${92 + dy}`} className="mx-auto h-auto w-full max-w-sm" role="img" aria-label={`Strecke: ${figure.name} bei ${shown(x, xr.step / 10).replace('{,}', ',')} ${figure.xUnit}`} data-testid="motion-track">
        <line x1={12} x2={W - 12} y1={66 + dy} y2={66 + dy} stroke="var(--vec-axis)" strokeWidth="2" />
        {figure.marks.map((m) => (
          <g key={`${m.at}-${m.label}`} data-mark={m.label}>
            <line x1={roadX(m.at)} x2={roadX(m.at)} y1={62 + dy} y2={72 + dy} stroke="var(--vec-axis)" strokeWidth="1.5" />
            <text x={Math.min(W - 24, Math.max(24, roadX(m.at)))} y={86 + dy} fontSize="10" textAnchor="middle" className="fill-zinc-600">
              {m.label}
            </text>
          </g>
        ))}
        <g transform={`translate(${bodyX.toFixed(1)} ${dy}) scale(${facing} 1)`} data-body={figure.body}>
          {figure.body === 'vehicle' ? (
            <>
              <rect x={-16} y={46} width={32} height={13} rx={3} fill="var(--vec-a)" />
              <path d="M -10 46 L -6 38 L 6 38 L 11 46 Z" fill="var(--vec-a)" opacity="0.55" />
              <circle cx={-9} cy={61} r={4.5} className="fill-zinc-700" />
              <circle cx={9} cy={61} r={4.5} className="fill-zinc-700" />
            </>
          ) : figure.body === 'person' ? (
            <>
              <circle cx={0} cy={40} r={5} fill="var(--vec-a)" />
              <path d="M 0 45 L 0 56 M 0 56 L -5 65 M 0 56 L 5 65 M 0 49 L -6 53 M 0 49 L 6 53" stroke="var(--vec-a)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            </>
          ) : figure.body === 'ball' ? (
            <circle cx={0} cy={57} r={7} fill="var(--vec-a)" />
          ) : (
            <rect x={-8} y={50} width={16} height={14} rx={3} fill="var(--vec-a)" />
          )}
        </g>
        {arrowLen > 2 && (
          <g data-arrow="v">
            <line x1={bodyX} x2={bodyX + facing * Math.max(arrowLen - 7, 0)} y1={vY} y2={vY} stroke="var(--vec-a)" strokeWidth="3" strokeLinecap="round" />
            <polygon points={`${bodyX + facing * arrowLen},${vY} ${bodyX + facing * (arrowLen - 9)},${vY - 5} ${bodyX + facing * (arrowLen - 9)},${vY + 5}`} fill="var(--vec-a)" />
            <text x={bodyX + (facing * arrowLen) / 2} y={vY - 8} fontSize="13" fontStyle="italic" textAnchor="middle" fill="var(--vec-a)" fontFamily="KaTeX_Math, serif">
              v
            </text>
          </g>
        )}
        {aLen > 0 && (
          <g data-arrow="a" data-direction={aDir === Math.sign(Math.abs(v) > 1e-9 ? v : figure.pieces[0].v0 || 1) ? 'mit' : 'gegen'}>
            <line x1={bodyX} x2={bodyX + aDir * (aLen - 6)} y1={aY} y2={aY} stroke="var(--vec-b)" strokeWidth="2.5" strokeLinecap="round" />
            <polygon points={`${bodyX + aDir * aLen},${aY} ${bodyX + aDir * (aLen - 8)},${aY - 4.5} ${bodyX + aDir * (aLen - 8)},${aY + 4.5}`} fill="var(--vec-b)" />
            <text x={bodyX + aDir * (aLen + 4)} y={aY + 4} fontSize="13" fontStyle="italic" textAnchor={aDir > 0 ? 'start' : 'end'} fill="var(--vec-b)" fontFamily="KaTeX_Math, serif">
              a
            </text>
          </g>
        )}
      </svg>
      )}
      <div className="mx-auto flex w-full max-w-sm flex-wrap justify-between gap-x-3" data-testid="motion-readout">
        <Formula tex={timeText} />
        <Formula tex={xText} />
        <Formula tex={vText} />
        {hasA && <Formula tex={aText} />}
      </div>
      <div className="mx-auto w-full max-w-sm space-y-1">
        {panel(`${xName} in ${figure.xUnit}`, xr, yx, 'motion-xt', (
          <>
            <polyline points={curve(xAt, yx, t1)} fill="none" stroke="var(--vec-a)" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 4" />
            {figure.secant && done && (
              <line x1={tx(t0)} y1={yx(xAt(t0))} x2={tx(t1)} y2={yx(xAt(t1))} stroke="var(--vec-b)" strokeWidth="2" strokeDasharray="6 4" data-secant="true" />
            )}
            <polyline points={curve(xAt, yx, t)} fill="none" stroke="var(--vec-a)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={tx(t)} cy={yx(x)} r={4.5} fill="var(--vec-a)" className="stroke-zinc-50" strokeWidth="2" />
          </>
        ))}
        {panel(`v in ${figure.vUnit}`, vr, yv, 'motion-vt', (
          <>
            <polygon points={area} fill="var(--vec-a)" opacity="0.16" data-area="true" />
            {vPieces(t1).map(({ p, d }) => (
              <path key={`full${p.t0}`} d={d} fill="none" stroke="var(--vec-a)" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 4" />
            ))}
            {vPieces(t).map(({ p, d }) => (
              <path key={`done${p.t0}`} d={d} fill="none" stroke="var(--vec-a)" strokeWidth="3" strokeLinecap="round" />
            ))}
            <circle cx={tx(t)} cy={yv(vAt(t))} r={4.5} fill="var(--vec-a)" className="stroke-zinc-50" strokeWidth="2" />
          </>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => (playing ? stop() : play())}
          className="min-h-11 flex-1 rounded-xl bg-accent-600 px-4 font-medium text-on-accent hover:bg-accent-700"
        >
          {playing ? 'Pause' : 'Abspielen'}
        </button>
        <button
          type="button"
          onClick={() => {
            stop()
            setT(t0)
          }}
          className="min-h-11 rounded-xl border border-zinc-300 px-3 font-medium text-zinc-800 hover:bg-zinc-100"
        >
          Auf Anfang
        </button>
      </div>
      <label className="block text-sm text-zinc-600">
        Zeit verschieben
        <input
          type="range"
          min={0}
          max={1000}
          value={sliderValue}
          aria-valuetext={ariaTime}
          data-testid="motion-slider"
          onChange={(e) => {
            stop()
            setT(t0 + (Number(e.target.value) / 1000) * (t1 - t0))
          }}
          className="mt-1 block min-h-11 w-full accent-[var(--vec-a)]"
        />
      </label>
      <RichText text={figure.caption} className="text-sm text-zinc-700" />
    </figure>
  )
}

