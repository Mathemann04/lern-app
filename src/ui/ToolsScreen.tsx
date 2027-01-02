import { AreaIcon } from './AreaIcon.tsx'
import { BackLink } from './BackLink.tsx'
import { courseById, subjectById } from './catalog.ts'
import { courseHref, playgroundHref, toolHref, toolsHref } from './routes.ts'
import { TOOL_SUBJECTS, type Tool, type ToolSubject, simulatorById, simulatorsFor, toolLine, toolSubjectById, toolsOf } from './tools.ts'

// Werkzeuge (docs/simulatoren/STAND.md): Übersicht mit einer Kachel je Fach wie auf der Startseite, im Fach die Simulatoren in
// Gruppen, jeder Simulator als eigene Seite ohne Hauptmenü. Die Simulatoren sind fertige Seiten aus public/simulatoren/.

const TILE = 'flex items-center gap-4 rounded-2xl border px-4 py-3'
const TILE_LINK = `${TILE} border-zinc-200 transition-colors hover:border-accent-600 hover:bg-accent-50`

const Arrow = () => (
  <span aria-hidden className="text-accent-700">
    →
  </span>
)

export function ToolsScreen() {
  return (
    <main className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Werkzeuge</h1>
        <p className="text-pretty text-zinc-600">Ausprobieren, zeichnen und nachrechnen, ohne Aufgaben und Punkte</p>
      </div>
      <ul className="space-y-3">
        {TOOL_SUBJECTS.map((entry) => (
          <li key={entry.subject}>
            <SubjectTile entry={entry} />
          </li>
        ))}
      </ul>
    </main>
  )
}

// Fach mit Werkzeugen: Kachel zu seiner Seite; ohne: blass mit „kommt noch“, kein Link
function SubjectTile({ entry }: { entry: ToolSubject }) {
  const subject = subjectById(entry.subject)!
  if (toolsOf(entry).length === 0)
    return (
      <div data-tone={subject.tone} data-testid="tools-soon" className={`${TILE} border-dashed border-zinc-300`}>
        <AreaIcon kind={subject.icon} className="size-14 shrink-0 opacity-60" />
        <span className="min-w-0 flex-1">
          <span className="block text-xl font-semibold tracking-tight text-zinc-500">{subject.title}</span>
          <span className="block text-pretty text-zinc-500">kommt noch{entry.soon && `: ${entry.soon}`}</span>
        </span>
      </div>
    )
  return (
    <a href={toolsHref(subject.id)} data-tone={subject.tone} className={TILE_LINK}>
      <AreaIcon kind={subject.icon} className="size-14 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-semibold tracking-tight">{subject.title}</span>
        <span className="block text-pretty text-zinc-600">{toolLine(entry)}</span>
      </span>
      <Arrow />
    </a>
  )
}

// Werkzeuge eines Fachs in Gruppen, z. B. „Werkstoffprüfung“
export function ToolSubjectScreen({ id }: { id: string }) {
  const subject = subjectById(id)!
  return (
    <main className="space-y-7">
      <div className="space-y-3">
        <BackLink href={toolsHref()} label="Werkzeuge" />
        <div className="flex items-center gap-4">
          <AreaIcon kind={subject.icon} className="size-14 shrink-0" />
          <h1 className="min-w-0 text-3xl font-semibold tracking-tight hyphens-auto">{subject.title}</h1>
        </div>
      </div>
      {toolSubjectById(id)!.groups.map((group) => (
        <section key={group.title} aria-label={group.title} className="space-y-3">
          <h2 className="text-sm font-semibold tracking-wide text-zinc-600 uppercase">{group.title}</h2>
          <ul className="space-y-2">
            {group.tools.map((tool) => (
              <li key={tool.id}>
                <a href={tool.playground ? playgroundHref(tool.playground, true) : toolHref(tool.id)} className={TILE_LINK}>
                  <ToolText title={tool.title} text={tool.description} />
                  <Arrow />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}

const ToolText = ({ title, text }: { title: string; text: string }) => (
  <span className="min-w-0 flex-1">
    <span className="block text-lg font-semibold hyphens-auto">{title}</span>
    <span className="block text-sm text-pretty text-zinc-600">{text}</span>
  </span>
)

// Ein Simulator über die ganze Seite: oben der Weg zurück (zum Thema, von dem man kam, sonst zu den Werkzeugen des Fachs),
// darunter die fertige Seite. Hell oder dunkel liest sie selbst aus der Einstellung der App (kleines Skript in ihrem Kopf).
export function ToolPage({ id, topic }: { id: string; topic: string | null }) {
  const { subject, tool } = simulatorById(id)!
  const from = topic ? courseById(topic)?.course : undefined
  return (
    <main className="fixed inset-0 z-10 flex flex-col bg-surface pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="border-b border-zinc-200 px-4 py-1.5">
        {from ? <BackLink href={courseHref(from.id)} label={from.title} /> : <BackLink href={toolsHref(subject)} label={subjectById(subject)!.title} />}
      </div>
      <iframe title={tool.title} src={`${import.meta.env.BASE_URL}simulatoren/${id}.html`} className="min-h-0 w-full flex-1 border-0 bg-surface" />
    </main>
  )
}

// „Im Simulator ausprobieren“ auf der Seite eines Themas, zu dem es Simulatoren gibt
export function SimulatorLinks({ topic }: { topic: string }) {
  const tools: readonly Tool[] = simulatorsFor(topic)
  return tools.map((tool) => (
    <a key={tool.id} href={toolHref(tool.id, topic)} className={TILE_LINK}>
      <AreaIcon kind="simulator" className="size-14 shrink-0" />
      <ToolText title="Im Simulator ausprobieren" text={`${tool.title}: ${tool.description}`} />
      <Arrow />
    </a>
  ))
}
