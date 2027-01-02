import { useMockHistory, useMockSession } from '../state/mockExam.ts'
import { dueReviewsOf, examTaskReviews } from '../state/reviews.ts'
import { AreaIcon } from './AreaIcon.tsx'
import { BackLink } from './BackLink.tsx'
import { CourseTile } from './AreaScreen.tsx'
import { type Area, type Subject, examTasksText, hasMixTile, isAreaAvailable, isCourseAvailable, mocksOf, subjectById, subjectCourseIds, subjectCourses } from './catalog.ts'
import { useDailyState, questionsText } from './daily.ts'
import { mockSummary, pointsText } from './examOverview.ts'
import { areaHref, examOverviewHref, examTaskHref, mixHref, mockHref, reviewHref } from './routes.ts'

// Seite eines Fachs (M6 Schritt 1, #/fach/<id>): oben die Klausur-Karte (Fächer mit Probeklausur), darunter die
// spielbaren Gebiete als Kacheln und „Themen mischen", Kommendes in einer Zeile „Demnächst", unten Lernkarten (später
// auch „Nachschlagen", M12). In Fächern mit Tätigkeiten (Mechanik; Mathe von M6 Schritt 3 bis M14 Schritt 1) stehen statt der
// Gebiete die Tätigkeiten selbst da, jede in ihrer Farbe; in Fächern mit Gliederung (outline, Mathe seit M14 Schritt 1) alle
// Gebiete, kommende blass an ihrem Platz. Kommt ohne Mathe-Engine und KaTeX aus.
export function SubjectScreen({ id }: { id: string }) {
  const subject = subjectById(id)!
  const areas = subject.areas.filter(isAreaAvailable)
  const soon = subject.soon ?? subject.areas.filter((area) => !isAreaAvailable(area)).map((area) => area.title)
  return (
    <main className="space-y-8">
      <div className="space-y-3">
        <BackLink href="#/" label="Start" />
        <div className="flex items-center gap-4">
          <AreaIcon kind={subject.icon} className="size-16 shrink-0" />
          <h1 className="min-w-0 text-3xl font-semibold tracking-tight hyphens-auto">{subject.title}</h1>
        </div>
      </div>

      {(subject.mock || subject.examBlocks) && <ExamStartCard subject={subject} />}

      <section aria-labelledby="practice" className="space-y-3">
        <h2 id="practice" className="text-sm font-semibold tracking-wide text-zinc-600 uppercase">
          Üben
        </h2>
        {subject.byArea ? (
          <ByArea subject={subject} />
        ) : subject.outline ? (
          <ul className="space-y-3">
            {subject.areas.map((area) => (
              <li key={area.id}>
                <OutlineAreaTile area={area} />
              </li>
            ))}
            {hasMixTile(subject) && (
              <li>
                <MixTile subject={subject} />
              </li>
            )}
          </ul>
        ) : (
          <ul className="space-y-3">
            {subject.activities
              ? subjectCourses(subject).map(({ area, course }) => (
                  <li key={course.id}>
                    <CourseTile course={course} tone={course.tone ?? area.tone} />
                  </li>
                ))
              : areas.map((area) => (
                  <li key={area.id}>
                    <AreaTile area={area} />
                  </li>
                ))}
            {hasMixTile(subject) && (
              <li>
                <MixTile subject={subject} />
              </li>
            )}
          </ul>
        )}
        {soon.length > 0 && !subject.byArea && <SoonLine titles={soon} />}
      </section>

      <section aria-labelledby="more" className="space-y-3">
        <h2 id="more" className="text-sm font-semibold tracking-wide text-zinc-600 uppercase">
          Nachlesen
        </h2>
        <a
          href="#/karten"
          className="flex min-h-11 items-center gap-4 rounded-2xl border border-zinc-200 px-4 py-3 transition-colors hover:border-accent-600 hover:bg-accent-50"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-semibold">Lernkarten</span>
            <span className="block text-sm text-pretty text-zinc-600">Regeln, Beispiele und typische Fehler zu jedem Thema</span>
          </span>
          <span aria-hidden className="text-accent-700">
            →
          </span>
        </a>
      </section>
    </main>
  )
}

// Tätigkeiten nach Gebieten (Physik, M10: Teile der Vorlesung): je Gebiet eine Überschrift, darunter die Tätigkeiten in
// ihrer Farbe; kommende blass mit „kommt noch“
function ByArea({ subject }: { subject: Subject }) {
  return (
    <>
      {subject.areas.map((area) => (
        <section key={area.id} aria-labelledby={`teil-${area.id}`} className="space-y-2">
          <h3 id={`teil-${area.id}`} className="pt-1 text-base font-semibold text-zinc-700">
            {area.title}
          </h3>
          <ul className="space-y-3">
            {area.courses.map((course) => (
              <li key={course.id}>
                <CourseTile course={course} tone={course.tone ?? area.tone} soonLabel="kommt noch" />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {hasMixTile(subject) && <MixTile subject={subject} />}
    </>
  )
}

// Eine Zeile „Demnächst: A, B, C" statt blasser Kacheln (Titel wie „Säuren und Basen" enthalten selbst „und")
export function SoonLine({ titles }: { titles: readonly string[] }) {
  return (
    <p className="text-pretty text-zinc-600">
      <span className="font-medium text-zinc-700">Demnächst:</span> {titles.join(', ')}
    </p>
  )
}

function AreaTile({ area }: { area: Area }) {
  return (
    <a
      href={areaHref(area.id)}
      data-tone={area.tone}
      className="flex items-center gap-4 rounded-2xl border border-zinc-200 px-4 py-3 transition-colors hover:border-accent-600 hover:bg-accent-50"
    >
      <AreaIcon kind={area.icon} className="size-14 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold">{area.title}</span>
        <span className="block text-sm text-pretty text-zinc-600">{area.description}</span>
      </span>
      <span aria-hidden className="text-accent-700">
        →
      </span>
    </a>
  )
}

// Kachel eines Gebiets in der Gliederung (outline, Mathe seit M14 Schritt 1): darunter alle Themen der Gliederung, „4 von 7
// Themen“ und die Klausuraufgaben aus dem Gebiet; ein Gebiet ohne spielbares Thema blass mit „kommt noch“ an seinem Platz
function OutlineAreaTile({ area }: { area: Area }) {
  const available = isAreaAvailable(area)
  const ready = area.courses.filter(isCourseAvailable).length
  const meta = [`${ready} von ${area.courses.length} ${area.courses.length === 1 ? 'Thema' : 'Themen'}`, examTasksText(area.examTasks ?? [])]
    .filter((text) => text !== '')
    .join(' · ')
  const body = (
    <>
      <AreaIcon kind={area.icon} className={`size-14 shrink-0 ${available ? '' : 'opacity-50'}`} />
      <span className="min-w-0 flex-1 space-y-1">
        <span className={`block text-lg font-semibold ${available ? '' : 'text-zinc-500'}`}>{area.title}</span>
        <span className={`block text-sm text-pretty ${available ? 'text-zinc-600' : 'text-zinc-500'}`}>
          {area.courses.map((course) => course.title).join(' · ')}
        </span>
        {available ? (
          <span className="block text-sm text-zinc-500">{meta}</span>
        ) : (
          <span className="mt-1 inline-block rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">kommt noch</span>
        )}
      </span>
    </>
  )
  if (!available)
    return (
      <div data-tone={area.tone} data-testid="area-soon" className="flex items-center gap-4 rounded-2xl border border-dashed border-zinc-300 px-4 py-3">
        {body}
      </div>
    )
  return (
    <a
      href={areaHref(area.id)}
      data-tone={area.tone}
      className="flex items-center gap-4 rounded-2xl border border-zinc-200 px-4 py-3 transition-colors hover:border-accent-600 hover:bg-accent-50"
    >
      {body}
      <span aria-hidden className="text-accent-700">
        →
      </span>
    </a>
  )
}

// Kachel „Themen mischen" im Blaugrün der App, damit sie sich von den Gebieten abhebt
function MixTile({ subject }: { subject: Subject }) {
  return (
    <a
      href={mixHref(subject.id)}
      data-tone="teal"
      className="flex items-center gap-4 rounded-2xl border border-accent-200 bg-accent-50 px-4 py-3 transition-colors hover:border-accent-600"
    >
      <AreaIcon kind="mix" className="size-14 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold">Themen mischen</span>
        <span className="block text-sm text-pretty text-zinc-600">Themen und Unterthemen ankreuzen, gemischt üben</span>
      </span>
      <span aria-hidden className="text-accent-700">
        →
      </span>
    </a>
  )
}

// Karte „Klausur Teil N" (S11) im Blaugrün der App: heute fällige Wiederholung über alle Themen des Fachs, Probeklausur
// (läuft eine, weiterschreiben; sonst das letzte Ergebnis) und Klausur-Überblick. Ist nichts fällig, steht dort dezent
// „nichts fällig" statt eines Knopfs, der ins Leere führt. Auf der Startseite mit dem Namen des Fachs (withSubject).
export function ExamStartCard({ subject, withSubject = false }: { subject: Subject; withSubject?: boolean }) {
  return subject.mock ? <MockExamCard subject={subject} withSubject={withSubject} /> : <BlockExamCard subject={subject} />
}

// Mathe (M13): Klausur aus Bausteinen. „Wiederholen“ führt zur am längsten fälligen Klausuraufgabe (Aufgaben unter 80 %
// der Punkte kommen am nächsten Tag wieder, state/reviews.ts), je Probeklausur eine Kachel „Probeklausur“ („Nur lineare
// Algebra“ seit Schritt 2, „Nur Analysis“ seit Schritt 8b-5, „Ganze Klausur“ seit Schritt 9 zuerst; läuft eine:
// weiterschreiben; ab sm zwei Kacheln je Zeile)
function BlockExamCard({ subject }: { subject: Subject }) {
  const tile = 'flex min-h-11 flex-col justify-center rounded-xl px-3 py-2.5'
  const session = useMockSession()
  const history = useMockHistory()
  const mocks = mocksOf(subject)
  // beim Zeigen gelesen: die Seite des Fachs wird bei jedem Besuch neu aufgebaut
  const { due } = examTaskReviews(subject.id)
  // Werkstoffkunde (M5 Schritt 3c): wie Chemie die heute fälligen Fragen aller Themen
  const questions = subject.examBlocks?.reviewQuestions ? dueReviewsOf(subjectCourseIds(subject)).length : null
  // Mechanik (M11 Schritt 4b): jeden Tag fünf kurze Fragen; fällige Klausuraufgaben stehen dabei
  const daily = useDailyState(subject)
  const examDue = due.length === 0 ? '' : due.length === 1 ? '1 Klausuraufgabe fällig' : `${due.length} Klausuraufgaben fällig`
  return (
    <section aria-labelledby={`exam-${subject.id}`} data-tone="teal" className="space-y-3 rounded-2xl border border-accent-200 bg-accent-50 p-4">
      <div className="flex items-center gap-3">
        <AreaIcon kind="exam" className="size-10 shrink-0" />
        <h2 id={`exam-${subject.id}`} className="text-lg font-semibold">
          Klausur
        </h2>
      </div>
      <ul className={`grid gap-2 ${mocks.length > 1 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
        <li>
          {daily && daily.open > 0 ? (
            <a href={reviewHref(subject.id)} className={`${tile} h-full bg-accent-700 text-on-accent hover:bg-accent-800`} data-testid="review-due">
              <span className="font-semibold">Wiederholen</span>
              <span className="text-sm text-pretty">
                {daily.done > 0 ? `noch ${questionsText(daily.open)}` : questionsText(daily.open)}
                {examDue && `, ${examDue}`}
              </span>
            </a>
          ) : questions !== null ? (
            questions > 0 ? (
              <a href={reviewHref(subject.id)} className={`${tile} h-full bg-accent-700 text-on-accent hover:bg-accent-800`} data-testid="review-due">
                <span className="font-semibold">Wiederholen</span>
                <span className="text-sm">{questions === 1 ? '1 Frage fällig' : `${questions} Fragen fällig`}</span>
              </a>
            ) : (
              <div className={`${tile} h-full border border-dashed border-zinc-300`} data-testid="review-none">
                <span className="font-semibold text-zinc-600">Wiederholen</span>
                <span className="text-sm text-zinc-500">nichts fällig</span>
              </div>
            )
          ) : due.length > 0 ? (
            <a href={examTaskHref(subject.id, due[0])} className={`${tile} h-full bg-accent-700 text-on-accent hover:bg-accent-800`} data-testid="review-due">
              <span className="font-semibold">Wiederholen</span>
              <span className="text-sm">{examDue}</span>
            </a>
          ) : (
            <div className={`${tile} h-full border border-dashed border-zinc-300`} data-testid="review-none">
              <span className="font-semibold text-zinc-600">Wiederholen</span>
              <span className="text-sm text-zinc-500">{daily ? 'für heute erledigt' : 'nichts fällig'}</span>
            </div>
          )}
        </li>
        {mocks.map((mock) => {
          const running = session && session.subject === mock.key && session.submittedAt === null ? session : null
          const last = mockSummary(subject, history, mock.key).last
          return (
            <li key={mock.key}>
              <a
                href={running ? mockHref(mock.key, running.id) : mockHref(mock.key)}
                className={`${tile} h-full border border-accent-200 bg-surface transition-colors hover:border-accent-600`}
              >
                <span className="font-semibold">Probeklausur</span>
                <span className="text-sm text-pretty text-zinc-600">
                  {running
                    ? running.finishedAt === null
                      ? `${mock.label}: Nr. ${running.id} läuft, weiterschreiben`
                      : `${mock.label}: Nr. ${running.id} abgegeben, noch vergleichen`
                    : last
                      ? `${mock.label}: zuletzt ${pointsText(last.points)} von ${pointsText(last.max)} Punkten`
                      : `${mock.label}: ${mock.minutes} Minuten, ${mock.points} Punkte`}
                </span>
              </a>
            </li>
          )
        })}
        {mocks.length === 0 && (
          <li>
            <div className={`${tile} h-full border border-dashed border-zinc-300`} data-testid="mock-soon">
              <span className="font-semibold text-zinc-600">Probeklausur</span>
              <span className="text-sm text-zinc-500">kommt bald</span>
            </div>
          </li>
        )}
        {/* mit drei Probeklausuren (Mathe seit Schritt 9) fünf Kacheln: der Überblick füllt ab sm die letzte Zeile */}
        <li className={mocks.length > 1 && mocks.length % 2 === 1 ? 'sm:col-span-2' : undefined}>
          <a href={examOverviewHref(subject.id)} className={`${tile} h-full border border-accent-200 bg-surface transition-colors hover:border-accent-600`}>
            <span className="font-semibold">Klausur-Überblick</span>
            <span className="text-sm text-pretty text-zinc-600">
              {subject.examBlocks?.of !== undefined ? 'Wie sicher je Baustein, Klausuraufgaben üben' : 'Wie sicher je Klausuraufgabe, Klausuraufgaben üben'}
            </span>
          </a>
        </li>
      </ul>
    </section>
  )
}

function MockExamCard({ subject, withSubject }: { subject: Subject; withSubject: boolean }) {
  const session = useMockSession()
  const history = useMockHistory()
  const mock = subject.mock!
  const running = session && session.subject === subject.id && session.submittedAt === null ? session : null
  const { last } = mockSummary(subject, history, subject.id)
  // beim Zeigen gelesen: Start- und Fach-Seite werden bei jedem Besuch neu aufgebaut
  const due = dueReviewsOf(subjectCourseIds(subject)).length
  const tile = 'flex min-h-11 flex-col justify-center rounded-xl px-3 py-2.5'
  return (
    <section aria-labelledby={`exam-${subject.id}`} data-tone="teal" className="space-y-3 rounded-2xl border border-accent-200 bg-accent-50 p-4">
      <div className="flex items-center gap-3">
        <AreaIcon kind="exam" className="size-10 shrink-0" />
        <h2 id={`exam-${subject.id}`} className="text-lg font-semibold">
          {withSubject ? `${subject.title} · ` : ''}Klausur Teil {mock.part}
        </h2>
      </div>
      <ul className="grid gap-2 sm:grid-cols-3">
        <li>
          {due > 0 ? (
            <a href={reviewHref(subject.id)} className={`${tile} h-full bg-accent-700 text-on-accent hover:bg-accent-800`}>
              <span className="font-semibold">Wiederholen</span>
              <span className="text-sm">{due === 1 ? '1 Frage fällig' : `${due} Fragen fällig`}</span>
            </a>
          ) : (
            <div className={`${tile} h-full border border-dashed border-zinc-300`} data-testid="review-none">
              <span className="font-semibold text-zinc-600">Wiederholen</span>
              <span className="text-sm text-zinc-500">nichts fällig</span>
            </div>
          )}
        </li>
        <li>
          <a
            href={running ? mockHref(subject.id, running.id) : mockHref(subject.id)}
            className={`${tile} h-full border border-accent-200 bg-surface transition-colors hover:border-accent-600`}
          >
            <span className="font-semibold">Probeklausur</span>
            <span className="text-sm text-pretty text-zinc-600">
              {running
                ? `Nr. ${running.id} läuft: weiterschreiben`
                : last
                  ? `zuletzt ${pointsText(last.points)} von ${pointsText(last.max)} Punkten`
                  : `${mock.minutes} Minuten, ${mock.points} Punkte`}
            </span>
          </a>
        </li>
        <li>
          <a href={examOverviewHref(subject.id)} className={`${tile} h-full border border-accent-200 bg-surface transition-colors hover:border-accent-600`}>
            <span className="font-semibold">Klausur-Überblick</span>
            <span className="text-sm text-pretty text-zinc-600">Wie sicher je Aufgabe</span>
          </a>
        </li>
      </ul>
    </section>
  )
}
