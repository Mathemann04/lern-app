import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import { itemsOf } from '../exam/grade.ts'
import { ratToNumber } from '../rational.ts'
import { BEND_FAULTS } from './bendFaults.ts'
import type { BendFigure } from './bendFigures.ts'
import { after, checkStep, near, stepIn, tasksOf } from './bendRechnung.ts'
import { tableDeduction } from './bending.ts'
import { konTopic } from './engine.ts'
import { konErrorRulesOf } from './errorRules.ts'
import { KON_EXAM_TASKS } from './exam/index.ts'
import { konFigure } from './figures.ts'
import { SPRING_CHANGES, changeFactor } from './generators/biegenFeder.ts'
import { checkEquations, num, valueOf } from './texCheck.ts'
import { correctOf as correctChoice } from './topicSuite.ts'
import type { GuidedStep } from '../guided/types.ts'

// „Biegen“ (M15 Schritt 5), nachgerechnet: jede Zahl aus dem Aufgabentext und dem Bild mit eigenen Formeln, nie mit denen aus bending.ts;
// jede gesetzte Rechnung mit dem kleinen Rechner aus texCheck.ts.

const COURSE = 'kon-biegen'
const KINDS = ['biegefehler', 'biegezone', 'biegeradius', 'rueckfedern-bild', 'rueckfedern-werkzeug', 'rueckfedern-einfluss', 'zuschnitt-laenge', 'zuschnitt-bild']
const of = tasksOf(COURSE, KINDS, 700)
const correctOf = (s: GuidedStep) => correctChoice(s).content
const figureOf = <K extends BendFigure['kind']>(id: string | undefined, kind: K) => {
  const f = konFigure(id ?? '')
  expect(f?.kind, id).toBe(kind)
  return f as Extract<BendFigure, { kind: K }>
}
const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)

describe('Biegen: Umfang', () => {
  it('von jeder Art gibt es genug Aufgaben zum Nachrechnen', () => {
    for (const kind of KINDS) expect(of(kind).length, kind).toBeGreaterThan(40)
  })
})

// Funde der inhaltlichen Prüfung vom 30.12.2026, damit sie nicht wiederkommen
describe('Biegen: was die Prüfung gefunden hat', () => {
  const figuresOf = (steps: readonly GuidedStep[]) => steps.flatMap((s) => [s.figure, ...s.choices.map((c) => c.figure)])
  it('jedes gezeichnete Profil hält die eigene Regel ein: Schenkel mindestens 4 · Innenradius, auch auf Karten und in der Klausur', () => {
    const ids = [
      ...KINDS.flatMap((kind) => of(kind).flatMap(({ task }) => [task.resultFigure, ...figuresOf(task.steps)])),
      ...cardsInTopic(COURSE).flatMap((c) => c.figures ?? []),
      ...konTopic(COURSE)!.bank.questions.flatMap((q) => [q.figure, q.resultFigure]),
      ...Array.from({ length: 200 }, (_, i) => itemsOf(KON_EXAM_TASKS[9](i + 1)).map((x) => x.figure)).flat(),
    ]
    let count = 0
    for (const id of new Set(ids)) {
      const f = id ? konFigure(id) : null
      if (f?.kind !== 'profile' && f?.kind !== 'flat' && f?.kind !== 'unfold') continue
      count++
      expect(Math.min(...f.profile.legs), id).toBeGreaterThanOrEqual(4 * f.profile.r)
    }
    expect(count).toBeGreaterThan(200)
  })

  it('zu eng gebogen steht nie als falsche Ursache für einen falschen Radius da, und umgekehrt', () => {
    for (const { form } of of('biegefehler')) {
      // ab Klausurniveau stehen vier Fehler gleichberechtigt da, sonst zählt der gefragte gegen seine falschen Antworten
      const [, level, asked, list] = form.split(':')
      const together = list.split('+')
      if (level !== '3' && asked !== 'riss' && asked !== 'radius') continue
      const all = level === '3' ? together : [asked, ...together]
      expect(all.includes('riss') && all.includes('radius'), form).toBe(false)
    }
  })

  it('zuerst Abhilfen zugeordnet: Die Erklärung nennt die Ursachen noch nicht', () => {
    const tasks = of('biegefehler').filter((x) => x.form.startsWith('biegefehler:3:remedy'))
    expect(tasks.length).toBeGreaterThan(5)
    for (const { task } of tasks) for (const fault of BEND_FAULTS) expect(task.steps[0].explanation.detailed).not.toContain(fault.why.detailed)
  })

  it('Folgefragen zur Rückfederung ändern nie den Biegeradius selbst', () => {
    for (const { form } of of('rueckfedern-einfluss')) expect(form.split(':')[3] ?? '', form).not.toMatch(/^radius/)
  })
})

describe('Biegen: Fehler und Zonen', () => {
  it('Bild, Ursache und Abhilfe gehören zum selben Fehler; keine falsche Antwort passt auch', () => {
    for (const { task, form } of of('biegefehler')) {
      const fault = figureOf(task.resultFigure, 'bendfault').fault
      for (const s of task.steps) {
        if (s.match) {
          for (const row of s.match.rows) {
            const x = BEND_FAULTS.find((b) => b.name === row.content)!
            expect([x.cause, x.remedy], form).toContain(s.match.targets.find((t) => t.id === row.answer)!.content)
          }
          continue
        }
        const own = s.id.endsWith('name') ? fault.name : s.id.endsWith('ursache') ? fault.cause : fault.remedy
        expect(correctOf(s), form).toBe(own)
        for (const c of s.choices.filter((x) => !x.correct)) {
          const other = BEND_FAULTS.find((b) => [b.name, b.cause, b.remedy].includes(c.content))!
          expect(fault.also, `${form}: ${c.content}`).not.toContain(other.id)
        }
      }
    }
  })

  it('Riss und Dehnung außen, Wulst innen, Rückfederung aus der Mitte, der Schenkel bleibt', () => {
    const spot: Readonly<Record<string, string>> = { riss: '1', feder: '2', wulst: '3', unveraendert: '4' }
    for (const { task, form } of of('biegezone')) for (const s of task.steps) if (!s.match) expect(correctOf(s), form).toBe(`Stelle ${spot[s.id.replace('biegezone-', '')]}`)
  })
})

describe('Biegen: kleinster Biegeradius', () => {
  const facts = (text: string) => ({ s: after(text, / aus /), c: after(text, /c = /) })
  // Bild: Biegekante längs zur Walzrichtung heißt eine halbe Dicke mehr
  const least = ({ s, c }: { s: number; c: number }, along: boolean) => (along ? c + 0.5 : c) * s

  it('Vertiefung und Grundlagen: Radius aus Bild und Text, das Werkzeug reicht oder nicht', () => {
    let equations = 0
    for (const { task, form } of [...of('biegeradius', 1), ...of('biegeradius', 2)]) {
      const min = stepIn(task.steps, 'biegeradius-min')!
      const along = figureOf(min.figure, 'grain').grain === 'laengs'
      const own = least(facts(task.situation!), along)
      equations += checkStep(min, own, 0.005, form)
      const enough = stepIn(task.steps, 'biegeradius-reicht')!
      expect(correctOf(enough), form).toBe(after(enough.question, /Innenradius /) >= own ? 'Ja, dieser Radius ist groß genug' : 'Nein, das Blech würde außen reißen')
      // gedreht hilft nur, wenn das Werkzeug dann reicht
      if (stepIn(task.steps, 'biegeradius-abhilfe')) expect(along && after(enough.question, /Innenradius /) >= least(facts(task.situation!), false), form).toBe(true)
    }
    expect(equations).toBeGreaterThan(200)
  })

  it('Klausurniveau: strengere Kante, größte Dicke und das dickste Blech im Lager', () => {
    for (const { task, form } of of('biegeradius', 3)) {
      const x = facts(task.situation!)
      const [edge, min, thick, sheet] = task.steps
      expect(correctOf(edge), form).toBe(figureOf(edge.figure, 'grain').grain === 'ab' ? 'Kante B' : 'Kante A')
      checkStep(min, least(x, true), 0.005, form)
      const most = after(thick.question, /Innenradius /) / (x.c + 0.5)
      checkStep(thick, most, 0.005, form)
      const stock = /Lager liegt Blech mit (.*?) mm Dicke/.exec(task.situation!)![1].split('; ').map((x) => num(x.replace(/\$/g, '')))
      expect(num(/\$(.*?)\\,/.exec(correctOf(sheet))![1]), form).toBe(Math.max(...stock.filter((s) => s <= most)))
    }
  })
})

describe('Biegen: Rückfederung', () => {
  it('Im Werkzeug ist der Winkel größer und der Radius kleiner, danach umgekehrt', () => {
    for (const { task, form } of of('rueckfedern-bild')) {
      expect(correctOf(stepIn(task.steps, 'rueckfedern-lage')!), form).toBe('Lage 1 im Werkzeug, Lage 2 danach')
      const both = stepIn(task.steps, 'rueckfedern-groessen')
      if (both) expect(correctOf(both), form).toBe('Der Winkel wird kleiner, der Radius größer')
    }
  })

  it('Faktor aus der Probe, Winkel und Radius am Werkzeug; zurückgerechnet kommt das Teil heraus', () => {
    for (const { task, form, level } of of('rueckfedern-werkzeug')) {
      const text = task.situation!
      const probe = stepIn(task.steps, 'rueckfedern-probe')
      const k = probe ? after(text, /misst man danach /) / after(text, /Werkzeug steht auf /) : after(text, /k_R = /)
      if (probe) checkStep(probe, k, 0.0001, form)
      expect(k, form).toBeGreaterThan(0.85)
      expect(k, form).toBeLessThan(1)
      const angle = stepIn(task.steps, 'rueckfedern-winkel')!
      const goal = after(angle.question, /am Teil /)
      checkStep(angle, goal / k, 0.05, form)
      const naive = stepIn(task.steps, 'rueckfedern-ohne')
      if (naive) near(after(correctOf(naive), /etwa /), goal * k, 0.051, form)
      const radius = stepIn(task.steps, 'rueckfedern-radius')
      if (!radius) continue
      const s = after(text, / aus /)
      const r = level === 2 ? after(text, /der Innenradius /) : after(radius.question, /der Innenradius /)
      const tool = k * (r + s / 2) - s / 2
      checkStep(radius, tool, 0.005, form)
      near((tool + s / 2) / (r + s / 2), k, 1e-9, form)
      expect(tool, form).toBeLessThan(r)
    }
  })

  it('Einfluss ohne Zahlen: mit zwei Beispielen nachgerechnet, alles andere bleibt gleich', () => {
    for (const c of SPRING_CHANGES) {
      const [before, now] = [changeFactor(c.before), changeFactor(c.after)]
      const effect = Math.abs(before - now) < 1e-9 ? 'gleich' : now < before ? 'mehr' : 'weniger'
      expect(effect, c.id).toBe(c.effect)
    }
    for (const { task, form } of of('rueckfedern-einfluss')) {
      for (const row of task.steps[0].match!.rows) expect(row.answer, `${form} ${row.content}`).toBe(SPRING_CHANGES.find((c) => c.text === row.content)!.effect)
      const follow = stepIn(task.steps, 'rueckfedern-folge')
      if (!follow) continue
      // mehr Rückfederung bei gleichem Werkzeug: Am Teil bleibt weniger Winkel, das Werkzeug muss weiter und enger biegen
      const more = SPRING_CHANGES.find((c) => follow.question.includes(`„${c.text}“`))!.effect === 'mehr'
      expect(correctOf(follow), form).toBe(more ? 'Der Biegewinkel wird kleiner als bisher' : 'Der Biegewinkel wird größer als bisher')
      const set = stepIn(task.steps, 'rueckfedern-einstellen')
      if (set) expect(correctOf(set), form).toBe(more ? 'Weiter biegen und einen kleineren Radius nehmen' : 'Weniger weit biegen und einen größeren Radius nehmen')
    }
  })
})

describe('Biegen: Zuschnitt', () => {
  const vOf = (text: string) => after(text, /v = /)

  it('Länge aus Außenmaßen und Biegungen, Bild und Text tragen dieselben Maße', () => {
    let equations = 0
    for (const { task, form } of of('zuschnitt-laenge')) {
      const text = task.situation!
      const { profile } = figureOf(task.resultFigure, 'unfold')
      const bends = profile.legs.length - 1
      const v = vOf(text)
      expect([after(text, /Blechdicke /), after(text, /Innenradius /)], form).toEqual([profile.s, profile.r])
      expect(v, form).toBe(ratToNumber(tableDeduction(profile.r, profile.s)))
      const length = total(profile.legs) - bends * v
      const named = /Außenmaße der Reihe nach: (.*?)\. Blechdicke/.exec(text)?.[1].split(', ').map((x) => (x === 'gesucht' ? null : num(/\$(\d+)/.exec(x)![1])))
      named?.forEach((l, i) => l !== null && expect(l, form).toBe(profile.legs[i]))
      const count = stepIn(task.steps, 'zuschnitt-biegungen')
      if (count) expect(num(/\$(\d)/.exec(correctOf(count))![1]), form).toBe(bends)
      const flat = stepIn(task.steps, 'zuschnitt-laenge')
      if (flat) equations += checkStep(flat, length, 0.05, form)
      const back = stepIn(task.steps, 'zuschnitt-schenkel')
      if (back) {
        near(after(text, /aus einem /), length, 1e-9, form)
        checkStep(back, profile.legs[Number(/Wie lang wird der (\d)/.exec(back.question)![1]) - 1], 1e-9, form)
      }
      const reach = stepIn(task.steps, 'zuschnitt-reicht')
      if (reach) {
        const rest = after(reach.question, /Streifen mit /) - length
        expect(correctOf(reach).startsWith(rest >= 0 ? 'Ja, es bleiben' : 'Nein, es fehlen'), form).toBe(true)
        near(num(/\$(.*?)\\,/.exec(correctOf(reach))![1]), Math.abs(rest), 0.051, form)
      }
      const outer = stepIn(task.steps, 'zuschnitt-aussenmass')
      if (outer) checkStep(outer, after(outer.question, /Innen ist das Teil /) + 2 * profile.s, 1e-9, form)
      const wider = stepIn(task.steps, 'zuschnitt-radius')
      if (wider) {
        const change = bends * (vOf(wider.question) - v)
        expect(correctOf(wider), form).toMatch(change > 0 ? /kürzer$/ : /länger$/)
        near(num(/\$(.*?)\\,/.exec(correctOf(wider))![1]), Math.abs(change), 1e-9, form)
      }
      const longer = stepIn(task.steps, 'zuschnitt-aenderung')
      if (longer) {
        const by = after(longer.question, /soll um /)
        expect(correctOf(longer), form).toMatch(longer.question.includes('länger') ? /länger$/ : /kürzer$/)
        near(num(/\$(.*?)\\,/.exec(correctOf(longer))![1]), by, 1e-9, form)
      }
    }
    expect(equations).toBeGreaterThan(300)
  })

  it('Zuschnitt lesen: nur ein Profil hat dieselben Schenkel und Biegerichtungen, auch gespiegelt oder von der anderen Seite gesehen', () => {
    const key = (id: string | undefined) => {
      const { legs, turns } = figureOf(id, 'profile').profile
      const flip = (ts: readonly number[]) => ts.map((t) => -t)
      const [back, turned] = [[...legs].reverse(), [...turns].reverse()]
      return [`${legs}|${turns}`, `${legs}|${flip(turns)}`, `${back}|${turned}`, `${back}|${flip(turned)}`].sort()[0]
    }
    for (const { task, form } of of('zuschnitt-bild')) {
      const s = task.steps[0]
      const flat = figureOf(s.figure, 'flat').profile
      const right = figureOf(correctChoice(s).figure, 'profile').profile
      expect([right.legs, right.turns], form).toEqual([flat.legs, flat.turns])
      expect(new Set(s.choices.map((c) => key(c.figure))).size, form).toBe(s.choices.length)
    }
  })
})

describe('Biegen: Karten und Fehlerkatalog', () => {
  it('jede Rechnung auf den Karten stimmt', () => {
    const latexes = cardsInTopic(COURSE).flatMap((c) => c.examples.flatMap((e) => ('lines' in e ? e.lines.flatMap((l) => (l.latex ? [l.latex] : [])) : [])))
    expect(checkEquations(latexes, COURSE)).toBeGreaterThan(5)
  })

  it('Fehlerkatalog: Jedes Beispiel ist wirklich falsch gerechnet, die Zahl darin stimmt', () => {
    // [falscher, richtiger Wert] der Katalogbeispiele: Blech 3 mm, Faktor 0,8, längs; k_R 0,97, Teil 90° und 12 mm, Blech 2 mm; U 40, 60, 40
    const [min, angle, radius, flat] = [1.3 * 3, 90 / 0.97, 0.97 * 13 - 1, 140 - 2 * 6.7]
    const rows: Record<string, readonly [wrong: number, right: number]> = {
      'kon-radius-walzrichtung': [2.4, min],
      'kon-radius-zuschlag': [3.9, 2.4],
      'kon-radius-halb-mm': [2.9, min],
      'kon-radius-geteilt': [3.75, 2.4],
      'kon-radius-nur-c': [1.3, min],
      'kon-feder-winkel': [87.3, angle],
      'kon-feder-prozent': [92.7, angle],
      'kon-feder-kehrwert': [90 / 87.3, 0.97],
      'kon-feder-anteil': [0.03, 0.97],
      'kon-feder-ziel': [0.9, 0.97],
      'kon-feder-radius': [13 / 0.97 - 1, radius],
      'kon-feder-mitte': [11.64, radius],
      'kon-feder-rest': [12.61, radius],
      'kon-feder-ganz': [11.58, radius],
      'kon-zuschnitt-plus': [153.4, flat],
      'kon-zuschnitt-einmal': [133.3, flat],
      'kon-zuschnitt-ohne': [140, flat],
      'kon-zuschnitt-schenkel': [119.9, flat],
      'kon-zuschnitt-innen': [114.6, flat],
      'kon-zuschnitt-innenmass': [114.6, flat],
    }
    const rules = konErrorRulesOf(COURSE)
    expect(rules.map((r) => r.id).sort()).toEqual(Object.keys(rows).sort())
    for (const r of rules) {
      const [wrong, right] = rows[r.id]
      near(valueOf(r.wrongFormula.split(/=|\\approx/)[0])!, wrong, 0.005, r.id)
      expect(checkEquations([r.wrongFormula], r.id), r.id).toBe(1)
      expect(Math.abs(wrong - right), r.id).toBeGreaterThan(0.02)
    }
  })
})
