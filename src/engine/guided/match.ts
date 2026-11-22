import type { GuidedStep, MatchRow } from './types.ts'

// Zuordnen (N1b) und Beschriften (M5 Schritt 2c-2): Ist das gewählte Ziel in dieser Zeile richtig? Richtig ist das Ziel der
// Zeile und jedes, das sie ausdrücklich auch gelten lässt (alsoRight, z. B. „Soliduslinie“ für die eutektische Waagrechte)
export const isRightTarget = (row: MatchRow, target: string | undefined): boolean =>
  target !== undefined && (target === row.answer || (row.alsoRight ?? []).some((a) => a.target === target))

// Kann in diesem Schritt der Fehler errorId passieren? Als falsche Antwort, als typische Verwechslung einer Zeile (Zuordnen,
// Beschriften) oder als typische falsche Reihenfolge (Ordnen); für das gezielte Üben
export const stepShowsError = (step: GuidedStep, errorId: string): boolean =>
  step.choices.some((c) => c.errorRuleId === errorId) ||
  (step.match?.rows ?? []).some((r) => r.traps.some((t) => t.errorRuleId === errorId)) ||
  (step.order?.traps ?? []).some((t) => t.errorRuleId === errorId)
