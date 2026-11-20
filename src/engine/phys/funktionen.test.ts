import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import { judgeNumber, judgeQuantity } from '../quantity/judge.ts'
import { readNumber } from '../quantity/numberDe.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { ratDiv, ratToNumber } from '../rational.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physGenerators, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { INT_ASKS_1, INT_ASKS_2, INT_ASKS_3, INT_LEVEL_RULES, MESS_ASKS_2, MESS_LEVEL_RULES, MOVERS, ORT_ASKS_1, ORT_ASKS_2, ORT_ASKS_3, ORT_LEVEL_RULES } from './generators/funktionen.ts'
import { accelerationAt, endOf, pieceA, positionAt, velocityAt } from './motion.ts'
import { deriveKeepConst, deriveKeepPower, deriveNoFactor, derivePoly, integrateNoDivide, integratePoly, polyAt, polyLatex, substLatex } from './polynomial.ts'

// M10 Schritt 2b-3: Baustein „Bewegungsfunktionen“ der Tätigkeit „Bewegungen“ (Rechenarten „ortsfunktion“, „integrieren“,
// „messpunkte“). Gegenrechnung: Die Funktion (x(t), v(t) oder a(t)), die Zeiten und Startwerte bzw. die Tabelle der Messwerte
// werden aus dem Aufgabentext gelesen und unabhängig nachgerechnet: Ableitungen als Differenzenquotient, Integrale mit der
// Simpsonregel, Umkehrpunkte und Höchstwerte durch Absuchen, Wege als Integral über |v|. Dazu Schritte und Texte, Fehler auf
// Karten, gezielt üben, Bild (Ende, Tangente, Sekante, Umkehrpunkt, Messpunkte), frei, Abwechslung, Fragen, Katalogbeispiele.

const COURSE = 'phys-bewegung'
const PART = 'funktionen'
const LEVELS: readonly Level[] = [1, 2, 3]

const num = (text: string) => Number(text.replace(/\{,\}/g, '.'))
const near = (a: number, b: number, rel = 1e-6) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-3)

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|@|#/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((61 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === PART
const kindOf = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.kind

function calcs(level: Level, count: number, focus?: string, kind?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 40; i++) {
    const ref = refAt(level, i)
    if (!ofPart(ref) || (kind && kindOf(ref) !== kind)) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}

// ---------------------------------------------------------------- Angaben aus dem Text, eigene Rechnung

type Fn = (t: number) => number

// „$x(t) = 0{,}5\,t^3 - 3\,t^2 + 4\,t + 2$“ → Funktion (eigener Leser, unabhängig von polynomial.ts)
function fnIn(note: string, name: string): Fn {
  const m = new RegExp(String.raw`\$${name}\(t\) = ([^$]+)\$`).exec(note)
  expect(m, `${name}(t) fehlt: ${note}`).not.toBeNull()
  const body = m![1].replace(/\s+/g, '').replace(/\\,/g, '')
  const terms: { c: number; k: number }[] = []
  for (const part of body.match(/[+-]?[^+-]+/g)!) {
    const sign = part.startsWith('-') ? -1 : 1
    const core = part.replace(/^[+-]/, '')
    const tm = /^([\d{},]*)t(?:\^(\d))?$/.exec(core)
    if (tm) terms.push({ c: sign * (tm[1] === '' ? 1 : num(tm[1])), k: tm[2] ? Number(tm[2]) : 1 })
    else terms.push({ c: sign * num(core), k: 0 })
  }
  for (const t of terms) expect(Number.isFinite(t.c), `${name}(t): ${body}`).toBe(true)
  return (t) => terms.reduce((sum, x) => sum + x.c * t ** x.k, 0)
}

// „$t_1 = 3\,\mathrm{s}$“, „$x_0 = 20\,\mathrm{m}$“, „$x^* = 20\,\mathrm{m}$“
function givenIn(note: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of note.matchAll(/\$([a-z](?:_[0-9]|\^\*)?) = (-?[\d{},]+)\\,\\mathrm\{[^}]*\}\$/g)) out[m[1]] = num(m[2])
  return out
}

// Tabelle „t in s & … \\ \hline x in m & …“
function tableIn(note: string): { times: number[]; values: number[] } {
  const m = /t \\text\{ in s\} & ([^\\]+) \\\\ \\hline [xv] \\text\{ in [^}]+\} & ([^\\]+) \\end/.exec(note)
  expect(m, note).not.toBeNull()
  return { times: m![1].split('&').map((c) => num(c.trim())), values: m![2].split('&').map((c) => num(c.trim())) }
}

const deriv = (f: Fn) => (t: number) => {
  const h = 1e-4
  return (f(t - 2 * h) - 8 * f(t - h) + 8 * f(t + h) - f(t + 2 * h)) / (12 * h)
}
function integral(f: Fn, a: number, b: number): number {
  const n = 200
  const h = (b - a) / n
  let sum = f(a) + f(b)
  for (let i = 1; i < n; i++) sum += f(a + i * h) * (i % 2 === 1 ? 4 : 2)
  return (sum * h) / 3
}
// Nullstellen mit Vorzeichenwechsel in (0, 30], genau durch Halbieren
function signChanges(f: Fn): number[] {
  const out: number[] = []
  const step = 0.01
  for (let t = step; t < 30; t += step) {
    const a = f(t - step)
    const b = f(t)
    if (a === 0 || a * b < 0) {
      let lo = t - step
      let hi = t
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2
        if (f(lo) * f(mid) <= 0) hi = mid
        else lo = mid
      }
      out.push((lo + hi) / 2)
    }
  }
  return out
}

const lastValue = (calc: Calc) => ratToNumber(calc.task.steps.at(-1)!.numeric!.value)

function recompute(calc: Calc): number {
  const note = calc.task.note!
  const [kind, levelText, ask] = calc.form.split(':')
  const level = Number(levelText)
  const g = givenIn(note)
  if (kind === 'ortsfunktion') {
    const x = fnIn(note, 'x')
    const v = deriv(x)
    const a = deriv(v)
    if (level === 1) return ask === 'ort' ? x(g.t_1) - x(0) : ask === 'v' ? v(g.t_1) : a(1.234)
    if (level === 2) return ask === 'mittel' ? (x(g.t_2) - x(g.t_1)) / (g.t_2 - g.t_1) : ask === 'momentan' ? v(g.t_1) : a(g.t_1)
    if (ask === 'schnellste') {
      // größte Geschwindigkeit durch Absuchen
      let best = -Infinity
      for (let t = 0; t <= 20; t += 0.0005) best = Math.max(best, v(t))
      return best
    }
    const turns = signChanges(v)
    const tu = turns[0]
    if (ask === 'umkehr-zeit') return tu
    if (ask === 'umkehr-ort') return x(tu)
    return integral((t) => Math.abs(v(t)), 0, tu) + integral((t) => Math.abs(v(t)), tu, g.t_2)
  }
  if (kind === 'integrieren') {
    if (level === 1) {
      const v = fnIn(note, 'v')
      const s = integral(v, 0, g.t_1)
      return ask === 'ort' ? g.x_0 + s : s
    }
    if (level === 2) {
      const v = fnIn(note, 'v')
      return ask === 'ort' ? g.x_0 + integral(v, 0, g.t_1) : g.x_1 + integral(v, g.t_1, g.t_2)
    }
    const a = fnIn(note, 'a')
    const v = (t: number) => g.v_0 + integral(a, 0, t)
    return ask === 'v' ? v(g.t_1) : g.x_0 + integral(v, 0, g.t_1)
  }
  // Messpunkte: Gerade durch den ersten und letzten Punkt, alle Punkte darauf
  const { times, values } = tableIn(note)
  const slope = (values.at(-1)! - values[0]) / (times.at(-1)! - times[0])
  const line = (t: number) => values[0] + slope * (t - times[0])
  times.forEach((t, i) => expect(near(line(t), values[i], 1e-9), `${note}: Punkt ${i + 1} nicht auf der Geraden`).toBe(true))
  if (level === 3) return g.x_0 + integral(line, 0, g.t_3)
  if (ask === 'zeit') return times[0] + (g['x^*'] - values[0]) / slope
  return line(g.t_3)
}

describe('Bewegungsfunktionen: Gegenrechnung', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis aus den Angaben im Text nachgerechnet', (level) => {
    for (const calc of calcs(level, 300)) {
      const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
      expect(near(lastValue(calc), recompute(calc), 1e-6), `${where}: ${lastValue(calc)} statt ${recompute(calc)}`).toBe(true)
    }
  })

  it('Umkehrpunkt: v wechselt dort das Vorzeichen, a ist dort nicht 0; die andere Lösung liegt vor dem Start oder ist die spätere Umkehr', () => {
    let seen = 0
    for (const calc of calcs(3, 300, undefined, 'ortsfunktion')) {
      if (!calc.form.includes('umkehr')) continue
      const x = fnIn(calc.task.note!, 'x')
      const v = deriv(x)
      const t = num(/t_\\mathrm\{U\} = ([\d{},]+)/.exec(calc.task.steps.find((s) => s.id === 'umkehrzeit')!.established as string)![1])
      expect(Math.abs(v(t)), calc.form).toBeLessThan(1e-6)
      expect(v(t - 0.01) * v(t + 0.01), calc.form).toBeLessThan(0)
      expect(Math.abs(deriv(v)(t)), calc.form).toBeGreaterThan(1e-3)
      seen++
    }
    expect(seen).toBeGreaterThan(40)
  })

  it('Situationen glaubhaft: nie schneller als 15 m/s und nie stärker als 10 m/s² mal Maßstab; wer nicht umkehrt, fährt nie rückwärts', () => {
    for (const level of LEVELS) {
      for (const calc of calcs(level, 200)) {
        const m = MOVERS.find((x) => x.id === calc.substance)!
        const fig = calc.task.resultMotion!
        for (let i = 0; i <= 50; i++) {
          const t = (endOf(fig.pieces) * i) / 50
          expect(Math.abs(velocityAt(fig.pieces, t)), calc.form).toBeLessThanOrEqual(15 * m.scale + 1e-9)
          expect(Math.abs(accelerationAt(fig.pieces, t)), calc.form).toBeLessThanOrEqual(10 * m.scale + 1e-9)
          if (!m.turns) expect(velocityAt(fig.pieces, t), `${calc.form} ${m.id}`).toBeGreaterThanOrEqual(-1e-9)
        }
      }
    }
  })
})

// ---------------------------------------------------------------- Schritte und Fehler

const ALL_RULES = (level: Level) => [...new Set([...ORT_LEVEL_RULES[level], ...INT_LEVEL_RULES[level], ...MESS_LEVEL_RULES[level]])]

describe('Bewegungsfunktionen: Schritte und Fehler', () => {
  it.each(LEVELS)('Stufe %i: jeder Schritt mit genau einer richtigen Antwort, drei bis vier verschiedenen, falsche mit Fehler und Text; Texte lassen sich setzen', (level) => {
    let longest = 0
    for (const calc of calcs(level, 250)) {
      const t = calc.task
      expectRenderable(t.note ?? '', calc.form)
      expect(t.note!.trim().endsWith('?'), calc.form).toBe(true)
      longest = Math.max(longest, t.note!.replace(/\$[^$]*\$/g, 'F').length)
      for (const step of t.steps) {
        expect(step.choices.filter((c) => c.correct), `${calc.form} ${step.id}`).toHaveLength(1)
        expect(step.choices.length, `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(3)
        expect(step.choices.length).toBeLessThanOrEqual(4)
        expect(new Set(step.choices.map((c) => c.content)).size).toBe(step.choices.length)
        const rules = step.choices.filter((c) => !c.correct).map((c) => c.errorRuleId)
        expect(new Set(rules).size, `${calc.form} ${step.id}: ${rules.join(', ')}`).toBe(rules.length)
        for (const c of step.choices) {
          expectRenderable(c.content, calc.form)
          if (c.correct) continue
          expect(PHYS_ERROR_RULES.some((r) => r.id === c.errorRuleId), `${c.errorRuleId}`).toBe(true)
          expect(c.whyWrong?.detailed).toBeTruthy()
        }
        expectRenderable(step.question, calc.form)
        expectRenderable(step.hint, calc.form)
        expectRenderable(step.explanation.detailed, calc.form)
        expectRenderable(step.explanation.short, calc.form)
        for (const e of [step.established ?? []].flat()) expect(latexProblem(e, { checkUgly: false }), `${calc.form} ${step.id}: ${e}`).toBeNull()
        for (const card of step.cards) expect(cardById(card), card).toBeDefined()
      }
      expect(latexProblem(t.resultLatex!, { checkUgly: false }), calc.form).toBeNull()
      expect(t.steps.filter((s) => s.numeric).length, calc.form).toBe(1)
      expect(t.steps.at(-1)!.numeric, calc.form).toBeDefined()
    }
    expect(longest).toBeLessThan(400)
  })

  it('jede Fehlerregel des Bausteins kommt vor und steht auf einer Lernkarte der Bewegungen; Name, Formel und Text der neuen lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const calc of calcs(level, 900)) for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    const errors = new Set(physGenerators(COURSE).filter((g) => g.part === PART).flatMap((g) => g.errors))
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const id of errors) expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
    for (const id of seen) {
      expect(errors.has(id), `${id} fehlt in der Liste der Rechenart`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte der Bewegungen`).toBe(true)
    }
    const fresh = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-fkt-'))
    expect(fresh.length).toBe(33)
    for (const rule of fresh) {
      expect(rule.course).toBe(COURSE)
      expect(errors.has(rule.id), rule.id).toBe(true)
      expect(onCards.has(rule.id), rule.id).toBe(true)
      expect(findError(rule.id)?.name).toBe(rule.name)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.why.short, rule.id)
    }
  })

  it('jede falsche Zahl des letzten Schritts ist frei als ihr Fehler erkannt und weicht von der Lösung ab', () => {
    for (const level of LEVELS) {
      for (const calc of calcs(level, 150)) {
        const answer = calc.task.steps.at(-1)!.numeric!
        for (const w of answer.wrongs) expect(near(ratToNumber(w.value), ratToNumber(answer.value), 0.05), `${calc.form}: ${w.rule}`).toBe(false)
      }
    }
  })

  it('gezielt üben: jeder Fehler des Bausteins findet eine Aufgabe, in der er unter den Antworten steht', () => {
    for (const rule of [...new Set([...LEVELS.flatMap((l) => ALL_RULES(l))])]) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`fokus-funktionen:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule)), rule).toBe(true)
    }
  })

  it('mit einem Fehler im Fokus steht er sicher unter den Antworten, wo er in der Stufe vorkommt', () => {
    const tables = { ortsfunktion: ORT_LEVEL_RULES, integrieren: INT_LEVEL_RULES, messpunkte: MESS_LEVEL_RULES } as const
    for (const [kind, table] of Object.entries(tables)) {
      for (const level of LEVELS) {
        for (const rule of table[level]) {
          const list = calcs(level, 6, rule, kind)
          const found = list.filter((calc) => calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule))).length
          expect(found, `${level} ${kind} ${rule}`).toBe(list.length)
        }
      }
    }
  })

  it('ohne Fokus gibt jede Nummer eine Aufgabe', () => {
    for (const level of LEVELS) {
      let built = 0
      for (let i = 0; i < 3000; i++) {
        const ref = refAt(level, i)
        if (!ofPart(ref)) continue
        expect(PHYS_CALCS.generatedCalc(COURSE, ref), `${level}-${ref.seed}`).not.toBeNull()
        built++
      }
      expect(built).toBeGreaterThan(200)
    }
  })

  it('jede Situation kommt in jeder ihrer Stufen und Fragen vor', () => {
    const gen = (kind: string) => physGenerators(COURSE).find((g) => g.kind === kind)!
    const rng = createRng('situationen-funktionen')
    for (const m of MOVERS) {
      for (const ask of ORT_ASKS_1) expect(gen('ortsfunktion').example!(1, rng, `${ask}:${m.id}`), `1 ${ask}:${m.id}`).not.toBeNull()
      for (const ask of ORT_ASKS_2) expect(gen('ortsfunktion').example!(2, rng, `${ask}:${m.id}`), `2 ${ask}:${m.id}`).not.toBeNull()
      for (const ask of ORT_ASKS_3) if (m.turns || ask === 'schnellste') expect(gen('ortsfunktion').example!(3, rng, `${ask}:${m.id}`), `3 ${ask}:${m.id}`).not.toBeNull()
      for (const [level, asks] of [[1, INT_ASKS_1], [2, INT_ASKS_2], [3, INT_ASKS_3]] as const) for (const ask of asks) expect(gen('integrieren').example!(level, rng, `${ask}:${m.id}`), `${level} ${ask}:${m.id}`).not.toBeNull()
      expect(gen('messpunkte').example!(1, rng, `ort:${m.id}`), `1 messpunkte ${m.id}`).not.toBeNull()
      for (const ask of MESS_ASKS_2) expect(gen('messpunkte').example!(2, rng, `${ask}:${m.id}`), `2 ${ask}:${m.id}`).not.toBeNull()
      expect(gen('messpunkte').example!(3, rng, `ort:${m.id}`), `3 messpunkte ${m.id}`).not.toBeNull()
    }
  })
})

// ---------------------------------------------------------------- Bild

describe('Bewegungsfunktionen: Bild „Bewegung abspielen“ passt zur Aufgabe', () => {
  it.each(LEVELS)('Stufe %i: Ortsfunktion wie im Text, Tangente, Sekante, Umkehrpunkt und Messpunkte an der richtigen Stelle', (level) => {
    for (const calc of calcs(level, 200)) {
      const fig = calc.task.resultMotion!
      const where = `${calc.form} ${calc.substance}`
      expect(fig, where).toBeDefined()
      expectRenderable(fig.caption, where)
      expect(fig.words, where).not.toMatch(/undefined|NaN|\{,\}/)
      for (const mk of fig.marks) expect(mk.label, where).not.toMatch(/undefined|NaN|\\|\{/)
      expect(fig.pieces, where).toHaveLength(1)
      const note = calc.task.note!
      const [kind] = calc.form.split(':')
      // Ort des Bilds = Ortsfunktion (gegeben, sonst nachgerechnet)
      if (kind === 'ortsfunktion') {
        const x = fnIn(note, 'x')
        for (const t of [0, 0.7, endOf(fig.pieces) / 2, endOf(fig.pieces)]) expect(near(positionAt(fig.pieces, t), x(t), 1e-9), `${where} bei ${t}`).toBe(true)
      }
      if (kind === 'integrieren' && /a\(t\) = /.test(note)) {
        const a = fnIn(note, 'a')
        for (const t of [0, 1.3, endOf(fig.pieces)]) expect(near(pieceA(fig.pieces[0], t), a(t), 1e-9), where).toBe(true)
      }
      if (kind === 'integrieren' && /v\(t\) = /.test(note)) {
        const v = fnIn(note, 'v')
        for (const t of [0, 1.3, endOf(fig.pieces)]) expect(near(velocityAt(fig.pieces, t), v(t), 1e-9), where).toBe(true)
      }
      if (fig.tangent !== undefined) expect(fig.tangent, where).toBeLessThan(endOf(fig.pieces))
      if (fig.secantSpan) expect(fig.secantSpan.to, where).toBeLessThanOrEqual(endOf(fig.pieces))
      if (fig.meet) expect(near(positionAt(fig.pieces, fig.meet.t), fig.meet.x, 1e-9), where).toBe(true)
      for (const p of fig.points ?? []) expect(near(p.panel === 'x' ? positionAt(fig.pieces, p.t) : velocityAt(fig.pieces, p.t), p.value, 1e-9), where).toBe(true)
      if (kind === 'messpunkte') {
        const { times } = tableIn(note)
        expect(fig.points?.map((p) => p.t), where).toEqual(times)
      }
      if (calc.form.includes('umkehr') || calc.form.includes('weg')) {
        expect(fig.meet?.label, where).toBe('Umkehrpunkt')
        expect(Math.abs(velocityAt(fig.pieces, fig.meet!.t)), where).toBeLessThan(1e-9)
      }
      if (calc.form.includes('schnellste')) expect(Math.abs(accelerationAt(fig.pieces, fig.tangent!)), where).toBeLessThan(1e-9)
      if (calc.form.includes('mittel')) expect(fig.secantSpan, where).toBeDefined()
    }
  })
})

// ---------------------------------------------------------------- frei

describe('Bewegungsfunktionen: freier Modus', () => {
  const engine = physCourseEngine(COURSE)
  it.each(LEVELS)('Stufe %i: jede Rechnung frei; Lösung in jeder passenden Einheit richtig, jeder Fehlerwert ist sein Fehler, gerundet richtig', (level) => {
    let seen = 0
    for (let i = 0; i < 1500; i++) {
      const ref = { level, seed: GENERATED_MIN + ((97 + i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (!ofPart(ref)) continue
      const where = `${level}-${ref.seed}`
      seen++
      expect(engine.hasFreeTask(ref), where).toBe(true)
      const answer = engine.prepareFree(ref).quantity!.answer
      const units = answer.units ?? []
      for (const u of units.filter((x) => x.factor)) expect(judgeQuantity(ratDiv(answer.value, u.factor!), u.id, answer).kind, `${where} in ${u.id}`).toBe('correct')
      for (const u of units.filter((x) => !x.factor)) expect(judgeQuantity(answer.value, u.id, answer).kind, `${where} in ${u.id}`).toBe('unit')
      expect(answer.wrongs.length, where).toBeGreaterThan(0)
      for (const w of answer.wrongs) expect(judgeNumber(w.value, answer), `${where}: ${w.rule}`).toEqual({ kind: 'error', rule: w.rule })
      const content = engine.planGuidedTask(ref).steps.at(-1)!.choices.find((c) => c.correct)!.content
      const m = /= (-?[\d{},]+)\\,\\mathrm\{[^}]*\}\$$/.exec(content)!
      expect(judgeNumber(readNumber(m[1].replace('{,}', ','))!, answer).kind, `${where}: gerundet ${m[1]}`).toBe('correct')
    }
    expect(seen).toBeGreaterThan(80)
  })
})

// ---------------------------------------------------------------- Abwechslung, Katalog, Karten, Fragen

describe('Bewegungsfunktionen: Abwechslung, Katalog, Karten, Fragen', () => {
  it.each(LEVELS)('Stufe %i: viele Formen, keine zu häufig', (level) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 8000; i++) {
      const ref = { level, seed: GENERATED_MIN + ((i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (ofPart(ref)) forms.push(calcForm(PHYS_CALCS.generatedCalc(COURSE, ref)!))
    }
    const { distinct } = varietyStats(forms.slice(0, 200))
    const { maxShare } = varietyStats(forms)
    expect(distinct, `${distinct} Formen`).toBeGreaterThanOrEqual(65)
    expect(maxShare).toBeLessThanOrEqual(0.05)
  })

  it('Katalog: Baustein in allen drei Stufen, angekreuzt allein spielbar', () => {
    const { course } = courseById(COURSE)!
    expect(course.parts!.find((p) => p.id === PART)!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-funktionen')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS) {
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set([PART]))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe(PART)
        else expect(physTopic(COURSE)!.bank.questions.find((q) => seed >= 500000 && q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe(PART)
      }
    }
  })

  it('Karten des Bausteins: Beispiele lassen sich bauen, gehören zur Karte und zeigen das Bild', () => {
    for (const id of ['phys-ort-ableiten', 'phys-mittel-momentan', 'phys-umkehrpunkt', 'phys-geschwindigkeit-integrieren', 'phys-messpunkte']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc, `${id} ${e.phys.sub}`).not.toBeNull()
        expect(calc.task.cards, id).toContain(id)
        expect(calc.task.resultMotion, id).toBeDefined()
      }
    }
  })

  it('Fragen des Bausteins: Nummern ab 91 je Stufe, Zahlen nachgerechnet', () => {
    const { bank } = physTopic(COURSE)!
    const own = bank.questions.filter((q) => q.part === PART)
    expect(own.length).toBeGreaterThanOrEqual(12)
    for (const q of own) expect(q.no % 100, q.id).toBeGreaterThanOrEqual(91)
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(4)
    // x = 3t² + 2: v = 6t, a = 6; falsch 3 (Zahl vor t²)
    expect(deriv(deriv((t) => 3 * t * t + 2))(1)).toBeCloseTo(6, 6)
    // x = 20 − 4t: v = −4; nach 1 s Ort 16; x = 0 bei 5 s
    expect(deriv((t) => 20 - 4 * t)(2)).toBeCloseTo(-4, 6)
    expect([20 - 4 * 1, 20 / 4]).toEqual([16, 5])
    // x = t³: Mittel 0 bis 2 s 4 m/s, bei 2 s 12 m/s; falsch 6 (Mittel aus 0 und 12), 8 (Ort)
    expect((2 ** 3 - 0) / 2).toBe(4)
    expect(deriv((t) => t ** 3)(2)).toBeCloseTo(12, 6)
    expect([(0 + 12) / 2, 2 ** 3]).toEqual([6, 8])
    // v = 3t² + 2: a(2) = 12; falsch 7 (v/t), 3, 6
    expect(deriv((t) => 3 * t * t + 2)(2)).toBeCloseTo(12, 6)
    expect((3 * 4 + 2) / 2).toBe(7)
    // x = t³ − 6t² + 9t: v = 0 bei 1 und 3 s, a = 0 bei 2 s, a(1) = −6, v(0) = 9
    const v = (t: number) => 3 * t * t - 12 * t + 9
    expect([v(1), v(3), v(0)]).toEqual([0, 0, 9])
    expect([6 * 2 - 12, 6 * 1 - 12]).toEqual([0, -6])
    // v = 6 − 2t: v(3) = 0, a = −2
    expect(6 - 2 * 3).toBe(0)
    // Kugel 0 → 4 m → 1 m: Weg 7 m, Verschiebung 1 m; falsch 4, 5, 3
    expect(4 + (4 - 1)).toBe(7)
  })
})

// ---------------------------------------------------------------- Katalogbeispiele (docs/PLAN-M10.md, seit Schritt 2b-3)

describe('Bewegungsfunktionen: Katalogbeispiele', () => {
  it('Ableiten: (2t³)′ = 6t² richtig; 2t² ohne Faktor, 6t³ ohne kleinere Hochzahl; (t² + 5)′ = 2t + 5 mit stehendem Glied', () => {
    expect(polyLatex(deriveNoFactor([0, 0, 0, 2]))).toBe('2\\,t^2')
    expect(polyLatex(deriveKeepPower([0, 0, 0, 2]))).toBe('6\\,t^3')
    expect(polyLatex(deriveKeepConst([5, 0, 1]))).toBe('2\\,t + 5')
  })
  it('Integrieren: ∫6t² = 2t³, ohne Teilen 6t³; x = vt statt vt + x₀; C aus x(2 s) = 10 m', () => {
    expect(polyLatex(integrateNoDivide([0, 0, 6], 0))).toBe('6\\,t^3')
    // v(t) = 2t + 3 mit x(2) = 10: F(2) = 4 + 6 = 10, also C = 0; falsch C = 10 bzw. 20
    const F2 = 2 ** 2 + 3 * 2
    expect([10 - F2, 10, 10 + F2]).toEqual([0, 10, 20])
  })
  it('Einsetzen: x(3) = 2·3² + 4 = 22; ohne Quadrat 10, mit 2·t statt t² 16; Strecke 18 statt Ort 22', () => {
    expect(substLatex([4, 0, 2], 3)).toBe('2 \\cdot 3^2 + 4')
    expect([2 * 9 + 4, 2 * 3 + 4, 2 * 6 + 4, 22 - 4]).toEqual([22, 10, 16, 18])
  })
  it('Mittel und momentan: x = t³ von 1 bis 3 s: Δx = 26, v̄ = 13; durch t₂ 8,67; v(3) = 27; Mittel der Enden 15; falsch herum −13; nur Endort 27', () => {
    const x = (t: number) => t ** 3
    expect([x(3) - x(1), (x(3) - x(1)) / 2]).toEqual([26, 13])
    expect(26 / 3).toBeCloseTo(8.667, 3)
    expect([3 * 9, (3 + 27) / 2, x(1) - x(3), x(3)]).toEqual([27, 15, -26, 27])
  })
  it('Beschleunigung: x = 1,5t² gibt a = 3, nicht 1,5; v = 3t² + 2 bei 2 s: a = 12, v/t = 7', () => {
    expect(2 * 1.5).toBe(3)
    expect([6 * 2, (3 * 4 + 2) / 2]).toEqual([12, 7])
  })
  it('Umkehr: v = 3(t − 1)(t − 4): Lösungen 1 und 4 s, erste Umkehr bei 1 s; v = 1,5(t + 2)(t − 4): die negative −2 s liegt vor dem Start', () => {
    const v = (t: number) => 3 * (t - 1) * (t - 4)
    expect([v(1), v(4)].map(Math.abs)).toEqual([0, 0])
    expect(Math.abs(1.5 * (-2 + 2) * (-2 - 4))).toBe(0)
  })
  it('Weg mit Umkehr: 0 → 4 m → 1 m ergibt 7 m; Verschiebung 1 m; nur bis zur Umkehr 4 m', () => {
    expect([Math.abs(4 - 0) + Math.abs(1 - 4), Math.abs(1 - 0), Math.abs(4 - 0)]).toEqual([7, 1, 4])
  })
  it('Messpunkte: (2 s | 9 m), (6 s | 21 m): v = 3 m/s, x₀ = 3 m; Nullpunkt-Gerade 3,5; Kehrwert 0,333; erster Wert 9; x₁ + v t₁ = 15', () => {
    const v = (21 - 9) / (6 - 2)
    expect([v, 9 - v * 2]).toEqual([3, 3])
    expect(21 / 6).toBe(3.5)
    expect(4 / 12).toBeCloseTo(0.333, 3)
    expect(9 + v * 2).toBe(15)
  })
  it('Steigung und Achsenabschnitt vertauscht: v = 2 m/s, x₀ = 5 m gibt 2t + 5, vertauscht 5t + 2; bei 3 s 11 statt 17 m', () => {
    expect(polyLatex([5, 2])).toBe('2\\,t + 5')
    expect(polyLatex([2, 5])).toBe('5\\,t + 2')
    expect([2 * 3 + 5, 5 * 3 + 2]).toEqual([11, 17])
  })
  it('Startwert vergessen: x = vt statt vt + x₀ (3 m/s, 4 m, 5 s: 15 statt 19 m); beim Integrieren von a = 2 m/s² mit v₀ = 6 m/s bei 3 s 6 statt 12 m/s', () => {
    expect([3 * 5, 3 * 5 + 4]).toEqual([15, 19])
    expect([integratePoly([2], 0)[1] * 3, polyAt(integratePoly([2], 6), 3)]).toEqual([6, 12])
  })
  it('Integriert statt abgeleitet und umgekehrt: x = t² gibt v = 2t, integriert t³/3; v = 2t + 3 mit x₀ = 1 gibt x = t² + 3t + 1, abgeleitet 2 + 1 = 3', () => {
    expect(polyLatex(derivePoly([0, 0, 1]))).toBe('2\\,t')
    expect(integratePoly([0, 0, 1], 0)[3]).toBeCloseTo(1 / 3, 12)
    expect(polyLatex(integratePoly([3, 2], 1))).toBe('t^2 + 3\\,t + 1')
    expect(derivePoly([3, 2])[0] + 1).toBe(3)
  })
  it('Startwerte vertauscht: a = 2 m/s², v₀ = 6 m/s, x₀ = 4 m: v(t) = 2t + 6, vertauscht 2t + 4; x(t) = t² + 6t + 4, vertauscht t² + 6t + 6', () => {
    expect(polyLatex(integratePoly([2], 6))).toBe('2\\,t + 6')
    expect(polyLatex(integratePoly([2], 4))).toBe('2\\,t + 4')
    expect(polyLatex(integratePoly([6, 2], 4))).toBe('t^2 + 6\\,t + 4')
    expect(polyLatex(integratePoly([6, 2], 6))).toBe('t^2 + 6\\,t + 6')
  })
  it('Falsche Funktion und Mittel statt momentan: x = t² + 2t + 1 bei 3 s: v = 8 m/s, Ort 16 als v, (16 − 1)/3 = 5 als Mittel', () => {
    const x: readonly number[] = [1, 2, 1]
    expect(polyAt(derivePoly(x), 3)).toBe(8)
    expect(polyAt(x, 3)).toBe(16)
    expect((polyAt(x, 3) - polyAt(x, 0)) / 3).toBe(5)
  })
  it('Bedingungen: x = t³ − 6t² + 9t + 2: v = 0 bei 1 und 3 s (Umkehr), a = 0 bei 2 s (dort v = −3 m/s), x = 0 nie im Fenster', () => {
    const x: readonly number[] = [2, 9, -6, 1]
    const v = derivePoly(x)
    const a = derivePoly(v)
    expect([polyAt(v, 1), polyAt(v, 3)]).toEqual([0, 0])
    expect(polyAt(a, 2)).toBe(0)
    expect(polyAt(v, 2)).toBe(-3)
    for (let t = 0; t <= 4; t += 0.01) expect(polyAt(x, t)).toBeGreaterThan(0)
  })
})
