import { describe, expect, it } from 'vitest'
import { cardsInTopic } from '../explain/cards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { ratToNumber } from '../rational.ts'
import { after, near, stepIn, tasksOf, value } from './bendRechnung.ts'
import { konErrorRulesOf } from './errorRules.ts'
import { WELD_HARM } from './exam/task11.ts'
import { konFigure } from './figures.ts'
import { SOLDER_SPOTS } from './solderSpots.ts'
import { SOLDERS } from './soldering.ts'
import { checkEquations, formulasIn, num, valueOf } from './texCheck.ts'
import { correctOf } from './topicSuite.ts'
import type { WeldFigure } from './weldFigures.ts'
import { WELD_CASES } from './weldCases.ts'
import { WELD_SPOTS } from './weldSpots.ts'

// „Gestaltung von Schweißverbindungen“ und „Löten“ (M15 Schritt 6), nachgerechnet: jede Zahl aus dem Aufgabentext und dem Bild mit eigenen
// Formeln, nie mit denen aus welding.ts und soldering.ts.

const WELD = 'kon-schweissteile'
const SOLDER = 'kon-loeten'
const WELD_KINDS = ['verzug-bilder', 'verzug-naechstes', 'verzug-endform', 'naht-messen', 'naht-tausch', 'naht-wahl', 'naht-verhaeltnis', 'ausfuehrung-merkmale', 'ausfuehrung-wahl', 'ausfuehrung-stueckzahl', 'schweiss-stelle']
const SOLDER_KINDS = ['loet-art', 'lot-wahl', 'spalt-bild', 'ueberlappung', 'loet-stelle']
const of = tasksOf(WELD, WELD_KINDS, 900)
const solderOf = tasksOf(SOLDER, SOLDER_KINDS, 600)
const right = (s: GuidedStep) => correctOf(s).content
const figureOf = <K extends WeldFigure['kind']>(id: string | undefined, kind: K) => {
  const f = konFigure(id ?? '')
  expect(f?.kind, id).toBe(kind)
  return f as Extract<WeldFigure, { kind: K }>
}
// Rechnungen in Antworten, Erklärung und Ergebnis; Rückgabe: Zahl der geprüften Gleichheiten
const explained = (s: GuidedStep, context: string) => checkEquations([...formulasIn(s.explanation.detailed), ...formulasIn(s.explanation.short)], `${context} ${s.id}`)
// Rechenschritt mit Antworten als Zahl: die richtige trägt den Wert, die falschen nicht
function checkAmount(s: GuidedStep, own: number, context: string) {
  const at = `${context} ${s.id}`
  near(value(s), own, 1e-6 * Math.abs(own) + 1e-9, at)
  for (const c of s.choices) {
    const shown = valueOf(formulasIn(c.content)[0].replace(/\\,\\%/, ''))
    expect(shown, `${at}: ${c.content}`).not.toBeNull()
    if (c.correct) expect(Math.abs(shown! / own - 1), `${at} richtig: ${shown} statt ${own}`).toBeLessThan(0.006)
    else expect(Math.abs(shown! / own - 1), `${at}: ${c.content} ist auch richtig`).toBeGreaterThan(0.05)
  }
  expect(explained(s, context), at).toBeGreaterThan(0)
}

describe('Schweißteile: Umfang', () => {
  it('von jeder Art gibt es genug Aufgaben zum Nachrechnen', () => {
    for (const kind of WELD_KINDS) expect(of(kind).length, kind).toBeGreaterThan(40)
    for (const kind of SOLDER_KINDS) expect(solderOf(kind).length, kind).toBeGreaterThan(40)
  })
})

describe('Schweißteile: Nähte rechnen', () => {
  const old = (text: string) => ({ a: after(text, /Sie ist \$a = /), l: after(text, /dick und \$L = /) })

  it('Nahtlänge, Tragfläche und Schweißgut, auch rückwärts', () => {
    const seen = new Set<string>()
    for (const { task, level, form } of of('naht-messen')) {
      const text = task.situation!
      if (level === 1) {
        const { a, l } = old(text)
        const { weld } = figureOf(task.steps[0].figure, 'fillet')
        expect(weld, form).toEqual({ a, l })
        checkAmount(task.steps[0], a * l, form)
        checkAmount(task.steps[1], a * a * l, form)
        continue
      }
      const a = after(text, /Nahtdicke (?:ist )?\$a = /)
      if (level === 2) {
        const total = after(text, /Zusammen müssen beide mit /) / a
        checkAmount(task.steps[0], total / 2, form)
        checkAmount(task.steps[1], a * a * total, form)
        continue
      }
      // Seiten: zwei lange Seiten des Blechs; ringsum: Umfang; Stücke: beide Seiten, ohne die Lücken
      const pipe = /misst es \$([\d{},]+)[^$]*\$ mal \$([\d{},]+)/.exec(text)
      const pieces = /sitzen (\d+) Nahtstücke/.exec(text)
      const total = pipe ? 2 * (num(pipe[1]) + num(pipe[2])) : pieces ? 2 * Number(pieces[1]) * after(text, /Nahtstücke von je /) : 2 * after(text, /Es ist /)
      seen.add(pipe ? 'ringsum' : pieces ? 'stuecke' : 'seiten')
      checkAmount(task.steps[0], total, form)
      checkAmount(task.steps[1], a * total, form)
      checkAmount(task.steps[2], a * a * total, form)
    }
    expect(seen.size).toBe(3)
  })

  it('dicke gegen dünne Naht: gleiche Tragfläche, weniger Schweißgut, passt sie hin?', () => {
    let places = 0
    for (const { task, form } of of('naht-tausch')) {
      const text = task.situation!
      const { a, l } = old(text)
      const thin = after(text, /dünnere Naht mit \$a = /)
      const l2 = (a * l) / thin
      checkAmount(stepIn(task.steps, 'naht-neu')!, l2, form)
      const gut = stepIn(task.steps, 'naht-gut')
      if (gut) checkAmount(gut, thin * thin * l2, form)
      checkAmount(stepIn(task.steps, 'naht-gespart')!, 100 * (1 - (thin * thin * l2) / (a * a * l)), form)
      const place = stepIn(task.steps, 'naht-platz')
      if (place) {
        places++
        const room = after(place.question, /von zusammen /)
        expect(Math.abs(room / l2 - 1), `${form}: knapp`).toBeGreaterThan(0.1)
        expect(right(place).startsWith(room >= l2 ? 'Ja, der Platz' : 'Nein, die dünnere'), form).toBe(true)
      }
      const { welds } = figureOf(task.resultFigure, 'seams')
      near(welds[0].a * welds[0].l, welds[1].a * welds[1].l, 1, form)
    }
    expect(places).toBeGreaterThan(20)
  })

  it('sparsamste Naht: trägt genug und braucht am wenigsten Schweißgut', () => {
    for (const { task, form } of of('naht-wahl')) {
      const need = after(task.situation!, /mindestens /)
      const { welds } = figureOf(task.steps[0].figure, 'seams')
      const strong = welds.map((w, i) => ({ no: i + 1, area: w.a * w.l, gut: w.a * w.a * w.l })).filter((w) => w.area >= need)
      const sorted = [...strong].sort((x, y) => x.gut - y.gut)
      expect(right(task.steps[0]), form).toBe(`Naht ${sorted[0].no}`)
      expect(sorted[1].gut, form).toBeGreaterThan(sorted[0].gut)
      explained(task.steps[0], form)
      checkAmount(task.steps[1], sorted[0].gut, form)
      if (task.steps[2]) {
        const other = strong.find((w) => w.no === Number(/gegenüber Naht (\d)/.exec(task.steps[2].question)![1]))!
        checkAmount(task.steps[2], 100 * (1 - sorted[0].gut / other.gut), form)
      }
    }
  })

  it('Naht ändern ohne Zahlen: Tragfläche a · L, Schweißgut a² · L', () => {
    const names: Readonly<Record<string, number>> = { halb: 0.5, doppelt: 2, dreimal: 3 }
    const words: readonly (readonly [number, string])[] = [[1 / 9, 'ein Neuntel'], [1 / 8, 'ein Achtel'], [1 / 4, 'ein Viertel'], [1 / 3, 'ein Drittel'], [1 / 2, 'die Hälfte'], [1, 'gleich viel'], [2, 'das Doppelte'], [3, 'das Dreifache'], [4, 'das Vierfache'], [8, 'das Achtfache'], [9, 'das Neunfache']]
    const word = (x: number) => words.find(([v]) => Math.abs(v - x) < 1e-9)![1]
    for (const { task, form } of of('naht-verhaeltnis')) {
      const text = task.situation!
      const factor = (what: string) => names[new RegExp(`(halb|doppelt|dreimal) so ${what}`).exec(text)?.[1] ?? ''] ?? 1
      const [a, l] = [factor('dick'), factor('lang')]
      expect(a !== 1 || l !== 1, form).toBe(true)
      expect(right(task.steps[0]), form).toBe(word(a * l))
      expect(right(task.steps[1]), form).toBe(word(a * a * l))
    }
  })
})

describe('Schweißteile: Biegen statt schweißen', () => {
  it('Zeit, Geld, Stückzahl und Entscheidung', () => {
    let decided = 0
    for (const { task, form } of of('ausfuehrung-stueckzahl')) {
      const text = task.situation!
      const minutes = after(text, /fallen je Stück /) / after(text, /Der Schweißer schafft /)
      const each = (minutes * after(text, /Arbeitsstunde kostet /)) / 60
      const limit = after(text, /kostet einmalig /) / each
      checkAmount(task.steps[0], minutes, form)
      // 2,5 min sind genau 2,5, nicht ungefähr
      expect(task.steps[0].explanation.detailed, form).not.toContain('\\approx')
      checkAmount(task.steps[1], each, form)
      checkAmount(task.steps[2], limit, form)
      const last = task.steps[3]
      if (!last) continue
      decided++
      const count = after(last.question, /Gebraucht werden insgesamt /)
      expect(Math.abs(count / limit - 1), `${form}: knapp`).toBeGreaterThan(0.1)
      expect(right(last).startsWith(count > limit ? 'Biegen: Das Werkzeug ist' : 'Schweißen: So viele'), form).toBe(true)
    }
    expect(decided).toBeGreaterThan(30)
  })
})

describe('Schweißteile: Verzug', () => {
  // kalt ist die Nahtseite zu kurz: Naht oben zieht die Enden nach oben (auf), Naht unten nach unten (ab); heiß umgekehrt
  const cold = { oben: 'auf', unten: 'ab' } as const
  const hot = { oben: 'ab', unten: 'auf' } as const
  const sideIn = (text: string) => (text.includes('Oberseite') ? 'oben' : 'unten') as 'oben' | 'unten'

  it('vier Bilder: gerade ohne Naht, Nahtseite außen, gerade, Nahtseite innen', () => {
    for (const { task, form } of of('verzug-bilder')) {
      const side = sideIn(task.situation!)
      const figures = task.steps[0].order!.items.map((x) => figureOf(x.figure, 'beam'))
      expect(figures.map((f) => [f.seam, f.bow]), form).toEqual([['ohne', 'gerade'], [side, hot[side]], [side, 'gerade'], [side, cold[side]]])
      expect(figureOf(task.resultFigure, 'beamplay').side, form).toBe(side)
    }
  })

  it('Gestalt heiß und kalt, Naht aus der Krümmung, zwei gleiche Nähte bleiben gerade', () => {
    for (const { task, form } of of('verzug-naechstes')) {
      const side = sideIn(task.situation!)
      for (const s of task.steps.filter((x) => x.id === 'verzug-heiss' || x.id === 'verzug-kalt')) {
        for (const c of s.choices) expect(figureOf(c.figure, 'beam').seam, form).toBe(side)
        expect(figureOf(correctOf(s).figure, 'beam').bow, form).toBe(s.id === 'verzug-heiss' ? hot[side] : cold[side])
      }
    }
    for (const { task, form } of of('verzug-endform')) {
      const shown = figureOf(task.steps[0].figure, 'beam')
      expect(shown.seam, `${form}: Naht verraten`).toBe('ohne')
      expect(right(task.steps[0]), form).toBe(shown.bow === 'auf' ? 'Auf der Oberseite' : 'Auf der Unterseite')
      const both = stepIn(task.steps, 'verzug-beide')
      if (both) expect(figureOf(correctOf(both).figure, 'beam').bow, form).toBe('gerade')
    }
  })
})

describe('Schweißteile: Ausführungen und Stellen', () => {
  it('jedes Merkmal gehört zu der Ausführung, die das Bild zeigt', () => {
    for (const { task, form } of of('ausfuehrung-merkmale')) {
      const step = task.steps.find((s) => s.match)!
      const { weldCase, swapped } = figureOf(step.figure, 'weldcase')
      for (const row of step.match!.rows) {
        const trait = weldCase.traits.find((t) => t.text === row.content)!
        expect(trait, `${form}: ${row.content}`).toBeDefined()
        const target = trait.holds === 'beide' ? 'beide' : (trait.holds === 'eins') !== swapped ? 'A' : 'B'
        expect(row.answer, `${form}: ${row.content}`).toBe(target)
      }
    }
    expect(new Set(WELD_CASES.map((c) => c.id)).size).toBe(WELD_CASES.length)
  })

  it('ungünstige Stellen im Bild bekommen ihre eigene Abhilfe, die anderen bleiben', () => {
    const lists = [
      ...of('schweiss-stelle').map((t) => ({ ...t, kind: 'weldspots' as const })),
      ...solderOf('loet-stelle').map((t) => ({ ...t, kind: 'solderspots' as const })),
    ]
    for (const { task, form, kind } of lists) {
      const first = task.steps[0]
      const tiles = figureOf(first.figure, kind).tiles as readonly { readonly spot: { readonly fix: string; readonly name: string; readonly reason: string }; readonly side: string }[]
      const bad = tiles.flatMap((t, i) => (t.side === 'schlecht' ? [i] : []))
      if (first.match) {
        expect(bad.length, form).toBe(2)
        expect(first.match.rows.map((r) => first.match!.targets.find((t) => t.id === r.answer)!.content), form).toEqual(tiles.map((t) => (t.side === 'schlecht' ? t.spot.fix : 'Hier ist nichts zu ändern')))
      } else expect(correctOf(first).spot, form).toBe(String(bad[0] + 1))
    }
  })

  it('Stückzahl und Glühen stehen in jeder Aufgabe, deren Bild davon abhängt, egal ob gut oder ungünstig gezeichnet', () => {
    const given = { absatz: /in großer Stückzahl/, hohlraum: /noch geglüht/ } as const
    const sides = new Set<string>()
    const picks = tasksOf(WELD, ['schweiss-bild'], 900)
    for (const { task, form } of [...picks('schweiss-bild'), ...of('schweiss-stelle')]) {
      const figure = task.steps[0].figure
      const shown = figure ? figureOf(figure, 'weldspots').tiles : task.steps[0].choices.map((c) => figureOf(c.figure, 'weldspot'))
      for (const [id, text] of Object.entries(given)) {
        const at = shown.findIndex((t) => t.spot.id === id)
        if (at < 0) expect(task.situation ?? '', form).not.toMatch(text)
        else {
          expect(task.situation, form).toMatch(figure ? new RegExp(`Stelle ${at + 1}: [^.]*${text.source}`) : text)
          sides.add(`${id}-${shown[at].side}`)
        }
      }
      // „dünner und länger“ und „links und rechts je eine dünnere“ passten an beiden Stellen
      if (figure) expect(['naht', 'symmetrie'].every((id) => shown.some((t) => t.spot.id === id)), form).toBe(false)
    }
    expect(sides.size).toBe(4)
  })

  it('zu jeder Schweißstelle steht in Klausuraufgabe 11, was sonst schiefgeht', () => {
    expect(Object.keys(WELD_HARM).sort()).toEqual(WELD_SPOTS.map((x) => x.id).sort())
    expect(SOLDER_SPOTS.length).toBeGreaterThan(7)
  })
})

describe('Löten: nachgerechnet', () => {
  const kindName = (liquidus: number) => (liquidus <= 450 ? 'Weichlöten' : liquidus <= 900 ? 'Hartlöten' : 'Hochtemperaturlöten')

  it('Lötart: Es zählt die Temperatur, bei der das Lot ganz flüssig ist', () => {
    let rows = 0
    for (const { task, form } of solderOf('loet-art'))
      for (const s of task.steps.filter((x) => x.match))
        for (const row of s.match!.rows) {
          const range = [...row.content.matchAll(/\$(\d+)/g)].map((m) => Number(m[1]))
          if (range.length === 0) continue
          rows++
          const top = Math.max(...range)
          expect(Math.abs(top - 450) >= 10 && Math.abs(top - 900) >= 5, `${form}: ${row.content} liegt auf der Grenze`).toBe(true)
          expect(s.match!.targets.find((t) => t.id === row.answer)!.content, `${form}: ${row.content}`).toContain(kindName(top))
        }
    expect(rows).toBeGreaterThan(100)
  })

  it('Lot wählen: genau eines bleibt im Betrieb fest und ist flüssig, bevor das Bauteil schmilzt', () => {
    let count = 0
    const reasons = new Set<string>()
    const check = (s: GuidedStep, service: number, melts: number, form: string) => {
      const names = s.choices.map((c) => c.content)
      const fits = names.filter((name) => {
        const x = SOLDERS.find((y) => y.name === name)!
        return x.solidus - 50 >= service && x.liquidus + 50 <= melts
      })
      expect(fits, `${form} ${s.id}`).toEqual([right(s)])
      count++
    }
    for (const { task, form } of solderOf('lot-wahl')) {
      const text = task.situation!
      const [service, melts] = [after(text, /Teil bis zu /), after(text, /beginnt bei /)]
      check(task.steps[0], service, melts, form)
      const reject = stepIn(task.steps, 'lot-streichen')
      if (reject) {
        const out = SOLDERS.find((x) => reject.question.includes(` ${x.name} `))!
        const why = out.liquidus >= melts ? 'Beim Löten würde schon das Bauteil schmelzen' : out.liquidus + 50 > melts ? 'Es wird erst kurz vor dem Schmelzbeginn des Bauteils ganz flüssig' : out.solidus <= service ? 'Es würde schon im Betrieb weich' : 'Es würde nur knapp über der Betriebstemperatur weich'
        expect(right(reject), form).toBe(why)
        reasons.add(why)
      }
      const later = stepIn(task.steps, 'lot-neu')
      if (later) check(later, after(later.question, /Betrieb bis zu /), after(later.question, /beginnt bei /), form)
    }
    expect(count).toBeGreaterThan(60)
    expect(reasons.size).toBeGreaterThanOrEqual(3)
  })

  it('Überlappung: die kleinste, die genug trägt; jeder Schritt bringt weniger', () => {
    const lengths = [5, 10, 20, 40]
    for (const { task, form } of solderOf('ueberlappung')) {
      const need = after(task.situation!, /Verbindung muss /)
      const forces = figureOf(task.steps[0].figure, 'laps').forces
      expect(after(right(task.steps[0]), /^/), form).toBe(lengths[forces.findIndex((x) => x >= need)])
      const gain = forces.map((x, i) => (x - (forces[i - 1] ?? 0)) / (lengths[i] - (lengths[i - 1] ?? 0)))
      for (let i = 1; i < gain.length; i++) expect(gain[i], form).toBeLessThan(gain[i - 1])
      // doppelte Länge, weniger als doppelte Kraft
      expect(forces[3], form).toBeLessThan(1.6 * forces[2])
    }
  })

  it('Spalt: Das Lot kommt nur im engen, gleichmäßigen ganz hindurch', () => {
    for (const { task, form } of solderOf('spalt-bild'))
      for (const s of task.steps) {
        if (s.id === 'spalt-bild') for (const c of s.choices) expect(figureOf(c.figure, 'gap').gap, form).toBe(c.correct ? 'passend' : figureOf(c.figure, 'gap').gap === 'passend' ? 'falsch' : figureOf(c.figure, 'gap').gap)
        else expect(figureOf(s.figure, 'gap').gap, form).not.toBe('passend')
      }
  })
})

describe('Schweißteile: Karten und Fehlerkatalog', () => {
  it('jede Rechnung auf den Karten stimmt', () => {
    const latexes = cardsInTopic(WELD).flatMap((c) => c.examples.flatMap((e) => ('lines' in e ? e.lines.flatMap((l) => (l.latex ? [l.latex] : [])) : [])))
    expect(checkEquations(latexes, WELD)).toBeGreaterThan(5)
  })

  it('Fehlerkatalog: Jedes Beispiel ist wirklich falsch gerechnet, die Zahl darin stimmt', () => {
    // dünne Naht 4 mm × 300 mm, dicke 10 mm × 120 mm; Tragfläche 1200 mm²; Schweißgut 4800 und 12 000 mm³, 60 % gespart
    const [area, thin, saved] = [4 * 300, 16 * 300, 60]
    // Blech 150 mm × 12 mm auf einer Platte mit 250 mm, beidseitig; vier Stücke von 40 mm je Seite; je Seite 150 mm Länge
    const [both, pieces, each] = [300, 320, 150]
    // 1500 mm bei 500 mm je Minute, 72 € je Stunde, Werkzeug 1800 €
    const [minutes, money, count] = [3, 3.6, 500]
    const rows: Record<string, number> = {
      'kon-naht-flaeche-quadrat': area,
      'kon-naht-flaeche-schenkel': area,
      'kon-naht-flaeche-halb': area,
      'kon-naht-seite': area,
      'kon-naht-volumen-einfach': thin,
      'kon-naht-volumen-halb': thin,
      'kon-naht-volumen-doppelt': thin,
      'kon-naht-umfang': both,
      'kon-naht-platte': both,
      'kon-naht-luecken': pieces,
      'kon-naht-stuecke': pieces,
      'kon-naht-eine': each,
      'kon-naht-laenge-quadrat': each,
      'kon-naht-laenge-mal': each,
      'kon-naht-laenge-umgekehrt': 300,
      'kon-naht-laenge-quadratisch': 300,
      'kon-naht-anteil': saved,
      'kon-naht-bezug': saved,
      'kon-naht-quadrat-ersparnis': saved,
      'kon-schweiss-zeit-umgekehrt': minutes,
      'kon-schweiss-zeit-kanten': minutes,
      'kon-schweiss-zeit-stunde': minutes,
      'kon-schweiss-lohn-stunde': money,
      'kon-schweiss-lohn-ganz': money,
      'kon-schweiss-lohn-geteilt': money,
      'kon-schweiss-lohn-hundert': money,
      'kon-schweiss-stueck-lohn': count,
      'kon-schweiss-stueck-mal': count,
      'kon-schweiss-stueck-zeit': count,
    }
    // Vergleiche und unveränderte Werte
    const others = ['kon-naht-laenge-gleich', 'kon-naht-platz', 'kon-naht-traegt', 'kon-naht-mehr-gut', 'kon-schweiss-seite']
    const rules = konErrorRulesOf(WELD)
    expect(rules.map((r) => r.id).sort()).toEqual([...Object.keys(rows), ...others].sort())
    for (const r of rules) {
      if (!(r.id in rows)) continue
      expect(checkEquations([r.wrongFormula], r.id), r.id).toBe(1)
      const wrong = valueOf(r.wrongFormula.split(/=|\\approx/).at(-1)!.replace(/\\,\\%/, ''))!
      expect(Math.abs(wrong / rows[r.id] - 1), `${r.id}: ${wrong} ist richtig`).toBeGreaterThan(0.05)
    }
    const formula = (id: string) => rules.find((r) => r.id === id)!.wrongFormula
    // falsche Ungleichungen
    for (const [id, sign] of [['kon-naht-platz', '\\le'], ['kon-schweiss-seite', '<']] as const) {
      const [a, b] = formula(id).split(sign).map((x) => num(x.trim()))
      expect(a > b, id).toBe(true)
    }
    // zu schwache Naht: 1000 < 1200; die dicke braucht mehr Schweißgut als die dünne
    expect(valueOf(formula('kon-naht-traegt').split('=')[0])).toBe(1000)
    const [thick, slim] = formula('kon-naht-mehr-gut').split('>').map((x) => valueOf(x)!)
    expect(thick).toBeGreaterThan(slim)
  })

  it('Zwischenwerte der Rechenschritte sind Brüche, keine gerundeten Zahlen', () => {
    for (const { task, form } of of('naht-tausch')) {
      const s = stepIn(task.steps, 'naht-neu')!
      const { a, l } = { a: after(task.situation!, /Sie ist \$a = /), l: after(task.situation!, /dick und \$L = /) }
      expect(ratToNumber(s.numeric!.value) * after(task.situation!, /dünnere Naht mit \$a = /), form).toBeCloseTo(a * l, 9)
    }
  })
})
