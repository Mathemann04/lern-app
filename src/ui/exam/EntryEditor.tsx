import { useState } from 'react'
import type { EntryValues } from '../../engine/exam/grade.ts'
import type { ExamItemBuild } from '../../engine/exam/types.ts'
import { EntryInput } from '../free/EntryInput.tsx'
import { RichText } from '../RichText.tsx'

// Eingabe in Kästchen mit der Mathe-Tastatur (M13): „Übernehmen" prüft nur, ob alles lesbar ist (sonst Hinweis); ob es
// stimmt, zeigt erst die Auswertung
export default function EntryEditor({ build, initial, onSubmit, onCancel }: { build: ExamItemBuild; initial: EntryValues | null; onSubmit: (input: EntryValues) => void; onCancel: () => void }) {
  const groups = build.entries!.groups
  const [input, setInput] = useState<string[][]>(() => groups.map((g, i) => Array.from({ length: g.count }, (_, j) => initial?.[i]?.[j] ?? '')))
  const [problem, setProblem] = useState<{ title: string; message?: string; marks?: readonly (readonly boolean[])[] } | null>(null)
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const submit = () => {
    const verdict = build.entries!.check(input)
    if (verdict.kind === 'unreadable') setProblem({ title: verdict.title, ...(verdict.message ? { message: verdict.message } : {}), ...(verdict.marks ? { marks: verdict.marks } : {}) })
    else onSubmit(input)
  }
  return (
    <div className="space-y-3 rounded-2xl border border-zinc-200 p-3" data-testid="entry-editor" style={{ marginBottom: keyboardHeight }}>
      {build.entries!.hint && <RichText text={build.entries!.hint} className="text-sm text-zinc-600" />}
      <EntryInput
        groups={groups}
        keyboard={build.entries!.keyboard}
        readOnly={false}
        marks={problem?.marks ?? null}
        markTone="amber"
        onInput={(g, e, latex) => {
          setInput((cur) => cur.map((row, i) => (i === g ? row.map((x, j) => (j === e ? latex : x)) : row)))
          setProblem(null)
        }}
        onSubmit={submit}
        onKeyboardHeight={setKeyboardHeight}
      />
      {problem && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-zinc-800" role="status">
          {problem.title} {problem.message && <RichText text={problem.message} inline />}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={submit} className="min-h-11 rounded-xl bg-accent-700 px-4 font-semibold text-on-accent hover:bg-accent-800">
          Übernehmen
        </button>
        <button type="button" onClick={onCancel} className="min-h-11 rounded-xl px-3 font-medium text-accent-700 hover:bg-accent-50">
          Abbrechen
        </button>
      </div>
    </div>
  )
}
