import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import { planQuestion } from '../quiz/plan.ts'
import { type MatchQuestion, type OrderQuestion, type Question, correctOptionsOf } from '../quiz/types.ts'
import { ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS, WK_TOPICS } from './engine.ts'
import { type DensityFigure, type TimelineFigure, type TreeFigure, TREE, TREE_EXAMPLE_METALS, TYPE_EXAMPLES, isWkFigureId, wkFigureById } from './figures.ts'
import { LIGHT_HEAVY_LIMIT, METALS, densityOf, metalById } from './materials.ts'
import {
  DIAGRAM_TYPES,
  DIAGRAM_TYPE_NAMES,
  LINE_MARK_CLEAR,
  MIN_LINE_MARK_GAP,
  PHASE_PLOT,
  PHASE_SYSTEMS,
  defaultPoint,
  diagramOf,
  distanceToPolyline,
  fieldOutline,
  labelSpots,
  lineMarks,
  linePoints,
  phaseSystemById,
  stateAt,
} from './phaseDiagram.ts'

// Bilder der Werkstoffkunde (M5 Schritt 1b): Jede Id der Fragen, Rechnungen und Lernkarten ergibt ein Bild, und das Bild
// passt zur Aufgabe (Werkstoffe stehen dort im Baum, wo die Antwort sie einordnet; Dichten und Reihenfolgen wie in der
// Aufgabe; der Zeitstrahl zeigt die Reihenfolge und die Überlappung, ohne Jahreszahlen).

const COURSE = 'wk-gruppen'
const topic = WK_TOPICS.find((t) => t.bank.course === COURSE)!
const questions = topic.bank.questions
const question = <Q extends Question>(id: string) => questions.find((q) => q.id === id) as Q
const tree = (id: string) => wkFigureById(id) as TreeFigure
const density = (id: string) => wkFigureById(id) as DensityFigure
const timeline = (id: string) => wkFigureById(id) as TimelineFigure
const calcsAt = (level: Level, count: number) =>
  Array.from({ length: count }, (_, i) => WK_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * 7919 })!).filter(Boolean)

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
    else expect(segment.text, `${context}: Hochzahl außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻]/)
  }
}

// alle Ids, die Fragen, Rechnungen und Karten nennen
function usedIds(): string[] {
  const ids = new Set<string>()
  for (const q of questions) {
    if (q.figure) ids.add(q.figure)
    if (q.resultFigure) ids.add(q.resultFigure)
  }
  for (const level of [2, 3] as const) {
    for (const calc of calcsAt(level, 200)) {
      if (calc.task.resultFigure) ids.add(calc.task.resultFigure)
      for (const step of calc.task.steps) if (step.figure) ids.add(step.figure)
    }
  }
  for (const card of cardsInTopic(COURSE)) for (const f of card.figures ?? []) ids.add(f)
  return [...ids]
}

// Zeile des Baums mit diesem Namen (ohne Groß- und Kleinschreibung)
const rowIndex = (figure: TreeFigure, label: string) => figure.rows.findIndex((r) => r.label.toLowerCase() === label.toLowerCase())
// liegt Zeile i unter (oder auf) Zeile ancestor?
function under(figure: TreeFigure, i: number, ancestor: number): boolean {
  for (let j = i; j >= 0; j = figure.rows[j].parent) if (j === ancestor) return true
  return false
}
const chipRow = (figure: TreeFigure, chip: string) => figure.rows.findIndex((r) => r.chips.includes(chip))

describe('Werkstoffkunde: Bilder', () => {
  it('jede Id der Fragen, Rechnungen und Lernkarten ergibt ein Bild mit setzbarer Unterschrift', () => {
    const ids = usedIds()
    expect(ids.some((id) => id.startsWith('wk-baum'))).toBe(true)
    expect(ids.some((id) => id.startsWith('wk-dichte:') && /\d/.test(id))).toBe(true)
    expect(ids.some((id) => id.startsWith('wk-zeit'))).toBe(true)
    for (const id of ids) {
      expect(isWkFigureId(id), id).toBe(true)
      const figure = wkFigureById(id)
      expect(figure, id).toBeDefined()
      expectRenderable(figure!.caption, `${id}: Unterschrift`)
      expect(figure!.description, id).not.toMatch(/undefined|NaN|\[object|null/)
    }
  })

  it('unbekannte Ids und Zusätze ergeben kein Bild', () => {
    for (const id of ['wk-baum:', 'wk-baum:xyz', 'wk-baum:?xyz', 'wk-dichte:Xx', 'wk-dichte:1.2,3.4', 'wk-dichte:Ti,Ti', 'wk-zeit:foo', 'wk-foo', 'wk-dichte:2,7']) {
      expect(wkFigureById(id), id).toBeUndefined()
    }
    expect(isWkFigureId('gitter-nacl')).toBe(false)
    expect(isWkFigureId('wk-baum:gusseisen')).toBe(true)
  })

  it('Fragen geben ihr Ergebnis-Bild in jeder Fassung weiter, das Bild unter der Frage nur, wo es nichts verrät', () => {
    const withResult = questions.filter((q) => q.resultFigure)
    expect(withResult.length).toBeGreaterThanOrEqual(20)
    for (const q of withResult) {
      for (let v = 0; v < 3; v++) {
        const task = planQuestion(q, topic.misconceptions, { level: q.level as Level, seed: 500000 + 50 * q.no + v }, v)
        expect(task.resultFigure, q.id).toBe(q.resultFigure)
        expect(task.steps[0].figure, q.id).toBe(q.figure)
      }
    }
    // Bilder unter der Frage: höchstens ein Baum mit verdeckten Feldern, ohne Marken und Beispiele; unter einem verdeckten
    // Feld ist alles verdeckt (sichtbare Zweige verrieten den Namen darüber), und kein sichtbarer Name steht in der Antwort.
    // In Schritt 1b hat deshalb keine Frage ein Bild unter der Frage (Frage 204 hätte die oberste Stufe verraten).
    for (const q of questions.filter((q) => q.figure)) {
      const figure = tree(q.figure!)
      expect(figure.kind, q.id).toBe('tree')
      expect(figure.rows.every((r) => !r.marked && r.chips.length === 0 && r.examples === null), q.id).toBe(true)
      figure.rows.forEach((r, i) => {
        if (figure.rows.some((h, j) => h.hidden && j !== i && under(figure, i, j))) expect(r.hidden, `${q.id}: ${r.label}`).toBe(true)
      })
      const answers = q.kind === 'single' || q.kind === 'multi' ? correctOptionsOf(q).map((o) => o.text).join(' ') : ''
      for (const r of figure.rows.filter((r) => !r.hidden && r.depth > 0)) expect(answers.includes(r.label), `${q.id}: ${r.label}`).toBe(false)
    }
    expect(question('wk-g-baum-oben').figure).toBeUndefined()
  })

  it('verdeckte Felder: Name weder im Bild noch in der Beschreibung', () => {
    const figure = tree('wk-baum:?metalle,?eisen,?stahl,?eisenguss,?ne,?leicht,?schwer')
    expect(figure.rows.filter((r) => r.hidden).length).toBe(7)
    for (const name of ['Metalle (', 'Eisenwerkstoffe', 'Stähle', 'Nichteisenmetalle', 'Leichtmetalle']) expect(figure.description, name).not.toContain(name)
    expect(figure.description).toContain('verdecktes Feld')
  })
})

describe('Werkstoffkunde: Baum der Werkstoffgruppen', () => {
  it('drei Gruppen ganz oben, Verbund ohne weitere Stufe, Beispiele der Metalle passend zur Dichte', () => {
    const full = tree('wk-baum')
    expect(full.rows[0].label).toBe('Werkstoffe')
    expect(full.rows.filter((r) => r.depth === 1).map((r) => r.label)).toEqual(['Metalle', 'Nichtmetalle', 'Verbundwerkstoffe'])
    const verbund = rowIndex(full, 'Verbundwerkstoffe')
    expect(full.rows.some((r) => r.parent === verbund)).toBe(false)
    expect(full.rows.length).toBe(TREE.length + 1)
    for (const symbol of TREE_EXAMPLE_METALS) {
      const metal = metalById(symbol)!
      const light = ratToNumber(densityOf(metal)) < LIGHT_HEAVY_LIMIT
      const row = full.rows[rowIndex(full, light ? 'Leichtmetalle' : 'Schwermetalle')]
      expect(row.examples, symbol).toContain(metal.name)
    }
    // jedes Metall der Kennwerttabelle landet als Marke auf seinem Zweig
    for (const metal of METALS) {
      const figure = tree(`wk-baum:${metal.id}`)
      const label = figure.rows[chipRow(figure, metal.name)].label
      expect(label, metal.id).toBe(metal.group === 'eisen' ? 'Eisenwerkstoffe' : metal.group === 'leicht' ? 'Leichtmetalle' : 'Schwermetalle')
    }
  })

  it('Zuordnen: jeder Werkstoff steht im Ergebnis-Bild unter dem Zweig der richtigen Antwort', () => {
    // Namen in den Fragen → Marke im Bild
    const CHIP: Readonly<Record<string, string>> = {
      'Polyethylen (ein Kunststoff)': 'Polyethylen',
      'glasfaserverstärkter Kunststoff': 'GFK',
      'kohlenstofffaserverstärkter Kunststoff': 'CFK',
    }
    for (const id of ['wk-g-baum-zuordnen', 'wk-g-fallen-zuordnen']) {
      const q = question<MatchQuestion>(id)
      const figure = tree(q.resultFigure!)
      for (const pair of q.pairs) {
        const chip = chipRow(figure, CHIP[pair.left] ?? pair.left)
        const target = rowIndex(figure, pair.right)
        expect(chip, `${id}: ${pair.left}`).toBeGreaterThan(0)
        expect(target, `${id}: ${pair.right}`).toBeGreaterThan(0)
        expect(under(figure, chip, target), `${id}: ${pair.left} → ${pair.right}`).toBe(true)
      }
      // keine Marke ohne Paar
      expect(figure.rows.flatMap((r) => r.chips).length, id).toBe(q.pairs.length)
    }
  })

  it('Einzelfragen: Marke und hervorgehobener Weg wie in der Antwort', () => {
    const gusseisen = tree(question('wk-g-gusseisen').resultFigure!)
    expect(gusseisen.rows[chipRow(gusseisen, 'Gusseisen')].label).toBe('Eisengusswerkstoffe')
    expect(gusseisen.rows.filter((r) => r.marked).map((r) => r.label)).toEqual(['Werkstoffe', 'Metalle', 'Eisenwerkstoffe', 'Eisengusswerkstoffe'])
    const hart = tree(question('wk-g-hartmetall').resultFigure!)
    expect(hart.rows[chipRow(hart, 'Hartmetall')].label).toBe('Verbundwerkstoffe')
    // Weg zu Kupfer: genau die Stufen der Reihenfolge
    const weg = question<OrderQuestion>('wk-g-baum-weg')
    const kupfer = tree(weg.resultFigure!)
    expect(kupfer.rows.filter((r) => r.marked && r.depth > 0).map((r) => r.label)).toEqual(weg.items.slice(0, -1).map((i) => i.text))
    expect(kupfer.rows.flatMap((r) => r.chips)).toEqual([weg.items.at(-1)!.text])
    // Nichtmetalle: jede richtige Aussage nennt einen Werkstoff, der im Bild unter Natur bzw. künstlich steht
    const nicht = question('wk-g-nichtmetalle')
    const figure = tree(nicht.resultFigure!)
    for (const chip of figure.rows.flatMap((r) => r.chips)) {
      const row = figure.rows[chipRow(figure, chip)]
      const statement = correctOptionsOf(nicht as Parameters<typeof correctOptionsOf>[0]).find((o) => o.text.startsWith(chip))
      expect(statement, chip).toBeDefined()
      expect(statement!.text.includes('Naturwerkstoff'), chip).toBe(row.label === 'Naturwerkstoffe')
    }
  })

  it('oberste Stufe: im Ergebnis hervorgehoben, wie die Antwort', () => {
    const q = question('wk-g-baum-oben')
    const result = tree(q.resultFigure!)
    const marked = result.rows.filter((r) => r.marked && r.depth === 1).map((r) => r.label)
    expect(marked.join(', ').replace(/, (?=[^,]*$)/, ' und ')).toBe(correctOptionsOf(q as Parameters<typeof correctOptionsOf>[0])[0].text)
  })
})

describe('Werkstoffkunde: Dichte-Skala', () => {
  it('Beispiele der Vorlesung, Grenze bei 5, Achse bis über den größten Wert', () => {
    const figure = density('wk-dichte')
    expect(figure.dots.map((d) => d.symbol).sort()).toEqual([...TREE_EXAMPLE_METALS].sort())
    expect(figure.limit).toBe(5)
    for (const id of ['wk-dichte', 'wk-dichte:Au', 'wk-dichte:19.3', 'wk-dichte:W,kg']) {
      const f = density(id)
      expect(Math.max(...f.dots.map((d) => d.value), f.sample?.value ?? 0), id).toBeLessThan(f.max)
    }
    expect(density('wk-dichte:kg').kg).toBe(true)
  })

  it('Zuordnen, Ordnen, Titan und Datenblatt: das Bild zeigt, was die Antwort sagt', () => {
    const match = question<MatchQuestion>('wk-g-leicht-schwer')
    const all = density(match.resultFigure!)
    for (const pair of match.pairs) {
      const dot = all.dots.find((d) => d.name === pair.left)
      expect(dot, pair.left).toBeDefined()
      expect(dot!.value < all.limit, pair.left).toBe(pair.right === 'Leichtmetall')
    }
    const order = question<OrderQuestion>('wk-g-dichte-ordnen')
    const ordered = density(order.resultFigure!)
    const sorted = ordered.dots.filter((d) => d.marked)
    expect(sorted.map((d) => d.name)).toEqual(order.items.map((i) => i.text))
    // Eisen liegt über der Grenze, ist aber ein Eisenwerkstoff: Gruppe und Satz in der Unterschrift
    expect(ordered.dots.find((d) => d.symbol === 'Fe')!.group).toBe('eisen')
    expect(ordered.caption).toContain('Eisen ist ein Eisenwerkstoff')
    expect(density('wk-dichte').caption).not.toContain('Eisen')
    const titan = density(question('wk-g-titan').resultFigure!)
    const ti = titan.dots.find((d) => d.symbol === 'Ti')!
    expect(ti.marked).toBe(true)
    expect(ti.value).toBeLessThan(titan.limit)
    const blatt = question('wk-g-datenblatt')
    const sheet = density(blatt.resultFigure!)
    expect(sheet.kg).toBe(true)
    expect(blatt.prompt).toContain(`${sheet.sample!.value * 1000}`)
    expect(correctOptionsOf(blatt as Parameters<typeof correctOptionsOf>[0])[0].text.startsWith(sheet.sample!.value > sheet.limit ? 'Schwermetall' : 'Leichtmetall')).toBe(true)
  })

  it('Rechnungen: Marke bei der Dichte aus der Aufgabe, auf der Seite der Einteilung, zweite Reihe bei kg/m³', () => {
    let count = 0
    for (const level of [2, 3] as const) {
      for (const calc of calcsAt(level, 300)) {
        if (!calc.form.startsWith('dichte')) continue
        count++
        const figure = density(calc.task.resultFigure!)
        const steps = Object.fromEntries(calc.task.steps.map((s) => [s.id, s]))
        // Dichte unabhängig aus dem richtigen Schritt der Aufgabe gelesen
        const content = (steps.umrechnen ?? steps.dichte).choices.find((c) => c.correct)!.content
        const shown = Number(/(\d+(?:\{,\}\d+)?)/.exec(content)![1].replace('{,}', '.'))
        expect(Math.abs(figure.sample!.value / shown - 1), `${calc.form}: ${content}`).toBeLessThan(0.006)
        expect(calc.task.resultText!.includes('Schwermetall'), calc.form).toBe(figure.sample!.value > figure.limit)
        expect(figure.kg, calc.form).toBe(Boolean(steps.umrechnen))
        expect(figure.sample!.value, calc.form).toBeLessThan(figure.max)
        // die Dichte passt zu dem Metall, aus dem die Aufgabe gebaut ist
        expect(Math.abs(figure.sample!.value / ratToNumber(densityOf(metalById(calc.substance)!)) - 1), calc.form).toBeLessThan(0.012)
      }
    }
    expect(count).toBeGreaterThan(100)
  })
})

describe('Werkstoffkunde: Zeitstrahl', () => {
  it('Reihenfolge wie in der Frage, Eisenzeit und Antike überlappen, keine Jahreszahlen', () => {
    const order = question<OrderQuestion>('wk-g-zeitalter')
    const figure = timeline(order.resultFigure!)
    const byLabel = (label: string) => figure.periods.find((p) => p.label === label)!
    const starts = order.items.map((i) => byLabel(i.text).from)
    expect(starts).toEqual([...starts].sort((a, b) => a - b))
    expect(new Set(starts).size).toBe(starts.length)
    // in jeder Reihe lückenlos nacheinander
    for (const row of [0, 1] as const) {
      const periods = figure.periods.filter((p) => p.row === row)
      for (let i = 1; i < periods.length; i++) expect(periods[i].from).toBe(periods[i - 1].to)
    }
    const eisen = byLabel('Eisenzeit')
    const antike = byLabel('Antike')
    expect(antike.from).toBe(eisen.from)
    expect(antike.to).toBeGreaterThan(eisen.to)
    expect(byLabel('Bronzezeit').to).toBeLessThanOrEqual(antike.from)
    for (const id of ['wk-zeit', 'wk-zeit:ueberlappung']) {
      const f = timeline(id)
      expect(`${f.caption} ${f.description} ${f.rows.join(' ')} ${f.periods.map((p) => p.label).join(' ')}`, id).not.toMatch(/\d/)
    }
    for (const id of ['wk-g-antike', 'wk-g-epochen-falle']) {
      const f = timeline(question(id).resultFigure!)
      expect(f.overlap, id).toBe(true)
      expect(f.periods.filter((p) => p.marked).map((p) => p.id).sort(), id).toEqual(['antike', 'eisen'])
    }
  })
})

// ---------------------------------------------------------------- Zustandsdiagramme (Schritt 2a)

describe('Werkstoffkunde: Bild „Zustandsdiagramm“', () => {
  const phase = (id: string) => {
    const figure = wkFigureById(id)
    if (figure?.kind !== 'phase') throw new Error(`kein Zustandsdiagramm: ${id}`)
    return figure
  }

  it('jedes System ergibt ein beschriftetes Bild; Ids mit Zusätzen und ihre Grenzen', () => {
    for (const system of PHASE_SYSTEMS) {
      expect(phase(`wk-zd:${system.id}`)).toMatchObject({ systems: [system.id], labeled: true, point: null, tie: false, interactive: false })
      expect(isWkFigureId(`wk-zd:${system.id}`)).toBe(true)
    }
    expect(phase('wk-zd:ab-rand-1,leer,p30@600,konode')).toMatchObject({ labeled: false, point: { c: 30, t: 600 }, tie: true })
    expect(phase('wk-zd:cu-ni,anfassen').interactive).toBe(true)
    expect(phase('wk-zd:typen')).toMatchObject({ systems: TYPE_EXAMPLES, interactive: true })
    // unbekanntes System, unbekannter Zusatz, Konode ohne Punkt, im Einphasenfeld, Punkt auf einer Linie oder außerhalb
    for (const bad of ['wk-zd:xy', 'wk-zd', 'wk-zd:cu-ni,bunt', 'wk-zd:cu-ni,konode', 'wk-zd:cu-ni,p50@1480,konode', 'wk-zd:bi-cd,p30@146', 'wk-zd:bi-cd,p30@900', 'wk-zd:typen,leer']) {
      expect(wkFigureById(bad), bad).toBeUndefined()
    }
  })

  it('die fünf Beispiele zum Umschalten decken die fünf Typen ab', () => {
    expect(TYPE_EXAMPLES.map((id) => phaseSystemById(id)!.type).sort()).toEqual([...DIAGRAM_TYPES].sort())
  })

  it('ohne Beschriftung verraten Unterschrift und Beschreibung den Typ nicht', () => {
    for (const system of PHASE_SYSTEMS) {
      const figure = phase(`wk-zd:${system.id},leer`)
      for (const text of [figure.caption, figure.description]) {
        for (const name of Object.values(DIAGRAM_TYPE_NAMES)) expect(text).not.toContain(name)
        expect(text).not.toMatch(/eutekt|peritekt|Linse|mischbar|Liquidus|Solidus|Solvus/)
      }
    }
  })

  it('Bild passt zur Aufgabe: Punkt und Konode liegen im genannten Feld, die Beschreibung nennt alle Felder', () => {
    const figure = phase('wk-zd:ab-rand-1,p30@600,konode')
    const d = diagramOf(phaseSystemById('ab-rand-1')!)
    const state = stateAt(d, 30, 600)!
    expect(state.field.id).toBe('S+alpha')
    expect(figure.description).toContain(`im Feld ${state.field.name}`)
    for (const f of d.fields) expect(phase('wk-zd:ab-rand-1').description).toContain(f.name)
    expect(figure.caption).toContain(String.raw`$30\,\%$ B bei $600\,^\circ\mathrm{C}$`)
  })

  it('jedes Feld bekommt einen Platz für seinen Namen, und der liegt im Feld', () => {
    for (const system of PHASE_SYSTEMS) {
      const d = diagramOf(system)
      const spots = labelSpots(d)
      for (const f of d.fields) {
        const spot = spots[f.id]
        expect(spot, `${system.id}: ${f.id}`).toBeDefined()
        expect(stateAt(d, spot.c, spot.t)?.field.id, `${system.id}: ${f.id}`).toBe(f.id)
      }
    }
  })

  it('nummerierte Linien (Schritt 2c-2): jede Nummer auf ihrer Linie, frei von anderen Linien, Enden und Rahmen, weit genug auseinander', () => {
    for (const system of PHASE_SYSTEMS) {
      const d = diagramOf(system)
      const marks = lineMarks(d)
      expect(marks, system.id).not.toBeNull()
      expect(phase(`wk-zd:${system.id},leer,linien`)).toMatchObject({ lineNumbers: true, labeled: false, colored: false, numbered: false })
      const s = d.system
      const px = (p: { c: number; t: number }) => ({ x: (p.c / 100) * PHASE_PLOT.width, y: ((s.tMax - p.t) / (s.tMax - s.tMin)) * PHASE_PLOT.height })
      expect(marks!.map((m) => m.line).sort(), system.id).toEqual(d.lines.map((l) => l.id).sort())
      const at = marks!.map(px)
      for (const [i, m] of marks!.entries()) {
        const context = `${system.id}: ${m.line}`
        for (const l of d.lines) {
          const dist = distanceToPolyline(at[i], linePoints(l, 200).map(px))
          if (l.id === m.line) expect(dist, context).toBeLessThan(1)
          else expect(dist, `${context} neben ${l.id}`).toBeGreaterThanOrEqual(LINE_MARK_CLEAR - 0.5)
        }
        for (const p of d.points) expect(Math.hypot(px(p).x - at[i].x, px(p).y - at[i].y), `${context} am Punkt ${p.id}`).toBeGreaterThanOrEqual(LINE_MARK_CLEAR)
        expect(at[i].x >= 10 && at[i].x <= PHASE_PLOT.width - 10 && at[i].y >= 10 && at[i].y <= PHASE_PLOT.height - 10, context).toBe(true)
        for (const b of at.slice(i + 1)) expect(Math.hypot(b.x - at[i].x, b.y - at[i].y), context).toBeGreaterThanOrEqual(MIN_LINE_MARK_GAP)
      }
      // von oben nach unten in Streifen, im Streifen von links nach rechts
      const strip = (p: { y: number }) => Math.floor((p.y / PHASE_PLOT.height) * 10)
      for (const [i, p] of at.slice(1).entries()) expect(strip(p) > strip(at[i]) || (strip(p) === strip(at[i]) && p.x >= at[i].x), system.id).toBe(true)
    }
    // nur ohne Namen und Farben, nicht zusammen mit nummerierten Feldern
    for (const bad of ['wk-zd:ab-rand-1,linien', 'wk-zd:ab-rand-1,farbig,linien', 'wk-zd:ab-rand-1,leer,nummern,linien']) expect(wkFigureById(bad), bad).toBeUndefined()
    expect(phase('wk-zd:ab-rand-1,leer,linien').description).toContain('Die Linien sind von 1 bis 7 nummeriert')
  })

  it('der Startpunkt zum Anfassen liegt in einem Feld mit Schmelze und Kristallen', () => {
    for (const system of PHASE_SYSTEMS) {
      const d = diagramOf(system)
      const p = defaultPoint(d)
      const state = stateAt(d, p.c, p.t)!
      expect(state.phases.length, system.id).toBe(2)
      expect(state.phases.filter((x) => ['S', 'SA', 'SB'].includes(x.phase.id)).length, system.id).toBe(1)
    }
  })

  it('Umrisse der Felder schließen an die Linien an', () => {
    for (const system of PHASE_SYSTEMS) {
      const d = diagramOf(system)
      for (const f of d.fields) {
        const outline = fieldOutline(f)
        expect(outline.length).toBeGreaterThan(4)
        for (const p of outline) {
          expect(p.c).toBeGreaterThanOrEqual(-1e-9)
          expect(p.c).toBeLessThanOrEqual(100 + 1e-9)
          expect(p.t).toBeGreaterThanOrEqual(system.tMin - 1e-9)
          expect(p.t).toBeLessThanOrEqual(system.tMax + 1e-9)
        }
      }
    }
  })

  it('Lernkarten des Themas zeigen ihre Bilder, die Beispiele rechnet die Engine', () => {
    const cards = cardsInTopic('wk-zustandsdiagramme')
    expect(cards.map((c) => c.id)).toEqual(['wk-zd-felder', 'wk-zd-konode', 'wk-zd-typen', 'wk-zd-begriffe', 'wk-zd-abkuehlkurve', 'wk-zd-peritektikum', 'wk-zd-erstarrung'])
    for (const card of cards) for (const id of card.figures ?? []) expect(wkFigureById(id), id).toBeDefined()
    for (const card of cards.filter((c) => c.id === 'wk-zd-felder' || c.id === 'wk-zd-konode')) {
      for (const example of card.examples) {
        if (!('chemTask' in example)) throw new Error('Wissensbeispiel erwartet')
        expect(example.lines[0].label).toMatch(/^Feld: \$/)
      }
    }
    // Zahlen zu Konode und Anteilen nur bei erfundenen Systemen (bei echten sind nur die Eckwerte echt)
    const konode = cards.find((c) => c.id === 'wk-zd-konode')!
    expect(konode.examples.every((e) => 'chemTask' in e && e.lines.length === 3 && /Legierung mit/.test(e.chemTask))).toBe(true)
  })
})
