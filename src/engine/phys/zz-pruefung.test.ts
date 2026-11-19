import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { PHYS_CALCS } from './engine.ts'
import { ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'

it('dump', () => {
  const out: string[] = []
  const seeds = [10001, 10002, 10003, 10007, 12345, 23456, 34567, 45678, 56789, 67890, 78901, 89012, 99999, 123456, 234567, 345678, 456789, 499999, 111111, 222222, 333333, 444444, 135791, 246802]
  for (const level of [1, 2, 3] as Level[]) {
    for (const seed of seeds) {
      const calc = PHYS_CALCS.generatedCalc('phys-bewegung', { level, seed })!
      const t = calc.task
      out.push(`==== L${level} seed ${seed} form ${calc.form} ${calc.substance}`)
      out.push(`NOTE: ${t.note}`)
      for (const s of t.steps) {
        out.push(`  STEP ${s.id}: ${s.question}`)
        for (const c of s.choices) out.push(`    ${c.correct ? '[R]' : '[F]'} ${c.content} ${c.errorRuleId ?? ''}`)
        out.push(`    EXPL: ${s.explanation.detailed}`)
        if (s.numeric) out.push(`    NUM: ${ratToNumber(s.numeric.value)} ${s.numeric.unit} wrongs=${s.numeric.wrongs.map((w) => `${w.rule}=${ratToNumber(w.value)}`).join(', ')}`)
      }
      out.push(`  RESULT: ${t.resultLatex} | ${t.resultNote ?? ''}`)
      const f = t.resultMotion
      if (f) out.push(`  FIG: x=${f.xUnit} t=${f.tUnit} v=${f.vUnit} vF=${f.vFactor} clock=${f.clock ?? ''} pieces=${JSON.stringify(f.pieces)} marks=${JSON.stringify(f.marks)} words=${f.words}`)
    }
  }
  writeFileSync('/tmp/claude-0/-home-user-lern-app/309cc27d-e375-5558-8cf3-ebe5dc92a9af/scratchpad/dump.txt', out.join('\n'))
})
