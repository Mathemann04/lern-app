import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { judgeNumber } from '../quantity/judge.ts'
import { createRng } from '../random/rng.ts'
import { rat, ratToNumber } from '../rational.ts'
import { COST_CASES, COST_CHANGES, COST_ITEMS } from './costCases.ts'
import { type CostLine, EXAMPLE, EXAMPLE_LINES, choose, crossover, crossoverNumber, fixedCosts, interest, lineOf, perPiece, randomAsset, randomComparison, randomLines, randomScene, yearly } from './costs.ts'
import { konErrorRulesOf } from './errorRules.ts'
import { applyChange } from './generators/kostenGrenze.ts'
import { LEVELS, byKind, correctOf as correctChoice } from './topicSuite.ts'

// „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2), nachgerechnet: jede Zahl aus der Tabelle im Bild und dem Aufgabentext mit eigenen
// Formeln, jede gesetzte Rechnung („… = …“) mit einem eigenen kleinen Rechner, die Grenzstückzahl durch Gleichsetzen der Kosten.

const COURSE = 'kon-kosten'
const correctOf = (step: GuidedStep) => correctChoice(step).content
const KINDS = [
  'kosten-stueck', 'kosten-abschreibung', 'kosten-wert', 'grenze-rechnen', 'grenze-rueckwaerts', 'grenze-verschieben', 'grenze-aenderung', 'maschine-waehlen', 'maschine-knapp', 'kostenvergleich', 'drei-maschinen',
]
const tasks = KINDS.flatMap((kind) => byKind(COURSE, kind, LEVELS, 700).map(({ calc }) => ({ kind, task: calc.task, form: calc.form })))

// ---------------------------------------------------------------- Rechner für gesetzte Formeln

const num = (tex: string) => Number(tex.replace(/\{,\}/g, '.').replace(/\\,/g, ''))

// Wert einer Formel aus Zahlen, +, −, ·, Brüchen und Klammern; null, wenn etwas anderes darin steht
function valueOf(tex: string): number | null {
  const tokens = tex.replace(/\{,\}/g, '.').replace(/\\,/g, '').match(/\d+(?:\.\d+)?|\\cdot|\\frac|[-+(){}]|\S/g) ?? []
  let i = 0
  let failed = false
  const eat = (t: string) => {
    if (tokens[i] !== t) failed = true
    i++
  }
  const inside = (open: string, close: string) => {
    eat(open)
    const x = sum()
    eat(close)
    return x
  }
  const factor = (): number => {
    const t = tokens[i]
    if (t === '-') return (i++, -factor())
    if (t === '(') return inside('(', ')')
    if (t === '\\frac') {
      i++
      const top = inside('{', '}')
      return top / inside('{', '}')
    }
    if (t === undefined || !/^\d/.test(t)) return (failed = true, i++, 0)
    i++
    return Number(t)
  }
  const product = () => {
    let x = factor()
    while (!failed && tokens[i] === '\\cdot') {
      i++
      x *= factor()
    }
    return x
  }
  const sum = (): number => {
    let x = product()
    while (!failed && (tokens[i] === '+' || tokens[i] === '-')) x += tokens[i++] === '+' ? product() : -product()
    return x
  }
  const x = sum()
  return failed || i < tokens.length ? null : x
}

const decimals = (tex: string) => /\{,\}(\d+)$/.exec(tex.trim())?.[1].length ?? 0

// alle Ketten „a = b ≈ c“ in den Formeln eines Textes prüfen; Anzahl der geprüften Gleichheiten
function checkEquations(latexes: readonly string[], context: string): number {
  let checked = 0
  for (const latex of latexes) {
    const parts = latex.split(/(=|\\approx)/)
    for (let i = 0; i + 2 < parts.length; i += 2) {
      const [a, b] = [valueOf(parts[i]), valueOf(parts[i + 2])]
      if (a === null || b === null) continue
      const slack = parts[i + 1] === '=' ? 1e-9 * Math.max(1, Math.abs(a)) : 0.5 * 10 ** -decimals(parts[i + 2]) + 1e-6
      expect(Math.abs(a - b), `${context}: ${parts.slice(i, i + 3).join('')}`).toBeLessThanOrEqual(slack)
      checked++
    }
  }
  return checked
}
const formulasIn = (text: string) => [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1])

// ---------------------------------------------------------------- Tabelle und Text lesen

type Row = { fixed: number; unit: number; capacity: number; price: number; years: number; other: number; labour: number; material: number; energy: number }
// Tabelle aus der Id des Bildes, mit eigenen Formeln zu Fixkosten und variablen Kosten zusammengezählt
function table(id: string | undefined): Row[] {
  if (!id?.startsWith('kon-maschinen:')) return []
  const [, rate, ...codes] = id.slice('kon-maschinen:'.length).split(',')
  return codes.map((code) => {
    const n = code.split('-').map(Number)
    if (n.length === 3) return { fixed: n[0], unit: n[1] / 100, capacity: n[2], price: 0, years: 0, other: 0, labour: 0, material: 0, energy: 0 }
    const [price, years, other, labour, material, energy, capacity] = n
    return { fixed: price / years + (Number(rate) / 100) * (price / 2) + other, unit: (labour + material + energy) / 100, capacity, price, years, other, labour, material, energy }
  })
}
const pick = (text: string, pattern: RegExp) => {
  const m = pattern.exec(text)
  return m ? num(m[1]) : NaN
}
const NUMBER = String.raw`\$([\d\\,{}]+)\$`
const after = (text: string, before: string) => pick(text, new RegExp(`${before}${NUMBER}`))
const planned = (text: string) => after(text, 'Geplant sind ')
const rateOf = (text: string) => pick(text, /Zinssatz beträgt \$(\d+)\\,\\%\$/) / 100
const sameCosts = (x: Pick<Row, 'fixed' | 'unit'>, y: Pick<Row, 'fixed' | 'unit'>, count: number) => x.fixed + count * x.unit - (y.fixed + count * y.unit)

// Was die Aufgabe laut Tabelle und Text ergibt: Zahl, oder Probe, die null ergeben muss
type Check = (c: { readonly step: GuidedStep; readonly text: string; readonly rows: Row[] }) => number
const expected: Readonly<Record<string, Check>> = {
  abschreibung: ({ rows }) => rows[0].price / rows[0].years,
  zins: ({ rows, text }) => {
    if (rows.length > 0) return rows[0].fixed - rows[0].price / rows[0].years - rows[0].other
    const price = after(text, 'kostet ') || after(text, 'Sie hat ') || after(text, 'Im Jahr werden ') * pick(text, /abgeschrieben, \$(\d+)\$ Jahre/)
    return (rateOf(text) * price) / 2
  },
  fixkosten: ({ rows }) => rows[0].fixed,
  kaufpreis: ({ text }) => after(text, 'Im Jahr werden ') * pick(text, /abgeschrieben, \$(\d+)\$ Jahre/),
  nutzungsdauer: ({ text }) => after(text, 'Sie hat ') / after(text, 'im Jahr werden '),
  restwert: ({ step, text }) => {
    const [price, years, gone] = [after(text, 'kostet '), after(text, 'Sie wird '), after(step.question, 'nach ')]
    return price * (1 - gone / years)
  },
  mittelwert: ({ text }) => after(text, 'kostet ') / 2,
  variabel: ({ rows }) => (rows[0].labour + rows[0].material + rows[0].energy) / 100,
  'kosten-jahr': ({ rows, text }) => rows[0].fixed + planned(text) * rows[0].unit,
  'kosten-je-stueck': ({ rows, text, step }) => rows[0].fixed / (after(step.question, 'wenn ') || planned(text)) + rows[0].unit,
  'mehr-stueck': ({ rows, step }) => rows[0].fixed / after(step.question, 'sind es ') + rows[0].unit,
  mehrkosten: ({ rows }) => rows[1].fixed - rows[0].fixed,
  ersparnis: ({ rows }) => rows[0].unit - rows[1].unit,
  'fixkosten-a': ({ rows }) => rows[0].fixed,
  'fixkosten-b': ({ rows }) => rows[1].fixed,
  'zins-b': ({ rows }) => rows[1].fixed - rows[1].price / rows[1].years - rows[1].other,
  'stueckkosten-a': ({ rows, text }) => rows[0].fixed / planned(text) + rows[0].unit,
  'stueckkosten-b': ({ rows, text }) => rows[1].fixed / planned(text) + rows[1].unit,
  unterschied: ({ rows, text }) => Math.abs(sameCosts(rows[0], rows[1], planned(text))),
  'kleinste-kosten': ({ rows, step }) => Math.min(...rows.map((r) => r.fixed + after(step.question, 'Geplant sind ') * r.unit)),
  'variabel-rueckwaerts': ({ text }) => {
    const count = pick(text, /kosten bei \$([\d\\,{}]+)\$/)
    const total = after(text, 'A hat Fixkosten von ') + count * after(text, 'variable Kosten von ')
    return (total - after(text, 'Die Fixkosten von B betragen ')) / count
  },
  'fix-rueckwaerts': ({ text }) => {
    const count = pick(text, /kosten bei \$([\d\\,{}]+)\$/) || planned(text)
    const total = after(text, 'A hat Fixkosten von ') + count * after(text, 'variable Kosten von ')
    return total - count * (after(text, 'Bei B sind es ') || after(text, 'variable Kosten '))
  },
}
// Mengen, bei denen zwei Maschinen gleich viel kosten: Die Kosten müssen dort gleich sein
const equalCosts: Readonly<Record<string, readonly [number, number]>> = { grenze: [0, 1], 'grenze-bc': [1, 2] }

const numeric = tasks.flatMap(({ kind, task, form }) => task.steps.filter((s) => s.numeric).map((step) => ({ kind, task, form, step })))

describe('Kosten: der Rechenkern', () => {
  it('rechnet das Beispiel aus dem Plan: Zins, Fixkosten, Grenzstückzahl, Entscheidung', () => {
    expect(interest(EXAMPLE.b, EXAMPLE.rate)).toBe(6000)
    expect([fixedCosts(EXAMPLE.a, 8), fixedCosts(EXAMPLE.b, 8)]).toEqual([10_900, 26_750])
    const { a, b } = EXAMPLE_LINES
    expect([a.unit, b.unit]).toEqual([230, 140])
    expect(Math.round(crossoverNumber(a, b))).toBe(17_611)
    expect([ratToNumber(yearly(a, 20_000)), ratToNumber(yearly(b, 20_000))]).toEqual([56_900, 54_750])
    expect(choose(a, b, 20_000)).toEqual({ pick: 'B', reason: 'kosten' })
    expect(choose(a, b, 15_000)).toEqual({ pick: 'A', reason: 'kosten' })
    expect(choose({ ...a, capacity: 12_000 }, b, 15_000)).toEqual({ pick: 'B', reason: 'kapazitaet' })
  })

  it('Zins: halber Kaufpreis ist wirklich der Mittelwert des gebundenen Geldes', () => {
    const rng = createRng('kosten-mittel')
    for (let i = 0; i < 200; i++) {
      const m = randomAsset(rng)
      // Wert fällt gleichmäßig: Mittel über viele Zeitpunkte
      const steps = 400
      let total = 0
      for (let k = 0; k < steps; k++) total += m.price - (m.price / m.years) * ((k + 0.5) / steps) * m.years
      expect(Math.abs(interest(m, m.rate) - (m.rate / 100) * (total / steps))).toBeLessThan(1e-6 * m.price)
    }
  })

  it('Grenzstückzahl: davor ist die eine billiger, danach die andere, bei parallelen Geraden gibt es keine', () => {
    const rng = createRng('kosten-grenze')
    let checked = 0
    for (let i = 0; i < 400; i++) {
      const found = randomComparison(rng)
      const plain = randomLines(rng)
      for (const pair of [found && { a: lineOf(found.a, found.rate), b: lineOf(found.b, found.rate) }, plain]) {
        if (!pair) continue
        checked++
        const { a, b } = pair
        const limit = crossoverNumber(a, b)
        const gap = (n: number) => 100 * (a.fixed - b.fixed) + n * (a.unit - b.unit)
        expect(Math.abs(gap(limit))).toBeLessThan(1e-3)
        expect(gap(limit * 0.9)).toBeLessThan(0)
        expect(gap(limit * 1.1)).toBeGreaterThan(0)
        expect(crossover(b, a)).toEqual(crossover(a, b))
        expect(crossover(a, { ...b, unit: a.unit })).toBeNull()
        // B in beidem teurer: die Geraden schneiden sich erst bei einer negativen Menge
        expect(crossover(a, { ...b, unit: a.unit + 10 })).toBeNull()
        for (const kind of ['A', 'B', 'eng', 'knappA', 'knappB'] as const) {
          const scene = randomScene(rng, kind, a, b)
          if (!scene) continue
          const choice = choose({ ...a, capacity: scene.capacityA }, { ...b, capacity: scene.capacityB }, scene.count)!
          expect(choice, kind).toEqual({ pick: kind === 'A' || kind === 'knappA' ? 'A' : 'B', reason: kind === 'eng' ? 'kapazitaet' : 'kosten' })
        }
      }
    }
    expect(checked).toBeGreaterThan(150)
  })

  it('mehr Stück im Jahr machen jedes Stück billiger, aber nie billiger als die variablen Kosten', () => {
    const line: CostLine = EXAMPLE_LINES.a
    const costs = [1000, 5000, 20_000, 90_000].map((n) => ratToNumber(perPiece(line, n)))
    expect([...costs].sort((x, y) => y - x)).toEqual(costs)
    expect(costs.at(-1)!).toBeGreaterThan(line.unit / 100)
  })
})

describe('Kosten: jede Aufgabe nachgerechnet', () => {
  it('jede Zahl stimmt mit Tabelle und Aufgabentext überein', () => {
    const seen = new Set<string>()
    for (const { kind, task, form, step } of numeric) {
      const value = ratToNumber(step.numeric!.value)
      const context = `${form} ${step.id} (${task.ref.seed})`
      const rows = table(step.figure)
      const text = task.situation ?? ''
      seen.add(`${kind}/${step.id}`)
      if (step.id in equalCosts) {
        const [i, j] = equalCosts[step.id]
        expect(Math.abs(sameCosts(rows[i], rows[j], value)), context).toBeLessThan(1e-6 * rows[j].fixed)
        continue
      }
      // eigene Prüfungen weiter unten
      if (step.id === 'grenze-neu' || step.id === 'hoechstpreis') continue
      expect(expected[step.id], `${step.id}: keine Gegenrechnung`).toBeDefined()
      const mine = expected[step.id]({ step, text, rows })
      expect(Math.abs(mine - value), `${context}: ${mine} gegen ${value}`).toBeLessThan(1e-6 * Math.max(1, value))
    }
    expect(seen.size).toBeGreaterThan(28)
  })

  it('Höchstpreis: Mit diesem Kaufpreis kosten beide Maschinen genau gleich viel, mit einem höheren ist B teurer', () => {
    const own = numeric.filter((x) => x.step.id === 'hoechstpreis')
    expect(own.length).toBeGreaterThan(30)
    for (const { task, step, form } of own) {
      const text = task.situation!
      const count = planned(text)
      const [years, other, unitB] = [after(text, 'Nutzungsdauer '), after(text, 'sonstige Fixkosten '), after(text, 'fest: variable Kosten ')]
      const costsA = after(text, 'A hat Fixkosten von ') + count * after(text, 'im Jahr und variable Kosten von ')
      const costsB = (price: number) => price / years + (rateOf(text) * price) / 2 + other + count * unitB
      const price = ratToNumber(step.numeric!.value)
      expect(Math.abs(costsA - costsB(price)), form).toBeLessThan(1e-6 * costsA)
      expect(costsB(price + 1000)).toBeGreaterThan(costsA)
      expect(price % 1000).toBe(0)
    }
  })

  it('Änderungen: neue Grenzstückzahl aus der Tabelle, Richtung wie angekündigt', () => {
    const own = numeric.filter((x) => x.step.id === 'grenze-neu')
    const changed = new Set<string>()
    // dieselbe Änderung, hier noch einmal von Hand auf die Zeilen der Tabelle angewendet
    const apply: Record<string, (r: Row, i: number, rate: number) => { fixed: number; unit: number }> = {
      lohn: (r) => ({ fixed: r.fixed, unit: r.unit + r.labour / 1000 }),
      energie: (r) => ({ fixed: r.fixed, unit: r.unit + r.energy / 100 }),
      zins: (r) => ({ fixed: r.fixed + (0.02 * r.price) / 2, unit: r.unit }),
      dauer: (r) => ({ fixed: r.fixed - r.price / r.years + r.price / (r.years + 2), unit: r.unit }),
      rabatt: (r, i, rate) => (i === 0 ? r : { fixed: r.fixed - 0.1 * r.price * (1 / r.years + rate / 2), unit: r.unit }),
    }
    for (const { task, step, form } of own) {
      const text = task.situation!
      const change = COST_CHANGES.find((c) => text.includes(c.text))!
      changed.add(change.id)
      const rows = table(step.figure).map((r, i) => apply[change.id](r, i, rateOf(text)))
      const value = ratToNumber(step.numeric!.value)
      expect(Math.abs(sameCosts({ ...rows[0] }, { ...rows[1] }, value)), form).toBeLessThan(1e-6 * rows[1].fixed)
      const before = after(text, 'liegt bisher bei ')
      const direction = value < 0.97 * before ? 'kleiner' : value > 1.03 * before ? 'groesser' : 'gleich'
      expect(direction, form).toBe(change.shift)
      expect(correctOf(task.steps.find((s) => s.id === 'richtung')!)).toMatch({ kleiner: /^Sie wird kleiner/, groesser: /^Sie wird größer/, gleich: /^Sie bleibt gleich/ }[change.shift])
    }
    expect([...changed].sort()).toEqual(Object.keys(apply).sort())
  })

  it('jede Änderung wirkt bei allen Paaren in die angegebene Richtung', () => {
    const rng = createRng('kosten-aenderung')
    for (const change of COST_CHANGES) {
      let tried = 0
      for (let i = 0; i < 3000 && tried < 25; i++) {
        const pair = randomComparison(rng, true)
        const next = pair && applyChange(change.id, pair)
        if (!pair || !next) continue
        const limitOf = (p: typeof pair) => crossover(lineOf(p.a, p.rate), lineOf(p.b, p.rate))
        const [before, now] = [limitOf(pair), limitOf(next)]
        if (!before || !now) continue
        tried++
        const d = ratToNumber(now) - ratToNumber(before)
        if (change.shift === 'gleich') expect(Math.abs(d), change.id).toBeLessThan(1e-6)
        else expect(change.shift === 'kleiner' ? d < 0 : d > 0, `${change.id}: ${d}`).toBe(true)
        // Bild: Anfang (Fixkosten) oder Steigung (variable Kosten)
        const lines = (p: typeof pair) => [lineOf(p.a, p.rate), lineOf(p.b, p.rate)]
        const moved = (key: 'fixed' | 'unit') => lines(pair).some((l, k) => Math.abs(l[key] - lines(next)[k][key]) > 1e-9)
        expect([moved('fixed'), moved('unit')], change.id).toEqual([change.touches === 'anfang', change.touches === 'steigung'])
      }
      expect(tried, change.id).toBeGreaterThan(9)
    }
  })

  it('jede gesetzte Rechnung in Aufgaben, Fehlerregeln und Lernkarten geht auf', () => {
    let checked = 0
    for (const { task, form } of tasks) {
      checked += checkEquations(formulasIn(task.resultText ?? ''), form)
      for (const s of task.steps) checked += checkEquations([...formulasIn(s.explanation.short), ...formulasIn(s.explanation.detailed)], `${form} ${s.id}`)
    }
    expect(checked).toBeGreaterThan(1500)
    let onCards = 0
    for (const card of cardsInTopic(COURSE)) {
      for (const example of card.examples) if ('lines' in example) onCards += checkEquations(example.lines.flatMap((l) => (l.latex ? [l.latex] : [])), card.id)
    }
    expect(onCards).toBeGreaterThan(9)
  })
})

describe('Kosten: Empfehlungen', () => {
  it('die empfohlene Maschine ist billiger und schafft die Menge; eindeutige Fälle liegen mindestens 10 % neben der Grenzstückzahl', () => {
    let checked = 0
    for (const { kind, task, form } of tasks) {
      for (const step of task.steps.filter((s) => s.id === 'wahl' || s.id === 'wahl-spaeter')) {
        const text = task.situation!
        const count = after(step.question, 'stattdessen ') || planned(text)
        const right = correctOf(step)
        let rows: Pick<Row, 'fixed' | 'unit' | 'capacity'>[] = table(step.figure)
        // ohne Tabelle stehen die Kosten im Text und im Ergebnis
        if (rows.length === 0) {
          const codes = task.resultFigure!.split(':')[1].split(',').slice(0, 2)
          rows = codes.map((c) => c.split('-').map(Number)).map(([fixed, unit, capacity]) => ({ fixed, unit: unit / 100, capacity }))
        }
        const costs = rows.map((r) => r.fixed + count * r.unit)
        const able = rows.map((r) => r.capacity === 0 || r.capacity >= count)
        const winner = able[0] && (!able[1] || costs[0] < costs[1]) ? 0 : 1
        expect(able[winner], form).toBe(true)
        expect(right, `${form} ${step.id}`).toMatch(winner === 0 ? /^Maschine A:/ : /^Maschine B:/)
        expect(right.includes('schafft die Menge aber nicht'), form).toBe(winner === 1 && costs[0] < costs[1])
        const limit = (rows[1].fixed - rows[0].fixed) / (rows[0].unit - rows[1].unit)
        expect(Math.abs(count / limit - 1), `${form}: ${count} bei ${limit}`).toBeGreaterThanOrEqual(0.1)
        expect(kind).not.toBe('maschine-knapp')
        checked++
      }
    }
    expect(checked).toBeGreaterThan(200)
  })

  it('knappe Fälle: höchstens 4 % daneben, und die erwartete Entwicklung spricht für die empfohlene Maschine', () => {
    const own = tasks.filter((t) => t.kind === 'maschine-knapp')
    const kinds = new Set<string>()
    for (const { task, form } of own) {
      const text = task.situation!
      const count = planned(text)
      const [a, b] = table(task.steps[0].figure)
      const limit = (b.fixed - a.fixed) / (a.unit - b.unit)
      expect(Math.abs(count / limit - 1), form).toBeLessThanOrEqual(0.045)
      const grows = text.includes('eher mehr werden')
      expect(grows || text.includes('eher weniger werden')).toBe(true)
      const right = correctOf(task.steps.find((s) => s.id === 'wahl-knapp')!)
      expect(right, form).toMatch(grows ? /^Maschine B:/ : /^Maschine A:/)
      const ahead = count < limit ? 'A' : 'B'
      const picked = right.slice('Maschine '.length)[0]
      // „jetzt zwar knapp billiger“ nur, wenn die andere vorn liegt
      expect(right.includes('ist jetzt zwar'), form).toBe(ahead !== picked)
      kinds.add(`${ahead}${grows}`)
    }
    expect(kinds.size).toBe(4)
  })

  // Funde der inhaltlichen Prüfung (29.12.2026): Begleittexte, die nicht zur Lage passen
  it('„Warum falsch“ passt zur Lage: Kapazität nur, wenn sie gegeben ist, und nie als Bestätigung', () => {
    const seen = { ohne: 0, zuViel: 0, schafft: 0, halb: 0 }
    for (const { task, form } of tasks) {
      for (const step of task.steps.filter((s) => s.id === 'wahl' || s.id === 'wahl-spaeter')) {
        const [a] = table(step.figure)
        const count = after(step.question, 'stattdessen ') || planned(task.situation!)
        for (const c of step.choices.filter((x) => !x.correct)) {
          const why = c.whyWrong!.detailed
          if (!a || a.capacity === 0) {
            expect(why, form).not.toContain('Kapazität')
            seen.ohne++
          } else if (c.content.includes('schafft die Menge aber nicht')) {
            // Schafft A die Menge wirklich nicht, sagt der Text das und fragt nach den Kosten
            expect(why.includes('schafft, stimmt'), form).toBe(count > a.capacity)
            seen[count > a.capacity ? 'zuViel' : 'schafft']++
          } else if (correctOf(step).includes('schafft die Menge aber nicht') && c.content.startsWith('Maschine A: Die Menge')) {
            expect(why, form).not.toMatch(/schafft|Kapazität/)
            seen.halb++
          }
        }
      }
    }
    for (const n of Object.values(seen)) expect(n).toBeGreaterThan(10)
  })

  it('Grenzstückzahl von B und C: Texte nennen diese beiden Maschinen, nicht A', () => {
    let checked = 0
    for (const { task, form } of tasks.filter((t) => t.kind === 'drei-maschinen')) {
      const step = task.steps.find((s) => s.id === 'grenze-bc')!
      for (const text of [...step.choices.map((c) => c.whyWrong?.detailed ?? ''), ...step.numeric!.wrongs.map((w) => w.why!.detailed), step.explanation.detailed]) {
        expect(text, form).not.toMatch(/\bA\b/)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(100)
  })

  it('Änderung im Bild: Die Erklärung sagt noch nichts über Unterschied, Ersparnis oder Grenzstückzahl', () => {
    for (const change of COST_CHANGES) expect(change.shows, change.id).not.toMatch(/Unterschied|spart|mehr Stücke|hereinholen|Grenz|Mehrkosten/)
    const pictures = tasks.flatMap(({ task }) => task.steps.filter((s) => s.id === 'bild-aenderung'))
    expect(pictures.length).toBeGreaterThan(20)
    for (const step of pictures) expect(COST_CHANGES.some((c) => step.explanation.detailed.endsWith(c.shows))).toBe(true)
  })

  it('Achse antippen: Keine andere Nummer zeigt auf dieselbe Achse', () => {
    const asked = new Set<string>()
    for (const { calc } of byKind(COURSE, 'geraden-tippen', LEVELS, 700)) {
      const step = calc.task.steps[0]
      const parts = /,n-([\w-]+)$/.exec(step.figure!)![1].split('-')
      const part = parts[Number(step.choices.find((c) => c.correct)!.spot) - 1]
      const same = part === 'menge' ? ['grenze', 'links', 'rechts'] : part === 'kosten' ? ['fixA', 'fixB'] : []
      if (same.length > 0) asked.add(part)
      expect(parts.filter((p) => same.includes(p)), calc.form).toEqual([])
    }
    expect([...asked].sort()).toEqual(['kosten', 'menge'])
  })

  it('ohne Zinssatz in der Aufgabe kommt keine Antwort vor, die einen braucht', () => {
    for (const { task, form } of tasks.filter((t) => t.kind === 'kosten-wert')) {
      const uses = task.steps.some((s) => s.choices.some((c) => c.errorRuleId === 'kon-mis-ko-zins-kredit'))
      if (Number.isNaN(rateOf(task.situation!))) expect(uses, form).toBe(false)
    }
  })

  it('drei Maschinen: die mittlere ist genau in dem genannten Bereich die billigste', () => {
    const answers = new Set<string>()
    for (const { task, form } of tasks.filter((t) => t.kind === 'drei-maschinen')) {
      const rows = table(task.steps[0].figure)
      const best = (n: number) => {
        const costs = rows.map((r) => r.fixed + n * r.unit)
        return costs.indexOf(Math.min(...costs))
      }
      const right = correctOf(task.steps.find((s) => s.id === 'mittlere')!)
      const range = /Zwischen \$([\d\\,]+)\$ und \$([\d\\,]+)\$/.exec(right)
      answers.add(range ? 'dazwischen' : 'nie')
      for (let n = 50; n < 120_000; n += 487) {
        // direkt an den Grenzen sind zwei Maschinen gleich teuer
        if (range && [num(range[1]), num(range[2])].some((x) => Math.abs(n / x - 1) < 0.01)) continue
        const inside = range !== null && n > num(range[1]) && n < num(range[2])
        expect(best(n) === 1, `${form} bei ${n}`).toBe(inside)
      }
    }
    expect(answers.size).toBe(2)
  })
})

describe('Kosten: Zahlen eintippen', () => {
  it('Lösung und gerundete Lösung zählen, jeder typische Fehler wird erkannt, keiner zählt als richtig', () => {
    const rules = new Set(konErrorRulesOf(COURSE).map((r) => r.id))
    const recognised = new Set<string>()
    for (const { step, form, kind } of numeric) {
      const answer = step.numeric!
      const context = `${kind} ${form} ${step.id}`
      expect(judgeNumber(answer.value, answer).kind, context).toBe('correct')
      // so, wie die Antwort zur Auswahl steht (auf Cent, Euro oder ganze Stück gerundet)
      const shown = num(/\$(-?[\d\\,{}]+)\$/.exec(correctOf(step))![1])
      expect(judgeNumber(rat(Math.round(shown * 100), 100), answer).kind, `${context}: ${shown}`).toBe('correct')
      expect(answer.plain, context).toBeTruthy()
      expect(answer.wrongs.length, context).toBeGreaterThan(1)
      for (const w of answer.wrongs) {
        const verdict = judgeNumber(w.value, answer)
        expect(verdict, `${context}: ${w.rule}`).toEqual({ kind: 'error', rule: w.rule })
        expect(w.why, `${context}: ${w.rule}`).toBeTruthy()
        if (rules.has(w.rule)) recognised.add(w.rule)
      }
    }
    // „In Euro“ steht beim Eintippen schon als Einheit da, die Kapazität ist keine Rechnung
    const only = [...rules].filter((id) => !recognised.has(id)).sort()
    expect(only).toEqual(['kon-grenz-einheit', 'kon-kapazitaet'])
  })
})

describe('Kosten: Katalog der Rechenfehler (docs/PLAN-M15.md)', () => {
  // Beispielwerte A und B aus dem Plan: Was herauskommt, wenn man den Fehler macht
  const { a, b } = EXAMPLE_LINES
  const B = EXAMPLE.b
  const more = b.fixed - a.fixed
  const saved = (a.unit - b.unit) / 100
  const cases: Readonly<Record<string, readonly [wrong: number, right: number]>> = {
    'kon-abschreibung-halb': [B.price / 2 / 8, B.price / 8],
    'kon-abschreibung-zinssatz': [0.08 * B.price, B.price / 8],
    'kon-anschaffung-ganz': [B.price + 6000 + 2000, b.fixed],
    'kon-zins-voll': [0.08 * B.price, 6000],
    'kon-zins-dauer': [6000 / 8, 6000],
    'kon-zins-abschreibung': [B.price / 8, 6000],
    'kon-fix-teil': [B.price / 8 + 2000, b.fixed],
    'kon-var-teil': [0.6 + 0.65, b.unit / 100],
    'kon-ohne-fix': [20_000 * 2.3, 56_900],
    'kon-ohne-var': [a.fixed / 20_000, 56_900 / 20_000],
    'kon-ohne-menge': [a.fixed + 2.3, 56_900],
    'kon-fix-mal': [20_000 * (a.fixed + 2.3), 56_900],
    'kon-stueck-kehrwert': [20_000 / 56_900, 56_900 / 20_000],
    'kon-stueck-alles-teilt': [56_900 / 20_000 / 2, a.fixed / 40_000 + 2.3],
    'kon-grenz-einheit': [more / saved, more / saved],
    'kon-grenz-summe': [more / ((a.unit + b.unit) / 100), more / saved],
    'kon-grenz-fixsumme': [(a.fixed + b.fixed) / saved, more / saved],
    'kon-grenz-eine': [b.fixed / (b.unit / 100), more / saved],
    'kon-grenz-vorzeichen': [-more / saved, more / saved],
    'kon-grenz-mal': [more * saved, more / saved],
    'kon-rueck-ohne': [20_000 * saved, a.fixed + 20_000 * saved],
    'kon-kapazitaet': [NaN, NaN],
  }

  it('jede Regel hat ein Beispiel, dessen Rechnung aufgeht und etwas anderes ergibt als die richtige', () => {
    const rules = konErrorRulesOf(COURSE)
    expect(rules.map((r) => r.id).sort()).toEqual(Object.keys(cases).sort())
    for (const r of rules) {
      const [wrong, right] = cases[r.id]
      if (Number.isNaN(wrong)) {
        expect(r.wrongFormula).toContain('>')
        continue
      }
      const sides = r.wrongFormula.split(/=|\\approx/)
      if (r.id === 'kon-grenz-einheit') {
        // die Zahl stimmt, nur die Einheit nicht
        expect(num(sides[1].replace(/\\text.*/, ''))).toBe(Math.round(wrong))
        continue
      }
      const shown = valueOf(sides[0])!
      expect(shown, r.id).not.toBeNull()
      expect(Math.abs(shown - wrong), `${r.id}: ${shown} gegen ${wrong}`).toBeLessThan(0.006 * Math.max(1, Math.abs(wrong) / 100))
      expect(Math.abs(wrong / right - 1), r.id).toBeGreaterThan(0.06)
      checkEquations([r.wrongFormula], r.id)
    }
  })
})

describe('Kosten: Betriebe und Kostenarten', () => {
  it('Betriebe und Kostenarten sind verschieden, fix und variabel kommen gleich oft vor', () => {
    for (const list of [COST_CASES, COST_ITEMS, COST_CHANGES]) expect(new Set(list.map((x) => x.id)).size).toBe(list.length)
    for (const c of COST_CASES) expect(c.a).not.toBe(c.b)
    const fix = COST_ITEMS.filter((i) => i.kind === 'fix').length
    expect(fix * 2).toBe(COST_ITEMS.length)
  })
})
