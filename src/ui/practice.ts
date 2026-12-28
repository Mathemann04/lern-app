import { isErrorOf } from '../engine/errorCatalog.ts'
import { decodeSeed, questionSeed } from '../engine/quiz/numbers.ts'
import { type CourseReviews, type DueQuestion, otherVariant } from '../engine/quiz/schedule.ts'
import { type Rng, createRng } from '../engine/random/rng.ts'
import { type Level, type TaskRef, randomSeed } from '../engine/tasks/taskNumber.ts'
import { pickFresh } from '../engine/tasks/variety.ts'
import type { PracticeMode } from '../state/storage.ts'
import { type Course, DERIVATIVES, FRACTIONS, REARRANGE, activityOf, courseById, isChemCourse, isKonCourse, isPhysCourse, isWkCourse } from './catalog.ts'
import type { CourseEngine } from './courseEngines.ts'
import { taskHref } from './routes.ts'

// Gezielt üben nur mit bekannten Fehlern des Themas, wenn es das dort schon gibt; alles andere ist
// normales Üben
export function knownFocus(course: string, focus: string | null): string | null {
  return focus && courseById(course)?.course.focus && isErrorOf(course, focus) ? focus : null
}

// Stufen für gezieltes Üben: zuerst die gewählte, dann die nächstgelegenen spielbaren
function levelsNear(course: Course, level: Level): Level[] {
  return course.levels
    .filter((l) => l.available)
    .map((l) => l.level)
    .sort((a, b) => Math.abs(a - level) - Math.abs(b - level) || a - b)
}

// Suche je Thema nach einer Aufgabe, in der der Fehler passieren kann; erst beim gezielten Üben geladen (die
// Suche braucht die Engine des Themas)
type Finder = (errorId: string, levels: readonly Level[], rng: Rng) => TaskRef | null
const FINDERS: Readonly<Record<string, () => Promise<Finder>>> = {
  [DERIVATIVES]: async () => (await import('../engine/tasks/focus.ts')).findTaskWithError,
  // Fehler der Potenzgesetze (Vorsilbe „pot-“, M13 Schritt 5c-2a) sucht engine/powers/, die der Wurzelgesetze („wg-“, 5c-2b)
  // engine/roots/, die der Logarithmengesetze („log-“, 5c-3a) engine/logs/, alle anderen die Bruch-Engine
  [FRACTIONS]: async () => {
    const [fractions, powers, roots, logs] = await Promise.all([import('../engine/tasks/fractionFocus.ts'), import('../engine/powers/powerEngine.ts'), import('../engine/roots/rootEngine.ts'), import('../engine/logs/logEngine.ts')])
    return (errorId, levels, rng) =>
      errorId.startsWith('pot-')
        ? powers.findPowerTaskWithError(errorId, levels, rng)
        : errorId.startsWith('wg-')
          ? roots.findRootTaskWithError(errorId, levels, rng)
          : errorId.startsWith('log-')
            ? logs.findLogTaskWithError(errorId, levels, rng)
            : fractions.findFractionTaskWithError(errorId, levels, rng)
  },
  [REARRANGE]: async () => (await import('../engine/tasks/rearrangeFocus.ts')).findRearrangeTaskWithError,
}

// Chemie: dieselbe Suche für alle Themen (Fragen und Rechnungen)
const chemFinder = (course: string) => async (): Promise<Finder> => {
  const { findChemTaskWithError } = await import('../engine/chem/focus.ts')
  return (errorId, levels, rng) => findChemTaskWithError(course, errorId, levels, rng)
}

// Werkstoffkunde (M5): dieselbe Suche wie in Chemie (engine/wk/focus.ts)
const wkFinder = (course: string) => async (): Promise<Finder> => {
  const { findWkTaskWithError } = await import('../engine/wk/focus.ts')
  return (errorId, levels, rng) => findWkTaskWithError(course, errorId, levels, rng)
}

// Konstruktion (M15): dieselbe Suche wie in Chemie (engine/kon/focus.ts)
const konFinder = (course: string) => async (): Promise<Finder> => {
  const { findKonTaskWithError } = await import('../engine/kon/focus.ts')
  return (errorId, levels, rng) => findKonTaskWithError(course, errorId, levels, rng)
}

// Physik (M10 Schritt 1a-3): dieselbe Suche wie in Chemie (engine/phys/focus.ts)
const physFinder = (course: string) => async (): Promise<Finder> => {
  const { findPhysTaskWithError } = await import('../engine/phys/focus.ts')
  return (errorId, levels, rng) => findPhysTaskWithError(course, errorId, levels, rng)
}

// Suche eines Fachs mit Wissensfragen und Rechnungen
const quizFinder = (course: string) =>
  isChemCourse(course) ? chemFinder(course) : isWkCourse(course) ? wkFinder(course) : isPhysCourse(course) ? physFinder(course) : isKonCourse(course) ? konFinder(course) : undefined

// Adresse einer neuen Aufgabe
export async function newTaskHref(course: string, mode: PracticeMode, level: Level, focus: string | null): Promise<string> {
  // Gezielt üben: eine Aufgabe, in der genau dieser Fehler passieren kann; Themen aus einer Tätigkeit (M14 Schritt 5a: Potenzen und
  // Wurzeln, Logarithmen) suchen mit deren Suche
  const entry = courseById(course)
  const load = focus ? (FINDERS[entry ? activityOf(entry.course) : course] ?? quizFinder(course)) : undefined
  const find = load && (await load())
  const found = focus && find ? find(focus, levelsNear(entry!.course, level), createRng(String(Math.random()))) : null
  return taskHref(course, found ?? { level, seed: randomSeed() }, mode, found ? focus : null)
}

// Nummer der Wissensfrage hinter einer Aufgabe; null bei allem anderen (Mathe-Aufgaben, Rechnungen). Nur Engines mit
// Wissensfragen haben questionNos (Gleichungen umstellen hat seit M6 auch nextSeed, aber keine Fragen).
export function questionNoOf(engine: Pick<CourseEngine, 'questionNos'>, seed: number): number | null {
  const decoded = engine.questionNos ? decodeSeed(seed) : null
  return decoded?.kind === 'question' ? decoded.no : null
}

// Erste fällige Wiederholung des Themas, die zur Auswahl gehört (Stufe und angekreuzte Unterthemen,
// engine.questionNos); null, wenn keine fällig ist. avoid: gerade übersprungene Frage (ui/skip.ts), sie kommt
// erst nach einer anderen dran
export function dueInSelection(
  engine: Pick<CourseEngine, 'questionNos'>,
  level: Level,
  review: CourseReviews | undefined,
  parts?: ReadonlySet<string>,
  avoid: number | null = null,
): DueQuestion | null {
  if (!review || review.due.length === 0 || !engine.questionNos) return null
  const allowed = new Set(engine.questionNos(level, parts))
  return review.due.find((d) => allowed.has(d.no) && d.no !== avoid) ?? null
}

// Nummer einer neuen Aufgabe, deren Form nicht unter den letzten dieser Stufe ist (recent, pickFresh).
// Wissensfragen kommen dabei reihum: shown sind die Fragen, die in der laufenden Runde schon dran
// waren, die Engine wählt unter den übrigen. parts: angekreuzte Unterthemen (ui/selection.ts,
// selectedParts; ohne Angabe alle). newRound: Alle (der Auswahl) waren dran, die gewählte Frage beginnt
// eine neue Runde; dann startNewRound(course, level, engine.questionNos(level, parts)) aufrufen, damit nur
// die Fragen der Auswahl von vorn beginnen.
// review: Wiederholung des Themas (state/reviews.ts, S8a). Eine fällige Frage der Auswahl kommt zuerst, in
// einer anderen Fassung als beim letzten Mal und ohne Rücksicht auf Runde und letzte Formen; Fragen, die
// noch warten, kommen vorher nicht dran (außer es gibt sonst nichts).
// free: freier Modus (Chemie, S8b): nur Rechnungen mit Zahlen; Wiederholungen von Fragen kommen dann nicht
// (die gibt es nur geführt), deshalb review weglassen.
// avoid: gerade übersprungene Wissensfrage (ui/skip.ts, M6 Schritt 2). Sie ist schon aus der Runde genommen
// (forgetShown) und zählt bei dieser einen Wahl wie gezeigt, damit erst eine andere kommt; ist sie die letzte offene
// Frage der Runde, darf sie kommen (sonst begänne die Runde von vorn).
export function pickNewSeed(
  engine: Pick<CourseEngine, 'formOf' | 'nextSeed' | 'questionNos'>,
  level: Level,
  recent: readonly string[],
  shown: ReadonlySet<number>,
  parts?: ReadonlySet<string>,
  review?: CourseReviews,
  free = false,
  avoid: number | null = null,
): { seed: number; newRound: boolean; review: boolean } {
  const due = dueInSelection(engine, level, review, parts, avoid)
  if (due) return { seed: questionSeed(due.no, otherVariant(due.variant)), newRound: false, review: true }
  // Wartende Fragen zählen wie schon gezeigte: Die Engine nimmt sie erst, wenn alle anderen dran waren
  const open = review && review.waiting.size > 0 ? new Set([...shown, ...review.waiting]) : shown
  const others = avoid !== null && (engine.questionNos?.(level, parts) ?? []).some((no) => no !== avoid && !open.has(no))
  const blocked = others ? new Set([...open, avoid]) : open
  const next = engine.nextSeed ? () => engine.nextSeed!(level, blocked, parts, free) : randomSeed
  const seed = pickFresh((s) => engine.formOf({ level, seed: s }), recent, next)
  const no = questionNoOf(engine, seed)
  return { seed, newRound: no !== null && blocked.has(no), review: false }
}
