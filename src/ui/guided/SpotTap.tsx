// „Im Bild antippen“ (allgemein, seit M5 Schritt 2c-1; engine/guided/types.ts, Choice.spot): Ein Bild zeichnet nummerierte
// Stellen (Flächen wie Felder eines Diagramms oder Streifen entlang einer Kurve) und bekommt vom geführten Bildschirm, welche
// Stellen sich noch antippen lassen, welche falsch angetippt wurden und welche richtig ist. Jedes Bild rechnet die Umrisse
// seiner Stellen selbst (in seinen eigenen Koordinaten) und setzt diese Bausteine in sein SVG: TapLayer zweimal (unter den
// Linien die Farben, ganz oben die Flächen zum Antippen) und SpotMark für die Nummern. Die Flächen zum Antippen sind für
// Vorlesehilfen unsichtbar: Dieselben Antworten stehen als Knöpfe unter dem Bild (Tastatur, Vorlesehilfe, kleine Stellen).

export type SpotTap = {
  // Stellen, die sich noch antippen lassen (vor dem Lösen alle, die noch nicht falsch angetippt wurden)
  readonly open: ReadonlySet<string>
  // falsch angetippte Stellen (rot)
  readonly wrong: ReadonlySet<string>
  // die richtige Stelle, sobald der Schritt gelöst ist (grün)
  readonly found: string | null
  readonly onTap: (spot: string) => void
}

// Umriss einer Stelle als SVG-Pfad: Fläche (Feld) oder, mit strip, Streifen dieser Breite entlang des Pfads (Abschnitt einer
// Kurve)
export type TapShape = { readonly spot: string; readonly d: string; readonly strip?: number }

type SpotState = 'open' | 'wrong' | 'found' | 'idle'

function spotState(tap: SpotTap | undefined, spot: string): SpotState {
  if (!tap) return 'idle'
  if (tap.found === spot) return 'found'
  if (tap.wrong.has(spot)) return 'wrong'
  return tap.open.has(spot) ? 'open' : 'idle'
}

// part „under“: Farben falsch und richtig angetippter Stellen (unter die Linien des Bilds setzen); part „over“: unsichtbare
// Flächen zum Antippen (zuletzt setzen)
export function TapLayer({ shapes, tap, part }: { shapes: readonly TapShape[]; tap: SpotTap; part: 'under' | 'over' }) {
  if (part === 'under')
    return (
      <g aria-hidden>
        {shapes.map((shape) => {
          const state = spotState(tap, shape.spot)
          if (state !== 'wrong' && state !== 'found') return null
          const color = state === 'wrong' ? 'red' : 'green'
          return shape.strip ? (
            <path
              key={shape.spot}
              d={shape.d}
              fill="none"
              className={color === 'red' ? 'stroke-red-200' : 'stroke-green-200'}
              strokeWidth={shape.strip * 0.55}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <path key={shape.spot} d={shape.d} className={color === 'red' ? 'fill-red-100' : 'fill-green-100'} />
          )
        })}
      </g>
    )
  return (
    <g aria-hidden data-taps="">
      {shapes
        .filter((shape) => tap.open.has(shape.spot))
        .map((shape) => (
          <path
            key={shape.spot}
            d={shape.d}
            fill={shape.strip ? 'none' : 'transparent'}
            stroke={shape.strip ? 'transparent' : undefined}
            strokeWidth={shape.strip}
            strokeLinecap="round"
            strokeLinejoin="round"
            data-tap={shape.spot}
            style={{ cursor: 'pointer' }}
            onClick={() => tap.onTap(shape.spot)}
          />
        ))}
    </g>
  )
}

// Nummer einer Stelle: Kreis mit Zahl, rot nach falschem Antippen, grün als Lösung. Steht die Nummer in ihrer Fläche (Feld),
// geht ein Tipp auf sie an die Fläche darunter weiter; steht sie neben ihrer Stelle (Abschnitt einer Kurve), lässt sie sich
// mit hit selbst antippen (Kreis mit diesem Radius; das Bild sorgt dafür, dass sich diese Kreise nicht überlappen)
export function SpotMark({ x, y, spot, tap, hit }: { x: number; y: number; spot: string; tap?: SpotTap; hit?: number }) {
  const state = spotState(tap, spot)
  const ring = state === 'wrong' ? 'stroke-red-700' : state === 'found' ? 'stroke-green-700' : 'stroke-zinc-700'
  const fill = state === 'wrong' ? 'fill-red-100' : state === 'found' ? 'fill-green-100' : 'fill-surface'
  return (
    <g data-spot={spot} data-state={state} pointerEvents={hit ? undefined : 'none'}>
      <circle cx={x} cy={y} r={9.5} className={`${fill} ${ring}`} strokeWidth={state === 'found' || state === 'wrong' ? 2.4 : 1.4} />
      <text x={x} y={y + 4} fontSize={11.5} fontWeight={700} textAnchor="middle" className="fill-zinc-900" aria-hidden>
        {spot}
      </text>
      {tap && hit && state === 'open' && (
        <circle cx={x} cy={y} r={hit} fill="transparent" aria-hidden data-tap={spot} style={{ cursor: 'pointer' }} onClick={() => tap.onTap(spot)} />
      )}
    </g>
  )
}
