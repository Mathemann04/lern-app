import { describe, expect, it } from 'vitest'
import { entryAnswer, examState, gradeExam, itemsOf, totalPoints, truthOf, withAnswer } from '../exam/grade.ts'
import type { ExamAnswers, ExamTask } from '../exam/types.ts'
import { examErrorInfo, examTaskFor } from '../exam/bySubject.ts'
import { type FrameTask, MECH_BLOCK_IDS, buildFrameTask } from '../mech/frameTasks.ts'
import { type MehrteiligTask, buildMehrteiligTask, hingeSign } from '../mech/gelenkTasks.ts'
import type { PLoad, Unknown } from '../mech/planar.ts'
import { createRng } from '../random/rng.ts'
import { blockSeed } from '../tasks/taskNumber.ts'
import { MECH_EXAM_TASKS, mechErrorInfo, mechExamTask } from './index.ts'
import { multiPartFrom } from './multiPart.ts'
import { supportReactionsFrom } from './supportReactions.ts'

// Klausuraufgaben 3 und 4 der Mechanik (M11 Schritt 4a): Werte gegen eine eigene Gleichgewichtsrechnung (Streckenlasten numerisch
// zusammengezählt), Folgefehler, Eintippen, nichts verraten, Abwechslung

// ---------------------------------------------------------------- unabhängige Gleichgewichtsrechnung

type Wrench = { readonly x: number; readonly y: number; readonly m: number }
const rad = (deg: number) => (deg * Math.PI) / 180
// Kraft (fx, fy) im Punkt (x, y), Moment um (px, py)
const force = (fx: number, fy: number, x: number, y: number, [px, py]: readonly [number, number]): Wrench => ({ x: fx, y: fy, m: (x - px) * fy - (y - py) * fx })
const add = (list: readonly Wrench[]): Wrench => list.reduce((s, w) => ({ x: s.x + w.x, y: s.y + w.y, m: s.m + w.m }), { x: 0, y: 0, m: 0 })

function loadWrench(l: PLoad, p: readonly [number, number]): Wrench {
  if (l.kind === 'moment') return { x: 0, y: 0, m: l.m }
  if (l.kind === 'line') {
    const n = 2000
    const dx = (l.x2 - l.x1) / n
    return add(
      Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n
        const q = l.q0 * (l.shape === 'rect' ? 1 : l.shape === 'rise' ? t : 1 - t)
        return force(0, -q * dx, l.x1 + t * (l.x2 - l.x1), l.y, p)
      }),
    )
  }
  return force(l.magnitude * Math.cos(rad(l.dir.theta)), l.magnitude * Math.sin(rad(l.dir.theta)), l.at.x, l.at.y, p)
}
function unknownWrench(u: Unknown, v: number, p: readonly [number, number]): Wrench {
  if (u.kind === 'm') return { x: 0, y: 0, m: v }
  const theta = u.kind === 'fx' ? 0 : u.kind === 'fy' ? 90 : u.dir.theta
  return force(v * Math.cos(rad(theta)), v * Math.sin(rad(theta)), u.at.x, u.at.y, p)
}
const POINT = [1.3, -0.7] as const

// ---------------------------------------------------------------- Antworten

// Aufgabe der Reihe nach beantworten: immer die erwartete Antwort (mit den eigenen Werten richtig weitergerechnet), außer bei pick
function follow(task: ExamTask, pick: Readonly<Record<string, string>> = {}): ExamAnswers {
  let answers: ExamAnswers = {}
  for (const item of itemsOf(task)) {
    const state = examState(task, answers).find((s) => s.item.id === item.id)!
    answers = withAnswer(task, answers, item.id, pick[item.id] ?? state.build!.expected)
  }
  return answers
}
const stateOf = (task: ExamTask, answers: ExamAnswers) => new Map(examState(task, answers).map((s) => [s.item.id, s]))
const wrongIds = (task: ExamTask, id: string) => {
  const { build } = truthOf(task).get(id)!
  return build.options.filter((o) => o.id !== build.correct)
}

type Case<B> = { readonly base: B; readonly task: ExamTask; readonly key: string }
const frames: Case<FrameTask>[] = []
for (const block of MECH_BLOCK_IDS)
  for (let s = 1; s <= 25; s++) {
    const base = buildFrameTask({ level: 4, seed: blockSeed(block, s) })
    const task = supportReactionsFrom(base, createRng(`t${block}${s}`), `t${block}${s}`)
    if (task) frames.push({ base, task, key: `${block} ${s}` })
  }
const parts: Case<MehrteiligTask>[] = []
for (let s = 1; s <= 120; s++) {
  const base = buildMehrteiligTask({ level: 4, seed: blockSeed('mehrteilig', s) })
  const task = multiPartFrom(base, createRng(`m${s}`), `m${s}`)
  if (task) parts.push({ base, task, key: String(s) })
}
const unknownsOfParts = (b: MehrteiligTask) => b.model.sups.flatMap((s) => s.us.map((u) => ({ u, part: s.part })))
const idOf = (name: string) => (name === 'F_{Gx}' ? 'd-gx' : name === 'F_{Gy}' ? 'd-gy' : `c-${name.replace(/[^A-Za-z]/g, '').toLowerCase()}`)

describe('Klausuraufgaben der Mechanik (M11 Schritt 4a)', () => {
  it('genug geeignete Aufgaben aus jedem Baustein', () => {
    for (const block of MECH_BLOCK_IDS) expect(frames.filter((f) => f.key.startsWith(`${block} `)).length, block).toBeGreaterThan(3)
    expect(parts.length).toBeGreaterThan(60)
  })

  it('Aufgabe zur Nummer: gleich bei gleicher Nummer, Punkte, Antworten eindeutig, bekannte Fehler, alles richtig gibt alle Punkte', () => {
    expect(MECH_EXAM_TASKS).toEqual([3, 4])
    expect(mechExamTask(5, 1)).toBeNull()
    for (const no of MECH_EXAM_TASKS)
      for (let seed = 1; seed <= 60; seed++) {
        const task = examTaskFor('mechanik', no, seed)!
        expect(mechExamTask(no, seed)).toBe(task)
        expect(totalPoints(task)).toBe(no === 3 ? 10 : 12)
        for (const part of task.parts) expect(part.items.reduce((s, i) => s + i.points, 0)).toBe(part.points)
        expect(task.statics).toBeDefined()
        expect(task.resultStatics).toBeDefined()
        for (const [id, { build }] of truthOf(task)) {
          const name = `${no}/${seed} ${id}`
          expect(build.options.length, name).toBeGreaterThanOrEqual(3)
          expect(new Set(build.options.map((o) => o.id)).size, name).toBe(build.options.length)
          for (const o of build.options) {
            expect(o.content, name).not.toMatch(/NaN|undefined|Infinity|-0[^{\d]/)
            if (o.id === build.correct) expect(o.errorRuleId, name).toBeUndefined()
            else expect(examErrorInfo(o.errorRuleId ?? '')?.why, `${name}: ${o.errorRuleId}`).toBeDefined()
          }
          expect(build.explanation.detailed, name).not.toMatch(/NaN|undefined|Infinity/)
        }
        const result = gradeExam(task, follow(task))
        expect(result.points).toBe(result.max)
      }
    expect(mechErrorInfo('gibt-es-nicht')).toBeNull()
  })

  it('Lagerreaktionen: im Gleichgewicht mit den Lasten, Betrag und Winkel passen dazu', () => {
    for (const { base, task, key } of frames) {
      const truth = truthOf(task)
      const num = (id: string) => truth.get(id)!.option.value as number
      const id = (u: Unknown) => (u.name === base.target.name ? 'b-wert' : u.kind === 'fx' ? 'b-fx' : 'b-fy')
      const sum = add([...base.frame.loads.map((l) => loadWrench(l, POINT)), ...base.solution.unknowns.map((u) => unknownWrench(u, num(id(u)), POINT))])
      expect(Math.abs(sum.x), key).toBeLessThan(0.02)
      expect(Math.abs(sum.y), key).toBeLessThan(0.02)
      expect(Math.abs(sum.m), key).toBeLessThan(0.15)
      expect(num('c-betrag'), key).toBeCloseTo(Math.hypot(num('b-fx'), num('b-fy')), 1)
      const a = rad(num('c-winkel'))
      expect(Math.hypot(num('c-betrag') * Math.cos(a) - num('b-fx'), num('c-betrag') * Math.sin(a) - num('b-fy')), key).toBeLessThan(0.1)
    }
  })

  it('Mehrteiliges Tragwerk: beide Teile für sich im Gleichgewicht', () => {
    for (const { base, task, key } of parts) {
      const truth = truthOf(task)
      const num = (name: string) => truth.get(idOf(name))!.option.value as number
      for (const k of [0, 1] as const) {
        const s = hingeSign(base.partsScene, k)
        const sum = add([
          ...base.partsScene.loads.filter((_, i) => base.partsScene.loadPart[i] === k).map((l) => loadWrench(l, POINT)),
          ...unknownsOfParts(base).filter((x) => x.part === k).map(({ u }) => unknownWrench(u, num(u.name), POINT)),
          force(s * num('F_{Gx}'), s * num('F_{Gy}'), base.partsScene.hinge.x, base.partsScene.hinge.y, POINT),
        ])
        expect(Math.hypot(sum.x, sum.y), `${key} Teil ${k}`).toBeLessThan(0.04)
        expect(Math.abs(sum.m), `${key} Teil ${k}`).toBeLessThan(0.25)
      }
    }
  })

  it('Folgefehler Aufgabe 3: falsche Gleichung kostet nur ihren Punkt, die Kräfte passen zum eigenen Wert', () => {
    let changed = 0
    for (const { base, task, key } of frames) {
      for (const wrong of wrongIds(task, 'b-momente')) {
        const answers = follow(task, { 'b-momente': wrong.id })
        const result = gradeExam(task, answers)
        expect(result.points, `${key}: ${wrong.id}`).toBe(9)
        const states = stateOf(task, answers)
        const num = (id: string) => states.get(id)!.chosen!.value as number
        if (num('b-wert') !== truthOf(task).get('b-wert')!.option.value) changed++
        const id = (u: Unknown) => (u.name === base.target.name ? 'b-wert' : u.kind === 'fx' ? 'b-fx' : 'b-fy')
        const sum = add([...base.frame.loads.map((l) => loadWrench(l, POINT)), ...base.solution.unknowns.map((u) => unknownWrench(u, num(id(u)), POINT))])
        // die Kräftegleichungen gehen mit dem eigenen Wert auf (die Momentengleichung nicht)
        expect(Math.hypot(sum.x, sum.y), `${key}: ${wrong.id}`).toBeLessThan(0.15)
        expect(Math.abs(num('c-betrag') - Math.hypot(num('b-fx'), num('b-fy'))), key).toBeLessThan(0.15)
      }
    }
    expect(changed).toBeGreaterThan(frames.length)
  })

  it('Folgefehler Aufgabe 4: Abzählen, Gleichung und jede Lagerreaktion, danach passt alles zu den eigenen Werten', () => {
    for (const { base, task, key } of parts) {
      for (const wrong of wrongIds(task, 'a-zaehlen')) {
        const { n, a, z } = wrong.value as { n: number; a: number; z: number }
        const answers = follow(task, { 'a-zaehlen': wrong.id })
        const verdict = stateOf(task, answers).get('a-urteil')!.chosen!.content
        const f = 3 * n - a - z
        expect(verdict, key).toBe(`$f = ${f}$: ${f === 0 ? 'statisch bestimmt' : f < 0 ? `${-f}-fach statisch unbestimmt` : 'verschieblich'}`)
        expect(gradeExam(task, answers).points, key).toBe(11)
      }
      const first = itemsOf(task).filter((i) => i.id.startsWith('c-') && !/start/.test(i.id))
      for (const item of first.slice(0, 4)) {
        const wrong = wrongIds(task, item.id)[0]
        const answers = follow(task, { [item.id]: wrong.id })
        expect(gradeExam(task, answers).points, `${key} ${item.id}: ${wrong.id}`).toBe(12 - item.points)
        if (!item.id.startsWith('c-momente')) continue
        // nach einer falschen Momentengleichung gehen die Kräftesummen am Ganzen und am Teil mit den Gelenkkräften auf
        const states = stateOf(task, answers)
        const num = (name: string) => states.get(idOf(name))!.chosen!.value as number
        const whole = add([...base.partsScene.loads.map((l) => loadWrench(l, POINT)), ...unknownsOfParts(base).map(({ u }) => unknownWrench(u, num(u.name), POINT))])
        expect(Math.hypot(whole.x, whole.y), `${key} ${item.id}`).toBeLessThan(0.3)
      }
    }
  })

  it('mehrere Fehler zugleich: Antworten bleiben eindeutig, die erwartete und die richtige stehen immer dabei', () => {
    for (const { task, key } of [...frames.slice(0, 60), ...parts.slice(0, 60)]) {
      const rng = createRng(`mehrere:${key}`)
      let answers: ExamAnswers = {}
      for (const item of itemsOf(task)) {
        const build = examState(task, answers).find((s) => s.item.id === item.id)!.build!
        const ids = build.options.map((o) => o.id)
        expect(new Set(ids).size, `${key} ${item.id}`).toBe(ids.length)
        expect(ids.length, `${key} ${item.id}`).toBeGreaterThanOrEqual(3)
        expect(ids).toContain(build.expected)
        expect(ids).toContain(build.correct)
        for (const o of build.options) expect(o.content).not.toMatch(/NaN|undefined|Infinity/)
        answers = withAnswer(task, answers, item.id, rng.pick(ids))
      }
      const result = gradeExam(task, answers)
      expect(result.points).toBeLessThanOrEqual(result.max)
    }
  })

  it('Eintippen: richtige Zahl, Winkel um eine Umdrehung verschoben, knapp daneben, nicht ausgerechnet, typischer Fehler, Folgefehler', () => {
    const tex = (v: number) => String(v).replace('.', '{,}')
    for (const { task, key } of [...frames.slice(0, 50), ...parts.slice(0, 40)]) {
      const truth = truthOf(task)
      const typed = follow(task, Object.fromEntries([...truth].filter(([, t]) => t.build.entries).map(([id, t]) => [id, entryAnswer([[tex(t.option.value as number)]])])))
      const all = gradeExam(task, typed)
      expect(all.points, key).toBe(all.max)
    }
    const { task } = frames[0]
    const truth = truthOf(task)
    const value = (id: string) => truth.get(id)!.option.value as number
    const one = (id: string, latex: string) => gradeExam(task, follow(task, { [id]: entryAnswer([[latex]]) })).parts.flatMap((p) => p.items).find((i) => i.item.id === id)!
    expect(one('c-winkel', tex(Number((value('c-winkel') - 360).toFixed(1))))).toMatchObject({ status: 'richtig', points: 1 })
    expect(one('c-betrag', tex(Number((value('c-betrag') * 1.025).toFixed(3))))).toMatchObject({ status: 'richtig', points: 1, close: true })
    expect(one('c-betrag', `${tex(value('c-betrag'))}+1-1`)).toMatchObject({ status: 'teilweise', points: 0.5 })
    const wrong = wrongIds(task, 'c-betrag')[0]
    expect(one('c-betrag', tex(wrong.value as number))).toMatchObject({ status: 'falsch', points: 0, chosen: { errorRuleId: wrong.errorRuleId } })
    // eigener falscher Wert ohne typischen Fehler: danach wird mit ihm weitergerechnet
    for (const { task: t, base, key } of frames.slice(0, 50)) {
      if (base.target.name.startsWith('M_')) continue
      const own = 17.31
      const answers = follow(t, { 'b-wert': entryAnswer([[tex(own)]]) })
      expect(gradeExam(t, answers).points, key).toBe(9)
      const states = stateOf(t, answers)
      const num = (id: string) => states.get(id)!.chosen!.value as number
      const u = base.solution.unknowns.find((x) => x.name === base.target.name)!
      const sum = add([...base.frame.loads.map((l) => loadWrench(l, POINT)), unknownWrench(u, own, POINT), { x: num('b-fx'), y: num('b-fy'), m: 0 }])
      expect(Math.hypot(sum.x, sum.y), key).toBeLessThan(0.02)
    }
  })

  it('grob gerundet: Der erste Wert um 3 % oder 0,8 % daneben zählt, und mit ihm richtig weitergerechnet gibt es alle Punkte', () => {
    const tex = (v: number) => String(v).replace('.', '{,}')
    let moved = 0
    let exact = 0
    for (const factor of [1.03, 1.008, 0.97])
      for (const { task, key } of [...frames.slice(0, 80), ...parts.slice(0, 80)]) {
        const truth = truthOf(task)
        const first = itemsOf(task).find((i) => truth.get(i.id)!.build.entries)!
        const typed = Number(((truth.get(first.id)!.option.value as number) * factor).toFixed(3))
        const answers = follow(task, { [first.id]: entryAnswer([[tex(typed)]]) })
        const states = stateOf(task, answers)
        expect(states.get(first.id)!.chosen!.value, key).toBe(typed)
        const result = gradeExam(task, answers)
        // trifft die Zahl genau einen typischen Fehler, kostet das ihren eigenen Punkt, aber keinen danach
        const own = result.parts.flatMap((p) => p.items).find((i) => i.item.id === first.id)!
        if (own.status !== 'richtig') expect(own.chosen?.errorRuleId, `${key} ${typed}`).toBeDefined()
        else exact++
        const reached = result.max - (own.status === 'richtig' ? 0 : first.points)
        expect(result.points, `${key} ${first.id} ${typed}`).toBe(reached)
        // die wahren Werte danach zählen auch
        const rest = itemsOf(task).filter((i) => truth.get(i.id)!.build.entries && i.id !== first.id)
        const real = follow(task, Object.fromEntries([[first.id, entryAnswer([[tex(typed)]])], ...rest.map((i) => [i.id, entryAnswer([[tex(truth.get(i.id)!.option.value as number)]])])]))
        expect(gradeExam(task, real).points, `${key} wahre Werte`).toBe(reached)
        if (rest.some((i) => states.get(i.id)!.chosen!.value !== truth.get(i.id)!.option.value)) moved++
      }
    expect(moved).toBeGreaterThan(300)
    expect(exact).toBeGreaterThan(440)
  })

  it('grob gerundet weitergerechnet: eigenes Gleichgewicht mit dem eingetippten Wert (Aufgabe 3)', () => {
    for (const { task, base, key } of frames.slice(0, 120)) {
      const typed = Number(((truthOf(task).get('b-wert')!.option.value as number) * 1.03).toFixed(3))
      const states = stateOf(task, follow(task, { 'b-wert': entryAnswer([[String(typed).replace('.', '{,}')]]) }))
      const num = (id: string) => states.get(id)!.chosen!.value as number
      const id = (u: Unknown) => (u.name === base.target.name ? 'b-wert' : u.kind === 'fx' ? 'b-fx' : 'b-fy')
      const sum = add([...base.frame.loads.map((l) => loadWrench(l, POINT)), ...base.solution.unknowns.map((u) => unknownWrench(u, num(id(u)), POINT))])
      expect(Math.hypot(sum.x, sum.y), key).toBeLessThan(0.03)
    }
  })

  it('Winkel: knapp daneben gilt auch um eine Umdrehung versetzt, Anzeige und Wert jeder Antwort sind dieselbe Zahl', () => {
    for (const { task, key } of frames.slice(0, 80)) {
      const angle = truthOf(task).get('c-winkel')?.option.value as number | undefined
      if (angle === undefined) continue
      for (const v of [angle + 1, angle - 359, angle + 361]) {
        const answers = follow(task, { 'c-winkel': entryAnswer([[String(Number(v.toFixed(1))).replace('.', '{,}')]]) })
        expect(gradeExam(task, answers).parts.flatMap((p) => p.items).find((i) => i.item.id === 'c-winkel'), `${key} ${v}`).toMatchObject({ status: 'richtig', close: true })
      }
    }
    for (const { task, key } of [...frames, ...parts])
      for (const { build } of truthOf(task).values())
        if (build.entries) for (const o of build.options) expect(Number(/= (-?[\d{},]+)/.exec(o.content)![1].replace('{,}', '.')), `${key} ${o.content}`).toBe(o.value)
  })

  it('Gelenkkraft: Die Frage nennt den Teil, an dem gerechnet wird, und Folgefehler gehen an diesem Teil auf', () => {
    for (const { base, task, key } of parts.slice(0, 120)) {
      const lager = itemsOf(task).filter((i) => i.id.startsWith('c-f'))
      for (const item of lager) {
        const answers = follow(task, { [item.id]: wrongIds(task, item.id)[0].id })
        const states = stateOf(task, answers)
        const body = /Rechne am (linken|rechten) Teil/.exec(states.get('d-gx')!.item.question)![1] === 'linken' ? 0 : 1
        const s = hingeSign(base.partsScene, body)
        const num = (name: string) => states.get(idOf(name))!.chosen!.value as number
        const sum = add([
          ...base.partsScene.loads.filter((_, i) => base.partsScene.loadPart[i] === body).map((l) => loadWrench(l, POINT)),
          ...unknownsOfParts(base).filter((x) => x.part === body).map(({ u }) => unknownWrench(u, num(u.name), POINT)),
          force(s * num('F_{Gx}'), s * num('F_{Gy}'), base.partsScene.hinge.x, base.partsScene.hinge.y, POINT),
        ])
        expect(Math.hypot(sum.x, sum.y), `${key} ${item.id}`).toBeLessThan(0.1)
      }
      // Zahl der Fragen verriete a und z: bis zum Abzählen ohne einzelne Zeilen
      expect(task.parts.map((p) => p.hideItems ?? false), key).toEqual([false, false, true, true])
    }
  })

  it('verrät nichts: Was die Unbekannten oder eine gewählte Gleichung nennt, erscheint erst nach der Frage davor', () => {
    for (const no of MECH_EXAM_TASKS)
      for (let seed = 1; seed <= 40; seed++) {
        const task = mechExamTask(no, seed)!
        const truth = truthOf(task)
        for (const p of task.parts) expect(p.prompt).not.toMatch(/F_|M_|\\sum|=/)
        for (const item of itemsOf(task)) {
          if (/F_|M_|\\sum|\$S\$|getrennt|beiden Teile/.test(item.question)) {
            expect(item.hideQuestion, `${no}/${seed} ${item.id}`).toBe(true)
            expect(item.dependsOn.length, `${no}/${seed} ${item.id}`).toBeGreaterThan(0)
          }
          // keine Frage nennt das Ergebnis einer anderen
          for (const [id, t] of truth) if (t.build.entries) expect(item.question, `${item.id} nennt ${id}`).not.toContain(t.option.content.slice(1, -1).split(' = ')[1])
        }
      }
  })

  it('Abwechslung: fast jede Aufgabe hat eine eigene Form, alle Arten von Tragwerken und Lagern kommen vor', () => {
    for (const no of MECH_EXAM_TASKS) {
      const forms = Array.from({ length: 100 }, (_, i) => mechExamTask(no, 1000 + i)!.form!)
      expect(new Set(forms).size, String(no)).toBeGreaterThan(90)
      const words = no === 3 ? ['einspannung', 'schraeglager', 'seil', 'rahmen', 'einzelmoment', 'streckenlast'] : ['drei', 'haengt', 'einspannung', 'rahmen', 'bogen', 'mast']
      for (const w of words) expect(forms.some((f) => f.includes(w)), `${no}: ${w}`).toBe(true)
      // Gleichungssystem (Dreigelenkrahmen mit Festlagern auf verschiedener Höhe) kommt vor
      if (no === 4) expect(Array.from({ length: 100 }, (_, i) => itemsOf(mechExamTask(4, 1000 + i)!)).filter((x) => x.some((i) => i.id === 'c-momente-2')).length).toBeGreaterThan(3)
    }
  })
})
