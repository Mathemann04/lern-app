import { describe, expect, it } from 'vitest'
import { mockExamFor, pickMockIdFor } from '../exam/bySubject.ts'
import { totalPoints, truthOf } from '../exam/grade.ts'
import { blockHints, gradeMock, mockMax } from '../exam/mock.ts'
import type { ExamTask } from '../exam/types.ts'
import { createRng } from '../random/rng.ts'
import { mathExamTask } from './index.ts'
import { MAX_FORM_LENGTH } from '../../state/mockExam.ts'
import { MATH_AN_MOCK, MATH_LA_MOCK, MATH_MOCKS, mathMockExam, mathMockForms, pickMathMockId } from './mock.ts'

// Probeklausur „Nur lineare Algebra“ (M13 Schritt 2)

const IDS = Array.from({ length: 40 }, (_, i) => 1 + i * 2477)
const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, t]) => [id, t.option.id]))

describe('Probeklausur „Nur lineare Algebra“', () => {
  it('geschriebene Nummern behalten ihre Aufgaben (seit 8b-5 sucht die Wahl anders, für diese Klausur mit demselben Ergebnis)', () => {
    expect(mathMockExam(MATH_LA_MOCK, 1).tasks.map((t) => t.seed)).toEqual([688729, 891091, 335702, 384792, 963746, 642067])
  })

  it('sechs Aufgaben in der Reihenfolge der Bausteine, genau 50 Punkte, 45 Minuten', () => {
    expect(MATH_LA_MOCK).toEqual({ key: 'mathe-la', minutes: 45, points: 50, blocks: [8, 9, 10, 11, 12, 13] })
    for (const id of IDS) {
      const exam = mathMockExam(MATH_LA_MOCK, id)
      expect(exam.id).toBe(id)
      expect(exam.minutes).toBe(45)
      expect(exam.tasks.map((t) => t.no)).toEqual([1, 2, 3, 4, 5, 6])
      expect(exam.tasks.map((t) => t.block)).toEqual([8, 9, 10, 11, 12, 13])
      expect(mockMax(exam), `Nr. ${id}`).toBe(50)
    }
  })

  it('dieselbe Nummer ergibt dieselbe Klausur, aus den Startwerten wie bei „Klausuraufgabe üben“', () => {
    for (const id of IDS.slice(0, 8)) {
      const exam = mathMockExam(MATH_LA_MOCK, id)
      // ohne Zwischenspeicher neu gebaut: über einen anderen Weg (bySubject) kommt dieselbe Klausur
      expect(mockExamFor('mathe-la', id)).toBe(exam)
      for (const t of exam.tasks) {
        const again = mathExamTask(t.block, t.seed)!
        expect(again.form).toBe(t.task.form)
        expect(totalPoints(again)).toBe(totalPoints(t.task))
      }
    }
    expect(mockExamFor('mathe-xy', 1)).toBeNull()
    expect(mockExamFor('chemie', 1)?.tasks.map((t) => t.block)).toEqual([1, 2, 3, 4, 5])
  })

  it('alles richtig ergibt alle 50 Punkte, nichts beantwortet keine; „Das solltest du üben“ nach verlorenen Punkten', () => {
    for (const id of IDS.slice(0, 10)) {
      const exam = mathMockExam(MATH_LA_MOCK, id)
      const all = Object.fromEntries(exam.tasks.map((t) => [String(t.no), truthAnswers(t.task)]))
      const full = gradeMock(exam, all)
      expect(full.points, `Nr. ${id}`).toBe(50)
      expect(blockHints(full)).toEqual([])
      const none = gradeMock(exam, {})
      expect(none.points).toBe(0)
      const hints = blockHints(none)
      expect(hints).toHaveLength(3)
      // die meisten verlorenen Punkte zuerst, je Baustein die ganze Aufgabe
      expect(hints[0].lost).toBe(Math.max(...exam.tasks.map((t) => totalPoints(t.task))))
      expect(hints.every((h, i) => i === 0 || hints[i - 1].lost >= h.lost)).toBe(true)
      // nur Aufgabe 2 (Vektoren) offen: nur dieser Baustein
      const withoutVectors = gradeMock(exam, { ...all, '2': {} })
      expect(blockHints(withoutVectors)).toEqual([{ block: 9, lost: totalPoints(exam.tasks[1].task) }])
    }
  })

  it('neue Nummer meidet die Formen der letzten drei Probeklausuren und keine schon geschriebene', () => {
    const rng = createRng('pick-test')
    const recent = [11, 22, 33, 44]
    const id = pickMathMockId(MATH_LA_MOCK, recent, () => rng.next())
    expect(recent).not.toContain(id)
    expect(id).toBeGreaterThanOrEqual(1)
    expect(id).toBeLessThanOrEqual(99_999)
    expect(MATH_MOCKS.map((m) => m.key)).toEqual(['mathe-la', 'mathe-an'])
    expect(Number.isInteger(pickMockIdFor('mathe-la', []))).toBe(true)
  })
})

// Probeklausur „Nur Analysis“ (M13 Schritt 8b-5): alle sieben Bausteine der Analysis, 45 Minuten, genau 50 Punkte
describe('Probeklausur „Nur Analysis“', () => {
  const AN_IDS = Array.from({ length: 24 }, (_, i) => 1 + i * 4111)

  it('sieben Aufgaben in der Reihenfolge der Bausteine, genau 50 Punkte, 45 Minuten, jede in der Spanne ihres Bausteins', () => {
    expect(MATH_AN_MOCK).toMatchObject({ key: 'mathe-an', minutes: 45, points: 50, blocks: [1, 2, 3, 4, 5, 6, 7] })
    for (const id of AN_IDS) {
      const exam = mathMockExam(MATH_AN_MOCK, id)
      expect(exam.minutes).toBe(45)
      expect(exam.tasks.map((t) => t.no)).toEqual([1, 2, 3, 4, 5, 6, 7])
      expect(exam.tasks.map((t) => t.block)).toEqual([1, 2, 3, 4, 5, 6, 7])
      expect(mockMax(exam), `Nr. ${id}`).toBe(50)
      // dieselbe Aufgabe wie bei „Klausuraufgabe üben“ mit demselben Startwert
      for (const t of exam.tasks) expect(mathExamTask(t.block, t.seed)!.form).toBe(t.task.form)
    }
    expect(mathMockExam(MATH_AN_MOCK, 1).tasks.map((t) => t.seed)).toEqual([142015, 576866, 447049, 709067, 603562, 421286, 673353])
    expect(mockExamFor('mathe-an', AN_IDS[3])).toBe(mathMockExam(MATH_AN_MOCK, AN_IDS[3]))
  })

  it('die Wahl verteilt das Kürzen auf alle Bausteine: große Kurvendiskussionen und zwei Grenzwerte kommen weiter vor', () => {
    const pointsOf = (block: number) => AN_IDS.map((id) => totalPoints(mathMockExam(MATH_AN_MOCK, id).tasks[block - 1].task))
    // ohne Zufall unter den passenden Wahlen hätten die letzten Bausteine fast immer ihre kleinsten Aufgaben
    for (const block of [1, 2, 3, 4, 5, 6, 7]) expect(new Set(pointsOf(block)).size, `Baustein ${block}`).toBeGreaterThan(1)
    const disc = pointsOf(6)
    expect(disc.reduce((a, b) => a + b, 0) / disc.length).toBeGreaterThanOrEqual(12)
    expect(Math.max(...disc)).toBeGreaterThanOrEqual(15)
    expect(Math.max(...pointsOf(7))).toBeGreaterThanOrEqual(6)
  })

  it('alles richtig ergibt alle 50 Punkte, nichts beantwortet keine; „Das solltest du üben“ nach verlorenen Punkten', () => {
    for (const id of AN_IDS.slice(0, 6)) {
      const exam = mathMockExam(MATH_AN_MOCK, id)
      const all = Object.fromEntries(exam.tasks.map((t) => [String(t.no), truthAnswers(t.task)]))
      const full = gradeMock(exam, all)
      expect(full.points, `Nr. ${id}`).toBe(50)
      expect(blockHints(full)).toEqual([])
      expect(gradeMock(exam, {}).points).toBe(0)
      // nur die Kurvendiskussion offen: nur dieser Baustein
      expect(blockHints(gradeMock(exam, { ...all, '6': {} }))).toEqual([{ block: 6, lost: totalPoints(exam.tasks[5].task) }])
    }
  })

  it('grobe Formen für den Verlauf: eine je Aufgabe, kurz genug zum Speichern; gespeicherte ersparen das Neubauen', () => {
    for (const spec of MATH_MOCKS) {
      for (const id of AN_IDS.slice(0, 8)) {
        const forms = mathMockForms(mathMockExam(spec, id))
        expect(forms).toHaveLength(spec.blocks.length)
        for (const f of forms) expect(f.length, f).toBeLessThanOrEqual(MAX_FORM_LENGTH)
      }
    }
    // mit gespeicherten Formen dasselbe Ergebnis wie mit neu gebauten
    const known = new Map([11, 22, 33].map((id) => [id, mathMockForms(mathMockExam(MATH_AN_MOCK, id))] as const))
    const a = createRng('pick-an')
    const b = createRng('pick-an')
    expect(pickMathMockId(MATH_AN_MOCK, [11, 22, 33], () => a.next(), 6, known)).toBe(pickMathMockId(MATH_AN_MOCK, [11, 22, 33], () => b.next()))
    // gespeicherte Formen werden genommen: Passt keine, nimmt sie gleich die erste Nummer nach dem Startwert
    const c = createRng('pick-known')
    const d = createRng('pick-known')
    d.next()
    const first = 1 + Math.floor(d.next() * 99_999)
    expect(pickMathMockId(MATH_AN_MOCK, [5, 6, 7], () => c.next(), 6, new Map([5, 6, 7].map((id) => [id, ['keine-form']] as const)))).toBe(first)
  })
})
