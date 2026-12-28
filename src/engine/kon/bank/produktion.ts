import type { QuestionBank } from '../../quiz/types.ts'
import { PRODUKTION_LEVEL1 } from './produktion1.ts'
import { PRODUKTION_LEVEL2 } from './produktion2.ts'
import { PRODUKTION_LEVEL3 } from './produktion3.ts'

// Fragensammlung „Produktion und Verfahrenswahl“ (M15 Schritt 1b)
export const PRODUKTION_BANK: QuestionBank = { course: 'kon-produktion', questions: [...PRODUKTION_LEVEL1, ...PRODUKTION_LEVEL2, ...PRODUKTION_LEVEL3], retired: [] }
