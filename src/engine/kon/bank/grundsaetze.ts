import type { QuestionBank } from '../../quiz/types.ts'
import { GRUND_LEVEL1 } from './grundsaetze1.ts'
import { GRUND_LEVEL2 } from './grundsaetze2.ts'
import { GRUND_LEVEL3 } from './grundsaetze3.ts'

// Fragensammlung „Grundsätze des Gestaltens“ (M15 Schritt 7)
export const GRUND_BANK: QuestionBank = { course: 'kon-grundsaetze', questions: [...GRUND_LEVEL1, ...GRUND_LEVEL2, ...GRUND_LEVEL3], retired: [] }
