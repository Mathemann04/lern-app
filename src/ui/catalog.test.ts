import { describe, expect, it } from 'vitest'
import { TOPICS, topicById } from '../engine/explain/cards.ts'
import { ERRORS_BY_COURSE } from '../engine/errorCatalog.ts'
import { NO_SOLUTION_INPUT } from '../engine/check/freeTask.ts'
import { toLatex } from '../engine/expr/print.ts'
import { EMPTY_SOLUTION_LATEX } from '../engine/guided/rearrangePlan.ts'
import { isMathTask } from '../engine/guided/types.ts'
import { chemCourseEngine } from '../engine/chem/engine.ts'
import { konCourseEngine } from '../engine/kon/engine.ts'
import { physCourseEngine } from '../engine/phys/engine.ts'
import { ratDiv } from '../engine/rational.ts'
import { type Block, CURVE_BLOCKS, FRACTION_BLOCKS, CURVE_PLAYABLE_COMBOS, FUNCTION_BLOCKS, FUNCTION_PLAYABLE_COMBOS, LIMIT_BLOCKS, LIMIT_PLAYABLE_COMBOS, MATRIX_BLOCKS, MATRIX_PLAYABLE_COMBOS } from '../engine/tasks/blocks.ts'
import { LEVELS, type Level, type TaskRef, blockSeed, formatTaskNumber, seedBlock } from '../engine/tasks/taskNumber.ts'
import { TERM_COMBOS } from '../engine/tasks/termCombos.ts'
import { fractionPoolOf } from '../engine/tasks/fractionPick.ts'
import { termShares } from '../engine/tasks/termPick.ts'
import { fractionTaskBlocks } from '../engine/tasks/fractionBlocks.ts'
import { generateFractionTask } from '../engine/tasks/fractionTerms.ts'
import { varietyStats } from '../engine/tasks/variety.ts'
import {
  ATOMBAU,
  AVAILABLE_COURSES,
  type Course,
  BASICS,
  CURVE,
  DERIVATIVES,
  DETERMINANTS,
  EXP_LOG,
  FRACTIONS,
  FUNCTIONS,
  HOSPITAL,
  LIMITS,
  LOGARITHMS,
  MATRICES,
  ONE_SIDED,
  POWERS_ROOTS,
  RATIONAL,
  REARRANGE,
  SUBJECTS,
  SYSTEMS,
  TANGENTS,
  TRIG,
  VECTORS,
  activityOf,
  areaById,
  areaExamBlocks,
  cardsTone,
  courseById,
  courseForBlock,
  courseOfCards,
  examSubjectOf,
  examTasksText,
  examTaskOf,
  fitsSource,
  toolTopics,
  hasMixTile,
  isAreaAvailable,
  sectionsOf,
  isCourseAvailable,
  isChemCourse,
  isFreeAt,
  isKonCourse, isPhysCourse,
  isMixAvailable,
  levelCount,
  levelName,
  mixCourses,
  mockInfoOf,
  mocksOf,
  partsAvailable,
  playableLevel,
  savedLevel,
  subjectById,
  subjectLevelCount,
  subjectLevelName,
} from './catalog.ts'
import { loadCourseEngine } from './courseEngines.ts'

const areas = SUBJECTS.flatMap((s) => s.areas)
const courses = areas.flatMap((a) => a.courses)

describe('Aufbau der App (Fächer, Gebiete, Themen)', () => {
  it('hat eindeutige Ids', () => {
    const ids = [...SUBJECTS.map((s) => s.id), ...areas.map((a) => a.id), ...courses.map((c) => c.id)]
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('verbindet jedes spielbare Thema mit einem Ordner der Lernkarten und jeden Ordner mit einem Thema', () => {
    for (const course of AVAILABLE_COURSES) expect(topicById(course.cards ?? ''), course.id).toBeDefined()
    // Technische Mechanik: alle Tätigkeiten teilen sich einen Ordner (M11 Schritt 2a)
    expect(TOPICS.map((t) => t.id).sort()).toEqual([...new Set(courses.flatMap((c) => (c.cards ? [c.cards] : [])))].sort())
    expect(courseOfCards('brueche')?.course.id).toBe(FRACTIONS)
  })

  it('kennt zu jedem spielbaren Thema Engine und typische Fehler', async () => {
    for (const course of AVAILABLE_COURSES) {
      expect(ERRORS_BY_COURSE[course.id]?.length, course.id).toBeGreaterThan(0)
      const engine = await loadCourseEngine(course.id)
      const level = course.levels.find((l) => l.available)!.level
      // Wissensfragen: eine Nummer, die es in der Stufe gibt
      const seed = engine.nextSeed ? engine.nextSeed(level) : 1
      const plan = engine.planGuidedTask({ level, seed })
      expect(plan.steps.length, course.id).toBeGreaterThan(0)
      // Chemie frei (S8b): genau die Stufen mit Rechnungen zum Eintippen, und dort kommt eine solche
      if (isChemCourse(course.id)) {
        const chem = chemCourseEngine(course.id)
        for (const l of course.levels.filter((x) => x.available)) {
          expect(isFreeAt(course, l.level), `${course.id} ${l.level}`).toBe(chem.hasFree(l.level))
          if (!isFreeAt(course, l.level)) continue
          const freeTask = chem.planGuidedTask({ level: l.level, seed: chem.nextSeed(l.level, undefined, undefined, true) })
          expect(freeTask.steps.some((s) => s.numeric), `${course.id} ${l.level}`).toBe(true)
        }
        continue
      }
      // Konstruktion frei (M15 Schritt 2) wie Chemie: Zahlen eintippen, übrige Schritte zur Auswahl
      if (isKonCourse(course.id)) {
        const kon = konCourseEngine(course.id)
        for (const l of course.levels.filter((x) => x.available)) {
          expect(isFreeAt(course, l.level), `${course.id} ${l.level}`).toBe(kon.hasFree(l.level))
          if (!isFreeAt(course, l.level)) continue
          const freeTask = kon.planGuidedTask({ level: l.level, seed: kon.nextSeed(l.level, undefined, undefined, true) })
          expect(freeTask.steps.some((s) => s.numeric), `${course.id} ${l.level}`).toBe(true)
        }
        continue
      }
      // Physik frei (M10 Schritt 1a-3): genau die Stufen mit Rechnungen zum Eintippen, dort gilt die Lösung als richtig (in einer
      // passenden Einheit, wenn man sie antippt); weitere Tests in engine/phys/free.test.ts
      if (isPhysCourse(course.id)) {
        const phys = physCourseEngine(course.id)
        for (const l of course.levels.filter((x) => x.available)) {
          expect(isFreeAt(course, l.level), `${course.id} ${l.level}`).toBe(course.free && phys.hasFree(l.level))
          if (!isFreeAt(course, l.level)) continue
          const free = phys.prepareFree({ level: l.level, seed: phys.nextSeed(l.level, undefined, undefined, true) })
          const { answer } = free.quantity!
          const unit = answer.units?.find((u) => u.factor) ?? null
          expect(free.checkQuantity!(unit ? ratDiv(answer.value, unit.factor!) : answer.value, unit?.id ?? null).kind, `${course.id} ${l.level}`).toBe('correct')
        }
        continue
      }
      // freier Modus: das Ergebnis des geführten Modus (Mathe-Engine) gilt als richtig; Aufgaben ohne freien Modus (hasFreeTask
      // sagt nein, seit M13 Schritt 5a-3: Definitionsbereich und Wertemenge) laufen dort geführt (PracticePage.tsx)
      if (course.free && engine.hasFreeTask?.({ level, seed }) !== false) {
        const free = engine.prepareFree({ level, seed })
        // Vektoren (M7 Schritt 1b): Eingabe in Kästchen, eigene Tests in engine/linalg/vectorFree.test.ts; Zieh-Aufgaben
        // ohne eindeutiges Ergebnis (Schritt 2b, die Nummer ist zufällig) werden gezogen, Tests in dragTasks.test.ts; Pfeile
        // setzen (M11 Schritt 2b-2), Tests in engine/mech/arrowFree.test.ts
        if (free.entries || free.drag || free.arrows) {
          expect(free.entries ? free.checkEntries : free.drag ? free.checkDrag : free.checkArrows, course.id).toBeDefined()
          continue
        }
        if (!isMathTask(plan)) throw new Error(`${course.id}: freier Modus ohne Ergebnis als Term`)
        // Gleichung ohne Lösung (M6 Schritt 4b-3): geführt endet sie mit der leeren Menge, frei gilt der Knopf „Keine Lösung“
        // (vorher schlug der Test bei etwa jeder 300. zufälligen Nummer fehl, z. B. Umstellen Stufe 1 Nummer 20075062)
        const answer = plan.resultLatex === EMPTY_SOLUTION_LATEX ? NO_SOLUTION_INPUT : toLatex(plan.result)
        expect(engine.prepareFree({ level, seed }).check(answer).kind, `${course.id} Nummer ${seed}`).toBe('correct')
      }
    }
  })

  it('hat je Thema so viele Stufen wie sein Fach (levelNames) oder keine (kommt bald)', () => {
    for (const subject of SUBJECTS) {
      const count = subject.levelNames?.length ?? 5
      for (const course of subject.areas.flatMap((a) => a.courses)) {
        expect([0, count], course.id).toContain(course.levels.length)
        expect(course.levels.map((l) => l.level), course.id).toEqual(Array.from({ length: course.levels.length }, (_, i) => i + 1))
        expect(levelCount(course.id)).toBe(count)
      }
    }
  })

  it('nennt die Stufen in Chemie mit Namen, in Mathe mit Nummer', () => {
    expect(levelName(DERIVATIVES, 3)).toBe('Stufe 3')
    expect([1, 2, 3].map((l) => levelName(ATOMBAU, l as 1 | 2 | 3))).toEqual(['Grundlagen', 'Vertiefung', 'Klausurniveau'])
    expect(levelCount(ATOMBAU)).toBe(3)
    expect(levelCount(FRACTIONS)).toBe(5)
  })

  it('hat Chemie als zweites Fach mit Ids nach den Regeln (chem-, a bis z und Bindestriche, höchstens 40 Zeichen)', () => {
    const chemistry = SUBJECTS[1]
    expect(chemistry.title).toBe('Chemie 1')
    const chemIds = chemistry.areas.flatMap((a) => [a.id, ...a.courses.map((c) => c.id)])
    for (const id of chemIds) {
      expect(id).toMatch(/^chem-[a-z-]{1,35}$/)
      expect(isChemCourse(id)).toBe(true)
    }
    // Gebiets-Ids sind keine Themen-Ids
    const areaIds = new Set(chemistry.areas.map((a) => a.id))
    for (const course of chemistry.areas.flatMap((a) => a.courses)) expect(areaIds.has(course.id), course.id).toBe(false)
    // Säuren und Basen sowie Redox stehen schon als „kommt bald" da
    expect(isAreaAvailable(areaById('chem-saeure-base')!.area)).toBe(false)
    expect(isAreaAvailable(areaById('chem-redox')!.area)).toBe(false)
    expect(isAreaAvailable(areaById('chem-materie')!.area)).toBe(true)
    expect(courseById(ATOMBAU)?.area.id).toBe('chem-materie')
  })

  it('findet Gebiete und Themen samt Fach', () => {
    expect(areaById('differentialrechnung')?.subject.title).toBe('Mathematik MB1')
    expect(isAreaAvailable(areaById('differentialrechnung')!.area)).toBe(true)
    expect(isAreaAvailable(areaById('grundlagen')!.area)).toBe(true)
    expect(isAreaAvailable(areaById('integralrechnung')!.area)).toBe(false)
    expect(courseById(DERIVATIVES)?.area.id).toBe('differentialrechnung')
    expect(courseById(FRACTIONS)?.area.id).toBe('grundlagen')
    expect(courseById('gibt-es-nicht')).toBeUndefined()
  })

  it('übt eine gemerkte Stufe nur, wenn sie spielbar ist', () => {
    const fractions = courseById(FRACTIONS)!.course
    expect(playableLevel(fractions, 2)).toBe(2)
    expect(playableLevel(fractions, 5)).toBe(5)
    expect(playableLevel(fractions, undefined)).toBe(1)
    // Stufe 5 noch gesperrt: zurück zur ersten spielbaren
    const withoutFive = { ...fractions, levels: fractions.levels.map((l) => (l.level === 5 ? { ...l, available: false } : l)) }
    expect(playableLevel(withoutFive, 5)).toBe(1)
  })
})

describe('Unterthemen und Mischung im Katalog (S1b)', () => {
  it('hat Unterthemen nur mit eindeutigen Ids und Stufen des Themas', () => {
    for (const course of courses) {
      if (!course.parts) continue
      const ids = course.parts.map((p) => p.id)
      expect(new Set(ids).size, course.id).toBe(ids.length)
      for (const part of course.parts) {
        expect(part.id, course.id).toMatch(/^[a-z0-9-]{1,40}$/)
        expect(part.title.trim(), part.id).not.toBe('')
        expect(part.levels.length, part.id).toBeGreaterThan(0)
        expect([...part.levels].sort(), part.id).toEqual([...part.levels])
        for (const level of part.levels) expect(course.levels.map((l) => l.level), part.id).toContain(level)
      }
    }
    // Bausteine bei Ableiten seit M13 Schritt 4a-1, bei Terme umformen seit 5c-1; seit M14 Schritt 5a geteilt in Bruchrechnung,
    // Potenzen und Wurzeln, Logarithmen
    expect(courseById(FRACTIONS)!.course.parts?.map((p) => p.id)).toEqual(['zahlenbrueche', 'produkte', 'ausklammern', 'zerlegen', 'doppelbrueche', 'dritte', 'winkel', 'hyperbel', 'partialbruch', 'diffquot', 'grenzwert', 'teleskop', 'komplex'])
    expect(courseById(POWERS_ROOTS)!.course.parts?.map((p) => p.id)).toEqual(['potenzgesetze', 'wurzelgesetze', 'wurzeln'])
    expect(courseById(LOGARITHMS)!.course.parts?.map((p) => p.id)).toEqual(['logarithmengesetze', 'expln'])
    expect(courseById(DERIVATIVES)!.course.parts?.map((p) => p.id)).toEqual(['potenzen', 'exp', 'log', 'winkel', 'arkus', 'hyperbel', 'produkt', 'quotient', 'kette', 'logarithmisch', 'implizit', 'zweite'])
  })

  it('kennt die Unterthemen des Atombaus je Stufe', () => {
    const atombau = courseById(ATOMBAU)!.course
    expect(partsAvailable(atombau, 1).map((p) => p.id)).toEqual(['stoffe', 'teilchen', 'isotope-ionen'])
    expect(partsAvailable(atombau, 2).map((p) => p.id)).toEqual(['teilchen', 'isotope-ionen', 'modelle', 'licht'])
    expect(partsAvailable(atombau, 3)).toHaveLength(5)
    // Bruchrechnung: in Stufe 1 nur Zahlenbrüche, auch als Doppelbruch; die Potenz-, Wurzel- und Logarithmengesetze (M13 Schritt 5c-2a,
    // 5c-2b bzw. 5c-3a) seit M14 Schritt 5a in eigenen Themen, dort in jeder Stufe
    expect(partsAvailable(courseById(FRACTIONS)!.course, 1).map((p) => p.id)).toEqual(['zahlenbrueche', 'doppelbrueche'])
    expect(partsAvailable(courseById(POWERS_ROOTS)!.course, 1).map((p) => p.id)).toEqual(['potenzgesetze', 'wurzelgesetze'])
    expect(partsAvailable(courseById(LOGARITHMS)!.course, 4).map((p) => p.id)).toEqual(['logarithmengesetze', 'expln'])
    expect(partsAvailable(courseById('chem-ph')!.course, 1)).toEqual([])
  })

  it('hat die Mischung in Chemie 1 (in Mathe seit M14 Schritt 3 ohne Kachel) und findet Fächer und ihre Themen', () => {
    const chemistry = subjectById('chemie')!
    expect(chemistry.title).toBe('Chemie 1')
    expect(isMixAvailable(chemistry)).toBe(true)
    expect(hasMixTile(chemistry)).toBe(true)
    // Mathe mischt nur über „Bausteine üben“ der Klausuraufgabe 7, die Kachel kommt mit M14-6
    expect(isMixAvailable(subjectById('mathe')!)).toBe(true)
    expect(hasMixTile(subjectById('mathe')!)).toBe(false)
    expect(isMixAvailable(subjectById('physik')!)).toBe(false)
    expect(isMixAvailable({ ...chemistry, areas: chemistry.areas.map((a) => ({ ...a, courses: [] })) })).toBe(false)
    expect(subjectById('gibt-es-nicht')).toBeUndefined()
    const all = mixCourses(chemistry)
    expect(all.map(({ course }) => course.id)).toEqual(chemistry.areas.flatMap((a) => a.courses.map((c) => c.id)))
    expect(all[0]).toMatchObject({ area: { id: 'chem-materie' }, course: { id: ATOMBAU } })
    expect(subjectLevelCount(chemistry)).toBe(3)
    expect(subjectLevelName(chemistry, 2)).toBe('Vertiefung')
    expect(subjectLevelCount(subjectById('mathe')!)).toBe(5)
    expect(subjectLevelName(subjectById('mathe')!, 4)).toBe('Stufe 4')
  })
})

describe('Klausuraufgaben im Katalog (S4c)', () => {
  it('Punkte der Kachel wie in der Engine', async () => {
    const { chemExamTask } = await import('../engine/chem/exam/index.ts')
    const { totalPoints } = await import('../engine/exam/grade.ts')
    const areas = SUBJECTS.flatMap((s) => s.areas.filter((a) => a.exam).map((a) => ({ subject: s.id, exam: a.exam! })))
    expect(areas.length).toBeGreaterThan(0)
    for (const { subject, exam } of areas) {
      expect(subject).toBe('chemie')
      expect(totalPoints(chemExamTask(exam.task, 1)!)).toBe(exam.points)
    }
  })

  it('Mathe (M13): fertige Klausuraufgaben genau die der Engine, Punkte in der Spanne der Klausur', async () => {
    const { MATH_EXAM_TASKS, mathExamTask } = await import('../engine/mathExam/index.ts')
    const { totalPoints } = await import('../engine/exam/grade.ts')
    const { blocks, points } = subjectById('mathe')!.examBlocks!
    expect(blocks.filter((b) => b.ready).map((b) => b.task)).toEqual(Object.keys(MATH_EXAM_TASKS).map(Number))
    expect(blocks.map((b) => b.task)).toEqual(blocks.map((_, i) => i + 1))
    // Summe der kleinsten Punkte höchstens, der größten mindestens die ganze Klausur
    expect(blocks.reduce((s, b) => s + b.points[0], 0)).toBeLessThanOrEqual(points)
    expect(blocks.reduce((s, b) => s + b.points[1], 0)).toBeGreaterThanOrEqual(points)
    for (const block of blocks.filter((b) => b.ready))
      for (let seed = 1; seed <= 20; seed++) {
        const max = totalPoints(mathExamTask(block.task, seed)!)
        expect(max).toBeGreaterThanOrEqual(block.points[0])
        expect(max).toBeLessThanOrEqual(block.points[1])
      }
  })

  it('Werkstoffkunde (M5 Schritt 3c): geschätzter Bauplan, fertige Klausuraufgaben wie in der Engine, Themen spielbar', async () => {
    const { WK_EXAM_TASKS, wkExamTask } = await import('../engine/wk/exam/index.ts')
    const { totalPoints } = await import('../engine/exam/grade.ts')
    const wk = subjectById('werkstoffkunde')!
    const { blocks, points, of, reviewQuestions } = wk.examBlocks!
    expect(of).toBeUndefined()
    expect(reviewQuestions).toBe(true)
    expect(blocks.map((b) => b.task)).toEqual(blocks.map((_, i) => i + 1))
    expect(blocks.filter((b) => b.ready).map((b) => b.task)).toEqual(Object.keys(WK_EXAM_TASKS).map(Number))
    // Kapitel 1 bis 7 mit geschätzten Punkten, die übrigen noch offen; zusammen nicht mehr als die ganze Klausur
    expect(blocks.filter((b) => b.points[1] > 0).map((b) => b.task)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(blocks.reduce((s, b) => s + b.points[1], 0)).toBeLessThanOrEqual(points)
    for (const block of blocks.filter((b) => b.ready))
      for (let seed = 1; seed <= 20; seed++) expect(totalPoints(wkExamTask(block.task, seed)!)).toBe(block.points[1])
    const courses = wk.areas.flatMap((a) => a.courses)
    for (const block of blocks)
      for (const topic of block.topics ?? []) {
        const course = courses.find((c) => c.id === topic.course)
        expect(course, `${block.title}: ${topic.course}`).toBeDefined()
        for (const part of topic.parts) expect(course!.parts?.map((x) => x.id), `${block.title}: ${part}`).toContain(part)
      }
    expect(examSubjectOf('werkstoffkunde')).toBe(wk)
    expect(examTaskOf('werkstoffkunde', 9)?.title).toBe('Zustandsdiagramm')
    expect(examTaskOf('werkstoffkunde', 3)?.title).toBe('Zugversuch')
    expect(examTaskOf('werkstoffkunde', 4)).toBeUndefined()
  })

  it('Konstruktion 1 (M15 Schritt 4): Bauplan mit 90 Punkten, je Teil 45, fertige Klausuraufgaben wie in der Engine, jede in einem Gebiet', async () => {
    const { KON_EXAM_TASKS, konExamTask } = await import('../engine/kon/exam/index.ts')
    const { totalPoints } = await import('../engine/exam/grade.ts')
    const kon = subjectById('konstruktion')!
    const { blocks, points, minutes, of, basis } = kon.examBlocks!
    expect(of).toBeUndefined()
    expect(basis?.title).toMatch(/^Bauplan geschätzt/)
    expect(minutes).toBe(90)
    expect(blocks.map((b) => b.task)).toEqual(blocks.map((_, i) => i + 1))
    const sum = (list: typeof blocks) => list.reduce((s, b) => s + b.points[1], 0)
    expect([sum(blocks), sum(blocks.slice(0, 6)), sum(blocks.slice(6))]).toEqual([points, 45, 45])
    expect(blocks.filter((b) => b.ready).map((b) => b.task)).toEqual(Object.keys(KON_EXAM_TASKS).map(Number))
    for (const block of blocks) {
      expect(block.points[0]).toBe(block.points[1])
      if (block.ready) for (let seed = 1; seed <= 20; seed++) expect(totalPoints(konExamTask(block.task, seed)!)).toBe(block.points[1])
    }
    const courses = kon.areas.flatMap((a) => a.courses)
    for (const block of blocks) {
      // fertige Aufgaben führen zu ihren Themen
      if (block.ready) expect(block.topics?.length, block.title).toBeGreaterThan(0)
      for (const topic of block.topics ?? []) {
        const course = courses.find((c) => c.id === topic.course)
        expect(course && isCourseAvailable(course), `${block.title}: ${topic.course}`).toBe(true)
        for (const part of topic.parts) expect(course!.parts?.map((x) => x.id), `${block.title}: ${part}`).toContain(part)
      }
    }
    const listed = kon.areas.flatMap((a) => a.examTasks ?? [])
    expect([...listed].sort((a, b) => a - b)).toEqual(blocks.map((b) => b.task))
    for (const area of kon.areas) for (const block of areaExamBlocks(kon, area)) expect(block.tone, block.title).toBe(area.tone)
    expect(examSubjectOf('konstruktion')).toBe(kon)
    expect(examTaskOf('konstruktion', 12)?.title).toBe('Montage')
    expect(examTaskOf('konstruktion', 5)?.title).toBe('Additive Fertigung oder Sintern')
    expect(examTaskOf('konstruktion', 8)).toBeUndefined()
  })

  it('Technische Mechanik 1 (M11 Schritt 4a): neun Aufgaben nach den Übungsblättern, fertige wie in der Engine, Bausteine spielbar', async () => {
    const { MECH_EXAM_TASKS, mechExamTask } = await import('../engine/mechExam/index.ts')
    const { totalPoints } = await import('../engine/exam/grade.ts')
    const mech = subjectById('mechanik')!
    const { blocks, points, minutes, of, basis } = mech.examBlocks!
    expect(of).toBeUndefined()
    expect(basis?.title).toMatch(/^Bauplan geschätzt/)
    expect(minutes).toBe(90)
    expect(blocks.map((b) => b.task)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(blocks.reduce((s, b) => s + b.points[1], 0)).toBe(points)
    expect(blocks.filter((b) => b.ready).map((b) => b.task)).toEqual(MECH_EXAM_TASKS)
    const courses = mech.areas.flatMap((a) => a.courses)
    for (const block of blocks) {
      expect(block.points[0]).toBe(block.points[1])
      expect(block.sheets, block.title).toMatch(/^wie Übungsblatt \d/)
      expect(block.practice !== null, block.title).toBe(block.ready)
      if (!block.ready) continue
      for (let seed = 1; seed <= 20; seed++) expect(totalPoints(mechExamTask(block.task, seed)!)).toBe(block.points[1])
      const course = courses.find((c) => c.id === block.practice!.course)
      expect(course && isCourseAvailable(course), block.title).toBe(true)
      for (const part of block.practice!.parts) expect(course!.parts?.map((x) => x.id), `${block.title}: ${part}`).toContain(part)
    }
    expect(examSubjectOf('mechanik')).toBe(mech)
    expect(examTaskOf('mechanik', 3)?.title).toBe('Lagerreaktionen')
    expect(examTaskOf('mechanik', 4)?.title).toBe('Mehrteiliges Tragwerk')
    expect(examTaskOf('mechanik', 5)).toBeUndefined()
    expect(mocksOf(mech)).toEqual([])
  })

  it('Konstruktion 1 (M15 Schritt 9): Probeklausur wie in der Engine, nur aus fertigen Aufgaben, eine Hälfte der Klausur', async () => {
    const { KON_MOCKS, konMockExam } = await import('../engine/kon/exam/mock.ts')
    const { mockMax } = await import('../engine/exam/mock.ts')
    const kon = subjectById('konstruktion')!
    const mocks = mocksOf(kon)
    expect(mocks.map(({ key, minutes, points, blocks }) => ({ key, minutes, points, blocks }))).toEqual(KON_MOCKS.map(({ key, minutes, points, blocks }) => ({ key, minutes, points, blocks })))
    for (const [i, m] of mocks.entries()) {
      for (const b of m.blocks) expect(kon.examBlocks!.blocks.find((x) => x.task === b)?.ready, `${m.key}: ${b}`).toBe(true)
      expect(mockMax(konMockExam(KON_MOCKS[i], 1))).toBe(m.points)
      expect(m.points / kon.examBlocks!.points).toBe(m.minutes / kon.examBlocks!.minutes)
      expect(mockInfoOf(m.key)?.subject.id).toBe('konstruktion')
    }
  })
})


describe('Probeklausur im Katalog (S9)', () => {
  it('Zeit, Punkte und Aufgaben der Kachel wie in der Engine', async () => {
    const { CHEM_MOCK, chemMockExam } = await import('../engine/chem/exam/mock.ts')
    const { mockMax } = await import('../engine/exam/mock.ts')
    const subjects = SUBJECTS.filter((s) => s.mock)
    expect(subjects.map((s) => s.id)).toEqual(['chemie'])
    const mock = subjects[0].mock!
    const exam = chemMockExam(1)
    expect(mock).toEqual({ minutes: CHEM_MOCK.minutes, points: mockMax(exam), tasks: exam.tasks.length, part: 1 })
  })

  it('Mathe (M13 Schritt 2): Probeklausuren wie in der Engine, nur aus fertigen Bausteinen, Schlüssel eindeutig', async () => {
    const { MATH_MOCKS, mathMockExam } = await import('../engine/mathExam/mock.ts')
    const { mockMax } = await import('../engine/exam/mock.ts')
    const mathe = subjectById('mathe')!
    const mocks = mocksOf(mathe)
    expect(mocks.map(({ key, label, minutes, points, blocks }) => ({ key, minutes, points, blocks, label: typeof label }))).toEqual(
      MATH_MOCKS.map(({ key, minutes, points, blocks }) => ({ key, minutes, points, blocks, label: 'string' })),
    )
    for (const m of mocks) {
      for (const b of m.blocks) expect(mathe.examBlocks!.blocks.find((x) => x.task === b)?.ready, `${m.key}: ${b}`).toBe(true)
      expect(mockMax(mathMockExam(MATH_MOCKS.find((x) => x.key === m.key)!, 1))).toBe(m.points)
      expect(mockInfoOf(m.key)?.subject.id).toBe('mathe')
    }
    const keys = SUBJECTS.flatMap(mocksOf).map((m) => m.key)
    expect(new Set(keys).size).toBe(keys.length)
    // ganze Probeklausur (Schritt 9): Bausteine, die nicht jedes Mal kommen, so oft wie in den Altklausuren (count von of)
    const blocks = mathe.examBlocks!
    for (const m of mocks) {
      const spec = MATH_MOCKS.find((x) => x.key === m.key)!
      expect(Object.keys(spec.sometimes ?? {}).map(Number), m.key).toEqual([...(m.optional ?? [])])
      for (const b of m.optional ?? []) {
        expect(spec.sometimes![b], `${m.key}: ${b}`).toBe(blocks.blocks.find((x) => x.task === b)!.count! / blocks.of!)
        expect(m.blocks).toContain(b)
      }
    }
    expect(mocks[0]).toMatchObject({ key: 'mathe-ganz', minutes: blocks.minutes, points: blocks.points, optional: [2, 3] })
    expect(mocks[0].blocks).toEqual(blocks.blocks.map((b) => b.task))
    expect(mockInfoOf('chemie')).toMatchObject({ key: 'chemie', part: 1, blocks: [1, 2, 3, 4, 5] })
  })
})

describe('Gliederung von Mathe (M14 Schritt 1)', () => {
  const mathe = subjectById('mathe')!

  it('zeigt die sieben Gebiete in der Reihenfolge von Skript und Lehrbuch mit allen Themen der Gliederung', () => {
    expect(mathe.outline).toBe(true)
    expect(mathe.activities).toBeUndefined()
    expect(mathe.areas.map((a) => a.title)).toEqual([
      'Grundlagen',
      'Algebra',
      'Funktionen',
      'Grenzwerte und Stetigkeit',
      'Differentialrechnung',
      'Integralrechnung',
      'Lineare Algebra und analytische Geometrie',
    ])
    // 29 Themen, davon die Tätigkeiten spielbar (sie behalten ihre Ids, damit der Fortschritt bleibt), seit Schritt 2 dazu die
    // Themen aus „Matrizen und Gleichungssysteme“, seit Schritt 3 die aus „Grenzwerte“ und „Funktion untersuchen“, seit Schritt 4 die
    // aus „Funktionen“, seit Schritt 5a die aus „Terme umformen“
    const all = mathe.areas.flatMap((a) => a.courses)
    expect(all).toHaveLength(29)
    const byArea = Object.fromEntries(mathe.areas.map((a) => [a.id, a.courses.filter(isCourseAvailable).map((c) => c.id)]))
    expect(byArea).toEqual({
      'mathe-grundlagen': [],
      grundlagen: ['brueche', 'potenzen-wurzeln', 'logarithmen', 'umstellen'],
      'funktionen-graphen': ['grundbegriffe', 'funktionen', 'rationale-funktionen', 'exp-log', 'trig-funktionen'],
      'grenzwerte-stetigkeit': ['grenzwerte', 'einseitig'],
      differentialrechnung: ['ableiten', 'hospital', 'tangenten', 'untersuchen'],
      integralrechnung: [],
      // seit M14 Schritt 2 „Matrizen und Gleichungssysteme“ geteilt
      'lineare-algebra': ['vektoren', 'geraden', 'matrizen', 'determinanten', 'gleichungssysteme'],
    })
    // Grenzwerte zieht ins neue Gebiet, „Funktion untersuchen“ bleibt als Kurvendiskussion in der Differentialrechnung
    expect(courseById('grenzwerte')?.area.id).toBe('grenzwerte-stetigkeit')
    expect(courseById('untersuchen')?.area.id).toBe('differentialrechnung')
    expect(isAreaAvailable(areaById('mathe-grundlagen')!.area)).toBe(false)
    expect(isAreaAvailable(areaById('grenzwerte-stetigkeit')!.area)).toBe(true)
  })

  it('hat für kommende Themen eine Beschreibung und sagt, wo es ihre Aufgaben bis dahin gibt, nur mit Namen spielbarer Themen', () => {
    const playable = mathe.areas.flatMap((a) => a.courses.filter(isCourseAvailable).map((c) => c.title))
    for (const course of mathe.areas.flatMap((a) => a.courses)) {
      expect(course.description.length, course.id).toBeGreaterThan(10)
      expect(course.id, course.id).toMatch(/^[a-z][a-z-]{2,30}$/)
      if (isCourseAvailable(course)) {
        expect(course.meanwhile, course.id).toBeUndefined()
        continue
      }
      expect(course.cards, course.id).toBeNull()
      // „Bis dahin in Bruchrechnung“: der genannte Ort ist ein spielbares Thema
      if (course.meanwhile) expect(playable.some((title) => course.meanwhile!.includes(title)), course.id).toBe(true)
    }
    expect(courseById('termumformungen')?.course.meanwhile).toBe('Partialbrüche bis dahin in Bruchrechnung, Stufe 5')
    expect(courseById('mengen')?.course.meanwhile).toBeUndefined()
  })

  it('ordnet jede Klausuraufgabe mindestens einem Gebiet zu, und nur Gebiete mit spielbarem Thema', () => {
    const blocks = mathe.examBlocks!.blocks
    const listed = mathe.areas.flatMap((a) => a.examTasks ?? [])
    expect([...new Set(listed)].sort((a, b) => a - b)).toEqual(blocks.map((b) => b.task))
    for (const area of mathe.areas) {
      const tasks = area.examTasks ?? []
      if (tasks.length > 0) expect(isAreaAvailable(area), area.id).toBe(true)
      expect(areaExamBlocks(mathe, area).map((b) => b.task)).toEqual([...tasks].sort((a, b) => a - b))
      // ein spielbares Gebiet ohne Klausuraufgabe sagt, warum
      if (tasks.length === 0 && isAreaAvailable(area)) expect(area.examNote, area.id).toBeDefined()
    }
    // Aufgabe 7 (erst kürzen, dann L’Hospital) steht in beiden Gebieten
    expect(areaById('grenzwerte-stetigkeit')!.area.examTasks).toEqual([7])
    expect(areaById('differentialrechnung')!.area.examTasks).toEqual([4, 5, 6, 7])
    expect(areaById('funktionen-graphen')!.area.examTasks).toEqual([1, 2, 3])
  })

  it('nennt die Klausuraufgaben eines Gebiets kurz', () => {
    expect(examTasksText([])).toBe('')
    expect(examTasksText([7])).toBe('Klausuraufgabe 7')
    expect(examTasksText([3, 1, 2])).toBe('Klausuraufgaben 1 bis 3')
    expect(examTasksText([8, 9, 10, 11, 12, 13])).toBe('Klausuraufgaben 8 bis 13')
    expect(examTasksText([4, 5])).toBe('Klausuraufgaben 4 und 5')
    expect(examTasksText([1, 4, 7])).toBe('Klausuraufgaben 1, 4 und 7')
  })
})

describe('Gliederung von Konstruktion (M15)', () => {
  const kon = subjectById('konstruktion')!

  it('zeigt die fünf Gebiete in der Reihenfolge des Buchs mit allen Themen, spielbar sind die Themen aus den Schritten 1 bis 9', () => {
    expect(kon.outline).toBe(true)
    expect(kon.areas.map((a) => a.title)).toEqual(['Einteilung und Grundlagen', 'Urformen', 'Umformen', 'Trennen', 'Fügen'])
    expect(kon.areas.map((a) => a.courses.length)).toEqual([5, 7, 5, 5, 4])
    expect(kon.areas.flatMap((a) => a.courses.filter(isCourseAvailable).map((c) => c.id))).toEqual(['kon-din8580', 'kon-produktion', 'kon-kosten', 'kon-grundsaetze', 'kon-gusswerkstoffe', 'kon-giessverfahren', 'kon-additiv', 'kon-druckteile', 'kon-umformgrundlagen', 'kon-biegen', 'kon-umformteile', 'kon-spanteile', 'kon-schweissteile', 'kon-loeten', 'kon-montage'])
    expect(kon.areas.filter(isAreaAvailable).map((a) => a.id)).toEqual(['kon-grundlagen', 'kon-urformen', 'kon-umformen', 'kon-trennen', 'kon-fuegen'])
    // je Gebiet eine eigene Farbe
    expect(new Set(kon.areas.map((a) => a.tone)).size).toBe(5)
  })

  it('jedes Thema hat Beschreibung und Fundstelle, Ids mit Vorsilbe „kon-“', () => {
    for (const course of kon.areas.flatMap((a) => a.courses)) {
      expect(course.id).toMatch(/^kon-[a-z0-9-]{1,36}$/)
      expect(course.description.length, course.id).toBeGreaterThan(10)
      expect(course.place, course.id).toMatch(/^(Buch \d|Vorlesung$)/)
      if (!isCourseAvailable(course)) expect(course.cards, course.id).toBeNull()
    }
  })

  it('Zwischenüberschriften fassen aufeinanderfolgende Themen zusammen, ohne Überschrift bleibt eine Liste', () => {
    const titles = (id: string) => sectionsOf(areaById(id)!.area.courses).map((s) => [s.title, s.courses.length])
    expect(titles('kon-urformen')).toEqual([['Gießen', 4], ['Pulvermetallurgie', 1], ['Additive Fertigung', 2]])
    expect(titles('kon-umformen')).toEqual([[undefined, 5]])
    // in allen Gebieten: kein Thema geht verloren, keine Überschrift steht zweimal da
    for (const area of SUBJECTS.flatMap((s) => s.areas)) {
      const sections = sectionsOf(area.courses)
      expect(sections.flatMap((s) => s.courses).map((c) => c.id), area.id).toEqual(area.courses.map((c) => c.id))
      expect(new Set(sections.map((s) => s.title)).size, area.id).toBe(sections.length)
    }
  })
})

describe('Themen als Auswahl von Bausteinen (M14 Schritte 2 und 3)', () => {
  const mathe = subjectById('mathe')!
  const sourced = mathe.areas.flatMap((a) => a.courses).filter((c) => c.source)
  const fromMatrices = sourced.filter((c) => c.source!.activity === MATRICES)
  // geteilte Tätigkeiten mit ihren Bausteinen und Mengen je Stufe
  const ACTIVITIES: readonly (readonly [string, readonly Block[], Readonly<Record<number, readonly string[]>>])[] = [
    [MATRICES, MATRIX_BLOCKS, MATRIX_PLAYABLE_COMBOS],
    [LIMITS, LIMIT_BLOCKS, LIMIT_PLAYABLE_COMBOS],
    [CURVE, CURVE_BLOCKS, CURVE_PLAYABLE_COMBOS],
    [FUNCTIONS, FUNCTION_BLOCKS, FUNCTION_PLAYABLE_COMBOS],
  ]
  const comboKey = (combo: readonly string[]) => [...combo].sort().join('+')

  it('teilt „Matrizen und Gleichungssysteme“ in Matrizen, Determinanten und Lineare Gleichungssysteme; „Vektoren“ heißt „Vektorrechnung“', () => {
    expect(areaById('lineare-algebra')!.area.courses.map((c) => c.title)).toEqual(['Vektorrechnung', 'Geraden und Ebenen', 'Matrizen', 'Determinanten', 'Lineare Gleichungssysteme'])
    expect(fromMatrices.map((c) => [c.id, c.source!.activity, c.source!.blocks])).toEqual([
      [MATRICES, MATRICES, ['matrix', 'inverse', 'matgleichung']],
      [DETERMINANTS, MATRICES, ['determinante']],
      [SYSTEMS, MATRICES, ['gauss', 'einsetzen', 'cramer', 'lgsparam']],
    ])
    for (const course of fromMatrices) {
      expect(isCourseAvailable(course), course.id).toBe(true)
      expect(activityOf(course)).toBe(MATRICES)
    }
    expect(activityOf(courseById(VECTORS)!.course)).toBe(VECTORS)
  })

  it('teilt „Grenzwerte“ und „Funktion untersuchen“ in je drei Themen an ihren Plätzen der Gliederung (M14 Schritt 3)', () => {
    const of = (activity: string) => sourced.filter((c) => c.source!.activity === activity).map((c) => [c.id, c.title, courseById(c.id)!.area.id, c.source!.blocks])
    expect(of(LIMITS)).toEqual([
      [LIMITS, 'Grenzwerte von Funktionen', 'grenzwerte-stetigkeit', ['kuerzen']],
      [ONE_SIDED, 'Einseitige Grenzwerte und Pole', 'grenzwerte-stetigkeit', ['einseitig']],
      [HOSPITAL, 'Regel von L’Hospital', 'differentialrechnung', ['hospital', 'umformen']],
    ])
    expect(of(CURVE)).toEqual([
      [RATIONAL, 'Polynome und gebrochen-rationale Funktionen', 'funktionen-graphen', ['gebrochen', 'luecken', 'nullstellen', 'vorzeichen', 'asymptoten', 'skizze']],
      [TANGENTS, 'Tangenten und Linearisierung', 'differentialrechnung', ['gebrochen', 'polynome', 'efunktion', 'tangenten']],
      [CURVE, 'Kurvendiskussion', 'differentialrechnung', ['efunktion', 'lnfunktion', 'luecken', 'nullstellen', 'asymptoten', 'monotonie', 'kruemmung', 'wertemenge', 'skizze']],
    ])
    // Nummern: gebrochen-rationale mit ihrer ersten Frage, Tangenten mit „tangenten“, Kurvendiskussion mit „diskussion“
    expect(courseById(RATIONAL)!.course.source!.numbers).toEqual(['luecken', 'nullstellen', 'vorzeichen', 'asymptoten', 'skizze'])
    expect(courseById(TANGENTS)!.course.source!.numbers).toEqual(['tangenten'])
    expect(courseById(CURVE)!.course.source!.numbers).toEqual(['diskussion'])
    // Funktionen und Fragen in eigenen Gruppen wie bisher; Linearisierung und Polynome allein kommen noch
    for (const id of [RATIONAL, TANGENTS, CURVE]) expect(courseById(id)!.course.onlyInGroup, id).toBe(true)
    expect(courseById(TANGENTS)!.course.later).toBe('Linearisierung')
    expect(courseById(RATIONAL)!.course.later).toContain('Horner-Schema')
    // eigene Zusätze, wo ein Kästchen in zwei Themen steht: in der Kurvendiskussion nichts von Brüchen oder Polynomdivision
    const notes = (id: string) => courseById(id)!.course.parts!.map((p) => p.note ?? '').join(' ')
    expect(notes(CURVE)).not.toMatch(/Polynomdivision|ungekürzt|Bruch|bisher/)
    expect(notes(TANGENTS)).not.toMatch(/bisher|kürzen/)
    expect(notes(RATIONAL)).not.toMatch(/ e und ln|bei e /)
  })

  it('teilt „Funktionen“ in Grundbegriffe, Umkehrfunktionen, Exponential- und Logarithmusfunktionen und Trigonometrische Funktionen (M14 Schritt 4)', () => {
    const of = sourced.filter((c) => c.source!.activity === FUNCTIONS).map((c) => [c.id, c.title, courseById(c.id)!.area.id, c.source!.blocks])
    expect(of).toEqual([
      [BASICS, 'Grundbegriffe', 'funktionen-graphen', ['bereiche']],
      [FUNCTIONS, 'Umkehrfunktionen', 'funktionen-graphen', ['umkehr', 'bereiche']],
      [EXP_LOG, 'Exponential- und Logarithmusfunktionen', 'funktionen-graphen', ['exponential']],
      [TRIG, 'Trigonometrische, Arkus- und Hyperbelfunktionen', 'funktionen-graphen', ['ablesen', 'arkustangens']],
    ])
    expect(areaById('funktionen-graphen')!.area.courses.map((c) => c.id)).toEqual([BASICS, FUNCTIONS, RATIONAL, EXP_LOG, TRIG])
    // Graph ablesen in drei Bausteinen; Arkustangens gibt es erst ab Stufe 3
    expect(courseById(TRIG)!.course.parts!.map((p) => [p.id, p.levels])).toEqual([
      ['ablesen', [1, 2, 3, 4, 5]],
      ['arkustangens', [3, 4, 5]],
    ])
    // Definitionsbereich und Wertemenge nur geführt; was noch fehlt, sagt „Kommt noch“
    expect(courseById(BASICS)!.course.free).toBe(false)
    for (const id of [FUNCTIONS, EXP_LOG, TRIG]) expect(courseById(id)!.course.free, id).toBe(true)
    for (const id of [BASICS, EXP_LOG, TRIG]) expect(courseById(id)!.course.later, id).toBeTruthy()
    // die Stufen der Umkehrfunktionen nennen keine Graphen mehr, die der anderen Themen nur ihren Stoff
    const titles = (id: string) => courseById(id)!.course.levels.map((l) => l.title).join(' ')
    expect(titles(FUNCTIONS)).not.toMatch(/Schwingung|Arkustangens|ablesen/)
    expect(titles(BASICS)).not.toMatch(/umkehren|Schwingung|ablesen/)
    expect(titles(EXP_LOG)).not.toMatch(/Schwingung|Arkustangens|Definitionsbereich/)
    expect(titles(TRIG)).not.toMatch(/Exponential|e-Funktion|Definitionsbereich/)
    // typische Fehler je Thema nach Vorsilben getrennt
    const errors = (id: string) => ERRORS_BY_COURSE[id]!.map((e) => e.id)
    expect(errors(EXP_LOG).every((e) => e.startsWith('fkt-gr-ex-'))).toBe(true)
    expect(errors(TRIG).every((e) => e.startsWith('fkt-gr-') && !e.startsWith('fkt-gr-ex-'))).toBe(true)
    expect(errors(FUNCTIONS).some((e) => e.startsWith('fkt-gr-'))).toBe(false)
    expect(errors(BASICS)).toEqual(errors(FUNCTIONS))
    const all = [...errors(EXP_LOG), ...errors(TRIG), ...errors(FUNCTIONS)]
    expect(new Set(all).size).toBe(all.length)
    expect(errors(EXP_LOG).length).toBeGreaterThan(5)
    expect(errors(TRIG).length).toBeGreaterThan(10)
  })

  it('keine Aufgabe geht verloren: jede Menge von Bausteinen der Tätigkeit steht in genau einem Thema, jedes Thema hat alle fünf Stufen', () => {
    for (const [activity, blocks, combos] of ACTIVITIES) {
      const topics = sourced.filter((c) => c.source!.activity === activity)
      // jeder Baustein in mindestens einem Thema (bei „Grenzwerte“ und „Matrizen“ in genau einem; bei „Funktionen“ steht
      // „Definitionsbereich und Wertemenge“ in Grundbegriffe und Umkehrfunktionen)
      const offered = topics.flatMap((c) => c.source!.blocks)
      expect([...new Set(offered)].sort(), activity).toEqual(blocks.map((b) => b.id).sort())
      if (activity !== CURVE && activity !== FUNCTIONS) expect(offered.length, activity).toBe(blocks.length)
      if (activity === FUNCTIONS) expect(offered.length, activity).toBe(blocks.length + 1)
      for (const level of LEVELS) {
        const all = combos[level].map((combo) => comboKey(combo.split('+')))
        const split = topics.flatMap((c) => (c.blockCombos![level] ?? []).map(comboKey))
        const once = activity === FUNCTIONS ? [...new Set(split)] : split
        expect([...once].sort(), `${activity} Stufe ${level}`).toEqual([...all].sort())
      }
      for (const course of topics) {
        // Kästchen genau die Bausteine der Quelle, in der Reihenfolge der Tätigkeit
        expect(course.parts!.map((p) => p.id), course.id).toEqual(blocks.map((b) => b.id).filter((id) => course.source!.blocks.includes(id)))
        for (const level of LEVELS) {
          const topicCombos = course.blockCombos![level] ?? []
          expect(topicCombos.length, `${course.id} Stufe ${level}`).toBeGreaterThan(0)
          for (const combo of topicCombos) for (const id of combo) expect(course.source!.blocks, `${course.id} Stufe ${level}`).toContain(id)
          // jedes Kästchen nennt genau die Stufen, in denen es eine Aufgabe mit ihm gibt
          for (const part of course.parts!) expect(part.levels.includes(level), `${course.id} ${part.id}`).toBe(topicCombos.some((c) => c.includes(part.id)))
        }
      }
    }
  })

  it('die Engine eines Themas zieht nur Aufgaben seiner Bausteine, auch ohne Auswahl und mit fremden angekreuzten', async () => {
    // die Themen aus „Terme umformen“ (Nummern meist ohne Baustein, mit Handwerkszeug) prüft der Test zu M14 Schritt 5a
    for (const course of sourced.filter((c) => c.source!.activity !== FRACTIONS)) {
      const engine = await loadCourseEngine(course.id)
      // Vorsilben der Nummern: die Bausteine, bei „Funktion untersuchen“ eigene (numbers)
      const own = new Set(course.source!.numbers ?? course.source!.blocks)
      for (const level of LEVELS) {
        const blocks = new Set<string>()
        for (let i = 0; i < 40; i++) blocks.add(seedBlock(engine.nextSeed!(level))!.block)
        // fremde angekreuzt (z. B. aus einer älteren Auswahl): trotzdem nur eigene
        for (let i = 0; i < 10; i++) blocks.add(seedBlock(engine.nextSeed!(level, undefined, new Set(['vektor', 'determinante', 'gauss', 'tangenten', 'hospital'])))!.block)
        for (const block of blocks) expect(own.has(block), `${course.id} Stufe ${level}: ${block}`).toBe(true)
      }
      // mit Auswahl: nur die angekreuzten (Themen, deren Nummern ihre Bausteine tragen)
      if (course.source!.numbers) continue
      const first = course.source!.blocks[0]
      for (let i = 0; i < 10; i++) expect(seedBlock(engine.nextSeed!(3, undefined, new Set([first])))!.block).toBe(first)
    }
    // ohne Auswahl kommen in Lineare Gleichungssysteme alle vier Bausteine vor, in der Regel von L’Hospital beide
    const systems = await loadCourseEngine(SYSTEMS)
    const seen = new Set(Array.from({ length: 200 }, () => seedBlock(systems.nextSeed!(2))!.block))
    expect([...seen].sort()).toEqual(['cramer', 'einsetzen', 'gauss', 'lgsparam'])
    const hospital = await loadCourseEngine(HOSPITAL)
    expect(new Set(Array.from({ length: 100 }, () => seedBlock(hospital.nextSeed!(4))!.block))).toEqual(new Set(['hospital', 'umformen']))
    // gebrochen-rationale Funktionen: ohne Auswahl alle fünf Fragen als erste Frage; „nur Skizze“ bleibt bei der Skizze
    const rational = await loadCourseEngine(RATIONAL)
    expect(new Set(Array.from({ length: 200 }, () => seedBlock(rational.nextSeed!(1))!.block))).toEqual(new Set(['luecken', 'nullstellen', 'vorzeichen', 'asymptoten', 'skizze']))
    for (let i = 0; i < 10; i++) expect(seedBlock(rational.nextSeed!(1, undefined, new Set(['gebrochen', 'skizze'])))!.block).toBe('skizze')
    // Tangenten mit Polynomen: immer Tangenten-Nummern
    const tangents = await loadCourseEngine(TANGENTS)
    for (let i = 0; i < 10; i++) expect(seedBlock(tangents.nextSeed!(2, undefined, new Set(['polynome', 'tangenten'])))!.block).toBe('tangenten')
  })

  it('alte Adressen: Nummern mit einem Baustein führen zum Thema, in dem er jetzt steht', () => {
    expect(courseForBlock(MATRICES, 'determinante')).toBe(DETERMINANTS)
    expect(courseForBlock(MATRICES, 'gauss')).toBe(SYSTEMS)
    expect(courseForBlock(MATRICES, 'lgsparam')).toBe(SYSTEMS)
    expect(courseForBlock(MATRICES, 'inverse')).toBe(MATRICES)
    expect(courseForBlock(DETERMINANTS, 'matgleichung')).toBe(MATRICES)
    expect(courseForBlock(SYSTEMS, 'determinante')).toBe(DETERMINANTS)
    // M14 Schritt 3: Grenzwerte nach Baustein, „Funktion untersuchen“ nach der Vorsilbe der Nummer
    expect(courseForBlock(LIMITS, 'kuerzen')).toBe(LIMITS)
    expect(courseForBlock(LIMITS, 'hospital')).toBe(HOSPITAL)
    expect(courseForBlock(LIMITS, 'umformen')).toBe(HOSPITAL)
    expect(courseForBlock(LIMITS, 'einseitig')).toBe(ONE_SIDED)
    expect(courseForBlock(HOSPITAL, 'kuerzen')).toBe(LIMITS)
    expect(courseForBlock(CURVE, 'luecken')).toBe(RATIONAL)
    expect(courseForBlock(CURVE, 'skizze')).toBe(RATIONAL)
    expect(courseForBlock(CURVE, 'tangenten')).toBe(TANGENTS)
    expect(courseForBlock(CURVE, 'diskussion')).toBe(CURVE)
    expect(courseForBlock(RATIONAL, 'diskussion')).toBe(CURVE)
    expect(courseForBlock(TANGENTS, 'asymptoten')).toBe(RATIONAL)
    expect(courseForBlock(RATIONAL, 'luecken')).toBe(RATIONAL)
    // M14 Schritt 4: Graph ablesen nach Baustein; „Definitionsbereich und Wertemenge“ bleibt in Umkehrfunktionen
    expect(courseForBlock(FUNCTIONS, 'ablesen')).toBe(TRIG)
    expect(courseForBlock(FUNCTIONS, 'arkustangens')).toBe(TRIG)
    expect(courseForBlock(FUNCTIONS, 'exponential')).toBe(EXP_LOG)
    expect(courseForBlock(FUNCTIONS, 'umkehr')).toBe(FUNCTIONS)
    expect(courseForBlock(FUNCTIONS, 'bereiche')).toBe(FUNCTIONS)
    expect(courseForBlock(BASICS, 'bereiche')).toBe(BASICS)
    expect(courseForBlock(BASICS, 'umkehr')).toBe(FUNCTIONS)
    expect(courseForBlock(TRIG, 'exponential')).toBe(EXP_LOG)
    // Themen ohne Quelle und unbekannte Bausteine bleiben, wo sie sind
    expect(courseForBlock(VECTORS, 'skalar')).toBe(VECTORS)
    expect(courseForBlock(MATRICES, 'skalar')).toBe(MATRICES)
    expect(courseForBlock('gibt-es-nicht', 'gauss')).toBe('gibt-es-nicht')
  })

  it('neue Themen übernehmen die Stufe der bisherigen Tätigkeit, bis man selbst eine wählt', () => {
    const determinants = courseById(DETERMINANTS)!.course
    expect(savedLevel(determinants, { [MATRICES]: 4 })).toBe(4)
    expect(savedLevel(courseById(SYSTEMS)!.course, { [MATRICES]: 4 })).toBe(4)
    expect(savedLevel(determinants, { [MATRICES]: 4, [DETERMINANTS]: 2 })).toBe(2)
    expect(savedLevel(determinants, {})).toBeUndefined()
    expect(savedLevel(courseById(MATRICES)!.course, { [MATRICES]: 5 })).toBe(5)
    expect(savedLevel(courseById(VECTORS)!.course, { [MATRICES]: 5 })).toBeUndefined()
    // M14 Schritt 3: die Stufe von „Grenzwerte“ bzw. „Funktion untersuchen“
    expect(savedLevel(courseById(HOSPITAL)!.course, { [LIMITS]: 4 })).toBe(4)
    expect(savedLevel(courseById(ONE_SIDED)!.course, { [LIMITS]: 2 })).toBe(2)
    expect(savedLevel(courseById(RATIONAL)!.course, { [CURVE]: 3 })).toBe(3)
    expect(savedLevel(courseById(TANGENTS)!.course, { [CURVE]: 5, [TANGENTS]: 1 })).toBe(1)
    // M14 Schritt 4: die Stufe von „Funktionen“ (Id bleibt bei Umkehrfunktionen)
    for (const id of [BASICS, EXP_LOG, TRIG]) expect(savedLevel(courseById(id)!.course, { [FUNCTIONS]: 4 }), id).toBe(4)
    expect(savedLevel(courseById(FUNCTIONS)!.course, { [FUNCTIONS]: 2 })).toBe(2)
  })

  it('Klausur-Überblick verweist auf die neuen Themen; die Lernkarten teilen sich bis M14-7 einen Ordner je Tätigkeit', () => {
    const practice = Object.fromEntries(mathe.examBlocks!.blocks.map((b) => [b.task, b.practice?.course]))
    expect([practice[8], practice[9], practice[10], practice[12], practice[13]]).toEqual([MATRICES, VECTORS, SYSTEMS, MATRICES, DETERMINANTS])
    expect([practice[1], practice[3], practice[5], practice[6]]).toEqual([RATIONAL, FUNCTIONS, TANGENTS, CURVE])
    // Aufgabe 2 (M14 Schritt 4) übt Schwingungen, Arkustangens und Exponentialfunktion aus zwei Themen gemischt
    const task2 = mathe.examBlocks!.blocks.find((b) => b.task === 2)!
    expect(task2.practice).toBeNull()
    expect(task2.topics).toEqual([{ course: TRIG, parts: ['ablesen', 'arkustangens'] }, { course: EXP_LOG, parts: ['exponential'] }])
    // Aufgabe 7 übt zwei Themen gemischt (topics)
    const task7 = mathe.examBlocks!.blocks.find((b) => b.task === 7)!
    expect(task7.practice).toBeNull()
    expect(task7.topics).toEqual([{ course: LIMITS, parts: ['kuerzen'] }, { course: HOSPITAL, parts: ['hospital', 'umformen'] }])
    for (const block of mathe.examBlocks!.blocks) {
      expect(block.where, block.title).not.toMatch(/Matrizen und Gleichungssysteme|Funktion untersuchen|^Grenzwerte$|^Funktionen/)
      // die Bausteine von „Bausteine üben“ gibt es im genannten Thema
      for (const { course, parts } of [...(block.practice ? [block.practice] : []), ...(block.topics ?? [])]) {
        const ids = (courseById(course)!.course.parts ?? []).map((p) => p.id)
        for (const part of parts) expect(ids, `${block.task} ${course}`).toContain(part)
      }
    }
    expect(fromMatrices.map((c) => c.cards)).toEqual(['matrizen', 'matrizen', 'matrizen'])
    expect(sourced.filter((c) => c.source!.activity === LIMITS).map((c) => c.cards)).toEqual(['grenzwerte', 'grenzwerte', 'grenzwerte'])
    expect(sourced.filter((c) => c.source!.activity === CURVE).map((c) => c.cards)).toEqual(['untersuchen', 'untersuchen', 'untersuchen'])
    expect(sourced.filter((c) => c.source!.activity === FUNCTIONS).map((c) => c.cards)).toEqual(['funktionen', 'funktionen', 'funktionen', 'funktionen'])
    expect(cardsTone('matrizen')).toBe('rose')
    expect(cardsTone('grenzwerte')).toBe('sky')
    expect(cardsTone('untersuchen')).toBe('fuchsia')
    expect(cardsTone('funktionen')).toBe('pink')
    // „Zum Thema“ eines geteilten Ordners: das Thema mit der Id der Tätigkeit
    expect(courseOfCards('untersuchen')!.course.id).toBe(CURVE)
    expect(courseOfCards('grenzwerte')!.course.id).toBe(LIMITS)
    expect(courseOfCards('matrizen')!.course.id).toBe(MATRICES)
    expect(courseOfCards('funktionen')!.course.id).toBe(FUNCTIONS)
  })
})

describe('„Terme umformen“ geteilt, Handwerkszeug, „Gleichungen“ (M14 Schritt 5a)', () => {
  const topics = SUBJECTS.flatMap((s) => s.areas.flatMap((a) => a.courses)).filter((c) => c.source?.activity === FRACTIONS)
  const all = (course: Course) => new Set(course.source!.blocks)
  // Bausteine einer Aufgabe: bei Nummern mit Baustein (Potenz-, Wurzel-, Logarithmengesetze) dieser, sonst laut Bruch-Engine
  const blocksOf = (ref: TaskRef): readonly string[] => {
    const own = seedBlock(ref.seed)
    return own ? [own.block] : fractionTaskBlocks(generateFractionTask(ref))
  }

  it('teilt „Terme umformen“ in Bruchrechnung, Potenzen und Wurzeln, Logarithmen an ihren Plätzen der Gliederung', () => {
    expect(topics.map((c) => [c.id, c.title, courseById(c.id)!.area.id])).toEqual([
      [FRACTIONS, 'Bruchrechnung', 'grundlagen'],
      [POWERS_ROOTS, 'Potenzen und Wurzeln', 'grundlagen'],
      [LOGARITHMS, 'Logarithmen', 'grundlagen'],
    ])
    expect(areaById('grundlagen')!.area.courses.map((c) => c.title)).toEqual([
      'Bruchrechnung',
      'Potenzen und Wurzeln',
      'Logarithmen',
      'Termumformungen',
      'Gleichungen',
      'Ungleichungen und Beträge',
      'Komplexe Zahlen',
    ])
    // jeder Baustein in genau einem Thema, Kästchen in der Reihenfolge der Tätigkeit
    const offered = topics.flatMap((c) => c.source!.blocks)
    expect([...offered].sort()).toEqual(FRACTION_BLOCKS.map((b) => b.id).sort())
    for (const course of topics) expect(course.parts!.map((p) => p.id), course.id).toEqual(FRACTION_BLOCKS.map((b) => b.id).filter((id) => course.source!.blocks.includes(id)))
    // Handwerkszeug: Bruchrechnung für Potenzen und Wurzeln, beides für Logarithmen; nie ein eigener Baustein
    expect(courseById(FRACTIONS)!.course.source!.tools).toBeUndefined()
    expect(courseById(POWERS_ROOTS)!.course.source!.tools).toEqual(['zahlenbrueche', 'produkte', 'ausklammern', 'zerlegen', 'doppelbrueche', 'dritte'])
    expect(courseById(LOGARITHMS)!.course.source!.tools).toEqual(['zahlenbrueche', 'produkte', 'ausklammern', 'zerlegen', 'doppelbrueche', 'dritte', 'potenzgesetze', 'wurzelgesetze', 'wurzeln'])
    for (const course of topics) for (const id of course.source!.tools ?? []) expect(course.source!.blocks, course.id).not.toContain(id)
    // Gäste bis M14-5b: Winkel- und Hyperbelfunktionen, Grenzwerte, Differenzenquotienten (mit Brüchen mit Wurzeln, e und ln)
    expect(Object.keys(courseById(FRACTIONS)!.course.source!.guests!).sort()).toEqual(['diffquot', 'grenzwert', 'hyperbel', 'winkel'])
    // Nummern mit Baustein nur für die Gesetze mit eigener Engine
    expect(courseById(FRACTIONS)!.course.numberBlocks).toBeUndefined()
    expect(courseById(POWERS_ROOTS)!.course.numberBlocks).toEqual(['potenzgesetze', 'wurzelgesetze'])
    expect(courseById(LOGARITHMS)!.course.numberBlocks).toEqual(['logarithmengesetze'])
    for (const course of topics) expect(course.plainNumbers, course.id).toBe(true)
  })

  it('Handwerkszeug: mindestens ein angekreuzter Baustein des Themas, die übrigen angekreuzt oder Handwerkszeug', () => {
    const source = (id: string) => courseById(id)!.course.source!
    const fits = (id: string, combo: string, chosen?: string) => fitsSource(source(id), combo.split('+'), chosen ? new Set(chosen.split('+')) : all(courseById(id)!.course))
    // Brüche mit e und ln gehören zu den Logarithmen, die Bruchrechnung darin ist Handwerkszeug
    expect(fits(LOGARITHMS, 'ausklammern+doppelbrueche+expln')).toBe(true)
    expect(fits(LOGARITHMS, 'ausklammern+doppelbrueche+expln', 'expln')).toBe(true)
    expect(fits(LOGARITHMS, 'ausklammern+doppelbrueche+expln', 'logarithmengesetze')).toBe(false)
    expect(fits(FRACTIONS, 'ausklammern+doppelbrueche+expln')).toBe(false)
    // nur Handwerkszeug reicht nicht
    expect(fits(LOGARITHMS, 'ausklammern+doppelbrueche')).toBe(false)
    expect(fits(POWERS_ROOTS, 'zahlenbrueche')).toBe(false)
    // Brüche mit Wurzeln bei Potenzen und Wurzeln, aber nicht mit einem Differenzenquotienten (späterer Stoff, bis M14-5b Gast in der
    // Bruchrechnung, dort sind Wurzeln Handwerkszeug)
    expect(fits(POWERS_ROOTS, 'wurzeln')).toBe(true)
    expect(fits(POWERS_ROOTS, 'wurzeln+diffquot')).toBe(false)
    expect(fits(FRACTIONS, 'wurzeln+diffquot')).toBe(true)
    expect(fits(FRACTIONS, 'wurzeln+diffquot', 'zahlenbrueche+produkte')).toBe(false)
    expect(fits(FRACTIONS, 'zerlegen+doppelbrueche+expln+winkel')).toBe(true)
    expect(fits(FRACTIONS, 'zerlegen+doppelbrueche+expln+winkel', 'doppelbrueche+winkel')).toBe(false)
    expect(fits(LOGARITHMS, 'expln+winkel')).toBe(false)
    // ohne Handwerkszeug wie bisher: alle angekreuzt
    expect(fits(MATRICES, 'matrix', 'matrix')).toBe(true)
    expect(fits(MATRICES, 'matrix+inverse', 'matrix')).toBe(false)
    // Hinweis über den Kästchen: aus welchen Themen Handwerkszeug dazukommen kann
    const tools = (id: string) => toolTopics(courseById(id)!.course).map((c) => c.id)
    expect(tools(POWERS_ROOTS)).toEqual([FRACTIONS])
    expect(tools(LOGARITHMS)).toEqual([FRACTIONS, POWERS_ROOTS])
    expect(tools(FRACTIONS)).toEqual([POWERS_ROOTS, LOGARITHMS])
    expect(tools(REARRANGE)).toEqual([])
    expect(tools(MATRICES)).toEqual([])
  })

  it('keine Aufgabe geht verloren: jede Menge von Bausteinen steht in genau einem Thema, jedes Thema hat alle fünf Stufen', () => {
    for (const level of LEVELS) {
      for (const combo of TERM_COMBOS[level]) {
        const homes = topics.filter((c) => fitsSource(c.source!, combo.split('+'), all(c)))
        expect(homes.map((c) => c.id), `Stufe ${level}: ${combo}`).toHaveLength(1)
        // im Thema steht die Menge ohne das Handwerkszeug
        const home = homes[0]
        const shown = combo.split('+').filter((id) => home.source!.blocks.includes(id))
        expect(home.blockCombos![level]!.map((c) => c.join('+')), `Stufe ${level}: ${combo}`).toContain(shown.join('+'))
      }
      for (const course of topics) {
        const combos = course.blockCombos![level] ?? []
        expect(combos.length, `${course.id} Stufe ${level}`).toBeGreaterThan(0)
        for (const part of course.parts!) expect(part.levels.includes(level), `${course.id} ${part.id}`).toBe(combos.some((c) => c.includes(part.id)))
      }
    }
    // Potenz- und Wurzelgesetze in jeder Stufe, Brüche mit Wurzeln in Stufe 5, Brüche mit e und ln ab Stufe 4
    const levelsOf = (course: string) => Object.fromEntries(courseById(course)!.course.parts!.map((p) => [p.id, p.levels]))
    expect(levelsOf(POWERS_ROOTS)).toEqual({ potenzgesetze: [1, 2, 3, 4, 5], wurzelgesetze: [1, 2, 3, 4, 5], wurzeln: [5] })
    expect(levelsOf(LOGARITHMS)).toEqual({ logarithmengesetze: [1, 2, 3, 4, 5], expln: [4, 5] })
  })

  it('die Engine eines Themas zieht nur Aufgaben, die zum Thema passen, auch mit fremden angekreuzten; jeder angekreuzte Baustein kommt dran', async () => {
    for (const course of topics) {
      const engine = await loadCourseEngine(course.id)
      for (const level of LEVELS) {
        for (let i = 0; i < 25; i++) {
          const ref = { level, seed: engine.nextSeed!(level) }
          expect(fitsSource(course.source!, blocksOf(ref), all(course)), `${course.id} ${formatTaskNumber(ref)}`).toBe(true)
          // fremde angekreuzt (aus der Zeit von „Terme umformen“): trotzdem nur Aufgaben des Themas
          const foreign = { level, seed: engine.nextSeed!(level, undefined, new Set(['potenzgesetze', 'expln', 'zahlenbrueche'])) }
          expect(fitsSource(course.source!, blocksOf(foreign), all(course)), `${course.id} ${formatTaskNumber(foreign)}`).toBe(true)
        }
      }
    }
    // mit Auswahl: nur angekreuzte Bausteine des Themas, Handwerkszeug darf dabei sein
    const draw = async (id: string, level: Level, chosen: string, n = 30) => {
      const engine = await loadCourseEngine(id)
      return Array.from({ length: n }, () => blocksOf({ level, seed: engine.nextSeed!(level, undefined, new Set(chosen.split('+'))) }))
    }
    for (const blocks of await draw(LOGARITHMS, 4, 'expln')) expect(blocks).toContain('expln')
    expect((await draw(LOGARITHMS, 5, 'expln')).some((b) => b.length > 1)).toBe(true)
    for (const blocks of await draw(POWERS_ROOTS, 5, 'wurzeln')) expect(blocks).toEqual(['wurzeln'])
    for (const blocks of await draw(POWERS_ROOTS, 3, 'wurzelgesetze')) expect(blocks).toEqual(['wurzelgesetze'])
    for (const blocks of await draw(FRACTIONS, 4, 'zerlegen')) expect(blocks).toEqual(['zerlegen'])
    for (const blocks of await draw(FRACTIONS, 5, 'diffquot')) for (const id of blocks) expect(['diffquot', 'wurzeln']).toContain(id)
    // ohne Auswahl: in Logarithmen Stufe 4 beide Bausteine etwa gleich oft, in Potenzen und Wurzeln Stufe 5 alle drei
    const logs = await draw(LOGARITHMS, 4, 'logarithmengesetze+expln', 200)
    const share = logs.filter((b) => b.includes('expln')).length / logs.length
    expect(share).toBeGreaterThan(0.35)
    expect(share).toBeLessThan(0.65)
    const powers = new Set((await draw(POWERS_ROOTS, 5, 'potenzgesetze+wurzelgesetze+wurzeln', 120)).map((b) => b.join('+')))
    expect([...powers].sort()).toEqual(['potenzgesetze', 'wurzelgesetze', 'wurzeln'])
  })

  // Kennzahlen aus M2b, gemessen wie dort ohne Zufall: je Baustein mit eigener Engine die Aufgaben 1, 2, 3 …, die Brüche gleichmäßig
  // aus dem Verzeichnis, Anteile wie beim Ziehen (termShares). Unter den Kennzahlen (Plan M14, Schritt 5a, eigene Aufgaben vorgemerkt):
  // Potenzen und Wurzeln Stufe 5 (die Brüche mit Wurzeln haben wenige Formen), Logarithmen Stufe 5 (die Brüche mit e und ln allein
  // sind dort meist kurze Kürzaufgaben wie e hoch 2x minus 3 e hoch x durch e hoch x)
  const BELOW: Readonly<Record<string, { readonly distinct: number; readonly maxShare: number }>> = {
    [`${POWERS_ROOTS}:5`]: { distinct: 160, maxShare: 0.035 },
    [`${LOGARITHMS}:5`]: { distinct: 135, maxShare: 0.1 },
  }
  it('Abwechslung je Thema und Stufe: mindestens 100 Formen unter 200 Aufgaben, keine über 3 % (bis auf zwei vorgemerkte)', async () => {
    for (const course of topics) {
      const engine = await loadCourseEngine(course.id)
      const chosen = all(course)
      const fits = (blocks: readonly string[]) => fitsSource(course.source!, blocks, chosen)
      for (const level of LEVELS) {
        const { own, fractionBlocks } = termShares(level, chosen, fits)
        const each = Math.round(200 / (own.length + fractionBlocks))
        const seeds = own.flatMap((block) => Array.from({ length: each }, (_, i) => blockSeed(block, i + 1)))
        const pool = fractionPoolOf(level, fits)
        const rest = 200 - seeds.length
        if (rest > 0) seeds.push(...Array.from({ length: rest }, (_, i) => pool[Math.floor((i * pool.length) / rest)]))
        const stats = varietyStats(seeds.map((seed) => engine.formOf({ level, seed })))
        const bound = BELOW[`${course.id}:${level}`] ?? { distinct: 100, maxShare: 0.03 }
        expect(stats.distinct, `${course.id} Stufe ${level}`).toBeGreaterThanOrEqual(bound.distinct)
        expect(stats.maxShare, `${course.id} Stufe ${level}`).toBeLessThanOrEqual(bound.maxShare)
      }
    }
  })

  it('alte Adressen, Stufe, typische Fehler und Lernkarten', () => {
    expect(courseForBlock(FRACTIONS, 'potenzgesetze')).toBe(POWERS_ROOTS)
    expect(courseForBlock(FRACTIONS, 'wurzelgesetze')).toBe(POWERS_ROOTS)
    expect(courseForBlock(FRACTIONS, 'logarithmengesetze')).toBe(LOGARITHMS)
    expect(courseForBlock(LOGARITHMS, 'potenzgesetze')).toBe(POWERS_ROOTS)
    expect(courseForBlock(POWERS_ROOTS, 'logarithmengesetze')).toBe(LOGARITHMS)
    expect(courseForBlock(POWERS_ROOTS, 'potenzgesetze')).toBe(POWERS_ROOTS)
    // neue Themen übernehmen die Stufe von „Terme umformen“ (Id der Bruchrechnung)
    for (const id of [POWERS_ROOTS, LOGARITHMS]) {
      expect(savedLevel(courseById(id)!.course, { [FRACTIONS]: 4 }), id).toBe(4)
      expect(savedLevel(courseById(id)!.course, { [FRACTIONS]: 4, [id]: 2 }), id).toBe(2)
    }
    // typische Fehler nach Vorsilben getrennt
    const errors = (id: string) => ERRORS_BY_COURSE[id]!.map((e) => e.id)
    expect(errors(FRACTIONS).every((e) => e.startsWith('frac-'))).toBe(true)
    expect(errors(POWERS_ROOTS).every((e) => e.startsWith('pot-') || e.startsWith('wg-'))).toBe(true)
    expect(errors(POWERS_ROOTS).some((e) => e.startsWith('wg-'))).toBe(true)
    expect(errors(LOGARITHMS).every((e) => e.startsWith('log-'))).toBe(true)
    const listed = [...errors(FRACTIONS), ...errors(POWERS_ROOTS), ...errors(LOGARITHMS)]
    expect(new Set(listed).size).toBe(listed.length)
    // Lernkarten bis M14-7 im gemeinsamen Ordner „Terme umformen“
    expect(topics.map((c) => c.cards)).toEqual(['brueche', 'brueche', 'brueche'])
    expect(courseOfCards('brueche')!.course.id).toBe(FRACTIONS)
    expect(cardsTone('brueche')).toBe('orange')
    // die Stufen nennen nur ihren Stoff
    const titles = (id: string) => courseById(id)!.course.levels.map((l) => l.title).join(' ')
    expect(titles(FRACTIONS)).not.toMatch(/Wurzel| e | ln|Logarithm|Potenzgesetz/)
    expect(titles(POWERS_ROOTS)).not.toMatch(/Logarithm| ln|Doppelbr/)
    expect(titles(LOGARITHMS)).not.toMatch(/Wurzelgesetz|Potenzgesetz|Doppelbr/)
  })

  it('„Gleichungen lösen“ heißt „Gleichungen“, die Bausteine nach der Art der Gleichung', () => {
    const equations = courseById(REARRANGE)!.course
    expect(equations.title).toBe('Gleichungen')
    expect(topicById('umstellen')!.title).toBe('Gleichungen')
    expect(equations.parts!.slice(0, 9).map((p) => p.title)).toEqual([
      'Lineare Gleichungen',
      'Bruchgleichungen',
      'Wurzelgleichungen',
      'Potenzgleichungen',
      'Exponentialgleichungen',
      'Logarithmusgleichungen',
      'Quadratische Gleichungen',
      'Gleichungen mit Winkelfunktionen',
      'Gleichungen mit Hyperbelfunktionen',
    ])
    expect(new Set(equations.parts!.slice(9).map((p) => p.group))).toEqual(new Set(['gl-spaeter']))
    // kein Name einer Tätigkeit von früher mehr in den Texten der Gliederung
    for (const course of subjectById('mathe')!.areas.flatMap((a) => a.courses)) {
      const texts = [course.title, course.description, course.meanwhile ?? '', course.later ?? ''].join(' ')
      expect(texts, course.id).not.toMatch(/Terme umformen|Gleichungen lösen/)
    }
  })
})
