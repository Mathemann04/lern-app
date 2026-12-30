import type { QuestionBank } from '../../quiz/types.ts'
import { UMFORMTEILE_LEVEL1 } from './umformteile1.ts'
import { UMFORMTEILE_LEVEL2 } from './umformteile2.ts'
import { UMFORMTEILE_LEVEL3 } from './umformteile3.ts'

// Fragensammlung „Gestaltung von Umformteilen“, Teil Biegeteile (M15 Schritt 5; Schritt 10 ergänzt Tiefziehteile)
export const UMFORMTEILE_BANK: QuestionBank = { course: 'kon-umformteile', questions: [...UMFORMTEILE_LEVEL1, ...UMFORMTEILE_LEVEL2, ...UMFORMTEILE_LEVEL3], retired: [] }
