import type { EntryGroup, FreeTask, FreeVerdict } from '../check/freeTask.ts'
import { evaluate } from '../expr/evaluate.ts'
import { variablesOf } from '../check/answer.ts'
import { parseLatex } from '../parse/latex.ts'
import { functionErrorRule } from './functionErrorRules.ts'
import { type WaveAnswer, type WaveTask, pvNum } from './waveTasks.ts'

// Freier Modus im Baustein „Graph ablesen“ (M13 Schritt 5b-1): je gefragtem Wert ein Kästchen (b, A, T, ω, φ/ω, φ, ψ bzw.
// b, r, a), Tastatur der Grenzwerte (Brüche, π). Gleichwertig sind dieselbe Zahl, bei der Laufzeitdifferenz auch plus
// Vielfache von T, beim Phasenwinkel plus Vielfache von 2π. Folgefehler zählen nicht doppelt: Passt ω zur eigenen Periode,
// φ zu eigener Laufzeitdifferenz und Kreisfrequenz oder ψ zum eigenen φ, wird nur der erste falsche Wert markiert.

type Read = { readonly value: number | null; readonly problem: 'empty' | string | null }

function readBox(latex: string): Read {
  const text = latex.replace(/\\left|\\right|\s/g, '')
  if (text === '') return { value: null, problem: 'empty' }
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { value: null, problem: parsed.message }
  if (variablesOf(parsed.expr).size > 0) return { value: null, problem: 'Trage eine Zahl ein, ohne Buchstaben (nur $\\pi$ ist erlaubt).' }
  const value = evaluate(parsed.expr, {})
  if (!Number.isFinite(value)) return { value: null, problem: 'Das ist keine Zahl.' }
  return { value, problem: null }
}

// gleich bis auf Vielfache von period (ohne period: gleich)
function sameAs(v: number, target: number, period: number | null): boolean {
  if (period === null) return Math.abs(v - target) <= 1e-9 * Math.max(1, Math.abs(target))
  const t = (v - target) / period
  return Math.abs(t - Math.round(t)) < 1e-9
}
const near = (v: number, target: number, period: number | null) => {
  if (period === null) return Math.abs(v - target) <= 0.005 * Math.max(1, Math.abs(target))
  const t = (v - target) / period
  return Math.abs(t - Math.round(t)) < 0.002
}

export function checkWaveEntries(answers: readonly WaveAnswer[], input: readonly (readonly string[])[]): FreeVerdict {
  const reads = answers.map((_, i) => readBox(input[i]?.[0] ?? ''))
  const marksWhere = (pred: (i: number) => boolean) => answers.map((_, i) => [pred(i)])
  if (reads.every((r) => r.problem === 'empty')) return { kind: 'unreadable', title: 'Noch nichts eingetragen.', message: 'Trage in jedes Kästchen einen Wert ein.', marks: marksWhere(() => false) }
  const unread = reads.findIndex((r) => r.problem !== null && r.problem !== 'empty')
  if (unread >= 0) return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: reads[unread].problem!, marks: marksWhere((i) => i === unread) }

  const period = (a: WaveAnswer) => (a.modulo ? pvNum(a.modulo) : null)
  const right = answers.map((a, i) => reads[i].value !== null && sameAs(reads[i].value!, pvNum(a.value), period(a)))
  // Folgefehler: der Wert passt zu den eigenen (falschen) Werten davor
  const typed = (step: WaveAnswer['step']) => {
    const i = answers.findIndex((a) => a.step === step)
    return i >= 0 && reads[i].value !== null ? { value: reads[i].value!, right: right[i] } : null
  }
  const follows = answers.map((a, i) => {
    const v = reads[i].value
    if (v === null || right[i]) return false
    if (a.step === 'kreisfrequenz') {
      const T = typed('periode')
      return T !== null && !T.right && T.value !== 0 && sameAs(v, (2 * Math.PI) / T.value, null)
    }
    if (a.step === 'phase') {
      const c = typed('laufzeit')
      const w = typed('kreisfrequenz')
      const omega = w?.value ?? pvNum(answers.find((x) => x.step === 'kreisfrequenz')?.value ?? a.value)
      return c !== null && (!c.right || (w !== null && !w.right)) && sameAs(v, omega * c.value, 2 * Math.PI)
    }
    if (a.step === 'umrechnen') {
      const phi = typed('phase')
      const delta = pvNum(a.value) - pvNum(answers.find((x) => x.step === 'phase')!.value)
      return phi !== null && !phi.right && sameAs(v, phi.value + delta, 2 * Math.PI)
    }
    return false
  })
  const wrong = answers.map((_, i) => reads[i].value !== null && !right[i] && !follows[i])
  const empty = reads.map((r) => r.problem === 'empty')

  if (wrong.some(Boolean)) {
    const first = wrong.indexOf(true)
    const marks = marksWhere((i) => wrong[i])
    // typischer Fehler: der erste falsche Wert, der zu einem Fehler des Schritts passt
    for (const [i, a] of answers.entries()) {
      if (!wrong[i]) continue
      const hit = a.wrongs.find((w) => sameAs(reads[i].value!, pvNum(w.value), period(a)))
      if (hit) {
        const rule = functionErrorRule(hit.rule)
        return { kind: 'wrong', title: 'Noch nicht richtig.', error: { id: rule.id, name: rule.name, why: rule.why }, marks }
      }
    }
    const a = answers[first]
    const rounded = near(reads[first].value!, pvNum(a.value), period(a))
    return {
      kind: 'wrong',
      title: 'Noch nicht richtig.',
      message: rounded ? 'Fast: Gib den Wert genau an, mit Brüchen und $\\pi$, nicht gerundet.' : `Prüfe $${a.name}$ noch einmal am Graphen.`,
      marks,
    }
  }
  if (empty.some(Boolean)) return { kind: 'unfinished', title: 'Bisher richtig.', message: 'Trage noch die markierten Werte ein.', marks: marksWhere((i) => empty[i]) }
  return { kind: 'correct', title: 'Richtig!' }
}

export function prepareWaveFree(task: WaveTask): FreeTask {
  const entries: EntryGroup[] = task.answers.map((a) => ({ shape: 'number', label: `${a.name} =`, count: 1 }))
  return {
    answerLabel: '',
    inputLabel: 'Deine Werte',
    keyboard: { kind: 'limit' },
    entries,
    instruction: task.answers.length === 1 ? 'Lies am Graphen ab und trage den Wert ein.' : 'Lies am Graphen ab und trage die Werte ein.',
    checkEntries: (input) => checkWaveEntries(task.answers, input),
    check: (latex) => checkWaveEntries(task.answers, [[latex]]),
  }
}
