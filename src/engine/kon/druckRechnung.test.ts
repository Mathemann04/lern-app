import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { AM_CASES, AM_OFFERS, AM_OFFER_IDS, amFits } from './additive.ts'
import { after as afterOne, near, stepIn, tasksOf, value } from './bendRechnung.ts'
import { konErrorRulesOf } from './errorRules.ts'
import { konFigure } from './figures.ts'
import { AM_TWISTS } from './generators/amVerfahren.ts'
import { type Limits, PRINT_PARTS, USUAL, checkPose, heightOf, needsSupport, posesOf, supportColumns, testBody, turned, undersides, widthOf } from './printShape.ts'
import { checkEquations, formulasIn, num, valueOf } from './texCheck.ts'

// Additive Fertigung und Druckteile (M15 Schritt 9): jede Zahl aus Aufgabentext oder Bild mit eigenen Formeln nachgerechnet, ohne die Rechenfunktionen
// der Engine; dazu Katalogbeispiele, Karten, die Wahl des Verfahrens und die Teile auf dem Druckbett.

const AD = tasksOf('kon-additiv', ['ad-schichtzahl', 'ad-druckzeit', 'ad-duese', 'ad-toleranz', 'ad-druckkosten', 'ad-werkzeug', 'ad-wahl'], 200)
const DT = tasksOf('kon-druckteile', ['dt-grenze', 'dt-stuetze', 'dt-winkel', 'dt-lage', 'dt-lagen', 'dt-bauhoehe', 'dt-wand', 'dt-spalt'], 200)
// Zahl hinter einem von mehreren Stichwörtern
const after = (text: string, before: RegExp) => afterOne(text, new RegExp(`(?:${before.source})`))
const correctOf = (s: GuidedStep) => s.choices.find((c) => c.correct)!.content
const plain = (tex: string) => tex.replace(/\^\{\\circ\}|\\text\{ Schichten\}/g, '')
const firstNumber = (text: string) => valueOf(plain(formulasIn(text)[0]).split(/=|\\approx/).at(-1)!)!
const answerOf = (s: GuidedStep, target: string) => s.match!.rows.filter((r) => s.match!.targets.find((t) => t.id === r.answer)!.content.includes(target)).map((r) => r.content)

// Der Schritt trägt den eigenen Wert, die richtige Antwort zeigt ihn, jede falsche einen klar anderen
let checked = 0
function check(s: GuidedStep | undefined, own: number, context: string) {
  if (!s) return
  const at = `${context} ${s.id}`
  near(value(s), own, 1e-9 * Math.max(1, Math.abs(own)), at)
  const right = s.choices.find((c) => c.correct)!
  const digits = /\{,\}(\d+)/.exec(right.content)?.[1].length ?? 0
  near(firstNumber(right.content), own, 0.5 * 10 ** -digits + 1e-9, `${at} richtig`)
  for (const c of s.choices) if (!c.correct) expect(Math.abs(firstNumber(c.content) - own) / Math.abs(own), `${at}: ${c.content}`).toBeGreaterThan(0.025)
  for (const text of [s.explanation.detailed, s.explanation.short]) checkEquations(formulasIn(text).filter((t) => !/\\text\{s\}.*\\text\{min\}/.test(t)).map(plain), `${at} Erklärung`)
  checked++
}

describe('Additive Fertigung: Schichten, Zeit, Düse', () => {
  it('Schichtzahl vorwärts, rückwärts und mit Düse', () => {
    for (const { task, form } of AD('ad-schichtzahl')) {
      for (const s of task.steps) {
        if (!s.numeric) continue
        const text = `${task.situation} ${s.question}`
        if (s.id === 'ad-dicke') check(s, after(s.question, /ist /) / after(s.question, /zeigt /), form)
        else if (s.id === 'ad-schichtzahl') check(s, after(text, /steht /) / after(s.question, /Schichten von /), form)
        else if (s.id === 'ad-hoehe') check(s, after(s.question, /Nach /) * after(s.question, /Schichten von /), form)
        else throw new Error(`${s.id} ohne Gegenprobe: ${s.question}`)
      }
    }
  })

  it('Druckzeit, nötige Schichtdicke und die Grenzen der Düse', () => {
    for (const kind of ['ad-druckzeit', 'ad-duese']) {
      for (const { task, form, level } of AD(kind)) {
        const text = task.situation!
        const time = stepIn(task.steps, 'ad-zeit')
        if (time) check(time, (after(text, / in /) * after(text, /Schichten von /)) / after(time.question, /Schichten von /), form)
        const budget = stepIn(task.steps, 'ad-budget')
        const need = budget ? (after(text, /Schichten von /) * after(text, / in /)) / after(budget.question, /höchstens /) : null
        // „mindestens“: auf Tausendstel aufgerundet, sodass die Zeit wirklich reicht
        check(budget, Math.ceil((need ?? 0) * 1000 - 1e-6) / 1000, form)
        const nozzle = () => after(text, /Düse (?:hat|von) /)
        check(stepIn(task.steps, 'ad-schicht-max'), kind === 'ad-duese' || level === 3 ? 0.75 * nozzle() : 0, form)
        check(stepIn(task.steps, 'ad-schicht-min'), kind === 'ad-duese' ? 0.2 * nozzle() : 0, form)
        const verdict = stepIn(task.steps, 'ad-urteil')
        if (verdict) expect(correctOf(verdict).startsWith('Ja'), form).toBe(need! <= 0.75 * nozzle() + 1e-9)
        const fits = stepIn(task.steps, 'ad-schicht-passt')
        if (fits) for (const c of fits.choices) expect(firstNumber(c.content) >= 0.2 * nozzle() - 1e-9 && firstNumber(c.content) <= 0.75 * nozzle() + 1e-9, `${form} ${c.content}`).toBe(c.correct)
      }
    }
  })

  it('Toleranz, Grenzlänge und Spiel', () => {
    for (const { task, form } of AD('ad-toleranz')) {
      const text = task.situation!
      const [share, least] = [num(/\\pm([\d{},]+)\\,\\%/.exec(text)![1]) / 100, num(/mindestens aber \$\\pm([\d{},]+)/.exec(text)![1])]
      const off = (length: number) => Math.max(share * length, least)
      for (const s of task.steps) {
        if (!s.numeric) continue
        if (s.id === 'ad-grenzlaenge') check(s, least / share, form)
        else if (s.id === 'ad-spiel') check(s, 2 * off(after(s.question, /Nennmaß /)), form)
        else check(s, off(after(s.question, /das Maß /)), form)
      }
    }
  })

  it('Druckkosten und Stückzahl gegen das Spritzgießen', () => {
    for (const { task, form } of AD('ad-druckkosten')) {
      const text = task.situation!
      const hours = num(/\$([\d{},]+)\\,\\text\{h\}/.exec(text)?.[1] ?? '0') + num(/\$([\d{},]+)\\,\\text\{min\}/.exec(text)?.[1] ?? '0') / 60
      const machine = hours * after(text, /Maschine kostet /)
      const plastic = (num(/\$([\d{},]+)\\,\\text\{g\}/.exec(text)![1]) / 1000) * after(text, /der Draht /)
      check(stepIn(task.steps, 'ad-maschine'), machine, form)
      check(stepIn(task.steps, 'ad-gesamt'), machine + plastic, form)
    }
    for (const { task, form } of AD('ad-werkzeug')) {
      const text = task.situation!.replace(/\\,/g, '')
      const [print, moulded, tool] = [after(text, /gedruckt /), after(text, /sind es nur /), after(text, /Werkzeug für /)]
      const [printed, poured] = [(n: number) => n * print, (n: number) => tool + n * moulded]
      check(stepIn(task.steps, 'ad-grenze'), tool / (print - moulded), form)
      for (const [id, cost] of [['ad-gedruckt', printed], ['ad-gespritzt', poured]] as const) {
        const s = stepIn(task.steps, id)
        if (s) check(s, cost(after(s.question.replace(/\\,/g, ''), /kosten /)), form)
      }
      const decide = stepIn(task.steps, 'ad-entscheiden')
      if (decide) {
        const n = after(decide.question.replace(/\\,/g, ''), /Gebraucht werden /)
        expect(correctOf(decide).startsWith('Drucken'), form).toBe(printed(n) < poured(n))
        expect(Math.abs(printed(n) / poured(n) - 1), `${form} zu knapp`).toBeGreaterThan(0.05)
      }
    }
    expect(checked).toBeGreaterThan(200)
  })

  it('Verfahren wählen: Zu jedem Teil passt genau eines der angebotenen, das andere schließt ein Grund aus', () => {
    for (const c of [...AM_CASES, ...AM_TWISTS]) {
      const skip: readonly string[] = ('skip' in c && c.skip) || []
      const fits = AM_OFFER_IDS.filter((o) => c.needs.every((n) => AM_OFFERS[o].can.includes(n)) && !skip.includes(o))
      expect(fits, c.text).toEqual([c.best])
    }
    for (const c of AM_CASES) expect(amFits(c), c.id).toContain(c.best)
  })
})

describe('Druckteile: Überhang', () => {
  const limitsIn = (text: string): Limits => ({ angle: after(text, /Schrägen ab /), bridge: after(text, /Brücken bis /), lip: after(text, /Auskragungen bis /) })
  const bodyOf = (id: string | undefined) => {
    const f = konFigure(id!)
    if (f?.kind !== 'testbody') throw new Error(`${id} ist kein Prüfkörper`)
    return f.body
  }
  const needs = (b: { angle: number; bridge: number; lip: number }, l: Limits) => [b.angle < l.angle ? '1' : '', b.bridge > l.bridge ? '2' : '', b.lip > l.lip ? '3' : ''].filter(Boolean)

  it('welche Stelle eine Stütze braucht, folgt aus Bild und Grenzen; nichts ist knapp', () => {
    for (const { task, form } of [...DT('dt-grenze'), ...DT('dt-stuetze')]) {
      const l = limitsIn(task.situation!)
      const b = bodyOf(task.steps[0].figure)
      expect(Math.abs(b.angle - l.angle), form).toBeGreaterThanOrEqual(5)
      const own = needs(b, l)
      const support = stepIn(task.steps, 'dt-noetig')
      if (support) expect(answerOf(support, 'braucht eine Stütze').map((t) => /Stelle (\d)/.exec(t)![1]), form).toEqual(own)
      const tap = stepIn(task.steps, 'dt-antippen')
      if (tap) expect([tap.choices.find((c) => c.correct)!.spot], form).toEqual(own)
      const other = stepIn(task.steps, 'dt-anderer')
      if (other) expect([/Stelle (\d)/.exec(correctOf(other))?.[1]], form).toEqual(needs(b, limitsIn(other.question)).filter((s) => !own.includes(s)))
      const shown = konFigure(task.resultFigure!)
      if (shown?.kind === 'testbody') expect(shown.limits, form).toEqual(l)
    }
  })

  it('der gezeichnete Prüfkörper hat genau die genannten Maße', () => {
    for (const b of [{ angle: 35, bridge: 18, lip: 6 }, { angle: 70, bridge: 6, lip: 2 }]) {
      const list = undersides(testBody(b))
      expect(list.map((u) => u.kind).sort()).toEqual(['auskragung', 'bruecke', 'schraege'])
      for (const u of list) {
        const [dx, dy] = [Math.abs(u.to.x - u.from.x), Math.abs(u.to.y - u.from.y)]
        if (u.kind === 'schraege') near((Math.atan2(dy, dx) * 180) / Math.PI, b.angle, 1e-6, 'Winkel')
        else near(dx, u.kind === 'bruecke' ? b.bridge : b.lip, 1e-9, u.kind)
      }
    }
  })

  it('Winkel umrechnen, ausrechnen und Schräge neu auslegen', () => {
    const DEG = 180 / Math.PI
    for (const { task, form } of DT('dt-winkel')) {
      const text = task.situation!
      let alpha: number
      const turn = stepIn(task.steps, 'dt-umrechnen')
      if (turn) check(turn, (alpha = 90 - after(text, /zur Senkrechten: /)), form)
      else {
        const [h, w] = [after(text, /Auf /), after(text, /Schräge /)]
        alpha = Math.atan2(h, w) * DEG
        const s = stepIn(task.steps, 'dt-winkel')!
        near(value(s), alpha, 0.06, form)
        for (const c of s.choices) if (!c.correct) expect(Math.abs(firstNumber(c.content) - alpha), `${form} ${c.content}`).toBeGreaterThan(1)
      }
      const verdict = stepIn(task.steps, 'dt-urteil')
      if (verdict) {
        const limit = after(verdict.question, /Schrägen ab /)
        expect(correctOf(verdict).startsWith('Mit Stütze'), form).toBe(alpha < limit)
        const rise = stepIn(task.steps, 'dt-hoehe')
        if (rise) near(value(rise), after(rise.question, /weiter /) * Math.tan(limit / DEG), 0.06, form)
      }
    }
  })
})

describe('Druckteile: Lage, Wände, Spalte', () => {
  // unabhängig vom Umriss: Fläche unter waagerechten oder flachen Unterseiten abtasten
  function hangs(points: readonly { x: number; y: number }[]): boolean {
    return undersides(points).some((u) => {
      const [dx, dy] = [Math.abs(u.to.x - u.from.x), Math.abs(u.to.y - u.from.y)]
      const both = u.kind === 'bruecke'
      return dy > 1e-6 ? (Math.atan2(dy, dx) * 180) / Math.PI < USUAL.angle : dx > (both ? USUAL.bridge : USUAL.lip)
    })
  }

  it('jedes Teil: Stützen, Bauhöhe und Urteil je Lage passen zum Umriss', () => {
    for (const part of PRINT_PARTS) {
      const good = posesOf(part, true).filter((c) => c.fault === 'nichts')
      expect(good.length, part.id).toBeGreaterThan(0)
      for (const pose of [0, 1, 2, 3] as const) {
        const outline = turned(part.outline, pose)
        const c = checkPose(part, pose)
        near(c.height, heightOf(outline), 1e-9, part.id)
        near(heightOf(outline), pose % 2 === 0 ? heightOf(part.outline) : widthOf(part.outline), 1e-9, part.id)
        expect(c.support > 0, `${part.id} ${pose}`).toBe(hangs(outline))
        expect(supportColumns(outline, USUAL).length > 0, `${part.id} ${pose}`).toBe(hangs(outline))
        // Liegt die Zugrichtung (Achse x oder y im Umriss) in dieser Lage senkrecht, reißen die waagerechten Schichten
        if (part.load) expect(c.apart, `${part.id} ${pose}`).toBe(part.load.pull === (pose % 2 === 0 ? 'y' : 'x'))
      }
      // flach hingelegt liegt die ganze Fläche auf: keine Stützen, Kraft in der Schichtebene
      const flat = checkPose(part, 'flach')
      expect([flat.support, flat.apart, flat.height], part.id).toEqual([0, false, part.depth])
    }
    for (const u of undersides(testBody({ angle: 35, bridge: 18, lip: 6 }))) expect(needsSupport(u, USUAL)).toBe(true)
  })

  it('Aufgaben zur Lage: Antwort und Bild passen zur Prüfung', () => {
    for (const { task, form } of DT('dt-lage')) {
      const step = stepIn(task.steps, 'dt-lage')!
      for (const c of step.choices) {
        const f = konFigure(c.figure!)
        if (f?.kind !== 'bedpose') throw new Error(form)
        expect(checkPose(f.part, f.pose).fault === 'nichts', `${form} ${c.content}`).toBe(c.correct)
      }
    }
    for (const { task, form } of DT('dt-lagen')) {
      const step = task.steps[0]
      const f = konFigure(step.figure!)
      if (f?.kind !== 'bedposes') throw new Error(form)
      const TEXT = { nichts: /^Nichts/, stuetzen: /^Nur: Es braucht Stützen/, schichten: /^Nur: .*Schichten/, beides: /^Stützen nötig und/ }
      if (step.match) step.match.rows.forEach((r, i) => expect(step.match!.targets.find((t) => t.id === r.answer)!.content, form).toMatch(TEXT[checkPose(f.part, f.poses[i]).fault]))
    }
  })

  it('Schichten in zwei Lagen und gesparte Zeit', () => {
    for (const { task, form } of DT('dt-bauhoehe')) {
      const text = task.situation!
      const [, a, b, c] = /\$([\d{},]+) \\times ([\d{},]+) \\times ([\d{},]+)/.exec(text)!
      const dims = [a, b, c].map(num).sort((x, y) => x - y)
      const layer = after(text, /Schichten von /)
      const [lie, stand] = [dims[0] / layer, dims[2] / layer]
      check(stepIn(task.steps, 'dt-liegend'), lie, form)
      check(stepIn(task.steps, 'dt-stehend'), stand, form)
      check(stepIn(task.steps, 'dt-weniger'), stand - lie, form)
      const saved = stepIn(task.steps, 'dt-gespart')
      if (saved) check(saved, ((stand - lie) * after(saved.question, /kostet /)) / 60, form)
    }
  })

  it('Wand aus ganzen Bahnen, Spalt und Hülse', () => {
    const wall = (least: number, nozzle: number) => Math.ceil(least / nozzle - 1e-9) * nozzle
    for (const { task, form } of DT('dt-wand')) {
      const text = task.situation!
      expect(formulasIn(text).length, form).toBeGreaterThan(1)
      const nozzles = [...text.matchAll(/Düsen? (?:von|mit) \$([\d{},]+)|und \$([\d{},]+)\\,\\text\{mm\}\$, die Schichten/g)].map((m) => num(m[1] ?? m[2]))
      const least = /mindestens/.test(text) ? after(text, /mindestens /) : null
      for (const s of task.steps) {
        if (s.id === 'dt-bahnen') check(s, after(s.question, /Wand von /) / nozzles[0], form)
        else if (s.id === 'dt-wanddicke') check(s, wall(after(s.question, /mindestens /), nozzles[0]), form)
        else if (s.id.startsWith('dt-wanddicke-')) check(s, wall(least!, after(s.question, /Düse von /)), form)
        else if (s.id === 'dt-passt') for (const c of s.choices) expect(Math.abs((firstNumber(c.content) / nozzles[0]) % 1) % 0.999 < 0.02, `${form} ${c.content}`).toBe(c.correct)
        else if (s.id === 'dt-duesenwahl') {
          const best = nozzles.reduce((x, y) => (wall(least!, x) < wall(least!, y) ? x : y))
          expect(formulasIn(correctOf(s)).map((t) => valueOf(t)!).map((x) => Math.round(x * 100) / 100), form).toEqual([best, Math.round(wall(least!, best) * 100) / 100])
        } else throw new Error(`${s.id} ohne Gegenprobe`)
      }
    }
    for (const { task, form } of DT('dt-spalt')) {
      const text = task.situation!
      const bore = stepIn(task.steps, 'dt-loch')
      const hole = bore ? after(text, /Zapfen hat /) + 2 * after(bore.question, /Spalt von /) : 0
      if (bore) check(bore, hole, form)
      const pin = stepIn(task.steps, 'dt-zapfen')
      if (pin) check(pin, after(pin.question, /Loch hat /) - 2 * after(pin.question, /mindestens /), form)
      const sleeve = stepIn(task.steps, 'dt-huelse')
      if (sleeve) check(sleeve, hole + 2 * wall(after(text, /Wand von mindestens /), after(text, /Düse hat /)), form)
    }
    expect(checked).toBeGreaterThan(400)
  })
})

describe('Additive Fertigung und Druckteile: Karten und Fehlerkatalog', () => {
  it('jede Rechnung auf den Karten stimmt', () => {
    for (const [course, least] of [['kon-additiv', 6], ['kon-druckteile', 5]] as const) {
      const latexes = cardsInTopic(course).flatMap((c) => c.examples.flatMap((e) => ('lines' in e ? e.lines.flatMap((l) => (l.latex ? [plain(l.latex)] : [])) : [])))
      expect(checkEquations(latexes, course), course).toBeGreaterThanOrEqual(least)
    }
  })

  it('Fehlerkatalog: Jedes Beispiel ist falsch gerechnet, die Zahl darin stimmt', () => {
    // richtige Werte zu den Beispielen im Kopf von errorRulesDruck.ts
    const angle = (Math.atan2(20, 30) * 180) / Math.PI
    const RIGHT: Record<string, number> = {
      'kon-schichtzahl': 180, 'kon-druckzeit': 90, 'kon-duese-ganz': 0.3, 'kon-duese-vertauscht': 0.3, 'kon-duese-geteilt': 0.3, 'kon-duese-abzug': 0.3,
      'kon-toleranz-grenze': 60, 'kon-toleranz': 0.3, 'kon-spiel': 0.6, 'kon-druckkosten': 51.2, 'kon-werkzeug-gedruckt': 4200, 'kon-werkzeug-weg': 6600, 'kon-werkzeug-einmal': 6600, 'kon-werkzeug': 500,
      'kon-winkel-bezug': 55, 'kon-winkel-gestreckt': 55, 'kon-winkel-plus': 55, 'kon-winkel-tausch': 20 / 30, 'kon-winkel-prozent': angle, 'kon-winkel-sinus': angle, 'kon-winkel-fest': 30 * Math.tan((60 * Math.PI) / 180),
      'kon-lage-summe': 225, 'kon-lage': 75, 'kon-wand': 2.8, 'kon-bahn': 15, 'kon-spalt': 6,
    }
    const rules = [...konErrorRulesOf('kon-additiv'), ...konErrorRulesOf('kon-druckteile')]
    expect(rules.length).toBeGreaterThan(50)
    for (const r of rules) {
      const key = Object.keys(RIGHT).filter((k) => r.id === k || r.id.startsWith(`${k}-`)).sort((a, b) => b.length - a.length)[0]
      expect(key, `${r.id} ohne richtigen Wert`).toBeDefined()
      checkEquations([plain(r.wrongFormula)], r.id)
      const wrong = valueOf(plain(r.wrongFormula).split(/=|\\approx/).at(-1)!)
      expect(wrong, `${r.id}: ${r.wrongFormula}`).not.toBeNull()
      if (r.id === 'kon-toleranz-immer') continue // bei 60 mm zufällig richtig, falsch erst bei langen Teilen
      expect(Math.abs(wrong! / RIGHT[key] - 1), `${r.id}: ${r.wrongFormula}`).toBeGreaterThan(0.02)
    }
  })
})
