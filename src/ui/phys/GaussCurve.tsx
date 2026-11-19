import { type GaussFigure, STRIPS, densityAt, percentText } from '../../engine/phys/deviation.ts'

// Bild „Gauß-Kurve“ (Physik, M10 Schritt 1b-2b): eine oder zwei Gauß-Kurven über der Achse der Messwerte, alle mit gleicher
// Fläche (gleich viele Messwerte: die breitere ist flacher). Bei einer Kurve: Striche bei x̄ + kσ mit Wert und Namen,
// eingefärbter Bereich und nach der Antwort die Anteile der Streifen (34 %, 13,5 %, 2,35 %, 0,15 % je Seite). Bei zwei Kurven:
// Namen A und B über den Maxima, wahrer Wert gestrichelt. Kein Abspielen, darum auch bei „Bewegung reduzieren“ gleich.

const W = 320
const H = 206
const LEFT = 12
const RIGHT = 12
const TOP = 26
const BOTTOM = 40
const COLORS = ['var(--vec-a)', 'var(--vec-c)']

export function GaussCurve({ figure, solved }: { figure: GaussFigure; solved: boolean }) {
  const x = (v: number) => LEFT + ((v - figure.from) / (figure.to - figure.from)) * (W - LEFT - RIGHT)
  const top = Math.max(...figure.curves.map((c) => 1 / c.sigma))
  const axisY = H - BOTTOM
  const y = (d: number) => axisY - (d / top) * (axisY - TOP) * 0.94
  const samples = 160
  const path = (c: (typeof figure.curves)[number], from = figure.from, to = figure.to) =>
    Array.from({ length: samples + 1 }, (_, i) => {
      const v = from + ((to - from) * i) / samples
      return `${i === 0 ? 'M' : 'L'}${x(v).toFixed(1)},${y(densityAt(c, v)).toFixed(1)}`
    }).join(' ')
  const first = figure.curves[0]
  const shade = figure.shade && (!figure.shade.after || solved) ? figure.shade : null
  const showStrips = figure.strips === 'always' || (figure.strips === 'after' && solved)
  const single = figure.curves.length === 1
  // eingefärbte Fläche unter der ersten Kurve
  const shadePath = shade
    ? (() => {
        const lo = Math.max(shade.lo ?? figure.from, figure.from)
        const hi = Math.min(shade.hi ?? figure.to, figure.to)
        return `${path(first, lo, hi)} L${x(hi).toFixed(1)},${axisY} L${x(lo).toFixed(1)},${axisY} Z`
      })()
    : null
  const inShade = (v: number) => shade !== null && v >= (shade.lo ?? -Infinity) && v <= (shade.hi ?? Infinity)
  // Mitten der Streifen in σ: −3,5 … 3,5
  const stripCenters = [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5]
  return (
    <figure
      className="mx-auto w-full max-w-sm rounded-xl bg-zinc-50 px-2 py-2"
      data-testid="gauss-curve"
      data-curves={figure.curves.length}
      data-shade={shade ? 'shown' : 'hidden'}
      data-strips={showStrips ? 'shown' : 'hidden'}
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={solved ? figure.solvedWords : figure.words} className="h-auto w-full text-zinc-700">
        <text x={4} y={12} fontSize="11" className="fill-zinc-500">
          {figure.axis}
        </text>
        {shadePath && <path d={shadePath} fill="var(--vec-a)" opacity="0.22" data-testid="gauss-shade" />}
        {single &&
          [-3, -2, -1, 1, 2, 3].map((k) => {
            const v = first.mean + k * first.sigma
            return <line key={k} x1={x(v)} x2={x(v)} y1={axisY} y2={y(densityAt(first, v))} stroke="var(--vec-axis)" strokeWidth="1" strokeDasharray="3 3" />
          })}
        {figure.truth && (
          <g data-testid="gauss-truth">
            <line x1={x(figure.truth.at)} x2={x(figure.truth.at)} y1={TOP - 8} y2={axisY} stroke="var(--vec-b)" strokeWidth="2" strokeDasharray="6 4" />
            <text x={x(figure.truth.at)} y={TOP - 12} fontSize="11" fontWeight="600" textAnchor="middle" fill="var(--vec-b)">
              {figure.truth.label}
            </text>
          </g>
        )}
        {figure.curves.map((c, i) => (
          <g key={i} data-curve={c.name ?? 'messreihe'}>
            <path d={path(c)} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="2.5" />
            {c.name && (
              <text x={x(c.mean) + (figure.truth && Math.abs(x(c.mean) - x(figure.truth.at)) < 14 ? 14 : 0)} y={y(1 / c.sigma) - 6} fontSize="13" fontWeight="700" textAnchor="middle" fill={COLORS[i % COLORS.length]} className="stroke-zinc-50" strokeWidth="3" paintOrder="stroke">
                {c.name}
              </text>
            )}
          </g>
        ))}
        <line x1={LEFT} x2={W - RIGHT} y1={axisY} y2={axisY} stroke="var(--vec-axis)" strokeWidth="1.6" />
        {figure.ticks.map((t) => (
          <g key={t.at} data-tick={t.label || undefined}>
            <line x1={x(t.at)} x2={x(t.at)} y1={axisY} y2={axisY + (t.label ? 5 : 3)} stroke="var(--vec-axis)" strokeWidth="1.4" />
            {t.label && (
              <text x={x(t.at)} y={axisY + 16} fontSize="10" textAnchor="middle" className="fill-zinc-600">
                {t.label}
              </text>
            )}
            {t.name && (
              <text x={x(t.at)} y={axisY + 29} fontSize="9" textAnchor="middle" className="fill-zinc-500">
                {t.name}
              </text>
            )}
          </g>
        ))}
        {single &&
          showStrips &&
          stripCenters.map((k, i) => {
            const v = first.mean + k * first.sigma
            const tail = Math.abs(k) > 3
            return (
              <text
                key={k}
                x={x(v)}
                y={tail ? y(densityAt(first, first.mean + 3 * first.sigma)) - 14 : Math.abs(k) === 2.5 ? axisY - 17 : axisY - 6}
                fontSize="9"
                fontWeight={inShade(v) ? 700 : 500}
                textAnchor="middle"
                className={inShade(v) ? '' : 'fill-zinc-500'}
                fill={inShade(v) ? 'var(--vec-a)' : undefined}
                data-strip={percentText(STRIPS[i])}
              >
                {percentText(STRIPS[i])}
              </text>
            )
          })}
      </svg>
    </figure>
  )
}
