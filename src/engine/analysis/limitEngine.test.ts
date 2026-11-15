import { describe, expect, it } from 'vitest'
import { NO_SOLUTION_INPUT } from '../check/freeTask.ts'
import { LEVELS, blockSeed } from '../tasks/taskNumber.ts'
import { checkLimitAnswer, isFinishedValue, nextLimitSeed, prepareLimitFree } from './limitEngine.ts'
import { LIMIT_BLOCK_IDS, answerLatex, buildLimitTask } from './limitTasks.ts'
import { parseLatex } from '../parse/latex.ts'

// M13 Schritt 3a: freier Modus der Grenzwerte. Die Antwort der Engine ist richtig, typische falsche Werte werden als Fehler
// erkannt, „Existiert nicht“ und ±∞ werden richtig beurteilt.

const tasks = (n: number) => LIMIT_BLOCK_IDS.flatMap((block) => LEVELS.flatMap((level) => Array.from({ length: n }, (_, i) => buildLimitTask({ level, seed: blockSeed(block, i + 1) }))))

describe('Grenzwerte: freier Modus', () => {
  const all = tasks(6)

  it('nimmt die Antwort der Engine als richtig', () => {
    for (const task of all) {
      const input = task.answer.kind === 'none' ? NO_SOLUTION_INPUT : answerLatex(task.answer)
      expect(checkLimitAnswer(task, input).kind, `${task.functionLatex}: ${input}`).toBe('correct')
    }
  })

  it('erkennt die falschen Werte der letzten Auswahl als typische Fehler', () => {
    let found = 0
    for (const task of all) {
      const last = task.steps[task.steps.length - 1]
      for (const c of last.choices.filter((c) => !c.correct)) {
        const m = /^\$([^$]*)\$$/.exec(c.content)
        if (!m || m[1].includes('infty')) continue
        const verdict = checkLimitAnswer(task, m[1])
        expect(verdict.kind, `${task.functionLatex}: ${m[1]}`).toBe('wrong')
        if (verdict.error) found++
      }
    }
    expect(found).toBeGreaterThan(30)
  })

  it('beurteilt „Existiert nicht“ und ±∞', () => {
    for (const task of all) {
      const none = checkLimitAnswer(task, NO_SOLUTION_INPUT)
      expect(none.kind === 'correct', task.functionLatex).toBe(task.answer.kind === 'none')
      const plus = checkLimitAnswer(task, '\\infty')
      expect(plus.kind === 'correct', task.functionLatex).toBe(task.answer.kind === 'inf' && task.answer.sign === 1)
    }
  })

  it('verlangt eine fertige Zahl', () => {
    const ok = ['\\frac{3}{2}', '-\\frac{1}{4}', '\\frac{-1}{4}', '2\\pi', '\\frac{1}{6}\\pi', '\\frac{\\pi}{2}', '\\frac{3\\pi}{2}', '\\frac{-\\pi}{2}', '\\frac{1}{4\\pi}', '\\frac{\\pi^{2}}{8}', 'e^{-3}', '\\frac{1}{e}', '\\sqrt{2}', '\\ln 2', '-1']
    // seit M13 Schritt 3c: Minus im Zähler oder Nenner, Zahlen neben π ungekürzt, mehrere Zahlen als Produkt
    const not = ['\\frac{6}{4}', '\\frac{-6}{4}', '\\frac{-6}{3}', '\\frac{-4\\pi}{2}', '\\frac{3}{-4}', '\\frac{8}{2\\pi}', '\\frac{2}{8\\pi}', '\\frac{2\\pi}{6}', '\\frac{\\pi}{2\\pi}', '2 \\cdot \\frac{8}{3}', '2 \\cdot \\frac{-1}{3}', '\\frac{16}{3} \\cdot 1', '0\\pi', '\\frac{0}{3}', '\\frac{3}{1}', '1 + \\frac{1}{2}', '\\sin 0', 'e^{0}']
    const read = (s: string) => {
      const r = parseLatex(s)
      if (!r.ok) throw new Error(r.message)
      return r.expr
    }
    for (const s of ok) expect(isFinishedValue(read(s)), s).toBe(true)
    for (const s of not) expect(isFinishedValue(read(s)), s).toBe(false)
  })

  it('zieht Nummern nur aus den angekreuzten Bausteinen und bereitet den freien Modus vor', () => {
    for (let i = 0; i < 20; i++) expect(Math.floor(nextLimitSeed(2, new Set(['umformen'])) / 1_000_000)).toBe(43)
    const free = prepareLimitFree({ level: 1, seed: blockSeed('kuerzen', 3) })
    expect(free.noSolution).toBe(true)
    expect(free.keyboard.kind).toBe('limit')
  })
})
