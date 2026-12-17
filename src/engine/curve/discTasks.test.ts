import { describe, expect, it } from 'vitest'
import { CURVE_CARD_LIST } from '../explain/curveCards.ts'
import { rat } from '../rational.ts'
import { CURVE_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { LEVELS, blockSeed, seedBlock } from '../tasks/taskNumber.ts'
import { CURVE_ERROR_RULES } from './curveErrorRules.ts'
import { curveForm, nextCurveSeed, planCurveTask } from './curveEngine.ts'
import { DISC_FAMILIES, qeLatex } from './discFns.ts'
import { DISC_NUMBER, buildDiscTask, discPlan } from './discTasks.ts'
import { setsAt, tasksOf } from './discTestKit.ts'

// Kurvendiskussion mit e und ln (M13 Schritt 8a-1): Bausteine, Ziehen, Fehler und Karten. Die Gegenprobe je Stufe steht in
// discTasks.l<n>.test.ts (Prüfungen in discTestKit.ts).

describe('Kurvendiskussion: Bausteine, Ziehen, Fehler und Karten', () => {
  it('schreibt Zahlen mit e und Wurzel aus e', () => {
    expect(qeLatex([{ n: 0.5, c: rat(1) }])).toBe('\\sqrt{e}')
    expect(qeLatex([{ n: 1.5, c: rat(-2) }])).toBe('-2e\\sqrt{e}')
    expect(qeLatex([{ n: -1, c: rat(1, 2) }])).toBe('\\frac{1}{2e}')
    expect(qeLatex([{ n: -0.5, c: rat(-1) }])).toBe('-\\frac{1}{\\sqrt{e}}')
    expect(qeLatex([{ n: 2, c: rat(3, 4) }])).toBe('\\frac{3e^{2}}{4}')
  })

  it('jede Menge von Fragen ist mit e und ln in ihrer Stufe spielbar', () => {
    for (const level of LEVELS) {
      const disc = CURVE_PLAYABLE_COMBOS[level].filter((c) => c.startsWith('efunktion+') || c.startsWith('lnfunktion+')).filter((c) => !c.endsWith('+tangenten'))
      const expected = DISC_FAMILIES.flatMap((f) => setsAt(level).map((qs) => [f, ...qs].join('+')))
      expect([...disc].sort()).toEqual([...expected].sort())
    }
  })

  it('zieht nur Nummern mit angekreuzter Funktion und Fragen und baut dieselbe Nummer gleich', () => {
    for (const level of LEVELS)
      for (const sel of [['efunktion', 'monotonie'], ['lnfunktion', 'nullstellen'], ['lnfunktion', 'efunktion', 'luecken', 'nullstellen'], ['efunktion', 'nullstellen', 'monotonie'], ['lnfunktion', 'asymptoten'], ['efunktion', 'nullstellen', 'asymptoten'], ['efunktion', 'kruemmung'], ['lnfunktion', 'monotonie', 'kruemmung'], ['efunktion', 'wertemenge'], ['lnfunktion', 'monotonie', 'asymptoten', 'wertemenge'], ['efunktion', 'skizze'], ['lnfunktion', 'nullstellen', 'asymptoten', 'monotonie', 'skizze']])
        for (let i = 0; i < 12; i++) {
          const seed = nextCurveSeed(level, new Set(sel))
          const block = seedBlock(seed)!
          expect(block.block, sel.join('+')).toBe(DISC_NUMBER)
          const plan = discPlan(level, block.s)
          expect(sel, `${level} ${plan.family}`).toContain(plan.family)
          for (const q of plan.questions) expect(sel, `${level} ${q}`).toContain(q)
          const ref = { level, seed }
          expect(curveForm(ref)).toBe(curveForm(ref))
          expect(planCurveTask(ref).steps.length).toBeGreaterThan(0)
        }
  })

  it('jeder Fehler der Kurvendiskussion kommt vor und steht auf genau einer Karte', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const family of DISC_FAMILIES) for (const qs of setsAt(level)) for (const t of tasksOf(level, family, qs, 60)) for (const s of t.steps) for (const c of s.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    for (const rule of CURVE_ERROR_RULES.filter((r) => r.id.startsWith('unt-disk-'))) {
      expect(seen.has(rule.id), rule.id).toBe(true)
      expect(CURVE_CARD_LIST.filter((c) => c.errors.includes(rule.id)).map((c) => c.id), rule.id).toEqual([rule.card])
    }
  })

  it('die Beispiele der Karten zeigen ihre Karte', () => {
    const ids = new Set(CURVE_CARD_LIST.map((c) => c.id))
    for (const level of LEVELS) for (const family of DISC_FAMILIES) for (const t of setsAt(level).flatMap((qs) => tasksOf(level, family, qs, 10))) for (const id of t.cards) expect(ids.has(id), id).toBe(true)
    for (const card of CURVE_CARD_LIST)
      for (const e of card.examples) {
        if (!('disk' in e)) continue
        const t = buildDiscTask({ level: e.disk.level, seed: blockSeed(DISC_NUMBER, e.disk.seed) }, e.disk.family, e.disk.questions)
        expect(t.cards, `${card.id} ${t.functionLatex}`).toContain(card.id)
      }
  })
})
