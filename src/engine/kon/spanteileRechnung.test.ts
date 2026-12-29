import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { ratToNumber } from '../rational.ts'
import { konErrorRulesOf } from './errorRules.ts'
import { konFigure } from './figures.ts'
import { checkEquations, formulasIn, num, valueOf } from './texCheck.ts'
import { LEVELS, byKind, correctOf as correctChoice } from './topicSuite.ts'
import type { TurnFigure } from './turnFigures.ts'

// „Gestaltung spanend gefertigter Teile“ (M15 Schritt 3b), nachgerechnet: jede Zahl aus dem Aufgabentext und dem Bild mit eigenen Formeln,
// nie mit denen aus shaft.ts, thread.ts, centre.ts oder undercut.ts; jede gesetzte Rechnung mit dem kleinen Rechner aus texCheck.ts.

const COURSE = 'kon-spanteile'
const KINDS = ['welle-bild', 'welle-stelle', 'dreh-bild', 'dreh-stelle', 'spaene', 'grundloch-bild', 'grundloch-teile', 'grundloch-tiefe', 'grundloch-fehler', 'zentrier-form', 'zentrier-rechnen', 'zentrier-einfluss', 'freistich-form', 'freistich-stelle', 'freistich-bild', 'freistich-grund', 'schleif-stelle']
const tasks = KINDS.flatMap((kind) => byKind(COURSE, kind, LEVELS, 900).map(({ calc, level }) => ({ kind, level, task: calc.task, form: calc.form })))
const of = (kind: string, level?: number) => tasks.filter((t) => t.kind === kind && (level === undefined || t.level === level))
const correctOf = (step: GuidedStep) => correctChoice(step).content
const step = (steps: readonly GuidedStep[], id: string) => steps.find((s) => s.id === id)
const figureOf = <K extends TurnFigure['kind']>(id: string | undefined, kind: K) => {
  const f = konFigure(id ?? '')
  expect(f?.kind, id).toBe(kind)
  return f as Extract<TurnFigure, { kind: K }>
}
// Zahl hinter einem Stichwort im Aufgabentext
const after = (text: string, before: RegExp, context = text) => {
  const m = new RegExp(`${before.source}\\$?([\\d{},\\\\]+?\\d*)(?=\\\\,\\\\text|\\$|\\\\,\\\\%)`).exec(text)
  expect(m, `${context}: ${before}`).not.toBeNull()
  return num(m!.at(-1)!)
}
const value = (s: GuidedStep) => ratToNumber(s.numeric!.value)
const wrongOf = (s: GuidedStep, rule: string) => s.numeric!.wrongs.filter((w) => w.rule === rule).map((w) => ratToNumber(w.value))
const near = (a: number, b: number, tolerance: number, context: string) => expect(Math.abs(a - b), `${context}: ${a} statt ${b}`).toBeLessThanOrEqual(tolerance)
// steht der Wert so auch in der richtigen Antwort?
const shows = (s: GuidedStep, digits: number, context: string) => near(num(formulasIn(correctOf(s))[0].replace(/\\,\\(?:text|%).*$/, '')), value(s), 0.5 * 10 ** -digits + 1e-9, `${context} ${s.id}`)

describe('Spanteile: Umfang', () => {
  it('von jeder Art gibt es genug Aufgaben zum Nachrechnen', () => {
    for (const kind of KINDS) expect(of(kind).length, kind).toBeGreaterThan(40)
  })
})

// ---------------------------------------------------------------- Wellen

// Steht auf dem Weg vom Ende bis zum Abschnitt etwas Dickeres?
const freeFrom = (ds: readonly number[], i: number, side: 'links' | 'rechts') => {
  for (let k = side === 'links' ? 0 : ds.length - 1; k !== i; k += side === 'links' ? 1 : -1) if (ds[k] > ds[i]) return false
  return true
}
const oneSetup = (ds: readonly number[]) => ds.every((d, i) => i === 0 || d > ds[i - 1]) || ds.every((d, i) => i === 0 || d < ds[i - 1])
const valley = (ds: readonly number[]) => ds.some((d, i) => ds.slice(0, i).some((x) => x > d) && ds.slice(i + 1).some((x) => x > d))
const diametersIn = (text: string) => /von links: ([\d, ]+) mm/.exec(text)![1].split(', ').map(Number)

describe('Spanteile: Wellen und Aufspannung', () => {
  it('unter vier Bildern ist genau eins richtig, und Text und Bild zeigen dieselben Durchmesser', () => {
    for (const { task, form, level } of of('welle-bild')) {
      const good: string[] = []
      for (const c of task.steps[0].choices) {
        const ds = diametersIn(c.content)
        expect(figureOf(c.figure, 'shaft').shaft.map((s) => s.d), form).toEqual(ds)
        expect(new Set(ds).size, form).toBe(ds.length)
        if (level === 1 ? oneSetup(ds) : valley(ds)) good.push(c.content)
      }
      expect(good, form).toEqual([correctOf(task.steps[0])])
    }
  })

  it('das Drehfutter hält am dicken Ende, wenn eine Aufspannung genügt', () => {
    for (const { task, form } of of('welle-bild', 1)) {
      const f = figureOf(task.steps[1].figure, 'shaft')
      const ds = f.shaft.map((s) => s.d)
      expect(f.clamp === 'links' ? ds[0] : ds.at(-1), form).toBe(Math.max(...ds))
    }
  })

  it('verdeckter Abschnitt: genau einer, und das Umspannen hilft nur, wenn die andere Seite frei ist', () => {
    for (const { task, form } of of('welle-stelle', 2)) {
      const f = figureOf(task.steps[0].figure, 'shaft')
      const ds = f.shaft.map((s) => s.d)
      const from = f.clamp === 'links' ? 'rechts' : 'links'
      expect(task.situation, form).toContain(`Die Welle ist ${f.clamp} im Drehfutter`)
      expect(task.steps[0].question, form).toContain(`von ${from}`)
      const held = f.clamp === 'links' ? 0 : ds.length - 1
      const hidden = ds.flatMap((_, i) => (i !== held && !freeFrom(ds, i, from) ? [String(i + 1)] : []))
      expect(hidden, form).toEqual([correctChoice(task.steps[0]).spot])
      expect(/^Erst nach dem Umspannen/.test(correctOf(task.steps[1])), form).toBe(freeFrom(ds, Number(hidden[0]) - 1, f.clamp!))
    }
  })

  it('jeder Abschnitt ist der richtigen Seite zugeordnet, die Folgerung passt', () => {
    for (const { task, form } of of('welle-stelle', 3)) {
      const ds = figureOf(task.steps[0].figure, 'shaft').shaft.map((s) => s.d)
      const { rows, targets } = task.steps[0].match!
      const said = rows.map((r) => targets.find((t) => t.id === r.answer)!.content)
      expect(said, form).toEqual(
        ds.map((_, i) => {
          const [l, r] = [freeFrom(ds, i, 'links'), freeFrom(ds, i, 'rechts')]
          return l && r ? 'Von beiden Seiten' : l ? 'Nur von links' : r ? 'Nur von rechts' : 'Von keiner Seite'
        }),
      )
      expect(/bleibt etwas verdeckt$/.test(correctOf(task.steps[1])), form).toBe(valley(ds))
      expect(oneSetup(ds), form).toBe(false)
    }
  })
})

describe('Spanteile: Stellen an Dreh- und Schleifteilen', () => {
  it('Bild wählen: nur die richtige Antwort ist gut gestaltet', () => {
    for (const { task, form } of of('dreh-bild')) for (const c of task.steps[0].choices) expect(figureOf(c.figure, 'turnspot').side, `${form} ${c.content}`).toBe(c.correct ? 'gut' : 'schlecht')
  })

  it('Stelle finden: genau die ungünstige Stelle im Bild ist richtig, die Abhilfe gehört zu ihr', () => {
    for (const kind of ['dreh-stelle', 'schleif-stelle'])
      for (const { task, form } of [...of(kind, 1), ...of(kind, 2)]) {
        const { tiles } = figureOf(task.steps[0].figure, 'turnspots')
        const bad = tiles.flatMap((t, i) => (t.side === 'schlecht' ? [String(i + 1)] : []))
        expect(bad, form).toEqual([correctChoice(task.steps[0]).spot])
        expect(correctOf(task.steps[1]), form).toBe(tiles[Number(bad[0]) - 1].spot.fix)
      }
  })

  it('Abhilfen zuordnen: zwei Stellen sind schlecht und bekommen ihre eigene Abhilfe, zwei bleiben', () => {
    for (const kind of ['dreh-stelle', 'schleif-stelle'])
      for (const { task, form } of of(kind, 3)) {
        const { tiles } = figureOf(task.steps[0].figure, 'turnspots')
        const { rows, targets } = task.steps[0].match!
        expect(tiles.filter((t) => t.side === 'schlecht').length, form).toBe(2)
        expect(rows.map((r) => targets.find((t) => t.id === r.answer)!.content), form).toEqual(tiles.map((t) => (t.side === 'schlecht' ? t.spot.fix : 'Hier ist nichts zu ändern')))
      }
  })
})

// ---------------------------------------------------------------- Späne

describe('Spanteile: Späne', () => {
  const read = (text: string) => {
    const [d, D] = [after(text, /: Ø\s/), after(text, /Bund mit Ø\s/)]
    const [L, l] = [after(text, /zusammen /), after(text, /davon /)]
    expect(after(text, /Rundstahl mit Ø\s/)).toBe(D)
    const part = Math.PI / 4 * (D ** 2 * l + d ** 2 * (L - l))
    const stock = Math.PI / 4 * D ** 2 * L
    return { d, D, L, l, chips: 1 - part / stock }
  }

  it('Anteil der Späne aus den Volumen, die Fehler rechnen wirklich falsch', () => {
    for (const { task, form } of of('spaene')) {
      const { d, D, L, l, chips } = read(task.situation!)
      const s = step(task.steps, 'spaene-anteil')!
      near(value(s), 100 * chips, 1e-6, form)
      shows(s, 1, form)
      for (const w of wrongOf(s, 'kon-span-durchmesser')) near(w, 100 * (1 - (D * l + d * (L - l)) / (D * L)), 1e-6, form)
      for (const w of wrongOf(s, 'kon-span-rest')) near(w, 100 * (1 - chips), 1e-6, form)
      for (const w of wrongOf(s, 'kon-span-laenge')) near(w, 100 * (1 - (d / D) ** 2), 1e-6, form)
      for (const w of wrongOf(s, 'kon-span-basis')) near(w, (100 * chips) / (1 - chips), 1e-6, form)
      const f = figureOf(s.figure, 'shaft')
      expect(f.stock, form).toBe(true)
      expect(f.shaft.reduce((sum, x) => sum + x.l, 0), form).toBe(L)
      for (const x of f.shaft) expect(x.d, form).toBe(x.d === D ? D : d)
      expect(f.shaft.find((x) => x.d === D)!.l, form).toBe(l)
      const thin = step(task.steps, 'spaene-duenn')
      if (thin) near(value(thin), (100 * d ** 2) / D ** 2, 1e-6, form)
    }
  })

  it('Klausurniveau: Masse, Kosten im Jahr und Entscheidung', () => {
    for (const { task, form } of of('spaene', 3)) {
      const { D, L, chips } = read(task.situation!)
      const [steel, cutting] = [after(task.situation!, /Kilogramm Stahl kostet /), after(task.situation!, /zu zerspanen /)]
      const [massStep, moneyStep, decide] = ['spaene-masse', 'spaene-kosten', 'spaene-lohnt'].map((id) => step(task.steps, id)!)
      const mass = after(massStep.question, /Das Rohteil wiegt /)
      // Rundstahl mit 7,85 kg je Kubikdezimeter
      near(mass, (Math.PI / 4) * (D / 100) ** 2 * (L / 100) * 7.85, 0.051, form)
      // eine 5 an der dritten Stelle wird aufgerundet
      near(value(massStep), Math.floor(mass * chips * 100 + 0.5 + 1e-7) / 100, 1e-9, form)
      const count = after(moneyStep.question, /Späne bei /)
      near(value(moneyStep), value(massStep) * (steel + cutting) * count, 1e-6 * value(moneyStep), form)
      for (const w of wrongOf(moneyStep, 'kon-span-kosten')) near(w, value(massStep) * steel * count, 1, form)
      for (const w of wrongOf(moneyStep, 'kon-span-rohteil')) near(w, mass * (steel + cutting) * count, 1, form)
      const ring = after(decide.question, /jede Welle /)
      expect(/^Ja/.test(correctOf(decide)), form).toBe(value(massStep) * (steel + cutting) > ring)
      // keine Antwort verrät sich durch ihre Stellen: Alle Beträge sind ganze Euro oder alle haben Cent
      const cents = moneyStep.choices.map((c) => /\{,\}/.test(c.content))
      expect(new Set(cents).size, `${form}: ${moneyStep.choices.map((c) => c.content).join(' | ')}`).toBe(1)
    }
  })
})

// ---------------------------------------------------------------- Gewindegrundloch

// eigene Tabelle: Nenndurchmesser minus Steigung, auf übliche Bohrer gerundet
const PITCH: Readonly<Record<number, number>> = { 6: 1, 8: 1.25, 10: 1.5, 12: 1.75, 16: 2 }

describe('Spanteile: Gewindegrundloch', () => {
  it('Zahlen im Text: Das Kernloch ist der Nenndurchmesser minus Steigung', () => {
    for (const { task, form } of of('grundloch-tiefe')) {
      const m = Number(/Gewinde M(\d+): Kernloch/.exec(task.situation!)![1])
      near(after(task.situation!, /Kernloch \$d = /), m - PITCH[m], 0.051, form)
    }
  })

  it('Kernlochtiefe, Kegel, Restwand und größte Gewindelänge', () => {
    let seen = 0
    for (const { task, form, level } of of('grundloch-tiefe')) {
      const text = task.situation!
      const [core, runout] = [after(text, /Kernloch \$d = /), after(text, /Auslauf /)]
      const m = Number(/Gewinde M(\d+): /.exec(text)![1])
      if (level < 3) {
        const thread = level === 1 ? after(text, /Schraube braucht /) : after(text, /Wand kommen /)
        const s = step(task.steps, 'tiefe-kernloch')!
        near(value(s), thread + runout, 1e-9, form)
        shows(s, 2, form)
        for (const w of wrongOf(s, 'kon-loch-ohne-auslauf')) near(w, thread, 1e-9, form)
        for (const w of wrongOf(s, 'kon-loch-abgezogen')) near(w, thread - runout, 1e-9, form)
        for (const w of wrongOf(s, 'kon-loch-kegel-dabei')) near(w, thread + runout + 0.3 * core, 1e-9, form)
        for (const w of wrongOf(s, 'kon-loch-kegel-ganz')) near(w, thread + runout + core, 1e-9, form)
        seen++
        if (level === 2) {
          const wall = after(text, /In eine /)
          near(value(step(task.steps, 'tiefe-rest')!), wall - thread - runout - 0.3 * core, 1e-9, form)
          expect(value(step(task.steps, 'tiefe-rest')!), form).toBeGreaterThan(2)
        }
      }
      const cone = step(task.steps, 'tiefe-kegel')
      if (level > 1) {
        near(value(cone!), 0.3 * core, 1e-9, form)
        for (const w of wrongOf(cone!, 'kon-loch-kegel-nenn')) near(w, 0.3 * m, 1e-9, form)
        for (const w of wrongOf(cone!, 'kon-loch-kegel-halb')) near(w, 0.15 * core, 1e-9, form)
      }
      if (level === 3) {
        const wall = after(text, /Die Wand ist /)
        const most = step(task.steps, 'tiefe-groesste')!
        const rest = after(most.question, /Bohrspitze sollen /)
        const own = wall - rest - 0.3 * core - runout
        near(value(most), own, 1e-9, form)
        const decide = step(task.steps, 'tiefe-reicht')!
        const need = after(decide.question, /Schraube braucht /)
        expect(/^Ja/.test(correctOf(decide)), form).toBe(need <= own)
        const drill = step(task.steps, 'tiefe-bohren')
        if (drill) near(value(drill), need + runout, 1e-9, form)
        else expect(correctOf(step(task.steps, 'tiefe-abhilfe')!), form).toMatch(/ganz durch die Wand/)
        seen++
      }
    }
    expect(seen).toBeGreaterThan(200)
  })

  it('das Bild trägt dieselben Maße wie der Text', () => {
    for (const { task, form } of of('grundloch-tiefe'))
      for (const id of [task.steps[0].figure, task.resultFigure]) {
        if (!id) continue
        const f = figureOf(id, 'blindhole')
        expect(String(f.metric.m), form).toBe(/Gewinde M(\d+): /.exec(task.situation!)![1])
        expect(f.metric.runout, form).toBe(after(task.situation!, /Auslauf /))
        expect(f.wall, form).toBeGreaterThan(f.thread + f.metric.runout + 0.3 * ratToNumber(f.metric.core))
      }
  })

  it('Zeichnungen: nur die fehlerfreie ist richtig, und jeder Fehler heißt so, wie er gezeichnet ist', () => {
    for (const { task, form } of of('grundloch-bild')) for (const c of task.steps[0].choices) expect(figureOf(c.figure, 'blindhole').variant === 'gut', `${form} ${c.content}`).toBe(c.correct)
    const flaw = { voll: /bis ans Ende des Kernlochs/, flach: /Boden des Lochs ist eben/, tiefer: /tiefer als das Loch/, kegel: /im Kegel am Grund weiter/ }
    for (const { task, form } of of('grundloch-fehler')) {
      const { variant } = figureOf(task.steps[0].figure, 'blindhole')
      if (variant === 'gut') expect(correctOf(task.steps[0]), form).toMatch(/^Nichts/)
      else for (const [v, pattern] of Object.entries(flaw)) expect(pattern.test(correctOf(task.steps[0])), `${form} ${v}`).toBe(v === variant)
    }
  })

  it('Zeichnung prüfen: keine falsche Antwort trifft auf das Bild auch noch zu', () => {
    // welche Aussagen gelten für welches Bild? Von Hand aus der Zeichnung: Gewinde bis unter den Grund, bis in den Kegel, bis zum Kernlochende
    const flaws = { voll: /bis ans Ende des Kernlochs/, flach: /Boden des Lochs ist eben/, tiefer: /tiefer als das Loch/, kegel: /läuft im Kegel/ }
    const effects = { voll: /setzt unten auf/, flach: /gewöhnlicher Bohrer/, tiefer: /Unter dem Grund ist kein Loch/, kegel: /Im Kegel wird das Loch/ }
    const holds = { gut: [], voll: ['voll'], flach: ['flach'], tiefer: ['tiefer', 'voll', 'kegel'], kegel: ['kegel', 'voll', 'tiefer'] } as const
    let checks = 0
    for (const { task, form } of of('grundloch-fehler')) {
      const variant = figureOf(task.steps[0].figure, 'blindhole').variant
      for (const [id, texts] of [['grundloch-pruefen', flaws], ['grundloch-folge', effects]] as const) {
        const s = step(task.steps, id)
        if (!s) continue
        expect(s.choices.length, form).toBeGreaterThanOrEqual(4)
        for (const c of s.choices.filter((x) => !x.correct)) for (const name of holds[variant]) expect(c.content, form).not.toMatch(texts[name])
        checks++
      }
    }
    expect(checks).toBeGreaterThan(60)
  })

  it('Stellen von oben nach unten: Gewinde, Auslauf, Bohrkegel, Restwand', () => {
    for (const { task, form } of of('grundloch-teile')) {
      const { rows, targets } = task.steps[0].match!
      expect(rows.map((r) => targets.find((t) => t.id === r.answer)!.content), form).toEqual(['Nutzbares Gewinde', 'Auslauf des Gewindes', 'Bohrkegel', 'Restwand'])
      expect(figureOf(task.steps[0].figure, 'blindhole').mode, form).toBe('nummern')
    }
  })
})

// ---------------------------------------------------------------- Zentrierbohrung

const d1 = (f: number, a: number, feed: number, rm: number) => 1.15 * Math.sqrt((f + 2.5 * a * feed * rm) * (2.9 / rm))
const readCut = (text: string) => ({ a: after(text, /Schnitttiefe \$a = /), f: after(text, /Vorschub \$f = /), rm: after(text, /Zugfestigkeit \$R_m = /) })
const stockOf = (text: string) => /Zentrierbohrer mit \$d_1 =\$ (.*?) mm\./.exec(text)![1].split(', ').map((x) => num(x.replace(/\$/g, '')))

describe('Spanteile: Zentrierbohrung', () => {
  it('Kraft an einer Spitze, Durchmesser und nächste vorrätige Größe', () => {
    for (const { task, form } of of('zentrier-rechnen')) {
      const text = task.situation!
      const { a, f, rm } = readCut(text)
      if (step(task.steps, 'zentrier-rueckwaerts')) continue
      const weigh = step(task.steps, 'zentrier-kraft')
      let half: number
      if (weigh) {
        half = value(weigh)
        near(half, Math.floor((after(text, /Das Teil wiegt /) * 9.81) / 2 + 0.5 + 1e-7), 1e-9, form)
        for (const w of wrongOf(weigh, 'kon-zentrier-gewicht')) expect([1, 2].some((k) => Math.abs(w - 2 * k * half) <= 2), form).toBe(true)
      } else {
        half = after(text, /Gewichtskraft von /) / 2
        near(num(formulasIn(correctOf(step(task.steps, 'zentrier-seite')!))[0].replace(/\\,\\text.*$/, '')), half, 1e-9, form)
      }
      const s = step(task.steps, 'zentrier-d1')!
      const need = d1(half, a, f, rm)
      near(value(s), need, 0.0051, form)
      shows(s, 2, form)
      for (const w of wrongOf(s, 'kon-zentrier-gewicht')) near(w, d1(2 * half, a, f, rm), 0.0051, form)
      for (const w of wrongOf(s, 'kon-zentrier-faktor')) near(w, need / 1.15, 0.0051, form)
      for (const w of wrongOf(s, 'kon-zentrier-schnitt')) near(w, d1(half, a / 2.5, f, rm), 0.0051, form)
      for (const w of wrongOf(s, 'kon-zentrier-nur-gewicht')) near(w, d1(half, 0, f, rm), 0.0051, form)
      for (const w of wrongOf(s, 'kon-zentrier-wurzel')) near(w, 1.15 * (need / 1.15) ** 2, 0.0051, form)
      const size = stockOf(text).filter((x) => x >= need)[0]
      expect(correctOf(step(task.steps, 'zentrier-groesse')!), form).toBe(`$${String(size).replace('.', '{,}')}\\,\\text{mm}$`)
      const again = step(task.steps, 'zentrier-neu')
      if (!again) continue
      const [k, j] = /Vorschub wird verdoppelt/.test(again.question) ? [1, 2] : /Schnitttiefe wird verdoppelt/.test(again.question) ? [2, 1] : [1, 1.5]
      if (j === 1.5) expect(again.question, form).toMatch(/Vorschub wird auf das Anderthalbfache/)
      const now = d1(half, k * a, j * f, rm)
      near(value(again), now, 0.0051, form)
      expect(/^Ja, sie ist/.test(correctOf(step(task.steps, 'zentrier-reicht')!)), form).toBe(size >= now)
    }
  })

  it('rückwärts: Die größte Kraft füllt die Bohrung genau aus, Masse und Entscheidung passen', () => {
    let seen = 0
    for (const { task, form } of of('zentrier-rechnen', 3)) {
      const back = step(task.steps, 'zentrier-rueckwaerts')
      if (!back) continue
      const { a, f, rm } = readCut(task.situation!)
      const size = after(back.question, /d_1 = /)
      // die Probe: Kraft einsetzen, es muss wieder die Bohrung herauskommen
      near(d1(value(back), a, f, rm), size, 0.006, form)
      const kg = (2 * value(back)) / 9.81
      near(value(step(task.steps, 'zentrier-masse')!), kg, 0.51, form)
      const decide = step(task.steps, 'zentrier-traegt')!
      const actual = after(decide.question, /Das Teil wiegt /)
      expect(/^Ja, die Bohrung/.test(correctOf(decide)), form).toBe(actual <= kg)
      expect(Math.abs(actual / kg - 1), form).toBeGreaterThan(0.09)
      seen++
    }
    expect(seen).toBeGreaterThan(20)
  })

  it('Einfluss ohne Zahlen: mit zwei Beispielen nachgerechnet', () => {
    const change: readonly [RegExp, (f: number, a: number, feed: number, rm: number) => number][] = [
      [/doppelt so schwer/, (f, a, s, rm) => d1(2 * f, a, s, rm)],
      [/leichter/, (f, a, s, rm) => d1(0.7 * f, a, s, rm)],
      [/Vorschub je Umdrehung wird erhöht/, (f, a, s, rm) => d1(f, a, 1.5 * s, rm)],
      [/^Der Vorschub wird halbiert/, (f, a, s, rm) => d1(f, a, s / 2, rm)],
      [/Schnitttiefe wird größer/, (f, a, s, rm) => d1(f, 1.5 * a, s, rm)],
      [/Stahl ist fester/, (f, a, s, rm) => d1(f, a, s, 1.5 * rm)],
      [/Stahl ist weicher/, (f, a, s, rm) => d1(f, a, s, 0.7 * rm)],
      [/Doppelte Schnitttiefe, dafür halber Vorschub/, (f, a, s, rm) => d1(f, 2 * a, s / 2, rm)],
      [/wiegt aber gleich viel/, (f, a, s, rm) => d1(f, a, s, rm)],
    ]
    const met = new Set<RegExp>()
    for (const { task, form } of of('zentrier-einfluss')) {
      for (const row of task.steps[0].match!.rows) {
        const fits = change.filter(([p]) => p.test(row.content))
        expect(fits.length, row.content).toBe(1)
        met.add(fits[0][0])
        for (const [f, a, s, rm] of [[300, 2, 0.3, 600], [900, 1, 0.1, 400]]) {
          const [before, now] = [d1(f, a, s, rm), fits[0][1](f, a, s, rm)]
          expect(row.answer, `${form} ${row.content}`).toBe(Math.abs(now - before) < 1e-9 ? 'gleich' : now > before ? 'groesser' : 'kleiner')
        }
      }
      const jump = step(task.steps, 'zentrier-vielfach')
      if (!jump) continue
      const by = /viermal/.test(jump.question) ? 4 : /neunmal/.test(jump.question) ? 9 : 16
      const factor = d1(by * 300, 2, by * 0.3, 600) / d1(300, 2, 0.3, 600)
      expect(correctOf(jump), form).toContain({ 2: 'doppelt so groß', 3: 'dreimal so groß', 4: 'viermal so groß' }[Math.round(factor)]!)
      near(factor, Math.round(factor), 1e-9, form)
    }
    expect(met.size).toBe(change.length)
  })

  it('Formen: Bild 1 gewölbt, Bild 2 gerade, Bild 3 und 4 mit Senkung', () => {
    for (const { task, form } of of('zentrier-form')) {
      const [first, need] = task.steps
      if (first.match) expect(first.match.rows.map((r) => first.match!.targets.find((t) => t.id === r.answer)!.content), form).toEqual(['Gewölbte Lauffläche', 'Gerade Lauffläche ohne Schutz', 'Gerade Lauffläche mit Schutzsenkung', 'Gerade Lauffläche mit Schutzsenkung'])
      else expect(correctChoice(first).spot, form).toBe(/gewölbte/.test(first.question) ? '1' : '2')
      // zwischen Spitzen und noch einmal gebraucht → Schutz; nur einmal → ohne; nie zwischen Spitzen → keine
      const again = /geschliffen|wieder zwischen|noch einmal zwischen/.test(need.question)
      const chuck = /Drehfutter/.test(need.question)
      expect(correctOf(need), need.question).toMatch(chuck ? /^Gar keine/ : again ? /^Eine mit Schutzsenkung/ : /^Eine ohne Schutzsenkung/)
    }
  })
})

// ---------------------------------------------------------------- Freistich

// welche Flächen der Text schleifen lässt
const groundIn = (text: string) => (/Beide Flächen|Sitz und Schulter werden geschliffen|Planfläche der Schulter geschliffen/.test(text) ? 'beide' : /gedreht|gedrehten Schulter/.test(text) ? 'mantel' : null)

describe('Spanteile: Schleifen und Freistich', () => {
  it('Form E, wenn nur der Mantel geschliffen wird, sonst Form F', () => {
    for (const { task, form } of of('freistich-form')) {
      const s = step(task.steps, 'freistich-wahl')!
      const faces = groundIn(s.question)
      expect(faces, s.question).not.toBeNull()
      expect(correctOf(s), form).toBe(faces === 'beide' ? 'Freistich Form F' : 'Freistich Form E')
      const changed = step(task.steps, 'freistich-geaendert')
      if (changed) expect(correctOf(changed), form).toMatch(faces === 'beide' ? /Form E$/ : /Form F$/)
    }
  })

  it('an der Welle: Innenecke mit geschliffenem Mantel E, mit geschliffener Schulter F, am Gewinde Gewindefreistich', () => {
    for (const { task, form } of of('freistich-stelle')) {
      const { seats, corners } = figureOf(task.steps[0].figure, 'seats')
      const own = corners.map(({ at, kind }) => {
        const thin = seats[at].d < seats[at + 1].d ? seats[at] : seats[at + 1]
        if (kind === 'aussen') return 'Kein Freistich'
        return thin.thread ? 'Gewindefreistich' : !thin.ground ? 'Kein Freistich' : seats[at].face ? 'Freistich Form F' : 'Freistich Form E'
      })
      const first = task.steps[0]
      if (first.match) {
        expect(first.match.rows.map((r) => first.match!.targets.find((t) => t.id === r.answer)!.content), form).toEqual(own)
        continue
      }
      const spots = own.flatMap((x, i) => (/Form/.test(x) ? [String(i + 1)] : []))
      expect(spots, form).toEqual([correctChoice(first).spot])
      const which = step(task.steps, 'freistich-stelle-form')
      if (which) expect(correctOf(which), form).toBe(own[Number(spots[0]) - 1])
    }
  })

  it('Ecke wählen: Das Bild passt zu den geschliffenen Flächen, die Prüfung jeder Aussage stimmt', () => {
    // Scheibe läuft aus, Ring kommt vorbei, Übergang ist weich
    const truth = {
      mantel: { scharf: [false, true, false], rund: [false, false, true], E: [true, true, true], F: [true, true, true] },
      beide: { scharf: [false, true, false], rund: [false, false, true], E: [false, true, true], F: [true, true, true] },
    }
    let checks = 0
    for (const { task, form } of of('freistich-bild')) {
      const faces = groundIn(task.steps[0].question)!
      expect(faces, task.steps[0].question).not.toBeNull()
      expect(figureOf(correctChoice(task.steps[0]).figure, 'shoulder').form, form).toBe(faces === 'beide' ? 'F' : 'E')
      const check = step(task.steps, 'freistich-pruefen')
      if (!check) continue
      const f = figureOf(check.figure, 'shoulder')
      expect(f.faces, form).toBe(faces)
      const order = [/Schleifscheibe läuft frei/, /Ring mit kleiner Fase/, /Übergang ist weich/]
      const { rows, targets } = check.match!
      for (const row of rows) {
        const i = order.findIndex((p) => p.test(row.content))
        expect(targets.find((t) => t.id === row.answer)!.content, `${form} ${row.content}`).toBe(truth[faces][f.form][i] ? 'Trifft zu' : 'Trifft nicht zu')
        checks++
      }
    }
    expect(checks).toBeGreaterThan(60)
  })

  it('Ursachen: Riss oder Bruch = Kerbe, Schleifen und Maß = Auslauf, Sitz des Gegenstücks = Anlage', () => {
    const cause = (text: string) => (/gerissen|abgebrochen|Anriss/.test(text) ? 'Der Übergang war zu scharf' : /geschliffen|Schleifen|maßhaltig/.test(text) ? 'Die Scheibe konnte nicht frei auslaufen' : 'Das Gegenstück lag nicht an der Schulter an')
    for (const { task, form } of of('freistich-grund')) {
      const s = task.steps[0]
      if (s.match) for (const r of s.match.rows) expect(s.match.targets.find((t) => t.id === r.answer)!.content, r.content).toBe(cause(r.content))
      else expect(correctOf(s), form).toBe(cause(s.question))
    }
  })
})

// ---------------------------------------------------------------- Nichts vorweg

describe('Spanteile: kein Schritt verrät den nächsten', () => {
  it('Frage, Tipp und Erklärung nennen nie die richtige Antwort eines späteren Schritts', () => {
    const plain = (text: string) => text.toLowerCase().replace(/\.$/, '')
    for (const { task, form } of tasks) {
      task.steps.forEach((s, i) => {
        for (const later of task.steps.slice(i + 1)) {
          const answer = later.choices.find((c) => c.correct)?.content
          // kurze Antworten wie „Form E“ oder eine Zahl stehen zu Recht auch anderswo
          if (!answer || answer.length < 25 || answer.startsWith('$')) continue
          for (const text of [s.question, s.hint, s.explanation.detailed, s.explanation.short]) expect(plain(text), `${form} ${s.id} → ${later.id}`).not.toContain(plain(answer))
        }
      })
    }
  })
})

// ---------------------------------------------------------------- Gesetzte Rechnungen

describe('Spanteile: jede gesetzte Rechnung stimmt', () => {
  it('der kleine Rechner kann Wurzeln, Hochzahlen und Prozent', () => {
    expect(valueOf(String.raw`1{,}15 \cdot \sqrt{(320 + 900) \cdot \frac{2{,}9}{600}}`)).toBeCloseTo(2.7926, 4)
    expect(valueOf(String.raw`\frac{4^2}{1{,}15^2}`)).toBeCloseTo(12.098, 3)
    expect(valueOf(String.raw`67{,}5\,\%`)).toBeCloseTo(0.675, 9)
    expect(valueOf(String.raw`-3^2 + 27\,\text{mm}`)).toBe(18)
    expect(valueOf('d_1')).toBeNull()
    expect(() => checkEquations(['20 + 7 = 28'], 'falsch')).toThrow()
  })

  it('Erklärungen und Ergebnisse der Aufgaben', () => {
    let checked = 0
    for (const { task, form } of tasks) for (const s of task.steps) for (const text of [s.explanation.detailed, s.explanation.short]) checked += checkEquations(formulasIn(text), `${form} ${s.id}`)
    expect(checked).toBeGreaterThan(1500)
  })

  it('Karten', () => {
    const latexes = cardsInTopic(COURSE).flatMap((c) => c.examples.flatMap((e) => ('lines' in e ? e.lines.flatMap((l) => (l.latex ? [l.latex] : [])) : [])))
    expect(checkEquations(latexes, 'Karten')).toBeGreaterThanOrEqual(12)
  })
})

describe('Spanteile: Katalogbeispiele der Rechenfehler', () => {
  it('jedes Beispiel ist die falsche Rechnung zu den Zahlen oben in errorRulesSpanteile.ts, das Ergebnis weicht ab', () => {
    const chips = 1 - (80 ** 2 * 20 + 40 ** 2 * 180) / (80 ** 2 * 200)
    const [depth, cone, d] = [20 + 7, 0.3 * 8.5, d1(320, 2, 0.3, 600)]
    const rows: Record<string, readonly [wrong: number, right: number]> = {
      'kon-span-durchmesser': [1 - (80 * 20 + 40 * 180) / (80 * 200), chips],
      'kon-span-rest': [1 - chips, chips],
      'kon-span-laenge': [1 - 0.5 ** 2, chips],
      'kon-span-basis': [chips / (1 - chips), chips],
      'kon-span-rohteil': [7.9 * 4, 5.33 * 4],
      'kon-span-kosten': [5.33 * 1.6, 5.33 * 4],
      'kon-loch-ohne-auslauf': [20, depth],
      'kon-loch-abgezogen': [20 - 7, depth],
      'kon-loch-kegel-dabei': [depth + cone, depth],
      'kon-loch-kegel-vergessen': [depth, depth + cone],
      'kon-loch-kegel-nenn': [0.3 * 10, cone],
      'kon-loch-kegel-halb': [0.3 * 4.25, cone],
      'kon-loch-kegel-ganz': [depth + 8.5, depth + cone],
      'kon-loch-wand': [36 - 7 - cone, 36 - 4 - 7 - cone],
      'kon-loch-tiefe-rest': [depth + cone, 36 - depth - cone],
      'kon-zentrier-gewicht': [d1(640, 2, 0.3, 600), d],
      'kon-zentrier-faktor': [d / 1.15, d],
      'kon-zentrier-schnitt': [d1(320, 0.8, 0.3, 600), d],
      'kon-zentrier-nur-gewicht': [d1(320, 0, 0.3, 600), d],
      'kon-zentrier-wurzel': [1.15 * (d / 1.15) ** 2, d],
      'kon-zentrier-quadrat': [3.15 / 1.15, (3.15 / 1.15) ** 2],
    }
    const rules = konErrorRulesOf(COURSE)
    expect(rules.map((r) => r.id).sort()).toEqual([...Object.keys(rows), 'kon-zentrier-abrunden', 'kon-zentrier-gross', 'kon-zentrier-masse'].sort())
    for (const r of rules) {
      if (!(r.id in rows)) continue
      const [wrong, right] = rows[r.id]
      const sides = r.wrongFormula.split(/=|\\approx/)
      near(valueOf(sides[0])!, wrong, 0.005, r.id)
      if (sides.length > 1) expect(checkEquations([r.wrongFormula], r.id), r.id).toBe(1)
      expect(Math.abs(wrong / right - 1), r.id).toBeGreaterThan(0.06)
    }
    // gewählt wird die nächste Größe über 2,79 mm, also 3,15 mm; 64 kg sind keine 64 N
    near(d, 2.79, 0.005, 'd₁')
    expect(rules.find((r) => r.id === 'kon-zentrier-abrunden')!.wrongFormula).toBe(String.raw`2{,}79 \to 2{,}5`)
    expect(rules.find((r) => r.id === 'kon-zentrier-gross')!.wrongFormula).toBe(String.raw`2{,}79 \to 4`)
    expect(rules.find((r) => r.id === 'kon-zentrier-masse')!.wrongFormula).toBe(String.raw`F_G = 64\,\text{N}`)
  })
})
