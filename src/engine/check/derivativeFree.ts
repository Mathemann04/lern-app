import { derive } from '../derive/derive.ts'
import { type PrepareKind, type PrepareMistake, partsSum, prepare, prepareMistakes } from '../derive/prepare.ts'
import { explainError, explainPrepareMistake, explainSolveMistake } from '../explain/texts.ts'
import { generateDerivativeTask } from '../tasks/derivativeTerms.ts'
import type { Expr } from '../expr/types.ts'
import type { TaskRef } from '../tasks/taskNumber.ts'
import { type FunctionAnswerContext, type Verdict, checkAnswer, oddPowersAsRoots, prepareAnswerCheck, prepareImplicitCheck, prepareSecondCheck, sameFunction } from './answer.ts'
import { clearlyDifferent } from './numeric.ts'
import type { FreeTask, FreeVerdict } from './freeTask.ts'

// Freier Modus beim Ableiten: die Prüfung aus answer.ts mit den Rückmeldungen für die Oberfläche
// second: gesucht ist die zweite Ableitung (M13 Schritt 4a-1)

export function derivativeFreeVerdict(v: Verdict, second = false): FreeVerdict {
  switch (v.kind) {
    case 'unreadable':
      return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: v.message }
    case 'correct':
      return { kind: 'correct', title: 'Richtig!' }
    case 'knownError':
      return { kind: 'wrong', title: 'Nicht ganz.', error: { id: v.wrong.errorRule.id, name: v.wrong.errorRule.name, why: explainError(v.wrong) } }
    case 'functionItself':
      return { kind: 'wrong', title: 'Nicht ganz.', message: second ? "Das ist die Funktion selbst. Gesucht ist ihre zweite Ableitung $f''(x)$." : "Das ist die Funktion selbst. Gesucht ist ihre Ableitung $f'(x)$." }
    case 'firstDerivative':
      return { kind: 'wrong', title: 'Fast!', message: "Das ist erst die erste Ableitung $f'(x)$. Leite sie noch einmal ab." }
    case 'wrongSign':
      return { kind: 'wrong', title: 'Fast!', message: 'Bis auf das Vorzeichen stimmt es. Prüfe, wo ein Minus hingehört.' }
    case 'wrongFactor':
      return { kind: 'wrong', title: 'Fast!', message: 'Bis auf einen Zahlenfaktor stimmt es. Prüfe die Zahlen vor den Termen.' }
    case 'solveMistake':
      return {
        kind: 'wrong',
        title: 'Fast!',
        message: 'Abgeleitet hast du richtig, aber beim Auflösen ist etwas schiefgegangen.',
        explanation: explainSolveMistake(v.mistake),
      }
    case 'keepY':
      return {
        kind: 'wrong',
        title: 'Nicht ganz.',
        message: "Lass $y$ im Ergebnis stehen. Beim impliziten Ableiten wird nicht nach $y$ aufgelöst: $y'$ darf $x$ und $y$ enthalten.",
      }
    case 'wrong':
      return {
        kind: 'wrong',
        title: 'Das stimmt noch nicht.',
        message: 'Rechne noch einmal nach. Wenn du nicht weiterkommst, helfen dir der Tipp, der Lösungsweg oder der geführte Modus.',
      }
  }
}

// Braucht die Antwort die Zahlen e oder π als Zeichen (x^e, π², ln π, e^π; Fallen der Klausur, M13 Schritt 4a-2)? e als Basis
// von e^{…} gibt es schon als Taste
export function needsConstantKeys(e: Expr): boolean {
  switch (e.kind) {
    case 'const':
      return e.name === 'e' || e.name === 'pi'
    case 'pow':
      return (e.base.kind === 'const' && e.base.name === 'e' ? false : needsConstantKeys(e.base)) || needsConstantKeys(e.exp)
    case 'add':
      return e.terms.some(needsConstantKeys)
    case 'mul':
      return e.factors.some(needsConstantKeys)
    case 'div':
      return needsConstantKeys(e.num) || needsConstantKeys(e.den)
    case 'log':
      return needsConstantKeys(e.base) || needsConstantKeys(e.arg)
    case 'neg':
    case 'root':
    case 'fn':
      return needsConstantKeys(e.arg)
    default:
      return false
  }
}

// Vorher umformen (M13 Schritt 4a-3): geprüft wird gegen die Ableitung der umgeformten Funktion, mit den typischen Fehlern
// beim Ableiten nach dem Umformen; dazu die Fehler beim Umformen selbst (die Ableitung einer falsch umgeformten Funktion)
type PreparedCheck = { readonly mistakes: ReadonlyArray<{ readonly mistake: PrepareMistake; readonly derivative: Expr }> }

function preparedCheck(f: Expr, kind: PrepareKind): { context: FunctionAnswerContext; extra: PreparedCheck } | null {
  const prepared = prepare(f, kind)
  if (!prepared) return null
  const context = prepareAnswerCheck(prepared.result)
  // nur Fehler, deren umgeformte Summanden eine andere Ableitung haben (die übrigen Summanden verdecken sonst den Unterschied)
  const correctPart = derive(partsSum(prepared.parts)).result
  const mistakes = prepareMistakes(f, kind)
    .filter(({ parts }) => clearlyDifferent(correctPart, derive(partsSum(parts)).result, context.points))
    .map(({ mistake, result }) => ({ mistake, derivative: derive(result).result }))
  return { context, extra: { mistakes } }
}

export function prepareDerivativeFree(ref: TaskRef): FreeTask {
  const { task } = generateDerivativeTask(ref)
  const prepared = task.kind === 'function' && task.prepare ? preparedCheck(task.expr, task.prepare) : null
  const context =
    prepared?.context ??
    (task.kind === 'function' ? prepareAnswerCheck(task.expr) : task.kind === 'second' ? prepareSecondCheck(task.expr) : prepareImplicitCheck(task.equation))
  // implizit bleibt y auf der Tastatur
  const constants = task.kind !== 'implicit' && needsConstantKeys(task.expr)
  return {
    answerLabel: task.kind === 'function' ? "f'(x) =" : task.kind === 'second' ? "f''(x) =" : "y' =",
    inputLabel: task.kind === 'second' ? 'Deine zweite Ableitung' : 'Deine Ableitung',
    keyboard: constants ? { kind: 'derivative', constants } : { kind: 'derivative' },
    check: (latex) => {
      const verdict = checkAnswer(context, latex)
      // die gelesene Ableitung für das Bild „Tangente und Steigung“ (M13 Schritt 4b-2), nicht beim impliziten Ableiten; x^{1/3}
      // wie bei der Prüfung als dritte Wurzel (sonst fehlte der Graph links von 0)
      const answer = verdict.kind !== 'unreadable' && task.kind !== 'implicit' ? { answer: oddPowersAsRoots(verdict.answer) } : {}
      // ein Fehler beim Umformen sagt mehr als „bis auf einen Faktor“ (typische Fehler beim Ableiten gehen vor)
      if (prepared && (verdict.kind === 'wrong' || verdict.kind === 'wrongFactor' || verdict.kind === 'wrongSign')) {
        const hit = prepared.extra.mistakes.find(({ derivative }) => sameFunction(derivative, verdict.answer, prepared.context.points, 3))
        if (hit) return { kind: 'wrong', title: 'Nicht ganz.', error: { id: hit.mistake.id, name: hit.mistake.name, why: explainPrepareMistake(hit.mistake.id) }, ...answer }
      }
      return { ...derivativeFreeVerdict(verdict, task.kind === 'second'), ...answer }
    },
  }
}
