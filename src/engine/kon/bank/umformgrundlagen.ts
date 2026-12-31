import type { QuestionBank } from '../../quiz/types.ts'
import { UMFORM_LEVEL1 } from './umformgrundlagen1.ts'
import { UMFORM_LEVEL2 } from './umformgrundlagen2.ts'
import { UMFORM_LEVEL3 } from './umformgrundlagen3.ts'

// Fragensammlung „Grundlagen der Umformtechnik“ (M15 Schritt 8)
export const UMFORM_BANK: QuestionBank = { course: 'kon-umformgrundlagen', questions: [...UMFORM_LEVEL1, ...UMFORM_LEVEL2, ...UMFORM_LEVEL3], retired: [] }
