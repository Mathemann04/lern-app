import type { Explanation } from '../quiz/types.ts'
import { BIEGEN_ERROR_RULES } from './errorRulesBiegen.ts'
import { ADDITIV_ERROR_RULES, DRUCKTEILE_ERROR_RULES } from './errorRulesDruck.ts'
import { KOSTEN_ERROR_RULES } from './errorRulesKosten.ts'
import { MONTAGE_ERROR_RULES } from './errorRulesMontage.ts'
import { SCHWEISSTEILE_ERROR_RULES } from './errorRulesSchweissteile.ts'
import { SPANTEILE_ERROR_RULES } from './errorRulesSpanteile.ts'
import { UMFORM_ERROR_RULES } from './errorRulesUmform.ts'
import { UMFORMTEILE_ERROR_RULES } from './errorRulesUmformteile.ts'

// Typische Rechenfehler in Konstruktion (M15 ab Schritt 2, Katalog in docs/PLAN-M15.md, „Katalog der typischen Fehler“). Vorsilbe „kon-“,
// Denkfehler der Wissensfragen und Bilder „kon-mis-“ (misconceptions/). Der Text nennt den Fehler und die Regel, nie das Ergebnis des
// Schritts. course: Thema, zu dem der Fehler gehört.

export type KonErrorRule = {
  readonly id: string
  readonly course: string
  // kurzer Name (Text mit Formeln)
  readonly name: string
  // Katalogbeispiel als Formel (LaTeX)
  readonly wrongFormula: string
  readonly why: Explanation
}

export const KON_ERROR_RULES: readonly KonErrorRule[] = [...KOSTEN_ERROR_RULES, ...MONTAGE_ERROR_RULES, ...SPANTEILE_ERROR_RULES, ...BIEGEN_ERROR_RULES, ...UMFORMTEILE_ERROR_RULES, ...SCHWEISSTEILE_ERROR_RULES, ...UMFORM_ERROR_RULES, ...ADDITIV_ERROR_RULES, ...DRUCKTEILE_ERROR_RULES]
export const konErrorRulesOf = (course: string) => KON_ERROR_RULES.filter((r) => r.course === course)
