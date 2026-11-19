import type { TargetFigure as Target } from '../../engine/phys/deviation.ts'

// Bild „Zielscheibe“ (Physik, M10 Schritt 1b-2b): Messreihe als Treffer auf einer Scheibe, die Mitte ist der wahre Wert. Wie weit
// die Treffer untereinander streuen, zeigt die zufällige Abweichung; wie weit ihr Schwerpunkt (Kreuz) neben der Mitte liegt, die
// systematische. Das Kreuz und der Pfeil von der Mitte zum Schwerpunkt erscheinen erst nach der Antwort. Kein Abspielen, darum
// auch bei „Bewegung reduzieren“ gleich. compact: kleiner, als Antwort zum Antippen.

const SIZE = 200
const R = 92
const C = SIZE / 2

export function TargetFigure({ figure, solved, compact = false }: { figure: Target; solved: boolean; compact?: boolean }) {
  if (figure.after && !solved) return null
  const px = (x: number) => C + x * R
  const py = (y: number) => C - y * R
  const showCenter = solved
  const shifted = Math.hypot(figure.center.x, figure.center.y) > 0.05
  return (
    <figure
      className={`mx-auto w-full ${compact ? 'max-w-40' : 'max-w-56'} rounded-xl bg-zinc-50 px-2 py-2`}
      data-testid="target-figure"
      data-class={`${figure.cls.spread}-${figure.cls.offset ? 'versatz' : 'mitte'}`}
      data-center={showCenter ? 'shown' : 'hidden'}
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={solved ? figure.solvedWords : figure.words} className="h-auto w-full">
        {[1, 0.75, 0.5, 0.25].map((r, i) => (
          <circle key={r} cx={C} cy={C} r={r * R} className={i % 2 === 0 ? 'fill-zinc-200' : 'fill-zinc-100'} stroke="var(--vec-axis)" strokeWidth="1" />
        ))}
        <line x1={C - 6} x2={C + 6} y1={C} y2={C} stroke="var(--vec-axis)" strokeWidth="1.5" />
        <line x1={C} x2={C} y1={C - 6} y2={C + 6} stroke="var(--vec-axis)" strokeWidth="1.5" />
        {showCenter && shifted && (
          <line x1={C} y1={C} x2={px(figure.center.x)} y2={py(figure.center.y)} stroke="var(--vec-b)" strokeWidth="2" strokeDasharray="4 3" data-testid="target-offset" />
        )}
        {figure.hits.map((h, i) => (
          <circle key={i} cx={px(h.x)} cy={py(h.y)} r="4.2" fill="var(--vec-a)" className="stroke-zinc-50" strokeWidth="1.5" data-hit={i + 1} />
        ))}
        {showCenter && (
          <g data-testid="target-center" stroke="var(--vec-b)" strokeWidth="3" strokeLinecap="round">
            <line x1={px(figure.center.x) - 7} x2={px(figure.center.x) + 7} y1={py(figure.center.y) - 7} y2={py(figure.center.y) + 7} />
            <line x1={px(figure.center.x) - 7} x2={px(figure.center.x) + 7} y1={py(figure.center.y) + 7} y2={py(figure.center.y) - 7} />
          </g>
        )}
      </svg>
      {(figure.label || figure.after || (showCenter && !compact)) && (
        <figcaption className="mt-1 space-y-0.5 text-center">
          {figure.label && <span className="block text-sm font-semibold text-zinc-700">Scheibe {figure.label}</span>}
          {figure.after && <span className="block text-xs text-zinc-600">So sieht eine Messreihe mit dieser Abweichung auf der Zielscheibe aus.</span>}
          {showCenter && !compact && (
            <span className="block text-xs text-zinc-600">
              <span className="font-semibold" style={{ color: 'var(--vec-b)' }}>
                ×
              </span>{' '}
              Schwerpunkt der Treffer (Mittelwert)
            </span>
          )}
        </figcaption>
      )}
    </figure>
  )
}
