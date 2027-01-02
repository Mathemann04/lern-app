import { Suspense, lazy, useEffect } from 'react'
import { AreaScreen } from './ui/AreaScreen.tsx'
import { HomeScreen } from './ui/HomeScreen.tsx'
import { MixScreen } from './ui/MixScreen.tsx'
import { type Tone, areaById, cardsTone, courseById, courseTone, examTaskOf, hasBlocks, isChemCourse, subjectById } from './ui/catalog.ts'
import { loadCourseEngine } from './ui/courseEngines.ts'
import { SettingsScreen } from './ui/SettingsScreen.tsx'
import { SubjectScreen } from './ui/SubjectScreen.tsx'
import { buildInfoLabel } from './ui/buildInfo.ts'
import { type Route, parseRoute, sectionOf } from './ui/routes.ts'
import { MainNav } from './ui/MainNav.tsx'
import { simulatorById } from './ui/tools.ts'
import { useHashRoute } from './ui/useHashRoute.ts'
import { getAppState } from './state/store.ts'
import { usePwa } from './ui/usePwa.ts'
import { useTheme } from './ui/useTheme.ts'

// Seiten mit Formeln oder Mathe-Engine werden erst bei Bedarf geladen: Die Startseite kommt ohne
// beides aus und erscheint so schneller. (Offline liegen alle Teile ohnehin schon auf dem Gerät.)
const CourseScreen = lazy(() => loadCourse().then((m) => ({ default: m.CourseScreen })))
// Seite einer Tätigkeit mit Bausteinen (M6): Bausteine ankreuzen, Verschachtelung wählen
const ActivityScreen = lazy(() => import('./ui/ActivityScreen.tsx'))
const ProgressScreen = lazy(() => import('./ui/ProgressScreen.tsx').then((m) => ({ default: m.ProgressScreen })))
const CardsPage = lazy(() => import('./ui/cards/CardsScreen.tsx').then((m) => ({ default: m.CardsPage })))
const GalleryScreen = lazy(() => import('./ui/GalleryScreen.tsx').then((m) => ({ default: m.GalleryScreen })))
// „Fragen durchsehen" eines Chemie-Themas: eigener Teil, ohne Mathe-Engine
const QuestionGallery = lazy(() => import('./ui/chem/QuestionGallery.tsx'))
const loadPractice = () => import('./ui/PracticePage.tsx')
const loadCourse = () => import('./ui/CourseScreen.tsx')
const PracticePage = lazy(loadPractice)
// Neue gemischte Aufgabe: im selben Teil wie das Üben (braucht die Engines der Themen)
const MixPracticePage = lazy(() => loadPractice().then((m) => ({ default: m.MixPracticePage })))
// Klausuraufgabe üben: eigener Teil mit der Engine des Fachs
const ExamTaskPage = lazy(() => import('./ui/exam/ExamTaskPage.tsx'))
// Probeklausur: Deckblatt, Klausur mit Uhr und Auswertung
const MockExamPage = lazy(() => import('./ui/exam/MockExamPage.tsx'))
// Klausur-Überblick (S11): ohne Engine, aber nur bei Bedarf
const ExamOverviewPage = lazy(() => import('./ui/exam/ExamOverviewPage.tsx'))
// „Wiederholen" über alle Themen eines Fachs: lädt die Engine des Themas der fälligen Frage
const ReviewPage = lazy(() => import('./ui/ReviewPage.tsx'))
// Spielwiese einer Tätigkeit (M11 Schritt 1b-3): eigener Teil mit der Engine der Mechanik
const PlaygroundPage = lazy(() => import('./ui/mech/PlaygroundPage.tsx'))
// Werkzeuge (Simulatoren): die Simulatoren selbst sind fertige Seiten aus public/simulatoren/
const loadTools = () => import('./ui/ToolsScreen.tsx')
const ToolsScreen = lazy(() => loadTools().then((m) => ({ default: m.ToolsScreen })))
const ToolSubjectScreen = lazy(() => loadTools().then((m) => ({ default: m.ToolSubjectScreen })))
const ToolPage = lazy(() => loadTools().then((m) => ({ default: m.ToolPage })))

export function App() {
  const pwa = usePwa()
  useTheme()
  const path = useHashRoute()
  const route = parseRoute(path)
  // In Aufgaben kein Hauptmenü: dort beendet das X die Aufgabe (in der Probeklausur nur auf dem Deckblatt); auch ein Simulator
  // nutzt die ganze Seite, mit dem Weg zurück oben
  const showNav = route.page !== 'tool' && route.page !== 'practice' && route.page !== 'mixPractice' && route.page !== 'examTask' && !(route.page === 'mock' && route.id !== null)

  // Kurz nach dem Start schon die Teile für Aufgaben holen (auch die Engine des zuletzt geübten
  // Themas), damit „Weiter üben" sofort reagiert
  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPractice()
      void loadCourse()
      const { lastCourse } = getAppState().settings
      if (courseById(lastCourse)) void loadCourseEngine(lastCourse).catch(() => {})
    }, 1500)
    return () => clearTimeout(timer)
  }, [])

  // Neue Seite beginnt oben. Geschweifte Klammern sind nötig: Neuere Browser geben bei
  // scrollTo einen Wert zurück, den React sonst für eine Aufräumfunktion hält.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  return (
    <div
      className={`mx-auto flex min-h-dvh max-w-2xl flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8 md:pb-5 ${
        // Platz für die Leiste unten am Handy
        showNav ? 'pb-[calc(5rem+env(safe-area-inset-bottom))]' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]'
      }`}
    >
      {/* Kein Kopf mit Logo mehr (M6): am Laptop steht oben nur das Menü, am Handy ist es eine Leiste unten */}
      {showNav && (
        <header className="flex justify-end md:py-2">
          <MainNav active={sectionOf(route)} />
        </header>
      )}

      <div key={path} data-tone={toneOf(route)} className="animate-page-in flex-1 py-6 md:py-8">
        {/* Hinweis erst nach einer Weile: Meist ist der Teil sofort da */}
        <Suspense fallback={<p className="animate-late text-zinc-500">Wird geladen …</p>}>
          <Page route={route} />
        </Suspense>
      </div>

      <footer className="space-y-1 pt-6 text-center text-sm text-zinc-500">
        <p data-testid="offline-status">
          {pwa.isOfflineReady ? 'Offline nutzbar ✓' : 'Wird für die Offline-Nutzung vorbereitet …'}
        </p>
        <p>{buildInfoLabel()}</p>
      </footer>

      {pwa.needRefresh && (
        <div
          role="status"
          className={`fixed inset-x-4 z-20 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-zinc-900 p-4 text-zinc-50 shadow-lg md:bottom-4 ${
            showNav ? 'bottom-[calc(4.5rem+env(safe-area-inset-bottom))]' : 'bottom-[max(1rem,env(safe-area-inset-bottom))]'
          }`}
        >
          <p className="flex-1">Eine neue Version ist da.</p>
          <button
            type="button"
            onClick={pwa.dismissUpdate}
            className="rounded-lg px-3 py-2 text-zinc-300 hover:text-zinc-50"
          >
            Später
          </button>
          <button
            type="button"
            onClick={pwa.applyUpdate}
            className="rounded-lg bg-surface px-3 py-2 font-medium text-zinc-900"
          >
            Jetzt laden
          </button>
        </div>
      )}
    </div>
  )
}

// Seiten, die zu einem Gebiet gehören, zeigen sich in dessen Farbe; die übrigen im Blaugrün der App
// (auch die Mischung; eine gemischte Aufgabe in der Farbe ihres Themas)
function toneOf(route: Route): Tone | undefined {
  switch (route.page) {
    case 'subject':
      return subjectById(route.id)?.tone
    case 'area':
      return areaById(route.id)?.area.tone
    case 'course':
      return courseTone(route.id)
    case 'practice':
    case 'playground':
      return courseTone(route.course)
    case 'cards':
      return route.folder ? cardsTone(route.folder) : undefined
    case 'gallery':
      return route.course ? courseTone(route.course) : undefined
    case 'examTask':
      return examTaskOf(route.subject, route.task)?.tone
    case 'tools':
      return route.subject ? subjectById(route.subject)?.tone : undefined
    case 'tool':
      return subjectById(simulatorById(route.id)!.subject)?.tone
    default:
      return undefined
  }
}

function Page({ route }: { route: Route }) {
  switch (route.page) {
    case 'gallery':
      if (route.course && isChemCourse(route.course)) return <QuestionGallery key={route.course} course={route.course} />
      return <GalleryScreen key={route.course ?? ''} course={route.course} />
    case 'settings':
      return <SettingsScreen />
    case 'progress':
      return <ProgressScreen />
    case 'subject':
      return <SubjectScreen key={route.id} id={route.id} />
    case 'area':
      return <AreaScreen key={route.id} id={route.id} />
    case 'course':
      return hasBlocks(courseById(route.id)!.course) ? <ActivityScreen key={route.id} id={route.id} /> : <CourseScreen key={route.id} id={route.id} />
    case 'cards':
      return <CardsPage folder={route.folder} card={route.card} />
    case 'practice':
      return <PracticePage course={route.course} mode={route.mode} level={route.level} seed={route.seed} focus={route.focus} mix={route.mix} review={route.review} />
    case 'mix':
      return <MixScreen key={route.subject} id={route.subject} />
    case 'mixPractice':
      return <MixPracticePage subject={route.subject} level={route.level} />
    case 'examTask':
      return <ExamTaskPage key={`${route.task}-${route.seed}`} subject={route.subject} task={route.task} seed={route.seed} />
    case 'mock':
      return <MockExamPage key={`${route.key}-${route.id ?? 'deckblatt'}`} mockKey={route.key} id={route.id} />
    case 'examOverview':
      return <ExamOverviewPage key={route.subject} subject={route.subject} />
    case 'review':
      return <ReviewPage key={route.subject} subject={route.subject} />
    case 'playground':
      return <PlaygroundPage key={route.course} course={route.course} fromTools={route.tools} />
    case 'tools':
      return route.subject ? <ToolSubjectScreen key={route.subject} id={route.subject} /> : <ToolsScreen />
    case 'tool':
      return <ToolPage key={route.id} id={route.id} topic={route.topic} />
    case 'home':
      return <HomeScreen />
  }
}
