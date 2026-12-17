import type { ReactNode } from 'react'
import type { TensileFigure } from '../../engine/wk/figures.ts'
import { LUPE_BOX, LUPE_PLOT, TENSILE_PLOT, type TensilePointKind, type TensileRegion, type Xy, tensileLayout } from '../../engine/wk/tensile.ts'
import { RichText } from '../RichText.tsx'
import { SpotMark, type SpotTap, type TapShape, TapLayer } from '../guided/SpotTap.tsx'

// σ-ε-Kurve des Zugversuchs (M5 Schritt 4a-1): große Kurve im Rahmen, rechts unten unter der Kurve die Lupe mit dem steilen
// Anfang (gestrichelter Streifen an der σ-Achse, Verbindungslinie zum Kasten). Lage aller Teile rechnet engine/wk/tensile.ts
// (tensileLayout). Kurve in --vec-b, 0,2-%-Parallele in --vec-a, Rückfederungsgeraden in --vec-r, alles gestrichelte
// Hilfslinien. Mit Namen: Punkte und Namen der Kennwerte, darunter ihre Werte; mit Nummern (zum Antippen): Punkt und Nummer je
// Stelle; Bereiche als Streifen entlang der Kurve mit Nummer (mit Namen: Liste darunter). Ohne Bewegung. Seit Schritt 4a-2b: Raster
// (unter allem, Linien an beschrifteten Strichen kräftiger), großer Anfang statt der ganzen Kurve (Kurve am rechten Rand abgeschnitten,
// Parallele im großen Bild), gestrichelte Ablesehilfen von Kennwerten mit Namen zur σ-Achse und der Punkt der Hookeschen Geraden.

const { width: W, height: H, x0: X0, x1: X1, y0: Y0, y1: Y1 } = TENSILE_PLOT

const POINT_LABELS: Readonly<Record<TensilePointKind, readonly [string, string]>> = {
  ReH: ['R', 'eH'],
  ReL: ['R', 'eL'],
  Rp: ['R', 'p0,2'],
  tot02: ['', ''],
  Rm: ['R', 'm'],
  bruch: ['Bruch', ''],
}

const REGION_NAMES: Readonly<Record<TensileRegion, string>> = {
  elastisch: 'Elastische Verformung: Hookesche Gerade bis $R_{eH}$',
  lueders: 'Lüdersbereich: Die Probe fließt bei etwa gleicher Spannung $R_{eL}$',
  gleichmass: 'Gleichmäßige Dehnung mit Verfestigung bis $R_m$',
  einschnuerung: 'Einschnürung: Die Nennspannung fällt bis zum Bruch',
}

const de = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',')
const pts = (list: readonly Xy[]) => list.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
const pathOf = (list: readonly Xy[]) => list.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
const circle = (p: Xy, r: number) => `M${(p.x - r).toFixed(1)} ${p.y.toFixed(1)} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`

function Label({ x, y, kind, anchor }: { x: number; y: number; kind: TensilePointKind; anchor: 'start' | 'middle' | 'end' }) {
  const [main, sub] = POINT_LABELS[kind]
  return (
    <text x={x} y={y + 4} fontSize={11.5} fontWeight={600} textAnchor={anchor} className="fill-zinc-800" data-label={kind}>
      {main}
      {sub && (
        <tspan baselineShift="sub" fontSize={8.5}>
          {sub}
        </tspan>
      )}
    </text>
  )
}

function Ticks({ children }: { children: ReactNode }) {
  return <g className="fill-zinc-600">{children}</g>
}

// Linien in gleichen Abständen von 0 bis max (ohne Rundungsreste)
const steps = (max: number, step: number) => Array.from({ length: Math.round(max / step) + 1 }, (_, i) => Math.round(i * step * 1e6) / 1e6)

export function TensileChartView({ figure, tap }: { figure: TensileFigure; tap?: SpotTap }) {
  const s = figure.spec
  const layout = tensileLayout(s, {
    lupe: figure.lupe,
    points: figure.points,
    regions: figure.regions,
    parallel: figure.parallel,
    springBack: figure.springBack,
    anfang: figure.anfang,
    slope: figure.slope,
  })
  if (!layout) return null
  const { main, lupe } = layout
  const px = (eps: number) => X0 + (eps / main.xMax) * (X1 - X0)
  const py = (sigma: number) => Y1 - (sigma / main.yMax) * (Y1 - Y0)
  const lx = (eps: number) => LUPE_PLOT.x0 + (eps / (lupe?.xMax ?? 1)) * (LUPE_PLOT.x1 - LUPE_PLOT.x0)
  const numbered = figure.numbered
  const shapes: TapShape[] = numbered
    ? layout.points.map((m) => ({ spot: m.spot, d: circle(m.at, 11) }))
    : figure.regions && !figure.labeled
      ? layout.regions.map((m) => ({ spot: m.spot, d: pathOf(m.path), strip: 22 }))
      : []
  const xTicks = steps(main.xMax, main.xStep)
  const yTicks = steps(main.yMax, main.yStep)
  const labelEvery = xTicks.length > 9 ? 2 : 1
  const lupeTicks = lupe ? Array.from({ length: Math.round(lupe.xMax / 0.1) + 1 }, (_, i) => Math.round(i * 10) / 100) : []
  const clipId = `lupe-${figure.id.replace(/[^a-z0-9]/gi, '')}`
  const plotClipId = `plot-${figure.id.replace(/[^a-z0-9]/gi, '')}`
  const major = (t: number, step: number) => Math.abs(t / step - Math.round(t / step)) < 1e-6
  // gestrichelte Ablesehilfen von den Kennwerten mit Namen zur σ-Achse (nur mit Raster)
  const readings = figure.raster && figure.labeled ? layout.points : []
  const values = [
    ...(s.yield.kind === 'ausgepraegt' ? [`R_{eH} = ${s.yield.ReH}`, `R_{eL} = ${s.yield.ReL}`] : [String.raw`R_{p0{,}2} = ${s.yield.Rp}`]),
    `R_m = ${s.Rm}`,
  ]
  return (
    <div className="space-y-2" data-testid="tensile-figure" data-spec={figure.id.split(',')[0].slice(6)} data-kind={s.yield.kind} data-lupe={figure.lupe ? '' : undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figure.description} className="mx-auto block h-auto w-full max-w-md">
        {/* Raster zum Ablesen: Linien an den beschrifteten Strichen etwas kräftiger */}
        {figure.raster && (
          <g data-raster={`${layout.raster.x}_${layout.raster.y}`}>
            {steps(main.xMax, layout.raster.x).map((t) => (
              <line key={`rx${t}`} x1={px(t)} x2={px(t)} y1={Y0} y2={Y1} className={major(t, main.xStep) ? 'stroke-zinc-300' : 'stroke-zinc-200'} strokeWidth={0.9} />
            ))}
            {steps(main.yMax, layout.raster.y).map((t) => (
              <line key={`ry${t}`} x1={X0} x2={X1} y1={py(t)} y2={py(t)} className={major(t, main.yStep) ? 'stroke-zinc-300' : 'stroke-zinc-200'} strokeWidth={0.9} />
            ))}
          </g>
        )}
        {/* Achsen der großen Kurve */}
        <line x1={X0} x2={X1 + 6} y1={Y1} y2={Y1} stroke="var(--vec-axis)" strokeWidth={1.2} />
        <line x1={X0} x2={X0} y1={Y1} y2={Y0 - 8} stroke="var(--vec-axis)" strokeWidth={1.2} />
        <path d={`M${X1 + 11} ${Y1} l-6 -3.5 v7 Z`} fill="var(--vec-axis)" />
        <path d={`M${X0} ${Y0 - 13} l-3.5 6 h7 Z`} fill="var(--vec-axis)" />
        <Ticks>
          {xTicks.map((t, i) => (
            <g key={`x${t}`}>
              <line x1={px(t)} x2={px(t)} y1={Y1} y2={Y1 + 4} stroke="var(--vec-axis)" strokeWidth={1.1} />
              {i % labelEvery === 0 && (
                <text x={px(t)} y={Y1 + 16} fontSize={10.5} textAnchor="middle">
                  {de(t)}
                </text>
              )}
            </g>
          ))}
          {yTicks.map((t) => (
            <g key={`y${t}`}>
              <line x1={X0 - 4} x2={X0} y1={py(t)} y2={py(t)} stroke="var(--vec-axis)" strokeWidth={1.1} />
              <text x={X0 - 6} y={py(t) + 3.5} fontSize={10.5} textAnchor="end">
                {t}
              </text>
            </g>
          ))}
        </Ticks>
        <text x={X0 + 8} y={10} fontSize={11.5} className="fill-zinc-700">
          σ in N/mm²
        </text>
        <text x={X1 + 8} y={Y1 + 32} fontSize={11.5} textAnchor="end" className="fill-zinc-700">
          ε in %
        </text>
        {/* Bereiche und Stellen: Farben falsch und richtig angetippter Stellen unter der Kurve */}
        {tap && shapes.length > 0 && <TapLayer shapes={shapes} tap={tap} part="under" />}
        {figure.springBack && (
          <g stroke="var(--vec-r)" strokeWidth={1.4} strokeDasharray="4 3" data-springback="">
            {layout.springBack.map((l) => (
              <line key={l.kind} x1={l.from.x} y1={l.from.y} x2={l.to.x} y2={l.to.y} />
            ))}
          </g>
        )}
        {readings.map((m) => (
          <line key={`r${m.kind}`} x1={X0} y1={m.at.y} x2={m.at.x} y2={m.at.y} className="stroke-zinc-500" strokeWidth={1.1} strokeDasharray="3 2.5" data-reading={m.kind} />
        ))}
        {layout.slope && (
          <g className="stroke-zinc-500" strokeWidth={1.1} strokeDasharray="3 2.5" data-slope={layout.slope.eps}>
            <line x1={layout.slope.foot.x} y1={layout.slope.foot.y} x2={layout.slope.at.x} y2={layout.slope.at.y} />
            <line x1={layout.slope.side.x} y1={layout.slope.side.y} x2={layout.slope.at.x} y2={layout.slope.at.y} />
          </g>
        )}
        {figure.anfang && (
          <clipPath id={plotClipId}>
            <rect x={X0} y={Y0 - 10} width={X1 - X0 + 2} height={Y1 - Y0 + 10} />
          </clipPath>
        )}
        {figure.anfang && layout.parallel && (
          <line x1={layout.parallel[0].x} y1={layout.parallel[0].y} x2={layout.parallel[1].x} y2={layout.parallel[1].y} stroke="var(--vec-a)" strokeWidth={1.5} strokeDasharray="4 3" data-parallel="" />
        )}
        <polyline
          points={pts(layout.curve)}
          fill="none"
          stroke="var(--vec-b)"
          strokeWidth={2.4}
          strokeLinejoin="round"
          clipPath={figure.anfang ? `url(#${plotClipId})` : undefined}
          data-curve={figure.anfang ? 'anfang' : 'tensile'}
        />
        {layout.slope && <circle cx={layout.slope.at.x} cy={layout.slope.at.y} r={3.2} fill="var(--surface)" stroke="var(--vec-b)" strokeWidth={2} data-slope-point="" />}
        {figure.springBack &&
          layout.springBack.map((l) => (
            <text key={`t${l.kind}`} x={l.to.x - 4} y={Y1 - 6} fontSize={11.5} fontWeight={600} textAnchor="end" className="fill-zinc-800" data-strain={l.kind}>
              A
              {l.kind === 'Ag' && (
                <tspan baselineShift="sub" fontSize={8.5}>
                  g
                </tspan>
              )}
            </text>
          ))}
        {/* Lupe: Streifen an der σ-Achse, Verbindung, Kasten mit dem Anfang der Kurve */}
        {lupe && (
          <g data-lupe-box="">
            <rect x={X0} y={py(lupe.yMax)} width={Math.max(3, px(lupe.xMax) - X0)} height={Y1 - py(lupe.yMax)} fill="none" className="stroke-zinc-500" strokeWidth={1} strokeDasharray="3 2" />
            <line x1={Math.max(X0 + 3, px(lupe.xMax))} y1={py(lupe.yMax)} x2={LUPE_BOX.x0} y2={LUPE_BOX.y0} className="stroke-zinc-400" strokeWidth={1} strokeDasharray="3 2" />
            <rect x={LUPE_BOX.x0} y={LUPE_BOX.y0} width={LUPE_BOX.x1 - LUPE_BOX.x0} height={LUPE_BOX.y1 - LUPE_BOX.y0} rx={6} fill="var(--surface)" className="stroke-zinc-400" strokeWidth={1.2} />
            <text x={LUPE_BOX.x0 + 5} y={LUPE_PLOT.y1 + 13} fontSize={10.5} fontWeight={600} className="fill-zinc-700">
              Lupe
            </text>
            <line x1={LUPE_PLOT.x0} x2={LUPE_PLOT.x1} y1={LUPE_PLOT.y1} y2={LUPE_PLOT.y1} stroke="var(--vec-axis)" strokeWidth={1.1} />
            <line x1={LUPE_PLOT.x0} x2={LUPE_PLOT.x0} y1={LUPE_PLOT.y1} y2={LUPE_PLOT.y0 - 2} stroke="var(--vec-axis)" strokeWidth={1.1} />
            <Ticks>
              {lupeTicks.map((t) => {
                const labeled = Math.round(t * 10) % Math.round(lupe.xStep * 20) === 0 && t > 0
                return (
                  <g key={`l${t}`}>
                    <line x1={lx(t)} x2={lx(t)} y1={LUPE_PLOT.y1} y2={LUPE_PLOT.y1 + (labeled ? 4 : 2.5)} stroke="var(--vec-axis)" strokeWidth={1} />
                    {labeled && (
                      <text x={lx(t)} y={LUPE_PLOT.y1 + 13} fontSize={9.5} textAnchor="middle">
                        {de(t)}
                      </text>
                    )}
                  </g>
                )
              })}
            </Ticks>
            <clipPath id={clipId}>
              <rect x={LUPE_PLOT.x0} y={LUPE_BOX.y0 + 2} width={LUPE_PLOT.x1 - LUPE_PLOT.x0} height={LUPE_PLOT.y1 - LUPE_BOX.y0 - 2} />
            </clipPath>
            <g clipPath={`url(#${clipId})`}>
              {layout.parallel && (
                <line x1={layout.parallel[0].x} y1={layout.parallel[0].y} x2={layout.parallel[1].x} y2={layout.parallel[1].y} stroke="var(--vec-a)" strokeWidth={1.4} strokeDasharray="4 3" data-parallel="" />
              )}
              <polyline points={pts(layout.lupeCurve)} fill="none" stroke="var(--vec-b)" strokeWidth={2.2} strokeLinejoin="round" data-curve="lupe" />
            </g>
          </g>
        )}
        {/* Kennwerte mit Namen */}
        {figure.labeled &&
          layout.points.map((m) => (
            <g key={m.kind} data-point={m.kind}>
              <circle cx={m.at.x} cy={m.at.y} r={3.2} fill="var(--surface)" stroke="var(--vec-b)" strokeWidth={2} />
              <Label x={m.mark.x} y={m.mark.y} kind={m.kind as TensilePointKind} anchor={m.kind === 'Rp' ? 'end' : m.kind === 'bruch' ? 'start' : 'middle'} />
            </g>
          ))}
        {/* Stellen zum Antippen: Punkt und Nummer */}
        {numbered &&
          layout.points.map((m) => <circle key={`d${m.spot}`} cx={m.at.x} cy={m.at.y} r={3} fill="var(--vec-b)" data-point={m.spot} />)}
        {tap && shapes.length > 0 && <TapLayer shapes={shapes} tap={tap} part="over" />}
        {numbered && layout.points.map((m) => <SpotMark key={m.spot} x={m.mark.x} y={m.mark.y} spot={m.spot} tap={tap} hit={12} />)}
        {figure.regions && layout.regions.map((m) => <SpotMark key={m.spot} x={m.mark.x} y={m.mark.y} spot={m.spot} tap={figure.labeled ? undefined : tap} hit={figure.labeled ? undefined : 12} />)}
      </svg>
      {figure.regions && figure.labeled && (
        <ol className="space-y-0.5 px-1 text-sm text-zinc-700" aria-label="Bereiche">
          {layout.regions.map((m) => (
            <li key={m.spot}>
              <span className="font-semibold">{m.spot}</span> <RichText text={REGION_NAMES[m.kind as TensileRegion]} inline />
            </li>
          ))}
        </ol>
      )}
      {figure.values && !figure.regions && (
        <p className="px-1 text-sm text-zinc-700" data-testid="tensile-values">
          <RichText
            text={String.raw`Kennwerte: $${values.join(String.raw`\,\mathrm{N/mm^2},\ `)}\,\mathrm{N/mm^2}$, $A_g = ${de(s.Ag).replace(',', '{,}')}\,\%$, $A = ${de(s.A).replace(',', '{,}')}\,\%$, $E = ${s.E}\,\mathrm{GPa}$`}
            inline
          />
        </p>
      )}
    </div>
  )
}
