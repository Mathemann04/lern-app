import { tolerantWrongs } from '../../chem/generators/shared.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { type Rational, rat, ratAdd, ratCmp, ratDiv, ratMul, ratSign, ratSub, ratToNumber } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { METALS } from '../materials.ts'
import { rodFigureId } from '../propertySketches.ts'
import { CARDS, T, U, type WkCalcOrNull, dec, decLatex, degree, giv, givUnit, kennwert, nameOf, num, rel, shown, withUnit } from './ekShared.ts'
import { type WkGenerator, type WrongValue, wkChoices } from './shared.ts'

// Rechnungen „Wärmeausdehnung“ im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-2; Rechenschema 2 in
// docs/WERKSTOFFKUNDE.md, Kapitel 2 Teil 1): Δl = l₀ · α · ΔT mit α aus der Kennwerttabelle (in 10⁻⁶/K). Temperaturen in °C
// heißen ϑ, Änderungen ΔT in K (gleich groß wie in °C). Bild „Stab vor und nach dem Erwärmen“ unter der ersten Frage, mit
// den ausgerechneten Werten beim Ergebnis (propertySketches.ts).
// - G: Längenänderung beim Erwärmen, Länge in mm
// - V: Länge in m, erwärmt oder abgekühlt: Δl mit Vorzeichen in mm, dann die neue Länge in m
// - K „spanne“: Sommer, Winter und der Unterschied dazwischen; K „rueck“: Spiel bis zu einer Wand, bei welcher Temperatur
//   berührt der Stab sie?

const C = CARDS.ausdehnung
const MICRO = rat(1, 1_000_000)
const alpha = (id: string) => kennwert(id, 'alpha')
const alphaValue = (id: string) => T`${giv(alpha(id))} \cdot ${U.perK}`
const alphaTex = (id: string) => T`\alpha = ${alphaValue(id)}`
const kelvin = (k: Rational) => T`${giv(k)}\,\mathrm{K}`
// Längenänderung in mm aus l₀ in mm und ΔT in K
const deltaMm = (l0mm: Rational, id: string, dT: Rational) => ratMul(ratMul(l0mm, ratMul(alpha(id), MICRO)), dT)
const mmValue = (r: Rational) => withUnit(r, U.mm)

type Thing = { readonly id: string; readonly text: string }
type Mat = { readonly id: string; readonly name: string; readonly note: string }
// Werkstoff mit Namen für Sätze; Stahl rechnet mit α von Eisen und sagt das
const mat = (id: string): Mat => ({ id, name: nameOf(id), note: '' })
const STEEL: Mat = { id: 'Fe', name: 'Stahl', note: T` ($\alpha$ wie bei Eisen)` }
const meltOf = (id: string) => METALS.find((m) => m.id === id)?.melt ?? Infinity

// ---------------------------------------------------------------- Schritt Δl

type DlOptions = {
  readonly l0mm: Rational
  // Länge so, wie sie in der Aufgabe steht (Text mit Einheit), und ob sie in m gegeben ist
  readonly l0Tex: string
  readonly inMeters: boolean
  readonly id: string
  readonly t0: number
  readonly t1: number
  readonly stepId: string
  readonly title: string
  readonly question: string
  readonly symbol: string
  readonly figure?: string
}

// Längenänderung mit Vorzeichen in mm; falsche Werte: ohne 10⁻⁶, Endtemperatur statt Änderung, Kelvin, Meter, Vorzeichen
function dlStep(rng: Rng, o: DlOptions, focus?: string): GuidedStep {
  const dT = rat(o.t1 - o.t0)
  const dl = deltaMm(o.l0mm, o.id, dT)
  const wrongs: { rule: string; value: Rational }[] = [
    { rule: 'wk-ek-dl-temperatur', value: deltaMm(o.l0mm, o.id, rat(o.t1)) },
    { rule: 'wk-ek-dl-kelvin', value: deltaMm(o.l0mm, o.id, ratAdd(rat(o.t1), dec('273,15'))) },
  ]
  if (o.inMeters) wrongs.push({ rule: 'wk-ek-dl-meter', value: ratDiv(dl, rat(1000)) })
  else wrongs.push({ rule: 'wk-ek-dl-ohne-potenz', value: ratMul(ratMul(o.l0mm, alpha(o.id)), dT) })
  if (ratSign(dl) < 0) wrongs.unshift({ rule: 'wk-ek-dl-vorzeichen', value: ratMul(dl, rat(-1)) })
  const wrong = tolerantWrongs(dl, wrongs, mmValue)
  const heat = ratSign(dl) > 0
  const lText = o.inMeters ? T`$l_0 = ${o.l0Tex} = ${givUnit(o.l0mm, U.mm)}$` : T`$l_0 = ${o.l0Tex}$`
  return {
    id: o.stepId,
    title: o.title,
    question: o.question,
    choices: wkChoices(rng, { key: mmValue(dl), content: `$${mmValue(dl)}$` }, wrong, focus),
    hint: T`$\Delta l = l_0 \cdot \alpha \cdot \Delta T$. Für $\Delta T$ zählt nur, um wie viel sich die Temperatur ändert${heat ? '' : ', mit Vorzeichen'}.`,
    explanation: {
      detailed: T`Temperaturänderung: $\Delta T = ${degree(o.t1)} - ${o.t0 < 0 ? `(${degree(o.t0)})` : degree(o.t0)} = ${kelvin(dT)}$. Mit ${lText} und $\alpha = ${alphaValue(o.id)}$: $${o.symbol} = l_0 \cdot \alpha \cdot \Delta T = ${giv(o.l0mm)}\,\mathrm{mm} \cdot ${giv(alpha(o.id))} \cdot 10^{-6}\,\mathrm{K^{-1}} \cdot ${heat ? kelvin(dT) : T`(${kelvin(dT)})`} ${rel(dl)} ${mmValue(dl)}$.${heat ? '' : ' Beim Abkühlen wird das Teil kürzer, darum das Minus.'}`,
      short: T`$${o.symbol} = l_0 \cdot \alpha \cdot \Delta T ${rel(dl)} ${mmValue(dl)}$`,
    },
    established: T`${o.symbol} = l_0 \cdot \alpha \cdot \Delta T ${rel(dl)} ${mmValue(dl)}`,
    cards: C,
    ...(o.figure ? { figure: o.figure } : {}),
  }
}

// ---------------------------------------------------------------- G: Längenänderung in mm

// ids: Werkstoffe, aus denen es das Ding wirklich gibt (Fachprüfung 5a-2); einen Stab gibt es aus allen
type MadeOf = Thing & { readonly ids?: readonly string[] }
const madeOf = (things: readonly MadeOf[], id: string) => things.filter((t) => !t.ids || t.ids.includes(id))
const G_THINGS: readonly MadeOf[] = [
  { id: 'stab', text: 'Ein Stab' },
  { id: 'bolzen', text: 'Ein Bolzen', ids: ['Al', 'Ti', 'Fe', 'Ni', 'Cu', 'edelstahl', 'invar', 'pa'] },
  { id: 'welle', text: 'Eine Welle', ids: ['Al', 'Ti', 'Fe', 'edelstahl', 'pa'] },
  { id: 'rohr', text: 'Ein Rohr', ids: ['Al', 'Ti', 'Fe', 'Ni', 'Cu', 'Pb', 'edelstahl', 'pe', 'pp', 'pa', 'pvc', 'al2o3', 'glas'] },
  { id: 'leiste', text: 'Eine Leiste', ids: ['Mg', 'Al', 'Zn', 'Fe', 'Cu', 'edelstahl', 'pe', 'pp', 'pa', 'pvc'] },
  { id: 'draht', text: 'Ein Draht', ids: ['Al', 'Ti', 'Fe', 'Ni', 'Cu', 'Ag', 'Au', 'W', 'Sn', 'Pb', 'edelstahl', 'invar'] },
]
const G_LENGTHS = ['120', '150', '180', '240', '300', '360', '450', '500', '600', '750', '800', '1200', '1500']
const METAL_EXP = ['Mg', 'Al', 'Ti', 'Zn', 'Sn', 'Cr', 'Fe', 'Ni', 'Cu', 'Ag', 'Pb', 'Au', 'W', 'edelstahl', 'invar']
const PLASTIC_EXP = ['pe', 'pp', 'pa', 'pvc']
const CERAMIC_EXP = ['al2o3', 'glas']
// Endtemperaturen je Art (Metall höchstens bis kurz vor dem Schmelzen)
const G_HOT = { metall: [60, 80, 120, 150, 180, 200, 250, 300], kunststoff: [45, 50, 60, 65, 70, 75, 80], keramik: [80, 120, 150, 200, 250, 300] }
// höchste Temperatur je Werkstoff (Fachprüfung 5a-2): Kunststoffe nur so warm, wie sie dauernd aushalten (PVC wird ab etwa
// 60 °C weich); Invar dehnt sich nur bis etwa 100 °C so wenig aus wie in der Tabelle
const MAX_T: Readonly<Record<string, number>> = { pe: 70, pp: 80, pa: 80, pvc: 60, invar: 100 }
const hotEnough = (id: string, t: number) => t < meltOf(id) - 100 && t <= (MAX_T[id] ?? Infinity)

function lengthG(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const group = rng.pick(['metall', 'metall', 'kunststoff', 'keramik'] as const)
  const id = rng.pick(group === 'metall' ? METAL_EXP : group === 'kunststoff' ? PLASTIC_EXP : CERAMIC_EXP)
  const thing = rng.pick(madeOf(G_THINGS, id))
  const l0 = dec(rng.pick(G_LENGTHS))
  const t0 = rng.int(15, 25)
  const t1 = rng.pick(G_HOT[group].filter((t) => hotEnough(id, t)))
  const figure = rodFigureId(id, ratToNumber(l0), [t0, t1])
  const step = dlStep(
    rng,
    { l0mm: l0, l0Tex: givUnit(l0, U.mm), inMeters: false, id, t0, t1, stepId: 'dl', title: 'Längenänderung', question: T`Um wie viel wird das Teil länger, in $\mathrm{mm}$?`, symbol: T`\Delta l`, figure },
    focus,
  )
  if (step.choices.length < 3) return null
  const dl = deltaMm(l0, id, rat(t1 - t0))
  return {
    task: {
      ref,
      instruction: 'Berechne die Längenänderung',
      note: T`${thing.text} aus ${nameOf(id)} ist bei $\vartheta_0 = ${degree(t0)}$ genau $l_0 = ${givUnit(l0, U.mm)}$ lang und wird auf $\vartheta_1 = ${degree(t1)}$ erwärmt. Aus der Kennwerttabelle: $${alphaTex(id)}$.`,
      functionLatex: T`l_0 = ${givUnit(l0, U.mm)}, \quad \vartheta_0 = ${degree(t0)}, \quad \vartheta_1 = ${degree(t1)}, \quad ${alphaTex(id)}`,
      steps: [step],
      cards: C,
      resultLatex: T`\Delta l ${rel(dl)} ${mmValue(dl)}`,
      resultFigure: rodFigureId(id, ratToNumber(l0), [t0, t1], { values: true }),
    },
    form: `ek-ausdehnung:${level}:laenge:${group}:${thing.id}`,
    substance: id,
  }
}

// ---------------------------------------------------------------- V: erwärmt oder abgekühlt, neue Länge in m

const V_THINGS: readonly MadeOf[] = [
  { id: 'rohr', text: 'Ein Rohr', ids: ['Al', 'Ti', 'Zn', 'Fe', 'Ni', 'Cu', 'Pb', 'edelstahl', 'pe', 'pp', 'pa', 'pvc'] },
  { id: 'stange', text: 'Eine Stange' },
  { id: 'profil', text: 'Ein Profil', ids: ['Mg', 'Al', 'Zn', 'Fe', 'Cu', 'edelstahl', 'pe', 'pp', 'pa', 'pvc'] },
  { id: 'leitung', text: 'Eine Leitung', ids: ['Al', 'Fe', 'Cu', 'Pb', 'edelstahl', 'pe', 'pp', 'pa', 'pvc'] },
  { id: 'traeger', text: 'Ein Träger', ids: ['Al', 'Fe', 'edelstahl'] },
]
const V_LENGTHS = ['1,5', '2', '2,5', '3', '4', '4,5', '6', '7,5', '8', '12', '15']
const V_METALS = ['Mg', 'Al', 'Ti', 'Zn', 'Fe', 'Ni', 'Cu', 'Pb', 'edelstahl']

// neue Länge l₁ = l₀ + Δl in m (Δl wie gezeigt, auf drei Ziffern); falsche Werte von Hand (liegen nah beieinander)
function newLengthStep(rng: Rng, l0m: Rational, dlMm: Rational, focus?: string): GuidedStep {
  const dlShown = shown(dlMm)
  const dlM = ratDiv(dlShown, rat(1000))
  const l1 = ratAdd(l0m, dlM)
  const meters = (r: Rational) => T`${decLatex(r)}\,\mathrm{m}`
  // nur positive Längen (beim Abkühlen kann „Millimeter als Meter“ unter null fallen); nur die Änderung als Betrag
  const candidates: { rule: string; value: Rational }[] = [
    { rule: 'wk-ek-dl-vorzeichen', value: ratSub(l0m, dlM) },
    { rule: 'wk-ek-dl-meter', value: ratAdd(l0m, dlShown) },
    { rule: 'wk-ek-dl-nur-aenderung', value: ratSign(dlM) < 0 ? ratMul(dlM, rat(-1)) : dlM },
  ]
  const wrong: WrongValue[] = candidates.filter((w) => ratCmp(w.value, rat(0)) > 0).map((w) => ({ rule: w.rule, key: meters(w.value), content: `$${meters(w.value)}$`, value: w.value }))
  const sign = ratSign(dlShown) < 0 ? '-' : '+'
  return {
    id: 'neu',
    title: 'Neue Länge',
    question: T`Wie lang ist das Teil danach, in $\mathrm{m}$?`,
    choices: wkChoices(rng, { key: meters(l1), content: `$${meters(l1)}$` }, wrong, focus),
    hint: T`Rechne $\Delta l$ erst in Meter um und zähle es dann zur alten Länge.`,
    explanation: {
      detailed: T`$${withUnit(dlShown, U.mm)} = ${meters(dlM)}$, also $l_1 = l_0 + \Delta l = ${meters(l0m)} ${sign} ${meters(ratSign(dlM) < 0 ? ratMul(dlM, rat(-1)) : dlM)} = ${meters(l1)}$.`,
      short: T`$l_1 = l_0 + \Delta l = ${meters(l1)}$`,
    },
    established: T`l_1 = l_0 + \Delta l = ${meters(l1)}`,
    cards: C,
  }
}

function lengthV(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const plastic = rng.chance(0.3)
  const id = rng.pick(plastic ? PLASTIC_EXP : V_METALS)
  const thing = rng.pick(madeOf(V_THINGS, id))
  const l0m = dec(rng.pick(V_LENGTHS))
  const l0mm = ratMul(l0m, rat(1000))
  const t0 = rng.int(15, 25)
  const cool = rng.chance(0.5)
  const t1 = cool ? -rng.int(8, 30) : plastic ? rng.int(45, MAX_T[id] ?? 60) : rng.int(50, 120)
  const figure = rodFigureId(id, ratToNumber(l0mm), [t0, t1])
  const dl = deltaMm(l0mm, id, rat(t1 - t0))
  const steps = [
    dlStep(
      rng,
      {
        l0mm,
        l0Tex: givUnit(l0m, U.m),
        inMeters: true,
        id,
        t0,
        t1,
        stepId: 'dl',
        title: 'Längenänderung',
        question: T`Wie groß ist die Längenänderung $\Delta l$ in $\mathrm{mm}$ (mit Vorzeichen)?`,
        symbol: T`\Delta l`,
        figure,
      },
      focus,
    ),
    newLengthStep(rng, l0m, dl, focus),
  ]
  if (steps.some((s) => s.choices.length < 3)) return null
  const l1 = ratAdd(l0m, ratDiv(shown(dl), rat(1000)))
  return {
    task: {
      ref,
      instruction: cool ? 'Länge nach dem Abkühlen' : 'Länge nach dem Erwärmen',
      note: T`${thing.text} aus ${nameOf(id)} ist bei $\vartheta_0 = ${degree(t0)}$ genau $l_0 = ${givUnit(l0m, U.m)}$ lang. ${cool ? 'Das Teil kühlt ab' : 'Das Teil wird erwärmt'} auf $\vartheta_1 = ${degree(t1)}$. Aus der Kennwerttabelle: $${alphaTex(id)}$.`,
      functionLatex: T`l_0 = ${givUnit(l0m, U.m)}, \quad \vartheta_0 = ${degree(t0)}, \quad \vartheta_1 = ${degree(t1)}, \quad ${alphaTex(id)}`,
      steps,
      cards: C,
      resultLatex: T`\Delta l ${rel(dl)} ${mmValue(dl)}, \quad l_1 \approx ${decLatex(l1)}\,\mathrm{m}`,
      resultFigure: rodFigureId(id, ratToNumber(l0mm), [t0, t1], { values: true }),
    },
    form: `ek-ausdehnung:${level}:neu:${cool ? 'kalt' : 'warm'}:${plastic ? 'kunststoff' : 'metall'}:${thing.id}`,
    substance: id,
  }
}

// ---------------------------------------------------------------- K: Sommer und Winter

type LongThing = { readonly id: string; readonly text: string; readonly mat: Mat; readonly lengths: readonly string[] }
const SPAN_THINGS: readonly LongThing[] = [
  { id: 'schiene', text: 'Ein Stück Schiene', mat: STEEL, lengths: ['18', '24', '30', '36', '45', '60', '120'] },
  { id: 'traeger', text: 'Ein Brückenträger', mat: STEEL, lengths: ['25', '35', '40', '48', '64', '80'] },
  { id: 'rohrleitung', text: 'Eine Rohrleitung', mat: mat('Cu'), lengths: ['12', '15', '24', '32', '45'] },
  { id: 'fassade', text: 'Eine Fassadenleiste', mat: mat('Al'), lengths: ['12', '15', '16', '18', '24'] },
  { id: 'dachrinne', text: 'Eine Dachrinne', mat: mat('Zn'), lengths: ['12', '14', '16', '18', '22'] },
  { id: 'regenrohr', text: 'Ein Abwasserrohr', mat: mat('pvc'), lengths: ['12', '15', '18', '24'] },
  { id: 'fernwaerme', text: 'Eine Leitung an einer Hallenwand', mat: mat('edelstahl'), lengths: ['20', '28', '36', '50'] },
]
const SPAN_T0 = [8, 12, 15, 18]

function spanK(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const thing = rng.pick(SPAN_THINGS)
  const { id } = thing.mat
  const l0m = dec(rng.pick(thing.lengths))
  const l0mm = ratMul(l0m, rat(1000))
  const t0 = rng.pick(SPAN_T0)
  const summer = rng.int(35, 55)
  const winter = -rng.int(8, 20)
  if (summer === 40) return null
  const figure = rodFigureId(id, ratToNumber(l0mm), [t0, summer, winter])
  const common = { l0mm, l0Tex: givUnit(l0m, U.m), inMeters: true, id, t0 }
  const sStep = dlStep(rng, { ...common, t1: summer, stepId: 'sommer', title: 'Sommer', question: T`Um wie viel ist das Teil an einem heißen Sommertag länger als beim Einbau, in $\mathrm{mm}$?`, symbol: T`\Delta l_\text{S}`, figure }, focus)
  const wStep = dlStep(rng, { ...common, t1: winter, stepId: 'winter', title: 'Winter', question: T`Wie groß ist die Längenänderung an einem kalten Wintertag, in $\mathrm{mm}$ (mit Vorzeichen)?`, symbol: T`\Delta l_\text{W}` }, focus)
  const dlS = deltaMm(l0mm, id, rat(summer - t0))
  const dlW = deltaMm(l0mm, id, rat(winter - t0))
  const span = ratSub(dlS, dlW)
  const wrong = tolerantWrongs(
    span,
    [
      { rule: 'wk-ek-dl-spanne-vorzeichen', value: ratAdd(dlS, dlW) },
      { rule: 'wk-ek-dl-spanne-halb', value: ratDiv(span, rat(2)) },
      { rule: 'wk-ek-dl-meter', value: ratDiv(span, rat(1000)) },
    ],
    mmValue,
  )
  const spanStep: GuidedStep = {
    id: 'spanne',
    title: 'Unterschied',
    question: T`Um wie viel ist das Teil im Sommer länger als im Winter, in $\mathrm{mm}$? So viel Platz braucht die Fuge mindestens.`,
    choices: wkChoices(rng, { key: mmValue(span), content: `$${mmValue(span)}$` }, wrong, focus),
    hint: T`Gesucht ist der Abstand zwischen der längsten und der kürzesten Länge. Achte auf das Vorzeichen von $\Delta l_\text{W}$.`,
    explanation: {
      detailed: T`$\Delta l_\text{S} - \Delta l_\text{W} = ${mmValue(shown(dlS))} - (${mmValue(shown(dlW))}) ${rel(span)} ${mmValue(span)}$. Genauso direkt: $l_0 \cdot \alpha \cdot (\vartheta_\text{S} - \vartheta_\text{W})$ mit $\vartheta_\text{S} - \vartheta_\text{W} = ${kelvin(rat(summer - winter))}$.`,
      short: T`$\Delta l_\text{S} - \Delta l_\text{W} ${rel(span)} ${mmValue(span)}$`,
    },
    established: T`\Delta l_\text{S} - \Delta l_\text{W} ${rel(span)} ${mmValue(span)}`,
    cards: C,
  }
  const steps = [sStep, wStep, spanStep]
  if (steps.some((s) => s.choices.length < 3)) return null
  return {
    task: {
      ref,
      instruction: 'Längen im Sommer und im Winter',
      note: T`${thing.text} aus ${thing.mat.name}${thing.mat.note} ist beim Einbau bei $\vartheta_0 = ${degree(t0)}$ genau $l_0 = ${givUnit(l0m, U.m)}$ lang. Im Sommer wird das Teil bis $\vartheta_\text{S} = ${degree(summer)}$ warm, im Winter bis $\vartheta_\text{W} = ${degree(winter)}$ kalt. Aus der Kennwerttabelle: $${alphaTex(id)}$.`,
      functionLatex: T`l_0 = ${givUnit(l0m, U.m)}, \quad \vartheta_0 = ${degree(t0)}, \quad \vartheta_\text{S} = ${degree(summer)}, \quad \vartheta_\text{W} = ${degree(winter)}, \quad ${alphaTex(id)}`,
      steps,
      cards: C,
      resultLatex: T`\Delta l_\text{S} ${rel(dlS)} ${mmValue(dlS)}, \quad \Delta l_\text{W} ${rel(dlW)} ${mmValue(dlW)}, \quad \Delta l_\text{S} - \Delta l_\text{W} ${rel(span)} ${mmValue(span)}`,
      resultFigure: rodFigureId(id, ratToNumber(l0mm), [t0, summer, winter], { values: true }),
    },
    form: `ek-ausdehnung:${level}:spanne:${thing.id}`,
    substance: thing.mat.id === 'Fe' ? 'stahl' : id,
  }
}

// ---------------------------------------------------------------- K: Spiel bis zur Wand, rückwärts

const GAP_THINGS: readonly LongThing[] = [
  { id: 'schiene', text: 'Ein Stück Schiene', mat: STEEL, lengths: ['12', '15', '18', '24'] },
  { id: 'rohr', text: 'Ein Rohr', mat: mat('Cu'), lengths: ['6', '8', '9', '12', '15'] },
  { id: 'profil', text: 'Ein Profil', mat: mat('Al'), lengths: ['4', '5', '6', '8', '9'] },
  { id: 'blech', text: 'Ein Blechstreifen', mat: mat('Zn'), lengths: ['3', '4', '5', '6'] },
  { id: 'stange', text: 'Eine Stange', mat: mat('edelstahl'), lengths: ['6', '8', '10', '12'] },
]
const GAPS = ['2', '2,5', '3', '4', '5', '6', '8', '9', '12']

function gapK(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalcOrNull {
  const thing = rng.pick(GAP_THINGS)
  const { id } = thing.mat
  const l0m = dec(rng.pick(thing.lengths))
  const l0mm = ratMul(l0m, rat(1000))
  const t0 = rng.pick(SPAN_T0)
  const s = dec(rng.pick(GAPS))
  const perKelvin = ratMul(l0mm, ratMul(alpha(id), MICRO))
  const dT = ratDiv(s, perKelvin)
  const dTnum = ratToNumber(dT)
  if (dTnum < 15 || dTnum > 70) return null
  const kValue = (r: Rational) => withUnit(r, U.K)
  const dTWrong = tolerantWrongs(
    dT,
    [
      { rule: 'wk-ek-dl-meter', value: ratDiv(s, ratMul(l0m, ratMul(alpha(id), MICRO))) },
      { rule: 'wk-ek-dl-ohne-potenz', value: ratDiv(s, ratMul(l0mm, alpha(id))) },
      { rule: 'wk-ek-dl-umgestellt', value: ratMul(s, ratMul(l0mm, ratMul(alpha(id), MICRO))) },
    ],
    kValue,
  )
  const tEnd = ratAdd(rat(t0), dT)
  const cValue = (r: Rational) => T`${num(r)}\,^\circ\mathrm{C}`
  const tWrong = tolerantWrongs(
    tEnd,
    [
      { rule: 'wk-ek-dl-rueck-temperatur', value: dT },
      { rule: 'wk-ek-dl-vorzeichen', value: ratSub(rat(t0), dT) },
      { rule: 'wk-ek-dl-kelvin', value: ratSub(tEnd, dec('273,15')) },
    ],
    cValue,
  )
  const figure = rodFigureId(id, ratToNumber(l0mm), [t0, '?'], { gap: ratToNumber(s) })
  const steps: GuidedStep[] = [
    {
      id: 'dT',
      title: 'Temperaturänderung',
      question: T`Um wie viel Kelvin muss sich das Teil erwärmen, bis es die Wand berührt?`,
      choices: wkChoices(rng, { key: kValue(dT), content: `$${kValue(dT)}$` }, dTWrong, focus),
      hint: T`Es berührt die Wand, wenn $\Delta l = s$. Stelle $\Delta l = l_0 \cdot \alpha \cdot \Delta T$ nach $\Delta T$ um; $l_0$ und $s$ in derselben Einheit.`,
      explanation: {
        detailed: T`Aus $s = l_0 \cdot \alpha \cdot \Delta T$ folgt $\Delta T = \frac{s}{l_0 \cdot \alpha} = \frac{${givUnit(s, U.mm)}}{${givUnit(l0mm, U.mm)} \cdot ${giv(alpha(id))} \cdot 10^{-6}\,\mathrm{K^{-1}}} ${rel(dT)} ${kValue(dT)}$.`,
        short: T`$\Delta T = \frac{s}{l_0 \cdot \alpha} ${rel(dT)} ${kValue(dT)}$`,
      },
      established: T`\Delta T = \frac{s}{l_0 \cdot \alpha} ${rel(dT)} ${kValue(dT)}`,
      cards: C,
      figure,
    },
    {
      id: 'T',
      title: 'Temperatur',
      question: T`Bei welcher Temperatur berührt das Teil die Wand?`,
      choices: wkChoices(rng, { key: cValue(tEnd), content: `$${cValue(tEnd)}$` }, tWrong, focus),
      hint: T`Die Änderung kommt zur Temperatur beim Einbau dazu. Eine Änderung um $1\,\mathrm{K}$ ist eine Änderung um $1\,^\circ\mathrm{C}$.`,
      explanation: {
        detailed: T`$\vartheta_1 = \vartheta_0 + \Delta T = ${degree(t0)} + ${num(dT)}\,\mathrm{K} ${rel(tEnd)} ${cValue(tEnd)}$.`,
        short: T`$\vartheta_1 = \vartheta_0 + \Delta T ${rel(tEnd)} ${cValue(tEnd)}$`,
      },
      established: T`\vartheta_1 = \vartheta_0 + \Delta T ${rel(tEnd)} ${cValue(tEnd)}`,
      cards: C,
    },
  ]
  if (steps.some((st) => st.choices.length < 3)) return null
  return {
    task: {
      ref,
      instruction: 'Wann berührt es die Wand?',
      note: T`${thing.text} aus ${thing.mat.name}${thing.mat.note} ist bei $\vartheta_0 = ${degree(t0)}$ genau $l_0 = ${givUnit(l0m, U.m)}$ lang. Ein Ende ist fest, vor dem anderen bleibt bis zu einer festen Wand das Spiel $s = ${givUnit(s, U.mm)}$. Aus der Kennwerttabelle: $${alphaTex(id)}$.`,
      functionLatex: T`l_0 = ${givUnit(l0m, U.m)}, \quad \vartheta_0 = ${degree(t0)}, \quad s = ${givUnit(s, U.mm)}, \quad ${alphaTex(id)}`,
      steps,
      cards: C,
      resultLatex: T`\Delta T ${rel(dT)} ${kValue(dT)}, \quad \vartheta_1 ${rel(tEnd)} ${cValue(tEnd)}`,
      resultFigure: rodFigureId(id, ratToNumber(l0mm), [t0, '?'], { gap: ratToNumber(s), values: true }),
    },
    form: `ek-ausdehnung:${level}:rueck:${thing.id}`,
    substance: thing.mat.id === 'Fe' ? 'stahl' : id,
  }
}

const K_KINDS = ['spanne', 'rueck'] as const

function expansionK(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalcOrNull {
  const kind = K_KINDS.find((k) => k === sub) ?? rng.pick(K_KINDS)
  return kind === 'spanne' ? spanK(level, rng, ref, focus) : gapK(level, rng, ref, focus)
}

export const EK_AUSDEHNUNG_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'ek-ausdehnung',
    part: 'ausdehnung',
    weights: { 1: 1, 2: 1, 3: 1 },
    errors: [
      'wk-ek-dl-ohne-potenz',
      'wk-ek-dl-temperatur',
      'wk-ek-dl-kelvin',
      'wk-ek-dl-meter',
      'wk-ek-dl-nur-aenderung',
      'wk-ek-dl-vorzeichen',
      'wk-ek-dl-spanne-vorzeichen',
      'wk-ek-dl-spanne-halb',
      'wk-ek-dl-rueck-temperatur',
      'wk-ek-dl-umgestellt',
    ],
    generate: (level, rng, ref, focus) => (level === 1 ? lengthG(level, rng, ref, focus) : level === 2 ? lengthV(level, rng, ref, focus) : expansionK(level, rng, ref, focus)),
    example: (level, rng, sub) => (level === 1 ? lengthG(level, rng, { level, seed: 1 }) : level === 2 ? lengthV(level, rng, { level, seed: 1 }) : expansionK(level, rng, { level, seed: 1 }, undefined, sub)),
  },
]
