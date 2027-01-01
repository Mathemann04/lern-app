import { describe, expect, it } from 'vitest'
import { CHEM_MOCK } from '../engine/chem/exam/mock.ts'
import type { MockRecord } from '../state/mockExam.ts'
import { subjectById } from './catalog.ts'
import { type ExamAttempt, CONFIDENCE_LABEL, confidenceOf, examAttempts, examTasksOf, mockSummary, mockTaskOrder, pointsText, practiceSelection, topicsLabel, topicsSelection } from './examOverview.ts'

// Klausur-Überblick (S11): wie sicher je Klausuraufgabe, letzte und beste Probeklausur

const chemie = subjectById('chemie')!
const attempt = (points: number, max: number, at: number): ExamAttempt => ({ points, max, at, mock: false })
const mock = (at: number, tasks: number[], subject = 'chemie'): MockRecord => ({
  subject,
  id: at,
  at,
  points: tasks.reduce((a, b) => a + b, 0),
  max: 50,
  tasks,
  timed: true,
  minutes: 40,
  timeUp: false,
})

describe('Klausuraufgaben im Katalog', () => {
  it('nennt die Klausuraufgaben nach Nummer, in der Reihenfolge der Probeklausur der Engine', () => {
    expect(examTasksOf(chemie).map((t) => t.task)).toEqual([1, 2, 3, 4, 5])
    expect(mockTaskOrder(chemie)).toEqual([...CHEM_MOCK.tasks])
    expect(examTasksOf(chemie).reduce((sum, t) => sum + t.points, 0)).toBe(CHEM_MOCK.points)
    // Mathe (M13): alle 13 Bausteine der Klausur, seit Schritt 8b-3 alle mit Klausuraufgabe
    const mathe = examTasksOf(subjectById('mathe')!)
    expect(mathe.map((t) => t.task)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])
    expect(mathe.filter((t) => t.ready).map((t) => t.task)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])
    expect(mathe[5].pointsText).toBe('11–16 Punkte')
    expect(mathe[12].pointsText).toBe('5–8 Punkte')
    expect(mathe[6].pointsText).toBe('3–7 Punkte')
    expect(mathe[1].count).toBe('in 13 von 16 Klausuren')
  })

  it('Werkstoffkunde (M5 Schritt 3c): 17 Klausuraufgaben, 9 und seit 4c 3 fertig, ohne Häufigkeit, offene Punkte, „Themen üben“ mischt passend', () => {
    const wk = subjectById('werkstoffkunde')!
    const rows = examTasksOf(wk)
    expect(rows.map((t) => t.task)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1))
    expect(rows.filter((t) => t.ready).map((t) => t.task)).toEqual([3, 9])
    expect(rows.every((t) => t.count === undefined)).toBe(true)
    expect(rows[8].pointsText).toBe('12 Punkte')
    expect(rows[16].pointsText).toBe('Punkte offen')
    const sel = topicsSelection(wk, rows[8].topics!)!
    expect(sel.level).toBe(3)
    expect(sel.skipCourses).toContain('wk-gruppen')
    expect(sel.skipCourses).not.toContain('wk-zustandsdiagramme')
    expect(sel.skipCourses).not.toContain('wk-hebelgesetz')
    const zustand = sel.skipParts.find((p) => p.course === 'wk-zustandsdiagramme')!
    expect(zustand.skip).toContain('begriffe')
    expect(zustand.skip).not.toContain('typen')
    expect(sel.skipParts.find((p) => p.course === 'wk-hebelgesetz')!.skip).toContain('prozent')
    // Aufgabe 1: alle Unterthemen der Werkstoffgruppen und seit Schritt 5a-1 die Gruppen von Eigenschaften, kein Thema der
    // Zustandsdiagramme
    const first = topicsSelection(wk, rows[0].topics!)!
    expect(first.skipParts).toEqual([
      { course: 'wk-gruppen', skip: [] },
      { course: 'wk-eigenschaften', skip: ['dichte', 'ausdehnung', 'elektrisch', 'waerme'] },
    ])
    expect(first.skipCourses).toContain('wk-hebelgesetz')
    // Aufgabe 2 (noch nicht fertig): „Themen üben“ übt die Kennwerte ohne die Gruppen von Eigenschaften
    const second = topicsSelection(wk, rows[1].topics!)!
    expect(second.skipParts).toEqual([{ course: 'wk-eigenschaften', skip: ['gruppen'] }])
    expect(second.skipCourses).toContain('wk-gruppen')
    expect(topicsSelection(wk, [{ course: 'wk-haerte', parts: [] }])).toBeNull()
    // Aufgabe 3 (seit Schritt 4c spielbar) übt die Unterthemen des Zugversuchs, aus denen sie besteht
    expect(rows[2].ready).toBe(true)
    const zug = topicsSelection(wk, rows[2].topics!)!.skipParts
    expect(zug.map((p) => p.course)).toEqual(['wk-zugversuch'])
    expect(zug[0].skip).not.toContain('kennwerte')
    expect(zug[0].skip).not.toContain('proben')
    expect(zug[0].skip).toContain('maschine')
  })

  it('Konstruktion 1 (M15 Schritte 4 bis 9): 12 Klausuraufgaben, elf fertig, „Themen üben“ mischt nur das passende Thema', () => {
    const kon = subjectById('konstruktion')!
    const rows = examTasksOf(kon)
    expect(rows.map((t) => t.task)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1))
    expect(rows.filter((t) => t.ready).map((t) => t.task)).toEqual([1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12])
    expect(rows.every((t) => t.count === undefined)).toBe(true)
    expect(rows[0].pointsText).toBe('11 Punkte')
    // Kostenvergleich: Abschreibung über der Zeit ist nicht dabei, das Thema Produktion auch nicht
    const costs = topicsSelection(kon, rows[1].topics!)!
    expect(costs.level).toBe(3)
    expect(costs.skipParts).toEqual([{ course: 'kon-kosten', skip: ['abschreibung'] }])
    expect(costs.skipCourses).toContain('kon-produktion')
    expect(costs.skipCourses).not.toContain('kon-kosten')
    expect(topicsSelection(kon, rows[11].topics!)!.skipParts).toEqual([{ course: 'kon-montage', skip: [] }])
    // Blechteil: Biegen und die Gestaltung von Umformteilen
    const sheet = topicsSelection(kon, rows[8].topics!)!
    expect(sheet.skipParts).toEqual([{ course: 'kon-biegen', skip: [] }, { course: 'kon-umformteile', skip: [] }])
    expect(sheet.skipCourses).not.toContain('kon-biegen')
    expect(sheet.skipCourses).toContain('kon-spanteile')
    // Produktion mit der Einteilung nach DIN 8580, Grundsätze des Gestaltens
    expect(topicsSelection(kon, rows[0].topics!)!.skipParts).toEqual([{ course: 'kon-produktion', skip: [] }, { course: 'kon-din8580', skip: [] }])
    expect(topicsSelection(kon, rows[6].topics!)!.skipParts).toEqual([{ course: 'kon-grundsaetze', skip: [] }])
    // Umformen: nur die Grundlagen, Biegen gehört zu Aufgabe 9
    const forming = topicsSelection(kon, rows[5].topics!)!
    expect(forming.skipParts).toEqual([{ course: 'kon-umformgrundlagen', skip: [] }])
    expect(forming.skipCourses).toContain('kon-biegen')
    // Additive Fertigung: Verfahren und die Gestaltung der gedruckten Teile
    expect(topicsSelection(kon, rows[4].topics!)!.skipParts).toEqual([{ course: 'kon-additiv', skip: [] }, { course: 'kon-druckteile', skip: [] }])
    // Schweißen und Löten
    expect(topicsSelection(kon, rows[10].topics!)!.skipParts).toEqual([{ course: 'kon-schweissteile', skip: [] }, { course: 'kon-loeten', skip: [] }])
  })

  it('Technische Mechanik 1 (M11 Schritt 4a): neun Klausuraufgaben, zwei fertig, mit Übungsblatt statt Häufigkeit', () => {
    const mech = subjectById('mechanik')!
    const rows = examTasksOf(mech)
    expect(rows.map((t) => t.task)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(rows.filter((t) => t.ready).map((t) => t.task)).toEqual([3, 4])
    expect(rows[2].count).toBe('wie Übungsblatt 11 und 12')
    expect(rows[2].pointsText).toBe('10 Punkte')
    // Lagerreaktionen: alle Bausteine aus einem Teil; mehrteilig: nur die beiden Bausteine mit Gelenk
    const single = practiceSelection(mech, rows[2].practice!)!
    expect(single.skip).toContain('mehrteilig')
    expect(single.skip).not.toContain('rahmen')
    const multi = practiceSelection(mech, rows[3].practice!)!
    expect(multi.course).toBe('tm-lager')
    expect(multi.skip).toContain('einzelkraft')
    expect(multi.skip).not.toContain('bestimmt')
    expect(multi.skip).not.toContain('mehrteilig')
  })

  it('„Bausteine üben" kreuzt genau die passenden Bausteine an (alle übrigen nicht)', () => {
    const mathe = subjectById('mathe')!
    // Klausuraufgabe 8 (Inverse einer 3×3-Matrix): im Thema Matrizen (seit M14 Schritt 2) nur „Inverse Matrix“
    const sel = practiceSelection(mathe, { course: 'matrizen', parts: ['inverse'] })!
    expect(sel.course).toBe('matrizen')
    expect(sel.skip).not.toContain('inverse')
    expect(sel.skip).toEqual(['matrix', 'matgleichung'])
    expect(practiceSelection(mathe, { course: 'geraden', parts: [] })!.skip).toEqual([])
    // Klausuraufgabe 13 übt seit M14 Schritt 2 das Thema Determinanten mit allem, Aufgabe 10 drei der vier Bausteine der
    // Linearen Gleichungssysteme
    const byTask = (task: number) => mathe.examBlocks!.blocks.find((b) => b.task === task)!.practice!
    expect(practiceSelection(mathe, byTask(13))).toEqual({ course: 'determinanten', skip: [] })
    expect(practiceSelection(mathe, byTask(10))).toEqual({ course: 'gleichungssysteme', skip: ['einsetzen'] })
    expect(practiceSelection(mathe, byTask(12))).toEqual({ course: 'matrizen', skip: [] })
    // jeder Baustein im Katalog der Klausur gehört zu seiner Tätigkeit
    for (const block of mathe.examBlocks!.blocks) {
      if (!block.practice) continue
      const course = mathe.areas.flatMap((a) => a.courses).find((c) => c.id === block.practice!.course)!
      for (const part of block.practice.parts) expect(course.parts?.map((p) => p.id), `${block.title}: ${part}`).toContain(part)
    }
  })

  it('„Bausteine üben" bei Klausuraufgabe 7 mischt Grenzwerte von Funktionen und die Regel von L’Hospital auf Stufe 4 (M14 Schritt 3)', () => {
    const mathe = subjectById('mathe')!
    const row = examTasksOf(mathe).find((t) => t.task === 7)!
    expect(row.practice).toBeNull()
    const sel = topicsSelection(mathe, row.topics!)!
    expect(sel.level).toBe(4)
    expect(sel.skipParts).toEqual([
      { course: 'grenzwerte', skip: [] },
      { course: 'hospital', skip: [] },
    ])
    // alle übrigen spielbaren Themen von Mathe sind abgewählt
    expect(sel.skipCourses).not.toContain('grenzwerte')
    expect(sel.skipCourses).not.toContain('hospital')
    for (const id of ['einseitig', 'ableiten', 'untersuchen', 'matrizen']) expect(sel.skipCourses).toContain(id)
    expect(topicsLabel(mathe)).toBe('Bausteine üben')
    expect(topicsLabel(subjectById('werkstoffkunde')!)).toBe('Themen üben')
  })
})

describe('Wie sicher', () => {
  it('ohne Versuch: noch nicht geübt', () => {
    expect(confidenceOf([])).toEqual({ level: 'new', share: null, last: null })
    expect(CONFIDENCE_LABEL.new).toBe('noch nicht geübt')
  })

  it('stuft nach dem Anteil der Punkte in den letzten drei Versuchen', () => {
    expect(confidenceOf([attempt(3, 8, 1)]).level).toBe('unsure')
    // genau 50 % und knapp darunter
    expect(confidenceOf([attempt(4, 8, 1)]).level).toBe('almost')
    expect(confidenceOf([attempt(3.5, 8, 1)]).level).toBe('unsure')
    // genau 80 % und knapp darunter
    expect(confidenceOf([attempt(8, 10, 1)]).level).toBe('sure')
    expect(confidenceOf([attempt(7.5, 10, 1)]).level).toBe('almost')
    expect(confidenceOf([attempt(14, 14, 1)])).toMatchObject({ level: 'sure', share: 1 })
  })

  it('nimmt nur die drei neuesten Versuche, der neueste ist „zuletzt"', () => {
    const attempts = [attempt(0, 8, 1), attempt(0, 8, 2), attempt(8, 8, 5), attempt(8, 8, 4), attempt(6, 8, 3)]
    const result = confidenceOf(attempts)
    expect(result.share).toBeCloseTo(22 / 24)
    expect(result.level).toBe('sure')
    expect(result.last).toEqual(attempt(8, 8, 5))
  })
})

describe('Versuche einer Klausuraufgabe', () => {
  it('nimmt Übungen und die Punkte der Aufgabe in Probeklausuren, die neuesten zuerst', () => {
    const practice = [
      { subject: 'chemie', task: 4, points: 7, max: 14, at: 30 },
      { subject: 'chemie', task: 3, points: 12, max: 12, at: 40 },
      { subject: 'mathe', task: 4, points: 14, max: 14, at: 50 },
    ]
    const history = [mock(20, [8, 6, 12, 10, 10]), mock(10, [1, 2, 3, 4, 5]), mock(60, [8, 6, 12], 'chemie'), mock(5, [0, 0, 0, 14, 0], 'physik')]
    const attempts = examAttempts(chemie, 4, practice, history)
    // die Probeklausur mit unpassender Zahl von Aufgaben zählt nicht
    expect(attempts).toEqual([
      { points: 7, max: 14, at: 30, mock: false },
      { points: 10, max: 14, at: 20, mock: true },
      { points: 4, max: 14, at: 10, mock: true },
    ])
    expect(confidenceOf(attempts).level).toBe('almost')
    expect(examAttempts(chemie, 1, practice, history).map((a) => a.points)).toEqual([8, 1])
    expect(examAttempts(chemie, 9, practice, history)).toEqual([])
  })
})

describe('Versuche eines Mathe-Bausteins (M13 Schritt 2)', () => {
  it('nimmt aus „Nur lineare Algebra“ die Punkte und höchsten Punkte des Bausteins', () => {
    const mathe = subjectById('mathe')!
    const la = (at: number, tasks: number[], blocks?: number[], maxes?: number[]): MockRecord => ({ ...mock(at, tasks, 'mathe-la'), ...(blocks ? { blocks, maxes } : {}) })
    const history = [
      la(20, [6, 9, 7, 8, 10, 6], [8, 9, 10, 11, 12, 13], [7, 11.5, 9, 9.5, 10, 6]),
      la(10, [1, 2, 3, 4, 5, 6], [8, 9, 10, 11, 12, 13], [6, 9, 8, 8, 12, 7]),
      // ohne Bausteine (unlesbar gespeichert): zählt nicht
      la(5, [7, 7, 7, 7, 7, 7]),
      mock(30, [8, 6, 12, 10, 10]),
    ]
    expect(examAttempts(mathe, 10, [], history)).toEqual([
      { points: 7, max: 9, at: 20, mock: true },
      { points: 3, max: 8, at: 10, mock: true },
    ])
    expect(examAttempts(mathe, 4, [], history)).toEqual([])
    const summary = mockSummary(mathe, history)
    expect([summary.last?.at, summary.count]).toEqual([20, 3])
    expect(mockSummary(mathe, history, 'mathe-xy').count).toBe(0)
  })
})

describe('Probeklausuren', () => {
  it('nennt die letzte und die beste des Fachs', () => {
    const history = [mock(30, [1, 1, 1, 1, 1]), mock(20, [8, 6, 12, 10, 10]), mock(10, [2, 2, 2, 2, 2]), mock(40, [8, 6, 12, 14, 10], 'physik')]
    const summary = mockSummary(chemie, history)
    expect(summary.last?.at).toBe(30)
    expect(summary.best?.at).toBe(20)
    expect(summary.count).toBe(3)
    expect(mockSummary(chemie, [])).toEqual({ last: null, best: null, count: 0 })
  })

  it('schreibt Punkte mit Komma', () => {
    expect(pointsText(10.5)).toBe('10,5')
    expect(pointsText(8)).toBe('8')
  })
})
