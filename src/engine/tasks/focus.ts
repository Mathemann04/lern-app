import { allNodes, derive } from '../derive/derive.ts'
import { errorRule, wrongAnswers } from '../derive/errorRules.ts'
import { deriveImplicit, implicitWrongAnswers } from '../derive/implicit.ts'
import { type PrepareKind, prepareMistake } from '../derive/prepare.ts'
import type { RuleId } from '../derive/rules.ts'
import type { Equation, Expr } from '../expr/types.ts'
import { planGuidedTask } from '../guided/plan.ts'
import type { Rng } from '../random/rng.ts'
import { type DerivativeTask, generateDerivativeTask } from './derivativeTerms.ts'
import { type DerivBlock, type DerivPrepare, type DerivTrap, derivativeMains, derivativePlan, derivativePrepare, derivativeTrap } from './derivativeRecipes.ts'
import { type Level, MAX_SEED, type TaskRef, blockSeed } from './taskNumber.ts'

// Gezieltes Üben: Aufgaben, in denen ein bestimmter typischer Fehler passieren kann.
// „Kann passieren" heißt: Die Fehlerregel liefert bei dieser Aufgabe ein eigenes falsches
// Ergebnis, das sich von der Lösung und den anderen typischen Fehlern unterscheidet.
// Dann zeigt der geführte Modus es meist als Antwort (siehe focus im Schrittplaner); findTaskWithError sieht zur
// Sicherheit im Schrittplan nach, denn ein Schritt vergleicht an seinen eigenen Stellen (bei x^{arctan x} ist arcsin
// statt arctan im Schritt nur zwischen 0 und 1 definiert und fällt dort weg).

export function errorPossible(expr: Expr, errorId: string): boolean {
  return check(expr, errorId) === 'possible'
}

// 'rule-missing': schnelle Vorprüfung gescheitert, die Regel des Fehlers kommt nicht vor
function checkTask(task: DerivativeTask, errorId: string): 'possible' | 'impossible' | 'rule-missing' {
  if (task.kind === 'implicit') return checkImplicit(task.equation, errorId)
  if (task.kind === 'function') return check(task.expr, errorId)
  // zweite Ableitung: der Fehler beim ersten oder beim zweiten Ableiten
  const first = check(task.expr, errorId)
  return first === 'possible' ? first : check(derive(task.expr).result, errorId)
}

// Implizit: Der Fehler erscheint beim Ableiten beider Seiten als Antwort
function checkImplicit(equation: Equation, errorId: string): 'possible' | 'impossible' | 'rule-missing' {
  const { rule } = errorRule(errorId)
  const d = deriveImplicit(equation)
  if (![d.left, d.right].flatMap(allNodes).some((n) => n.rule === rule)) return 'rule-missing'
  return implicitWrongAnswers(equation, d).some((w) => w.errorRule.id === errorId) ? 'possible' : 'impossible'
}

function check(expr: Expr, errorId: string): 'possible' | 'impossible' | 'rule-missing' {
  const { rule } = errorRule(errorId)
  const root = derive(expr)
  if (!allNodes(root).some((n) => n.rule === rule)) return 'rule-missing'
  return wrongAnswers(expr, root).some((w) => w.errorRule.id === errorId) ? 'possible' : 'impossible'
}

// Je Stufe viele Aufgaben würfeln, aber nur wenige genau prüfen (alle falschen Ergebnisse ausrechnen dauert einige
// Millisekunden). Seit M13 Schritt 4a-1 Aufgaben mit Baustein: der Baustein, zu dem die Regel des Fehlers gehört (bei
// Faktor, Summe und Konstante irgendeiner); so finden sich auch seltene Fehler wie beim Areakosinus schnell.
const TRIES_PER_LEVEL = 150
const CHECKS_PER_LEVEL = 40

const BLOCK_OF_RULE: Partial<Record<RuleId, DerivBlock>> = {
  power: 'potenzen',
  rewrite: 'potenzen',
  exp: 'exp',
  expBase: 'exp',
  ln: 'log',
  logBase: 'log',
  sin: 'winkel',
  cos: 'winkel',
  tan: 'winkel',
  arcsin: 'arkus',
  arccos: 'arkus',
  arctan: 'arkus',
  sinh: 'hyperbel',
  cosh: 'hyperbel',
  tanh: 'hyperbel',
  arsinh: 'hyperbel',
  arcosh: 'hyperbel',
  artanh: 'hyperbel',
  product: 'produkt',
  quotient: 'quotient',
  chain: 'kette',
  logarithmic: 'logarithmisch',
  dependent: 'implizit',
}

// Fehler, die nur mit einer Falle der Klausur vorkommen (M13 Schritt 4a-2): nur Nummern mit dieser Falle prüfen. Ob eine
// Nummer die Falle hat, steht ohne Bauen fest (derivativeTrap); so ist die Suche trotz seltener Fallen schnell.
const TRAP_OF_ERROR: Partial<Record<string, DerivTrap>> = {
  'abl-konstante-abgeleitet': 'konstante',
  'abl-konstanter-faktor-abgeleitet': 'faktor',
  'abl-potenz-wie-exponentialfunktion': 'x-hoch-e',
  'abl-x-hoch-e-wie-e-funktion': 'x-hoch-e',
  'abl-quadrat-im-argument': 'quadrat',
}
// So viele Nummern werden bei einer Falle höchstens vorab angesehen (ohne zu bauen)
const TRAP_LOOKUPS = 6000

// Fehler beim Umformen vor dem Ableiten (M13 Schritt 4a-3): nur Nummern mit Summand zum Umformen dieser Art prüfen
const PREPARE_OF_KIND: Readonly<Record<PrepareKind, DerivPrepare>> = { ln: 'ln-zerlegen', potenz: 'potenz-schreiben' }

function findPrepared(errorId: string, kind: DerivPrepare, levels: readonly Level[], rng: Rng): TaskRef | null {
  for (const level of levels) {
    if (level < 3) continue
    const mains = derivativeMains(level)
    let checks = 0
    for (let i = 0; i < TRAP_LOOKUPS && checks < CHECKS_PER_LEVEL; i++) {
      const [main, s] = [rng.pick(mains), rng.int(1, MAX_SEED)]
      const entry = derivativePlan(main, level, s)
      if (!entry || derivativePrepare(entry, main, level, s) !== kind) continue
      checks++
      const ref = { level, seed: blockSeed(main, s) }
      if (shownInPlan(ref, errorId)) return ref
    }
  }
  return null
}

// Sucht eine passende Aufgabe, zuerst in der ersten der genannten Stufen
export function findTaskWithError(errorId: string, levels: readonly Level[], rng: Rng): TaskRef | null {
  const mistake = prepareMistake(errorId)
  if (mistake) return findPrepared(errorId, PREPARE_OF_KIND[mistake.kind], levels, rng)
  const rule = errorRule(errorId).rule
  // implizite Fehler an Regeln wie Produkt oder Konstante gibt es nur beim impliziten Ableiten
  const own = errorId.startsWith('implicit-') ? 'implizit' : BLOCK_OF_RULE[rule]
  const trap = TRAP_OF_ERROR[errorId]
  for (const level of levels) {
    if (trap && level < 3) continue
    const mains = own ? [own] : derivativeMains(level)
    let checks = 0
    let tries = 0
    for (let i = 0; i < (trap ? TRAP_LOOKUPS : TRIES_PER_LEVEL) && tries < TRIES_PER_LEVEL && checks < CHECKS_PER_LEVEL; i++) {
      const [main, s] = [rng.pick(mains), rng.int(1, MAX_SEED)]
      if (trap) {
        const entry = derivativePlan(main, level, s)
        if (!entry || derivativeTrap(entry, main, level, s) !== trap) continue
      }
      tries++
      const ref = { level, seed: blockSeed(main, s) }
      const { task } = generateDerivativeTask(ref)
      const result = checkTask(task, errorId)
      if (result === 'possible' && shownInPlan(ref, errorId)) return ref
      if (result !== 'rule-missing') checks++
    }
  }
  return null
}

const shownInPlan = (ref: TaskRef, errorId: string) => planGuidedTask(ref, errorId).steps.some((s) => s.choices.some((c) => c.errorRuleId === errorId))
