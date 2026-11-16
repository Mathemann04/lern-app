import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import { decodeSeed } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import { physCourseEngine, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'

// Gezielt üben in Physik (M10 Schritt 1a-3): Zu jedem Rechenfehler und jedem Denkfehler der Tätigkeit gibt es eine Aufgabe,
// in der er als Antwort steht; mit dem Fehler im Fokus ist er dort sicher dabei. Jeder Fehler auf einer Lernkarte lässt sich
// so von der Karte aus üben.

const COURSE = 'phys-einheiten'

describe('Physik gezielt üben', () => {
  const engine = physCourseEngine(COURSE)
  const misconceptions = physTopic(COURSE)!.misconceptions

  it('zu jedem Fehler und Denkfehler gibt es eine Aufgabe, in der er als Antwort steht', () => {
    const rng = createRng('phys-fokus')
    const ids = [...PHYS_ERROR_RULES.filter((r) => r.course === COURSE).map((r) => r.id), ...misconceptions.map((m) => m.id)]
    expect(ids.length).toBeGreaterThan(60)
    for (const id of ids) {
      const ref = findPhysTaskWithError(COURSE, id, [1, 2, 3], rng)
      expect(ref, id).not.toBeNull()
      const task = engine.planGuidedTask(ref!, id)
      if (decodeSeed(ref!.seed)?.kind === 'question') {
        // Wissensfrage: der Denkfehler steht unter den Antworten (oder den Fallen beim Zuordnen und Ordnen)
        const step = task.steps[0]
        const traps = [...step.choices.map((c) => c.errorRuleId), ...(step.match?.rows.flatMap((r) => r.traps.map((t) => t.errorRuleId)) ?? []), ...(step.order?.traps.map((t) => t.errorRuleId) ?? [])]
        expect(traps, id).toContain(id)
      } else expect(task.steps.some((s) => s.choices.some((c) => c.errorRuleId === id)), id).toBe(true)
    }
  })

  it('jeder Fehler auf einer Lernkarte der Tätigkeit lässt sich gezielt üben', () => {
    const rng = createRng('phys-karten')
    for (const card of cardsInTopic(COURSE)) for (const id of card.errors) expect(findPhysTaskWithError(COURSE, id, [2, 1, 3], rng), `${card.id}: ${id}`).not.toBeNull()
  })

  it('beginnt mit der gewählten Stufe', () => {
    const rng = createRng('phys-stufe')
    expect(findPhysTaskWithError(COURSE, 'phys-faktor-falsch-herum', [3, 2, 1], rng)?.level).toBe(3)
    expect(findPhysTaskWithError(COURSE, 'phys-faktor-falsch-herum', [1, 2, 3], rng)?.level).toBe(1)
    expect(findPhysTaskWithError(COURSE, 'unbekannt', [1, 2, 3], rng)).toBeNull()
  })
})
