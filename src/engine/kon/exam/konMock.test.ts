import { describe, expect, it } from 'vitest'
import { mockExamFor, mockFormsFor, pickMockIdFor } from '../../exam/bySubject.ts'
import { gradeExam, itemsOf, openAnswer, sequenceAnswer, truthOf, withAnswer } from '../../exam/grade.ts'
import { answersOf, gradeMock, mockMax } from '../../exam/mock.ts'
import type { ExamAnswers, ExamTask } from '../../exam/types.ts'
import { DIN_PROCESSES } from '../din8580.ts'
import { KON_EXAM_TASKS } from './index.ts'
import { KON_FV_MOCK, KON_MOCKS, konMockExam, konMockForms, pickKonMockId, sheetTells } from './mock.ts'

// Probeklausur „Teil Fertigungsverfahren“ (M15 Schritt 9): Aufbau, Punkte, keine Aufgabe beantwortet eine andere, Abwechslung

const IDS = Array.from({ length: 200 }, (_, i) => i + 1)
const EXAMS = IDS.map((id) => ({ id, exam: konMockExam(KON_FV_MOCK, id) }))
const taskOf = (exam: (typeof EXAMS)[number]['exam'], block: number): ExamTask => exam.tasks.find((t) => t.block === block)!.task
const has = (task: ExamTask, id: RegExp) => itemsOf(task).some((x) => id.test(x.id))
const right = (task: ExamTask, id: string) => {
  const { build } = truthOf(task).get(id)!
  return build.options.find((o) => o.id === build.correct)!.content
}
// was vor der Abgabe zu lesen ist
const readable = (task: ExamTask) =>
  [
    task.intro, task.note,
    ...task.parts.flatMap((p) => [
      p.prompt,
      ...p.items.flatMap((x) => {
        const { build } = truthOf(task).get(x.id)!
        return [x.question, ...(build.open || build.sequence ? [] : build.options.map((o) => o.content))]
      }),
    ]),
  ].join(' ')

function answerAll(task: ExamTask): ExamAnswers {
  let answers: ExamAnswers = {}
  for (const [id, { build }] of truthOf(task))
    answers = withAnswer(task, answers, id, build.open ? openAnswer(build.open.keys.map((k) => k.id)) : build.sequence ? sequenceAnswer(build.sequence.order) : build.correct)
  return answers
}

describe('Probeklausur Konstruktion 1, Teil Fertigungsverfahren', () => {
  it('sechs Aufgaben in der Reihenfolge des Bauplans, 45 Minuten, immer 45 Punkte; gleiche Nummer, gleiche Klausur', () => {
    for (const { id, exam } of EXAMS) {
      expect(exam.tasks.map((t) => t.block), `${id}`).toEqual([1, 2, 3, 4, 5, 6])
      expect(exam.tasks.map((t) => t.no), `${id}`).toEqual([1, 2, 3, 4, 5, 6])
      expect(exam.minutes).toBe(45)
      expect(mockMax(exam), `${id}`).toBe(KON_FV_MOCK.points)
      for (const t of exam.tasks) expect(KON_EXAM_TASKS[t.block](t.seed).form, `${id} ${t.block}`).toBe(t.task.form)
    }
    expect(mockExamFor('konstruktion-fv', 7)?.tasks.map((t) => t.seed)).toEqual(EXAMS[6].exam.tasks.map((t) => t.seed))
    expect(mockExamFor('konstruktion-xy', 7)).toBeNull()
  })

  it('alles richtig gibt alle Punkte, ein leeres Blatt keine', () => {
    for (const { id, exam } of EXAMS.slice(0, 60)) {
      const answers = Object.fromEntries(exam.tasks.map((t) => [String(t.no), answerAll(t.task)]))
      expect(gradeMock(exam, answers).points, `${id}`).toBe(45)
      expect(gradeMock(exam, {}).points, `${id}`).toBe(0)
      for (const t of exam.tasks) expect(gradeExam(t.task, answersOf(answers, t)).points).toBe(gradeExam(t.task, answersOf(answers, t)).max)
    }
  })

  it('mindestens eine Antwort je Klausur schreibt man selbst (Zwischenseite zum Abhaken)', () => {
    for (const { id, exam } of EXAMS) expect(exam.tasks.some((t) => [...truthOf(t.task).values()].some((x) => x.build.open)), `${id}`).toBe(true)
  })
})

describe('Keine Aufgabe beantwortet eine andere', () => {
  it('Antwortlisten zweier Aufgaben verraten nichts durch Vergleichen', () => {
    for (const { id, exam } of EXAMS) {
      const lists = exam.tasks.flatMap((t) =>
        [...truthOf(t.task)].flatMap(([item, { build }]) => (build.open || build.sequence ? [] : [{ no: t.no, item, right: right(t.task, item), all: build.options.map((o) => o.content) }])),
      )
      for (const a of lists)
        for (const b of lists) {
          if (a.no === b.no || a.right.length < 8 || /^(Stelle|Bild) \d/.test(a.right)) continue
          expect(a.all.filter((x) => b.all.includes(x)), `${id}: Aufgabe ${a.no} ${a.item} und Aufgabe ${b.no} ${b.item}`).not.toEqual([a.right])
        }
    }
  })

  it('DIN 8580 neben „Umformen“: keine Hauptgruppen nennen, kein Umformverfahren, das in Aufgabe 6 beim Namen steht', () => {
    let [asked, groups] = [0, 0]
    // erstes Wort des Verfahrens ohne Endung, wie es auch anders gebeugt vorkommt („Walzen von Blech“ → „walz“)
    const stems = DIN_PROCESSES.filter((p) => p.main === 'umformen').map((p) => ({ name: p.name, stem: /(schmied|walz|fließpress|stauch|tiefzieh|drahtzieh|kragenzieh|streckzieh|abkant|rohr|verdreh)/i.exec(p.name)![1].toLowerCase() }))
    for (const { id, exam } of EXAMS) {
      const [one, six] = [taskOf(exam, 1), taskOf(exam, 6)]
      expect(has(one, /-din-nennen$/), `${id}`).toBe(false)
      if (!has(one, /-din-/)) continue
      asked++
      const questions = itemsOf(one).filter((x) => x.id.includes('-din-')).map((x) => x.question)
      for (const { name, stem } of stems) if (questions.some((q) => q.startsWith(`${name}:`))) expect(readable(six).toLowerCase(), `${id}: ${name}`).not.toContain(stem)
      if (one.parts.some((p) => p.prompt.includes('Hauptgruppe „Umformen“ weiter'))) {
        groups++
        expect(has(six, /^c-spannung/), `${id}`).toBe(false)
      }
    }
    expect(asked).toBeGreaterThan(20)
    expect(groups).toBeGreaterThan(5)
  })

  it('„Nenne drei Anlässe“ steht nie neben einer geänderten Stückzahl in Aufgabe 2', () => {
    const open = EXAMS.filter(({ exam }) => has(taskOf(exam, 1), /^b-anlaesse$/))
    expect(open.length).toBeGreaterThan(40)
    for (const { id, exam } of open) expect(has(taskOf(exam, 2), /^b-zweite$/), `${id}`).toBe(false)
  })

  it('Die Grenzstückzahl rechnet nur Aufgabe 2, und kein Text dort begründet die Kosten in Aufgabe 5', () => {
    let reasons = 0
    for (const { id, exam } of EXAMS) {
      const [two, five] = [taskOf(exam, 2), taskOf(exam, 5)]
      expect(has(five, /^b-(grenze|entscheiden)$/), `${id}`).toBe(false)
      if (!has(five, /^b-stueck$/)) continue
      reasons++
      expect(readable(two), `${id}`).not.toMatch(/verteil|nur einmal/)
    }
    expect(reasons).toBeGreaterThan(10)
  })

  it('Speiser: Neben der Skizze der Sandform nennt Aufgabe 3 ihn nicht, neben Fragen zur Speisung Aufgabe 4 nicht', () => {
    let [sketches, feeding] = [0, 0]
    for (const { id, exam } of EXAMS) {
      const [three, four] = [taskOf(exam, 3), taskOf(exam, 4)]
      if (has(four, /^b-skizze$/)) {
        sketches++
        expect(readable(three), `${id}`).not.toMatch(/Speiser|Einguss/)
      }
      if (has(three, /^b-(speisung|phasen)$/)) {
        feeding++
        expect(readable(four), `${id}`).not.toMatch(/Speiser/)
      }
    }
    expect(sketches).toBeGreaterThan(10)
    expect(feeding).toBeGreaterThan(40)
  })

  it('Kaltlauf und das gleiche Bauteil: Aufgabe 4 sagt weder die Ursache noch den Werkstoff', () => {
    let cold = 0
    for (const { id, exam } of EXAMS) {
      const [three, four] = [taskOf(exam, 3), taskOf(exam, 4)]
      if (has(three, /^b-fehler-name$/) && right(three, 'b-fehler-name') === 'Kaltlauf') {
        cold++
        expect(readable(four), `${id}`).not.toMatch(/erstarrt die Schmelze, bevor/)
      }
      if (!has(three, /^a-werkstoff$/) || !has(four, /^d-wahl$/)) continue
      const [a, b] = [three.parts[0].prompt.toLowerCase(), four.parts.at(-1)!.prompt.toLowerCase()]
      for (const part of ['motorsäge', 'getriebe', 'felge', 'turbine', 'ständer', 'bett']) expect(a.includes(part) && b.includes(part), `${id}: ${part}`).toBe(false)
    }
    expect(cold).toBeGreaterThan(3)
  })

  it('Kernverfahren nennen: Aufgabe 5 erzählt nicht vom Verkleben von Sand', () => {
    const open = EXAMS.filter(({ exam }) => has(taskOf(exam, 4), /-kerne$/))
    expect(open.length).toBeGreaterThan(20)
    for (const { id, exam } of open) expect(readable(taskOf(exam, 5)), `${id}`).not.toMatch(/Sand|Kern/)
  })

  it('sheetTells gilt in beiden Richtungen', () => {
    const [one, six] = [Array.from({ length: 300 }, (_, i) => KON_EXAM_TASKS[1](i + 1)).find((t) => has(t, /-din-nennen$/))!, KON_EXAM_TASKS[6](1)]
    expect(sheetTells(1, one, 6, six)).toBe(true)
    expect(sheetTells(6, six, 1, one)).toBe(true)
  })
})

describe('Abwechslung', () => {
  it('jede Art von Teil, die es einzeln gibt, kommt auch in der Probeklausur vor (außer den ausgeschlossenen)', () => {
    const kinds = (tasks: readonly ExamTask[]) => new Set(tasks.flatMap((t) => itemsOf(t).map((x) => x.id.replace(/\d+$/, ''))))
    for (const no of KON_FV_MOCK.blocks) {
      const inMock = kinds(EXAMS.map(({ exam }) => taskOf(exam, no)))
      const missing = [...kinds(Array.from({ length: 300 }, (_, i) => KON_EXAM_TASKS[no](i + 1)))].filter((k) => !inMock.has(k))
      expect(missing.filter((k) => !/-din-nennen$|^b-(grenze|entscheiden)$/.test(k)), `Aufgabe ${no}`).toEqual([])
    }
  })

  it('eine neue Nummer meidet die letzten Klausuren, auch mit gespeicherten Formen', () => {
    const recent = [11, 12, 13]
    const used = new Set(recent.flatMap((id) => konMockForms(konMockExam(KON_FV_MOCK, id))))
    const known = new Map(recent.map((id) => [id, konMockForms(konMockExam(KON_FV_MOCK, id))]))
    let [picked, plain, seed] = [0, 0, 7]
    const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)
    const overlap = (id: number) => konMockForms(konMockExam(KON_FV_MOCK, id)).filter((f) => used.has(f)).length
    for (let i = 0; i < 30; i++) {
      const id = pickKonMockId(KON_FV_MOCK, recent, random, 6, known)
      expect(recent).not.toContain(id)
      picked += overlap(id)
      plain += overlap(1 + Math.floor(random() * 99_999))
    }
    expect(picked).toBeLessThan(plain)
    const id = pickMockIdFor('konstruktion-fv', recent)
    expect(id).toBeGreaterThan(0)
    expect(mockFormsFor('konstruktion-fv', konMockExam(KON_FV_MOCK, id))).toHaveLength(6)
  })

  it('jede Probeklausur hat einen eigenen Schlüssel', () => {
    expect(new Set(KON_MOCKS.map((m) => m.key)).size).toBe(KON_MOCKS.length)
  })
})
