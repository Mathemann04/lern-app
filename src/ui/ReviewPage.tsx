import { useEffect, useState } from 'react'
import { answeredToday } from '../state/daily.ts'
import { shownInRound, startNewRound } from '../state/questionRounds.ts'
import { dueReviewsOf, examTaskReviews, reviewsOf, waitingReviewCount } from '../state/reviews.ts'
import { type Subject, reviewCourseIds, subjectById } from './catalog.ts'
import { loadCourseEngine } from './courseEngines.ts'
import { dailyState, pickDailyTask, questionsText } from './daily.ts'
import { recentForms } from './recentForms.ts'
import { pickReviewTask } from './reviewPick.ts'
import { avoidedQuestion, forgetSkipped, skippedQuestion } from './skip.ts'
import { examOverviewHref, examTaskHref, subjectHref, taskHref } from './routes.ts'

// „Wiederholen" über alle Themen eines Fachs (S11, #/wiederholen/<fach>): wählt die am längsten fällige Frage
// (state/reviews.ts, dueReviewsOf), lädt die Engine ihres Themas für die Stufe (reviewPick.ts) und leitet zur Aufgabe
// mit ?wiederholen=<fach> weiter, damit Neuladen dieselbe Aufgabe zeigt. Dort führt „Nächste Aufgabe" wieder hierher.
// Wiederholt wird immer geführt (Wissensfragen gibt es nur geführt), ohne Rücksicht auf angekreuzte Unterthemen.
// Ist nichts mehr fällig: „Für heute ist alles wiederholt".
// Fächer mit kurzen Fragen für jeden Tag (Subject.daily, M11 Schritt 4b, Mechanik): Nach den fälligen kommen neue Fragen,
// bis die Zahl des Tages erreicht ist (ui/daily.ts); dann dieselbe Seite, mit dem Weg zu einer fälligen Klausuraufgabe.

// Neue kurze Frage des Tages; null: keine mehr offen
async function pickNewDaily(subject: Subject): Promise<string | null> {
  const daily = subject.daily
  if (!daily || answeredToday(daily.course.id).length >= daily.kinds.length) return null
  const id = daily.course.id
  const engine = await loadCourseEngine(id)
  const { seed, newRound, nos } = pickDailyTask({
    engine,
    kinds: daily.kinds,
    answered: answeredToday(id),
    recent: recentForms(id, 1),
    shown: shownInRound(id, 1),
    reviews: reviewsOf(id),
    avoid: avoidedQuestion(id, 1),
  })
  if (newRound) startNewRound(id, 1, nos)
  return taskHref(id, { level: 1, seed }, 'guided', null, null, subject.id)
}

export default function ReviewPage({ subject: subjectId }: { subject: string }) {
  const subject = subjectById(subjectId)!
  // Fällige Fragen beim Öffnen; gerade übersprungen (M6 Schritt 2): erst eine andere. Ist die übersprungene die einzige,
  // kommt sie nicht gleich wieder („Nur noch die übersprungene Frage ist fällig")
  const [due] = useState(() => {
    const skipped = skippedQuestion()
    const all = dueReviewsOf(reviewCourseIds(subject))
    const rest = all.filter((d) => !(skipped && d.course === skipped.course && d.no === skipped.no))
    // kurze Fragen für jeden Tag: Es gibt heute noch neue
    const daily = dailyState(subject)
    const fresh = daily !== null && daily.done < daily.total
    return { rest, skippedOnly: rest.length === 0 && all.length > 0 && !fresh }
  })
  const [state, setState] = useState<'loading' | 'done' | 'skippedOnly' | 'failed'>(due.skippedOnly ? 'skippedOnly' : 'loading')
  useEffect(() => {
    if (due.skippedOnly) return forgetSkipped()
    let cancelled = false
    pickReviewTask(due.rest, async (course, seed) => {
      const engine = await loadCourseEngine(course)
      // ohne resolve (Mathe) gibt es keine Wissensfragen
      return engine.resolve ? engine.resolve({ level: 1, seed }) : null
    })
      .then((picked) => (cancelled ? null : picked ? taskHref(picked.course, picked.ref, 'guided', null, null, subject.id) : pickNewDaily(subject)))
      .then((href) => {
        if (cancelled) return
        if (href) window.location.replace(href)
        else setState('done')
      })
      .catch(() => {
        if (!cancelled) setState('failed')
      })
    return () => {
      cancelled = true
    }
  }, [subject, due])

  // Hinweis erst nach einer Weile (wie beim Laden der Seiten in App.tsx): Meist geht es sofort weiter
  if (state === 'loading') return <p className="animate-late text-zinc-500">Wird geladen …</p>
  if (state === 'failed') {
    return (
      <main className="space-y-4">
        <h1 className="text-2xl font-semibold text-balance">Die Aufgaben ließen sich nicht laden.</h1>
        <p className="text-pretty text-zinc-600">Prüfe die Internetverbindung und versuche es noch einmal.</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-4 font-medium text-on-accent hover:bg-accent-800"
          >
            Noch einmal versuchen
          </button>
          <a href="#/" className="inline-flex min-h-11 items-center rounded-xl border border-zinc-300 px-4 font-medium hover:bg-zinc-50">
            Zur Startseite
          </a>
        </div>
      </main>
    )
  }
  const waiting = waitingReviewCount(reviewCourseIds(subject))
  const daily = subject.daily && state === 'done' ? subject.daily : null
  const examDue = subject.examBlocks && !subject.examBlocks.reviewQuestions ? examTaskReviews(subject.id).due : []
  return (
    <main className="space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight text-balance">
        {state === 'skippedOnly' ? 'Nur noch die übersprungene Frage ist fällig' : 'Für heute ist alles wiederholt'}
      </h1>
      <p className="text-pretty text-zinc-600" data-testid="review-done-text">
        {state === 'skippedOnly'
          ? 'Sie bleibt fällig und kommt beim nächsten Wiederholen wieder.'
          : waiting > 0
          ? `${daily ? `Morgen gibt es wieder ${questionsText(daily.kinds.length)}. ` : ''}${waiting === 1 ? 'Eine Frage kommt' : `${waiting} Fragen kommen`} später wieder: nach drei anderen Aufgaben oder an einem der nächsten Tage.`
          : daily
            ? `Morgen gibt es wieder ${questionsText(daily.kinds.length)}. Falsch beantwortete Fragen kommen von selbst wieder.`
            : `In ${subject.title} wartet gerade keine Frage auf eine Wiederholung. Falsch beantwortete Fragen kommen von selbst wieder.`}
      </p>
      <div className="flex flex-wrap gap-3">
        {daily && examDue.length > 0 && (
          <a href={examTaskHref(subject.id, examDue[0])} className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-5 font-medium text-on-accent hover:bg-accent-800">
            {examDue.length === 1 ? 'Fällige Klausuraufgabe wiederholen' : `${examDue.length} fällige Klausuraufgaben wiederholen`}
          </a>
        )}
        <a
          href={subject.daily ? subjectHref(subject.id) : '#/'}
          className={
            daily && examDue.length > 0
              ? 'inline-flex min-h-11 items-center rounded-xl border border-zinc-300 px-5 font-medium hover:bg-zinc-50'
              : 'inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-5 font-medium text-on-accent hover:bg-accent-800'
          }
        >
          {subject.daily ? `Zu ${subject.title}` : 'Zur Startseite'}
        </a>
        {(subject.mock || subject.examBlocks) && (
          <a href={examOverviewHref(subject.id)} className="inline-flex min-h-11 items-center rounded-xl border border-zinc-300 px-5 font-medium hover:bg-zinc-50">
            Klausur-Überblick
          </a>
        )}
      </div>
    </main>
  )
}
