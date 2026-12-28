import type { QuestionBank } from '../../quiz/types.ts'
import { GUSS_LEVEL1 } from './gusswerkstoffe1.ts'
import { GUSS_LEVEL2 } from './gusswerkstoffe2.ts'
import { GUSS_LEVEL3 } from './gusswerkstoffe3.ts'

// Fragensammlung „Gusswerkstoffe und Gießbarkeit“ (M15 Schritt 1b)
export const GUSS_BANK: QuestionBank = { course: 'kon-gusswerkstoffe', questions: [...GUSS_LEVEL1, ...GUSS_LEVEL2, ...GUSS_LEVEL3], retired: [] }
