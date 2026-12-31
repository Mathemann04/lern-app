import { describe, expect, it } from 'vitest'
import { examErrorInfo, examTaskFor } from '../../exam/bySubject.ts'
import { examState, gradeExam, itemsOf, numberAnswer, openAnswer, sequenceAnswer, truthOf, withAnswer } from '../../exam/grade.ts'
import type { ExamAnswers, ExamItemBuild, ExamTask } from '../../exam/types.ts'
import { cardById } from '../../explain/cards.ts'
import { ratToNumber } from '../../rational.ts'
import { METAL_PROPERTIES } from '../castMetals.ts'
import { konFigure } from '../figures.ts'
import { expectExplanation, expectRenderable } from '../topicSuite.ts'
import { KON_EXAM_TASKS } from './index.ts'
import { isRational } from './shared.ts'

// Klausuraufgaben 1 bis 4, 10 und 12 (M15 Schritt 4), 9 (Schritt 5), 11 (Schritt 6), 7 (Schritt 7), 6 (Schritt 8), 5 (Schritt 9): Aufbau, Punkte, Bilder, Folgefehler, nichts verraten, Abwechslung. Die
// Rechnungen prüft konExamRechnung.test.ts aus dem Text nach.

const POINTS: Readonly<Record<number, number>> = { 1: 11, 2: 7, 3: 7, 4: 10, 5: 5, 6: 5, 7: 8, 9: 8, 10: 8, 11: 8, 12: 8 }
const NUMBERS = Object.keys(KON_EXAM_TASKS).map(Number)
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1)
const german = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',')

// richtige Antwort einer Frage, wahlweise eingetippt
const rightAnswer = (build: ExamItemBuild, typed = false): string => {
  if (build.open) return openAnswer(build.open.keys.map((k) => k.id))
  if (build.sequence) return sequenceAnswer(build.sequence.order)
  return typed && build.numeric ? numberAnswer(german(ratToNumber(build.numeric.value))) : build.correct
}
function answerAll(task: ExamTask, typed = false): ExamAnswers {
  let answers: ExamAnswers = {}
  for (const [id, { build }] of truthOf(task)) answers = withAnswer(task, answers, id, rightAnswer(build, typed))
  return answers
}
const unitOf = (content: string) => content.replace(/[\d{},]|\\,/g, '')
const contentOf = (build: ExamItemBuild) => build.options.find((o) => o.id === build.correct)!.content

describe.each(NUMBERS)('Klausuraufgabe %i in Konstruktion 1', (no) => {
  const tasks = SEEDS.map((seed) => ({ seed, task: KON_EXAM_TASKS[no](seed) }))

  it('gleiche Nummer, gleiche Aufgabe; Punkte stimmen je Teil und zusammen; auch über das Fach erreichbar', () => {
    for (const { seed, task } of tasks) {
      expect(task.parts.reduce((s, p) => s + p.points, 0), `${seed}`).toBe(POINTS[no])
      for (const p of task.parts) expect(p.items.reduce((s, x) => s + x.points, 0), `${seed} ${p.id}`).toBe(p.points)
      const ids = itemsOf(task).map((x) => x.id)
      expect(new Set(ids).size, `${seed}`).toBe(ids.length)
    }
    expect(examTaskFor('konstruktion', no, 7)?.form).toBe(tasks[6].task.form)
  })

  it('alles richtig gibt alle Punkte, gewählt und eingetippt', () => {
    for (const { seed, task } of tasks)
      for (const typed of [false, true]) {
        const result = gradeExam(task, answerAll(task, typed))
        expect(result.points, `${seed} ${typed ? 'eingetippt' : 'gewählt'}: ${result.parts.flatMap((p) => p.items.filter((x) => x.points < x.item.points).map((x) => x.item.id))}`).toBe(POINTS[no])
      }
  })

  it('Texte, Karten, Bilder und Fehlernamen gibt es', () => {
    for (const { seed, task } of tasks) {
      const at = `${no}/${seed}`
      expectRenderable(task.intro, at)
      if (task.note) expectRenderable(task.note, at)
      const figures = [task.figure, ...(task.resultFigures ?? [])]
      for (const p of task.parts) expectRenderable(p.prompt, `${at} ${p.id}`)
      for (const { id, question, title, cards, figure } of itemsOf(task)) {
        const { build } = truthOf(task).get(id)!
        const here = `${at} ${id}`
        expectRenderable(question, here)
        expectRenderable(title!, here)
        expectExplanation(build.explanation, here)
        expect(cards?.length, here).toBeGreaterThan(0)
        for (const c of cards!) expect(cardById(c), `${here}: Karte ${c}`).toBeDefined()
        figures.push(figure, build.open?.figure, ...build.options.map((o) => o.figure), ...(build.sequence?.items.map((x) => x.figure) ?? []))
        for (const o of build.options) {
          expectRenderable(o.content, here)
          if (o.why) expectExplanation(o.why, here)
          if (o.errorRuleId) expect(examErrorInfo(o.errorRuleId), `${here}: ${o.errorRuleId}`).not.toBeNull()
        }
        for (const k of build.open?.keys ?? []) expectRenderable(k.text, here)
        if (build.open?.note) expectRenderable(build.open.note, here)
      }
      for (const f of figures) if (f) expect(konFigure(f), `${at}: Bild ${f}`).not.toBeNull()
    }
  })

  it('jede Frage hat genau eine richtige und mindestens zwei falsche Antworten; falsche Zahlen liegen deutlich daneben', () => {
    for (const { seed, task } of tasks)
      for (const [id, { build }] of truthOf(task)) {
        const here = `${no}/${seed} ${id}`
        if (build.open) {
          const max = itemsOf(task).find((x) => x.id === id)!.points
          expect(build.open.keys.reduce((s, k) => s + k.points, 0), here).toBeGreaterThanOrEqual(max)
          expect(build.open.keys.length, here).toBeGreaterThan(1)
          continue
        }
        if (build.sequence) {
          expect([...build.sequence.order].sort(), here).toEqual(build.sequence.items.map((x) => x.id).sort())
          expect(build.sequence.items.map((x) => x.id), here).not.toEqual(build.sequence.order)
          continue
        }
        expect(build.options.length, here).toBeGreaterThanOrEqual(3)
        expect(new Set(build.options.map((o) => o.id)).size, here).toBe(build.options.length)
        const right = build.options.find((o) => o.id === build.correct)!
        for (const o of build.options)
          // eine falsche Einheit darf die richtige Zahl haben („22 269 €“ statt Stück)
          if (o !== right && isRational(o.value) && isRational(right.value) && unitOf(o.content) === unitOf(right.content)) expect(Math.abs(ratToNumber(o.value) / ratToNumber(right.value) - 1), `${here}: ${o.content}`).toBeGreaterThan(0.03)
      }
  })

  it('keine Frage nennt das Ergebnis einer früheren oder späteren', () => {
    for (const { seed, task } of tasks) {
      const truth = truthOf(task)
      const items = itemsOf(task)
      for (const p of task.parts)
        for (const item of p.items) {
          const { build } = truth.get(item.id)!
          if (build.open || build.sequence) continue
          const right = contentOf(build)
          // „Stelle 2“, „Ja …“ oder eine ganz kurze Zahl kommt überall vor
          if (right.length < 8 || /^(Stelle|Teil|Bild|Fall) \d/.test(right)) continue
          // Kernverfahren: Die Fragen zum Aushärten nennen immer alle drei Namen in derselben Reihenfolge (eigener Test)
          if (no === 4 && item.id.startsWith('b-name')) continue
          const others = items.filter((x) => x.id !== item.id).map((x) => x.question)
          for (const text of [task.intro, task.note, ...task.parts.map((x) => x.prompt), ...others, item.question]) {
            // „Gebrauchseigenschaft, Gießeigenschaft oder keins von beiden?“ nennt alle Antworten, nicht die richtige
            const named = build.options.filter((o) => text.toLowerCase().includes(o.content.toLowerCase())).length
            expect(named === 1 && text.includes(right), `${no}/${seed} ${item.id}: „${right}“ steht in „${text}“`).toBe(false)
          }
        }
    }
  })

  it('Antwortlisten verraten nichts: Die richtige Antwort steht nicht als einzige gemeinsame in der Liste einer anderen Frage', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const task = KON_EXAM_TASKS[no](seed)
      const truth = truthOf(task)
      const items = itemsOf(task)
      const waits = (id: string): string[] => items.find((x) => x.id === id)!.dependsOn.flatMap((d) => [d, ...waits(d)])
      const lists = items.flatMap((item) => {
        const { build } = truth.get(item.id)!
        return build.open || build.sequence ? [] : [{ id: item.id, right: contentOf(build), all: build.options.map((o) => o.content) }]
      })
      for (const a of lists)
        for (const b of lists) {
          // Eine Frage, die erst nach dieser erscheint, verrät sie nicht mehr
          if (a.id === b.id || waits(b.id).includes(a.id)) continue
          expect(a.all.filter((x) => b.all.includes(x)), `${no}/${seed}: ${a.id} und ${b.id}`).not.toEqual([a.right])
        }
    }
  })

  it('Folgefehler: Wer mit einem eigenen falschen Ergebnis richtig weiterrechnet, bekommt die Punkte der nächsten Frage', () => {
    let followed = 0
    let asked = 0
    for (const { seed, task } of tasks) {
      const truth = truthOf(task)
      for (const item of itemsOf(task)) {
        // Zahl davor falsch gewählt, der Rest richtig
        for (const dep of item.dependsOn) {
          const before = truth.get(dep)!.build
          if (!before.numeric) continue
          for (const wrong of before.options.filter((o) => o.id !== before.correct)) {
            asked++
            let answers: ExamAnswers = {}
            for (const other of itemsOf(task)) {
              if (other.id === item.id) break
              const state = examState(task, answers).find((s) => s.item.id === other.id)!
              answers = withAnswer(task, answers, other.id, other.id === dep ? wrong.id : state.build!.open || state.build!.sequence ? rightAnswer(state.build!) : state.build!.expected)
            }
            const { build } = examState(task, answers).find((s) => s.item.id === item.id)!
            const here = `${no}/${seed} ${dep} = ${wrong.content} → ${item.id}`
            expect(new Set(build!.options.map((o) => o.id)).size, here).toBe(build!.options.length)
            expect(build!.options.length, here).toBeGreaterThanOrEqual(3)
            expect(build!.options.some((o) => o.id === build!.correct), here).toBe(true)
            expectExplanation(build!.explanation, here)
            const graded = gradeExam(task, withAnswer(task, answers, item.id, build!.expected)).parts.flatMap((p) => p.items).find((x) => x.item.id === item.id)!
            expect(graded.points, here).toBe(item.points)
            if (build!.expected !== build!.correct) {
              followed++
              expect(graded.status, here).toBe('folgefehler')
            }
          }
        }
      }
    }
    // Aufgaben mit Rechenketten rechnen wirklich weiter (bei einer Entscheidung bleibt sie mit falscher Zahl oft dieselbe)
    if (asked > 0) expect(followed / asked, `${followed} von ${asked}`).toBeGreaterThan(0.4)
    expect(asked > 0, `Aufgabe ${no}`).toBe([1, 2, 5, 6, 7, 9, 10, 11, 12].includes(no))
  })

  it('Abwechslung: 200 Nummern mit mindestens 100 Formen, keine über 3 %', () => {
    const forms = new Map<string, number>()
    for (let seed = 1; seed <= 200; seed++) {
      const { form } = KON_EXAM_TASKS[no](seed)
      forms.set(form!, (forms.get(form!) ?? 0) + 1)
    }
    expect(forms.size).toBeGreaterThanOrEqual(100)
    expect(Math.max(...forms.values())).toBeLessThanOrEqual(6)
  })
})

describe('Klausuraufgabe 4: Kernverfahren', () => {
  it('fragt nach dem Aushärten immer in derselben Reihenfolge, gleich wie die Bilder liegen', () => {
    const asked = new Set<string>()
    const pictures = new Set<string>()
    for (let seed = 1; seed <= 200; seed++) {
      const items = itemsOf(KON_EXAM_TASKS[4](seed))
      const cure = items.filter((x) => x.id.startsWith('b-haerten-'))
      if (cure.length === 0) continue
      asked.add(cure.map((x) => x.question).join('|'))
      pictures.add(items.find((x) => x.id === 'b-name-1')!.figure!)
    }
    expect(asked.size).toBe(1)
    expect(pictures.size).toBeGreaterThan(1)
  })
})

// Funde der inhaltlichen Prüfung (29.12.2026): Teile auf demselben Blatt, die sich gegenseitig beantworten
describe('Teile auf einem Blatt', () => {
  const sheets = (no: number, count = 400) => Array.from({ length: count }, (_, i) => ({ seed: i + 1, task: KON_EXAM_TASKS[no](i + 1), items: itemsOf(KON_EXAM_TASKS[no](i + 1)) }))
  const has = (items: readonly { readonly id: string }[], id: string) => items.some((x) => x.id === id)

  it('Aufgabe 3: Die Angaben zum Einteilen sagen nichts über Speisung, Schwindung oder den gesuchten Gussfehler', () => {
    const told = (id: string) => `${METAL_PROPERTIES.find((p) => p.id === id)!.told}.`
    let checked = 0
    for (const { seed, task, items } of sheets(3)) {
      const shown = items.filter((x) => x.id.startsWith('a-angabe')).map((x) => x.question)
      if (has(items, 'a-gruppen')) expect(has(items, 'b-lunker'), `${seed}`).toBe(true)
      if (shown.length === 0) continue
      checked++
      expect(shown, `${seed}`).toHaveLength(6)
      if (!has(items, 'b-ursache')) for (const id of ['speisen', 'schwinden']) expect(shown, `${seed}`).not.toContain(told(id))
      else {
        const name = truthOf(task).get('b-fehler-name')!.build.correct
        for (const [defect, id] of [['Gasporen', 'gas'], ['Warmriss', 'warmriss'], ['Kaltlauf', 'fliessen'], ['Lunker', 'speisen']]) if (name === defect) expect(shown, `${seed}`).not.toContain(told(id))
      }
    }
    expect(checked).toBeGreaterThan(40)
  })

  it('Aufgabe 3: Maßnahmen gegen Lunker erscheinen erst nach der Frage, was ohne Speisung passiert', () => {
    const open = sheets(3).filter(({ items }) => has(items, 'b-speisung'))
    expect(open.length).toBeGreaterThan(20)
    for (const { seed, task, items } of open) {
      expect(items.find((x) => x.id === 'b-massnahmen'), `${seed}`).toMatchObject({ dependsOn: ['b-speisung'], hideQuestion: true })
      expect(task.parts[1].prompt).not.toMatch(/Lunker|Hohlr|dick/)
    }
  })

  it('Aufgabe 4: Neben der Skizze der Form fragt nichts nach den offenen Stellen im Oberkasten', () => {
    const sketches = sheets(4).filter(({ items }) => has(items, 'b-skizze'))
    expect(sketches.length).toBeGreaterThan(40)
    for (const { seed, items } of sketches) expect(items.find((x) => x.id === 'a-grund')!.question, `${seed}`).not.toMatch(/Einguss|Speiser/)
  })

  it('Aufgabe 10: „Nichts“ steht nicht zur Wahl, wenn daneben nach der Änderung gefragt wird; der Fall zum Freistich folgt auf die Gründe', () => {
    let [holes, forms] = [0, 0]
    for (const { seed, task, items } of sheets(10)) {
      for (const item of items) {
        if (item.id.endsWith('-pruefen')) {
          holes++
          expect(truthOf(task).get(item.id)!.build.options.map((o) => o.content), `${seed}`).not.toContain('Nichts, so lässt sich das Loch fertigen')
        }
        if (item.id.endsWith('-form') && has(items, item.id.replace('-form', '-gruende')) && !has(items, item.id.replace('-form', '-stelle'))) {
          forms++
          expect(item, `${seed}`).toMatchObject({ dependsOn: [item.id.replace('-form', '-gruende')], hideQuestion: true })
        }
      }
    }
    expect(holes).toBeGreaterThan(20)
    expect(forms).toBeGreaterThan(20)
  })

  it('Aufgabe 12: Neben den Kostenfaktoren steht keine Rechnung mit Montagezeiten, beim Vertauschen nicht „Bei keinem Paar“', () => {
    let [factors, swaps] = [0, 0]
    for (const { seed, task, items } of sheets(12)) {
      if (items.some((x) => x.id.endsWith('-faktoren'))) {
        factors++
        expect(items.some((x) => /-(geraet|zeit|montage)$/.test(x.id)), `${seed}`).toBe(false)
      }
      const swap = items.find((x) => x.id.endsWith('-tausch'))
      if (!swap) continue
      swaps++
      expect(truthOf(task).get(swap.id)!.build.options.map((o) => o.content), `${seed}`).not.toContain('Bei keinem Paar')
    }
    expect(factors).toBeGreaterThan(20)
    expect(swaps).toBeGreaterThan(20)
  })
})

describe('Offene Antworten', () => {
  it('nichts abgehakt gibt keine Punkte, mehr Stichpunkte als nötig nie mehr als die Punkte der Frage', () => {
    let capped = 0
    for (const no of NUMBERS)
      for (const seed of SEEDS) {
        const task = KON_EXAM_TASKS[no](seed)
        for (const item of itemsOf(task)) {
          const { build } = truthOf(task).get(item.id)!
          if (!build.open || item.dependsOn.length > 0) continue
          const points = (ids: readonly string[]) => gradeExam(task, { [item.id]: openAnswer(ids) }).points
          expect(points([]), item.id).toBe(0)
          expect(points(build.open.keys.map((k) => k.id)), item.id).toBe(item.points)
          expect(points([build.open.keys[0].id]), item.id).toBe(Math.min(item.points, build.open.keys[0].points))
          if (build.open.keys.reduce((s, k) => s + k.points, 0) > item.points) capped++
        }
      }
    expect(capped).toBeGreaterThan(0)
  })
})

describe('Klausuraufgabe 7: kein Teil verrät einen anderen', () => {
  const tasks = Array.from({ length: 300 }, (_, i) => KON_EXAM_TASKS[7](i + 1))
  const ids = (task: ExamTask) => itemsOf(task).map((x) => x.id)
  // der ganze sichtbare Text eines Teils (Fragen und Antworten zur Wahl), wie er vor der Abgabe auf der Seite steht
  const visible = (task: ExamTask, part: string) => {
    const truth = truthOf(task)
    const { prompt, items } = task.parts.find((p) => p.id === part)!
    return [prompt, ...items.filter((x) => !x.hideQuestion).flatMap((x) => [x.question, ...(truth.get(x.id)!.build.open || truth.get(x.id)!.build.sequence ? [] : truth.get(x.id)!.build.options.map((o) => o.content))])].join(' ')
  }
  it('alle Arten kommen vor', () => {
    const all = new Set(tasks.flatMap(ids))
    for (const id of ['a-nennen', 'a-fall-1', 'a-erklaeren', 'b-nennen', 'b-fall-1', 'b-ordnen', 'b-variante', 'b-weitere', 'c-besser', 'c-abwaegen', 'c-wo', 'c-eintragen', 'c-verfahren', 'c-flaeche-4', 'c-abstand']) expect(all, id).toContain(id)
  })
  it('neben „Nenne sechs Anforderungen“ steht kein anderes Wort auf „-gerecht“, kein Zielkonflikt und keine Zielkosten', () => {
    for (const task of tasks.filter((t) => ids(t).includes('a-nennen'))) {
      expect(ids(task).some((id) => /^c-(besser|abwaegen|zielkosten)$/.test(id)), task.form).toBe(false)
      expect(visible(task, 'a').match(/[a-zäöü]+gerecht(?= sein)/g), task.form).toHaveLength(1)
      expect(visible(task, 'b') + visible(task, 'c'), task.form).not.toMatch(/gerecht/)
    }
  })
  it('neben Prinzipien und weiteren Maßnahmen steht in a) nichts vom Recyceln und in c) kein Zielkonflikt', () => {
    for (const task of tasks.filter((t) => !ids(t).includes('b-ordnen'))) {
      expect(visible(task, 'a'), task.form).not.toMatch(/recycling|Schrott/i)
      expect(ids(task).some((id) => /^c-(besser|abwaegen)$/.test(id)), task.form).toBe(false)
    }
  })
  it('Begriffe zum Erklären kommen nie von dort, wo b) oder c) sie braucht', () => {
    for (const task of tasks.filter((t) => ids(t).includes('a-erklaeren'))) {
      const { question } = itemsOf(task).find((x) => x.id === 'a-erklaeren')!
      if (ids(task).some((id) => /^c-(besser|abwaegen)$/.test(id))) expect(question, task.form).not.toMatch(/recycling|montage|kosten/)
      if (ids(task).some((id) => /^c-(eintragen|verfahren|flaeche-1|zielkosten)$/.test(id))) expect(question, task.form).not.toMatch(/kosten/)
    }
  })
  it('Kostentreppe: Was die andere Frage beantwortet, steht erst danach da; beim Eintragen kommt jede Zahl nur einmal vor', () => {
    for (const task of tasks) {
      const next = itemsOf(task).find((x) => x.id === 'c-folge')
      if (next) expect([next.hideQuestion, next.dependsOn], task.form).toEqual([true, ['c-verfahren']])
      const draw = itemsOf(task).find((x) => x.id === 'c-eintragen')
      if (!draw) continue
      expect([draw.hideQuestion, draw.dependsOn], task.form).toEqual([true, ['c-warum']])
      const numbers = truthOf(task).get(draw.id)!.build.options.map((o) => o.content.split(', ')[0])
      expect(new Set(numbers).size, task.form).toBe(numbers.length)
    }
  })
  it('die Rangfolge steht so im Lösungsweg, wie sie das Gesetz ordnet, und die Begründung vergleicht zwei gezeigte Vorschläge', () => {
    const order = ['vermeiden', 'wieder', 'recyceln', 'verbrennen', 'deponieren']
    const word: Readonly<Record<string, RegExp>> = { vermeiden: /vermeiden/, wieder: /wieder zu benutzen/, recyceln: /recyceln/, verbrennen: /verbrennen/, deponieren: /Deponie/ }
    for (const task of tasks.filter((t) => ids(t).includes('b-ordnen'))) {
      const shown = truthOf(task).get('b-ordnen')!.build.sequence!.order
      expect(shown, task.form).toEqual(order.filter((x) => shown.includes(x)))
      const { question } = itemsOf(task).find((x) => x.id === 'b-warum')!
      const compared = order.filter((x) => word[x].test(question))
      expect(compared, question).toHaveLength(2)
      expect(shown, question).toEqual(expect.arrayContaining(compared))
      // die bessere Stufe wird begründet: Sie steht vor „als“
      expect(question.split(', als ')[0], question).toMatch(word[compared[0]])
    }
  })
})

describe('Klausuraufgabe 1: Einteilung nach DIN 8580', () => {
  const tasks = Array.from({ length: 300 }, (_, i) => KON_EXAM_TASKS[1](i + 1))
  const din = tasks.filter((t) => itemsOf(t).some((x) => x.id.includes('-din')))
  it('steht in etwa der Hälfte der Aufgaben, in b) oder c), immer mit 3 Punkten', () => {
    expect(din.length / tasks.length).toBeGreaterThan(0.35)
    expect(din.length / tasks.length).toBeLessThan(0.6)
    const places = new Set(din.map((t) => t.parts.find((p) => p.items.some((x) => x.id.includes('-din')))!.id))
    expect([...places].sort()).toEqual(['b', 'c'])
    for (const t of din) expect(t.parts.find((p) => p.items.some((x) => x.id.includes('-din')))!.points).toBe(3)
  })
  it('Arbeitsgänge in a) nennen keine gefragte Gruppe, die Begründung verrät keine andere Einordnung', () => {
    for (const task of din) {
      const truth = truthOf(task)
      const groups = itemsOf(task).find((x) => x.id.endsWith('-din-gruppen'))
      if (groups) {
        const others = task.parts.filter((p) => !p.items.includes(groups)).flatMap((p) => [p.prompt, ...p.items.flatMap((x) => [x.question, ...(truth.get(x.id)!.build.open ? [] : truth.get(x.id)!.build.options.map((o) => o.content))])]).join(' ')
        for (const k of truth.get(groups.id)!.build.open!.keys) expect(others.toLowerCase(), `${task.form}: ${k.text}`).not.toContain(k.text.split(':')[0].toLowerCase())
      }
      const reason = itemsOf(task).find((x) => x.id.endsWith('-din-grund'))
      if (!reason) continue
      const named = /Hauptgruppe „([^“]+)“/.exec(reason.question)![1]
      for (const x of itemsOf(task).filter((i) => /-din-\d$/.test(i.id))) expect(contentOf(truth.get(x.id)!.build), task.form).not.toBe(named)
    }
  })
})
