import type { SeriesFigure } from '../../engine/phys/series.ts'

// Bild „Messreihe“ (Physik, M10 Schritt 1b-2a): die Messwerte als Punkte über der Nummer der Messung, der Mittelwert als
// gestrichelte Linie, die Abweichungen als Striche vom Punkt zur Linie (nach oben und nach unten, sie heben sich auf) und das
// Band x̄ ± k·σ. Was die Frage des Schritts verriete (Mittelwert, Band), erscheint erst nach der Antwort. Kein Abspielen
// nötig, darum auch bei „Bewegung reduzieren“ gleich.

const W = 320
const H = 196
const LEFT = 48
const RIGHT = 12
const TOP = 22
const BOTTOM = 34

export function SeriesChart({ figure, solved }: { figure: SeriesFigure; solved: boolean }) {
  const y = (v: number) => TOP + ((figure.to - v) / (figure.to - figure.from)) * (H - TOP - BOTTOM)
  const n = figure.points.length
  const x = (i: number) => LEFT + ((i + 0.5) / n) * (W - LEFT - RIGHT)
  const showMean = figure.mean !== undefined && (figure.reveal !== 'mean' || solved)
  const showBand = figure.band !== undefined && (figure.reveal !== 'band' || solved)
  const meanY = figure.mean ? y(figure.mean.at) : 0
  const label = solved ? figure.solvedWords : figure.words
  return (
    <figure
      className="mx-auto w-full max-w-sm rounded-xl bg-zinc-50 px-2 py-2"
      data-testid="series-chart"
      data-mean={showMean ? 'shown' : 'hidden'}
      data-band={showBand ? 'shown' : 'hidden'}
      data-deviations={figure.deviations ? 'shown' : 'hidden'}
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full text-zinc-700">
        <text x={4} y={12} fontSize="11" className="fill-zinc-500">
          {figure.sym} in {figure.unit}
        </text>
        {showBand && (
          <g data-band-label={figure.band!.label}>
            <rect x={LEFT} y={y(figure.band!.to)} width={W - LEFT - RIGHT} height={y(figure.band!.from) - y(figure.band!.to)} fill="var(--vec-b)" opacity="0.16" />
            <line x1={LEFT} x2={W - RIGHT} y1={y(figure.band!.to)} y2={y(figure.band!.to)} stroke="var(--vec-b)" strokeWidth="1" opacity="0.6" />
            <line x1={LEFT} x2={W - RIGHT} y1={y(figure.band!.from)} y2={y(figure.band!.from)} stroke="var(--vec-b)" strokeWidth="1" opacity="0.6" />
            {/* Legende oben rechts, damit kein Punkt sie verdeckt */}
            <rect x={W - RIGHT - 58} y={4} width={12} height={9} rx="2" fill="var(--vec-b)" opacity="0.35" />
            <text x={W - RIGHT - 42} y={12} fontSize="11" fontWeight="600" fill="var(--vec-b)">
              {figure.band!.label}
            </text>
          </g>
        )}
        {figure.ticks.map((t) => (
          <g key={t.at}>
            <line x1={LEFT} x2={W - RIGHT} y1={y(t.at)} y2={y(t.at)} stroke="var(--vec-axis)" strokeWidth="1" opacity="0.35" />
            <text x={LEFT - 5} y={y(t.at) + 4} fontSize="10" textAnchor="end" className="fill-zinc-500">
              {t.label}
            </text>
          </g>
        ))}
        <line x1={LEFT} x2={LEFT} y1={TOP - 6} y2={H - BOTTOM} stroke="var(--vec-axis)" strokeWidth="1.6" />
        <line x1={LEFT} x2={W - RIGHT} y1={H - BOTTOM} y2={H - BOTTOM} stroke="var(--vec-axis)" strokeWidth="1.6" />
        {figure.points.map((_, i) => (
          <text key={i} x={x(i)} y={H - BOTTOM + 14} fontSize="10" textAnchor="middle" className="fill-zinc-500">
            {i + 1}
          </text>
        ))}
        <text x={(LEFT + W - RIGHT) / 2} y={H - 4} fontSize="10" textAnchor="middle" className="fill-zinc-500">
          Nummer der Messung
        </text>
        {showMean && (
          <g data-mean-label={figure.mean!.label}>
            {figure.deviations &&
              figure.points.map((p, i) => <line key={i} x1={x(i)} x2={x(i)} y1={y(p.at)} y2={meanY} stroke="var(--vec-a)" strokeWidth="2" opacity="0.55" data-deviation={i + 1} />)}
            <line x1={LEFT} x2={W - RIGHT} y1={meanY} y2={meanY} stroke="var(--vec-b)" strokeWidth="2" strokeDasharray="6 4" />
            <text x={W - RIGHT - 2} y={meanY - 5} fontSize="11" fontWeight="600" textAnchor="end" fill="var(--vec-b)" className="stroke-zinc-50" strokeWidth="3" paintOrder="stroke">
              {figure.mean!.label}
            </text>
          </g>
        )}
        {figure.points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.at)} r="4.5" fill="var(--vec-a)" data-point={p.label} />
        ))}
      </svg>
    </figure>
  )
}
