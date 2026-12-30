import { describe, expect, it } from 'vitest'
import type { GuidedTask } from '../guided/types.ts'
import { KON_CALCS } from './engine.ts'
import { konFigure } from './figures.ts'
import { CONFLICTS, COST_ACTS, GOALS, type GoalId, JUSTICE_CASES, TARGET_CASES, targetCost } from './principles.ts'
import { PRINCIPLE_SPOTS } from './principleSpots.ts'
import { PRINCIPLE_CASES, PRINCIPLES, VARIANTS, WASTE_LEVELS, WASTE_PRODUCTS } from './sustain.ts'
import { SURFACE_PARTS, TOLERANCE_CHAINS, TOLERANCE_RANGE, stepFor, toleranceCost } from './tolerances.ts'

// Rechnet die Aufgaben „Grundsätze des Gestaltens“ aus ihrem Text nach (M15 Schritt 7): Zielkosten, Kostentreppe, Rangfolge, Flächen

// alle Aufgaben mit diesem Schritt aus 300 Nummern je Stufe
const ALL = ([1, 2, 3] as const).flatMap((level) => Array.from({ length: 300 }, (_, i) => KON_CALCS.generatedCalc('kon-grundsaetze', { level, seed: 700_000 + i * 37 })?.task)).filter((t): t is GuidedTask => t !== undefined)
const tasksOf = (stepId: string): GuidedTask[] => {
  const found = ALL.filter((t) => t.steps.some((s) => s.id.startsWith(stepId)))
  expect(found.length, stepId).toBeGreaterThan(20)
  return found
}
const right = (task: GuidedTask, id: string) => task.steps.find((s) => s.id === id)?.choices.find((c) => c.correct)?.content
const numbers = (text: string) => [...text.matchAll(/\$(\d+(?:\{,\}\d+)?)\$/g)].map((m) => Number(m[1].replace('{,}', '.')))

describe('Zielkosten', () => {
  it('Preis minus Gewinn minus Verkauf, der Entwurf ist immer zu teuer', () => {
    for (const task of tasksOf('zielkosten')) {
      const [price, profit, sales, draft] = numbers(task.situation!)
      const goal = price - profit - sales
      expect(numbers(right(task, 'zielkosten')!), task.situation).toEqual([goal])
      expect(goal).toBeGreaterThan(0)
      expect(draft).toBeGreaterThan(goal)
      const gap = right(task, 'zielkosten-differenz')
      if (gap) expect(numbers(gap)).toEqual([draft - goal])
      // die beste Folge ändert den Entwurf, nie den Preis
      expect(right(task, 'zielkosten-folge')).toMatch(/^Den Entwurf ändern/)
    }
  })
  it('bei den Beispielen bleibt für die Herstellung der größte Teil, der Entwurf liegt darüber', () => {
    for (const c of TARGET_CASES) {
      expect(targetCost(c), c.id).toBeGreaterThan(c.price * 0.5)
      expect(c.draft, c.id).toBeGreaterThan(targetCost(c))
      expect(c.draft, c.id).toBeLessThan(c.price)
    }
  })
})

describe('Kostentreppe', () => {
  it('jeder Arbeitsgang ist feiner und teurer als der davor, die Kosten springen nur an der Grenze', () => {
    for (const c of TOLERANCE_CHAINS) {
      for (let i = 1; i < 4; i++) {
        expect(c.steps[i].limit).toBeLessThan(c.steps[i - 1].limit)
        // der Sprung ist immer größer als der Anstieg innerhalb der Stufe davor
        const inside = toleranceCost(c, c.steps[i - 1].limit) - c.steps[i - 1].cost
        const jump = toleranceCost(c, c.steps[i - 1].limit - 1) - toleranceCost(c, c.steps[i - 1].limit)
        expect(jump, `${c.id} ${c.steps[i].process}`).toBeGreaterThan(inside)
      }
      let last = 0
      for (let m = TOLERANCE_RANGE.coarse; m >= c.steps[3].limit; m--) {
        const cost = toleranceCost(c, m)
        expect(cost, `${c.id} ${m}`).toBeGreaterThanOrEqual(last)
        last = cost
      }
    }
  })
  it('der Arbeitsgang ist der gröbste, der die Toleranz aus dem Text schafft', () => {
    for (const task of tasksOf('toleranz-verfahren')) {
      const chain = TOLERANCE_CHAINS.find((c) => task.instruction.endsWith(`: ${c.name}`))!
      const read = task.steps.find((s) => s.id === 'toleranz-verfahren')!
      const [mm] = numbers(read.question)
      const able = chain.steps.filter((s) => s.limit / 1000 <= mm + 1e-9)
      expect(right(task, 'toleranz-verfahren'), read.question).toBe(able[0].process)
      const change = task.steps.find((s) => s.id === 'toleranz-folge')
      if (change) {
        const [next, before] = numbers(change.question)
        expect(before).toBe(mm)
        expect(next).toBeLessThan(before)
        const jump = chain.steps.filter((s) => s.limit / 1000 <= next + 1e-9)[0] !== able[0]
        expect(right(task, 'toleranz-folge')).toMatch(jump ? /^Sie springen/ : /^Sie steigen nur wenig/)
        // nie mehr als eine Stufe weiter, sonst wäre „zusätzlich …“ falsch
        expect(stepFor(chain, Math.round(next * 1000))! - stepFor(chain, Math.round(mm * 1000))!).toBeLessThanOrEqual(1)
      }
      const drawing = task.steps.find((s) => s.id === 'toleranz-eintragen')
      if (drawing) {
        const allowed = numbers(drawing.question)[0]
        expect(numbers(right(task, 'toleranz-eintragen')!)).toEqual([allowed])
        for (const c of drawing.choices.filter((x) => !x.correct && /^\$/.test(x.content))) {
          const [value] = numbers(c.content)
          expect(value, c.content).not.toBe(allowed)
          expect(c.errorRuleId).toBe(value < allowed ? 'kon-mis-gs-feiner' : 'kon-mis-gs-grob')
        }
      }
    }
  })
})

describe('Bild der Kostentreppe', () => {
  it('jede Stufe ist breit genug für ihren Namen', () => {
    for (const { id, steps } of TOLERANCE_CHAINS)
      steps.forEach((s, i) => expect(Math.log((i === 0 ? TOLERANCE_RANGE.coarse : steps[i - 1].limit) / s.limit), `${id}: ${s.process}`).toBeGreaterThan(0.09 * s.process.length))
  })
})

describe('Flächen', () => {
  it('zu jedem Bauteil gibt es feine, einfach bearbeitete und rohe Flächen; die Nummern im Bild passen zu den Zeilen', () => {
    for (const p of SURFACE_PARTS) {
      expect(new Set(p.surfaces.map((s) => s.finish)).size, p.id).toBe(3)
      // was nichts berührt, bleibt roh, und nur das
      for (const s of p.surfaces) expect(/berührt nichts|Luft streicht/.test(s.why), `${p.id} ${s.id}`).toBe(s.finish === 'roh')
    }
    for (const task of tasksOf('flaechen')) {
      const step = task.steps[0]
      const figure = konFigure(step.figure!)
      if (figure?.kind !== 'surfaces') throw new Error('kein Bild mit Flächen')
      expect(step.match!.rows.map((r) => r.content)).toEqual(figure.shown.map((s, i) => `${i + 1}: ${figure.part.surfaces[s].name}`))
    }
  })
})

describe('Nachhaltig', () => {
  it('die Rangfolge steht in der Reihenfolge des Gesetzes und in jeder Aufgabe von oben nach unten', () => {
    expect(WASTE_LEVELS.map((l) => l.name)).toEqual(['Vermeiden', 'Wieder benutzen', 'Recyceln', 'Verbrennen', 'Deponieren'])
    for (const task of tasksOf('abfall-ordnen')) {
      const items = task.steps[0].order!.items
      const product = WASTE_PRODUCTS.find((p) => Object.values(p.acts).includes(items[0].content))!
      const ranks = items.map((i) => WASTE_LEVELS.findIndex((l) => product.acts[l.id] === i.content))
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
    }
  })
  it('jedes Produkt hat zu jeder Stufe eine eigene Maßnahme, die ihre Stufe nicht beim Namen nennt', () => {
    for (const p of WASTE_PRODUCTS) {
      const acts = Object.values(p.acts)
      expect(new Set(acts).size).toBe(5)
      for (const a of acts) expect(a, p.id).not.toMatch(/vermeide|recycel|deponie(r|ren)\b/i)
    }
  })
  it('Prinzipien und Varianten: jedes Prinzip mit Beispielen, falsche Gründe nie gleich dem richtigen', () => {
    for (const p of PRINCIPLES) expect(PRINCIPLE_CASES.filter((c) => c.for === p.id).length, p.id).toBeGreaterThanOrEqual(4)
    for (const v of VARIANTS) expect(new Set([v.reason, v.badReason[0], v.goodWrong[0], v.badReason2[0]]).size, v.id).toBe(4)
    for (const task of tasksOf('varianten')) {
      const v = VARIANTS.find((x) => x.product === task.instruction)!
      const letter = task.situation!.includes(`Variante A: ${v.good}`) ? 'A' : 'B'
      expect(right(task, 'varianten')).toBe(`Variante ${letter}, denn ${v.reason}`)
    }
  })
})

describe('Anforderungen, Zielkonflikte, Stellen', () => {
  it('genug Fälle je Anforderung, Zweck steht im Satz', () => {
    for (const c of JUSTICE_CASES) expect(c.text, c.id).toMatch(/\b(damit|weil|dass|ob)\b/)
    for (const id of new Set(JUSTICE_CASES.map((c) => c.for))) expect(JUSTICE_CASES.filter((c) => c.for === id).length, id).toBeGreaterThanOrEqual(4)
  })
  it('kein Ziel gewinnt und verliert zugleich; „besser“ nennt nur Gewinne, „schlechter“ nur Verluste', () => {
    for (const c of CONFLICTS) {
      const all = [...c.plus, ...c.minus, ...c.same]
      expect(new Set(all).size, c.id).toBe(all.length)
    }
    const goalOf = (text: string, key: 'up' | 'down') => (Object.keys(GOALS) as GoalId[]).find((g) => GOALS[g][key] === text)
    for (const task of tasksOf('konflikt')) {
      const c = CONFLICTS.find((x) => x.measure === task.situation)!
      for (const s of task.steps.filter((x) => x.id !== 'konflikt-wo')) {
        const key = s.id === 'konflikt-plus' ? 'up' : 'down'
        for (const choice of s.choices) {
          const goal = goalOf(choice.content, key)
          if (choice.correct) expect(key === 'up' ? c.plus : c.minus).toContain(goal)
          else if (goal) expect(key === 'up' ? c.plus : c.minus).not.toContain(goal)
          else expect(choice.content).toMatch(/^Nichts, sie bringt nur/)
        }
      }
    }
  })
  it('Kosten: gleich viele Beispiele fürs Festlegen und fürs Verursachen', () => {
    expect(COST_ACTS.filter((a) => a.role === 'fest').length).toBe(COST_ACTS.filter((a) => a.role === 'verursacht').length)
  })
  it('jede Stelle hat zwei verschiedene Bilder, drei falsche Gründe und drei falsche Abhilfen', () => {
    for (const s of PRINCIPLE_SPOTS) {
      expect(s.seen.gut).not.toBe(s.seen.schlecht)
      expect(s.wrongReasons.length, s.id).toBe(3)
      expect(s.wrongFixes.length, s.id).toBe(3)
    }
  })
})
