import type { QuestionBank } from '../../quiz/types.ts'
import { GIESS_LEVEL1 } from './giessverfahren1.ts'
import { GIESS_LEVEL2 } from './giessverfahren2.ts'
import { GIESS_LEVEL3 } from './giessverfahren3.ts'

// Fragensammlung „Form- und Gießverfahren“ (M15 Schritt 1a), je Stufe eine Datei
export const GIESS_BANK: QuestionBank = { course: 'kon-giessverfahren', questions: [...GIESS_LEVEL1, ...GIESS_LEVEL2, ...GIESS_LEVEL3], retired: [] }
