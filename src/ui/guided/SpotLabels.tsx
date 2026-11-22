import { useState } from 'react'
import { isRightTarget } from '../../engine/guided/match.ts'
import type { MatchRow, MatchStep } from '../../engine/guided/types.ts'
import type { ExplanationDetail } from '../../state/storage.ts'
import { FigureById } from '../FigureById.tsx'
import { RichText } from '../RichText.tsx'
import type { SpotTap } from './SpotTap.tsx'

// „Beschriften“ (allgemein, seit M5 Schritt 2c-2; engine/guided/types.ts, MatchRow.spot): Zuordnen mit nummerierten Stellen im
// Bild. Oben das Bild, darunter die gewählte Nummer mit den Namen zum Antippen, dann alle Nummern mit ihrem Namen und
// „Prüfen“. Eine Nummer wählt man im Bild oder in der Liste; nach einem Namen springt die Auswahl zur nächsten Nummer ohne
// Namen. So bleiben Bild und Namen auch am Handy nah beieinander. Geprüft wird einmal wie beim Zuordnen; danach sind die
// Stellen im Bild grün bzw. rot, und in der Liste steht bei jeder falschen Nummer der richtige Name und bei einer typischen
// Verwechslung „Warum ist das falsch?“.

type Props = {
  figure: string
  match: MatchStep
  checked: boolean
  detail: ExplanationDetail
  onCheck: (assigned: Readonly<Record<string, string>>) => void
}

const plain = (text: string) => text.replace(/\$/g, '')

export function SpotLabels({ figure, match, checked, detail, onCheck }: Props) {
  const rows = match.rows
  const [assigned, setAssigned] = useState<Record<string, string>>({})
  const [active, setActive] = useState<string | null>(rows[0]?.id ?? null)
  const [whyOpen, setWhyOpen] = useState<string[]>([])
  const current = checked ? undefined : rows.find((r) => r.id === active)
  const complete = rows.every((r) => assigned[r.id] !== undefined)
  const nameOf = (id: string | undefined) => match.targets.find((t) => t.id === id)?.content
  const isRight = (row: MatchRow) => isRightTarget(row, assigned[row.id])
  // passt ein Name zu mehreren Nummern? (sonst verriete der Hinweis, dass jeder Name genau einmal vorkommt)
  const shared = match.targets.length < rows.length

  const tap: SpotTap = {
    open: new Set(checked ? [] : rows.map((r) => r.spot!)),
    wrong: new Set(checked ? rows.filter((r) => !isRight(r)).map((r) => r.spot!) : []),
    found: new Set(checked ? rows.filter(isRight).map((r) => r.spot!) : []),
    active: current?.spot ?? null,
    onTap: (spot) => {
      const row = rows.find((r) => r.spot === spot)
      if (row && !checked) setActive(row.id)
    },
  }

  function choose(target: string) {
    if (!current) return
    const next = { ...assigned, [current.id]: target }
    setAssigned(next)
    // weiter zur nächsten Nummer ohne Namen: erst die folgenden, dann von vorn
    const i = rows.indexOf(current)
    const after = [...rows.slice(i + 1), ...rows.slice(0, i)]
    setActive(after.find((r) => next[r.id] === undefined)?.id ?? null)
  }

  return (
    <div className="space-y-4" data-testid="spot-labels">
      <FigureById id={figure} tap={tap} />
      {!checked && (
        <p className="text-sm text-zinc-600">
          Wähle eine Nummer im Bild oder in der Liste, dann ihren Namen.
          {shared && ' Derselbe Name kann zu mehreren Nummern passen.'} Zum Schluss tippe auf „Prüfen“.
        </p>
      )}
      {current && (
        <div className="space-y-2 rounded-2xl border-2 border-accent-600 bg-accent-50 p-3" data-testid="label-picker" data-spot={current.spot}>
          <p className="flex items-center gap-2 font-semibold">
            <SpotBadge spot={current.spot!} state="active" />
            <span>
              <RichText text={current.content} inline />: Welcher Name passt?
            </span>
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label={`Namen für ${plain(current.content)}`}>
            {match.targets.map((t) => {
              const chosen = assigned[current.id] === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => choose(t.id)}
                  className={`min-h-11 rounded-xl border-2 px-3 py-1.5 font-medium ${
                    chosen ? 'border-accent-700 bg-accent-700 text-on-accent' : 'border-zinc-300 bg-surface hover:border-accent-600'
                  }`}
                >
                  <RichText text={t.content} inline />
                </button>
              )
            })}
          </div>
        </div>
      )}
      <ol className={checked ? 'space-y-2' : 'grid grid-cols-2 gap-2 sm:grid-cols-3'} aria-label="Beschriftung">
        {rows.map((row) => {
          const name = nameOf(assigned[row.id])
          if (!checked)
            return (
              <li key={row.id}>
                <button
                  type="button"
                  aria-pressed={active === row.id}
                  onClick={() => setActive(row.id)}
                  data-row={row.spot}
                  className={`flex min-h-11 w-full items-center gap-2 rounded-xl border-2 px-2 py-1.5 text-left ${
                    active === row.id ? 'border-accent-600 bg-accent-50' : 'border-zinc-200 bg-surface hover:border-accent-600'
                  }`}
                >
                  <SpotBadge spot={row.spot!} state={active === row.id ? 'active' : 'open'} />
                  <span className="sr-only">{plain(row.content)}: </span>
                  {name ? <RichText text={name} inline /> : <span className="text-zinc-600">noch offen</span>}
                </button>
              </li>
            )
          const right = isRight(row)
          const trap = right ? undefined : row.traps.find((t) => t.target === assigned[row.id])
          const note = right ? row.alsoRight?.find((a) => a.target === assigned[row.id])?.note : undefined
          return (
            <li
              key={row.id}
              className={`space-y-2 rounded-2xl border-2 px-3 py-2 ${right ? 'border-green-600 bg-green-50' : 'border-red-300 bg-red-50'}`}
              data-verdict={right ? 'right' : 'wrong'}
              data-row={row.spot}
            >
              <p className="flex items-center gap-2">
                <SpotBadge spot={row.spot!} state={right ? 'found' : 'wrong'} />
                <span>
                  <RichText text={row.content} inline />: <RichText text={name ?? ''} inline />
                </span>
                <span className={right ? 'text-green-700' : 'text-red-700'} aria-hidden>
                  {right ? '✓' : '✗'}
                </span>
                <span className="sr-only">{right ? 'richtig' : 'falsch'}</span>
              </p>
              {note && <RichText text={note} className="text-sm text-zinc-800" />}
              {!right && (
                <p className="text-sm font-semibold text-red-800">
                  Richtig wäre: <RichText text={nameOf(row.answer) ?? ''} inline />
                </p>
              )}
              {trap &&
                (whyOpen.includes(row.id) ? (
                  <RichText text={trap.whyWrong[detail]} className="text-zinc-800" />
                ) : (
                  <button
                    type="button"
                    onClick={() => setWhyOpen((ids) => [...ids, row.id])}
                    className="rounded-xl border border-red-200 bg-surface px-4 py-2.5 font-medium text-red-800 hover:bg-red-100"
                  >
                    Warum ist das falsch?
                  </button>
                ))}
            </li>
          )
        })}
      </ol>
      {!checked && (
        <button
          type="button"
          onClick={() => onCheck(assigned)}
          disabled={!complete}
          className="w-full rounded-xl bg-accent-700 px-4 py-3 text-lg font-medium text-on-accent hover:bg-accent-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-600"
        >
          Prüfen
        </button>
      )}
    </div>
  )
}

// Nummer wie im Bild (Kreis mit Zahl), damit Liste und Bild zusammengehören
function SpotBadge({ spot, state }: { spot: string; state: 'open' | 'active' | 'found' | 'wrong' }) {
  const tone =
    state === 'active'
      ? 'border-accent-700 bg-accent-700 text-on-accent'
      : state === 'found'
        ? 'border-green-700 bg-green-100 text-zinc-900'
        : state === 'wrong'
          ? 'border-red-700 bg-red-100 text-zinc-900'
          : 'border-zinc-700 bg-surface text-zinc-900'
  return (
    <span aria-hidden className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${tone}`}>
      {spot}
    </span>
  )
}
