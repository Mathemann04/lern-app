import type { QuestionBank } from '../../quiz/types.ts'
import { DRUCKTEILE_LEVEL1 } from './druckteile1.ts'
import { DRUCKTEILE_LEVEL2 } from './druckteile2.ts'
import { DRUCKTEILE_LEVEL3 } from './druckteile3.ts'

// Fragensammlung „Gestaltung von 3D-Druck-Teilen“ (M15 Schritt 9)
export const DRUCKTEILE_BANK: QuestionBank = { course: 'kon-druckteile', questions: [...DRUCKTEILE_LEVEL1, ...DRUCKTEILE_LEVEL2, ...DRUCKTEILE_LEVEL3], retired: [] }
