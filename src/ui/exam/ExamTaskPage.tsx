import { useEffect, useMemo, useState } from 'react'
import { examTaskFor } from '../../engine/exam/bySubject.ts'
import { type ExamResult, examState, gradeExam, tickedIds, totalPoints, truthOf, withAnswer } from '../../engine/exam/grade.ts'
import type { ExamAnswers } from '../../engine/exam/types.ts'
import { pickFresh } from '../../engine/tasks/variety.ts'
import { addExamPractice } from '../../state/examPractice.ts'
import { recordExamTaskReview } from '../../state/reviews.ts'
import { useSettings } from '../../state/settings.ts'
import { type ExamTaskEntry, examTaskOf, isBlockSubject } from '../catalog.ts'
import { recentForms, rememberForm } from '../recentForms.ts'
import { areaHref, examOverviewHref, examTaskHref } from '../routes.ts'
import { PracticeBlocksLink, PracticeTopicsLink } from './ExamOverviewPage.tsx'
import { ModeSwitch, PartResultView, PartView, TaskGiven } from './ExamParts.tsx'
import { KeyPointCheck } from './OpenAnswers.tsx'
import { decimal, points, pointsOf, recordExamResult } from './examText.ts'

// „Klausuraufgabe N üben" (Plan M4, S4c; Mathe seit M13): alle Teile einer Klausuraufgabe am Stück, ohne Zeit. Bis zur
// Abgabe zeigt die App nicht, was stimmt; danach Punkte je Teil und Frage, Folgefehler, Lösungsweg und
// „Warum ist das falsch?". Erkannte Fehler zählen in die Fehlerstatistik. Frei (S8c, Schalter „Eintippen", dieselbe
// Einstellung wie „Geführt"/„Frei"): Zahlen über den Ziffernblock, in Mathe Ergebnisse in Kästchen mit der Mathe-Tastatur,
// ohne Rückmeldung bis zur Abgabe. Offene Antworten (M15 Schritt 4) stehen auf Papier: Nach „Abgeben“ hakt man auf einer Zwischenseite
// ab, welche Stichpunkte dastehen, erst dann zählen die Punkte (OpenAnswers.tsx). In Mathe meidet eine neue Aufgabe die Formen der letzten (wie beim Üben).

// Formen der letzten Klausuraufgaben je Fach und Nummer (ui/recentForms.ts, Stufe 0)
const formKey = (subject: string, task: number) => `klausur-${subject}-${task}`

// Wohin X und „Zurück" führen: zum Gebiet (Chemie) bzw. zum Klausur-Überblick (Mathe)
const backOf = (entry: ExamTaskEntry) =>
  entry.area ? { href: areaHref(entry.area.id), label: entry.area.title } : { href: examOverviewHref(entry.subject.id), label: 'Klausur-Überblick' }

export default function ExamTaskPage({ subject, task: taskNo, seed }: { subject: string; task: number; seed: number | null }) {
  const entry = examTaskOf(subject, taskNo)!
  // ohne Nummer: würfeln und weiterleiten, damit Neuladen dieselbe Aufgabe zeigt
  useEffect(() => {
    if (seed !== null) return
    const random = () => 1 + Math.floor(Math.random() * 999_999)
    const next = entry.block ? pickFresh((s) => examTaskFor(subject, taskNo, s)?.form ?? '', recentForms(formKey(subject, taskNo), 0), random, 20) : random()
    window.location.replace(examTaskHref(subject, taskNo, next))
  }, [seed, subject, taskNo, entry.block])
  if (seed === null) return null
  return <ExamTaskView subject={subject} taskNo={taskNo} seed={seed} entry={entry} />
}

function ExamTaskView({ subject, taskNo, seed, entry }: { subject: string; taskNo: number; seed: number; entry: ExamTaskEntry }) {
  const task = useMemo(() => examTaskFor(subject, taskNo, seed)!, [subject, taskNo, seed])
  const [answers, setAnswers] = useState<ExamAnswers>({})
  const [result, setResult] = useState<ExamResult | null>(null)
  const [confirming, setConfirming] = useState(false)
  // Zwischenseite „Stichpunkte abhaken“ nach der Abgabe
  const [comparing, setComparing] = useState(false)
  const states = useMemo(() => examState(task, answers), [task, answers])
  const open = states.filter((s) => !s.chosen).length
  const max = totalPoints(task)
  // Eintippen nur, wo es Zahlen oder Kästchen gibt
  const hasTyping = useMemo(() => [...truthOf(task).values()].some((t) => t.build.numeric || t.build.entries), [task])
  const { practiceMode } = useSettings()
  const free = hasTyping && practiceMode === 'free'
  const back = backOf(entry)
  const math = entry.block !== undefined

  useEffect(() => {
    if (task.form) rememberForm(formKey(subject, taskNo), 0, task.form)
  }, [task, subject, taskNo])

  // offene Fragen, die auf Papier beantwortet sind
  const written = states.filter((s) => s.build?.open && tickedIds(answers[s.item.id]) !== null)
  const hasOpen = useMemo(() => [...truthOf(task).values()].some((t) => t.build.open), [task])

  const submit = () => {
    if (written.length > 0 && !comparing) {
      setComparing(true)
      window.scrollTo(0, 0)
      return
    }
    const graded = gradeExam(task, answers)
    recordExamResult(graded)
    // für „wie sicher" im Klausur-Überblick (S11), mit den Punkten der Auswertung
    addExamPractice({ subject, task: taskNo, points: graded.points, max: graded.max, at: Date.now() })
    // Mathe (M13 Schritt 2): unter 80 % der Punkte kommt die Aufgabe am nächsten Tag wieder, mit neuen Zahlen; Werkstoffkunde
    // wiederholt Fragen (wie Chemie), nicht ganze Klausuraufgaben
    if (math && !entry.subject.examBlocks?.reviewQuestions) recordExamTaskReview(subject, taskNo, graded.points, graded.max)
    setResult(graded)
    window.scrollTo(0, 0)
  }

  return (
    <main className="space-y-8">
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <a href={back.href} aria-label="Aufgabe beenden" className="-my-1 -ml-3 rounded-lg p-3 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900">
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </a>
          <p className="text-sm text-zinc-500">
            {math ? `Klausur · Aufgabe ${taskNo} · ${points(max)}` : `${entry.title} · Klausuraufgabe ${taskNo} üben · ${points(max)}`}
          </p>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight hyphens-auto">{task.title}</h1>
        {comparing && !result && (
          <p className="text-pretty text-zinc-600">
            Abgegeben. Vergleiche jetzt dein Blatt mit der Musterlösung und hake ab, was sinngemäß dasteht. Sei ehrlich zu dir: Was fehlt, übst du danach.
          </p>
        )}
        {!result && !comparing && (
          <p className="text-pretty text-zinc-600">
            Wie in der Klausur, nur ohne Zeit:{' '}
            {free ? (math ? 'Tippe Ergebnisse selbst ein, wo es geht; sonst wähle eine Antwort.' : 'Tippe Zahlen selbst ein, sonst wähle eine Antwort.') : 'Wähle zu jeder Frage eine Antwort.'}
            {hasOpen ? ' Wo du selbst formulieren sollst, schreibst du auf Papier.' : ''}
            {math ? ' Rechne zuerst auf Papier.' : ''} Was stimmt, zeigt die Auswertung nach der Abgabe; Folgefehler zählen nicht doppelt.
          </p>
        )}
        {!result && !comparing && hasTyping && <ModeSwitch mode={free ? 'free' : 'guided'} />}
      </div>

      {result && <Summary result={result} subject={subject} taskNo={taskNo} entry={entry} />}

      <TaskGiven task={task} solved={result !== null} />

      {comparing && !result && <KeyPointCheck parts={task.parts} states={written} answers={answers} onTick={(itemId, answer) => setAnswers((a) => withAnswer(task, a, itemId, answer))} />}

      {(!comparing || result) && task.parts.map((part) =>
        result ? (
          <PartResultView key={part.id} part={part} result={result.parts.find((p) => p.part.id === part.id)!} answers={answers} states={states} />
        ) : (
          <PartView
            key={part.id}
            part={part}
            states={states.filter((s) => part.items.includes(s.item))}
            free={free}
            answers={answers}
            onPick={(itemId, optionId) => {
              setAnswers((a) => withAnswer(task, a, itemId, optionId))
              setConfirming(false)
            }}
          />
        ),
      )}

      {!result && (
        <div className="space-y-3">
          {confirming && !comparing && open > 0 && (
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-zinc-800">
              Noch {open === 1 ? 'eine Frage' : `${open} Fragen`} offen. Offene Fragen geben keine Punkte. Trotzdem abgeben?
            </p>
          )}
          <button
            type="button"
            onClick={() => (open > 0 && !confirming && !comparing ? setConfirming(true) : submit())}
            className="min-h-11 w-full rounded-2xl bg-accent-700 px-4 py-3 font-semibold text-on-accent hover:bg-accent-800"
          >
            {comparing ? 'Auswertung zeigen' : confirming && open > 0 ? 'Ja, abgeben' : 'Abgeben'}
          </button>
        </div>
      )}

      {result && <NextLinks subject={subject} taskNo={taskNo} entry={entry} />}
      {math && <p className="text-sm text-zinc-500">Aufgabe Nr. {seed}</p>}
    </main>
  )
}

function Summary({ result, subject, taskNo, entry }: { result: ExamResult; subject: string; taskNo: number; entry: ExamTaskEntry }) {
  return (
    <section className="space-y-3 rounded-2xl border-2 border-accent-600 px-4 py-4" aria-label="Ergebnis">
      <p className="text-3xl font-semibold" data-testid="exam-score">
        {pointsOf(result.points, result.max)}
      </p>
      <p className="text-sm text-zinc-600">
        {result.parts.map((p) => `${p.part.id}) ${decimal(p.points)}/${decimal(p.part.points)}`).join(' · ')}
      </p>
      <p className="text-sm text-zinc-500">Punkte nach dem Schema der App, Teilpunkte geschätzt.</p>
      {entry.block && result.points < result.max && (
        <p className="text-sm text-pretty text-zinc-700">
          {`Das solltest du üben: ${practiceWhat(entry)}, oder gleich eine neue Aufgabe dieser Art.`}
        </p>
      )}
      <NextLinks subject={subject} taskNo={taskNo} entry={entry} />
    </section>
  )
}

// Was „Bausteine üben“ bzw. „Themen üben“ übt (Satz unter dem Ergebnis)
function practiceWhat(entry: ExamTaskEntry): string {
  if (!entry.block?.topics) return 'die Bausteine dieser Aufgabe in der Tätigkeit'
  // Mathe seit M14 Schritt 3 (Aufgabe 7): zwei Themen gemischt
  return isBlockSubject(entry.subject) ? 'die Bausteine dieser Aufgabe gemischt aus ihren Themen' : 'die Themen dieser Aufgabe auf Klausurniveau'
}

function NextLinks({ subject, taskNo, entry }: { subject: string; taskNo: number; entry: ExamTaskEntry }) {
  const back = backOf(entry)
  return (
    <div className="flex flex-wrap gap-2">
      <a href={examTaskHref(subject, taskNo)} className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-4 font-semibold text-on-accent hover:bg-accent-800">
        Neue Aufgabe
      </a>
      {entry.block?.practice && <PracticeBlocksLink subject={entry.subject} practice={entry.block.practice} />}
      {entry.block?.topics && <PracticeTopicsLink subject={entry.subject} topics={entry.block.topics} />}
      <a href={back.href} className="inline-flex min-h-11 items-center rounded-xl px-3 font-medium text-accent-700 hover:bg-accent-50">
        Zurück zu{back.label === 'Klausur-Überblick' ? 'm' : ''} {back.label}
      </a>
    </div>
  )
}
