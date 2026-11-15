import { describe, expect, it } from 'vitest'
import { mockExamFor, pickMockIdFor } from '../exam/bySubject.ts'
import { totalPoints, truthOf } from '../exam/grade.ts'
import { blockHints, gradeMock, mockMax } from '../exam/mock.ts'
import type { ExamTask } from '../exam/types.ts'
import { createRng } from '../random/rng.ts'
import { mathExamTask } from './index.ts'
import { MATH_LA_MOCK, MATH_MOCKS, mathMockExam, pickMathMockId } from './mock.ts'

// Probeklausur „Nur lineare Algebra“ (M13 Schritt 2)

const IDS = Array.from({ length: 40 }, (_, i) => 1 + i * 2477)
const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, t]) => [id, t.option.id]))

describe('Probeklausur „Nur lineare Algebra“', () => {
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
    expect(MATH_MOCKS.map((m) => m.key)).toEqual(['mathe-la'])
    expect(Number.isInteger(pickMockIdFor('mathe-la', []))).toBe(true)
  })
})
