import { type QuizCourseEngine, type QuizTopic, topicEngine as quizTopicEngine } from '../quiz/topicEngine.ts'
import { chemTopic } from './banks.ts'
import { CHEM_CALCS } from './generators/index.ts'

// Engine eines Chemie-Themas für den geführten Modus: die allgemeine Engine für Wissensfragen und Rechnungen
// (quiz/topicEngine.ts) mit den Chemie-Rechnungen (generators/) und ihrem Anteil CALC_SHARE.

export { CALC_SHARE } from '../quiz/topicEngine.ts'
export type ChemCourseEngine = QuizCourseEngine

// Engine zu einer Sammlung mit ihren Denkfehlern, mit den Rechnungen der Chemie; random: Zufall für neue Nummern (in
// Tests fest)
export const topicEngine = (topic: QuizTopic, random: () => number = Math.random): ChemCourseEngine => quizTopicEngine(topic, random, { calcs: CHEM_CALCS })

// Engine eines Themas aus der Liste in banks.ts; random: Zufall für neue Nummern (in Tests fest)
export function chemCourseEngine(course: string, random: () => number = Math.random): ChemCourseEngine {
  const topic = chemTopic(course)
  if (!topic) throw new Error(`Keine Fragensammlung für das Thema ${course}`)
  return topicEngine(topic, random)
}

