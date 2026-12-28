import type { GuidedStep } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { METALS, PART_CASES, PROCESSES, type PartCase, type Process, type ProcessId, REASONS, type ReasonId, excluded, falseReasons, kgText, pickCount, processById, reasonsAgainst, treeFigureId, twisted } from '../processes.ts'
import { type KonGenerator, type KonWrong, cap, ex, konChoices } from './shared.ts'

// Verfahren wählen (M15 Schritt 1a, Lernaufgabe L3 in eigenen Fällen): ein Fall aus Werkstoff, Stückzahl, Masse und Gestalt. Falsche
// Antworten sind nur Verfahren, die klar ausscheiden (reasonsAgainst); mehrdeutige stehen nie da.
// - Vertiefung: Verfahren wählen, dann „Warum scheidet … aus?“
// - Klausurniveau: wählen, zwei Ausschlüsse begründen bzw. eine geänderte Randbedingung

const CARDS = ['kon-verfahrenswahl']

// Welche falschen Verfahren am nächsten liegen: gleiche Gruppe zuerst (sonst wäre die Wahl geschenkt)
const NEAR: Partial<Readonly<Record<ProcessId, readonly ProcessId[]>>> = {
  hand: ['feinguss', 'kokille', 'maschine', 'kaltkammer'],
  maschine: ['hand', 'kaltkammer', 'feinguss', 'schleuder'],
  feinguss: ['kaltkammer', 'hand', 'maschine', 'warmkammer'],
  vollform: ['hand', 'feinguss', 'kokille', 'maschine'],
  kokille: ['kaltkammer', 'warmkammer', 'hand', 'schleuder'],
  niederdruck: ['kaltkammer', 'warmkammer', 'hand', 'strang'],
  warmkammer: ['kokille', 'hand', 'niederdruck', 'schleuder'],
  kaltkammer: ['warmkammer', 'kokille', 'niederdruck', 'hand'],
  schleuder: ['kaltkammer', 'warmkammer', 'hand', 'feinguss'],
  strang: ['schleuder', 'kokille', 'hand', 'kaltkammer'],
}

export function caseText(c: PartCase, count: string, kg: number | null): string {
  const mass = kg === null ? '' : `, ${kgText(kg)} schwer`
  return `${c.part}. Werkstoff: ${METALS[c.metal].name}. ${cap(count)}${mass}. ${c.wish}.`
}

function chooseStep(rng: Rng, c: PartCase, id: string, question: string, focus?: string): GuidedStep {
  const out = excluded(c)
  const near = NEAR[c.best] ?? []
  const wrong = rng
    .shuffle(out)
    .sort((x, y) => Number(near.includes(y.process.id)) - Number(near.includes(x.process.id)))
    .map(({ process, reasons }): KonWrong => {
      const r = REASONS[reasons.find((x) => REASONS[x].misconception === focus) ?? reasons[0]]
      return { content: process.name, mis: r.misconception, why: ex(`${r.text}. ${r.why}`, `${r.text}.`) }
    })
  return {
    id,
    title: 'Verfahren wählen',
    question,
    choices: konChoices(rng, { content: processById(c.best).name }, wrong, focus),
    hint: 'Prüfe der Reihe nach: Werkstoff, Stückzahl, Größe, Gestalt. Was scheidet aus?',
    explanation: ex(c.because, c.because.split(/(?<=\.) /)[0]),
    cards: CARDS,
  }
}

function reasonStep(rng: Rng, c: PartCase, p: Process, reason: ReasonId, focus?: string): GuidedStep {
  const no: Explanation = ex(`Das trifft auf das ${p.name} nicht zu. ${p.sign}`, `Das trifft auf das ${p.name} nicht zu.`)
  const wrong = rng.shuffle(falseReasons(p.id, c)).map((r): KonWrong => ({ content: REASONS[r].text, mis: 'kon-mis-grund-fremd', why: no }))
  return {
    id: `ausschluss-${p.id}`,
    title: 'Warum nicht?',
    question: `Warum scheidet hier das ${p.name} aus?`,
    choices: konChoices(rng, { content: REASONS[reason].text }, wrong, focus),
    hint: 'Überlege, wie dieses Verfahren arbeitet, und vergleiche mit dem Teil.',
    explanation: ex(`${REASONS[reason].text}. ${REASONS[reason].why}`, `${REASONS[reason].text}.`),
    cards: CARDS,
  }
}


const wahl: KonGenerator = {
  kind: 'wahl',
  part: 'wahl',
  weights: { 2: 4, 3: 5 },
  errors: ['kon-mis-druck-schmelze', 'kon-mis-warmkammer-alu', 'kon-mis-form-kleinserie', 'kon-mis-hand-grossserie', 'kon-mis-fein-gross', 'kon-mis-schleuder-unrund', 'kon-mis-sand-fein', 'kon-mis-druck-kern', 'kon-mis-schwerkraft-duenn', 'kon-mis-strang-formteil', 'kon-mis-druck-dicht', 'kon-mis-modell-ziehen', 'kon-mis-grund-fremd'],
  generate(level, rng, ref, focus) {
    const c = rng.pick(PART_CASES)
    const count = pickCount(rng, c)
    const kg = c.kg.length > 0 ? rng.pick(c.kg) : null
    const first = chooseStep(rng, c, 'wahl', 'Welches Gießverfahren passt am besten?', focus)
    // Ausschluss begründen: eines der gezeigten falschen Verfahren, dessen Grund die erste Rückmeldung nicht verraten hat
    const shown = first.choices.filter((x) => !x.correct).map((x) => PROCESSES.find((p) => p.name === x.content)!)
    const others = excluded(c).map((x) => x.process).filter((p) => !shown.includes(p) && p.id !== 'strang')
    const asked = rng.pick(others.length > 0 ? others : shown)
    const why = reasonStep(rng, c, asked, reasonsAgainst(asked.id, c)[0], focus)
    if (why.choices.length < 4) return null
    const twist = level === 3 ? twisted(c) : null
    const steps: GuidedStep[] = [first, why]
    if (level === 3 && twist) steps.push({ ...chooseStep(rng, twist.next, 'geaendert', `${twist.change}. Welches Verfahren passt nun am besten?`, focus) })
    if (level === 3 && !twist) {
      const second = others.filter((p) => p !== asked && reasonsAgainst(p.id, c)[0] !== reasonsAgainst(asked.id, c)[0])
      if (second.length === 0) return null
      const p = rng.pick(second)
      steps.push(reasonStep(rng, c, p, reasonsAgainst(p.id, c)[0], focus))
    }
    if (steps.some((s) => s.choices.length < 4)) return null
    if (focus && !steps.some((s) => s.choices.some((x) => x.errorRuleId === focus))) return null
    return {
      task: {
        ref,
        instruction: 'Gießverfahren wählen',
        situation: caseText(c, count, kg),
        steps,
        cards: CARDS,
        resultQuestion: 'Das passende Verfahren:',
        resultText: `${processById(c.best).name}. ${c.because}${twist && level === 3 ? `\n${twist.change}: ${processById(twist.next.best).name}. ${twist.next.because}` : ''}`,
        ...(c.best === 'strang' ? { resultFigure: 'kon-prinzip:strang' } : { resultFigure: treeFigureId(c.best) }),
      },
      form: `wahl:${level}:${c.id}:${asked.id}${level === 3 ? `:${steps[2].id}` : ''}`,
      substance: c.best,
    }
  },
}

export const WAHL_GENERATORS: readonly KonGenerator[] = [wahl]
