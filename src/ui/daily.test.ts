import { describe, expect, it } from 'vitest'
import { QUICK_KINDS, buildQuickTask, quickQuestionNos } from '../engine/mech/quickQuestions.ts'
import { decodeSeed, questionSeed } from '../engine/quiz/numbers.ts'
import { AVAILABLE_COURSES, MECH_KURZ, SUBJECTS, courseById, isDailyCourse, reviewCourseIds, subjectById, subjectCourseIds } from './catalog.ts'
import { loadCourseEngine } from './courseEngines.ts'
import { dailyOf, dailyPosition, pickDailyTask, questionsText } from './daily.ts'

const noOf = (seed: number) => {
  const decoded = decodeSeed(seed)
  if (decoded?.kind !== 'question') throw new Error(`${seed} ist keine Frage`)
  return decoded.no
}

describe('Kurze Fragen für jeden Tag', () => {
  it('Mechanik: fünf am Tag, alle drei Arten; im Katalog auffindbar, aber weder Thema des Fachs noch in Listen', () => {
    const mech = subjectById('mechanik')!
    expect(SUBJECTS.filter((s) => s.daily)).toEqual([mech])
    expect(mech.daily!.kinds).toHaveLength(5)
    expect(new Set(mech.daily!.kinds)).toEqual(new Set(QUICK_KINDS))
    expect(courseById(MECH_KURZ)?.subject).toBe(mech)
    expect(isDailyCourse(MECH_KURZ)).toBe(true)
    expect(isDailyCourse('tm-lager')).toBe(false)
    expect(subjectCourseIds(mech)).not.toContain(MECH_KURZ)
    expect(reviewCourseIds(mech)).toEqual([MECH_KURZ, ...subjectCourseIds(mech)])
    expect(AVAILABLE_COURSES.map((c) => c.id)).not.toContain(MECH_KURZ)
  })

  it('offen: erst fällige, dann neue bis zur Zahl des Tages; mehr fällige kommen alle', () => {
    expect(dailyOf(5, 0, 0).open).toBe(5)
    expect(dailyOf(5, 0, 2).open).toBe(5)
    expect(dailyOf(5, 4, 0).open).toBe(1)
    expect(dailyOf(5, 5, 0).open).toBe(0)
    expect(dailyOf(5, 5, 1).open).toBe(1)
    expect(dailyOf(5, 2, 8).open).toBe(8)
    expect(dailyOf(5, 9, 0).open).toBe(0)
    expect([questionsText(1), questionsText(5)]).toEqual(['1 kurze Frage', '5 kurze Fragen'])
  })

  it('Kopf der Aufgabe: Platz am Tag, bleibt nach dem Beantworten gleich', () => {
    expect(dailyPosition([], 7, 5)).toBe('heute 1 von 5')
    expect(dailyPosition([3, 7], 7, 5)).toBe('heute 2 von 5')
    expect(dailyPosition([3, 7, 8, 9], 10, 5)).toBe('heute 5 von 5')
    expect(dailyPosition([3, 7, 8, 9, 10], 11, 5)).toBe('heute eine Zusatzfrage')
  })

  it('ein Jahr lang: Art je Platz, in jeder Runde jede Frage der Art einmal, wartende kommen nicht vorher', async () => {
    const engine = await loadCourseEngine(MECH_KURZ)
    const { kinds } = subjectById('mechanik')!.daily!
    const waitingNo = 203
    const reviews = { due: [], waiting: new Set([waitingNo]) }
    let shown = new Set<number>()
    const seen = new Map<string, number[]>()
    for (let day = 0; day < 365; day++) {
      const today: number[] = []
      const answered: number[] = []
      for (let done = 0; done < kinds.length; done++) {
        const { seed, newRound, nos } = pickDailyTask({ engine, kinds, answered, recent: [], shown, reviews, avoid: null })
        answered.push(seed)
        const no = noOf(seed)
        expect(buildQuickTask({ level: 1, seed }).kind).toBe(kinds[done])
        expect(nos).toEqual(quickQuestionNos(1, new Set([kinds[done]])))
        if (newRound) shown = new Set([...shown].filter((n) => !nos.includes(n)))
        shown.add(no)
        today.push(no)
        seen.set(kinds[done], [...(seen.get(kinds[done]) ?? []), no])
      }
      expect(new Set(today).size, `Tag ${day}`).toBe(5)
    }
    for (const kind of QUICK_KINDS) {
      const nos = quickQuestionNos(1, new Set([kind])).filter((no) => no !== waitingNo)
      const all = seen.get(kind)!
      expect(new Set(all.slice(0, nos.length))).toEqual(new Set(nos))
    }
  })

  it('eine eben übersprungene fällige Frage wartet: erst kommt eine andere', async () => {
    const engine = await loadCourseEngine(MECH_KURZ)
    for (let i = 0; i < 40; i++) {
      const { seed } = pickDailyTask({
        engine,
        kinds: ['bestimmt'],
        answered: [],
        recent: [],
        shown: new Set([201, 202, 203, 204]),
        reviews: { due: [{ no: 205, variant: 3, answeredAt: 0 }], waiting: new Set() },
        avoid: 205,
      })
      expect(noOf(seed)).toBe(206)
    }
  })

  // Überspringen nimmt die Frage aus der Runde (forgetShown), avoid nennt sie
  const pickNos = async (input: { shown: number[]; answered: number[]; avoid: number; waiting?: number[] }) => {
    const engine = await loadCourseEngine(MECH_KURZ)
    return Array.from({ length: 60 }, () => {
      const answered = input.answered.map((no) => questionSeed(no, 1))
      const picked = pickDailyTask({ engine, kinds: ['bestimmt'], answered, recent: [], shown: new Set(input.shown), reviews: { due: [], waiting: new Set(input.waiting) }, avoid: input.avoid })
      return { no: noOf(picked.seed), newRound: picked.newRound }
    })
  }

  it('letzte offene Frage der Runde übersprungen: eine andere kommt, mit neuer Runde', async () => {
    for (const { no, newRound } of await pickNos({ shown: [201, 202, 203, 204, 205], answered: [], avoid: 206 })) {
      expect(no).not.toBe(206)
      expect(newRound).toBe(true)
    }
  })

  it('zu Beginn einer Runde übersprungen: keine Frage von heute', async () => {
    for (const { no, newRound } of await pickNos({ shown: [206], answered: [206, 205], avoid: 203 })) {
      expect([201, 202, 204]).toContain(no)
      expect(newRound).toBe(false)
    }
  })

  it('warten alle anderen auf die Wiederholung, kommt trotzdem nicht die übersprungene', async () => {
    for (const { no } of await pickNos({ shown: [], answered: [201], avoid: 203, waiting: [202, 204, 205, 206] })) expect(no).toBe(201)
    for (const { no } of await pickNos({ shown: [], answered: [], avoid: 203, waiting: [201, 202, 204, 205, 206] })) expect(no).not.toBe(203)
  })

  it('Engine des Themas: geführt, feste Stufe, keine Nummern außerhalb', async () => {
    const engine = await loadCourseEngine(MECH_KURZ)
    const seed = questionSeed(301, 4)
    expect(engine.resolve!({ level: 1, seed })).toBe(1)
    expect(engine.resolve!({ level: 1, seed: 12 })).toBeNull()
    expect(engine.formOf({ level: 1, seed })).toMatch(/^tm-kurz\|301\|/)
    expect(engine.planGuidedTask({ level: 1, seed }).steps).toHaveLength(1)
    expect(() => engine.prepareFree({ level: 1, seed })).toThrow()
  })
})
