import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratDiv, ratMul, ratToNumber } from '../../rational.ts'
import { EFFECT_NAMES, type EffectId, LAYER_EFFECTS, LAYER_SHARE, type LayerEffect, flipped, layerCount, layerFor, layerRange, limitLength, printTime, shareOf, tolerance } from '../additive.ts'
import { slopeId, slopePlayId, stackId } from '../amFigures.ts'
import { numberTex, withUnit } from '../format.ts'
import { amountStep, complete, equals, showsFocus } from './kostenShared.ts'
import { countStep } from './montageShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Schichten, Druckzeit und Toleranz (M15 Schritt 9, Vorlesung UF 72–76, FGK 154, 177, Stoff docs/konstruktion/konstruktion-teil2.md):
// - ad-schichtzahl (frei): Anzahl der Schichten vorwärts und rückwärts
// - ad-druckzeit (frei): Zeit bei anderer Schichtdicke, Schichtdicke zu einer Zeit
// - ad-duese (frei): erlaubte Schichtdicken einer Düse
// - ad-toleranz (frei): Anteil und Mindestwert, Spiel zwischen zwei Teilen
// - ad-treppe: Was ändern dünnere oder dickere Schichten? Ohne Zahlen

const PART = 'schichten'
export const [SCHICHTEN, TOLERANZ] = ['kon-druck-schichten', 'kon-druck-toleranz']
const mm = (x: number | Rational, digits = 3) => withUnit(typeof x === 'number' ? x : ratToNumber(x), 'mm', digits)
const min = (x: number | Rational, digits = 1) => withUnit(typeof x === 'number' ? x : ratToNumber(x), 'min', digits)
const tex = (x: number | Rational, digits = 3) => numberTex(typeof x === 'number' ? x : ratToNumber(x), digits)

export const LAYER_PARTS = ['Eine Hülse', 'Ein Klotz zum Unterlegen', 'Ein Gehäuse', 'Ein Drehknopf', 'Eine Vase', 'Ein Rahmen', 'Ein Lagerbock', 'Eine Dose', 'Ein Modellhaus', 'Ein Ständer'] as const
export const LAYERS = [0.1, 0.12, 0.15, 0.2, 0.24, 0.25, 0.28, 0.3] as const
export type LayerCase = { readonly height: number; readonly width: number; readonly layer: number }
// Höhe als ganzes Vielfaches der Schichtdicke in ganzen Millimetern
export function drawLayer(rng: Rng): LayerCase | null {
  const layer = rng.pick(LAYERS)
  const height = rng.int(12, 90)
  const width = rng.int(20, 120)
  return Number.isInteger(ratToNumber(layerCount(height, layer))) && Math.abs(width / height - 1) > 0.15 ? { height, width, layer } : null
}

// ---------------------------------------------------------------- Anzahl der Schichten

export function countLayersStep(rng: Rng, c: LayerCase, nozzle: number, focus?: string, figure = true): GuidedStep | null {
  const n = ratToNumber(layerCount(c.height, c.layer))
  const wrong = (rule: string, x: Rational) => ({ rule, value: ratToNumber(x) })
  const slip = c.height / (c.layer * 10)
  return countStep(rng, {
    id: 'ad-schichtzahl', title: 'Anzahl der Schichten', question: `Wie viele Schichten von ${mm(c.layer)} braucht das Teil?`, ...(figure ? { figure: stackId(c.height, c.layer) } : {}), correct: n, plain: 'Schichten',
    wrongs: rng.shuffle([
      wrong('kon-schichtzahl-duese', layerCount(c.height, nozzle)),
      wrong('kon-schichtzahl-breite', layerCount(c.width, c.layer)),
      { rule: 'kon-schichtzahl-komma', value: slip },
      { rule: 'kon-schichtzahl-mal', value: ratToNumber(ratMul(rat(Math.round(c.height * 100), 100), rat(Math.round(c.layer * 100), 100))) },
    ].map((w) => ({ ...w, value: Math.round(w.value) }))),
    hint: 'Wie oft passt eine Schicht in die Höhe des Teils?',
    explanation: ex(`Höhe durch Schichtdicke: $\\frac{${c.height}}{${tex(c.layer)}} = ${n}$ Schichten.`, `$\\frac{${c.height}}{${tex(c.layer)}} = ${n}$`),
    cards: [SCHICHTEN],
  }, focus)
}
// zurück: Höhe aus Anzahl und Dicke, Dicke aus Höhe und Anzahl
export function heightStep(rng: Rng, c: LayerCase, focus?: string): GuidedStep | null {
  const n = layerCount(c.height, c.layer)
  return amountStep(rng, {
    id: 'ad-hoehe', title: 'Höhe', question: `Nach ${`$${tex(n)}$`} Schichten von ${mm(c.layer)} ist das Teil fertig. Wie hoch ist es?`, correct: rat(c.height), unit: 'mm',
    wrongs: [
      { rule: 'kon-schichtzahl-komma', value: rat(c.height, 10) },
      { rule: 'kon-schichtzahl-umgekehrt', value: ratDiv(n, rat(Math.round(c.layer * 100), 100)), why: ex('Hier ist geteilt statt malgenommen. Jede Schicht bringt ihre eigene Dicke zur Höhe dazu.', 'Jede Schicht bringt ihre Dicke zur Höhe dazu.') },
      { rule: 'kon-schichtzahl-komma', value: rat(c.height * 10), why: ex('Prüf das Komma: So hoch wäre das Teil erst mit zehnmal so dicken Schichten.', 'Prüf das Komma.') },
      { rule: 'kon-schichtzahl-breite', value: rat(c.width), why: ex('Das ist die Breite aus der Angabe. Gefragt ist, wie weit die Schichten übereinander reichen.', 'Das ist die Breite aus der Angabe.') },
    ],
    hint: 'Jede Schicht macht das Teil um ihre eigene Dicke höher.',
    explanation: ex(`Anzahl mal Dicke: $${tex(n)} \\cdot ${tex(c.layer)} = ${c.height}\\,\\text{mm}$.`, `$${tex(n)} \\cdot ${tex(c.layer)} = ${c.height}\\,\\text{mm}$`),
    cards: [SCHICHTEN],
  }, focus)
}
export function thicknessStep(rng: Rng, c: LayerCase, focus?: string): GuidedStep | null {
  const n = layerCount(c.height, c.layer)
  const right = rat(Math.round(c.layer * 100), 100)
  return amountStep(rng, {
    id: 'ad-dicke', title: 'Schichtdicke', question: `Das Teil ist ${mm(c.height)} hoch, der Drucker zeigt $${tex(n)}$ Schichten an. Wie dick ist eine Schicht?`, correct: right, unit: 'mm', show: (r) => mm(r),
    wrongs: [
      { rule: 'kon-schichtzahl-umgekehrt', value: ratDiv(n, rat(c.height)), why: ex('Hier stehen die beiden Zahlen im Bruch vertauscht. So dick kann eine einzelne Schicht nicht sein.', 'Zähler und Nenner sind vertauscht.') },
      { rule: 'kon-schichtzahl-komma', value: ratMul(right, rat(10)), why: ex('Prüf das Komma: Mit dieser Dicke wäre das Teil zehnmal so hoch.', 'So wäre das Teil zehnmal so hoch.') },
      { rule: 'kon-schichtzahl-breite', value: ratDiv(rat(c.width), n) },
      { rule: 'kon-schichtzahl-komma', value: ratDiv(right, rat(10)), why: ex('Prüf das Komma: Mit dieser Dicke wäre das Teil nur ein Zehntel so hoch.', 'So wäre das Teil nur ein Zehntel so hoch.') },
    ],
    hint: 'Die ganze Höhe verteilt sich gleichmäßig auf alle Schichten.',
    explanation: ex(`Höhe durch Anzahl: $\\frac{${c.height}}{${tex(n)}} = ${tex(right)}\\,\\text{mm}$.`, `$\\frac{${c.height}}{${tex(n)}} = ${tex(right)}\\,\\text{mm}$`),
    cards: [SCHICHTEN],
  }, focus)
}

const schichtzahl: KonGenerator = {
  kind: 'ad-schichtzahl',
  part: PART,
  weights: { 1: 1, 2: 0.7 },
  free: true,
  errors: ['kon-schichtzahl-mal', 'kon-schichtzahl-komma', 'kon-schichtzahl-duese', 'kon-schichtzahl-breite', 'kon-schichtzahl-umgekehrt', 'kon-mis-ad-schnell', 'kon-mis-ad-stufen', 'kon-mis-ad-schicht', 'kon-mis-ad-fertig'],
  generate(level, rng, ref, focus) {
    const c = drawLayer(rng)
    if (!c) return null
    const part = rng.pick(LAYER_PARTS)
    const back = rng.chance(0.5)
    const [a, b, d] = rng.shuffle(LAYER_EFFECTS)
    const thinner = rng.chance(0.5)
    const steps = level === 1 ? [countLayersStep(rng, c, 0.4, focus), effectStep([a, b, d], thinner)] : [back ? heightStep(rng, c, focus) : thicknessStep(rng, c, focus), whyLayerStep(rng, rng.pick(LAYER_WHYS), focus)]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref, instruction: 'Schichten zählen',
        situation: level === 1 ? `${part} steht $${c.height}\\,\\text{mm}$ hoch auf dem Druckbett und ist $${c.width}\\,\\text{mm}$ breit. Die Düse hat ${mm(0.4)} Durchmesser.` : `${part} wird gedruckt. In der Breite misst das Teil ${mm(c.width)}.`,
        steps, cards: [SCHICHTEN], resultQuestion: 'Zusammen:', resultText: `$${tex(layerCount(c.height, c.layer))} \\cdot ${tex(c.layer)} = ${c.height}\\,\\text{mm}$`, resultFigure: stackId(c.height, c.layer),
      },
      form: `ad-schichtzahl:${level}:${level === 1 ? [a, b, d].map((x) => x.id).sort().join('-') : `${back ? 'hoehe' : 'dicke'}:${steps[1].question.slice(0, 20)}`}:${LAYER_PARTS.indexOf(part) % 3}`,
      substance: `ad-schichtzahl-${LAYER_PARTS.indexOf(part)}`,
    }
  },
}

// ---------------------------------------------------------------- Druckzeit

export type TimeCase = { readonly t0: number; readonly h0: number; readonly h: number }
const timeFormula = (c: TimeCase) => { const t = printTime(c.t0, c.h0, c.h); return `${c.t0} \\cdot \\frac{${tex(c.h0)}}{${tex(c.h)}} ${t.d === 1n || Number.isInteger(ratToNumber(t) * 10) ? '=' : '\\approx'} ${tex(t, 1)}\\,\\text{min}` }
export function timeStep(rng: Rng, c: TimeCase, focus?: string, spec: Partial<Pick<GuidedStep, 'id' | 'title' | 'question' | 'figure'>> = {}): GuidedStep | null {
  const ratio = rat(Math.round(c.h0 * 1000), Math.round(c.h * 1000))
  const change = rat(Math.round((c.h0 - c.h) * 1000), Math.round(c.h0 * 1000))
  return amountStep(rng, {
    id: 'ad-zeit', title: 'Druckzeit', question: `Wie lange dauert derselbe Druck mit Schichten von ${mm(c.h)}?`, correct: printTime(c.t0, c.h0, c.h), unit: 'min', show: (r) => min(r),
    wrongs: rng.shuffle([
      { rule: 'kon-druckzeit', value: ratDiv(rat(c.t0), ratio) },
      { rule: 'kon-druckzeit-gleich', value: rat(c.t0) },
      { rule: 'kon-druckzeit-aufschlag', value: ratMul(rat(c.t0), rat(change.d + change.n, change.d)) },
      { rule: 'kon-druckzeit-quadrat', value: ratMul(rat(c.t0), ratMul(ratio, ratio)) },
    ]),
    hint: 'Werden es mehr oder weniger Schichten? Überleg zuerst ohne Zahlen, ob die Zeit steigt oder sinkt.',
    explanation: ex(`Das Teil bleibt gleich hoch, die Zahl der Schichten ändert sich im umgekehrten Verhältnis zur Dicke: $${timeFormula(c)}$.`, `$${timeFormula(c)}$`),
    cards: [SCHICHTEN],
    ...spec,
  }, focus)
}
// dünnste Schicht, mit der der Druck in der Zeit t fertig wird
export function budgetStep(rng: Rng, c: TimeCase, t: number, focus?: string): GuidedStep | null {
  const exact = layerFor(c.t0, c.h0, t)
  // „mindestens“: aufrunden, mit der abgerundeten Dicke dauerte der Druck zu lange
  const h = rat(Math.ceil(ratToNumber(exact) * 1000 - 1e-6), 1000)
  const whole = ratToNumber(h) === ratToNumber(exact)
  const formula = `$${tex(c.h0)} \\cdot \\frac{${c.t0}}{${t}} ${whole ? `= ${tex(h)}\\,\\text{mm}$` : `\\approx ${tex(exact, 4)}$, aufgerundet $${tex(h)}\\,\\text{mm}$`}`
  return amountStep(rng, {
    id: 'ad-budget', title: 'Schichtdicke zur Zeit', question: `Der Druck darf höchstens ${min(t)} dauern. Wie dick müssen die Schichten mindestens sein?`, correct: h, unit: 'mm', show: (r) => mm(r),
    wrongs: [
      { rule: 'kon-druckzeit', value: ratDiv(ratMul(rat(Math.round(c.h0 * 1000), 1000), rat(t)), rat(c.t0)) },
      { rule: 'kon-druckzeit-gleich', value: rat(Math.round(c.h0 * 1000), 1000), why: ex('Mit dieser Schicht dauert der Druck so lange wie bisher. Er soll aber eine andere Zeit brauchen.', 'So dauert der Druck wie bisher.') },
      { rule: 'kon-druckzeit-quadrat', value: ratMul(exact, rat(c.t0, t)) },
      { rule: 'kon-druckzeit-aufschlag', value: ratMul(rat(Math.round(c.h0 * 1000), 1000), rat(2 * c.t0 - t, c.t0)) },
    ],
    hint: 'Soll es schneller gehen, dürfen es nur weniger Schichten sein.',
    explanation: ex(`Kürzere Zeit heißt weniger, also dickere Schichten: ${formula}.`, formula),
    cards: [SCHICHTEN],
  }, focus)
}

export const NOZZLES = [0.25, 0.3, 0.4, 0.5, 0.6, 0.8] as const
export const RULE_TEXT = `Faustregel: Eine Schicht ist mindestens $${LAYER_SHARE.min * 100}\\,\\%$ und höchstens $${LAYER_SHARE.max * 100}\\,\\%$ so dick, wie die Düse breit ist.`
export function edgeStep(rng: Rng, nozzle: number, side: 'min' | 'max', focus?: string): GuidedStep | null {
  const share = rat(Math.round(LAYER_SHARE[side] * 100), 100)
  const other = rat(Math.round(LAYER_SHARE[side === 'min' ? 'max' : 'min'] * 100), 100)
  const d = rat(Math.round(nozzle * 100), 100)
  const correct = layerRange(nozzle)[side]
  // tex zeigt höchstens drei Stellen (0,75 · 0,25 = 0,1875)
  const sign = Number.isInteger(Math.round(ratToNumber(correct) * 1e7) / 1e4) ? '=' : '\\approx'
  return amountStep(rng, {
    id: `ad-schicht-${side}`, title: side === 'max' ? 'Dickste Schicht' : 'Dünnste Schicht', question: side === 'max' ? `Wie dick darf eine Schicht mit der Düse von ${mm(nozzle)} höchstens sein?` : `Wie dick muss eine Schicht mit der Düse von ${mm(nozzle)} mindestens sein?`, correct, unit: 'mm', show: (r) => mm(r),
    wrongs: [
      { rule: 'kon-duese-vertauscht', value: ratMul(other, d) },
      { rule: 'kon-duese-ganz', value: d },
      ...rng.shuffle([{ rule: 'kon-duese-geteilt', value: ratDiv(d, share) }, { rule: 'kon-duese-abzug', value: ratMul(rat(share.d - share.n, share.d), d) }]),
    ],
    hint: 'Nimm den passenden Anteil vom Durchmesser der Düse.',
    explanation: ex(`$${LAYER_SHARE[side] * 100}\\,\\%$ von ${mm(nozzle)}: $${tex(share)} \\cdot ${tex(nozzle)} ${sign} ${tex(correct)}\\,\\text{mm}$.`, `$${tex(share)} \\cdot ${tex(nozzle)} ${sign} ${tex(correct)}\\,\\text{mm}$`),
    cards: [SCHICHTEN],
  }, focus)
}
// Welche Schichtdicke passt zur Düse? Drei liegen klar außerhalb
export function fittingStep(rng: Rng, nozzle: number, focus?: string): GuidedStep | null {
  const { min: low, max: high } = { min: LAYER_SHARE.min * nozzle, max: LAYER_SHARE.max * nozzle }
  const round = (x: number) => Math.round(x * 100) / 100
  const right = round(nozzle * rng.pick([0.4, 0.5, 0.6]))
  const thick = [round(nozzle * 0.9), nozzle, round(nozzle * 1.25)]
  const thin = round(nozzle * 0.1)
  if (new Set([right, ...thick, thin]).size < 5 || thin < 0.02 || right <= low || right >= high) return null
  const over = ex('Der Strang würde kaum auf die Schicht darunter gedrückt und haftet schlecht. Vergleiche mit der oberen Grenze.', 'Diese Schicht liegt über der oberen Grenze.')
  const wrong: KonWrong[] = [
    { content: mm(thick[1]), mis: 'kon-duese-ganz' },
    { content: mm(thin), mis: 'kon-duese-vertauscht', why: ex('Diese Schicht liegt unter der unteren Grenze. So dünn lässt sich der Strang kaum gleichmäßig auftragen.', 'Diese Schicht liegt unter der unteren Grenze.') },
    { content: mm(rng.chance(0.5) ? thick[0] : thick[2]), mis: 'kon-duese-geteilt', why: over },
  ]
  return {
    id: 'ad-schicht-passt', title: 'Passende Schicht', question: `Welche Schichtdicke passt zu einer Düse von ${mm(nozzle)}?`,
    choices: konChoices(rng, { content: mm(right) }, wrong, focus),
    hint: 'Rechne beide Grenzen aus und vergleiche.',
    explanation: ex(`Erlaubt sind ${mm(layerRange(nozzle).min)} bis ${mm(layerRange(nozzle).max)}. Dazwischen liegt nur ${mm(right)}.`, `Erlaubt sind ${mm(layerRange(nozzle).min)} bis ${mm(layerRange(nozzle).max)}.`),
    cards: [SCHICHTEN],
  }
}

const DOUBLES = [[0.1, 0.2], [0.12, 0.24], [0.15, 0.3]] as const
const druckzeit: KonGenerator = {
  kind: 'ad-druckzeit',
  part: PART,
  weights: { 1: 0.8, 2: 1, 3: 1.4 },
  free: true,
  errors: ['kon-druckzeit', 'kon-druckzeit-gleich', 'kon-druckzeit-aufschlag', 'kon-druckzeit-quadrat', 'kon-duese-vertauscht', 'kon-duese-geteilt', 'kon-duese-ganz', 'kon-duese-abzug', 'kon-mis-ad-schnell', 'kon-mis-ad-stufen', 'kon-mis-ad-schicht', 'kon-mis-ad-fertig'],
  generate(level, rng, ref, focus) {
    const part = rng.pick(LAYER_PARTS)
    const t0 = 5 * rng.int(6, 60)
    // Stufe 1: nur halb oder doppelt so dick
    const [h0, h] = level === 1 ? rng.shuffle(rng.pick(DOUBLES)) : [rng.pick([0.1, 0.15, 0.2, 0.24, 0.3]), rng.pick(LAYERS)]
    if (h === h0 || Math.max(h / h0, h0 / h) > 3) return null
    const time: TimeCase = { t0, h0, h }
    const base = `${part} wird mit Schichten von ${mm(h0)} in ${min(t0)} gedruckt.`
    if (level === 3) {
      // Zeitvorgabe, dann Grenze der Düse und Urteil
      const nozzle = rng.pick([0.3, 0.4, 0.5, 0.6])
      const max = LAYER_SHARE.max * nozzle
      const t = 5 * Math.round((t0 * rng.pick([0.4, 0.5, 0.6, 0.65, 0.75, 0.8])) / 5)
      const need = ratToNumber(layerFor(t0, h0, t))
      if (h0 >= max || h0 <= LAYER_SHARE.min * nozzle || Math.abs(need / max - 1) < 0.05 || need > 1) return null
      const steps = [budgetStep(rng, time, t, focus), edgeStep(rng, nozzle, 'max', focus), verdictStep(rng, need <= max, focus)]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Schneller drucken', situation: `${base} Die Düse hat ${mm(nozzle)} Durchmesser. ${RULE_TEXT}`, steps, cards: [SCHICHTEN], resultQuestion: 'Ergebnis:', resultText: `Nötig sind mindestens ${mm(Math.ceil(need * 1000 - 1e-6) / 1000)}, erlaubt sind höchstens ${mm(layerRange(nozzle).max)}: ${need <= max ? 'Das geht.' : 'Das geht mit dieser Düse nicht.'}`, resultFigure: slopePlayId() },
        form: `ad-druckzeit:3:${need <= max ? 'geht' : 'zu-dick'}:${LAYER_PARTS.indexOf(part)}:${nozzle}`,
        substance: `ad-druckzeit-${need <= max}`,
      }
    }
    const [a, b, d] = rng.shuffle(LAYER_EFFECTS.filter((e) => e.id !== 'zeit'))
    const steps = level === 1 ? [timeStep(rng, time, focus, { figure: slopeId(h0, h) }), effectStep([a, b, d], h < h0)] : [timeStep(rng, time, focus), whyLayerStep(rng, rng.pick(LAYER_WHYS), focus)]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Druckzeit bei anderer Schichtdicke', situation: base, steps, cards: [SCHICHTEN], resultQuestion: 'Neue Druckzeit:', resultText: `$${timeFormula(time)}$`, resultFigure: slopePlayId() },
      form: `ad-druckzeit:${level}:${h < h0 ? 'duenner' : 'dicker'}:${level === 1 ? [a, b, d].map((x) => x.id).sort().join('-') : `${LAYER_PARTS.indexOf(part)}:${steps[1].question.slice(0, 20)}`}`,
      substance: `ad-druckzeit-${LAYER_PARTS.indexOf(part)}`,
    }
  },
}
export function verdictStep(rng: Rng, fits: boolean, focus?: string): GuidedStep {
  const say = {
    ja: 'Ja, die nötige Schicht liegt unter der Grenze, nur die Stufen werden gröber',
    nein: 'Nein, die nötige Schicht wäre dicker, als diese Düse sie gut drucken kann',
    immer: 'Ja, die Schichtdicke darf man ganz frei wählen, sie hängt nicht von der Düse ab',
    duenn: 'Ja, man nimmt einfach dünnere Schichten, dann geht es auch schneller',
  }
  const wrong: KonWrong[] = [
    { content: fits ? say.nein : say.ja, mis: 'kon-mis-ad-schicht', why: ex('Vergleiche deine beiden Ergebnisse noch einmal: Welche Schichtdicke ist nötig, und welche ist höchstens erlaubt?', 'Vergleiche nötig und erlaubt.') },
    { content: say.immer, mis: 'kon-duese-ganz' },
    { content: say.duenn, mis: 'kon-mis-ad-schnell' },
  ]
  return {
    id: 'ad-urteil', title: 'Geht das?', question: 'Ist der Druck mit dieser Düse in der Zeit zu schaffen?',
    choices: konChoices(rng, { content: fits ? say.ja : say.nein }, wrong, focus),
    hint: 'Vergleiche die nötige Schichtdicke mit der dicksten erlaubten.',
    explanation: fits ? ex('Die nötige Schichtdicke ist kleiner als die größte erlaubte. Der Preis dafür sind höhere Stufen an schrägen Flächen.', 'Nötig ist weniger, als erlaubt ist.') : ex('Die nötige Schichtdicke ist größer als die größte erlaubte. Der Strang würde schlecht haften. Es hilft eine größere Düse oder mehr Zeit.', 'Nötig ist mehr, als erlaubt ist.'),
    cards: [SCHICHTEN],
  }
}

const duese: KonGenerator = {
  kind: 'ad-duese',
  part: PART,
  weights: { 1: 0.6, 2: 0.6 },
  free: true,
  errors: ['kon-duese-ganz', 'kon-duese-vertauscht', 'kon-duese-geteilt', 'kon-duese-abzug', 'kon-mis-ad-schnell', 'kon-mis-ad-stufen', 'kon-mis-ad-schicht', 'kon-mis-ad-fertig'],
  generate(level, rng, ref, focus) {
    const nozzle = rng.pick(NOZZLES)
    const part = rng.pick(LAYER_PARTS)
    const why = rng.pick(LAYER_WHYS)
    const first = rng.chance(0.5) ? 'max' : 'min'
    const steps = level === 1 ? [edgeStep(rng, nozzle, first, focus), fittingStep(rng, nozzle, focus)] : [edgeStep(rng, nozzle, 'min', focus), edgeStep(rng, nozzle, 'max', focus), whyLayerStep(rng, why, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Schichtdicke und Düse', situation: `${part} soll mit einer Düse von ${mm(nozzle)} gedruckt werden. ${RULE_TEXT}`, steps, cards: [SCHICHTEN], resultQuestion: 'Erlaubt sind:', resultText: `${mm(layerRange(nozzle).min)} bis ${mm(layerRange(nozzle).max)}` },
      form: `ad-duese:${level}:${LAYER_PARTS.indexOf(part)}:${level === 1 ? first : why.id}`,
      substance: `ad-duese-${nozzle}`,
    }
  },
}

// ---------------------------------------------------------------- Toleranz

export type TolCase = { readonly percent: number; readonly least: number; readonly length: number }
export const PRINTERS: readonly { readonly name: string; readonly percent: number; readonly least: number }[] = [
  { name: 'Drucker A', percent: 0.5, least: 0.3 }, { name: 'Drucker B', percent: 0.3, least: 0.3 }, { name: 'Drucker C', percent: 0.2, least: 0.2 },
  { name: 'Drucker D', percent: 0.5, least: 0.5 }, { name: 'Drucker E', percent: 0.4, least: 0.2 }, { name: 'Drucker F', percent: 0.15, least: 0.1 },
]
export const tolText = (c: Pick<TolCase, 'percent' | 'least'>, name: string) => `${name} hält eine Toleranz von $\\pm${tex(c.percent)}\\,\\%$ der Länge ein, mindestens aber $\\pm${tex(c.least)}\\,\\text{mm}$.`
const shareTex = (c: TolCase) => `\\frac{${tex(c.percent)}}{100} \\cdot ${tex(c.length)} = ${tex(shareOf(c.percent, c.length))}\\,\\text{mm}`
export function toleranceStep(rng: Rng, c: TolCase, focus?: string, spec: Partial<Pick<GuidedStep, 'id' | 'title' | 'question'>> = {}): GuidedStep | null {
  const share = shareOf(c.percent, c.length)
  const least = rat(Math.round(c.least * 100), 100)
  const right = tolerance(c.percent, c.least, c.length)
  const large = ratToNumber(share) > c.least
  return amountStep(rng, {
    id: 'ad-toleranz', title: 'Toleranz', question: `Wie weit kann das Maß ${mm(c.length)} nach oben oder unten abweichen?`, correct: right, unit: 'mm', show: (r) => mm(r),
    wrongs: rng.shuffle([
      large ? { rule: 'kon-toleranz-immer', value: least } : { rule: 'kon-toleranz-mindest', value: share },
      { rule: 'kon-toleranz-summe', value: rat(share.n * least.d + least.n * share.d, share.d * least.d) },
      { rule: 'kon-toleranz-prozent', value: ratMul(share, rat(10)) },
    ]),
    hint: 'Rechne den Anteil aus und vergleiche ihn mit dem Mindestwert. Der größere von beiden gilt.',
    explanation: ex(`Der Anteil ergibt $${shareTex(c)}$. Das ist ${large ? 'mehr' : 'weniger'} als der Mindestwert ${mm(c.least)}, also gilt ${large ? 'der Anteil' : 'der Mindestwert'}.`, `$${shareTex(c)}$, ${large ? 'mehr' : 'weniger'} als ${mm(c.least)}.`),
    cards: [TOLERANZ],
    ...spec,
  }, focus)
}
export function limitLengthStep(rng: Rng, p: Pick<TolCase, 'percent' | 'least'>, focus?: string): GuidedStep | null {
  const [a, b] = [rat(Math.round(p.percent * 100), 100), rat(Math.round(p.least * 100), 100)]
  const right = limitLength(p.percent, p.least)
  return amountStep(rng, {
    id: 'ad-grenzlaenge', title: 'Ab welcher Länge?', question: 'Bis zu welcher Länge gilt der Mindestwert, bevor der Anteil größer wird?', correct: right, unit: 'mm',
    wrongs: [
      { rule: 'kon-toleranz-grenze-hundert', value: ratDiv(b, a) },
      { rule: 'kon-toleranz-grenze-umgekehrt', value: ratMul(ratDiv(a, b), rat(100)) },
      { rule: 'kon-toleranz-grenze-mal', value: ratMul(ratMul(a, b), rat(100)) },
      { rule: 'kon-toleranz-prozent', value: ratMul(right, rat(1, 10)) },
    ],
    hint: 'An der Grenze ergibt der Anteil genau den Mindestwert.',
    explanation: ex(`An der Grenze ist der Anteil genau so groß wie der Mindestwert: $L = \\frac{${tex(p.least)}}{${tex(p.percent)}} \\cdot 100 ${equals(right)} ${tex(right, 1)}\\,\\text{mm}$.`, `$\\frac{${tex(p.least)}}{${tex(p.percent)}} \\cdot 100 ${equals(right)} ${tex(right, 1)}\\,\\text{mm}$`),
    cards: [TOLERANZ],
  }, focus)
}
export function playStep(rng: Rng, t: Rational, focus?: string): GuidedStep | null {
  const spiel = ratMul(t, rat(2))
  return amountStep(rng, {
    id: 'ad-spiel', title: 'Spiel', question: 'Zapfen und Loch haben dasselbe Nennmaß und werden beide so gedruckt. Wie viel kleiner als das Loch muss man den Zapfen mindestens zeichnen, damit er sicher hineinpasst?', correct: spiel, unit: 'mm', show: (r) => mm(r),
    wrongs: [
      { rule: 'kon-spiel-eins', value: t },
      { rule: 'kon-spiel-doppelt', value: ratMul(t, rat(4)) },
      { rule: 'kon-spiel-halb', value: ratMul(t, rat(1, 2)) },
    ],
    hint: 'Ungünstigster Fall: Der Zapfen gerät so groß wie möglich und das Loch so klein wie möglich.',
    explanation: ex(`Der Zapfen kann um ${mm(t)} zu groß werden und das Loch um ${mm(t)} zu klein: $${tex(t)} + ${tex(t)} = ${tex(spiel)}\\,\\text{mm}$.`, `$${tex(t)} + ${tex(t)} = ${tex(spiel)}\\,\\text{mm}$`),
    cards: [TOLERANZ],
  }, focus)
}
const TOL_PARTS = ['ein Deckel', 'eine Schiene', 'ein Gehäuse', 'ein Halter', 'eine Platte', 'ein Griff', 'ein Rahmen', 'eine Hülse'] as const
const toleranz: KonGenerator = {
  kind: 'ad-toleranz',
  part: PART,
  weights: { 2: 1, 3: 1.2 },
  free: true,
  errors: ['kon-toleranz-mindest', 'kon-toleranz-immer', 'kon-toleranz-summe', 'kon-toleranz-prozent', 'kon-toleranz-grenze-hundert', 'kon-toleranz-grenze-umgekehrt', 'kon-toleranz-grenze-mal', 'kon-spiel-eins', 'kon-spiel-doppelt', 'kon-spiel-halb', 'kon-mis-ad-genau', 'kon-mis-ad-fertig'],
  generate(level, rng, ref, focus) {
    const p = rng.pick(PRINTERS)
    const edge = ratToNumber(limitLength(p.percent, p.least))
    const [small, large] = [5 * Math.round((edge * rng.pick([0.3, 0.4, 0.5, 0.6])) / 5), 10 * Math.round((edge * rng.pick([1.5, 2, 2.4, 3])) / 10)]
    const part = rng.pick(TOL_PARTS)
    const fit = rng.pick(FITS)
    const upper = rng.chance(0.5)
    const one = { ...p, length: small }
    const two = { ...p, length: large }
    const peg = rng.chance(0.5)
    const steps = level === 2
      ? [toleranceStep(rng, upper ? two : one, focus), fitStep(rng, fit, focus)]
      : [limitLengthStep(rng, p, focus), toleranceStep(rng, two, focus, { id: 'ad-toleranz-lang' }), playStep(rng, tolerance(p.percent, p.least, peg ? small : large), focus)]
    if (level === 3 && steps[2]) steps[2] = { ...steps[2], question: `Ein Zapfen und ein Loch haben beide das Nennmaß ${mm(peg ? small : large)} und werden so gedruckt. ${steps[2].question.replace(/^.*?\. /, '')}` }
    if (!complete(steps, focus)) return null
    const t = tolerance(p.percent, p.least, upper ? large : small)
    return {
      task: { ref, instruction: 'Toleranz beim Drucken', situation: `Gedruckt wird ${part}. ${tolText(p, p.name)}`, note: 'Die Werte sind Beispielwerte, jeder Drucker hat eigene.', steps, cards: [TOLERANZ], resultQuestion: 'Toleranz:', resultText: level === 2 ? `Für ${mm(upper ? large : small)} gilt $\\pm${tex(t)}\\,\\text{mm}$.` : `Bis ${mm(edge, 1)} gilt der Mindestwert, darüber der Anteil.` },
      form: `ad-toleranz:${level}:${p.name.slice(-1)}:${level === 2 ? `${upper ? 'lang' : 'kurz'}:${fit.id}` : `${peg ? 'kurz' : 'lang'}:${TOL_PARTS.indexOf(part) % 4}`}`,
      substance: `ad-toleranz-${p.name}`,
    }
  },
}

export type KonReason = { readonly id: string; readonly question: string; readonly correct: string; readonly wrong: readonly KonWrong[]; readonly hint: string; readonly explanation: GuidedStep['explanation'] }
const FITS: readonly KonReason[] = [
  {
    id: 'passung', question: 'Zwei gedruckte Teile sollen genau ineinandergreifen. Was ist zu tun?', correct: 'Spiel vorsehen oder die Flächen nach dem Druck nacharbeiten',
    wrong: [
      { content: 'Beide Teile mit genau demselben Maß zeichnen', mis: 'kon-mis-ad-genau' },
      { content: 'Beide Teile gleichzeitig drucken, dann gleichen sich die Fehler aus', mis: 'kon-mis-ad-genau', why: ex('Auch gleichzeitig gedruckte Teile weichen jedes für sich ab. Was geschieht, wenn der Zapfen etwas zu groß wird?', 'Jedes Teil weicht für sich ab.') },
      { content: 'Nichts, frisch gedruckte Flächen sind schon glatt und genau', mis: 'kon-mis-ad-fertig', why: ex('Gedruckte Flächen haben Rillen und weichen vom Maß ab. Überleg, was man dagegen vorher oder nachher tun kann.', 'Gedruckte Flächen haben Rillen und weichen ab.') },
    ],
    hint: 'Jedes Teil weicht ein wenig ab. Dagegen kann man beim Zeichnen etwas tun oder nach dem Drucken.', explanation: ex('Beide Teile weichen vom Maß ab. Entweder lässt man von vornherein Luft, oder man bohrt, feilt oder schleift nach.', 'Spiel lassen oder nacharbeiten.'),
  },
  {
    id: 'lager', question: 'In ein gedrucktes Gehäuse soll ein Wälzlager mit enger Passung. Wie plant man die Bohrung?', correct: 'Kleiner drucken und danach auf das genaue Maß ausbohren',
    wrong: [
      { content: 'Genau im Nennmaß drucken und das Lager einpressen', mis: 'kon-mis-ad-genau', why: ex('Die gedruckte Bohrung weicht etwas vom Maß ab. Für eine enge Passung ist das zu viel.', 'Die gedruckte Bohrung weicht etwas vom Maß ab.') },
      { content: 'Etwas größer drucken und danach auf das Maß ausbohren', mis: 'kon-mis-ad-fertig', why: ex('Beim Bohren kommt Werkstoff weg. Geht das noch, wenn das Loch schon zu groß ist?', 'Beim Bohren kommt nur Werkstoff weg.') },
      { content: 'Im Nennmaß drucken und das Lager mit viel Kraft eindrehen, bis es sitzt', mis: 'kon-mis-ad-fertig', why: ex('Mit Kraft verformt sich der Kunststoff oder reißt zwischen den Schichten. Plan lieber einen Arbeitsgang ein, der das Maß genau trifft.', 'Mit Kraft reißt der Kunststoff leicht.') },
    ],
    hint: 'Welcher Arbeitsgang trifft ein Maß genau, und was muss dafür noch da sein?', explanation: ex('Drucken allein ist für eine enge Passung zu ungenau. Man lässt etwas Werkstoff stehen und bohrt ihn danach genau weg.', 'Werkstoff stehen lassen, dann genau ausbohren.'),
  },
  {
    id: 'probe', question: 'Man kennt die Abweichungen seines Druckers noch nicht. Wie findet man sie am besten heraus?', correct: 'Ein kleines Probestück drucken und nachmessen',
    wrong: [
      { content: 'Die Werte eines anderen Druckers übernehmen', mis: 'kon-mis-ad-genau', why: ex('Jeder Drucker weicht anders ab, sogar mit anderem Werkstoff. Woher bekommst du Werte für genau diesen?', 'Jeder Drucker weicht anders ab.') },
      { content: 'Gar nicht, denn alle Drucker treffen das Maß genau', mis: 'kon-mis-ad-genau', why: ex('Kein Drucker trifft das Maß genau, beim Abkühlen verzieht sich jedes Teil etwas. Wie groß ist die Abweichung bei diesem hier?', 'Kein Drucker trifft das Maß genau.') },
      { content: 'Erst das fertige Teil einbauen und schauen, ob es klemmt', mis: 'kon-mis-ad-fertig', why: ex('Dann ist das ganze Teil womöglich umsonst gedruckt. Geht es auch mit weniger Aufwand vorher?', 'Dann ist vielleicht das ganze Teil umsonst.') },
    ],
    hint: 'Es soll wenig Zeit kosten und genau für diesen Drucker stimmen.', explanation: ex('Jeder Drucker, jeder Werkstoff und jede Einstellung weicht anders ab. Ein Probestück mit Löchern und Spalten zeigt es schnell.', 'Ein Probestück zeigt es schnell.'),
  },
]
export const reasonStep = (rng: Rng, r: KonReason, spec: Pick<GuidedStep, 'id' | 'title' | 'cards'>, focus?: string): GuidedStep => ({ ...spec, question: r.question, choices: konChoices(rng, { content: r.correct }, rng.shuffle(r.wrong), focus), hint: r.hint, explanation: r.explanation })
const fitStep = (rng: Rng, r: KonReason, focus?: string) => reasonStep(rng, r, { id: 'ad-passung', title: 'Was folgt daraus?', cards: [TOLERANZ] }, focus)

// ---------------------------------------------------------------- Dünnere oder dickere Schichten, ohne Zahlen

const EFFECT_TARGETS = (['mehr', 'weniger', 'gleich'] as const).map((id) => ({ id, content: EFFECT_NAMES[id] }))
// quiet: Wirkungen, nach deren Grund der nächste Schritt fragt; dort steht nur das Ergebnis
const REASON_OF: Readonly<Record<string, readonly string[]>> = { laenger: ['zeit', 'kosten'], stufen: ['stufen', 'rauheit', 'kosten'], senkrecht: [] }
export const effectStep = (list: readonly LayerEffect[], thinner: boolean, quiet: readonly string[] = []): GuidedStep => ({
  id: 'ad-wirkung', title: 'Was ändert sich?', question: `Dasselbe Teil wird mit ${thinner ? 'dünneren' : 'dickeren'} Schichten gedruckt. Was geschieht?`, choices: [],
  match: {
    rows: list.map((e) => ({ id: e.id, content: e.text, answer: flipped(e.effect, thinner), traps: EFFECT_TARGETS.filter((t) => t.id !== flipped(e.effect, thinner)).map((t) => rowTrap(t.id, e.mis)) })),
    targets: EFFECT_TARGETS,
  },
  hint: 'Stell dir das Teil als Stapel Papier vor. Was ändert sich mit anderem Papier, was nicht?',
  explanation: ex(list.map((e) => `${e.text} ${EFFECT_NAMES[flipped(e.effect, thinner) as EffectId]}.${quiet.includes(e.id) ? '' : ` Bei dünneren Schichten gilt: ${e.why}.`}`).join('\n'), list.map((e) => `${e.text} ${EFFECT_NAMES[flipped(e.effect, thinner) as EffectId]}.`).join('\n')),
  cards: [SCHICHTEN],
})
export const LAYER_WHYS: readonly KonReason[] = [
  {
    id: 'laenger', question: 'Warum dauert ein Druck mit dünneren Schichten länger?', correct: 'Die Düse muss öfter über das ganze Teil fahren',
    wrong: [
      { content: 'Dünne Schichten brauchen insgesamt mehr Kunststoff', mis: 'kon-mis-ad-schicht' },
      { content: 'Das Teil wird mit dünneren Schichten höher', mis: 'kon-mis-ad-schicht', why: ex('Die Höhe des Teils steht in der Zeichnung und bleibt gleich. Was ändert sich stattdessen?', 'Die Höhe des Teils bleibt gleich.') },
      { content: 'Der Draht muss vorher dünner gezogen werden', mis: 'kon-mis-ad-schicht', why: ex('Der Draht ist immer derselbe, nur der Abstand der Düse zur Schicht darunter ändert sich.', 'Der Draht ist immer derselbe.') },
    ],
    hint: 'Für jede Schicht fährt die Düse einmal über die ganze Fläche.', explanation: ex('Dieselbe Höhe wird in mehr Scheiben geteilt. Für jede Scheibe fährt die Düse einmal über die Fläche.', 'Mehr Schichten heißt mehr Durchgänge.'),
  },
  {
    id: 'stufen', question: 'Eine flach ansteigende Fläche zeigt grobe Stufen. Was hilft am ehesten?', correct: 'Dünnere Schichten wählen, auch wenn der Druck länger dauert',
    wrong: [
      { content: 'Dickere Schichten wählen, dann gibt es weniger Stufen', mis: 'kon-mis-ad-stufen', why: ex('Weniger Stufen stimmt, aber für dieselbe Höhe wird dann jede einzelne größer. Fühlt sich die Fläche damit glatter an?', 'Weniger Stufen, aber jede wird größer.') },
      { content: 'Das Teil innen dichter füllen, dann schließen sich die Stufen', mis: 'kon-mis-ad-stufen', why: ex('Die Füllung liegt im Inneren. Die Stufen entstehen außen, weil jede Schicht eine Dicke hat.', 'Die Füllung liegt im Inneren.') },
      { content: 'Schneller drucken, damit die Stufen nicht fest werden', mis: 'kon-mis-ad-schnell', why: ex('Schneller drucken macht die Fläche eher gröber. Überleg, wovon die Höhe einer Stufe abhängt.', 'Wovon hängt die Höhe einer Stufe ab?') },
    ],
    hint: 'Wie hoch ist eine einzelne Stufe?', explanation: ex('Eine Stufe ist so hoch wie eine Schicht. Dünnere Schichten machen die Stufen kleiner, kosten aber Zeit.', 'Eine Stufe ist so hoch wie eine Schicht.'),
  },
  {
    id: 'senkrecht', question: 'Dasselbe Teil hat eine senkrechte Wand und eine flache Schräge. Wo sieht man die Schichten am stärksten als Treppe?', correct: 'An der flachen Schräge, denn dort steht jede Kante frei',
    wrong: [
      { content: 'An der senkrechten Wand, denn dort liegen die meisten Schichten', mis: 'kon-mis-ad-stufen', why: ex('An der senkrechten Wand liegen die Kanten genau übereinander. Entsteht so eine Treppe?', 'Dort liegen die Kanten genau übereinander.') },
      { content: 'Überall gleich, denn jede Schicht ist gleich dick', mis: 'kon-mis-ad-stufen', why: ex('Die Dicke ist überall gleich, das stimmt. Entscheidend ist aber, wie weit jede Schicht hinter der darunter zurücksteht.', 'Wie weit steht jede Schicht zurück?') },
      { content: 'Nirgends, denn die heiße Düse schmilzt die Kanten glatt', mis: 'kon-mis-ad-fertig', why: ex('Die Düse berührt die Kanten der Seiten nicht. Glatt werden sie erst durch Nacharbeit.', 'Glatt wird die Fläche erst durch Nacharbeit.') },
    ],
    hint: 'Zeichne vier Schichten, einmal übereinander und einmal jede ein Stück versetzt.', explanation: ex('An der senkrechten Wand liegen die Kanten bündig übereinander. An der flachen Schräge steht jede Schicht weit hinter der unteren zurück, das ergibt eine Treppe.', 'Je flacher die Schräge, desto breiter die Stufen.'),
  },
]
const whyLayerStep = (rng: Rng, r: KonReason, focus?: string) => reasonStep(rng, r, { id: 'ad-schichtgrund', title: 'Begründung', cards: [SCHICHTEN] }, focus)

const treppe: KonGenerator = {
  kind: 'ad-treppe',
  part: PART,
  weights: { 1: 0.6, 3: 0.7 },
  errors: ['kon-mis-ad-schnell', 'kon-mis-ad-stufen', 'kon-mis-ad-schicht', 'kon-mis-ad-fertig', 'kon-mis-ad-genau'],
  generate(level, rng, ref, focus) {
    const list = rng.shuffle(LAYER_EFFECTS).slice(0, level === 1 ? 4 : 5)
    if (new Set(list.map((e) => e.effect)).size < 3) return null
    const thinner = rng.chance(0.5)
    const [a, b] = rng.shuffle(LAYER_WHYS)
    const steps = [effectStep(list, thinner, [a, ...(level === 3 ? [b] : [])].flatMap((r) => REASON_OF[r.id])), whyLayerStep(rng, a, focus), ...(level === 3 ? [{ ...whyLayerStep(rng, b, focus), id: 'ad-schichtgrund-2' }, fitStep(rng, rng.pick(FITS), focus)] : [])]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: `${thinner ? 'Dünnere' : 'Dickere'} Schichten`, steps, cards: [SCHICHTEN, ...(level === 3 ? [TOLERANZ] : [])], resultQuestion: 'Merke:', resultText: 'Dünne Schichten: kleine Stufen, aber lange Druckzeit. Dicke Schichten: schnell, aber grob.', resultFigure: slopePlayId() },
      form: `ad-treppe:${level}:${thinner ? 'd' : 'k'}:${list.map((e) => e.id).sort().join('-')}:${a.id}${level === 3 ? `-${steps[3].question.slice(0, 12)}` : ''}`,
      substance: `ad-treppe-${a.id}`,
    }
  },
}

export const AM_SCHICHT_GENERATORS: readonly KonGenerator[] = [schichtzahl, druckzeit, duese, toleranz, treppe]
