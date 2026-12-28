import type { Explanation, MisconceptionName } from '../../quiz/types.ts'
import { GIESS_MISCONCEPTIONS } from './giessverfahren.ts'
import { GIESS_WHY } from './giessverfahrenWhy.ts'

// Denkfehler je Thema mit ihren Erklärungen. In Konstruktion tragen auch die erzeugten Aufgaben Denkfehler (keine eigene Liste).

export type KonMisconceptions = { readonly names: readonly MisconceptionName[]; readonly why: Readonly<Record<string, Explanation>> }

export const KON_MISCONCEPTIONS: Readonly<Record<string, KonMisconceptions>> = {
  'kon-giessverfahren': { names: GIESS_MISCONCEPTIONS, why: GIESS_WHY },
}

const ALL_WHY = new Map(Object.values(KON_MISCONCEPTIONS).flatMap((m) => Object.entries(m.why)))

export function konWhy(id: string): Explanation {
  const why = ALL_WHY.get(id)
  if (!why) throw new Error(`Kein Denkfehler ${id} in Konstruktion`)
  return why
}
