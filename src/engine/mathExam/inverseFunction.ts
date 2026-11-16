import { edgeSteps } from '../analysis/edges.ts'
import { checkInverseAnswer } from '../analysis/functionEngine.ts'
import { type IntervalSet, setLatex } from '../analysis/interval.ts'
import { FKT_CARD, type InverseFamily, buildInverse, domainWrongs, expInDenominator, inverseRangesContent, negExponent, rangeWrongs } from '../analysis/inverseTasks.ts'
import type { ExamEntries, ExamItem, ExamOption, ExamPart, ExamTask } from '../exam/types.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { hasChoices, stepItem } from './items.ts'

// Klausuraufgabe „Umkehrfunktion“ (M13 Schritt 5a-2a; in 8 der 16 Altklausuren, bis WS 2022/23, 4 bis 12 Punkte). Funktionen
// wie dort: c/(a ± b e^{±x}), c/ln(x + a), −ln(a − x) und Verwandte. Gefragt sind wie dort der Definitionsbereich, das Verhalten
// an den Rändern (bis zu vier Grenzwerte), die Umkehrbarkeit (Monotonie), die Wertemenge, die Umkehrfunktion und ihr
// Definitions- und Wertebereich. Die Fragen sind die Schritte der Tätigkeit „Funktionen“ (analysis/inverseTasks.ts, Stufe 4
// „wie in der Klausur“) und die Grenzwerte an den Rändern (analysis/edges.ts), alles zuerst auf Papier. Eintippen lässt sich
// die Umkehrfunktion (geprüft wie im freien Modus). Definitions- und Wertebereich von f^{-1} rechnen mit den eigenen Antworten
// zu D_f und W_f weiter (Folgefehler). Seit Schritt 5a-2b auch Funktionen mit Parameter a > 0 bzw. k > 0 wie in älteren
// Klausuren (a/(1 + e^{−x}), c/(a − e^{x}), ln(a − x), c/ln(x + a), e^{c/(x − a)}, d − c·e^{−kx}, c/(b + e^{−kx})): Grenzen,
// Grenzwerte und Umkehrfunktion mit dem Buchstaben, geprüft für viele Werte des Parameters (analysis/paramCheck.ts).

export const INVERSE_FN_EXAM_TASK = 3

// Familien der Tätigkeit, die in den Altklausuren vorkommen bzw. ihnen gleichen; mehrfach genannt = häufiger. Die Lücke im
// Definitionsbereich (c/(a − b e^{x}), c/ln(x + a)) ist die Falle der Klausur: Sie gibt ein Loch in der Wertemenge von f^{-1}.
// Die Familien mit Parameter (je einmal, zusammen gut ein Drittel) wie in älteren Klausuren.
export const EXAM_FAMILIES: readonly InverseFamily[] = [
  'logisticGap',
  'logisticGap',
  'logistic',
  'logistic',
  'recipLn',
  'recipLn',
  'negLn',
  'negLn',
  'expDecay',
  'mob',
  'expRecip',
  'mobExp',
  'logisticPar',
  'gapPar',
  'negLnPar',
  'recipLnPar',
  'expRecipPar',
  'expDecayK',
  'logisticK',
]

// Schritte des Auflösens (je ein Baustein bzw. beim Bruch mal nehmen, ausklammern, teilen)
const SOLVE = /^(aufloesen-\d+|bruch-[a-z]+)$/

// Wert einer Antwort zu einem Bereich: die Menge (für Folgefehler bei Definitions- und Wertebereich von f^{-1})
type SetValue = { readonly set: IntervalSet }
export function setOf(option: ExamOption): IntervalSet | null {
  const v = option.value as SetValue | undefined
  return v && Array.isArray(v.set) ? v.set : null
}

// Frage zu einem Bereich (Definitionsbereich oder Wertemenge): Die Antworten tragen ihre Menge. Die Frage ist kurz, weil der
// Auftrag des Teils schon dasteht
function setItem(step: GuidedStep, id: string, question: string, sets: ReadonlyMap<string, IntervalSet>): ExamItem {
  const base = stepItem(step, { id, title: step.title, points: 1, paperFirst: true, typed: false, question })
  return {
    ...base,
    build: (chosen, truth) => {
      const built = base.build(chosen, truth)
      return {
        ...built,
        options: built.options.map((o) => {
          const set = sets.get(o.content)
          return set ? { ...o, value: { set } satisfies SetValue } : o
        }),
      }
    },
  }
}

// Definitions- und Wertebereich von f^{-1}: richtig ist auch, was aus den eigenen Antworten zu D_f und W_f folgt
function rangesItem(step: GuidedStep, id: string, D: IntervalSet, W: IntervalSet, defId: string | null, rangeId: string | null): ExamItem {
  const base = stepItem(step, { id, title: step.title, points: 1, paperFirst: true, typed: false, question: 'Was sind $D_{f^{-1}}$ und $W_{f^{-1}}$?' })
  return {
    ...base,
    dependsOn: [defId, rangeId].filter((x): x is string => x !== null),
    build: (chosen, truth) => {
      const built = base.build(chosen, truth)
      const ownD = (defId && setOf(chosen(defId))) || D
      const ownW = (rangeId && setOf(chosen(rangeId))) || W
      const expected = inverseRangesContent(ownW, ownD)
      if (expected === built.correct) return built
      const options = built.options.some((o) => o.id === expected) ? built.options : [...built.options, { id: expected, content: expected }]
      const line = `D_{f^{-1}} = W_f = ${setLatex(ownW)},\\quad W_{f^{-1}} = D_f = ${setLatex(ownD)}`
      return {
        ...built,
        options,
        expected,
        explanation: { detailed: `Definitions- und Wertebereich tauschen die Rollen; mit deinen Ergebnissen von vorher: $${line}$.`, short: `$${line}$` },
      }
    },
  }
}

type Built = NonNullable<ReturnType<typeof buildInverse>>

// Umkehrfunktion eintippen (Tastatur der Umkehrfunktion): jede gleichwertige Form zählt, typische Fehler werden erkannt; passt
// die Eingabe zu einer falschen Antwort der Frage, zählt deren Fehler (wie beim Ableiten)
function inverseEntries(t: Built, step: GuidedStep): ExamEntries {
  const shown = step.choices.flatMap((c) => {
    const rhs = /^\$f\^\{-1\}\(x\) = (.+)\$$/.exec(c.content)?.[1]
    const parsed = rhs ? parseLatex(rhs) : null
    return !c.correct && c.errorRuleId && parsed?.ok ? [{ expr: parsed.expr, rule: c.errorRuleId }] : []
  })
  return {
    groups: [{ shape: 'term', label: 'f^{-1}(x) =', count: 1, name: 'Deine Umkehrfunktion' }],
    // mit Parameter: seine Taste neben x
    keyboard: t.param ? { kind: 'inverse', param: t.param } : { kind: 'inverse' },
    check: (input) => checkInverseAnswer(t, (input[0]?.[0] ?? '').trim(), shown),
  }
}

function tryBuild(seed: number, attempt: number, family: InverseFamily): ExamTask | null {
  const rng = createRng(`mathe-klausur-${INVERSE_FN_EXAM_TASK}:${seed}:${attempt}`)
  const t = buildInverse(rng, 4, family)
  if (!t || t.given) return null
  const edges = edgeSteps(rng, t.units, t.analysis)
  if (!edges) return null
  const byId = (id: string) => t.steps.find((s) => s.id === id) ?? null
  const monotony = byId('monotonie')
  const swap = byId('tauschen')
  const ranges = byId('bereiche')
  if (!monotony || !swap || !ranges) return null
  const D = t.analysis.domain
  const W = t.analysis.range
  const parts: ExamPart[] = []
  const letter = () => String.fromCharCode(97 + parts.length)
  const push = (id: string, prompt: string, items: readonly ExamItem[]) => parts.push({ id, prompt, points: items.reduce((s, it) => s + it.points, 0), items })
  const paper = (step: GuidedStep, id: string, points = 1) => stepItem(step, { id, title: step.title, points, paperFirst: true, typed: false })

  // a) Definitionsbereich (nicht, wenn er ganz ℝ ist)
  const definition = byId('definition')
  let defId: string | null = null
  if (definition) {
    const l = letter()
    defId = `${l}-definition`
    const sets = new Map<string, IntervalSet>([[`$D_f = ${setLatex(D)}$`, D]])
    for (const w of domainWrongs(t.analysis, expInDenominator(t.units), negExponent(t.units))) sets.set(`$D_f = ${setLatex(w.set)}$`, w.set)
    push(l, 'Bestimme den maximalen Definitionsbereich $D_f$.', [setItem(definition, defId, 'Was ist $D_f$?', sets)])
  }
  // Verhalten an den Rändern: äußere Ränder, Seiten einer Lücke
  const lEdges = letter()
  // mit Parameter: auch die Karte „Funktionen mit Parameter“
  const shownEdges = t.param ? edges.steps.map((s) => ({ ...s, cards: [...s.cards, FKT_CARD.parameter] })) : edges.steps
  push(lEdges, 'Untersuche das Verhalten von $f$ an den Rändern des Definitionsbereichs.', shownEdges.map((s) => paper(s, `${lEdges}-${s.id}`)))
  // umkehrbar
  const lMono = letter()
  // neutral gefragt (nicht „Zeige, dass …“): Sonst schieden die Antworten „Nein: …“ von vornherein aus (Befund der Prüfung)
  push(lMono, 'Untersuche $f$ auf Monotonie und Umkehrbarkeit.', [paper(monotony, `${lMono}-monotonie`)])
  // Wertemenge (nicht, wenn sie ganz ℝ ist)
  const range = byId('wertemenge')
  let rangeId: string | null = null
  if (range) {
    const l = letter()
    rangeId = `${l}-wertemenge`
    const sets = new Map<string, IntervalSet>([[`$W_f = ${setLatex(W)}$`, W]])
    for (const w of rangeWrongs(W, D)) sets.set(`$W_f = ${setLatex(w.set)}$`, w.set)
    push(l, 'Bestimme die Wertemenge $W_f$.', [setItem(range, rangeId, 'Was ist $W_f$?', sets)])
  }
  // Umkehrfunktion: auflösen (je ein halber Punkt), x und y tauschen (Ergebnis des Teils, eintippen)
  const lInv = letter()
  const solve = t.steps.filter((s) => SOLVE.test(s.id)).map((s) => paper(s, `${lInv}-${s.id}`, 0.5))
  const result = stepItem(swap, { id: `${lInv}-umkehrfunktion`, title: swap.title, points: 1, final: true, paperFirst: true, typed: false })
  const entries = inverseEntries(t, swap)
  push(lInv, 'Bestimme die Umkehrfunktion $f^{-1}$.', [...solve, { ...result, build: (chosen, truth) => ({ ...result.build(chosen, truth), entries }) }])
  // Definitions- und Wertebereich von f^{-1}
  const lRanges = letter()
  push(lRanges, 'Gib Definitions- und Wertebereich von $f^{-1}$ an.', [rangesItem(ranges, `${lRanges}-bereiche`, D, W, defId, rangeId)])

  return {
    title: 'Umkehrfunktion',
    intro: t.param ? `Gegeben ist für einen Parameter $${t.param} > 0$ die Funktion` : 'Gegeben ist die Funktion',
    givenLatex: t.functionLatex,
    note: 'Ohne Taschenrechner.',
    parts,
    form: `umk3|${t.form}`,
  }
}

export function buildInverseFunctionExam(seed: number): ExamTask {
  // Familie einmal je Nummer; die Versuche ändern nur die Zahlen (sonst kämen Familien, die selten scheitern, öfter)
  const family = createRng(`mathe-klausur-${INVERSE_FN_EXAM_TASK}:${seed}:familie`).pick(EXAM_FAMILIES)
  for (let attempt = 0; attempt < 300; attempt++) {
    const task = tryBuild(seed, attempt, family)
    if (task && hasChoices(task)) return task
  }
  throw new Error(`Klausuraufgabe Umkehrfunktion: keine Aufgabe zu ${seed}`)
}
