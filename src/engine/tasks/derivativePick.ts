import { equationToLatex, toLatex } from '../expr/print.ts'
import { generateDerivativeTask } from './derivativeTerms.ts'
import { type DerivBlock, MAIN_WEIGHT, derivativeMains, derivativePlan } from './derivativeRecipes.ts'
import { type Level, MAX_SEED, type TaskRef, blockSeed, randomSeed } from './taskNumber.ts'

// Ziehen beim Ableiten mit Bausteinen (M13 Schritt 4a-1): erst ein angekreuzter Baustein, zu dem es in der Stufe Aufgaben
// aus der Auswahl gibt (gewichtet mit MAIN_WEIGHT), dann Nummern, bis ihr Bauplan nur angekreuzte Bausteine hat. Das prüft
// derivativePlan, ohne die Aufgabe zu bauen. Ohne Auswahl (parts undefined) zählen alle Bausteine.

function weighted(mains: readonly DerivBlock[], random: () => number): DerivBlock {
  const total = mains.reduce((sum, b) => sum + MAIN_WEIGHT[b], 0)
  let r = random() * total
  for (const b of mains) {
    r -= MAIN_WEIGHT[b]
    if (r < 0) return b
  }
  return mains[mains.length - 1]
}

const fits = (main: DerivBlock, level: Level, s: number, parts?: ReadonlySet<string>) => {
  const entry = derivativePlan(main, level, s)
  return entry !== null && (!parts || entry.combo.every((b) => parts.has(b)))
}

export function nextDerivativeSeed(level: Level, parts?: ReadonlySet<string>, random: () => number = Math.random): number {
  const mains = derivativeMains(level, parts)
  // Die Oberfläche lässt eine Auswahl ohne Aufgaben gar nicht erst üben; dann notfalls irgendeine Aufgabe der Stufe
  if (mains.length === 0) return blockSeed('potenzen', randomSeed())
  const main = weighted(mains, random)
  for (let i = 0; i < 4000; i++) {
    const s = 1 + Math.floor(random() * MAX_SEED)
    if (fits(main, level, s, parts)) return blockSeed(main, s)
  }
  // sehr enge Auswahl: der Reihe nach suchen (es gibt sicher eine, derivativeMains hat sie gefunden)
  for (let s = 1; s <= MAX_SEED; s++) if (fits(main, level, s, parts)) return blockSeed(main, s)
  return blockSeed(main, 1)
}

// Die Aufgabe als Formel, z. B. als Beispiel aus der Auswahl auf der Seite der Tätigkeit
export function derivativeExampleLatex(ref: TaskRef): string {
  const { task } = generateDerivativeTask(ref)
  if (task.kind === 'implicit') return equationToLatex(task.equation)
  return task.kind === 'second' ? `f(x) = ${toLatex(task.expr)},\\quad f''(x) = \\;?` : `f(x) = ${toLatex(task.expr)}`
}
