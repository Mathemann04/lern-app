import { describe, expect, it } from 'vitest'
import { cardById } from '../../engine/explain/cards.ts'
import { latexProblem } from '../../engine/expr/latexChecks.ts'
import { courseById } from '../catalog.ts'
import { MATH_MOCKS } from '../../engine/mathExam/mock.ts'
import { FORMULA_CARDS, MATH_AN_FORMULA_CARDS, MATH_FORMULA_CARDS, MATH_LA_FORMULA_CARDS } from './formulaCards.ts'

// Formelsammlung der Probeklausur (S9b)
describe('Formelsammlung', () => {
  it('jede Karte gibt es, sie hat Formeln, die sich setzen lassen, und gehört zu einem Chemie-Thema', () => {
    expect(new Set(FORMULA_CARDS).size).toBe(FORMULA_CARDS.length)
    for (const id of FORMULA_CARDS) {
      const card = cardById(id)
      expect(card, id).toBeDefined()
      expect(card!.formulas.length, id).toBeGreaterThan(0)
      for (const tex of card!.formulas) expect(latexProblem(tex, { checkUgly: false }), `${id}: ${tex}`).toBeNull()
      expect(courseById(card!.topic)?.subject.id, id).toBe('chemie')
    }
  })

  it('Mathe, lineare Algebra (M13 Schritt 2): jede Karte gibt es, mit Formeln aus Vektoren, Geraden und Ebenen oder Matrizen', () => {
    expect(new Set(MATH_LA_FORMULA_CARDS).size).toBe(MATH_LA_FORMULA_CARDS.length)
    for (const id of MATH_LA_FORMULA_CARDS) {
      const card = cardById(id)
      expect(card, id).toBeDefined()
      expect(card!.formulas.length, id).toBeGreaterThan(0)
      for (const tex of card!.formulas) expect(latexProblem(tex, { checkUgly: false }), `${id}: ${tex}`).toBeNull()
      expect(['vektoren', 'geraden', 'matrizen'], id).toContain(card!.topic)
      expect(courseById(card!.topic)?.subject.id, id).toBe('mathe')
    }
  })

  it('Mathe, Analysis (M13 Schritt 8b-5): jede Karte gibt es, mit Formeln aus Ableiten, Grenzwerten, Funktionen oder „Funktion untersuchen“', () => {
    expect(new Set(MATH_AN_FORMULA_CARDS).size).toBe(MATH_AN_FORMULA_CARDS.length)
    for (const id of MATH_AN_FORMULA_CARDS) {
      const card = cardById(id)
      expect(card, id).toBeDefined()
      expect(card!.formulas.length, id).toBeGreaterThan(0)
      for (const tex of card!.formulas) expect(latexProblem(tex, { checkUgly: false }), `${id}: ${tex}`).toBeNull()
      expect(['ableitungen', 'grenzwerte', 'funktionen', 'untersuchen'], id).toContain(card!.topic)
      // der Ordner „ableitungen“ ist älter als die Tätigkeiten und heißt anders als „Ableiten“ (ableiten)
      if (card!.topic !== 'ableitungen') expect(courseById(card!.topic)?.subject.id, id).toBe('mathe')
    }
    // die Rechenregeln, die in den Klausuraufgaben 4 (Ableitungen) und 7 (Grenzwert) gebraucht werden
    for (const id of ['product', 'quotient', 'chain', 'lim-hospital']) expect(MATH_AN_FORMULA_CARDS).toContain(id)
  })

  it('Mathe: jede Probeklausur hat ihre Formelsammlung', () => {
    expect(Object.keys(MATH_FORMULA_CARDS).sort()).toEqual(MATH_MOCKS.map((m) => m.key).sort())
    // die ganze Probeklausur (Schritt 9): beide Hälften, erst Analysis, keine Karte doppelt
    const full = MATH_FORMULA_CARDS['mathe-ganz']
    expect(full).toEqual([...MATH_AN_FORMULA_CARDS, ...MATH_LA_FORMULA_CARDS])
    expect(new Set(full).size).toBe(full.length)
  })
})
