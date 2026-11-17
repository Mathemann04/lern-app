import type { SetLinesFigure } from '../../engine/analysis/signChart.ts'
import { FitWidth } from '../FitWidth.tsx'
import { Formula } from '../Formula.tsx'

// Bild „Bedingungen auf der Zahlengerade“ (M13 Schritt 5a-3, Definitionsbereich): je Bedingung eine Zeile mit ihrer Lösung
// (blau), darunter der Definitionsbereich in der Farbe des Gebiets. Die Stellen stehen in gleichen Abständen wie beim
// Vorzeichenschema (nicht maßstäblich); gefüllter Punkt: gehört dazu, leerer Punkt: gehört nicht dazu. Was in allen Zeilen
// markiert ist, bildet die letzte Zeile. Reines HTML mit KaTeX für die Beschriftungen; die Engine (signChart.ts) rechnet alles.

const ROW_COLOR = 'var(--vec-a)'

// markierte Stücke als durchgehende Balken: Nachbarn ohne Punkt dazwischen gehören zu einem Balken (erstes und letztes Stück)
function runs(segments: readonly boolean[], points: readonly (boolean | null)[]): [number, number][] {
  const out: [number, number][] = []
  for (let k = 0; k < segments.length; k++) {
    if (!segments[k]) continue
    const start = k
    while (k + 1 < segments.length && segments[k + 1] && points[k] === null) k++
    out.push([start, k])
  }
  return out
}

export function SetLines({ figure, label = 'Bedingungen auf der Zahlengerade' }: { figure: SetLinesFigure; label?: string }) {
  const n = figure.points.length
  // Stelle k in Prozent der Breite; die Enden stehen für −∞ und +∞
  const pos = (k: number) => ((k + 1) / (n + 1)) * 100
  const from = (k: number) => (k === 0 ? 0 : pos(k - 1))
  const to = (k: number) => (k === n ? 100 : pos(k))
  return (
    <figure className="space-y-1 rounded-xl border border-zinc-200 bg-surface px-3 py-3" data-testid="set-lines" aria-label={label}>
      <figcaption className="text-sm text-zinc-600">{label}</figcaption>
      {figure.rows.map((row, i) => {
        const color = row.result ? undefined : ROW_COLOR
        return (
          <div key={i} className={row.result ? 'mt-1 border-t border-zinc-200 pt-2' : ''} data-row={row.result ? 'result' : 'condition'}>
            <FitWidth className={row.result ? 'font-medium text-accent-800' : 'text-sm text-zinc-700'} min={0.6}>
              <Formula tex={row.label} />
            </FitWidth>
            <div className="relative h-6" aria-hidden="true">
              <div className="absolute inset-x-0 top-1/2 h-px bg-zinc-300" />
              {/* Pfeil: die Zahlengerade geht nach rechts weiter */}
              <div className="absolute top-1/2 right-0 size-1.5 -translate-y-1/2 rotate-45 border-t border-r border-zinc-400" />
              {runs(row.segments, row.points).map(([a, b]) => (
                <div
                  key={`s${a}`}
                  className={`absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full ${row.result ? 'bg-accent-600' : ''}`}
                  style={{ left: `${from(a)}%`, width: `${to(b) - from(a)}%`, ...(color ? { background: color } : {}) }}
                  data-segment={a}
                />
              ))}
              {row.points.map((filled, k) =>
                filled === null ? null : (
                  <span
                    key={`p${k}`}
                    className={`absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${row.result ? `border-accent-600 ${filled ? 'bg-accent-600' : 'bg-surface'}` : filled ? '' : 'bg-surface'}`}
                    style={{ left: `${pos(k)}%`, ...(color ? { borderColor: color, ...(filled ? { background: color } : {}) } : {}) }}
                    data-point={filled ? 'in' : 'out'}
                  />
                ),
              )}
            </div>
          </div>
        )
      })}
      <div className="relative h-7 text-sm text-zinc-700">
        {figure.points.map((tex, k) => (
          <span key={k} className="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: `${pos(k)}%` }}>
            <Formula tex={tex} />
          </span>
        ))}
      </div>
    </figure>
  )
}
