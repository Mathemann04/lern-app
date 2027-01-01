import type { ExamPracticeRecord } from '../state/examPractice.ts'
import type { MockRecord } from '../state/mockExam.ts'
import type { Level } from '../engine/tasks/taskNumber.ts'
import { type AreaIcon, type ExamBlock, type Subject, type Tone, isBlockSubject, mocksOf, subjectCourseIds } from './catalog.ts'

// Klausur-Überblick (S11): je Klausuraufgabe, wie sicher sie sitzt, aus den letzten Versuchen („Klausuraufgabe N
// üben" und dieselbe Aufgabe in den Probeklausuren), dazu letzte und beste Probeklausur. Rein und ohne Engine und
// KaTeX: Startseite und Überblick kommen ohne beides aus.

// so viele der letzten Versuche zählen
export const CONFIDENCE_WINDOW = 3
// ab diesem Anteil der Punkte „fast sicher" bzw. „sicher"
export const ALMOST_SHARE = 0.5
export const SURE_SHARE = 0.8

export type Confidence = 'new' | 'unsure' | 'almost' | 'sure'

export const CONFIDENCE_LABEL: Readonly<Record<Confidence, string>> = {
  new: 'noch nicht geübt',
  unsure: 'unsicher',
  almost: 'fast sicher',
  sure: 'sicher',
}

// Ein Versuch einer Klausuraufgabe: geübt oder als Teil einer Probeklausur
export type ExamAttempt = { readonly points: number; readonly max: number; readonly at: number; readonly mock: boolean }

// Eine Zeile im Klausur-Überblick: Klausuraufgabe eines Gebiets (Chemie) oder Baustein der Klausur (Mathe, M13)
export type ExamTaskInfo = {
  readonly task: number
  // Punkte in der Probeklausur (Chemie) bzw. höchstens in der echten Klausur (Mathe)
  readonly points: number
  // Punkte als Text, z. B. „8 Punkte" oder „6–7 Punkte"
  readonly pointsText: string
  readonly title: string
  readonly tone: Tone
  readonly icon: AreaIcon
  // Klausuraufgabe schon da (sonst grau mit „kommt noch")
  readonly ready: boolean
  // Mathe: „in 16 von 16 Klausuren" (Mechanik: „wie Übungsblatt 11 und 12“), wo üben, Tätigkeit mit passenden Bausteinen
  readonly count?: string
  readonly where?: string
  readonly practice?: ExamBlock['practice']
  // Werkstoffkunde (M5 Schritt 3c): Themen für „Themen üben“
  readonly topics?: ExamBlock['topics']
}

// [0, 0]: Punkte noch offen (Kapitel fehlt noch, Werkstoffkunde)
const blockPoints = ([lo, hi]: readonly [number, number]) => (hi === 0 ? 'Punkte offen' : lo === hi ? `${lo} Punkte` : `${lo}–${hi} Punkte`)

// Klausuraufgaben eines Fachs aus den Gebieten mit exam im Katalog bzw. aus den Klausur-Bausteinen, nach Nummer
export function examTasksOf(subject: Subject): ExamTaskInfo[] {
  if (subject.examBlocks) {
    const { of, blocks } = subject.examBlocks
    return blocks.map((b) => ({
      task: b.task,
      points: b.points[1],
      pointsText: blockPoints(b.points),
      title: b.title,
      tone: b.tone,
      icon: b.icon,
      ready: b.ready,
      ...(b.count !== undefined && of !== undefined ? { count: `in ${b.count} von ${of} Klausuren` } : b.sheets ? { count: b.sheets } : {}),
      where: b.where,
      practice: b.practice,
      ...(b.topics ? { topics: b.topics } : {}),
    }))
  }
  return subject.areas
    .flatMap((area) =>
      area.exam ? [{ task: area.exam.task, points: area.exam.points, pointsText: `${area.exam.points} Punkte`, title: area.title, tone: area.tone, icon: area.icon, ready: true }] : [],
    )
    .sort((a, b) => a.task - b.task)
}

// Nummern der Aufgaben in der Reihenfolge der Probeklausur (MockRecord.tasks); ein Test vergleicht mit der Engine
export const mockTaskOrder = (subject: Subject): number[] => examTasksOf(subject).map((t) => t.task)

// Name des Knopfs zu topics: in Mathe „Bausteine üben“ wie bei practice (M14 Schritt 3), sonst „Themen üben“
export const topicsLabel = (subject: Subject): string => (isBlockSubject(subject) ? 'Bausteine üben' : 'Themen üben')

// „Bausteine üben" (M13): Tätigkeit mit diesen Bausteinen angekreuzt (alle übrigen nicht), Stufe 4
export function practiceSelection(subject: Subject, practice: NonNullable<ExamBlock['practice']>): { course: string; skip: string[] } | null {
  const course = subject.areas.flatMap((a) => a.courses).find((c) => c.id === practice.course)
  if (!course) return null
  const all = (course.parts ?? []).map((p) => p.id)
  return { course: course.id, skip: practice.parts.length === 0 ? [] : all.filter((id) => !practice.parts.includes(id)) }
}

// „Themen üben“ (Werkstoffkunde, M5 Schritt 3c): In der Mischung des Fachs nur diese Themen angekreuzt, darin nur diese
// Unterthemen (leer: alle), auf der höchsten Stufe; in Fächern mit fünf Stufen ohne eigene Namen (Mathe, seit M14 Schritt 3
// „Bausteine üben“ bei Aufgabe 7) auf Stufe 4 „Klausur“ wie bei practiceSelection. null, wenn keins der Themen spielbar ist
export function topicsSelection(
  subject: Subject,
  topics: NonNullable<ExamBlock['topics']>,
): { level: Level; skipCourses: string[]; skipParts: { course: string; skip: string[] }[] } | null {
  const playable = subjectCourseIds(subject)
  const wanted = topics.filter((t) => playable.includes(t.course))
  if (wanted.length === 0) return null
  const courses = subject.areas.flatMap((a) => a.courses)
  return {
    level: (subject.levelNames?.length ?? 4) as Level,
    skipCourses: playable.filter((id) => !wanted.some((t) => t.course === id)),
    skipParts: wanted.map((t) => {
      const all = (courses.find((c) => c.id === t.course)?.parts ?? []).map((part) => part.id)
      return { course: t.course, skip: t.parts.length === 0 ? [] : all.filter((id) => !t.parts.includes(id)) }
    }),
  }
}

// Alle Versuche einer Klausuraufgabe, die neuesten zuerst
export function examAttempts(
  subject: Subject,
  task: number,
  practice: readonly ExamPracticeRecord[],
  history: readonly MockRecord[],
): ExamAttempt[] {
  const info = examTasksOf(subject).find((t) => t.task === task)
  if (!info) return []
  const order = mockTaskOrder(subject)
  const keys = mockKeysOf(subject)
  const practiced = practice.filter((r) => r.subject === subject.id && r.task === task).map((r) => ({ points: r.points, max: r.max, at: r.at, mock: false }))
  const mocked = history
    // Chemie: Ergebnisse mit unpassender Zahl von Aufgaben (älterer Aufbau) zählen nicht; Mathe: Bausteine im Ergebnis
    .filter((r) => keys.includes(r.subject) && (r.blocks ? r.blocks.includes(task) : r.tasks.length === order.length))
    .map((r) => {
      const i = r.blocks ? r.blocks.indexOf(task) : order.indexOf(task)
      const max = r.maxes ? r.maxes[i] : info.points
      return { points: Math.min(r.tasks[i], max), max, at: r.at, mock: true }
    })
  return [...practiced, ...mocked].sort((a, b) => b.at - a.at)
}

export type TaskConfidence = {
  readonly level: Confidence
  // Anteil der Punkte in den letzten Versuchen (0 bis 1); null: noch nicht geübt
  readonly share: number | null
  // letzter Versuch
  readonly last: ExamAttempt | null
}

// Wie sicher: Anteil der Punkte in den letzten drei Versuchen
export function confidenceOf(attempts: readonly ExamAttempt[]): TaskConfidence {
  const recent = [...attempts].sort((a, b) => b.at - a.at).slice(0, CONFIDENCE_WINDOW)
  const max = recent.reduce((sum, a) => sum + a.max, 0)
  if (recent.length === 0 || max <= 0) return { level: 'new', share: null, last: null }
  const share = recent.reduce((sum, a) => sum + a.points, 0) / max
  const level: Confidence = share >= SURE_SHARE ? 'sure' : share >= ALMOST_SHARE ? 'almost' : 'unsure'
  return { level, share, last: recent[0] }
}

export type MockSummary = { readonly last: MockRecord | null; readonly best: MockRecord | null; readonly count: number }

// Schlüssel der Probeklausuren eines Fachs (Chemie: das Fach; Mathe: „mathe-la“ …)
export const mockKeysOf = (subject: Subject): string[] => mocksOf(subject).map((m) => m.key)

// Letzte und beste Probeklausur eines Fachs bzw. einer Art von Probeklausur (key), der Verlauf steht mit der neuesten zuerst
export function mockSummary(subject: Subject, history: readonly MockRecord[], key?: string): MockSummary {
  const keys = key ? [key] : mockKeysOf(subject)
  const own = history.filter((r) => keys.includes(r.subject))
  const best = own.reduce<MockRecord | null>((b, r) => (b === null || r.points > b.points ? r : b), null)
  return { last: own[0] ?? null, best, count: own.length }
}

// Datum kurz auf Deutsch, z. B. „12.11.2026"
export const shortDate = (at: number) => new Date(at).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' })

// Punkte mit Komma, z. B. „10,5"
export const pointsText = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')
