import { describe, expect, it } from 'vitest'
import { TOPICS, topicById } from '../engine/explain/cards.ts'
import { ERRORS_BY_COURSE } from '../engine/errorCatalog.ts'
import { NO_SOLUTION_INPUT } from '../engine/check/freeTask.ts'
import { toLatex } from '../engine/expr/print.ts'
import { EMPTY_SOLUTION_LATEX } from '../engine/guided/rearrangePlan.ts'
import { isMathTask } from '../engine/guided/types.ts'
import { chemCourseEngine } from '../engine/chem/engine.ts'
import { physCourseEngine } from '../engine/phys/engine.ts'
import { ratDiv } from '../engine/rational.ts'
import { type Block, CURVE_BLOCKS, CURVE_PLAYABLE_COMBOS, FUNCTION_BLOCKS, FUNCTION_PLAYABLE_COMBOS, LIMIT_BLOCKS, LIMIT_PLAYABLE_COMBOS, MATRIX_BLOCKS, MATRIX_PLAYABLE_COMBOS } from '../engine/tasks/blocks.ts'
import { LEVELS, seedBlock } from '../engine/tasks/taskNumber.ts'
import {
  ATOMBAU,
  AVAILABLE_COURSES,
  BASICS,
  CURVE,
  DERIVATIVES,
  DETERMINANTS,
  EXP_LOG,
  FRACTIONS,
  FUNCTIONS,
  HOSPITAL,
  LIMITS,
  MATRICES,
  ONE_SIDED,
  RATIONAL,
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
  hasMixTile,
  isAreaAvailable,
  isCourseAvailable,
  isChemCourse,
  isFreeAt,
  isPhysCourse,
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
    // Bausteine bei Ableiten seit M13 Schritt 4a-1, bei Terme umformen seit 5c-1
    expect(courseById(FRACTIONS)!.course.parts?.map((p) => p.id)).toEqual(['zahlenbrueche', 'produkte', 'ausklammern', 'zerlegen', 'doppelbrueche', 'dritte', 'potenzgesetze', 'wurzelgesetze', 'logarithmengesetze', 'wurzeln', 'expln', 'winkel', 'hyperbel', 'partialbruch', 'diffquot', 'grenzwert', 'teleskop', 'komplex'])
    expect(courseById(DERIVATIVES)!.course.parts?.map((p) => p.id)).toEqual(['potenzen', 'exp', 'log', 'winkel', 'arkus', 'hyperbel', 'produkt', 'quotient', 'kette', 'logarithmisch', 'implizit', 'zweite'])
  })

  it('kennt die Unterthemen des Atombaus je Stufe', () => {
    const atombau = courseById(ATOMBAU)!.course
    expect(partsAvailable(atombau, 1).map((p) => p.id)).toEqual(['stoffe', 'teilchen', 'isotope-ionen'])
    expect(partsAvailable(atombau, 2).map((p) => p.id)).toEqual(['teilchen', 'isotope-ionen', 'modelle', 'licht'])
    expect(partsAvailable(atombau, 3)).toHaveLength(5)
    // Terme umformen: in Stufe 1 nur Zahlenbrüche, auch als Doppelbruch, und (seit M13 Schritt 5c-2a, 5c-2b bzw. 5c-3a) die
    // Potenz-, Wurzel- und Logarithmengesetze
    expect(partsAvailable(courseById(FRACTIONS)!.course, 1).map((p) => p.id)).toEqual(['zahlenbrueche', 'doppelbrueche', 'potenzgesetze', 'wurzelgesetze', 'logarithmengesetze'])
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
    // aus „Funktionen“
    const all = mathe.areas.flatMap((a) => a.courses)
    expect(all).toHaveLength(29)
    const byArea = Object.fromEntries(mathe.areas.map((a) => [a.id, a.courses.filter(isCourseAvailable).map((c) => c.id)]))
    expect(byArea).toEqual({
      'mathe-grundlagen': [],
      grundlagen: ['brueche', 'umstellen'],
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
      // „Bis dahin in Terme umformen“: der genannte Ort ist ein spielbares Thema
      if (course.meanwhile) expect(playable.some((title) => course.meanwhile!.includes(title)), course.id).toBe(true)
    }
    expect(courseById('potenzen-wurzeln')?.course.meanwhile).toBe('Bis dahin in Terme umformen')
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
    for (const course of sourced) {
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
