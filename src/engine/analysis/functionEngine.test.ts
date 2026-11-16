import { describe, expect, it } from 'vitest'
import { toLatex } from '../expr/print.ts'
import { substitute } from '../expr/substitute.ts'
import { variable } from '../expr/types.ts'
import { LEVELS, blockSeed } from '../tasks/taskNumber.ts'
import { checkInverseAnswer, functionForm, nextFunctionSeed, prepareFunctionFree } from './functionEngine.ts'
import { buildInverseTask } from './inverseTasks.ts'

// Freier Modus der Tätigkeit „Funktionen“ (M13 Schritt 5a-1): die Umkehrfunktion eintippen

describe('Funktionen, freier Modus', () => {
  it('nimmt die Umkehrfunktion jeder Stufe an, auch in anderer Form', () => {
    for (const level of LEVELS) {
      for (let s = 1; s <= 40; s++) {
        const ref = { level, seed: blockSeed('umkehr', s) }
        const task = buildInverseTask(ref)
        const free = prepareFunctionFree(ref)
        const typed = toLatex(task.result)
        expect(free.check(typed).kind, `${task.functionLatex}: ${typed}`).toBe('correct')
        // gleichwertig anders geschrieben: plus 0 als 2x − 2x
        expect(free.check(`${typed}+2x-2x`).kind, `${task.functionLatex}`).toBe('correct')
      }
    }
  })

  it('erkennt typische Fehler', () => {
    let notSwapped = 0
    let recognised = 0
    for (const level of LEVELS) {
      for (let s = 1; s <= 30; s++) {
        const task = buildInverseTask({ level, seed: blockSeed('umkehr', s) })
        // x und y nicht vertauscht
        const inY = toLatex(substitute(task.result, 'x', variable('y')))
        const v = checkInverseAnswer(task, inY)
        expect(v.error?.id, task.functionLatex).toBe('fkt-not-swapped')
        notSwapped++
        // jede bekannte falsche Umkehrfunktion: ihr Fehler (oder ein anderer bekannter mit denselben Werten)
        for (const w of task.wrongInverses) {
          const verdict = checkInverseAnswer(task, toLatex(w.expr))
          expect(verdict.kind, `${task.functionLatex}: ${toLatex(w.expr)}`).toBe('wrong')
          if (verdict.error) recognised++
        }
      }
    }
    expect(notSwapped).toBe(150)
    expect(recognised).toBeGreaterThan(300)
  })

  it('unlesbar, leer und ohne x', () => {
    const task = buildInverseTask({ level: 3, seed: blockSeed('umkehr', 5) })
    expect(checkInverseAnswer(task, '').kind).toBe('unreadable')
    expect(checkInverseAnswer(task, '\\frac{').kind).toBe('unreadable')
    expect(checkInverseAnswer(task, '3').kind).toBe('wrong')
    expect(checkInverseAnswer(task, 'a+x').kind).toBe('unreadable')
  })

  it('zieht Nummern mit Baustein und hat eine Form', () => {
    const seed = nextFunctionSeed(2, new Set(['umkehr']))
    expect(Math.floor(seed / 1_000_000)).toBe(59)
    expect(functionForm({ level: 2, seed })).toMatch(/^2:/)
  })
})
