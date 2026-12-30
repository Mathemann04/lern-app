import type { QuestionBank } from '../../quiz/types.ts'
import { SCHWEISSTEILE_LEVEL1 } from './schweissteile1.ts'
import { SCHWEISSTEILE_LEVEL2 } from './schweissteile2.ts'
import { SCHWEISSTEILE_LEVEL3 } from './schweissteile3.ts'

// Fragensammlung „Gestaltung von Schweißverbindungen“ (M15 Schritt 6)
export const SCHWEISSTEILE_BANK: QuestionBank = { course: 'kon-schweissteile', questions: [...SCHWEISSTEILE_LEVEL1, ...SCHWEISSTEILE_LEVEL2, ...SCHWEISSTEILE_LEVEL3], retired: [] }
