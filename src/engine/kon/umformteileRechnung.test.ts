import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { BendFigure } from './bendFigures.ts'
import { after, checkStep, near, stepIn, tasksOf } from './bendRechnung.ts'
import { BEND_SPOTS } from './bendSpots.ts'
import { konErrorRulesOf } from './errorRules.ts'
import { SPOT_HARM } from './exam/task9.ts'
import { konFigure } from './figures.ts'
import { checkEquations, num, valueOf } from './texCheck.ts'
import { correctOf as correctChoice } from './topicSuite.ts'

// „Gestaltung von Umformteilen“, Teil Biegeteile (M15 Schritt 5), nachgerechnet: jede Zahl aus dem Aufgabentext und dem Bild mit eigenen
// Formeln, nie mit denen aus bending.ts.

const COURSE = 'kon-umformteile'
const KINDS = ['blechloch', 'blechmasse', 'teil-pruefen', 'blech-bild', 'blech-stelle']
const of = tasksOf(COURSE, KINDS, 700)
const correctOf = (s: GuidedStep) => correctChoice(s).content
const figureOf = <K extends BendFigure['kind']>(id: string | undefined, kind: K) => {
  const f = konFigure(id ?? '')
  expect(f?.kind, id).toBe(kind)
  return f as Extract<BendFigure, { kind: K }>
}
// Faustregeln der Vorlesung
const NEED = { stufe: (s: number, _r: number) => 1.2 * s, loch: (s: number, r: number) => r + 1.5 * s, schenkel: (_s: number, r: number) => 4 * r }
const ROUND = { ja: 'Ja, das Loch bleibt beim Biegen rund', nein: 'Nein, das Loch wird beim Biegen oval' }

describe('Umformteile: Umfang', () => {
  it('von jeder Art gibt es genug Aufgaben zum Nachrechnen', () => {
    for (const kind of KINDS) expect(of(kind).length, kind).toBeGreaterThan(40)
  })
})

describe('Umformteile: Loch neben der Biegung', () => {
  it('Abstand, Lochmitte, größtes Loch und die Entscheidung', () => {
    const seen = new Map<string, number>()
    const count = (id: string) => seen.set(id, (seen.get(id) ?? 0) + 1)
    for (const { task, form } of of('blechloch')) {
      const text = task.situation!
      const [s, r, d] = [after(text, / aus /), after(text, /Innenradius /), after(text, /(?:mit einem|ein) Loch von /)]
      const need = NEED.loch(s, r)
      const planned = /bis zur Lochmitte \$/.test(text) ? after(text, /bis zur Lochmitte /) : null
      const have = planned === null ? null : planned - s - d / 2
      for (const step of task.steps) {
        count(step.id)
        switch (step.id) {
          case 'blechloch-abstand':
            checkStep(step, need, 0.005, form)
            break
          case 'blechloch-vorhanden':
            checkStep(step, have!, 1e-9, form)
            break
          case 'blechloch-mitte':
            checkStep(step, need + s + d / 2, 0.005, form)
            break
          case 'blechloch-durchmesser': {
            // Probe: mit diesem Durchmesser liegt der Rand genau auf der Grenze
            const most = 2 * (planned! - s - need)
            checkStep(step, most, 0.005, form)
            near(planned! - s - most / 2, need, 1e-9, form)
            break
          }
          case 'blechloch-passt':
          case 'blechloch-zeichnung': {
            const x = have ?? (step.id === 'blechloch-passt' ? after(step.question, /ein Abstand von /) : after(step.question, /bis zur Lochmitte /) - s - d / 2)
            expect(correctOf(step), form).toBe(x >= need ? ROUND.ja : ROUND.nein)
            break
          }
          case 'blechloch-abhilfe':
            expect(have! < need, form).toBe(true)
            expect(correctOf(step), form).toBe('Das Loch erst nach dem Biegen bohren')
            break
          default:
            throw new Error(`${step.id} ohne Gegenprobe`)
        }
      }
      const f = konFigure(task.resultFigure!)
      if (f?.kind === 'bendhole') expect([f.s, f.r, f.d, f.x], form).toEqual([s, r, d, need])
    }
    for (const id of ['abstand', 'vorhanden', 'mitte', 'durchmesser', 'passt', 'zeichnung', 'abhilfe']) expect(seen.get(`blechloch-${id}`) ?? 0, id).toBeGreaterThan(8)
  })
})

describe('Umformteile: Stufe und Schenkel', () => {
  it('Mindestmaße, Änderung und Grenze', () => {
    for (const { task, form } of of('blechmasse')) {
      const text = task.situation!
      const [s, r] = [after(text, / aus /), after(text, /Innenradius /)]
      const which = task.steps[0].id === 'blechmasse-stufe' ? 'stufe' : 'schenkel'
      const need = NEED[which](s, r)
      checkStep(task.steps[0], need, 0.005, form)
      const plan = task.steps[1]
      expect(correctOf(plan).startsWith('Ja'), form).toBe(after(plan.question, /Geplant ist (?:ein|eine) /) >= need)
      const changed = stepIn(task.steps, `blechmasse-${which}-neu`)
      if (changed) {
        const now = after(changed.question, /wird /)
        const own = which === 'stufe' ? NEED.stufe(now, r) : NEED.schenkel(s, now)
        near(after(correctOf(changed), /mindestens /), own, 0.005, form)
        expect(correctOf(changed).startsWith('Sie wächst') && own > need, form).toBe(true)
      }
      const limit = stepIn(task.steps, `blechmasse-${which}-grenze`)
      if (limit) {
        const room = after(limit.question, /Platz für einen? /)
        checkStep(limit, which === 'stufe' ? room / 1.2 : room / 4, 0.005, form)
      }
    }
  })

  it('Teil prüfen: genau eine Stelle ist zu klein, und nach ihr wird gefragt', () => {
    const NAMES = { stufe: 'Stelle 1, die Stufe', loch: 'Stelle 2, das Loch', schenkel: 'Stelle 3, der Schenkel' } as const
    for (const { task, form } of of('teil-pruefen')) {
      const f = figureOf(task.steps[0].figure, 'bendpart')
      const text = task.situation!
      expect([after(text, / aus /), after(text, /Innenradien /)], form).toEqual([f.s, f.r])
      const have = { stufe: f.y, loch: f.x, schenkel: f.b }
      for (const key of ['stufe', 'loch', 'schenkel'] as const) {
        const step = stepIn(task.steps, `teil-${key}`)
        if (step) checkStep(step, NEED[key](f.s, f.r), 0.005, form)
      }
      const small = (['stufe', 'loch', 'schenkel'] as const).filter((key) => have[key] < NEED[key](f.s, f.r))
      expect(small.map((x) => NAMES[x]), form).toEqual([correctOf(stepIn(task.steps, 'teil-stelle')!)])
      // die anderen beiden liegen klar darüber, damit nichts knapp ist
      for (const key of ['stufe', 'loch', 'schenkel'] as const) expect(Math.abs(have[key] / NEED[key](f.s, f.r) - 1), `${form} ${key}`).toBeGreaterThan(0.08)
    }
  })
})

describe('Umformteile: Stellen', () => {
  const byName = (name: string) => BEND_SPOTS.find((x) => x.name === name)

  it('Bild wählen: genau eine Ausführung ist gut', () => {
    for (const { task, form } of of('blech-bild')) for (const c of task.steps[0].choices) expect(figureOf(c.figure, 'bendspot').side, `${form} ${c.content}`).toBe(c.correct ? 'gut' : 'schlecht')
  })

  it('ungünstige Stellen im Bild bekommen ihre eigene Abhilfe, die anderen bleiben; der Grund gehört zur Stelle', () => {
    for (const { task, form } of of('blech-stelle')) {
      const first = task.steps[0]
      const { tiles } = figureOf(first.figure, 'bendspots')
      const bad = tiles.flatMap((t, i) => (t.side === 'schlecht' ? [i] : []))
      if (first.match) {
        expect(bad.length, form).toBe(2)
        expect(first.match.rows.map((r) => first.match!.targets.find((t) => t.id === r.answer)!.content), form).toEqual(tiles.map((t) => (t.side === 'schlecht' ? t.spot.fix : 'Hier ist nichts zu ändern')))
      } else expect(correctChoice(first).spot, form).toBe(String(bad[0] + 1))
      for (const s of task.steps.slice(1)) {
        const spot = byName(s.question.split(':')[0])
        expect(spot, s.question).toBeDefined()
        expect(correctOf(s), form).toBe(s.id === 'blech-warum' ? spot!.reason : spot!.fix)
        expect(bad.map((i) => tiles[i].spot.id), form).toContain(spot!.id)
      }
    }
  })

  it('zu jeder Stelle steht in Klausuraufgabe 9, was sonst schiefgeht', () => {
    expect(Object.keys(SPOT_HARM).sort()).toEqual(BEND_SPOTS.map((x) => x.id).sort())
  })
})

describe('Umformteile: Karten und Fehlerkatalog', () => {
  it('jede Rechnung auf den Karten stimmt', () => {
    const latexes = cardsInTopic(COURSE).flatMap((c) => c.examples.flatMap((e) => ('lines' in e ? e.lines.flatMap((l) => (l.latex ? [l.latex] : [])) : [])))
    expect(checkEquations(latexes, COURSE)).toBeGreaterThan(3)
  })

  it('Fehlerkatalog: Jedes Beispiel ist wirklich falsch gerechnet, die Zahl darin stimmt', () => {
    // Blech 3 mm, Innenradius 6 mm, Loch 8 mm: Rand 10,5 mm, Mitte von außen 17,5 mm, Schenkel 24 mm, Stufe 3,6 mm
    const [edge, centre, leg, stepMin] = [10.5, 17.5, 24, 3.6]
    const rows: Record<string, readonly [wrong: number, right: number]> = {
      'kon-blechloch-radius': [4.5, edge],
      'kon-blechloch-dicke': [9, edge],
      'kon-blechloch-vertauscht': [12, edge],
      'kon-blechloch-halb': [14.5, edge],
      'kon-blechloch-ganz': [18.5, centre],
      'kon-blechloch-aussen': [14.5, centre],
      'kon-schenkel-dicke': [12, leg],
      'kon-schenkel-aussen': [36, leg],
      'kon-schenkel-faktor': [9, leg],
      'kon-stufe-radius': [7.2, stepMin],
      'kon-stufe-dicke': [3, stepMin],
      'kon-stufe-geteilt': [2.5, stepMin],
      'kon-masse-verwechselt': [24, edge],
    }
    const rules = konErrorRulesOf(COURSE)
    expect(rules.map((r) => r.id).sort()).toEqual([...Object.keys(rows), 'kon-masse-vergleich'].sort())
    for (const r of rules) {
      if (!(r.id in rows)) continue
      const [wrong, right] = rows[r.id]
      near(valueOf(r.wrongFormula.split(/=|\\approx/)[0])!, wrong, 0.005, r.id)
      expect(checkEquations([r.wrongFormula], r.id), r.id).toBe(1)
      expect(Math.abs(wrong / right - 1), r.id).toBeGreaterThan(0.05)
    }
    // „8 ≥ 10,5“ ist eine falsche Ungleichung
    const [a, b] = rules.find((r) => r.id === 'kon-masse-vergleich')!.wrongFormula.split('\\ge').map((x) => num(x.trim()))
    expect(a < b).toBe(true)
  })
})

// Funde der inhaltlichen Prüfung vom 30.12.2026
describe('Umformteile: was die Prüfung gefunden hat', () => {
  it('Teil beurteilen: Folge und Abhilfe nennen die Stelle nicht, die Frage nennt sie schon', () => {
    let count = 0
    for (const { task } of of('teil-pruefen'))
      for (const id of ['teil-folge', 'teil-abhilfe'])
        for (const c of stepIn(task.steps, id)?.choices ?? []) {
          count++
          expect(c.content).not.toMatch(/Loch|Stufe|Schenkel/)
        }
    expect(count).toBeGreaterThan(100)
  })

  it('Abhilfen zuordnen: Auch die Abhilfen der guten Stellen stehen zur Wahl, die Liste verrät also nicht, was ungünstig ist', () => {
    const steps = of('blech-stelle').flatMap(({ task }) => task.steps.filter((s) => s.id === 'blech-abhilfen'))
    expect(steps.length).toBeGreaterThan(20)
    for (const s of steps) {
      expect(s.match!.targets.length).toBe(5)
      expect(new Set(s.match!.rows.map((r) => r.answer)).size).toBe(3)
    }
  })
})
