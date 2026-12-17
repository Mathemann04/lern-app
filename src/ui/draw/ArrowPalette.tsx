import type { ArrowChoice, ArrowGroup, ArrowOption } from '../../engine/check/freeTask.ts'
import { RichText } from '../RichText.tsx'

// Pfeile setzen (M11 Schritt 2b-2, docs/PLAN-M11.md; allgemein gebaut, auch für Physik „Freikörperbild antippen“): je Gruppe
// (Anschluss) eine Reihe Kacheln, je Wirkungslinie bzw. Moment eine. Antippen schaltet wie die Orbital-Kästchen der Chemie:
// kein Pfeil → Pfeil → umgedreht → kein Pfeil. Das Bild darüber zeichnet die Engine aus derselben Wahl (ArrowSetting.figure).
// Markierte Gruppen (falsch oder noch leer) bekommen nach dem Prüfen einen roten bzw. gelben Rand.

type Props = {
  groups: readonly ArrowGroup[]
  choice: ArrowChoice
  onChange: (next: ArrowChoice) => void
  // je Gruppe ein Eintrag: markiert?
  marks?: readonly (readonly boolean[])[] | null
  markTone?: 'red' | 'amber'
  disabled?: boolean
}

const next = (s: 0 | 1 | 2): 0 | 1 | 2 => (s === 0 ? 1 : s === 1 ? 2 : 0)

export function ArrowPalette({ groups, choice, onChange, marks = null, markTone = 'red', disabled = false }: Props) {
  function tap(id: string) {
    const s = next(choice[id] ?? 0)
    // ohne Pfeil fällt der Eintrag weg: Gleiche Wahl heißt gleiche Daten (die Rückmeldung bleibt, solange sich nichts ändert)
    const rest: Record<string, 0 | 1 | 2> = Object.fromEntries(Object.entries(choice).filter(([k]) => k !== id))
    onChange(s === 0 ? rest : { ...rest, [id]: s })
  }
  return (
    <div className="space-y-3" data-testid="arrow-palette">
      {!disabled && <p className="text-sm text-zinc-600">Tippen schaltet einen Pfeil: an, umgedreht, wieder aus.</p>}
      {groups.map((g, gi) => {
        const marked = marks?.[gi]?.[0] === true
        const tone = marked ? (markTone === 'red' ? 'border-red-300 bg-red-50' : 'border-amber-300 bg-amber-50') : 'border-zinc-200'
        // Überschrift über der ersten Gruppe eines Teils (mehrere Teile, M11 Schritt 2c-3)
        const heading = g.section !== undefined && g.section !== groups[gi - 1]?.section ? g.section : null
        return (
          <div key={g.id} className="space-y-2">
            {heading && (
              <h3 className="pt-1 text-sm font-bold text-zinc-800" data-testid="arrow-section">
                {heading}
              </h3>
            )}
            <fieldset className={`min-w-0 rounded-2xl border-2 px-3 pt-1 pb-3 ${tone}`} data-group={g.id} data-marked={marked ? markTone : undefined}>
              <legend className="px-1 text-sm font-semibold text-zinc-800">
                <RichText text={g.title} inline />
              </legend>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {g.options.map((o) => (
                  <ArrowTile key={o.id} option={o} state={choice[o.id] ?? 0} disabled={disabled} onTap={() => tap(o.id)} />
                ))}
              </div>
            </fieldset>
          </div>
        )
      })}
    </div>
  )
}

function ArrowTile({ option, state, disabled, onTap }: { option: ArrowOption; state: 0 | 1 | 2; disabled: boolean; onTap: () => void }) {
  const on = state > 0
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={on}
      aria-label={`${option.speech}: ${on ? option.senseWords[state - 1] : 'kein Pfeil'}`}
      onClick={onTap}
      data-option={option.id}
      data-state={state}
      className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border-2 bg-surface px-1 py-1 text-xs leading-tight font-medium transition-colors disabled:cursor-default ${
        on ? '' : 'border-zinc-200 text-zinc-600 hover:border-zinc-400 disabled:hover:border-zinc-200'
      }`}
      style={on ? { borderColor: 'var(--vec-a)', color: 'var(--vec-a)' } : undefined}
    >
      <Glyph senses={option.senses} state={state} />
      <RichText text={option.word} inline className="max-w-full text-center break-words" />
    </button>
  )
}

// Zeichen auf der Kachel: ohne Pfeil die Linie grau, sonst der Pfeil in seiner Richtung (y nach oben), beim Moment der Bogen
function Glyph({ senses, state }: { senses: ArrowOption['senses']; state: 0 | 1 | 2 }) {
  const color = state === 0 ? 'var(--color-zinc-400)' : 'var(--vec-a)'
  const width = state === 0 ? 1.6 : 2.2
  if (senses === null) {
    const r = 7
    const ccw = state !== 2
    // Bogen um die Mitte, offen oben rechts (wie die Drehpfeile im Bild)
    const a0 = ccw ? -35 : 215
    const a1 = ccw ? 215 : -35
    const at = (a: number) => [r * Math.cos((a * Math.PI) / 180), -r * Math.sin((a * Math.PI) / 180)]
    const [sx, sy] = at(a0)
    const [ex, ey] = at(a1)
    const a = (a1 * Math.PI) / 180
    const tx = ccw ? -Math.sin(a) : Math.sin(a)
    const ty = ccw ? -Math.cos(a) : Math.cos(a)
    const tip = [ex + tx * 2.5, ey + ty * 2.5]
    const base = [tip[0] - tx * 5, tip[1] - ty * 5]
    const head = `M${tip[0]} ${tip[1]}L${base[0] - ty * 2.2} ${base[1] + tx * 2.2}L${base[0] + ty * 2.2} ${base[1] - tx * 2.2}Z`
    return (
      <svg viewBox="-12 -12 24 24" className="size-6" aria-hidden>
        <path d={`M${sx} ${sy}A${r} ${r} 0 1 ${ccw ? 0 : 1} ${ex} ${ey}`} fill="none" stroke={color} strokeWidth={width} />
        {state > 0 && <path d={head} fill={color} />}
      </svg>
    )
  }
  const theta = state === 2 ? senses[1] : senses[0]
  const ux = Math.cos((theta * Math.PI) / 180)
  const uy = -Math.sin((theta * Math.PI) / 180)
  const L = 9
  const tail = [-ux * L, -uy * L]
  const tip = [ux * L, uy * L]
  if (state === 0)
    return (
      <svg viewBox="-12 -12 24 24" className="size-6" aria-hidden>
        <line x1={tail[0]} y1={tail[1]} x2={tip[0]} y2={tip[1]} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray="2.5 2.5" />
      </svg>
    )
  const base = [tip[0] - ux * 5.5, tip[1] - uy * 5.5]
  const head = `M${tip[0]} ${tip[1]}L${base[0] - uy * 2.6} ${base[1] + ux * 2.6}L${base[0] + uy * 2.6} ${base[1] - ux * 2.6}Z`
  return (
    <svg viewBox="-12 -12 24 24" className="size-6" aria-hidden>
      <line x1={tail[0]} y1={tail[1]} x2={base[0]} y2={base[1]} stroke={color} strokeWidth={width} />
      <path d={head} fill={color} />
    </svg>
  )
}
