import type { QuestionBank } from '../../quiz/types.ts'
import { MONTAGE_LEVEL1 } from './montage1.ts'
import { MONTAGE_LEVEL2 } from './montage2.ts'
import { MONTAGE_LEVEL3 } from './montage3.ts'

// Fragensammlung „Montagegerecht gestalten“ (M15 Schritt 3a)
export const MONTAGE_BANK: QuestionBank = { course: 'kon-montage', questions: [...MONTAGE_LEVEL1, ...MONTAGE_LEVEL2, ...MONTAGE_LEVEL3], retired: [] }
