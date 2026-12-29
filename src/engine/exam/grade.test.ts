import { describe, expect, it } from 'vitest'
import { rat } from '../rational.ts'
import { entriesContent, entryAnswer, entryInputOf, gradeExam, numberAnswer, openAnswer, sequenceAnswer, withAnswer } from './grade.ts'
import { gradeMock, MOCK_CLOSE_SHARE } from './mock.ts'
import type { ExamItem, ExamTask } from './types.ts'

// Bewertung (Plan M4, „Bewertung"): unabhängige Fragen zählen jede für sich, final nur für ein Ergebnis, das aus den
// Fragen davor folgt; eingetippte Zahl knapp daneben: beim Üben volle Punkte, in der Probeklausur der Anteil

const explanation = { detailed: 'Weg.', short: 'Weg.' }

// Frage mit den Antworten „r" (richtig) und „f" (falsch)
function choice(id: string, points: number, extra: Partial<ExamItem> = {}): ExamItem {
  return {
    id,
    title: id,
    question: `${id}?`,
    points,
    dependsOn: [],
    cards: [],
    build: () => ({
      options: [
        { id: 'r', content: 'richtig' },
        { id: 'f', content: 'falsch' },
      ],
      expected: 'r',
      correct: 'r',
      explanation,
    }),
    ...extra,
  }
}

// Zahlenfrage mit dem Wert 10 (Toleranz wie in der Chemie)
function numberItem(id: string, points: number, final: boolean): ExamItem {
  return {
    id,
    title: id,
    question: `${id}?`,
    points,
    dependsOn: [],
    cards: [],
    ...(final ? { final: true } : {}),
    build: () => ({
      options: [
        { id: '10', content: '$10$', value: rat(10) },
        { id: '20', content: '$20$', value: rat(20) },
      ],
      expected: '10',
      correct: '10',
      explanation,
      numeric: { value: rat(10), unit: '', wrongs: [] },
    }),
  }
}

const task = (items: ExamItem[], points: number): ExamTask => ({ title: 'T', intro: '', givenLatex: '', note: '', parts: [{ id: 'a', prompt: '', points, items }] })

describe('Bewertung', () => {
  it('Lewis, Paare, Gestalt unabhängig: nur die Gestalt richtig gibt 1 von 3 Punkten, nicht alle', () => {
    const t = task([choice('lewis', 1), choice('paare', 1), choice('gestalt', 1)], 3)
    expect(gradeExam(t, { lewis: 'f', paare: 'f', gestalt: 'r' }).points).toBe(1)
    expect(gradeExam(t, { lewis: 'r', paare: 'f', gestalt: 'r' }).points).toBe(2)
    expect(gradeExam(t, { lewis: 'r', paare: 'r', gestalt: 'r' }).points).toBe(3)
  })

  it('Ergebnis eines Teils (final), das aus den Fragen davor folgt, gibt die vollen Punkte des Teils', () => {
    const t = task([choice('schritt', 1), choice('ergebnis', 1, { final: true })], 3)
    expect(gradeExam(t, { ergebnis: 'r' }).points).toBe(3)
    expect(gradeExam(t, { schritt: 'r', ergebnis: 'f' }).points).toBe(1)
  })

  it('eingetippte Zahl knapp daneben: beim Üben volle Punkte, in der Probeklausur der Anteil, mit Hinweis', () => {
    const t = task([numberItem('zahl', 2, false)], 2)
    const answers = { zahl: numberAnswer('10,25') }
    const practice = gradeExam(t, answers)
    expect(practice.points).toBe(2)
    expect(practice.parts[0].items[0].close).toBe(true)
    const mock = gradeExam(t, answers, { closeShare: MOCK_CLOSE_SHARE })
    expect(mock.points).toBe(2 * MOCK_CLOSE_SHARE)
    expect(mock.parts[0].items[0].status).toBe('teilweise')
    expect(mock.parts[0].items[0].close).toBe(true)
    // genau genug: volle Punkte auch in der Probeklausur
    expect(gradeExam(t, { zahl: numberAnswer('10,05') }, { closeShare: MOCK_CLOSE_SHARE }).points).toBe(2)
  })

  it('Ergebnis eines Teils knapp daneben: in der Probeklausur der Anteil der Punkte des Teils', () => {
    const t = task([choice('schritt', 1), numberItem('ergebnis', 2, true)], 4)
    const answers = { ergebnis: numberAnswer('10,25') }
    expect(gradeExam(t, answers).points).toBe(4)
    expect(gradeExam(t, answers, { closeShare: MOCK_CLOSE_SHARE }).points).toBe(4 * MOCK_CLOSE_SHARE)
  })

  it('die Probeklausur bewertet mit dem Anteil für knapp daneben', () => {
    const t = task([numberItem('zahl', 2, false)], 2)
    const result = gradeMock({ id: 1, minutes: 45, tasks: [{ no: 1, block: 1, seed: 1, task: t }] }, { '1': { zahl: numberAnswer('10,25') } })
    expect(result.points).toBe(2 * MOCK_CLOSE_SHARE)
  })
})

describe('Eingabe in Kästchen (M13)', () => {
  it('liest gespeicherte Eingaben robust und schreibt sie als Formel', () => {
    const input = [['1', '\\frac{1}{2}'], ['-3']]
    expect(entryInputOf(entryAnswer(input))).toEqual(input)
    expect(entryInputOf('eingabe:{kaputt')).toBeNull()
    expect(entryInputOf('eingabe:[[1,2]]')).toBeNull()
    expect(entryInputOf('richtig')).toBeNull()
    expect(entriesContent([{ shape: 'solutions', label: 'a', count: 2 }], [['-2', '']])).toBe(String.raw`$a_1 = -2,\; a_2 = \square$`)
    expect(entriesContent([{ shape: 'matrix', label: 'A^{-1} =', count: 4, cols: 2 }], [['1', '2', '3', '4']])).toBe('$A^{-1} = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$')
  })
})

describe('Offene Antworten und Reihenfolgen (M15 Schritt 4)', () => {
  const open: ExamItem = {
    ...choice('nenne', 2),
    build: () => ({
      options: [{ id: 'muster', content: 'a; b; c' }],
      expected: 'muster',
      correct: 'muster',
      explanation,
      open: { keys: [{ id: 'a', text: 'A', points: 1 }, { id: 'b', text: 'B', points: 1 }, { id: 'c', text: 'C', points: 0.5 }] },
    }),
  }
  const sequence: ExamItem = {
    ...choice('ordne', 3),
    build: () => ({
      options: [{ id: 'muster', content: 'B, A, C' }],
      expected: 'muster',
      correct: 'muster',
      explanation,
      sequence: { items: ['x', 'y', 'z'].map((id, i) => ({ id, label: 'ABC'[i], content: id })), order: ['y', 'x', 'z'] },
    }),
  }
  const graded = (item: ExamItem, answer?: string) => gradeExam(task([item], item.points), answer === undefined ? {} : { [item.id]: answer }).parts[0].items[0]

  it('offene Antwort: abgehakte Stichpunkte zählen, höchstens bis zur Punktzahl der Frage', () => {
    expect(graded(open)).toMatchObject({ status: 'offen', points: 0, open: { ticked: [] } })
    expect(graded(open, openAnswer([]))).toMatchObject({ status: 'falsch', points: 0 })
    expect(graded(open, openAnswer(['c', 'a']))).toMatchObject({ status: 'teilweise', points: 1.5, chosen: { content: 'A; C' } })
    expect(graded(open, openAnswer(['a', 'b', 'c']))).toMatchObject({ status: 'richtig', points: 2 })
    // unbekannte Ids und Antworten anderer Art zählen nicht
    expect(graded(open, openAnswer(['x']))).toMatchObject({ status: 'falsch', points: 0 })
    expect(graded(open, 'muster')).toMatchObject({ status: 'offen', points: 0 })
    expect(graded(open, '')).toMatchObject({ status: 'offen' })
  })

  it('Reihenfolge: jede Kachel am richtigen Platz zählt, unvollständig heißt offen', () => {
    expect(graded(sequence, sequenceAnswer(['y', 'x', 'z']))).toMatchObject({ status: 'richtig', points: 3 })
    expect(graded(sequence, sequenceAnswer(['x', 'y', 'z']))).toMatchObject({ status: 'teilweise', points: 1, chosen: { content: 'A, B, C' } })
    expect(graded(sequence, sequenceAnswer(['x', 'z', 'y']))).toMatchObject({ status: 'falsch', points: 0 })
    expect(graded(sequence, sequenceAnswer(['y', 'x']))).toMatchObject({ status: 'offen', points: 0 })
    expect(graded(sequence, sequenceAnswer(['y', 'x', 'x']))).toMatchObject({ status: 'offen', points: 0 })
  })

  it('Stichpunkte abhaken lässt spätere Antworten stehen, die Antwort zurücknehmen löscht sie', () => {
    const later: ExamItem = { ...choice('danach', 1), dependsOn: ['nenne'] }
    const t = task([open, later], 3)
    const id = later.build(() => ({ id: 'x', content: 'x' }), () => ({ id: 'x', content: 'x' })).options[0].id
    const answers = withAnswer(t, withAnswer(t, {}, 'nenne', openAnswer([])), 'danach', id)
    expect(withAnswer(t, answers, 'nenne', openAnswer(['a']))).toEqual({ nenne: openAnswer(['a']), danach: id })
    expect(withAnswer(t, answers, 'nenne', '')).toEqual({ nenne: '' })
  })

  it('eingetippte Beträge stehen mit ihrer Einheit als Text da', () => {
    const amount: ExamItem = {
      ...choice('betrag', 1),
      build: () => ({ options: [{ id: 'r', content: 'r', value: rat(26000) }], expected: 'r', correct: 'r', explanation, numeric: { value: rat(26000), unit: String.raw`\text{Euro/Jahr}`, plain: '€ im Jahr', wrongs: [] } }),
    }
    expect(graded(amount, numberAnswer('17600')).chosen?.content).toBe('$17\\,600$\u00a0€ im Jahr')
  })
})
