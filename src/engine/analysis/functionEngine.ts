import type { FreeTask, FreeVerdict } from '../check/freeTask.ts'
import { contains } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import { substitute } from '../expr/substitute.ts'
import { type Expr, variable } from '../expr/types.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Level, type TaskRef, blockSeed, randomSeed, seedBlock } from '../tasks/taskNumber.ts'
import { functionErrorRule } from './functionErrorRules.ts'
import { type IntervalSet, samplesIn, samplesInAt } from './interval.ts'
import { type InverseTask, buildInverseTask } from './inverseTasks.ts'
import { type DomainTask, buildDomainTask } from './domainTasks.ts'
import { PARAM_REF, paramEnv } from './param.ts'
import { prepareWaveFree } from './waveFree.ts'
import { type WaveTask, buildWaveTask, isWaveBlock } from './waveTasks.ts'

// Engine der Tätigkeit „Funktionen“ (M13 Schritt 5a-1) für die Oberfläche (ui/courseEngines.ts): Bausteine
// „Umkehrfunktion“ (Nummern „umkehr.3-4711“) und seit M13 Schritt 5a-3 „Definitionsbereich und Wertemenge“
// („bereiche.3-4711“, domainTasks.ts), seit Schritt 5b-1 „Graph ablesen“ („ablesen.3-4711“, waveTasks.ts; frei: die
// gefragten Werte in Kästchen, waveFree.ts). Freier Modus: die Umkehrfunktion f^{-1}(x) eintippen; jede
// gleichwertige Form zählt (geprüft im Definitionsbereich von f^{-1}). Aufgaben zu Definitionsbereich und Wertemenge gehen
// im freien Modus geführt (hasFunctionFreeTask), wie Wissensfragen in Chemie. Seit M14 Schritt 4 ist „Graph ablesen“ geteilt in
// Schwingungen („ablesen.3-4711“), Arkustangens („arkustangens.3-4711“, ab Stufe 3) und Exponentialfunktion
// („exponential.3-4711“); die Bausteine verteilen sich auf die Themen Grundbegriffe, Umkehrfunktionen, Exponential- und
// Logarithmusfunktionen sowie Trigonometrische, Arkus- und Hyperbelfunktionen (ui/catalog.ts).

export const FUNCTION_BLOCK_IDS = ['umkehr', 'bereiche', 'ablesen', 'arkustangens', 'exponential'] as const
export type FunctionBlock = (typeof FUNCTION_BLOCK_IDS)[number]

// Baustein ab einer Stufe (sonst ab Stufe 1) und Gewicht beim Ziehen (sonst 1): der Arkustangens neben den Schwingungen etwa
// so oft wie bis M14 Schritt 4 im gemeinsamen Baustein (30 %)
const FIRST_LEVEL: Partial<Record<FunctionBlock, Level>> = { arkustangens: 3 }
const WEIGHT: Partial<Record<FunctionBlock, number>> = { arkustangens: 3 / 7 }

export type FunctionTask = InverseTask | DomainTask | WaveTask
const isDomainRef = (ref: TaskRef) => seedBlock(ref.seed)?.block === 'bereiche'
const isWaveRef = (ref: TaskRef) => isWaveBlock(seedBlock(ref.seed)?.block)

export function buildFunctionTask(ref: TaskRef): FunctionTask {
  // Nummern ohne Baustein bauen eine Umkehrfunktion
  return isDomainRef(ref) ? buildDomainTask(ref) : isWaveRef(ref) ? buildWaveTask(ref) : buildInverseTask(ref)
}

// Gibt es die Aufgabe im freien Modus? (Definitionsbereich und Wertemenge: nein, geführt)
export const hasFunctionFreeTask = (ref: TaskRef): boolean => !isDomainRef(ref)

export const planFunctionTask = (ref: TaskRef): GuidedTaskBase => buildFunctionTask(ref)
export const functionForm = (ref: TaskRef): string => buildFunctionTask(ref).form
export const functionExampleLatex = (ref: TaskRef): string => buildFunctionTask(ref).functionLatex

// Baustein unter den angekreuzten, die es in der Stufe gibt (gewichtet); ohne solche die Umkehrfunktion
export function nextFunctionSeed(level: Level, parts?: ReadonlySet<string>): number {
  const chosen = FUNCTION_BLOCK_IDS.filter((id) => (!parts || parts.has(id)) && level >= (FIRST_LEVEL[id] ?? 1))
  const total = chosen.reduce((sum, id) => sum + (WEIGHT[id] ?? 1), 0)
  let rest = Math.random() * total
  const block = chosen.find((id) => (rest -= WEIGHT[id] ?? 1) < 0) ?? chosen.at(-1) ?? FUNCTION_BLOCK_IDS[0]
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

// Werte des Parameters, für die eine Eingabe stimmen muss (M13 Schritt 5a-2b): klein, mittel, groß
const PARAM_TRIES: readonly number[] = [PARAM_REF, 0.43, 1.6, 5.3]

// Prüfstellen je Wert des Parameters: Stellen aus der Menge bei diesem Wert, ohne Parameter wie bisher
type Probe = { readonly env: Readonly<Record<string, number>>; readonly xs: readonly number[] }
function probesOf(sets: readonly IntervalSet[], withParam: boolean): Probe[] {
  if (!withParam) return [{ env: {}, xs: sets.flatMap((s) => samplesIn(s, 4)) }]
  return PARAM_TRIES.map((p) => ({ env: paramEnv(p), xs: sets.flatMap((s) => samplesInAt(s, p, 4)) }))
}
// gleich an allen Prüfstellen, mit Parameter für jeden Wert
function sameOn(a: Expr, b: Expr, probes: readonly Probe[]): boolean {
  return probes.every(({ env, xs }) => {
    let compared = 0
    for (const x of xs) {
      const u = evaluate(a, { ...env, x })
      const v = evaluate(b, { ...env, x })
      if (!Number.isFinite(v)) continue
      if (!Number.isFinite(u) || !close(u, v)) return false
      compared++
    }
    return compared >= 3
  })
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
export function checkInverseAnswer(task: Pick<InverseTask, 'analysis' | 'result' | 'wrongInverses' | 'expr' | 'param'>, latex: string, first: readonly { readonly expr: Expr; readonly rule: string }[] = []): FreeVerdict {
  if (latex.replace(/\\left|\\right|\s/g, '') === '') return { kind: 'unreadable', title: 'Gib zuerst eine Funktion ein.' }
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { kind: 'unreadable', title: 'Das kann ich nicht lesen.', message: parsed.message }
  const others = (latex.match(LETTERS) ?? []).filter((l) => !FUNCTION_WORDS.has(l) && l !== 'x' && l !== 'y' && l !== task.param)
  if (others.length > 0) return { kind: 'unreadable', title: task.param ? `Verwende nur die Variable $x$ und den Parameter $${task.param}$.` : 'Verwende nur die Variable $x$.' }
  // mit Parameter (M13 Schritt 5a-2b): Die Eingabe muss für mehrere Werte des Parameters stimmen
  if (task.param) return checkWithParam(task, parsed.expr, first)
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

// wie oben, mit Parameter: verglichen für mehrere Werte des Parameters, je an Stellen aus W_f (bzw. auch D_f) bei diesem Wert
function checkWithParam(task: Pick<InverseTask, 'analysis' | 'result' | 'wrongInverses' | 'expr' | 'param'>, input: Expr, first: readonly { readonly expr: Expr; readonly rule: string }[]): FreeVerdict {
  const inRange = probesOf([task.analysis.range], true)
  if (contains(input, 'y')) {
    const solvedRight = !contains(input, 'x') && sameOn(substitute(input, 'y', X), task.result, inRange)
    return errorVerdict('fkt-not-swapped', solvedRight ? 'Richtig aufgelöst. Schreibe die Umkehrfunktion jetzt mit der Variablen $x$.' : undefined)
  }
  if (!contains(input, 'x')) return { kind: 'wrong', title: 'Noch nicht richtig.', message: 'Die Umkehrfunktion hängt von $x$ ab: Löse $y = f(x)$ nach $x$ auf und vertausche dann $x$ und $y$.' }
  if (sameOn(input, task.result, inRange)) return { kind: 'correct', title: 'Richtig!', answer: input }
  const wide = probesOf([task.analysis.range, task.analysis.domain], true)
  for (const w of [...first, ...task.wrongInverses]) if (sameOn(input, w.expr, wide)) return errorVerdict(w.rule)
  if (sameOn(input, task.expr, wide)) return { kind: 'wrong', title: 'Noch nicht richtig.', message: 'Das ist $f$ selbst. Setze $y = f(x)$, löse nach $x$ auf und vertausche dann $x$ und $y$.' }
  // ohne den Parameter: mit einer Zahl statt des Buchstabens gerechnet
  if (task.param && !contains(input, task.param)) return { kind: 'wrong', title: 'Noch nicht richtig.', message: `Die Umkehrfunktion hängt auch von $${task.param}$ ab. Rechne mit dem Buchstaben $${task.param}$ wie mit einer festen Zahl, ohne ihn zu ersetzen.` }
  return { kind: 'wrong', title: 'Noch nicht richtig.', message: `Prüfe mit Zahlen: Wähle einen Wert für $${task.param}$ und eine Zahl $u$; setzt du $f(u)$ in deine Funktion ein, muss wieder $u$ herauskommen.` }
}

export function prepareFunctionFree(ref: TaskRef): FreeTask {
  // Definitionsbereich und Wertemenge haben (noch) keinen freien Modus: Die Oberfläche fragt vorher hasFunctionFreeTask
  if (isDomainRef(ref)) throw new Error('Definitionsbereich und Wertemenge gibt es nur geführt')
  if (isWaveRef(ref)) return prepareWaveFree(buildWaveTask(ref))
  const task = buildInverseTask(ref)
  return {
    answerLabel: 'f^{-1}(x) =',
    inputLabel: 'Deine Umkehrfunktion',
    keyboard: task.param ? { kind: 'inverse', param: task.param } : { kind: 'inverse' },
    check: (latex) => checkInverseAnswer(task, latex),
  }
}
