import { describe, expect, it } from 'vitest'
import { courseById, partsAvailable } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { GENERATED_MIN, QUESTION_NO_MAX } from '../quiz/numbers.ts'
import { planQuestion } from '../quiz/plan.ts'
import { type Explanation, correctOptionsOf, misconceptionsIn } from '../quiz/types.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS, WK_TOPICS, wkCourseEngine, wkGenerators } from './engine.ts'
import { WK_ERROR_RULES } from './errorRules.ts'
import { wkFigureById } from './figures.ts'
import { findWkTaskWithError } from './focus.ts'
import { coolingCurve } from './coolingCurve.ts'
import { fieldMixup, pieceKey, pieceMixup } from './generators/zustandTippen.ts'
import { LABEL_SYSTEMS, LINE_LABEL_SYSTEMS, coolingLabelStep, fieldLabelStep, lineLabelStep, lineMixup } from './generators/zustandBeschriften.ts'
import { isRightTarget } from '../guided/match.ts'
import {
  ALLOY_NAMES,
  READING_SYSTEMS,
  TYPE_FEATURES,
  conceptWrongs,
  coolingAlloys,
  coolingText,
  coolingWrongs,
  endLineWrongs,
  intervalWrongs,
  lineWrongs,
  locateWrongs,
  readingSpots,
  tieWrongs,
  typeRule,
} from './generators/zustand.ts'
import {
  DIAGRAM_TYPE_NAMES,
  LINE_NAMES,
  type Diagram,
  type Field,
  type Pt,
  coolingEvents,
  diagramOf,
  fieldOrder,
  fieldOutline,
  isCurveLine,
  PHASE_PLOT,
  distanceToPolyline,
  labelSpots,
  lineMarks,
  linePoints,
  phaseSystemById,
  stateAt,
  temperatureStep,
} from './phaseDiagram.ts'

// Prüfung des Themas „Zustandsdiagramme lesen“ (M5 Schritte 2b-1 bis 2c-2): Fragensammlung nach den Regeln von Chemie,
// Ableseaufgaben mit Gegenprobe am Diagramm (Punkt im Umriss des Felds, Enden der Konode an der Feldgrenze, Abkühlkurve,
// Ende der Erstarrung und Erstarrungsintervall durch Abtasten der Senkrechten), Katalogbeispiele je Ablesefehler, jeder
// Fehler auf einer Karte, gezieltes Üben, Abwechslung und verbotene richtige Antworten (docs/REGELN-WERKSTOFFKUNDE.md §7).

const COURSE = 'wk-zustandsdiagramme'
const topic = WK_TOPICS.find((t) => t.bank.course === COURSE)!
const { bank, misconceptions } = topic
const known = new Set(misconceptions.map((m) => m.id))
const live = bank.questions.filter((q) => !bank.retired.includes(q.no))
const RULES = WK_ERROR_RULES.filter((r) => r.course === COURSE)

// Seit Schritt 2b-2 mindestens 15 Wissensfragen je Stufe (docs/PLAN-M5.md)
const MIN_PER_LEVEL = 15

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(segment.latex, `${context}: Befehl ohne Backslash`).not.toMatch(/(?<!\\)\b(approx|cdot|frac|mathrm|text|alpha|beta)\b/)
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
    else expect(segment.text, `${context}: Unicode-Hochzahl außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻]/)
  }
}
const expectExplanation = (e: Explanation, context: string) => {
  expectRenderable(e.detailed, `${context} (ausführlich)`)
  expectRenderable(e.short, `${context} (kurz)`)
}
const normalized = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').replace(/[.!?…\s]+$/, '').trim()
const correctOf = (step: GuidedStep) => step.choices.find((c) => c.correct)!

describe('Zustandsdiagramme: Fragensammlung', () => {
  it('hat Ids nach den Regeln, eindeutige Nummern und Denkfehler mit Vorsilbe wk-mis-zd-', () => {
    const ids = bank.questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^wk-zd-[a-z0-9-]{1,34}$/)
    const nos = bank.questions.map((q) => q.no)
    expect(new Set(nos).size).toBe(nos.length)
    for (const q of bank.questions) {
      expect(q.no, q.id).toBeLessThanOrEqual(QUESTION_NO_MAX)
      expect(Math.floor(q.no / 100), `${q.id}: Nummer passt zur Stufe`).toBe(q.level)
    }
    for (const m of misconceptions) expect(m.id).toMatch(/^wk-mis-zd-[a-z0-9-]+$/)
    expect(new Set(misconceptions.map((m) => m.id)).size).toBe(misconceptions.length)
    // Ids sind über alle Themen der Werkstoffkunde eindeutig
    const all = WK_TOPICS.flatMap((t) => t.bank.questions.map((q) => q.id))
    expect(new Set(all).size).toBe(all.length)
  })

  it(`hat in jeder Stufe mindestens ${MIN_PER_LEVEL} Fragen`, () => {
    for (const level of [1, 2, 3]) expect(live.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(MIN_PER_LEVEL)
  })

  it('ordnet jede Frage und Ableseaufgabe einem Unterthema des Katalogs zu, mit genau den Stufen, in denen es Aufgaben gibt', () => {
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
    for (const card of q.cards) expect(cardById(card), `${id}: Karte ${card}`).toBeDefined()
    for (const text of [q.title, q.prompt, q.hint]) expectRenderable(text, id)
    expectExplanation(q.explanation, id)
    expect(q.ref, id).toMatch(/^(Skript Kapitel [45]|Aufgabenblatt Kapitel 5|Ergänzung)/)
    if (q.kind === 'match') {
      expect(q.pairs.length, id).toBeGreaterThanOrEqual(4)
      const rights = new Set(q.pairs.map((p) => p.right))
      for (const right of rights) expect(q.pairs.filter((p) => p.right === right).length, `${id}: ${right}`).toBeLessThanOrEqual(q.pairs.length / 2)
      expect(q.traps.length, id).toBeGreaterThanOrEqual(2)
      for (const trap of q.traps) {
        expect(known.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
        expect(rights.has(trap.right), `${id}/${trap.pair}`).toBe(true)
        expect(q.pairs.find((p) => p.id === trap.pair)?.right, `${id}/${trap.pair}`).not.toBe(trap.right)
      }
      for (const pair of q.pairs) for (const text of [pair.left, pair.right]) expectRenderable(text, id)
      return
    }
    if (q.kind === 'order') {
      expect(q.items.length, id).toBeGreaterThanOrEqual(4)
      const order = q.items.map((i) => i.id)
      for (const trap of q.traps) {
        expect(known.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
        if (trap.kind === 'swap') expect(order.indexOf(trap.before)).toBeGreaterThan(order.indexOf(trap.after))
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
      expect(m.why.detailed, m.id).not.toBe('')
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
  /Eutektikum ist eine Phase/i,
  /Löslichkeit[^.]*steigt beim Abkühlen/i,
  /intermetallische Phasen sind gut verformbar/i,
  /ersten Kristalle haben die Zusammensetzung der Legierung/i,
  /AgCu28 enthält 28 % Silber/i,
  /(Eisen und Blei|unmischbare Stoffe) bilden eine gemeinsame Schmelze/i,
  /peritektische Waagrechte liegt unter beiden Schmelztemperaturen/i,
  /Ausscheidungen machen[^.]*weicher/i,
  // seit Schritt 2b-2
  /Blei(schmelze)? schwimmt oben/i,
  /untereutektisch heißt[^.]*unter der eutektischen Temperatur/i,
  /Anteil an den Atomen ist gleich dem Anteil an der Masse/i,
  /in festen Metallen wandern keine Atome/i,
  /Eutektikum besteht immer aus zwei Mischkristallen/i,
]

describe('Zustandsdiagramme: verbotene richtige Antworten', () => {
  it('keine richtige Antwort, Erklärung oder Karte enthält einen Denkfehler als Tatsache', () => {
    const facts: [string, string][] = []
    for (const q of live) {
      if (q.kind === 'single' || q.kind === 'multi') for (const c of correctOptionsOf(q)) facts.push([q.id, c.text])
      facts.push([q.id, q.explanation.detailed])
    }
    for (const card of cardsInTopic(COURSE)) facts.push([card.id, `${card.memo} ${card.note ?? ''}`])
    for (const [id, text] of facts) for (const pattern of FORBIDDEN) expect(text, `${id}: ${pattern}`).not.toMatch(pattern)
    for (const pattern of FORBIDDEN.slice(0, 4)) expect(misconceptions.some((m) => pattern.test(m.wrongText)), String(pattern)).toBe(true)
  })
})

// ---------------------------------------------------------------- Ableseaufgaben

const calcsAt = (level: Level, count: number) =>
  Array.from({ length: count }, (_, i) => WK_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * 977 })!)

// Punkt und System aus der Id eines Bilds („wk-zd:ab-rand-1,leer,p30@600“)
function figureParts(id: string): { system: string; point: Pt | null; line: string | null } {
  const [system, ...rest] = id.slice('wk-zd:'.length).split(',')
  const p = rest.map((x) => /^p([\d.]+)@([\d.-]+)$/.exec(x)).find(Boolean)
  const l = rest.map((x) => /^l-([a-z-]+)$/.exec(x)).find(Boolean)
  return { system, point: p ? { c: Number(p[1]), t: Number(p[2]) } : null, line: l ? l[1] : null }
}

// Punkt im Vieleck (Strahl nach rechts), unabhängig von stateAt
function inside(poly: readonly Pt[], p: Pt): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = [poly[i], poly[j]]
    if (a.t > p.t !== b.t > p.t && p.c < ((b.c - a.c) * (p.t - a.t)) / (b.t - a.t) + a.c) hit = !hit
  }
  return hit
}

// Abkühlkurve unabhängig von coolingEvents: Senkrechte in kleinen Schritten abtasten; ein Wechsel des Felds genau auf einer
// Waagrechten ist ein Haltepunkt, ein Wechsel zwischen zwei festen Feldern ein schwacher Knick, sonst ein Knick
const liquid = (x: Field) => x.phases.some((p) => p.id === 'S' || p.id === 'SA' || p.id === 'SB')
function scanned(d: Diagram, c0: number): { kind: string; t: number; liquidBelow: boolean }[] {
  const s = d.system
  const out: { kind: string; t: number; liquidBelow: boolean }[] = []
  const step = (s.tMax - s.tMin) / 4000
  let previous: Field | null = null
  for (let t = s.tMax - step / 2; t > s.tMin; t -= step) {
    const f = stateAt(d, c0, t)?.field ?? null
    if (!f) continue
    if (previous && f.id !== previous.id) {
      const onHorizontal = d.lines.some((l) => !isCurveLine(l) && l.t < t + step * 1.5 && l.t > t - step * 0.5 && c0 > l.c1 && c0 < l.c2)
      out.push({ kind: onHorizontal ? 'halt' : !liquid(previous) && !liquid(f) ? 'schwach' : 'knick', t: t + step / 2, liquidBelow: liquid(f) })
    }
    previous = f
  }
  return out
}
const scannedCooling = (d: Diagram, c0: number) => scanned(d, c0).map((e) => e.kind)

function checkStep(task: GuidedTaskBase, step: GuidedStep) {
  const context = `${task.ref.level}-${task.ref.seed}/${step.id}`
  const correct = correctOf(step)
  const figure = step.figure ? figureParts(step.figure) : null
  const resultFigure = figureParts(task.resultFigure ?? 'wk-zd:')
  const system = phaseSystemById(figure?.system ?? resultFigure.system)
  if (step.id === 'feld') {
    const point = resultFigure.point!
    const d = diagramOf(system!)
    const owners = d.fields.filter((f) => inside(fieldOutline(f, 40), point))
    expect(owners.map((f) => `$${f.latex}$`), context).toEqual([correct.content])
  } else if (step.id === 'typ') {
    expect(correct.content.toLowerCase(), context).toBe(DIAGRAM_TYPE_NAMES[system!.type].toLowerCase())
    expect(system!.source, `${context}: nur erfundene Systeme`).toBeUndefined()
  } else if (step.id === 'merkmal') {
    expect(correct.content, context).toBe(TYPE_FEATURES[system!.type])
  } else if (step.id === 'linie') {
    const line = diagramOf(system!).lines.find((l) => l.id === figure!.line)!
    expect(correct.content.toLowerCase(), context).toBe(LINE_NAMES[line.kind].toLowerCase())
  } else if (step.id.startsWith('konode-')) {
    const point = resultFigure.point!
    const d = diagramOf(system!)
    const value = Number(/(\d+)\\,\\%/.exec(correct.content)![1])
    const field = stateAt(d, point.c, point.t)!.field
    // Am abgelesenen Ende (±1,5 %) endet das Feld: innen liegt es noch im Feld, außen nicht mehr (oder an der Achse)
    const dir = value < point.c ? -1 : 1
    expect(stateAt(d, value - dir * 1.6, point.t)?.field.id, `${context}: innen`).toBe(field.id)
    if (value > 0 && value < 100) expect(stateAt(d, value + dir * 1.6, point.t)?.field.id, `${context}: außen`).not.toBe(field.id)
    const values = step.choices.map((ch) => Number(/(\d+)\\,\\%/.exec(ch.content)![1]))
    for (const [i, a] of values.entries()) for (const b of values.slice(i + 1)) expect(Math.abs(a - b), `${context}: Antworten zu nah`).toBeGreaterThanOrEqual(10)
  } else if (step.id === 'abkuehlkurve') {
    const c0 = Number(/c_0 = (\d+)/.exec(step.question)![1])
    const d = diagramOf(system!)
    expect(correct.content, context).toBe(coolingText(scannedCooling(d, c0) as never))
  } else if (step.id === 'temperatur') {
    const c0 = Number(/c_0 = (\d+)/.exec(step.question)![1])
    const events = scanned(diagramOf(system!), c0)
    const expected = step.title === 'Beginn der Erstarrung' ? events[0].t : events.find((e) => !e.liquidBelow)!.t
    const value = (content: string) => Number(/(\d+)\\,\^\\circ/.exec(content)![1])
    expect(Math.abs(value(correct.content) - expected), `${context}: ${correct.content} statt ${expected}`).toBeLessThanOrEqual(6)
    const values = step.choices.map((ch) => value(ch.content))
    for (const [i, a] of values.entries()) for (const b of values.slice(i + 1)) expect(Math.abs(a - b), `${context}: Antworten zu nah`).toBeGreaterThanOrEqual(temperatureStep(system!))
  } else if (step.id === 'ende' || step.id === 'intervall') {
    const c0 = Number(/c_0 = (\d+)/.exec(step.question)![1])
    const d = diagramOf(system!)
    const events = scanned(d, c0)
    const end = events.find((e) => !e.liquidBelow)!
    if (step.id === 'ende') {
      // Ende auf einer Waagrechten nur, wenn dort die letzte Schmelze verschwindet; sonst an der Solidus
      const line = end.kind === 'halt' ? d.lines.find((l) => !isCurveLine(l) && Math.abs(l.t - end.t) < (d.system.tMax - d.system.tMin) / 500)!.kind : 'solidus'
      expect(correct.content.toLowerCase(), context).toBe(LINE_NAMES[line].toLowerCase())
      if (line !== 'solidus') expect(step.choices.map((ch) => ch.content), `${context}: Waagrechte darf Soliduslinie heißen`).not.toContain('Soliduslinie')
    } else {
      const value = (content: string) => Number(/(-?\d+)\\,\\mathrm\{K\}/.exec(content)![1])
      const expected = events[0].t - end.t
      expect(Math.abs(value(correct.content) - expected), `${context}: ${correct.content} statt ${expected}`).toBeLessThanOrEqual(12)
      expect(expected, `${context}: Intervall zu klein zum Ablesen`).toBeGreaterThanOrEqual(temperatureStep(system!) / 2 - 12)
      const values = step.choices.map((ch) => value(ch.content))
      for (const [i, a] of values.entries()) for (const b of values.slice(i + 1)) expect(Math.abs(a - b), `${context}: Antworten zu nah`).toBeGreaterThanOrEqual(temperatureStep(system!))
      // nicht ohne Ablesen lösbar: mindestens ein falscher Wert, der weder negativ noch „273 dazu“ ist
      const easy = ['wk-zd-intervall-kelvin', 'wk-zd-liquidus-solidus']
      expect(step.choices.some((ch) => !ch.correct && !easy.includes(ch.errorRuleId!)), `${context}: nur leicht erkennbare falsche Werte`).toBe(true)
    }
  } else if (step.id === 'kurzname') {
    const [, base, add, x] = /legierung ([A-Z][a-z]?)([A-Z][a-z]?)(\d+)/i.exec(step.question)!
    expect(correct.content, context).toBe(String.raw`$${100 - Number(x)}\,\%$ ${base} und $${x}\,\%$ ${add} (Gew.-%)`)
  } else if (step.id === 'tippen-feld') {
    // Gegenprobe: Die Nummer der richtigen Antwort steht im Bild in dem Feld, dessen Phasen die Frage nennt (Nummer am Platz
    // des Namens, Feld über den Umriss bestimmt, nicht über fieldOrder)
    const fig = wkFigureById(step.figure!)!
    expect(fig.kind === 'phase' && fig.numbered && !fig.labeled, context).toBe(true)
    const d = diagramOf(system!)
    expect(step.choices.map((c) => c.spot), context).toEqual(d.fields.map((_, i) => String(i + 1)))
    const name = /in dem (?:nur )?(.+?) (?:nebeneinander )?vorlieg/.exec(step.question)![1]
    const asked = d.fields.find((f) => f.name === name)!
    expect(asked, `${context}: ${name}`).toBeDefined()
    const spots = labelSpots(d)
    const numbered = fieldOrder(d).map((id) => spots[id])
    const owner = (n: number) => d.fields.filter((f) => inside(fieldOutline(f, 40), numbered[n - 1]))
    expect(owner(Number(correct.spot)).map((f) => f.id), context).toEqual([asked.id])
    for (const c of step.choices.filter((x) => !x.correct)) expect(owner(Number(c.spot)).map((f) => f.id), context).not.toEqual([asked.id])
  } else if (step.id === 'tippen-abkuehlkurve') {
    // Gegenprobe: Abschnitte aus der abgetasteten Senkrechten (Felder zwischen den Wechseln, Haltepunkte als eigene Abschnitte)
    const fig = wkFigureById(step.figure!)!
    if (fig.kind !== 'cooling') throw new Error(context)
    expect(fig.numbered, context).toBe(true)
    const d = diagramOf(system!)
    const events = scanned(d, fig.c0)
    const bounds = [d.system.tMax, ...events.map((e) => e.t), d.system.tMin]
    const pieces: { kind: 'field' | 'halt'; field?: Field }[] = []
    bounds.slice(1).forEach((t, i) => {
      pieces.push({ kind: 'field', field: stateAt(d, fig.c0, (bounds[i] + t) / 2)!.field })
      if (events[i]?.kind === 'halt') pieces.push({ kind: 'halt' })
    })
    expect(step.choices.length, context).toBe(pieces.length)
    const piece = pieces[Number(correct.spot) - 1]
    const halt = /Eutektikum erstarrt|β-Mischkristalle bilden|[AB] erstarrt\.$/.test(step.question)
    if (halt) expect(piece.kind, context).toBe('halt')
    else {
      const name = /in dem nur (.+?) vorlieg/.exec(step.question)![1]
      expect(piece.field?.name, context).toBe(name)
      // derselbe Inhalt kommt in keinem anderen Abschnitt vor
      expect(pieces.filter((x) => x.field?.name === name).length, context).toBe(1)
    }
    expect(Number(correct.spot), `${context}: nie der erste Abschnitt`).toBeGreaterThan(1)
  } else throw new Error(`Unbekannter Schritt ${step.id}`)
}

// Abschnitte der Abkühlkurve aus der abgetasteten Senkrechten (Felder zwischen den Wechseln, Haltepunkte als eigene Abschnitte
// mit der Waagrechten, auf der sie liegen, und dem Feld darunter)
type ScannedPiece = { kind: 'field' | 'halt'; field?: Field; line?: string; below?: Field }
function scannedPieces(d: Diagram, c0: number): ScannedPiece[] {
  const events = scanned(d, c0)
  const bounds = [d.system.tMax, ...events.map((e) => e.t), d.system.tMin]
  const range = d.system.tMax - d.system.tMin
  const pieces: ScannedPiece[] = []
  bounds.slice(1).forEach((t, i) => {
    pieces.push({ kind: 'field', field: stateAt(d, c0, (bounds[i] + t) / 2)!.field })
    const e = events[i]
    if (e?.kind === 'halt') {
      const line = d.lines.find((l) => !isCurveLine(l) && Math.abs(l.t - e.t) < range / 500 && c0 > l.c1 && c0 < l.c2)!
      pieces.push({ kind: 'halt', line: line.kind, below: stateAt(d, c0, e.t - range / 100)!.field })
    }
  })
  return pieces
}

// Beschriften (Schritt 2c-2): Zeilen sind die Nummern des Bilds (1 bis n), jede falsche Zuordnung ist ein typischer Fehler,
// Gegenprobe der richtigen Namen unabhängig von den Generatoren
function checkLabelStep(task: GuidedTaskBase, step: GuidedStep) {
  const context = `${task.ref.level}-${task.ref.seed}/${step.id}`
  const match = step.match!
  expect(step.choices, context).toEqual([])
  expect(match.rows.map((r) => r.spot), context).toEqual(match.rows.map((_, i) => String(i + 1)))
  expect(match.rows.length, context).toBeGreaterThanOrEqual(3)
  expect(new Set(match.targets.map((t) => t.content)).size, context).toBe(match.targets.length)
  for (const t of match.targets) expectRenderable(t.content, context)
  for (const row of match.rows) {
    expectRenderable(row.content, context)
    expect(match.targets.some((t) => t.id === row.answer), `${context}: ${row.id}`).toBe(true)
    // jedes andere Ziel ist ein typischer Fehler oder ausdrücklich auch richtig
    for (const t of match.targets.filter((x) => x.id !== row.answer)) {
      const isTrap = row.traps.some((x) => x.target === t.id)
      expect(isTrap !== isRightTarget(row, t.id), `${context}: ${row.id} → ${t.id}`).toBe(true)
    }
    for (const x of row.traps) {
      expect(x.errorRuleId, context).toMatch(/^wk-zd-/)
      expectExplanation(x.whyWrong, context)
    }
    for (const a of row.alsoRight ?? []) expectRenderable(a.note, context)
  }
  const fig = wkFigureById(step.figure!)!
  if (step.id === 'beschriften-felder') {
    if (fig.kind !== 'phase') throw new Error(context)
    expect(fig.numbered && !fig.labeled && !fig.colored, context).toBe(true)
    const d = diagramOf(phaseSystemById(fig.systems[0])!)
    // Nummer i steht im Umriss des Felds, dessen Namen Zeile i verlangt
    const spots = labelSpots(d)
    const numbered = fieldOrder(d).map((id) => spots[id])
    expect(match.rows.length, context).toBe(d.fields.length)
    for (const row of match.rows) {
      const owners = d.fields.filter((f) => inside(fieldOutline(f, 40), numbered[Number(row.spot) - 1]))
      expect(owners.map((f) => f.id), `${context}: ${row.id}`).toEqual([row.answer])
    }
  } else if (step.id === 'beschriften-linien') {
    if (fig.kind !== 'phase') throw new Error(context)
    expect(fig.lineNumbers && !fig.labeled && !fig.colored && !fig.numbered, context).toBe(true)
    const d = diagramOf(phaseSystemById(fig.systems[0])!)
    const s = d.system
    const px = (p: Pt) => ({ x: (p.c / 100) * PHASE_PLOT.width, y: ((s.tMax - p.t) / (s.tMax - s.tMin)) * PHASE_PLOT.height })
    const marks = lineMarks(d)!
    expect(match.rows.length, context).toBe(d.lines.length)
    for (const row of match.rows) {
      // Die Nummer liegt auf einer Linie mit dem verlangten Namen, alle anderen Linien sind weit weg
      const at = px(marks[Number(row.spot) - 1])
      const near = d.lines.filter((l) => distanceToPolyline(at, linePoints(l, 200).map(px)) < 1)
      expect(near.map((l) => l.kind), `${context}: ${row.id}`).toEqual([row.answer])
      // die Waagrechte darf Soliduslinie heißen, wenn es diesen Namen gibt (Regeln §4)
      const horizontal = row.answer === 'eutectic' || row.answer === 'peritectic'
      if (row.answer !== 'solidus') expect(isRightTarget(row, 'solidus'), context).toBe(horizontal && match.targets.some((t) => t.id === 'solidus'))
    }
  } else if (step.id === 'beschriften-abkuehlkurve') {
    if (fig.kind !== 'cooling') throw new Error(context)
    expect(fig.numbered && fig.labeled === (task.ref.level === 2), context).toBe(true)
    const d = diagramOf(phaseSystemById(fig.system)!)
    const pieces = scannedPieces(d, fig.c0)
    expect(match.rows.length, context).toBe(pieces.length)
    for (const [i, row] of match.rows.entries()) {
      const name = match.targets.find((t) => t.id === row.answer)!.content
      const piece = pieces[i]
      if (piece.kind === 'field') expect(name, `${context}: ${row.id}`).toBe(`$${piece.field!.latex}$`)
      // Haltepunkt: die Umsetzung auf der Waagrechten, die die Senkrechte trifft (eutektisch in die Phasen darunter)
      else if (piece.line === 'eutectic') expect(name, `${context}: ${row.id}`).toBe(String.raw`Haltepunkt: $S \to ${piece.below!.latex}$`)
      else if (piece.line === 'peritectic') expect(name, `${context}: ${row.id}`).toBe(String.raw`Haltepunkt: $S + \alpha \to \beta$`)
      else expect(name, `${context}: ${row.id}`).toMatch(/^Haltepunkt: [AB] erstarrt$/)
    }
  } else throw new Error(`Unbekannter Schritt ${step.id}`)
}

describe('Zustandsdiagramme: Ableseaufgaben', () => {
  it.each([1, 2, 3] as const)('Stufe %i: genau eine richtige Antwort, Gegenprobe am Diagramm, Bilder und Texte', (level) => {
    for (const calc of calcsAt(level, 300)) {
      const { task } = calc
      for (const id of [task.resultFigure, ...task.steps.map((s) => s.figure)].filter(Boolean)) expect(wkFigureById(id!), `${task.ref.seed}: Bild ${id}`).toBeDefined()
      for (const text of [task.instruction, task.note ?? 'x', task.resultText ?? 'x']) expectRenderable(text, `${task.ref.seed}`)
      if (task.functionLatex) expect(latexProblem(task.functionLatex, { checkUgly: false })).toBeNull()
      for (const step of task.steps) {
        const context = `${level}-${task.ref.seed}/${step.id}`
        if (step.match) {
          for (const text of [step.title, step.question, step.hint]) expectRenderable(text, context)
          expectExplanation(step.explanation, context)
          checkLabelStep(task, step)
          continue
        }
        expect(step.choices.filter((c) => c.correct).length, context).toBe(1)
        expect(step.choices.length, context).toBeGreaterThanOrEqual(3)
        // „Im Bild antippen“ (Schritt 2c-1): jede Stelle des Bilds ist eine Antwort
        expect(step.choices.length, context).toBeLessThanOrEqual(step.choices.every((c) => c.spot) ? 8 : 4)
        expect(new Set(step.choices.map((c) => c.content)).size, context).toBe(step.choices.length)
        for (const c of step.choices.filter((x) => !x.correct)) {
          expect(c.errorRuleId, context).toMatch(/^wk-zd-/)
          expect(c.whyWrong, context).toBeDefined()
        }
        for (const text of [step.title, step.question, step.hint, ...step.choices.map((c) => c.content)]) expectRenderable(text, context)
        expectExplanation(step.explanation, context)
        for (const line of [step.established ?? []].flat()) expect(latexProblem(line, { checkUgly: false }), `${context}: ${line}`).toBeNull()
        for (const card of step.cards) expect(cardById(card), `${context}: Karte ${card}`).toBeDefined()
        checkStep(task, step)
      }
    }
  })

  it('Grundlagen haben keine Ergänzung, Ablesen nur in erfundenen Systemen', () => {
    for (const s of READING_SYSTEMS) expect(s.source, s.id).toBeUndefined()
    for (const level of [1, 2, 3] as const) {
      for (const calc of calcsAt(level, 120)) {
        for (const id of [calc.task.resultFigure, ...calc.task.steps.map((s) => s.figure)].filter(Boolean)) {
          if (id!.startsWith('wk-zd:')) expect(phaseSystemById(figureParts(id!).system)?.source, id).toBeUndefined()
        }
      }
    }
  })

  it('Ablesepunkte liegen sicher im Feld: über die Achsen gesucht mit 5 % Abstand, eingezeichnet mit 2,5 %', () => {
    for (const s of READING_SYSTEMS) {
      const d = diagramOf(s)
      for (const p of readingSpots(s, false)) for (const dc of [-5, 5]) expect(stateAt(d, p.c + dc, p.t)?.field.id, `${s.id} ${p.c}@${p.t}`).toBe(p.field.id)
      expect(readingSpots(s, true).length, s.id).toBeGreaterThanOrEqual(readingSpots(s, false).length)
    }
  })

  it('jede Fehlerregel kommt in Aufgaben vor, steht auf einer Lernkarte, und Name, Formel und Text lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of [1, 2, 3] as const)
      for (const calc of calcsAt(level, 600))
        for (const step of calc.task.steps) {
          for (const c of step.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
          for (const row of step.match?.rows ?? []) for (const t of row.traps) seen.add(t.errorRuleId)
        }
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const rule of RULES) {
      expect(seen.has(rule.id), `${rule.id} kommt nie vor`).toBe(true)
      expect(onCards.has(rule.id), `${rule.id} steht auf keiner Karte`).toBe(true)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expectExplanation(rule.why, rule.id)
    }
    for (const m of misconceptions) expect(onCards.has(m.id), `${m.id} steht auf keiner Karte`).toBe(true)
    // alle Fehler der Rechenarten gibt es
    for (const g of wkGenerators(COURSE)) for (const e of g.errors) expect(RULES.some((r) => r.id === e), `${g.kind}: ${e}`).toBe(true)
  })

  it('gezielt üben: zu jedem Ablesefehler und Denkfehler gibt es eine Aufgabe, in der er als Antwort steht', () => {
    const rng = createRng('zustand-fokus')
    for (const id of [...RULES.map((r) => r.id), ...misconceptions.map((m) => m.id)]) {
      const ref = findWkTaskWithError(COURSE, id, [1, 2, 3], rng)
      expect(ref, id).not.toBeNull()
      const task = wkCourseEngine(COURSE).planGuidedTask(ref!, id)
      const errors = task.steps.flatMap((s) => [...s.choices.map((c) => c.errorRuleId), ...(s.match?.rows.flatMap((r) => r.traps.map((t) => t.errorRuleId)) ?? []), ...(s.order?.traps.map((t) => t.errorRuleId) ?? [])])
      expect(errors, id).toContain(id)
    }
  })

  it('Abwechslung: unter 200 Aufgaben einer Stufe mindestens 60 Formen, keine öfter als 5 %', () => {
    for (const level of [1, 2, 3] as const) {
      const forms = calcsAt(level, 200).map((c) => c.form)
      const counts = new Map<string, number>()
      for (const f of forms) counts.set(f, (counts.get(f) ?? 0) + 1)
      expect(counts.size, `Stufe ${level}`).toBeGreaterThanOrEqual(60)
      expect(Math.max(...counts.values()), `Stufe ${level}`).toBeLessThanOrEqual(10)
    }
  })
})

// ---------------------------------------------------------------- Katalogbeispiele (docs/PLAN-M5.md, „Katalog“)

describe('Zustandsdiagramme: Katalogbeispiele der Ablesefehler', () => {
  const d = (id: string) => diagramOf(phaseSystemById(id)!)
  const fieldAt = (id: string, c: number, t: number) => stateAt(d(id), c, t)!.field
  const keys = (list: readonly { rule: string; key: string }[], rule: string) => list.filter((w) => w.rule === rule).map((w) => w.key)

  it('Achse von rechts gelesen: das Feld beim Spiegelbild 100 − c₀', () => {
    // A-B eutektisch 1 (T_E = 300 °C, c_E = 60 %): bei 20 % B und 500 °C Schmelze und A-Kristalle, gespiegelt bei 80 % B Schmelze und B
    expect(fieldAt('ab-eutektisch-1', 20, 500).latex).toBe(String.raw`S + \mathrm{A}`)
    expect(keys(locateWrongs(d('ab-eutektisch-1'), 20, 500), 'wk-zd-achse-a')).toEqual([fieldAt('ab-eutektisch-1', 80, 500).latex])
  })

  it('Auf der falschen Höhe: die Felder direkt darüber und darunter', () => {
    expect(keys(locateWrongs(d('ab-eutektisch-1'), 20, 500), 'wk-zd-hoehe').sort()).toEqual(['S', String.raw`\mathrm{A} + \mathrm{B}`].sort())
  })

  it('Nur eine Phase, zweite Phase im Einphasenfeld, Seite und Waagrechte verwechselt', () => {
    const rand = d('ab-rand-1')
    const two = fieldAt('ab-rand-1', 30, 700)
    expect(two.latex).toBe(String.raw`S + \alpha`)
    const wrongs = conceptWrongs(rand, 30, two)
    expect(keys(wrongs, 'wk-zd-nur-eine-phase').sort()).toEqual(['S', String.raw`\alpha`].sort())
    expect(keys(wrongs, 'wk-zd-seite')).toEqual([String.raw`S + \beta`])
    expect(keys(wrongs, 'wk-zd-waagrechte')).toEqual([String.raw`\alpha + \beta`])
    const alpha = fieldAt('ab-rand-1', 5, 600)
    expect(alpha.latex).toBe(String.raw`\alpha`)
    expect(keys(conceptWrongs(rand, 5, alpha), 'wk-zd-zwei-statt-eine').sort()).toEqual([String.raw`S + \alpha`, String.raw`\alpha + \beta`].sort())
    expect(keys(conceptWrongs(rand, 5, alpha), 'wk-zd-seite')).toEqual([String.raw`\beta`])
    // Linse: kein Feld mit zwei festen Phasen, darum das Kristallgemisch aus A und B als falsche Antwort
    const lens = d('ab-linse-1')
    const solid = stateAt(lens, 50, 600)!.field
    expect(keys(conceptWrongs(lens, 50, solid), 'wk-zd-zwei-statt-eine')).toContain(String.raw`\mathrm{A} + \mathrm{B}`)
  })

  it('Im Bild antippen: das angetippte Feld bzw. der angetippte Abschnitt bestimmt den Fehler (Schritt 2c-1)', () => {
    const rand = d('ab-rand-1')
    const f = (c: number, t: number) => stateAt(rand, c, t)!.field
    const [s, sAlpha, alpha, beta, sBeta, alphaBeta] = [f(61, 754), f(26, 629), f(6, 384), f(95, 316), f(80, 555), f(50, 249)]
    expect([s, sAlpha, alpha, beta, sBeta, alphaBeta].map((x) => x.latex)).toEqual(['S', String.raw`S + \alpha`, String.raw`\alpha`, String.raw`\beta`, String.raw`S + \beta`, String.raw`\alpha + \beta`])
    // gesucht S + α: S oder α allein angetippt heißt, im Einphasenfeld eine zweite Phase gesehen
    expect(fieldMixup(rand, sAlpha, s)).toBe('wk-zd-zwei-statt-eine')
    expect(fieldMixup(rand, sAlpha, alpha)).toBe('wk-zd-zwei-statt-eine')
    expect(fieldMixup(rand, sAlpha, sBeta)).toBe('wk-zd-seite')
    expect(fieldMixup(rand, sAlpha, alphaBeta)).toBe('wk-zd-waagrechte')
    expect(fieldMixup(rand, sAlpha, beta)).toBe('wk-zd-feld-verwechselt')
    // gesucht α: S + α oder α + β angetippt heißt, im Zweiphasenfeld nur eine Phase gesehen
    expect(fieldMixup(rand, alpha, sAlpha)).toBe('wk-zd-nur-eine-phase')
    expect(fieldMixup(rand, alpha, alphaBeta)).toBe('wk-zd-nur-eine-phase')
    expect(fieldMixup(rand, alpha, beta)).toBe('wk-zd-seite')
    expect(fieldMixup(rand, alpha, s)).toBe('wk-zd-feld-verwechselt')
    // Abkühlkurve untereutektisch (A-B eutektisch 1 bei 20 % B): S, S + A, Haltepunkt, A + B
    const eu = d('ab-eutektisch-1')
    const curve = coolingCurve(eu, 20)
    expect(curve.pieces.map((p) => (p.kind === 'field' ? p.field.latex : 'halt'))).toEqual(['S', String.raw`S + \mathrm{A}`, 'halt', String.raw`\mathrm{A} + \mathrm{B}`])
    const [melt, primary, halt, solid] = curve.pieces
    for (const labeled of [false, true]) {
      expect(pieceMixup(eu, primary, halt, labeled)).toBe('wk-zd-ak-halt-im-intervall')
      expect(pieceMixup(eu, halt, primary, labeled)).toBe('wk-zd-ak-abschnitt')
      expect(pieceMixup(eu, halt, solid, labeled)).toBe('wk-zd-ak-abschnitt')
      expect(pieceMixup(eu, primary, solid, labeled)).toBe('wk-zd-waagrechte')
    }
    // ohne Namen im Diagramm: die Phasen des Felds verkannt; mit Namen: Abschnitt und Feld falsch zugeordnet
    expect(pieceMixup(eu, primary, melt, false)).toBe('wk-zd-zwei-statt-eine')
    expect(pieceMixup(eu, primary, melt, true)).toBe('wk-zd-ak-abschnitt')
  })

  it('Gemeinsame Schmelze bei Unmischbarkeit: S statt zweier Schmelzen, zwei Knicke statt zweier Haltepunkte', () => {
    const fePbLike = d('ab-unmischbar-1')
    const top = stateAt(fePbLike, 50, 1200)!.field
    expect(keys(conceptWrongs(fePbLike, 50, top), 'wk-zd-gemeinsame-schmelze')).toEqual(['S'])
    expect(coolingEvents(fePbLike, 50).map((e) => e.kind)).toEqual(['halt', 'halt'])
    expect(coolingWrongs(fePbLike.system, ['halt', 'halt']).map((w) => coolingText(w.seq))).toEqual(['Knick → Knick', 'Haltepunkt'])
  })

  it('Typ: Jeder falsche Typ hat seine eigene Regel', () => {
    expect(typeRule('lens')).toBe('wk-zd-typ-linse')
    expect(typeRule('eutecticSolubility')).toBe('wk-zd-typ-rand')
    expect(RULES.filter((r) => r.id.startsWith('wk-zd-typ-')).map((r) => r.id).sort()).toEqual(
      (['immiscible', 'lens', 'eutectic', 'eutecticSolubility', 'peritectic'] as const).map(typeRule).sort(),
    )
  })

  it('Beschriften: falscher Name einer Linie, gebogene Linie als Waagrechte, Felder und Abschnitte wie beim Antippen (Schritt 2c-2)', () => {
    expect(lineMixup('solidus', 'liquidus')).toBe('wk-zd-linie-liquidus')
    expect(lineMixup('liquidus', 'solidus')).toBe('wk-zd-linie-solidus')
    expect(lineMixup('eutectic', 'solvus')).toBe('wk-zd-linie-solvus')
    expect(lineMixup('solvus', 'eutectic')).toBe('wk-zd-linie-waagrechte')
    expect(lineMixup('liquidus', 'peritectic')).toBe('wk-zd-linie-waagrechte')
    const rng = createRng('beschriften')
    // Randlöslichkeit: das Feld S + α nur „S“ genannt ist „nur eine Phase“ (umgekehrt wie beim Antippen), „α + β“ die
    // Waagrechte, „S + β“ die Seite; das Feld S „S + α“ genannt ist „zwei statt einer“
    const d = diagramOf(phaseSystemById('ab-rand-1')!)
    const step = fieldLabelStep(rng, d)
    const row = step.match!.rows.find((r) => r.answer === 'S+alpha')!
    expect(row.traps.find((t) => t.target === 'S')!.errorRuleId).toBe('wk-zd-nur-eine-phase')
    expect(row.traps.find((t) => t.target === 'alpha')!.errorRuleId).toBe('wk-zd-nur-eine-phase')
    expect(row.traps.find((t) => t.target === 'alpha+beta')!.errorRuleId).toBe('wk-zd-waagrechte')
    expect(row.traps.find((t) => t.target === 'S+beta')!.errorRuleId).toBe('wk-zd-seite')
    const melt = step.match!.rows.find((r) => r.answer === 'S')!
    expect(melt.traps.find((t) => t.target === 'S+alpha')!.errorRuleId).toBe('wk-zd-zwei-statt-eine')
    expect(step.match!.rows.find((r) => r.answer === 'alpha')!.traps.find((t) => t.target === 'alpha+beta')!.errorRuleId).toBe('wk-zd-zwei-statt-eine')
    // Linien: Die eutektische Waagrechte darf „Soliduslinie“ heißen, eine Solvus nicht
    const lines = lineLabelStep(rng, d)!.match!.rows
    const horizontal = lines.find((r) => r.answer === 'eutectic')!
    expect(isRightTarget(horizontal, 'solidus')).toBe(true)
    expect(horizontal.traps.map((t) => t.target)).not.toContain('solidus')
    const solvus = lines.find((r) => r.answer === 'solvus')!
    expect(isRightTarget(solvus, 'solidus')).toBe(false)
    expect(solvus.traps.find((t) => t.target === 'eutectic')!.errorRuleId).toBe('wk-zd-linie-waagrechte')
    // Abkühlkurve: den Haltepunkt mit Schmelze und Kristallen beschriftet (dort erstarre sie über einen Bereich)
    const e = diagramOf(phaseSystemById('ab-eutektisch-1')!)
    const c0 = coolingAlloys(e.system).find((c) => coolingCurve(e, c).pieces.some((p) => p.kind === 'halt') && coolingCurve(e, c).pieces.length >= 4)!
    const cooling = coolingLabelStep(rng, e, c0, false)!.match!
    const curve = coolingCurve(e, c0)
    const meltPiece = curve.pieces.find((p) => p.kind === 'field' && p.field.phases.length === 2 && p.field.phases.some((x) => x.id === 'S'))!
    const haltRow = cooling.rows[curve.pieces.findIndex((p) => p.kind === 'halt')]
    expect(haltRow.traps.find((t) => t.target === pieceKey(meltPiece))!.errorRuleId).toBe('wk-zd-ak-halt-im-intervall')
    // nur Systeme mit mindestens vier Feldern; Linien nur, wenn es Solidus und Solvus gibt (sonst verriete die Waagrechte alles)
    for (const s of LABEL_SYSTEMS) expect(diagramOf(s).fields.length, s.id).toBeGreaterThanOrEqual(4)
    for (const s of LINE_LABEL_SYSTEMS) expect(new Set(diagramOf(s).lines.map((l) => l.kind)).size, s.id).toBe(4)
    for (const level of [2, 3] as const)
      for (const calc of calcsAt(level, 300))
        if (calc.task.steps.some((x) => x.id === 'beschriften-linien'))
          expect(LINE_LABEL_SYSTEMS.map((x) => x.id), calc.form).toContain(calc.substance)
    // Die Nummer der peritektischen Waagrechten liegt auf dem Stück zwischen α und β: Dort ist sie zugleich die Solidus, und so
    // passt der Hinweis zu „Soliduslinie“ (Regeln §4)
    for (const s of LINE_LABEL_SYSTEMS) {
      if (s.type !== 'peritectic') continue
      const mark = lineMarks(diagramOf(s))!.find((m) => m.line === 'peritektikale')!
      expect(mark.c > s.alphaP && mark.c < s.betaP, s.id).toBe(true)
    }
  })

  it('Linie: falsche Namen, nie „Soliduslinie“ für eine Waagrechte', () => {
    expect(lineWrongs('solidus').map((w) => w.rule)).toEqual(['wk-zd-linie-liquidus', 'wk-zd-linie-solvus'])
    expect(lineWrongs('eutectic').map((w) => w.rule)).toEqual(['wk-zd-eu-peri', 'wk-zd-linie-liquidus', 'wk-zd-linie-solvus'])
    for (const kind of ['eutectic', 'peritectic'] as const) expect(lineWrongs(kind).map((w) => w.content)).not.toContain('Soliduslinie')
  })

  it('Konode: anderes Ende, Legierung selbst, Spiegelbild; alle mindestens 10 % auseinander', () => {
    expect(tieWrongs(40, 15, 70)).toEqual([
      { rule: 'wk-zd-konode-vertauscht', value: 70 },
      { rule: 'wk-zd-konode-legierung', value: 40 },
      { rule: 'wk-zd-achse-a', value: 85 },
    ])
    // zu nah an der Lösung fällt weg
    expect(tieWrongs(20, 15, 30).map((w) => w.rule)).toEqual(['wk-zd-konode-vertauscht', 'wk-zd-achse-a'])
  })

  it('Erstarrungsintervall: Ende an der falschen Linie und typische Fehler bei ΔT, alle einen Strich auseinander', () => {
    // Ende auf der eutektischen Waagrechten: Liquidus, Solvus und die andere Waagrechte, nie „Soliduslinie“
    expect(endLineWrongs(phaseSystemById('ab-eutektisch-1')!, 'eutectic').map((w) => [w.rule, w.content])).toEqual([
      ['wk-zd-ende-liquidus', 'Liquiduslinie'],
      ['wk-zd-ende-solvus', 'Solvuslinie'],
      ['wk-zd-eu-peri', 'Peritektische Waagrechte'],
    ])
    // Ende an der Solidus: die Waagrechte des Systems als falsches Ende
    expect(endLineWrongs(phaseSystemById('ab-peritektisch-1')!, 'solidus').find((w) => w.rule === 'wk-zd-ende-waagrechte')?.content).toBe('Peritektische Waagrechte')
    // A-B eutektisch 1 (T_A = 700 °C, T_E = 300 °C): bei 30 % B Beginn etwa 510 °C, Ende 300 °C, ΔT = 210 K. Null wegen des
    // Haltepunkts, T_A statt der Liquidus (700 − 300), T_Liq statt der Differenz, Liquidus und Solidus vertauscht; T_Sol
    // (300 K) läge zu nah an 210 K, „273 dazu“ (483 K) zu nah an 510 K
    expect(intervalWrongs(d('ab-eutektisch-1'), 30)).toEqual([
      { rule: 'wk-zd-intervall-null', value: 0 },
      { rule: 'wk-zd-schmelzpunkt-rein', value: 400 },
      { rule: 'wk-zd-intervall-temperatur', value: 510 },
      { rule: 'wk-zd-liquidus-solidus', value: -210 },
    ])
    // A-B mit Randlöslichkeit 3 bei 10 % B: Solidus etwa 780 °C, Solvus deutlich tiefer; bis zur Solvus gerechnet 570 K statt 150 K
    expect(intervalWrongs(d('ab-rand-3'), 10).find((w) => w.rule === 'wk-zd-ende-solvus')?.value).toBe(570)
    // A-B peritektisch 2 bei 50 % B (ΔT = 130 K): die Differenz in Kelvin um 273 verschoben
    expect(intervalWrongs(d('ab-peritektisch-2'), 50).find((w) => w.rule === 'wk-zd-intervall-kelvin')?.value).toBe(130 + 273)
  })

  it('Kurzname: Zahl beim Grundmetall und Atomprozent', () => {
    expect(ALLOY_NAMES.every((a) => a.shares.every((x) => x > 0 && x < 50))).toBe(true)
    const task = WK_CALCS.generatorsOf(COURSE, 1).find((g) => g.kind === 'kurzname')!.generate(1, createRng('kurzname'), { level: 1, seed: 1 })!
    const step = task.task.steps[0]
    const [, base, add, x] = /Legierung ([A-Z][a-z]?)([A-Z][a-z]?)(\d+)/.exec(step.question)!
    const byRule = Object.fromEntries(step.choices.filter((c) => !c.correct).map((c) => [c.errorRuleId, c.content]))
    expect(byRule['wk-zd-kurzname-anteil']).toBe(String.raw`$${x}\,\%$ ${base} und $${100 - Number(x)}\,\%$ ${add} (Gew.-%)`)
    expect(byRule['wk-zd-kurzname-atom']).toBe(String.raw`$${100 - Number(x)}\,\%$ ${base} und $${x}\,\%$ ${add} (At.-%)`)
  })

  it('Abkühlkurven: die typischen Fehler je Fall', () => {
    const eut = phaseSystemById('ab-eutektisch-1')!
    const rand = phaseSystemById('ab-rand-1')!
    const text = (s: typeof eut, seq: readonly ('knick' | 'halt' | 'schwach')[]) => Object.fromEntries(coolingWrongs(s, seq).map((w) => [w.rule, coolingText(w.seq)]))
    // genau eutektisch: ein Haltepunkt
    expect(coolingEvents(diagramOf(eut), 60).map((e) => e.kind)).toEqual(['halt'])
    expect(text(eut, ['halt'])).toEqual({
      'wk-zd-ak-eutektisch-mit-knick': 'Knick → Haltepunkt',
      'wk-zd-ak-waagrechte-uebersehen': 'Knick → Knick',
      'wk-zd-ak-solvus-erfunden': 'Haltepunkt → schwacher Knick',
    })
    // neben dem eutektischen Punkt: Knick, dann Haltepunkt
    expect(coolingEvents(diagramOf(eut), 30).map((e) => e.kind)).toEqual(['knick', 'halt'])
    expect(coolingWrongs(eut, ['knick', 'halt']).map((w) => [w.rule, coolingText(w.seq)])).toEqual([
      ['wk-zd-ak-primaer-vergessen', 'Haltepunkt'],
      ['wk-zd-ak-waagrechte-uebersehen', 'Knick → Knick'],
      ['wk-zd-ak-primaer-vergessen', 'Haltepunkt → Haltepunkt'],
      ['wk-zd-ak-solvus-erfunden', 'Knick → Haltepunkt → schwacher Knick'],
    ])
    // im Randfeld mit Ausscheidung: zwei Knicke, dann ein schwacher
    expect(coolingEvents(diagramOf(rand), 10).map((e) => e.kind)).toEqual(['knick', 'knick', 'schwach'])
    const randWrongs = coolingWrongs(rand, ['knick', 'knick', 'schwach'])
    expect(randWrongs.find((w) => w.rule === 'wk-zd-ak-eutektikum-ohne-waagrechte')?.seq).toEqual(['knick', 'halt'])
    expect(randWrongs.find((w) => w.rule === 'wk-zd-ak-solvus-vergessen')?.seq).toEqual(['knick', 'knick'])
    expect(randWrongs.filter((w) => w.rule === 'wk-zd-ak-halt-im-intervall').map((w) => w.seq)).toEqual([
      ['halt', 'schwach'],
      ['knick', 'halt', 'schwach'],
    ])
    // knapp neben besonderen Zusammensetzungen keine Aufgabe (genau c_E schon)
    expect(coolingAlloys(rand)).toContain(60)
    expect(coolingAlloys(rand)).not.toContain(15)
  })
})

// ---------------------------------------------------------------- Engine und Lernkarten

describe('Zustandsdiagramme: Engine und Lernkarten', () => {
  it('wählt nur angekreuzte Unterthemen; jede zweite neue Aufgabe ist im Mittel eine Ableseaufgabe', () => {
    const engine = wkCourseEngine(COURSE, createRng('auswahl').next)
    for (let i = 0; i < 40; i++) {
      const seed = engine.nextSeed(2, undefined, new Set(['abkuehlkurven']))
      const task = engine.planGuidedTask({ level: 2, seed })
      expect(task.steps.some((s) => s.id === 'abkuehlkurve' || s.cards.includes('wk-zd-abkuehlkurve')), `${seed}`).toBe(true)
    }
    const all = Array.from({ length: 400 }, () => engine.nextSeed(1))
    const generated = all.filter((s) => s >= GENERATED_MIN && s < 500000).length / all.length
    expect(generated).toBeGreaterThan(0.4)
    expect(generated).toBeLessThan(0.6)
  })

  it('Karten im Ordner des Themas, Beispiele lassen sich setzen', () => {
    const cards = cardsInTopic(COURSE)
    expect(cards.map((c) => c.id).sort()).toEqual(['wk-zd-abkuehlkurve', 'wk-zd-begriffe', 'wk-zd-erstarrung', 'wk-zd-felder', 'wk-zd-konode', 'wk-zd-peritektikum', 'wk-zd-typen'])
    for (const card of cards) {
      for (const figure of card.figures ?? []) expect(wkFigureById(figure), `${card.id}: ${figure}`).toBeDefined()
      expect(`${card.memo} ${card.note ?? ''}`, card.id).not.toMatch(/\*\*/)
    }
  })
})
