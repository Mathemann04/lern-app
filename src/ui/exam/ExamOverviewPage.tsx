import { useExamPractice } from '../../state/examPractice.ts'
import { type MockRecord, useMockHistory, useMockSession } from '../../state/mockExam.ts'
import { dueReviewsOf, examTaskReviews, waitingReviewCount } from '../../state/reviews.ts'
import { setCourseLevel, setMixLevel, setMixSkipped, setSkippedParts } from '../../state/settings.ts'
import { AreaIcon } from '../AreaIcon.tsx'
import { BackLink } from '../BackLink.tsx'
import { type MockInfo, type Subject, mocksOf, subjectById, subjectCourseIds } from '../catalog.ts'
import { useDailyState, questionsText } from '../daily.ts'
import {
  CONFIDENCE_LABEL,
  type Confidence,
  type ExamTaskInfo,
  confidenceOf,
  examAttempts,
  examTasksOf,
  mockSummary,
  pointsText,
  practiceSelection,
  shortDate,
  topicsLabel,
  topicsSelection,
} from '../examOverview.ts'
import { courseHref, examTaskHref, mixHref, mockHref, reviewHref, subjectHref } from '../routes.ts'

// Klausur-Überblick (S11, #/klausur/<fach>): je Klausuraufgabe, wie sicher sie sitzt (aus den letzten drei Versuchen,
// ui/examOverview.ts), mit „Üben"; darunter letzte und beste Probeklausur und die heute fällige Wiederholung. In Mathe
// (M13) je Baustein der Klausur eine Zeile mit Häufigkeit und Punkten, „Klausuraufgabe üben" und „Bausteine üben";
// Bausteine ohne Klausuraufgabe grau mit „kommt noch". Werkstoffkunde (M5 Schritt 3c): geschätzter Bauplan ohne Altklausuren,
// je Klausuraufgabe „Themen üben“ (Mischung der passenden Themen), Wiederholung über die Fragen wie bei Chemie. Ohne Engine und
// KaTeX. Die Seite im Blaugrün der App, jede Zeile in der Farbe ihres Gebiets bzw. ihrer Tätigkeit.

export default function ExamOverviewPage({ subject: subjectId }: { subject: string }) {
  const subject = subjectById(subjectId)!
  const mock = subject.mock
  const blocks = subject.examBlocks
  const practice = useExamPractice()
  const history = useMockHistory()
  return (
    <main className="space-y-8">
      <div className="space-y-3">
        <BackLink href={subjectHref(subject.id)} label={subject.title} />
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Klausur-Überblick</h1>
        {mock ? (
          <p className="text-pretty text-zinc-600">
            {subject.title}, Teil {mock.part}: {mock.minutes} Minuten, {mock.points} Punkte. Wie sicher du bist, zählt aus deinen letzten drei
            Versuchen je Aufgabe, geübt oder in der Probeklausur.
          </p>
        ) : (
          blocks &&
          (blocks.of !== undefined ? (
            <p className="text-pretty text-zinc-600">
              {subject.title}: {blocks.minutes} Minuten, {blocks.points} Punkte. Die Klausur besteht seit Jahren aus denselben
              Bausteinen; hier steht, wie oft jeder in den letzten {blocks.of} Klausuren vorkam und wie viele Punkte er brachte. Wie sicher du bist,
              zählt aus deinen letzten drei Versuchen. Die App übt ohne Taschenrechner, mit genauen Ergebnissen; in den letzten Klausuren
              war er meist erlaubt.
            </p>
          ) : (
            <div className="space-y-2 text-pretty text-zinc-600">
              <p className="font-medium text-zinc-700" data-testid="plan-estimated">
                {blocks.basis?.title ?? 'Bauplan geschätzt: Es liegen keine Altklausuren vor.'}
              </p>
              {blocks.basis ? (
                <p>
                  {blocks.basis.lead ?? `${subject.title}: ${blocks.minutes} Minuten, ${blocks.points} Punkte.`} {blocks.basis.text} Aufgaben, die noch fehlen, stehen grau da. Wie sicher
                  du bist, zählt aus deinen letzten drei Versuchen.
                </p>
              ) : (
                <p>
                  {subject.title}: {blocks.minutes} Minuten, {blocks.points} Punkte. Aufgaben und Punkte hat die App aus der Vorlesung geschätzt; Aufgaben zu
                  Kapiteln, die noch fehlen, stehen grau da. Wie sicher du bist, zählt aus deinen letzten drei Versuchen. Taschenrechner und Formelsammlung sind
                  erlaubt.
                </p>
              )}
            </div>
          ))
        )}
      </div>

      <section aria-labelledby="overview-tasks" className="space-y-3">
        <h2 id="overview-tasks" className="text-xl font-semibold">
          {blocks?.of !== undefined ? 'Bausteine der Klausur' : 'Klausuraufgaben'}
        </h2>
        <ul className="space-y-3">
          {examTasksOf(subject).map((info) => (
            <TaskRow key={info.task} subject={subject} info={info} confidence={confidenceOf(examAttempts(subject, info.task, practice, history))} />
          ))}
        </ul>
      </section>

      {mocksOf(subject).map((info) => (
        <MockSection key={info.key} info={info} history={history} />
      ))}
      {blocks && <p className="text-sm text-pretty text-zinc-600">{blocks.mockNote}</p>}
      {mock || blocks?.reviewQuestions ? <ReviewSection subject={subject} /> : <ExamReviewSection subject={subject} />}
    </main>
  )
}

// Der Balken in der Farbe des Gebiets; die Stufe hebt nur die Enden hervor: unsicher bernstein, sicher grün
const BADGE: Readonly<Record<Confidence, string>> = {
  new: 'bg-zinc-100 text-zinc-600',
  unsure: 'bg-amber-50 text-amber-900',
  almost: 'bg-zinc-100 text-zinc-700',
  sure: 'bg-green-50 text-green-800',
}

type RowProps = { subject: Subject; info: ExamTaskInfo; confidence: ReturnType<typeof confidenceOf> }

function TaskRow({ subject, info, confidence }: RowProps) {
  const { task, ready } = info
  const { level, share, last } = confidence
  const percent = share === null ? 0 : Math.round(share * 100)
  const blocks = subject.examBlocks !== undefined
  return (
    <li data-tone={info.tone} aria-label={`Klausuraufgabe ${task}`} data-testid="exam-task-row" className="space-y-3 rounded-2xl border border-zinc-200 p-4">
      <div className="flex items-start gap-3">
        <AreaIcon kind={info.icon} className={`size-12 shrink-0 ${ready ? '' : 'opacity-50 grayscale'}`} />
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-semibold ${ready ? 'text-accent-700' : 'text-zinc-500'}`}>
            {blocks ? `Aufgabe ${task}` : `Klausuraufgabe ${task}`} · {info.pointsText}
            {info.count ? ` · ${info.count}` : ''}
          </p>
          <p className={`text-lg font-semibold text-pretty ${ready ? '' : 'text-zinc-600'}`}>{info.title}</p>
          {info.where && <p className="text-sm text-pretty text-zinc-500">Üben in der App: {info.where}</p>}
        </div>
      </div>
      {ready ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${BADGE[level]}`} data-testid="confidence">
              {CONFIDENCE_LABEL[level]}
            </span>
            {share !== null && <span className="text-sm text-zinc-600">{percent} % der Punkte</span>}
          </div>
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-zinc-100">
            <div className="h-full rounded-full bg-accent-600" style={{ width: `${percent}%` }} />
          </div>
        </div>
      ) : (
        <p>
          <span className="rounded-full border border-dashed border-zinc-300 px-2.5 py-0.5 text-sm font-medium text-zinc-600" data-testid="confidence">
            Klausuraufgabe kommt noch
          </span>
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {ready && (
          <p className="min-w-0 flex-1 text-sm text-pretty text-zinc-600">
            {last ? `zuletzt ${pointsText(last.points)} von ${pointsText(last.max)} Punkten${last.mock ? ' (Probeklausur)' : ''}` : 'Noch kein Versuch.'}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {info.practice && <PracticeBlocksLink subject={subject} practice={info.practice} />}
          {info.topics && <PracticeTopicsLink subject={subject} topics={info.topics} />}
          {ready && (
            <a
              href={examTaskHref(subject.id, task)}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-accent-700 px-5 font-semibold text-on-accent hover:bg-accent-800"
              aria-label={`Klausuraufgabe ${task} üben`}
            >
              {blocks ? 'Klausuraufgabe üben' : 'Üben'}
            </a>
          )}
        </div>
      </div>
    </li>
  )
}

// „Bausteine üben" (M13): zur Tätigkeit, die passenden Bausteine angekreuzt, Stufe 4
export function PracticeBlocksLink({ subject, practice }: { subject: Subject; practice: NonNullable<ExamTaskInfo['practice']> }) {
  const selection = practiceSelection(subject, practice)
  if (!selection) return null
  return (
    <a
      href={courseHref(selection.course)}
      onClick={() => {
        if (practice.parts.length > 0) setSkippedParts(selection.course, selection.skip)
        setCourseLevel(selection.course, 4)
      }}
      className="inline-flex min-h-11 shrink-0 items-center rounded-xl border-2 border-accent-600 px-4 font-medium text-accent-700 hover:bg-accent-50"
    >
      Bausteine üben
    </a>
  )
}

// „Themen üben" (Werkstoffkunde, M5 Schritt 3c): zur Mischung des Fachs, nur die passenden Themen und Unterthemen angekreuzt,
// auf der höchsten Stufe (Mathe seit M14 Schritt 3: „Bausteine üben“, Stufe 4)
export function PracticeTopicsLink({ subject, topics }: { subject: Subject; topics: NonNullable<ExamTaskInfo['topics']> }) {
  const selection = topicsSelection(subject, topics)
  if (!selection) return null
  return (
    <a
      href={mixHref(subject.id)}
      onClick={() => {
        setMixSkipped(subject.id, selection.skipCourses)
        for (const { course, skip } of selection.skipParts) setSkippedParts(course, skip)
        setMixLevel(subject.id, selection.level)
      }}
      className="inline-flex min-h-11 shrink-0 items-center rounded-xl border-2 border-accent-600 px-4 font-medium text-accent-700 hover:bg-accent-50"
    >
      {topicsLabel(subject)}
    </a>
  )
}

const mockLine = (label: string, record: MockRecord) => `${label}: ${pointsText(record.points)} von ${pointsText(record.max)} Punkten am ${shortDate(record.at)}`

function MockSection({ info, history }: { info: MockInfo; history: readonly MockRecord[] }) {
  const session = useMockSession()
  const running = session && session.subject === info.key && session.submittedAt === null ? session : null
  const { last, best, count } = mockSummary(info.subject, history, info.key)
  return (
    <section aria-labelledby={`overview-mock-${info.key}`} className="space-y-3 rounded-2xl bg-accent-50 p-4">
      <h2 id={`overview-mock-${info.key}`} className="text-xl font-semibold">
        {info.part === undefined ? `Probeklausur „${info.label}“` : 'Probeklausur'}
      </h2>
      {info.part === undefined && (
        <p className="text-pretty text-zinc-700">
          {info.scope === undefined
            ? `${info.minutes} Minuten, ${info.points} Punkte: alle ${info.blocks.length} Bausteine am Stück wie in der echten Klausur${info.optional?.length ? `; ${info.optional.length} davon kommen nicht in jeder Klausur dran` : ''}.`
            : info.subject.examBlocks?.of === undefined
              ? `${info.minutes} Minuten, ${info.points} Punkte: die ${info.blocks.length} Klausuraufgaben zum Teil „${info.scope}“ am Stück, wie die Hälfte der echten Klausur.`
              : `${info.minutes} Minuten, ${info.points} Punkte: die ${info.blocks.length} Bausteine der ${info.scope} am Stück, wie die Hälfte der echten Klausur.`}
        </p>
      )}
      {running && <p className="text-zinc-700">Nr. {running.id} {running.finishedAt === null ? 'läuft gerade' : 'ist abgegeben, der Vergleich fehlt noch'}.</p>}
      {last ? (
        <div className="space-y-1 text-zinc-700" data-testid="overview-mock-results">
          <p>{mockLine('Zuletzt', last)}</p>
          {best && count > 1 && best !== last && <p>{mockLine('Beste', best)}</p>}
        </div>
      ) : (
        !running && <p className="text-zinc-700">Noch keine Probeklausur geschrieben.</p>
      )}
      <a
        href={running ? mockHref(info.key, running.id) : mockHref(info.key)}
        className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-5 font-semibold text-on-accent hover:bg-accent-800"
      >
        {!running ? 'Probeklausur schreiben' : running.finishedAt === null ? 'Probeklausur weiterschreiben' : 'Weiter zum Vergleich'}
      </a>
    </section>
  )
}

function ReviewSection({ subject }: { subject: Subject }) {
  const courses = subjectCourseIds(subject)
  const due = dueReviewsOf(courses).length
  const waiting = waitingReviewCount(courses)
  return (
    <section aria-labelledby="overview-review" className="space-y-3 rounded-2xl bg-accent-50 p-4">
      <h2 id="overview-review" className="text-xl font-semibold">
        Wiederholung
      </h2>
      <p className="text-pretty text-zinc-700" data-testid="overview-review-text">
        {due > 0
          ? `Heute ${due === 1 ? 'ist 1 Frage' : `sind ${due} Fragen`} fällig, die du schon einmal falsch beantwortet hast.`
          : waiting > 0
            ? `Heute ist nichts fällig. ${waiting === 1 ? '1 Frage kommt' : `${waiting} Fragen kommen`} später wieder.`
            : 'Heute ist nichts fällig. Falsch beantwortete Fragen kommen hier wieder.'}
      </p>
      {due > 0 && (
        <a href={reviewHref(subject.id)} className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-5 font-semibold text-on-accent hover:bg-accent-800">
          Wiederholen
        </a>
      )}
    </section>
  )
}

// Mathe (M13 Schritt 2): fällige Klausuraufgaben (unter 80 % der Punkte, am nächsten Tag wieder); Mechanik dazu die kurzen
// Fragen für heute (M11 Schritt 4b)
function ExamReviewSection({ subject }: { subject: Subject }) {
  const { due, waiting } = examTaskReviews(subject.id)
  const daily = useDailyState(subject)
  return (
    <section aria-labelledby="overview-review" className="space-y-3 rounded-2xl bg-accent-50 p-4">
      <h2 id="overview-review" className="text-xl font-semibold">
        Wiederholung
      </h2>
      <p className="text-pretty text-zinc-700" data-testid="overview-review-text">
        {due.length > 0
          ? `Heute ${due.length === 1 ? 'ist 1 Klausuraufgabe' : `sind ${due.length} Klausuraufgaben`} fällig, bei ${due.length === 1 ? 'der' : 'denen'} du weniger als 80 % der Punkte hattest.`
          : waiting > 0
            ? `${daily ? 'Heute ist keine Klausuraufgabe fällig.' : 'Heute ist nichts fällig.'} ${waiting === 1 ? '1 Klausuraufgabe kommt' : `${waiting} Klausuraufgaben kommen`} später wieder, mit neuen Zahlen.`
            : `${daily ? 'Heute ist keine Klausuraufgabe fällig.' : 'Heute ist nichts fällig.'} Klausuraufgaben mit weniger als 80 % der Punkte kommen hier am nächsten Tag wieder, mit neuen Zahlen.`}
      </p>
      {daily && (
        <p className="text-pretty text-zinc-700" data-testid="overview-daily-text">
          {daily.open > 0
            ? `Für heute ${daily.open === 1 ? 'ist' : 'sind'} ${daily.done > 0 ? 'noch ' : ''}${questionsText(daily.open)} offen: ${subject.daily!.course.description}.`
            : 'Die kurzen Fragen für heute sind erledigt.'}
        </p>
      )}
      {(due.length > 0 || (daily && daily.open > 0)) && (
        <div className="flex flex-wrap gap-2">
          {daily && daily.open > 0 && (
            <a href={reviewHref(subject.id)} className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-5 font-semibold text-on-accent hover:bg-accent-800">
              Kurze Fragen
            </a>
          )}
          {due.length > 0 && (
            <a href={examTaskHref(subject.id, due[0])} className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-5 font-semibold text-on-accent hover:bg-accent-800">
              {daily ? 'Klausuraufgabe wiederholen' : 'Wiederholen'}
            </a>
          )}
        </div>
      )}
    </section>
  )
}
