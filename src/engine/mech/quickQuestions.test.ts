import { describe, expect, it } from 'vitest'
import { decodeSeed, questionSeed, VARIANTS } from '../quiz/numbers.ts'
import { isErrorOf } from '../errorCatalog.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import type { StaticsFigure } from './figure.ts'
import { QUICK_KINDS, QUICK_QUESTIONS, type QuickTask, buildQuickTask, nextQuickSeed, quickQuestionNos, resolveQuick } from './quickQuestions.ts'

// Kurze Fragen für jeden Tag (M11 Schritt 4b): jede Frage in jeder Fassung

const ALL = new Map<number, readonly QuickTask[]>(
  QUICK_QUESTIONS.map(({ no }) => [no, Array.from({ length: VARIANTS }, (_, v) => buildQuickTask({ level: 1, seed: questionSeed(no, v) }))]),
)
const every = (check: (task: QuickTask, no: number, where: string) => void) => {
  for (const [no, tasks] of ALL) tasks.forEach((task, v) => check(task, no, `Frage ${no}, Fassung ${v}`))
}
const right = (task: QuickTask) => task.steps[0].choices.find((c) => c.correct)!.content
const textOf = (figure: StaticsFigure) => JSON.stringify(figure)

describe('Kurze Fragen', () => {
  it('Nummern: eindeutig, Hunderter je Art, und fest vergeben (sie stehen in der gespeicherten Wiederholung)', () => {
    expect(QUICK_QUESTIONS.map((q) => q.no)).toEqual([101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 201, 202, 203, 204, 205, 206, 301, 302, 303, 304, 305, 306, 307, 308, 309, 310, 311])
    for (const q of QUICK_QUESTIONS) expect(Math.floor(q.no / 100), q.title).toBe(QUICK_KINDS.indexOf(q.kind) + 1)
  })

  it('jede Fassung: ein Schritt, genau eine richtige Antwort, verschiedene Antworten, Fehler im Katalog mit Text, Bild, Karten', () => {
    const cards = new Set(MECH_CARD_LIST.map((c) => c.id))
    every((task, _no, where) => {
      expect(task.steps, where).toHaveLength(1)
      const { choices, hint, explanation, question } = task.steps[0]
      expect(choices.length, where).toBeGreaterThanOrEqual(3)
      expect(choices.filter((c) => c.correct), where).toHaveLength(1)
      expect(new Set(choices.map((c) => c.content)).size, where).toBe(choices.length)
      for (const c of choices.filter((x) => !x.correct)) {
        expect(isErrorOf('tm-lager', c.errorRuleId!) || isErrorOf('tm-frei', c.errorRuleId!), `${where}: ${c.errorRuleId}`).toBe(true)
        expect(c.whyWrong?.detailed, where).toBeTruthy()
      }
      expect(question, where).toMatch(/\?$/)
      expect(hint && explanation?.detailed, where).toBeTruthy()
      expect(task.statics, where).toBeDefined()
      expect(task.resultText, where).toBe(right(task))
      expect((task.cards ?? []).length, where).toBeGreaterThan(0)
      for (const id of task.cards ?? []) expect(cards.has(id), `${where}: ${id}`).toBe(true)
      // die Momentengleichung stellt hier niemand auf: kein „Typischen Fehler zeigen“
      if (task.resultStatics) expect('mistake' in task.resultStatics, where).toBe(false)
    })
  })

  it('Wertigkeit je Lager: die Antwort gehört zur Art des Lagers', () => {
    const VALENCE: Readonly<Record<number, number>> = { 101: 2, 102: 1, 103: 1, 104: 3, 105: 1, 106: 1, 107: 1, 108: 1, 109: 2 }
    every((task, no, where) => {
      if (no in VALENCE) expect(right(task), where).toMatch(new RegExp(`^\\$?(\\w+ = )?${VALENCE[no]}\\b`))
    })
  })

  it('bestimmt oder nicht: das Urteil passt zur Zahl f, jedes Urteil kommt etwa gleich oft vor', () => {
    every((task, no, where) => {
      if (Math.floor(no / 100) !== 2) return
      const f = Number(/= (-?\d+)\$/.exec(task.resultNote!)![1])
      const answer = right(task)
      if (answer.includes('fach statisch unbestimmt')) expect(f, where).toBe(-Number(/^(\d+)/.exec(answer)![1]))
      else if (answer.startsWith('verschieblich')) expect(f, where).toBeGreaterThan(0)
      else expect(f, where).toBe(0)
    })
    for (const [no, kinds] of [[201, 3], [202, 3], [203, 3], [204, 5], [205, 3], [206, 2]] as const) {
      const counts = new Map<string, number>()
      for (const task of ALL.get(no)!) {
        const key = right(task).replace(/^\d+-fach/, '')
        counts.set(key, (counts.get(key) ?? 0) + 1)
      }
      expect(counts.size, `Frage ${no}`).toBe(kinds)
      for (const n of counts.values()) expect(n, `Frage ${no}`).toBeGreaterThanOrEqual(Math.floor(VARIANTS / kinds))
    }
  })

  it('welche Gleichung zuerst: nach dem Namen der gesuchten Kraft, Frage und Hinweis nennen die Antwort nicht', () => {
    every((task, no, where) => {
      if (Math.floor(no / 100) !== 3) return
      const { question, hint } = task.steps[0]
      expect(question, where).not.toContain(right(task))
      expect(hint, where).not.toContain(right(task))
      const wanted = /bekommst du \$(.+?)\$/.exec(question)?.[1]
      if (no === 311) return expect(wanted, where).toBeUndefined()
      expect(wanted, where).toBeDefined()
      const at = /\^\{\((\w)\)\}/.exec(right(task))?.[1]
      // Lagerkraft in A: nie um A selbst, das Einspannmoment M_A dagegen genau um A
      const own = /^[FM]_\{?(\w)/.exec(wanted!)?.[1]
      if (no === 303) {
        expect(wanted, where).toMatch(/^F_\{\wx\}$/)
        expect(right(task), where).toBe('$\\sum F_x = 0$')
      } else if (no === 304 || no === 308) expect([wanted![0], at], where).toEqual(['M', own])
      else if (own) expect(at, where).not.toBe(own)
    })
  })

  it('Bild zum Ergebnis: bei Wertigkeit eines Lagers und Gleichungen immer da, und nie dasselbe wie zur Frage', () => {
    every((task, no, where) => {
      if (no <= 108 || no > 300) expect(task.resultStatics, where).toBeDefined()
      if (task.resultStatics) expect(textOf(task.resultStatics), where).not.toBe(textOf(task.statics))
    })
  })

  it('Abwechslung: je Frage viele verschiedene Tragwerke, keine zwei Fassungen gleich', () => {
    for (const [no, tasks] of ALL) {
      expect(new Set(tasks.map((t) => textOf(t.statics))).size, `Frage ${no}: Bilder`).toBeGreaterThanOrEqual(no === 109 ? 35 : 45)
      expect(new Set(tasks.map((t) => t.form)).size, `Frage ${no}: Formen`).toBeGreaterThanOrEqual(15)
    }
  })

  it('Abwechslung: nicht immer dieselbe Antwort, auch nicht bei zwei Festlagern und beim Zählen von Stützen', () => {
    for (const no of [110, 111, 112, 301, 302, 304, 305, 306, 307, 308, 309, 310, 311]) expect(new Set(ALL.get(no)!.map(right)).size, `Frage ${no}`).toBeGreaterThanOrEqual(2)
  })

  it('Texte: S ist erklärt, das Urteil sagt, woher a, n und z kommen, Tipp beim Zugband passt zu z = 3', () => {
    every((task, no, where) => {
      const { question, hint, explanation } = task.steps[0]
      if (question.includes('$S$')) expect(task.note, where).toMatch(/\$S\$ ist die Kraft in (der Pendelstütze|diesem Seil)\.$/)
      if (no === 306) expect(task.note, where).toContain('diesem Seil')
      if (Math.floor(no / 100) === 2) {
        const text = explanation!.detailed
        expect(text, where).toMatch(/\$a = [^$]*\d\$/)
        if (no >= 204) expect(text, where).toMatch(/n = [23]\$.*z = [234]\$/)
      }
      if (no === 206) {
        expect(hint, where).toContain('Zugband ist kein eigenes Teil')
        expect(explanation!.detailed, where).toContain('z = 3$')
      }
      expect(explanation!.detailed, where).not.toMatch(/= (\d) = \1\$/)
    })
  })

  it('dieselbe Nummer gibt dieselbe Frage; unbekannte Nummern gibt es nicht', () => {
    const seed = questionSeed(204, 7)
    expect(JSON.stringify(buildQuickTask({ level: 1, seed }))).toBe(JSON.stringify(ALL.get(204)![7]))
    expect(resolveQuick({ level: 3, seed })).toBe(1)
    expect(resolveQuick({ level: 1, seed: questionSeed(113, 0) })).toBeNull()
    expect(resolveQuick({ level: 1, seed: 4711 })).toBeNull()
    expect(() => buildQuickTask({ level: 1, seed: 4711 })).toThrow()
  })

  it('Auswahl: nur die gewünschte Art, erst alle einmal, dann von vorn', () => {
    const parts = new Set(['bestimmt'])
    const nos = quickQuestionNos(1, parts)
    expect(nos).toEqual([201, 202, 203, 204, 205, 206])
    const shown = new Set<number>()
    for (let i = 0; i < nos.length; i++) {
      const decoded = decodeSeed(nextQuickSeed(1, shown, parts))
      if (decoded?.kind !== 'question') throw new Error('keine Frage')
      expect(shown.has(decoded.no)).toBe(false)
      shown.add(decoded.no)
    }
    expect([...shown].sort()).toEqual(nos)
    expect(nextQuickSeed(1, shown, parts)).toBeGreaterThan(0)
  })
})
