import type { QuestionBank } from '../../quiz/types.ts'
import { LOETEN_LEVEL1 } from './loeten1.ts'
import { LOETEN_LEVEL2 } from './loeten2.ts'
import { LOETEN_LEVEL3 } from './loeten3.ts'

// Fragensammlung „Löten und Kleben“, Teil Löten (M15 Schritt 6; Kleben ergänzt Schritt 14)
export const LOETEN_BANK: QuestionBank = { course: 'kon-loeten', questions: [...LOETEN_LEVEL1, ...LOETEN_LEVEL2, ...LOETEN_LEVEL3], retired: [] }
