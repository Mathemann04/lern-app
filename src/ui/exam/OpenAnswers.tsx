import { Suspense, lazy } from 'react'
import { type ItemResult, type ItemState, OPEN_PREFIX, SEQUENCE_PREFIX, openAnswer, openPoints, sequenceAnswer, sequenceIds, sequenceText, tickedIds } from '../../engine/exam/grade.ts'
import type { ExamAnswers, ExamPart, SequenceAnswer } from '../../engine/exam/types.ts'
import { RichText } from '../RichText.tsx'
import { decimal, points, pointsOf } from './examText.ts'

// Offene Antworten und „Bilder ordnen“ in Klausuraufgaben (M15 Schritt 4, Konstruktion; allgemein für alle Fächer).
// Offene Antwort: Man schreibt auf Papier, tippt „Auf Papier beantwortet“ an und hakt nach der Abgabe ab (KeyPointCheck), welche
// Stichpunkte der Musterlösung dastehen. Bis dahin zeigt die App nichts davon. Erst danach stehen die Punkte fest.

const FigureById = lazy(() => import('../FigureById.tsx').then((m) => ({ default: m.FigureById })))
const FigureChoice = lazy(() => import('../FigureById.tsx').then((m) => ({ default: m.FigureChoice })))

type ChangeProps = { answer: string | undefined; onChange: (answer: string) => void }

const CheckIcon = ({ className }: { className: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 13l4 4L19 7" />
  </svg>
)

export function OpenPrompt({ answer, onChange }: ChangeProps) {
  const done = tickedIds(answer) !== null
  return (
    <div className="space-y-2 rounded-2xl bg-zinc-100 px-4 py-3" data-testid="open-answer">
      <p className="text-sm text-zinc-700">Schreib deine Antwort auf Papier, Stichworte genügen. Nach der Abgabe vergleichst du sie mit der Musterlösung.</p>
      <button
        type="button"
        aria-pressed={done}
        onClick={() => onChange(done ? '' : OPEN_PREFIX)}
        className={`inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-accent-600 px-4 font-medium ${done ? 'bg-accent-700 text-on-accent' : 'text-accent-700 hover:bg-accent-50'}`}
      >
        {done && <CheckIcon className="size-4" />}
        Auf Papier beantwortet
      </button>
    </div>
  )
}

// Kacheln der Reihe nach antippen; noch einmal antippen nimmt eine wieder heraus (wie „Bilder ordnen“ beim Üben)
export function SequencePicker({ sequence, answer, onChange }: ChangeProps & { sequence: SequenceAnswer }) {
  const placed = sequenceIds(answer) ?? []
  const left = sequence.items.length - placed.length
  const toggle = (id: string) => {
    const next = placed.includes(id) ? placed.filter((x) => x !== id) : [...placed, id]
    onChange(next.length === 0 ? '' : sequenceAnswer(next))
  }
  return (
    <div className="space-y-2" data-testid="exam-sequence">
      <ol className={`grid gap-2 ${sequence.items.some((x) => x.figure) ? 'grid-cols-2 sm:grid-cols-3' : ''}`} aria-label="Zum Ordnen">
        {sequence.items.map((item) => {
          const at = placed.indexOf(item.id)
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={at >= 0}
                data-item={item.id}
                onClick={() => toggle(item.id)}
                className={`relative flex min-h-11 w-full flex-col gap-1 rounded-2xl border-2 p-2 text-left transition-colors ${at >= 0 ? 'border-accent-600 bg-accent-50' : 'border-zinc-200 bg-surface hover:border-accent-600'}`}
              >
                <span className="flex min-h-8 items-center gap-2 pr-9 font-semibold">
                  {item.figure ? `Bild ${item.label}` : item.label}
                  {!item.figure && <RichText text={item.content} className="font-normal" inline />}
                </span>
                {at >= 0 && (
                  <span className="absolute top-2 right-2 z-10 flex size-8 items-center justify-center rounded-full bg-accent-700 font-bold text-on-accent" data-testid="order-number">
                    <span className="sr-only">Stelle </span>
                    {at + 1}
                  </span>
                )}
                {item.figure && (
                  <Suspense fallback={null}>
                    <FigureChoice id={item.figure} label={item.seen ?? item.content} />
                  </Suspense>
                )}
              </button>
            </li>
          )
        })}
      </ol>
      <p className="text-sm text-zinc-600" aria-live="polite">
        {left === 0 ? `Deine Reihenfolge: ${sequenceText(sequence, placed)}` : `Tippe der Reihe nach an, was zuerst kommt, dann das nächste. Noch ${left} ${left === 1 ? 'fehlt' : 'fehlen'}.`}
      </p>
    </div>
  )
}

// Nach der Abgabe: die richtige Reihenfolge, an jeder Stelle, was man selbst dort hatte
export function SequenceResult({ sequence, answer }: { sequence: SequenceAnswer; answer: string | undefined }) {
  const own = sequenceIds(answer) ?? []
  const complete = own.length === sequence.order.length && answer?.startsWith(SEQUENCE_PREFIX)
  return (
    <div className="space-y-2 text-zinc-700" data-testid="sequence-result">
      <p>So ist es richtig: {sequenceText(sequence, sequence.order)}</p>
      <ol className="space-y-1">
        {sequence.order.map((id, i) => {
          const item = sequence.items.find((x) => x.id === id)!
          const right = own[i] === id
          return (
            <li key={id} className="flex gap-2 text-sm">
              <span className={`w-16 shrink-0 font-semibold ${!complete ? '' : right ? 'text-green-800' : 'text-red-800'}`}>
                {i + 1}. {item.label} {complete && (right ? '✓' : '✗')}
              </span>
              <RichText text={item.content} inline />
            </li>
          )
        })}
      </ol>
      {complete && own.some((id, i) => id !== sequence.order[i]) && <p className="text-sm">Deine Reihenfolge: {sequenceText(sequence, own)}</p>}
    </div>
  )
}

const pointsLabel = (n: number) => `${decimal(n)} P.`

type KeyPointProps = { parts: readonly ExamPart[]; states: readonly ItemState[]; answers: ExamAnswers; onTick: (itemId: string, answer: string) => void }

// Bilder eines Teils, von denen seine offenen Fragen sprechen (alle bis zur letzten davon), jedes einmal; keine Musterlösung
function partFigures(part: ExamPart, states: readonly ItemState[]): string[] {
  const last = part.items.findLastIndex((x) => states.some((s) => s.item.id === x.id))
  const solutions = states.map((s) => s.build!.open!.figure)
  return [...new Set(part.items.slice(0, last + 1).flatMap((x) => (x.figure && !solutions.includes(x.figure) ? [x.figure] : [])))]
}

// Zwischenseite nach der Abgabe: Was davon steht auf deinem Blatt? Nur Fragen, die man beantwortet hat, je Teil mit seinem Text und Bild.
export function KeyPointCheck({ parts, states, answers, onTick }: KeyPointProps) {
  return (
    <div className="space-y-8">
      {parts.map((part) => {
        const own = states.filter((s) => part.items.some((x) => x.id === s.item.id))
        if (own.length === 0) return null
        return (
          <div key={part.id} className="space-y-3">
            <div className="flex gap-2 text-zinc-700">
              <span className="font-semibold">{part.id})</span>
              <div className="min-w-0 flex-1">
                <RichText text={part.prompt} />
              </div>
            </div>
            {partFigures(part, own).map((id) => (
              <Suspense key={id} fallback={null}>
                <FigureById id={id} />
              </Suspense>
            ))}
            <PartKeyPoints states={own} answers={answers} onTick={onTick} />
          </div>
        )
      })}
    </div>
  )
}

function PartKeyPoints({ states, answers, onTick }: Omit<KeyPointProps, 'parts'>) {
  return (
    <div className="space-y-4">
      {states.map(({ item, build }) => {
        const open = build!.open!
        const ticked = tickedIds(answers[item.id]) ?? []
        const toggle = (id: string) => onTick(item.id, openAnswer(ticked.includes(id) ? ticked.filter((x) => x !== id) : [...ticked, id]))
        return (
          <section key={item.id} className="space-y-3 rounded-2xl border border-zinc-200 px-4 py-4" aria-label={item.title} data-testid="key-points">
            <p className="font-medium">
              <RichText text={item.question} inline />
              <span className="ml-2 text-sm font-normal whitespace-nowrap text-zinc-500">({points(item.points)})</span>
            </p>
            {open.figure && (
              <Suspense fallback={null}>
                <FigureById id={open.figure} />
              </Suspense>
            )}
            <ul className="space-y-2">
              {open.keys.map((k) => {
                const on = ticked.includes(k.id)
                return (
                  <li key={k.id}>
                    <label className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-2 ${on ? 'border-accent-600 bg-accent-50' : 'border-zinc-200 hover:border-accent-600'}`}>
                      <input type="checkbox" checked={on} onChange={() => toggle(k.id)} className="size-5 shrink-0 accent-accent-700" />
                      <span className="min-w-0 flex-1">
                        <RichText text={k.text} inline />
                      </span>
                      <span className="shrink-0 text-sm text-zinc-500">{pointsLabel(k.points)}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
            {open.note && <RichText text={open.note} className="text-sm text-zinc-600" />}
            <p className="text-sm font-medium text-zinc-700" aria-live="polite">
              {pointsOf(openPoints(open, ticked, item.points), item.points)}
              {open.keys.reduce((sum, k) => sum + k.points, 0) > item.points && ' (mehr gibt es hier nicht)'}
            </p>
          </section>
        )
      })}
    </div>
  )
}

// In der Auswertung: alle Stichpunkte der Musterlösung, die abgehakten mit Haken
export function OpenResultList({ open: { answer, ticked }, answered }: { open: NonNullable<ItemResult['open']>; answered: boolean }) {
  return (
    <div className="space-y-2 text-zinc-700" data-testid="open-result">
      {answer.figure && (
        <Suspense fallback={null}>
          <FigureById id={answer.figure} />
        </Suspense>
      )}
      <p className="text-sm font-medium">{answered ? 'Stichpunkte der Musterlösung, mit Haken steht es auf deinem Blatt:' : 'Stichpunkte der Musterlösung:'}</p>
      <ul className="space-y-1">
        {answer.keys.map((k) => {
          const on = ticked.includes(k.id)
          return (
            <li key={k.id} className="flex items-start gap-2">
              {on ? <CheckIcon className="mt-1 size-4 shrink-0 text-green-700" /> : <span aria-hidden className="mt-1 size-4 shrink-0 rounded-full border-2 border-zinc-300" />}
              <span className="min-w-0 flex-1">
                {on && <span className="sr-only">Steht da: </span>}
                <RichText text={k.text} inline /> <span className="text-sm whitespace-nowrap text-zinc-500">({pointsLabel(k.points)})</span>
              </span>
            </li>
          )
        })}
      </ul>
      {answer.note && <RichText text={answer.note} className="text-sm text-zinc-600" />}
    </div>
  )
}
