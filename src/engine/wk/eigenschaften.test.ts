import { describe, expect, it } from 'vitest'
import { courseById, partsAvailable } from '../../ui/catalog.ts'
import { cardById, cardsInTopic, isChemExample } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { GENERATED_MIN, QUESTION_NO_MAX } from '../quiz/numbers.ts'
import { planQuestion } from '../quiz/plan.ts'
import { type Explanation, type OrderQuestion, correctOptionsOf, misconceptionsIn } from '../quiz/types.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS, WK_TOPICS, wkCardExample, wkGenerators } from './engine.ts'
import { WK_ERROR_RULES } from './errorRules.ts'
import { wkFigureById } from './figures.ts'
import { findWkTaskWithError } from './focus.ts'
import { METALS, OTHER_MATERIALS, WATER_DENSITY, metalById, otherMaterialById } from './materials.ts'
import { MAX_BARS, PROPERTY_QUANTITIES, type PropertyFigure, type PropertyQuantity, deNumber, propertyFigureId } from './propertyBars.ts'

// Prüfung des Themas „Eigenschaften und Kennwerte“ (M5 Schritt 5a-1): Fragensammlung nach den Regeln von Chemie, verbotene
// richtige Antworten (Regeln §7), Bild „Kennwert-Balken“ gegen die Kennwerttabelle, Fragen zum Ordnen gegen ihr Bild (genau
// die Werkstoffe der Frage, Reihenfolge wie die Werte, typische Werte mit ihrer Spanne eindeutig), jeder Denkfehler steht auf
// einer Karte, gezieltes Üben.

const COURSE = 'wk-eigenschaften'
const topic = WK_TOPICS.find((t) => t.bank.course === COURSE)!
const { bank, misconceptions } = topic
const known = new Set(misconceptions.map((m) => m.id))
const live = bank.questions.filter((q) => !bank.retired.includes(q.no))

// wie Zugversuch: mindestens 25 Wissensfragen je Stufe
const MIN_PER_LEVEL = 25

// Wörter aus Text in einer Formel (fehlendes $ vor einer eingesetzten Zahl): ohne Befehle und ohne \text{…}, \mathrm{…}
const wordInMath = (latex: string) =>
  latex
    .replace(/\\(text|mathrm|operatorname)\{[^{}]*\}/g, ' ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .match(/[A-Za-zÄÖÜäöüß]{4,}/)?.[0]

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|\bnull\b/)
  expect((text.match(/(?<!\\)\$/g) ?? []).length % 2, `${context}: ungerade Zahl von $`).toBe(0)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') {
      expect(segment.latex, `${context}: Befehl ohne Backslash`).not.toMatch(/(?<!\\)\b(approx|cdot|frac|mathrm|text|rho|kappa|lambda|alpha|Delta|Omega|circ)\b/)
      expect(wordInMath(segment.latex), `${context}: Text in der Formel ${segment.latex}`).toBeUndefined()
      expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
    } else expect(segment.text, `${context}: Hochzahl oder Index als Zeichen außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻¹²³]/)
  }
}
const expectExplanation = (e: Explanation, context: string) => {
  expectRenderable(e.detailed, `${context} (ausführlich)`)
  expectRenderable(e.short, `${context} (kurz)`)
}
const normalized = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').replace(/[.!?…\s]+$/, '').trim()

// ---------------------------------------------------------------- Fragensammlung

describe('Eigenschaften: Fragensammlung', () => {
  it('hat Ids nach den Regeln, eindeutige Nummern und Denkfehler mit Vorsilbe wk-mis-ek-', () => {
    const ids = bank.questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^wk-ek-[a-z0-9-]{1,34}$/)
    for (const q of bank.questions) {
      expect(q.no, q.id).toBeLessThanOrEqual(QUESTION_NO_MAX)
      expect(Math.floor(q.no / 100), `${q.id}: Nummer passt zur Stufe`).toBe(q.level)
    }
    expect(new Set(bank.questions.map((q) => q.no)).size).toBe(bank.questions.length)
    for (const m of misconceptions) expect(m.id).toMatch(/^wk-mis-ek-[a-z0-9-]+$/)
    const all = WK_TOPICS.flatMap((t) => t.bank.questions.map((q) => q.id))
    expect(new Set(all).size).toBe(all.length)
    const allMis = WK_TOPICS.flatMap((t) => t.misconceptions.map((m) => m.id))
    expect(new Set(allMis).size).toBe(allMis.length)
  })

  it(`hat in jeder Stufe mindestens ${MIN_PER_LEVEL} Fragen`, () => {
    for (const level of [1, 2, 3]) expect(live.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(MIN_PER_LEVEL)
  })

  it('ordnet jede Frage einem Unterthema des Katalogs zu, mit genau den Stufen, in denen es Aufgaben gibt', () => {
    const { course: entry } = courseById(COURSE)!
    const parts = entry.parts ?? []
    const ids = parts.map((p) => p.id)
    for (const q of live) expect(ids, `${q.id}: Unterthema ${q.part}`).toContain(q.part)
    for (const g of wkGenerators(COURSE)) expect(ids, g.kind).toContain(g.part)
    for (const part of parts) {
      const calcLevels = ([1, 2, 3] as const).filter((level) => WK_CALCS.generatorsOf(COURSE, level).some((g) => g.part === part.id))
      const levels = [...new Set([...live.filter((q) => q.part === part.id).map((q) => q.level), ...calcLevels])].sort((a, b) => a - b)
      expect([...part.levels], part.id).toEqual(levels)
    }
    for (const level of entry.levels) expect(partsAvailable(entry, level.level).length).toBeGreaterThan(0)
  })

  it.each(bank.questions.map((q) => [q.id, q] as const))('%s: Antworten, Denkfehler, Karten und Texte', (id, q) => {
    expect(q.cards.length, id).toBeGreaterThan(0)
    for (const card of q.cards) expect(cardById(card), `${id}: Karte ${card}`).toBeDefined()
    for (const text of [q.title, q.prompt, q.hint]) expectRenderable(text, id)
    expectExplanation(q.explanation, id)
    expect(q.ref, id).toMatch(/^(Skript Kapitel 2|Skript Kapitel 3|Ergänzung)/)
    // Ergänzungen erst ab der Vertiefung (Regeln §8)
    if (q.ref === 'Ergänzung') expect(q.level, id).toBeGreaterThanOrEqual(2)
    if (q.resultFigure) expect(wkFigureById(q.resultFigure), `${id}: Bild ${q.resultFigure}`).toBeDefined()
    // Bilder nur im Ergebnis, nicht unter der Frage (sie verrieten dort die Antwort)
    expect(q.figure, id).toBeUndefined()
    if (q.kind === 'match') {
      expect(q.pairs.length, id).toBeGreaterThanOrEqual(4)
      // dieselbe rechte Seite darf mehrmals vorkommen (Eigenschaft → Gruppe), die linken Seiten sind verschieden
      const lefts = q.pairs.map((p) => normalized(p.left))
      expect(new Set(lefts).size, `${id}: linke Seiten eindeutig`).toBe(lefts.length)
      expect(new Set(q.pairs.map((p) => p.id)).size, id).toBe(q.pairs.length)
      const rights = new Set(q.pairs.map((p) => p.right))
      expect(rights.size, `${id}: mindestens zwei Ziele`).toBeGreaterThanOrEqual(2)
      expect(q.traps.length, id).toBeGreaterThanOrEqual(2)
      for (const trap of q.traps) {
        expect(known.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
        expect(rights.has(trap.right), `${id}/${trap.pair}`).toBe(true)
        expect(q.pairs.find((p) => p.id === trap.pair)?.right, `${id}/${trap.pair}`).not.toBe(trap.right)
        if (trap.why) expectExplanation(trap.why, `${id}/${trap.pair}`)
      }
      for (const pair of q.pairs) for (const text of [pair.left, pair.right]) expectRenderable(text, id)
      return
    }
    if (q.kind === 'order') {
      expect(q.items.length, id).toBeGreaterThanOrEqual(4)
      const items = q.items.map((i) => i.id)
      expect(new Set(items).size, id).toBe(items.length)
      for (const trap of q.traps) {
        expect(known.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
        if (trap.kind === 'swap') expect(items.indexOf(trap.before), `${id}: ${trap.before}`).toBeGreaterThan(items.indexOf(trap.after))
        if (trap.why) expectExplanation(trap.why, `${id}/${trap.kind}`)
      }
      for (const text of [q.first, q.last, ...q.items.map((i) => i.text)]) expectRenderable(text, id)
      return
    }
    if (q.kind === 'multi') {
      expect(q.correct.length, id).toBeGreaterThanOrEqual(2)
      expect(q.wrong.length, id).toBeGreaterThanOrEqual(3)
      for (const option of [...q.correct, ...q.wrong]) expect(option.text, `${id}/${option.id}`).toMatch(/[.!]$/)
      expect(q.prompt, id).toMatch(/Aussagen/)
    } else expect(q.wrong.length, id).toBeGreaterThanOrEqual(4)
    const options = [...correctOptionsOf(q), ...q.wrong]
    expect(new Set(options.map((o) => o.id)).size, id).toBe(options.length)
    const texts = options.map((o) => normalized(o.text))
    expect(texts.filter((t, i) => texts.indexOf(t) !== i), `${id}: doppelte Antworten`).toEqual([])
    for (const option of q.wrong) {
      expect(known.has(option.misconception), `${id}: Denkfehler ${option.misconception}`).toBe(true)
      if (option.why) expectExplanation(option.why, `${id}/${option.id}`)
    }
    for (const text of options.map((o) => o.text)) expectRenderable(text, id)
  })

  it('hat Denkfehler mit Namen, falscher Aussage und Erklärung, und jeder kommt in einer Frage vor', () => {
    const used = new Set(live.flatMap((q) => misconceptionsIn(q)))
    for (const m of misconceptions) {
      expectRenderable(m.name, m.id)
      expectRenderable(m.wrongText, m.id)
      expectExplanation(m.why, m.id)
      expect(used.has(m.id), `${m.id} kommt in keiner Frage vor`).toBe(true)
    }
  })

  it('plant jede Frage in allen Fassungen', () => {
    for (const q of live) {
      for (let v = 0; v < 5; v++) {
        const task = planQuestion(q, misconceptions, { level: q.level as Level, seed: 500000 + 50 * q.no + v }, v)
        expect(task.steps.length, q.id).toBe(1)
        if (q.kind === 'single') expect(task.steps[0].choices.filter((c) => c.correct).length, q.id).toBe(1)
      }
    }
  })
})

// Verbotene richtige Antworten (Regeln §7): Denkfehler stehen nur als falsche Antwort da, nie als richtige oder auf Karten
const FORBIDDEN: readonly RegExp[] = [
  /Härte und Festigkeit sind dasselbe/i,
  /harter Werkstoff ist immer auch zäh/i,
  /Elastisch heißt: Die Verformung bleibt/i,
  /Gegen Verschleiß hilft vor allem eine hohe Zähigkeit/i,
  /Korrosions- und Oxidationsbeständigkeit sind physikalische/i,
  /Beim Umformen wird der Werkstoff geschmolzen/i,
  /Alle Kunststoffe schwimmen/i,
  /Leichtmetalle sind leichter als Wasser/i,
  /Titan ist ein Schwermetall/i,
  /Keramik hat eine größere Dichte als Stahl/i,
  /Aluminium hat eine größere Dichte als Titan/i,
  /Atome selbst (werden )?größer/i,
  /Kunststoff dehnt sich beim Erwärmen weniger aus als Metall/i,
  /Stahl dehnt sich beim Erwärmen stärker aus als Aluminium/i,
  /Freileitung hängt im Winter tiefer/i,
  /Temperaturänderung ist in Kelvin um 273 größer/i,
  /Eisen leitet (Strom|Wärme) besser als Aluminium/i,
  /dickerer Draht hat einen größeren Widerstand/i,
  /Aluminiumleiter braucht .*weniger Querschnitt/i,
  /Wer Strom gut leitet, leitet Wärme schlecht/i,
  /Edelstahl leitet Wärme etwa so gut wie Eisen/i,
  /Metall fühlt sich kalt an, weil es kälter ist/i,
  /dickere Wand lässt mehr Wärme durch/i,
  /Wiedemann-Franz gilt für alle Werkstoffe/i,
]

describe('Eigenschaften: verbotene richtige Antworten', () => {
  it('keine richtige Antwort, Erklärung oder Karte enthält einen Denkfehler als Tatsache', () => {
    const facts: [string, string][] = []
    for (const q of live) {
      if (q.kind === 'single' || q.kind === 'multi') for (const c of correctOptionsOf(q)) facts.push([q.id, c.text])
      facts.push([q.id, q.explanation.detailed])
    }
    for (const card of cardsInTopic(COURSE)) facts.push([card.id, `${card.memo} ${card.note ?? ''}`])
    for (const [id, text] of facts) for (const pattern of FORBIDDEN) expect(text, `${id}: ${pattern}`).not.toMatch(pattern)
    for (const pattern of FORBIDDEN) expect(misconceptions.some((m) => pattern.test(m.wrongText)), String(pattern)).toBe(true)
  })
})

// ---------------------------------------------------------------- Bild „Kennwert-Balken“

// Wert aus der Tabelle, unabhängig vom Bild gerechnet (Leitfähigkeit als Kehrwert des spezifischen Widerstands)
function tableValue(quantity: PropertyQuantity, id: string): number | null | undefined {
  const metal = metalById(id)
  if (metal) {
    if (quantity === 'dichte') return Number(metal.density)
    if (quantity === 'ausdehnung') return Number(metal.alpha)
    if (quantity === 'waerme') return Number(metal.lambda)
    return 1 / Number(metal.rhoEl)
  }
  const other = otherMaterialById(id)
  if (!other) return undefined
  if (quantity === 'leitfaehigkeit') return other.insulator ? null : undefined
  const raw = quantity === 'dichte' ? other.density : quantity === 'ausdehnung' ? other.alpha : other.lambda
  return raw === undefined ? undefined : Number(raw)
}
// Spanne eines typischen Werts (je nach Sorte), sonst der Wert selbst
function spanOf(quantity: PropertyQuantity, id: string): readonly [number, number] {
  const value = tableValue(quantity, id)!
  const other = otherMaterialById(id)
  const key = quantity === 'dichte' ? 'density' : quantity === 'ausdehnung' ? 'alpha' : 'lambda'
  const range = other?.range?.[key as keyof NonNullable<typeof other.range>]
  return range ? [Math.min(range[0], value), Math.max(range[1], value)] : [value, value]
}

const property = (id: string): PropertyFigure => {
  const f = wkFigureById(id)
  expect(f?.kind, id).toBe('property')
  return f as PropertyFigure
}

describe('Eigenschaften: Bild „Kennwert-Balken“', () => {
  const allIds = [...METALS.map((m) => m.id), ...OTHER_MATERIALS.map((m) => m.id)]

  it.each(PROPERTY_QUANTITIES.map((q) => [q] as const))('%s: Werte aus der Tabelle, größter oben, Achse passt', (quantity) => {
    const usable = allIds.filter((id) => tableValue(quantity, id) !== undefined)
    expect(usable.length).toBeGreaterThan(MAX_BARS)
    for (let start = 0; start < usable.length; start += MAX_BARS - 1) {
      const ids = usable.slice(start, start + MAX_BARS)
      if (ids.length < 2 || ids.every((id) => tableValue(quantity, id) === null)) continue
      const water = quantity === 'dichte'
      const f = property(propertyFigureId(quantity, ids, water))
      expect(f.bars.map((b) => b.id).sort()).toEqual([...ids].sort())
      for (const bar of f.bars) {
        const expected = tableValue(quantity, bar.id)
        if (expected === null) expect(bar.value, bar.id).toBeNull()
        else expect(bar.value!, bar.id).toBeCloseTo(expected!, 9)
        const typical = otherMaterialById(bar.id) !== undefined
        expect(bar.typical, bar.id).toBe(typical)
        expect(bar.text, bar.id).toBe(bar.value === null ? 'Isolator' : `${typical ? 'etwa ' : ''}${deNumber(bar.value)}`)
      }
      // größter Wert oben, Isolatoren unten
      const values = f.bars.map((b) => b.value ?? -1)
      for (let i = 1; i < values.length; i++) expect(values[i], f.id).toBeLessThanOrEqual(values[i - 1])
      // Achse von 0 bis max, alle Balken und Wasser darauf
      expect(f.ticks[0]).toBe(0)
      expect(f.ticks.at(-1)).toBeCloseTo(f.max, 9)
      for (let i = 1; i < f.ticks.length; i++) expect(f.ticks[i]).toBeGreaterThan(f.ticks[i - 1])
      for (const v of values) expect(v).toBeLessThanOrEqual(f.max)
      expect(Math.max(...values), 'Achse nicht viel zu lang').toBeGreaterThan(f.max / 2.6)
      expect(f.water).toBe(water ? WATER_DENSITY : null)
      expect(f.description).toContain(f.bars[0].name)
    }
  })

  it('ungültige Ids ergeben kein Bild', () => {
    for (const id of [
      'wk-kw:haerte,Cu,Fe',
      'wk-kw:dichte,Cu',
      'wk-kw:dichte,Cu,Cu',
      'wk-kw:dichte,Cu,Xx',
      'wk-kw:dichte,Cu,holz',
      'wk-kw:dichte,Cu,Fe,wasser,wasser',
      'wk-kw:waerme,Cu,Fe,wasser',
      'wk-kw:ausdehnung,Cu,holz',
      'wk-kw:leitfaehigkeit,Cu,invar',
      'wk-kw:leitfaehigkeit,pe,pvc',
      `wk-kw:dichte,${METALS.slice(0, MAX_BARS + 1).map((m) => m.id).join(',')}`,
    ])
      expect(wkFigureById(id), id).toBeUndefined()
    expect(wkFigureById('wk-kw:leitfaehigkeit,Cu,pe')?.kind).toBe('property')
  })

  it('jedes Bild der Fragen und Karten lässt sich zeichnen', () => {
    const ids = [...live.flatMap((q) => (q.resultFigure ? [q.resultFigure] : [])), ...cardsInTopic(COURSE).flatMap((c) => c.figures ?? [])]
    expect(ids.length).toBeGreaterThan(40)
    for (const id of ids) expect(wkFigureById(id), id).toBeDefined()
  })
})

// Werkstoff je Eintrag in den Fragen zum Ordnen
const ITEM_MATERIAL: Readonly<Record<string, string>> = {
  kupfer: 'Cu',
  eisen: 'Fe',
  titan: 'Ti',
  aluminium: 'Al',
  magnesium: 'Mg',
  blei: 'Pb',
  edelstahl: 'edelstahl',
  invar: 'invar',
  keramik: 'al2o3',
  glas: 'glas',
  pe: 'pe',
  pp: 'pp',
  pa: 'pa',
  pvc: 'pvc',
}

describe('Eigenschaften: Fragen zum Ordnen passen zu ihrem Bild', () => {
  const orders = live.filter((q): q is OrderQuestion => q.kind === 'order')

  it('es gibt Fragen zum Ordnen in jeder Stufe und zu jeder Größe', () => {
    for (const level of [1, 2, 3]) expect(orders.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(2)
    const quantities = new Set(orders.map((q) => property(q.resultFigure!).quantity))
    expect([...quantities].sort()).toEqual([...PROPERTY_QUANTITIES].sort())
  })

  it.each(orders.map((q) => [q.id, q] as const))('%s: genau die Werkstoffe, Reihenfolge wie die Werte, eindeutig', (id, q) => {
    expect(q.resultFigure, id).toBeDefined()
    const f = property(q.resultFigure!)
    const materials = q.items.map((i) => ITEM_MATERIAL[i.id])
    expect(materials, `${id}: jeder Eintrag ist ein Werkstoff der Tabelle`).not.toContain(undefined)
    expect([...materials].sort(), `${id}: Bild zeigt genau die Werkstoffe der Frage`).toEqual(f.bars.map((b) => b.id).sort())
    // Richtung aus der Beschriftung des Anfangs
    const descending = /größte|am stärksten|am besten/.test(q.first)
    expect(descending || /kleinste|am wenigsten|am schlechtesten/.test(q.first), `${id}: Richtung aus „${q.first}“`).toBe(true)
    const barOrder = f.bars.map((b) => b.id)
    expect(materials, id).toEqual(descending ? barOrder : [...barOrder].reverse())
    // eindeutig: Nachbarn auch mit der Spanne typischer Werte getrennt (größerer liegt ganz über dem kleineren)
    const sorted = [...f.bars]
    for (let i = 1; i < sorted.length; i++) {
      const upper = spanOf(f.quantity, sorted[i - 1].id)
      const lower = spanOf(f.quantity, sorted[i].id)
      expect(upper[0], `${id}: ${sorted[i - 1].id} vor ${sorted[i].id}`).toBeGreaterThan(lower[1])
    }
  })
})

// ---------------------------------------------------------------- Karten und gezieltes Üben

describe('Eigenschaften: Karten und gezieltes Üben', () => {
  // seit Schritt 5a-2 auch Rechenfehler (eigenschaftenRechnen.test.ts) und Karten zum Rechnen mit Beispielen der Engine
  it('jeder Denkfehler steht auf einer Karte des Themas, jede Karte des Themas kommt in einer Frage oder Rechnung vor', () => {
    const cards = cardsInTopic(COURSE)
    expect(cards.length).toBeGreaterThanOrEqual(10)
    const onCards = new Set(cards.flatMap((c) => c.errors ?? []))
    const calcRules = new Set(WK_ERROR_RULES.filter((r) => r.course === COURSE).map((r) => r.id))
    for (const m of misconceptions) expect(onCards.has(m.id), `${m.id} auf keiner Karte`).toBe(true)
    for (const id of onCards) expect(known.has(id) || calcRules.has(id), `${id} ist kein Denk- oder Rechenfehler des Themas`).toBe(true)
    const calcCards = ([1, 2, 3] as const).flatMap((level) =>
      Array.from({ length: 200 }, (_, i) => WK_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * 977 })!.task.steps.flatMap((s) => s.cards)),
    )
    const usedCards = new Set([...live.flatMap((q) => q.cards), ...calcCards.flat()])
    for (const card of cards) expect(usedCards.has(card.id), `${card.id} in keiner Frage oder Rechnung`).toBe(true)
    for (const card of cards) {
      expectRenderable(card.memo, card.id)
      if (card.note) expectRenderable(card.note, card.id)
      for (const ex of card.examples ?? []) {
        if ('wk' in ex) {
          const { course, kind, level, seed, sub } = ex.wk
          expect(course, card.id).toBe(COURSE)
          expect(wkCardExample(course, kind, level, seed, sub), `${card.id}: ${kind}`).not.toBeNull()
          continue
        }
        expect(isChemExample(ex), `${card.id}: Beispiel mit Text`).toBe(true)
        if (!isChemExample(ex)) continue
        expectRenderable(ex.chemTask, card.id)
        for (const line of ex.lines) {
          expectRenderable(line.label, card.id)
          if (line.latex) expect(latexProblem(line.latex, { checkUgly: false }), `${card.id}: ${line.latex}`).toBeNull()
        }
      }
    }
  })

  it('gezieltes Üben findet zu jedem Denkfehler eine Frage, in der er vorkommt', () => {
    const rng = createRng('eigenschaften-fokus')
    for (const m of misconceptions) {
      const ref = findWkTaskWithError(COURSE, m.id, [3, 2, 1], rng)
      expect(ref, m.id).not.toBeNull()
      const q = live.find((x) => 500000 + 50 * x.no <= ref!.seed && ref!.seed < 500000 + 50 * (x.no + 1))
      expect(q && misconceptionsIn(q).includes(m.id), m.id).toBe(true)
    }
  })
})
