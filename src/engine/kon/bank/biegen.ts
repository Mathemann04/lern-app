import type { QuestionBank } from '../../quiz/types.ts'
import { BIEGEN_LEVEL1 } from './biegen1.ts'
import { BIEGEN_LEVEL2 } from './biegen2.ts'
import { BIEGEN_LEVEL3 } from './biegen3.ts'

// Fragensammlung „Biegen“ (M15 Schritt 5)
export const BIEGEN_BANK: QuestionBank = { course: 'kon-biegen', questions: [...BIEGEN_LEVEL1, ...BIEGEN_LEVEL2, ...BIEGEN_LEVEL3], retired: [] }
