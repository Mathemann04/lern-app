import { describe, expect, it } from 'vitest'
import type { GuidedStep } from '../guided/types.ts'
import { createRng } from '../random/rng.ts'
import { konFigure } from './figures.ts'
import { numberTex } from './format.ts'
import { GOALS, OCCASION_CASES, SELECTION_CASES, SELECTION_STEPS, TRADES, betterGoals, cheapest, optionsOf, totalCost, worseGoals, COST_FACTORS, COUNTS } from './selection.ts'
import { LEVELS, byKind, correctOf } from './topicSuite.ts'
import { CHAIN_VIEW, PRODUCTS, SKETCH_VARIANTS, chainCode, chainMarks, chainPoints, decodeChain, endValue, leadTime, randomChain, scaled, variantPoints } from './valueChain.ts'

// „Produktion und Verfahrenswahl“ (M15 Schritt 1b), nachgerechnet aus den Zahlen im Aufgabentext, nicht aus denselben Funktionen:
// Durchlaufzeit, Anteil, Wirkung der Maßnahmen, Kostenvergleich. Dazu die Treppe selbst: Zusammenschieben ändert den Endwert nie.

const COURSE = 'kon-produktion'
const num = (tex: string) => Number(tex.replace(/\{,\}/g, '.').replace(/\\,|\\cdot|\s/g, ''))
// erste Zahl in einer Antwort wie „$12{,}5\,\text{h}$“
const value = (text: string) => num(/\$([\d{},.\\]+?)\\,(?:\\text|\\%)/.exec(text)![1])

const chains = Array.from({ length: 300 }, (_, i) => {
  const rng = createRng(`kette-${i}`)
  return randomChain(rng, rng.pick(PRODUCTS), rng.int(2, 4), rng.int(0, 2))
})

describe('Produktion: die Treppe', () => {
  it('steigt nur beim Bearbeiten, beginnt über null, endet mit einem Arbeitsgang', () => {
    for (const c of chains) {
      const points = chainPoints(c)
      expect(points[0].v).toBeGreaterThan(0)
      c.stations.forEach((s, i) => {
        const rise = points[i + 1].v - points[i].v
        if (s.kind === 'arbeit') expect(rise).toBeGreaterThan(0)
        else expect(rise).toBe(0)
        expect(points[i + 1].t).toBeGreaterThan(points[i].t)
      })
      expect(c.stations[0].kind).toBe('arbeit')
      expect(c.stations.at(-1)!.kind).toBe('arbeit')
      // die Id trägt alles außer den Namen der Stationen
      const bare = (x: typeof c) => x.stations.map(({ kind, hours, gain }) => ({ kind, hours, gain }))
      const read = decodeChain(chainCode(c).split(','))!
      expect([read.start, bare(read)]).toEqual([c.start, bare(c)])
    }
  })

  it('Zusammenschieben kürzt die Länge und lässt den Endwert, falsche Skizzen sehen anders aus', () => {
    for (const c of chains) {
      for (const f of [0, 0.25, 0.5]) {
        const next = scaled(c, { arbeit: 1, liegen: f, transport: f })
        expect(leadTime(next)).toBeLessThan(leadTime(c))
        expect(endValue(next)).toBe(endValue(c))
      }
      const shapes = [chainPoints(c), ...SKETCH_VARIANTS.map((v) => variantPoints(c, v))].map((p) => JSON.stringify(p))
      expect(new Set(shapes).size).toBe(shapes.length)
    }
  })

  it('Nummern im Bild überdecken einander nicht und liegen im Bild', () => {
    for (const c of chains.filter((x) => x.stations.filter((s) => s.kind === 'arbeit').length < 4)) {
      const marks = chainMarks(c)
      for (const [i, a] of marks.entries()) {
        expect(a.x, a.part).toBeGreaterThanOrEqual(12)
        expect(a.x, a.part).toBeLessThanOrEqual(CHAIN_VIEW.width - 12)
        expect(a.y, a.part).toBeGreaterThanOrEqual(12)
        expect(a.y, a.part).toBeLessThanOrEqual(CHAIN_VIEW.height - 12)
        for (const b of marks.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${chainCode(c)}: ${a.part}, ${b.part}`).toBeGreaterThanOrEqual(26)
      }
    }
  })
})

// Stationen aus dem Text der Aufgabe gelesen: „Drehen $3\,\text{h}$, Liegen $8\,\text{h}$, …“
type Listed = { readonly name: string; readonly hours: number }
const readStations = (situation: string): Listed[] =>
  [...situation.slice(situation.indexOf(':') + 1).matchAll(/([A-ZÄÖÜ][^$,]*?) \$([\d{},]+)\\,\\text\{h\}\$/g)].map((m) => ({ name: m[1].trim(), hours: num(m[2]) }))
const sumOf = (list: readonly Listed[], test: (name: string) => boolean) => list.filter((s) => test(s.name)).reduce((a, s) => a + s.hours, 0)
const lies = (name: string) => /^(Liegen|Warten)/.test(name)
const pause = (name: string) => lies(name) || name === 'Transport'

describe('Produktion: Rechnungen', () => {
  it('Durchlaufzeit, Anteil und gekürztes Liegen stimmen mit den Zahlen im Text', () => {
    const all = byKind(COURSE, 'treppe-rechnen', [2, 3])
    expect(all.length).toBeGreaterThan(60)
    const seen = new Set<string>()
    for (const { calc } of all) {
      const list = readStations(calc.task.situation!)
      expect(list.length, calc.task.situation).toBeGreaterThanOrEqual(5)
      const [lead, work, lying] = [sumOf(list, () => true), sumOf(list, (n) => !pause(n)), sumOf(list, lies)]
      const want: Readonly<Record<string, number>> = { durchlaufzeit: lead, anteil: Math.round((100 * work) / lead), kuerzen: lead - lying / 2 }
      for (const s of calc.task.steps) {
        seen.add(s.id)
        if (s.id in want) {
          expect(value(correctOf(s).content), `${calc.form} ${s.id}`).toBeCloseTo(want[s.id], 2)
          for (const c of s.choices) if (!c.correct) expect(Math.abs(value(c.content) - want[s.id]), `${calc.form} ${s.id}: ${c.content}`).toBeGreaterThan(0.01)
        }
      }
    }
    expect([...seen].sort()).toEqual(['anteil', 'durchlaufzeit', 'endwert', 'kuerzen'])
  })

  it('Größter Hebel: gesparte Stunden aus dem Text gerechnet, die richtige Maßnahme spart klar am meisten', () => {
    const all = byKind(COURSE, 'treppe-hebel', [2, 3])
    expect(all.length).toBeGreaterThan(60)
    for (const { calc } of all) {
      const list = readStations(calc.task.situation!)
      const [work, lying, transport] = [sumOf(list, (n) => !pause(n)), sumOf(list, lies), sumOf(list, (n) => n === 'Transport')]
      const waits = list.filter((s) => lies(s.name)).map((s) => s.hours)
      const saves = (text: string): number => {
        if (text.startsWith('Alle Liegezeiten')) return lying / 2
        if (text.startsWith('Die längste')) return Math.max(...waits)
        if (text.startsWith('Die kürzeste')) return Math.min(...waits) / 2
        if (text.startsWith('Alle Arbeitsgänge')) return work / 2
        if (text.startsWith('Mit besseren')) return work / 4
        if (text.startsWith('Den Transport')) return transport
        const m = /^„(.+)“ dreimal/.exec(text)!
        return (list.find((s) => s.name === m[1])!.hours * 2) / 3
      }
      const [first, after] = calc.task.steps
      const best = saves(correctOf(first).content)
      for (const c of first.choices) if (!c.correct) expect(best - saves(c.content), `${calc.form}: ${c.content}`).toBeGreaterThanOrEqual(1.49)
      if (after?.id === 'nachher') expect(value(correctOf(after).content), calc.form).toBeCloseTo(sumOf(list, () => true) - best, 1)
    }
  })

  it('Vorher und nachher: Das richtige Bild hat denselben Endwert und kürzere Pausen', () => {
    for (const { calc } of byKind(COURSE, 'treppe-nachher', [2, 3])) {
      const step = calc.task.steps[0]
      const [before, after] = [konFigure(step.figure!), konFigure(correctOf(step).figure!)]
      if (before?.kind !== 'value' || after?.kind !== 'value') throw new Error(calc.form)
      expect(endValue(after.chain)).toBe(endValue(before.chain))
      expect(leadTime(after.chain)).toBeLessThan(leadTime(before.chain))
      expect(after.variant ?? null).toBeNull()
    }
  })
})

describe('Produktion: Verfahren wählen', () => {
  it('jeder Fall hat genau ein ungeeignetes Verfahren, für kleine und große Mengen verschiedene Sieger', () => {
    for (const c of SELECTION_CASES) {
      expect(c.options.length, c.id).toBe(4)
      expect(c.options.filter((o) => o.tolerance > c.needs).length, c.id).toBe(1)
      for (const factor of COST_FACTORS) {
        const options = optionsOf(c, factor)
        for (const [range, label] of [[COUNTS.filter((n) => n <= 20), 'klein'], [COUNTS.filter((n) => n >= 20000), 'groß']] as const) expect(range.some((n) => cheapest(options, c, n)), `${c.id} ${factor} ${label}`).toBe(true)
        const [small, large] = [COUNTS.find((n) => cheapest(options, c, n))!, [...COUNTS].reverse().find((n) => cheapest(options, c, n))!].map((n) => cheapest(options, c, n)!)
        expect(small, c.id).not.toBe(large)
        expect(small.setup).toBeLessThan(large.setup)
        expect(small.unit).toBeGreaterThan(large.unit)
      }
    }
  })

  const countIn = (step: GuidedStep) => num(/\$([\d{},\\]+)\$ Stück/.exec(step.question)![1])
  it('jede Aufgabe: das richtige Verfahren ist genau genug und klar am billigsten', () => {
    const all = [...byKind(COURSE, 'menge-wahl', [1]), ...byKind(COURSE, 'auswahl-tabelle', [2, 3])]
    expect(all.length).toBeGreaterThan(150)
    for (const { calc } of all) {
      const [, , id, factor] = calc.form.split(':')
      const c = SELECTION_CASES.find((x) => x.id === id)!
      const options = c.options.map((o) => optionsOf(c, Number(factor)).find((x) => x.name === o.name)!)
      for (const s of calc.task.steps) {
        if (s.id === 'ausschliessen') {
          expect(options.filter((o) => o.tolerance > c.needs).map((o) => o.name), calc.form).toEqual([correctOf(s).content])
          continue
        }
        if (s.id === 'warum') continue
        const n = countIn(s)
        const usable = options.filter((o) => o.tolerance <= c.needs).map((o) => ({ name: o.name, cost: o.setup + n * o.unit })).sort((a, b) => a.cost - b.cost)
        expect(correctOf(s).content, `${calc.form} ${n}`).toBe(usable[0].name)
        // nicht knapp: der Zweite ist mindestens ein Zehntel teurer
        expect(usable[1].cost / usable[0].cost, `${calc.form} ${n}`).toBeGreaterThanOrEqual(1.1)
        expect(s.explanation.detailed).toContain(numberTex(totalCost(options.find((o) => o.name === usable[0].name)!, n)))
      }
    }
  })

  it('Anlässe: je Art mehrere Fälle, Aufgaben ordnen sie richtig zu', () => {
    for (const kind of ['neu', 'geaendert', 'menge', 'technik', 'keiner'] as const) expect(OCCASION_CASES.filter((c) => c.kind === kind).length, kind).toBeGreaterThanOrEqual(4)
    for (const { calc } of byKind(COURSE, 'anlass-zuordnen', LEVELS)) for (const r of calc.task.steps[0].match!.rows) expect(OCCASION_CASES.find((c) => c.text === r.content)!.kind, r.content).toBe(r.answer)
  })

  it('Ablauf: Anforderungen, dann Technik, dann Kosten', () => {
    const order = SELECTION_STEPS.map((s) => s.id)
    for (const [a, b] of [['anforderungen', 'streichen'], ['streichen', 'vergleichen'], ['vergleichen', 'entscheiden']]) expect(order.indexOf(a), `${a} vor ${b}`).toBeLessThan(order.indexOf(b))
    for (const { calc } of byKind(COURSE, 'auswahl-ablauf', LEVELS)) {
      const at = calc.task.steps[0].order!.items.map((i) => order.indexOf(i.id))
      expect(at).toEqual([...at].sort((a, b) => a - b))
    }
  })
})

describe('Produktion: Zeit, Kosten, Qualität', () => {
  it('jede Maßnahme verbessert mindestens ein Ziel und verschlechtert mindestens eins', () => {
    for (const t of TRADES) {
      expect(betterGoals(t).length, t.id).toBeGreaterThan(0)
      expect(worseGoals(t).length, t.id).toBeGreaterThan(0)
      expect(GOALS.length).toBe(3)
    }
    expect(new Set(TRADES.map((t) => t.text)).size).toBe(TRADES.length)
  })

  it('Aufgaben: Das Bild zeigt dieselben Wirkungen wie die richtigen Zuordnungen', () => {
    const all = byKind(COURSE, 'dreieck-wirkung', LEVELS)
    expect(all.length).toBeGreaterThan(40)
    for (const { calc } of all) {
      for (const s of calc.task.steps) {
        const t = TRADES.find((x) => calc.task.situation?.includes(x.text) || s.question.includes(x.text) || calc.task.instruction.includes(x.text))
        expect(t, `${calc.form}: ${s.question}`).toBeDefined()
        for (const [i, r] of s.match!.rows.entries()) expect({ besser: 1, gleich: 0, schlechter: -1 }[r.answer], `${calc.form} ${r.content}`).toBe(t!.effects[(r.id as (typeof GOALS)[number]) in t!.effects ? (r.id as (typeof GOALS)[number]) : GOALS[i]])
      }
    }
  })
})
