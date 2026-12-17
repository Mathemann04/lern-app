import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react'
import { CHEM_MOCK } from '../../engine/chem/exam/mock.ts'
import { cardById } from '../../engine/explain/cards.ts'
import { mockExamFor, mockFormsFor, pickMockIdFor } from '../../engine/exam/bySubject.ts'
import { examState, truthOf, withAnswer } from '../../engine/exam/grade.ts'
import {
  type MockExam,
  type MockResult,
  type MockTask,
  answersOf,
  blockHints,
  gradeMock,
  missingToPass,
  openCountOf,
  practiceHints,
  remainingMs,
} from '../../engine/exam/mock.ts'
import { MATH_PASS } from '../../engine/mathExam/mock.ts'
import {
  type MockRecord,
  type MockSession,
  addMockRecord,
  recentMockForms,
  recentMockIds,
  setMockAnswers,
  showMockTask,
  startMockSession,
  submitMockSession,
  useMockHistory,
  useMockSession,
} from '../../state/mockExam.ts'
import { recordExamTaskReview } from '../../state/reviews.ts'
import { useSettings } from '../../state/settings.ts'
import { type MockInfo, type Subject, courseById, examTaskOf, mockInfoOf } from '../catalog.ts'
import { courseHref, examOverviewHref, examTaskHref, mockHref, subjectHref } from '../routes.ts'
import { PracticeBlocksLink, PracticeTopicsLink } from './ExamOverviewPage.tsx'
import { ModeSwitch, PartResultView, PartView, TaskGiven } from './ExamParts.tsx'
import { ExamTools } from './ExamTools.tsx'
import { MATH_FORMULA_CARDS } from './formulaCards.ts'
import { decimal, points, pointsOf, recordExamResult } from './examText.ts'

// Probeklausur (Plan M4, „Probeklausur", S9a): Deckblatt, dann alle Klausuraufgaben am Stück mit Uhr (45 Minuten,
// rückwärts; „Ohne Zeitdruck" wählbar). Man springt frei zwischen den Aufgaben; bis zur Abgabe gibt es keine
// Rückmeldung, keine Tipps und keine Lernkarten. Der Stand liegt auf dem Gerät (state/mockExam.ts): Neu laden
// verliert nichts, und die Uhr läuft ab dem Start weiter. Ist die Zeit um, gibt die App ab. Danach die Auswertung:
// Punkte je Aufgabe, Hinweis auf die 40 Punkte zum Bestehen, jede Frage mit Lösungsweg wie bei „Klausuraufgabe N üben".
// Seit M13 Schritt 2 auch Mathe („Nur lineare Algebra“, Schlüssel mathe-la): ohne Taschenrechner und Periodensystem,
// Formelsammlung der linearen Algebra, Eintippen in Kästchen, hochgerechnet auf die ganze Klausur, „Das solltest du
// üben“ je Baustein; Aufgaben unter 80 % der Punkte kommen in die Wiederholung (state/reviews.ts). Seit Schritt 8b-5 „Nur
// Analysis“ (mathe-an) mit eigener Formelsammlung; gespeichert ist immer nur eine Probeklausur, darum warnt das Deckblatt,
// wenn noch eine andere läuft. Seit Schritt 9 die ganze Probeklausur (mathe-ganz, 90 Minuten, 100 Punkte, 11 bis 13 Aufgaben)
// mit beiden Formelsammlungen und ohne Hochrechnung.

const twoDigits = (n: number) => String(n).padStart(2, '0')
// „44:59"
const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${twoDigits(seconds % 60)}`
}
const minutes = (n: number) => `${n} ${n === 1 ? 'Minute' : 'Minuten'}`
// gebrauchte Zeit in Minuten (mit Uhr höchstens die Zeit der Klausur)
const usedMinutes = (session: MockSession, total: number) =>
  Math.min(Math.round(((session.submittedAt ?? session.startedAt) - session.startedAt) / 60_000), session.timed ? total : Infinity)
const dateOf = (at: number) => {
  const d = new Date(at)
  return `${twoDigits(d.getDate())}.${twoDigits(d.getMonth() + 1)}.${d.getFullYear()}`
}

// Uhrzeit, die sich jede Sekunde erneuert
function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

// Titel der Klausuraufgabe bzw. des Bausteins N aus dem Katalog
const taskTitle = (subject: Subject, block: number) => examTaskOf(subject.id, block)?.title ?? `Aufgabe ${block}`

// Mathe: Probeklausur aus Bausteinen (ohne Teil der Klausur)
const isBlockMock = (info: MockInfo) => info.subject.examBlocks !== undefined

export default function MockExamPage({ mockKey, id }: { mockKey: string; id: number | null }) {
  const info = mockInfoOf(mockKey)!
  const session = useMockSession()
  const own = session && session.subject === info.key && session.id === id ? session : null
  if (own) return <MockRun key={`${own.id}-${own.startedAt}`} info={info} session={own} />
  // läuft noch eine andere Probeklausur (gespeichert ist nur eine), bricht ein Start sie ab
  const other = session && session.subject !== info.key && session.submittedAt === null ? session : null
  return <Cover info={info} id={id} session={session?.subject === info.key ? session : null} other={other} />
}

// --- Deckblatt ---

type CoverProps = { info: MockInfo; id: number | null; session: MockSession | null; other: MockSession | null }

function Cover({ info, id, session, other }: CoverProps) {
  const { subject } = info
  const math = isBlockMock(info)
  const [timed, setTimed] = useState(true)
  const [confirming, setConfirming] = useState(false)
  const { practiceMode } = useSettings()
  const now = useNow()
  const running = session && session.submittedAt === null ? session : null
  const otherInfo = other ? mockInfoOf(other.subject) : undefined
  // „ „Nur lineare Algebra““ im selben Fach, sonst „ in Chemie 1“
  const otherName = !otherInfo ? '' : otherInfo.subject.id === subject.id ? ` „${otherInfo.label}“` : ` in ${otherInfo.subject.title}`
  // offen: diese oder eine andere Probeklausur (beide würden beim Start abgebrochen)
  const open = running ?? other
  // ganze Probeklausur (Mathe, Schritt 9): Nicht jeder Baustein kommt jedes Mal. Mit Nummer stehen die Aufgaben dieser
  // Klausur da, ohne alle Bausteine mit Hinweis
  const optional = info.optional ?? []
  const exact = useMemo(() => (id !== null && optional.length > 0 ? mockExamFor(info.key, id) : null), [id, info.key, optional.length])
  const blocks = exact ? exact.tasks.map((t) => t.block) : info.blocks
  const taskCount = exact || optional.length === 0 ? String(blocks.length) : `${blocks.length - optional.length}–${blocks.length}`

  // Die ganze Probeklausur in Mathe braucht zum Bauen etwas Zeit (am PC etwa 0,3 s je Nummer, am Handy mehr): erst zeigt der
  // Knopf „Wird vorbereitet …“, nach dem nächsten Zeichnen rechnet die App
  const [preparing, setPreparing] = useState(false)

  const start = () => {
    if (open && !confirming) {
      setConfirming(true)
      return
    }
    setPreparing(true)
    requestAnimationFrame(() =>
      setTimeout(() => {
        // neue Nummer: Stoffe bzw. Formen der letzten drei Probeklausuren meiden
        const next = id ?? pickMockIdFor(info.key, recentMockIds(info.key), recentMockForms(info.key))
        startMockSession(info.key, next, timed, 1)
        window.location.hash = mockHref(info.key, next).slice(1)
      }, 0),
    )
  }

  return (
    <main className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-zinc-500">
          {subject.title} · {info.label}
          {id !== null && ` · Nr. ${id}`}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Probeklausur</h1>
        <p className="text-pretty text-zinc-600">
          {math && info.points < MATH_PASS.total
            ? `Wie die echte Klausur, nur mit den Aufgaben zur ${info.scope ?? 'Hälfte der Klausur'}: alle am Stück, mit Uhr, Punkten und Auswertung.`
            : 'Wie die echte Klausur: alle Aufgaben am Stück, mit Uhr, Punkten und Auswertung.'}
        </p>
      </div>

      {running && (
        <section className="space-y-3 rounded-2xl border-2 border-accent-600 bg-accent-50 px-4 py-4" aria-label="Offene Probeklausur">
          <p className="font-semibold">Du schreibst gerade die Probeklausur Nr. {running.id}.</p>
          <p className="text-sm text-zinc-600">
            {running.timed ? `Noch ${minutes(Math.ceil(remainingMs(running.startedAt, info.minutes, now) / 60_000))}.` : 'Ohne Zeitdruck.'} Dein Stand
            ist gespeichert.
          </p>
          <a
            href={mockHref(info.key, running.id)}
            className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-4 font-semibold text-on-accent hover:bg-accent-800"
          >
            Weiterschreiben
          </a>
        </section>
      )}

      {other && (
        <section className="space-y-3 rounded-2xl border-2 border-accent-600 bg-accent-50 px-4 py-4" aria-label="Andere offene Probeklausur">
          <p className="font-semibold">
            Du schreibst gerade die Probeklausur Nr. {other.id}
            {otherName}.
          </p>
          <p className="text-sm text-pretty text-zinc-600">Dein Stand ist gespeichert. Beginnst du hier eine neue, wird sie abgebrochen.</p>
          <a
            href={mockHref(other.subject, other.id)}
            className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-4 font-semibold text-on-accent hover:bg-accent-800"
          >
            Dort weiterschreiben
          </a>
        </section>
      )}

      <section className="space-y-4 rounded-2xl bg-zinc-100 px-4 py-4" aria-label="Deckblatt">
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div>
            <dt className="text-sm text-zinc-500">Zeit</dt>
            <dd className="text-2xl font-semibold">{info.minutes} min</dd>
          </div>
          <div>
            <dt className="text-sm text-zinc-500">Punkte</dt>
            <dd className="text-2xl font-semibold">{info.points}</dd>
          </div>
          <div>
            <dt className="text-sm text-zinc-500">Aufgaben</dt>
            <dd className="text-2xl font-semibold">{taskCount}</dd>
          </div>
        </dl>
        {exact || optional.length === 0 ? (
          <ol className="space-y-1 text-zinc-700" data-testid="mock-blocks">
            {blocks.map((block, i) => (
              <li key={block}>
                {i + 1}. {taskTitle(subject, block)}
              </li>
            ))}
          </ol>
        ) : (
          <ul className="list-disc space-y-1 pl-5 text-zinc-700" data-testid="mock-blocks">
            {blocks.map((block) => (
              <li key={block}>
                {taskTitle(subject, block)}
                {optional.includes(block) && <span className="text-zinc-500"> (nicht in jeder Klausur)</span>}
              </li>
            ))}
          </ul>
        )}
        <ul className="list-disc space-y-1 pl-5 text-sm text-pretty text-zinc-600">
          {math ? (
            <li>Ohne Taschenrechner. Hilfsmittel: die Formelsammlung, die du in der Klausur über den Knopf oben öffnest. Rechne auf Papier nebenher.</li>
          ) : (
            <li>Hilfsmittel: dein Taschenrechner. Periodensystem und Formelsammlung öffnest du in der Klausur über die Knöpfe oben.</li>
          )}
          <li>Du springst frei zwischen den Aufgaben. Bis zur Abgabe gibt es keine Rückmeldung, keine Tipps und keine Lernkarten.</li>
          <li>Folgefehler zählen nicht doppelt. Ist die Zeit um, gibt die App deine Klausur ab.</li>
          {math ? (
            <li>
              Die echte Klausur hat {subject.examBlocks!.minutes} Minuten und {MATH_PASS.total} Punkte, etwa zur Hälfte Analysis und lineare Algebra.
              Bestanden ist sie ab {MATH_PASS.passTotal} Punkten, für eine 1,0 brauchst du etwa {MATH_PASS.best}.
              {optional.length > 0 &&
                ` Wie in den Altklausuren ${optional.length === 1 ? 'kommt ein Baustein' : `kommen ${optional.length === 2 ? 'zwei' : optional.length} Bausteine`} nicht jedes Mal dran; die übrigen Aufgaben gleichen die Punkte aus.`}
            </li>
          ) : (
            <li>
              Die Klausur hat zwei Teile mit je {info.points} Punkten. Bestanden ist sie mit zusammen {CHEM_MOCK.passTotal} von {CHEM_MOCK.total} Punkten.
            </li>
          )}
        </ul>
      </section>

      <div className="space-y-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" checked={!timed} onChange={(e) => setTimed(!e.target.checked)} className="size-5 accent-accent-700" />
          <span>Ohne Zeitdruck (die Uhr zählt nur mit)</span>
        </label>
        <div className="space-y-1">
          <p className="text-sm text-zinc-600">{math ? 'Antworten' : 'Zahlen in Rechnungen'}</p>
          <ModeSwitch mode={practiceMode} />
        </div>
        {confirming && open && (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-zinc-800">
            Die offene Probeklausur Nr. {open.id}
            {other ? otherName : ''} wird dabei abgebrochen und nicht ausgewertet. Trotzdem neu beginnen?
          </p>
        )}
        <button
          type="button"
          onClick={start}
          disabled={preparing}
          aria-busy={preparing}
          className="min-h-11 w-full rounded-2xl bg-accent-700 px-4 py-3 font-semibold text-on-accent hover:bg-accent-800 disabled:cursor-wait"
        >
          {preparing ? 'Wird vorbereitet …' : confirming && open ? 'Ja, neu beginnen' : running ? 'Neue Probeklausur beginnen' : 'Klausur beginnen'}
        </button>
        {session && session.submittedAt !== null && (
          <a href={mockHref(info.key, session.id)} className="inline-flex min-h-11 items-center rounded-xl px-3 font-medium text-accent-700 hover:bg-accent-50">
            Letzte Auswertung ansehen (Nr. {session.id})
          </a>
        )}
      </div>

      <History info={info} timed={timed} running={running !== null} />
    </main>
  )
}

// --- Klausur schreiben und Auswertung ---

function MockRun({ info, session }: { info: MockInfo; session: MockSession }) {
  const exam = useMemo(() => mockExamFor(info.key, session.id)!, [info.key, session.id])
  if (session.submittedAt !== null) return <MockResultView info={info} session={session} exam={exam} />
  return <MockWriting info={info} session={session} exam={exam} />
}

// Abgeben: bewerten, erkannte Fehler und Wissensfragen nachführen, in Mathe die Aufgaben in die Wiederholung, Ergebnis in
// den Verlauf (nur beim ersten Mal)
function submit(info: MockInfo, exam: MockExam, session: MockSession, timeUp: boolean) {
  const now = Date.now()
  if (!submitMockSession(timeUp, now)) return
  const result = gradeMock(exam, session.answers)
  const math = isBlockMock(info)
  for (const t of result.tasks) {
    recordExamResult(t.result)
    if (math) recordExamTaskReview(info.subject.id, t.task.block, t.result.points, t.result.max, now)
  }
  // Mathe: grobe Formen der Aufgaben, damit die nächste Nummer diese Klausur nicht neu bauen muss
  const forms = math ? mockFormsFor(session.subject, exam) : null
  addMockRecord({
    subject: session.subject,
    id: session.id,
    at: now,
    points: result.points,
    max: result.max,
    tasks: result.tasks.map((t) => t.result.points),
    timed: session.timed,
    minutes: usedMinutes({ ...session, submittedAt: now }, exam.minutes),
    timeUp,
    ...(math ? { blocks: exam.tasks.map((t) => t.block), maxes: result.tasks.map((t) => t.result.max) } : {}),
    ...(forms ? { forms } : {}),
  })
  window.scrollTo(0, 0)
}

function MockWriting({ info, session, exam }: { info: MockInfo; session: MockSession; exam: MockExam }) {
  const { subject } = info
  const math = isBlockMock(info)
  const now = useNow()
  const [leaving, setLeaving] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const { practiceMode } = useSettings()
  const current = exam.tasks.find((t) => t.no === session.current) ?? exam.tasks[0]
  const index = exam.tasks.indexOf(current)
  const remaining = remainingMs(session.startedAt, exam.minutes, now)
  const timeUp = session.timed && remaining === 0
  const open = exam.tasks.reduce((sum, t) => sum + openCountOf(t, session.answers), 0)

  // Zeit um: abgeben (auch, wenn die App erst danach wieder geöffnet wird)
  useEffect(() => {
    if (timeUp) submit(info, exam, session, true)
  }, [timeUp, info, exam, session])

  const go = (no: number) => {
    showMockTask(no)
    setConfirming(false)
    window.scrollTo(0, 0)
  }

  return (
    <main className="space-y-6">
      <div className="sticky top-0 z-10 -mx-2 space-y-2 bg-surface px-2 pt-1 pb-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLeaving(true)}
            aria-label="Klausur unterbrechen"
            className="-my-1 -ml-3 rounded-lg p-3 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <p className="min-w-0 flex-1 text-sm text-zinc-500">
            Probeklausur Nr. {session.id} · {info.points} Punkte
          </p>
          <Clock session={session} minutes={exam.minutes} now={now} />
        </div>
        <TaskNav exam={exam} current={current.no} onGo={go} badge={(t) => {
          const left = openCountOf(t, session.answers)
          return left === 0 ? 'fertig' : `${left} offen`
        }} />
      </div>

      {leaving && (
        <section className="space-y-3 rounded-2xl bg-amber-50 px-4 py-4 text-zinc-800" aria-label="Unterbrechen">
          <p className="font-semibold">Klausur unterbrechen?</p>
          <p className="text-sm">
            Dein Stand bleibt gespeichert{session.timed ? ', aber die Uhr läuft weiter' : ''}. Weiterschreiben kannst du über die Kachel „Probeklausur“.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setLeaving(false)}
              className="min-h-11 rounded-xl bg-accent-700 px-4 font-semibold text-on-accent hover:bg-accent-800"
            >
              Weiterschreiben
            </button>
            <a href={math ? subjectHref(subject.id) : '#/'} className="inline-flex min-h-11 items-center rounded-xl px-3 font-medium text-accent-700 hover:bg-accent-50">
              Unterbrechen
            </a>
          </div>
        </section>
      )}

      {math ? <ExamTools periodic={false} cards={MATH_FORMULA_CARDS[info.key] ?? []} /> : <ExamTools />}
      <TaskHeader subject={subject} task={current} />
      <TaskWriting key={current.no} task={current} answers={answersOf(session.answers, current)} free={practiceMode === 'free'} onChange={() => setConfirming(false)} />

      <div className="flex flex-wrap justify-between gap-2">
        {index > 0 ? (
          <button type="button" onClick={() => go(exam.tasks[index - 1].no)} className="min-h-11 rounded-xl px-3 font-medium text-accent-700 hover:bg-accent-50">
            ← Aufgabe {exam.tasks[index - 1].no}
          </button>
        ) : (
          <span />
        )}
        {index < exam.tasks.length - 1 && (
          <button
            type="button"
            onClick={() => go(exam.tasks[index + 1].no)}
            className="min-h-11 rounded-xl border-2 border-accent-600 px-4 font-medium text-accent-700 hover:bg-accent-50"
          >
            Aufgabe {exam.tasks[index + 1].no} →
          </button>
        )}
      </div>

      <div className="space-y-3 border-t border-zinc-200 pt-6">
        {confirming && open > 0 && (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-zinc-800">
            Noch {open === 1 ? 'eine Frage' : `${open} Fragen`} offen. Offene Fragen geben keine Punkte. Trotzdem abgeben?
          </p>
        )}
        <button
          type="button"
          onClick={() => (open > 0 && !confirming ? setConfirming(true) : submit(info, exam, session, false))}
          className="min-h-11 w-full rounded-2xl bg-accent-700 px-4 py-3 font-semibold text-on-accent hover:bg-accent-800"
        >
          {confirming && open > 0 ? 'Ja, abgeben' : 'Klausur abgeben'}
        </button>
      </div>
    </main>
  )
}

// Uhr rückwärts; ohne Zeitdruck zählt sie mit. Die letzten fünf Minuten in Gelb.
function Clock({ session, minutes: total, now }: { session: MockSession; minutes: number; now: number }) {
  if (!session.timed) {
    return (
      <p className="text-sm text-zinc-600" data-testid="mock-clock">
        Ohne Zeitdruck · {clock(Math.max(0, now - session.startedAt))}
      </p>
    )
  }
  const remaining = remainingMs(session.startedAt, total, now)
  return (
    <p
      role="timer"
      aria-label="Verbleibende Zeit"
      data-testid="mock-clock"
      className={`rounded-lg px-2 py-1 text-lg font-semibold tabular-nums ${remaining <= 5 * 60_000 ? 'bg-amber-50 text-amber-800' : 'text-zinc-900'}`}
    >
      {clock(remaining)}
    </p>
  )
}

// so viele Knöpfe passen am Handy nebeneinander („3 offen“, „10,5/12“)
const NAV_PHONE_COLUMNS = 7

// Knöpfe 1 bis 5 (Mathe: so viele wie Aufgaben) zum Springen, mit kurzem Stand darunter. Mehr als sieben (ganze
// Probeklausur Mathe, 11 bis 13 Aufgaben) stehen am Handy in zwei gleich langen Zeilen, ab md in einer
function TaskNav({ exam, current, onGo, badge }: { exam: MockExam; current: number; onGo: (no: number) => void; badge: (task: MockTask) => string }) {
  const n = exam.tasks.length
  const phone = Math.ceil(n / Math.ceil(n / NAV_PHONE_COLUMNS))
  return (
    <nav
      aria-label="Aufgaben"
      className="grid grid-cols-[repeat(var(--nav-phone),minmax(0,1fr))] gap-1.5 md:grid-cols-[repeat(var(--nav-all),minmax(0,1fr))]"
      style={{ '--nav-phone': phone, '--nav-all': n } as CSSProperties}
    >
      {exam.tasks.map((t) => (
        <button
          key={t.no}
          type="button"
          aria-current={t.no === current ? 'step' : undefined}
          aria-label={`Aufgabe ${t.no}, ${badge(t)}`}
          onClick={() => onGo(t.no)}
          className={`flex min-h-11 flex-col items-center justify-center rounded-xl border-2 px-1 py-1 ${
            t.no === current ? 'border-accent-600 bg-accent-50' : 'border-zinc-200 bg-surface hover:border-accent-600'
          }`}
        >
          <span className="font-semibold">{t.no}</span>
          <span className="text-xs text-zinc-600">{badge(t)}</span>
        </button>
      ))}
    </nav>
  )
}

function TaskHeader({ subject, task, earned }: { subject: Subject; task: MockTask; earned?: number }) {
  const max = task.task.parts.reduce((s, p) => s + p.points, 0)
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold tracking-tight hyphens-auto">
        Aufgabe {task.no}: {taskTitle(subject, task.block)}
        <span className="ml-2 text-base font-medium text-zinc-500">{earned === undefined ? points(max) : pointsOf(earned, max)}</span>
      </h1>
      <TaskGiven task={task.task} solved={earned !== undefined} />
    </div>
  )
}

function TaskWriting({ task, answers, free, onChange }: { task: MockTask; answers: Readonly<Record<string, string>>; free: boolean; onChange: () => void }) {
  const states = useMemo(() => examState(task.task, answers), [task, answers])
  // Eintippen nur bei Fragen mit Zahl oder Kästchen (Mathe)
  const hasNumbers = useMemo(() => [...truthOf(task.task).values()].some((t) => t.build.numeric || t.build.entries), [task])
  return (
    <>
      {hasNumbers && <ModeSwitch mode={free ? 'free' : 'guided'} />}
      {task.task.parts.map((part) => (
        <PartView
          key={part.id}
          part={part}
          states={states.filter((s) => part.items.includes(s.item))}
          free={free && hasNumbers}
          answers={answers}
          onPick={(itemId, optionId) => {
            setMockAnswers(task.no, withAnswer(task.task, answers, itemId, optionId))
            onChange()
          }}
        />
      ))}
    </>
  )
}

// --- Auswertung ---

function MockResultView({ info, session, exam }: { info: MockInfo; session: MockSession; exam: MockExam }) {
  const { subject } = info
  const math = isBlockMock(info)
  const result = useMemo(() => gradeMock(exam, session.answers), [exam, session.answers])
  const [shown, setShown] = useState(exam.tasks[0].no)
  const detailsRef = useRef<HTMLDivElement>(null)
  const used = usedMinutes(session, exam.minutes)
  const task = exam.tasks.find((t) => t.no === shown)!
  const taskResult = result.tasks.find((t) => t.task.no === shown)!.result
  const states = useMemo(() => examState(task.task, answersOf(session.answers, task)), [task, session.answers])

  return (
    <main className="space-y-8">
      <div className="space-y-2">
        <p className="text-sm text-zinc-500">
          {subject.title} · {info.label} · Probeklausur Nr. {session.id}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Auswertung</h1>
        {session.timeUp && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-zinc-800">Die Zeit war um. Die App hat deine Klausur abgegeben.</p>}
      </div>

      <section className="space-y-3 rounded-2xl border-2 border-accent-600 px-4 py-4" aria-label="Ergebnis">
        <p className="text-3xl font-semibold" data-testid="mock-score">
          {pointsOf(result.points, result.max)}
        </p>
        <ul className="space-y-1 text-zinc-700">
          {result.tasks.map((t) => (
            <li key={t.task.no} className="flex justify-between gap-3">
              <span>
                {t.task.no}. {taskTitle(subject, t.task.block)}
              </span>
              <span className="shrink-0 tabular-nums">
                {decimal(t.result.points)} / {decimal(t.result.max)}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-pretty text-zinc-800" data-testid="mock-pass">
          {math ? mathPassText(result) : chemPassText(result, info)}
        </p>
        <p className="text-pretty text-sm text-zinc-600" data-testid="mock-choice-note">
          Bedenke: Auswählen ist leichter als selbst schreiben. In der echten Klausur schreibst du Formeln, Gleichungen und
          Rechenwege selbst hin; rechne dort mit etwas weniger Punkten.
        </p>
        <p className="text-sm text-zinc-500">
          {session.timed ? `Gebraucht: ${minutes(used)} von ${exam.minutes}.` : `Ohne Zeitdruck, gebraucht: ${minutes(used)}.`} Punkte nach dem Schema der App,
          Teilpunkte geschätzt.
        </p>
        <MockLinks info={info} session={session} />
      </section>

      <section className="space-y-3" aria-label="Das solltest du üben">
        <h2 className="text-xl font-semibold">Das solltest du üben</h2>
        {math ? <BlockHints subject={subject} result={result} /> : <CourseHints result={result} />}
        <p className="text-sm text-pretty text-zinc-600">
          {math
            ? 'Aufgaben mit weniger als 80 % der Punkte kommen morgen in die Wiederholung, mit neuen Zahlen (Kachel „Wiederholen“ auf der Seite des Fachs). Erkannte Fehler zählen in deine Fehlerstatistik.'
            : 'Falsch beantwortete Wissensfragen kommen beim Üben ihres Themas wieder. Erkannte Fehler zählen in deine Fehlerstatistik.'}
        </p>
      </section>

      <div ref={detailsRef} className="space-y-6">
        <h2 className="text-xl font-semibold">Aufgaben im Einzelnen</h2>
        <TaskNav
          exam={exam}
          current={shown}
          onGo={(no) => {
            setShown(no)
            detailsRef.current?.scrollIntoView()
          }}
          badge={(t) => {
            const r = result.tasks.find((x) => x.task.no === t.no)!.result
            return `${decimal(r.points)}/${decimal(r.max)}`
          }}
        />
        <TaskHeader subject={subject} task={task} earned={taskResult.points} />
        {task.task.parts.map((part) => (
          <PartResultView
            key={`${task.no}-${part.id}`}
            part={part}
            result={taskResult.parts.find((p) => p.part.id === part.id)!}
            answers={answersOf(session.answers, task)}
            states={states}
          />
        ))}
      </div>

      <MockLinks info={info} session={session} />
    </main>
  )
}

// Chemie: Punkte, die in Teil 2 noch zum Bestehen fehlen
function chemPassText(result: MockResult, info: MockInfo): string {
  const missing = missingToPass(result.points, CHEM_MOCK.passTotal)
  return missing === 0
    ? `Damit hast du die ${CHEM_MOCK.passTotal} Punkte zum Bestehen schon mit Teil ${info.part} zusammen.`
    : `Bestanden ist die Klausur mit ${CHEM_MOCK.passTotal} von ${CHEM_MOCK.total} Punkten aus beiden Teilen. Mit diesem Ergebnis bräuchtest du in Teil 2 noch ${pointsOf(missing, info.points)}.`
}

// Mathe, Teil-Probeklausur: Anteil der Punkte, hochgerechnet auf die ganze Klausur (100 Punkte); ganze Probeklausur
// (Schritt 9): die Punkte selbst. Eine Note erst, wenn der ganze Notenschlüssel bekannt ist (Plan M13)
function mathPassText(result: MockResult): string {
  if (result.max === MATH_PASS.total) {
    const missing = MATH_PASS.passTotal - result.points
    const verdict =
      result.points >= MATH_PASS.best
        ? 'Das reicht für eine sehr gute Note.'
        : missing <= 0
          ? 'Das reicht zum Bestehen.'
          : `Zum Bestehen fehlen noch ${missing === 1 ? 'ein Punkt' : `${decimal(missing)} Punkte`}.`
    return `Bestanden ist die Klausur ab ${MATH_PASS.passTotal} von ${MATH_PASS.total} Punkten, für eine 1,0 brauchst du etwa ${MATH_PASS.best}. ${verdict}`
  }
  const share = result.max > 0 ? result.points / result.max : 0
  const total = Math.round(share * MATH_PASS.total)
  const verdict =
    total >= MATH_PASS.best
      ? 'Das reicht für eine sehr gute Note.'
      : total >= MATH_PASS.passTotal
        ? 'Das reicht zum Bestehen.'
        : `Zum Bestehen fehlen hochgerechnet noch ${total === MATH_PASS.passTotal - 1 ? 'ein Punkt' : `${MATH_PASS.passTotal - total} Punkte`}.`
  return `Das sind ${Math.round(share * 100)} % der Punkte. Hochgerechnet auf die ganze Klausur wären das etwa ${total} von ${MATH_PASS.total} Punkten: bestanden ist sie ab ${MATH_PASS.passTotal}, für eine 1,0 brauchst du etwa ${MATH_PASS.best}. ${verdict}`
}

// Chemie: Themen mit den meisten verlorenen Punkten
function CourseHints({ result }: { result: MockResult }) {
  const hints = useMemo(() => practiceHints(result, (card) => cardById(card)?.topic), [result])
  if (hints.length === 0) return <p className="text-zinc-700">Keine Punkte verloren. Stark!</p>
  return (
    <ul className="space-y-2">
      {hints.map((h) => {
        const found = courseById(h.course)
        return (
          <li key={h.course}>
            <a
              href={courseHref(h.course)}
              data-tone={found?.area.tone}
              className="flex min-h-11 items-center gap-3 rounded-2xl border-2 border-accent-200 bg-accent-50 px-4 py-2 hover:border-accent-600"
            >
              <span className="min-w-0 flex-1 font-medium">{found?.course.title ?? h.course}</span>
              <span className="shrink-0 text-sm text-zinc-600">{points(h.lost)} verloren</span>
              <span aria-hidden className="text-accent-700">
                →
              </span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

// Mathe: die drei Bausteine mit den meisten verlorenen Punkten, je mit „Klausuraufgabe üben“ und „Bausteine üben“
function BlockHints({ subject, result }: { subject: Subject; result: MockResult }) {
  const hints = useMemo(() => blockHints(result), [result])
  if (hints.length === 0) return <p className="text-zinc-700">Keine Punkte verloren. Stark!</p>
  return (
    <ul className="space-y-2" data-testid="mock-block-hints">
      {hints.map((h) => {
        const entry = examTaskOf(subject.id, h.block)
        return (
          <li key={h.block} data-tone={entry?.tone} className="space-y-2 rounded-2xl border-2 border-accent-200 bg-accent-50 px-4 py-3">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-medium">{entry?.title ?? `Aufgabe ${h.block}`}</span>
              <span className="text-sm text-zinc-600">{points(h.lost)} verloren</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={examTaskHref(subject.id, h.block)}
                className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-4 font-semibold text-on-accent hover:bg-accent-800"
              >
                Klausuraufgabe üben
              </a>
              {entry?.block?.practice && <PracticeBlocksLink subject={subject} practice={entry.block.practice} />}
              {entry?.block?.topics && <PracticeTopicsLink subject={subject} topics={entry.block.topics} />}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function MockLinks({ info, session }: { info: MockInfo; session: MockSession }) {
  const math = isBlockMock(info)
  return (
    <div className="flex flex-wrap gap-2">
      <a href={mockHref(info.key)} className="inline-flex min-h-11 items-center rounded-xl bg-accent-700 px-4 font-semibold text-on-accent hover:bg-accent-800">
        Neue Probeklausur
      </a>
      <button
        type="button"
        onClick={() => {
          startMockSession(info.key, session.id, session.timed, 1)
          window.scrollTo(0, 0)
        }}
        className="min-h-11 rounded-xl px-3 font-medium text-accent-700 hover:bg-accent-50"
      >
        Diese Klausur noch einmal
      </button>
      {math ? (
        <a href={examOverviewHref(info.subject.id)} className="inline-flex min-h-11 items-center rounded-xl px-3 font-medium text-accent-700 hover:bg-accent-50">
          Zum Klausur-Überblick
        </a>
      ) : (
        <a href="#/" className="inline-flex min-h-11 items-center rounded-xl px-3 font-medium text-accent-700 hover:bg-accent-50">
          Zur Startseite
        </a>
      )}
    </div>
  )
}

// Verlauf auf dem Deckblatt: bisherige Probeklausuren, die neueste zuerst; jede lässt sich noch einmal schreiben
// running: Eine Probeklausur läuft; dann kein „Noch einmal" (sie ginge ohne Rückfrage verloren)
function History({ info, timed, running }: { info: MockInfo; timed: boolean; running: boolean }) {
  const records = useMockHistory().filter((r) => r.subject === info.key)
  if (records.length === 0) return null
  const best = records.reduce((a, b) => (b.points > a.points ? b : a))
  const again = (r: MockRecord) => {
    startMockSession(info.key, r.id, timed, 1)
    window.location.assign(mockHref(info.key, r.id))
  }
  return (
    <section className="space-y-3" aria-label="Bisherige Probeklausuren">
      <h2 className="text-xl font-semibold">Bisherige Probeklausuren</h2>
      <p className="text-sm text-zinc-600">
        Bestes Ergebnis: {pointsOf(best.points, best.max)} (Nr. {best.id})
      </p>
      <ul className="space-y-2" data-testid="mock-history">
        {records.slice(0, 10).map((r) => (
          <li key={`${r.id}-${r.at}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-zinc-200 px-4 py-2">
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{pointsOf(r.points, r.max)}</span>
              <span className="block text-sm text-zinc-600">
                {dateOf(r.at)} · Nr. {r.id} · {r.timed ? minutes(r.minutes) : `ohne Zeitdruck, ${minutes(r.minutes)}`}
                {r.timeUp ? ' · Zeit um' : ''}
              </span>
              <span className="block text-sm text-zinc-500">Aufgaben: {r.tasks.map(decimal).join(' · ')}</span>
            </span>
            {!running && (
              <button type="button" onClick={() => again(r)} className="min-h-11 rounded-xl px-3 font-medium text-accent-700 hover:bg-accent-50">
                Noch einmal
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
