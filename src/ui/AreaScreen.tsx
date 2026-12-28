import { solvedInCourse, useProgress } from '../state/progress.ts'
import { AreaIcon } from './AreaIcon.tsx'
import { BackLink } from './BackLink.tsx'
import { type Area, type Course, type Subject, type Tone, areaById, areaExamBlocks, isCourseAvailable, sectionsOf } from './catalog.ts'
import { courseHref, examTaskHref, subjectHref } from './routes.ts'
import { partWords } from './selection.ts'

// Ein Gebiet, z. B. Grundlagen: seine Themen als Kacheln; Themen ohne spielbare Stufe blass mit
// „kommt bald". In Fächern mit Gliederung (outline, Mathe seit M14 Schritt 1) alle Themen der Gliederung, kommende blass mit
// „kommt noch“ und „bis dahin in …“, je Kachel die Zahl der Bausteine; darunter die Klausuraufgaben aus diesem Gebiet
export function AreaScreen({ id }: { id: string }) {
  const { subject, area } = areaById(id)!
  return (
    <main className="space-y-8">
      <div className="space-y-3">
        <BackLink href={subjectHref(subject.id)} label={subject.title} />
        <div className="flex items-center gap-4">
          <AreaIcon kind={area.icon} className="size-16 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm text-zinc-500">{subject.title}</p>
            <h1 className="text-3xl font-semibold tracking-tight hyphens-auto">{area.title}</h1>
          </div>
        </div>
      </div>
      {subject.outline ? (
        <OutlineArea subject={subject} area={area} />
      ) : (
        <>
          <ul className="space-y-3">
            {area.courses.map((course) => (
              <li key={course.id}>
                <CourseTile course={course} tone={course.tone} />
              </li>
            ))}
          </ul>
          {area.exam && (
            <ExamTaskTile
              href={examTaskHref(subject.id, area.exam.task)}
              task={area.exam.task}
              text="Alle Teile am Stück wie in der Klausur, mit Punkten und Auswertung"
              meta={`${area.exam.points} Punkte · ohne Zeit`}
            />
          )}
          <p className="text-sm text-zinc-500 text-pretty">Weitere Themen kommen dazu, sobald sie in der App sind.</p>
        </>
      )}
    </main>
  )
}

// Gebiet in der Gliederung (M14 Schritt 1): „Themen“ mit allen Themen, dann „Klausuraufgaben aus diesem Gebiet“ (je eine Kachel
// mit Punkten und wie oft sie in den Klausuren vorkam) oder ein Satz, warum das Gebiet keine eigene hat
function OutlineArea({ subject, area }: { subject: Subject; area: Area }) {
  const blocks = areaExamBlocks(subject, area)
  const of = subject.examBlocks?.of
  return (
    <>
      <section aria-labelledby="topics" className="space-y-3">
        <h2 id="topics" className="text-sm font-semibold tracking-wide text-zinc-600 uppercase">
          Themen
        </h2>
        {sectionsOf(area.courses).map(({ title, courses }) => (
          <OutlineSection key={title ?? 'alle'} title={title} courses={courses} area={area} />
        ))}
      </section>
      {subject.examBlocks && (
        <section aria-labelledby="area-exam" className="space-y-3">
          <h2 id="area-exam" className="text-sm font-semibold tracking-wide text-zinc-600 uppercase">
            {blocks.length > 0 ? 'Klausuraufgaben aus diesem Gebiet' : 'Klausuraufgaben'}
          </h2>
          {blocks.length > 0 ? (
            <ul className="space-y-3">
              {blocks.map((block) => {
                const [low, high] = block.points
                const points = low === high ? `${low} Punkte` : `${low} bis ${high} Punkte`
                const count = block.count !== undefined && of !== undefined ? ` · in ${block.count} von ${of} Klausuren` : ''
                return (
                  <li key={block.task}>
                    <ExamTaskTile
                      href={block.ready ? examTaskHref(subject.id, block.task) : undefined}
                      task={block.task}
                      text={block.title}
                      meta={`${points}${count}`}
                    />
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-pretty text-zinc-600">{area.examNote ?? 'Aus diesem Gebiet kommt keine eigene Klausuraufgabe.'}</p>
          )}
        </section>
      )}
    </>
  )
}

function OutlineSection({ title, courses, area }: { title?: string; courses: readonly Course[]; area: Area }) {
  const list = (
    <ul className="space-y-3">
      {courses.map((course) => (
        <li key={course.id}>
          <CourseTile course={course} tone={course.tone ?? area.tone} soonLabel="kommt noch" showParts />
        </li>
      ))}
    </ul>
  )
  if (!title) return list
  const id = `section-${courses[0].id}`
  return (
    <section aria-labelledby={id} className="space-y-2">
      <h3 id={id} className="pt-1 text-base font-semibold text-zinc-700">
        {title}
      </h3>
      {list}
    </section>
  )
}

// Kachel „Klausuraufgabe N üben“; ohne href (Klausuraufgabe kommt noch) blass
function ExamTaskTile({ href, task, text, meta }: { href?: string; task: number; text: string; meta: string }) {
  const body = (
    <span className="min-w-0 flex-1 space-y-1">
      <span className={`block text-lg font-semibold ${href ? '' : 'text-zinc-500'}`}>Klausuraufgabe {task} üben</span>
      <span className="block text-pretty text-zinc-600">{text}</span>
      <span className="block text-sm text-zinc-500">{meta}</span>
    </span>
  )
  if (!href)
    return (
      <div className="flex items-center gap-4 rounded-2xl border border-dashed border-zinc-300 px-4 py-4">
        {body}
        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">kommt noch</span>
      </div>
    )
  return (
    <a href={href} className="flex items-center gap-4 rounded-2xl border-2 border-accent-600 bg-accent-50 px-4 py-4 transition-colors hover:bg-accent-100">
      {body}
      <span aria-hidden className="text-accent-700">
        →
      </span>
    </a>
  )
}

// Kachel eines Themas; tone: eigene Farbe (Tätigkeiten auf der Seite des Fachs), sonst die der Seite
// soonLabel: Hinweis bei Themen, die noch nicht spielbar sind (Physik: „kommt noch“); dort auch, wo es die Aufgaben bis dahin
// gibt (meanwhile, M14). showParts: Zahl der Bausteine bzw. Unterthemen dazu („5 Stufen · 18 Bausteine“, Gliederung)
export function CourseTile({ course, tone, soonLabel = 'kommt bald', showParts = false }: { course: Course; tone?: Tone; soonLabel?: string; showParts?: boolean }) {
  const solved = solvedInCourse(useProgress(), course.id)
  const available = isCourseAvailable(course)
  const parts = showParts ? (course.parts ?? []).length : 0
  const words = partWords(course)
  const meta = [
    ...(course.place ? [course.place] : []),
    `${course.levels.length} Stufen`,
    ...(parts > 0 ? [`${parts} ${parts === 1 ? words.one : words.many}`] : []),
    ...(solved > 0 ? [`${solved} ${solved === 1 ? 'Aufgabe' : 'Aufgaben'} gelöst`] : []),
  ].join(' · ')
  const body = (
    <>
      <AreaIcon kind={course.icon} className={`size-14 shrink-0 ${available ? '' : 'opacity-50'}`} />
      <span className="min-w-0 flex-1 space-y-1">
        <span className={`block text-lg font-semibold ${available ? '' : 'text-zinc-500'}`}>{course.title}</span>
        <span className={`block text-pretty ${available ? 'text-zinc-600' : 'text-zinc-500'}`}>{course.description}</span>
        {available ? (
          <span className="block text-sm text-zinc-500">{meta}</span>
        ) : (
          <>
            {course.place && <span className="block text-sm text-zinc-500">{course.place}</span>}
            {course.meanwhile && <span className="block text-sm text-pretty text-zinc-600">{course.meanwhile}</span>}
            <span className="mt-1 inline-block rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">{soonLabel}</span>
          </>
        )}
      </span>
    </>
  )
  if (!available)
    return (
      <div data-tone={tone} className="flex items-center gap-4 rounded-2xl border border-dashed border-zinc-300 px-4 py-4">
        {body}
      </div>
    )
  return (
    <a
      href={courseHref(course.id)}
      data-tone={tone}
      className="flex items-center gap-4 rounded-2xl border border-zinc-200 px-4 py-4 transition-colors hover:border-accent-600 hover:bg-accent-50"
    >
      {body}
      <span aria-hidden className="text-accent-700">
        →
      </span>
    </a>
  )
}
