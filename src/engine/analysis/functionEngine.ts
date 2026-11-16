import type { FreeTask, FreeVerdict } from '../check/freeTask.ts'
import { contains } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import { substitute } from '../expr/substitute.ts'
import { type Expr, variable } from '../expr/types.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Level, type TaskRef, blockSeed, randomSeed, seedBlock } from '../tasks/taskNumber.ts'
import { functionErrorRule } from './functionErrorRules.ts'
import { samplesIn } from './interval.ts'
import { type InverseTask, buildInverseTask } from './inverseTasks.ts'

// Engine der Tätigkeit „Funktionen“ (M13 Schritt 5a-1) für die Oberfläche (ui/courseEngines.ts): bisher der Baustein
// „Umkehrfunktion“ (Nummern „umkehr.3-4711“), später „Definitionsbereich und Wertemenge“ und „Graph ablesen“. Freier
// Modus: die Umkehrfunktion f^{-1}(x) eintippen; jede gleichwertige Form zählt (geprüft im Definitionsbereich von f^{-1}).

export const FUNCTION_BLOCK_IDS = ['umkehr'] as const
export type FunctionBlock = (typeof FUNCTION_BLOCK_IDS)[number]

export function buildFunctionTask(ref: TaskRef): InverseTask {
  // bisher nur ein Baustein; Nummern ohne Baustein bauen ebenfalls eine Umkehrfunktion
  void seedBlock(ref.seed)
  return buildInverseTask(ref)
}

export const planFunctionTask = (ref: TaskRef): GuidedTaskBase => buildFunctionTask(ref)
export const functionForm = (ref: TaskRef): string => buildFunctionTask(ref).form
export const functionExampleLatex = (ref: TaskRef): string => buildFunctionTask(ref).functionLatex

export function nextFunctionSeed(_level: Level, parts?: ReadonlySet<string>): number {
  const chosen = FUNCTION_BLOCK_IDS.filter((id) => !parts || parts.has(id))
  const block = chosen.length > 0 ? chosen[Math.floor(Math.random() * chosen.length)] : FUNCTION_BLOCK_IDS[0]
  return blockSeed(block, randomSeed())
}

// ---------------------------------------------------------------- freier Modus

const X = variable('x')
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b))

// Stimmen zwei Terme in x an den Stellen überein? (mindestens drei Stellen, an denen beide definiert sind)
function sameAt(a: Expr, b: Expr, xs: readonly number[]): boolean {
  let compared = 0
  for (const x of xs) {
    const u = evaluate(a, { x })
    const v = evaluate(b, { x })
    if (!Number.isFinite(v)) continue
    if (!Number.isFinite(u) || !close(u, v)) return false
    compared++
  }
  return compared >= 3
}

const LETTERS = /\\[a-zA-Z]+|[a-zA-Z]/g
const FUNCTION_WORDS = new Set(['\\ln', '\\sqrt', '\\frac', '\\left', '\\right', '\\cdot', '\\exp', 'e'])

function errorVerdict(rule: string, message?: string): FreeVerdict {
  const r = functionErrorRule(rule)
  return { kind: 'wrong', title: 'Noch nicht richtig.', ...(message ? { message } : {}), error: { id: rule, name: r.name, why: r.why } }
}

// auch für die Klausuraufgabe „Umkehrfunktion“ (mathExam/inverseFunction.ts), dort ohne Nummer der Tätigkeit; first: falsche
// Umkehrfunktionen, die zuerst geprüft werden (die falschen Antworten der Frage: Passt eine Eingabe zu zwei Fehlern, zählt der,
// den die Antwort nennt)
export function checkInverseAnswer(task: Pick<InverseTask, 'analysis' | 'result' | 'wrongInverses' | 'expr'>, latex: string, first: readonly { readonly expr: Expr; readonly rule: string }[] = []): FreeVerdict {
  if (latex.replace(/\\left|\\right|\s/g, '') === '') return { kind: 'unreadable', title: 'Gib zuerst eine Funktion ein.' }
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { kind: 'unreadable', title: 'Das kann ich nicht lesen.', message: parsed.message }
  const others = (latex.match(LETTERS) ?? []).filter((l) => !FUNCTION_WORDS.has(l) && l !== 'x' && l !== 'y')
  if (others.length > 0) return { kind: 'unreadable', title: 'Verwende nur die Variable $x$.' }
  const xs = samplesIn(task.analysis.range, 4)
  const input = parsed.expr
  if (contains(input, 'y')) {
    // nach y aufgelöst und nicht getauscht
    const solvedRight = !contains(input, 'x') && sameAt(substitute(input, 'y', X), task.result, xs)
    return errorVerdict('fkt-not-swapped', solvedRight ? 'Richtig aufgelöst. Schreibe die Umkehrfunktion jetzt mit der Variablen $x$.' : undefined)
  }
  if (!contains(input, 'x')) return { kind: 'wrong', title: 'Noch nicht richtig.', message: 'Die Umkehrfunktion hängt von $x$ ab: Löse $y = f(x)$ nach $x$ auf und vertausche dann $x$ und $y$.' }
  if (sameAt(input, task.result, xs)) return { kind: 'correct', title: 'Richtig!', answer: input }
  // typische Fehler: falsch aufgelöst (mit Folgefehlern), Kehrwert, an der x-Achse gespiegelt. Kehrwert und Spiegelbild sind
  // Formeln mit f, oft nur im Definitionsbereich von f definiert: dort auch vergleichen (M13 Schritt 5a-2a)
  const wide = [...xs, ...samplesIn(task.analysis.domain, 4)]
  for (const w of [...first, ...task.wrongInverses]) if (sameAt(input, w.expr, wide)) return errorVerdict(w.rule)
  if (sameAt(input, task.expr, wide)) return { kind: 'wrong', title: 'Noch nicht richtig.', message: 'Das ist $f$ selbst. Setze $y = f(x)$, löse nach $x$ auf und vertausche dann $x$ und $y$.' }
  return { kind: 'wrong', title: 'Noch nicht richtig.', message: 'Prüfe mit einer Zahl: Setzt du $f(a)$ in deine Funktion ein, muss wieder $a$ herauskommen.' }
}

export function prepareFunctionFree(ref: TaskRef): FreeTask {
  const task = buildFunctionTask(ref)
  return {
    answerLabel: 'f^{-1}(x) =',
    inputLabel: 'Deine Umkehrfunktion',
    keyboard: { kind: 'inverse' },
    check: (latex) => checkInverseAnswer(task, latex),
  }
}
