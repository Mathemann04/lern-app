import { describe, expect, it } from 'vitest'
import type { GuidedStep } from '../guided/types.ts'
import { type VectorDrawing, hasAnimation } from '../linalg/figures.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import { ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { bearingOf, headingAngle, swappedAngle, vecOf } from './displacement.ts'
import { PHYS_CALCS, physGenerators } from './engine.ts'
import { physErrorRule } from './errorRules.ts'
import { ARCS, TRIPS, axisSlip, quadrantSlip } from './generators/verschiebungen.ts'
import type { PhysCalc } from './generators/shared.ts'

// M10 Schritt 1b-3: Baustein „Skalare und Vektoren“ (Verschiebungen nach Himmelsrichtungen, Weg und Verschiebung). Gegenrechnung
// unabhängig von der Engine: Die Teilstrecken werden aus dem Aufgabentext gelesen und mit eigenen Einheitsvektoren der
// Himmelsrichtungen gerechnet (Länge · (cos α · Bezug + sin α · Drehrichtung)); jede falsche Antwort ergibt genau den Wert ihres
// Fehlers und ist nie gleichwertig zur Lösung; die Pfeilkette passt zur Aufgabe und zeigt nichts vor der Antwort. Allgemeines
// (Texte, Karten, Abwechslung, Auswahl, freier Modus) prüfen einheiten.test.ts, free.test.ts, focus.test.ts und guessing.test.ts.

const COURSE = 'phys-einheiten'
const LEVELS: readonly Level[] = [1, 2, 3]
type V = readonly [number, number]

function partCalcs(level: Level, count: number): PhysCalc[] {
  const out: PhysCalc[] = []
  for (let i = 0; out.length < count && i < count * 60; i++) {
    const ref = { level, seed: GENERATED_MIN + i * 6007 }
    if (PHYS_CALCS.generatorOf(COURSE, ref)?.part !== 'verschiebungen') continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref)!)
  }
  return out
}
const ALL = new Map(LEVELS.map((level) => [level, partCalcs(level, 250)]))
const kindOf = (calc: PhysCalc) => calc.form.split(':')[0]
const stepOf = (calc: PhysCalc, id: string) => calc.task.steps.find((s) => s.id === id)
const correct = (step: GuidedStep) => step.choices.find((c) => c.correct)!

// ---------------------------------------------------------------- eigene Himmelsrichtungen und Zahlen

const DIR: Readonly<Record<string, V>> = {
  Osten: [1, 0],
  Norden: [0, 1],
  Westen: [-1, 0],
  Süden: [0, -1],
  Nordosten: [Math.SQRT1_2, Math.SQRT1_2],
  Nordwesten: [-Math.SQRT1_2, Math.SQRT1_2],
  Südwesten: [-Math.SQRT1_2, -Math.SQRT1_2],
  Südosten: [Math.SQRT1_2, -Math.SQRT1_2],
}
const ADJ: Readonly<Record<string, string>> = { östlich: 'Osten', nördlich: 'Norden', westlich: 'Westen', südlich: 'Süden' }
const num = (tex: string) => Number(tex.replace(/\{,\}/g, '.').replace(/\s/g, ''))
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]]
const scale = (k: number, a: V): V => [k * a[0], k * a[1]]
const len = (a: V) => Math.hypot(a[0], a[1])
const rad = (d: number) => (d * Math.PI) / 180

type ParsedLeg = { readonly v: V; readonly length: number; readonly swapped: V; readonly meters: boolean; readonly angled: boolean }

// „$3{,}0\,\mathrm{km}$ nach Osten“, „$850\,\mathrm{m}$ nach Süden“, „$5{,}0\,\mathrm{km}$ in Richtung $30^\circ$ östlich von Norden“
const LEG = /\$([\d{},]+)\\,\\mathrm\{(km|m|cm)\}\$ (?:nach (Osten|Norden|Westen|Süden|Nordosten|Nordwesten|Südwesten|Südosten)|in Richtung \$(\d+)\^\\circ\$ (östlich|nördlich|westlich|südlich) von (Osten|Norden|Westen|Süden))/g

function legOf(m: RegExpMatchArray, unit: string): ParsedLeg {
  const meters = m[2] === 'm' && unit === 'km'
  const length = num(m[1]) / (meters ? 1000 : 1)
  if (m[3]) return { v: scale(length, DIR[m[3]]), length, swapped: scale(length, DIR[m[3]]), meters, angled: false }
  const a = rad(Number(m[4]))
  const toward = DIR[ADJ[m[5]]]
  const from = DIR[m[6]]
  const v = add(scale(length * Math.cos(a), from), scale(length * Math.sin(a), toward))
  // Winkel von der anderen Linie aus gelesen: Bezug und Drehrichtung vertauscht
  const swapped = add(scale(length * Math.cos(a), toward), scale(length * Math.sin(a), from))
  return { v, length, swapped, meters, angled: true }
}

// Einheit der Aufgabe: die der Situation (eine Teilstrecke kann im Klausurniveau in Metern dastehen)
const unitOf = (calc: PhysCalc): string => TRIPS.find((t) => t.id === calc.substance)!.unit

// Teilstrecken der Fahrt (der Satz mit „zuerst“) und das Ziel
function parse(calc: PhysCalc): { legs: ParsedLeg[]; target: V | null; targetSwapped: V | null; unit: string } {
  const note = calc.task.note!
  const unit = unitOf(calc)
  const sentences = note.split(/(?<=\.)\s+(?=[A-ZÄÖÜ])/)
  const trip = sentences.find((s) => s.includes('zuerst'))!
  const legs = [...trip.matchAll(LEG)].map((m) => legOf(m, unit))
  const goal = sentences.find((s) => s.startsWith('Das Ziel liegt'))
  if (!goal) return { legs, target: null, targetSwapped: null, unit }
  const parts = /Das Ziel liegt \$([\d{},]+)\\,\\mathrm\{\w+\}\$ (östlich|westlich) und \$([\d{},]+)\\,\\mathrm\{\w+\}\$ (nördlich|südlich)/.exec(goal)
  if (parts) {
    const t: V = [num(parts[1]) * (parts[2] === 'östlich' ? 1 : -1), num(parts[3]) * (parts[4] === 'nördlich' ? 1 : -1)]
    return { legs, target: t, targetSwapped: null, unit }
  }
  const polar = /Das Ziel liegt \$([\d{},]+)\\,\\mathrm\{(\w+)\}\$ .* entfernt, in Richtung \$(\d+)\^\\circ\$ (östlich|nördlich|westlich|südlich) von (Osten|Norden|Westen|Süden)/.exec(goal)!
  const leg = legOf(['', polar[1], polar[2], undefined, polar[3], polar[4], polar[5]] as unknown as RegExpMatchArray, unit)
  return { legs, target: leg.v, targetSwapped: leg.swapped, unit }
}

// Spalte „\vec s = \begin{pmatrix} 3{,}0 \\ -4{,}0 \end{pmatrix}\,\mathrm{km}“
function columnOf(content: string): V {
  const m = /\\begin\{pmatrix\} (\S+) \\\\ (\S+) \\end\{pmatrix\}/.exec(content)!
  return [num(m[1]), num(m[2])]
}
// Länge „$5{,}00\,\mathrm{km}$“ (auch „$0\,\mathrm{m}$“)
const lengthOf = (content: string) => num(/^\$([\d{},]+)\\,/.exec(content)![1])
// Richtung „$36{,}9^\circ$ nördlich von Westen“ als Winkel gegen Osten, gegen den Uhrzeigersinn
function directionOf(content: string): number {
  const m = /^\$([\d{},]+)\^\\circ\$ (nördlich|südlich) von (Osten|Westen)$/.exec(content)!
  const a = num(m[1])
  const north = m[2] === 'nördlich'
  const phi = m[3] === 'Osten' ? (north ? a : -a) : north ? 180 - a : 180 + a
  return ((phi % 360) + 360) % 360
}
const phiOf = (v: V) => ((((Math.atan2(v[1], v[0]) * 180) / Math.PI) % 360) + 360) % 360
const angleApart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

// gerundete Anzeige (drei gültige Ziffern bzw. eine Nachkommastelle) gegen den genauen Wert
const nearly = (shown: number, exact: number) => Math.abs(shown - exact) <= 0.006 * Math.max(1, Math.abs(exact)) + 0.0006
const nearVec = (shown: V, exact: V) => nearly(shown[0], exact[0]) && nearly(shown[1], exact[1])

const sum = (vs: readonly V[]) => vs.reduce(add, [0, 0] as V)

// gesuchter Vektor: Summe, Rückweg oder fehlende Teilstrecke
function askedOf(calc: PhysCalc): V {
  const { legs, target } = parse(calc)
  const s = sum(legs.map((l) => l.v))
  const variant = calc.form.split(':')[2]
  if (variant === 'rueckweg') return scale(-1, s)
  if (variant === 'fehlt') return add(target!, scale(-1, s))
  return s
}

// ---------------------------------------------------------------- Bilder

const askedArrow = (d: VectorDrawing) => d.arrows.find((a) => a.color === 'r' && !a.ghost)
const legArrows = (d: VectorDrawing) => d.arrows.filter((a) => a.color !== 'r' && a.color !== 'muted' && !a.ghost)

describe('Skalare und Vektoren: Himmelsrichtungen', () => {
  it('Richtungen der Engine wie die eigenen Einheitsvektoren, auch mit Winkel gegen eine Achse', () => {
    for (const [name, d] of Object.entries(DIR)) {
      const to = { Osten: 'O', Norden: 'N', Westen: 'W', Süden: 'S' }[name]
      const heading = to ? ({ kind: 'axis', to } as const) : ({ kind: 'diagonal', to: { Nordosten: 'NO', Nordwesten: 'NW', Südwesten: 'SW', Südosten: 'SO' }[name]! } as const)
      const v = vecOf(1, headingAngle(heading as Parameters<typeof headingAngle>[0]))
      expect(v[0], name).toBeCloseTo(d[0], 12)
      expect(v[1], name).toBeCloseTo(d[1], 12)
    }
    // 30° östlich von Norden zeigt fast nach Norden; von Osten aus gelesen fast nach Osten
    const h = { kind: 'angle', deg: 30, from: 'N', toward: 'O' } as const
    expect(vecOf(5, headingAngle(h))[0]).toBeCloseTo(2.5, 12)
    expect(vecOf(5, headingAngle(h))[1]).toBeCloseTo(5 * Math.cos(rad(30)), 12)
    expect(vecOf(5, swappedAngle(h))[0]).toBeCloseTo(5 * Math.cos(rad(30)), 12)
    // 60° westlich von Süden: (−sin 60°, −cos 60°)
    const w = vecOf(1, headingAngle({ kind: 'angle', deg: 60, from: 'S', toward: 'W' }))
    expect(w[0]).toBeCloseTo(-Math.sin(rad(60)), 12)
    expect(w[1]).toBeCloseTo(-Math.cos(rad(60)), 12)
  })

  it('Situationen: Ids eindeutig, Bereiche sinnvoll, im Klausurniveau genug mit freien Richtungen', () => {
    expect(new Set(TRIPS.map((t) => t.id)).size).toBe(TRIPS.length)
    expect(TRIPS.length).toBeGreaterThanOrEqual(20)
    for (const t of TRIPS) expect(t.range[0]).toBeLessThan(t.range[1])
    expect(TRIPS.filter((t) => !t.axisOnly).length).toBeGreaterThanOrEqual(15)
    expect(new Set(ARCS.map((a) => a.id)).size).toBe(ARCS.length)
  })
})

describe('Skalare und Vektoren: Verschiebungen nacheinander', () => {
  it('Gegenrechnung: Komponenten, Rückweg, fehlende Teilstrecke, Richtung und Betrag wie die eigene Rechnung', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!.filter((c) => kindOf(c) === 'verschiebung')) {
        const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
        const { legs } = parse(calc)
        expect(legs.length, where).toBeGreaterThanOrEqual(1)
        const asked = askedOf(calc)
        const s = sum(legs.map((l) => l.v))
        const komponenten = stepOf(calc, 'komponenten')
        const variant = calc.form.split(':')[2]
        if (komponenten) expect(nearVec(columnOf(correct(komponenten).content), variant === 'fehlt' ? asked : s), where).toBe(true)
        const back = stepOf(calc, 'rueckweg')
        if (back) expect(nearVec(columnOf(correct(back).content), asked), where).toBe(true)
        const schraeg = stepOf(calc, 'schraeg')
        if (schraeg) {
          const leg = legs.find((l) => l.angled)!
          expect(nearVec(columnOf(correct(schraeg).content), leg.v), where).toBe(true)
        }
        const richtung = stepOf(calc, 'richtung')
        if (richtung) expect(angleApart(directionOf(correct(richtung).content), phiOf(asked)), where).toBeLessThan(0.06)
        const betrag = stepOf(calc, 'betrag')!
        expect(nearly(lengthOf(correct(betrag).content), len(asked)), where).toBe(true)
        // frei: genau der Betrag
        expect(ratToNumber(betrag.numeric!.value), where).toBeCloseTo(len(asked), 6)
        checked++
      }
    expect(checked).toBeGreaterThan(300)
  })

  it('jede falsche Antwort ergibt genau den Wert ihres Fehlers und ist nie gleichwertig zur Lösung', () => {
    const seen = new Set<string>()
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!.filter((c) => kindOf(c) === 'verschiebung')) {
        const where = `${calc.form} ${calc.substance}`
        const { legs, target, targetSwapped } = parse(calc)
        const variant = calc.form.split(':')[2]
        const s = sum(legs.map((l) => l.v))
        const abs = sum(legs.map((l) => [Math.abs(l.v[0]), Math.abs(l.v[1])] as V))
        const swapped = sum(legs.map((l) => l.swapped))
        const meters = sum(legs.map((l) => (l.meters ? scale(10, l.v) : l.v)))
        const asked = askedOf(calc)
        // Folgefehler: derselbe Fehler in der Summe, dann wie die Aufgabe weiter (Rückweg, fehlende Teilstrecke)
        const then = (v: V): V => (variant === 'rueckweg' ? scale(-1, v) : variant === 'fehlt' ? add(target!, scale(-1, v)) : v)
        for (const step of calc.task.steps)
          for (const c of step.choices.filter((x) => !x.correct)) {
            const rule = c.errorRuleId!
            seen.add(rule)
            const at = `${where} ${step.id} ${rule}`
            if (step.id === 'komponenten' || step.id === 'rueckweg') {
              const v = columnOf(c.content)
              // nie gleich der Lösung (mindestens 5 % des Betrags in einer Komponente daneben)
              expect(Math.max(Math.abs(v[0] - asked[0]), Math.abs(v[1] - asked[1])), at).toBeGreaterThan(0.05 * len(asked))
              const expected: Readonly<Record<string, readonly V[]>> = {
                'phys-vek-vorzeichen': [then(abs)],
                'phys-vek-achsen-vertauscht': [[asked[1], asked[0]]],
                'phys-vek-gegenrichtung': [scale(-1, s)],
                'phys-vek-sin-cos': [then(swapped), ...(targetSwapped ? [add(targetSwapped, scale(-1, s))] : [])],
                'phys-vorsatz-falsch': [then(meters)],
                'phys-vek-rueckweg-ohne-minus': [s],
                'phys-vek-rueckweg-halb': [[-s[0], s[1]], [s[0], -s[1]]],
                'phys-vek-differenz-addiert': [add(target ?? [0, 0], s)],
                'phys-vek-differenz-vertauscht': [scale(-1, asked)],
              }
              expect(expected[rule], at).toBeDefined()
              expect(expected[rule].some((e) => nearVec(v, e)), `${at}: ${c.content}`).toBe(true)
            }
            if (step.id === 'schraeg') {
              const leg = legs.find((l) => l.angled)!
              const v = columnOf(c.content)
              const options: Readonly<Record<string, readonly V[]>> = {
                'phys-vek-sin-cos': [leg.swapped, [Math.abs(leg.swapped[0]), Math.abs(leg.swapped[1])]],
                'phys-vek-vorzeichen': [[Math.abs(leg.v[0]), Math.abs(leg.v[1])]],
                // dieselbe Winkelfunktion: beide Komponenten so groß wie eine von beiden, Vorzeichen wie die Lösung
                'phys-vek-gleiche-funktion': [
                  [Math.sign(leg.v[0]) * Math.abs(leg.v[0]), Math.sign(leg.v[1]) * Math.abs(leg.v[0])],
                  [Math.sign(leg.v[0]) * Math.abs(leg.v[1]), Math.sign(leg.v[1]) * Math.abs(leg.v[1])],
                ],
              }
              expect(options[rule].some((e) => nearVec(v, e)), `${at}: ${c.content}`).toBe(true)
            }
            if (step.id === 'richtung') {
              const phi = directionOf(c.content)
              expect(angleApart(phi, phiOf(asked)), at).toBeGreaterThanOrEqual(2.9)
              const b = bearingOf(asked)!
              const options: number[] = []
              if (rule === 'phys-vek-quadrant') options.push(-((Math.atan(asked[1] / asked[0]) * 180) / Math.PI))
              if (rule === 'phys-vek-winkel-achse') {
                // 90° − α gegen dieselbe Linie, nach derselben Seite
                const a = 90 - b.alpha
                const north = asked[1] > 0
                options.push(asked[0] > 0 ? (north ? a : -a) : north ? 180 - a : 180 + a)
              }
              if (['phys-vek-gegenrichtung', 'phys-vek-rueckweg-ohne-minus', 'phys-vek-differenz-vertauscht'].includes(rule)) options.push(phiOf(asked) + 180)
              if (rule === 'phys-vek-vorzeichen') options.push(phiOf(then(abs)))
              if (rule === 'phys-vek-sin-cos') options.push(phiOf(then(swapped)), ...(targetSwapped ? [phiOf(add(targetSwapped, scale(-1, s)))] : []))
              // Quadrant: arctan gibt den Winkel gegen Osten, das Minus kommt aus s_y / s_x
              const fit = options.some((o) => angleApart(phi, rule === 'phys-vek-quadrant' ? -o : o) < 0.06)
              expect(fit, `${at}: ${c.content}`).toBe(true)
            }
            if (step.id === 'betrag') {
              const x = lengthOf(c.content)
              expect(Math.abs(x - len(asked)), at).toBeGreaterThan(0.05 * len(asked))
              const [vx, vy] = asked
              const options: Readonly<Record<string, readonly number[]>> = {
                'phys-vek-betraege-addiert': [legs.reduce((a, l) => a + l.length, 0)],
                'phys-vek-komponenten-addiert': [Math.abs(vx) + Math.abs(vy)],
                'phys-vek-wurzel-vergessen': [vx * vx + vy * vy],
                'phys-vek-pythagoras-minus': [Math.sqrt(Math.abs(vx * vx - vy * vy))],
                'phys-vek-vorzeichen': [len(then(abs))],
                'phys-vek-sin-cos': [len(then(swapped))],
                'phys-vorsatz-falsch': [len(then(meters))],
                'phys-vek-betraege-abgezogen': [Math.abs(len(target ?? [0, 0]) - legs.reduce((a, l) => a + l.length, 0))],
                'phys-vek-differenz-addiert': [len(add(target ?? [0, 0], s))],
              }
              expect(options[rule], at).toBeDefined()
              expect(options[rule].some((e) => nearly(x, e)), `${at}: ${c.content}`).toBe(true)
            }
          }
      }
    // jeder Fehler der Rechenart kommt vor
    for (const rule of physGenerators(COURSE).find((g) => g.kind === 'verschiebung')!.errors) expect(seen.has(rule), rule).toBe(true)
  })

  it('Aufbau je Stufe: Grundlagen Komponenten und Betrag, Vertiefung mit Richtung, Rückweg oder fehlender Teilstrecke, Klausurniveau mit schrägen Teilstrecken', () => {
    const variants = new Map<Level, Set<string>>()
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!.filter((c) => kindOf(c) === 'verschiebung')) {
        const ids = calc.task.steps.map((s) => s.id)
        const variant = calc.form.split(':')[2]
        if (!variants.has(level)) variants.set(level, new Set())
        variants.get(level)!.add(variant)
        const { legs, target } = parse(calc)
        if (level === 1) {
          expect(ids).toEqual(['komponenten', 'betrag'])
          expect(legs.every((l) => !l.angled && !l.meters)).toBe(true)
        }
        if (level === 2) {
          expect(legs.every((l) => !l.angled && !l.meters)).toBe(true)
          expect(ids).toEqual(variant === 'summe' ? ['komponenten', 'richtung', 'betrag'] : variant === 'rueckweg' ? ['rueckweg', 'richtung', 'betrag'] : ['ansatz', 'komponenten', 'betrag'])
        }
        if (level === 3) {
          // schräg: eine Teilstrecke oder das Ziel
          expect(legs.some((l) => l.angled) || (target !== null && /in Richtung/.test(calc.task.note!.split('Das Ziel')[1] ?? '')), calc.task.note).toBe(true)
          expect(ids.at(-2)).toBe('richtung')
          if (variant !== 'fehlt') expect(ids[0]).toBe('schraeg')
        }
        expect(ids.at(-1)).toBe('betrag')
      }
    expect([...variants.get(1)!]).toEqual(['summe'])
    for (const level of [2, 3] as const) expect([...variants.get(level)!].sort()).toEqual(['fehlt', 'rueckweg', 'summe'])
  })

  it('Bild „Pfeilkette“: Pfeile wie die Teilstrecken, der gesuchte Pfeil erst nach der Antwort, der Winkel erst nach der Richtung', () => {
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!.filter((c) => kindOf(c) === 'verschiebung')) {
        const where = `${calc.form} ${calc.substance}`
        const { legs } = parse(calc)
        const asked = askedOf(calc)
        for (const step of calc.task.steps) {
          const d = step.drawing!
          expect(d.compass, where).toBe(true)
          // Teilstrecken als Kette vom Start aus
          const arrows = legArrows(d)
          expect(arrows.length, where).toBe(legs.length)
          let at: V = [0, 0]
          arrows.forEach((a, i) => {
            expect(a.from[0]).toBeCloseTo(at[0], 9)
            expect(a.from[1]).toBeCloseTo(at[1], 9)
            expect(a.to[0] - a.from[0], `${where} Pfeil ${i + 1}`).toBeCloseTo(legs[i].v[0], 6)
            expect(a.to[1] - a.from[1], `${where} Pfeil ${i + 1}`).toBeCloseTo(legs[i].v[1], 6)
            at = [a.to[0], a.to[1]]
          })
          const first = step.id === calc.task.steps[0].id
          if (first) expect(askedArrow(d), `${where}: verrät den gesuchten Pfeil`).toBeUndefined()
          // vor der Richtung kein Winkel des gesuchten Pfeils
          if (step.id === 'richtung' || first) expect((d.angles ?? []).some((a) => a.color === 'r'), where).toBe(false)
          if (step.solvedDrawing && (step.id === 'komponenten' || step.id === 'rueckweg')) {
            const r = askedArrow(step.solvedDrawing)!
            expect(r.to[0] - r.from[0], where).toBeCloseTo(asked[0], 6)
            expect(r.to[1] - r.from[1], where).toBeCloseTo(asked[1], 6)
          }
          if (step.id === 'richtung') expect((step.solvedDrawing!.angles ?? []).some((a) => a.color === 'r')).toBe(true)
          // gleicher Ausschnitt in allen Bildern
          expect(d.extent, where).toEqual(calc.task.resultDrawing!.extent)
        }
        expect(hasAnimation(calc.task.resultDrawing!), where).toBe(true)
        const r = askedArrow(calc.task.resultDrawing!)!
        expect(Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1]), where).toBeCloseTo(len(asked), 6)
      }
  })
})

// ---------------------------------------------------------------- Weg und Verschiebung

// Stück einer Runde aus dem Text: „eine Viertelrunde“, „$120^\circ$“, „$20\,\mathrm{min}$“ (Minutenzeiger), „$15\,\mathrm{s}$“
function turnsOf(note: string): number {
  const words: Readonly<Record<string, number>> = { 'eine Viertelrunde': 0.25, 'eine halbe Runde': 0.5, 'eine Dreiviertelrunde': 0.75, 'eine ganze Runde': 1, 'anderthalb Runden': 1.5, 'eineinviertel Runden': 1.25 }
  for (const [w, t] of Object.entries(words)) if (note.includes(w)) return t
  const deg = /\$(\d+)\^\\circ\$/.exec(note)
  if (deg) return Number(deg[1]) / 360
  const time = /\$(\d+)\\,\\mathrm\{(min|s)\}\$/.exec(note)!
  return Number(time[1]) / 60
}

describe('Skalare und Vektoren: Weg und Verschiebung', () => {
  it('Gegenrechnung: Weg = alle Teilstrecken, Verschiebung vom Start zum Ende; auf der Kreisbahn Bogen und Sehne', () => {
    let arcs = 0
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!.filter((c) => kindOf(c) === 'weg')) {
        const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
        const weg = stepOf(calc, 'weg')!
        const shift = stepOf(calc, 'verschiebung')!
        if (calc.form.includes(':bogen:')) {
          arcs++
          const r = num(/\$([\d{},]+)\\,\\mathrm\{(m|cm)\}\$/.exec(calc.task.note!)![1])
          const t = turnsOf(calc.task.note!)
          expect(nearly(lengthOf(correct(weg).content), 2 * Math.PI * r * t), where).toBe(true)
          const chord = 2 * r * Math.abs(Math.sin(Math.PI * t))
          expect(nearly(lengthOf(correct(shift).content), chord < 1e-9 ? 0 : chord), where).toBe(true)
          // falsche: halber Umfang je Runde, ganze Runde, Winkel in Grad, Radius, Durchmesser, Bogen
          for (const c of weg.choices.filter((x) => !x.correct)) {
            const x = lengthOf(c.content)
            const options: Readonly<Record<string, number>> = { 'phys-weg-umfang-pi-r': Math.PI * r * t, 'phys-weg-ganze-runde': 2 * Math.PI * r, 'phys-weg-grad': 360 * t * r, 'phys-weg-als-verschiebung': chord }
            expect(nearly(x, options[c.errorRuleId!]), `${where} ${c.errorRuleId}`).toBe(true)
            expect(Math.abs(x - 2 * Math.PI * r * t)).toBeGreaterThan(0.05 * 2 * Math.PI * r * t)
          }
          for (const c of shift.choices.filter((x) => !x.correct)) {
            const x = lengthOf(c.content)
            const phi = 2 * Math.PI * t
            const options: Readonly<Record<string, number>> = { 'phys-vek-betraege-addiert': 2 * Math.PI * r * t, 'phys-weg-radius': r, 'phys-weg-durchmesser': 2 * r, 'phys-vek-komponenten-addiert': Math.abs(r * Math.sin(phi)) + Math.abs(r * (1 - Math.cos(phi))) }
            expect(nearly(x, options[c.errorRuleId!]), `${where} ${c.errorRuleId}`).toBe(true)
            expect(Math.abs(x - chord)).toBeGreaterThan(0.05 * Math.max(chord, 0.1))
          }
          // Bild: Sehne erst nach der Antwort, so lang wie die Verschiebung
          expect(askedArrow(shift.drawing!), where).toBeUndefined()
          const arrow = askedArrow(shift.solvedDrawing!)
          if (chord > 1e-9) expect(Math.hypot(arrow!.to[0] - arrow!.from[0], arrow!.to[1] - arrow!.from[1])).toBeCloseTo(chord, 6)
          else expect(arrow).toBeUndefined()
          continue
        }
        const { legs } = parse(calc)
        const total = legs.reduce((a, l) => a + l.length, 0)
        const end = sum(legs.map((l) => l.v))
        expect(nearly(lengthOf(correct(weg).content), total), where).toBe(true)
        const shown = correct(shift).content
        if (len(end) < 1e-9) expect(shown, where).toMatch(/^\$0\\,/)
        else expect(nearly(lengthOf(shown), len(end)), where).toBe(true)
        // auf einer Linie: auch die Richtung
        if (calc.form.includes(':linie:') && len(end) > 1e-9) {
          const dir = Object.entries(DIR).find(([, d]) => Math.abs(d[0] * end[0] + d[1] * end[1] - len(end)) < 1e-9)![0]
          expect(shown.endsWith(`nach ${dir}`), where).toBe(true)
        }
        for (const c of weg.choices.filter((x) => !x.correct)) expect(Math.abs(lengthOf(c.content) - total), where).toBeGreaterThan(0.05 * total)
        // falsche Wege: Betrag der Verschiebung, Rückwege (gegen eine frühere Teilstrecke) weggelassen oder abgezogen
        const dirs = legs.map((l) => Object.entries(DIR).find(([, d]) => Math.abs(d[0] * l.v[0] + d[1] * l.v[1] - l.length) < 1e-9)![0])
        const opposite: Readonly<Record<string, string>> = { Osten: 'Westen', Westen: 'Osten', Norden: 'Süden', Süden: 'Norden' }
        // Rückweg: gegen die erste Teilstrecke auf derselben Achse
        const forward = legs.filter((_, i) => dirs.find((d) => d === dirs[i] || d === opposite[dirs[i]]) === dirs[i]).reduce((a, l) => a + l.length, 0)
        for (const c of weg.choices.filter((x) => !x.correct)) {
          const options: Readonly<Record<string, number>> = { 'phys-weg-als-verschiebung': len(end), 'phys-weg-rueckweg-vergessen': forward, 'phys-weg-rueckweg-abgezogen': Math.abs(end[0]) + Math.abs(end[1]) }
          expect(nearly(lengthOf(c.content), options[c.errorRuleId!]), `${where} ${c.errorRuleId}`).toBe(true)
        }
        // falsche Verschiebungen: Weg, Komponenten addiert, Wurzel vergessen, Richtung oder Länge der letzten Teilstrecke
        const last = legs.at(-1)!
        for (const c of shift.choices.filter((x) => !x.correct)) {
          const x = lengthOf(c.content)
          const to = /nach (\S+)$/.exec(c.content)?.[1]
          const options: Readonly<Record<string, number>> = {
            'phys-vek-betraege-addiert': total,
            'phys-vek-komponenten-addiert': Math.abs(end[0]) + Math.abs(end[1]),
            'phys-vek-wurzel-vergessen': end[0] ** 2 + end[1] ** 2,
            'phys-vek-richtung-letzte': len(end),
            'phys-vek-nur-letzte': last.length,
          }
          expect(nearly(x, options[c.errorRuleId!]), `${where} ${c.errorRuleId}: ${c.content}`).toBe(true)
          // auf einer Linie steht die Richtung dabei
          if (calc.form.includes(':linie:') && (c.errorRuleId === 'phys-vek-richtung-letzte' || c.errorRuleId === 'phys-vek-nur-letzte')) expect(to, where).toBe(dirs.at(-1))
        }
        // die Verschiebung ist nie länger als der Weg
        expect(len(end)).toBeLessThanOrEqual(total + 1e-9)
      }
    expect(arcs).toBeGreaterThan(40)
  })

  it('keine Antwort steht in einem Schritt doppelt da (auch nicht mit verschiedenen Fehlern)', () => {
    for (const level of LEVELS)
      for (const calc of partCalcs(level, 900))
        for (const step of calc.task.steps) expect(new Set(step.choices.map((c) => c.content)).size, `${calc.form} ${step.id}`).toBe(step.choices.length)
  })

  it('Aufbau: Grundlagen hin und zurück auf einer Linie, Vertiefung dazu um Ecken, Klausurniveau auf der Kreisbahn; mal wieder am Start', () => {
    const shapes = new Map<Level, Set<string>>()
    let closed = 0
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!.filter((c) => kindOf(c) === 'weg')) {
        if (!shapes.has(level)) shapes.set(level, new Set())
        shapes.get(level)!.add(calc.form.split(':')[2])
        expect(calc.task.steps.map((s) => s.id)).toEqual(['weg', 'verschiebung'])
        if (calc.form.includes('zurueck') || calc.task.steps[1].established === String.raw`\vec s = \vec 0`) closed++
      }
    expect([...shapes.get(1)!]).toEqual(['linie'])
    expect([...shapes.get(2)!].sort()).toEqual(['eck', 'linie'])
    expect([...shapes.get(3)!]).toEqual(['bogen'])
    expect(closed).toBeGreaterThan(5)
  })
})

// ---------------------------------------------------------------- Katalogbeispiele (docs/PLAN-M10.md)

describe('Skalare und Vektoren: Katalogbeispiele', () => {
  it('Quadrant übersehen: s = (−3,0; 4,0) km mit arctan gegen Osten ergibt 53,1° südlich von Osten', () => {
    const slip = quadrantSlip([-3, 4])!
    expect(slip.side).toBe('S')
    expect(slip.ref).toBe('O')
    expect(slip.alpha).toBeCloseTo(53.13, 2)
    // richtig: 53,1° nördlich von Westen
    expect(bearingOf([-3, 4])).toEqual({ alpha: slip.alpha, ref: 'W', side: 'N' })
    expect(quadrantSlip([3, 4])).toBeNull()
  })
  it('Winkel gegen die falsche Achse: 3,0 km nach Osten und 4,0 km nach Norden ergibt 36,9° statt 53,1° nördlich von Osten', () => {
    const b = bearingOf([3, 4])!
    expect(b.alpha).toBeCloseTo(53.13, 2)
    expect(axisSlip(b).alpha).toBeCloseTo(36.87, 2)
  })
  it('sin und cos vertauscht: 5,0 km in Richtung 30° östlich von Norden mit s_x = 5,0 km · cos 30° = 4,33 km', () => {
    const h = { kind: 'angle', deg: 30, from: 'N', toward: 'O' } as const
    expect(vecOf(5, swappedAngle(h))[0]).toBeCloseTo(4.33, 2)
    expect(vecOf(5, headingAngle(h))[0]).toBeCloseTo(2.5, 9)
  })
  it('Beträge addiert, Komponenten addiert, Wurzel vergessen, Minus unter der Wurzel bei 3,0 km Osten und 4,0 km Norden', () => {
    expect(3 + 4).toBe(7)
    expect(Math.hypot(3, 4)).toBe(5)
    expect(3 * 3 + 4 * 4).toBe(25)
    expect(Math.sqrt(16 - 9)).toBeCloseTo(2.65, 2)
  })
  it('Kreisbahn mit r = 4,0 m, Viertelrunde: Bogen 6,28 m, Sehne 5,66 m; πr statt 2πr 3,14 m; 90 · r = 360 m', () => {
    expect(2 * Math.PI * 4 * 0.25).toBeCloseTo(6.28, 2)
    expect(2 * 4 * Math.sin(Math.PI / 4)).toBeCloseTo(5.66, 2)
    expect(Math.PI * 4 * 0.25).toBeCloseTo(3.14, 2)
    expect(90 * 4).toBe(360)
  })
  it('jede Regel des Bausteins hat Namen, Beispiel und Text', () => {
    const ids = [...new Set(physGenerators(COURSE).filter((g) => g.part === 'verschiebungen').flatMap((g) => g.errors))]
    expect(ids.length).toBeGreaterThanOrEqual(25)
    for (const id of ids) {
      const r = physErrorRule(id)
      expect(r.name.length, id).toBeGreaterThan(5)
      expect(r.why.detailed.length, id).toBeGreaterThan(40)
    }
  })
})
