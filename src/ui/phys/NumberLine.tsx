import type { NumberLine as Line } from '../../engine/phys/numberLine.ts'

// Bild „Zahlenstrahl“ (Physik, M10 Schritt 1b-1), nach der Antwort: bei der Genauigkeit einer Angabe der Bereich des wahren
// Werts (eine halbe Einheit der letzten Stelle nach beiden Seiten), beim Runden die Anzeige des Taschenrechners zwischen den
// beiden gerundeten Nachbarn mit der Mitte und einem Pfeil zum Nachbarn, auf den gerundet wird. Kein Abspielen nötig.

const W = 320
const H = 112
const X0 = 22
const X1 = 290
const AXIS = 74

export function NumberLine({ figure }: { figure: Line }) {
  const x = (v: number) => X0 + ((v - figure.from) / (figure.to - figure.from)) * (X1 - X0)
  const mark = x(figure.mark.at)
  const target = figure.target ? x(figure.target.at) : null
  return (
    <figure className="mx-auto w-full max-w-sm rounded-xl bg-zinc-50 px-2 py-2" data-testid="number-line" data-kind={figure.range ? 'bereich' : 'runden'}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figure.words} className="h-auto w-full text-zinc-700">
        {figure.range && (
          <g data-range={`${figure.range.fromLabel}|${figure.range.toLabel}`}>
            <rect x={x(figure.range.from)} y={AXIS - 9} width={x(figure.range.to) - x(figure.range.from)} height={18} rx="3" fill="var(--vec-b)" opacity="0.18" />
            <line x1={x(figure.range.from)} x2={x(figure.range.from)} y1={AXIS - 12} y2={AXIS + 12} stroke="var(--vec-b)" strokeWidth="2" />
            <line x1={x(figure.range.to)} x2={x(figure.range.to)} y1={AXIS - 12} y2={AXIS + 12} stroke="var(--vec-b)" strokeWidth="2" />
            <text x={x(figure.range.from)} y={AXIS - 18} fontSize="11" fontWeight="600" textAnchor="middle" fill="currentColor">
              {figure.range.fromLabel}
            </text>
            <text x={x(figure.range.to)} y={AXIS - 18} fontSize="11" fontWeight="600" textAnchor="middle" fill="currentColor">
              {figure.range.toLabel}
            </text>
          </g>
        )}
        <line x1={X0 - 8} x2={X1 + 8} y1={AXIS} y2={AXIS} stroke="var(--vec-axis)" strokeWidth="2" strokeLinecap="round" />
        {figure.ticks.map((t, i) => (
          <g key={i}>
            <line x1={x(t.at)} x2={x(t.at)} y1={AXIS - (t.major ? 7 : 3.5)} y2={AXIS + (t.major ? 7 : 3.5)} stroke="var(--vec-axis)" strokeWidth={t.major ? 1.6 : 1} />
            {t.label && (
              <text x={x(t.at)} y={AXIS + 21} fontSize="11" textAnchor="middle" fontWeight={target !== null && Math.abs(x(t.at) - target) < 1 ? 700 : 400} className={target !== null && Math.abs(x(t.at) - target) < 1 ? '' : 'fill-zinc-500'} fill={target !== null && Math.abs(x(t.at) - target) < 1 ? 'var(--vec-b)' : undefined}>
                {t.label}
              </text>
            )}
          </g>
        ))}
        <text x={W - 4} y={AXIS + 34} fontSize="10" textAnchor="end" className="fill-zinc-500">
          in {figure.unit}
        </text>
        {figure.half && (
          <g data-half={figure.half.label}>
            <line x1={x(figure.half.at)} x2={x(figure.half.at)} y1={AXIS - 30} y2={AXIS + 9} stroke="var(--vec-axis)" strokeWidth="1.2" strokeDasharray="3 3" />
            <text x={x(figure.half.at)} y={AXIS + 34} fontSize="10" textAnchor="middle" className="fill-zinc-500">
              Mitte {figure.half.label}
            </text>
          </g>
        )}
        {target !== null && (
          <g data-target={figure.target!.label}>
            <circle cx={target} cy={AXIS} r="7" fill="none" stroke="var(--vec-b)" strokeWidth="2" />
            <path d={`M${mark} ${AXIS - 14} Q${(mark + target) / 2} ${AXIS - 30} ${target} ${AXIS - 11}`} fill="none" stroke="var(--vec-b)" strokeWidth="1.6" markerEnd="url(#zahlenstrahl-pfeil)" />
            <defs>
              <marker id="zahlenstrahl-pfeil" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L8 4 L0 8 z" fill="var(--vec-b)" />
              </marker>
            </defs>
          </g>
        )}
        <g data-mark={figure.mark.label}>
          <circle cx={mark} cy={AXIS} r="4.5" fill="var(--vec-a)" />
          <text x={Math.min(Math.max(mark, X0 + 20), X1 - 20)} y={figure.range ? AXIS - 34 : 14} fontSize="12" fontWeight="600" textAnchor="middle" fill="var(--vec-a)">
            {figure.mark.label}
          </text>
        </g>
      </svg>
    </figure>
  )
}
