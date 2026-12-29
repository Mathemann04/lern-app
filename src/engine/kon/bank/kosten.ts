import type { QuestionBank } from '../../quiz/types.ts'
import { KOSTEN_LEVEL1 } from './kosten1.ts'
import { KOSTEN_LEVEL2 } from './kosten2.ts'
import { KOSTEN_LEVEL3 } from './kosten3.ts'

// Fragensammlung „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2)
export const KOSTEN_BANK: QuestionBank = { course: 'kon-kosten', questions: [...KOSTEN_LEVEL1, ...KOSTEN_LEVEL2, ...KOSTEN_LEVEL3], retired: [] }
