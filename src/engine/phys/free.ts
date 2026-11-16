import type { FreeTask, FreeVerdict } from '../check/freeTask.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { type QuantityVerdict, judgeQuantity } from '../quantity/judge.ts'
import { physErrorRule } from './errorRules.ts'

// Freier Modus der Physik (M10 Schritt 1a-3, docs/PLAN-M10.md „Rechnungen, frei“): Man tippt nur das Ergebnis ein, als
// Zahl mit Einheit; den Rechenweg deckt der Bildschirm des freien Modus aus den Schritten des geführten Modus auf
// (ui/free/FreeTaskScreen.tsx). Gebaut aus der Aufgabe des geführten Modus: Ergebnis ist der letzte Schritt mit Zahl
// (GuidedStep.numeric), nach ihm darf keiner mehr kommen.

// Urteil als Rückmeldung des freien Modus
export function quantityFeedback(verdict: QuantityVerdict): FreeVerdict {
  switch (verdict.kind) {
    case 'correct':
      return { kind: 'correct', title: 'Richtig!' }
    case 'close':
      // zählt nicht als Fehler
      return {
        kind: 'unfinished',
        title: 'Fast: Prüfe deine Rundung.',
        message: 'Rechne mit allen Ziffern weiter und runde erst am Ende auf drei gültige Ziffern. Das zählt nicht als Fehler.',
      }
    case 'error': {
      const rule = physErrorRule(verdict.rule)
      return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why: rule.why } }
    }
    case 'unit':
      return { kind: 'wrong', title: 'Falsche Einheit.', message: verdict.note }
    case 'wrong':
      return { kind: 'wrong', title: 'Das stimmt noch nicht.', message: 'Rechne noch einmal nach. Wenn du nicht weiterkommst: „Tipp anzeigen“ oder „Lösungsweg aufdecken“.' }
  }
}

// Hat die Aufgabe einen freien Modus? Dann ist ihr letzter Schritt das Ergebnis als Zahl.
export const hasPhysFree = (task: GuidedTaskBase) => task.steps.at(-1)?.numeric !== undefined

export function physFreeTask(task: GuidedTaskBase): FreeTask {
  const last = task.steps.at(-1)
  const answer = last?.numeric
  if (!last || !answer) throw new Error(`Aufgabe ${task.ref.level}-${task.ref.seed} hat keinen freien Modus`)
  // Bild „drei Skalen“ nur, wenn es nur die gegebene Skala zeigt (sonst verriete es ein Zwischenergebnis)
  const thermo = last.thermo && last.thermo.shown.length === 1 ? last.thermo : undefined
  return {
    answerLabel: '',
    inputLabel: 'Dein Ergebnis',
    // ohne Bedeutung: Die Zahl kommt über den Ziffernblock
    keyboard: { kind: 'vector' },
    check: () => ({ kind: 'unreadable', title: 'Tippe die Zahl über den Ziffernblock ein.' }),
    quantity: { label: task.answerLabel ? `${task.answerLabel} =` : '', answer, ...(thermo ? { thermo } : {}) },
    checkQuantity: (value, unit) => quantityFeedback(judgeQuantity(value, unit, answer)),
  }
}
