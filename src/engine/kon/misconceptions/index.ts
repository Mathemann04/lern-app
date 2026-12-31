import type { Explanation, MisconceptionName } from '../../quiz/types.ts'
import { KON_ERROR_RULES } from '../errorRules.ts'
import { ADDITIV_MISCONCEPTIONS } from './additiv.ts'
import { ADDITIV_WHY } from './additivWhy.ts'
import { DRUCKTEILE_MISCONCEPTIONS } from './druckteile.ts'
import { DRUCKTEILE_WHY } from './druckteileWhy.ts'
import { BIEGEN_MISCONCEPTIONS } from './biegen.ts'
import { BIEGEN_WHY } from './biegenWhy.ts'
import { DIN_MISCONCEPTIONS } from './din8580.ts'
import { DIN_WHY } from './din8580Why.ts'
import { GIESS_MISCONCEPTIONS } from './giessverfahren.ts'
import { GIESS_WHY } from './giessverfahrenWhy.ts'
import { GRUND_MISCONCEPTIONS } from './grundsaetze.ts'
import { GRUND_WHY } from './grundsaetzeWhy.ts'
import { GUSS_MISCONCEPTIONS } from './gusswerkstoffe.ts'
import { GUSS_WHY } from './gusswerkstoffeWhy.ts'
import { KOSTEN_MISCONCEPTIONS } from './kosten.ts'
import { KOSTEN_WHY } from './kostenWhy.ts'
import { MONTAGE_MISCONCEPTIONS } from './montage.ts'
import { MONTAGE_WHY } from './montageWhy.ts'
import { PRODUKTION_MISCONCEPTIONS } from './produktion.ts'
import { PRODUKTION_WHY } from './produktionWhy.ts'
import { LOETEN_MISCONCEPTIONS } from './loeten.ts'
import { LOETEN_WHY } from './loetenWhy.ts'
import { SCHWEISSTEILE_MISCONCEPTIONS } from './schweissteile.ts'
import { SCHWEISSTEILE_WHY } from './schweissteileWhy.ts'
import { SPANTEILE_MISCONCEPTIONS } from './spanteile.ts'
import { SPANTEILE_WHY } from './spanteileWhy.ts'
import { UMFORM_MISCONCEPTIONS } from './umformgrundlagen.ts'
import { UMFORM_WHY } from './umformgrundlagenWhy.ts'
import { UMFORMTEILE_MISCONCEPTIONS } from './umformteile.ts'
import { UMFORMTEILE_WHY } from './umformteileWhy.ts'

// Denkfehler je Thema mit ihren Erklärungen. In Konstruktion tragen auch die erzeugten Aufgaben Denkfehler; wo gerechnet wird (seit
// Schritt 2), kommen die Rechenfehler aus errorRules.ts dazu.

export type KonMisconceptions = { readonly names: readonly MisconceptionName[]; readonly why: Readonly<Record<string, Explanation>> }

export const KON_MISCONCEPTIONS: Readonly<Record<string, KonMisconceptions>> = {
  'kon-additiv': { names: ADDITIV_MISCONCEPTIONS, why: ADDITIV_WHY },
  'kon-druckteile': { names: DRUCKTEILE_MISCONCEPTIONS, why: DRUCKTEILE_WHY },
  'kon-biegen': { names: BIEGEN_MISCONCEPTIONS, why: BIEGEN_WHY },
  'kon-din8580': { names: DIN_MISCONCEPTIONS, why: DIN_WHY },
  'kon-giessverfahren': { names: GIESS_MISCONCEPTIONS, why: GIESS_WHY },
  'kon-grundsaetze': { names: GRUND_MISCONCEPTIONS, why: GRUND_WHY },
  'kon-gusswerkstoffe': { names: GUSS_MISCONCEPTIONS, why: GUSS_WHY },
  'kon-kosten': { names: KOSTEN_MISCONCEPTIONS, why: KOSTEN_WHY },
  'kon-montage': { names: MONTAGE_MISCONCEPTIONS, why: MONTAGE_WHY },
  'kon-produktion': { names: PRODUKTION_MISCONCEPTIONS, why: PRODUKTION_WHY },
  'kon-loeten': { names: LOETEN_MISCONCEPTIONS, why: LOETEN_WHY },
  'kon-schweissteile': { names: SCHWEISSTEILE_MISCONCEPTIONS, why: SCHWEISSTEILE_WHY },
  'kon-spanteile': { names: SPANTEILE_MISCONCEPTIONS, why: SPANTEILE_WHY },
  'kon-umformgrundlagen': { names: UMFORM_MISCONCEPTIONS, why: UMFORM_WHY },
  'kon-umformteile': { names: UMFORMTEILE_MISCONCEPTIONS, why: UMFORMTEILE_WHY },
}

const ALL_WHY = new Map<string, Explanation>([...Object.values(KON_MISCONCEPTIONS).flatMap((m) => Object.entries(m.why)), ...KON_ERROR_RULES.map((r) => [r.id, r.why] as const)])

export function konWhy(id: string): Explanation {
  const why = ALL_WHY.get(id)
  if (!why) throw new Error(`Kein Fehler ${id} in Konstruktion`)
  return why
}
