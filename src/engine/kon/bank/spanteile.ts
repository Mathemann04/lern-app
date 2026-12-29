import type { QuestionBank } from '../../quiz/types.ts'
import { SPANTEILE_LEVEL1 } from './spanteile1.ts'
import { SPANTEILE_LEVEL2 } from './spanteile2.ts'
import { SPANTEILE_LEVEL3 } from './spanteile3.ts'

// Fragensammlung „Gestaltung spanend gefertigter Teile“ (M15 Schritt 3b)
export const SPANTEILE_BANK: QuestionBank = { course: 'kon-spanteile', questions: [...SPANTEILE_LEVEL1, ...SPANTEILE_LEVEL2, ...SPANTEILE_LEVEL3], retired: [] }
