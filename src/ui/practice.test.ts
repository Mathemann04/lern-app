import { describe, expect, it } from 'vitest'
import { chemTopic } from '../engine/chem/banks.ts'
import { chemCourseEngine } from '../engine/chem/engine.ts'
import { decodeSeed } from '../engine/quiz/numbers.ts'
import { createRng } from '../engine/random/rng.ts'
import { rememberShown, shownInRound, startNewRound } from '../state/questionRounds.ts'
import type { KeyValueStore } from '../state/storage.ts'
import { ATOMBAU } from './catalog.ts'
import type { CourseEngine } from './courseEngines.ts'
import { knownFocus, newTaskHref, pickNewSeed, questionNoOf } from './practice.ts'
import { RECENT_FORMS } from './recentForms.ts'

describe('Üben', () => {
  it('übt gezielt nur bekannte Fehler des Themas', () => {
    expect(knownFocus('ableiten', 'cos-sign')).toBe('cos-sign')
    expect(knownFocus('brueche', 'frac-add-across')).toBe('frac-add-across')
    expect(knownFocus('brueche', 'cos-sign')).toBeNull()
    // seit M14 Schritt 5a: Potenz- und Wurzelgesetze im Thema Potenzen und Wurzeln, Logarithmengesetze im Thema Logarithmen
    expect(knownFocus('brueche', 'pot-klammer-zahl')).toBeNull()
    expect(knownFocus('potenzen-wurzeln', 'pot-klammer-zahl')).toBe('pot-klammer-zahl')
    expect(knownFocus('potenzen-wurzeln', 'wg-pot-minus')).toBe('wg-pot-minus')
    expect(knownFocus('logarithmen', 'log-wert-minus')).toBe('log-wert-minus')
    expect(knownFocus('logarithmen', 'frac-add-across')).toBeNull()
    expect(knownFocus('ableiten', 'gibt-es-nicht')).toBeNull()
    expect(knownFocus('ableiten', null)).toBeNull()
  })

  it('würfelt eine neue Aufgabe, beim gezielten Üben eine passende Stufe', async () => {
    expect(await newTaskHref('ableiten', 'free', 3, null)).toMatch(/^#\/frei\/ableiten\/3-\d+$/)
    expect(await newTaskHref('brueche', 'guided', 2, null)).toMatch(/^#\/ueben\/brueche\/2-\d+$/)
    // Seit M13 Schritt 4a-1 kommt der Kosinus schon in Stufe 1 vor (Baustein „Winkelfunktionen“). Gesucht wird reihum
    // mit Zufall, zuerst in der eigenen Stufe; die Aufgabe hat eine Nummer mit Baustein
    expect(await newTaskHref('ableiten', 'guided', 1, 'cos-sign')).toMatch(/^#\/ueben\/ableiten\/[a-z]+\.[1-5]-\d+\?fokus=cos-sign$/)
    // Potenzen mit Buchstaben gibt es erst ab Stufe 2
    expect(await newTaskHref('brueche', 'guided', 1, 'frac-power-reversed')).toMatch(/^#\/ueben\/brueche\/[2-5]-\d+\?fokus=frac-power-reversed$/)
    // M14 Schritt 5a: gezielt üben in den Themen aus „Terme umformen“ sucht mit der Engine des Gesetzes, Nummern mit Baustein
    expect(await newTaskHref('potenzen-wurzeln', 'guided', 2, 'pot-klammer-zahl')).toMatch(/^#\/ueben\/potenzen-wurzeln\/potenzgesetze\.[1-5]-\d+\?fokus=pot-klammer-zahl$/)
    expect(await newTaskHref('potenzen-wurzeln', 'free', 3, 'wg-pot-minus')).toMatch(/^#\/frei\/potenzen-wurzeln\/wurzelgesetze\.[1-5]-\d+\?fokus=wg-pot-minus$/)
    expect(await newTaskHref('logarithmen', 'guided', 1, 'log-wert-minus')).toMatch(/^#\/ueben\/logarithmen\/logarithmengesetze\.[1-5]-\d+\?fokus=log-wert-minus$/)
    // Umstellen (M3, Schritt 9): Fehler beim Betrag gibt es nur in Stufe 5
    expect(await newTaskHref('umstellen', 'guided', 2, 'eq-abs-root')).toMatch(/^#\/ueben\/umstellen\/5-\d+\?fokus=eq-abs-root$/)
    expect(knownFocus('umstellen', 'eq-sign-not-flipped')).toBe('eq-sign-not-flipped')
    // Physik (M10 Schritt 1a-3): Rechenfehler und Denkfehler; „Mit 273 statt 273,15“ gibt es nur bei Temperaturen
    expect(knownFocus('phys-einheiten', 'phys-temp-273')).toBe('phys-temp-273')
    expect(knownFocus('phys-einheiten', 'cos-sign')).toBeNull()
    expect(await newTaskHref('phys-einheiten', 'free', 1, 'phys-temp-273')).toMatch(/^#\/frei\/phys-einheiten\/[1-3]-\d+\?fokus=phys-temp-273$/)
    // Denkfehler: eine Wissensfrage (Nummer ab 500000)
    expect(await newTaskHref('phys-einheiten', 'guided', 2, 'phys-mis-faktor-egal')).toMatch(/^#\/ueben\/phys-einheiten\/[1-3]-5\d{5}\?fokus=phys-mis-faktor-egal$/)
  })
})

describe('Neue Wissensfrage ziehen (wie PickNewTask)', () => {
  // Rechnungen (ab S2) kommen dazwischen: Sie zählen in den letzten Formen, aber nicht in der Runde
  const calcEngine = chemCourseEngine(ATOMBAU)
  function nextQuestion(draw: () => { seed: number; newRound: boolean }, level: 1 | 2 | 3, recent: string[]) {
    for (let i = 0; i < 100; i++) {
      const drawn = draw()
      if (questionNoOf(calcEngine, drawn.seed) !== null) return drawn
      expect(drawn.newRound).toBe(false)
      recent.push(calcEngine.formOf({ level, seed: drawn.seed }))
    }
    throw new Error('keine Frage')
  }

  it('zeigt jede Frage der Stufe einmal, bevor eine doppelt kommt, und meidet die Fakten der letzten zehn', () => {
    const rng = createRng('runde')
    const engine = chemCourseEngine(ATOMBAU, () => rng.next())
    const data = new Map<string, string>()
    const store: KeyValueStore = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) }
    for (const level of [1, 2, 3] as const) {
      const recent: string[] = []
      const seen: number[] = []
      const total = chemTopic(ATOMBAU)!.bank.questions.filter((q) => q.level === level).length
      for (let i = 0; i < 2 * total; i++) {
        const { seed, newRound } = nextQuestion(() => pickNewSeed(engine, level, recent.slice(-RECENT_FORMS), shownInRound(ATOMBAU, level, store)), level, recent)
        // Eine neue Runde beginnt genau dann, wenn alle dran waren
        expect(newRound, `Stufe ${level}, Zug ${i + 1}`).toBe(i === total)
        if (newRound) startNewRound(ATOMBAU, level, engine.questionNos(level), store)
        const no = questionNoOf(engine, seed)!
        const form = engine.formOf({ level, seed })
        expect(recent.slice(-RECENT_FORMS), `Stufe ${level}, Zug ${i + 1}: Fakt der letzten zehn`).not.toContain(form)
        rememberShown(ATOMBAU, level, no, store)
        recent.push(form)
        seen.push(no)
      }
      // erste Runde: so viele Züge wie Fragen, alle verschieden (bei 20 Fragen 20 verschiedene); zweite ebenso
      expect(new Set(seen.slice(0, total)).size).toBe(total)
      expect(new Set(seen.slice(total)).size).toBe(total)
    }
  })

  it('zieht mit angekreuzten Unterthemen nur deren Fragen und beginnt dann nur deren Runde neu', () => {
    const rng = createRng('unterthemen')
    const engine = chemCourseEngine(ATOMBAU, () => rng.next())
    const data = new Map<string, string>()
    const store: KeyValueStore = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) }
    const questions = chemTopic(ATOMBAU)!.bank.questions.filter((q) => q.level === 2)
    const parts = new Set(['modelle', 'licht'])
    const chosen = questions.filter((q) => parts.has(q.part)).map((q) => q.no)
    // eine Frage eines anderen Unterthemas ist schon in der Runde
    const other = questions.find((q) => !parts.has(q.part))!.no
    rememberShown(ATOMBAU, 2, other, store)
    const recent: string[] = []
    const seen = new Set<number>()
    for (let i = 0; i <= chosen.length; i++) {
      const { seed, newRound } = nextQuestion(() => pickNewSeed(engine, 2, recent.slice(-RECENT_FORMS), shownInRound(ATOMBAU, 2, store), parts), 2, recent)
      expect(newRound, `Zug ${i + 1}`).toBe(i === chosen.length)
      if (newRound) startNewRound(ATOMBAU, 2, engine.questionNos(2, parts), store)
      const no = questionNoOf(engine, seed)!
      expect(chosen).toContain(no)
      rememberShown(ATOMBAU, 2, no, store)
      recent.push(engine.formOf({ level: 2, seed }))
      seen.add(no)
    }
    expect(seen.size).toBe(chosen.length)
    // Die Frage des anderen Unterthemas bleibt in der Runde gemerkt
    expect(shownInRound(ATOMBAU, 2, store).has(other)).toBe(true)
  })

  it('kennt Fragennummern nur bei Wissensfragen', () => {
    const engine = chemCourseEngine(ATOMBAU)
    expect(questionNoOf(engine, 500_000 + 50 * 101 + 7)).toBe(101)
    expect(questionNoOf(engine, 101)).toBe(101)
    // Mathe-Engines ziehen ihre Nummern selbst: Die Zahl ist dort keine Frage, auch wenn die Engine (Umstellen mit
    // Bausteinen, M6) eine eigene Wahl der Nummern hat
    expect(questionNoOf({}, 500_000 + 50 * 101 + 7)).toBeNull()
    const withPick: Pick<CourseEngine, 'nextSeed' | 'questionNos'> = { nextSeed: () => 101 }
    expect(questionNoOf(withPick, 101)).toBeNull()
  })
})

describe('Wiederholung beim Ziehen (S8a)', () => {
  const rng = createRng('wiederholung')
  const engine = chemCourseEngine(ATOMBAU, () => rng.next())
  const nos1 = engine.questionNos(1)

  it('bringt eine fällige Frage der Auswahl zuerst, in einer anderen Fassung', () => {
    const due = [{ no: nos1[3], variant: 5, answeredAt: 1 }]
    for (let i = 0; i < 20; i++) {
      const picked = pickNewSeed(engine, 1, [], new Set(), undefined, { due, waiting: new Set() })
      expect(picked.review).toBe(true)
      expect(picked.newRound).toBe(false)
      const decoded = decodeSeed(picked.seed)
      expect(decoded).toMatchObject({ kind: 'question', no: nos1[3] })
      expect(decoded?.kind === 'question' && decoded.variant).not.toBe(5)
    }
    // fällig, aber aus einer anderen Stufe oder einem nicht angekreuzten Unterthema: normal weiter
    const other = engine.questionNos(2)[0]
    expect(pickNewSeed(engine, 1, [], new Set(), undefined, { due: [{ no: other, variant: 0, answeredAt: 1 }], waiting: new Set() }).review).toBe(false)
  })

  it('zieht wartende Fragen nicht, solange es andere gibt', () => {
    const waiting = new Set(nos1.slice(0, -1))
    for (let i = 0; i < 60; i++) {
      const picked = pickNewSeed(engine, 1, [], new Set(), undefined, { due: [], waiting })
      const no = questionNoOf(engine, picked.seed)
      if (no !== null) expect(no).toBe(nos1.at(-1))
    }
  })
})

describe('Überspringen beim Ziehen (M6 Schritt 2)', () => {
  const rng = createRng('ueberspringen')
  const engine = chemCourseEngine(ATOMBAU, () => rng.next())
  const nos1 = engine.questionNos(1)

  it('nimmt die übersprungene Frage nicht gleich wieder, solange es andere offene gibt', () => {
    const avoid = nos1[2]
    for (let i = 0; i < 80; i++) {
      const picked = pickNewSeed(engine, 1, [], new Set(), undefined, undefined, false, avoid)
      expect(questionNoOf(engine, picked.seed)).not.toBe(avoid)
      expect(picked.newRound).toBe(false)
    }
  })

  it('nimmt sie, wenn sie die letzte offene Frage der Runde ist, ohne die Runde neu zu beginnen', () => {
    const avoid = nos1.at(-1)!
    const shown = new Set(nos1.slice(0, -1))
    let found = false
    for (let i = 0; i < 80; i++) {
      const picked = pickNewSeed(engine, 1, [], shown, undefined, undefined, false, avoid)
      const no = questionNoOf(engine, picked.seed)
      if (no === null) continue
      expect(no).toBe(avoid)
      expect(picked.newRound).toBe(false)
      found = true
    }
    expect(found).toBe(true)
  })

  it('bringt bei der Wiederholung erst eine andere fällige Frage; ist nur die übersprungene fällig, normal weiter', () => {
    const due = [
      { no: nos1[0], variant: 1, answeredAt: 1 },
      { no: nos1[1], variant: 1, answeredAt: 2 },
    ]
    const picked = pickNewSeed(engine, 1, [], new Set(), undefined, { due, waiting: new Set() }, false, nos1[0])
    expect(picked.review).toBe(true)
    expect(decodeSeed(picked.seed)).toMatchObject({ kind: 'question', no: nos1[1] })
    const only = pickNewSeed(engine, 1, [], new Set(), undefined, { due: due.slice(0, 1), waiting: new Set() }, false, nos1[0])
    expect(only.review).toBe(false)
    expect(questionNoOf(engine, only.seed)).not.toBe(nos1[0])
  })
})
