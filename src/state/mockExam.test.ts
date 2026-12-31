import { describe, expect, it } from 'vitest'
import {
  MAX_ANSWER_LENGTH,
  MAX_FORM_LENGTH,
  MAX_MOCK_HISTORY,
  MOCK_KEY,
  finishMockSession,
  loadMockSession,
  parseMockHistory,
  parseMockSession,
  startMockSession,
  submitMockSession,
} from './mockExam.ts'

// Probeklausur auf dem Gerät (S9): robust gegen kaputten Inhalt

const SESSION = {
  subject: 'chemie',
  id: 4711,
  startedAt: 1_700_000_000_000,
  timed: true,
  answers: { '1': { ladung: 'a' }, '4': { 'molmasse-CO2': 'zahl:44' } },
  current: 4,
  finishedAt: null,
  submittedAt: null,
  timeUp: false,
}

describe('Probeklausur speichern', () => {
  it('liest eine gespeicherte Klausur', () => {
    expect(parseMockSession(JSON.stringify(SESSION))).toEqual(SESSION)
  })

  it('gibt bei nichts, kaputtem oder unpassendem Inhalt keine Klausur', () => {
    expect(parseMockSession(null)).toBeNull()
    expect(parseMockSession('')).toBeNull()
    expect(parseMockSession('{kaputt')).toBeNull()
    expect(parseMockSession('[]')).toBeNull()
    expect(parseMockSession(JSON.stringify({ ...SESSION, id: 0 }))).toBeNull()
    expect(parseMockSession(JSON.stringify({ ...SESSION, startedAt: 'gestern' }))).toBeNull()
    expect(parseMockSession(JSON.stringify({ ...SESSION, subject: 'Chemie 1' }))).toBeNull()
  })

  it('lässt unlesbare Antworten einzeln weg und ergänzt fehlende Angaben', () => {
    const parsed = parseMockSession(JSON.stringify({ ...SESSION, answers: { '1': { a: 3, b: 'x' }, abc: { c: 'y' }, '2': 'z' }, current: -1, submittedAt: 'bald' }))
    expect(parsed?.answers).toEqual({ '1': { b: 'x' } })
    expect(parsed?.current).toBe(1)
    expect(parsed?.submittedAt).toBeNull()
  })

  it('liest aus dem Speicher und übersteht einen gesperrten Speicher', () => {
    const store = { getItem: (key: string) => (key === MOCK_KEY ? JSON.stringify(SESSION) : null), setItem: () => {} }
    expect(loadMockSession(store)?.id).toBe(4711)
    const broken = {
      getItem: () => {
        throw new Error('gesperrt')
      },
      setItem: () => {},
    }
    expect(loadMockSession(broken)).toBeNull()
  })
})

describe('Probeklausur Mathe (M13 Schritt 2)', () => {
  it('behält lange Antworten (Matrizen, eingetippte Kästchen) und lässt nur zu lange weg', () => {
    const long = `eingabe:${'x'.repeat(1500)}`
    const text = JSON.stringify({ subject: 'mathe-la', id: 7, startedAt: 1, timed: true, answers: { '1': { 'a-ablesen': long, 'a-x': 'y'.repeat(MAX_ANSWER_LENGTH + 1) } }, current: 1, submittedAt: null })
    expect(parseMockSession(text)?.answers).toEqual({ '1': { 'a-ablesen': long } })
  })
})

describe('Probeklausur mit offenen Antworten (M15 Schritt 9)', () => {
  it('liest die Zwischenseite; ein Stand von früher ohne sie schreibt weiter', () => {
    expect(parseMockSession(JSON.stringify({ ...SESSION, finishedAt: 1_700_000_100_000 }))?.finishedAt).toBe(1_700_000_100_000)
    const { finishedAt: _f, ...old } = SESSION
    expect(parseMockSession(JSON.stringify(old))).toEqual(SESSION)
  })

  it('beendet das Schreiben nur einmal; beim Auswerten bleibt, ob die Zeit um war', () => {
    startMockSession('konstruktion-fv', 3, true, 1, 1000)
    expect(finishMockSession(true, 2000)).toBe(true)
    expect(finishMockSession(false, 3000)).toBe(false)
    expect(submitMockSession(false, 4000)).toBe(true)
    expect(submitMockSession(false, 5000)).toBe(false)
    expect(finishMockSession(false, 6000)).toBe(false)
  })
})

describe('Verlauf der Probeklausuren', () => {
  const RECORD = { subject: 'chemie', id: 12, at: 1_700_000_000_000, points: 31.5, max: 50, tasks: [6, 4, 8.5, 7, 6], timed: true, minutes: 41, timeUp: false }

  it('liest gespeicherte Ergebnisse und lässt Unlesbares einzeln weg', () => {
    expect(parseMockHistory(JSON.stringify([RECORD]))).toEqual([RECORD])
    expect(parseMockHistory(JSON.stringify([RECORD, { ...RECORD, points: -1 }, { ...RECORD, tasks: 'x' }, 7, null]))).toEqual([RECORD])
    expect(parseMockHistory('{kaputt')).toEqual([])
    expect(parseMockHistory(null)).toEqual([])
  })

  it('Mathe (M13): Bausteine und höchste Punkte je Aufgabe nur zusammen und passend zu den Aufgaben', () => {
    const MATH = { ...RECORD, subject: 'mathe-la', tasks: [6, 9, 7, 8, 10, 6], blocks: [8, 9, 10, 11, 12, 13], maxes: [7, 11.5, 9, 9.5, 10, 6] }
    expect(parseMockHistory(JSON.stringify([MATH]))).toEqual([MATH])
    const { blocks: _b, maxes: _m, ...plain } = MATH
    expect(parseMockHistory(JSON.stringify([{ ...MATH, maxes: undefined }]))).toEqual([plain])
    expect(parseMockHistory(JSON.stringify([{ ...MATH, blocks: [8, 9] }]))).toEqual([plain])
    expect(parseMockHistory(JSON.stringify([{ ...MATH, blocks: [8, 9, 10, 11, 12, 'x'] }]))).toEqual([plain])
  })

  it('Mathe (M13 Schritt 8b-5): grobe Formen nur passend zu den Aufgaben, sonst fehlen nur sie', () => {
    const tasks = [10, 4, 6.5, 8, 4.5, 12, 5]
    const MATH = { ...RECORD, subject: 'mathe-an', tasks, blocks: [1, 2, 3, 4, 5, 6, 7], maxes: tasks, forms: ['gr1|a', 'abl2|cos', 'uk3', 'abl4|x', 'tan5|y', 'kd6|z', 'lim7|w'] }
    expect(parseMockHistory(JSON.stringify([MATH]))).toEqual([MATH])
    const { forms: _f, ...withoutForms } = MATH
    expect(parseMockHistory(JSON.stringify([{ ...MATH, forms: ['gr1|a'] }]))).toEqual([withoutForms])
    expect(parseMockHistory(JSON.stringify([{ ...MATH, forms: [...MATH.forms.slice(1), 7] }]))).toEqual([withoutForms])
    expect(parseMockHistory(JSON.stringify([{ ...MATH, forms: [...MATH.forms.slice(1), 'x'.repeat(MAX_FORM_LENGTH + 1)] }]))).toEqual([withoutForms])
    // ohne Bausteine keine Formen (Chemie)
    const { blocks: _b, maxes: _m, ...plain } = withoutForms
    expect(parseMockHistory(JSON.stringify([{ ...MATH, blocks: undefined }]))).toEqual([plain])
  })

  it('hält höchstens die neuesten Ergebnisse', () => {
    const many = Array.from({ length: MAX_MOCK_HISTORY + 5 }, (_, i) => ({ ...RECORD, id: i + 1 }))
    const parsed = parseMockHistory(JSON.stringify(many))
    expect(parsed).toHaveLength(MAX_MOCK_HISTORY)
    expect(parsed[0].id).toBe(1)
  })
})
