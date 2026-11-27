import { Suspense, lazy, useState } from 'react'
import { figureById } from '../../engine/chem/figures.ts'
import { examErrorInfo } from '../../engine/exam/bySubject.ts'
import {
  type ExamResult,
  type ItemResult,
  type ItemState,
  entriesContent,
  entryAnswer,
  entryInputOf,
  numberAnswer,
  typedText,
} from '../../engine/exam/grade.ts'
import type { ExamAnswers, ExamPart, ExamTask } from '../../engine/exam/types.ts'
import { updateSettings } from '../../state/settings.ts'
import type { PracticeMode } from '../../state/storage.ts'
import { CardSheetButton } from '../cards/CardSheet.tsx'
import { FigureDrawing } from '../chem/ChemFigure.tsx'
import type { DiscSketch } from '../../engine/curve/discSketch.ts'
import { type SketchChoice, sketchLabel } from '../../engine/curve/sketchChoice.ts'
import { CurveChoice } from '../draw/CurveChoice.tsx'
import { CurveSketch } from '../draw/CurveSketch.tsx'
import { FunctionGraph } from '../draw/FunctionGraph.tsx'
import { FitWidth } from '../FitWidth.tsx'
import { Formula } from '../Formula.tsx'
import { NumberAnswer } from '../numeric/NumberAnswer.tsx'
import { RichText } from '../RichText.tsx'
import { points, pointsOf, typedContent } from './examText.ts'

// Eingabe in Kästchen (Mathe, M13) erst bei Bedarf laden: Sie bringt die Mathe-Tastatur mit
const EntryEditor = lazy(() => import('./EntryEditor.tsx'))
// Bilder der Werkstoffkunde auf dem Aufgabenblatt (M5 Schritt 3c) erst bei Bedarf laden
const FigureById = lazy(() => import('../FigureById.tsx').then((m) => ({ default: m.FigureById })))

// Ausgangslage einer Klausuraufgabe auf dem Aufgabenblatt: Text, Angabe als Formel, Hinweise und (M13 Schritt 5b-2a, „Graph
// ablesen“) der Graph, nach der Abgabe mit den abgelesenen Maßen
export function TaskGiven({ task, solved }: { task: ExamTask; solved: boolean }) {
  const graph = solved && task.resultGraph ? task.resultGraph : task.graph
  return (
    <section className="space-y-3 rounded-2xl bg-zinc-100 px-4 py-4" aria-label="Aufgabe">
      <RichText text={task.intro} />
      {task.givenLatex && (
        <FitWidth className="text-xl">
          <Formula tex={task.givenLatex} />
        </FitWidth>
      )}
      <RichText text={task.note} className="text-sm text-zinc-600" />
      {graph && <FunctionGraph key={solved ? 'ergebnis' : 'aufgabe'} graph={graph} />}
      {/* nach der Abgabe die ganze Kurve (gebrochen-rationale Funktion, M13 Schritt 6b-2) */}
      {solved && task.resultSketch && <CurveSketch input={task.resultSketch} />}
      {/* Bild auf dem Blatt und nach der Abgabe die Lösung im Bild (Werkstoffkunde, M5 Schritt 3c: Zustandsdiagramm) */}
      {(task.figure || (solved && task.resultFigures)) && (
        <Suspense fallback={null}>
          {task.figure && <FigureById id={task.figure} />}
          {solved && task.resultFigures && (
            <div className="space-y-3" data-testid="result-figures">
              <p className="text-sm font-semibold text-zinc-700">Lösung im Bild</p>
              {task.resultFigures.map((id) => (
                <FigureById key={id} id={id} />
              ))}
            </div>
          )}
        </Suspense>
      )}
    </section>
  )
}

// Teile einer Klausuraufgabe zum Beantworten und in der Auswertung; gemeinsam für „Klausuraufgabe N üben"
// (ExamTaskPage.tsx) und die Probeklausur (MockExamPage.tsx).

export function PartHeader({ part, earned }: { part: ExamPart; earned?: number }) {
  return (
    <div className="space-y-1">
      <h2 className="text-lg font-semibold">
        {part.id})
        <span className="ml-2 text-sm font-medium text-zinc-500">
          {earned === undefined ? points(part.points) : pointsOf(earned, part.points)}
        </span>
      </h2>
      <RichText text={part.prompt} />
    </div>
  )
}

// Auswählen oder Eintippen (dieselbe Einstellung wie „Geführt"/„Frei" beim Üben)
export function ModeSwitch({ mode }: { mode: PracticeMode }) {
  const options: [PracticeMode, string][] = [
    ['guided', 'Auswählen'],
    ['free', 'Eintippen'],
  ]
  return (
    <div className="flex gap-1 rounded-xl bg-zinc-100 p-1" role="group" aria-label="Zahlen">
      {options.map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          onClick={() => updateSettings({ practiceMode: value })}
          className={`min-h-11 flex-1 rounded-lg px-3 font-medium ${mode === value ? 'bg-raised text-accent-700 shadow-sm dark:text-accent-800' : 'text-zinc-600 hover:text-zinc-900'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export type PartViewProps = { part: ExamPart; states: ItemState[]; free: boolean; answers: ExamAnswers; onPick: (itemId: string, optionId: string) => void }

export function PartView({ part, states, free, answers, onPick }: PartViewProps) {
  // Frage, deren Ziffernblock offen ist (immer nur einer: die Tastatur des Laptops gilt ihm)
  const [editing, setEditing] = useState<string | null>(null)
  // aufgedeckte Fragen, die man zuerst auf Papier löst (paperFirst); beantwortete bleiben aufgedeckt
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set())
  return (
    <section className="space-y-4" aria-label={`Teil ${part.id}`}>
      <PartHeader part={part} />
      {states.map(({ item, build, chosen }) => (
        <div key={item.id} className="space-y-2" data-testid="exam-item">
          <p className="font-medium">
            <RichText text={item.question} inline />
            <span className="ml-2 text-sm font-normal text-zinc-500">({points(item.points)})</span>
          </p>
          {build && free && build.entries ? (
            editing === item.id ? (
              <Suspense fallback={<p className="text-sm text-zinc-500">Mathe-Tastatur lädt …</p>}>
                <EntryEditor
                  build={build}
                  initial={entryInputOf(answers[item.id])}
                  onSubmit={(input) => {
                    onPick(item.id, entryAnswer(input))
                    setEditing(null)
                  }}
                  onCancel={() => setEditing(null)}
                />
              </Suspense>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                {chosen && (
                  <p data-testid="typed-answer" className="min-w-0">
                    {entryInputOf(answers[item.id]) ? 'Deine Eingabe: ' : 'Gewählt: '}
                    <RichText text={entryInputOf(answers[item.id]) ? entriesContent(build.entries.groups, entryInputOf(answers[item.id])!) : chosen.content} inline />
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setEditing(item.id)}
                  className="min-h-11 rounded-xl border-2 border-accent-600 px-4 font-medium text-accent-700 hover:bg-accent-50"
                >
                  {chosen ? 'Ändern' : 'Eintippen'}
                </button>
              </div>
            )
          ) : build && free && build.numeric ? (
            editing === item.id ? (
              <NumberAnswer
                answer={build.numeric}
                disabled={false}
                submitLabel="Übernehmen"
                initial={typedText(answers[item.id]) ?? undefined}
                onSubmit={(_, text) => {
                  onPick(item.id, numberAnswer(text))
                  setEditing(null)
                }}
              />
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                {typedText(answers[item.id]) !== null ? (
                  <p data-testid="typed-answer">
                    Deine Zahl: <RichText text={typedContent(typedText(answers[item.id])!, build.numeric.unit)} inline />
                  </p>
                ) : chosen ? (
                  <p>
                    Gewählt: <RichText text={chosen.content} inline />
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={() => setEditing(item.id)}
                  className="min-h-11 rounded-xl border-2 border-accent-600 px-4 font-medium text-accent-700 hover:bg-accent-50"
                >
                  {chosen ? 'Ändern' : 'Zahl eintippen'}
                </button>
              </div>
            )
          ) : build && item.paperFirst && !revealed.has(item.id) && answers[item.id] === undefined ? (
            // in der Klausur selbst geschrieben: erst auf Papier lösen, dann die Antworten zeigen
            <div className="space-y-2 rounded-2xl bg-zinc-100 px-4 py-3" data-testid="paper-first">
              <p className="text-sm text-zinc-700">In der Klausur schreibst du das selbst hin. Löse es zuerst auf Papier, dann vergleiche mit den Antworten.</p>
              <button
                type="button"
                onClick={() => setRevealed((r) => new Set([...r, item.id]))}
                className="min-h-11 rounded-xl border-2 border-accent-600 px-4 font-medium text-accent-700 hover:bg-accent-50"
              >
                Auf Papier gelöst, Antworten zeigen
              </button>
            </div>
          ) : build ? (
            <div className={`grid gap-2 ${build.options.every((o) => o.curveSketch) ? 'grid-cols-2' : 'sm:grid-cols-2'}`} role="group" aria-label="Antworten">
              {build.options.map((option) => {
                const selected = chosen?.id === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    aria-label={option.curveSketch ? sketchLabel(option.content) : undefined}
                    onClick={() => onPick(item.id, option.id)}
                    className={`flex min-h-11 w-full min-w-0 items-center rounded-2xl border-2 ${option.curveSketch ? 'px-2' : 'px-4'} py-2 text-left transition-colors ${
                      selected ? 'border-accent-600 bg-accent-50' : 'border-zinc-200 bg-surface hover:border-accent-600'
                    }`}
                  >
                    {option.curveSketch ? (
                      // Skizze eines Graphen (M13 Schritt 6b-3)
                      <span className="block w-full py-1">
                        <CurveChoice choice={option.curveSketch} label={sketchLabel(option.content)} />
                      </span>
                    ) : option.figure && figureById(option.figure) ? (
                      <span className="block w-full py-1">
                        <FigureDrawing figure={figureById(option.figure)!} label={option.content} />
                      </span>
                    ) : /^\$[^$]+\$$/.test(option.content) ? (
                      // eine einzelne Formel setzt sich kleiner, bis sie passt (wie im geführten Modus bis 0,6), sonst seitlich
                      // wischen; min-w-0 an Knopf und Formel, sonst wüchse die Spalte mit der Formel über den Rand (M13 Schritt 3c)
                      <FitWidth className="min-w-0 flex-1" min={0.6}>
                        <RichText text={option.content} inline />
                      </FitWidth>
                    ) : (
                      <span className="block min-w-0">
                        <RichText text={option.content} inline />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Kommt, sobald die Fragen davor beantwortet sind.</p>
          )}
        </div>
      ))}
    </section>
  )
}

const STATUS: Record<ItemResult['status'], { label: string; className: string }> = {
  richtig: { label: 'Richtig', className: 'bg-green-50 text-green-800' },
  folgefehler: { label: 'Richtig weitergerechnet (Folgefehler)', className: 'bg-green-50 text-green-800' },
  teilweise: { label: 'Teilweise richtig', className: 'bg-amber-50 text-amber-800' },
  falsch: { label: 'Falsch', className: 'bg-red-50 text-red-800' },
  offen: { label: 'Nicht beantwortet', className: 'bg-zinc-100 text-zinc-600' },
}

export type PartResultProps = { part: ExamPart; result: ExamResult['parts'][number]; answers: ExamAnswers; states: ItemState[] }

export function PartResultView({ part, result, answers, states }: PartResultProps) {
  return (
    <section className="space-y-4" aria-label={`Teil ${part.id}`}>
      <PartHeader part={part} earned={result.points} />
      {result.items.map((r) => {
        const text = typedText(answers[r.item.id])
        const unit = states.find((s) => s.item.id === r.item.id)?.build?.numeric?.unit ?? ''
        return <ItemResultView key={r.item.id} result={r} typed={text === null ? null : typedContent(text, unit)} />
      })}
    </section>
  )
}

// typed: eingetippte Zahl (Text mit Formel), sonst null
function ItemResultView({ result: r, typed }: { result: ItemResult; typed: string | null }) {
  const status = STATUS[r.status]
  const info = r.status === 'falsch' && r.chosen?.errorRuleId ? examErrorInfo(r.chosen.errorRuleId) : null
  const why = r.chosen?.why ?? info?.why
  // falsche Antwort ohne typischen Fehler (weitere Antwort einer Klausurfrage): Erklärung ohne Namen
  const error = info && why ? { name: info.name, why } : r.status === 'falsch' && why ? { name: '', why } : null
  return (
    <div className="space-y-2 rounded-2xl border border-zinc-200 px-4 py-3">
      <p className="font-medium">
        <RichText text={r.item.question} inline />
        <span className="ml-2 text-sm font-normal text-zinc-500">
          {pointsOf(r.points, r.item.points)}
        </span>
      </p>
      <p className={`inline-block rounded-full px-2.5 py-0.5 text-sm font-medium ${status.className}`}>{status.label}</p>
      {r.chosen && (
        <LabeledAnswer label="Deine Antwort" text={typed ?? r.chosen.content} sketch={typed === null ? r.chosen.curveSketch : undefined} marked={r.status === 'falsch'} />
      )}
      {r.close && (
        <p className="text-sm text-amber-800">
          {r.points < r.item.points
            ? 'Knapp daneben: Prüfe deine Rundung. In der Probeklausur gibt das nur die halben Punkte, wie oft in der echten Klausur.'
            : 'Knapp daneben: Prüfe deine Rundung. Das gibt hier trotzdem die vollen Punkte.'}
        </p>
      )}
      {r.status !== 'richtig' && (
        <LabeledAnswer label="Richtig" text={r.correct.content} sketch={r.correct.curveSketch} />
      )}
      {r.status === 'teilweise' && r.chosen?.share && <p className="text-sm text-zinc-600">Halbe Punkte: {r.chosen.share.reason}.</p>}
      {r.status === 'folgefehler' && <p className="text-sm text-zinc-600">Du hast mit deinem Ergebnis von vorher richtig weitergerechnet. Dafür gibt es die vollen Punkte.</p>}
      {error && (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-zinc-800">
          <p className="text-sm font-semibold text-red-800">
            Warum ist das falsch?{error.name && <> <RichText text={error.name} inline /></>}
          </p>
          <RichText text={error.why.detailed} className="text-sm" />
        </div>
      )}
      <details className="text-sm text-zinc-700">
        <summary className="min-h-11 cursor-pointer py-2 font-medium text-accent-700">Lösungsweg</summary>
        <RichText text={r.explanation.detailed} />
        {r.ownExplanation && (
          <p className="mt-2">
            Mit deinen Werten: <RichText text={r.ownExplanation.detailed} inline />
          </p>
        )}
      </details>
      <CardSheetButton ids={r.item.cards} title="Lernkarten" />
    </div>
  )
}

// Antwort mit Namen davor; eine einzelne Formel (Tabelle, Matrix) steht darunter und setzt sich kleiner, bis sie passt
function LabeledAnswer({ label, text, sketch, marked = false }: { label: string; text: string; sketch?: SketchChoice | DiscSketch; marked?: boolean }) {
  // Skizze eines Graphen (M13 Schritt 6b-3): das Bild statt der Beschreibung, falsch mit dem falschen Bereich rot
  if (sketch)
    return (
      <div className="text-zinc-700">
        <p>{label}:</p>
        <div className="max-w-64">
          <CurveChoice choice={sketch} label={sketchLabel(text)} marked={marked} />
        </div>
      </div>
    )
  if (!/^\$[^$]+\$$/.test(text))
    return (
      <p className="text-zinc-700">
        {label}: <RichText text={text} inline />
      </p>
    )
  return (
    <div className="text-zinc-700">
      <p>{label}:</p>
      <FitWidth>
        <RichText text={text} inline />
      </FitWidth>
    </div>
  )
}
