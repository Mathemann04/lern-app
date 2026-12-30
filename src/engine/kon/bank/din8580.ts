import type { QuestionBank } from '../../quiz/types.ts'
import { DIN_LEVEL1 } from './din85801.ts'
import { DIN_LEVEL2 } from './din85802.ts'
import { DIN_LEVEL3 } from './din85803.ts'

// Fragensammlung „Einteilung nach DIN 8580“ (M15 Schritt 7)
export const DIN_BANK: QuestionBank = { course: 'kon-din8580', questions: [...DIN_LEVEL1, ...DIN_LEVEL2, ...DIN_LEVEL3], retired: [] }
