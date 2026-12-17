import { describe, expect, it } from 'vitest'
import { examState, gradeExam, itemsOf, totalPoints, truthOf } from '../../exam/grade.ts'
import type { ExamAnswers, ExamTask } from '../../exam/types.ts'
import { wkFigureById } from '../figures.ts'
import { coolingText } from '../generators/zustand.ts'
import { DIAGRAM_TYPE_NAMES, type DiagramType, coolingEvents, diagramOf, eutecticStructure, fieldOrder, phaseSystemById, stateAt } from '../phaseDiagram.ts'
import { WK_EXAM_TASKS, wkErrorInfo, wkExamTask } from './index.ts'
import { TASK9_POINTS, buildTask9 } from './task9.ts'

// Klausuraufgabe 9 „Zustandsdiagramm“ (M5 Schritt 3c): Aufbau und Punkte, alles richtig gibt alle Punkte, Gegenprobe durch
// Abtasten des Diagramms (nicht über die Rechenwege der Engine), Folgefehler beim Hebel, Fragen verraten nichts, Abwechslung

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1)
const TASKS = SEEDS.map((seed) => ({ seed, task: buildTask9(seed) }))

const systemOf = (task: ExamTask) => phaseSystemById(/^wk-zd:([^,]+)/.exec(task.figure!)![1])!
const c0Of = (task: ExamTask) => Number(/c_0 = (\d+)\\,\\%/.exec(task.note)![1])
const tOf = (task: ExamTask) => Number(/T = (\d+)\\,\^\\circ/.exec(task.parts[3].prompt)![1])
// Legierung im markierten Punkt (Teil d)
const c1Of = (task: ExamTask) => Number(/c_1 = (\d+)\\,\\%/.exec(task.parts[3].prompt)![1])
// erste Zahl einer Antwort, z. B. „etwa $12\,\%$ B“ → 12, „$54{,}5\,\%$“ → 54,5
const numberOf = (content: string) => Number(/-?\d+(?:\{,\}\d+)?/.exec(content)![0].replace('{,}', '.'))
const itemOf = (task: ExamTask, id: string) => itemsOf(task).find((it) => it.id === id)!
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// Antworten mit lauter richtigen
function truthAnswers(task: ExamTask): Record<string, string> {
  return Object.fromEntries([...truthOf(task)].map(([id, { option }]) => [id, option.id]))
}

// Grenze des Felds bei T, vom Punkt in d) aus nach links (dir −1) oder rechts (dir 1) abgetastet
function boundary(task: ExamTask, dir: -1 | 1): number {
  const d = diagramOf(systemOf(task))
  const [c0, t] = [c1Of(task), tOf(task)]
  const id = stateAt(d, c0, t)!.field.id
  let c = c0
  while (c + dir * 0.01 >= 0 && c + dir * 0.01 <= 100 && stateAt(d, c + dir * 0.01, t)?.field.id === id) c += dir * 0.01
  return c
}

describe('Klausuraufgabe 9 „Zustandsdiagramm“', () => {
  it('liegt unter Nummer 9, hat 12 Punkte in fünf Teilen und gültige Bilder', () => {
    expect(Object.keys(WK_EXAM_TASKS)).toEqual(['3', '9'])
    expect(wkExamTask(9, 3)).toBe(buildTask9(3))
    expect(wkExamTask(1, 3)).toBeNull()
    for (const { task } of TASKS) {
      expect(totalPoints(task)).toBe(TASK9_POINTS)
      expect(task.parts.map((p) => p.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
      expect(task.parts.map((p) => p.points)).toEqual([2, 2, 2, 4, 2])
      for (const part of task.parts) expect(part.items.reduce((s, it) => s + it.points, 0)).toBe(part.points)
      expect(wkFigureById(task.figure!)).toBeTruthy()
      expect(task.figure).toBe(`wk-zd:${systemOf(task).id},leer,nummern,p${c1Of(task)}@${tOf(task)}`)
      for (const id of task.resultFigures!) expect(wkFigureById(id), id).toBeTruthy()
      const ids = itemsOf(task).map((it) => it.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('jede Frage hat mindestens drei verschiedene Antworten, die richtige ohne Fehler, jeder Fehler mit Namen', () => {
    for (const { seed, task } of TASKS) {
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
      }
    }
  })

  it('alles richtig gibt alle Punkte', () => {
    for (const { seed, task } of TASKS) {
      const result = gradeExam(task, truthAnswers(task))
      expect(result.points, String(seed)).toBe(TASK9_POINTS)
    }
  })

  it('Gegenprobe a) bis c): Typ, Felder an ihren Nummern, Abkühlkurve aus den Ereignissen der Senkrechten', () => {
    for (const { seed, task } of TASKS) {
      const s = systemOf(task)
      const d = diagramOf(s)
      const truth = truthOf(task)
      expect(truth.get('a-typ')!.option.content, String(seed)).toBe(cap(DIAGRAM_TYPE_NAMES[s.type]))
      for (const item of task.parts[1].items) {
        const n = Number(/Feld (\d+)/.exec(item.question)![1])
        const field = d.fields.find((f) => f.id === fieldOrder(d)[n - 1])!
        expect(truth.get(item.id)!.option.content, `${seed} Feld ${n}`).toBe(`$${field.latex}$: ${field.name}`)
        // nie die reine Schmelze (dort gäbe es keine falschen Antworten)
        expect(field.phases.every((p) => p.id === 'S')).toBe(false)
      }
      expect(task.parts[1].prompt).toContain(`Feldern ${/Feld (\d+)/.exec(task.parts[1].items[0].question)![1]} und`)
      const kinds = coolingEvents(d, c0Of(task)).map((e) => e.kind)
      expect(truth.get('c-abkuehlkurve')!.option.content, String(seed)).toBe(coolingText(kinds))
    }
  })

  it('Gegenprobe d): Feld im markierten Punkt, Enden der Konode abgetastet, Anteil über Kreuz aus den abgelesenen Enden', () => {
    for (const { seed, task } of TASKS) {
      const d = diagramOf(systemOf(task))
      const [c0, t] = [c1Of(task), tOf(task)]
      const truth = truthOf(task)
      const field = stateAt(d, c0, t)!.field
      expect(field.phases.length, String(seed)).toBe(2)
      expect(truth.get('d-feld')!.option.content).toBe(`$${field.latex}$: ${field.name}`)
      const left = numberOf(truth.get('d-links')!.option.content)
      const right = numberOf(truth.get('d-rechts')!.option.content)
      expect(Math.abs(left - boundary(task, -1)), `${seed} links`).toBeLessThanOrEqual(0.51)
      expect(Math.abs(right - boundary(task, 1)), `${seed} rechts`).toBeLessThanOrEqual(0.51)
      expect(truth.get('d-links')!.option.value).toBe(left)
      // falsche Enden mindestens einen Strich (10 %) neben dem richtigen
      for (const id of ['d-links', 'd-rechts']) {
        const { build, option } = truth.get(id)!
        for (const o of build.options.filter((x) => x.id !== option.id)) expect(Math.abs((o.value as number) - (option.value as number)), `${seed} ${id}`).toBeGreaterThanOrEqual(10)
      }
      const leftAsked = itemOf(task, 'd-anteil').question.includes('linken')
      const expected = leftAsked ? (100 * (right - c0)) / (right - left) : (100 * (c0 - left)) / (right - left)
      const share = truth.get('d-anteil')!
      expect(numberOf(share.option.content), `${seed} Anteil`).toBeCloseTo(expected, 0)
      for (const o of share.build.options.filter((x) => x.id !== share.option.id)) expect(Math.abs(numberOf(o.content) - expected) / expected, `${seed} ${o.content}`).toBeGreaterThanOrEqual(0.05)
    }
  })

  // Ein falsch abgelesenes Ende liegt meist auf der falschen Seite von c₀ (anderes Ende, c₀ selbst); dann rechnet der Anteil mit den
  // richtigen Enden weiter. Folgefehler gibt es nur, wenn beide Enden beiderseits von c₀ bleiben (meist das Spiegelbild).
  it('Folgefehler in d): mit einem falschen Ende weitergerechnet zählt der Anteil, das ganz richtige auch', () => {
    let checked = 0
    for (const { seed, task } of TASKS) {
      const c0 = c1Of(task)
      const truth = truthOf(task)
      const [links, rechts] = [truth.get('d-links')!, truth.get('d-rechts')!]
      const wrongLeft = links.build.options.find((o) => o.id !== links.option.id && (o.value as number) < c0)
      const wrongRight = rechts.build.options.find((o) => o.id !== rechts.option.id && (o.value as number) > c0)
      const wrong = wrongLeft ?? wrongRight
      if (!wrong) continue
      checked++
      const answers: Record<string, string> = { ...truthAnswers(task), [wrongLeft ? 'd-links' : 'd-rechts']: wrong.id }
      const state = examState(task, answers as ExamAnswers).find((x) => x.item.id === 'd-anteil')!
      const right = wrongLeft ? numberOf(rechts.option.content) : (wrong.value as number)
      const left = wrongLeft ? (wrong.value as number) : numberOf(links.option.content)
      const leftAsked = itemOf(task, 'd-anteil').question.includes('linken')
      const own = leftAsked ? (100 * (right - c0)) / (right - left) : (100 * (c0 - left)) / (right - left)
      const expected = state.build!.options.find((o) => o.id === state.build!.expected)!
      expect(numberOf(expected.content), String(seed)).toBeCloseTo(own, 0)
      expect(state.build!.options.length, String(seed)).toBeGreaterThanOrEqual(3)
      // das ganz richtige Ergebnis steht auch zur Wahl
      expect(state.build!.options.some((o) => o.id === truth.get('d-anteil')!.option.id)).toBe(true)
      const withOwn = gradeExam(task, { ...answers, 'd-anteil': state.build!.expected })
      const partD = withOwn.parts.find((p) => p.part.id === 'd')!
      expect(partD.items.find((r) => r.item.id === 'd-anteil')!.status, String(seed)).toBe(state.build!.expected === state.build!.correct ? 'richtig' : 'folgefehler')
      expect(partD.points, String(seed)).toBe(3)
      expect(withOwn.points).toBe(TASK9_POINTS - 1)
    }
    expect(checked).toBeGreaterThanOrEqual(5)
  })

  it('Gegenprobe e): Primärkristalle und ihr Anteil aus dem Gefüge der Engine, Erstarrungsintervall durch Abtasten der Senkrechten', () => {
    for (const { seed, task } of TASKS) {
      const s = systemOf(task)
      const d = diagramOf(s)
      const c0 = c0Of(task)
      const truth = truthOf(task)
      const ids = task.parts[4].items.map((it) => it.id)
      if (ids[0] === 'e-primaer') {
        const st = eutecticStructure(d, c0)!
        expect(truth.get('e-primaer')!.option.content, String(seed)).toContain(`${st.primary.symbol}-`)
        expect(numberOf(truth.get('e-anteil')!.option.content), String(seed)).toBeCloseTo(100 * st.wPrimary, 0)
        continue
      }
      expect(ids).toEqual(['e-ende', 'e-intervall'])
      // von oben abtasten: Beginn = erste Temperatur mit Kristallen, Ende = erste ohne Schmelze
      let [start, end] = [NaN, NaN]
      for (let t = s.tMax; t > s.tMin; t -= 0.25) {
        const state = stateAt(d, c0, t)
        if (!state) continue
        if (Number.isNaN(start) && state.phases.some((p) => p.phase.id !== 'S')) start = t
        if (Number.isNaN(end) && !state.phases.some((p) => p.phase.id === 'S')) end = t
      }
      // Knicke werden auf 10 °C gerundet abgelesen
      expect(Math.abs(numberOf(truth.get('e-intervall')!.option.content) - (start - end)), String(seed)).toBeLessThanOrEqual(11)
    }
  })

  it('Fragen und Aufträge verraten weder den Typ noch das Ergebnis einer früheren Frage desselben Teils', () => {
    const revealing = ['eutekt', 'peritekt', 'Linse', 'Mischkristall', 'Solvus', 'Solidus', 'Waagrechte', '\\alpha', '\\beta', 'α', 'β', 'A-Kristall', 'B-Kristall']
    for (const { seed, task } of TASKS) {
      const truth = truthOf(task)
      const texts = [task.intro, task.note, ...task.parts.flatMap((p) => [p.prompt, ...p.items.map((it) => it.question)])]
      for (const text of texts) for (const word of revealing) expect(text, `${seed}: ${word}`).not.toContain(word)
      for (const part of task.parts) {
        part.items.forEach((item, i) => {
          for (const earlier of part.items.slice(0, i)) {
            const answer = truth.get(earlier.id)!.option.content.split(':')[0]
            const formula = /\$([^$]+)\$/.exec(answer)?.[1] ?? answer
            expect(item.question, `${seed} ${item.id} nach ${earlier.id}`).not.toContain(formula)
          }
        })
      }
    }
  })

  // nach der unabhängigen Prüfung: Kurve, Feld in d) und Teil e) dürfen nicht immer gleich sein und nicht am Typ hängen
  it('Abwechslung: drei Typen, Abkühlkurven, Felder in d), Teil e) nicht am Typ, unter 200 Aufgaben mindestens 100 Formen', () => {
    const types = new Map<DiagramType, number>()
    const kinds = new Set<string>()
    const forms = new Map<string, number>()
    const curves = new Map<string, number>()
    const withMelt = { d: 0, all: 0 }
    const eByFamily = new Set<string>()
    const ends = new Set<string>()
    for (const { task } of TASKS) {
      const s = systemOf(task)
      const truth = truthOf(task)
      types.set(s.type, (types.get(s.type) ?? 0) + 1)
      kinds.add(task.parts[4].items[0].id)
      forms.set(task.form!, (forms.get(task.form!) ?? 0) + 1)
      const curve = truth.get('c-abkuehlkurve')!.option.content
      curves.set(curve, (curves.get(curve) ?? 0) + 1)
      withMelt.all++
      if (truth.get('d-feld')!.option.content.startsWith('$S')) withMelt.d++
      eByFamily.add(`${s.type === 'peritectic' ? 'peri' : 'eu'}:${task.parts[4].items[0].id}`)
      if (truth.has('e-ende')) ends.add(truth.get('e-ende')!.option.content)
    }
    expect(curves.size).toBeGreaterThanOrEqual(4)
    expect(Math.max(...curves.values())).toBeLessThanOrEqual(0.7 * TASKS.length)
    expect(withMelt.d).toBeGreaterThanOrEqual(0.25 * withMelt.all)
    expect([...eByFamily].sort()).toEqual(['eu:e-ende', 'eu:e-primaer', 'peri:e-ende'])
    expect(ends.size).toBeGreaterThanOrEqual(3)
    expect([...types.keys()].sort()).toEqual(['eutectic', 'eutecticSolubility', 'peritectic'])
    for (const n of types.values()) expect(n).toBeGreaterThanOrEqual(30)
    expect([...kinds].sort()).toEqual(['e-ende', 'e-primaer'])
    expect(forms.size).toBeGreaterThanOrEqual(100)
    expect(Math.max(...forms.values())).toBeLessThanOrEqual(6)
  })
})
