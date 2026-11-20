import type { Choice } from '../../engine/guided/types.ts'
import type { ForceFigure as ForceFigureData } from '../../engine/phys/forces.ts'
import type { ExplanationDetail } from '../../state/storage.ts'
import { RichText } from '../RichText.tsx'
import { ForceFigure, type ForceVerdict } from './ForceFigure.tsx'

// Freikörperbild antippen (Physik, M10 Schritt 3a-1, Entwurf vom 15.11.2026): Kräfte im Bild oder in der Liste an- und
// abwählen, einmal prüfen. Danach steht bei jeder Kraft „richtig“, „gehört nicht dazu“ mit Begründung, „vergessen“ mit
// Begründung oder „richtig weggelassen“; das Bild zeigt das richtige Freikörperbild.

type Props = {
  figure: ForceFigureData
  choices: readonly Choice[]
  selected: readonly string[]
  checked: boolean
  detail: ExplanationDetail
  onToggle: (choice: Choice) => void
  onCheck: () => void
}

const VERDICT_TEXT: Readonly<Record<ForceVerdict, string>> = {
  hit: 'richtig',
  wrong: 'gehört nicht dazu',
  missed: 'vergessen',
  skipped: 'richtig weggelassen',
}

const forceVerdict = (choice: Choice, selected: readonly string[]): ForceVerdict =>
  choice.correct ? (selected.includes(choice.id) ? 'hit' : 'missed') : selected.includes(choice.id) ? 'wrong' : 'skipped'

const TONE_VAR: Readonly<Record<string, string>> = { a: 'var(--vec-a)', b: 'var(--vec-b)', c: 'var(--vec-c)', r: 'var(--vec-r)' }

export function ForcePick({ figure, choices, selected, checked, detail, onToggle, onCheck }: Props) {
  const verdicts = checked ? Object.fromEntries(choices.map((c) => [c.id, forceVerdict(c, selected)])) : undefined
  const toneOf = (id: string) => TONE_VAR[figure.arrows.find((a) => a.id === id)?.tone ?? 'a']
  return (
    <div className="space-y-3" data-testid="force-pick">
      <ForceFigure
        figure={figure}
        selected={selected}
        verdicts={verdicts}
        onToggle={(id) => {
          const choice = choices.find((c) => c.id === id)
          if (choice) onToggle(choice)
        }}
      />
      {!checked && <p className="text-sm text-zinc-600">Tippe die Kräfte im Bild oder in der Liste an und dann auf „Prüfen“.</p>}
      <ul className="space-y-2" aria-label="Kräfte">
        {choices.map((choice) => {
          const on = selected.includes(choice.id)
          const verdict = verdicts?.[choice.id]
          const tone =
            verdict === 'hit'
              ? 'border-green-600 bg-green-50'
              : verdict === 'wrong'
                ? 'border-red-300 bg-red-50'
                : verdict === 'missed'
                  ? 'border-amber-400 bg-amber-50'
                  : verdict === 'skipped'
                    ? 'border-zinc-200'
                    : on
                      ? 'border-accent-600 bg-accent-50'
                      : 'border-zinc-200 bg-surface hover:border-accent-600'
          const why = verdict === 'wrong' ? choice.whyWrong : verdict === 'missed' ? choice.whyMissed : undefined
          return (
            <li key={choice.id} className={`rounded-2xl border-2 transition-colors ${tone}`} data-force={choice.id} data-verdict={verdict}>
              <button
                type="button"
                onClick={() => onToggle(choice)}
                disabled={checked}
                aria-pressed={on}
                className="flex min-h-13 w-full items-center gap-3 px-3 py-2 text-left"
              >
                <span
                  aria-hidden
                  className="flex size-6 shrink-0 items-center justify-center rounded-md border-2 text-sm font-bold text-on-accent"
                  style={{ borderColor: toneOf(choice.id), background: on ? toneOf(choice.id) : 'transparent' }}
                >
                  {on ? '✓' : ''}
                </span>
                <span className="block min-w-0 flex-1">
                  <RichText text={choice.content} className="block font-medium" inline />
                  {choice.caption && <RichText text={choice.caption} className="mt-0.5 block text-sm text-zinc-600" inline />}
                </span>
                {verdict && (
                  <span
                    className={`shrink-0 text-right text-sm font-semibold ${verdict === 'hit' ? 'text-green-800' : verdict === 'wrong' ? 'text-red-800' : verdict === 'missed' ? 'text-amber-800' : 'text-zinc-600'}`}
                  >
                    {VERDICT_TEXT[verdict]}
                  </span>
                )}
              </button>
              {why && <RichText text={why[detail]} className="block px-3 pb-3 text-zinc-800" />}
            </li>
          )
        })}
      </ul>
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
