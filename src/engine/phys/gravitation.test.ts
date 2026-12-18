import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import type { GuidedStep } from '../guided/types.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { ratToNumber } from '../rational.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physTopic } from './engine.ts'
import { KRAEFTE_BORROWED, PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { type ForceFigure, type SceneProp, labelHalf, spanGeometry, tipOf } from './forces.ts'
import { GEWICHT_LEVEL_RULES, GRAVITATIONSGESETZ_LEVEL_RULES, GRAVITATION_GENERATORS } from './generators/gravitation.ts'
import { CELESTIALS, GAMMA, massOf, numLatex, ratOf, surfaceG } from './gravity.ts'

// M10 Schritt 3a-3: Baustein „Gewicht und Gravitation“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem
// Aufgabentext gelesen (Zeichen, Zahl mit Zehnerpotenz, Einheit), in SI umgerechnet und mit eigenen Formeln nachgerechnet; das
// Ergebnis muss passen, die falschen Werte der Einheitenfehler und der Abstände liegen um ihren Faktor daneben. Dazu Daten der
// Himmelskörper gegen eine eigene Tabelle, Bilder, Texte, Fehler auf Karten, gezielt üben, Abwechslung und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = GRAVITATION_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { gewicht: GEWICHT_LEVEL_RULES, gravitationsgesetz: GRAVITATIONSGESETZ_LEVEL_RULES }
const G_EARTH = 9.81
const GAMMA_OWN = 6.674e-11

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|(?<![A-Za-z^_}])\{(m|h|x|on|k|j|m1|m2|r)\}|,mathrm/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((97 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const kindOf = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.kind

function calcs(level: Level, count: number, kind: string, focus?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 80; i++) {
    const ref = refAt(level, i)
    if (kindOf(ref) !== kind) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}

// ---------------------------------------------------------------- Angaben aus dem Text

// eigene Tabelle der Einheiten (Faktor zur SI-Einheit)
const SI: Readonly<Record<string, number>> = { kg: 1, t: 1000, g: 0.001, N: 1, kN: 1000, m: 1, km: 1000, s: 1, 'm/s^2': 1, 'm^3/(kg{\\cdot}s^2)': 1 }
const num = (text: string) => Number(text.replace('{,}', '.'))

// Inhalt der Klammer ab start (start zeigt auf „{“)
function braced(text: string, start: number): string {
  let depth = 0
  for (let i = start; i < text.length; i++) {
    if (text[i] === '{') depth++
    if (text[i] === '}' && --depth === 0) return text.slice(start + 1, i)
  }
  throw new Error(`Klammer offen: ${text}`)
}

// Zahl mit Einheit „5{,}97 \cdot 10^{24}\,\mathrm{kg}“ in SI; null, wenn es keine ist
function quantityOf(text: string): number | null {
  const m = /^(-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{/.exec(text.trim())
  if (!m) return null
  const unit = braced(text.trim(), m[0].length - 1)
  expect(SI[unit], `Einheit ${unit} in ${text}`).toBeDefined()
  return num(m[1]) * 10 ** Number(m[2] ?? 0) * SI[unit]
}

// Zeichen ohne LaTeX: „g_\mathrm{Mond}“ → „gMond“, „F_\mathrm{G}“ → „FG“, „m_1“ → „m1“
const symOf = (tex: string) => tex.replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[_{}\s]/g, '')

// alle Angaben „Zeichen = … = Zahl Einheit“ (in SI); bei gleichem Zeichen zählt die erste
function givens(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const seg of text.matchAll(/\$([^$]+)\$/g)) {
    const parts = seg[1].split(' = ')
    if (parts.length < 2) continue
    const value = quantityOf(parts.at(-1)!)
    if (value === null) continue
    for (const p of parts.slice(0, -1)) if (!(symOf(p) in out)) out[symOf(p)] = value
  }
  return out
}

// Ergebnis „Zeichen = Zahl Einheit“ in SI
function valueOf(latex: string): number {
  const text = latex.replace(/\$/g, '')
  const right = text.split(' = ').at(-1)!
  const v = quantityOf(right)
  if (v !== null) return v
  const plain = /^(-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?$/.exec(right.trim())
  expect(plain, latex).not.toBeNull()
  return num(plain![1]) * 10 ** Number(plain![2] ?? 0)
}

const close = (a: number, b: number, share = 0.006) => Math.abs(a - b) <= share * Math.max(Math.abs(a), Math.abs(b))
// Faktoren „das 0,107-Fache“, „die 5-fache Masse“
function multiples(note: string): number[] {
  return [...note.matchAll(/\$([\d{},]+)\$-[Ff]ache/g)].map((m) => num(m[1]))
}
const FRACTION_WORDS: Readonly<Record<string, number>> = { halb: 2, 'ein Drittel': 3, 'ein Viertel': 4, 'ein Neuntel': 9, 'ein Sechzehntel': 16 }
function fractionOf(note: string): number {
  const percent = /nur noch \$(\d+)\\,\\%\$ so groß/.exec(note)
  if (percent) return 100 / Number(percent[1])
  const words = /nur noch (halb|ein \w+) so groß/.exec(note)
  expect(words, note).not.toBeNull()
  return FRACTION_WORDS[words![1]]
}

// Radius aus dem Text: gegeben als R oder als Durchmesser D (Nachtrag Gravitation); genau eins von beiden steht da
function radiusOf(g: Record<string, number>, index: '' | '1' | '2'): number {
  const R = g[`R${index}`]
  const D = g[`D${index}`]
  expect((R === undefined) !== (D === undefined), `R${index} oder D${index}: ${JSON.stringify(g)}`).toBe(true)
  return R ?? D / 2
}

// eigene Rechnung je Form (Werte in SI)
function expected(calc: Calc): number {
  const note = calc.task.note!
  const g = givens(note)
  const [kind, , variant, extra] = calc.form.split(':')
  const gx = Object.entries(g).find(([k]) => /^g[A-Z]/.test(k))?.[1]
  if (kind === 'gw') {
    if (variant === 'gewicht') return g.m * G_EARTH
    if (variant === 'masse') return g.FG / G_EARTH
    if (variant === 'ort') return g.m * gx!
    if (variant === 'umrechnen') return (g.FG / G_EARTH) * gx!
    if (variant === 'heben') return (g.m * G_EARTH) / gx!
    if (variant === 'g-messen') return g.FG / g.m
    if (variant === 'fall') {
      const gFall = (2 * g.h) / (g.t * g.t)
      return extra === 'gewicht' ? g.m * gFall : g.FG / gFall
    }
    if (variant === 'sprung') return (g.h * G_EARTH) / gx!
    return g.t * Math.sqrt(G_EARTH / gx!)
  }
  expect(kind).toBe('gg')
  if (variant === 'kraft') return (GAMMA_OWN * g.m1 * g.m2) / (g.r * g.r)
  if (variant === 'oberflaeche') {
    const r = radiusOf(g, '1') + g.d + radiusOf(g, '2')
    return (GAMMA_OWN * g.m1 * g.m2) / (r * r)
  }
  if (variant === 'g-planet') {
    const R = radiusOf(g, '')
    const gp = (GAMMA_OWN * g.M) / (R * R)
    return extra === 'gewicht' ? g.m * gp : gp
  }
  if (variant === 'hoehe') {
    const r = g.R + g.h
    return (GAMMA_OWN * g.M * (extra === 'kraft' ? g.m : 1)) / (r * r)
  }
  if (variant === 'hoehe-faktor') return g.R * (Math.sqrt(fractionOf(note)) - 1)
  if (variant === 'planet-faktor') {
    const [k, j] = multiples(note)
    const gp = (G_EARTH * k) / (j * j)
    return extra === 'gewicht' ? g.m * gp : gp
  }
  expect(variant).toBe('masse-planet')
  const gm = gx ?? g.g
  return (gm * g.R * g.R) / GAMMA_OWN
}

describe('Gewicht und Gravitation: Daten und Zahlen', () => {
  it('Fallbeschleunigung der Himmelskörper aus Masse und Radius passt zu einer eigenen Tabelle (auf 1 %)', () => {
    // frei zugängliche Werte an der Oberfläche (Gasplaneten: 1-bar-Niveau am Äquator), m/s²
    const TABLE: Readonly<Record<string, number>> = { mond: 1.62, mars: 3.71, venus: 8.87, merkur: 3.7, io: 1.8, europa: 1.31, ganymed: 1.43, titan: 1.35, pluto: 0.62, jupiter: 24.8, saturn: 10.4, sonne: 274 }
    for (const c of CELESTIALS) {
      if (c.id === 'erde') {
        expect(surfaceG(c)).toBe(9.81)
        // aus den Daten 9,82: Die 9,81 der App enthalten die Drehung der Erde
        expect(close((GAMMA * massOf(c)) / (c.radiusKm * 1000) ** 2, 9.81, 0.002)).toBe(true)
        continue
      }
      expect(close(surfaceG(c), TABLE[c.id], 0.01), `${c.id}: ${surfaceG(c)} statt ${TABLE[c.id]}`).toBe(true)
    }
    expect(GAMMA).toBe(GAMMA_OWN)
  })

  it('Zahlen mit Zehnerpotenz: drei gültige Ziffern, genau auch weit außerhalb von 10^-9 bis 10^21', () => {
    expect(numLatex(1.46e-7)).toBe('1{,}46 \\cdot 10^{-7}')
    expect(numLatex(6.36e22)).toBe('6{,}36 \\cdot 10^{22}')
    expect(numLatex(3.5e-12)).toBe('3{,}50 \\cdot 10^{-12}')
    expect(numLatex(9.995e5)).toBe('1{,}00 \\cdot 10^{6}')
    expect(numLatex(35786)).toBe('35800')
    expect(numLatex(0.00670)).toBe('0{,}00670')
    expect(numLatex(9.816)).toBe('9{,}82')
    for (const x of [6.42e23, 1.46e-7, 0.615, 35786, 2.2e40]) expect(close(ratToNumber(ratOf(x)), x, 1e-10)).toBe(true)
  })
})

describe('Gewicht und Gravitation: Gegenprobe aus dem Text', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis aus den Angaben nachgerechnet, letzter Schritt frei, richtige Antwort = Ergebnis', (level) => {
    for (const kind of KINDS)
      for (const calc of calcs(level, 200, kind)) {
        const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
        const result = valueOf(calc.task.resultLatex!)
        expect(close(result, expected(calc)), `${where}\n${calc.task.resultLatex} statt ${expected(calc)}`).toBe(true)
        const last = calc.task.steps.at(-1)!
        expect(last.numeric, where).toBeDefined()
        expect(close(valueOf(last.choices.find((c) => c.correct)!.content), result, 1e-9), where).toBe(true)
      }
  })

  it('falsche Werte: Einheitenfehler um 10^3 bzw. 10^6 daneben, Abstand nicht quadriert um den Faktor r, g statt G um g/G', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 200, kind)) {
          const last = calc.task.steps.at(-1)!
          const right = valueOf(calc.task.resultLatex!)
          const g = givens(calc.task.note!)
          for (const c of last.choices.filter((x) => !x.correct)) {
            const wrong = valueOf(c.content)
            expect(close(wrong, right, 0.055), `${calc.form}: ${c.content} zu nah an ${calc.task.resultLatex}`).toBe(false)
            const decades = Math.log10(wrong / right)
            if (c.errorRuleId === 'phys-kb-masse-nicht-kg') {
              expect(Math.abs(Math.abs(decades) - 3), `${calc.form}: ${c.content}`).toBeLessThan(0.005)
              checked++
            }
            if (c.errorRuleId === 'phys-vorsatz-nicht-umgerechnet') {
              // kN: Faktor 1000; km im Quadrat: 10^6
              expect(Math.min(Math.abs(Math.abs(decades) - 3), Math.abs(Math.abs(decades) - 6)), `${calc.form}: ${c.content}`).toBeLessThan(0.005)
              checked++
            }
            if (calc.form === 'gg:1:kraft' && c.errorRuleId === 'phys-grav-r-nicht-quadriert') {
              expect(close(wrong / right, g.r, 0.01), `${calc.form}: ${c.content}`).toBe(true)
              checked++
            }
            if (c.errorRuleId === 'phys-grav-g-statt-gamma') {
              expect(close(wrong / right, G_EARTH / GAMMA_OWN, 0.01), `${calc.form}: ${c.content}`).toBe(true)
              checked++
            }
            if (calc.form.startsWith('gg:1:oberflaeche') && c.errorRuleId === 'phys-grav-oberflaeche') {
              const r = radiusOf(g, '1') + g.d + radiusOf(g, '2')
              expect(close(wrong / right, (r / g.d) ** 2, 0.01), `${calc.form}: ${c.content}`).toBe(true)
              checked++
            }
            // Nachtrag Gravitation: Durchmesser statt Radius, Masse des Körpers in g, Gewichtskraft der Erde übernommen
            if (c.errorRuleId === 'phys-grav-durchmesser') {
              expect(calc.form, c.content).toMatch(/:durchmesser$/)
              if (calc.form.startsWith('gg:1:oberflaeche')) {
                const r = radiusOf(g, '1') + g.d + radiusOf(g, '2')
                expect(close(wrong / right, (r / (g.D1 + g.d + g.D2)) ** 2, 0.01), `${calc.form}: ${c.content}`).toBe(true)
              } else expect(close(wrong / right, 1 / 4, 0.01), `${calc.form}: ${c.content}`).toBe(true)
              checked++
            }
            if (c.errorRuleId === 'phys-grav-m-nicht-gekuerzt') {
              expect(calc.form, c.content).toMatch(/^gg:2:g-planet:gewicht/)
              expect(close(wrong / right, g.m, 0.01), `${calc.form}: ${c.content}`).toBe(true)
              checked++
            }
            if (c.errorRuleId === 'phys-grav-gewicht-gleich') {
              expect(close(wrong, g.FG, 0.006), `${calc.form}: ${c.content}`).toBe(true)
              checked++
            }
          }
        }
    expect(checked).toBeGreaterThan(150)
  })

  it('Szenen sind möglich: Kugeln berühren sich nicht, keine Menschen oder Rover auf der Venus, Fallversuche nur ohne dichte Atmosphäre', () => {
    const DENSITY: Readonly<Record<string, number>> = { blei: 11340, stahlkugeln: 7850 }
    const radius = (m: number, rho: number) => ((3 * m) / (4 * Math.PI * rho)) ** (1 / 3)
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 200, kind)) {
          const note = calc.task.note!
          if (calc.form === 'gg:1:kraft' && DENSITY[calc.substance]) {
            const g = givens(note)
            expect(g.r, `${calc.substance}: ${note}`).toBeGreaterThan(radius(g.m1, DENSITY[calc.substance]) + radius(g.m2, DENSITY[calc.substance]) + 0.02)
          }
          if (/Venus/.test(note)) expect(note, calc.form).not.toMatch(/Astronautin|Rover|Kran|Seilwinde|Sportlerin|Schleuder|lässt eine|Kanister|Kiste/)
          if (/^gw:3:(fall|sprung|fallzeit)/.test(calc.form)) expect(note, calc.form).not.toMatch(/Venus|Titan/)
        }
  })

  it('Höhe für einen Bruchteil: h = r − R geht mit den gezeigten Zahlen auf', () => {
    for (const calc of calcs(3, 200, 'gravitationsgesetz')) {
      if (!calc.form.startsWith('gg:3:hoehe-faktor')) continue
      const [, , s3] = calc.task.steps
      const m = /h = r - R = ([\d{},]+)\\,\\mathrm\{km\} - ([\d{},]+)\\,\\mathrm\{km\} = ([\d{},]+)\\,\\mathrm\{km\}/.exec(s3.explanation.detailed)
      expect(m, s3.explanation.detailed).not.toBeNull()
      expect(Math.abs(num(m![1]) - num(m![2]) - num(m![3])), s3.explanation.detailed).toBeLessThanOrEqual(1)
    }
  })

  it('Antworten: genau eine richtig, keine doppelt, jede falsche mit einem Physik-Fehler, mindestens drei je Schritt', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 120, kind))
          for (const step of calc.task.steps) {
            expect(step.choices.length, `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(3)
            expect(step.choices.filter((c) => c.correct).length, `${calc.form} ${step.id}`).toBe(1)
            const contents = step.choices.map((c) => c.content)
            expect(new Set(contents).size, `${calc.form} ${step.id}`).toBe(contents.length)
            for (const c of step.choices.filter((x) => !x.correct)) expect(c.errorRuleId, `${calc.form} ${step.id}`).toMatch(/^phys-/)
          }
  })
})

// ---------------------------------------------------------------- Bilder

function labelBoxes(fig: ForceFigure) {
  const boxes: { id: string; at: { x: number; y: number }; half: { x: number; y: number } }[] = []
  for (const a of fig.arrows) boxes.push({ id: `Kraft ${a.id}`, at: a.label, half: labelHalf(a.tex) })
  for (const p of fig.props) {
    if (p.kind === 'span') boxes.push({ id: `Maß ${p.tex}`, at: spanGeometry(p).label, half: labelHalf(p.tex) })
    if (p.kind === 'text') boxes.push({ id: `Text ${p.tex}`, at: p.at, half: labelHalf(p.tex) })
    if (p.kind === 'sphere' && p.tex) boxes.push({ id: `Name ${p.tex}`, at: { x: p.center.x, y: p.center.y - p.r * 0.45 }, half: labelHalf(p.tex) })
  }
  return boxes
}

function expectFigure(fig: ForceFigure, context: string) {
  const { view } = fig
  const inside = (p: { x: number; y: number }) => p.x >= view.x - 0.5 && p.x <= view.x + view.w + 0.5 && p.y >= view.y - 0.5 && p.y <= view.y + view.h + 0.5
  for (const a of fig.arrows) expect(inside(a.from) && inside(tipOf(a)), `${context}: Pfeil ${a.id} im Ausschnitt`).toBe(true)
  const boxes = labelBoxes(fig)
  for (const [i, a] of boxes.entries())
    for (const b of boxes.slice(i + 1)) {
      const apart = Math.abs(a.at.x - b.at.x) >= a.half.x + b.half.x - 1 || Math.abs(a.at.y - b.at.y) >= a.half.y + b.half.y - 1
      expect(apart, `${context}: ${a.id} und ${b.id} überlappen`).toBe(true)
    }
}

const spheres = (fig: ForceFigure) => fig.props.filter((p): p is Extract<SceneProp, { kind: 'sphere' }> => p.kind === 'sphere')
const spanOf = (fig: ForceFigure, tex: string) => fig.props.find((p): p is Extract<SceneProp, { kind: 'span' }> => p.kind === 'span' && p.tex === tex)

describe('Gewicht und Gravitation: Bilder', () => {
  it('„Masse bleibt, Gewicht ändert sich“: Gewichtskraft senkrecht nach unten, Längen im Verhältnis der g-Werte, gleiche Masse', () => {
    let pairs = 0
    for (const level of LEVELS)
      for (const calc of calcs(level, 150, 'gewicht')) {
        const fig = calc.task.resultForces!
        expect(fig, calc.form).toBeDefined()
        expectFigure(fig, calc.form)
        for (const a of fig.arrows) expect(a.angle, `${calc.form} ${a.id}`).toBe(270)
        const boxes = fig.props.filter((p) => p.kind === 'box')
        expect(boxes.length, calc.form).toBe(fig.arrows.length)
        expect(new Set(boxes.map((b) => (b.kind === 'box' ? b.tex : ''))).size, `${calc.form}: dieselbe Masse`).toBe(1)
        const two = !calc.form.startsWith('gw:1:gewicht') && !calc.form.startsWith('gw:1:masse')
        expect(fig.arrows.length, calc.form).toBe(two ? 2 : 1)
        if (two) {
          // Erde links mit 9,81; rechts das g des anderen Orts (aus dem Text oder dem Ergebnis)
          const g = givens(calc.task.note!)
          const gx = Object.entries(g).find(([k]) => /^g[A-Z]/.test(k))?.[1]
          if (gx !== undefined && !calc.form.startsWith('gw:3:fall') && !calc.form.startsWith('gw:2:g-messen')) {
            const [earth, other] = fig.arrows
            if (Math.min(earth.length, other.length) > 6.5) expect(close(other.length / earth.length, gx / G_EARTH, 0.01), calc.form).toBe(true)
            pairs++
          }
        }
      }
    expect(pairs).toBeGreaterThan(100)
  })

  it('„Abstand der Mittelpunkte“: r von Mittelpunkt zu Mittelpunkt, h von der Oberfläche, Kräfte gleich lang und zueinander', () => {
    for (const level of LEVELS)
      for (const calc of calcs(level, 150, 'gravitationsgesetz')) {
        const fig = calc.task.resultForces!
        expect(fig, calc.form).toBeDefined()
        expectFigure(fig, calc.form)
        if (calc.form.startsWith('gg:3:planet-faktor')) continue
        const [A, B] = spheres(fig)
        expect(A && B, calc.form).toBeTruthy()
        const auf = calc.form.startsWith('gg:2:g-planet') || calc.form.startsWith('gg:3:masse-planet')
        if (auf) {
          // Körper auf der Oberfläche: berührt den Himmelskörper, Gewichtskraft zum Mittelpunkt
          expect(Math.abs(B.center.x - A.center.x - A.r - B.r), calc.form).toBeLessThan(1e-9)
          expect(fig.arrows.map((a) => a.angle), calc.form).toEqual([180])
          expect(spanOf(fig, 'R'), calc.form).toBeDefined()
          continue
        }
        const r = spanOf(fig, 'r')!
        expect(r.from, calc.form).toEqual(A.center)
        expect(r.to, calc.form).toEqual(B.center)
        const [fa, fb] = fig.arrows
        expect(fa.length, calc.form).toBe(fb.length)
        expect([fa.angle, fb.angle].sort(), calc.form).toEqual([0, 180])
        // beide Pfeile ragen aus ihrem Körper heraus und berühren sich nicht
        expect(fb.length, calc.form).toBeGreaterThan(A.r)
        expect(tipOf(fa).x - tipOf(fb).x, calc.form).toBeGreaterThan(10)
        if (calc.form.startsWith('gg:2:hoehe') || calc.form.startsWith('gg:3:hoehe-faktor')) {
          const h = spanOf(fig, 'h')!
          expect(h.from.x, `${calc.form}: h beginnt an der Oberfläche`).toBe(A.center.x + A.r)
          expect(h.to, calc.form).toEqual(B.center)
        }
        if (calc.form.startsWith('gg:1:oberflaeche')) {
          const d = spanOf(fig, 'd')!
          expect(d.from.x, calc.form).toBe(A.center.x + A.r)
          expect(d.to.x, calc.form).toBe(B.center.x - B.r)
        }
      }
  })

  it('Bild im Schritt: Abstand erst nach der Wahl des Abstands (sonst verriete es die Antwort), Formel und Zusammenhang mit Bild', () => {
    for (const level of LEVELS)
      for (const calc of calcs(level, 80, 'gravitationsgesetz')) {
        const abstand = calc.task.steps.find((s) => s.id === 'abstand' && s.choices.some((c) => c.content.includes('R + h') || c.content.includes('+ d +')))
        if (abstand) expect(abstand.forces, calc.form).toBeUndefined()
      }
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

const ruleIdsOf = (steps: readonly GuidedStep[]) => steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : [])))
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-grav-'))
const ERRORS = [...new Set(GRAVITATION_GENERATORS.flatMap((g) => g.errors))]

describe('Gewicht und Gravitation: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-grav-') || id.startsWith('phys-kb-') || KRAEFTE_BORROWED.includes(id), `${id} gehört nicht zu „Kräfte“`).toBe(true)
    }
    for (const rule of OWN) {
      expect(rule.course).toBe(COURSE)
      expect(ERRORS, rule.id).toContain(rule.id)
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
    }
  })

  it('Texte: Aufgabe endet mit einer Frage, Schritte, Antworten und Erklärungen lesbar', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 80, kind)) {
          const task = calc.task
          expectRenderable(task.note!, calc.form)
          expect(task.note!.trim().endsWith('?'), calc.form).toBe(true)
          expect(task.note!, calc.form).not.toMatch(/ {2}|\( |der Mars gilt/)
          if (task.resultNote) expectRenderable(task.resultNote, calc.form)
          for (const s of task.steps) {
            expectRenderable(s.question, `${calc.form} ${s.id}`)
            expectRenderable(s.hint, `${calc.form} ${s.id}`)
            expectRenderable(s.explanation.detailed, `${calc.form} ${s.id}`)
            for (const c of s.choices) {
              expectRenderable(c.content, `${calc.form} ${s.id}`)
              if (!c.correct) expectRenderable(c.whyWrong!.detailed, `${calc.form} ${s.id} ${c.errorRuleId}`)
            }
          }
        }
  })

  it('Fehler je Stufe: jeder Fehler der Liste einer Stufe kommt in dieser Stufe vor', () => {
    for (const level of LEVELS) {
      const seen = new Set<string>()
      for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
      for (const g of GRAVITATION_GENERATORS) for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `Stufe ${level}: ${r}`).toBe(true)
    }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht, in jeder Stufe seiner Liste', () => {
    for (const rule of ERRORS) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`grav-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const g of GRAVITATION_GENERATORS)
      for (const level of LEVELS)
        for (const rule of LEVEL_RULES[g.kind][level])
          for (let i = 0; i < 8; i++) {
            const calc = g.generate(level, createRng(`grav-fokus:${g.kind}:${level}:${rule}:${i}`), { level, seed: 0 }, rule)
            expect(calc, `${g.kind} ${level} ${rule}`).not.toBeNull()
            expect(ruleIdsOf(calc!.task.steps), `${g.kind} ${level} ${rule}`).toContain(rule)
          }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-masse-gewicht', 'phys-gewicht-orte', 'phys-gravitationsgesetz', 'phys-ortsfaktor', 'phys-gravitation-faktor']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc, `${id} ${e.phys.sub}`).not.toBeNull()
        expect(calc.form.split(':')[2], id).toBe(e.phys.sub)
        expect(calc.task.cards, id).toContain(id)
        expect(calc.task.resultForces, id).toBeDefined()
      }
    }
  })

  it('frei: alle Aufgaben des Bausteins gibt es frei, mit Zahl und Einheit', () => {
    const engine = physCourseEngine(COURSE, () => 0.5)
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (let i = 0, n = 0; n < 15 && i < 4000; i++) {
          const ref = refAt(level, i)
          if (kindOf(ref) !== kind) continue
          expect(engine.hasFreeTask(ref), `${kind} ${level}`).toBe(true)
          const free = engine.prepareFree(ref)
          expect(free.quantity, `${kind} ${level}`).toBeDefined()
          n++
        }
  })
})

// ---------------------------------------------------------------- Abwechslung, Katalog, Fragen

describe('Gewicht und Gravitation: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'gravitation'
  it.each(LEVELS)('Stufe %i: viele Formen, keine zu häufig', (level) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 8000; i++) {
      const ref = { level, seed: GENERATED_MIN + ((i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (ofPart(ref)) forms.push(calcForm(PHYS_CALCS.generatedCalc(COURSE, ref)!))
    }
    const { distinct } = varietyStats(forms.slice(0, 200))
    const { maxShare } = varietyStats(forms)
    expect(distinct, `${distinct} Formen`).toBeGreaterThanOrEqual(65)
    expect(maxShare).toBeLessThanOrEqual(0.05)
  })

  it('Katalog: Baustein in allen drei Stufen, angekreuzt allein spielbar', () => {
    const { course } = courseById(COURSE)!
    expect(course.parts!.find((p) => p.id === 'gravitation')!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-gravitation')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['gravitation']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('gravitation')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('gravitation')
      }
  })

  it('Fragen: Nummern 41 bis 50 je Stufe, mindestens zwei je Stufe, Texte lesbar, Denkfehler auf Karten mit Erklärung', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'gravitation')
    for (const q of own) {
      expect(q.no % 100, q.id).toBeGreaterThanOrEqual(41)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(50)
      expect(Math.floor(q.no / 100), q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(2)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const id of ['phys-mis-masse-ort', 'phys-mis-gewicht-fest', 'phys-mis-all-schwerelos', 'phys-mis-abstand-linear', 'phys-mis-abstand-oberflaeche', 'phys-mis-g-masse']) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
    }
  })
})
