import type { Choice } from '../../engine/guided/types.ts'
import type { TrussFigure as TrussFigureData } from '../../engine/mech/trussFigure.ts'
import type { ExplanationDetail } from '../../state/storage.ts'
import { RichText } from '../RichText.tsx'
import { TrussFigure } from '../draw/TrussFigure.tsx'

// Nullstäbe antippen (M11 Schritt 5a): Stäbe im Bild oder über ihre Nummern an- und abwählen, einmal prüfen. Danach ist jeder
// Stab im Bild markiert, und zu jedem falschen und jedem vergessenen Stab steht der Grund darunter.

type Props = {
  figure: TrussFigureData
  choices: readonly Choice[]
  selected: readonly string[]
  checked: boolean
  detail: ExplanationDetail
  onToggle: (choice: Choice) => void
  onCheck: () => void
}

type Verdict = 'hit' | 'wrong' | 'missed'

const verdictOf = (c: Choice, selected: readonly string[]): Verdict | null =>
  c.correct ? (selected.includes(c.id) ? 'hit' : 'missed') : selected.includes(c.id) ? 'wrong' : null

const WORD: Readonly<Record<Verdict, string>> = { hit: 'richtig', wrong: 'kein Nullstab', missed: 'vergessen' }
const TONE: Readonly<Record<Verdict, string>> = {
  hit: 'border-green-600 bg-green-50',
  wrong: 'border-red-300 bg-red-50',
  missed: 'border-amber-400 bg-amber-50',
}

export function RodPick({ figure, choices, selected, checked, detail, onToggle, onCheck }: Props) {
  const verdicts = new Map(checked ? choices.flatMap((c) => { const v = verdictOf(c, selected); return v ? [[c.id, v] as const] : [] }) : [])
  const byRod = Object.fromEntries(choices.flatMap((c) => { const v = verdicts.get(c.id); return v ? [[c.rod!, v]] : [] }))
  const bad = choices.filter((c) => verdicts.get(c.id) === 'wrong' || verdicts.get(c.id) === 'missed')
  return (
    <div className="space-y-3" data-testid="rod-pick">
      <TrussFigure
        figure={figure}
        pick={{
          selected: new Set(choices.filter((c) => selected.includes(c.id)).map((c) => c.rod!)),
          verdicts: checked ? byRod : undefined,
          onToggle: checked
            ? undefined
            : (rod) => {
                const c = choices.find((x) => x.rod === rod)
                if (c) onToggle(c)
              },
        }}
      />
      {!checked && <p className="text-sm text-zinc-600">Tippe die Stäbe im Bild oder ihre Nummern an und dann auf „Prüfen“.</p>}
      <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8" aria-label="Stäbe">
        {choices.map((c) => {
          const on = selected.includes(c.id)
          const v = verdicts.get(c.id)
          return (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={v ? `${c.content}: ${WORD[v]}` : c.content}
                disabled={checked}
                data-rod={c.rod! + 1}
                data-verdict={v}
                onClick={() => onToggle(c)}
                className={`flex min-h-11 w-full items-center justify-center rounded-xl border-2 text-lg font-medium tabular-nums transition-colors ${v ? TONE[v] : on ? 'border-accent-600 bg-accent-50' : checked ? 'border-zinc-200 text-zinc-500' : 'border-zinc-200 bg-surface hover:border-accent-600'}`}
              >
                {c.rod! + 1}
              </button>
            </li>
          )
        })}
      </ul>
      {bad.length > 0 && (
        <ul className="space-y-2" aria-label="Was nicht stimmte">
          {bad.map((c) => {
            const v = verdicts.get(c.id)!
            const why = v === 'wrong' ? c.whyWrong : c.whyMissed
            return (
              <li key={c.id} className={`rounded-2xl border-2 px-3 py-2 ${TONE[v]}`} data-why={v}>
                <p className={`text-sm font-semibold ${v === 'wrong' ? 'text-red-800' : 'text-amber-800'}`}>
                  {c.content}: {WORD[v]}
                </p>
                {why && <RichText text={why[detail]} className="block text-zinc-800" />}
              </li>
            )
          })}
        </ul>
      )}
      {!checked && (
        <button
          type="button"
          onClick={onCheck}
          disabled={selected.length === 0}
          className="w-full rounded-xl bg-accent-700 px-4 py-3 text-lg font-medium text-on-accent hover:bg-accent-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-600"
        >
          Prüfen
        </button>
      )}
    </div>
  )
}
