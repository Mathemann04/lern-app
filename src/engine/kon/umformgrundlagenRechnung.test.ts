import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { createRng } from '../random/rng.ts'
import { rat } from '../rational.ts'
import { near, stepIn, tasksOf, value } from './bendRechnung.ts'
import { UMFORM_BANK } from './bank/umformgrundlagen.ts'
import { konErrorRulesOf } from './errorRules.ts'
import { konFigure } from './figures.ts'
import { FORM_METALS, flowAfter } from './forming.ts'
import { totalStep } from './generators/umShared.ts'
import { checkEquations, formulasIn, num, valueOf } from './texCheck.ts'
import { correctOf } from './topicSuite.ts'
import { type UmFigure, umFigure } from './umFigures.ts'

// „Grundlagen der Umformtechnik“ (M15 Schritt 8), nachgerechnet: jede Zahl aus dem Aufgabentext und dem Bild mit eigenen Formeln, nie mit
// denen aus forming.ts. Zwischenergebnisse sind gerundet, die nächste Rechnung nimmt den gezeigten Wert.

const COURSE = 'kon-umformgrundlagen'
const KINDS = ['um-grad', 'um-mass', 'um-durchmesser', 'um-stufen', 'um-richtungen', 'um-fliesskurve', 'um-arbeit', 'um-proben', 'um-gefuegebild', 'um-walzart', 'um-gewinde']
const of = tasksOf(COURSE, KINDS, 900)
const right = (s: GuidedStep) => correctOf(s).content
const step = (steps: readonly GuidedStep[], id: string) => {
  const s = stepIn(steps, id)
  expect(s, id).toBeDefined()
  return s!
}
const figureOf = <K extends UmFigure['kind']>(id: string | undefined, kind: K) => {
  const f = konFigure(id ?? '')
  expect(f?.kind, id).toBe(kind)
  return f as Extract<UmFigure, { kind: K }>
}
// Zahl hinter einem Stichwort, auch mit Abständen bei den Tausendern
function after(text: string, before: RegExp): number {
  const m = new RegExp(`${before.source}\\$?(-?[\\d{},\\\\]*\\d\\}?)`).exec(text)
  expect(m, `${before} fehlt in „${text}“`).not.toBeNull()
  return num(m!.at(-1)!)
}
const cylinder = (d: number, h: number) => (Math.PI / 4) * d * d * h
// „von $a$ auf $b$“ in der Reihenfolge des Textes
const fromTo = (text: string) => [...text.matchAll(/von \$(?:[hs]_0 = )?([\d{},]+)\\,\\text\{mm\}\$ auf \$(?:[hs]_1 = )?([\d{},]+)\\,/g)].map((m) => [num(m[1]), num(m[2])] as const)

// Rechenschritt: Wert, richtige Antwort und Erklärung stimmen, keine falsche Antwort liegt im erlaubten Bereich; Rückgabe: der gezeigte Wert
function check(s: GuidedStep, own: number, digits: number, context: string): number {
  const at = `${context} ${s.id}`
  near(value(s), own, 0.5 * 10 ** -digits + 1e-6, at)
  const slack = Math.max((s.numeric!.tolerance?.share ?? 0.01) * Math.abs(own), s.numeric!.tolerance?.absolute ?? 0)
  for (const c of s.choices) {
    const shown = valueOf(formulasIn(c.content)[0])
    expect(shown, `${at}: ${c.content}`).not.toBeNull()
    if (c.correct) near(shown!, own, 0.5 * 10 ** -digits + 1e-6, `${at} richtig`)
    else expect(Math.abs(shown! - own), `${at}: ${c.content} ist auch richtig`).toBeGreaterThan(slack)
  }
  const checked = checkEquations([...formulasIn(s.explanation.detailed), ...formulasIn(s.explanation.short)], at)
  expect(checked, `${at}: keine Rechnung in der Erklärung`).toBeGreaterThan(0)
  return value(s)
}
const result = (text: string) => formulasIn(text).map((f) => num(/(-?[\d{},\\]*\d\}?)(?:\\,\\text\{[^}]*\}(?:\^\d)?)?$/.exec(f)![1]))

describe('Umformgrundlagen: Umfang', () => {
  it('von jeder Art gibt es genug Aufgaben zum Nachrechnen', () => {
    for (const kind of KINDS) expect(of(kind).length, kind).toBeGreaterThan(30)
  })
})

describe('Umformgrad', () => {
  it('eine Höhe, Dicke oder Länge mit Vorzeichen; Draht aus den Durchmessern', () => {
    const signs = new Set<string>()
    for (const { task, level, form } of of('um-grad')) {
      const text = task.situation!
      const [s, sign] = task.steps
      let phi: number
      if (level === 1) {
        const [a, b] = [after(text, /[hsl]_0 = /), after(text, /[hsl]_1 = /)]
        phi = check(s, Math.log(b / a), 3, form)
        if (s.figure?.startsWith('kon-stauchen:')) {
          const f = figureOf(s.figure, 'upset')
          expect([f.h0, f.h1], form).toEqual([a, b])
          // im Bild bleibt das Volumen gleich
          near(cylinder(f.d1, f.h1), cylinder(f.d0, f.h0), 0.01 * cylinder(f.d0, f.h0), form)
        }
        const grows = b > a
        expect(right(sign), form).toMatch(grows ? /(länger|breiter|höher|dicker) geworden/ : /(niedriger|dünner|kürzer|schmaler) geworden/)
      } else {
        const [a, b] = [after(text, /d_0 = /), after(text, /d_1 = /)]
        // Länge wächst wie der Kehrwert des Querschnitts
        phi = check(s, Math.log((a * a) / (b * b)), 3, form)
        expect(right(sign), form).toContain('länger')
      }
      signs.add(phi > 0 ? 'plus' : 'minus')
      expect(sign.question, form).toContain(phi > 0 ? 'positiv' : 'negativ')
      expect(result(task.resultText!), form).toEqual([phi])
    }
    expect(signs.size).toBe(2)
  })

  it('zurück zum Maß, dann Volumen und Durchmesser', () => {
    for (const { task, form } of of('um-mass')) {
      const text = task.situation!
      const [d0, h0, phi] = [after(text, /d_0 = /), after(text, /h_0 = /), after(text, /varphi = /)]
      const h1 = check(step(task.steps, 'um-mass'), h0 * Math.E ** phi, 1, form)
      const vol = check(step(task.steps, 'um-volumen'), cylinder(d0, h0), 0, form)
      const d1 = check(step(task.steps, 'um-durchmesser'), 2 * Math.sqrt(vol / h1 / Math.PI), 1, form)
      near(cylinder(d1, h1), vol, 0.01 * vol, form)
      expect(result(task.resultText!), form).toEqual([h1, d1])
    }
  })

  it('Volumen und Durchmesser, auch vom fertigen Teil zurück zum Rohling', () => {
    for (const { task, level, form } of of('um-durchmesser')) {
      const text = task.situation!
      if (level === 1) {
        const [d0, h0, h1] = [after(text, /d_0 = /), after(text, /h_0 = /), after(text, /h_1 = /)]
        const f = figureOf(task.steps[0].figure, 'upset')
        expect([f.d0, f.h0, f.h1], form).toEqual([d0, h0, h1])
        const vol = check(step(task.steps, 'um-volumen'), cylinder(d0, h0), 0, form)
        const d1 = check(step(task.steps, 'um-durchmesser'), Math.sqrt((4 * vol) / (Math.PI * h1)), 1, form)
        expect(result(task.resultText!), form).toEqual([d1])
        continue
      }
      const [d1, h1, d0] = [after(text, /d_1 = /), after(text, /h_1 = /), after(text, /d_0 = /)]
      const vol = check(step(task.steps, 'um-volumen'), cylinder(d1, h1), 0, form)
      const h0 = check(step(task.steps, 'um-rohling'), vol / cylinder(d0, 1), 1, form)
      const phi = check(step(task.steps, 'um-phi'), Math.log(h1 / h0), 3, form)
      // nicht so schlank, dass er knicken könnte
      expect(h0, form).toBeLessThanOrEqual(2 * d0)
      expect(result(task.resultText!), form).toEqual([h0, phi])
    }
  })

  it('zwei Stufen addieren, Zahl der Stufen aufrunden', () => {
    const counts = new Set<number>()
    for (const { task, level, form } of of('um-stufen')) {
      const text = task.situation!
      if (level === 2) {
        const [a, mid, end] = [...text.matchAll(/\$([\d{},]+)\\,\\text\{mm\}\$/g)].map((m) => num(m[1]))
        const one = check(step(task.steps, 'um-phi-1'), Math.log(mid / a), 3, form)
        const two = check(step(task.steps, 'um-phi-2'), Math.log(end / mid), 3, form)
        const total = check(step(task.steps, 'um-gesamt'), one + two, 3, form)
        // dasselbe wie aus dem ersten und dem letzten Maß
        near(total, Math.log(end / a), 0.0005 + 1e-9, form)
        expect(result(task.resultText!), form).toEqual([total])
        continue
      }
      const [[a, end]] = fromTo(text)
      const max = after(text, /vom Betrag /)
      const phi = check(step(task.steps, 'um-phi'), Math.log(end / a), 3, form)
      const s = step(task.steps, 'um-anzahl')
      const need = value(s)
      counts.add(need)
      expect(Math.abs(phi) / need, form).toBeLessThanOrEqual(max)
      expect(Math.abs(phi) / (need - 1), form).toBeGreaterThan(max)
      expect(right(s), form).toMatch(new RegExp(`also ${need} Stufen$`))
      for (const c of s.choices.filter((x) => !x.correct)) expect(c.content, form).not.toMatch(new RegExp(`frac\\{${String(Math.abs(phi).toFixed(3)).replace('.', '\\{,\\}')}.*also ${need} Stufen$`))
      expect(checkEquations(s.choices.flatMap((c) => formulasIn(c.content)), form), form).toBe(s.choices.length)
      expect(task.resultText, form).toBe(`${need} Stufen`)
    }
    expect(counts.size).toBeGreaterThanOrEqual(3)
  })

  it('drei Richtungen ergeben zusammen null, das Volumen bleibt gleich', () => {
    for (const { task, level, form } of of('um-richtungen')) {
      const text = task.situation!
      if (level === 1) {
        const [[a, b]] = fromTo(text)
        const phi = check(step(task.steps, 'um-phi-s'), Math.log(b / a), 3, form)
        expect(result(task.resultText!), form).toEqual([check(step(task.steps, 'um-dritte'), -phi, 3, form)])
        continue
      }
      const [[h0, h1], [b0, b1]] = fromTo(text)
      const f = figureOf(task.steps[0].figure, 'block')
      expect([f.before[0], f.after[0], f.before[1], f.after[1]], form).toEqual([h0, h1, b0, b1])
      near(f.after[0] * f.after[1] * f.after[2], f.before[0] * f.before[1] * f.before[2], 0.01 * f.before[0] * f.before[1] * f.before[2], `${form} Bild`)
      const [ph, pb] = [check(step(task.steps, 'um-phi-h'), Math.log(h1 / h0), 3, form), check(step(task.steps, 'um-phi-b'), Math.log(b1 / b0), 3, form)]
      const pl = check(step(task.steps, 'um-dritte'), -ph - pb, 3, form)
      if (level === 2) {
        expect(result(task.resultText!), form).toEqual([pl])
        continue
      }
      const l0 = after(text, /ist das Stück /)
      expect(f.before[2], form).toBe(l0)
      const l1 = check(step(task.steps, 'um-mass'), l0 * Math.exp(pl), 1, form)
      near(h1 * b1 * l1, h0 * b0 * l0, 0.005 * h0 * b0 * l0, form)
      expect(result(task.resultText!), form).toEqual([l1])
    }
  })
})

describe('Fließspannung und Umformarbeit', () => {
  const work = (vol: number, k: number, phi: number) => (vol * k * Math.abs(phi)) / 1e6

  it('Fließkurve: Mittelwert der beiden Zahlen im Bild, dann die Arbeit', () => {
    let works = 0
    for (const { task, form } of of('um-fliesskurve')) {
      const text = task.situation!
      const f = figureOf(task.steps[0].figure, 'flowcurve')
      expect(after(text, /ist am Ende /), form).toBe(f.phi)
      expect(text.toLowerCase(), form).toContain(f.metal.name.toLowerCase())
      const mean = check(step(task.steps, 'um-mittel'), (f.metal.k0 + flowAfter(f.metal, f.phi)) / 2, 1, form)
      const s = stepIn(task.steps, 'um-ideell')
      if (s) {
        works++
        expect(result(task.resultText!), form).toEqual([check(s, work(after(text, /Volumen von /), mean, f.phi), 2, form)])
      } else expect(result(task.resultText!), form).toEqual([mean])
      expect(text, form).toContain('Beispielwerte')
    }
    expect(works).toBeGreaterThan(10)
    // die Fließspannung steigt immer
    for (const m of FORM_METALS) for (const phi of [0.2, 0.5, 0.9]) expect(flowAfter(m, phi), m.id).toBeGreaterThan(flowAfter(m, phi / 2))
  })

  it('ideelle und nötige Arbeit aus Text oder Maßen', () => {
    for (const { task, level, form } of of('um-arbeit')) {
      const text = task.situation!
      const eta = after(text, /eta_F = /)
      let [phi, vol, k] = [0, 0, 0]
      if (level === 1) [phi, vol, k] = [after(text, /varphi = /), after(text, /sind \$V = /), after(text, /k_\{fm\} = /)]
      else {
        const [a, b] = level === 2 ? fromTo(text)[0] : [after(text, /h_0 = /), after(text, /h_1 = /)]
        phi = check(step(task.steps, 'um-phi'), Math.log(b / a), 3, form)
        vol = level === 2 ? after(text, /Volumen \$V = /) : check(step(task.steps, 'um-volumen'), cylinder(after(text, /d_0 = /), a), 0, form)
        k = check(step(task.steps, 'um-mittel'), (after(text, /k_\{f0\} = /) + after(text, /k_\{f1\} = /)) / 2, 1, form)
      }
      const ideal = check(step(task.steps, 'um-ideell'), work(vol, k, phi), 2, form)
      const need = check(step(task.steps, 'um-noetig'), ideal / eta, 2, form)
      expect(need, form).toBeGreaterThan(ideal)
      expect(result(task.resultText!), form).toEqual([need])
      expect(text, form).toContain('Beispielwerte')
    }
  })
})

describe('Bilder und Fragen ohne Rechnung', () => {
  it('Proben: Textur nur, wenn die Werte wirklich auseinanderliegen', () => {
    const seen = new Set<string>()
    for (const { task, form } of of('um-proben')) {
      const { values } = figureOf(task.steps[0].figure, 'samples')
      const spread = Math.max(...values) / Math.min(...values) - 1
      const texture = right(task.steps[0]).includes('Textur')
      if (texture) expect(spread, form).toBeGreaterThan(0.07)
      else expect(spread, form).toBeLessThan(0.02)
      expect(right(task.steps[1]).includes('Zipfel'), form).toBe(texture)
      expect(task.resultFigure, form).toBe(texture ? 'kon-napf:zipfel' : 'kon-napf:glatt')
      seen.add(String(texture))
    }
    expect(seen.size).toBe(2)
  })

  it('Gefügebild: Begriff und Herkunft passen zu dem, was gezeichnet ist', () => {
    const terms = { einkristall: 'Anisotropie eines Einkristalls', regellos: 'Quasi-Isotropie', gitter: 'Textur', gestreckt: 'Textur' } as const
    const origins = { einkristall: /Kristall gezogen/, regellos: /Gießen/, gitter: /Umformen/, gestreckt: /Umformen/ } as const
    for (const { task, form } of of('um-gefuegebild')) {
      const { struct } = figureOf(task.steps[0].figure, 'grains')
      expect(right(stepIn(task.steps, 'um-begriff')!), form).toBe(terms[struct.id])
      const [direction, origin] = [stepIn(task.steps, 'um-richtung'), stepIn(task.steps, 'um-herkunft')]
      if (direction) expect(right(direction).startsWith(struct.id === 'regellos' ? 'Nein' : 'Ja'), form).toBe(true)
      if (origin) expect(right(origin), form).toMatch(origins[struct.id])
    }
  })

  it('Walzart und Drehsinn: Nur beim Längswalzen drehen sich die beiden Walzen gegeneinander', () => {
    const names = { laengs: 'Längswalzen', quer: 'Querwalzen', schraeg: 'Schrägwalzen' } as const
    for (const { task, form } of of('um-walzart')) {
      const { roll } = figureOf(task.steps[0].figure, 'rolling')
      expect(right(task.steps[0]), form).toBe(names[roll.id])
      const sense = stepIn(task.steps, 'um-drehsinn')
      if (sense) expect(right(sense).startsWith(roll.id === 'laengs' ? 'Gegeneinander' : 'Beide im selben'), form).toBe(true)
    }
  })

  it('Gewinde: Verfahren und Begründung passen zum Verlauf der Fasern im Bild', () => {
    let checked = 0
    for (const { task, form } of of('um-gewinde')) {
      const s = stepIn(task.steps, 'um-faserbild')
      if (!s) continue
      checked++
      expect(right(s), form).toBe(figureOf(s.figure, 'fibre').fibre === 'gewalzt' ? 'Gewalzt, denn die Linien folgen den Zähnen' : 'Geschnitten, denn die Linien enden an den Zähnen')
    }
    expect(checked).toBeGreaterThan(8)
  })

  it('Wissensfragen: Jede Rechnung stimmt, die beiden mit Zahlen haben die richtige Antwort', () => {
    const strings = (x: unknown): string[] => (typeof x === 'string' ? [x] : typeof x === 'object' && x !== null ? Object.values(x).flatMap(strings) : [])
    expect(UMFORM_BANK.questions.reduce((sum, q) => sum + checkEquations(strings(q).flatMap(formulasIn), `Frage ${q.no}`), 0)).toBeGreaterThan(4)
    const single = (no: number) => {
      const q = UMFORM_BANK.questions.find((x) => x.no === no)!
      expect(q.kind, String(no)).toBe('single')
      return q as Extract<typeof q, { kind: 'single' }>
    }
    // zweimal um 30 % niedriger; keine falsche Antwort trifft es
    const percent = single(311)
    const read = (text: string) => num(/\$([\d{},]+)\\,/.exec(text)![1])
    const [one, two] = [...percent.prompt.matchAll(/\$(\d+)\\,\\%\$/g)].map((m) => Number(m[1]) / 100)
    near(read(percent.correct.text), 100 * (1 - (1 - one) * (1 - two)), 1e-9, '311')
    for (const w of percent.wrong) expect(read(w.text), w.text).not.toBe(read(percent.correct.text))
    // 8 kJ ideell bei einem Wirkungsgrad von 0,65
    expect(single(312).explanation.detailed).toContain('\\frac{8}{0{,}65} \\approx 12{,}31')
  })
})

// Funde der inhaltlichen Prüfung (31.12.2026), damit sie nicht wiederkommen
describe('Funde der inhaltlichen Prüfung', () => {
  const many = tasksOf(COURSE, ['um-stufen', 'um-gefuegebild', 'um-spannung', 'um-gewinde', 'um-fliesskurve'], 1500)
  it('Anzahl der Stufen: Keine falsche Antwort nennt dieselbe Anzahl wie die richtige', () => {
    const count = (text: string) => Number(/also (\d) Stufen?$/.exec(text)![1])
    let seen = 0
    for (const { task, form } of many('um-stufen')) {
      const s = stepIn(task.steps, 'um-anzahl')
      if (!s) continue
      seen++
      expect(s.choices.length, form).toBe(4)
      for (const c of s.choices) if (!c.correct) expect(count(c.content), `${form}: ${c.content}`).not.toBe(count(right(s)))
    }
    expect(seen).toBeGreaterThan(50)
  })

  it('Folgefehler: Mit eigenen Umformgraden steht nichts vom ersten und letzten Maß da', () => {
    const rng = createRng('folgefehler')
    const sizes = [60, 45, 30] as const
    const plain = totalStep(rng, sizes)!
    const follow = totalStep(rng, sizes, { own: [rat(775, 1000), rat(548, 1000)] })!
    expect(plain.explanation.detailed).toContain('das erste und das letzte Maß')
    expect(follow.explanation.detailed).not.toContain('das letzte Maß')
    near(value(follow), 1.323, 1e-9, 'Folgefehler')
  })

  it('Anisotropie steht nie allein zur Wahl, denn auch ein Blech mit Textur ist anisotrop', () => {
    for (const { task, form } of many('um-gefuegebild')) {
      const shown = task.steps.flatMap((s) => [...s.choices.map((c) => c.content), ...(s.match?.targets.map((t) => t.content) ?? [])])
      expect(shown, form).not.toContain('Anisotropie')
      expect(shown, form).toContain('Anisotropie eines Einkristalls')
    }
  })

  it('Einteilung: „Der Name sagt nur, woran man zieht“ nur bei Namen mit „ziehen“', () => {
    const names = new Set<string>()
    for (const { task } of many('um-spannung')) for (const row of task.steps[0].match!.rows) for (const t of row.traps) if (t.errorRuleId === 'kon-mis-um-ziehen') names.add(row.content)
    expect(names.size).toBeGreaterThan(1)
    for (const name of names) expect(name).toMatch(/ziehen/i)
  })

  it('Nach der Erklärung zum nahtlosen Rohr kommt kein Produkt vom Schrägwalzen mehr', () => {
    let seen = 0
    for (const { task, form } of many('um-gewinde')) {
      if (!stepIn(task.steps, 'um-walzgrund')!.question.includes('nahtloses Rohr')) continue
      seen++
      const rows = stepIn(task.steps, 'um-produkte')!.match!.rows
      expect(rows.length, form).toBeGreaterThanOrEqual(3)
      expect(rows.map((r) => r.answer), form).not.toContain('schraeg')
    }
    expect(seen).toBeGreaterThan(20)
  })

  it('Die Erklärung zum Mittelwert sagt noch nicht, warum man ihn nimmt', () => {
    for (const { task, form } of many('um-fliesskurve')) expect(stepIn(task.steps, 'um-mittel')!.explanation.detailed, form).not.toMatch(/steigt|ändert/)
  })
})

describe('Karten und Fehlerkatalog', () => {
  const cards = cardsInTopic(COURSE)
  it('jede Rechnung auf den Karten stimmt', () => {
    const latexes = cards.flatMap((c) => c.examples.flatMap((e) => ('lines' in e ? e.lines.flatMap((l) => [...(l.latex ? [l.latex] : []), ...formulasIn(l.label ?? '')]) : [])))
    expect(checkEquations(latexes, COURSE)).toBeGreaterThanOrEqual(14)
  })

  it('Zahlen im Text der Karten stehen auch in den Rechnungen, Bilder gibt es', () => {
    for (const c of cards) for (const f of c.figures ?? []) expect(konFigure(f), `${c.id}: ${f}`).not.toBeNull()
    expect(umFigure('kon-stauchen-spiel', [])).not.toBeNull()
  })

  it('Fehlerkatalog: Jedes Beispiel ist wirklich falsch gerechnet, die Zahl darin stimmt', () => {
    // Zylinder 30 mm × 40 mm auf 25 mm; Fließspannung 400 und 600; Wirkungsgrad 0,65; Draht 4 → 3 mm; Block 60 → 45 → 30 mm, höchstens 0,3 je Stufe
    const phi = Math.log(25 / 40)
    const volume = cylinder(30, 40)
    const ideal = (volume * 500 * Math.abs(phi)) / 1e6
    const group = (ids: string, value: number) => ids.split(' ').map((id) => [`kon-${id}`, value] as const)
    const rows = new Map<string, number>([
      ...group('grad-umgedreht grad-dehnung grad-neu grad-verhaeltnis grad-zehner', phi),
      ...group('grad-durchmesser', 2 * Math.log(4 / 3)),
      ...group('grad-zurueck-linear grad-zurueck-vorzeichen grad-zurueck-zehner grad-zurueck-mal', 25),
      ...group('stufen-letzte stufen-prozent stufen-mal', Math.log(30 / 60)),
      ...group('stufen-ab stufen-mehr stufen-dehnung stufen-geteilt', Math.ceil(Math.log(2) / 0.3)),
      ...group('richtung-gleich richtung-eine richtung-betrag', 0.5 - 0.1),
      ...group('richtung-halb', 0.5),
      ...group('umvol-radius umvol-neu umvol-quader umvol-mantel', volume),
      ...group('umvol-linear umvol-gleich umvol-umgekehrt', 30 * Math.sqrt(40 / 25)),
      ...group('fliess-ende fliess-anfang fliess-summe fliess-unterschied', 500),
      ...group('umarbeit-dehnung umarbeit-grad umarbeit-ende umarbeit-anfang umarbeit-einheit umarbeit-teilen', ideal),
      ...group('umarbeit-eta-mal umarbeit-eta-weg umarbeit-eta-rest umarbeit-eta-durch', ideal / 0.65),
    ])
    const rules = konErrorRulesOf(COURSE)
    expect(rules.map((r) => r.id).sort()).toEqual([...rows.keys()].sort())
    // „k_f = 600“ ist keine Rechnung, nur ein falscher Wert
    const plain = ['kon-umvol-gleich', 'kon-fliess-ende', 'kon-fliess-anfang', 'kon-umarbeit-eta-weg']
    for (const r of rules) {
      expect(checkEquations([r.wrongFormula], r.id), r.id).toBe(plain.includes(r.id) ? 0 : 1)
      const wrong = valueOf(r.wrongFormula.split(/=|\\approx/).at(-1)!)
      expect(wrong, r.id).not.toBeNull()
      expect(Math.abs(wrong! / rows.get(r.id)! - 1), `${r.id}: ${wrong} ist richtig`).toBeGreaterThan(0.05)
    }
  })
})
