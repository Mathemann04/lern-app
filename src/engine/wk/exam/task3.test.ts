import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { examState, gradeExam, itemsOf, totalPoints, truthOf } from '../../exam/grade.ts'
import type { ExamAnswers, ExamOption, ExamTask } from '../../exam/types.ts'
import { parseRichText } from '../../explain/richText.ts'
import { ratToNumber } from '../../rational.ts'
import { wkFigureById } from '../figures.ts'
import { type TensilePointKind, parseTensileSpec, sortPoints, tensilePoint } from '../tensile.ts'
import { wkErrorInfo, wkExamTask } from './index.ts'
import { TASK3_POINTS, buildTask3, valueOfContent } from './task3.ts'

// Klausuraufgabe 3 „Zugversuch“ (M5 Schritt 4c): Aufbau und Punkte, alles richtig gibt alle Punkte, Gegenprobe aus den Angaben der
// Aufgabe (nicht über die Rechenwege der Engine), Stellen gegen die Kennwerte der Kurve, Folgefehler, nichts verraten, Abwechslung

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1)
const TASKS = SEEDS.map((seed) => ({ seed, task: buildTask3(seed) }))

const itemOf = (task: ExamTask, id: string) => itemsOf(task).find((it) => it.id === id)!
const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, { option }]) => [id, option.id]))
const valueOf = (o: ExamOption) => ratToNumber(valueOfContent(o.content)!)
// Kraft in N im Lösungsweg der Schraube: genau als ganze Zahl, nie gerundet hinter „=“
function forceInNewton(detailed: string): number {
  const m = /= (\d+)\\,\\mathrm\{N\}/.exec(detailed)
  expect(m, detailed).not.toBeNull()
  return Number(m![1])
}
const rel = (a: number, b: number) => Math.abs(a / b - 1)

// Zahl hinter einem Zeichen in einem Text der Aufgabe, z. B. „F_m = 31{,}4\,\mathrm{kN}“ → 31,4
function given(text: string, symbol: string): number {
  const at = text.indexOf(`${symbol} = `)
  if (at < 0) throw new Error(`${symbol} fehlt in ${text}`)
  const match = /^-?\d+(?:\{,\}\d+)?/.exec(text.slice(at + symbol.length + 3))!
  return Number(match[0].replace('{,}', '.'))
}

// Messwerte aus der Ausgangslage
function measured(task: ExamTask) {
  const t = task.intro
  const sharp = t.includes('F_{eH}')
  return {
    sharp,
    d0: given(t, 'd_0'),
    l0: given(t, 'L_0'),
    fYield: given(t, sharp ? 'F_{eH}' : 'F_{p0{,}2}'),
    fLow: sharp ? given(t, 'F_{eL}') : null,
    fMax: given(t, 'F_m'),
    fBreak: given(t, 'F_\\text{Bruch}'),
    lu: given(t, 'L_u'),
    du: given(t, 'd_u'),
  }
}

function expectKatex(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  for (const segment of parseRichText(text).flat())
    if (segment.kind === 'math') expect(() => katex.renderToString(segment.latex, { throwOnError: true, strict: 'error' }), `${context}: ${segment.latex}`).not.toThrow()
}

describe('Klausuraufgabe 3 „Zugversuch“', () => {
  it('liegt unter Nummer 3, hat 10 Punkte in vier Teilen und gültige Bilder', () => {
    expect(wkExamTask(3, 5)).toBe(buildTask3(5))
    for (const { task } of TASKS) {
      expect(totalPoints(task)).toBe(TASK3_POINTS)
      expect(task.parts.map((p) => p.id)).toEqual(['a', 'b', 'c', 'd'])
      expect(task.parts.map((p) => p.points)).toEqual([4, 2, 2, 2])
      for (const part of task.parts) expect(part.items.reduce((s, it) => s + it.points, 0)).toBe(part.points)
      expect(wkFigureById(task.figure!)).toBeTruthy()
      expect(task.figure).toMatch(/^wk-zv:[^,]+,lupe,n-/)
      expect(task.resultFigures!.length).toBe(1)
      for (const id of task.resultFigures!) expect(wkFigureById(id), id).toBeTruthy()
      const ids = itemsOf(task).map((it) => it.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('jede Frage hat mindestens drei verschiedene Antworten, die richtige ohne Fehler, jeder Fehler mit Namen; alles setzt KaTeX', () => {
    for (const { seed, task } of TASKS) {
      for (const text of [task.intro, task.note, ...task.parts.map((p) => p.prompt)]) expectKatex(text, String(seed))
      for (const [id, { build, option }] of truthOf(task)) {
        const where = `${seed} ${id}`
        expect(build.options.length, where).toBeGreaterThanOrEqual(3)
        expect(new Set(build.options.map((o) => o.id)).size, where).toBe(build.options.length)
        expect(option.errorRuleId, where).toBeUndefined()
        expect(build.expected, where).toBe(build.correct)
        for (const o of build.options.filter((x) => x.id !== option.id)) {
          expect(o.errorRuleId, `${where}: ${o.content}`).toBeDefined()
          expect(wkErrorInfo(o.errorRuleId!), `${where}: ${o.errorRuleId}`).not.toBeNull()
        }
        expect(itemOf(task, id).paperFirst, where).toBe(true)
        for (const text of [itemOf(task, id).question, build.explanation.detailed, build.explanation.short, ...build.options.map((o) => o.content)]) expectKatex(text, where)
      }
    }
  })

  it('alles richtig gibt alle Punkte', () => {
    for (const { seed, task } of TASKS) expect(gradeExam(task, truthAnswers(task)).points, String(seed)).toBe(TASK3_POINTS)
  })

  it('Gegenprobe a) und b): Kennwerte aus den Messwerten der Angabe, falsche mindestens 6 % daneben', () => {
    for (const { seed, task } of TASKS) {
      const m = measured(task)
      const truth = truthOf(task)
      const s0 = (Math.PI * m.d0 * m.d0) / 4
      const su = (Math.PI * m.du * m.du) / 4
      const expected: Record<string, number> = {
        'a-querschnitt': s0,
        'a-streckgrenze': (1000 * m.fYield) / s0,
        'a-zugfestigkeit': (1000 * m.fMax) / s0,
        'a-verhaeltnis': m.fYield / m.fMax,
        'b-bruchdehnung': (100 * (m.lu - m.l0)) / m.l0,
        'b-einschnuerung': (100 * (s0 - su)) / s0,
      }
      expect(m.l0, String(seed)).toBe(5 * m.d0)
      for (const [id, value] of Object.entries(expected)) {
        const { build, option } = truth.get(id)!
        // drei gültige Ziffern
        expect(rel(valueOf(option), value), `${seed} ${id}`).toBeLessThan(0.006)
        for (const o of build.options.filter((x) => x.id !== option.id)) expect(rel(valueOf(o), valueOf(option)), `${seed} ${id} ${o.content}`).toBeGreaterThanOrEqual(0.06)
      }
      // Streckgrenze und Verhältnis passen zur Art der Probe
      expect(itemOf(task, 'a-streckgrenze').question, String(seed)).toContain(m.sharp ? 'R_{eH}' : 'R_{p0,2}')
      expect(task.parts[0].prompt).toContain(m.sharp ? 'R_{eH}' : 'R_{p0,2}')
    }
  })

  it('Gegenprobe c): die richtige Stelle aus den Nummern im Bild, die höchste Nennspannung am Maximum der Kurve', () => {
    const asked: Readonly<Record<string, TensilePointKind>> = {
      'obere Streckgrenze': 'ReH',
      'untere Streckgrenze': 'ReL',
      'Dehngrenze': 'Rp',
      'bleibend': 'ReH',
      'Lüdersbereich': 'ReL',
      'Einschnürung': 'Rm',
      'höchsten Wert': 'Rm',
    }
    for (const { seed, task } of TASKS) {
      const [specText, , numbers] = task.figure!.slice('wk-zv:'.length).split(',')
      const spec = parseTensileSpec(specText)!
      const kinds = numbers.slice(2).split('.') as TensilePointKind[]
      expect(sortPoints(kinds)).toEqual(kinds)
      const truth = truthOf(task)
      const answers: TensilePointKind[] = []
      for (const item of task.parts[2].items) {
        const key = Object.keys(asked).find((k) => item.question.includes(k))!
        expect(key, `${seed} ${item.question}`).toBeDefined()
        const kind = asked[key]
        answers.push(kind)
        expect(truth.get(item.id)!.option.content, `${seed} ${item.id}`).toBe(`Stelle ${kinds.indexOf(kind) + 1}`)
        expect(truth.get(item.id)!.build.options.map((o) => o.content)).toEqual(kinds.map((_, i) => `Stelle ${i + 1}`))
      }
      // zwei verschiedene Stellen; bei der Dehngrenze steht die falsche Stelle bei 0,2 % Gesamtdehnung zur Wahl
      expect(answers[0]).not.toBe(answers[1])
      if (answers[0] === 'Rp') expect(kinds).toContain('tot02')
      // R_m ist die höchste der nummerierten Stellen
      const sigma = (k: TensilePointKind) => tensilePoint(spec, k)!.sigma
      for (const k of kinds) if (k !== 'Rm') expect(sigma(k), `${seed} ${k}`).toBeLessThan(sigma('Rm'))
    }
  })

  it('Gegenprobe d): Werte der Festigkeitsklasse aus der Angabe', () => {
    for (const { seed, task } of TASKS) {
      const truth = truthOf(task)
      const prompt = task.parts[3].prompt
      if (truth.has('d-kraft')) {
        const [x, y] = /(\d+)\.(\d)/.exec(prompt)!.slice(1).map(Number)
        const s0 = given(prompt, 'S_0')
        expect(valueOf(truth.get('d-streckgrenze')!.option), String(seed)).toBe(10 * x * y)
        expect(rel(valueOf(truth.get('d-kraft')!.option), (10 * x * y * s0) / 1000), String(seed)).toBeLessThan(0.006)
        expect(forceInNewton(truth.get('d-kraft')!.build.explanation.detailed), String(seed)).toBe(10 * x * y * s0)
      } else {
        const [rm, re] = [given(prompt, 'R_m'), given(prompt, 'R_e')]
        expect(valueOf(truth.get('d-erste-zahl')!.option), String(seed)).toBe(rm / 100)
        expect(valueOf(truth.get('d-zweite-zahl')!.option), String(seed)).toBeCloseTo((10 * re) / rm, 9)
      }
    }
  })

  it('Folgefehler a): mit falschem S₀ weitergerechnete Spannungen zählen, das ganz richtige auch', () => {
    let checked = 0
    for (const { seed, task } of TASKS.slice(0, 60)) {
      const m = measured(task)
      const truth = truthOf(task)
      const area = truth.get('a-querschnitt')!
      for (const wrong of area.build.options.filter((o) => o.id !== area.option.id)) {
        checked++
        const s0 = valueOf(wrong)
        let answers: Record<string, string> = { ...truthAnswers(task), 'a-querschnitt': wrong.id }
        for (const [id, force] of [
          ['a-streckgrenze', m.fYield],
          ['a-zugfestigkeit', m.fMax],
        ] as const) {
          const state = examState(task, answers as ExamAnswers).find((x) => x.item.id === id)!
          const build = state.build!
          const own = build.options.find((o) => o.id === build.expected)!
          expect(rel(valueOf(own), (1000 * force) / s0), `${seed} ${id}`).toBeLessThan(0.006)
          expect(build.options.length, `${seed} ${id}`).toBeGreaterThanOrEqual(3)
          expect(build.options.some((o) => o.id === truth.get(id)!.option.id), `${seed} ${id}`).toBe(true)
          // keine zwei Antworten, die fast gleich aussehen
          const values = build.options.map(valueOf)
          for (const [i, a] of values.entries()) for (const b of values.slice(i + 1)) expect(rel(a, b), `${seed} ${id}`).toBeGreaterThanOrEqual(0.03)
          answers = { ...answers, [id]: build.expected }
        }
        // S₀ kürzt sich im Verhältnis: mit den eigenen Spannungen bleibt es (bis auf Rundung) das richtige
        const ratio = examState(task, answers as ExamAnswers).find((x) => x.item.id === 'a-verhaeltnis')!.build!
        expect(ratio.expected).toBe(ratio.correct)
        const result = gradeExam(task, answers)
        expect(result.points, String(seed)).toBe(TASK3_POINTS - 1)
        expect(result.parts[0].items.filter((r) => r.status === 'folgefehler').length + result.parts[0].items.filter((r) => r.status === 'richtig').length).toBe(3)
      }
    }
    expect(checked).toBeGreaterThanOrEqual(150)
  })

  it('Folgefehler a): das Verhältnis mit einer falschen Streckgrenze zählt', () => {
    let checked = 0
    for (const { seed, task } of TASKS.slice(0, 60)) {
      const truth = truthOf(task)
      const re = truth.get('a-streckgrenze')!
      const rm = valueOf(truth.get('a-zugfestigkeit')!.option)
      for (const wrong of re.build.options.filter((o) => o.id !== re.option.id)) {
        const own = valueOf(wrong) / rm
        const answers = { ...truthAnswers(task), 'a-streckgrenze': wrong.id }
        const build = examState(task, answers as ExamAnswers).find((x) => x.item.id === 'a-verhaeltnis')!.build!
        if (rel(own, valueOf(truth.get('a-verhaeltnis')!.option)) < 0.03) continue
        checked++
        expect(rel(valueOf(build.options.find((o) => o.id === build.expected)!), own), `${seed} ${wrong.content}`).toBeLessThan(0.006)
        expect(build.options.some((o) => o.id === build.correct)).toBe(true)
        expect(build.options.length).toBeGreaterThanOrEqual(3)
        const result = gradeExam(task, { ...answers, 'a-verhaeltnis': build.expected })
        expect(result.points, String(seed)).toBe(TASK3_POINTS - 1)
      }
    }
    expect(checked).toBeGreaterThanOrEqual(100)
  })

  it('Folgefehler d): die Kraft mit einer falsch gelesenen Streckgrenze zählt', () => {
    let checked = 0
    for (const { seed, task } of TASKS) {
      const truth = truthOf(task)
      if (!truth.has('d-kraft')) continue
      const s0 = given(task.parts[3].prompt, 'S_0')
      const re = truth.get('d-streckgrenze')!
      for (const wrong of re.build.options.filter((o) => o.id !== re.option.id)) {
        checked++
        const answers = { ...truthAnswers(task), 'd-streckgrenze': wrong.id }
        const build = examState(task, answers as ExamAnswers).find((x) => x.item.id === 'd-kraft')!.build!
        expect(rel(valueOf(build.options.find((o) => o.id === build.expected)!), (valueOf(wrong) * s0) / 1000), `${seed} ${wrong.content}`).toBeLessThan(0.006)
        expect(forceInNewton(build.explanation.detailed), `${seed} ${wrong.content}`).toBeCloseTo(valueOf(wrong) * s0, 6)
        expect(build.options.some((o) => o.id === build.correct)).toBe(true)
        expect(gradeExam(task, { ...answers, 'd-kraft': build.expected }).points, String(seed)).toBe(TASK3_POINTS - 1)
      }
    }
    expect(checked).toBeGreaterThanOrEqual(100)
  })

  it('Fragen und Aufträge verraten kein Ergebnis einer früheren Frage und keine Stelle', () => {
    for (const { seed, task } of TASKS) {
      const truth = truthOf(task)
      const items = itemsOf(task)
      items.forEach((item, i) => {
        expect(item.question, `${seed} ${item.id}`).not.toMatch(/Stelle \d/)
        for (const earlier of items.slice(0, i)) {
          const formula = /\$([^$]+)\$/.exec(truth.get(earlier.id)!.option.content)?.[1]
          if (formula) expect(item.question, `${seed} ${item.id} nach ${earlier.id}`).not.toContain(formula)
        }
      })
      for (const part of task.parts) expect(part.prompt, String(seed)).not.toMatch(/Stelle \d/)
    }
  })

  it('Abwechslung: alle vier Werkstoffgruppen, beide Arten von Kurven und Schrauben, unter 200 Aufgaben mindestens 150 Formen', () => {
    const groups = new Map<string, number>()
    const curves = new Map<string, number>()
    const questions = new Set<string>()
    const bolts = new Map<string, number>()
    const forms = new Map<string, number>()
    for (const { task } of TASKS) {
      const [, cls, , asked, bolt] = task.form!.split('|')
      groups.set(cls, (groups.get(cls) ?? 0) + 1)
      const sharp = task.figure!.includes('ReH')
      curves.set(sharp ? 'aus' : 'stetig', (curves.get(sharp ? 'aus' : 'stetig') ?? 0) + 1)
      questions.add(asked)
      const kind = bolt.split(':')[0]
      bolts.set(kind, (bolts.get(kind) ?? 0) + 1)
      forms.set(task.form!, (forms.get(task.form!) ?? 0) + 1)
    }
    expect([...groups.keys()].sort()).toEqual(['aluminium', 'baustahl', 'titan', 'verguetung'])
    for (const n of groups.values()) expect(n).toBeGreaterThanOrEqual(30)
    for (const n of curves.values()) expect(n).toBeGreaterThanOrEqual(70)
    expect(questions.size).toBeGreaterThanOrEqual(7)
    expect([...bolts.keys()].sort()).toEqual(['last', 'zurueck'])
    for (const n of bolts.values()) expect(n).toBeGreaterThanOrEqual(70)
    expect(forms.size).toBeGreaterThanOrEqual(150)
    expect(Math.max(...forms.values())).toBeLessThanOrEqual(4)
  })
})
