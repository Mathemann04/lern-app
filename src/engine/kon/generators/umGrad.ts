import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { ratEq, ratToNumber } from '../../rational.ts'
import { blockId, rollingId, upsetId, upsetPlayId } from '../umFigures.ts'
import { diameterFor, heightFor, sizeAfter, strain, stretch, sumStrain, volume } from '../forming.ts'
import { phiNumber } from '../format.ts'
import { complete } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices } from './shared.ts'
import { DIAMETER_BARS, type Dim, GRAD, PART_GRAD, STUFEN, T, UPSET_JOBS, VOLUMEN, blankStep, diameterStep, drawUpset, n, num, phiFormula, phiStep, signStep, sizeStep, stageStep, thirdStep, totalStep, upsetText, volumeStep, wireStep, wireStrain } from './umShared.ts'

// Umformgrad und gleichbleibendes Volumen (M15 Schritt 8, Vorlesung FV-Um 12–13), auch im freien Modus:
// - um-grad: Umformgrad einer Höhe, Dicke oder Länge mit Vorzeichen; Vertiefung: Draht aus den Durchmessern
// - um-mass: aus dem Umformgrad zurück zum Maß, dann Volumen und Durchmesser
// - um-durchmesser: Volumen, dann Durchmesser; Klausurniveau: Rohling zum fertigen Teil
// - um-stufen: zwei Stufen addieren; Klausurniveau: Anzahl der Stufen und warum dazwischen geglüht wird
// - um-richtungen: Summe der drei Umformgrade
// Formeln stehen nur in den Grundlagen dabei.

const SHORT = { h: 'gestaucht', s: 'gewalzt', l: 'gestreckt' } as const
type Line = { readonly dim: 'h' | 's' | 'l'; readonly id: string; readonly before: number; readonly after: number; readonly text: string; readonly figure?: string }

const SHEETS = [
  { id: 'dach', text: 'Ein Blech für ein Dach wird gewalzt' },
  { id: 'auto', text: 'Ein Stahlband für Karosserien wird gewalzt' },
  { id: 'folie', text: 'Ein Aluminiumband wird gewalzt' },
  { id: 'kupfer', text: 'Ein Kupferband für Kontakte wird gewalzt' },
  { id: 'schiff', text: 'Eine Platte für eine Schiffswand wird gewalzt' },
] as const
const RODS = [
  { id: 'achse', text: 'Ein Rohling für eine Achse wird beim Schmieden gestreckt' },
  { id: 'hebel', text: 'Ein Rohling für einen Hebel wird beim Schmieden gestreckt' },
  { id: 'meissel', text: 'Ein Stab für einen Meißel wird beim Schmieden gestreckt' },
  { id: 'stange', text: 'Ein Rohling für eine Zugstange wird beim Schmieden gestreckt' },
] as const

function drawLine(rng: Rng): Line {
  const kind = rng.pick(['h', 'h', 's', 'l'] as const)
  if (kind === 'h') {
    const u = drawUpset(rng)
    const job = rng.pick(UPSET_JOBS)
    return { dim: 'h', id: `${job.id}-${u.h0}-${u.h1}`, before: u.h0, after: u.h1, text: T`${job.text}. Seine Höhe sinkt dabei von $h_0 = ${u.h0}\,\text{mm}$ auf $h_1 = ${u.h1}\,\text{mm}$.`, figure: upsetId(u) }
  }
  const { before, after, job } = kind === 's' ? { ...drawSheet(rng), job: rng.pick(SHEETS) } : { ...drawRod(rng), job: rng.pick(RODS) }
  return { dim: kind, id: `${job.id}-${before}-${after}`, before, after, text: T`${job.text}. ${kind === 's' ? 'Die Dicke sinkt' : 'Die Länge wächst'} dabei von $${kind}_0 = ${n(before)}\,\text{mm}$ auf $${kind}_1 = ${n(after)}\,\text{mm}$.` }
}
function drawSheet(rng: Rng): { before: number; after: number } {
  const before = rng.pick([2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20])
  const share = 0.45 + 0.33 * rng.next()
  const after = before >= 8 ? Math.round(before * share * 2) / 2 : Math.round(before * share * 10) / 10
  return { before, after }
}
function drawRod(rng: Rng): { before: number; after: number } {
  const before = rng.pick([80, 90, 100, 120, 140, 150, 160, 180, 200])
  return { before, after: Math.round((before * (1.3 + 0.9 * rng.next())) / 5) * 5 }
}
const ask = (dim: Dim) => T`Es gilt $${phiFormula(dim)}$.`

const grad: KonGenerator = {
  kind: 'um-grad',
  part: PART_GRAD,
  free: true,
  weights: { 1: 4, 2: 2 },
  errors: ['kon-grad-umgedreht', 'kon-grad-dehnung', 'kon-grad-neu', 'kon-grad-verhaeltnis', 'kon-grad-zehner', 'kon-grad-durchmesser', 'kon-mis-um-vorzeichen', 'kon-mis-um-volumen', 'kon-mis-um-verfestigung'],
  generate(level, rng, ref, focus) {
    if (level === 2) {
      const d0 = rng.pick([1.5, 2, 2.5, 3, 4, 5, 6, 8, 10])
      const d1 = Math.round(d0 * (0.62 + 0.24 * rng.next()) * 10) / 10
      if (wireStrain(d0, d1).n < 0n || num(wireStrain(d0, d1)) < 0.25) return null
      const job = rng.pick([{ id: 'zaun', text: 'Draht für einen Zaun' }, { id: 'feder', text: 'Draht für Federn' }, { id: 'kabel', text: 'Kupferdraht für Kabel' }, { id: 'schweiss', text: 'Draht zum Schweißen' }, { id: 'seil', text: 'Draht für ein Stahlseil' }])
      const steps = [wireStep(rng, d0, d1, {}, focus), signStep(rng, 'l', false, focus)]
      if (!complete(steps, focus)) return null
      return {
        task: {
          ref,
          instruction: 'Umformgrad beim Drahtziehen',
          situation: T`${job.text} wird durch einen Ziehring gezogen. Der Durchmesser sinkt von $d_0 = ${n(d0)}\,\text{mm}$ auf $d_1 = ${n(d1)}\,\text{mm}$.`,
          steps,
          cards: [GRAD, VOLUMEN],
          resultQuestion: 'Umformgrad der Länge:',
          resultText: T`$\varphi = ${phiNumber(wireStrain(d0, d1))}$`,
        },
        form: `um-grad:2:${job.id}-${d0}-${d1}`,
        substance: `um-draht-${job.id}`,
      }
    }
    const x = drawLine(rng)
    const phi = strain(x.before, x.after)
    if (Math.abs(num(phi)) < 0.2) return null
    const steps = [phiStep(rng, x.dim, x.before, x.after, x.figure ? { figure: x.figure } : {}, focus), signStep(rng, x.dim, num(phi) < 0, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: `Umformgrad: Ein Teil wird ${SHORT[x.dim]}`, situation: `${x.text} ${ask(x.dim)}`, steps, cards: [GRAD], resultQuestion: 'Umformgrad:', resultText: `$\\varphi = ${phiNumber(phi)}$`, resultFigure: upsetPlayId() },
      form: `um-grad:1:${x.dim}-${x.id}`,
      substance: `um-grad-${x.id.split('-')[0]}`,
    }
  },
}

const mass: KonGenerator = {
  kind: 'um-mass',
  part: PART_GRAD,
  free: true,
  weights: { 2: 2 },
  errors: ['kon-grad-zurueck-linear', 'kon-grad-zurueck-vorzeichen', 'kon-grad-zurueck-zehner', 'kon-grad-zurueck-mal', 'kon-umvol-radius', 'kon-umvol-quader', 'kon-umvol-mantel', 'kon-umvol-neu', 'kon-umvol-linear', 'kon-umvol-gleich', 'kon-umvol-umgekehrt'],
  generate(_level, rng, ref, focus) {
    const u = drawUpset(rng)
    const phi = strain(u.h0, Math.exp(-rng.int(5, 17) / 20) * u.h0)
    const h1 = num(sizeAfter(u.h0, phi))
    const job = rng.pick(UPSET_JOBS)
    const vol = volume(u.d, u.h0)
    const own = { ...u, h1 }
    const steps = [sizeStep(rng, 'h', u.h0, phi, {}, focus), volumeStep(rng, u.d, u.h0, h1, {}, focus), diameterStep(rng, own, vol, {}, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Vom Umformgrad zu den Maßen',
        situation: T`${job.text}. Am Anfang ist er $d_0 = ${u.d}\,\text{mm}$ dick und $h_0 = ${u.h0}\,\text{mm}$ hoch. Der Umformgrad der Höhe beträgt $\varphi = ${phiNumber(phi)}$.`,
        steps,
        cards: [GRAD, VOLUMEN],
        resultQuestion: 'Maße danach:',
        resultText: T`$h_1 = ${n(h1, 1)}\,\text{mm}$ und $d_1 = ${n(diameterFor(vol, h1), 1)}\,\text{mm}$`,
        resultFigure: upsetPlayId(),
      },
      form: `um-mass:2:${job.id}-${u.d}x${u.h0}-${phiNumber(phi)}`,
      substance: `um-mass-${job.id}`,
    }
  },
}

// vom fertigen Teil (d1, h1) zurück zum Stück, das man vom Rundstahl mit d0 absägt
export type Blank = { readonly d1: number; readonly h1: number; readonly d0: number; readonly h0: number }
export function drawBlank(rng: Rng): Blank | null {
  const d1 = rng.pick([40, 48, 50, 55, 60, 65, 70, 75, 80, 90, 100])
  const h1 = rng.pick([10, 12, 15, 18, 20, 22, 25, 28, 30, 35, 40])
  const d0 = rng.pick(DIAMETER_BARS.filter((x) => x < 0.88 * d1 && x > 0.55 * d1))
  const h0 = num(heightFor(volume(d1, h1), d0))
  return h0 > 2 * d0 || h0 < 0.6 * d0 || num(strain(h0, h1)) < -1.2 ? null : { d1, h1, d0, h0 }
}
export const blankText = (b: Blank) => T`Danach soll er ein Zylinder mit $d_1 = ${b.d1}\,\text{mm}$ und $h_1 = ${b.h1}\,\text{mm}$ sein. Abgesägt wird das Stück von einem Rundstahl mit $d_0 = ${b.d0}\,\text{mm}$.`

const durchmesser: KonGenerator = {
  kind: 'um-durchmesser',
  part: PART_GRAD,
  free: true,
  weights: { 1: 3, 3: 2.5 },
  errors: ['kon-umvol-radius', 'kon-umvol-quader', 'kon-umvol-mantel', 'kon-umvol-neu', 'kon-umvol-linear', 'kon-umvol-gleich', 'kon-umvol-umgekehrt', 'kon-grad-umgedreht', 'kon-grad-dehnung', 'kon-grad-neu', 'kon-grad-verhaeltnis', 'kon-grad-zehner'],
  generate(level, rng, ref, focus) {
    const job = rng.pick(UPSET_JOBS)
    if (level === 1) {
      const u = drawUpset(rng)
      const vol = volume(u.d, u.h0)
      const steps = [volumeStep(rng, u.d, u.h0, u.h1, { figure: upsetId(u) }, focus), diameterStep(rng, u, vol, {}, focus)]
      if (!complete(steps, focus)) return null
      return {
        task: {
          ref,
          instruction: 'Stauchen: Wie breit wird das Teil?',
          situation: T`${job.text}. ${upsetText(u)} Es gilt $V = \frac{\pi}{4} \cdot d^2 \cdot h$, und das Volumen bleibt gleich.`,
          steps,
          cards: [VOLUMEN],
          resultQuestion: 'Durchmesser danach:',
          resultText: T`$d_1 = ${n(diameterFor(vol, u.h1), 1)}\,\text{mm}$`,
          resultFigure: upsetPlayId(),
        },
        form: `um-durchmesser:1:${job.id}-${u.d}x${u.h0}-${u.h1}`,
        substance: `um-durchmesser-${job.id}`,
      }
    }
    // Rohling zum fertigen Teil: Stange als Rundstahl, Höhe des Rohlings und Umformgrad
    const blank = drawBlank(rng)
    if (!blank) return null
    const { d1, h1, d0, h0 } = blank
    const vol = volume(d1, h1)
    const phi = strain(h0, h1)
    const steps = [volumeStep(rng, d1, h1, null, { question: 'Wie groß ist das Volumen des fertigen Teils?' }, focus), blankStep(rng, vol, d0, { d: d1, h: h1 }, {}, focus), phiStep(rng, 'h', h0, h1, {}, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Vom fertigen Teil zum Rohling',
        situation: `${job.text}. ${blankText(blank)}`,
        steps,
        cards: [VOLUMEN, GRAD],
        resultQuestion: 'Rohling und Umformgrad:',
        resultText: T`$h_0 = ${n(h0, 1)}\,\text{mm}$ und $\varphi = ${phiNumber(phi)}$`,
      },
      form: `um-durchmesser:3:${job.id}-${d1}x${h1}-${d0}`,
      substance: `um-rohling-${job.id}`,
    }
  },
}

// Warum zwischen den Stufen geglüht wird
export const ANNEAL_RIGHT = 'Der Werkstoff ist hart geworden. Glühen macht ihn wieder weich'
export function annealStep(rng: Rng, focus?: string): GuidedStep {
  const wrong: KonWrong[] = rng.shuffle([
    { content: 'Der Werkstoff ist zu weich geworden. Glühen macht ihn wieder fest', mis: 'kon-mis-um-gluehen' },
    { content: 'Das Teil hat Volumen verloren. Beim Glühen dehnt es sich wieder aus', mis: 'kon-mis-um-volumen' },
    { content: 'Beim Glühen entsteht Zunder, der das Teil glatt macht', mis: 'kon-mis-um-genau' },
    { content: 'Jede Stufe beginnt mit einem heißen Teil, sonst wäre es kein Kaltumformen', mis: 'kon-mis-um-gekuehlt', why: ex('Nach dem Glühen kühlt das Teil erst ab, dann geht es kalt weiter. Was hat sich im Ofen geändert?', 'Nach dem Glühen kühlt das Teil erst ab.') },
  ])
  return {
    id: 'um-gluehen',
    title: 'Zwischenglühen',
    question: 'Warum glüht man das Teil zwischen den Stufen?',
    choices: konChoices(rng, { content: ANNEAL_RIGHT }, wrong, focus),
    hint: 'Was geschieht mit der Fließspannung, wenn man kalt umformt?',
    explanation: ex('Beim Kaltumformen steigt die Fließspannung, und der Werkstoff lässt sich immer schlechter verformen, bis er reißt. Beim Glühen bilden sich neue, weiche Körner. Danach fängt die nächste Stufe fast von vorn an.', 'Kalt umformen macht fest, Glühen macht wieder weich.'),
    cards: [STUFEN],
  }
}

export const STAGE_JOBS = [
  { id: 'band', dim: 's', text: 'Ein Stahlband wird in zwei Stufen kalt gewalzt', many: 'Ein Stahlband wird kalt gewalzt' },
  { id: 'messing', dim: 's', text: 'Ein Messingband wird in zwei Stufen kalt gewalzt', many: 'Ein Messingband wird kalt gewalzt' },
  { id: 'kupfer', dim: 's', text: 'Ein Kupferband wird in zwei Stufen kalt gewalzt', many: 'Ein Kupferband wird kalt gewalzt' },
  { id: 'bolzen', dim: 'h', text: 'Ein Bolzen wird in zwei Stufen kalt gestaucht', many: 'Ein Bolzen wird kalt gestaucht' },
  { id: 'scheibe', dim: 'h', text: 'Ein Stück Rundstahl wird in zwei Stufen kalt zur Scheibe gestaucht', many: 'Ein Stück Rundstahl wird kalt zur Scheibe gestaucht' },
] as const

export type StageJob = (typeof STAGE_JOBS)[number]
const digitsOf = (job: StageJob) => (job.dim === 's' ? 10 : 1)
// Maße vor, zwischen und nach zwei Stufen; null, wenn die gerundeten Umformgrade nicht genau aufgehen
export function drawTwoStages(rng: Rng, job: StageJob): readonly [number, number, number] | null {
  const digits = digitsOf(job)
  const a = job.dim === 's' ? rng.pick([4, 5, 6, 8, 10, 12]) : rng.pick([40, 50, 60, 70, 80])
  const mid = Math.round(a * (0.62 + 0.18 * rng.next()) * digits) / digits
  const end = Math.round(mid * (0.55 + 0.2 * rng.next()) * digits) / digits
  const [f1, f2] = [strain(a, mid), strain(mid, end)]
  return Math.abs(num(f1)) < 0.2 || Math.abs(num(f2)) < 0.2 || !ratEq(sumStrain(f1, f2), strain(a, end)) ? null : [a, mid, end]
}
export const twoStagesText = (job: StageJob, [a, mid, end]: readonly [number, number, number]) => T`${job.text}: erst von $${n(a)}\,\text{mm}$ auf $${n(mid)}\,\text{mm}$, dann auf $${n(end)}\,\text{mm}$.`
// Anfang, Ende und erlaubter Umformgrad je Stufe
export type StagePlan = { readonly a: number; readonly end: number; readonly max: number }
export function drawManyStages(rng: Rng, job: StageJob): StagePlan {
  const digits = digitsOf(job)
  const a = job.dim === 's' ? rng.pick([5, 6, 8, 10, 12, 15]) : rng.pick([50, 60, 70, 80, 90])
  const end = Math.round(a * (0.2 + 0.25 * rng.next()) * digits) / digits
  return { a, end, max: rng.pick([0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6]) }
}
export const manyStagesText = (job: StageJob, { a, end, max }: StagePlan) =>
  T`${job.many}, von $${n(a)}\,\text{mm}$ auf $${n(end)}\,\text{mm}$. Je Stufe verträgt der Werkstoff höchstens einen Umformgrad vom Betrag $${n(max)}$ (Beispielwert). Dazwischen wird er geglüht.`

const stufen: KonGenerator = {
  kind: 'um-stufen',
  part: PART_GRAD,
  free: true,
  weights: { 2: 2, 3: 2 },
  errors: ['kon-grad-umgedreht', 'kon-grad-dehnung', 'kon-grad-neu', 'kon-grad-verhaeltnis', 'kon-grad-zehner', 'kon-stufen-letzte', 'kon-stufen-prozent', 'kon-stufen-mal', 'kon-stufen-ab', 'kon-stufen-mehr', 'kon-stufen-dehnung', 'kon-stufen-geteilt', 'kon-mis-um-gluehen', 'kon-mis-um-volumen', 'kon-mis-um-genau', 'kon-mis-um-gekuehlt'],
  generate(level, rng, ref, focus) {
    const job = rng.pick(STAGE_JOBS)
    if (level === 2) {
      const sizes = drawTwoStages(rng, job)
      if (!sizes) return null
      const [a, mid, end] = sizes
      const [f1, f2] = [strain(a, mid), strain(mid, end)]
      const steps = [
        phiStep(rng, job.dim, a, mid, { id: 'um-phi-1', title: 'Erste Stufe', question: 'Wie groß ist der Umformgrad der ersten Stufe?' }, focus),
        phiStep(rng, job.dim, mid, end, { id: 'um-phi-2', title: 'Zweite Stufe', question: 'Wie groß ist der Umformgrad der zweiten Stufe?' }, focus),
        totalStep(rng, [a, mid, end], {}, focus),
      ]
      if (!complete(steps, focus)) return null
      return {
        task: {
          ref,
          instruction: 'Umformen in zwei Stufen',
          situation: twoStagesText(job, sizes),
          steps,
          cards: [STUFEN, GRAD],
          resultQuestion: 'Gesamter Umformgrad:',
          resultText: `$\\varphi = ${phiNumber(sumStrain(f1, f2))}$`,
        },
        form: `um-stufen:2:${job.id}-${a}-${mid}-${end}`,
        substance: `um-stufen-${job.id}`,
      }
    }
    const plan = drawManyStages(rng, job)
    const { a, end, max } = plan
    const phi = strain(a, end)
    const steps = [phiStep(rng, job.dim, a, end, { question: 'Wie groß ist der Umformgrad insgesamt?', title: 'Gesamter Umformgrad' }, focus), stageStep(rng, phi, max, Math.abs(num(stretch(a, end))), {}, focus), annealStep(rng, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Wie viele Stufen braucht es?',
        situation: manyStagesText(job, plan),
        steps,
        cards: [STUFEN, GRAD],
        resultQuestion: 'Anzahl der Stufen:',
        resultText: `${ratToNumber(steps[1].numeric!.value)} Stufen`,
      },
      form: `um-stufen:3:${job.id}-${a}-${end}-${max}`,
      substance: `um-anzahl-${job.id}`,
    }
  },
}

export const BLOCKS = [
  { id: 'stab', text: 'Ein Vierkantstab wird flach geschmiedet' },
  { id: 'riegel', text: 'Ein Riegel aus Stahl wird flach geschmiedet' },
  { id: 'schiene', text: 'Ein Rohling für eine Führungsschiene wird flach gedrückt' },
  { id: 'messer', text: 'Ein Rohling für ein Messer wird flach geschmiedet' },
] as const

export type Flat = { readonly h0: number; readonly h1: number; readonly b0: number; readonly b1: number; readonly l0: number }
export function drawFlat(rng: Rng): Flat | null {
  const h0 = rng.pick([30, 40, 50, 60])
  const b0 = rng.pick([30, 40, 50, 60, 70].filter((x) => x >= h0))
  const h1 = Math.round(h0 * (0.42 + 0.28 * rng.next()))
  const b1 = Math.round(b0 * (1.16 + 0.14 * rng.next()))
  const l0 = rng.pick([80, 100, 120, 150])
  const pb = strain(b0, b1)
  return num(sumStrain(-num(strain(h0, h1)), -num(pb))) < 0.2 || num(pb) < 0.13 ? null : { h0, h1, b0, b1, l0 }
}
export const flatText = (f: Flat) => T`Seine Höhe sinkt von $${f.h0}\,\text{mm}$ auf $${f.h1}\,\text{mm}$, seine Breite wächst von $${f.b0}\,\text{mm}$ auf $${f.b1}\,\text{mm}$.`

const richtungen: KonGenerator = {
  kind: 'um-richtungen',
  part: PART_GRAD,
  free: true,
  weights: { 1: 1.5, 2: 1.5, 3: 1.5 },
  errors: ['kon-grad-umgedreht', 'kon-grad-dehnung', 'kon-grad-neu', 'kon-grad-verhaeltnis', 'kon-grad-zehner', 'kon-richtung-gleich', 'kon-richtung-halb', 'kon-richtung-eine', 'kon-richtung-betrag', 'kon-grad-zurueck-linear', 'kon-grad-zurueck-vorzeichen', 'kon-grad-zurueck-zehner', 'kon-grad-zurueck-mal'],
  generate(level, rng, ref, focus) {
    if (level === 1) {
      const { before, after } = drawSheet(rng)
      const job = rng.pick(SHEETS)
      const phi = strain(before, after)
      const steps = [phiStep(rng, 's', before, after, { id: 'um-phi-s', title: 'Umformgrad der Dicke', figure: rollingId('laengs') }, focus), thirdStep(rng, phi, null, {}, focus)]
      if (Math.abs(num(phi)) < 0.2 || !complete(steps, focus)) return null
      return {
        task: {
          ref,
          instruction: 'Walzen: Dünner und länger',
          situation: T`${job.text}, von $s_0 = ${n(before)}\,\text{mm}$ auf $s_1 = ${n(after)}\,\text{mm}$ Dicke. Die Breite bleibt gleich. Es gilt $\varphi_s + \varphi_b + \varphi_l = 0$ und $\varphi_s = \ln\frac{s_1}{s_0}$.`,
          steps,
          cards: [VOLUMEN, GRAD],
          resultQuestion: 'Umformgrad der Länge:',
          resultText: `$\\varphi_l = ${phiNumber(sumStrain(-num(phi)))}$`,
        },
        form: `um-richtungen:1:${job.id}-${before}-${after}`,
        substance: `um-richtungen-${job.id}`,
      }
    }
    const flat = drawFlat(rng)
    if (!flat) return null
    const { h0, h1, b0, b1, l0 } = flat
    const [ph, pb] = [strain(h0, h1), strain(b0, b1)]
    const pl = sumStrain(-num(ph), -num(pb))
    const l1 = num(sizeAfter(l0, pl))
    const job = rng.pick(BLOCKS)
    const steps: (GuidedStep | null)[] = [
      phiStep(rng, 'h', h0, h1, { id: 'um-phi-h', title: 'Umformgrad der Höhe', figure: blockId([h0, b0, l0], [h1, b1, Math.round(l1)]) }, focus),
      phiStep(rng, 'b', b0, b1, { id: 'um-phi-b', title: 'Umformgrad der Breite' }, focus),
      thirdStep(rng, ph, pb, {}, focus),
      ...(level === 3 ? [sizeStep(rng, 'l', l0, pl, { question: 'Wie lang ist das Stück danach?' }, focus)] : []),
    ]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Umformgrade in drei Richtungen',
        situation: `${job.text}. ${flatText(flat)}${level === 3 ? T` Am Anfang ist das Stück $${l0}\,\text{mm}$ lang.` : ''}`,
        steps,
        cards: [VOLUMEN, GRAD],
        resultQuestion: level === 3 ? 'Neue Länge:' : 'Umformgrad der Länge:',
        resultText: level === 3 ? T`$l_1 = ${n(l1, 1)}\,\text{mm}$` : `$\\varphi_l = ${phiNumber(pl)}$`,
      },
      form: `um-richtungen:${level}:${job.id}-${h0}-${h1}-${b0}-${b1}`,
      substance: `um-richtungen-${job.id}`,
    }
  },
}

export const UM_GRAD_GENERATORS: readonly KonGenerator[] = [grad, mass, durchmesser, stufen, richtungen]
