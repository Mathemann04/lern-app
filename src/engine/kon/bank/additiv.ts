import type { QuestionBank } from '../../quiz/types.ts'
import { ADDITIV_LEVEL1 } from './additiv1.ts'
import { ADDITIV_LEVEL2 } from './additiv2.ts'
import { ADDITIV_LEVEL3 } from './additiv3.ts'

// Fragensammlung „Additive Fertigungsverfahren“ (M15 Schritt 9)
export const ADDITIV_BANK: QuestionBank = { course: 'kon-additiv', questions: [...ADDITIV_LEVEL1, ...ADDITIV_LEVEL2, ...ADDITIV_LEVEL3], retired: [] }
